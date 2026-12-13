import type { NextRequest } from 'next/server'
import { unauthorized } from '@/lib/session'
import { deleteSupplier } from '@/lib/suppliers-db'
import { buyerContext } from '@/lib/supplier-api'

// DELETE /api/suppliers/:id — remove a supplier and its message history
export async function DELETE(_req: NextRequest, ctx: RouteContext<'/api/suppliers/[id]'>) {
  const buyer = await buyerContext()
  if (!buyer) return unauthorized()
  const { id } = await ctx.params
  if (!(await deleteSupplier(buyer.user.id, id))) return Response.json({ error: 'Not found' }, { status: 404 })
  return Response.json({ ok: true })
}
