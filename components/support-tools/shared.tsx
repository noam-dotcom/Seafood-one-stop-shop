'use client'

import { useEffect, useState } from 'react'
import { EXCHANGE_RATES } from '@/lib/data'
import { cn } from '@/lib/utils'

// ─── Form building blocks ─────────────────────────────────────────────────────
export const inputCls =
  'w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-ocean-200 focus:border-ocean-300'

export function Field({ label, hint, children, className }: {
  label: string; hint?: string; children: React.ReactNode; className?: string
}) {
  return (
    <label className={cn('block', className)}>
      <span className="block text-xs font-medium text-slate-600 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-slate-400 mt-1">{hint}</span>}
    </label>
  )
}

/** Number input that keeps the raw text while typing, and reports a number (NaN when empty). */
export function NumberInput({ value, onChange, step = 'any', min, suffix, ariaLabel }: {
  value: number; onChange: (v: number) => void; step?: string; min?: number; suffix?: string; ariaLabel?: string
}) {
  const [text, setText] = useState(Number.isFinite(value) ? String(value) : '')
  const [prev, setPrev] = useState(value)
  // Follow outside changes (for example a "swap" button) without fighting the user's typing.
  // Object.is treats NaN (an empty field) as equal to itself, so an empty field does not re-render forever.
  if (!Object.is(value, prev)) {
    setPrev(value)
    if (!Object.is(parseFloat(text), value)) setText(Number.isFinite(value) ? String(value) : '')
  }
  return (
    <div className="relative">
      <input type="number" inputMode="decimal" step={step} min={min} aria-label={ariaLabel}
        className={cn(inputCls, suffix && 'pr-14')} value={text}
        onChange={e => { setText(e.target.value); onChange(e.target.value === '' ? NaN : parseFloat(e.target.value)) }} />
      {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 pointer-events-none">{suffix}</span>}
    </div>
  )
}

export function Select<T extends string>({ value, onChange, options, ariaLabel }: {
  value: T; onChange: (v: T) => void; options: { val: T; label: string }[]; ariaLabel?: string
}) {
  return (
    <select className={inputCls} value={value} aria-label={ariaLabel} onChange={e => onChange(e.target.value as T)}>
      {options.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
    </select>
  )
}

export function Segmented<T extends string>({ value, onChange, options }: {
  value: T; onChange: (v: T) => void; options: { val: T; label: React.ReactNode }[]
}) {
  return (
    <div className="inline-flex p-1 rounded-xl bg-slate-100 gap-1 flex-wrap">
      {options.map(o => (
        <button key={o.val} type="button" onClick={() => onChange(o.val)}
          className={cn('px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
            value === o.val ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function ResultRow({ label, value, strong, tone }: {
  label: React.ReactNode; value: React.ReactNode; strong?: boolean; tone?: 'good' | 'bad'
}) {
  return (
    <div className={cn('flex items-baseline justify-between gap-4 py-1.5 text-sm',
      strong && 'pt-3 mt-1 border-t border-slate-200 text-base font-bold text-slate-900',
      !strong && 'text-slate-600',
      tone === 'good' && 'text-emerald-700', tone === 'bad' && 'text-rose-700')}>
      <span>{label}</span><span className="text-right tabular-nums">{value}</span>
    </div>
  )
}

export function Note({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-slate-500 leading-relaxed">{children}</p>
}

// ─── Numbers ──────────────────────────────────────────────────────────────────
export const ok = (...ns: number[]) => ns.every(n => Number.isFinite(n))

export function fmt(n: number, digits = 2) {
  if (!Number.isFinite(n)) return '–'
  return n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: digits })
}

export function money(n: number, currency: string, digits = 2) {
  if (!Number.isFinite(n)) return '–'
  try {
    return n.toLocaleString('en-US', { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits })
  } catch {
    return `${fmt(n, digits)} ${currency}`
  }
}

// ─── Exchange rates ───────────────────────────────────────────────────────────
export const CURRENCY_NAMES: Record<string, string> = {
  USD: 'US Dollar', EUR: 'Euro', GBP: 'British Pound', ILS: 'Israeli Shekel', JPY: 'Japanese Yen',
  CNY: 'Chinese Yuan', NOK: 'Norwegian Krone', DKK: 'Danish Krone', SEK: 'Swedish Krona', ISK: 'Icelandic Króna',
  CHF: 'Swiss Franc', CAD: 'Canadian Dollar', AUD: 'Australian Dollar', NZD: 'New Zealand Dollar',
  BRL: 'Brazilian Real', MXN: 'Mexican Peso', SGD: 'Singapore Dollar', HKD: 'Hong Kong Dollar',
  KRW: 'South Korean Won', INR: 'Indian Rupee', VND: 'Vietnamese Dong', THB: 'Thai Baht',
  IDR: 'Indonesian Rupiah', MYR: 'Malaysian Ringgit', PHP: 'Philippine Peso', TRY: 'Turkish Lira',
  ZAR: 'South African Rand', PLN: 'Polish Zloty', CZK: 'Czech Koruna', HUF: 'Hungarian Forint', RON: 'Romanian Leu',
}

export interface Rates {
  /** Units of each currency per 1 USD. */
  rates: Record<string, number>
  /** Date of the rates (YYYY-MM-DD). */
  date: string
  source: 'live' | 'sample'
  /** Currencies that came from the sample table because the live feed lacks them. */
  sampleOnly: string[]
  loading: boolean
}

const SAMPLE: Record<string, number> = { USD: 1, ...EXCHANGE_RATES.rates }

let cache: Promise<Omit<Rates, 'loading'>> | null = null

function loadRates(): Promise<Omit<Rates, 'loading'>> {
  // European Central Bank reference rates via Frankfurter (free, no key). Falls back to the app's sample table.
  cache ??= fetch('https://api.frankfurter.dev/v1/latest?base=USD')
    .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((d: { date: string; rates: Record<string, number> }) => {
      const live: Record<string, number> = { USD: 1, ...d.rates }
      const sampleOnly = Object.keys(SAMPLE).filter(c => !(c in live))
      for (const c of sampleOnly) live[c] = SAMPLE[c]
      return { rates: live, date: d.date, source: 'live' as const, sampleOnly }
    })
    .catch(() => {
      cache = null // try again next time
      return { rates: SAMPLE, date: EXCHANGE_RATES.updatedAt.slice(0, 10), source: 'sample' as const, sampleOnly: [] }
    })
  return cache
}

export function useRates(): Rates {
  const [state, setState] = useState<Rates>({
    rates: SAMPLE, date: EXCHANGE_RATES.updatedAt.slice(0, 10), source: 'sample', sampleOnly: [], loading: true,
  })
  useEffect(() => {
    let alive = true
    loadRates().then(r => { if (alive) setState({ ...r, loading: false }) })
    return () => { alive = false }
  }, [])
  return state
}

/** How many units of `to` one unit of `from` buys. */
export const cross = (rates: Record<string, number>, from: string, to: string) => rates[to] / rates[from]

export function currencyOptions(rates: Record<string, number>) {
  const first = ['USD', 'EUR', 'ILS', 'GBP', 'NOK', 'JPY', 'CNY']
  const rest = Object.keys(rates).filter(c => !first.includes(c)).sort()
  return [...first.filter(c => c in rates), ...rest].map(c => ({ val: c, label: `${c} · ${CURRENCY_NAMES[c] ?? c}` }))
}

export function RatesSource({ r }: { r: Rates }) {
  if (r.loading) return <Note>Loading today’s rates…</Note>
  return r.source === 'live' ? (
    <Note>
      European Central Bank reference rates for {r.date}, updated once per working day.
      {r.sampleOnly.length > 0 && <> {r.sampleOnly.join(', ')} not published by the ECB; sample rate shown.</>}
      {' '}Banks add their own margin to these rates.
    </Note>
  ) : (
    <Note>Live rates could not be loaded, so sample rates from {r.date} are shown. Do not use them for real transactions.</Note>
  )
}
