'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Timer, Flame, MapPin, Package, ShieldCheck, Clock, Plus, Minus, X,
  CheckCircle, AlertTriangle, Snowflake, Truck, Zap, TrendingDown,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PlatformCategoryBar } from '@/components/PlatformCategoryBar'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import type { PlatformCategory } from '@/lib/data'
import { MyFocusBar } from '@/components/MyFocusBar'
import { useProfileFilter } from '@/lib/profile'

// ─── Types ────────────────────────────────────────────────────────────────────
type Reason = 'cancelled' | 'overstock' | 'shelf-life' | 'arrival' | 'season-end'

interface Lot {
  id: string
  product: string
  spec: string
  icon: string
  category: PlatformCategory
  origin: string
  originFlag: string
  location: string
  incoterm: string
  supplier: string
  verified: boolean
  certifications: string[]
  reason: Reason
  totalMt: number
  availableMt: number
  minOrderMt: number
  listPrice: number   // USD/kg before discount
  price: number       // USD/kg now
  shelfLifeDays: number
  expiresInMin: number // minutes from page load until the offer closes
}

interface LiveLot extends Lot { expiresAt: number }

const REASONS: Record<Reason, { label: string; icon: typeof Flame }> = {
  'cancelled':  { label: 'Cancelled order',  icon: X },
  'overstock':  { label: 'Overstock',        icon: Package },
  'shelf-life': { label: 'Short shelf life', icon: Clock },
  'arrival':    { label: 'Unsold on arrival', icon: Truck },
  'season-end': { label: 'End of season',    icon: Snowflake },
}

// ─── Sample data ──────────────────────────────────────────────────────────────
const SAMPLE_LOTS: Lot[] = [
  {
    id: 'lm-001', product: 'Atlantic Salmon', spec: 'Fresh HOG 4-5 kg, superior', icon: '🐟',
    category: 'fresh-seafood', origin: 'Norway', originFlag: '🇳🇴', location: 'Oslo airport cold store',
    incoterm: 'FCA Oslo', supplier: 'Nordic Blue Harvest AS', verified: true, certifications: ['ASC', 'GlobalG.A.P.'],
    reason: 'cancelled', totalMt: 8, availableMt: 5.5, minOrderMt: 0.5,
    listPrice: 9.40, price: 7.15, shelfLifeDays: 9, expiresInMin: 95,
  },
  {
    id: 'lm-002', product: 'Vannamei Shrimp', spec: 'HLSO 26/30 block frozen 6×2 kg', icon: '🦐',
    category: 'frozen-seafood', origin: 'Ecuador', originFlag: '🇪🇨', location: 'Rotterdam port, reefer yard',
    incoterm: 'CFR Rotterdam', supplier: 'Pacífico Shrimp Export', verified: true, certifications: ['BAP 4★', 'ASC'],
    reason: 'arrival', totalMt: 24, availableMt: 18, minOrderMt: 2,
    listPrice: 6.90, price: 5.45, shelfLifeDays: 540, expiresInMin: 340,
  },
  {
    id: 'lm-003', product: 'Yellowfin Tuna', spec: 'Sashimi-grade loins, CO-free', icon: '🍣',
    category: 'fresh-seafood', origin: 'Sri Lanka', originFlag: '🇱🇰', location: 'Dubai airport freight zone',
    incoterm: 'CPT Dubai', supplier: 'Ceylon Ocean Catch', verified: true, certifications: ['MSC'],
    reason: 'shelf-life', totalMt: 1.6, availableMt: 1.2, minOrderMt: 0.2,
    listPrice: 18.50, price: 12.90, shelfLifeDays: 4, expiresInMin: 48,
  },
  {
    id: 'lm-004', product: 'Atlantic Cod', spec: 'Fillet IQF skinless boneless 6-8 oz', icon: '🐠',
    category: 'frozen-seafood', origin: 'Iceland', originFlag: '🇮🇸', location: 'Hamburg cold store',
    incoterm: 'FCA Hamburg', supplier: 'Reykjavik Frozen Ltd', verified: true, certifications: ['MSC', 'BRCGS'],
    reason: 'overstock', totalMt: 12, availableMt: 12, minOrderMt: 1,
    listPrice: 8.20, price: 6.95, shelfLifeDays: 610, expiresInMin: 1320,
  },
  {
    id: 'lm-005', product: 'Breaded Shrimp', spec: 'Butterfly, par-fried, 10×1 kg retail', icon: '🍤',
    category: 'frozen-value-added', origin: 'Vietnam', originFlag: '🇻🇳', location: 'Antwerp distribution hub',
    incoterm: 'DAP Antwerp', supplier: 'Mekong Value Foods', verified: false, certifications: ['BRCGS', 'IFS'],
    reason: 'cancelled', totalMt: 6, availableMt: 4, minOrderMt: 1,
    listPrice: 7.80, price: 5.60, shelfLifeDays: 420, expiresInMin: 210,
  },
  {
    id: 'lm-006', product: 'Oscietra Caviar', spec: '50 g & 125 g tins, 3.0 mm grain', icon: '🥫',
    category: 'seafood-specials', origin: 'Italy', originFlag: '🇮🇹', location: 'Milan bonded warehouse',
    incoterm: 'EXW Milan', supplier: 'Adriatica Caviar S.r.l.', verified: true, certifications: ['CITES'],
    reason: 'season-end', totalMt: 0.08, availableMt: 0.06, minOrderMt: 0.01,
    listPrice: 1150, price: 890, shelfLifeDays: 95, expiresInMin: 2700,
  },
  {
    id: 'lm-007', product: 'European Sea Bass', spec: 'Fresh whole gutted 400-600 g', icon: '🐟',
    category: 'fresh-seafood', origin: 'Greece', originFlag: '🇬🇷', location: 'Athens packing station',
    incoterm: 'FCA Athens', supplier: 'Aegean Aquafarms SA', verified: true, certifications: ['GlobalG.A.P.'],
    reason: 'overstock', totalMt: 3, availableMt: 2.4, minOrderMt: 0.3,
    listPrice: 7.10, price: 5.90, shelfLifeDays: 7, expiresInMin: 155,
  },
  {
    id: 'lm-008', product: 'Seafood Mix', spec: 'Paella mix, IQF, 12×1 kg', icon: '🥘',
    category: 'frozen-value-added', origin: 'Spain', originFlag: '🇪🇸', location: 'Valencia port cold store',
    incoterm: 'FOB Valencia', supplier: 'Mediterránea Congelados', verified: true, certifications: ['IFS'],
    reason: 'season-end', totalMt: 10, availableMt: 7.5, minOrderMt: 1,
    listPrice: 5.40, price: 4.30, shelfLifeDays: 480, expiresInMin: 880,
  },
  {
    id: 'lm-009', product: 'Salmon Carpaccio', spec: 'Sliced, MAP tray 100 g', icon: '🍽️',
    category: 'seafood-specials', origin: 'Norway', originFlag: '🇳🇴', location: 'Paris Rungis market',
    incoterm: 'DAP Rungis', supplier: 'Fjord Delicacies AS', verified: true, certifications: ['ASC', 'IFS'],
    reason: 'shelf-life', totalMt: 0.9, availableMt: 0.9, minOrderMt: 0.1,
    listPrice: 24.00, price: 16.50, shelfLifeDays: 6, expiresInMin: 72,
  },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────
const discountPct = (l: Lot) => Math.round((1 - l.price / l.listPrice) * 100)

const fmtMt = (mt: number) => (mt < 1 ? `${Math.round(mt * 1000).toLocaleString()} kg` : `${mt.toLocaleString(undefined, { maximumFractionDigits: 1 })} MT`)

const fmtUsd = (n: number) =>
  n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: n >= 100 ? 0 : 2 })

function fmtCountdown(ms: number) {
  if (ms <= 0) return 'Closed'
  const s = Math.floor(ms / 1000)
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m` : `${pad(h)}:${pad(m)}:${pad(sec)}`
}

function urgency(ms: number): 'closed' | 'critical' | 'soon' | 'normal' {
  if (ms <= 0) return 'closed'
  if (ms < 2 * 3600_000) return 'critical'
  if (ms < 6 * 3600_000) return 'soon'
  return 'normal'
}

const SORTS = [
  { val: 'ending',   label: 'Ending soonest' },
  { val: 'discount', label: 'Biggest discount' },
  { val: 'price',    label: 'Lowest price' },
  { val: 'volume',   label: 'Most volume' },
] as const
type SortKey = typeof SORTS[number]['val']

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function LastMomentSellPage() {
  const t = useT()
  // Countdowns are anchored to the moment the page opens, so the sample offers always look live.
  // Nothing time-dependent is shown until `now` is set after mount, which keeps server and client HTML identical.
  const [lots, setLots] = useState<LiveLot[]>(() => {
    const start = Date.now()
    return SAMPLE_LOTS.map(l => ({ ...l, expiresAt: start + l.expiresInMin * 60_000 }))
  })
  const [now, setNow] = useState<number | null>(null)
  const [category, setCategory] = useState('all')
  const [endingSoonOnly, setEndingSoonOnly] = useState(false)
  const [sort, setSort] = useState<SortKey>('ending')
  const [reserveLot, setReserveLot] = useState<LiveLot | null>(null)
  const [listOpen, setListOpen] = useState(false)
  const [reserved, setReserved] = useState<Record<string, number>>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const tick = () => setNow(Date.now())
    const first = setTimeout(tick, 0)
    const id = setInterval(tick, 1000)
    return () => { clearTimeout(first); clearInterval(id) }
  }, [])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(id)
  }, [toast])

  const remaining = (l: LiveLot) => (now === null ? Infinity : l.expiresAt - now)

  // Only lots for the user's species and product forms (guests see all)
  const { profile, filter } = useProfileFilter()
  const mine = lots.filter(l => filter.species(l.product, l.spec) && filter.form(l.category))

  const open = mine.filter(l => remaining(l) > 0 && l.availableMt > 0)

  const counts: Record<string, number> = { all: open.length }
  for (const l of open) counts[l.category] = (counts[l.category] ?? 0) + 1

  const visible = mine
    .filter(l => category === 'all' || l.category === category)
    .filter(l => !endingSoonOnly || (remaining(l) > 0 && remaining(l) < 6 * 3600_000))
    .sort((a, b) => {
      const aOpen = remaining(a) > 0 ? 0 : 1
      const bOpen = remaining(b) > 0 ? 0 : 1
      if (aOpen !== bOpen) return aOpen - bOpen
      switch (sort) {
        case 'discount': return discountPct(b) - discountPct(a)
        case 'price':    return a.price - b.price
        case 'volume':   return b.availableMt - a.availableMt
        default:         return a.expiresAt - b.expiresAt
      }
    })

  const stats = {
    live: open.length,
    volume: open.reduce((s, l) => s + l.availableMt, 0),
    avgDiscount: open.length ? Math.round(open.reduce((s, l) => s + discountPct(l), 0) / open.length) : 0,
    endingSoon: open.filter(l => remaining(l) < 6 * 3600_000).length,
  }

  const handleReserve = (lot: LiveLot, mt: number) => {
    setLots(prev => prev.map(l => (l.id === lot.id ? { ...l, availableMt: +(l.availableMt - mt).toFixed(3) } : l)))
    setReserved(prev => ({ ...prev, [lot.id]: (prev[lot.id] ?? 0) + mt }))
    setReserveLot(null)
    setToast(`Reserved ${fmtMt(mt)} of ${lot.product}. The supplier has 2 hours to confirm.`)
  }

  const handleList = (lot: Lot) => {
    setLots(prev => [{ ...lot, expiresAt: Date.now() + lot.expiresInMin * 60_000 }, ...prev])
    setListOpen(false)
    setToast(`${lot.product} is now live in Last Moment Sell.`)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-600 via-rose-700 to-orange-700 p-6 sm:p-8">
        <div className="absolute -top-10 -right-10 w-48 h-48 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-20 w-32 h-32 bg-white/5 rounded-full blur-2xl" />
        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-white/20 rounded-xl"><Timer className="w-5 h-5 text-white" /></div>
              <span className="text-white/80 text-sm font-medium">Urgent lots · Verified suppliers · Time-limited prices</span>
            </div>
            <button onClick={() => setListOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-white/20 hover:bg-white/30 text-white text-sm font-semibold rounded-xl transition-all border border-white/20">
              <Plus className="w-4 h-4" />List an urgent lot
            </button>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">{t('nav.lastMoment')}</h1>
          <p className="text-rose-100 text-sm sm:text-base max-w-2xl leading-relaxed">
            Raw material close to its expiry date, cancelled orders and overstock that buyers and sellers need to
            move now. Sell it fast to SeaHub&apos;s listed value-added seafood producers, below market price. Every offer
            closes when its timer runs out.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
            {[
              { icon: Flame,        label: 'Live lots',        val: stats.live },
              { icon: Package,      label: 'Volume available', val: fmtMt(stats.volume) },
              { icon: TrendingDown, label: 'Average discount', val: `${stats.avgDiscount}%` },
              { icon: Clock,        label: 'Closing within 6h', val: stats.endingSoon },
            ].map(s => (
              <div key={s.label} className="bg-white/10 backdrop-blur rounded-xl p-3 text-center">
                <s.icon className="w-4 h-4 text-white/70 mx-auto mb-1" />
                <p className="text-xl font-bold text-white">{now === null ? '–' : s.val}</p>
                <p className="text-xs text-white/60">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <MyFocusBar />

      {/* Category bar */}
      <PlatformCategoryBar only={profile?.forms} selected={category} onSelect={setCategory} counts={counts} />

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button onClick={() => setEndingSoonOnly(v => !v)}
          className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all',
            endingSoonOnly ? 'bg-rose-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-rose-300')}>
          <Zap className="w-3.5 h-3.5" />Closing within 6 hours
        </button>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-sm text-slate-500 whitespace-nowrap">Sort by</span>
          {SORTS.map(s => (
            <button key={s.val} onClick={() => setSort(s.val)}
              className={cn('px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all',
                sort === s.val ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300')}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lots */}
      {now === null ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[0, 1, 2].map(i => <div key={i} className="h-80 rounded-2xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : visible.length === 0 ? (
        <Card className="p-10 text-center">
          <Timer className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <p className="font-semibold text-slate-700">No lots match these filters</p>
          <p className="text-sm text-slate-500 mt-1">New urgent lots are listed throughout the day.</p>
          <Button variant="secondary" size="sm" className="mt-4"
            onClick={() => { setCategory('all'); setEndingSoonOnly(false) }}>
            Clear filters
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visible.map(l => (
            <LotCard key={l.id} lot={l} ms={remaining(l)} reservedMt={reserved[l.id]} onReserve={() => setReserveLot(l)} />
          ))}
        </div>
      )}

      {/* How it works */}
      <Card className="p-5 sm:p-6">
        <h2 className="font-bold text-slate-900 mb-4">How Last Moment Sell works</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          {[
            { icon: Timer,       title: 'Time-limited offers', body: 'Buyers and sellers list raw material they must move fast, with a discounted price and a closing time.' },
            { icon: CheckCircle, title: 'Reserve in one step', body: 'Value-added producers reserve a quantity from the minimum order upward. The lister confirms within 2 hours.' },
            { icon: ShieldCheck, title: 'Trade Guarantee',     body: 'Payment is held by SeaHub until the goods are released to you, as with every SeaHub trade.' },
          ].map(s => (
            <div key={s.title} className="flex gap-3">
              <div className="w-9 h-9 shrink-0 rounded-xl bg-rose-50 flex items-center justify-center">
                <s.icon className="w-4 h-4 text-rose-600" />
              </div>
              <div>
                <p className="font-semibold text-slate-800">{s.title}</p>
                <p className="text-slate-500 mt-0.5 leading-relaxed">{s.body}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-400 mt-5">
          Looking for regular contract volumes? Browse the <Link href="/marketplace/buy" className="text-ocean-600 hover:underline">marketplace</Link> or
          join a <Link href="/marketplace/group-buy" className="text-ocean-600 hover:underline">group buy</Link>.
        </p>
      </Card>

      {reserveLot && (
        <ReserveModal
          lot={lots.find(l => l.id === reserveLot.id) ?? reserveLot}
          ms={remaining(reserveLot)}
          onClose={() => setReserveLot(null)}
          onConfirm={handleReserve}
        />
      )}
      {listOpen && <ListLotModal onClose={() => setListOpen(false)} onSubmit={handleList} />}

      {toast && (
        <div role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-900 text-white text-sm shadow-xl max-w-[90vw]">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />{toast}
        </div>
      )}
    </div>
  )
}

// ─── Lot card ─────────────────────────────────────────────────────────────────
function LotCard({ lot, ms, reservedMt, onReserve }: {
  lot: LiveLot; ms: number; reservedMt?: number; onReserve: () => void
}) {
  const u = urgency(ms)
  const soldOut = lot.availableMt <= 0
  const closed = u === 'closed' || soldOut
  const claimedPct = Math.min(100, ((lot.totalMt - lot.availableMt) / lot.totalMt) * 100)
  const Reason = REASONS[lot.reason]

  return (
    <Card className={cn('flex flex-col overflow-hidden', closed && 'opacity-60')}>
      {/* Timer strip */}
      <div className={cn('flex items-center justify-between px-4 py-2 text-sm font-semibold',
        u === 'critical' && 'bg-rose-600 text-white',
        u === 'soon' && 'bg-amber-100 text-amber-800',
        u === 'normal' && 'bg-slate-100 text-slate-700',
        u === 'closed' && 'bg-slate-200 text-slate-500')}>
        <span className="flex items-center gap-1.5">
          <Clock className={cn('w-4 h-4', u === 'critical' && 'animate-pulse')} />
          {soldOut ? 'Sold out' : u === 'closed' ? 'Offer closed' : 'Closes in'}
        </span>
        {!soldOut && <span className="font-mono tabular-nums">{fmtCountdown(ms)}</span>}
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="text-3xl leading-none">{lot.icon}</div>
            <div className="min-w-0">
              <h3 className="font-bold text-slate-900 truncate">{lot.product}</h3>
              <p className="text-xs text-slate-500 truncate">{lot.spec}</p>
            </div>
          </div>
          <span className="shrink-0 px-2 py-1 rounded-lg bg-rose-50 text-rose-700 text-sm font-bold">
            −{discountPct(lot)}%
          </span>
        </div>

        <div className="flex items-baseline gap-2 mt-4">
          <span className="text-2xl font-bold text-slate-900">{fmtUsd(lot.price)}</span>
          <span className="text-sm text-slate-400 line-through">{fmtUsd(lot.listPrice)}</span>
          <span className="text-xs text-slate-500">/ kg · {lot.incoterm}</span>
        </div>

        <div className="mt-3 space-y-1.5 text-sm text-slate-600">
          <p className="flex items-center gap-1.5"><span>{lot.originFlag}</span>{lot.origin}</p>
          <p className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-slate-400" />{lot.location}</p>
          <p className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            Shelf life {lot.shelfLifeDays >= 60 ? `${Math.round(lot.shelfLifeDays / 30)} months` : `${lot.shelfLifeDays} days`}
            {lot.shelfLifeDays <= 7 && <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 mt-3">
          <Badge variant="warning"><Reason.icon className="w-3 h-3 mr-1" />{Reason.label}</Badge>
          {lot.certifications.map(c => <Badge key={c} variant="outline">{c}</Badge>)}
        </div>

        {/* Volume */}
        <div className="mt-4">
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span><strong className="text-slate-800">{fmtMt(lot.availableMt)}</strong> of {fmtMt(lot.totalMt)} left</span>
            <span>Min. {fmtMt(lot.minOrderMt)}</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-rose-500 rounded-full" style={{ width: `${claimedPct}%` }} />
          </div>
        </div>

        <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
          <span className="truncate">{lot.supplier}</span>
          {lot.verified && (
            <span className="flex items-center gap-1 text-emerald-600 font-medium shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />Verified
            </span>
          )}
        </div>

        {reservedMt ? (
          <p className="mt-3 text-xs font-medium text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2 flex items-center gap-1.5">
            <CheckCircle className="w-3.5 h-3.5" />You reserved {fmtMt(reservedMt)}
          </p>
        ) : null}

        <Button className="mt-3 w-full" variant={closed ? 'secondary' : 'danger'} disabled={closed}
          onClick={onReserve}>
          {soldOut ? 'Sold out' : u === 'closed' ? 'Offer closed' : reservedMt ? 'Reserve more' : 'Reserve now'}
        </Button>
      </div>
    </Card>
  )
}

// ─── Modal shell ──────────────────────────────────────────────────────────────
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={title}
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="font-bold text-slate-900">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

// ─── Reserve modal ────────────────────────────────────────────────────────────
function ReserveModal({ lot, ms, onClose, onConfirm }: {
  lot: LiveLot; ms: number; onClose: () => void; onConfirm: (lot: LiveLot, mt: number) => void
}) {
  const step = lot.minOrderMt
  const [qty, setQty] = useState(Math.min(lot.minOrderMt, lot.availableMt))
  const clamp = (v: number) => Math.max(Math.min(lot.minOrderMt, lot.availableMt), Math.min(lot.availableMt, +v.toFixed(3)))
  const total = qty * 1000 * lot.price
  const savings = qty * 1000 * (lot.listPrice - lot.price)
  const closed = ms <= 0 || lot.availableMt <= 0

  return (
    <Modal title={`Reserve ${lot.product}`} onClose={onClose}>
      <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
        <span className="text-3xl">{lot.icon}</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-slate-900 truncate">{lot.spec}</p>
          <p className="text-xs text-slate-500">{lot.originFlag} {lot.origin} · {lot.incoterm} · {lot.supplier}</p>
        </div>
        <div className={cn('text-right text-xs font-semibold', ms < 2 * 3600_000 ? 'text-rose-600' : 'text-slate-600')}>
          <p className="font-mono tabular-nums text-sm">{fmtCountdown(ms)}</p>
          <p className="font-normal text-slate-400">left</p>
        </div>
      </div>

      <label className="block text-sm font-medium text-slate-700 mt-5 mb-2">Quantity</label>
      <div className="flex items-center gap-2">
        <button onClick={() => setQty(q => clamp(q - step))} aria-label="Decrease"
          className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50"><Minus className="w-4 h-4" /></button>
        <div className="flex-1 text-center">
          <p className="text-2xl font-bold text-slate-900">{fmtMt(qty)}</p>
          <p className="text-xs text-slate-500">Min. {fmtMt(lot.minOrderMt)} · {fmtMt(lot.availableMt)} available</p>
        </div>
        <button onClick={() => setQty(q => clamp(q + step))} aria-label="Increase"
          className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50"><Plus className="w-4 h-4" /></button>
      </div>
      <button onClick={() => setQty(lot.availableMt)} className="block mx-auto mt-2 text-xs text-rose-600 hover:underline">
        Take the whole lot
      </button>

      <div className="mt-5 space-y-2 text-sm">
        <div className="flex justify-between text-slate-600"><span>Price</span><span>{fmtUsd(lot.price)} / kg</span></div>
        <div className="flex justify-between text-emerald-700"><span>You save</span><span>{fmtUsd(savings)}</span></div>
        <div className="flex justify-between font-bold text-slate-900 text-base pt-2 border-t border-slate-100">
          <span>Total</span><span>{fmtUsd(total)}</span>
        </div>
      </div>

      <p className="text-xs text-slate-500 mt-4 flex gap-1.5">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        The supplier confirms within 2 hours. Payment is held under the SeaHub Trade Guarantee until the goods are released.
      </p>

      <div className="flex gap-2 mt-5">
        <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
        <Button variant="danger" className="flex-1" disabled={closed || qty <= 0} onClick={() => onConfirm(lot, qty)}>
          {closed ? 'Offer closed' : 'Confirm reservation'}
        </Button>
      </div>
    </Modal>
  )
}

// ─── List a lot modal (supplier side) ─────────────────────────────────────────
const CATEGORY_OPTIONS: { val: PlatformCategory; label: string }[] = [
  { val: 'frozen-seafood',     label: 'Frozen Seafood' },
  { val: 'frozen-value-added', label: 'Frozen Value Added Seafood' },
  { val: 'seafood-specials',   label: 'Seafood Specials' },
  { val: 'fresh-seafood',      label: 'Fresh Seafood' },
]
const DURATIONS = [
  { min: 120,  label: '2 hours' },
  { min: 360,  label: '6 hours' },
  { min: 720,  label: '12 hours' },
  { min: 1440, label: '24 hours' },
  { min: 2880, label: '48 hours' },
]

function ListLotModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (lot: Lot) => void }) {
  const [f, setF] = useState({
    product: '', spec: '', category: 'frozen-seafood' as PlatformCategory, origin: '', location: '',
    incoterm: '', reason: 'overstock' as Reason, totalMt: '', minOrderMt: '', listPrice: '', price: '',
    shelfLifeDays: '', duration: 360,
  })
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF(p => ({ ...p, [k]: v }))

  const totalMt = parseFloat(f.totalMt)
  const minOrderMt = parseFloat(f.minOrderMt)
  const listPrice = parseFloat(f.listPrice)
  const price = parseFloat(f.price)
  const shelf = parseInt(f.shelfLifeDays, 10)

  const errors: string[] = []
  if (!f.product.trim()) errors.push('Enter a product name.')
  if (!f.origin.trim()) errors.push('Enter the origin country.')
  if (!f.location.trim()) errors.push('Enter where the goods are now.')
  if (!(totalMt > 0)) errors.push('Enter the volume for sale.')
  if (!(minOrderMt > 0) || minOrderMt > totalMt) errors.push('The minimum order must be above 0 and no more than the volume.')
  if (!(listPrice > 0) || !(price > 0)) errors.push('Enter both prices.')
  else if (price >= listPrice) errors.push('The urgent price must be lower than the regular price.')
  if (!(shelf > 0)) errors.push('Enter the remaining shelf life.')
  const [showErrors, setShowErrors] = useState(false)

  const submit = () => {
    if (errors.length) { setShowErrors(true); return }
    onSubmit({
      id: `lm-new-${Date.now()}`, product: f.product.trim(), spec: f.spec.trim() || '—', icon: '📦',
      category: f.category, origin: f.origin.trim(), originFlag: '🌐', location: f.location.trim(),
      incoterm: f.incoterm.trim() || 'EXW', supplier: 'Your company', verified: false, certifications: [],
      reason: f.reason, totalMt, availableMt: totalMt, minOrderMt, listPrice, price,
      shelfLifeDays: shelf, expiresInMin: f.duration,
    })
  }

  const input = 'w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-200 focus:border-rose-300'
  const label = 'block text-xs font-medium text-slate-600 mb-1'

  return (
    <Modal title="List an urgent lot" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2"><label className={label}>Product</label>
          <input className={input} value={f.product} onChange={e => set('product', e.target.value)} placeholder="e.g. Atlantic Salmon" /></div>
        <div className="col-span-2"><label className={label}>Specification</label>
          <input className={input} value={f.spec} onChange={e => set('spec', e.target.value)} placeholder="e.g. Fillet IQF skin-on 3-5 kg" /></div>
        <div><label className={label}>Category</label>
          <select className={input} value={f.category} onChange={e => set('category', e.target.value as PlatformCategory)}>
            {CATEGORY_OPTIONS.map(c => <option key={c.val} value={c.val}>{c.label}</option>)}
          </select></div>
        <div><label className={label}>Reason for urgent sale</label>
          <select className={input} value={f.reason} onChange={e => set('reason', e.target.value as Reason)}>
            {(Object.keys(REASONS) as Reason[]).map(r => <option key={r} value={r}>{REASONS[r].label}</option>)}
          </select></div>
        <div><label className={label}>Origin</label>
          <input className={input} value={f.origin} onChange={e => set('origin', e.target.value)} placeholder="e.g. Norway" /></div>
        <div><label className={label}>Incoterm</label>
          <input className={input} value={f.incoterm} onChange={e => set('incoterm', e.target.value)} placeholder="e.g. FCA Oslo" /></div>
        <div className="col-span-2"><label className={label}>Where the goods are now</label>
          <input className={input} value={f.location} onChange={e => set('location', e.target.value)} placeholder="e.g. Rotterdam port cold store" /></div>
        <div><label className={label}>Volume (MT)</label>
          <input className={input} type="number" min="0" step="0.1" value={f.totalMt} onChange={e => set('totalMt', e.target.value)} /></div>
        <div><label className={label}>Minimum order (MT)</label>
          <input className={input} type="number" min="0" step="0.1" value={f.minOrderMt} onChange={e => set('minOrderMt', e.target.value)} /></div>
        <div><label className={label}>Regular price (USD/kg)</label>
          <input className={input} type="number" min="0" step="0.01" value={f.listPrice} onChange={e => set('listPrice', e.target.value)} /></div>
        <div><label className={label}>Urgent price (USD/kg)</label>
          <input className={input} type="number" min="0" step="0.01" value={f.price} onChange={e => set('price', e.target.value)} /></div>
        <div><label className={label}>Shelf life left (days)</label>
          <input className={input} type="number" min="1" step="1" value={f.shelfLifeDays} onChange={e => set('shelfLifeDays', e.target.value)} /></div>
        <div><label className={label}>Offer open for</label>
          <select className={input} value={f.duration} onChange={e => set('duration', Number(e.target.value))}>
            {DURATIONS.map(d => <option key={d.min} value={d.min}>{d.label}</option>)}
          </select></div>
      </div>

      {listPrice > 0 && price > 0 && price < listPrice && (
        <p className="mt-3 text-sm text-rose-700 font-medium">{Math.round((1 - price / listPrice) * 100)}% below your regular price</p>
      )}

      {showErrors && errors.length > 0 && (
        <ul className="mt-3 text-xs text-red-600 space-y-0.5 list-disc pl-4">
          {errors.map(e => <li key={e}>{e}</li>)}
        </ul>
      )}

      <div className="flex gap-2 mt-5">
        <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
        <Button variant="danger" className="flex-1" onClick={submit}>Publish lot</Button>
      </div>
    </Modal>
  )
}
