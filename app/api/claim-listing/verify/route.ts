import { NextRequest, NextResponse } from 'next/server'
import { serviceDb, siteBase, isProduction } from '@/lib/featured'
import { emailMatchesWebsite, grantClaim, newToken, sendEmail, emailShell, button, escapeHtml, SITE_TEAM_EMAIL } from '@/lib/claims'

export const dynamic = 'force-dynamic'

// Step 2: the claimant confirmed their email.
export async function GET(req: NextRequest) {
  const base = siteBase(req.url)
  const token = req.nextUrl.searchParams.get('token') || ''
  const done = (q: Record<string, string>) =>
    NextResponse.redirect(`${base}/claim-listing/done?${new URLSearchParams(q).toString()}`)

  if (token.length < 20) return done({ state: 'invalid' })
  const db = serviceDb()
  const { data: claim } = await db
    .from('listing_claims')
    .select('id, listing_id, listing_name, claimant_name, claimant_email, claimant_phone, claimant_message, status, email_verified_at, review_token, is_test')
    .eq('verify_token', token)
    .maybeSingle()
  if (!claim) return done({ state: 'invalid' })
  if (claim.is_test && isProduction()) return done({ state: 'invalid' })
  if (claim.status === 'approved') return done({ state: 'approved' })
  if (claim.status === 'rejected') return done({ state: 'rejected' })
  if (claim.email_verified_at) return done({ state: 'review' })

  await db.from('listing_claims').update({ email_verified_at: new Date().toISOString() }).eq('id', claim.id)

  const { data: listing } = await db.from('listings').select('id, name, website, is_claimed').eq('id', claim.listing_id).maybeSingle()
  const { count: otherOwners } = await db
    .from('business_owners')
    .select('id', { count: 'exact', head: true })
    .eq('listing_id', claim.listing_id)
    .eq('is_test', claim.is_test)
    .neq('owner_email', claim.claimant_email)
  const alreadyClaimed = !!listing?.is_claimed || (otherOwners ?? 0) > 0

  // Email on the business's own website domain, and nobody else owns it yet: approve now.
  if (listing && !alreadyClaimed && emailMatchesWebsite(claim.claimant_email, listing.website)) {
    const dashboardUrl = await grantClaim(db, claim, base, true)
    if (dashboardUrl) return done({ state: 'approved', ...(claim.is_test ? { dash: dashboardUrl } : {}) })
  }

  // Otherwise the site team approves with one tap from an email.
  const reviewToken = claim.review_token || newToken()
  await db.from('listing_claims').update({ review_token: reviewToken }).eq('id', claim.id)
  const approveUrl = `${base}/api/claim-listing/review?token=${reviewToken}&action=approve`
  const rejectUrl = `${base}/api/claim-listing/review?token=${reviewToken}&action=reject`
  const row = (k: string, v: unknown) =>
    `<tr><td style="padding:6px 8px;border-bottom:1px solid #eee;font-weight:bold;width:130px;">${k}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;">${escapeHtml(v)}</td></tr>`
  await sendEmail(
    { email: SITE_TEAM_EMAIL },
    `${claim.is_test ? '[TEST] ' : ''}Claim to review: ${claim.listing_name}`,
    emailShell(
      `Claim to review: ${escapeHtml(claim.listing_name)}`,
      `<table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:12px;">
        ${row('Name', claim.claimant_name)}${row('Email (confirmed)', claim.claimant_email)}${row('Phone', claim.claimant_phone || '-')}
        ${row('Note', claim.claimant_message || '-')}${row('Listing website', listing?.website || '-')}
        ${row('Already claimed', alreadyClaimed ? 'Yes, by someone else' : 'No')}
      </table>
      <p style="font-size:14px;color:#374151;">Their email isn't on the business's website domain, so it needs a quick check (for example, call the business number on the listing).</p>
      ${button(approveUrl, 'Approve claim', '#16a34a')}
      <p><a href="${escapeHtml(rejectUrl)}" style="color:#b91c1c;font-size:14px;">Reject claim</a></p>`,
    ),
  )
  return done({ state: 'review', ...(claim.is_test ? { review: approveUrl } : {}) })
}
