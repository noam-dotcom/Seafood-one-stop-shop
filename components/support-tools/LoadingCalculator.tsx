'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Field, NumberInput, Select, Segmented, ResultRow, Note, fmt, ok } from './shared'

interface Space { val: string; label: string; l: number; w: number; h: number; payload: number; reefer?: boolean }

// Typical internal dimensions (cm) and maximum payload (kg). Exact figures vary by container owner and build year.
// Reefer heights are to the red load line, which must stay clear for air flow.
const SPACES: Space[] = [
  { val: '20rf',  label: "20' reefer",            l: 545,  w: 229, h: 215, payload: 27400, reefer: true },
  { val: '40rhc', label: "40' high-cube reefer",  l: 1158, w: 229, h: 240, payload: 29000, reefer: true },
  { val: '20dv',  label: "20' dry",               l: 590,  w: 235, h: 239, payload: 28200 },
  { val: '40dv',  label: "40' dry",               l: 1203, w: 235, h: 239, payload: 26700 },
  { val: '40hc',  label: "40' high-cube dry",     l: 1203, w: 235, h: 269, payload: 26500 },
]

const PALLETS = [
  { val: 'eur', label: 'Euro pallet 120 × 80 cm', l: 120, w: 80 },
  { val: 'iso', label: 'Industrial pallet 120 × 100 cm', l: 120, w: 100 },
  { val: 'us',  label: 'US pallet 48 × 40 in (122 × 102 cm)', l: 121.9, w: 101.6 },
]

/** Most boxes of l×w that fit on an L×W floor, mixing two orientations in two blocks. */
function best2D(L: number, W: number, l: number, w: number) {
  if (!(l > 0 && w > 0)) return 0
  let best = 0
  const split = (A: number, B: number, a: number, b: number) => {
    for (let n = 0; n * a <= A; n++) {
      const v = n * Math.floor(B / b) + Math.floor((A - n * a) / b) * Math.floor(B / a)
      if (v > best) best = v
    }
  }
  split(L, W, l, w); split(L, W, w, l); split(W, L, l, w); split(W, L, w, l)
  return best
}

/** Most boxes in a space; with `upright` the box height stays vertical. */
function best3D(L: number, W: number, H: number, l: number, w: number, h: number, upright: boolean) {
  const options: [number, number, number][] = upright ? [[l, w, h]] : [[l, w, h], [l, h, w], [w, h, l]]
  let best = { count: 0, perLayer: 0, layers: 0, layerH: 0 }
  for (const [a, b, c] of options) {
    const perLayer = best2D(L, W, a, b)
    const layers = c > 0 ? Math.floor(H / c) : 0
    if (perLayer * layers > best.count) best = { count: perLayer * layers, perLayer, layers, layerH: c }
  }
  return best
}

interface Carton { l: number; w: number; h: number; gross: number; net: number; upright: boolean }
interface PalletCfg { on: boolean; type: string; maxH: number; baseH: number; weight: number }

function plan(space: Space, c: Carton, p: PalletCfg) {
  const vol = (space.l * space.w * space.h) / 1e6
  if (!ok(c.l, c.w, c.h, c.gross) || c.l <= 0 || c.w <= 0 || c.h <= 0 || c.gross <= 0) return null
  if (!p.on) {
    const fit = best3D(space.l, space.w, space.h, c.l, c.w, c.h, c.upright)
    const byWeight = Math.floor(space.payload / c.gross)
    const cartons = Math.min(fit.count, byWeight)
    return {
      cartons, bySpace: fit.count, byWeight, layers: fit.layers, perLayer: fit.perLayer, pallets: 0, perPallet: 0,
      gross: cartons * c.gross, net: cartons * (ok(c.net) ? c.net : 0), cubeUsed: (cartons * c.l * c.w * c.h) / 1e6 / vol,
      limit: cartons < fit.count ? 'weight' as const : 'space' as const,
    }
  }
  const pal = PALLETS.find(x => x.val === p.type)!
  const stackH = p.maxH - p.baseH
  const onPallet = best3D(pal.l, pal.w, stackH, c.l, c.w, c.h, c.upright)
  const palletH = p.baseH + onPallet.layers * onPallet.layerH
  const tiers = onPallet.count > 0 && palletH > 0 ? Math.floor(space.h / palletH) : 0
  const floor = best2D(space.l, space.w, pal.l, pal.w)
  const palletsBySpace = floor * tiers
  const palletGross = onPallet.count * c.gross + p.weight
  const palletsByWeight = palletGross > 0 ? Math.floor(space.payload / palletGross) : 0
  const pallets = Math.min(palletsBySpace, palletsByWeight)
  const cartons = pallets * onPallet.count
  return {
    cartons, bySpace: palletsBySpace * onPallet.count, byWeight: palletsByWeight * onPallet.count,
    layers: onPallet.layers, perLayer: onPallet.perLayer, pallets, perPallet: onPallet.count, palletsOnFloor: floor, tiers,
    gross: cartons * c.gross + pallets * p.weight, net: cartons * (ok(c.net) ? c.net : 0),
    cubeUsed: (cartons * c.l * c.w * c.h) / 1e6 / vol,
    limit: pallets < palletsBySpace ? 'weight' as const : 'space' as const,
  }
}

export default function LoadingCalculator() {
  const [spaceId, setSpaceId] = useState('40rhc')
  const [custom, setCustom] = useState({ l: 1158, w: 229, h: 240, payload: 29000 })
  const [l, setL] = useState(60)
  const [w, setW] = useState(40)
  const [h, setH] = useState(20)
  const [gross, setGross] = useState(21)
  const [net, setNet] = useState(20)
  const [upright, setUpright] = useState(true)
  const [palletOn, setPalletOn] = useState<'floor' | 'pallets'>('floor')
  const [palletType, setPalletType] = useState('iso')
  const [maxH, setMaxH] = useState(200)
  const [baseH, setBaseH] = useState(15)
  const [palletKg, setPalletKg] = useState(25)
  const [orderMt, setOrderMt] = useState(NaN)

  const spaceOptions = [...SPACES.map(s => ({ val: s.val, label: s.label })), { val: 'custom', label: 'Custom space' }]
  const space: Space = spaceId === 'custom'
    ? { val: 'custom', label: 'Custom space', ...custom }
    : SPACES.find(s => s.val === spaceId)!
  const carton: Carton = { l, w, h, gross, net, upright }
  const pallets: PalletCfg = { on: palletOn === 'pallets', type: palletType, maxH, baseH, weight: palletKg }
  const res = plan(space, carton, pallets)
  const compare = SPACES.map(s => ({ s, r: plan(s, carton, pallets) }))
  const containersNeeded = res && ok(orderMt) && orderMt > 0 && res.net > 0 ? Math.ceil((orderMt * 1000) / res.net) : null

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <Field label="Container"><Select value={spaceId} onChange={setSpaceId} options={spaceOptions} /></Field>
          {spaceId === 'custom' ? (
            <div className="grid grid-cols-4 gap-2">
              <Field label="Length"><NumberInput value={custom.l} onChange={v => setCustom(c => ({ ...c, l: v }))} suffix="cm" /></Field>
              <Field label="Width"><NumberInput value={custom.w} onChange={v => setCustom(c => ({ ...c, w: v }))} suffix="cm" /></Field>
              <Field label="Height"><NumberInput value={custom.h} onChange={v => setCustom(c => ({ ...c, h: v }))} suffix="cm" /></Field>
              <Field label="Max load"><NumberInput value={custom.payload} onChange={v => setCustom(c => ({ ...c, payload: v }))} suffix="kg" /></Field>
            </div>
          ) : (
            <Note>
              Inside {fmt(space.l)} × {fmt(space.w)} × {fmt(space.h)} cm{space.reefer ? ' (height to the load line)' : ''},
              max payload {fmt(space.payload)} kg.
            </Note>
          )}

          <p className="text-sm font-semibold text-slate-800 pt-1">Carton</p>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Length"><NumberInput value={l} onChange={setL} min={0} suffix="cm" /></Field>
            <Field label="Width"><NumberInput value={w} onChange={setW} min={0} suffix="cm" /></Field>
            <Field label="Height"><NumberInput value={h} onChange={setH} min={0} suffix="cm" /></Field>
            <Field label="Gross weight"><NumberInput value={gross} onChange={setGross} min={0} suffix="kg" /></Field>
            <Field label="Net weight"><NumberInput value={net} onChange={setNet} min={0} suffix="kg" /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="accent-ocean-600" checked={upright} onChange={e => setUpright(e.target.checked)} />
            Keep cartons upright (“this side up”)
          </label>

          <Segmented value={palletOn} onChange={setPalletOn} options={[
            { val: 'floor', label: 'Floor-loaded cartons' }, { val: 'pallets', label: 'On pallets' },
          ]} />
          {palletOn === 'pallets' && (
            <div className="grid grid-cols-2 gap-2">
              <Field label="Pallet" className="col-span-2"><Select value={palletType} onChange={setPalletType} options={PALLETS} /></Field>
              <Field label="Max pallet height incl. pallet"><NumberInput value={maxH} onChange={setMaxH} min={0} suffix="cm" /></Field>
              <Field label="Pallet base height"><NumberInput value={baseH} onChange={setBaseH} min={0} suffix="cm" /></Field>
              <Field label="Empty pallet weight"><NumberInput value={palletKg} onChange={setPalletKg} min={0} suffix="kg" /></Field>
            </div>
          )}
          <Field label="Order quantity (optional)" hint="To see how many containers the order needs.">
            <NumberInput value={orderMt} onChange={setOrderMt} min={0} suffix="MT net" />
          </Field>
        </div>

        <div className="rounded-2xl bg-slate-50 p-5 h-fit">
          {!res ? (
            <p className="text-sm text-slate-500">Enter the carton size and weight to calculate.</p>
          ) : (
            <>
              <p className="text-sm text-slate-500">Maximum load · {space.label}</p>
              <p className="text-3xl font-bold text-slate-900 mt-1">{fmt(res.cartons, 0)} cartons</p>
              <p className="text-sm text-slate-600 mt-1">{fmt(res.net / 1000, 2)} MT net · {fmt(res.gross / 1000, 2)} MT gross</p>
              <p className={cn('inline-block mt-3 px-2.5 py-1 rounded-lg text-xs font-semibold',
                res.limit === 'weight' ? 'bg-amber-100 text-amber-800' : 'bg-ocean-100 text-ocean-800')}>
                Limited by {res.limit === 'weight' ? 'weight' : 'space'}
              </p>
              <div className="mt-4">
                {pallets.on ? (
                  <>
                    <ResultRow label="Pallets" value={`${fmt(res.pallets, 0)} (${fmt(res.palletsOnFloor ?? 0, 0)} on the floor × ${fmt(res.tiers ?? 0, 0)} tier)`} />
                    <ResultRow label="Cartons per pallet" value={`${fmt(res.perPallet, 0)} (${fmt(res.perLayer, 0)} per layer × ${fmt(res.layers, 0)})`} />
                  </>
                ) : (
                  <ResultRow label="Layout" value={`${fmt(res.perLayer, 0)} per layer × ${fmt(res.layers, 0)} layers`} />
                )}
                <ResultRow label="Fits by space" value={`${fmt(res.bySpace, 0)} cartons`} />
                <ResultRow label="Fits by weight" value={`${fmt(res.byWeight, 0)} cartons`} />
                <ResultRow label="Space used" value={`${fmt(res.cubeUsed * 100, 1)}%`} />
                <ResultRow label="Payload used" value={`${fmt(res.gross / space.payload * 100, 1)}%`} />
                {containersNeeded !== null && <ResultRow strong label={`Containers for ${fmt(orderMt, 2)} MT`} value={fmt(containersNeeded, 0)} />}
              </div>
              <div className="mt-4"><Note>
                {res.limit === 'weight'
                  ? 'The container reaches its weight limit before it is full. Lighter or larger cartons will not add volume; check the road weight limits in the destination country too.'
                  : `There is ${fmt((space.payload - res.gross) / 1000, 2)} MT of payload left. A carton size that fills the inside better would load more.`}
              </Note></div>
            </>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
              <th className="py-2 pr-4 font-medium">Container</th>
              <th className="py-2 pr-4 font-medium text-right">Cartons</th>
              <th className="py-2 pr-4 font-medium text-right">Net MT</th>
              <th className="py-2 pr-4 font-medium text-right">Space used</th>
              <th className="py-2 font-medium">Limited by</th>
            </tr>
          </thead>
          <tbody>
            {compare.map(({ s, r }) => (
              <tr key={s.val} onClick={() => setSpaceId(s.val)}
                className={cn('border-b border-slate-100 cursor-pointer hover:bg-slate-50', s.val === spaceId && 'bg-ocean-50/60 font-medium')}>
                <td className="py-2 pr-4">{s.label}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{r ? fmt(r.cartons, 0) : '–'}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{r ? fmt(r.net / 1000, 2) : '–'}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{r ? `${fmt(r.cubeUsed * 100, 0)}%` : '–'}</td>
                <td className="py-2">{r ? (r.limit === 'weight' ? 'Weight' : 'Space') : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Note>
        Container sizes and payloads are typical values; check them with your shipping line. Frozen cargo in reefers must
        not be loaded above the red load line or block the floor’s air channels.
      </Note>
    </div>
  )
}
