// Interest registration handler tests: validation, bot checks, rate limit,
// and what each email contains. Brevo is mocked; nothing is sent.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const dir = process.env.AD_JS_DIR
const { handleInterest } = await import(pathToFileURL(`${dir}/interest.js`).href)

process.env.BREVO_API_KEY = 'test-key'
process.env.BREVO_SENDER_EMAIL = 'sender@example.org'
delete process.env.AD_INTEREST_EMAIL
delete process.env.ADMIN_EMAIL

let sent = []
let brevoOk = true
globalThis.fetch = async (url, init) => {
  assert.equal(url, 'https://api.brevo.com/v3/smtp/email')
  sent.push(JSON.parse(init.body))
  return new Response('{}', { status: brevoOk ? 201 : 500 })
}

let ipN = 0
function req(body, { ip, raw } = {}) {
  const text = raw ?? JSON.stringify(body)
  return new Request('https://example.org/api/advertise/interest', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip ?? `10.0.0.${++ipN}`, 'content-length': String(text.length) },
    body: text,
  })
}
const good = { name: 'Ana Cruz', email: 'Ana@Example.com', organization: 'Lola Bakery', market: 'US', region: 'CA', city: 'Daly City', sites: 'ffnm', package: 'ffnm_local_hero', count: '2', message: 'Hello', elapsed_ms: 9000 }

test('valid registration sends one admin notice and one plain confirmation', async () => {
  sent = []
  const res = await handleInterest(req(good), 'ffnm')
  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), { ok: true })
  assert.equal(sent.length, 2)
  const [admin, confirm] = sent
  assert.equal(admin.to[0].email, 'hello@filipinofoodnearme.org')
  assert.equal(admin.replyTo.email, 'ana@example.com')
  assert.match(admin.htmlContent, /Lola Bakery/)
  assert.match(admin.htmlContent, /Local Hero/)
  assert.equal(confirm.to[0].email, 'ana@example.com')
  // The confirmation carries no free text typed into the form.
  for (const typed of ['Ana Cruz', 'Lola Bakery', 'Daly City', 'Hello']) assert.ok(!confirm.htmlContent.includes(typed), typed)
  assert.equal(res.headers.get('cache-control'), 'no-store')
})

test('admin inbox: AD_INTEREST_EMAIL first, then ADMIN_EMAIL on FENM only', async () => {
  process.env.ADMIN_EMAIL = 'admin@example.org'
  sent = []; await handleInterest(req({ ...good, sites: 'fenm', package: 'fenm_local_boost' }), 'fenm')
  assert.equal(sent[0].to[0].email, 'admin@example.org')
  sent = []; await handleInterest(req(good), 'ffnm')
  assert.equal(sent[0].to[0].email, 'hello@filipinofoodnearme.org')
  process.env.AD_INTEREST_EMAIL = 'ads@example.org'
  sent = []; await handleInterest(req(good), 'fenm')
  assert.equal(sent[0].to[0].email, 'ads@example.org')
  delete process.env.AD_INTEREST_EMAIL; delete process.env.ADMIN_EMAIL
})

test('HTML typed into fields is stripped or escaped in the admin email', async () => {
  sent = []
  await handleInterest(req({ ...good, organization: '<img src=x onerror=alert(1)>Bakery "A&B"', message: '<script>x</script>hi' }), 'ffnm')
  const html = sent[0].htmlContent
  assert.ok(!html.includes('<img'))
  assert.ok(!html.includes('<script'))
  assert.match(html, /Bakery &quot;A&amp;B&quot;/)
})

test('validation errors return 400 and send nothing', async () => {
  const cases = [
    [{ ...good, name: '' }, /name/],
    [{ ...good, email: 'nope' }, /email/],
    [{ ...good, organization: '' }, /organization/],
    [{ ...good, website: 'javascript:alert(1)' }, /Website/],
    [{ ...good, market: 'MX' }, /United States or Canada/],
    [{ ...good, sites: 'all' }, /which website/],
    [{ ...good, package: 'free_money' }, /package/],
  ]
  for (const [body, msg] of cases) {
    sent = []
    const res = await handleInterest(req(body), 'ffnm')
    assert.equal(res.status, 400)
    assert.match((await res.json()).error, msg)
    assert.equal(sent.length, 0)
  }
  sent = []
  const bad = await handleInterest(req(null, { raw: 'not json' }), 'ffnm')
  assert.equal(bad.status, 400)
  const arr = await handleInterest(req(null, { raw: '[1,2]' }), 'ffnm')
  assert.equal(arr.status, 400)
  assert.equal(sent.length, 0)
})

test('oversized body is refused with 413', async () => {
  sent = []
  const res = await handleInterest(req({ ...good, message: 'x'.repeat(20_000) }), 'ffnm')
  assert.equal(res.status, 413)
  assert.equal(sent.length, 0)
})

test('bots get a quiet ok and nothing is sent', async () => {
  sent = []
  const a = await handleInterest(req({ ...good, company_website: 'http://spam.example' }), 'ffnm')
  const b = await handleInterest(req({ ...good, elapsed_ms: 400 }), 'ffnm')
  assert.equal(a.status, 200); assert.equal(b.status, 200)
  assert.equal(sent.length, 0)
})

test('rate limit: 5 an hour from one connection', async () => {
  sent = []
  const codes = []
  for (let i = 0; i < 6; i++) codes.push((await handleInterest(req(good, { ip: '192.0.2.77' }), 'ffnm')).status)
  assert.deepEqual(codes, [200, 200, 200, 200, 200, 429])
  assert.equal(sent.length, 10)
})

test('if the admin notice fails, the visitor is told and no confirmation goes out', async () => {
  brevoOk = false; sent = []
  const res = await handleInterest(req(good), 'ffnm')
  brevoOk = true
  assert.equal(res.status, 502)
  assert.equal(sent.length, 1)
})

test('missing email settings fail safely with 502', async () => {
  const key = process.env.BREVO_API_KEY; delete process.env.BREVO_API_KEY
  sent = []
  const res = await handleInterest(req(good), 'ffnm')
  process.env.BREVO_API_KEY = key
  assert.equal(res.status, 502)
  assert.equal(sent.length, 0)
})

test('Canada registrations are accepted as interest only', async () => {
  sent = []
  const res = await handleInterest(req({ ...good, market: 'CA', region: 'ON', city: 'Toronto' }), 'ffnm')
  assert.equal(res.status, 200)
  assert.match(sent[0].htmlContent, /Canada \(paid advertising not yet available\)/)
  assert.match(sent[1].htmlContent, /later in Canada/)
})
