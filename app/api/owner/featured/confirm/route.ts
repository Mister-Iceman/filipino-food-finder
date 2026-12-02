import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { activateFromSession, getStripe, serviceDb, siteBase, FEATURED_KIND } from '@/lib/featured'
import { listingPath } from '@/lib/listing-url'

export const dynamic = 'force-dynamic'

// Stripe sends the buyer here after checkout. Record the payment, refresh the
// listing and city pages, then show the result page.
export async function GET(req: NextRequest) {
  const base = siteBase(req.url)
  const sessionId = req.nextUrl.searchParams.get('session_id') || ''
  const to = (state: string, extra: Record<string, string> = {}) =>
    NextResponse.redirect(`${base}/owner/featured/success?${new URLSearchParams({ state, ...extra }).toString()}`)
  if (!sessionId.startsWith('cs_')) return to('unknown')

  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId)
    if (session.metadata?.kind !== FEATURED_KIND) return to('unknown')
    const db = serviceDb()
    const res = await activateFromSession(db, session)
    const test: Record<string, string> = session.livemode ? {} : { test: '1' }
    if (res.state === 'active' || res.state === 'already') {
      const { data: listing } = await db.from('listings').select('slug, city, state').eq('id', res.listingId).maybeSingle()
      const path = listing ? listingPath(listing) : ''
      if (path && res.state === 'active') {
        revalidatePath(path)
        revalidatePath(path.split('/restaurants/')[0])
      }
      return to('active', { ...test, ...(path ? { listing: path } : {}) })
    }
    return to(res.state, test)
  } catch (err) {
    console.error('[featured] confirm error:', err)
    return to('unknown')
  }
}
