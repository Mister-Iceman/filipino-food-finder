/**
 * Server-only handler for advertising interest registrations (Release A).
 *
 * Email-first by design: a registration sends one notice to the site's admin
 * inbox and one confirmation to the person who registered. It reads nothing
 * from and writes nothing to the database, so it adds no anonymous database
 * access. No payment, account or commitment is created.
 *
 * Abuse protection: strict validation and length limits, a hidden honeypot
 * field, a minimum fill time, a per-IP in-memory rate limit, and HTML
 * escaping of every value placed in an email. The confirmation email sent to
 * the address typed in carries no free text from the form, so the form can't
 * be used to send arbitrary messages from our domain. The visitor's IP address is
 * used only for rate limiting and is never stored or emailed.
 */
import { PRODUCTS, type Site } from './packages'

const SITE_INFO: Record<Site, { name: string; domain: string; brand: string; adminDefault: string }> = {
  ffnm: { name: 'Filipino Food Near Me', domain: 'filipinofoodnearme.org', brand: '#0038A8', adminDefault: 'hello@filipinofoodnearme.org' },
  fenm: { name: 'Filipino Events Near Me', domain: 'www.filipinoeventsnearme.org', brand: '#1B3A6B', adminDefault: 'hello@filipinoeventsnearme.org' },
}

const PACKAGE_IDS = new Set<string>(['not_sure', 'seasonal', ...PRODUCTS.map((p) => p.id)])
const SITES = new Set(['ffnm', 'fenm', 'both'])

// ── Rate limit: 5 registrations per IP per hour, 10 per day ─────────────────
const hits = new Map<string, number[]>()
function rateLimited(key: string): boolean {
  const now = Date.now()
  const day = (hits.get(key) ?? []).filter((t) => now - t < 86_400_000)
  const hour = day.filter((t) => now - t < 3_600_000)
  if (hour.length >= 5 || day.length >= 10) { hits.set(key, day); return true }
  day.push(now)
  hits.set(key, day)
  if (hits.size > 5000) hits.clear() // bound memory
  return false
}

function str(v: unknown, max: number): string {
  if (typeof v !== 'string') return ''
  return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/<[^>]*>/g, '').trim().slice(0, max)
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/\n/g, '<br>')
}

const EMAIL_RE = /^[^\s@<>()[\],;:"]+@[^\s@<>()[\],;:"]+\.[a-z]{2,}$/i

function validUrl(u: string): boolean {
  if (!u) return true
  try { const p = new URL(u); return p.protocol === 'https:' || p.protocol === 'http:' } catch { return false }
}

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
}

async function brevo(to: string, subject: string, html: string, replyTo?: { email: string; name: string }): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY
  const sender = process.env.BREVO_SENDER_EMAIL
  if (!apiKey || !sender) return false
  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { accept: 'application/json', 'api-key': apiKey, 'content-type': 'application/json' },
      body: JSON.stringify({
        sender: { name: 'FilAm Network', email: sender },
        to: [{ email: to }],
        ...(replyTo ? { replyTo } : {}),
        subject,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(8000),
    })
    return res.ok
  } catch {
    return false
  }
}

function row(label: string, value: string): string {
  return value ? `<tr><td style="padding:6px 12px 6px 0;font-weight:600;color:#374151;vertical-align:top;width:150px">${esc(label)}</td><td style="padding:6px 0;color:#111827">${esc(value)}</td></tr>` : ''
}

export async function handleInterest(req: Request, site: Site): Promise<Response> {
  const info = SITE_INFO[site]
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown'
  if (rateLimited(ip)) return json({ ok: false, error: 'Too many registrations from this connection. Please try again later.' }, 429)

  const len = Number(req.headers.get('content-length') ?? '0')
  if (len > 16_000) return json({ ok: false, error: 'That registration is too long.' }, 413)

  let body: Record<string, unknown>
  try {
    const parsed = await req.json()
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('bad')
    body = parsed as Record<string, unknown>
  } catch {
    return json({ ok: false, error: 'We could not read your registration. Please try again.' }, 400)
  }

  // Bots: honeypot filled, or submitted faster than a person can type.
  const elapsed = Number(body.elapsed_ms ?? 0)
  if (str(body.company_website, 200) || (Number.isFinite(elapsed) && elapsed > 0 && elapsed < 2500)) {
    return json({ ok: true })
  }

  const name = str(body.name, 100)
  const email = str(body.email, 200).toLowerCase()
  const organization = str(body.organization, 150)
  const website = str(body.website, 300)
  const market = str(body.market, 2).toUpperCase()
  const region = str(body.region, 60)
  const city = str(body.city, 80)
  const sites = str(body.sites, 4)
  const pkg = str(body.package, 40)
  const countRaw = Number(str(body.count, 3) || '1')
  const community = str(body.community, 3) === 'yes'
  const message = str(body.message, 1000)

  if (!name) return json({ ok: false, error: 'Please enter your name.' }, 400)
  if (!email || !EMAIL_RE.test(email)) return json({ ok: false, error: 'Please enter a valid email address.' }, 400)
  if (!organization) return json({ ok: false, error: 'Please enter your business, event or organization.' }, 400)
  if (!validUrl(website)) return json({ ok: false, error: 'Website must start with https:// or http://.' }, 400)
  if (market !== 'US' && market !== 'CA') return json({ ok: false, error: 'Please choose the United States or Canada.' }, 400)
  if (!SITES.has(sites)) return json({ ok: false, error: 'Please choose which website you are interested in.' }, 400)
  if (!PACKAGE_IDS.has(pkg)) return json({ ok: false, error: 'Please choose a package or “Not sure yet”.' }, 400)
  const count = Number.isInteger(countRaw) && countRaw >= 1 && countRaw <= 50 ? countRaw : 1

  const pkgName = pkg === 'not_sure' ? 'Not sure yet' : pkg === 'seasonal' ? 'Seasonal sponsorship' : PRODUCTS.find((p) => p.id === pkg)!.name
  const siteLabel = sites === 'both' ? 'Both websites' : SITE_INFO[sites as Site].name
  const marketLabel = market === 'CA' ? 'Canada (paid advertising not yet available)' : 'United States'

  const adminTo = process.env.AD_INTEREST_EMAIL || (site === 'fenm' ? process.env.ADMIN_EMAIL : undefined) || info.adminDefault

  const adminHtml = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#111827">
  <div style="background:${info.brand};padding:18px 22px;border-radius:12px 12px 0 0"><h1 style="color:#fff;font-size:19px;margin:0">New advertising interest registration</h1></div>
  <div style="background:#F9FAFB;padding:22px;border:1px solid #E5E7EB;border-top:none;border-radius:0 0 12px 12px">
  <table style="width:100%;border-collapse:collapse;font-size:14px">
  ${row('Name', name)}${row('Email', email)}${row('Organization', organization)}${row('Website', website)}
  ${row('Country', marketLabel)}${row(market === 'CA' ? 'Province' : 'State', region)}${row('City', city)}
  ${row('Interested in', siteLabel)}${row('Package', pkgName)}${row('Locations or events', String(count))}
  ${row('Community rate', community ? 'Wants to apply' : '')}${row('Message', message)}
  </table>
  <p style="margin:16px 0 0;color:#6B7280;font-size:12px">Registered on ${esc(info.domain)}/advertise. Non-binding: no payment or account was created. Reply to this email to answer them.</p>
  </div></div>`

  const replyHtml = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#111827">
  <div style="background:${info.brand};padding:18px 22px;border-radius:12px 12px 0 0"><h1 style="color:#fff;font-size:19px;margin:0">Thanks. You're on the list.</h1></div>
  <div style="background:#F9FAFB;padding:22px;border:1px solid #E5E7EB;border-top:none;border-radius:0 0 12px 12px;font-size:14px;line-height:1.6">
  <p style="margin:0 0 12px">We received your interest in advertising on ${esc(siteLabel === 'Both websites' ? 'Filipino Food Near Me and Filipino Events Near Me' : siteLabel)}.</p>
  <p style="margin:0 0 12px">Paid advertising enrollment is opening soon${market === 'CA' ? ' in the United States, and later in Canada' : ''}. We'll email you when it opens. Nothing has been charged and you haven't committed to anything.</p>
  <p style="margin:0 0 12px">Package noted: <strong>${esc(pkgName)}</strong>. You can change your mind at any time.</p>
  <p style="margin:0">Questions? Just reply to this email.</p>
  <p style="margin:18px 0 0;padding-top:12px;border-top:1px solid #E5E7EB;color:#6B7280;font-size:12px">${esc(info.name)} · ${esc(info.domain)}</p>
  </div></div>`

  const adminOk = await brevo(adminTo, `[Ad interest] ${organization} – ${pkgName} (${market})`, adminHtml, { email, name })
  if (!adminOk) {
    return json({ ok: false, error: 'We could not send your registration just now. Please try again in a few minutes.' }, 502)
  }
  await brevo(email, `We received your advertising interest – ${info.name}`, replyHtml, { email: adminTo, name: info.name })
  return json({ ok: true })
}
