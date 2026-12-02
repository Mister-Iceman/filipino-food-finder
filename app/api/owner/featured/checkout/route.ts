import { NextRequest, NextResponse } from 'next/server'
import { serviceDb, ownerFromToken, paymentMode, getStripe, siteBase, isProduction, FEATURED_KIND, FEATURED_PRICE_CENTS } from '@/lib/featured'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const mode = paymentMode()
  if (mode === 'off') return NextResponse.json({ error: "Online payment isn't switched on yet." }, { status: 503 })

  const { token } = await req.json().catch(() => ({}))
  const db = serviceDb()
  const owner = await ownerFromToken(db, token)
  if (!owner) return NextResponse.json({ error: 'Invalid access link.' }, { status: 401 })
  // A test owner (made on a preview) can never pay real money.
  if (owner.is_test && mode === 'live') return NextResponse.json({ error: 'Test accounts cannot pay.' }, { status: 403 })

  const { data: listing } = await db.from('listings').select('id, name, city, state').eq('id', owner.listing_id).maybeSingle()
  if (!listing) return NextResponse.json({ error: 'Listing not found.' }, { status: 404 })

  // Already featured? Don't sell it twice.
  let q = db.from('featured_listings').select('id').eq('listing_id', listing.id).in('status', ['active', 'canceling']).gt('current_period_end', new Date().toISOString())
  if (isProduction()) q = q.eq('is_test', false)
  const { data: current } = await q.limit(1)
  if (current?.length) return NextResponse.json({ error: 'This listing is already Featured.' }, { status: 409 })

  const base = siteBase(req.url)
  const metadata = { kind: FEATURED_KIND, listing_id: String(listing.id) }
  const session = await getStripe().checkout.sessions.create({
    mode: 'subscription',
    customer_email: owner.owner_email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: FEATURED_PRICE_CENTS,
          recurring: { interval: 'month' },
          product_data: { name: `Featured listing: ${listing.name}`, description: `Top of the ${listing.city}, ${listing.state} page on FilipinoFoodNearMe.org` },
        },
      },
    ],
    metadata,
    subscription_data: { metadata },
    success_url: `${base}/api/owner/featured/confirm?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/owner/dashboard`,
  })

  const { error } = await db.from('featured_listings').insert({
    listing_id: listing.id,
    owner_email: owner.owner_email,
    stripe_session_id: session.id,
    status: 'pending',
    is_test: mode === 'test',
    price_cents: FEATURED_PRICE_CENTS,
  })
  if (error) {
    console.error('[featured] insert failed:', error.message)
    return NextResponse.json({ error: 'Could not start checkout. Please try again.' }, { status: 500 })
  }
  return NextResponse.json({ url: session.url })
}
