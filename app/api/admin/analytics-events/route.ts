import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { isAdminRequest } from '@/lib/adminAuth'

// FFNM's own behaviour events for the admin analytics page. The events table is
// readable only by the server, so the page asks here instead of reading it with
// the public key. Admin-only, FFNM rows only, a fixed column list.
export const dynamic = 'force-dynamic'

const COLUMNS =
  'id, event_type, page, referrer, device_type, browser, country, city, search_query, listing_id, session_id, created_at, scroll_depth, active_time, total_time, section, article_slug, lead_type'
const MAX_ROWS = 50000

export async function GET(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const url = new URL(request.url)
  const limitParam = Number(url.searchParams.get('limit') ?? MAX_ROWS)
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(Math.floor(limitParam), 1), MAX_ROWS) : MAX_ROWS
  const sinceParam = url.searchParams.get('since')
  const since = sinceParam && !Number.isNaN(Date.parse(sinceParam)) ? new Date(sinceParam).toISOString() : null

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )

  // Supabase returns at most 1,000 rows per request, so read in pages.
  const PAGE = 1000
  const rows: unknown[] = []
  for (let from = 0; from < limit; from += PAGE) {
    let q = supabase
      .from('analytics_events')
      .select(COLUMNS)
      .eq('site', 'ffnm')
      .order('created_at', { ascending: false })
      .range(from, Math.min(from + PAGE, limit) - 1)
    if (since) q = q.gte('created_at', since)
    const { data, error } = await q
    if (error) {
      console.error('admin analytics-events:', error.message)
      return NextResponse.json({ error: 'Could not load events' }, { status: 500 })
    }
    rows.push(...(data ?? []))
    if (!data || data.length < Math.min(PAGE, limit - from)) break
  }

  return NextResponse.json(
    { events: rows },
    { headers: { 'Cache-Control': 'private, no-store' } }
  )
}
