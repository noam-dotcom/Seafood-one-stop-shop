import { unauthorized } from '@/lib/session'
import { EMAIL_SENDING_ENABLED } from '@/lib/email'
import { addSupplier, countSuppliers, getSupplier, listSuppliers } from '@/lib/suppliers-db'
import { buyerContext, EMAIL_RE, sendToSupplier, signupUrl, str } from '@/lib/supplier-api'
import { DEFAULT_INVITE_NOTE, invitationEmail } from '@/lib/supplier-messages'

const MAX_SUPPLIERS = 200

// GET /api/suppliers — the buyer's suppliers
export async function GET() {
  const ctx = await buyerContext()
  if (!ctx) return unauthorized()
  if (!ctx.isBuyer) return Response.json({ error: 'Suppliers are for buyer accounts' }, { status: 403 })
  return Response.json({ suppliers: await listSuppliers(ctx.user.id), emailSending: EMAIL_SENDING_ENABLED })
}

// POST /api/suppliers — add a supplier, optionally inviting them to SeaHub
export async function POST(request: Request) {
  const ctx = await buyerContext()
  if (!ctx) return unauthorized()
  if (!ctx.isBuyer) return Response.json({ error: 'Suppliers are for buyer accounts' }, { status: 403 })

  let b: Record<string, unknown>
  try { b = await request.json() } catch { return Response.json({ error: 'Invalid request' }, { status: 400 }) }

  const data = {
    company: str(b.company, 120),
    contactName: str(b.contactName, 120),
    email: str(b.email, 200).toLowerCase(),
    phone: str(b.phone, 40),
    country: str(b.country, 60),
    species: Array.isArray(b.species) ? b.species.filter((s): s is string => typeof s === 'string').slice(0, 30).map(s => s.slice(0, 30)) : [],
    notes: str(b.notes, 1000),
  }
  const errors: Record<string, string> = {}
  if (!data.company) errors.company = 'Required'
  if (!EMAIL_RE.test(data.email)) errors.email = 'Enter a valid email'
  else if (data.email === ctx.user.email.toLowerCase()) errors.email = 'This is your own email'
  if (Object.keys(errors).length) return Response.json({ errors }, { status: 400 })

  if (await countSuppliers(ctx.user.id) >= MAX_SUPPLIERS) {
    return Response.json({ error: `You can save up to ${MAX_SUPPLIERS} suppliers.` }, { status: 400 })
  }
  const id = await addSupplier(ctx.user.id, data)
  if (!id) return Response.json({ errors: { email: 'You already have a supplier with this email' } }, { status: 409 })

  if (b.invite === true) {
    const buyerCompany = ctx.profile?.companyName || ctx.user.name
    const mail = invitationEmail({
      buyerCompany, supplierContact: data.contactName,
      note: str(b.inviteNote, 2000) || DEFAULT_INVITE_NOTE, signupUrl: signupUrl(request),
    })
    await sendToSupplier({
      ownerId: ctx.user.id, supplier: { id, email: data.email },
      buyer: { email: ctx.user.email, name: ctx.profile?.contactName || ctx.user.name, company: buyerCompany, phone: ctx.profile?.phone ?? '' },
      kind: 'invitation', subject: mail.subject, body: mail.body,
    })
  }
  return Response.json({ supplier: await getSupplier(ctx.user.id, id) }, { status: 201 })
}
