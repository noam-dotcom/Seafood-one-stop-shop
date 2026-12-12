import { Pool } from 'pg'

// One shared Postgres pool (Neon) for Better Auth and SeaHub's own tables.
// DATABASE_URL is provisioned by the Neon integration on Vercel; pull it locally
// with `vercel env pull .env.local`.
const globalForDb = globalThis as unknown as { seahubPool?: Pool }

export const pool =
  globalForDb.seahubPool ??
  new Pool({ connectionString: process.env.DATABASE_URL, max: 5 })

if (process.env.NODE_ENV !== 'production') globalForDb.seahubPool = pool
