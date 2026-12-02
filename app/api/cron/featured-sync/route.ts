import { NextRequest, NextResponse } from 'next/server'
import { syncFeatured } from '@/lib/featured'

export const dynamic = 'force-dynamic'

// Hourly (vercel.json): ends Featured listings whose subscription was
// cancelled or stopped paying, and moves renewal dates forward.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const result = await syncFeatured()
  return NextResponse.json({ ok: true, ...result })
}
