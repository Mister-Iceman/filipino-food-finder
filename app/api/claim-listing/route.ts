import { NextRequest, NextResponse } from 'next/server'
import { serviceDb, siteBase, isProduction } from '@/lib/featured'
import { newToken, sendEmail, emailShell, button, escapeHtml } from '@/lib/claims'

// Step 1 of a free claim: save it and email the claimant a confirm link.
// Accepts both the claim page's fields (owner_*) and the listing page form's (claimant_*).
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const listingId = Number(body.listing_id)
    const name = String(body.claimant_name ?? body.owner_name ?? '').trim()
    const email = String(body.claimant_email ?? body.owner_email ?? '').trim().toLowerCase()
    const phone = String(body.claimant_phone ?? '').trim()
    const role = String(body.owner_role ?? '').trim()
    const note = String(body.claimant_message ?? body.message ?? '').trim()
    const message = [role ? `Role: ${role}` : '', note].filter(Boolean).join('\n')

    if (!listingId || !name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please fill in your name and a valid email.' }, { status: 400 })
    }
    if (name.length > 120 || email.length > 200 || phone.length > 40 || message.length > 2000) {
      return NextResponse.json({ error: 'One of the fields is too long.' }, { status: 400 })
    }

    const db = serviceDb()
    const { data: listing } = await db.from('listings').select('id, name').eq('id', listingId).maybeSingle()
    if (!listing) return NextResponse.json({ error: 'Listing not found.' }, { status: 404 })

    // Max 3 claims per email per 24 hours.
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const { count } = await db
      .from('listing_claims')
      .select('id', { count: 'exact', head: true })
      .eq('claimant_email', email)
      .gte('created_at', since)
    if ((count ?? 0) >= 3) {
      return NextResponse.json({ error: 'Too many claim requests. Please try again tomorrow.' }, { status: 429 })
    }

    const verifyToken = newToken()
    const isTest = !isProduction()
    const { error } = await db.from('listing_claims').insert({
      listing_id: listing.id,
      listing_name: listing.name,
      claimant_name: name,
      claimant_email: email,
      claimant_phone: phone,
      claimant_message: message,
      status: 'pending',
      verify_token: verifyToken,
      is_test: isTest,
    })
    if (error) {
      console.error('[claim-listing] insert failed:', error.message)
      return NextResponse.json({ error: 'Failed to submit claim. Please try again.' }, { status: 500 })
    }

    const confirmUrl = `${siteBase(req.url)}/api/claim-listing/verify?token=${verifyToken}`
    await sendEmail(
      { email, name },
      `Confirm your claim for ${listing.name}`,
      emailShell(
        `Confirm your claim for ${escapeHtml(listing.name)}`,
        `<p style="font-size:15px;color:#374151;line-height:1.6;">Hi ${escapeHtml(name)}, tap the button to confirm this is your email. Claiming is free.</p>
         ${button(confirmUrl, 'Confirm my email')}
         <p style="font-size:12px;color:#6b7280;">If you didn't ask to claim this business, ignore this email.</p>`,
      ),
    )

    // Previews only: show the confirm link on screen so the flow can be tried without email.
    return NextResponse.json({ success: true, ...(isTest ? { previewLink: confirmUrl } : {}) })
  } catch (err) {
    console.error('[claim-listing] error:', err)
    return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 })
  }
}
