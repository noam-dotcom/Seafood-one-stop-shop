'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle, CheckCircle2, ChevronDown, Clock, Factory, Loader2, Mail, MailWarning, Plus, Send, Trash2, UserPlus, X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { authClient } from '@/lib/auth-client'
import { SPECIES_BY_ID, SPECIES_CATALOG, focusSpeciesIds, isBuyer, useProfile } from '@/lib/profile'
import { DEFAULT_INVITE_NOTE, KIND_LABEL, MESSAGE_KINDS } from '@/lib/supplier-messages'
import type { MessageRow, SupplierRow } from '@/lib/suppliers-db'

type Errors = Record<string, string>
const inputCls = (err?: string) => cn(
  'w-full px-3 py-2.5 border rounded-xl text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-ocean-300',
  err ? 'border-red-300' : 'border-slate-200')
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

function Field({ label, error, required, children }: { label: string; error?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-slate-800 mb-1.5">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>
      {children}
      {error && <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" />{error}</p>}
    </div>
  )
}

function StatusBadge({ status }: { status: MessageRow['status'] }) {
  if (status === 'sent') return <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-full px-2 py-0.5"><CheckCircle2 className="w-3 h-3" />Sent</span>
  if (status === 'failed') return <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 rounded-full px-2 py-0.5"><AlertCircle className="w-3 h-3" />Failed</span>
  return <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 rounded-full px-2 py-0.5"><Clock className="w-3 h-3" />Not sent yet</span>
}

function SupplierStatus({ s }: { s: SupplierRow }) {
  if (s.joined) return <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-full px-2.5 py-1"><CheckCircle2 className="w-3.5 h-3.5" />On SeaHub</span>
  if (s.invitedAt) return <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 bg-sky-50 rounded-full px-2.5 py-1"><Mail className="w-3.5 h-3.5" />Invited {fmtDate(s.invitedAt)}</span>
  return <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 bg-slate-100 rounded-full px-2.5 py-1">Not invited</span>
}

// ─── Add supplier ───────────────────────────────────────────────────────────

function AddSupplierForm({ speciesChoices, onAdded, onCancel }: {
  speciesChoices: string[]; onAdded: (s: SupplierRow) => void; onCancel: () => void
}) {
  const [f, setF] = useState({ company: '', contactName: '', email: '', phone: '', country: '', notes: '' })
  const [species, setSpecies] = useState<string[]>([])
  const [invite, setInvite] = useState(true)
  const [inviteNote, setInviteNote] = useState(DEFAULT_INVITE_NOTE)
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f, v: string) => { setF(x => ({ ...x, [k]: v })); setErrors(e => { const n = { ...e }; delete n[k]; delete n.form; return n }) }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Errors = {}
    if (!f.company.trim()) errs.company = 'Required'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) errs.email = 'Enter a valid email'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      const res = await fetch('/api/suppliers', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, species, invite, inviteNote }),
      })
      const data = await res.json()
      if (!res.ok) { setErrors(data.errors ?? { form: data.error ?? 'Could not save the supplier' }); return }
      onAdded(data.supplier)
    } catch { setErrors({ form: 'Could not reach SeaHub. Check your connection and try again.' }) }
    finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Add a supplier or producer</h2>
        <button type="button" onClick={onCancel} aria-label="Close" className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"><X className="w-5 h-5" /></button>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Company" required error={errors.company}>
          <input value={f.company} onChange={e => set('company', e.target.value)} className={inputCls(errors.company)} placeholder="e.g. Nordic Catch AS" />
        </Field>
        <Field label="Contact person">
          <input value={f.contactName} onChange={e => set('contactName', e.target.value)} className={inputCls()} />
        </Field>
        <Field label="Email" required error={errors.email}>
          <input type="email" value={f.email} onChange={e => set('email', e.target.value)} autoCapitalize="none" className={inputCls(errors.email)} placeholder="sales@supplier.com" />
        </Field>
        <Field label="Phone / WhatsApp">
          <input value={f.phone} onChange={e => set('phone', e.target.value)} className={inputCls()} />
        </Field>
        <Field label="Country">
          <input value={f.country} onChange={e => set('country', e.target.value)} className={inputCls()} />
        </Field>
      </div>
      <Field label="What you buy from them">
        <div className="flex flex-wrap gap-2">
          {speciesChoices.map(id => {
            const on = species.includes(id)
            return (
              <button key={id} type="button" onClick={() => setSpecies(s => on ? s.filter(x => x !== id) : [...s, id])}
                className={cn('px-3 py-1.5 rounded-full text-sm border transition-colors',
                  on ? 'bg-ocean-600 border-ocean-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-ocean-300')}>
                {SPECIES_BY_ID[id]?.icon} {SPECIES_BY_ID[id]?.label}
              </button>
            )
          })}
        </div>
      </Field>
      <Field label="Notes (only you see these)">
        <textarea value={f.notes} onChange={e => set('notes', e.target.value)} rows={2} className={inputCls()} />
      </Field>

      <div className="rounded-xl bg-ocean-50 border border-ocean-100 p-4 space-y-3">
        <label className="flex items-start gap-3 cursor-pointer">
          <input type="checkbox" checked={invite} onChange={() => setInvite(v => !v)} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-ocean-600 focus:ring-ocean-300" />
          <span className="text-sm text-slate-800"><span className="font-semibold">Invite them to join SeaHub</span><br />
            <span className="text-slate-600">They get an email with a link to create a free seller account.</span></span>
        </label>
        {invite && (
          <textarea value={inviteNote} onChange={e => setInviteNote(e.target.value)} rows={3} aria-label="Invitation message" className={inputCls()} />
        )}
      </div>

      {errors.form && <p className="text-sm text-red-600 flex items-center gap-1.5"><AlertCircle className="w-4 h-4" />{errors.form}</p>}
      <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
        <button type="button" onClick={onCancel} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
        <button type="submit" disabled={busy} className="flex items-center justify-center gap-1.5 rounded-xl bg-ocean-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-ocean-700 disabled:opacity-60">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : invite ? <Send className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {invite ? 'Save and invite' : 'Save supplier'}
        </button>
      </div>
    </form>
  )
}

// ─── Email composer + history for one supplier ──────────────────────────────

function Composer({ supplier, invitation, onSent, onClose }: {
  supplier: SupplierRow; invitation: boolean; onSent: (m: MessageRow) => void; onClose: () => void
}) {
  const [kind, setKind] = useState<string>(invitation ? 'invitation' : MESSAGE_KINDS[0].id)
  const [subject, setSubject] = useState<string>(invitation ? '' : MESSAGE_KINDS[0].subject)
  const [body, setBody] = useState<string>(invitation ? DEFAULT_INVITE_NOTE : MESSAGE_KINDS[0].body)
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)

  const pickKind = (id: string) => {
    const k = MESSAGE_KINDS.find(x => x.id === id)!
    setKind(id); setSubject(k.subject); setBody(k.body); setErrors({})
  }

  const send = async () => {
    const errs: Errors = {}
    if (kind !== 'invitation' && !subject.trim()) errs.subject = 'Required'
    if (!body.trim()) errs.body = 'Required'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      const res = await fetch(`/api/suppliers/${supplier.id}/messages`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, subject, body }),
      })
      const data = await res.json()
      if (!res.ok) { setErrors(data.errors ?? { form: data.error ?? 'Could not send' }); return }
      onSent(data.message)
    } catch { setErrors({ form: 'Could not reach SeaHub. Check your connection and try again.' }) }
    finally { setBusy(false) }
  }

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-900">{invitation ? 'Invite to SeaHub' : `Email ${supplier.contactName || supplier.company}`}</p>
        <button type="button" onClick={onClose} aria-label="Close" className="p-1 rounded-lg text-slate-400 hover:bg-slate-200"><X className="w-4 h-4" /></button>
      </div>
      {!invitation && (
        <div className="flex flex-wrap gap-1.5">
          {MESSAGE_KINDS.map(k => (
            <button key={k.id} type="button" onClick={() => pickKind(k.id)}
              className={cn('px-2.5 py-1 rounded-full text-xs font-semibold border',
                kind === k.id ? 'bg-ocean-600 border-ocean-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-ocean-300')}>
              {k.label}
            </button>
          ))}
        </div>
      )}
      {!invitation && (
        <Field label="Subject" error={errors.subject}>
          <input value={subject} onChange={e => { setSubject(e.target.value); setErrors({}) }} className={inputCls(errors.subject)} />
        </Field>
      )}
      <Field label={invitation ? 'Your message (we add the sign-up link)' : 'Message'} error={errors.body}>
        <textarea value={body} onChange={e => { setBody(e.target.value); setErrors({}) }} rows={invitation ? 4 : 8} className={inputCls(errors.body)} />
      </Field>
      <p className="text-xs text-slate-500">Goes to {supplier.email}. Replies come straight to your email. Your name and company are added as a signature.</p>
      {errors.form && <p className="text-sm text-red-600 flex items-center gap-1.5"><AlertCircle className="w-4 h-4" />{errors.form}</p>}
      <button type="button" onClick={send} disabled={busy}
        className="w-full sm:w-auto flex items-center justify-center gap-1.5 rounded-xl bg-ocean-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-ocean-700 disabled:opacity-60">
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}{invitation ? 'Send invitation' : 'Send email'}
      </button>
    </div>
  )
}

function History({ supplierId, refreshKey }: { supplierId: string; refreshKey: number }) {
  const [messages, setMessages] = useState<MessageRow[] | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  useEffect(() => {
    let cancelled = false
    fetch(`/api/suppliers/${supplierId}/messages`).then(r => r.ok ? r.json() : { messages: [] })
      .then(d => { if (!cancelled) setMessages(d.messages) }).catch(() => { if (!cancelled) setMessages([]) })
    return () => { cancelled = true }
  }, [supplierId, refreshKey])

  if (!messages) return <p className="mt-3 text-sm text-slate-400 flex items-center gap-1.5"><Loader2 className="w-4 h-4 animate-spin" />Loading…</p>
  if (!messages.length) return <p className="mt-3 text-sm text-slate-500">No emails yet.</p>
  return (
    <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
      {messages.map(m => (
        <li key={m.id}>
          <button type="button" onClick={() => setOpen(o => o === m.id ? null : m.id)} className="w-full text-left px-3 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-xs font-semibold text-slate-500 w-full sm:w-36 shrink-0">{KIND_LABEL[m.kind] ?? m.kind}</span>
            <span className="text-sm text-slate-800 flex-1 min-w-0 truncate">{m.subject}</span>
            <span className="text-xs text-slate-400">{fmtDate(m.createdAt)}</span>
            <StatusBadge status={m.status} />
          </button>
          {open === m.id && <pre className="px-3 pb-3 whitespace-pre-wrap font-sans text-sm text-slate-600">{m.body}</pre>}
        </li>
      ))}
    </ul>
  )
}

function SupplierCard({ s, onChange, onDelete }: { s: SupplierRow; onChange: (s: SupplierRow) => void; onDelete: () => void }) {
  const [composer, setComposer] = useState<null | 'email' | 'invite'>(null)
  const [showHistory, setShowHistory] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [deleting, setDeleting] = useState(false)

  const sent = (m: MessageRow) => {
    setComposer(null); setShowHistory(true); setRefreshKey(k => k + 1)
    onChange({ ...s, messageCount: s.messageCount + 1, lastMessageAt: m.createdAt, invitedAt: m.kind === 'invitation' ? m.createdAt : s.invitedAt })
  }
  const remove = async () => {
    if (!window.confirm(`Remove ${s.company} and its email history?`)) return
    setDeleting(true)
    const res = await fetch(`/api/suppliers/${s.id}`, { method: 'DELETE' }).catch(() => null)
    setDeleting(false)
    if (res?.ok) onDelete()
  }

  return (
    <li className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold text-slate-900">{s.company}</h3>
            <SupplierStatus s={s} />
          </div>
          <p className="text-sm text-slate-600 mt-1 break-words">
            {[s.contactName, s.email, s.phone, s.country].filter(Boolean).join(' · ')}
          </p>
          {s.species.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {s.species.map(id => (
                <span key={id} className="text-xs bg-slate-100 text-slate-700 rounded-full px-2 py-0.5">{SPECIES_BY_ID[id]?.icon} {SPECIES_BY_ID[id]?.label ?? id}</span>
              ))}
            </div>
          )}
          {s.notes && <p className="text-xs text-slate-500 mt-2 italic break-words">{s.notes}</p>}
        </div>
        <div className="flex flex-wrap gap-2 sm:justify-end shrink-0">
          <button type="button" onClick={() => setComposer(c => c === 'email' ? null : 'email')}
            className="flex items-center gap-1.5 rounded-xl bg-ocean-600 px-3 py-2 text-sm font-semibold text-white hover:bg-ocean-700">
            <Mail className="w-4 h-4" />Email
          </button>
          {!s.joined && (
            <button type="button" onClick={() => setComposer(c => c === 'invite' ? null : 'invite')}
              className="flex items-center gap-1.5 rounded-xl border border-ocean-300 px-3 py-2 text-sm font-semibold text-ocean-700 hover:bg-ocean-50">
              <UserPlus className="w-4 h-4" />{s.invitedAt ? 'Invite again' : 'Invite'}
            </button>
          )}
          <button type="button" onClick={remove} disabled={deleting} aria-label={`Remove ${s.company}`}
            className="rounded-xl border border-slate-200 px-2.5 py-2 text-slate-400 hover:text-red-600 hover:border-red-200 disabled:opacity-50">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {composer && (
        <Composer key={composer} supplier={s} invitation={composer === 'invite'} onSent={sent} onClose={() => setComposer(null)} />
      )}

      <button type="button" onClick={() => setShowHistory(v => !v)} className="mt-3 flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900">
        <ChevronDown className={cn('w-4 h-4 transition-transform', showHistory && 'rotate-180')} />
        Email history ({s.messageCount})
      </button>
      {showHistory && <History supplierId={s.id} refreshKey={refreshKey} />}
    </li>
  )
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function SuppliersPage() {
  const { data: session, isPending } = authClient.useSession()
  const profile = useProfile()
  const [suppliers, setSuppliers] = useState<SupplierRow[] | null>(null)
  const [emailSending, setEmailSending] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [adding, setAdding] = useState(false)

  const canUse = !!session && !!profile && isBuyer(profile)
  useEffect(() => {
    if (!canUse) return
    let cancelled = false
    fetch('/api/suppliers')
      .then(async res => {
        const data = await res.json()
        if (cancelled) return
        if (!res.ok) setLoadError(data.error ?? 'Could not load your suppliers')
        else { setSuppliers(data.suppliers); setEmailSending(data.emailSending) }
      })
      .catch(() => { if (!cancelled) setLoadError('Could not reach SeaHub. Check your connection and try again.') })
    return () => { cancelled = true }
  }, [canUse])

  if (isPending) return <p className="py-16 text-center text-slate-400"><Loader2 className="w-6 h-6 animate-spin inline" /></p>

  if (!session) {
    return (
      <div className="max-w-md mx-auto py-12 text-center">
        <Factory className="w-10 h-10 text-ocean-600 mx-auto mb-3" />
        <h1 className="text-2xl font-bold text-slate-900">My suppliers</h1>
        <p className="mt-2 text-slate-600">Log in to keep your suppliers and producers in one place, invite them to SeaHub and email them requests and confirmations.</p>
        <div className="mt-5 flex flex-col sm:flex-row gap-2 justify-center">
          <Link href="/login?next=/suppliers" className="rounded-xl bg-ocean-600 px-5 py-3 font-semibold text-white hover:bg-ocean-700">Log in</Link>
          <Link href="/register" className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50">Create an account</Link>
        </div>
      </div>
    )
  }
  if (!profile || !isBuyer(profile)) {
    return (
      <div className="max-w-md mx-auto py-12 text-center">
        <h1 className="text-2xl font-bold text-slate-900">My suppliers</h1>
        <p className="mt-2 text-slate-600">This page is for buyers. To buy as well as sell, change your role to “I buy and sell” in your profile.</p>
        <Link href="/register" className="inline-block mt-5 rounded-xl bg-ocean-600 px-5 py-3 font-semibold text-white hover:bg-ocean-700">Edit my profile</Link>
      </div>
    )
  }

  const mine = focusSpeciesIds(profile)
  const speciesChoices = mine.length ? mine : SPECIES_CATALOG.map(s => s.id)
  const joinedCount = suppliers?.filter(s => s.joined).length ?? 0

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-slate-900">My suppliers</h1>
          <p className="text-sm text-slate-500 mt-1">
            Your own suppliers and producers. Invite them to SeaHub and email them requests, confirmations and document requests.
          </p>
        </div>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-ocean-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-ocean-700">
            <Plus className="w-4 h-4" />Add supplier
          </button>
        )}
      </div>

      {!emailSending && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900 flex gap-2.5">
          <MailWarning className="w-5 h-5 shrink-0 text-amber-600" />
          <p>Email sending isn&apos;t switched on yet. Invitations and messages are saved here and marked <span className="font-semibold">Not sent yet</span>.</p>
        </div>
      )}

      {adding && (
        <AddSupplierForm speciesChoices={speciesChoices} onCancel={() => setAdding(false)}
          onAdded={s => { setSuppliers(list => [s, ...(list ?? [])]); setAdding(false) }} />
      )}

      {loadError && <p className="text-sm text-red-600 flex items-center gap-1.5"><AlertCircle className="w-4 h-4" />{loadError}</p>}

      {suppliers && suppliers.length > 0 && (
        <p className="text-sm text-slate-500">{suppliers.length} supplier{suppliers.length === 1 ? '' : 's'} · {joinedCount} on SeaHub</p>
      )}

      {suppliers === null && !loadError ? (
        <p className="py-10 text-center text-slate-400"><Loader2 className="w-6 h-6 animate-spin inline" /></p>
      ) : suppliers && suppliers.length === 0 && !adding ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 p-10 text-center">
          <Factory className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="font-semibold text-slate-700">No suppliers yet</p>
          <p className="text-sm text-slate-500 mt-1">Add the suppliers and producers you already work with.</p>
          <button type="button" onClick={() => setAdding(true)} className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-ocean-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-ocean-700">
            <Plus className="w-4 h-4" />Add your first supplier
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {suppliers?.map(s => (
            <SupplierCard key={s.id} s={s}
              onChange={next => setSuppliers(list => list?.map(x => x.id === next.id ? next : x) ?? null)}
              onDelete={() => setSuppliers(list => list?.filter(x => x.id !== s.id) ?? null)} />
          ))}
        </ul>
      )}
    </div>
  )
}
