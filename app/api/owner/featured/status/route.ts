import { NextRequest, NextResponse } from 'next/server'
import { serviceDb, ownerFromToken, paymentMode, isProduction, FEATURED_PRICE_CENTS, FEATURED_REGULAR_DOLLARS } from '@/lib/featured'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const { token } = await req.json().catch(() => ({}))
  const db = serviceDb()
  const owner = await ownerFromToken(db, token)
  if (!owner) return NextResponse.json({ error: 'Invalid access link.' }, { status: 401 })

  let q = db
    .from('featured_listings')
    .select('status, current_period_end, is_test')
    .eq('listing_id', owner.listing_id)
    .in('status', ['active', 'canceling'])
    .order('current_period_end', { ascending: false })
    .limit(1)
  if (isProduction()) q = q.eq('is_test', false)
  const { data } = await q.maybeSingle()

  return NextResponse.json({
    mode: paymentMode(),
    priceCents: FEATURED_PRICE_CENTS,
    regularDollars: FEATURED_REGULAR_DOLLARS,
    featured: data && new Date(data.current_period_end) > new Date() ? data : null,
  })
}
