// Pet colours from Figma (pet/*, COMPONENTS §51): the drawn sticker of a pet without a photo, and its Pack card.
// A new pet gets a colour no other pet of the same species uses (its species' own colour first). Older pets without a
// stored colour get one by their place in the list.

import type { Pet, PetColor, Species } from '../data/types'

export type { PetColor }

const ORDER: PetColor[] = ['butter', 'ginger', 'cream', 'cocoa', 'slate', 'charcoal', 'lavender', 'mint', 'pink', 'ocean']

export const petColorAt = (index: number): PetColor => ORDER[index % ORDER.length]

/** Each species' own colour (COMPONENTS §51): the Species tile, and the first pick for a new pet. */
export const SPECIES_COLOR: Record<Species, PetColor> = {
  dog: 'butter', cat: 'ginger', rabbit: 'cream', hamster: 'butter', 'guinea-pig': 'cocoa', rat: 'slate',
  chinchilla: 'slate', ferret: 'cream', hedgehog: 'cocoa', bird: 'butter', parrot: 'mint', fish: 'ocean',
  turtle: 'mint', lizard: 'mint', snake: 'lavender', frog: 'mint', other: 'pink',
}

/** The pet's frame colour: the one it was given, or one by its place in the list. */
export function petColor(pet: Pet, pets: Pet[]): PetColor {
  return pet.color ?? petColorAt(Math.max(0, pets.findIndex((p) => p.id === pet.id)))
}

/** For a new pet: its species' colour if free, else a colour no pet of that species uses, else any. */
export function pickPetColor(species: Species, pets: Pet[]): PetColor {
  const taken = new Set(pets.filter((p) => p.species === species).map((p) => petColor(p, pets)))
  const own = SPECIES_COLOR[species]
  if (!taken.has(own)) return own
  return ORDER.find((c) => !taken.has(c)) ?? own
}

/** True when another pet of the same species shares this frame colour: show the first letter to tell them apart. */
export function needsInitial(pet: Pet, pets: Pet[]): boolean {
  if (pet.photo) return false
  const c = petColor(pet, pets)
  return pets.some((p) => p.id !== pet.id && p.species === pet.species && !p.photo && petColor(p, pets) === c)
}
