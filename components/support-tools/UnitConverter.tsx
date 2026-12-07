'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Field, NumberInput, Select, Segmented, ResultRow, Note, fmt, ok } from './shared'

type Kind = 'weight' | 'length' | 'volume' | 'temperature'

// Factors to the base unit of each kind (kg, m, L). Exact definitions where they exist.
const UNITS: Record<Exclude<Kind, 'temperature'>, { val: string; label: string; f: number }[]> = {
  weight: [
    { val: 'kg', label: 'Kilogram (kg)', f: 1 },
    { val: 'g', label: 'Gram (g)', f: 0.001 },
    { val: 't', label: 'Metric ton (MT)', f: 1000 },
    { val: 'lb', label: 'Pound (lb)', f: 0.45359237 },
    { val: 'oz', label: 'Ounce (oz)', f: 0.028349523125 },
    { val: 'sht', label: 'Short ton (US, 2,000 lb)', f: 907.18474 },
    { val: 'lt', label: 'Long ton (UK, 2,240 lb)', f: 1016.0469088 },
  ],
  length: [
    { val: 'mm', label: 'Millimetre (mm)', f: 0.001 },
    { val: 'cm', label: 'Centimetre (cm)', f: 0.01 },
    { val: 'm', label: 'Metre (m)', f: 1 },
    { val: 'in', label: 'Inch (in)', f: 0.0254 },
    { val: 'ft', label: 'Foot (ft)', f: 0.3048 },
    { val: 'yd', label: 'Yard (yd)', f: 0.9144 },
  ],
  volume: [
    { val: 'l', label: 'Litre (L)', f: 1 },
    { val: 'ml', label: 'Millilitre (mL)', f: 0.001 },
    { val: 'm3', label: 'Cubic metre (m³)', f: 1000 },
    { val: 'ft3', label: 'Cubic foot (ft³)', f: 28.316846592 },
    { val: 'usgal', label: 'US gallon', f: 3.785411784 },
    { val: 'ukgal', label: 'UK gallon', f: 4.54609 },
  ],
}

const TEMPS = [
  { val: 'c', label: 'Celsius (°C)' },
  { val: 'f', label: 'Fahrenheit (°F)' },
  { val: 'k', label: 'Kelvin (K)' },
]
const toC = (v: number, u: string) => (u === 'c' ? v : u === 'f' ? (v - 32) * 5 / 9 : v - 273.15)
const fromC = (c: number, u: string) => (u === 'c' ? c : u === 'f' ? c * 9 / 5 + 32 : c + 273.15)

const LB_PER_KG = 1 / 0.45359237

function General() {
  const [kind, setKind] = useState<Kind>('weight')
  const [value, setValue] = useState(1000)
  const [from, setFrom] = useState('kg')

  const changeKind = (k: Kind) => {
    setKind(k)
    setFrom(k === 'temperature' ? 'c' : UNITS[k][0].val)
    setValue(k === 'temperature' ? -18 : 1)
  }

  const rows = kind === 'temperature'
    ? TEMPS.map(u => ({ ...u, out: fromC(toC(value, from), u.val) }))
    : UNITS[kind].map(u => ({ ...u, out: value * UNITS[kind].find(x => x.val === from)!.f / u.f }))

  return (
    <div className="space-y-4">
      <Segmented value={kind} onChange={changeKind} options={[
        { val: 'weight', label: 'Weight' }, { val: 'length', label: 'Length' },
        { val: 'volume', label: 'Volume' }, { val: 'temperature', label: 'Temperature' },
      ]} />
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Value"><NumberInput value={value} onChange={setValue} ariaLabel="Value" /></Field>
        <Field label="Unit">
          <Select value={from} onChange={setFrom} options={kind === 'temperature' ? TEMPS : UNITS[kind]} ariaLabel="Unit" />
        </Field>
      </div>
      <div className="rounded-2xl bg-slate-50 p-4 grid sm:grid-cols-2 gap-x-6">
        {rows.filter(u => u.val !== from).map(u => (
          <ResultRow key={u.val} label={u.label} value={ok(u.out) ? fmt(u.out, Math.abs(u.out) < 1 ? 6 : 3) : '–'} />
        ))}
      </div>
      {kind === 'temperature' && <Note>Frozen seafood is stored at −18 °C (0 °F) or colder; fresh fish at 0 to +4 °C (32–39 °F).</Note>}
    </div>
  )
}

function Card({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
      <div>
        <p className="font-semibold text-slate-900">{title}</p>
        <p className="text-xs text-slate-500">{desc}</p>
      </div>
      {children}
    </div>
  )
}

function Seafood() {
  const [count, setCount] = useState(26)
  const [countUnit, setCountUnit] = useState<'lb' | 'kg'>('lb')
  const [price, setPrice] = useState(7.5)
  const [priceUnit, setPriceUnit] = useState<'kg' | 'lb'>('kg')
  const [gross, setGross] = useState(10)
  const [glaze, setGlaze] = useState(20)
  const [cartons, setCartons] = useState(1600)
  const [perCarton, setPerCarton] = useState(10)

  const countOther = countUnit === 'lb' ? count * LB_PER_KG : count / LB_PER_KG
  const pieceG = countUnit === 'lb' ? 453.59237 / count : 1000 / count
  const priceOther = priceUnit === 'kg' ? price / LB_PER_KG : price * LB_PER_KG
  const net = gross * (1 - glaze / 100)
  const totalKg = cartons * perCarton

  return (
    <div className="grid md:grid-cols-2 gap-4">
      <Card title="Shrimp count" desc="Pieces per pound ↔ pieces per kilogram (for example 26/30 per lb).">
        <div className="grid grid-cols-2 gap-2">
          <NumberInput value={count} onChange={setCount} min={0} ariaLabel="Count" />
          <Select value={countUnit} onChange={setCountUnit} ariaLabel="Count unit"
            options={[{ val: 'lb', label: 'pieces / lb' }, { val: 'kg', label: 'pieces / kg' }]} />
        </div>
        <ResultRow label={countUnit === 'lb' ? 'Pieces per kg' : 'Pieces per lb'} value={ok(countOther) ? fmt(countOther, 1) : '–'} />
        <ResultRow label="Average piece weight" value={ok(pieceG) && count > 0 ? `${fmt(pieceG, 1)} g` : '–'} />
      </Card>

      <Card title="Price per kg ↔ per lb" desc="Same currency, different weight unit.">
        <div className="grid grid-cols-2 gap-2">
          <NumberInput value={price} onChange={setPrice} min={0} ariaLabel="Price" />
          <Select value={priceUnit} onChange={setPriceUnit} ariaLabel="Price unit"
            options={[{ val: 'kg', label: 'per kg' }, { val: 'lb', label: 'per lb' }]} />
        </div>
        <ResultRow label={priceUnit === 'kg' ? 'Price per lb' : 'Price per kg'} value={ok(priceOther) ? fmt(priceOther, 4) : '–'} />
        <ResultRow label={priceUnit === 'kg' ? 'Price per MT' : 'Price per short ton'}
          value={ok(price) ? fmt(price * (priceUnit === 'kg' ? 1000 : 2000), 2) : '–'} />
      </Card>

      <Card title="Net weight after glazing" desc="Ice glaze protects frozen seafood; buyers pay for net weight.">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Gross (frozen) weight"><NumberInput value={gross} onChange={setGross} min={0} suffix="kg" /></Field>
          <Field label="Glaze"><NumberInput value={glaze} onChange={setGlaze} min={0} suffix="%" /></Field>
        </div>
        <ResultRow label="Net weight" value={ok(net) ? `${fmt(net, 3)} kg` : '–'} />
        <ResultRow label="Ice glaze" value={ok(net) ? `${fmt(gross - net, 3)} kg` : '–'} />
        <ResultRow label="Price uplift to pay for glaze" value={ok(glaze) && glaze < 100 ? `+${fmt(glaze / (100 - glaze) * 100, 1)}% per gross kg` : '–'}
        />
      </Card>

      <Card title="Shipment weight" desc="Cartons × net weight per carton.">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Cartons"><NumberInput value={cartons} onChange={setCartons} min={0} step="1" /></Field>
          <Field label="Net per carton"><NumberInput value={perCarton} onChange={setPerCarton} min={0} suffix="kg" /></Field>
        </div>
        <ResultRow label="Total net weight" value={ok(totalKg) ? `${fmt(totalKg / 1000, 3)} MT` : '–'} />
        <ResultRow label="In pounds" value={ok(totalKg) ? `${fmt(totalKg * LB_PER_KG, 0)} lb` : '–'} />
      </Card>
    </div>
  )
}

export default function UnitConverter() {
  const [tab, setTab] = useState<'general' | 'seafood'>('general')
  return (
    <div className="space-y-5">
      <div className="flex gap-1 border-b border-slate-200">
        {([['general', 'General units'], ['seafood', 'Seafood trade']] as const).map(([v, l]) => (
          <button key={v} type="button" onClick={() => setTab(v)}
            className={cn('px-4 py-2 text-sm font-medium border-b-2 -mb-px',
              tab === v ? 'border-ocean-600 text-ocean-700' : 'border-transparent text-slate-500 hover:text-slate-800')}>
            {l}
          </button>
        ))}
      </div>
      {tab === 'general' ? <General /> : <Seafood />}
    </div>
  )
}
