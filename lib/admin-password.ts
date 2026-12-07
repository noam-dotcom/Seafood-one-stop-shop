// ─── ADMIN PASSWORD — scrypt hash comparison (server only) ─────────────────
// ADMIN_PASSWORD_HASH has the format `scrypt:<saltBase64>:<hashBase64>`.
// Generate it with: npm run admin:hash -- "<password>"
import 'server-only'
import { scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>

export async function verifyAdminCredentials(username: string, password: string): Promise<boolean> {
  const expectedUser = process.env.ADMIN_USERNAME
  const stored = process.env.ADMIN_PASSWORD_HASH
  if (!expectedUser || !stored) {
    throw new Error('ADMIN_USERNAME and ADMIN_PASSWORD_HASH must be set')
  }

  const [algo, saltB64, hashB64] = stored.split(':')
  if (algo !== 'scrypt' || !saltB64 || !hashB64) {
    throw new Error('ADMIN_PASSWORD_HASH has an invalid format')
  }
  const expectedHash = Buffer.from(hashB64, 'base64')

  // Always run scrypt, even for a wrong username, so timing doesn't reveal it.
  const actualHash = await scryptAsync(password, Buffer.from(saltB64, 'base64'), expectedHash.length)
  const userOk =
    username.length === expectedUser.length &&
    timingSafeEqual(Buffer.from(username), Buffer.from(expectedUser))
  return timingSafeEqual(actualHash, expectedHash) && userOk
}
