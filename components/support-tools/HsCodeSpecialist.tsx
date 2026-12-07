'use client'

import { useEffect, useRef, useState } from 'react'
import { Camera, RotateCcw, X, Copy, Check, Info, Sparkles, Loader2, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Note } from './shared'
import {
  questions, classify, answersFromSuggestion, HEADINGS, type Answers, type Question, type PhotoSuggestion,
} from '@/lib/hs-classification'

type Analysis =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; s: PhotoSuggestion; filled: number }
  | { status: 'error'; message: string }

/** Shrinks the photo to at most 1600 px on the long side as JPEG: faster upload, fewer AI tokens. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    bmp.close()
    const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', 0.85))
    return blob ?? file
  } catch {
    return file // the browser cannot decode it; let the server decide
  }
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function HsCodeSpecialist() {
  const [answers, setAnswers] = useState<Answers>({})
  const [photo, setPhoto] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [analysis, setAnalysis] = useState<Analysis>({ status: 'idle' })
  const [fromPhoto, setFromPhoto] = useState<string[]>([])
  const request = useRef<AbortController | null>(null)

  useEffect(() => () => request.current?.abort(), [])

  const analyse = async (file: File) => {
    request.current?.abort()
    const ctrl = new AbortController()
    request.current = ctrl
    setAnalysis({ status: 'loading' })
    setAnswers({})
    setFromPhoto([])
    try {
      const body = new FormData()
      const img = await shrink(file)
      body.append('image', img, 'photo.jpg')
      const res = await fetch('/api/hs-code/analyze', { method: 'POST', body, signal: ctrl.signal })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'The photo could not be analysed. Please answer the questions instead.')
      const s = data as PhotoSuggestion
      const filled = answersFromSuggestion(s)
      setAnswers(filled)
      setFromPhoto(Object.keys(filled))
      setAnalysis({ status: 'done', s, filled: Object.keys(filled).length })
    } catch (err) {
      if (ctrl.signal.aborted) return
      setAnalysis({ status: 'error', message: err instanceof Error ? err.message : 'The photo could not be analysed.' })
    }
  }

  const removePhoto = () => {
    request.current?.abort()
    setPhoto(null)
    setAnalysis({ status: 'idle' })
    setFromPhoto([])
  }

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo) }, [photo])

  const qs = questions(answers)
  const result = classify(answers)

  const answer = (q: Question, val: string) => {
    // Changing an answer clears the answers that came after it.
    const idx = qs.findIndex(x => x.id === q.id)
    const kept: Answers = {}
    for (const x of qs.slice(0, idx)) kept[x.id] = answers[x.id]
    setAnswers({ ...kept, [q.id]: val })
    setFromPhoto(ids => ids.filter(id => id in kept))
  }

  const label = (q: Question) => q.options.find(o => o.val === answers[q.id])?.label

  const summary = result
    ? `HS ${result.code} — ${result.title}\nHeading ${result.code.slice(0, 2)}.${result.code.slice(2, 4)}: ${HEADINGS[result.code.slice(0, 4)]}\n` +
      qs.map(q => `${q.title} ${label(q)}`).join('\n')
    : ''

  return (
    <div className="grid lg:grid-cols-[1fr_380px] gap-6">
      <div className="space-y-4">
        {/* Photo */}
        <div className="rounded-2xl border border-dashed border-slate-300 p-4 flex items-center gap-4">
          {photo ? (
            <div className="relative shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element -- local preview of an uploaded file */}
              <img src={photo} alt="Product photo" className="w-24 h-24 object-cover rounded-xl" />
              <button type="button" aria-label="Remove photo" onClick={removePhoto}
                className="absolute -top-2 -right-2 p-1 rounded-full bg-white border border-slate-200 shadow-sm"><X className="w-3 h-3" /></button>
            </div>
          ) : (
            <div className="w-24 h-24 shrink-0 rounded-xl bg-slate-100 flex items-center justify-center"><Camera className="w-7 h-7 text-slate-400" /></div>
          )}
          <div className="min-w-0">
            <p className="font-semibold text-slate-800 text-sm">Product photo</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload a photo of the product or its label. AI reads it and fills in the questions it can; you check them
              and answer the rest. A clear label with the species name and “frozen” or “cooked” helps most.
            </p>
            <label className="inline-block mt-2 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer hover:bg-slate-700">
              {photo ? 'Change photo' : 'Upload photo'}
              <input type="file" accept="image/*" className="sr-only" disabled={analysis.status === 'loading'}
                onChange={e => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (!f) return
                  setPhoto(URL.createObjectURL(f))
                  analyse(f)
                }} />
            </label>
          </div>
        </div>

        {analysis.status === 'loading' && (
          <div className="rounded-2xl bg-ocean-50 border border-ocean-100 p-4 flex items-center gap-3 text-sm text-ocean-800">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />Reading the photo… this takes a few seconds.
          </div>
        )}
        {analysis.status === 'error' && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex gap-3 text-sm text-amber-900">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />{analysis.message}
          </div>
        )}
        {analysis.status === 'done' && (
          <div className="rounded-2xl bg-violet-50 border border-violet-100 p-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold text-violet-900 flex items-center gap-1.5"><Sparkles className="w-4 h-4" />What the photo shows</p>
              {analysis.s.isSeafood && (
                <span className={cn('text-[11px] font-semibold px-2 py-0.5 rounded-full',
                  analysis.s.confidence === 'high' ? 'bg-emerald-100 text-emerald-800'
                    : analysis.s.confidence === 'medium' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800')}>
                  {analysis.s.confidence} confidence
                </span>
              )}
            </div>
            <p className="text-slate-700 mt-1.5">{analysis.s.description}</p>
            {analysis.s.visibleText && <p className="text-xs text-slate-500 mt-1.5">Label text: “{analysis.s.visibleText}”</p>}
            {analysis.s.reasoning && <p className="text-xs text-slate-500 mt-1">{analysis.s.reasoning}</p>}
            <p className="text-xs font-medium text-violet-900 mt-2.5">
              {!analysis.s.isSeafood
                ? 'This does not look like a seafood product. Answer the questions below, or try another photo.'
                : analysis.filled === 0
                  ? 'The photo was not clear enough to fill in any answers. Please answer the questions below.'
                  : `${analysis.filled} answer${analysis.filled > 1 ? 's' : ''} filled in from the photo (marked below). Check ${analysis.filled > 1 ? 'them' : 'it'} and answer the rest.`}
            </p>
          </div>
        )}

        {/* Questions */}
        {qs.map((q, i) => {
          const done = !!answers[q.id]
          const current = !done && qs.slice(0, i).every(x => answers[x.id])
          return (
            <div key={q.id} className={cn('rounded-2xl border p-4', current ? 'border-ocean-300 bg-ocean-50/30' : 'border-slate-200')}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-slate-800">
                  <span className="text-slate-400 mr-1.5">{i + 1}.</span>{q.title}
                </p>
                {done && (
                  <button type="button" onClick={() => answer(q, '')} className="text-xs text-ocean-600 hover:underline shrink-0">Change</button>
                )}
              </div>
              {done ? (
                <p className="text-sm text-slate-600 mt-1 flex items-center gap-2 flex-wrap">
                  {label(q)}
                  {fromPhoto.includes(q.id) && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-violet-100 text-violet-800">
                      <Sparkles className="w-3 h-3" />From photo, please check
                    </span>
                  )}
                </p>
              ) : (
                <>
                  {q.help && <p className="text-xs text-slate-500 mt-1">{q.help}</p>}
                  <div className={cn('grid gap-2 mt-3', q.options.length > 6 ? 'sm:grid-cols-2 xl:grid-cols-3' : 'sm:grid-cols-2')}>
                    {q.options.map(o => (
                      <button key={o.val} type="button" onClick={() => answer(q, o.val)}
                        className="text-left px-3 py-2 rounded-xl border border-slate-200 bg-white hover:border-ocean-300 hover:bg-ocean-50/50">
                        <span className="block text-sm font-medium text-slate-800">{o.label}</span>
                        {o.hint && <span className="block text-[11px] text-slate-500 mt-0.5">{o.hint}</span>}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )
        })}
      </div>

      {/* Result */}
      <div className="lg:sticky lg:top-24 h-fit space-y-3">
        <div className="rounded-2xl bg-slate-900 text-white p-5">
          <p className="text-xs uppercase tracking-wider text-slate-400">HS code</p>
          {result ? (
            <>
              <p className="text-4xl font-bold font-mono mt-1">{result.code}</p>
              <p className="text-sm text-slate-200 mt-2">{result.title}</p>
              <p className="text-xs text-slate-400 mt-3">
                Heading {result.code.slice(0, 2)}.{result.code.slice(2, 4)}: {HEADINGS[result.code.slice(0, 4)]}
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-300 mt-2">Answer the questions to get the code. Most products need 3 or 4 answers.</p>
          )}
        </div>

        {result && (
          <>
            <div className="rounded-2xl border border-slate-200 p-4">
              <p className="text-sm font-semibold text-slate-800 mb-2">Why this code</p>
              <ul className="space-y-1.5 text-sm text-slate-600 list-disc pl-4">
                {result.why.map(w => <li key={w}>{w}</li>)}
              </ul>
              {result.note && (
                <p className="mt-3 text-xs text-amber-800 bg-amber-50 rounded-lg p-2.5 flex gap-1.5"><Info className="w-4 h-4 shrink-0" />{result.note}</p>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button"
                onClick={() => navigator.clipboard?.writeText(summary).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50">
                {copied ? <><Check className="w-4 h-4 text-emerald-600" />Copied</> : <><Copy className="w-4 h-4" />Copy result</>}
              </button>
              <button type="button" onClick={() => { setAnswers({}); setFromPhoto([]) }}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50">
                <RotateCcw className="w-4 h-4" />Start over
              </button>
            </div>
          </>
        )}

        <Note>
          The first 6 digits are the same in every country that uses the Harmonized System. Your import country adds 2–4
          more digits that set the duty rate (Israel, the EU and the US use 8–10 digits). Confirm the full code and duty
          with a licensed customs broker before you declare.
        </Note>
      </div>
    </div>
  )
}
