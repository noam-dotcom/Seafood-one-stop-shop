'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plus, X, Sparkles, SlidersHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  SPECIES_CATALOG, SPECIES_BY_ID, useProfile, focusSpeciesIds,
  addFocusSpecies, removeFocusSpecies,
} from '@/lib/profile'

/**
 * Sits at the top of each content page. Guests are invited to register;
 * registered users see the species the page is filtered to, and can add or
 * remove species on the spot.
 */
export function MyFocusBar({ className, note }: { className?: string; note?: string }) {
  const profile = useProfile()
  const [picking, setPicking] = useState(false)

  if (!profile) {
    return (
      <div className={cn('flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-ocean-100 bg-ocean-50/70 px-4 py-3', className)}>
        <Sparkles className="hidden sm:block w-5 h-5 text-ocean-600 shrink-0" />
        <p className="text-sm text-slate-700 flex-1">
          <span className="font-semibold text-slate-900">You&apos;re seeing everything.</span>{' '}
          Register with your species, markets and licenses, and SeaHub will show only what matters to your business.
        </p>
        <Link href="/register" className="self-start sm:self-auto shrink-0 rounded-xl bg-ocean-600 px-4 py-2 text-sm font-semibold text-white hover:bg-ocean-700 transition-colors">
          Personalize SeaHub
        </Link>
      </div>
    )
  }

  const ids = focusSpeciesIds(profile)
  const available = SPECIES_CATALOG.filter(s => !ids.includes(s.id))
  const groups = [...new Set(available.map(s => s.group))]

  return (
    <div className={cn('rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 mr-1">Your focus</span>
        {ids.length === 0 && <span className="text-sm text-slate-500">No species yet: add one to see listings.</span>}
        {ids.map(id => {
          const s = SPECIES_BY_ID[id]
          if (!s) return null
          return (
            <span key={id} className="inline-flex items-center gap-1 rounded-full border border-ocean-200 bg-ocean-50 pl-2.5 pr-1 py-1 text-xs font-semibold text-ocean-800">
              <span aria-hidden>{s.icon}</span>{s.label}
              <button
                onClick={() => removeFocusSpecies(id)}
                aria-label={`Remove ${s.label} from your focus`}
                className="ml-0.5 rounded-full p-0.5 text-ocean-500 hover:bg-ocean-100 hover:text-ocean-800"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )
        })}
        <button
          onClick={() => setPicking(v => !v)}
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors',
            picking ? 'border-slate-300 bg-slate-100 text-slate-700' : 'border-dashed border-slate-300 text-slate-600 hover:border-ocean-400 hover:text-ocean-700'
          )}
        >
          <Plus className="w-3 h-3" />{picking ? 'Done' : 'Add species'}
        </button>
        <Link href="/register" className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-ocean-700">
          <SlidersHorizontal className="w-3.5 h-3.5" />Edit profile
        </Link>
      </div>
      {note && <p className="mt-2 text-xs text-slate-500">{note}</p>}
      {picking && (
        <div className="mt-3 border-t border-slate-100 pt-3 space-y-2.5">
          {available.length === 0 && <p className="text-xs text-slate-500">You already follow every species.</p>}
          {groups.map(g => (
            <div key={g}>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1.5">{g}</p>
              <div className="flex flex-wrap gap-1.5">
                {available.filter(s => s.group === g).map(s => (
                  <button
                    key={s.id}
                    onClick={() => addFocusSpecies(s.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-ocean-400 hover:bg-ocean-50 hover:text-ocean-800 transition-colors"
                  >
                    <span aria-hidden>{s.icon}</span>{s.label}<Plus className="w-3 h-3 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Shown in place of a list when the user's focus leaves nothing to show. */
export function FocusEmpty({ what = 'items' }: { what?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
      <p className="text-sm font-semibold text-slate-800">No {what} for your species right now</p>
      <p className="mt-1 text-sm text-slate-500">Add another species above to widen what you see.</p>
    </div>
  )
}
