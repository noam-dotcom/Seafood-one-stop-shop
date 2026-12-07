'use client'

import { Wrench } from 'lucide-react'
import { useT } from '@/lib/i18n'

export default function SupportToolsPage() {
  const t = useT()
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
          <Wrench className="w-5 h-5 text-slate-600" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">{t('nav.supportTools')}</h1>
      </div>
      <p className="text-slate-500 text-sm">Coming soon.</p>
    </div>
  )
}
