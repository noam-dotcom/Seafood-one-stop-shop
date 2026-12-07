import { NextResponse, type NextRequest } from 'next/server'
import { verifyAdminCredentials } from '@/lib/admin-password'
import { ADMIN_COOKIE, ADMIN_SESSION_TTL_SECONDS, createSessionToken } from '@/lib/admin-session'

// Best-effort brute-force throttle. It is per server instance only; for
// multi-instance production add a shared limiter (e.g. Vercel Firewall rate limit).
const WINDOW_MS = 15 * 60 * 1000
const MAX_ATTEMPTS = 10
const attempts = new Map<string, { count: number; resetAt: number }>()

function isThrottled(ip: string): boolean {
  const now = Date.now()
  const entry = attempts.get(ip)
  if (!entry || entry.resetAt < now) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS })
    return false
  }
  entry.count++
  return entry.count > MAX_ATTEMPTS
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (isThrottled(ip)) {
    return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
  const { username, password } = (body ?? {}) as Record<string, unknown>
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password ||
      username.length > 200 || password.length > 200) {
    return NextResponse.json({ error: 'Invalid username or password' }, { status: 400 })
  }

  let ok: boolean
  try {
    ok = await verifyAdminCredentials(username, password)
  } catch (err) {
    console.error('[admin-login] configuration error:', (err as Error).message)
    return NextResponse.json({ error: 'Admin login is not configured' }, { status: 500 })
  }
  if (!ok) {
    return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 })
  }

  attempts.delete(ip)
  const response = NextResponse.json({ ok: true })
  response.cookies.set(ADMIN_COOKIE, await createSessionToken(username), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  })
  return response
}
