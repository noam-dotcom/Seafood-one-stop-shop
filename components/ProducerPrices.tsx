'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Factory, Plus, Trash2, TrendingUp, TrendingDown, Minus, RefreshCw, Check, X, Pencil, Radio, LogIn, Eye, EyeOff,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { authClient } from '@/lib/auth-client'
import {
  SPECIES_CATALOG, SPECIES_BY_ID, PRODUCT_FORMS, INCOTERMS, ORIGIN_COUNTRIES,
  focusSpeciesIds, isBuyer, isSeller, type UserProfile,
} from '@/lib/profile'

interface PriceRow {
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
  own?: boolean
}

const REFRESH_MS = 30_000
const FORM_LABEL = Object.fromEntries(PRODUCT_FORMS.map(f => [f.id, f.label])) as Record<string, string>

function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  return `${Math.floor(s / 86400)} d ago`
}

function Change({ price, prev }: { price: number; prev: number | null }) {
  if (prev == null || prev === price) return <span className="inline-flex items-center gap-0.5 text-xs text-slate-400"><Minus className="w-3 h-3" />—</span>
  const pct = ((price - prev) / prev) * 100
  const up = pct > 0
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-xs font-semibold', up ? 'text-emerald-600' : 'text-rose-600')}>
      {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
      {up ? '+' : ''}{pct.toFixed(1)}%
    </span>
  )
}

/** Live prices published by SeaHub producers. Sellers manage their own list; buyers see offers for their species. */
export function ProducerPrices({ profile }: { profile: UserProfile | null }) {
  const { data: session, isPending } = authClient.useSession()
  const [offers, setOffers] = useState<PriceRow[]>([])
  const [mine, setMine] = useState<PriceRow[] | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [lastSync, setLastSync] = useState<Date | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    return fetch('/api/producer-prices', { cache: 'no-store' })
      .then(r => r.ok ? r.json() : Promise.reject(new Error(String(r.status))))
      .then(d => { setOffers(d.offers); setMine(d.mine); setLastSync(new Date()); setError('') })
      .catch(() => setError('Could not load producer prices. Retrying…'))
      .finally(() => setLoaded(true))
  }, [])

  useEffect(() => {
    if (!session) return
    load()
    const timer = setInterval(() => { if (!document.hidden) load() }, REFRESH_MS)
    return () => clearInterval(timer)
  }, [session, load])

  if (isPending) return null
  if (!session) {
    return (
      <Card className="p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-ocean-50 flex items-center justify-center shrink-0"><Factory className="w-5 h-5 text-ocean-600" /></div>
          <div>
            <p className="font-semibold text-slate-900">Live producer prices</p>
            <p className="text-sm text-slate-500">Log in to see real-time prices from SeaHub producers, or to publish your own.</p>
          </div>
        </div>
        <Link href="/login?next=/prices" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-ocean-600 text-white text-sm font-semibold hover:bg-ocean-700">
          <LogIn className="w-4 h-4" />Log in
        </Link>
      </Card>
    )
  }

  const seller = isSeller(profile)
  const buyer = isBuyer(profile) || !profile
  const focus = focusSpeciesIds(profile)
  const forms = profile?.forms ?? []
  const visibleOffers = offers.filter(o => !o.own &&
    (focus.length === 0 || focus.includes(o.species)) &&
    (forms.length === 0 || forms.includes(o.form as never)))

  return (
    <div className="space-y-4">
      {seller && <MyPriceList rows={mine ?? []} loaded={loaded} profile={profile} onChange={load} />}
      {buyer && (
        <Card className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="font-bold text-slate-900 flex items-center gap-2"><Factory className="w-5 h-5 text-ocean-600" />Producer prices for your species</h2>
              <p className="text-sm text-slate-500 mt-0.5">Prices published directly by SeaHub producers. USD per kg.</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                <Radio className="w-3 h-3 animate-pulse" />Live
              </span>
              {lastSync && <span>Updated {lastSync.toLocaleTimeString()}</span>}
              <button onClick={load} aria-label="Refresh" className="p-1.5 rounded-lg hover:bg-slate-100"><RefreshCw className="w-3.5 h-3.5" /></button>
            </div>
          </div>
          {error && <p className="text-sm text-rose-600 mb-3">{error}</p>}
          {!loaded ? (
            <p className="text-sm text-slate-400 py-6 text-center">Loading…</p>
          ) : visibleOffers.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No producer has published prices for your species yet. They appear here the moment one does.
            </p>
          ) : (
            <div className="overflow-x-auto -mx-5 px-5">
              <table className="w-full text-sm min-w-[640px]">
                <thead>
                  <tr className="text-left text-xs text-slate-500 uppercase border-b border-slate-100">
                    <th className="py-2 pr-3">Product</th><th className="py-2 pr-3">Producer</th><th className="py-2 pr-3">Terms</th>
                    <th className="py-2 pr-3 text-right">Price</th><th className="py-2 pr-3 text-right">Change</th><th className="py-2 text-right">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleOffers.map(o => (
                    <tr key={o.id} className="border-b border-slate-50 last:border-0">
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-slate-900">{SPECIES_BY_ID[o.species]?.icon} {o.product}</p>
                        <p className="text-xs text-slate-500">{FORM_LABEL[o.form] ?? o.form}{o.origin ? ` · ${o.origin}` : ''}</p>
                      </td>
                      <td className="py-2.5 pr-3">
                        <p className="text-slate-800">{o.producer}</p>
                        {o.producerCountry && <p className="text-xs text-slate-500">{o.producerCountry}</p>}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-slate-600">
                        {[o.incoterm, o.minOrder && `MOQ ${o.minOrder}`].filter(Boolean).join(' · ') || '—'}
                        {o.notes && <p className="text-slate-400 line-clamp-1">{o.notes}</p>}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-bold text-slate-900">${o.price.toFixed(2)}</td>
                      <td className="py-2.5 pr-3 text-right"><Change price={o.price} prev={o.prevPrice} /></td>
                      <td className="py-2.5 text-right text-xs text-slate-500 whitespace-nowrap">{ago(o.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}

// ─── Seller: my price list ────────────────────────────────────────────────────
function MyPriceList({ rows, loaded, profile, onChange }: {
  rows: PriceRow[]; loaded: boolean; profile: UserProfile | null; onChange: () => Promise<unknown>
}) {
  const [adding, setAdding] = useState(false)
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="font-bold text-slate-900 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-emerald-600" />My price list</h2>
          <p className="text-sm text-slate-500 mt-0.5">Buyers following these species see your prices live. Update them any time.</p>
        </div>
        {!adding && (
          <button onClick={() => setAdding(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700">
            <Plus className="w-4 h-4" />Add product price
          </button>
        )}
      </div>
      {adding && <AddPriceForm profile={profile} onCancel={() => setAdding(false)} onSaved={() => { setAdding(false); onChange() }} />}
      {!loaded ? (
        <p className="text-sm text-slate-400 py-4 text-center">Loading…</p>
      ) : rows.length === 0 ? (
        !adding && <p className="text-sm text-slate-500 py-4 text-center">You haven&apos;t published any prices yet.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {rows.map(r => <MyPriceRow key={r.id} row={r} onChange={onChange} />)}
        </div>
      )}
    </Card>
  )
}

function MyPriceRow({ row, onChange }: { row: PriceRow; onChange: () => Promise<unknown> }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(String(row.price))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const patch = async (body: object) => {
    setBusy(true); setErr('')
    const res = await fetch(`/api/producer-prices/${row.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }).catch(() => null)
    setBusy(false)
    if (!res?.ok) { setErr((await res?.json().catch(() => null))?.error ?? 'Could not save'); return false }
    await onChange()
    return true
  }
  const remove = async () => {
    if (!confirm(`Remove "${row.product}" from your price list?`)) return
    setBusy(true)
    await fetch(`/api/producer-prices/${row.id}`, { method: 'DELETE' }).catch(() => null)
    await onChange()
    setBusy(false)
  }

  return (
    <div className={cn('py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4', !row.available && 'opacity-60')}>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-slate-900 truncate">{SPECIES_BY_ID[row.species]?.icon} {row.product}</p>
        <p className="text-xs text-slate-500">
          {FORM_LABEL[row.form] ?? row.form}{row.origin ? ` · ${row.origin}` : ''}{row.incoterm ? ` · ${row.incoterm}` : ''}
          {row.minOrder ? ` · MOQ ${row.minOrder}` : ''} · updated {ago(row.updatedAt)}
          {!row.available && ' · hidden from buyers'}
        </p>
        {err && <p className="text-xs text-rose-600 mt-1">{err}</p>}
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {editing ? (
          <>
            <span className="text-sm text-slate-500">$</span>
            <input type="number" min="0.01" step="0.01" value={value} autoFocus
              onChange={e => setValue(e.target.value)}
              onKeyDown={async e => { if (e.key === 'Enter' && await patch({ price: Number(value) })) setEditing(false) }}
              className="w-24 px-2 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300" />
            <span className="text-xs text-slate-500">/kg</span>
            <button disabled={busy} onClick={async () => { if (await patch({ price: Number(value) })) setEditing(false) }}
              aria-label="Save price" className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"><Check className="w-4 h-4" /></button>
            <button onClick={() => { setEditing(false); setValue(String(row.price)); setErr('') }}
              aria-label="Cancel" className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"><X className="w-4 h-4" /></button>
          </>
        ) : (
          <>
            <span className="font-bold text-slate-900">${row.price.toFixed(2)}<span className="text-xs font-normal text-slate-500">/kg</span></span>
            <Change price={row.price} prev={row.prevPrice} />
            <button onClick={() => setEditing(true)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <Pencil className="w-3 h-3" />Update price
            </button>
            <button disabled={busy} onClick={() => patch({ available: !row.available })}
              title={row.available ? 'Hide from buyers' : 'Show to buyers'}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
              {row.available ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
            <button disabled={busy} onClick={remove} aria-label="Remove" className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600">
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function AddPriceForm({ profile, onCancel, onSaved }: { profile: UserProfile | null; onCancel: () => void; onSaved: () => void }) {
  const focus = focusSpeciesIds(profile)
  const speciesOptions = focus.length ? SPECIES_CATALOG.filter(s => focus.includes(s.id)) : SPECIES_CATALOG
  const formOptions = profile?.forms.length ? PRODUCT_FORMS.filter(f => profile.forms.includes(f.id)) : PRODUCT_FORMS
  const [f, setF] = useState({
    product: '', species: speciesOptions[0]?.id ?? '', form: formOptions[0]?.id ?? 'frozen-seafood',
    origin: profile?.country ?? '', price: '', incoterm: profile?.incoterms[0] ?? 'FOB', minOrder: '', notes: '',
  })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })
  const input = 'w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300'

  const save = async () => {
    if (!f.product.trim()) { setErr('Enter the product name'); return }
    if (!(Number(f.price) > 0)) { setErr('Enter a price above 0'); return }
    setBusy(true); setErr('')
    const res = await fetch('/api/producer-prices', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, price: Number(f.price) }),
    }).catch(() => null)
    setBusy(false)
    if (!res?.ok) { setErr((await res?.json().catch(() => null))?.error ?? 'Could not save'); return }
    onSaved()
  }

  return (
    <div className="mb-4 p-4 rounded-xl bg-emerald-50/50 border border-emerald-100 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="sm:col-span-2 text-xs font-medium text-slate-600">Product *
          <input className={cn(input, 'mt-1')} value={f.product} onChange={set('product')} placeholder="e.g. Atlantic Cod Loins IQF 200–400g" maxLength={120} />
        </label>
        <label className="text-xs font-medium text-slate-600">Species *
          <select className={cn(input, 'mt-1')} value={f.species} onChange={set('species')}>
            {speciesOptions.map(s => <option key={s.id} value={s.id}>{s.icon} {s.label}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">Product form *
          <select className={cn(input, 'mt-1')} value={f.form} onChange={set('form')}>
            {formOptions.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">Price, USD per kg *
          <input className={cn(input, 'mt-1')} type="number" min="0.01" step="0.01" value={f.price} onChange={set('price')} placeholder="0.00" />
        </label>
        <label className="text-xs font-medium text-slate-600">Incoterm
          <select className={cn(input, 'mt-1')} value={f.incoterm} onChange={set('incoterm')}>
            {INCOTERMS.map(i => <option key={i}>{i}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">Origin
          <input className={cn(input, 'mt-1')} list="pp-origins" value={f.origin} onChange={set('origin')} maxLength={60} />
          <datalist id="pp-origins">{ORIGIN_COUNTRIES.map(c => <option key={c} value={c} />)}</datalist>
        </label>
        <label className="text-xs font-medium text-slate-600">Minimum order
          <input className={cn(input, 'mt-1')} value={f.minOrder} onChange={set('minOrder')} placeholder="e.g. 1 container / 5 MT" maxLength={40} />
        </label>
        <label className="sm:col-span-2 lg:col-span-4 text-xs font-medium text-slate-600">Notes
          <input className={cn(input, 'mt-1')} value={f.notes} onChange={set('notes')} placeholder="Packing, glazing, validity…" maxLength={300} />
        </label>
      </div>
      {err && <p className="text-sm text-rose-600">{err}</p>}
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-white">Cancel</button>
        <button disabled={busy} onClick={save} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50">
          {busy ? 'Saving…' : 'Publish price'}
        </button>
      </div>
    </div>
  )
}
