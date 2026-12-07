'use client'

import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  Field, NumberInput, Select, Segmented, ResultRow, Note, RatesSource, useRates, cross, currencyOptions, money, fmt, ok,
} from './shared'

type Side = 'pay' | 'receive'

// Example annual interest rates used to price forwards. Users should replace them with their bank's quotes.
const EXAMPLE_RATES: Record<string, number> = {
  USD: 4.0, EUR: 2.0, ILS: 4.0, GBP: 4.0, JPY: 0.5, NOK: 4.0, CNY: 1.5, CHF: 0.5, DKK: 2.0, SEK: 2.25,
}
const exampleRate = (c: string) => EXAMPLE_RATES[c] ?? 3.0

// Standard normal CDF (Abramowitz & Stegun 26.2.17, error < 7.5e-8).
function normCdf(x: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x))
  const d = 0.3989422804014327 * Math.exp(-x * x / 2)
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
  return x >= 0 ? 1 - p : p
}

/** Garman–Kohlhagen price, in home currency per 1 unit of foreign currency. */
function fxOption(kind: 'call' | 'put', S: number, K: number, t: number, rd: number, rf: number, vol: number) {
  if (t <= 0 || vol <= 0) return Math.max(0, kind === 'call' ? S - K : K - S)
  const sq = vol * Math.sqrt(t)
  const d1 = (Math.log(S / K) + (rd - rf + vol * vol / 2) * t) / sq
  const d2 = d1 - sq
  return kind === 'call'
    ? S * Math.exp(-rf * t) * normCdf(d1) - K * Math.exp(-rd * t) * normCdf(d2)
    : K * Math.exp(-rd * t) * normCdf(-d2) - S * Math.exp(-rf * t) * normCdf(-d1)
}

export default function HedgingCost() {
  const r = useRates()
  const [side, setSide] = useState<Side>('pay')
  const [foreign, setForeign] = useState('USD')
  const [home, setHome] = useState('ILS')
  const [amount, setAmount] = useState(250000)
  const [months, setMonths] = useState(3)
  const [spotOverride, setSpotOverride] = useState<number | null>(null)
  const [rf, setRf] = useState(exampleRate('USD'))
  const [rd, setRd] = useState(exampleRate('ILS'))
  const [margin, setMargin] = useState(0.2)
  const [vol, setVol] = useState(8)
  const [strikeOverride, setStrikeOverride] = useState<number | null>(null)
  const [move, setMove] = useState(5)

  const marketSpot = cross(r.rates, foreign, home)
  const S = spotOverride ?? marketSpot
  const t = (ok(months) ? months : 0) / 12
  const rfD = (ok(rf) ? rf : 0) / 100
  const rdD = (ok(rd) ? rd : 0) / 100
  const m = (ok(margin) ? margin : 0) / 100
  const N = ok(amount) ? amount : 0

  // Forward by interest-rate parity, simple interest for terms up to a year.
  const F = S * (1 + rdD * t) / (1 + rfD * t)
  const Fbank = side === 'pay' ? F * (1 + m) : F * (1 - m)
  const fwdCost = side === 'pay' ? (Fbank - S) * N : (S - Fbank) * N
  const annualPct = t > 0 ? ((side === 'pay' ? Fbank / S - 1 : 1 - Fbank / S) / t) * 100 : 0

  // Option: importer buys a call on the foreign currency, exporter buys a put. Continuous rates from simple ones.
  const K = strikeOverride ?? F
  const rdC = t > 0 ? Math.log(1 + rdD * t) / t : rdD
  const rfC = t > 0 ? Math.log(1 + rfD * t) / t : rfD
  const unitPrem = fxOption(side === 'pay' ? 'call' : 'put', S, K, t, rdC, rfC, (ok(vol) ? vol : 0) / 100)
  const premium = unitPrem * N
  const worstRate = side === 'pay' ? K + unitPrem : K - unitPrem

  // Scenario: where the rate ends up on the payment date.
  const ST = S * (1 + (side === 'pay' ? move : -move) / 100)
  const outcomes = side === 'pay'
    ? [
        { label: 'No hedge', val: N * ST },
        { label: 'Forward contract', val: N * Fbank },
        { label: 'Currency option', val: N * Math.min(ST, K) + premium },
      ]
    : [
        { label: 'No hedge', val: N * ST },
        { label: 'Forward contract', val: N * Fbank },
        { label: 'Currency option', val: N * Math.max(ST, K) - premium },
      ]
  const best = side === 'pay' ? Math.min(...outcomes.map(o => o.val)) : Math.max(...outcomes.map(o => o.val))

  const opts = currencyOptions(r.rates)
  const changeForeign = (c: string) => { setForeign(c); setRf(exampleRate(c)); setSpotOverride(null); setStrikeOverride(null) }
  const changeHome = (c: string) => { setHome(c); setRd(exampleRate(c)); setSpotOverride(null); setStrikeOverride(null) }

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <Segmented value={side} onChange={setSide} options={[
            { val: 'pay', label: 'I will pay (importer)' },
            { val: 'receive', label: 'I will receive (exporter)' },
          ]} />
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label={side === 'pay' ? 'Currency you will pay' : 'Currency you will receive'}>
              <Select value={foreign} onChange={changeForeign} options={opts} />
            </Field>
            <Field label="Your home currency"><Select value={home} onChange={changeHome} options={opts} /></Field>
            <Field label="Amount"><NumberInput value={amount} onChange={setAmount} min={0} suffix={foreign} /></Field>
            <Field label="Months until payment"><NumberInput value={months} onChange={setMonths} min={0} step="1" suffix="months" /></Field>
            <Field label={`Spot rate (${home} per 1 ${foreign})`}>
              <div className="flex gap-1.5">
                <div className="flex-1"><NumberInput value={S} onChange={v => setSpotOverride(ok(v) ? v : null)} step="0.0001" /></div>
                {spotOverride !== null && (
                  <button type="button" title="Use today's rate" aria-label="Use today's rate" onClick={() => setSpotOverride(null)}
                    className="px-2.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50"><RotateCcw className="w-4 h-4" /></button>
                )}
              </div>
            </Field>
            <Field label="Bank margin on the forward"><NumberInput value={margin} onChange={setMargin} min={0} step="0.05" suffix="%" /></Field>
            <Field label={`${foreign} interest rate`}><NumberInput value={rf} onChange={setRf} step="0.05" suffix="% / yr" /></Field>
            <Field label={`${home} interest rate`}><NumberInput value={rd} onChange={setRd} step="0.05" suffix="% / yr" /></Field>
            <Field label="Expected volatility" hint="Major currency pairs typically range 6–12% a year.">
              <NumberInput value={vol} onChange={setVol} min={0} step="0.5" suffix="% / yr" />
            </Field>
            <Field label={`Option strike (${home} per ${foreign})`} hint="Defaults to the forward rate.">
              <div className="flex gap-1.5">
                <div className="flex-1"><NumberInput value={K} onChange={v => setStrikeOverride(ok(v) ? v : null)} step="0.0001" /></div>
                {strikeOverride !== null && (
                  <button type="button" title="Use the forward rate" aria-label="Use the forward rate" onClick={() => setStrikeOverride(null)}
                    className="px-2.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50"><RotateCcw className="w-4 h-4" /></button>
                )}
              </div>
            </Field>
          </div>
          <Note>The interest rates are examples. Enter the rates your bank quotes for the period to get a realistic forward price.</Note>
          <RatesSource r={r} />
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-50 p-5">
            <p className="font-semibold text-slate-900">Forward contract</p>
            <p className="text-xs text-slate-500 mb-2">Fixes the rate today for the payment date. No upfront payment.</p>
            <ResultRow label="Spot rate" value={fmt(S, 4)} />
            <ResultRow label="Forward rate (market)" value={fmt(F, 4)} />
            <ResultRow label="Forward points" value={fmt((F - S) * 10000, 1)} />
            <ResultRow label="Your forward rate (with margin)" value={fmt(Fbank, 4)} />
            <ResultRow strong label={fwdCost >= 0 ? 'Hedging cost vs spot' : 'Hedging gain vs spot'}
              value={money(Math.abs(fwdCost), home)} tone={fwdCost >= 0 ? 'bad' : 'good'} />
            <p className="text-xs text-slate-500 mt-1 text-right">{fmt(Math.abs(annualPct), 2)}% a year {fwdCost >= 0 ? 'cost' : 'gain'}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-5">
            <p className="font-semibold text-slate-900">Currency option ({side === 'pay' ? `call on ${foreign}` : `put on ${foreign}`})</p>
            <p className="text-xs text-slate-500 mb-2">
              Paid upfront. Protects you if the rate moves against you, and lets you benefit if it moves in your favour.
            </p>
            <ResultRow label="Strike" value={fmt(K, 4)} />
            <ResultRow label="Premium per unit" value={`${fmt(unitPrem, 4)} ${home}`} />
            <ResultRow label="Premium, % of amount" value={`${fmt(unitPrem / S * 100, 2)}%`} />
            <ResultRow label={side === 'pay' ? 'Worst rate you will pay' : 'Worst rate you will get'} value={fmt(worstRate, 4)} />
            <ResultRow strong label="Option premium" value={money(premium, home)} tone="bad" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-semibold text-slate-900">
            {move === 0
              ? `If the rate stays at ${fmt(ST, 4)} until the payment date`
              : `If the rate ${ST > S ? 'rises' : 'falls'} by ${fmt(Math.abs(move), 1)}% by the payment date (${fmt(ST, 4)})`}
          </p>
          <input type="range" min={-10} max={10} step={0.5} value={move} onChange={e => setMove(parseFloat(e.target.value))}
            aria-label="Rate move" className="w-56 accent-ocean-600" />
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Drag left to see what happens if the rate moves in your favour instead.
          {side === 'pay' ? ' Total you pay' : ' Total you receive'} in {home}, option premium included:
        </p>
        <div className="grid sm:grid-cols-3 gap-3 mt-4">
          {outcomes.map(o => (
            <div key={o.label} className={cn('rounded-xl p-4 border', o.val === best ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-white')}>
              <p className="text-xs text-slate-500">{o.label}</p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">{money(o.val, home, 0)}</p>
              {o.val === best && <p className="text-xs font-medium text-emerald-700 mt-0.5">Best in this scenario</p>}
            </div>
          ))}
        </div>
      </div>
      <Note>
        Estimates for planning only. Banks price forwards and options from live interest rates and volatility, and add
        their own margin. Ask your bank for a firm quote before you commit.
      </Note>
    </div>
  )
}
