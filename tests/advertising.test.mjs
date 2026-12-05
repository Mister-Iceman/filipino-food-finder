import test from 'node:test'
import assert from 'node:assert/strict'
const dir = process.env.AD_JS_DIR
const pk = await import(`${dir}/packages.js`)
const av = await import(`${dir}/availability.js`)
const rc = await import(`${dir}/recommend.js`)
const fq = await import(`${dir}/faq.js`)

test('standard USD/CAD prices match the approved table', () => {
  const want = {
    ffnm_local_hero: [2900, 3900], ffnm_regional_spotlight: [7900, 10900], ffnm_regional_kb: [10900, 14900],
    ffnm_additional_location: [1900, 2600], ffnm_heritage_sponsor: [7900, 10900],
    fenm_local_boost: [2500, 3400], fenm_regional_spotlight: [4900, 6700], fenm_headliner: [7900, 10900],
    fenm_community_boost: [1250, 1700], fenm_business_sponsor: [7900, 10900],
  }
  for (const [id, [usd, cad]] of Object.entries(want)) {
    const p = pk.product(id)
    assert.equal(p.prices.USD, usd, id); assert.equal(p.prices.CAD, cad, id)
  }
  for (const id of ['ffnm_national_partner', 'ffnm_national_partner_kb', 'fenm_corporate']) {
    assert.equal(pk.product(id).prices.USD, null)
  }
})

test('founding USD prices are 30% off and match the spec', () => {
  const want = { ffnm_local_hero: 2030, ffnm_regional_spotlight: 5530, ffnm_regional_kb: 7630, fenm_local_boost: 1750, fenm_regional_spotlight: 3430, fenm_headliner: 5530 }
  for (const [id, c] of Object.entries(want)) assert.equal(pk.foundingCents(pk.product(id), 'USD'), c, id)
  for (const id of ['ffnm_additional_location', 'ffnm_heritage_sponsor', 'fenm_community_boost', 'fenm_business_sponsor', 'fenm_corporate', 'ffnm_national_partner']) {
    assert.equal(pk.foundingCents(pk.product(id), 'USD'), null, id)
  }
})

test('community rate is exactly 50% of Local Boost', () => {
  const b = pk.product('fenm_local_boost'), c = pk.product('fenm_community_boost')
  assert.equal(c.prices.USD, b.prices.USD / 2)
  assert.equal(c.prices.CAD, b.prices.CAD / 2)
})

test('three primary packages per site; legacy ids resolve', () => {
  assert.deepEqual(pk.primaryProducts('ffnm').map((p) => p.id), ['ffnm_local_hero', 'ffnm_regional_spotlight', 'ffnm_regional_kb'])
  assert.deepEqual(pk.primaryProducts('fenm').map((p) => p.id), ['fenm_local_boost', 'fenm_regional_spotlight', 'fenm_headliner'])
  assert.equal(pk.product('spotlight').id, 'fenm_regional_spotlight')
  assert.equal(pk.product('featured').id, 'ffnm_local_hero')
  assert.equal(pk.product('spotlight').name, 'Regional Spotlight')
})

test('event campaigns max 30 days; founding not lifetime; cross-network automation off', () => {
  for (const p of pk.primaryProducts('fenm')) assert.equal(p.maxCampaignDays, 30)
  assert.equal(pk.FOUNDING_PROMOTION.ffnmMonths, 12)
  assert.equal(pk.FOUNDING_PROMOTION.enrollmentOpens, null)
  assert.equal(pk.FOUNDING_PROMOTION.stacksWithOtherDiscounts, false)
  assert.equal(pk.CROSS_NETWORK_DISCOUNT.automationEnabled, false)
})

test('no confidential rate appears anywhere in the public config', () => {
  const all = JSON.stringify(pk)
  for (const cents of [29900, 24900, 44900, 99900, 50000, 68500]) {
    assert.ok(!JSON.stringify(pk.PRODUCTS).includes(`:${cents}`), `found ${cents}`)
  }
  assert.ok(!/Pasko.*\$\d/.test(all))
})

test('money formatting', () => {
  assert.equal(pk.money(2030), '$20.30'); assert.equal(pk.money(2900), '$29'); assert.equal(pk.money(null), 'Custom')
  assert.equal(pk.money(10900, 'CAD', { code: true }), '$109 CAD')
})

test('every purchase is refused in Release A, in both markets and any currency', () => {
  assert.equal(av.allSalesClosed(), true)
  for (const p of pk.PRODUCTS) {
    for (const market of ['US', 'CA', 'us', '', null, 'MX']) {
      for (const currency of ['USD', 'CAD', undefined]) {
        const r = av.canPurchase({ productId: p.id, market, currency, billingCountry: 'US', visitorCountry: 'US' })
        assert.equal(r.ok, false, `${p.id} ${market} ${currency}`)
      }
    }
  }
  assert.equal(av.canPurchase({ productId: 'boost', market: 'US' }).ok, false)
})

test('when a product and US open, Canada still cannot buy (USD or US market)', () => {
  av.PRODUCT_SALES_OPEN.fenm_local_boost = true
  av.MARKET_SALES_OPEN.US = true
  try {
    assert.equal(av.canPurchase({ productId: 'fenm_local_boost', market: 'US', currency: 'USD', billingCountry: 'US' }).ok, true)
    assert.equal(av.canPurchase({ productId: 'fenm_local_boost', market: 'CA', currency: 'USD' }).code, 'market_closed')
    assert.equal(av.canPurchase({ productId: 'fenm_local_boost', market: 'US', billingCountry: 'CA' }).code, 'market_mismatch')
    assert.equal(av.canPurchase({ productId: 'fenm_local_boost', market: 'US', visitorCountry: 'CA' }).code, 'market_mismatch')
    assert.equal(av.canPurchase({ productId: 'fenm_local_boost', market: 'US', currency: 'CAD' }).code, 'currency_mismatch')
    assert.equal(av.canPurchase({ productId: 'fenm_headliner', market: 'US' }).code, 'not_open')
  } finally {
    av.PRODUCT_SALES_OPEN.fenm_local_boost = false
    av.MARKET_SALES_OPEN.US = false
  }
})

test('recommender picks sensible packages', () => {
  const r = (o) => rc.recommend({ promoting: 'food_business', market: 'US', count: 1, reach: 'nearby', cultural: false, bothSites: false, community: false, ...o }).product.id
  assert.equal(r({}), 'ffnm_local_hero')
  assert.equal(r({ reach: 'state' }), 'ffnm_regional_spotlight')
  assert.equal(r({ reach: 'state', cultural: true }), 'ffnm_regional_kb')
  assert.equal(r({ promoting: 'event' }), 'fenm_local_boost')
  assert.equal(r({ promoting: 'event', community: true }), 'fenm_community_boost')
  assert.equal(r({ promoting: 'event', reach: 'state' }), 'fenm_regional_spotlight')
  assert.equal(r({ promoting: 'event', reach: 'national' }), 'fenm_headliner')
  const multi = rc.recommend({ promoting: 'food_business', market: 'US', count: 3, reach: 'nearby', cultural: false, bothSites: false, community: false })
  assert.ok(multi.notes.some((n) => n.includes('$19')), multi.notes.join(' | '))
})

test('FAQ covers the required topics and never says founding is for life', () => {
  for (const site of ['ffnm', 'fenm']) {
    const f = fq.buildFaq(site)
    assert.ok(f.length >= 22)
    const text = JSON.stringify(f.map((x) => x.a))
    assert.ok(!/for life|locked in|lifetime rate/i.test(text.replace('not lifetime', '')))
    assert.ok(/Canada/.test(text))
    assert.equal(new Set(f.map((x) => x.id)).size, f.length)
  }
})

test('founding window: 90 days, not started, close date derived only once it opens', () => {
  assert.equal(pk.FOUNDING_PROMOTION.enrollmentWindowDays, 90)
  assert.equal(pk.FOUNDING_PROMOTION.enrollmentOpens, null)
  assert.equal(pk.foundingEnrollmentCloses(), null)
  assert.equal(pk.foundingEnrollmentCloses('2027-01-01'), '2027-03-31')
  assert.equal(pk.foundingEnrollmentCloses('not a date'), null)
  assert.equal(pk.FOUNDING_PROMOTION.ffnmMonths, 12)
  assert.equal(pk.FOUNDING_PROMOTION.stacksWithOtherDiscounts, false)
})

test('starting prices for the hero match the owner figures', () => {
  assert.deepEqual(pk.startingPrices('ffnm'), { standard: 2900, founding: 2030, cadence: '/month' })
  assert.deepEqual(pk.startingPrices('fenm'), { standard: 2500, founding: 1750, cadence: '/event' })
  assert.equal(pk.money(2030), '$20.30')
  assert.equal(pk.money(1750), '$17.50')
})

test('public rename keeps the internal id; CAD rates stay in config', () => {
  const kb = pk.product('regional_kb')
  assert.equal(kb.id, 'ffnm_regional_kb')
  assert.equal(kb.name, 'Regional + Food & Culture')
  for (const p of pk.PRODUCTS) assert.ok(!/Cultural KB/.test(p.name), p.id)
  assert.equal(pk.product('ffnm_local_hero').prices.CAD, 3900)
  assert.equal(pk.product('fenm_local_boost').prices.CAD, 3400)
})

test('refund policy has every owner point and the FAQ uses it on both sites', () => {
  const ids = pk.REFUND_POLICY.map((r) => r.id)
  for (const id of ['before-activation', 'after-activation', 'billing-errors', 'our-failure', 'event-cancelled', 'monthly-cancel', 'law']) assert.ok(ids.includes(id), id)
  for (const site of ['ffnm', 'fenm']) {
    const faq = fq.buildFaq(site)
    const refunds = faq.find((f) => f.id === 'refunds')
    assert.ok(refunds && refunds.a.includes('full refund'), site)
    assert.ok(!faq.some((f) => /no refunds? (are|is) available|non-refundable/i.test(f.a)), site)
    assert.ok(faq.find((f) => f.id === 'founding').a.includes('90 days'), site)
  }
  assert.ok(fq.buildFaq('fenm').find((f) => f.id === 'refunds').a.includes('cancel your event'))
  assert.ok(!fq.buildFaq('ffnm').find((f) => f.id === 'refunds').a.includes('cancel your event'))
})
