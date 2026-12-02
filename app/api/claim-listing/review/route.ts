import { NextRequest, NextResponse } from 'next/server'
import { serviceDb, siteBase, isProduction } from '@/lib/featured'
import { grantClaim, sendEmail, emailShell, escapeHtml } from '@/lib/claims'

export const dynamic = 'force-dynamic'

// Step 3 (only for claims that weren't approved automatically):
// the site team taps Approve or Reject in the review email.
export async function GET(req: NextRequest) {
  const base = siteBase(req.url)
  const token = req.nextUrl.searchParams.get('token') || ''
  const action = req.nextUrl.searchParams.get('action')
  if (token.length < 20 || (action !== 'approve' && action !== 'reject')) return page('Invalid link', 'This review link is not valid.', false)

  const db = serviceDb()
  const { data: claim } = await db
    .from('listing_claims')
    .select('id, listing_id, listing_name, claimant_name, claimant_email, status, is_test')
    .eq('review_token', token)
    .maybeSingle()
  if (!claim || (claim.is_test && isProduction())) return page('Invalid link', 'This review link is not valid.', false)
  if (claim.status !== 'pending') return page('Already done', `This claim was already ${escapeHtml(claim.status)}.`, claim.status === 'approved')

  if (action === 'approve') {
    const dashboardUrl = await grantClaim(db, claim, base, false)
    if (!dashboardUrl) return page('Something went wrong', 'The claim could not be approved. Try the link again.', false)
    return page(
      'Claim approved',
      `${escapeHtml(claim.claimant_name)} is now the verified owner of ${escapeHtml(claim.listing_name)}. We emailed them their owner dashboard link.` +
        (claim.is_test ? `<br/><br/><strong>Preview only:</strong> <a href="${escapeHtml(dashboardUrl)}">open their owner dashboard</a>` : ''),
      true,
    )
  }

  await db.from('listing_claims').update({ status: 'rejected' }).eq('id', claim.id)
  await sendEmail(
    { email: claim.claimant_email, name: claim.claimant_name },
    `Update on your claim for ${claim.listing_name}`,
    emailShell(
      'Update on your claim',
      `<p style="font-size:15px;color:#374151;line-height:1.6;">Hi ${escapeHtml(claim.claimant_name)}, we couldn't verify your claim for <strong>${escapeHtml(claim.listing_name)}</strong> yet. Reply to this email from your business email, or with a link to your business's website or social page, and we'll take another look.</p>`,
    ),
  )
  return page('Claim rejected', `We let ${escapeHtml(claim.claimant_name)} know.`, false)
}

function page(title: string, message: string, ok: boolean) {
  return new NextResponse(
    `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<style>body{font-family:Arial,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;background:#f9fafb;padding:16px}
.c{background:#fff;border-radius:12px;padding:36px;max-width:460px;text-align:center;box-shadow:0 4px 24px rgba(0,0,0,.08)}h1{color:${ok ? '#16a34a' : '#b91c1c'}}p{color:#4b5563;line-height:1.6}a{color:#62438D}</style></head>
<body><div class="c"><h1>${title}</h1><p>${message}</p></div></body></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  )
}
