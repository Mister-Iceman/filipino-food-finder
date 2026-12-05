/**
 * Advertising FAQ, built from the package configuration so prices and
 * benefits always match. Plain language for small-business owners.
 */
import {
  COMMUNITY_DISCOUNT, CROSS_NETWORK_DISCOUNT, FOUNDING_PROMOTION, LOCAL_RADIUS,
  money, product, type Site,
} from './packages'

export type Faq = { id: string; q: string; a: string }

export function buildFaq(site: Site): Faq[] {
  const r = LOCAL_RADIUS[site]
  const extra = product('ffnm_additional_location')
  const boost = product('fenm_local_boost')
  const community = product('fenm_community_boost')
  const thing = site === 'ffnm' ? 'business' : 'event'

  return [
    {
      id: 'local-vs-regional',
      q: 'What is the difference between Local and Regional advertising?',
      a: `Local advertising shows your ad to people browsing your area: your ${thing}'s city plus nearby communities. Regional advertising adds your whole state or province on designated regional positions, such as the homepage's Across Your State or Province section and statewide discovery pages.`,
    },
    {
      id: 'radius',
      q: `What does a ${LOCAL_RADIUS.ffnm.miles}-mile or ${LOCAL_RADIUS.fenm.miles}-mile radius mean?`,
      a: `On Filipino Food Near Me, Local covers about ${LOCAL_RADIUS.ffnm.miles} miles (${LOCAL_RADIUS.ffnm.km} km) around your business. On Filipino Events Near Me, Local covers about ${LOCAL_RADIUS.fenm.miles} miles (${LOCAL_RADIUS.fenm.km} km) around your event, because people travel further for events. These are straight-line distances, not driving distances, and stay within the same country.`,
    },
    {
      id: 'outside-city',
      q: 'Can people outside my city see my advertisement?',
      a: `Yes, if they are browsing your area. Someone in another city who searches for your city sees ads for your city. Regional packages also reach people browsing anywhere in your state or province. We never show a distant ${thing} as if it were nearby.`,
    },
    {
      id: 'where',
      q: 'Where exactly will my advertisement appear?',
      a: 'In clearly labeled Sponsored sections that match your package: the homepage, relevant local pages and searches, and, for regional packages, statewide sections. The placement examples on this page show each position on desktop and mobile.',
    },
    {
      id: 'every-visit',
      q: 'Will my advertisement appear every time someone visits?',
      a: 'Not always. Most positions are shared by a small number of advertisers in the same area and rotate fairly, so each ad appears on part of the visits. Ads only show to visitors browsing an area your package covers.',
    },
    {
      id: 'rotation',
      q: 'What is the difference between shared rotation and a dedicated position?',
      a: 'A shared position rotates between a few advertisers in the same area. A dedicated position, such as the Headliner Top Homepage Spotlight, is held by one advertiser per country for overlapping dates. Dedicated means that position is yours, not that other events or businesses disappear from the site.',
    },
    {
      id: 'ranking',
      q: 'Does paying improve my normal directory ranking?',
      a: 'No. Organic results, community ratings and editorial picks are never affected by advertising. Your ad appears in separate, labeled Sponsored sections.',
    },
    {
      id: 'designer',
      q: 'Do I need to hire a designer?',
      a: 'No. You send photos, a short description and your links. We build the ad from our own design so it looks right on phones and computers, and you approve a preview before anything runs.',
    },
    {
      id: 'photos',
      q: 'How many photographs can I submit?',
      a: 'Up to five photos for a food business and up to three for an event. Use photos you took or have permission to use.',
    },
    {
      id: 'duration',
      q: 'How long does my advertisement run?',
      a: `Food business packages are monthly and renew until you cancel. Event packages run up to ${boost.maxCampaignDays} days or until your event ends, whichever comes first. If your event ends sooner, we show the actual run dates before you pay.`,
    },
    {
      id: 'charged',
      q: 'When will I be charged?',
      a: 'Only after you approve your ad preview and we approve it too. Nothing is charged when you register interest. Paid enrollment is opening soon.',
    },
    {
      id: 'not-approved',
      q: 'What happens if my advertisement is not approved?',
      a: 'You are not charged. We tell you why and, where possible, what to change so it can be approved.',
    },
    {
      id: 'community',
      q: 'How do I qualify for the community discount?',
      a: `Registered nonprofits, churches and religious community groups, school and university Filipino student organizations, and verified noncommercial cultural organizations can apply for ${COMMUNITY_DISCOUNT.percentOff}% off Local Boost (${money(community.prices.USD)} USD / ${money(community.prices.CAD)} CAD per event). Charging admission to cover costs or raise funds does not disqualify you. Commercial promoters do not qualify. We check your official website or public registration during review.`,
    },
    {
      id: 'multiple-locations',
      q: 'Can I advertise multiple business locations?',
      a: `Yes. Each package includes one location. Each additional location is ${money(extra.prices.USD)} USD / ${money(extra.prices.CAD)} CAD per month at the Local Hero level. Regional and article benefits stay with the main location.`,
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
      a: `Paid packages will include a report: monthly for food business packages and at the end of each event campaign. It will show how often your ad was seen and clicks on your links. Reports are being built and will be ready before paid enrollment opens. Website clicks are not the same as sales, and ${site === 'ffnm' ? 'directions clicks are not confirmed visits' : 'ticket-link clicks are not ticket purchases'}.`,
    },
    {
      id: 'guarantee',
      q: 'Are customer visits or ticket sales guaranteed?',
      a: 'No. We do not guarantee sales, visits, attendance or a set number of views.',
    },
    {
      id: 'cancel',
      q: 'Can I cancel my monthly subscription?',
      a: 'Yes, at any time. Your ad runs until the end of the month you already paid for and does not renew. Full advertiser terms, including refunds, will be published before paid enrollment opens.',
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
      a: `No. Founding rates are introductory: ${FOUNDING_PROMOTION.percentOff}% off for the first ${FOUNDING_PROMOTION.ffnmMonths} months of paid service on eligible monthly packages, then the standard price applies. Eligible event packages get ${FOUNDING_PROMOTION.percentOff}% off during the founding period. Cancelling and rejoining does not restart it, and founding rates do not combine with other discounts.`,
    },
    {
      id: 'canada',
      q: 'Is advertising available in Canada?',
      a: `Not yet. Free listings in Canada continue as usual. Paid advertising will open in the United States first. Canadian businesses and organizers can register interest now, and we will contact you when Canadian advertising opens. Canadian prices will be in CAD. Local coverage there is about ${r.km} km.`,
    },
  ]
}
