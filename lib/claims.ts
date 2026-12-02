import crypto from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { isProduction } from './featured'

// Free business claims.
// 1. Owner submits the claim form -> we email them a confirm link.
// 2. They confirm -> if their email is on the listing's own website domain,
//    the claim is approved at once. Otherwise we email the site team an
//    Approve / Reject link (no admin login needed, the link is the key).
// 3. Approval -> Verified Owner badge + private owner dashboard link.
// Claims made on a preview deployment are is_test and never change the
// live listing.

const FREE_MAIL = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'ymail.com', 'hotmail.com', 'outlook.com', 'live.com', 'msn.com',
  'icloud.com', 'me.com', 'mac.com', 'aol.com', 'proton.me', 'protonmail.com', 'gmx.com', 'mail.com', 'zoho.com',
  'yandex.com', 'comcast.net', 'att.net', 'sbcglobal.net', 'verizon.net', 'cox.net', 'charter.net',
])

export const SITE_TEAM_EMAIL = 'info@filipinofoodnearme.org'

export function newToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

export function escapeHtml(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}

function registrable(host: string): string {
  const parts = host.toLowerCase().replace(/^www\./, '').split('.').filter(Boolean)
  return parts.slice(-2).join('.')
}

/** True when the email's domain is the listing website's own domain (not a free mail provider). */
export function emailMatchesWebsite(email: string, website: string | null | undefined): boolean {
  if (!website) return false
  const domain = email.toLowerCase().split('@')[1]
  if (!domain || FREE_MAIL.has(domain)) return false
  let host: string
  try {
    host = new URL(/^https?:\/\//i.test(website) ? website : `https://${website}`).hostname
  } catch {
    return false
  }
  // Sites hosted on shared platforms don't prove ownership of the platform domain.
  const shared = ['facebook.com', 'instagram.com', 'square.site', 'wixsite.com', 'toasttab.com', 'linktr.ee', 'google.com', 'yelp.com', 'business.site', 'clover.com', 'doordash.com', 'ubereats.com', 'grubhub.com']
  if (shared.some(s => host === s || host.endsWith(`.${s}`))) return false
  return registrable(domain) === registrable(host)
}

export async function sendEmail(to: { email: string; name?: string }, subject: string, html: string): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY
  if (!apiKey) {
    console.warn('[claims] BREVO_API_KEY missing, email not sent:', subject)
    return false
  }
  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'api-key': apiKey },
      body: JSON.stringify({
        sender: { name: 'Filipino Food Near Me', email: SITE_TEAM_EMAIL },
        to: [to],
        subject,
        htmlContent: html,
      }),
    })
    if (!res.ok) console.error('[claims] email failed', res.status)
    return res.ok
  } catch (err) {
    console.error('[claims] email error', err)
    return false
  }
}

export function emailShell(title: string, body: string): string {
  return `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
  <div style="background:linear-gradient(135deg,#62438D 0%,#92345A 40%,#BF2F26 100%);height:6px;border-radius:6px 6px 0 0;"></div>
  <div style="background:#fff;padding:28px 32px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 12px 12px;">
    <p style="font-size:12px;font-weight:700;letter-spacing:.05em;color:#92345A;text-transform:uppercase;margin:0 0 12px;">FilipinoFoodNearMe.org</p>
    <h1 style="font-size:21px;color:#111827;margin:0 0 14px;">${title}</h1>
    ${body}
    <p style="font-size:13px;color:#6b7280;margin-top:24px;">Salamat!<br/>The FilipinoFoodNearMe.org team</p>
  </div></div>`
}

export function button(href: string, label: string, color = '#62438D'): string {
  return `<p style="margin:20px 0;"><a href="${escapeHtml(href)}" style="background:${color};color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block;">${escapeHtml(label)}</a></p>`
}

type ClaimRow = {
  id: string
  listing_id: number
  listing_name: string
  claimant_name: string
  claimant_email: string
  is_test: boolean
}

/**
 * Approve a claim: owner record with a private dashboard link, Verified Owner
 * badge on the live listing (not for test claims), and an email to the owner.
 * Returns the dashboard URL.
 */
export async function grantClaim(db: SupabaseClient, claim: ClaimRow, base: string, auto: boolean): Promise<string | null> {
  const email = claim.claimant_email.toLowerCase()

  // Reuse an existing owner record for the same person and listing.
  const { data: existing } = await db
    .from('business_owners')
    .select('dashboard_token')
    .eq('listing_id', claim.listing_id)
    .eq('owner_email', email)
    .eq('is_test', claim.is_test)
    .maybeSingle()

  let dashboardToken = existing?.dashboard_token as string | undefined
  if (!dashboardToken) {
    dashboardToken = newToken()
    const { error } = await db.from('business_owners').insert({
      listing_id: claim.listing_id,
      owner_email: email,
      owner_name: claim.claimant_name,
      is_primary: true,
      dashboard_token: dashboardToken,
      is_test: claim.is_test,
    })
    if (error) {
      console.error('[claims] owner insert failed:', error.message)
      return null
    }
  }

  await db.from('listing_claims').update({ status: 'approved', auto_approved: auto }).eq('id', claim.id)

  if (!claim.is_test && isProduction()) {
    await db
      .from('listings')
      .update({ is_claimed: true, claimed_owner_name: claim.claimant_name, claimed_at: new Date().toISOString() })
      .eq('id', claim.listing_id)
  }

  const dashboardUrl = `${base}/owner/dashboard?token=${dashboardToken}`
  await sendEmail(
    { email, name: claim.claimant_name },
    `You're the verified owner of ${claim.listing_name}`,
    emailShell(
      `You're a Verified Owner of ${escapeHtml(claim.listing_name)}`,
      `<p style="font-size:15px;color:#374151;line-height:1.6;">Hi ${escapeHtml(claim.claimant_name)}, your listing now shows a <strong>Verified Owner</strong> badge.</p>
       <p style="font-size:15px;color:#374151;line-height:1.6;">From your owner dashboard you can add photos, confirm the dishes you serve, and put your listing at the top of your city page with a Featured listing.</p>
       ${button(dashboardUrl, 'Open my owner dashboard', '#16a34a')}
       <p style="font-size:12px;color:#6b7280;">Keep this link private. It's your access to the dashboard.</p>`,
    ),
  )
  return dashboardUrl
}
