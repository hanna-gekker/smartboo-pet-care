// Species helpers: the label people read, and which species get vaccines.

import { SPECIES, type Species } from '../data/types'

export { SPECIES }

/** "guinea-pig" → "Guinea pig" */
export const speciesLabel = (s: Species) => (s[0].toUpperCase() + s.slice(1)).replace('-', ' ')

/** No vaccine records for fish, birds, reptiles and frogs. */
const NO_VACCINES: Species[] = ['fish', 'bird', 'parrot', 'turtle', 'lizard', 'snake', 'frog']
export const getsVaccines = (s: Species) => !NO_VACCINES.includes(s)

/** Species that are usually vaccinated in the US (dogs, cats, ferrets; rabbits against RHDV2). Only for these does
 *  Boo ask about shots that aren't in the app yet. A hamster or a hedgehog can still have a vaccine filed, but nobody
 *  is asked for one (COMPONENTS §61). */
const USUALLY_VACCINATED: Species[] = ['dog', 'cat', 'ferret', 'rabbit']
export const asksAboutShots = (s: Species) => USUALLY_VACCINATED.includes(s)

/** Popular breeds (kinds, for fish) per species, from Figma "Add your pet · step by step". Species without a list
 *  get only the search field. */
export const POPULAR_BREEDS: Partial<Record<Species, string[]>> = {
  dog: ['Labrador Retriever', 'Golden Retriever', 'French Bulldog', 'Beagle', 'German Shepherd', 'Poodle', 'Mixed breed'],
  hamster: ['Syrian', 'Dwarf Campbell', 'Winter White', 'Roborovski', 'Chinese'],
  fish: ['Betta', 'Goldfish', 'Clownfish', 'Guppy', 'Tetra', 'Angelfish'],
}

/** Usual kinds of care for a species, offered as ready-made reminder titles (decided Nov 30, 2026). Names only:
 *  how often is the owner's choice, because the right interval depends on the product and the vet. */
export function carePresets(s: Species): string[] {
  if (s === 'dog' || s === 'cat') return ['Flea & tick', 'Heartworm', 'Nail trim', 'Bath', 'Grooming', 'Vet checkup', 'Teeth cleaning']
  if (s === 'fish') return ['Change water', 'Clean the filter']
  if (s === 'ferret') return ['Flea & tick', 'Heartworm', 'Nail trim', 'Clean the cage', 'Vet checkup']
  // A tank, not a cage; a snake and a frog have no nails to trim (§61)
  if (s === 'snake' || s === 'frog') return ['Clean the tank', 'Vet checkup']
  if (s === 'lizard' || s === 'turtle') return ['Clean the tank', 'Nail trim', 'Vet checkup']
  if (s === 'bird' || s === 'parrot') return ['Clean the cage', 'Nail trim', 'Beak trim', 'Vet checkup']
  if (s === 'rabbit' || s === 'guinea-pig' || s === 'chinchilla') return ['Clean the cage', 'Nail trim', 'Teeth check', 'Vet checkup']
  if (s === 'other') return ['Nail trim', 'Vet checkup']
  return ['Clean the cage', 'Nail trim', 'Vet checkup']
}
