/**
 * Package recommender: plain rules, no data collection. Runs in the browser.
 */
import { CROSS_NETWORK_DISCOUNT, LOCAL_RADIUS, money, product, type Market, type Product } from './packages'

export type Promoting = 'food_business' | 'event' | 'brand'
export type Reach = 'nearby' | 'state' | 'national'

export type RecommendInput = {
  promoting: Promoting
  market: Market
  count: number // locations or events
  reach: Reach
  cultural: boolean
  bothSites: boolean
  community: boolean // FENM community discount applicant
}

export type Recommendation = {
  product: Product
  alternatives: Product[]
  notes: string[]
}

export function recommend(input: RecommendInput): Recommendation {
  const notes: string[] = []
  const count = Math.max(1, Math.min(50, Math.floor(input.count || 1)))
  let pick: Product
  let alternatives: Product[] = []

  if (input.promoting === 'food_business') {
    if (input.reach === 'national') {
      pick = product(input.cultural ? 'ffnm_national_partner_kb' : 'ffnm_national_partner')
      alternatives = [product('ffnm_regional_kb'), product('ffnm_regional_spotlight')]
      notes.push('National campaigns are custom quotes and cover one country per campaign.')
    } else if (input.cultural) {
      pick = product('ffnm_regional_kb')
      alternatives = [product('ffnm_regional_spotlight'), product('ffnm_heritage_sponsor')]
    } else if (input.reach === 'state') {
      pick = product('ffnm_regional_spotlight')
      alternatives = [product('ffnm_local_hero'), product('ffnm_regional_kb')]
    } else {
      pick = product('ffnm_local_hero')
      alternatives = [product('ffnm_regional_spotlight')]
    }
    if (count > 1 && pick.billing !== 'custom') {
      const extra = product('ffnm_additional_location')
      notes.push(
        `${count - 1} additional location${count > 2 ? 's' : ''} at ${money(extra.prices.USD)} USD / ${money(extra.prices.CAD)} CAD per month each (Local Hero level, about ${LOCAL_RADIUS.ffnm.miles} miles around each).`,
      )
    }
  } else if (input.promoting === 'event') {
    if (input.reach === 'national') {
      pick = product('fenm_headliner')
      alternatives = [product('fenm_regional_spotlight')]
      notes.push('The Top Homepage Spotlight is limited to one event per country at a time, subject to availability.')
    } else if (input.reach === 'state') {
      pick = product('fenm_regional_spotlight')
      alternatives = [product('fenm_local_boost'), product('fenm_headliner')]
    } else {
      pick = product(input.community ? 'fenm_community_boost' : 'fenm_local_boost')
      alternatives = input.community ? [product('fenm_local_boost')] : [product('fenm_regional_spotlight')]
      if (input.community) notes.push('The community rate is confirmed during review. If you do not qualify, the standard Local Boost price applies.')
    }
    if (input.community && pick.id !== 'fenm_community_boost') {
      notes.push('The community rate applies to Local Boost only.')
    }
    if (count > 1) notes.push(`Each event is promoted separately, so ${count} events means ${count} campaigns.`)
  } else {
    pick = product(input.reach === 'national' ? 'ffnm_national_partner' : 'fenm_business_sponsor')
    alternatives = [product('fenm_corporate'), product('ffnm_heritage_sponsor')]
    notes.push('Sponsorships are agreed with you before any payment. Seasonal campaigns such as Pasko are quoted on request.')
  }

  if (input.bothSites) {
    notes.push(
      `Advertising on both websites: a ${CROSS_NETWORK_DISCOUNT.percentOff}% cross-network discount is planned for eligible monthly packages. It does not combine with founding rates; the larger discount applies.`,
    )
  }
  if (input.market === 'CA') {
    notes.push('Paid advertising is not yet available in Canada. Register your interest and we will contact you when it opens.')
  }
  return { product: pick, alternatives, notes }
}
