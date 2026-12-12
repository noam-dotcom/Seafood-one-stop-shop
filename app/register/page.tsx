'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ShoppingCart, TrendingUp, Repeat, ArrowLeft, ArrowRight, CheckCircle, AlertCircle,
  Building2, Fish, Globe2, FileCheck2, Award, Shield, Lock, KeyRound, Eye, EyeOff, Loader2,
} from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { cn } from '@/lib/utils'
import AdminLoginModal from '@/components/AdminLoginModal'
import {
  SPECIES_CATALOG, PRODUCT_FORMS, BUSINESS_TYPES, ANNUAL_VOLUMES, MARKETS, MARKET_BY_ID,
  MARKET_REQUIREMENTS, CERTIFICATIONS_LIST, INCOTERMS, ORIGIN_COUNTRIES,
  emptyProfile, saveProfile, pushProfile, useProfile, isBuyer, isSeller,
  type Role, type UserProfile, type LicenseStatus,
} from '@/lib/profile'
import type { PlatformCategory } from '@/lib/data'

const COUNTRIES = [
  'Australia', 'Bangladesh', 'Brazil', 'Canada', 'Chile', 'China', 'Denmark', 'Ecuador', 'Egypt',
  'Faroe Islands', 'France', 'Germany', 'Greece', 'Iceland', 'India', 'Indonesia', 'Ireland', 'Israel',
  'Italy', 'Japan', 'Maldives', 'Mexico', 'Morocco', 'Netherlands', 'New Zealand', 'Nigeria', 'Norway',
  'Peru', 'Philippines', 'Portugal', 'Saudi Arabia', 'Singapore', 'South Africa', 'South Korea', 'Spain',
  'Sri Lanka', 'Sweden', 'Thailand', 'Turkey', 'UAE', 'United Kingdom', 'United States', 'Vietnam', 'Other',
]

const STEPS = [
  { label: 'Role',      icon: Repeat },
  { label: 'Company',   icon: Building2 },
  { label: 'Products',  icon: Fish },
  { label: 'Markets',   icon: Globe2 },
  { label: 'Licenses',  icon: FileCheck2 },
  { label: 'Standards', icon: Award },
]
// New users finish by choosing how they will log in.
const ACCOUNT_STEP = { label: 'Login', icon: KeyRound }
const USERNAME_RE = /^[a-zA-Z0-9_.]{3,30}$/

type Errors = Record<string, string>

const toggle = <T,>(list: T[], v: T) => list.includes(v) ? list.filter(x => x !== v) : [...list, v]

// ─── Small building blocks ──────────────────────────────────────────────────

function Field({ label, error, required, hint, children }: {
  label: string; error?: string; required?: boolean; hint?: string; children: React.ReactNode
}) {
  return (
    <div>
      {label && (
        <label className="block text-sm font-semibold text-slate-800 mb-1.5">
          {label}{required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      {hint && <p className="-mt-1 mb-2 text-xs text-slate-500">{hint}</p>}
      {children}
      {error && (
        <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" />{error}</p>
      )}
    </div>
  )
}

const inputCls = (err?: string) => cn(
  'w-full px-3 py-2.5 border rounded-xl text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-ocean-300 transition-colors',
  err ? 'border-red-300' : 'border-slate-200'
)

function Chip({ on, onClick, children, className }: { on: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
        on ? 'border-ocean-500 bg-ocean-50 text-ocean-800' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
        className
      )}
    >
      {on && <CheckCircle className="w-3.5 h-3.5 text-ocean-600" />}
      {children}
    </button>
  )
}

function Section({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">{title}</h2>
        {sub && <p className="text-sm text-slate-500 mt-1">{sub}</p>}
      </div>
      {children}
    </div>
  )
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function RegisterPage() {
  const existing = useProfile()
  // Kept here, not in the wizard: saving changes the profile, which remounts the wizard.
  const [finished, setFinished] = useState<{ profile: UserProfile; edited: boolean } | null>(null)
  if (finished) return <Finished p={finished.profile} edited={finished.edited} />
  // Remount the form once a saved profile loads, so edit mode starts from it.
  return <RegisterWizard key={existing ? 'edit' : 'new'} existing={existing} onDone={(profile, edited) => setFinished({ profile, edited })} />
}

function Finished({ p, edited }: { p: UserProfile; edited: boolean }) {
  const router = useRouter()
  const buyer = isBuyer(p)
  const seller = isSeller(p)
  const links = [
    ...(buyer ? [{ href: '/marketplace/buy', label: 'Listings for your species', icon: ShoppingCart }] : []),
    ...(seller ? [{ href: '/marketplace/sell', label: 'List your products', icon: TrendingUp }] : []),
    { href: '/prices', label: 'Your price board', icon: TrendingUp },
    { href: '/knowledge', label: 'Your regulations & guides', icon: FileCheck2 },
  ]
  return (
    <div className="max-w-xl mx-auto py-6">
      <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-6 sm:p-8 text-center">
        <div className="mx-auto w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mb-4">
          <CheckCircle className="w-8 h-8 text-emerald-500" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">{edited ? 'Profile updated' : 'Your SeaHub is ready'}</h1>
        <p className="mt-2 text-slate-600">
          From now on SeaHub shows only {p.species.length} species and the markets you chose. You can add a species any time from the “Your focus” bar on each page.
        </p>
        <div className="mt-6 grid gap-2 text-left">
          {links.map(l => (
            <Link key={l.href} href={l.href} className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 hover:border-ocean-300 hover:bg-ocean-50 transition-colors">
              <l.icon className="w-5 h-5 text-ocean-600" />
              <span className="flex-1 font-medium text-slate-800">{l.label}</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
          ))}
        </div>
        {seller && (
          <div className="mt-6 rounded-2xl bg-emerald-50 border border-emerald-100 p-4 text-left">
            <p className="font-semibold text-emerald-900 flex items-center gap-2"><Shield className="w-4 h-4" />Optional: get the Verified Producer badge</p>
            <p className="text-sm text-emerald-800 mt-1">Upload your documents and facility details so buyers can trust you faster.</p>
            <Link href="/register/producer" className="inline-block mt-3 text-sm font-semibold text-emerald-700 hover:underline">Start verification →</Link>
          </div>
        )}
        <button onClick={() => router.push('/')} className="mt-6 w-full rounded-xl bg-ocean-600 py-3 font-semibold text-white hover:bg-ocean-700 transition-colors">
          Go to my home page
        </button>
      </div>
    </div>
  )
}

function RegisterWizard({ existing, onDone }: { existing: UserProfile | null; onDone: (p: UserProfile, edited: boolean) => void }) {
  const editing = !!existing
  const [p, setP] = useState<UserProfile>(() => existing ?? emptyProfile())
  const [step, setStep] = useState(existing ? 1 : 0)
  const [errors, setErrors] = useState<Errors>({})
  const [agreed, setAgreed] = useState(editing)
  const [adminOpen, setAdminOpen] = useState(false)
  const { data: session } = authClient.useSession()
  // Signed-in users already have a login; everyone else creates one in the last step.
  // (Once this wizard creates the account the user is signed in: keep the step until it finishes.)
  const [creatingAccount, setCreatingAccount] = useState(false)
  const needsAccount = !editing && (!session || creatingAccount)
  const steps = needsAccount ? [...STEPS, ACCOUNT_STEP] : STEPS
  const last = steps.length - 1
  const [login, setLogin] = useState({ username: '', password: '', confirm: '' })
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const setLoginField = (k: keyof typeof login, v: string) => {
    setLogin(l => ({ ...l, [k]: v }))
    setErrors(e => { const n = { ...e }; delete n[k]; delete n.submit; return n })
  }

  const buyer = isBuyer(p)
  const seller = isSeller(p)
  const set = <K extends keyof UserProfile>(k: K, v: UserProfile[K]) => {
    setP(prev => ({ ...prev, [k]: v }))
    setErrors(e => { const n = { ...e }; delete n[k as string]; return n })
  }

  const businessTypes = p.role === 'both'
    ? [...new Set([...BUSINESS_TYPES.buyer, ...BUSINESS_TYPES.seller])]
    : BUSINESS_TYPES[p.role]

  const requirementRows = p.markets.flatMap(m => {
    const req = MARKET_REQUIREMENTS[m]
    if (!req) return []
    const items = [...(buyer ? req.buyer : []), ...(seller ? req.seller : [])]
    return [...new Set(items)].map(item => ({ market: m, item, key: `${m}::${item}` }))
  })

  const validate = (s: number): Errors => {
    const e: Errors = {}
    if (s === 1) {
      if (!p.businessType) e.businessType = 'Choose what best describes your business'
      if (!p.companyName.trim()) e.companyName = 'Required'
      if (!p.contactName.trim()) e.contactName = 'Required'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) e.email = 'Enter a valid email'
      if (!p.phone.trim()) e.phone = 'Required'
      if (!p.country) e.country = 'Required'
      if (!p.city.trim()) e.city = 'Required'
    }
    if (s === 2) {
      if (p.species.length === 0) e.species = 'Pick at least one species'
      else if (p.species.some(x => !x.annualVolume)) e.species = 'Set a yearly volume for each species'
      if (p.forms.length === 0) e.forms = 'Pick at least one product form'
    }
    if (s === 3) {
      if (p.markets.length === 0) e.markets = buyer && !seller ? 'Pick where you import into' : 'Pick at least one market'
    }
    if (s === 4) {
      if (!p.licenses.trade) e.trade = 'Required'
    }
    if (s === last && !editing) {
      if (!agreed) e.agreed = 'Please accept the Terms and Privacy Policy'
    }
    if (s === 6 && needsAccount) {
      if (!USERNAME_RE.test(login.username.trim())) e.username = '3–30 characters: letters, numbers, dot or underscore'
      if (login.password.length < 8) e.password = 'At least 8 characters'
      else if (login.password.length > 128) e.password = 'At most 128 characters'
      if (login.confirm !== login.password) e.confirm = 'Passwords do not match'
    }
    return e
  }

  const next = async () => {
    if (busy) return
    const e = validate(step)
    setErrors(e)
    if (Object.keys(e).length) return
    if (step < last) { setStep(step + 1); window.scrollTo({ top: 0 }); return }

    const saved = { ...p, extraSpecies: p.extraSpecies.filter(id => !p.species.some(s => s.id === id)) }
    if (needsAccount) {
      setBusy(true)
      setCreatingAccount(true)
      const { error } = await authClient.signUp.email({
        email: p.email.trim(),
        password: login.password,
        name: p.contactName.trim(),
        username: login.username.trim(),
      })
      if (error) {
        setBusy(false)
        setCreatingAccount(false)
        const code = error.code ?? ''
        if (code.includes('USERNAME')) setErrors({ username: error.message ?? 'Username is not available' })
        else if (code.includes('USER_ALREADY_EXISTS') || code.includes('EMAIL')) setErrors({ submit: `An account with ${p.email.trim()} already exists. Log in instead, or go back and use another work email.` })
        else if (code.includes('PASSWORD')) setErrors({ password: error.message ?? 'Choose a different password' })
        else setErrors({ submit: error.message || 'Could not create your account. Please try again.' })
        return
      }
      // Now signed in. If this upload fails, AccountSync retries from the device copy.
      await pushProfile(saved).catch(err => console.error(err))
      saveProfile(saved, { local: true })
      setBusy(false)
    } else {
      saveProfile(saved)
    }
    onDone(saved, editing)
    window.scrollTo({ top: 0 })
  }
  const back = () => { setErrors({}); setStep(s => Math.max(0, s - 1)); window.scrollTo({ top: 0 }) }

  const toggleSpecies = (id: string) => {
    set('species', p.species.some(s => s.id === id) ? p.species.filter(s => s.id !== id) : [...p.species, { id, annualVolume: '' }])
  }
  const setVolume = (id: string, annualVolume: string) => {
    set('species', p.species.map(s => s.id === id ? { ...s, annualVolume } : s))
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header + progress */}
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-slate-900">{editing ? 'Edit your profile' : 'Create your SeaHub profile'}</h1>
        <p className="text-sm text-slate-500 mt-1">
          {editing ? 'Changes apply to every page right away.' : 'A few questions about your business, so we show you only what matters.'}
        </p>
      </div>
      {step > 0 && (
        <div className="mb-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Step {step} of {last} · {steps[step].label}</span>
            <span>{Math.round((step / (last)) * 100)}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
            <div className="h-full bg-ocean-600 transition-all" style={{ width: `${(step / (last)) * 100}%` }} />
          </div>
        </div>
      )}

      <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-5 sm:p-8">
        {/* ── 0. Role ── */}
        {step === 0 && (
          <Section title="How do you use SeaHub?" sub="This decides which tools and pages you see.">
            <div className="grid gap-3">
              {([
                { v: 'buyer',  icon: ShoppingCart, title: 'I buy seafood',          sub: 'Importers, distributors, retail, food service, processors' },
                { v: 'seller', icon: TrendingUp,   title: 'I sell seafood',         sub: 'Farms, fishing companies, processors, exporters' },
                { v: 'both',   icon: Repeat,       title: 'I buy and sell',         sub: 'Traders, brokers, processors who also source' },
              ] as { v: Role; icon: typeof ShoppingCart; title: string; sub: string }[]).map(o => (
                <button
                  key={o.v}
                  type="button"
                  onClick={() => { set('role', o.v); set('businessType', '') }}
                  className={cn(
                    'flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition-colors',
                    p.role === o.v ? 'border-ocean-500 bg-ocean-50' : 'border-slate-200 hover:border-slate-300'
                  )}
                >
                  <div className={cn('w-12 h-12 shrink-0 rounded-xl flex items-center justify-center', p.role === o.v ? 'bg-ocean-600 text-white' : 'bg-slate-100 text-slate-600')}>
                    <o.icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-slate-900">{o.title}</p>
                    <p className="text-sm text-slate-500">{o.sub}</p>
                  </div>
                  {p.role === o.v && <CheckCircle className="w-5 h-5 text-ocean-600 shrink-0" />}
                </button>
              ))}
            </div>
          </Section>
        )}

        {/* ── 1. Company ── */}
        {step === 1 && (
          <Section title="Your company" sub="Who you are and where you operate.">
            <Field label="What best describes your business?" required error={errors.businessType}>
              <div className="flex flex-wrap gap-2">
                {businessTypes.map(t => (
                  <Chip key={t} on={p.businessType === t} onClick={() => set('businessType', t)}>{t}</Chip>
                ))}
              </div>
            </Field>
            <Field label="Company name" required error={errors.companyName}>
              <input value={p.companyName} onChange={e => set('companyName', e.target.value)} className={inputCls(errors.companyName)} placeholder="Acme Seafood Ltd." autoComplete="organization" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Your name" required error={errors.contactName}>
                <input value={p.contactName} onChange={e => set('contactName', e.target.value)} className={inputCls(errors.contactName)} autoComplete="name" />
              </Field>
              <Field label="Phone / WhatsApp" required error={errors.phone}>
                <input type="tel" value={p.phone} onChange={e => set('phone', e.target.value)} className={inputCls(errors.phone)} placeholder="+1 212 555 0100" autoComplete="tel" />
              </Field>
            </div>
            <Field label="Work email" required error={errors.email}>
              <input type="email" value={p.email} onChange={e => set('email', e.target.value)} className={inputCls(errors.email)} placeholder="you@company.com" autoComplete="email" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Country" required error={errors.country}>
                <select value={p.country} onChange={e => set('country', e.target.value)} className={inputCls(errors.country)}>
                  <option value="">Select country…</option>
                  {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="City / port" required error={errors.city}>
                <input value={p.city} onChange={e => set('city', e.target.value)} className={inputCls(errors.city)} placeholder="e.g. Rotterdam" autoComplete="address-level2" />
              </Field>
            </div>
            <Field label="Website" hint="Optional">
              <input value={p.website} onChange={e => set('website', e.target.value)} className={inputCls()} placeholder="www.company.com" autoComplete="url" />
            </Field>
          </Section>
        )}

        {/* ── 2. Products ── */}
        {step === 2 && (
          <Section
            title={seller && !buyer ? 'What do you sell?' : buyer && !seller ? 'What do you buy?' : 'What do you trade?'}
            sub="SeaHub will show prices, listings, news and guides for these species only. You can add more later."
          >
            <Field label="Species" required error={errors.species}>
              <div className="space-y-3">
                {[...new Set(SPECIES_CATALOG.map(s => s.group))].map(g => (
                  <div key={g}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1.5">{g}</p>
                    <div className="flex flex-wrap gap-2">
                      {SPECIES_CATALOG.filter(s => s.group === g).map(s => (
                        <Chip key={s.id} on={p.species.some(x => x.id === s.id)} onClick={() => toggleSpecies(s.id)}>
                          <span aria-hidden>{s.icon}</span>{s.label}
                        </Chip>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Field>

            {p.species.length > 0 && (
              <Field label={`Yearly volume you ${seller && !buyer ? 'sell' : buyer && !seller ? 'buy' : 'trade'}`} required hint="Per species, in metric tons.">
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {p.species.map(s => {
                    const def = SPECIES_CATALOG.find(d => d.id === s.id)
                    return (
                      <div key={s.id} className="flex flex-col sm:flex-row sm:items-center gap-2 px-3 py-2.5">
                        <span className="flex-1 text-sm font-medium text-slate-800">{def?.icon} {def?.label}</span>
                        <select value={s.annualVolume} onChange={e => setVolume(s.id, e.target.value)} className={cn(inputCls(!s.annualVolume && errors.species ? 'x' : undefined), 'sm:w-48')}>
                          <option value="">Select volume…</option>
                          {ANNUAL_VOLUMES.map(v => <option key={v} value={v}>{v} / year</option>)}
                        </select>
                      </div>
                    )
                  })}
                </div>
              </Field>
            )}

            <Field label="Product forms" required error={errors.forms}>
              <div className="grid gap-2 sm:grid-cols-2">
                {PRODUCT_FORMS.map(f => {
                  const on = p.forms.includes(f.id)
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => set('forms', toggle<PlatformCategory>(p.forms, f.id))}
                      aria-pressed={on}
                      className={cn('flex items-start gap-3 rounded-xl border-2 p-3 text-left transition-colors', on ? 'border-ocean-500 bg-ocean-50' : 'border-slate-200 hover:border-slate-300')}
                    >
                      <span className="text-xl" aria-hidden>{f.icon}</span>
                      <span className="flex-1">
                        <span className="block text-sm font-semibold text-slate-900">{f.label}</span>
                        <span className="block text-xs text-slate-500">{f.hint}</span>
                      </span>
                      {on && <CheckCircle className="w-4 h-4 text-ocean-600 shrink-0" />}
                    </button>
                  )
                })}
              </div>
            </Field>
          </Section>
        )}

        {/* ── 3. Markets ── */}
        {step === 3 && (
          <Section title="Your markets" sub="Used to show you the right regulations, news and trade routes.">
            <Field
              label={buyer && !seller ? 'Where do you import into?' : seller && !buyer ? 'Which markets do you export to?' : 'Which markets do you import into or export to?'}
              required
              error={errors.markets}
            >
              <div className="flex flex-wrap gap-2">
                {MARKETS.map(m => (
                  <Chip key={m.id} on={p.markets.includes(m.id)} onClick={() => set('markets', toggle(p.markets, m.id))}>
                    <span aria-hidden>{m.flag}</span>{m.label}
                  </Chip>
                ))}
              </div>
            </Field>
            {buyer && (
              <Field label="Preferred origins" hint="Optional: countries you like to source from.">
                <div className="flex flex-wrap gap-2">
                  {ORIGIN_COUNTRIES.map(c => (
                    <Chip key={c} on={p.origins.includes(c)} onClick={() => set('origins', toggle(p.origins, c))}>{c}</Chip>
                  ))}
                </div>
              </Field>
            )}
            <Field label="Incoterms you work with" hint="Optional.">
              <div className="flex flex-wrap gap-2">
                {INCOTERMS.map(t => (
                  <Chip key={t} on={p.incoterms.includes(t)} onClick={() => set('incoterms', toggle(p.incoterms, t))}>{t}</Chip>
                ))}
              </div>
            </Field>
          </Section>
        )}

        {/* ── 4. Licenses & regulations ── */}
        {step === 4 && (
          <Section title="Licenses & regulations" sub="Only the registrations that apply to your markets.">
            <Field
              label={buyer && !seller ? 'Do you hold a seafood import license?' : seller && !buyer ? 'Do you hold a seafood export license?' : 'Do you hold seafood import / export licenses?'}
              required
              error={errors.trade}
            >
              <div className="flex flex-wrap gap-2">
                {([['yes', 'Yes'], ['in-progress', 'In progress'], ['no', 'Not yet']] as [LicenseStatus, string][]).map(([v, l]) => (
                  <Chip key={v} on={p.licenses.trade === v} onClick={() => { set('licenses', { ...p.licenses, trade: v }); setErrors(e => { const n = { ...e }; delete n.trade; return n }) }}>{l}</Chip>
                ))}
              </div>
            </Field>
            {p.licenses.trade === 'yes' && (
              <Field label="License number" hint="Optional: speeds up verification.">
                <input value={p.licenses.tradeNumber} onChange={e => set('licenses', { ...p.licenses, tradeNumber: e.target.value })} className={inputCls()} />
              </Field>
            )}

            {requirementRows.length > 0 && (
              <Field label="What do you already have?" hint="Tick the ones in place. We'll flag the rest and show you how to get them.">
                <div className="space-y-4">
                  {p.markets.filter(m => requirementRows.some(r => r.market === m)).map(m => (
                    <div key={m} className="rounded-xl border border-slate-200 p-3">
                      <p className="text-sm font-semibold text-slate-900 mb-2">{MARKET_BY_ID[m]?.flag} {MARKET_BY_ID[m]?.label}</p>
                      <div className="space-y-2">
                        {requirementRows.filter(r => r.market === m).map(r => {
                          const on = !!p.licenses.requirements[r.key]
                          return (
                            <label key={r.key} className="flex items-start gap-3 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={on}
                                onChange={() => set('licenses', { ...p.licenses, requirements: { ...p.licenses.requirements, [r.key]: !on } })}
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-ocean-600 focus:ring-ocean-300"
                              />
                              <span className="text-sm text-slate-700">{r.item}</span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </Field>
            )}
          </Section>
        )}

        {/* ── 5. Certifications & finish ── */}
        {step === 5 && (
          <Section
            title="Certifications"
            sub={seller && !buyer ? 'Certifications you hold. Buyers who require them will find you first.' : buyer && !seller ? 'Certifications you require from suppliers. We highlight suppliers who have them.' : 'Certifications you hold or require from suppliers.'}
          >
            <div className="flex flex-wrap gap-2">
              {CERTIFICATIONS_LIST.map(c => (
                <Chip key={c} on={p.certifications.includes(c)} onClick={() => set('certifications', toggle<string>(p.certifications, c))}>{c}</Chip>
              ))}
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-sm">
              <p className="font-semibold text-slate-900 mb-2">What you&apos;ll see on SeaHub</p>
              <ul className="space-y-1 text-slate-600">
                <li>• {p.species.map(s => SPECIES_CATALOG.find(d => d.id === s.id)?.label).join(', ')}</li>
                <li>• {p.forms.map(f => PRODUCT_FORMS.find(x => x.id === f)?.label).join(', ')}</li>
                <li>• Rules for {p.markets.map(m => MARKET_BY_ID[m]?.label).join(', ')}</li>
                <li>• {buyer && seller ? 'Buying and selling tools' : buyer ? 'Buying tools (selling hidden)' : 'Selling tools (buying hidden)'}</li>
              </ul>
            </div>

          </Section>
        )}

        {/* ── 6. Login (new users only) ── */}
        {step === 6 && needsAccount && (
          <Section title="Choose your login" sub="Use these to log in to your own SeaHub on any device.">
            <Field label="Username" required hint="3–30 characters: letters, numbers, dot or underscore." error={errors.username}>
              <input value={login.username} onChange={e => setLoginField('username', e.target.value)} autoComplete="username"
                autoCapitalize="none" spellCheck={false} placeholder="e.g. dana.cohen" className={inputCls(errors.username)} />
            </Field>
            <Field label="Password" required hint="At least 8 characters." error={errors.password}>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={login.password} onChange={e => setLoginField('password', e.target.value)}
                  autoComplete="new-password" className={cn(inputCls(errors.password), 'pr-11')} />
                <button type="button" onClick={() => setShowPw(v => !v)} aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-slate-600">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </Field>
            <Field label="Confirm password" required error={errors.confirm}>
              <input type={showPw ? 'text' : 'password'} value={login.confirm} onChange={e => setLoginField('confirm', e.target.value)}
                autoComplete="new-password" className={inputCls(errors.confirm)} />
            </Field>
            <p className="text-xs text-slate-500">Your login email is {p.email || 'the work email from step 2'}.</p>
          </Section>
        )}

        {step === last && (
          <div className="mt-6 space-y-3">
            {!editing && (
              <Field label="" error={errors.agreed}>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" checked={agreed} onChange={() => { setAgreed(a => !a); setErrors(e => { const n = { ...e }; delete n.agreed; return n }) }} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-ocean-600 focus:ring-ocean-300" />
                  <span className="text-sm text-slate-700">I accept SeaHub&apos;s Terms &amp; Conditions and Privacy Policy.</span>
                </label>
              </Field>
            )}
            {errors.submit && (
              <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{errors.submit}{' '}{errors.submit.includes('already exists') && <Link href="/login" className="font-semibold underline">Log in</Link>}</span>
              </p>
            )}
          </div>
        )}

        {/* Nav buttons */}
        <div className="mt-8 flex items-center gap-3">
          {step > 0 ? (
            <button
              type="button"
              onClick={back}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" />Back
            </button>
          ) : null}
          <button type="button" onClick={next} disabled={busy} className="flex-1 disabled:opacity-60 flex items-center justify-center gap-1.5 rounded-xl bg-ocean-600 px-5 py-3 text-sm font-semibold text-white hover:bg-ocean-700 transition-colors">
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {step === last ? (editing ? 'Save changes' : needsAccount ? 'Create my account' : 'Create my profile') : 'Continue'}
            {step < last && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {step === 0 && !editing && (
        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account? <Link href="/login" className="font-semibold text-ocean-700 hover:underline">Log in</Link>
        </p>
      )}
      {step === 0 && (
        <p className="mt-6 text-center text-xs text-slate-400">
          Platform staff?{' '}
          <button onClick={() => setAdminOpen(true)} className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-slate-700">
            <Lock className="w-3 h-3" />Admin sign-in
          </button>
        </p>
      )}
      {adminOpen && <AdminLoginModal onClose={() => setAdminOpen(false)} />}
    </div>
  )
}
