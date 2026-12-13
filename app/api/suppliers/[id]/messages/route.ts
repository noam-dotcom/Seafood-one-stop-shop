import type { NextRequest } from 'next/server'
import { unauthorized } from '@/lib/session'
import { getSupplier, listMessages } from '@/lib/suppliers-db'
import { buyerContext, sendToSupplier, signupUrl, str } from '@/lib/supplier-api'
import { DEFAULT_INVITE_NOTE, MESSAGE_KINDS, invitationEmail } from '@/lib/supplier-messages'

// GET /api/suppliers/:id/messages — emails sent to this supplier
export async function GET(_req: NextRequest, ctx: RouteContext<'/api/suppliers/[id]/messages'>) {
  const buyer = await buyerContext()
  if (!buyer) return unauthorized()
  const { id } = await ctx.params
  if (!(await getSupplier(buyer.user.id, id))) return Response.json({ error: 'Not found' }, { status: 404 })
  return Response.json({ messages: await listMessages(buyer.user.id, id) })
}

// POST /api/suppliers/:id/messages — email the supplier (a request, confirmation… or a new invitation)
export async function POST(request: NextRequest, ctx: RouteContext<'/api/suppliers/[id]/messages'>) {
  const buyer = await buyerContext()
  if (!buyer) return unauthorized()
  if (!buyer.isBuyer) return Response.json({ error: 'Suppliers are for buyer accounts' }, { status: 403 })
  const { id } = await ctx.params
  const supplier = await getSupplier(buyer.user.id, id)
  if (!supplier) return Response.json({ error: 'Not found' }, { status: 404 })

  let b: Record<string, unknown>
  try { b = await request.json() } catch { return Response.json({ error: 'Invalid request' }, { status: 400 }) }
  const kind = str(b.kind, 40)
  const buyerCompany = buyer.profile?.companyName || buyer.user.name

  let subject: string, body: string
  if (kind === 'invitation') {
    if (supplier.joined) return Response.json({ error: 'This supplier is already on SeaHub' }, { status: 400 })
    ;({ subject, body } = invitationEmail({
      buyerCompany, supplierContact: supplier.contactName,
      note: str(b.body, 2000) || DEFAULT_INVITE_NOTE, signupUrl: signupUrl(request),
    }))
  } else {
    if (!MESSAGE_KINDS.some(k => k.id === kind)) return Response.json({ error: 'Unknown message type' }, { status: 400 })
    subject = str(b.subject, 200)
    body = str(b.body, 5000)
    const errors: Record<string, string> = {}
    if (!subject) errors.subject = 'Required'
    if (!body) errors.body = 'Required'
    if (Object.keys(errors).length) return Response.json({ errors }, { status: 400 })
  }

  const result = await sendToSupplier({
    ownerId: buyer.user.id, supplier,
    buyer: { email: buyer.user.email, name: buyer.profile?.contactName || buyer.user.name, company: buyerCompany, phone: buyer.profile?.phone ?? '' },
    kind, subject, body,
  })
  if ('error' in result) return Response.json({ error: result.error }, { status: 429 })
  return Response.json({ message: result.message }, { status: 201 })
}
