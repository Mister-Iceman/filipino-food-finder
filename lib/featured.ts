import Stripe from 'stripe'
import { createClient, SupabaseClient } from '@supabase/supabase-js'

// Featured listings: a monthly Stripe subscription a verified owner buys from
// their owner dashboard. Rows live in featured_listings.
//
// Statuses: 'pending' (checkout started), 'active' (paid, renewing),
// 'canceling' (paid, ends at current_period_end), 'ended'.
// Rows paid with a Stripe test key are is_test = true. They only show as
// Featured on preview deployments, never on the live site.

export const FEATURED_PRICE_CENTS = 1900 // founding price
export const FEATURED_REGULAR_DOLLARS = 29
export const FEATURED_KIND = 'ffnm_featured_listing'

export type PaymentMode = 'test' | 'live' | 'off'

export function isProduction(): boolean {
  return process.env.VERCEL_ENV === 'production'
}

/**
 * 'test' with a Stripe test key. 'live' only with a live key AND
 * FEATURED_CHECKOUT_LIVE=true. Otherwise 'off': nobody can pay.
 */
export function paymentMode(): PaymentMode {
  const key = process.env.STRIPE_SECRET_KEY || ''
  if (key.startsWith('sk_test_') || key.startsWith('rk_test_')) return 'test'
  if ((key.startsWith('sk_live_') || key.startsWith('rk_live_')) && process.env.FEATURED_CHECKOUT_LIVE === 'true') return 'live'
  return 'off'
}

let stripeClient: Stripe | null = null
export function getStripe(): Stripe {
  if (!stripeClient) stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY!)
  return stripeClient
}

export function serviceDb(): SupabaseClient {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

/** Links in emails and redirects: the live domain in production, this deployment otherwise. */
export function siteBase(requestUrl: string): string {
  if (isProduction()) return (process.env.NEXT_PUBLIC_SITE_URL || 'https://filipinofoodnearme.org').replace(/\/$/, '')
  return new URL(requestUrl).origin
}

/** Owner from a dashboard token. Test owners (made on a preview) don't work on the live site. */
export async function ownerFromToken(db: SupabaseClient, token: string | undefined | null) {
  if (!token || typeof token !== 'string' || token.length < 20) return null
  const { data } = await db
    .from('business_owners')
    .select('listing_id, owner_email, owner_name, is_test')
    .eq('dashboard_token', token)
    .maybeSingle()
  if (!data) return null
  if (data.is_test && isProduction()) return null
  return data as { listing_id: number; owner_email: string; owner_name: string | null; is_test: boolean }
}

/** Listing ids that should show as Featured right now. */
export async function getFeaturedListingIds(db: SupabaseClient = serviceDb()): Promise<Set<number>> {
  let q = db
    .from('featured_listings')
    .select('listing_id')
    .in('status', ['active', 'canceling'])
    .gt('current_period_end', new Date().toISOString())
  if (isProduction()) q = q.eq('is_test', false)
  const { data, error } = await q
  if (error) {
    console.error('[featured] lookup failed:', error.message)
    return new Set()
  }
  return new Set((data ?? []).map(r => Number(r.listing_id)))
}

function periodEnd(sub: Stripe.Subscription): string | null {
  const item = sub.items?.data?.[0] as unknown as { current_period_end?: number } | undefined
  const end = item?.current_period_end ?? (sub as unknown as { current_period_end?: number }).current_period_end
  return end ? new Date(end * 1000).toISOString() : null
}

/**
 * Record a finished Featured checkout. Safe to call more than once (success
 * page and webhook): only a 'pending' row is moved.
 */
export async function activateFromSession(
  db: SupabaseClient,
  session: Stripe.Checkout.Session,
): Promise<{ state: 'active' | 'already' | 'unpaid' | 'unknown'; listingId?: number; isTest?: boolean }> {
  if (session.metadata?.kind !== FEATURED_KIND) return { state: 'unknown' }
  if (session.status !== 'complete' || session.payment_status !== 'paid' || !session.subscription) return { state: 'unpaid' }

  const { data: row } = await db
    .from('featured_listings')
    .select('id, listing_id, status')
    .eq('stripe_session_id', session.id)
    .maybeSingle()
  if (!row) return { state: 'unknown' }
  if (row.status !== 'pending') return { state: 'already', listingId: Number(row.listing_id), isTest: !session.livemode }

  const subId = typeof session.subscription === 'string' ? session.subscription : session.subscription.id
  const sub = await getStripe().subscriptions.retrieve(subId)
  const end = periodEnd(sub) ?? new Date(Date.now() + 31 * 24 * 3600 * 1000).toISOString()

  const { data: updated, error } = await db
    .from('featured_listings')
    .update({
      status: 'active',
      is_test: !session.livemode,
      stripe_subscription_id: subId,
      stripe_customer_id: typeof session.customer === 'string' ? session.customer : session.customer?.id ?? null,
      current_period_end: end,
      updated_at: new Date().toISOString(),
    })
    .eq('id', row.id)
    .eq('status', 'pending')
    .select('id')
  if (error || !updated?.length) {
    if (error) console.error('[featured] activate failed:', error.message)
    return { state: 'unknown' }
  }
  return { state: 'active', listingId: Number(row.listing_id), isTest: !session.livemode }
}

/** Bring paid rows in line with Stripe (renewals, cancellations, failed payments). */
export async function syncFeatured(db: SupabaseClient = serviceDb()) {
  const mode = paymentMode()
  const key = process.env.STRIPE_SECRET_KEY || ''
  const keyIsTest = key.startsWith('sk_test_') || key.startsWith('rk_test_')
  const result = { checked: 0, ended: 0, renewed: 0, staleCheckouts: 0 }

  // Checkouts that were never finished.
  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  const { data: stale } = await db
    .from('featured_listings')
    .update({ status: 'ended', updated_at: new Date().toISOString() })
    .eq('status', 'pending')
    .lt('created_at', dayAgo)
    .select('id')
  result.staleCheckouts = stale?.length ?? 0

  if (mode === 'off' && !key) return result

  // A key can only read subscriptions of its own mode.
  const { data: rows } = await db
    .from('featured_listings')
    .select('id, stripe_subscription_id, status')
    .in('status', ['active', 'canceling'])
    .eq('is_test', keyIsTest)
  for (const row of rows ?? []) {
    if (!row.stripe_subscription_id) continue
    result.checked++
    try {
      const sub = await getStripe().subscriptions.retrieve(row.stripe_subscription_id)
      const end = periodEnd(sub)
      let status: 'active' | 'canceling' | 'ended'
      if (['canceled', 'unpaid', 'incomplete_expired'].includes(sub.status)) status = 'ended'
      else if (sub.cancel_at_period_end || sub.cancel_at) status = 'canceling'
      else status = 'active'
      if (status === 'ended') result.ended++
      await db
        .from('featured_listings')
        .update({ status, current_period_end: end, updated_at: new Date().toISOString() })
        .eq('id', row.id)
    } catch (err) {
      console.error('[featured] sync failed for', row.id, err)
    }
  }
  return result
}
