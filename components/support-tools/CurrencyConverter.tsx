'use client'

import { useState } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import {
  Field, NumberInput, Select, ResultRow, RatesSource, useRates, cross, currencyOptions, money, fmt, ok,
} from './shared'

const QUICK = ['EUR', 'ILS', 'GBP', 'NOK', 'JPY', 'CNY']

export default function CurrencyConverter() {
  const r = useRates()
  const [amount, setAmount] = useState(10000)
  const [from, setFrom] = useState('USD')
  const [to, setTo] = useState('EUR')
  const [margin, setMargin] = useState(0)

  const rate = cross(r.rates, from, to)
  const bankRate = rate * (1 - (ok(margin) ? margin : 0) / 100)
  const result = amount * bankRate
  const opts = currencyOptions(r.rates)

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div className="space-y-4">
        <Field label="Amount"><NumberInput value={amount} onChange={setAmount} min={0} ariaLabel="Amount" /></Field>
        <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-end">
          <Field label="From"><Select value={from} onChange={setFrom} options={opts} ariaLabel="From currency" /></Field>
          <button type="button" aria-label="Swap currencies" onClick={() => { setFrom(to); setTo(from) }}
            className="mb-0.5 p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50">
            <ArrowLeftRight className="w-4 h-4" />
          </button>
          <Field label="To"><Select value={to} onChange={setTo} options={opts} ariaLabel="To currency" /></Field>
        </div>
        <Field label="Bank margin (optional)" hint="Banks usually charge 0.3%–2% on top of the reference rate.">
          <NumberInput value={margin} onChange={setMargin} min={0} step="0.1" suffix="%" ariaLabel="Bank margin" />
        </Field>
        <RatesSource r={r} />
      </div>

      <div className="rounded-2xl bg-slate-50 p-5">
        <p className="text-sm text-slate-500">{money(amount, from)} =</p>
        <p className="text-3xl font-bold text-slate-900 mt-1 break-all">{ok(result) ? money(result, to) : '–'}</p>
        <div className="mt-4">
          <ResultRow label={`1 ${from}`} value={`${fmt(rate, 4)} ${to}`} />
          <ResultRow label={`1 ${to}`} value={`${fmt(1 / rate, 4)} ${from}`} />
          {ok(margin) && margin > 0 && (
            <>
              <ResultRow label="Rate after margin" value={`${fmt(bankRate, 4)} ${to}`} />
              <ResultRow label="Margin cost" value={money(amount * (rate - bankRate), to)} tone="bad" />
            </>
          )}
        </div>
        <p className="text-xs font-medium text-slate-500 mt-5 mb-2">{money(ok(amount) ? amount : 0, from, 0)} in other currencies</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {QUICK.filter(c => c !== from).slice(0, 6).map(c => (
            <button key={c} type="button" onClick={() => setTo(c)}
              className="text-left rounded-xl bg-white border border-slate-100 px-3 py-2 hover:border-ocean-200">
              <p className="text-[11px] text-slate-400">{c}</p>
              <p className="text-sm font-semibold text-slate-800 truncate">{fmt(amount * cross(r.rates, from, c), 2)}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
