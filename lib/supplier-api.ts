import { currentUser } from './session'
import { getUserProfile } from './user-profile-db'
import { deliver } from './email'
import { saveMessage, markInvited, messagesToday } from './suppliers-db'

export const MAX_MESSAGES_PER_DAY = 50

/** The signed-in user if they are a buyer, plus their profile. */
export async function buyerContext() {
  const user = await currentUser()
  if (!user) return null
  const profile = (await getUserProfile(user.id)) as {
    role?: string; companyName?: string; contactName?: string; phone?: string
  } | null
  if (!profile || profile.role === 'seller') return { user, profile, isBuyer: false as const }
  return { user, profile, isBuyer: true as const }
}

export const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Saves a message, appends the buyer's signature and hands it to the email outbox. */
export async function sendToSupplier(o: {
  ownerId: string
  supplier: { id: string; email: string }
  buyer: { email: string; name: string; company: string; phone: string }
  kind: string
  subject: string
  body: string
}) {
  if (await messagesToday(o.ownerId) >= MAX_MESSAGES_PER_DAY) {
    return { error: `You can send up to ${MAX_MESSAGES_PER_DAY} emails a day.` } as const
  }
  const signature = [
    '', '—', o.buyer.name, o.buyer.company, o.buyer.email, o.buyer.phone,
    '', `Sent via SeaHub on behalf of ${o.buyer.company || o.buyer.name}. Reply to this email to answer them directly.`,
  ].filter((line, i, all) => line !== '' || all[i - 1] !== '').join('\n')
  const result = await deliver({ to: o.supplier.email, replyTo: o.buyer.email, subject: o.subject, text: `${o.body}\n${signature}` })
  const message = await saveMessage(o.ownerId, o.supplier.id, {
    kind: o.kind, subject: o.subject, body: o.body, status: result.status,
    error: result.status === 'failed' ? result.error : undefined,
  })
  if (o.kind === 'invitation') await markInvited(o.ownerId, o.supplier.id)
  return { message } as const
}

/** Where an invited supplier creates their account. */
export function signupUrl(request: Request) {
  const base = process.env.BETTER_AUTH_URL || new URL(request.url).origin
  return `${base.replace(/\/$/, '')}/register`
}
