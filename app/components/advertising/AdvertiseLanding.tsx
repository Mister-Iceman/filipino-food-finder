import Link from 'next/link'
import {
  APPROVAL_WORKFLOW, CUSTOMER_PRINCIPLE,
  COMMUNITY_DISCOUNT, CROSS_NETWORK_DISCOUNT, FOUNDING_PROMOTION, LOCAL_RADIUS, PRODUCTS, REFUND_POLICY,
  cadence, foundingCents, money, primaryProducts, product, startingPrices,
} from '@/lib/advertising/packages'
import ComparisonTable from './ComparisonTable'
import CoverageMap from './CoverageMap'
import FaqList from './FaqList'
import InterestForm from './InterestForm'
import PackageCards from './PackageCards'
import PlacementPreviews from './PlacementPreviews'
import Recommender from './Recommender'
import type { AdTheme } from './theme'

export type LandingStats = {
  ffnm: { listings: number; states: number; cities: number }
  fenm: { upcomingEvents: number; states: number; cities: number }
}

function Section({ id, title, intro, children, tinted, theme }: {
  id: string; title: string; intro?: string; children: React.ReactNode; tinted?: boolean; theme: AdTheme
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24 py-14" style={tinted ? { background: theme.surface } : undefined}>
      <div className="mx-auto max-w-6xl px-4">
        <h2 id={`${id}-h`} className="text-2xl font-extrabold sm:text-3xl" style={{ color: theme.ink }}>{title}</h2>
        {intro && <p className="mt-2 max-w-3xl text-gray-700">{intro}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </section>
  )
}

function Card({ title, children, theme }: { title: string; children: React.ReactNode; theme: AdTheme }) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm" style={{ border: '1px solid #E5E7EB' }}>
      <h3 className="text-lg font-bold" style={{ color: theme.ink }}>{title}</h3>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-gray-700">{children}</div>
    </div>
  )
}

/** Announcement banner (owner wording, Dec 5, 2026). Also used on the guide. */
export function FoundingBanner({ theme }: { theme: AdTheme }) {
  return (
    <div role="note" aria-labelledby={`founding-banner-${theme.site}`} className="rounded-2xl px-5 py-4" style={{ background: theme.gold, color: theme.ink }}>
      <p id={`founding-banner-${theme.site}`} className="text-lg font-extrabold">Become a Founding Advertiser</p>
      <p className="mt-1 text-sm font-semibold leading-relaxed">
        Advertising is opening soon in the United States. Register your interest to receive launch updates and learn how to qualify for our special introductory rates. No payment or commitment required.
      </p>
    </div>
  )
}

export default function AdvertiseLanding({ theme, stats }: { theme: AdTheme; stats: LandingStats | null }) {
  const ffnm = theme.site === 'ffnm'
  const r = LOCAL_RADIUS[theme.site]
  const extra = product('ffnm_additional_location')
  const heritage = product('ffnm_heritage_sponsor')
  const boost = product('fenm_local_boost')
  const community = product('fenm_community_boost')
  const sponsor = product('fenm_business_sponsor')
  const thing = ffnm ? 'business' : 'event'
  const start = startingPrices(theme.site)
  const unit = start.cadence

  const nav = ffnm
    ? [['packages', 'Packages'], ['how', 'How it works'], ['coverage', 'Coverage'], ['placements', 'Where ads appear'], ['compare', 'Compare'], ['recommend', 'Find my package'], ['faq', 'FAQ'], ['canada', 'Canada'], ['register', 'Register interest']]
    : [['packages', 'Packages'], ['how', 'How it works'], ['coverage', 'Coverage'], ['placements', 'Where ads appear'], ['compare', 'Compare'], ['community', 'Community rate'], ['recommend', 'Find my package'], ['faq', 'FAQ'], ['canada', 'Canada'], ['register', 'Register interest']]

  return (
    <main className="relative overflow-x-clip bg-white">
      {/* 1. Introduction */}
      <section className="relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${theme.ink} 0%, ${theme.primary} 100%)` }}>
        <div className="mx-auto max-w-6xl px-4 py-16 text-white sm:py-20">
          <p className="text-sm font-bold uppercase tracking-wider" style={{ color: theme.gold }}>Advertise with {theme.siteName}</p>
          <h1 className="mt-3 max-w-3xl text-3xl font-extrabold leading-tight sm:text-5xl">
            {ffnm ? 'Help more people discover your Filipino food business.' : 'Help more people discover your Filipino event.'}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/90">
            {ffnm
              ? 'Simple monthly packages for restaurants, bakeries, grocery stores, food trucks and caterers. Your ad will appear in clearly labeled Sponsored spots near the people already looking for Filipino food in your area.'
              : 'Simple per-event packages for fiestas, festivals, concerts, fundraisers and community gatherings. Your event will appear in clearly labeled Sponsored spots for people already looking for Filipino events near them.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3" aria-label="Starting prices">
            <p className="rounded-xl bg-white/10 px-4 py-2 text-white ring-1 ring-white/30">
              <span className="block text-xs font-semibold uppercase tracking-wide text-white/80">Packages start at</span>
              <span className="text-2xl font-extrabold">{money(start.standard)}</span><span className="font-semibold text-white/90">{unit}</span>
            </p>
            <p className="rounded-xl px-4 py-2 ring-1" style={{ background: theme.gold, color: theme.ink, borderColor: theme.gold }}>
              <span className="block text-xs font-bold uppercase tracking-wide">Founding rates from</span>
              <span className="text-2xl font-extrabold">{money(start.founding)}</span><span className="font-bold">{unit}</span>
              <span className="block text-xs font-semibold">for eligible advertisers</span>
            </p>
          </div>
          <div className="mt-6 max-w-3xl"><FoundingBanner theme={theme} /></div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a href="#register" className="rounded-xl px-6 py-3 text-center font-bold focus:outline-none focus-visible:ring-4" style={{ background: '#fff', color: theme.ink }}>Register your interest</a>
            <a href="#placements" className="rounded-xl border border-white/60 px-6 py-3 text-center font-bold text-white focus:outline-none focus-visible:ring-4">See where ads appear</a>
            <Link href="/advertise/guide" className="rounded-xl px-6 py-3 text-center font-semibold text-white underline-offset-2 hover:underline focus:outline-none focus-visible:ring-4">Read the advertising guide</Link>
          </div>
          {stats && (
            <dl className="mt-10 grid max-w-2xl grid-cols-3 gap-4 border-t border-white/20 pt-6 text-sm">
              {(ffnm
                ? [[stats.ffnm.listings.toLocaleString('en-US'), 'Filipino food listings'], [stats.ffnm.cities.toLocaleString('en-US'), 'cities'], [String(stats.ffnm.states), 'states and provinces']]
                : [[stats.fenm.upcomingEvents.toLocaleString('en-US'), 'upcoming events listed'], [stats.fenm.cities.toLocaleString('en-US'), 'cities'], [String(stats.fenm.states), 'states and provinces']]
              ).map(([n, l]) => (
                <div key={l}><dt className="sr-only">{l}</dt><dd><span className="block text-2xl font-extrabold" style={{ color: theme.gold }}>{n}</span><span className="text-white/80">{l}</span></dd></div>
              ))}
            </dl>
          )}
          {stats && <p className="mt-2 text-xs text-white/60">Directory size today, updated hourly. These are listings, not audience numbers.</p>}
        </div>
      </section>

      <nav aria-label="On this page" className="border-b border-gray-200 bg-white">
        <ul className="relative mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2 text-sm">
          {nav.map(([id, label]) => (
            <li key={id}><a href={`#${id}`} className="block whitespace-nowrap rounded-lg px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-100 focus:outline-none focus-visible:ring-4">{label}</a></li>
          ))}
        </ul>
      </nav>

      {/* 2. Three primary packages */}
      <Section id="packages" theme={theme} title={ffnm ? 'Three simple packages' : 'Three simple event packages'}
        intro={ffnm
          ? 'Every package is monthly and includes one business location. Prices are in US dollars and exclude any applicable taxes.'
          : `Every package is per event and will run up to ${boost.maxCampaignDays} days, or until your event ends. Prices are in US dollars and exclude any applicable taxes.`}>
        <PackageCards theme={theme} />
        <p className="mt-6 text-sm text-gray-600">
          Free listings stay free. Advertising never changes your normal ranking, community ratings or our editorial picks, and every ad will be labeled Sponsored. Canadian prices are in the <a href="#canada" className="font-semibold underline" style={{ color: theme.primary }}>Canada</a> section.
        </p>
      </Section>

      {/* How it works (owner workflow, Dec 5, 2026) */}
      <Section id="how" tinted theme={theme} title="How it works" intro={CUSTOMER_PRINCIPLE}>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {APPROVAL_WORKFLOW.map((step, k) => (
            <li key={k} className="flex gap-3 rounded-2xl bg-white p-4 text-sm text-gray-700 shadow-sm" style={{ border: '1px solid #E5E7EB' }}>
              <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-extrabold" style={{ background: theme.gold, color: theme.ink }}>{k + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-gray-600">You are never charged before your ad is approved and you approve the final preview. Paid enrollment has not opened yet; register your interest below and we will email you when it does.</p>
      </Section>

      {/* 3. Founding advertiser promotion */}
      <Section id="founding" tinted theme={theme} title="Founding advertiser rates"
        intro={`Early advertisers get ${FOUNDING_PROMOTION.percentOff}% off. It is an introductory offer, not a lifetime price.`}>
        <div className="grid gap-5 md:grid-cols-3">
          <Card theme={theme} title="How much">
            <p>{FOUNDING_PROMOTION.percentOff}% off the standard price of {primaryProducts(theme.site).map((p) => p.name).join(', ').replace(/, ([^,]*)$/, ' and $1')}.</p>
          </Card>
          <Card theme={theme} title="For how long">
            {ffnm
              ? <p>For your first {FOUNDING_PROMOTION.ffnmMonths} months of paid service, if you enroll during the {FOUNDING_PROMOTION.enrollmentWindowDays}-day founding window. After that, the standard monthly price applies. Cancelling and rejoining does not restart it.</p>
              : <p>On eligible event advertising you purchase during the {FOUNDING_PROMOTION.enrollmentWindowDays}-day founding window. Each event is a separate one-time campaign.</p>}
          </Card>
          <Card theme={theme} title="The fine print">
            <p>The {FOUNDING_PROMOTION.enrollmentWindowDays}-day founding window starts when paid enrollment opens, and we&apos;ll announce its closing date then. Founding rates do not combine with other discounts. Prices exclude any applicable taxes.</p>
          </Card>
        </div>
      </Section>

      {/* 4. Coverage */}
      <Section id="coverage" theme={theme} title="Who sees your ad, in plain English"
        intro={`Local means your ${thing}'s area. Regional adds your whole state or province. National means one whole country.`}>
        <CoverageMap theme={theme} />
        <p className="mt-6 text-sm text-gray-600">
          {ffnm
            ? `Food businesses: Local covers about ${r.miles} miles (${r.km} km). `
            : `Events: Local covers about ${r.miles} miles (${r.km} km), because people travel further for events. `}
          Ads follow the place someone searches for or browses first. If they haven&apos;t picked a place, we use their approximate area. We never need precise GPS.
        </p>
      </Section>

      {/* 5. Placement examples */}
      <Section id="placements" tinted theme={theme} title="See exactly where your ad appears"
        intro="Pick a placement and switch between computer and phone views. These are illustrations with made-up examples, so you can see the positions before enrollment opens.">
        <PlacementPreviews theme={theme} />
      </Section>

      {/* 6. Comparison */}
      <Section id="compare" theme={theme} title="Compare the packages side by side">
        <ComparisonTable theme={theme} />
      </Section>

      {/* FENM 7. Community discount */}
      {!ffnm && (
        <Section id="community" tinted theme={theme} title={`Community rate: ${COMMUNITY_DISCOUNT.percentOff}% off Local Boost`}
          intro={`Nonprofits, churches, student groups and cultural organizations will pay ${money(community.prices.USD)} USD per event instead of ${money(boost.prices.USD)}, with exactly the same benefits as Local Boost.`}>
          <div className="grid gap-5 md:grid-cols-2">
            <Card theme={theme} title="Who qualifies">
              <ul className="list-disc space-y-1 pl-5">
                <li>Registered nonprofit organizations</li>
                <li>Churches and religious community organizations</li>
                <li>School and university Filipino student organizations</li>
                <li>Verified noncommercial cultural organizations</li>
              </ul>
              <p>Charging admission to cover costs or raise funds is fine. Commercial promoters do not qualify.</p>
            </Card>
            <Card theme={theme} title="How it works">
              <p>Tick the community box when you register your interest. During review we check your official website or public registration. The community rate does not combine with the founding rate.</p>
              <p><Link href="/advertise/guide#community-rate" className="font-semibold underline" style={{ color: theme.primary }}>Full community rate details</Link></p>
            </Card>
          </div>
        </Section>
      )}

      {/* Recommender */}
      <Section id="recommend" tinted={ffnm} theme={theme} title="Not sure which package fits?"
        intro="Answer a few quick questions and we'll suggest one. You can always pick a different package.">
        <Recommender theme={theme} />
      </Section>

      {ffnm && (
        <>
          {/* FFNM 8. Additional locations */}
          <Section id="locations" theme={theme} title="More than one location?">
            <div className="grid gap-5 md:grid-cols-2">
              <Card theme={theme} title={`${money(extra.prices.USD)} USD/month per extra location`}>
                <p>Each package includes one location. Add each additional location of the same business for {money(extra.prices.USD)} USD/month at the Local Hero level.</p>
                <p>Regional and Food &amp; Culture article benefits stay with your main location.</p>
              </Card>
              <Card theme={theme} title="Example">
                <p>A bakery with three locations on Local Hero at standard prices pays {money(product('ffnm_local_hero').prices.USD)} + {money(extra.prices.USD)} + {money(extra.prices.USD)} = {money((product('ffnm_local_hero').prices.USD ?? 0) + 2 * (extra.prices.USD ?? 0))} USD/month.</p>
                <p><Link href="/advertise/guide#additional-locations" className="font-semibold underline" style={{ color: theme.primary }}>Additional location details</Link></p>
              </Card>
            </div>
          </Section>

          {/* FFNM 9. Food & Culture sponsorship */}
          <Section id="food-culture" tinted theme={theme} title="Sponsor Filipino food and culture stories"
            intro="Our Food & Culture articles explain dishes, traditions and regional cooking. Sponsors appear in a labeled position next to one relevant article.">
            <div className="grid gap-5 md:grid-cols-2">
              <Card theme={theme} title={`Heritage Sponsor: ${money(heritage.prices.USD)} USD/month`}>
                <p>{heritage.summary}</p>
                <p>Also included in {product('ffnm_regional_kb').name} for food businesses.</p>
              </Card>
              <Card theme={theme} title="Editorial stays independent">
                <p>Sponsors never write, edit or approve the article. One sponsor per article at a time.</p>
                <p><Link href="/advertise/guide#heritage-sponsor" className="font-semibold underline" style={{ color: theme.primary }}>Heritage Sponsor details</Link></p>
              </Card>
            </div>
          </Section>
        </>
      )}

      {/* Corporate / business / cross-network sponsorships */}
      <Section id="sponsorships" tinted={!ffnm} theme={theme}
        title={ffnm ? 'Brands, national campaigns and both websites' : 'Business and corporate sponsorships'}>
        <div className="grid gap-5 md:grid-cols-3">
          {ffnm ? (
            <>
              <Card theme={theme} title="National Partner">
                <p>Custom countrywide campaigns for brands, chains and distributors, with or without Food &amp; Culture sponsorship. One country per campaign.</p>
                <p className="font-semibold">Custom quote</p>
              </Card>
              <Card theme={theme} title="Seasonal campaigns">
                <p>Sponsor seasonal guides such as Pasko (Christmas) across one or both websites. Limited to one presenting sponsor per page and period.</p>
                <p className="font-semibold">Custom quote</p>
              </Card>
            </>
          ) : (
            <>
              <Card theme={theme} title={`Business Sponsor: from ${money(sponsor.prices.USD)} USD/month`}>
                <p>{sponsor.summary}</p>
              </Card>
              <Card theme={theme} title="Corporate and seasonal">
                <p>Custom packages for brands and media partners, including seasonal campaigns such as Pasko, on one or both websites.</p>
                <p className="font-semibold">Custom quote</p>
              </Card>
            </>
          )}
          <Card theme={theme} title="Advertise on both websites">
            <p>{theme.otherSiteName} ({theme.otherDomain}) {ffnm ? 'helps people find Filipino events' : 'helps people find Filipino restaurants, bakeries and stores'}. A {CROSS_NETWORK_DISCOUNT.percentOff}% cross-network discount is planned for eligible packages on both sites; it does not combine with founding rates.</p>
          </Card>
        </div>
        <p className="mt-6 text-sm text-gray-700">
          Interested in a sponsorship? Choose &ldquo;{ffnm ? 'National Partner' : 'Corporate sponsorship'}&rdquo; or &ldquo;Seasonal sponsorship&rdquo; in the form below and tell us what you have in mind.
        </p>
      </Section>

      {/* FAQ */}
      <Section id="faq" tinted={ffnm} theme={theme} title="Questions and answers">
        <FaqList theme={theme} />
        <p className="mt-6 text-sm text-gray-700">
          Want every detail in one place? <Link href="/advertise/guide" className="font-semibold underline" style={{ color: theme.primary }}>Read the full advertising guide</Link>.
        </p>
      </Section>

      {/* Cancellation and refunds (owner policy, Dec 5, 2026) */}
      <Section id="refunds" theme={theme} title="Cancellation and refunds" tinted={!ffnm}
        intro="The short version of our advertiser refund policy. The full advertiser terms will be published before paid enrollment opens.">
        <ul className="grid gap-3 text-sm leading-relaxed text-gray-700 md:grid-cols-2">
          {REFUND_POLICY.filter((r) => !ffnm || r.id !== 'event-cancelled').map((r) => (
            <li key={r.id} className="flex gap-2 rounded-xl bg-white p-4" style={{ border: '1px solid #E5E7EB' }}>
              <span aria-hidden="true" style={{ color: theme.primary }}>•</span><span>{r.text}</span>
            </li>
          ))}
        </ul>
      </Section>

      {/* Canada: separate section, paid advertising not yet available */}
      <Section id="canada" tinted={ffnm} theme={theme} title="Canada: not available yet"
        intro="Paid advertising is not yet available in Canada. Free listings in Canada continue as usual, and Canadian businesses and organizers can register their interest now. These planned Canadian prices are in Canadian dollars and may change before Canada opens.">
        <div className="relative max-w-full overflow-x-auto rounded-2xl bg-white shadow-sm" style={{ border: '1px solid #E5E7EB' }}>
          <table className="w-full min-w-[480px] text-left text-sm">
            <caption className="sr-only">Planned Canadian prices for {theme.siteName}, not yet available</caption>
            <thead>
              <tr className="bg-gray-100 text-gray-900">
                <th scope="col" className="px-4 py-3 font-semibold">Package</th>
                <th scope="col" className="px-4 py-3 text-center font-semibold">Standard (CAD)</th>
                <th scope="col" className="px-4 py-3 text-center font-semibold">Founding (CAD)</th>
              </tr>
            </thead>
            <tbody>
              {PRODUCTS.filter((p) => p.site === theme.site && p.prices.CAD != null).map((p) => (
                <tr key={p.id} className="border-t border-gray-100">
                  <th scope="row" className="px-4 py-2.5 font-normal text-gray-800">{p.name}</th>
                  <td className="px-4 py-2.5 text-center text-gray-800">{p.priceFrom ? 'From ' : ''}{money(p.prices.CAD)}{cadence(p)}</td>
                  <td className="px-4 py-2.5 text-center text-gray-800">{foundingCents(p, 'CAD') == null ? '–' : `${money(foundingCents(p, 'CAD'))}${cadence(p)}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-gray-600">Local coverage in Canada will be about {r.km} km. Canadian campaigns will be sold separately from US campaigns, in CAD.</p>
      </Section>

      {/* Interest registration */}
      <Section id="register" theme={theme} title="Register your interest"
        intro={`Tell us about your ${thing} and we'll email you when paid advertising opens. ${ffnm ? `Founding rate example: Local Hero at ${money(foundingCents(product('ffnm_local_hero'), 'USD'))} USD${cadence(product('ffnm_local_hero'))} for your first ${FOUNDING_PROMOTION.ffnmMonths} months.` : `Founding rate example: Local Boost at ${money(foundingCents(boost, 'USD'))} USD per event.`}`}>
        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          <InterestForm theme={theme} />
          <aside className="space-y-4 text-sm text-gray-700">
            <div className="rounded-2xl p-5" style={{ background: theme.tint }}>
              <p className="font-bold" style={{ color: theme.ink }}>What happens next</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5">
                <li>We email you when paid enrollment opens.</li>
                <li>You choose your package and send photos, a short description and links.</li>
                <li>You see previews of where your ad will appear. We review and approve it.</li>
                <li>You approve the final preview, then pay securely.</li>
                <li>Your campaign starts on schedule, and we handle delivery and reporting.</li>
              </ol>
              <p className="mt-2">If you cancel before your campaign starts, you get a full refund.</p>
            </div>
            <div className="rounded-2xl p-5" style={{ background: '#F3F4F6' }}>
              <p className="font-bold text-gray-900">United States first</p>
              <p className="mt-1">Paid advertising will open in the US first. It is not yet available in Canada. Canadian businesses and organizers are welcome to register; free listings in Canada continue as usual.</p>
            </div>
          </aside>
        </div>
      </Section>
    </main>
  )
}
