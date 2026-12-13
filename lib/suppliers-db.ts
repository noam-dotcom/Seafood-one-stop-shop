import { pool } from './db'

// A buyer's own suppliers / producers, and every email sent to them.
let ready: Promise<unknown> | null = null
function ensureTables() {
  ready ??= pool.query(`
    CREATE TABLE IF NOT EXISTS supplier (
      id            TEXT PRIMARY KEY,
      owner_id      TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
      company       TEXT NOT NULL,
      contact_name  TEXT NOT NULL DEFAULT '',
      email         TEXT NOT NULL,
      phone         TEXT NOT NULL DEFAULT '',
      country       TEXT NOT NULL DEFAULT '',
      species       TEXT[] NOT NULL DEFAULT '{}',
      notes         TEXT NOT NULL DEFAULT '',
      invited_at    TIMESTAMPTZ,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (owner_id, email)
    );
    CREATE TABLE IF NOT EXISTS supplier_message (
      id           TEXT PRIMARY KEY,
      supplier_id  TEXT NOT NULL REFERENCES supplier(id) ON DELETE CASCADE,
      owner_id     TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
      kind         TEXT NOT NULL,
      subject      TEXT NOT NULL,
      body         TEXT NOT NULL,
      status       TEXT NOT NULL,
      error        TEXT,
      created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
      sent_at      TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS supplier_owner_idx ON supplier(owner_id);
    CREATE INDEX IF NOT EXISTS supplier_message_supplier_idx ON supplier_message(supplier_id, created_at DESC);
  `).catch(err => { ready = null; throw err })
  return ready
}

export interface SupplierRow {
  id: string
  company: string
  contactName: string
  email: string
  phone: string
  country: string
  species: string[]
  notes: string
  invitedAt: string | null
  createdAt: string
  /** The supplier has a SeaHub account with this email. */
  joined: boolean
  messageCount: number
  lastMessageAt: string | null
}

export interface MessageRow {
  id: string
  kind: string
  subject: string
  body: string
  status: 'queued' | 'sent' | 'failed'
  error: string | null
  createdAt: string
  sentAt: string | null
}

const SUPPLIER_COLS = `
  s.id, s.company, s.contact_name AS "contactName", s.email, s.phone, s.country, s.species, s.notes,
  s.invited_at AS "invitedAt", s.created_at AS "createdAt",
  EXISTS (SELECT 1 FROM "user" u WHERE lower(u.email) = lower(s.email)) AS joined,
  (SELECT count(*)::int FROM supplier_message m WHERE m.supplier_id = s.id) AS "messageCount",
  (SELECT max(m.created_at) FROM supplier_message m WHERE m.supplier_id = s.id) AS "lastMessageAt"`

export async function listSuppliers(ownerId: string): Promise<SupplierRow[]> {
  await ensureTables()
  const { rows } = await pool.query(
    `SELECT ${SUPPLIER_COLS} FROM supplier s WHERE s.owner_id = $1 ORDER BY s.created_at DESC`, [ownerId])
  return rows
}

export async function getSupplier(ownerId: string, id: string): Promise<SupplierRow | null> {
  await ensureTables()
  const { rows } = await pool.query(
    `SELECT ${SUPPLIER_COLS} FROM supplier s WHERE s.owner_id = $1 AND s.id = $2`, [ownerId, id])
  return rows[0] ?? null
}

export async function countSuppliers(ownerId: string): Promise<number> {
  await ensureTables()
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM supplier WHERE owner_id = $1', [ownerId])
  return rows[0].n
}

/** Returns null when this buyer already has a supplier with that email. */
export async function addSupplier(ownerId: string, s: {
  company: string; contactName: string; email: string; phone: string; country: string; species: string[]; notes: string
}): Promise<string | null> {
  await ensureTables()
  const id = crypto.randomUUID()
  const { rowCount } = await pool.query(
    `INSERT INTO supplier (id, owner_id, company, contact_name, email, phone, country, species, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (owner_id, email) DO NOTHING`,
    [id, ownerId, s.company, s.contactName, s.email, s.phone, s.country, s.species, s.notes])
  return rowCount ? id : null
}

export async function deleteSupplier(ownerId: string, id: string): Promise<boolean> {
  await ensureTables()
  const { rowCount } = await pool.query('DELETE FROM supplier WHERE owner_id = $1 AND id = $2', [ownerId, id])
  return !!rowCount
}

export async function markInvited(ownerId: string, id: string) {
  await pool.query('UPDATE supplier SET invited_at = now() WHERE owner_id = $1 AND id = $2', [ownerId, id])
}

export async function listMessages(ownerId: string, supplierId: string): Promise<MessageRow[]> {
  await ensureTables()
  const { rows } = await pool.query(
    `SELECT id, kind, subject, body, status, error, created_at AS "createdAt", sent_at AS "sentAt"
     FROM supplier_message WHERE owner_id = $1 AND supplier_id = $2 ORDER BY created_at DESC LIMIT 100`,
    [ownerId, supplierId])
  return rows
}

/** Messages this user created in the last 24 hours (abuse limit). */
export async function messagesToday(ownerId: string): Promise<number> {
  await ensureTables()
  const { rows } = await pool.query(
    `SELECT count(*)::int AS n FROM supplier_message WHERE owner_id = $1 AND created_at > now() - interval '24 hours'`,
    [ownerId])
  return rows[0].n
}

export async function saveMessage(ownerId: string, supplierId: string, m: {
  kind: string; subject: string; body: string; status: string; error?: string
}): Promise<MessageRow> {
  await ensureTables()
  const { rows } = await pool.query(
    `INSERT INTO supplier_message (id, supplier_id, owner_id, kind, subject, body, status, error, sent_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CASE WHEN $7 = 'sent' THEN now() END)
     RETURNING id, kind, subject, body, status, error, created_at AS "createdAt", sent_at AS "sentAt"`,
    [crypto.randomUUID(), supplierId, ownerId, m.kind, m.subject, m.body, m.status, m.error ?? null])
  return rows[0]
}
