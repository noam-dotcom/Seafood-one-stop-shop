import { pool } from './db'

// Prices that sellers (producers) publish for their own products. Buyers see
// them live on the Prices page, filtered to their species.
let ready: Promise<unknown> | null = null
function ensureTable() {
  ready ??= pool.query(`
    CREATE TABLE IF NOT EXISTS producer_price (
      id          TEXT PRIMARY KEY,
      owner_id    TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
      product     TEXT NOT NULL,
      species     TEXT NOT NULL,
      form        TEXT NOT NULL,
      origin      TEXT NOT NULL DEFAULT '',
      price       NUMERIC(12,2) NOT NULL,
      prev_price  NUMERIC(12,2),
      incoterm    TEXT NOT NULL DEFAULT '',
      min_order   TEXT NOT NULL DEFAULT '',
      notes       TEXT NOT NULL DEFAULT '',
      available   BOOLEAN NOT NULL DEFAULT true,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS producer_price_owner_idx ON producer_price(owner_id);
    CREATE INDEX IF NOT EXISTS producer_price_species_idx ON producer_price(species);
  `).catch(err => { ready = null; throw err })
  return ready
}

export interface PriceRow {
  id: string
  product: string
  species: string
  form: string
  origin: string
  price: number
  prevPrice: number | null
  incoterm: string
  minOrder: string
  notes: string
  available: boolean
  updatedAt: string
  producer?: string
  producerCountry?: string
}

const COLS = `p.id, p.product, p.species, p.form, p.origin, p.price::float AS price,
  p.prev_price::float AS "prevPrice", p.incoterm, p.min_order AS "minOrder", p.notes,
  p.available, p.updated_at AS "updatedAt"`

export async function listOwnPrices(ownerId: string): Promise<PriceRow[]> {
  await ensureTable()
  const { rows } = await pool.query(`SELECT ${COLS} FROM producer_price p WHERE p.owner_id = $1 ORDER BY p.updated_at DESC`, [ownerId])
  return rows
}

/** Every available offer from every producer, with the producer's company name. */
export async function listOffers(): Promise<PriceRow[]> {
  await ensureTable()
  const { rows } = await pool.query(`
    SELECT ${COLS},
      COALESCE(NULLIF(up.data->>'companyName', ''), u.name) AS producer,
      COALESCE(up.data->>'country', '') AS "producerCountry"
    FROM producer_price p
    JOIN "user" u ON u.id = p.owner_id
    LEFT JOIN user_profile up ON up.user_id = p.owner_id
    WHERE p.available
    ORDER BY p.updated_at DESC
    LIMIT 500`)
  return rows
}

export async function countOwnPrices(ownerId: string): Promise<number> {
  await ensureTable()
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM producer_price WHERE owner_id = $1', [ownerId])
  return rows[0].n
}

export interface PriceInput {
  product: string; species: string; form: string; origin: string
  price: number; incoterm: string; minOrder: string; notes: string
}

export async function addPrice(ownerId: string, d: PriceInput): Promise<PriceRow> {
  await ensureTable()
  const { rows } = await pool.query(`
    INSERT INTO producer_price AS p (id, owner_id, product, species, form, origin, price, incoterm, min_order, notes)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING ${COLS}`,
    [crypto.randomUUID(), ownerId, d.product, d.species, d.form, d.origin, d.price, d.incoterm, d.minOrder, d.notes])
  return rows[0]
}

/** Changes price and/or availability. A new price keeps the old one as prev_price. */
export async function updatePrice(ownerId: string, id: string, u: { price?: number; available?: boolean }): Promise<PriceRow | null> {
  await ensureTable()
  const { rows } = await pool.query(`
    UPDATE producer_price AS p SET
      prev_price = CASE WHEN $3::numeric IS NOT NULL AND $3::numeric <> p.price THEN p.price ELSE p.prev_price END,
      price      = COALESCE($3::numeric, p.price),
      available  = COALESCE($4::boolean, p.available),
      updated_at = now()
    WHERE p.id = $1 AND p.owner_id = $2 RETURNING ${COLS}`,
    [id, ownerId, u.price ?? null, u.available ?? null])
  return rows[0] ?? null
}

export async function deletePrice(ownerId: string, id: string): Promise<boolean> {
  await ensureTable()
  const r = await pool.query('DELETE FROM producer_price WHERE id = $1 AND owner_id = $2', [id, ownerId])
  return (r.rowCount ?? 0) > 0
}
