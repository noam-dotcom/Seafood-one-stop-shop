// ─── OUTGOING EMAIL ─────────────────────────────────────────────────────────
// Every email SeaHub sends to a supplier is first saved in supplier_message
// (lib/suppliers-db.ts) and then handed to deliver().
//
// Sending is not switched on yet: SeaHub has no sending domain. Until one is
// set up, deliver() leaves messages as 'queued' ("Not sent yet" in the app).
// To switch it on: add the Resend integration on Vercel
// (`vercel integration add resend/resend-email --meta domain=<your domain>`),
// verify the domain's DNS records, and implement deliver() with Resend's SDK.

export interface OutgoingEmail {
  to: string
  replyTo: string
  subject: string
  text: string
}

export type DeliveryResult =
  | { status: 'sent' }
  | { status: 'queued' }
  | { status: 'failed'; error: string }

export const EMAIL_SENDING_ENABLED = false

export async function deliver(email: OutgoingEmail): Promise<DeliveryResult> {
  void email
  return { status: 'queued' }
}
