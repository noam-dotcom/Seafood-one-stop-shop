import { currentUser, unauthorized } from '@/lib/session'
import { deletePrice, updatePrice } from '@/lib/producer-prices-db'

// PATCH /api/producer-prices/:id — update price or availability (owner only)
export async function PATCH(request: Request, ctx: RouteContext<'/api/producer-prices/[id]'>) {
  const user = await currentUser()
  if (!user) return unauthorized()
  const { id } = await ctx.params

  let b: Record<string, unknown>
  try { b = await request.json() } catch { return Response.json({ error: 'Invalid request' }, { status: 400 }) }
  const u: { price?: number; available?: boolean } = {}
  if (b.price !== undefined) {
    const price = Number(b.price)
    if (!Number.isFinite(price) || price <= 0 || price > 100000) {
      return Response.json({ error: 'Enter a price above 0 (USD per kg)' }, { status: 400 })
    }
    u.price = Math.round(price * 100) / 100
  }
  if (typeof b.available === 'boolean') u.available = b.available
  if (u.price === undefined && u.available === undefined) return Response.json({ error: 'Nothing to update' }, { status: 400 })

  const row = await updatePrice(user.id, id, u)
  if (!row) return Response.json({ error: 'Not found' }, { status: 404 })
  return Response.json({ price: row })
}

// DELETE /api/producer-prices/:id
export async function DELETE(_request: Request, ctx: RouteContext<'/api/producer-prices/[id]'>) {
  const user = await currentUser()
  if (!user) return unauthorized()
  const { id } = await ctx.params
  if (!(await deletePrice(user.id, id))) return Response.json({ error: 'Not found' }, { status: 404 })
  return Response.json({ ok: true })
}
