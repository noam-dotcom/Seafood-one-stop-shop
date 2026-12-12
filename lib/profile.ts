'use client'
// ─── USER PROFILE — who the user is, and what the app should show them ──────
// Each account's profile is stored on the server (/api/profile, Postgres) and
// cached on the device (localStorage) so pages can read it instantly. Signing in
// loads it, signing out clears it (components/AccountSync.tsx). Every
// page reads it through useProfile() and keeps only content that matches the
// user's species (from registration, plus any they add later) and product forms.

import { useMemo, useSyncExternalStore } from 'react'
import type { PlatformCategory } from './data'

// ─── Catalog ────────────────────────────────────────────────────────────────

export interface SpeciesDef {
  id: string
  label: string
  icon: string
  group: 'Finfish' | 'Tuna' | 'Crustaceans' | 'Molluscs & cephalopods' | 'Roe & specialties'
  /** Names that identify this species inside product, news and recipe text (whole-word match). */
  aliases: string[]
}

export const SPECIES_CATALOG: SpeciesDef[] = [
  { id: 'salmon',    label: 'Salmon',               icon: '🐟', group: 'Finfish', aliases: ['Salmon', 'Gravlax'] },
  { id: 'tilapia',   label: 'Tilapia',              icon: '🐟', group: 'Finfish', aliases: ['Tilapia'] },
  { id: 'hamachi',   label: 'Yellowtail / Hamachi', icon: '🐡', group: 'Finfish', aliases: ['Hamachi', 'Yellowtail', 'Kingfish'] },
  { id: 'cod',       label: 'Cod',                  icon: '🐟', group: 'Finfish', aliases: ['Cod', 'Bacalhau', 'Bacalao'] },
  { id: 'halibut',   label: 'Halibut',              icon: '🐟', group: 'Finfish', aliases: ['Halibut'] },
  { id: 'seabass',   label: 'Sea Bass',             icon: '🐟', group: 'Finfish', aliases: ['Sea Bass', 'Seabass', 'Branzino', 'Barramundi'] },
  { id: 'seabream',  label: 'Sea Bream',            icon: '🐡', group: 'Finfish', aliases: ['Sea Bream', 'Seabream', 'Dorade'] },
  { id: 'grouper',   label: 'Grouper',              icon: '🐟', group: 'Finfish', aliases: ['Grouper'] },
  { id: 'snapper',   label: 'Snapper',              icon: '🐠', group: 'Finfish', aliases: ['Snapper'] },
  { id: 'mahi',      label: 'Mahi-Mahi',            icon: '🐠', group: 'Finfish', aliases: ['Mahi-Mahi', 'Mahi Mahi', 'Mahi', 'Dorado'] },
  { id: 'swordfish', label: 'Swordfish',            icon: '🐟', group: 'Finfish', aliases: ['Swordfish'] },
  { id: 'mackerel',  label: 'Mackerel',             icon: '🐟', group: 'Finfish', aliases: ['Mackerel'] },
  { id: 'pangasius', label: 'Pangasius',            icon: '🐟', group: 'Finfish', aliases: ['Pangasius', 'Basa'] },
  { id: 'pollock',   label: 'Pollock',              icon: '🐟', group: 'Finfish', aliases: ['Pollock', 'Pollack'] },
  { id: 'yellowfin', label: 'Yellowfin Tuna',       icon: '🐠', group: 'Tuna', aliases: ['Yellowfin', 'Yellowfin T.', 'YFT', 'Ahi'] },
  { id: 'bluefin',   label: 'Bluefin Tuna',         icon: '🐠', group: 'Tuna', aliases: ['Bluefin'] },
  { id: 'shrimp',    label: 'Shrimp & Prawns',      icon: '🦐', group: 'Crustaceans', aliases: ['Shrimp', 'Prawn', 'Prawns', 'Vannamei', 'Black Tiger'] },
  { id: 'lobster',   label: 'Lobster',              icon: '🦞', group: 'Crustaceans', aliases: ['Lobster', 'Langoustine'] },
  { id: 'crab',      label: 'Crab',                 icon: '🦀', group: 'Crustaceans', aliases: ['Crab'] },
  { id: 'octopus',   label: 'Octopus',              icon: '🐙', group: 'Molluscs & cephalopods', aliases: ['Octopus'] },
  { id: 'squid',     label: 'Squid',                icon: '🦑', group: 'Molluscs & cephalopods', aliases: ['Squid', 'Calamari'] },
  { id: 'bivalves',  label: 'Oysters, Mussels & Scallops', icon: '🦪', group: 'Molluscs & cephalopods', aliases: ['Oyster', 'Oysters', 'Mussel', 'Mussels', 'Scallop', 'Scallops', 'Clam', 'Clams'] },
  { id: 'caviar',    label: 'Caviar',               icon: '🫧', group: 'Roe & specialties', aliases: ['Caviar', 'Sturgeon'] },
  { id: 'bottarga',  label: 'Bottarga & Roe',       icon: '🟠', group: 'Roe & specialties', aliases: ['Bottarga', 'Roe'] },
  { id: 'mixed',     label: 'Seafood Mix',          icon: '🍤', group: 'Roe & specialties', aliases: ['Seafood Mix', 'Mixed Seafood', 'Seafood Salad'] },
]

/** Species names that are too generic to belong to one species: they match every species whose label contains them. */
const GENERIC_NAMES: Record<string, string[]> = {
  tuna: ['yellowfin', 'bluefin'],
}

export const SPECIES_BY_ID: Record<string, SpeciesDef> = Object.fromEntries(SPECIES_CATALOG.map(s => [s.id, s]))

export const PRODUCT_FORMS: { id: PlatformCategory; label: string; hint: string; icon: string }[] = [
  { id: 'fresh-seafood',      label: 'Fresh, chilled & live', hint: 'Air-freighted fresh fish, live shellfish', icon: '🐟' },
  { id: 'frozen-seafood',     label: 'Frozen',                hint: 'IQF, block, blast-frozen, sea-frozen',     icon: '🧊' },
  { id: 'frozen-value-added', label: 'Value-added',           hint: 'Breaded, marinated, burgers, ready meals', icon: '⭐' },
  { id: 'seafood-specials',   label: 'Specialties',           hint: 'Smoked, cured, caviar, ready-to-eat',      icon: '🍽️' },
]

export type Role = 'buyer' | 'seller' | 'both'

export const BUSINESS_TYPES: Record<'buyer' | 'seller', string[]> = {
  buyer:  ['Importer', 'Wholesaler / Distributor', 'Retail chain / Supermarket', 'Food service / HoReCa', 'Processor / Re-packer', 'Trader / Broker'],
  seller: ['Aquaculture farm', 'Fishing company / Vessel owner', 'Processor / Packer', 'Exporter', 'Trader / Broker', 'Cooperative / Producer group'],
}

export const ANNUAL_VOLUMES = ['Under 50 MT', '50–200 MT', '200–1,000 MT', '1,000–5,000 MT', '5,000+ MT'] as const

/** Markets the user imports into (buyer) or exports to (seller). Each drives which regulations apply. */
export const MARKETS: { id: string; label: string; flag: string; regulation?: string; aliases: string[] }[] = [
  { id: 'eu',     label: 'European Union', flag: '🇪🇺', regulation: 'European Union', aliases: ['EU', 'Europe', 'European Union'] },
  { id: 'us',     label: 'United States',  flag: '🇺🇸', regulation: 'United States', aliases: ['US', 'USA', 'United States'] },
  { id: 'uk',     label: 'United Kingdom', flag: '🇬🇧', aliases: ['UK', 'United Kingdom', 'Britain'] },
  { id: 'china',  label: 'China',          flag: '🇨🇳', regulation: 'China', aliases: ['China'] },
  { id: 'japan',  label: 'Japan',          flag: '🇯🇵', regulation: 'Japan', aliases: ['Japan'] },
  { id: 'korea',  label: 'South Korea',    flag: '🇰🇷', aliases: ['Korea', 'South Korea'] },
  { id: 'israel', label: 'Israel',         flag: '🇮🇱', aliases: ['Israel'] },
  { id: 'gcc',    label: 'Gulf (GCC)',     flag: '🇦🇪', aliases: ['UAE', 'Saudi Arabia', 'GCC', 'Middle East'] },
  { id: 'canada', label: 'Canada',         flag: '🇨🇦', aliases: ['Canada'] },
  { id: 'aus',    label: 'Australia / NZ', flag: '🇦🇺', aliases: ['Australia', 'New Zealand'] },
  { id: 'other',  label: 'Other markets',  flag: '🌍', aliases: [] },
]

export const MARKET_BY_ID: Record<string, (typeof MARKETS)[number]> = Object.fromEntries(MARKETS.map(m => [m.id, m]))

/**
 * Registrations and documents a company needs for a market. A buyer needs the
 * import side; a seller needs the export side. Shown in registration only for
 * the markets the user picks, and listed later on the user's Knowledge page.
 */
export const MARKET_REQUIREMENTS: Record<string, { buyer: string[]; seller: string[] }> = {
  eu:     { buyer: ['EORI number', 'Import via EU Border Control Post', 'IUU catch certificate check'], seller: ['EU-approved establishment number', 'Health certificate (TRACES)', 'IUU catch certificate'] },
  us:     { buyer: ['FDA importer registration', 'Customs bond', 'SIMP importer of record (for SIMP species)'], seller: ['FDA food facility registration', 'Seafood HACCP plan', 'SIMP traceability data'] },
  uk:     { buyer: ['UK EORI number', 'IPAFFS pre-notification'], seller: ['UK-listed establishment', 'Export health certificate'] },
  china:  { buyer: ['China import & export rights', 'CIQ inspection'], seller: ['GACC overseas producer registration', 'Health certificate'] },
  japan:  { buyer: ['MHLW import notification'], seller: ['Health certificate', 'Catch certificate (for listed species)'] },
  korea:  { buyer: ['MFDS import declaration'], seller: ['MFDS overseas facility registration', 'Health certificate'] },
  israel: { buyer: ['Ministry of Health import license', 'Kosher supervision (if required)'], seller: ['Approved exporter listing (Ministry of Health)', 'Health certificate'] },
  gcc:    { buyer: ['Municipality food import permit', 'Halal requirement check'], seller: ['Halal certificate', 'Health certificate'] },
  canada: { buyer: ['CFIA Safe Food for Canadians license'], seller: ['CFIA-recognized health certificate'] },
  aus:    { buyer: ['DAFF import permit (BICON)'], seller: ['Health certificate', 'Biosecurity treatment declaration'] },
  other:  { buyer: [], seller: [] },
}

export const CERTIFICATIONS_LIST = ['MSC', 'ASC', 'BAP', 'GlobalG.A.P.', 'BRCGS', 'IFS', 'HACCP', 'ISO 22000', 'HALAL', 'KOSHER', 'Friend of the Sea', 'Organic'] as const

export const INCOTERMS = ['EXW', 'FCA', 'FOB', 'CFR', 'CIF', 'CPT', 'DAP', 'DDP'] as const

export const ORIGIN_COUNTRIES = [
  'Norway', 'Chile', 'Ecuador', 'India', 'Vietnam', 'Indonesia', 'Thailand', 'China', 'USA', 'Canada',
  'Maldives', 'Sri Lanka', 'Japan', 'Mexico', 'Peru', 'Iceland', 'Faroe Islands', 'Scotland (UK)',
  'Greece', 'Turkey', 'Spain', 'Morocco', 'Australia', 'New Zealand', 'Philippines', 'Bangladesh',
]

// ─── Profile ────────────────────────────────────────────────────────────────

export type LicenseStatus = 'yes' | 'in-progress' | 'no' | ''

export interface UserProfile {
  version: 1
  role: Role
  businessType: string
  companyName: string
  contactName: string
  email: string
  phone: string
  country: string
  city: string
  website: string
  /** Species chosen in registration, each with its yearly volume. */
  species: { id: string; annualVolume: string }[]
  /** Species the user added later from the "My focus" bar. */
  extraSpecies: string[]
  forms: PlatformCategory[]
  /** Buyer: countries they source from. Seller: not used (their own country is the origin). */
  origins: string[]
  /** Buyer: markets they import into. Seller: markets they export to. */
  markets: string[]
  incoterms: string[]
  licenses: {
    trade: LicenseStatus
    tradeNumber: string
    /** Per requirement, whether the user already has it ("Market · requirement" → true). */
    requirements: Record<string, boolean>
  }
  /** Seller: certifications held. Buyer: certifications they require from suppliers. */
  certifications: string[]
  createdAt: string
  updatedAt: string
}

export function emptyProfile(): UserProfile {
  const now = new Date().toISOString()
  return {
    version: 1, role: 'buyer', businessType: '',
    companyName: '', contactName: '', email: '', phone: '', country: '', city: '', website: '',
    species: [], extraSpecies: [], forms: [], origins: [], markets: [], incoterms: [],
    licenses: { trade: '', tradeNumber: '', requirements: {} },
    certifications: [], createdAt: now, updatedAt: now,
  }
}

export const isBuyer = (p: UserProfile | null) => !!p && (p.role === 'buyer' || p.role === 'both')
export const isSeller = (p: UserProfile | null) => !!p && (p.role === 'seller' || p.role === 'both')

/** All species the user follows: registration species plus any added later. */
export function focusSpeciesIds(p: UserProfile | null): string[] {
  if (!p) return []
  return [...new Set([...p.species.map(s => s.id), ...p.extraSpecies])]
}

// ─── Store (localStorage, shared across tabs and components) ────────────────

const STORAGE_KEY = 'seahub-user-profile-v1'
const EVENT = 'seahub_profile_updated'

let cachedRaw: string | null | undefined
let cachedProfile: UserProfile | null = null

function readProfile(): UserProfile | null {
  let raw: string | null = null
  try { raw = localStorage.getItem(STORAGE_KEY) } catch { raw = null }
  if (raw === cachedRaw) return cachedProfile
  cachedRaw = raw
  try {
    const parsed = raw ? (JSON.parse(raw) as UserProfile) : null
    cachedProfile = parsed && parsed.version === 1 ? { ...emptyProfile(), ...parsed } : null
  } catch {
    cachedProfile = null
  }
  return cachedProfile
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === STORAGE_KEY) cb() }
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', onStorage)
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', onStorage) }
}

// True while a user is signed in: local changes are then also saved to their account.
let syncToServer = false
export function setProfileSync(on: boolean) { syncToServer = on }

/** Saves the profile to the signed-in user's account. Throws if the server refuses. */
export async function pushProfile(p: UserProfile): Promise<void> {
  const res = await fetch('/api/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(p),
  })
  if (!res.ok) throw new Error(`Saving profile failed (${res.status})`)
}

/** Saves to this device and, when signed in, to the account (unless local: true). */
export function saveProfile(p: UserProfile, opts?: { local?: boolean }) {
  const stamped = { ...p, updatedAt: new Date().toISOString() }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped))
  } catch { /* storage unavailable: profile lives for this page view only */ }
  window.dispatchEvent(new Event(EVENT))
  if (syncToServer && !opts?.local) pushProfile(stamped).catch(err => console.error(err))
}

/** The profile cached on this device, read outside React. */
export function currentProfile(): UserProfile | null {
  return readProfile()
}

export function clearProfile() {
  try { localStorage.removeItem(STORAGE_KEY) } catch { /* ignore */ }
  window.dispatchEvent(new Event(EVENT))
}

export function updateProfile(fn: (p: UserProfile) => UserProfile) {
  const current = readProfile()
  if (current) saveProfile(fn(current))
}

export function addFocusSpecies(id: string) {
  updateProfile(p => focusSpeciesIds(p).includes(id) ? p : { ...p, extraSpecies: [...p.extraSpecies, id] })
}

/** Removes a species from the user's focus, whether it came from registration or was added later. */
export function removeFocusSpecies(id: string) {
  updateProfile(p => ({
    ...p,
    species: p.species.filter(s => s.id !== id),
    extraSpecies: p.extraSpecies.filter(s => s !== id),
  }))
}

/** The saved profile, or null for a guest. Always null during server render. */
export function useProfile(): UserProfile | null {
  return useSyncExternalStore(subscribe, readProfile, () => null)
}

// ─── Matching ───────────────────────────────────────────────────────────────

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const wordRe = (words: string[], flags = '') =>
  words.length ? new RegExp(`\\b(${words.map(escapeRe).join('|')})\\b`, flags) : null

/** Matches text that names any species at all (so it is species-specific content). */
const ANY_SPECIES_RE = wordRe([...SPECIES_CATALOG.flatMap(s => s.aliases), ...Object.keys(GENERIC_NAMES)], 'i')
const SPECIFIC_SPECIES_RE = wordRe(SPECIES_CATALOG.flatMap(s => s.aliases), 'i')
/** Matches text that names any market (case-sensitive, so "us" the word is not "US"). */
const ANY_MARKET_RE = wordRe(MARKETS.flatMap(m => m.aliases))

type Texts = (string | string[] | undefined | null)[]
const flatTexts = (texts: Texts) => texts.flat().filter(Boolean) as string[]

export interface ProfileFilter {
  /** False for guests: show everything. */
  active: boolean
  speciesIds: string[]
  /** True when any of the texts names one of the user's species. */
  species: (...texts: (string | string[] | undefined | null)[]) => boolean
  /** True when the product form (platform category) is one the user trades. Forms not set → everything. */
  form: (category: string | undefined | null) => boolean
  /** True when the item is in one of the user's markets (by regulation/market name). */
  market: (name: string) => boolean
  /**
   * For general content (guides, videos, reports): species-specific content must name one of the
   * user's species; market-specific content must name one of the user's markets; the rest is kept.
   */
  relevant: (...texts: Texts) => boolean
}

export function buildFilter(p: UserProfile | null): ProfileFilter {
  if (!p) {
    return { active: false, speciesIds: [], species: () => true, form: () => true, market: () => true, relevant: () => true }
  }
  const ids = focusSpeciesIds(p)
  const re = wordRe(ids.flatMap(id => SPECIES_BY_ID[id]?.aliases ?? []), 'i')
  const generic = Object.entries(GENERIC_NAMES)
    .filter(([, members]) => members.some(m => ids.includes(m)))
    .map(([name]) => name)
  // A generic name ("Tuna") counts only when the text names no specific species ("Bluefin Tuna" does).
  const genericRe = wordRe(generic, 'i')
  const species = (...texts: Texts) =>
    flatTexts(texts).some(t => (re?.test(t) ?? false) || ((genericRe?.test(t) ?? false) && !SPECIFIC_SPECIES_RE?.test(t)))
  const forms = new Set<string>(p.forms)
  const marketNames = new Set(p.markets.flatMap(m => {
    const def = MARKET_BY_ID[m]
    return def ? [def.label, def.regulation, ...def.aliases].filter(Boolean) as string[] : []
  }))
  const myMarketRe = wordRe([...marketNames])
  return {
    active: true,
    speciesIds: ids,
    species,
    form: c => forms.size === 0 || !c || forms.has(c),
    market: name => marketNames.has(name),
    relevant: (...texts) => {
      const flat = flatTexts(texts)
      if (flat.some(t => ANY_SPECIES_RE?.test(t))) return species(flat)
      if (flat.some(t => ANY_MARKET_RE?.test(t))) return flat.some(t => myMarketRe?.test(t) ?? false)
      return true
    },
  }
}

export function useProfileFilter(): { profile: UserProfile | null; filter: ProfileFilter } {
  const profile = useProfile()
  const filter = useMemo(() => buildFilter(profile), [profile])
  return { profile, filter }
}

/**
 * News worth showing to this user: articles about their species, plus species-less articles
 * about one of their markets or their own country, or about value-added if they trade it.
 */
export function isRelevantNews(
  filter: ProfileFilter,
  profile: UserProfile | null,
  a: { species: string[]; tags?: string[]; title: string; country?: string[] },
): boolean {
  if (!filter.active) return true
  if (a.species.length) return filter.species(a.species, a.tags, a.title)
  if ((a.country ?? []).some(c => filter.market(c) || c === profile?.country)) return true
  return /value added/i.test(a.title) && !!profile?.forms.includes('frozen-value-added')
}

/** Home/dashboard price widgets tied to one species (or to value-added), keyed by widget id. */
const WIDGET_SPECIES: Record<string, string> = {
  'price-salmon': 'Salmon', 'price-tuna': 'Yellowfin Tuna', 'price-shrimp': 'Shrimp',
  'price-lobster': 'Lobster', 'price-tilapia': 'Tilapia', 'price-hamachi': 'Hamachi',
}

/** Whether a home/dashboard widget is worth showing to this user. */
export function isRelevantWidget(filter: ProfileFilter, profile: UserProfile | null, widgetId: string): boolean {
  if (!filter.active) return true
  if (widgetId === 'price-value-added') return !!profile?.forms.includes('frozen-value-added')
  const species = WIDGET_SPECIES[widgetId]
  return species ? filter.species(species) : true
}
