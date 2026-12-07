'use client'

import { useEffect, useState } from 'react'
import { Camera, RotateCcw, X, Copy, Check, Info } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Note } from './shared'

// ─── Classification data (Harmonized System, 2022 edition, 6-digit level) ───────
type Group = 'fish' | 'crustacean' | 'mollusc' | 'roe'
type FishFamily = 'tilapia' | 'cod' | 'other' // decides 0305.31 / 0305.32 / 0305.39 for dried or salted fillets

interface FishCodes {
  live: string; fresh: string; frozen: string; filletFresh: string; filletFrozen: string
  meatFresh: string; meatFrozen: string; smoked: string; dried: string; salted: string; prepared: string
}
interface Fish { id: string; label: string; family: FishFamily; c: FishCodes; note?: string }

const fish = (id: string, label: string, family: FishFamily, codes: string, note?: string): Fish => {
  const [live, fresh, frozen, filletFresh, filletFrozen, meatFresh, meatFrozen, smoked, dried, salted, prepared] = codes.split(' ')
  return { id, label, family, note, c: { live, fresh, frozen, filletFresh, filletFrozen, meatFresh, meatFrozen, smoked, dried, salted, prepared } }
}

//                                                       live    fresh   frozen  fil.fr  fil.fz  meat.fr meat.fz smoked  dried   salted  prepared
const FISH: Fish[] = [
  fish('atl-salmon', 'Atlantic salmon',          'other', '0301.99 0302.14 0303.13 0304.41 0304.81 0304.52 0304.99 0305.41 0305.59 0305.69 1604.11'),
  fish('pac-salmon', 'Pacific salmon',           'other', '0301.99 0302.13 0303.12 0304.41 0304.81 0304.52 0304.99 0305.41 0305.59 0305.69 1604.11',
    'Frozen whole sockeye (red) salmon has its own code, 0303.11.'),
  fish('trout',      'Trout',                    'other', '0301.91 0302.11 0303.14 0304.42 0304.82 0304.52 0304.99 0305.43 0305.59 0305.69 1604.19'),
  fish('yellowfin',  'Yellowfin tuna',           'other', '0301.99 0302.32 0303.42 0304.49 0304.87 0304.59 0304.99 0305.49 0305.59 0305.69 1604.14'),
  fish('bigeye',     'Bigeye tuna',              'other', '0301.99 0302.34 0303.44 0304.49 0304.87 0304.59 0304.99 0305.49 0305.59 0305.69 1604.14'),
  fish('skipjack',   'Skipjack tuna',            'other', '0301.99 0302.33 0303.43 0304.49 0304.87 0304.59 0304.99 0305.49 0305.59 0305.69 1604.14'),
  fish('albacore',   'Albacore tuna',            'other', '0301.99 0302.31 0303.41 0304.49 0304.87 0304.59 0304.99 0305.49 0305.59 0305.69 1604.14'),
  fish('bluefin',    'Bluefin tuna (Atlantic / Pacific)', 'other', '0301.94 0302.35 0303.45 0304.49 0304.87 0304.59 0304.99 0305.49 0305.59 0305.69 1604.14'),
  fish('cod',        'Cod',                      'cod',   '0301.99 0302.51 0303.63 0304.44 0304.71 0304.53 0304.95 0305.49 0305.51 0305.62 1604.19'),
  fish('haddock',    'Haddock',                  'cod',   '0301.99 0302.52 0303.64 0304.44 0304.72 0304.53 0304.95 0305.49 0305.53 0305.69 1604.19'),
  fish('saithe',     'Saithe (coalfish)',        'cod',   '0301.99 0302.53 0303.65 0304.44 0304.73 0304.53 0304.95 0305.49 0305.53 0305.69 1604.19'),
  fish('hake',       'Hake',                     'cod',   '0301.99 0302.54 0303.66 0304.44 0304.74 0304.53 0304.95 0305.49 0305.53 0305.69 1604.19'),
  fish('pollock',    'Alaska pollock',           'cod',   '0301.99 0302.55 0303.67 0304.44 0304.75 0304.53 0304.94 0305.49 0305.53 0305.69 1604.19'),
  fish('halibut',    'Halibut',                  'other', '0301.99 0302.21 0303.31 0304.43 0304.83 0304.59 0304.99 0305.49 0305.59 0305.69 1604.19'),
  fish('plaice',     'Plaice',                   'other', '0301.99 0302.22 0303.32 0304.43 0304.83 0304.59 0304.99 0305.49 0305.59 0305.69 1604.19'),
  fish('sole',       'Sole',                     'other', '0301.99 0302.23 0303.33 0304.43 0304.83 0304.59 0304.99 0305.49 0305.59 0305.69 1604.19'),
  fish('turbot',     'Turbot',                   'other', '0301.99 0302.24 0303.34 0304.43 0304.83 0304.59 0304.99 0305.49 0305.59 0305.69 1604.19'),
  fish('seabass',    'European sea bass',        'other', '0301.99 0302.84 0303.84 0304.49 0304.89 0304.59 0304.99 0305.49 0305.59 0305.69 1604.19'),
  fish('seabream',   'Sea bream',                'other', '0301.99 0302.85 0303.89 0304.49 0304.89 0304.59 0304.99 0305.49 0305.59 0305.69 1604.19'),
  fish('tilapia',    'Tilapia',                  'tilapia', '0301.99 0302.71 0303.23 0304.31 0304.61 0304.51 0304.93 0305.44 0305.52 0305.64 1604.19'),
  fish('pangasius',  'Pangasius / catfish',      'tilapia', '0301.99 0302.72 0303.24 0304.32 0304.62 0304.51 0304.93 0305.44 0305.52 0305.64 1604.19'),
  fish('nileperch',  'Nile perch',               'tilapia', '0301.99 0302.79 0303.29 0304.33 0304.63 0304.51 0304.93 0305.44 0305.52 0305.64 1604.19'),
  fish('carp',       'Carp',                     'tilapia', '0301.93 0302.73 0303.25 0304.39 0304.69 0304.51 0304.93 0305.44 0305.52 0305.64 1604.19'),
  fish('eel',        'Eel',                      'tilapia', '0301.92 0302.74 0303.26 0304.39 0304.69 0304.51 0304.93 0305.44 0305.52 0305.64 1604.17'),
  fish('herring',    'Herring',                  'other', '0301.99 0302.41 0303.51 0304.49 0304.86 0304.59 0304.99 0305.42 0305.54 0305.61 1604.12'),
  fish('mackerel',   'Mackerel',                 'other', '0301.99 0302.44 0303.54 0304.49 0304.89 0304.59 0304.99 0305.49 0305.54 0305.69 1604.15'),
  fish('sardine',    'Sardine',                  'other', '0301.99 0302.43 0303.53 0304.49 0304.89 0304.59 0304.99 0305.49 0305.54 0305.69 1604.13'),
  fish('anchovy',    'Anchovy',                  'other', '0301.99 0302.42 0303.59 0304.49 0304.89 0304.59 0304.99 0305.49 0305.54 0305.63 1604.16'),
  fish('swordfish',  'Swordfish',                'other', '0301.99 0302.47 0303.57 0304.45 0304.84 0304.54 0304.91 0305.49 0305.54 0305.69 1604.19'),
  fish('toothfish',  'Toothfish (Chilean sea bass)', 'other', '0301.99 0302.83 0303.83 0304.46 0304.85 0304.55 0304.92 0305.49 0305.59 0305.69 1604.19'),
  fish('other-fish', 'Other fish (e.g. mahi-mahi, hamachi, grouper)', 'other', '0301.99 0302.89 0303.89 0304.49 0304.89 0304.59 0304.99 0305.49 0305.59 0305.69 1604.19'),
]

interface Shellfish { id: string; label: string; frozen: string; fresh: string; other: string; prepared: string; note?: string }
const CRUSTACEANS: Shellfish[] = [
  { id: 'shrimp',   label: 'Warm-water shrimp / prawns (vannamei, black tiger)', frozen: '0306.17', fresh: '0306.36', other: '0306.95', prepared: '1605.2' },
  { id: 'cw-shrimp', label: 'Cold-water shrimp (Pandalus, Crangon)', frozen: '0306.16', fresh: '0306.35', other: '0306.95', prepared: '1605.2' },
  { id: 'lobster',  label: 'Lobster (Homarus)', frozen: '0306.12', fresh: '0306.32', other: '0306.92', prepared: '1605.30' },
  { id: 'rock-lobster', label: 'Rock / spiny lobster', frozen: '0306.11', fresh: '0306.31', other: '0306.91', prepared: '1605.40',
    note: 'Prepared rock lobster is usually declared as 1605.40 (other crustaceans); some countries use 1605.30. Check your national tariff.' },
  { id: 'crab',     label: 'Crab', frozen: '0306.14', fresh: '0306.33', other: '0306.93', prepared: '1605.10' },
  { id: 'langoustine', label: 'Norway lobster (langoustine, scampi)', frozen: '0306.15', fresh: '0306.34', other: '0306.94', prepared: '1605.40' },
  { id: 'crayfish', label: 'Freshwater crayfish & other crustaceans', frozen: '0306.19', fresh: '0306.39', other: '0306.99', prepared: '1605.40' },
]
const MOLLUSCS: Shellfish[] = [
  { id: 'oyster',   label: 'Oysters', fresh: '0307.11', frozen: '0307.12', other: '0307.19', prepared: '1605.51' },
  { id: 'scallop',  label: 'Scallops', fresh: '0307.21', frozen: '0307.22', other: '0307.29', prepared: '1605.52' },
  { id: 'mussel',   label: 'Mussels', fresh: '0307.31', frozen: '0307.32', other: '0307.39', prepared: '1605.53' },
  { id: 'squid',    label: 'Squid & cuttlefish', fresh: '0307.42', frozen: '0307.43', other: '0307.49', prepared: '1605.54' },
  { id: 'octopus',  label: 'Octopus', fresh: '0307.51', frozen: '0307.52', other: '0307.59', prepared: '1605.55' },
  { id: 'clam',     label: 'Clams, cockles & ark shells', fresh: '0307.71', frozen: '0307.72', other: '0307.79', prepared: '1605.56' },
  { id: 'abalone',  label: 'Abalone', fresh: '0307.81', frozen: '0307.83', other: '0307.87', prepared: '1605.57' },
  { id: 'other-mollusc', label: 'Other molluscs (whelks, conch…)', fresh: '0307.91', frozen: '0307.92', other: '0307.99', prepared: '1605.59',
    note: 'Stromboid conchs have their own codes: 0307.82 (live/fresh), 0307.84 (frozen), 0307.88 (other).' },
  { id: 'sea-cucumber', label: 'Sea cucumber', fresh: '0308.11', frozen: '0308.12', other: '0308.19', prepared: '1605.61' },
  { id: 'sea-urchin',   label: 'Sea urchin', fresh: '0308.21', frozen: '0308.22', other: '0308.29', prepared: '1605.62' },
]

const HEADINGS: Record<string, string> = {
  '0301': 'Live fish',
  '0302': 'Fish, fresh or chilled, excluding fillets and other fish meat',
  '0303': 'Fish, frozen, excluding fillets and other fish meat',
  '0304': 'Fish fillets and other fish meat (minced or not), fresh, chilled or frozen',
  '0305': 'Fish, dried, salted or in brine; smoked fish',
  '0306': 'Crustaceans, in shell or not, live, fresh, chilled, frozen, dried, salted, in brine or smoked; cooked in shell',
  '0307': 'Molluscs, in shell or not, live, fresh, chilled, frozen, dried, salted, in brine or smoked',
  '0308': 'Aquatic invertebrates other than crustaceans and molluscs (sea cucumbers, sea urchins, jellyfish)',
  '1604': 'Prepared or preserved fish; caviar and caviar substitutes prepared from fish eggs',
  '1605': 'Crustaceans, molluscs and other aquatic invertebrates, prepared or preserved',
}

// ─── Questions ────────────────────────────────────────────────────────────────
type Answers = Record<string, string>
interface Opt { val: string; label: string; hint?: string }
interface Question { id: string; title: string; help?: string; options: Opt[] }

const STATE_FISH: Opt[] = [
  { val: 'live', label: 'Live' },
  { val: 'fresh', label: 'Fresh or chilled', hint: 'Raw, kept at 0–4 °C, may be on ice' },
  { val: 'frozen', label: 'Frozen', hint: 'Raw, including glazed' },
  { val: 'dried', label: 'Dried', hint: 'Not smoked' },
  { val: 'salted', label: 'Salted or in brine', hint: 'Not dried or smoked' },
  { val: 'smoked', label: 'Smoked' },
  { val: 'prepared', label: 'Cooked, breaded, marinated, in sauce or canned' },
]
const STATE_CRUST: Opt[] = [
  { val: 'fresh', label: 'Live, fresh or chilled', hint: 'Raw' },
  { val: 'frozen', label: 'Frozen raw' },
  { val: 'cooked-shell', label: 'Cooked in shell', hint: 'Only steamed or boiled in water, shell on' },
  { val: 'other', label: 'Dried, salted, in brine or smoked' },
  { val: 'prepared', label: 'Peeled and cooked, breaded, marinated or canned' },
]
const STATE_MOLL: Opt[] = [
  { val: 'fresh', label: 'Live, fresh or chilled', hint: 'Raw' },
  { val: 'frozen', label: 'Frozen raw' },
  { val: 'other', label: 'Dried, salted, in brine or smoked' },
  { val: 'prepared', label: 'Cooked, breaded, marinated or canned', hint: 'Any cooking other than smoking moves molluscs to chapter 16' },
]
const STATE_ROE: Opt[] = [
  { val: 'fresh', label: 'Fresh or chilled raw roe' },
  { val: 'frozen', label: 'Frozen raw roe' },
  { val: 'other', label: 'Dried, salted, in brine or smoked' },
  { val: 'prepared', label: 'Prepared for eating (caviar style, in tins or jars)' },
]

function questions(a: Answers): Question[] {
  const qs: Question[] = [{
    id: 'group', title: 'What is the product?',
    options: [
      { val: 'fish', label: 'Fish', hint: 'Whole fish, fillets, loins, pieces' },
      { val: 'crustacean', label: 'Crustaceans', hint: 'Shrimp, lobster, crab, langoustine' },
      { val: 'mollusc', label: 'Molluscs & other shellfish', hint: 'Squid, octopus, mussels, oysters, sea cucumber' },
      { val: 'roe', label: 'Fish roe or caviar' },
    ],
  }]
  const g = a.group as Group | undefined
  if (!g) return qs

  if (g === 'roe') {
    qs.push({ id: 'species', title: 'Which roe?', options: [
      { val: 'sturgeon', label: 'Sturgeon roe (true caviar)' },
      { val: 'other-roe', label: 'Other fish roe', hint: 'Salmon (ikura), lumpfish, capelin (masago), flying fish (tobiko), cod, mullet (bottarga)' },
    ] })
    if (a.species) qs.push({ id: 'state', title: 'What state is it in?', options: STATE_ROE })
    return qs
  }

  const list = g === 'fish' ? FISH : g === 'crustacean' ? CRUSTACEANS : MOLLUSCS
  qs.push({ id: 'species', title: 'Which species?', options: list.map(s => ({ val: s.id, label: s.label })) })
  if (!a.species) return qs

  qs.push({ id: 'state', title: 'What state is it in?', options: g === 'fish' ? STATE_FISH : g === 'crustacean' ? STATE_CRUST : STATE_MOLL })
  if (!a.state) return qs

  if (g === 'fish' && ['fresh', 'frozen'].includes(a.state)) {
    qs.push({ id: 'form', title: 'What cut is it?', options: [
      { val: 'whole', label: 'Whole, gutted, headed or HOG', hint: 'Also steaks cut across the bone, still counted as whole fish' },
      { val: 'fillet', label: 'Fillets or loins', hint: 'Boneless or with pin bones, skin on or off' },
      { val: 'meat', label: 'Other fish meat', hint: 'Minced, pieces, trimmings, blocks of minced meat' },
    ] })
  }
  if (g === 'fish' && ['dried', 'salted'].includes(a.state)) {
    qs.push({ id: 'form', title: 'Is it filleted?', options: [
      { val: 'fillet', label: 'Yes, fillets' }, { val: 'whole', label: 'No, whole fish or pieces' },
    ] })
  }
  if (g === 'fish' && a.state === 'prepared') {
    qs.push({ id: 'form', title: 'Is it made from minced fish?', help: 'For example surimi, fish balls, or fish fingers pressed from minced fish.',
      options: [{ val: 'minced', label: 'Yes, minced fish' }, { val: 'pieces', label: 'No, whole fish, fillets or pieces' }] })
  }
  if (g === 'crustacean' && a.state === 'cooked-shell') {
    qs.push({ id: 'form', title: 'Is the cooked product frozen?', options: [
      { val: 'frozen', label: 'Yes, frozen' }, { val: 'not-frozen', label: 'No, chilled or ambient' },
    ] })
  }
  if (g === 'crustacean' && a.state === 'prepared' && ['shrimp', 'cw-shrimp'].includes(a.species)) {
    qs.push({ id: 'form', title: 'Is it packed in an airtight container?', help: 'Cans, retort pouches or sealed glass jars.',
      options: [{ val: 'airtight', label: 'Yes, airtight' }, { val: 'not-airtight', label: 'No (for example frozen in a bag or box)' }] })
  }
  return qs
}

interface Result { code: string; title: string; why: string[]; note?: string }

function classify(a: Answers): Result | null {
  const g = a.group as Group
  const qs = questions(a)
  if (qs.some(q => !a[q.id])) return null
  const why: string[] = []

  if (g === 'roe') {
    const sturgeon = a.species === 'sturgeon'
    if (a.state === 'prepared') {
      why.push('Roe prepared for eating is classified in heading 16.04 as caviar or caviar substitute.')
      why.push(sturgeon ? 'Only sturgeon roe counts as caviar.' : 'Roe of any fish other than sturgeon is a caviar substitute.')
      return { code: sturgeon ? '1604.31' : '1604.32', title: sturgeon ? 'Caviar' : 'Caviar substitutes', why }
    }
    if (a.state === 'other') {
      why.push('Raw roe that is only dried, salted, in brine or smoked stays in chapter 3, heading 03.05.')
      return { code: '0305.20', title: 'Livers, roes and milt of fish, dried, smoked, salted or in brine', why }
    }
    why.push('Raw roe is classified with the fish it comes from, in the "livers, roes and milt" subheading.')
    return a.state === 'frozen'
      ? { code: '0303.91', title: 'Frozen livers, roes and milt', why }
      : { code: '0302.91', title: 'Fresh or chilled livers, roes and milt', why }
  }

  if (g === 'fish') {
    const f = FISH.find(x => x.id === a.species)!
    const c = f.c
    switch (a.state) {
      case 'live':
        why.push('Live fish are in heading 03.01.')
        return { code: c.live, title: `${f.label}, live`, why }
      case 'fresh':
      case 'frozen': {
        const frozen = a.state === 'frozen'
        if (a.form === 'whole') {
          why.push(`Whole or gutted fish go to ${frozen ? '03.03 (frozen)' : '03.02 (fresh or chilled)'}. Removing the head or guts does not change that.`)
          return { code: frozen ? c.frozen : c.fresh, title: `${f.label}, ${frozen ? 'frozen' : 'fresh or chilled'}, whole`, why, note: frozen ? f.note : undefined }
        }
        why.push('Fillets and other fish meat are in heading 03.04, whether fresh, chilled or frozen.')
        if (a.form === 'fillet') {
          why.push('Loins are treated as fillets.')
          return { code: frozen ? c.filletFrozen : c.filletFresh, title: `${f.label} fillets, ${frozen ? 'frozen' : 'fresh or chilled'}`, why }
        }
        return { code: frozen ? c.meatFrozen : c.meatFresh, title: `${f.label} meat (minced or not), ${frozen ? 'frozen' : 'fresh or chilled'}`, why }
      }
      case 'smoked':
        why.push('Smoked fish, including smoked fillets, is in heading 03.05, even if it was cooked during smoking.')
        return { code: c.smoked, title: `${f.label}, smoked`, why }
      case 'dried':
      case 'salted': {
        why.push('Dried, salted or brined fish stays in chapter 3, heading 03.05, as long as it is not cooked or otherwise prepared.')
        if (a.form === 'fillet') {
          why.push('Fillets that are dried, salted or in brine (not smoked) have their own subheadings, 0305.31–0305.39.')
          const code = f.family === 'tilapia' ? '0305.31' : f.family === 'cod' ? '0305.32' : '0305.39'
          return { code, title: `${f.label} fillets, ${a.state === 'dried' ? 'dried' : 'salted or in brine'}`, why }
        }
        return a.state === 'dried'
          ? { code: c.dried, title: `${f.label}, dried`, why }
          : { code: c.salted, title: `${f.label}, salted or in brine`, why }
      }
      case 'prepared':
        why.push('Fish that is cooked, breaded, marinated, in sauce or canned leaves chapter 3 for heading 16.04.')
        if (a.form === 'minced') {
          why.push('Products made from minced fish (surimi, fish balls, minced fish fingers) are in 1604.20.')
          return { code: '1604.20', title: 'Other prepared or preserved fish (from minced fish)', why }
        }
        return { code: c.prepared, title: `${f.label}, prepared or preserved, whole or in pieces`, why }
    }
  }

  const list = g === 'crustacean' ? CRUSTACEANS : MOLLUSCS
  const s = list.find(x => x.id === a.species)!
  if (a.state === 'prepared') {
    why.push(g === 'crustacean'
      ? 'Crustaceans that are peeled and cooked, breaded, marinated or canned are in heading 16.05.'
      : 'Molluscs and other shellfish that are cooked (other than by smoking), breaded, marinated or canned are in heading 16.05.')
    let code = s.prepared
    if (code === '1605.2') {
      why.push(a.form === 'airtight' ? 'Shrimp in an airtight container is 1605.29.' : 'Shrimp not in an airtight container is 1605.21.')
      code = a.form === 'airtight' ? '1605.29' : '1605.21'
    }
    return { code, title: `${s.label}, prepared or preserved`, why, note: s.note }
  }
  if (a.state === 'cooked-shell') {
    why.push('Crustaceans that are only steamed or boiled in their shell stay in chapter 3, heading 03.06.')
    const frozen = a.form === 'frozen'
    why.push(frozen ? 'Frozen, so it takes the frozen subheading.' : 'Not frozen, so it takes the "other" subheading.')
    return { code: frozen ? s.frozen : s.other, title: `${s.label}, cooked in shell, ${frozen ? 'frozen' : 'not frozen'}`, why, note: s.note }
  }
  const heading = s.fresh.slice(0, 4)
  why.push(`Raw ${g === 'crustacean' ? 'crustaceans' : s.fresh.startsWith('0308') ? 'aquatic invertebrates' : 'molluscs'} are in heading ${heading.slice(0, 2)}.${heading.slice(2)}.`)
  if (a.state === 'frozen') return { code: s.frozen, title: `${s.label}, frozen`, why, note: s.note }
  if (a.state === 'fresh') return { code: s.fresh, title: `${s.label}, live, fresh or chilled`, why, note: s.note }
  return { code: s.other, title: `${s.label}, dried, salted, in brine or smoked`, why, note: s.note }
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function HsCodeSpecialist() {
  const [answers, setAnswers] = useState<Answers>({})
  const [photo, setPhoto] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo) }, [photo])

  const qs = questions(answers)
  const result = classify(answers)

  const answer = (q: Question, val: string) => {
    // Changing an answer clears the answers that came after it.
    const idx = qs.findIndex(x => x.id === q.id)
    const kept: Answers = {}
    for (const x of qs.slice(0, idx)) kept[x.id] = answers[x.id]
    setAnswers({ ...kept, [q.id]: val })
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
              <button type="button" aria-label="Remove photo" onClick={() => setPhoto(null)}
                className="absolute -top-2 -right-2 p-1 rounded-full bg-white border border-slate-200 shadow-sm"><X className="w-3 h-3" /></button>
            </div>
          ) : (
            <div className="w-24 h-24 shrink-0 rounded-xl bg-slate-100 flex items-center justify-center"><Camera className="w-7 h-7 text-slate-400" /></div>
          )}
          <div className="min-w-0">
            <p className="font-semibold text-slate-800 text-sm">Product photo</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Add a photo of the product or its label to keep with the classification. Automatic recognition from the
              photo is not connected yet, so answer the questions below.
            </p>
            <label className="inline-block mt-2 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer hover:bg-slate-700">
              {photo ? 'Change photo' : 'Upload photo'}
              <input type="file" accept="image/*" className="sr-only"
                onChange={e => { const f = e.target.files?.[0]; if (f) setPhoto(URL.createObjectURL(f)); e.target.value = '' }} />
            </label>
          </div>
        </div>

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
                <p className="text-sm text-slate-600 mt-1">{label(q)}</p>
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
              <button type="button" onClick={() => setAnswers({})}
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
