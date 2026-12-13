// Message types a buyer can send to a supplier, with starting text.
// Shared by the My Suppliers page (client) and the API (server).

export const MESSAGE_KINDS = [
  { id: 'quote-request', label: 'Request for quote',
    subject: 'Request for quote',
    body: 'Hello,\n\nPlease send us your best price and availability for:\n\n• Product:\n• Specification / size:\n• Quantity:\n• Delivery (Incoterm, port, date):\n\nThank you.' },
  { id: 'order-confirmation', label: 'Order confirmation',
    subject: 'Order confirmation',
    body: 'Hello,\n\nWe confirm our order as agreed:\n\n• Product:\n• Quantity:\n• Price:\n• Delivery:\n• Payment terms:\n\nPlease confirm receipt and send the proforma invoice.' },
  { id: 'documents', label: 'Documents request',
    subject: 'Documents needed for shipment',
    body: 'Hello,\n\nFor the coming shipment please send:\n\n• Health certificate\n• Catch certificate / certificate of origin\n• Packing list and commercial invoice\n• Certificates (e.g. MSC / ASC / BAP)\n\nThank you.' },
  { id: 'shipment', label: 'Shipment update',
    subject: 'Shipment update',
    body: 'Hello,\n\nCould you please update us on the shipment status, container number and ETA?\n\nThank you.' },
  { id: 'general', label: 'Other',
    subject: '',
    body: '' },
] as const

export type MessageKind = (typeof MESSAGE_KINDS)[number]['id'] | 'invitation'

export const KIND_LABEL: Record<string, string> = {
  invitation: 'Invitation to SeaHub',
  ...Object.fromEntries(MESSAGE_KINDS.map(k => [k.id, k.label])),
}

export const DEFAULT_INVITE_NOTE =
  'We would like to work with you through SeaHub, where we manage our seafood purchasing: requests, confirmations and documents in one place.'

/** The text of an invitation email. */
export function invitationEmail(o: { buyerCompany: string; supplierContact: string; note: string; signupUrl: string }) {
  return {
    subject: `${o.buyerCompany} invites you to join SeaHub`,
    body:
      `Hello${o.supplierContact ? ` ${o.supplierContact}` : ''},\n\n` +
      `${o.note.trim()}\n\n` +
      `Create your free SeaHub account as a seller here:\n${o.signupUrl}\n\n` +
      `Use this email address when you register, so we are connected automatically.`,
  }
}
