import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { getUserProfile, putUserProfile } from '@/lib/user-profile-db'

const MAX_BYTES = 32 * 1024

async function userId() {
  const session = await auth.api.getSession({ headers: await headers() })
  return session?.user.id ?? null
}

// GET /api/profile — the signed-in user's registration profile
export async function GET() {
  const id = await userId()
  if (!id) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  return Response.json({ profile: await getUserProfile(id) })
}

// PUT /api/profile — save the signed-in user's profile
export async function PUT(request: Request) {
  const id = await userId()
  if (!id) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const text = await request.text()
  if (text.length > MAX_BYTES) return Response.json({ error: 'Profile too large' }, { status: 413 })
  let body: unknown
  try { body = JSON.parse(text) } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }) }

  const p = body as { version?: unknown; role?: unknown; species?: unknown }
  if (!p || typeof p !== 'object' || Array.isArray(p) || p.version !== 1 ||
      !['buyer', 'seller', 'both'].includes(p.role as string) || !Array.isArray(p.species)) {
    return Response.json({ error: 'Invalid profile' }, { status: 400 })
  }

  await putUserProfile(id, body)
  return Response.json({ ok: true })
}
