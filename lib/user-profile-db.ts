import 'server-only'
import { pool } from './db'

// Each signed-in user's registration profile (species, volumes, markets,
// licenses, certifications…) as one JSON document.
let ready: Promise<unknown> | null = null
function ensureTable() {
  ready ??= pool.query(`
    CREATE TABLE IF NOT EXISTS user_profile (
      user_id    TEXT PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
      data       JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`).catch(err => { ready = null; throw err })
  return ready
}

export async function getUserProfile(userId: string): Promise<unknown | null> {
  await ensureTable()
  const { rows } = await pool.query('SELECT data FROM user_profile WHERE user_id = $1', [userId])
  return rows[0]?.data ?? null
}

export async function putUserProfile(userId: string, data: unknown): Promise<void> {
  await ensureTable()
  await pool.query(
    `INSERT INTO user_profile (user_id, data, updated_at) VALUES ($1, $2, now())
     ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [userId, JSON.stringify(data)],
  )
}
