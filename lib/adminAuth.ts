// Admin sign-in, checked on the server.
//
// The admin password lives only in the ADMIN_PASSWORD environment variable
// (set in Vercel). Signing in sets an httpOnly cookie that holds an expiry and
// an HMAC of it keyed by the password, so nothing secret ever reaches the
// browser, and changing the password signs everyone out.
//
// Uses Web Crypto so it runs in middleware as well as in route handlers.

export const ADMIN_COOKIE = 'ffnm_admin'
export const ADMIN_SESSION_SECONDS = 12 * 60 * 60

const MIN_LENGTH = 12

function adminPassword(): string | null {
  const p = process.env.ADMIN_PASSWORD
  return p && p.length >= MIN_LENGTH ? p : null
}

export function adminConfigured(): boolean {
  return adminPassword() !== null
}

const enc = new TextEncoder()

async function hmacHex(key: string, message: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', k, enc.encode(message))
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('')
}

// Compares two strings without leaking where they differ.
async function sameText(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([hmacHex('ffnm-compare', a), hmacHex('ffnm-compare', b)])
  let diff = 0
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i)
  return diff === 0
}

function signingKey(password: string) {
  return 'ffnm-admin-v1:' + password
}

export async function checkAdminPassword(provided: unknown): Promise<boolean> {
  const p = adminPassword()
  if (!p || typeof provided !== 'string' || provided.length === 0 || provided.length > 1024) return false
  return sameText(provided, p)
}

export async function newAdminSession(): Promise<string | null> {
  const p = adminPassword()
  if (!p) return null
  const expiry = Date.now() + ADMIN_SESSION_SECONDS * 1000
  return `${expiry}.${await hmacHex(signingKey(p), 'session:' + expiry)}`
}

export async function validAdminSession(raw: string | undefined | null): Promise<boolean> {
  const p = adminPassword()
  if (!p || !raw || !/^\d{10,14}\.[a-f0-9]{64}$/.test(raw)) return false
  const [expiryText, mac] = raw.split('.')
  const expiry = Number(expiryText)
  if (!(expiry > Date.now())) return false
  return sameText(mac, await hmacHex(signingKey(p), 'session:' + expiry))
}

function cookieFromHeader(header: string | null, name: string): string | undefined {
  if (!header) return undefined
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return decodeURIComponent(v.join('='))
  }
  return undefined
}

// For route handlers: true when the request carries a valid admin session.
export async function isAdminRequest(request: Request): Promise<boolean> {
  return validAdminSession(cookieFromHeader(request.headers.get('cookie'), ADMIN_COOKIE))
}

export function adminCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    path: '/',
    maxAge,
  }
}
