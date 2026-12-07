import { NextResponse, type NextRequest } from 'next/server'
import { ADMIN_COOKIE, verifySessionToken } from '@/lib/admin-session'

// Blocks /admin (and any future /api/admin/* route except login/logout)
// unless the request carries a valid signed admin session cookie.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === '/api/admin/login' || pathname === '/api/admin/logout') {
    return NextResponse.next()
  }

  const valid = await verifySessionToken(request.cookies.get(ADMIN_COOKIE)?.value)
  if (valid) return NextResponse.next()

  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const url = request.nextUrl.clone()
  url.pathname = '/'
  url.search = ''
  return NextResponse.redirect(url)
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
}
