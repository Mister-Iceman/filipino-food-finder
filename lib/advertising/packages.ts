/**
 * FilAm Network advertising: the one authoritative package configuration.
 *
 * The same file lives in both repositories (FFNM: lib/advertising, FENM:
 * src/lib/advertising). Change it in both places and bump AD_CONFIG_VERSION.
 *
 * Release A (Dec 2026): information pages only. Nothing here can be bought
 * yet. availability.ts refuses every paid checkout on the server.
 *
 * Confidential negotiation rates (seasonal and corporate) are deliberately
 * NOT stored here: the FFNM repository is public and this file is sent to
 * browsers. Keep those rates in a server-only store (Release E).
 *
 * All prices are in whole cents and exclude applicable taxes.
 */

export const AD_CONFIG_VERSION = '2026-12-05.release-a.2'

export type Site = 'ffnm' | 'fenm'
export type Currency = 'USD' | 'CAD'
export type Market = 'US' | 'CA'
export type Billing = 'monthly' | 'per_event' | 'custom'
export type CoverageId = 'local' | 'regional' | 'national' | 'article' | 'custom'

export type Money = { USD: number | null; CAD: number | null } // cents; null = custom quote

export type Product = {
  /** Stable internal id. Never rename: records and Stripe metadata use it. */
  id: string
  /** Older internal ids this product answers to (existing records). */
  legacyIds: string[]
  site: Site
  name: string
  /** primary = one of the three main cards on a site's Advertise page */
  tier: 'primary' | 'addon' | 'sponsorship'
  billing: Billing
  prices: Money
  /** Show "From" before the price */
  priceFrom?: boolean
  foundingEligible: boolean
  coverage: CoverageId
  /** Event campaigns: run at most this many days, or until the event ends */
  maxCampaignDays?: number
  photos?: number
  headline: string
  summary: string
  whoFor: string
  /** Anchor id on /advertise/guide */
  guideAnchor: string
}

// ── Promotions ──────────────────────────────────────────────────────────────

export const FOUNDING_PROMOTION = {
  percentOff: 30,
  /** FFNM monthly packages: founding rate lasts this many paid months, then standard. */
  ffnmMonths: 12,
  /**
   * Founding enrollment window, in days. It starts only on the date the owner
   * approves for paid enrollment, never because a page was published.
   * FFNM: the rate is locked in by enrolling during the window.
   * FENM: the rate applies to eligible event purchases made during the window.
   */
  enrollmentWindowDays: 90,
  /** ISO date (YYYY-MM-DD) paid enrollment opened. null = not started. */
  enrollmentOpens: null as string | null,
  stacksWithOtherDiscounts: false,
} as const

/** Last day of the founding enrollment window, or null while it hasn't started. */
export function foundingEnrollmentCloses(opens: string | null = FOUNDING_PROMOTION.enrollmentOpens): string | null {
  if (!opens || !/^\d{4}-\d{2}-\d{2}$/.test(opens)) return null
  const d = new Date(`${opens}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + FOUNDING_PROMOTION.enrollmentWindowDays - 1)
  return d.toISOString().slice(0, 10)
}

/**
 * Refund and cancellation policy (owner decision, Dec 5, 2026). One source for
 * the Advertise page, guide, FAQs, terms and, later, checkout disclosures.
 */
export const REFUND_POLICY: { id: string; text: string }[] = [
  { id: 'before-activation', text: 'If you cancel before your campaign starts and you have already paid, you get a full refund.' },
  { id: 'after-activation', text: 'After your campaign starts, we generally do not give refunds for voluntary cancellation or because you are unhappy with how the ad performed.' },
  { id: 'billing-errors', text: 'We refund duplicate or incorrect charges.' },
  { id: 'our-failure', text: 'If we materially fail to deliver what you paid for, we give an appropriate refund, credit or campaign extension.' },
  { id: 'event-cancelled', text: 'If you cancel your event, we stop advertising it. Cancelling an event does not automatically mean a refund.' },
  { id: 'monthly-cancel', text: 'Cancelling a monthly package stops future charges. Your ad keeps running until the end of the period you already paid for.' },
  { id: 'law', text: 'We honor any refund rights you have under applicable law and any written agreement we have with you.' },
]

export const CROSS_NETWORK_DISCOUNT = {
  percentOff: 15,
  /** Mixed recurring/one-time automation stays off until the owner approves invoice timing. */
  automationEnabled: false,
  stacksWithFounding: false, // the greater eligible discount applies
  excludes: ['fenm_community_boost', 'ffnm_national_partner', 'ffnm_national_partner_kb', 'fenm_business_sponsor', 'fenm_corporate'],
} as const

export const COMMUNITY_DISCOUNT = {
  percentOff: 50,
  appliesTo: 'fenm_local_boost',
  stacksWithFounding: false,
} as const

// ── Geography ───────────────────────────────────────────────────────────────

export const LOCAL_RADIUS = {
  ffnm: { miles: 25, km: 40 },
  fenm: { miles: 50, km: 80 },
} as const

export const MARKETS: { id: Market; name: string; currency: Currency; regionWord: string }[] = [
  { id: 'US', name: 'United States', currency: 'USD', regionWord: 'state' },
  { id: 'CA', name: 'Canada', currency: 'CAD', regionWord: 'province' },
]

// ── Products ────────────────────────────────────────────────────────────────

export const PRODUCTS: Product[] = [
  // FFNM primary monthly packages
  {
    id: 'ffnm_local_hero', legacyIds: ['local', 'featured'], site: 'ffnm', name: 'Local Hero',
    tier: 'primary', billing: 'monthly', prices: { USD: 2900, CAD: 3900 },
    foundingEligible: true, coverage: 'local', photos: 5,
    headline: 'Reach customers near your business.',
    summary: 'For restaurants, bakeries, grocery stores, food trucks and other eligible food businesses that want to reach nearby customers.',
    whoFor: 'A single food business that mostly serves people from its own city and nearby towns.',
    guideAnchor: 'local-hero',
  },
  {
    id: 'ffnm_regional_spotlight', legacyIds: ['regional'], site: 'ffnm', name: 'Regional Spotlight',
    tier: 'primary', billing: 'monthly', prices: { USD: 7900, CAD: 10900 },
    foundingEligible: true, coverage: 'regional', photos: 5,
    headline: 'Help more people across your state discover your business.',
    summary: 'Includes local advertising plus broader state or province advertising eligibility.',
    whoFor: 'Destination restaurants, bakeries that ship or cater, and businesses people travel to.',
    guideAnchor: 'regional-spotlight',
  },
  {
    id: 'ffnm_regional_kb', legacyIds: ['regional_kb'], site: 'ffnm', name: 'Regional + Food & Culture',
    tier: 'primary', billing: 'monthly', prices: { USD: 10900, CAD: 14900 },
    foundingEligible: true, coverage: 'regional', photos: 5,
    headline: 'Promote your business alongside Filipino food and culture.',
    summary: 'Includes regional advertising plus sponsorship of one relevant existing Food & Culture article.',
    whoFor: 'Businesses known for a signature dish or tradition that want to be seen next to the story behind it.',
    guideAnchor: 'regional-kb',
  },
  // FFNM additional products
  {
    id: 'ffnm_additional_location', legacyIds: [], site: 'ffnm', name: 'Additional featured location',
    tier: 'addon', billing: 'monthly', prices: { USD: 1900, CAD: 2600 },
    foundingEligible: false, coverage: 'local', photos: 5,
    headline: 'Add another location of the same business.',
    summary: 'Covers one more location at the Local Hero level. Regional and article benefits are not included.',
    whoFor: 'Businesses with two or more locations.',
    guideAnchor: 'additional-locations',
  },
  {
    id: 'ffnm_heritage_sponsor', legacyIds: ['heritage'], site: 'ffnm', name: 'Heritage Sponsor',
    tier: 'sponsorship', billing: 'monthly', prices: { USD: 7900, CAD: 10900 },
    foundingEligible: false, coverage: 'article',
    headline: 'Sponsor a Food & Culture article.',
    summary: 'A labeled sponsor position alongside one existing Food & Culture article. No control over the article itself.',
    whoFor: 'Brands and businesses that want to support Filipino food heritage content.',
    guideAnchor: 'heritage-sponsor',
  },
  {
    id: 'ffnm_national_partner', legacyIds: ['national'], site: 'ffnm', name: 'National Partner',
    tier: 'sponsorship', billing: 'custom', prices: { USD: null, CAD: null },
    foundingEligible: false, coverage: 'national',
    headline: 'Countrywide presence for brands.',
    summary: 'Custom campaigns in one country per campaign. The United States and Canada are separate markets.',
    whoFor: 'National brands, chains and distributors.',
    guideAnchor: 'national-partner',
  },
  {
    id: 'ffnm_national_partner_kb', legacyIds: ['national_kb'], site: 'ffnm', name: 'National Partner + Food & Culture',
    tier: 'sponsorship', billing: 'custom', prices: { USD: null, CAD: null },
    foundingEligible: false, coverage: 'national',
    headline: 'National presence plus Food & Culture sponsorship.',
    summary: 'A custom national campaign combined with Food & Culture article sponsorship.',
    whoFor: 'National brands tied to Filipino food traditions.',
    guideAnchor: 'national-partner-kb',
  },
  // FENM primary event packages
  {
    id: 'fenm_local_boost', legacyIds: ['boost'], site: 'fenm', name: 'Local Boost',
    tier: 'primary', billing: 'per_event', prices: { USD: 2500, CAD: 3400 },
    foundingEligible: true, coverage: 'local', maxCampaignDays: 30, photos: 3,
    headline: 'Reach people near your event.',
    summary: 'Promote your event in your city and surrounding communities within approximately 50 miles.',
    whoFor: 'Most community events: fiestas, parish celebrations, food fairs, dances and fundraisers.',
    guideAnchor: 'local-boost',
  },
  {
    // Internal id stays "spotlight" (was City Spotlight) for existing records.
    id: 'fenm_regional_spotlight', legacyIds: ['spotlight'], site: 'fenm', name: 'Regional Spotlight',
    tier: 'primary', billing: 'per_event', prices: { USD: 4900, CAD: 6700 },
    foundingEligible: true, coverage: 'regional', maxCampaignDays: 30, photos: 3,
    headline: 'Reach people across your state or province.',
    summary: 'For events that may attract visitors from multiple cities and communities.',
    whoFor: 'Festivals, concerts, conventions and pageants that draw people from across a state or province.',
    guideAnchor: 'regional-spotlight-event',
  },
  {
    id: 'fenm_headliner', legacyIds: ['headliner'], site: 'fenm', name: 'Headliner',
    tier: 'primary', billing: 'per_event', prices: { USD: 7900, CAD: 10900 },
    foundingEligible: true, coverage: 'national', maxCampaignDays: 30, photos: 3,
    headline: 'Give your event premium nationwide exposure.',
    summary: 'Includes regional advertising plus countrywide eligibility and a dedicated premium homepage position, subject to availability.',
    whoFor: 'Touring shows, national conventions and major festivals.',
    guideAnchor: 'headliner',
  },
  // FENM additional products
  {
    id: 'fenm_community_boost', legacyIds: ['community'], site: 'fenm', name: 'Community rate for Local Boost',
    tier: 'addon', billing: 'per_event', prices: { USD: 1250, CAD: 1700 },
    foundingEligible: false, coverage: 'local', maxCampaignDays: 30, photos: 3,
    headline: '50% off Local Boost for community organizations.',
    summary: 'Exactly the same benefits as Local Boost, for eligible nonprofits, churches, student groups and cultural organizations.',
    whoFor: 'Nonprofit, church, student and noncommercial cultural organizers.',
    guideAnchor: 'community-rate',
  },
  {
    id: 'fenm_business_sponsor', legacyIds: [], site: 'fenm', name: 'Business Sponsor',
    tier: 'sponsorship', billing: 'monthly', prices: { USD: 7900, CAD: 10900 }, priceFrom: true,
    foundingEligible: false, coverage: 'custom',
    headline: 'Monthly sponsorship for businesses that serve the community.',
    summary: 'A labeled monthly sponsor presence on Filipino Events Near Me. Scope agreed before any payment.',
    whoFor: 'Local businesses, professionals and services that want steady visibility with event-goers.',
    guideAnchor: 'business-sponsor',
  },
  {
    id: 'fenm_corporate', legacyIds: [], site: 'fenm', name: 'Corporate sponsorship',
    tier: 'sponsorship', billing: 'custom', prices: { USD: null, CAD: null },
    foundingEligible: false, coverage: 'custom',
    headline: 'Custom sponsorships, including seasonal campaigns.',
    summary: 'Tailored packages across one or both websites, including seasonal campaigns such as Pasko.',
    whoFor: 'Corporate brands, media partners and seasonal sponsors.',
    guideAnchor: 'corporate',
  },
]

export function product(id: string): Product {
  const p = PRODUCTS.find((x) => x.id === id || x.legacyIds.includes(id))
  if (!p) throw new Error(`Unknown advertising product: ${id}`)
  return p
}

export function primaryProducts(site: Site): Product[] {
  return PRODUCTS.filter((p) => p.site === site && p.tier === 'primary')
}

// ── Prices ──────────────────────────────────────────────────────────────────

/** Founding price in cents, or null when the product has no founding rate. */
export function foundingCents(p: Product, currency: Currency): number | null {
  const base = p.prices[currency]
  if (base == null || !p.foundingEligible) return null
  return Math.round((base * (100 - FOUNDING_PROMOTION.percentOff)) / 100)
}

export function money(cents: number | null, currency: Currency = 'USD', opts: { code?: boolean } = {}): string {
  if (cents == null) return 'Custom'
  const whole = cents % 100 === 0
  const s = `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`
  return opts.code ? `${s} ${currency}` : s
}

export function cadence(p: Product): string {
  if (p.billing === 'monthly') return '/month'
  if (p.billing === 'per_event') return '/event'
  return ''
}

export function priceLabel(p: Product, currency: Currency = 'USD'): string {
  const cents = p.prices[currency]
  if (cents == null) return 'Custom quote'
  return `${p.priceFrom ? 'From ' : ''}${money(cents, currency)}${cadence(p)}`
}

/** Lowest standard and founding USD price among a site's three main packages. */
export function startingPrices(site: Site): { standard: number; founding: number; cadence: string } {
  const ps = primaryProducts(site).filter((p) => p.prices.USD != null)
  const cheapest = ps.reduce((a, b) => ((b.prices.USD ?? 0) < (a.prices.USD ?? 0) ? b : a))
  return { standard: cheapest.prices.USD as number, founding: foundingCents(cheapest, 'USD') ?? (cheapest.prices.USD as number), cadence: cadence(cheapest) }
}

// ── What each package includes (customer-facing matrices) ───────────────────

export type MatrixRow = { label: string; values: Record<string, boolean | string> }

export const FFNM_MATRIX: MatrixRow[] = [
  { label: 'Sponsored business card, clearly labeled', values: { ffnm_local_hero: true, ffnm_regional_spotlight: true, ffnm_regional_kb: true } },
  { label: 'Up to five business photos', values: { ffnm_local_hero: true, ffnm_regional_spotlight: true, ffnm_regional_kb: true } },
  { label: 'Relevant local city guides', values: { ffnm_local_hero: true, ffnm_regional_spotlight: true, ffnm_regional_kb: true } },
  { label: 'Relevant local directory searches', values: { ffnm_local_hero: true, ffnm_regional_spotlight: true, ffnm_regional_kb: true } },
  { label: 'Homepage: Near You', values: { ffnm_local_hero: true, ffnm_regional_spotlight: true, ffnm_regional_kb: true } },
  { label: 'Homepage: Across Your State or Province', values: { ffnm_local_hero: false, ffnm_regional_spotlight: true, ffnm_regional_kb: true } },
  { label: 'Statewide or province-wide search and discovery', values: { ffnm_local_hero: false, ffnm_regional_spotlight: true, ffnm_regional_kb: true } },
  { label: 'Sponsor spot on one relevant Food & Culture article', values: { ffnm_local_hero: false, ffnm_regional_spotlight: false, ffnm_regional_kb: true } },
  { label: 'Monthly report on views and clicks (when enrollment opens)', values: { ffnm_local_hero: true, ffnm_regional_spotlight: true, ffnm_regional_kb: true } },
  { label: 'Renews monthly until you cancel', values: { ffnm_local_hero: true, ffnm_regional_spotlight: true, ffnm_regional_kb: true } },
]

export const FENM_MATRIX: MatrixRow[] = [
  { label: 'Sponsored event card, clearly labeled', values: { fenm_local_boost: true, fenm_regional_spotlight: true, fenm_headliner: true } },
  { label: 'Up to three event photos', values: { fenm_local_boost: true, fenm_regional_spotlight: true, fenm_headliner: true } },
  { label: 'Relevant local event pages', values: { fenm_local_boost: true, fenm_regional_spotlight: true, fenm_headliner: true } },
  { label: 'Relevant event searches', values: { fenm_local_boost: true, fenm_regional_spotlight: true, fenm_headliner: true } },
  { label: 'Homepage: Near You', values: { fenm_local_boost: true, fenm_regional_spotlight: true, fenm_headliner: true } },
  { label: 'Homepage: Across Your State or Province', values: { fenm_local_boost: false, fenm_regional_spotlight: true, fenm_headliner: true } },
  { label: 'Statewide or province-wide event discovery', values: { fenm_local_boost: false, fenm_regional_spotlight: true, fenm_headliner: true } },
  { label: 'Countrywide advertising eligibility', values: { fenm_local_boost: false, fenm_regional_spotlight: false, fenm_headliner: true } },
  { label: 'Top Homepage Spotlight (one per country at a time)', values: { fenm_local_boost: false, fenm_regional_spotlight: false, fenm_headliner: true } },
  { label: 'End-of-campaign report on views and clicks (when enrollment opens)', values: { fenm_local_boost: true, fenm_regional_spotlight: true, fenm_headliner: true } },
  { label: 'Runs up to 30 days, or until your event ends', values: { fenm_local_boost: true, fenm_regional_spotlight: true, fenm_headliner: true } },
]

// ── Placements (customer-facing names) ──────────────────────────────────────

export const PLACEMENTS = {
  home_near_you: { name: 'Homepage: Near You', body: 'A sponsored section on the homepage showing ads relevant to where the visitor is browsing.' },
  home_region: { name: 'Homepage: Across Your State or Province', body: 'A separate sponsored homepage position for regional advertisers, shown to visitors browsing their state or province. Not nationwide.' },
  regional_discovery: { name: 'Statewide or Province-wide Search & Discovery', body: 'Labeled sponsored sections on relevant state and discovery pages beyond the local area. Distant businesses and events never appear as ordinary nearby results.' },
  headliner_spot: { name: 'Top Homepage Spotlight', body: 'A dedicated premium FENM homepage position for Headliner events: one per country during overlapping dates.' },
  kb_article: { name: 'Food & Culture Article Sponsorship', body: 'A labeled sponsor position next to one relevant Food & Culture article. No control over the article itself.' },
} as const

// ── Inventory and operations (configurable proposals, used from Release B) ──

export const INVENTORY = {
  localMarketCapacity: 4,
  localMaxDisplayed: 2,
  regionalPoolCapacity: 6,
  regionalMaxDisplayed: 3,
  kbArticleCapacity: 1,
  headlinerPerCountry: 1,
  seasonalPresentingPerPage: 1,
} as const

export const OPERATIONS = {
  approvedReservationHours: 48,
  abandonedApplicationDays: 7,
  failedPaymentGraceDays: 3,
  renewalReminderDays: 5,
  viewableImpressionRule: 'At least 50% of the ad visible for one continuous second',
} as const

/** Customer experience principle (owner wording, Dec 5, 2026). */
export const CUSTOMER_PRINCIPLE =
  "Choose your package. Show us what you're promoting. See exactly where it will appear. Approve it. Pay. We handle the rest."

/** Advertiser workflow, in order (owner wording, Dec 5, 2026). */
export const APPROVAL_WORKFLOW = [
  'You select a package and submit your photos, description and links.',
  'Our system generates previews of your ad in each position it will appear.',
  'We review and approve the submitted advertisement.',
  'You approve the final preview.',
  'You pay securely.',
  'Your campaign starts on the agreed schedule.',
  'Our system manages delivery and reporting.',
] as const
