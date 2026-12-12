import { betterAuth } from 'better-auth'
import { nextCookies } from 'better-auth/next-js'
import { username } from 'better-auth/plugins/username'
import { pool } from './db'

// User accounts: username + password, stored in Postgres (tables: user,
// session, account, verification — create them with `npm run db:migrate`).
// Each user's registration answers live in the user_profile table (see lib/user-profile-db.ts).
export const auth = betterAuth({
  database: pool,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // stay signed in for 30 days
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  plugins: [
    username({ minUsernameLength: 3, maxUsernameLength: 30 }),
    nextCookies(), // keep last
  ],
})
