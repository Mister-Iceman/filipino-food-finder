import { NextRequest, NextResponse } from 'next/server'
import { serviceDb, ownerFromToken, getStripe, isProduction } from '@/lib/featured'

export const dynamic = 'force-dynamic'

// Stops renewal. The listing stays Featured until the paid month ends.
export async function POST(req: NextRequest) {
  const { token } = await req.json().catch(() => ({}))
  const db = serviceDb()
  const owner = await ownerFromToken(db, token)
  if (!owner) return NextResponse.json({ error: 'Invalid access link.' }, { status: 401 })

  let q = db.from('featured_listings').select('id, stripe_subscription_id').eq('listing_id', owner.listing_id).eq('status', 'active')
  if (isProduction()) q = q.eq('is_test', false)
  const { data: row } = await q.limit(1).maybeSingle()
  if (!row?.stripe_subscription_id) return NextResponse.json({ error: 'No active Featured plan found.' }, { status: 404 })

  try {
    await getStripe().subscriptions.update(row.stripe_subscription_id, { cancel_at_period_end: true })
  } catch (err) {
    console.error('[featured] cancel failed:', err)
    return NextResponse.json({ error: 'Could not cancel. Please try again.' }, { status: 500 })
  }
  await db.from('featured_listings').update({ status: 'canceling', updated_at: new Date().toISOString() }).eq('id', row.id)
  return NextResponse.json({ success: true })
}
