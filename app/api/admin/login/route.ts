import { NextRequest, NextResponse } from 'next/server'
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_SECONDS,
  adminConfigured,
  adminCookieOptions,
  checkAdminPassword,
  newAdminSession,
} from '@/lib/adminAuth'

// Best effort: slows down password guessing from one address.
const failures = new Map<string, { count: number; until: number }>()

export async function POST(request: NextRequest) {
  if (!adminConfigured()) {
    return NextResponse.json({ error: 'Admin sign-in is not set up yet. Add ADMIN_PASSWORD in Vercel.' }, { status: 503 })
  }
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  const f = failures.get(ip)
  if (f && f.count >= 5 && f.until > Date.now()) {
    return NextResponse.json({ error: 'Too many tries. Wait 15 minutes and try again.' }, { status: 429 })
  }

  const body = await request.json().catch(() => ({}))
  if (!(await checkAdminPassword(body?.password))) {
    const next = f && f.until > Date.now() ? f.count + 1 : 1
    failures.set(ip, { count: next, until: Date.now() + 15 * 60 * 1000 })
    await new Promise((r) => setTimeout(r, 800))
    return NextResponse.json({ error: 'Incorrect password' }, { status: 401 })
  }

  failures.delete(ip)
  const session = await newAdminSession()
  const res = NextResponse.json({ ok: true })
  res.cookies.set(ADMIN_COOKIE, session!, adminCookieOptions(ADMIN_SESSION_SECONDS))
  return res
}
