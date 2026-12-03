import { createClient } from '@supabase/supabase-js'
import { retryFetch } from '@/lib/retry-fetch'

// Christmas data for the /pasko page: real listings and FENM events from the
// database. Nothing here is made up.

export const FENM_ORIGIN = 'https://www.filipinoeventsnearme.org'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  { global: { fetch: retryFetch } }
)

export type Spot = {
  id: string
  name: string
  slug: string
  city: string | null
  state: string | null
  google_rating: number | string | null
  google_reviews_count: number | null
  review_keywords: string | null
}

export type HolidayEvent = {
  id: string
  title: string
  slug: string
  start_date: string
  city: string | null
  state: string | null
  venue_name: string | null
  category: string | null
}

const SPOT_FIELDS = 'id, name, slug, city, state, google_rating, google_reviews_count, review_keywords'
const BAKERY = 'Bakery, Dessert & Cafe'

// One card per business: the import has a few duplicate rows.
function dedupe(rows: Spot[], limit: number): Spot[] {
  const seen = new Set<string>()
  const out: Spot[] = []
  for (const r of rows) {
    const key = `${r.name.trim().toLowerCase()}|${(r.city ?? '').trim().toLowerCase()}`
    if (seen.has(key)) continue
    if (Number(r.google_rating ?? 0) < 4) continue
    seen.add(key)
    out.push(r)
    if (out.length >= limit) break
  }
  return out
}

export async function getChristmasSpots() {
  const base = () =>
    supabase
      .from('listings')
      .select(SPOT_FIELDS)
      .gte('google_reviews_count', 20)
      .order('google_reviews_count', { ascending: false })

  const [lechon, bakeries, trays] = await Promise.all([
    base().or('name.ilike.%lechon%,review_keywords.ilike.%lechon%').limit(40),
    supabase
      .from('listings')
      .select(`${SPOT_FIELDS}, category_primary, category_secondary`)
      .gte('google_reviews_count', 20)
      .order('google_reviews_count', { ascending: false })
      .or('review_keywords.ilike.%bibingka%,review_keywords.ilike.%puto bumbong%,review_keywords.ilike.%ensaymada%,review_keywords.ilike.%ensaimada%,review_keywords.ilike.%ube%,review_keywords.ilike.%kakanin%')
      .limit(120),
    base()
      .or('review_keywords.ilike.%catering%,review_keywords.ilike.%party tray%,review_keywords.ilike.%trays%,review_keywords.ilike.%bilao%')
      .limit(40),
  ])

  return {
    lechon: dedupe((lechon.data ?? []) as Spot[], 9),
    bakeries: dedupe(
      ((bakeries.data ?? []) as (Spot & { category_primary: string | null; category_secondary: string | null })[]).filter(
        (r) => r.category_primary === BAKERY || r.category_secondary === BAKERY
      ),
      9
    ),
    trays: dedupe((trays.data ?? []) as Spot[], 9),
  }
}

export async function getChristmasEvents(): Promise<HolidayEvent[]> {
  const today = new Date().toISOString().split('T')[0]
  const { data } = await supabase
    .from('fenm_events')
    .select('id, title, slug, start_date, city, state, venue_name, category')
    .eq('status', 'active')
    .gte('start_date', today)
    .lte('start_date', `${new Date().getFullYear() + (new Date().getMonth() === 0 ? 0 : 1)}-01-10`)
    .or('title.ilike.%simbang%,title.ilike.%parol%,title.ilike.%christmas%,title.ilike.%noche buena%,title.ilike.%pasko%,title.ilike.%lantern%,title.ilike.%misa de gallo%,title.ilike.%panunuluyan%')
    .order('start_date', { ascending: true })
    .limit(30)
  return (data ?? []) as HolidayEvent[]
}

export function formatDate(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

