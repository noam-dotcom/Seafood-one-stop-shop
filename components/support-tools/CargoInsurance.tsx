'use client'

import { useState } from 'react'
import { Ship, Plane, Copy, Check } from 'lucide-react'
import {
  Field, NumberInput, Select, Segmented, ResultRow, Note, useRates, cross, currencyOptions, money, fmt, ok,
} from './shared'

type Mode = 'sea' | 'air'
type Goods = 'frozen' | 'fresh' | 'live' | 'ambient'
type Cover = 'A' | 'B' | 'C'
type Deductible = 'none' | 'standard' | 'high'

// Indicative base rates, % of insured value. Insurers set the real rate per shipment and client history.
const BASE: Record<Mode, Record<Goods, Partial<Record<Cover, number>>>> = {
  sea: {
    frozen:  { A: 0.30, B: 0.20, C: 0.12 },
    fresh:   { A: 0.55, B: 0.35, C: 0.20 },
    live:    { A: 1.50 },
    ambient: { A: 0.20, B: 0.14, C: 0.09 },
  },
  // Air cargo is normally insured on Institute Cargo Clauses (Air), an all-risks cover.
  air: {
    frozen:  { A: 0.18 },
    fresh:   { A: 0.30 },
    live:    { A: 0.90 },
    ambient: { A: 0.12 },
  },
}

const GOODS: { val: Goods; label: string }[] = [
  { val: 'frozen',  label: 'Frozen (−18 °C or colder)' },
  { val: 'fresh',   label: 'Fresh / chilled (0–4 °C)' },
  { val: 'live',    label: 'Live (lobster, crab, shellfish)' },
  { val: 'ambient', label: 'Ambient (canned, dried, salted)' },
]

const COVERS: { val: Cover; label: string; desc: string }[] = [
  { val: 'A', label: 'All risks (ICC A)', desc: 'Covers all physical loss or damage except listed exclusions. Recommended for seafood.' },
  { val: 'B', label: 'Named perils (ICC B)', desc: 'Fire, sinking, collision, water entry, washing overboard, loss while loading. No cover for spoilage from temperature failure.' },
  { val: 'C', label: 'Major casualties (ICC C)', desc: 'Fire, explosion, sinking, collision, jettison, general average. Minimum cover.' },
]

const DEDUCTIBLES: { val: Deductible; label: string; factor: number }[] = [
  { val: 'none',     label: 'No deductible',                    factor: 1.15 },
  { val: 'standard', label: '0.5% of insured value (standard)', factor: 1.0 },
  { val: 'high',     label: '1% of insured value',              factor: 0.9 },
]

const MIN_PREMIUM_USD = 50

export default function CargoInsurance() {
  const r = useRates()
  const [mode, setMode] = useState<Mode>('sea')
  const [goods, setGoods] = useState<Goods>('frozen')
  const [cover, setCover] = useState<Cover>('A')
  const [currency, setCurrency] = useState('USD')
  const [invoice, setInvoice] = useState(120000)
  const [freight, setFreight] = useState(4500)
  const [uplift, setUplift] = useState(10)
  const [netKg, setNetKg] = useState(20000)
  const [reefer, setReefer] = useState(true)
  const [war, setWar] = useState(true)
  const [highRisk, setHighRisk] = useState(false)
  const [deductible, setDeductible] = useState<Deductible>('standard')
  const [copied, setCopied] = useState(false)

  const covers = COVERS.filter(c => BASE[mode][goods][c.val] !== undefined)
  const activeCover: Cover = BASE[mode][goods][cover] !== undefined ? cover : 'A'
  const tempControlled = goods === 'frozen' || goods === 'fresh' || goods === 'live'

  const base = BASE[mode][goods][activeCover]!
  const extras = [
    { on: mode === 'sea' && tempControlled && reefer, label: 'Reefer machinery breakdown', rate: 0.08 },
    { on: war, label: 'War & strikes', rate: mode === 'sea' ? 0.05 : 0.03 },
    { on: highRisk, label: 'High-risk route loading', rate: mode === 'sea' ? 0.10 : 0.05 },
  ].filter(e => e.on)
  const dFactor = DEDUCTIBLES.find(d => d.val === deductible)!.factor
  const totalRate = (base + extras.reduce((s, e) => s + e.rate, 0)) * dFactor

  const cif = (ok(invoice) ? invoice : 0) + (ok(freight) ? freight : 0)
  const insured = cif * (1 + (ok(uplift) ? uplift : 0) / 100)
  const minPremium = MIN_PREMIUM_USD * cross(r.rates, 'USD', currency)
  const raw = insured * totalRate / 100
  const premium = Math.max(raw, minPremium)
  const deductibleAmt = deductible === 'none' ? 0 : insured * (deductible === 'high' ? 0.01 : 0.005)

  const summary = [
    `Cargo insurance estimate (indicative)`,
    `Mode: ${mode === 'sea' ? 'Sea freight' : 'Air freight'} · Goods: ${GOODS.find(g => g.val === goods)!.label}`,
    `Cover: ${COVERS.find(c => c.val === activeCover)!.label}${extras.length ? ' + ' + extras.map(e => e.label).join(', ') : ''}`,
    `Insured value (CIF + ${fmt(uplift)}%): ${money(insured, currency)}`,
    `Rate: ${fmt(totalRate, 3)}% · Premium: ${money(premium, currency)}`,
    `Deductible: ${DEDUCTIBLES.find(d => d.val === deductible)!.label}`,
  ].join('\n')

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div className="space-y-4">
        <Segmented value={mode} onChange={setMode} options={[
          { val: 'sea', label: <span className="flex items-center gap-1.5"><Ship className="w-4 h-4" />By sea</span> },
          { val: 'air', label: <span className="flex items-center gap-1.5"><Plane className="w-4 h-4" />By air</span> },
        ]} />
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Type of goods"><Select value={goods} onChange={setGoods} options={GOODS} /></Field>
          <Field label="Currency"><Select value={currency} onChange={setCurrency} options={currencyOptions(r.rates)} /></Field>
          <Field label="Invoice value (goods)"><NumberInput value={invoice} onChange={setInvoice} min={0} suffix={currency} /></Field>
          <Field label="Freight cost"><NumberInput value={freight} onChange={setFreight} min={0} suffix={currency} /></Field>
          <Field label="Uplift on CIF" hint="Market standard is 10%, to cover the buyer's expected profit.">
            <NumberInput value={uplift} onChange={setUplift} min={0} suffix="%" />
          </Field>
          <Field label="Net weight (optional)"><NumberInput value={netKg} onChange={setNetKg} min={0} suffix="kg" /></Field>
        </div>

        <fieldset>
          <legend className="text-xs font-medium text-slate-600 mb-1">Cover</legend>
          <div className="space-y-2">
            {covers.map(c => (
              <label key={c.val} className="flex gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer has-[:checked]:border-ocean-400 has-[:checked]:bg-ocean-50/50">
                <input type="radio" name="cover" className="mt-0.5 accent-ocean-600" checked={activeCover === c.val} onChange={() => setCover(c.val)} />
                <span>
                  <span className="block text-sm font-semibold text-slate-800">{c.label}</span>
                  <span className="block text-xs text-slate-500 mt-0.5">{c.desc}</span>
                </span>
              </label>
            ))}
            {mode === 'air' && <Note>Air shipments are insured on all-risks terms (Institute Cargo Clauses, Air).</Note>}
          </div>
        </fieldset>

        <div className="space-y-2 text-sm">
          {mode === 'sea' && tempControlled && (
            <label className="flex items-center gap-2"><input type="checkbox" className="accent-ocean-600" checked={reefer} onChange={e => setReefer(e.target.checked)} />
              Reefer machinery breakdown (spoilage when the container unit fails)</label>
          )}
          <label className="flex items-center gap-2"><input type="checkbox" className="accent-ocean-600" checked={war} onChange={e => setWar(e.target.checked)} />War & strikes cover</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="accent-ocean-600" checked={highRisk} onChange={e => setHighRisk(e.target.checked)} />
            Route passes a high-risk area (for example the Red Sea or Gulf of Aden)</label>
        </div>
        <Field label="Deductible"><Select value={deductible} onChange={setDeductible} options={DEDUCTIBLES} /></Field>
      </div>

      <div className="rounded-2xl bg-slate-50 p-5 h-fit">
        <p className="text-sm text-slate-500">Estimated premium</p>
        <p className="text-3xl font-bold text-slate-900 mt-1">{money(premium, currency)}</p>
        <p className="text-xs text-slate-500 mt-1">{fmt(premium / (cif || 1) * 100, 3)}% of the CIF value</p>
        <div className="mt-4">
          <ResultRow label="CIF value (goods + freight)" value={money(cif, currency)} />
          <ResultRow label={`Insured value (CIF + ${fmt(uplift)}%)`} value={money(insured, currency)} />
          <ResultRow label={`Base rate · ${COVERS.find(c => c.val === activeCover)!.label}`} value={`${fmt(base, 3)}%`} />
          {extras.map(e => <ResultRow key={e.label} label={`+ ${e.label}`} value={`${fmt(e.rate, 3)}%`} />)}
          {dFactor !== 1 && <ResultRow label="Deductible adjustment" value={`× ${fmt(dFactor, 2)}`} />}
          <ResultRow label="Total rate" value={`${fmt(totalRate, 3)}%`} />
          {raw < minPremium && <ResultRow label="Minimum premium applies" value={money(minPremium, currency)} />}
          {deductible !== 'none' && <ResultRow label="You pay first on each claim" value={money(deductibleAmt, currency)} />}
          {ok(netKg) && netKg > 0 && <ResultRow label="Premium per kg" value={money(premium / netKg, currency, 4)} />}
          <ResultRow strong label="Premium" value={money(premium, currency)} />
        </div>
        <button type="button"
          onClick={() => { navigator.clipboard?.writeText(summary).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) }) }}
          className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50">
          {copied ? <><Check className="w-4 h-4 text-emerald-600" />Copied</> : <><Copy className="w-4 h-4" />Copy estimate</>}
        </button>
        <div className="mt-4"><Note>
          Indicative estimate based on typical market rates, not a binding offer. The insurer sets the final rate from the
          route, packing, the vessel or airline, your claims history and any taxes on the premium.
        </Note></div>
      </div>
    </div>
  )
}
