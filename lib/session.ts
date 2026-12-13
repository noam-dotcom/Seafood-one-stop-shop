import { headers } from 'next/headers'
import { auth } from './auth'

/** The signed-in user, or null. For route handlers and server components. */
export async function currentUser() {
  const session = await auth.api.getSession({ headers: await headers() })
  return session?.user ?? null
}

export const unauthorized = () => Response.json({ error: 'Please log in' }, { status: 401 })
