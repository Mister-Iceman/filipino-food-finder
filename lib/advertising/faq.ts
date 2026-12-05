/**
 * Advertising FAQ, built from the package configuration so prices and
 * benefits always match. Plain language for small-business owners.
 */
import {
  COMMUNITY_DISCOUNT, CROSS_NETWORK_DISCOUNT, FOUNDING_PROMOTION, LOCAL_RADIUS, REFUND_POLICY,
  money, product, type Site,
} from './packages'

export type Faq = { id: string; q: string; a: string }

export function buildFaq(site: Site): Faq[] {
  const text = (id: string) => REFUND_POLICY.find((x) => x.id === id)?.text ?? ''
  const r = LOCAL_RADIUS[site]
  const extra = product('ffnm_additional_location')
  const boost = product('fenm_local_boost')
  const community = product('fenm_community_boost')
  const thing = site === 'ffnm' ? 'business' : 'event'

  const all: (Faq | null)[] = [
    {
      id: 'local-vs-regional',
      q: 'What is the difference between Local and Regional advertising?',
      a: `Local advertising will show your ad to people browsing your area: your ${thing}'s city plus nearby communities. Regional advertising will add your whole state or province on designated regional positions, such as the homepage's Across Your State or Province section and statewide discovery pages.`,
    },
    {
      id: 'radius',
      q: `What does a ${r.miles}-mile radius mean?`,
      a: site === 'ffnm'
        ? `Local advertising will cover your business's city plus about ${r.miles} miles around it. That is a straight-line distance, not a driving distance, and it stays within the same country.`
        : `Local advertising will cover your event's city plus about ${r.miles} miles around it, because people travel further for events. That is a straight-line distance, not a driving distance, and it stays within the same country.`,
    },
    {
      id: 'outside-city',
      q: 'Can people outside my city see my advertisement?',
      a: `Yes, if they are browsing your area. Someone in another city who searches for your city will see ads for your city. Regional packages will also reach people browsing anywhere in your state or province. We will never show a distant ${thing} as if it were nearby.`,
    },
    {
      id: 'where',
      q: 'Where exactly will my advertisement appear?',
      a: 'In clearly labeled Sponsored sections that match your package: the homepage, relevant local pages and searches, and, for regional packages, statewide sections. The placement examples on this page show each planned position on desktop and mobile.',
    },
    {
      id: 'every-visit',
      q: 'Will my advertisement appear every time someone visits?',
      a: 'Not always. Most positions will be shared by a small number of advertisers in the same area and rotate fairly, so each ad will appear on part of the visits. Ads will only show to visitors browsing an area your package covers.',
    },
    site === 'ffnm' ? null : {
      id: 'rotation',
      q: 'What is the difference between shared rotation and a dedicated position?',
      a: 'A shared position will rotate between a few advertisers in the same area. A dedicated position, such as the Headliner Top Homepage Spotlight, will be held by one advertiser per country for overlapping dates. Dedicated means that position is yours, not that other events or businesses disappear from the site.',
    },
    {
      id: 'ranking',
      q: 'Does paying improve my normal directory ranking?',
      a: 'No. Organic results, community ratings and editorial picks are never affected by advertising. Your ad will appear in separate, labeled Sponsored sections.',
    },
    {
      id: 'designer',
      q: 'Do I need to hire a designer?',
      a: 'No. You will send photos, a short description and your links. We will build the ad from our own design so it looks right on phones and computers, and you approve a preview before anything runs.',
    },
    {
      id: 'photos',
      q: 'How many photographs can I submit?',
      a: `Up to ${site === 'ffnm' ? 'five' : 'three'} photos. Use photos you took or have permission to use.`,
    },
    {
      id: 'duration',
      q: 'How long does my advertisement run?',
      a: site === 'ffnm'
        ? 'Packages will be monthly and renew until you cancel. Your ad runs for each month you pay for.'
        : `Event packages will run up to ${boost.maxCampaignDays} days or until your event ends, whichever comes first. If your event ends sooner, we will show the actual run dates before you pay.`,
    },
    {
      id: 'charged',
      q: 'When will I be charged?',
      a: 'Only after we approve your ad and you approve the final preview. Nothing is charged when you register interest. Paid enrollment is opening soon.',
    },
    {
      id: 'not-approved',
      q: 'What happens if my advertisement is not approved?',
      a: 'You will not be charged. We will tell you why and, where possible, what to change so it can be approved.',
    },
    site === 'ffnm' ? null : {
      id: 'community',
      q: 'How do I qualify for the community discount?',
      a: `Registered nonprofits, churches and religious community groups, school and university Filipino student organizations, and verified noncommercial cultural organizations will be able to apply for ${COMMUNITY_DISCOUNT.percentOff}% off Local Boost (${money(community.prices.USD)} USD per event). Charging admission to cover costs or raise funds does not disqualify you. Commercial promoters do not qualify. We will check your official website or public registration during review.`,
    },
    site === 'fenm' ? null : {
      id: 'multiple-locations',
      q: 'Can I advertise multiple business locations?',
      a: `Yes. Each package includes one location. Each additional location will be ${money(extra.prices.USD)} USD per month at the Local Hero level. Regional and article benefits stay with the main location.`,
    },
    {
      id: 'both-sites',
      q: 'Can I advertise on both websites?',
      a: `Yes. Food businesses advertise on Filipino Food Near Me and events on Filipino Events Near Me. A ${CROSS_NETWORK_DISCOUNT.percentOff}% cross-network discount is planned for eligible monthly packages on both sites. It does not combine with founding rates; the larger discount applies.`,
    },
    {
      id: 'social',
      q: 'Will you promote my business on social media?',
      a: 'Social media, newsletter mentions and custom design are not included in the standard packages. Ask about sponsorships if you want them.',
    },
    {
      id: 'working',
      q: 'How do I know whether my advertisement is working?',
      a: `Paid packages will include a report${site === 'ffnm' ? ' every month' : ' at the end of each campaign'}. It will show how often your ad was seen and clicks on your links. Reports are being built and will be ready before paid enrollment opens. Website clicks are not the same as sales, and ${site === 'ffnm' ? 'directions clicks are not confirmed visits' : 'ticket-link clicks are not ticket purchases'}.`,
    },
    {
      id: 'guarantee',
      q: site === 'ffnm' ? 'Are customer visits guaranteed?' : 'Are ticket sales or attendance guaranteed?',
      a: 'No. We do not guarantee sales, visits, attendance or a set number of views.',
    },
    {
      id: 'cancel',
      q: 'Can I cancel my monthly subscription?',
      a: `Yes, at any time. ${text('monthly-cancel')} Your free listing stays either way.`,
    },
    {
      id: 'refunds',
      q: 'What is your refund policy?',
      a: [text('before-activation'), text('after-activation'), text('billing-errors'), text('our-failure'), ...(site === 'fenm' ? [text('event-cancelled')] : []), text('law')].join(' ') + ' Full advertiser terms will be published before paid enrollment opens.',
    },
    {
      id: 'free-listing',
      q: 'What happens to my free listing if I cancel?',
      a: `Nothing. Free ${site === 'ffnm' ? 'business' : 'event'} listings stay free and stay in the directory whether or not you advertise.`,
    },
    {
      id: 'no-space',
      q: 'What happens if no advertising position is available?',
      a: 'We only sell positions we can deliver. If your area is full, we tell you before you pay and can put you on a waiting list.',
    },
    {
      id: 'founding',
      q: 'Are founding rates for life?',
      a: `No. Founding rates are introductory. The founding window will last ${FOUNDING_PROMOTION.enrollmentWindowDays} days from the day paid enrollment opens, and we will announce its closing date then. ${site === 'ffnm'
        ? `Businesses that enroll during the window get ${FOUNDING_PROMOTION.percentOff}% off eligible monthly packages for their first ${FOUNDING_PROMOTION.ffnmMonths} months of paid service, then the standard price applies; cancelling and rejoining does not restart it.`
        : `Events get ${FOUNDING_PROMOTION.percentOff}% off eligible event advertising purchased during the window.`} Founding rates do not combine with other discounts.`,
    },
    {
      id: 'canada',
      q: 'Is advertising available in Canada?',
      a: `Not yet. Free listings in Canada continue as usual. Paid advertising will open in the United States first. Canadian ${site === 'ffnm' ? 'businesses' : 'organizers'} can register interest now, and we will contact you when Canadian advertising opens. Planned Canadian prices, in CAD, are in the Canada section of this page. Local coverage there will be about ${r.km} km.`,
    },
  ]
  return all.filter((f): f is Faq => f !== null)
}
