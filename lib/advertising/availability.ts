/**
 * Commercial availability of paid advertising. Checked on the server before
 * any checkout session is created, and again before any campaign activates.
 *
 * Release A: every product is closed in every market. A product opens only
 * when BOTH its entry below is set to true in code (a reviewed release) AND
 * the market switch is on. Environment variables alone cannot open a sale.
 *
 * Billing country, advertising market, visitor location and currency are kept
 * apart on purpose: a Canadian campaign cannot get through by choosing USD or
 * by picking a US market.
 */
import type { Currency, Market } from './packages'

/** Products cleared for paid sale after fulfillment, billing and compliance checks. */
export const PRODUCT_SALES_OPEN: Record<string, boolean> = {
  // Release C candidates: ffnm_local_hero, fenm_local_boost, fenm_community_boost
}

/** Markets cleared for paid sale. Canada stays closed until compliance is approved. */
export const MARKET_SALES_OPEN: Record<Market, boolean> = {
  US: false,
  CA: false,
}

export type PurchaseRequest = {
  productId: string
  /** Where the business or event is (the advertising market) */
  market: string | null | undefined
  /** Billing address country */
  billingCountry?: string | null
  currency?: string | null
  /** Approximate visitor country from the hosting platform; a second check only */
  visitorCountry?: string | null
}

export type PurchaseDecision =
  | { ok: true }
  | { ok: false; code: 'not_open' | 'market_closed' | 'market_mismatch' | 'currency_mismatch' | 'unknown_market'; message: string }

const CURRENCY_FOR: Record<Market, Currency> = { US: 'USD', CA: 'CAD' }

export const OPENING_SOON_MESSAGE =
  'Paid advertising enrollment is opening soon. Please register your interest on the Advertise page and we will email you when it opens.'

export function canPurchase(req: PurchaseRequest): PurchaseDecision {
  const market = (req.market ?? '').toUpperCase()
  if (market !== 'US' && market !== 'CA') {
    return { ok: false, code: 'unknown_market', message: OPENING_SOON_MESSAGE }
  }
  if (!PRODUCT_SALES_OPEN[req.productId]) {
    return { ok: false, code: 'not_open', message: OPENING_SOON_MESSAGE }
  }
  if (!MARKET_SALES_OPEN[market as Market]) {
    return {
      ok: false, code: 'market_closed',
      message: market === 'CA'
        ? 'Paid advertising is not yet available in Canada. You can register your interest and we will contact you when it opens.'
        : OPENING_SOON_MESSAGE,
    }
  }
  const billing = (req.billingCountry ?? '').toUpperCase()
  if (billing && billing !== market) {
    return { ok: false, code: 'market_mismatch', message: 'Billing country and advertising market must match for now.' }
  }
  const visitor = (req.visitorCountry ?? '').toUpperCase()
  if (visitor === 'CA' && market !== 'CA') {
    return { ok: false, code: 'market_mismatch', message: 'Paid advertising is not yet available in Canada.' }
  }
  if (req.currency && req.currency.toUpperCase() !== CURRENCY_FOR[market as Market]) {
    return { ok: false, code: 'currency_mismatch', message: 'That currency is not available for this market.' }
  }
  return { ok: true }
}

/** True when nothing at all can be bought. Used to label pages "opening soon". */
export function allSalesClosed(): boolean {
  return !Object.values(PRODUCT_SALES_OPEN).some(Boolean) || !Object.values(MARKET_SALES_OPEN).some(Boolean)
}
