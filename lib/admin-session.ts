// ─── ADMIN SESSION — signed, HttpOnly cookie verified on the server ────────
// Runs in route handlers and in proxy.ts (Node.js runtime). Uses Web Crypto
// so the same code works everywhere. Never import this from a client component.

export const ADMIN_COOKIE = 'seahub_admin_session'
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 8 // 8 hours

const encoder = new TextEncoder()

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET must be set to at least 32 characters')
  }
  return secret
}

function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  let bin = ''
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i])
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(getSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  return toBase64Url(await crypto.subtle.sign('HMAC', key, encoder.encode(data)))
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/** Token format: `<username>.<expiresAtUnixSeconds>.<signature>` */
export async function createSessionToken(username: string): Promise<string> {
  const expires = Math.floor(Date.now() / 1000) + ADMIN_SESSION_TTL_SECONDS
  const payload = `${toBase64Url(encoder.encode(username))}.${expires}`
  return `${payload}.${await hmac(payload)}`
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false
  const parts = token.split('.')
  if (parts.length !== 3) return false
  const [user, expires, signature] = parts
  const exp = Number(expires)
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false
  try {
    return safeEqual(signature, await hmac(`${user}.${expires}`))
  } catch {
    return false
  }
}
