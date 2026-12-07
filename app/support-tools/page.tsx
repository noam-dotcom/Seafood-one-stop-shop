'use client'

import { Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Wrench, ArrowLeftRight, ShieldCheck, TrendingUp, Ruler, ScanSearch, Container, type LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import CurrencyConverter from '@/components/support-tools/CurrencyConverter'
import CargoInsurance from '@/components/support-tools/CargoInsurance'
import HedgingCost from '@/components/support-tools/HedgingCost'
import UnitConverter from '@/components/support-tools/UnitConverter'
import HsCodeSpecialist from '@/components/support-tools/HsCodeSpecialist'
import LoadingCalculator from '@/components/support-tools/LoadingCalculator'

interface Tool { id: string; title: string; desc: string; icon: LucideIcon; color: string; Component: () => React.ReactNode }

const TOOLS: Tool[] = [
  { id: 'currency',  title: 'Currency Exchange',        desc: 'Convert between major currencies at today’s reference rates.', icon: ArrowLeftRight, color: 'text-emerald-600 bg-emerald-50', Component: CurrencyConverter },
  { id: 'insurance', title: 'Cargo Insurance Quote',    desc: 'Estimate the premium for goods shipped by sea or by air.',   icon: ShieldCheck,    color: 'text-ocean-600 bg-ocean-50',     Component: CargoInsurance },
  { id: 'hedging',   title: 'Currency Hedging Cost',    desc: 'Compare a forward contract, an option or no hedge.',          icon: TrendingUp,     color: 'text-violet-600 bg-violet-50',   Component: HedgingCost },
  { id: 'units',     title: 'Units & Measures',         desc: 'Weight, size, volume, temperature and seafood conversions.',  icon: Ruler,          color: 'text-amber-600 bg-amber-50',     Component: UnitConverter },
  { id: 'hs-code',   title: 'HS Code Specialist',       desc: 'Find the customs tariff code for a seafood product.',         icon: ScanSearch,     color: 'text-rose-600 bg-rose-50',       Component: HsCodeSpecialist },
  { id: 'loading',   title: 'Maximum Loading',          desc: 'How many cartons fit in a container, by space and weight.',  icon: Container,      color: 'text-sky-600 bg-sky-50',         Component: LoadingCalculator },
]

function SupportTools() {
  const t = useT()
  const router = useRouter()
  const params = useSearchParams()
  const active = TOOLS.find(x => x.id === params.get('tool')) ?? TOOLS[0]
  const open = (id: string) => router.replace(`/support-tools?tool=${id}`, { scroll: false })

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
            <Wrench className="w-5 h-5 text-slate-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{t('nav.supportTools')}</h1>
        </div>
        <p className="text-slate-500 text-sm mt-2">Calculators and references for everyday trade decisions.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3" role="tablist" aria-label="Tools">
        {TOOLS.map(tool => {
          const selected = tool.id === active.id
          return (
            <button key={tool.id} type="button" role="tab" aria-selected={selected} onClick={() => open(tool.id)}
              className={cn('text-left rounded-2xl border p-4 transition-all',
                selected ? 'border-ocean-400 bg-white shadow-md ring-1 ring-ocean-200' : 'border-slate-200 bg-white hover:border-slate-300')}>
              <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center', tool.color)}><tool.icon className="w-4 h-4" /></div>
              <p className="font-semibold text-slate-900 text-sm mt-3">{tool.title}</p>
              <p className="text-xs text-slate-500 mt-1 leading-snug">{tool.desc}</p>
            </button>
          )
        })}
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center', active.color)}><active.icon className="w-4 h-4" /></div>
          <div>
            <h2 className="font-bold text-slate-900">{active.title}</h2>
            <p className="text-xs text-slate-500">{active.desc}</p>
          </div>
        </div>
        <div role="tabpanel"><active.Component key={active.id} /></div>
      </Card>
    </div>
  )
}

export default function SupportToolsPage() {
  return (
    <Suspense fallback={<div className="h-96 rounded-2xl bg-slate-100 animate-pulse" />}>
      <SupportTools />
    </Suspense>
  )
}
