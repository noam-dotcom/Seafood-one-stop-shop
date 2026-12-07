// Usage: npm run admin:hash -- "<password>"
// Prints a value for ADMIN_PASSWORD_HASH. Never commit the output to git.
import { randomBytes, scryptSync } from 'node:crypto'

const password = process.argv[2]
if (!password || password.length < 12) {
  console.error('Usage: npm run admin:hash -- "<password>"   (minimum 12 characters)')
  process.exit(1)
}

const salt = randomBytes(16)
const hash = scryptSync(password, salt, 64)
console.log(`scrypt:${salt.toString('base64')}:${hash.toString('base64')}`)
