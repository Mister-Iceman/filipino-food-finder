import Link from 'next/link'
import {
  COMMUNITY_DISCOUNT, CROSS_NETWORK_DISCOUNT, FENM_MATRIX, FFNM_MATRIX, FOUNDING_PROMOTION,
  INVENTORY, LOCAL_RADIUS, OPERATIONS, PLACEMENTS, PRODUCTS, REFUND_POLICY,
  cadence, foundingCents, money, primaryProducts, product, type Product,
} from '@/lib/advertising/packages'
import { FoundingBanner } from './AdvertiseLanding'
import type { AdTheme } from './theme'

function H2({ id, children, theme }: { id: string; children: React.ReactNode; theme: AdTheme }) {
  return <h2 id={id} className="scroll-mt-24 pt-10 text-2xl font-extrabold" style={{ color: theme.ink }}>{children}</h2>
}

function priceLines(p: Product): string[] {
  if (p.prices.USD == null) return ['Custom quote, agreed before any payment']
  const f = foundingCents(p, 'USD')
  const lines = [`Standard: ${p.priceFrom ? 'from ' : ''}${money(p.prices.USD)} USD${cadence(p)}`]
  if (f != null) {
    lines.push(p.billing === 'monthly'
      ? `Founding rate: ${money(f)} USD${cadence(p)} for the first ${FOUNDING_PROMOTION.ffnmMonths} months of paid service if you enroll during the founding window, then ${money(p.prices.USD)} USD${cadence(p)}`
      : `Founding rate: ${money(f)} USD${cadence(p)} on events purchased during the founding window`)
  }
  return lines
}

function coverage(p: Product): string {
  const r = LOCAL_RADIUS[p.site]
  switch (p.coverage) {
    case 'local': return `Local: the ${p.site === 'ffnm' ? 'business' : 'event'}'s city plus nearby areas within about ${r.miles} miles in the same country.`
    case 'regional': return 'Regional: local coverage plus the whole state or province, on designated regional positions.'
    case 'national': return p.site === 'fenm'
      ? 'Regional coverage plus eligibility for countrywide positions in one country, and the Top Homepage Spotlight.'
      : 'National: one country per campaign. The US and Canada are separate markets.'
    case 'article': return 'One relevant Food & Culture article, wherever its readers are.'
    default: return 'Agreed with you before any payment.'
  }
}

function positions(p: Product): string[] {
  const m = p.site === 'ffnm' ? FFNM_MATRIX : FENM_MATRIX
  const key = p.id === 'fenm_community_boost' ? 'fenm_local_boost' : p.id
  return m.filter((row) => row.values[key] === true).map((row) => row.label)
}

function ProductBlock({ p, theme }: { p: Product; theme: AdTheme }) {
  const pos = positions(p)
  return (
    <article id={p.guideAnchor} aria-labelledby={`${p.guideAnchor}-h`} className="scroll-mt-24 rounded-2xl bg-white p-6 shadow-sm" style={{ border: '1px solid #E5E7EB' }}>
      <h3 id={`${p.guideAnchor}-h`} className="text-xl font-bold" style={{ color: theme.ink }}>{p.name}</h3>
      <p className="mt-1 font-semibold text-gray-900">{p.headline}</p>
      <p className="mt-2 text-sm text-gray-700">{p.summary}</p>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="font-semibold text-gray-900">Who it&apos;s for</dt><dd className="text-gray-700">{p.whoFor}</dd></div>
        <div><dt className="font-semibold text-gray-900">Price (excludes any applicable taxes)</dt><dd className="text-gray-700">{priceLines(p).map((l) => <span key={l} className="block">{l}</span>)}</dd></div>
        <div><dt className="font-semibold text-gray-900">Coverage</dt><dd className="text-gray-700">{coverage(p)}</dd></div>
        <div><dt className="font-semibold text-gray-900">How long it runs</dt><dd className="text-gray-700">
          {p.billing === 'monthly' ? 'Monthly. Renews each month until you cancel.'
            : p.billing === 'per_event' ? `Up to ${p.maxCampaignDays} days, or until the event ends, whichever comes first. If your event ends sooner, the actual dates are shown before you pay.`
            : 'Agreed with you.'}
        </dd></div>
        {pos.length > 0 && (
          <div className="sm:col-span-2"><dt className="font-semibold text-gray-900">Where it appears</dt>
            <dd><ul className="mt-1 grid gap-1 text-gray-700 sm:grid-cols-2">{pos.map((l) => <li key={l}>✓ {l}</li>)}</ul></dd>
          </div>
        )}
      </dl>
    </article>
  )
}

export default function AdvertiseGuide({ theme }: { theme: AdTheme }) {
  const ffnm = theme.site === 'ffnm'
  const mine = PRODUCTS.filter((p) => p.site === theme.site)
  const others = primaryProducts(ffnm ? 'fenm' : 'ffnm')
  const r = LOCAL_RADIUS[theme.site]
  const boost = product('fenm_local_boost')
  const community = product('fenm_community_boost')
  const extra = product('ffnm_additional_location')

  const toc: [string, string][] = [
    ['products', 'Every package and price'],
    ['founding', 'Founding rates'],
    ['coverage', 'Geographic coverage'],
    ['placements', 'Where ads appear'],
    ['appearance', 'Desktop and mobile'],
    ['rotation', 'Shared and dedicated positions'],
    ['duration', 'Campaign length'],
    ['creative', 'What to send us'],
    ['process', 'Approval and payment'],
    ...(ffnm ? [['additional-locations-info', 'Additional locations'] as [string, string]] : []),
    ['community-info', 'Community discount'],
    ['reporting', 'Reporting'],
    ['renewal', 'Renewal'],
    ['cancellation', 'Cancellation and refunds'],
    ['limitations', 'What advertising does not do'],
    ['countries', 'Country availability'],
    ['other-site', `Advertising on ${theme.otherSiteName}`],
  ]

  return (
    <main className="bg-white">
      <section style={{ background: `linear-gradient(135deg, ${theme.ink} 0%, ${theme.primary} 100%)` }}>
        <div className="mx-auto max-w-4xl px-4 py-12 text-white">
          <p className="text-sm font-semibold"><Link href="/advertise" className="underline" style={{ color: theme.gold }}>Advertise</Link> / Guide</p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Advertising guide</h1>
          <p className="mt-3 max-w-2xl text-white/90">Everything about advertising on {theme.siteName} in one place: every package, price, position and policy, in plain English.</p>
          <div className="mt-5"><FoundingBanner theme={theme} /></div>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 pb-20">
        <nav aria-label="Guide contents" className="mt-8 rounded-2xl p-5" style={{ background: theme.surface }}>
          <p className="font-bold" style={{ color: theme.ink }}>Contents</p>
          <ol className="mt-2 grid list-decimal gap-1 pl-5 text-sm sm:grid-cols-2">
            {toc.map(([id, label]) => <li key={id}><a href={`#${id}`} className="underline-offset-2 hover:underline" style={{ color: theme.primary }}>{label}</a></li>)}
          </ol>
        </nav>

        <H2 id="products" theme={theme}>Every package and price</H2>
        <p className="mt-2 text-gray-700">Prices are in US dollars and exclude any applicable taxes. Planned Canadian prices are under <a href="#countries" className="underline" style={{ color: theme.primary }}>Country availability</a>. Paid enrollment has not opened yet, so these describe what each package will include.</p>
        <div className="mt-6 space-y-5">
          {mine.map((p) => <ProductBlock key={p.id} p={p} theme={theme} />)}
        </div>

        <H2 id="founding" theme={theme}>Founding rates</H2>
        <div className="mt-2 space-y-2 text-gray-700">
          <p>{FOUNDING_PROMOTION.percentOff}% off the standard price of the three main {ffnm ? 'monthly packages' : 'event packages'}.</p>
          {ffnm
            ? <p>Enroll during the founding window and it applies to your first {FOUNDING_PROMOTION.ffnmMonths} months of paid service. After that, the standard price applies automatically. Cancelling and rejoining does not restart the {FOUNDING_PROMOTION.ffnmMonths} months.</p>
            : <p>It applies to eligible event advertising purchased during the founding window. Each event is a separate one-time campaign.</p>}
          <p>Founding rates are introductory, not lifetime rates. They do not combine with other discounts, and they do not apply to {ffnm ? 'additional locations, Heritage Sponsor or custom sponsorships' : 'the community rate, Business Sponsor or custom sponsorships'}.</p>
          <p>The founding window lasts {FOUNDING_PROMOTION.enrollmentWindowDays} days and starts when paid enrollment opens. We&apos;ll announce its closing date then. Founding commitments already made to an advertiser in writing will be honored.</p>
        </div>

        <H2 id="coverage" theme={theme}>Geographic coverage</H2>
        <dl className="mt-3 space-y-3 text-gray-700">
          <div><dt className="font-bold text-gray-900">Local</dt><dd>{`The ${ffnm ? 'business' : 'event'}'s city plus nearby areas within about ${r.miles} miles, in the same country.`} {ffnm ? `Events use a wider ${LOCAL_RADIUS.fenm.miles}-mile area on ${theme.otherSiteName}.` : `People travel further for events, so this is wider than the ${LOCAL_RADIUS.ffnm.miles}-mile area used for food businesses.`}</dd></div>
          <div><dt className="font-bold text-gray-900">Regional</dt><dd>Local coverage plus the whole state or province, on designated regional positions. Example: {ffnm ? 'a business' : 'an event'} in Glendale, California appears locally in Glendale and nearby communities, and in California-wide sponsored sections. A distant {ffnm ? 'business' : 'event'} is never shown as if it were nearby.</dd></div>
          <div><dt className="font-bold text-gray-900">National</dt><dd>One country per campaign. The United States and Canada are separate markets.</dd></div>
          <div><dt className="font-bold text-gray-900">How we decide where someone is browsing</dt><dd>First the place they search for or the page they are on, then a location they chose earlier, then their approximate area. We never need precise GPS, and distances are straight-line, not driving distances.</dd></div>
        </dl>

        <H2 id="placements" theme={theme}>Where ads appear</H2>
        <dl className="mt-3 space-y-3 text-gray-700">
          {Object.entries(PLACEMENTS).filter(([k]) => (ffnm ? k !== 'headliner_spot' : k !== 'kb_article')).map(([k, v]) => (
            <div key={k}><dt className="font-bold text-gray-900">{v.name}</dt><dd>{v.body}</dd></div>
          ))}
          <div><dt className="font-bold text-gray-900">{ffnm ? 'City guides and directory search' : 'Local event pages and event search'}</dt><dd>A labeled Sponsored section on relevant local {ffnm ? 'city guides and directory searches' : 'event pages and searches'}, separate from the normal results.</dd></div>
        </dl>

        <H2 id="appearance" theme={theme}>Desktop and mobile appearance</H2>
        <p className="mt-2 text-gray-700">
          Every ad is built from the same design so it reads well on phones and computers, with your photos, a short description and your links. See each position on both screen sizes in the <Link href="/advertise#placements" className="font-semibold underline" style={{ color: theme.primary }}>placement examples</Link>.
        </p>

        <H2 id="rotation" theme={theme}>Shared and dedicated positions</H2>
        <div className="mt-2 space-y-2 text-gray-700">
          <p>Most positions are shared. A small number of advertisers in the same area take turns fairly, so each ad appears on part of the visits. To keep it fair, we plan to cap each local area at {INVENTORY.localMarketCapacity} advertisers, with at most {INVENTORY.localMaxDisplayed} shown at once, and regional homepage pools at {INVENTORY.regionalPoolCapacity}, with at most {INVENTORY.regionalMaxDisplayed} shown.</p>
          {ffnm
            ? <p>A Food &amp; Culture article has one sponsor at a time.</p>
            : <p>The Headliner Top Homepage Spotlight is dedicated: one Headliner per country for overlapping dates. That means the position is yours, not that other events disappear from the site.</p>}
          <p>Empty sponsored sections are hidden, and we never show an unrelated ad just to fill a space.</p>
        </div>

        <H2 id="duration" theme={theme}>Campaign length</H2>
        <p className="mt-2 text-gray-700">
          {ffnm
            ? 'Food business packages are monthly and renew until you cancel. Each paid month matches a service month.'
            : `Event packages run up to ${boost.maxCampaignDays} days, or until your event ends, whichever comes first. Cancelled or finished events are removed from sponsored positions.`}
        </p>

        <H2 id="creative" theme={theme}>What to send us</H2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-700">
          <li>Up to {ffnm ? 'five photos of your business, food or space' : 'three photos for your event'}. Use photos you took or have permission to use.</li>
          <li>A short description in your own words.</li>
          <li>{ffnm ? 'Your website, menu, ordering or booking link, and phone number.' : 'Your ticket or registration link and event details.'}</li>
        </ul>
        <p className="mt-2 text-gray-700">You don&apos;t need a designer. We build the ad from our design and you approve a preview first. Custom graphic design, social media posts, newsletter mentions and paid articles are not included.</p>

        <H2 id="process" theme={theme}>Approval and payment</H2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-gray-700">
          <li>Choose a package, or use the recommender on the Advertise page.</li>
          <li>Send your photos, description and links.</li>
          <li>See a preview of your ad in each position it will appear.</li>
          <li>We review the ad and your eligibility. You approve the final preview or send one set of changes.</li>
          <li>After final approval, you get a secure payment link.</li>
          <li>Your campaign starts on the confirmed date once payment is confirmed.</li>
        </ol>
        <p className="mt-2 text-gray-700">You are never charged before your ad is approved. If it isn&apos;t approved, you aren&apos;t charged and we tell you why. An approved ad held for payment is reserved for {OPERATIONS.approvedReservationHours} hours.</p>

        {ffnm && (
          <>
            <H2 id="additional-locations-info" theme={theme}>Additional locations</H2>
            <p className="mt-2 text-gray-700">Each package includes one location. Each additional location of the same business will be {money(extra.prices.USD)} USD/month at the Local Hero level. Regional and Food &amp; Culture article benefits stay with the main location. See <a href="#additional-locations" className="underline" style={{ color: theme.primary }}>Additional featured location</a> above.</p>
          </>
        )}

        <H2 id="community-info" theme={theme}>Community discount</H2>
        <div className="mt-2 space-y-2 text-gray-700">
          <p>On {ffnm ? theme.otherSiteName : theme.siteName}, eligible organizations will get {COMMUNITY_DISCOUNT.percentOff}% off Local Boost: {money(community.prices.USD)} USD per event, with exactly the same benefits.</p>
          <p>Eligible: registered nonprofits, churches and religious community organizations, school and university Filipino student organizations, and verified noncommercial cultural organizations. Charging admission to cover costs or raise funds is fine. Commercial promoters do not qualify. We check an official website or public registration during review. The community rate does not combine with founding rates.</p>
          {ffnm && <p>Food business packages do not have a community rate.</p>}
        </div>

        <H2 id="reporting" theme={theme}>Reporting</H2>
        <div className="mt-2 space-y-2 text-gray-700">
          <p>Paid packages will include a report {ffnm ? 'each month' : 'at the end of each campaign'}. Reports are being built and will be ready before paid enrollment opens.</p>
          <p>{ffnm
            ? 'Planned measures: how often your ad was seen, website clicks, directions clicks, phone clicks and photo gallery opens, by position.'
            : 'Planned measures: how often your ad was seen, event detail views, ticket-link clicks and calendar adds, by position.'}
          {' '}An ad counts as seen when at least half of it is on screen for one second.</p>
          <p>Clicks are not sales: {ffnm ? 'a directions click is not a confirmed visit' : 'a ticket-link click is not a ticket purchase'}. Our measurement is our own, not independently certified.</p>
        </div>

        <H2 id="renewal" theme={theme}>Renewal</H2>
        <p className="mt-2 text-gray-700">
          {ffnm
            ? `Monthly packages renew automatically. We plan to remind you ${OPERATIONS.renewalReminderDays} days before each renewal. An unchanged ad does not need approving again; a big change to it is reviewed first.`
            : 'Event campaigns do not renew. Each event is a separate one-time campaign. Business Sponsor is monthly and renews until you cancel.'}
        </p>

        <H2 id="cancellation" theme={theme}>Cancellation and refunds</H2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-700">
          {REFUND_POLICY.filter((x) => !ffnm || x.id !== 'event-cancelled').map((x) => <li key={x.id}>{x.text}</li>)}
          <li>Your free {ffnm ? 'business' : 'event'} listing stays either way.</li>
        </ul>
        <p className="mt-2 text-gray-700">Full advertiser terms will be published before paid enrollment opens. Nothing can be bought until then.</p>

        <H2 id="limitations" theme={theme}>What advertising does not do</H2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-700">
          <li>It does not change normal search ranking, community ratings or editorial picks.</li>
          <li>It does not guarantee sales, visits, attendance or a set number of views.</li>
          <li>Ads are always labeled Sponsored, and sponsored links are marked as such for search engines.</li>
          <li>Sponsors have no control over articles or editorial content.</li>
          <li>We may decline ads that are misleading, unsafe or unrelated to Filipino {ffnm ? 'food' : 'events and community'}.</li>
        </ul>

        <H2 id="countries" theme={theme}>Country availability</H2>
        <div className="mt-2 space-y-2 text-gray-700">
          <p>Paid advertising will open in the United States first. It is not yet available in Canada.</p>
          <p>Canadian businesses and organizers can register their interest now, and we&apos;ll contact you when Canadian advertising opens. Free listings in both countries continue as usual.</p>
          <p>Planned Canadian prices, in CAD and subject to change before Canada opens. Local coverage in Canada will be about {r.km} km.</p>
          <ul className="list-disc space-y-1 pl-5">
            {mine.filter((p) => p.prices.CAD != null).map((p) => {
              const fc = foundingCents(p, 'CAD')
              return <li key={p.id}><strong>{p.name}</strong>: {p.priceFrom ? 'from ' : ''}{money(p.prices.CAD)} CAD{cadence(p)}{fc != null ? `, founding ${money(fc)} CAD` : ''}</li>
            })}
          </ul>
        </div>

        <H2 id="other-site" theme={theme}>Advertising on {theme.otherSiteName}</H2>
        <p className="mt-2 text-gray-700">{theme.otherSiteName} ({theme.otherDomain}) has its own packages:</p>
        <ul className="mt-2 space-y-1 text-gray-700">
          {others.map((p) => <li key={p.id}><strong>{p.name}</strong>: {money(p.prices.USD)} USD{cadence(p)}. {p.headline}</li>)}
        </ul>
        <p className="mt-2 text-gray-700">A {CROSS_NETWORK_DISCOUNT.percentOff}% cross-network discount is planned for eligible packages on both websites. It does not combine with founding rates; the larger discount applies.</p>

        <div className="mt-12 rounded-2xl p-6 text-center" style={{ background: theme.tint }}>
          <p className="text-lg font-bold" style={{ color: theme.ink }}>Ready when you are</p>
          <p className="mt-1 text-gray-700">Register your interest and we&apos;ll email you when paid enrollment opens.</p>
          <Link href="/advertise#register" className="mt-4 inline-block rounded-xl px-6 py-3 font-bold text-white focus:outline-none focus-visible:ring-4" style={{ background: theme.primary }}>Register your interest</Link>
        </div>
      </div>
    </main>
  )
}
