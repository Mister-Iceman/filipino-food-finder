import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { ADMIN_COOKIE, validAdminSession } from '@/lib/adminAuth'

// Admin pages and admin APIs need a signed-in admin (password checked on the
// server). The restaurant research page keeps its own separate review key.
const ADMIN_OPEN = ['/admin/login', '/api/admin/login', '/api/admin/logout', '/api/admin/session']

function needsAdmin(pathname: string) {
  const p = pathname.replace(/\/+$/, '') || '/'
  if (ADMIN_OPEN.includes(p)) return false
  if (p === '/admin/restaurant-research' || p.startsWith('/admin/restaurant-research/')) return false
  return (
    p === '/admin' ||
    p.startsWith('/admin/') ||
    p.startsWith('/api/admin/') ||
    p === '/api/agents' ||
    p.startsWith('/api/agents/')
  )
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  if (needsAdmin(pathname)) {
    const ok = await validAdminSession(request.cookies.get(ADMIN_COOKIE)?.value)
    if (!ok) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      const url = request.nextUrl.clone()
      url.pathname = '/admin/login'
      url.search = ''
      url.searchParams.set('next', pathname + request.nextUrl.search)
      return NextResponse.redirect(url)
    }
    const res = NextResponse.next()
    res.headers.set('Cache-Control', 'private, no-store')
    res.headers.set('X-Robots-Tag', 'noindex')
    return res
  }

  // List of old WordPress URLs that should return 410 Gone
  const wordpressCruft = [
    '/sample-page',
    '/register-2',
    '/login-2',
    '/reset-password',
    '/my-account',
    '/search-page',
    '/classifieds-archive-item',
    '/restaurants/category',
    '/tag',
    '/listing/custom-carpentry-services'
  ]

  // Check if the pathname starts with any of these patterns
  for (const cruft of wordpressCruft) {
    if (pathname.startsWith(cruft)) {
      // Return 410 Gone (permanent deletion)
      return new NextResponse(null, { status: 410 })
    }
  }

  // Check for any URLs containing WordPress patterns
  // Note: /restaurants/united-states/ is intentionally omitted — it is now
  // handled by a 301 redirect in next.config.ts so middleware must not 410 it.
  const wordpressPatterns = [
    '/restaurants/category/',
    '/tag/',
    '/listing/',
    '/classifieds-'
  ]

  for (const pattern of wordpressPatterns) {
    if (pathname.includes(pattern)) {
      // Return 410 Gone
      return new NextResponse(null, { status: 410 })
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
    '/api/admin/:path*',
    '/api/agents/:path*',
    '/api/agents',
  ],
}