/**
 * Paid advertising on FFNM (and the FENM packages sold through the FFNM
 * Advertise wizard) stays closed until the fulfillment system exists.
 *
 * Server-only switch: set ADS_CHECKOUT_LIVE=true in Vercel (Production) to
 * reopen checkout. Anything else, including a missing value, keeps it closed.
 * Webhooks, reconciliation and past payments are not affected by this flag.
 */
export function adsCheckoutLive(): boolean {
  return process.env.ADS_CHECKOUT_LIVE === 'true'
}

export const ADS_INQUIRY_EMAIL = 'advertise@filipinofoodnearme.org'
