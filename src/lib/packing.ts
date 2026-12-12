// A pet's packing list (the care sheet, COMPONENTS §52): what goes with the pet to the sitter. The app puts in what
// the pet's folder already has (food when the routine has a feeding, each med being given, the vaccine papers); the
// owner adds their own things, ticks them off while packing and can delete any of them.

import type { AppData, PackItem, Pet, Species } from '../data/types'

export type PackFrom = 'routine' | 'meds' | 'papers'
export type PackRow = { id: string; title: string; from?: PackFrom; packed: boolean }

export const FROM_LABEL: Record<PackFrom, string> = { routine: 'From routine', meds: 'From meds', papers: 'From papers' }

/** A routine item that is a feeding. */
const FEEDING = /\b(breakfast|lunch|dinner|supper|feed|feeding|food|meal|kibble|pellets|hay|greens|crickets)\b/i

/** The things the app puts in for this pet. `meds`: the ones in Meds now, with their title as on the care sheet. */
function autoRows(pet: Pet, data: AppData, days: number, meds: { id: string; title: string }[]): Required<Omit<PackRow, 'packed'>>[] {
  const rows: Required<Omit<PackRow, 'packed'>>[] = []
  if ((pet.routine ?? []).some((r) => FEEDING.test(r.title))) rows.push({ id: 'food', title: days ? `Food · ${days} ${days === 1 ? 'day' : 'days'}` : 'Food', from: 'routine' })
  for (const m of meds) rows.push({ id: `med:${m.id}`, title: m.title, from: 'meds' })
  if (data.vaccines.some((v) => v.petId === pet.id && v.documentId)) rows.push({ id: 'papers', title: 'Vaccine papers', from: 'papers' })
  return rows
}

/** The list as shown: the app's things first (less the deleted ones), then the owner's. */
export function packingRows(pet: Pet, data: AppData, days: number, meds: { id: string; title: string }[]): PackRow[] {
  const stored = pet.packing ?? []
  const auto = autoRows(pet, data, days, meds)
    .filter((a) => !stored.some((s) => s.key === a.id && s.off))
    .map((a) => ({ ...a, packed: stored.some((s) => s.key === a.id && s.packed) }))
  const own = stored.filter((s) => !s.key).map((s) => ({ id: s.id, title: s.title, packed: !!s.packed }))
  return [...auto, ...own]
}

/** Ticks a row or unticks it. */
export function togglePack(pet: Pet, row: PackRow): PackItem[] {
  const stored = pet.packing ?? []
  if (!row.from) return stored.map((s) => (s.id === row.id ? { ...s, packed: !row.packed || undefined } : s))
  const rest = stored.filter((s) => s.key !== row.id)
  return row.packed ? rest : [...rest, { id: row.id, key: row.id, title: row.title, packed: true }]
}

/** Deletes a row: one of the owner's goes, one the app put in is kept as "off" so it does not come back. */
export function removePack(pet: Pet, row: PackRow): PackItem[] {
  const stored = pet.packing ?? []
  if (!row.from) return stored.filter((s) => s.id !== row.id)
  return [...stored.filter((s) => s.key !== row.id), { id: row.id, key: row.id, title: row.title, off: true }]
}

/** A trip is over when its last day has passed: the dates go, and so do the ticks on every packing list (the
 *  things stay, for the next trip). Returns what to change, or nothing while the trip is still on. */
export function afterTrip(data: Pick<AppData, 'pets' | 'settings'>, now: string): { pets: Pet[]; settings: AppData['settings'] } | undefined {
  const away = data.settings.away
  if (!away || away.to >= now) return undefined
  const { away: _, ...settings } = data.settings
  return {
    settings,
    // A thing the app put in is stored only for its tick or for being deleted: without the tick, only a deleted one stays
    pets: data.pets.map((p) => (p.packing ? { ...p, packing: p.packing.filter((i) => !i.key || i.off).map(({ packed: _p, ...i }) => i) } : p)),
  }
}

/** Adds one of the owner's things, or renames it. */
export function savePack(pet: Pet, id: string, title: string): PackItem[] {
  const stored = pet.packing ?? []
  return stored.some((s) => s.id === id) ? stored.map((s) => (s.id === id ? { ...s, title } : s)) : [...stored, { id, title }]
}

/** Things often packed for this kind of pet: offered as chips (COMPONENTS §52). */
const SMALL = ['Cage', 'Bedding', 'Water bottle', 'Hideout', 'Treats']
const HAY = ['Cage', 'Hay', 'Bedding', 'Water bottle', 'Hideout', 'Treats']
const BIRD = ['Cage', 'Cage cover', 'Perch', 'Toys', 'Treats']
const TANK = ['Tank', 'Heat lamp', 'Thermometer', 'Water dish', 'Spray bottle']
const IDEAS: Partial<Record<Species, string[]>> = {
  dog: ['Leash and harness', 'Bowls', 'Bed', 'Favorite toy', 'Treats', 'Poop bags', 'Crate'],
  cat: ['Carrier', 'Litter box', 'Litter', 'Bowls', 'Bed', 'Favorite toy', 'Treats'],
  rabbit: HAY,
  'guinea-pig': HAY,
  chinchilla: HAY,
  hamster: SMALL,
  rat: SMALL,
  ferret: ['Carrier', 'Litter box', 'Litter', 'Hammock', 'Bowls', 'Treats'],
  hedgehog: SMALL,
  bird: BIRD,
  parrot: BIRD,
  fish: ['Fish food', 'Water conditioner', 'Net'],
  turtle: TANK,
  lizard: TANK,
  snake: TANK,
  frog: TANK,
}

/** All the ideas for a species, less the ones already in the list. */
export function packingIdeas(species: Species, rows: PackRow[]): string[] {
  const have = new Set(rows.map((r) => r.title.trim().toLowerCase()))
  return (IDEAS[species] ?? ['Bowls', 'Bed', 'Treats']).filter((i) => !have.has(i.toLowerCase()))
}
