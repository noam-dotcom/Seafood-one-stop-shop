import { currentUser, unauthorized } from '@/lib/session'
import { getUserProfile } from '@/lib/user-profile-db'
import { addPrice, countOwnPrices, listOffers, listOwnPrices } from '@/lib/producer-prices-db'
import { str } from '@/lib/supplier-api'

const FORMS = ['frozen-seafood', 'frozen-value-added', 'seafood-specials', 'fresh-seafood']
const MAX_PRICES = 300

async function sellerOf(userId: string) {
  const profile = (await getUserProfile(userId)) as { role?: string } | null
  return !!profile && (profile.role === 'seller' || profile.role === 'both')
}

// GET /api/producer-prices — all live producer offers, plus the caller's own list if they sell
export async function GET() {
  const user = await currentUser()
  if (!user) return unauthorized()
  const [offers, mine] = await Promise.all([
    listOffers(),
    (await sellerOf(user.id)) ? listOwnPrices(user.id) : Promise.resolve(null),
  ])
  return Response.json({ offers: offers.map(o => ({ ...o, own: mine?.some(m => m.id === o.id) ?? false })), mine })
}

// POST /api/producer-prices — a seller adds a product price
export async function POST(request: Request) {
  const user = await currentUser()
  if (!user) return unauthorized()
  if (!(await sellerOf(user.id))) return Response.json({ error: 'Only seller accounts can publish prices' }, { status: 403 })

  let b: Record<string, unknown>
  try { b = await request.json() } catch { return Response.json({ error: 'Invalid request' }, { status: 400 }) }
  const d = {
    product: str(b.product, 120),
    species: str(b.species, 40),
    form: str(b.form, 40),
    origin: str(b.origin, 60),
    price: Number(b.price),
    incoterm: str(b.incoterm, 10),
    minOrder: str(b.minOrder, 40),
    notes: str(b.notes, 300),
  }
  if (!d.product) return Response.json({ error: 'Enter the product name' }, { status: 400 })
  if (!/^[a-z][a-z-]{1,29}$/.test(d.species)) return Response.json({ error: 'Choose a species' }, { status: 400 })
  if (!FORMS.includes(d.form)) return Response.json({ error: 'Choose a product form' }, { status: 400 })
  if (!Number.isFinite(d.price) || d.price <= 0 || d.price > 100000) {
    return Response.json({ error: 'Enter a price above 0 (USD per kg)' }, { status: 400 })
  }
  if (await countOwnPrices(user.id) >= MAX_PRICES) {
    return Response.json({ error: `You can list up to ${MAX_PRICES} products` }, { status: 400 })
  }
  d.price = Math.round(d.price * 100) / 100
  return Response.json({ price: await addPrice(user.id, d) }, { status: 201 })
}
