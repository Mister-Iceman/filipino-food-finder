import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// The one write path for FFNM visit tracking.
// The browser sends small batches here (see lib/track-queue.ts). Each item is
// checked against a fixed shape, strings are trimmed to set lengths, and rows
// are written with the server key. Updates are limited to the visitor's own
// session (random id) and to recent rows, so old analytics can't be changed.
// Nothing here can delete a row.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_BODY = 16_000
const MAX_ITEMS = 25
const RATE_MAX = 300 // items per IP per window
const RATE_WIN = 10 * 60 * 1000

const EVENT_TYPES = new Set([
  'page_view', 'listing_click', 'search', 'add_business_start', 'add_business_complete',
  'engagement', 'impression', 'lead_action', 'article_read',
])

const hits = new Map<string, number[]>()
function allow(ip: string, n: number): boolean {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter(t => now - t < RATE_WIN)
  if (recent.length + n > RATE_MAX) { hits.set(ip, recent); return false }
  for (let i = 0; i < n; i++) recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear()
  return true
}

type Obj = Record<string, unknown>
const ID_RE = /^[A-Za-z0-9-]{8,64}$/
const id = (v: unknown) => (typeof v === 'string' && ID_RE.test(v) ? v : null)
function str(v: unknown, max: number): string | null {
  if (v == null) return null
  const s = String(v).trim()
  return s ? s.slice(0, max) : null
}
function int(v: unknown, min: number, max: number): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN
  if (!Number.isFinite(n)) return null
  return Math.min(max, Math.max(min, Math.round(n)))
}
function path(v: unknown): string | null {
  const s = str(v, 500)
  return s && s.startsWith('/') ? s : null
}
function json(v: unknown): Obj | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null
  const s = JSON.stringify(v)
  return s.length <= 1000 ? (v as Obj) : null
}

function deviceType(ua: string): string {
  if (/ipad/i.test(ua)) return 'tablet'
  if (/mobile|android|iphone|ipod/i.test(ua)) return 'mobile'
  return 'desktop'
}
function browser(ua: string): string {
  if (/edg\//i.test(ua)) return 'Edge'
  if (/chrome\//i.test(ua)) return 'Chrome'
  if (/firefox\//i.test(ua)) return 'Firefox'
  if (/safari\//i.test(ua)) return 'Safari'
  if (/opera\//i.test(ua)) return 'Opera'
  return 'Other'
}
function os(ua: string): string {
  if (/windows/i.test(ua)) return 'Windows'
  if (/macintosh|mac os x/i.test(ua)) return 'macOS'
  if (/android/i.test(ua)) return 'Android'
  if (/iphone|ipad|ipod/i.test(ua)) return 'iOS'
  if (/linux/i.test(ua)) return 'Linux'
  return 'Other'
}
function header(req: NextRequest, name: string): string | null {
  const v = req.headers.get(name)
  if (!v) return null
  try { return str(decodeURIComponent(v), 100) } catch { return str(v, 100) }
}

const ok = () => new NextResponse(null, { status: 204 })

export async function POST(req: NextRequest) {
  try {
    const text = await req.text()
    if (text.length > MAX_BODY) return new NextResponse(null, { status: 413 })
    const body = JSON.parse(text) as { e?: unknown }
    const items = Array.isArray(body?.e) ? (body.e as unknown[]).slice(0, MAX_ITEMS) : []
    if (!items.length) return ok()

    const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown'
    if (!allow(ip, items.length)) return new NextResponse(null, { status: 429 })

    const ua = (req.headers.get('user-agent') ?? '').slice(0, 400)
    const geo = {
      country: header(req, 'x-vercel-ip-country'),
      region: header(req, 'x-vercel-ip-country-region'),
      city: header(req, 'x-vercel-ip-city'),
    }
    const device = { device_type: deviceType(ua), browser: browser(ua), os: os(ua) }

    const rows: Record<string, Obj[]> = {
      analytics_events: [], sessions: [], page_views: [], user_journeys: [],
      listing_interactions: [], search_queries: [], outbound_clicks: [],
    }
    const pageExits: Obj[] = []
    const sessionUpdates: Obj[] = []

    for (const raw of items) {
      if (!raw || typeof raw !== 'object') continue
      const it = raw as Obj
      const k = it.k

      if (k === 'event') {
        const type = typeof it.event_type === 'string' && EVENT_TYPES.has(it.event_type) ? it.event_type : null
        if (!type) continue
        rows.analytics_events.push({
          event_type: type,
          site: 'ffnm',
          session_id: id(it.session_id),
          page: str(it.page, 500),
          referrer: str(it.referrer, 500),
          search_query: str(it.search_query, 200),
          listing_id: str(it.listing_id, 64),
          scroll_depth: int(it.scroll_depth, 0, 100),
          active_time: int(it.active_time, 0, 86_400),
          total_time: int(it.total_time, 0, 86_400),
          section: str(it.section, 200),
          article_slug: str(it.article_slug, 200),
          lead_type: str(it.lead_type, 50),
          user_agent: ua || null,
          device_type: device.device_type,
          browser: device.browser,
          country: geo.country,
          city: geo.city,
        })
        continue
      }

      const session_id = id(it.session_id)
      const visitor_id = id(it.visitor_id)
      if (!session_id || !visitor_id) continue
      const ids = { session_id, visitor_id }

      if (k === 'session') {
        rows.sessions.push({
          id: session_id, visitor_id,
          entry_page: path(it.entry_page),
          referrer: str(it.referrer, 500),
          utm_source: str(it.utm_source, 100),
          utm_medium: str(it.utm_medium, 100),
          utm_campaign: str(it.utm_campaign, 100),
          ...device, country: geo.country, city: geo.city,
        })
      } else if (k === 'pv') {
        const page_path = path(it.page_path)
        const step = int(it.step_number, 1, 1000)
        if (!page_path || step == null) continue
        rows.page_views.push({
          ...ids, page_path, step_number: step,
          page_title: str(it.page_title, 300),
          referrer: str(it.referrer, 500),
          utm_source: str(it.utm_source, 100),
          utm_medium: str(it.utm_medium, 100),
          utm_campaign: str(it.utm_campaign, 100),
          screen_width: int(it.screen_width, 0, 20_000),
          screen_height: int(it.screen_height, 0, 20_000),
          ...device, ...geo,
        })
        rows.user_journeys.push({ ...ids, step_number: step, page_path })
      } else if (k === 'pv_exit') {
        const page_path = path(it.page_path)
        const step = int(it.step_number, 1, 1000)
        const duration = int(it.duration_seconds, 0, 86_400)
        if (!page_path || step == null || duration == null) continue
        pageExits.push({
          session_id, page_path, step_number: step,
          duration_seconds: duration,
          scroll_depth: int(it.scroll_depth, 0, 100),
          is_bounce: it.is_bounce === true,
        })
      } else if (k === 'session_exit') {
        const exit_page = path(it.exit_page)
        if (!exit_page) continue
        const upd: Obj = { exit_page }
        const pages = int(it.page_count, 1, 1000)
        if (pages != null) upd.page_count = pages
        if (it.ended === true) upd.ended_at = new Date().toISOString()
        sessionUpdates.push({ session_id, upd })
      } else if (k === 'interaction') {
        const interaction_type = str(it.interaction_type, 50)
        if (!interaction_type) continue
        rows.listing_interactions.push({
          ...ids, interaction_type,
          listing_id: str(it.listing_id, 64),
          listing_name: str(it.listing_name, 200),
          listing_category: str(it.listing_category, 100),
          listing_city: str(it.listing_city, 100),
          metadata: json(it.metadata),
        })
      } else if (k === 'search') {
        const query = str(it.query, 200)
        if (!query) continue
        rows.search_queries.push({
          ...ids, query,
          results_count: int(it.results_count, 0, 100_000),
          clicked_result_id: str(it.clicked_result_id, 64),
          clicked_result_name: str(it.clicked_result_name, 200),
          filters_used: json(it.filters_used),
        })
      } else if (k === 'outbound') {
        const destination_url = str(it.destination_url, 1000)
        if (!destination_url || !/^https?:\/\//i.test(destination_url)) continue
        rows.outbound_clicks.push({
          ...ids, destination_url,
          link_type: str(it.link_type, 50),
          source_page: str(it.source_page, 500),
          listing_id: str(it.listing_id, 64),
        })
      }
    }

    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!key) { console.warn('track: server key is not set in this environment'); return ok() }
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      key,
      { auth: { persistSession: false } },
    )

    const writes: PromiseLike<unknown>[] = []
    for (const [table, list] of Object.entries(rows)) {
      if (!list.length) continue
      writes.push(table === 'sessions'
        ? supabase.from('sessions').upsert(list, { onConflict: 'id', ignoreDuplicates: true })
        : supabase.from(table).insert(list))
    }
    const since6h = new Date(Date.now() - 6 * 3600_000).toISOString()
    for (const x of pageExits.slice(0, 5)) {
      writes.push(supabase.from('page_views')
        .update({ duration_seconds: x.duration_seconds, scroll_depth: x.scroll_depth, is_bounce: x.is_bounce })
        .eq('session_id', x.session_id as string)
        .eq('page_path', x.page_path as string)
        .eq('step_number', x.step_number as number)
        .gte('created_at', since6h))
    }
    const since24h = new Date(Date.now() - 24 * 3600_000).toISOString()
    for (const x of sessionUpdates.slice(0, 2)) {
      writes.push(supabase.from('sessions').update(x.upd as Obj)
        .eq('id', x.session_id as string).gte('created_at', since24h))
    }
    const results = await Promise.allSettled(writes)
    const got = items.map(r => (r && typeof r === 'object' ? String((r as Obj).k) : '?')).join(',')
    const kept = Object.entries(rows).filter(([, l]) => l.length).map(([t, l]) => `${t}=${l.length}`).join(',')
    console.log('track: got', got, '| kept', kept || 'none', '| updates', pageExits.length + sessionUpdates.length, '| writes', writes.length)
    for (const r of results) {
      const err = r.status === 'rejected' ? r.reason : (r.value as { error?: { message?: string } })?.error
      if (err) console.warn('track: write failed', (err as { message?: string })?.message ?? String(err))
    }
  } catch (err) {
    // never break the site, but leave a trace in the logs
    console.warn('track: request failed', err instanceof Error ? err.message : String(err))
  }
  return ok()
}
