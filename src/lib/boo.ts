// Boo's shared shapes and helpers, plus the stand-in Boo (no AI): "Try a sample one" and runs without the server.
// The real Boo is src/lib/booClient.ts, which calls the server function functions/api/boo.

import type { Paper } from '../../server/boo/paper.ts'
import type { Med, Pet, PetDocument, PetRecord, Repeat, RoutineOften, Species, Task, Vaccine, WeightUnit } from '../data/types'
import { addDays, addMonths, formatDay, relative, today } from './dates'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** "once a day", "twice a day", "3 times a day" */
export const howOften = (perDay: number) => (perDay === 1 ? 'once a day' : perDay === 2 ? 'twice a day' : `${perDay} times a day`)

/** A medicine on a paper. Only one to give at home with "how often" and "how long" becomes a course. */
/** `often`/`weekdays`: on which days, when the paper says ("every other day", "Mon/Wed/Fri"); none = every day. */
export type PaperMed = { name: string; where: 'clinic' | 'home' | 'unclear'; dose: string; perDay?: number; days?: number; often?: RoutineOften; weekdays?: number[] }

/** One pet on a paper, with what was given to it. */
export type PaperPet = {
  name: string
  species: Pet['species']
  breed: string
  birthDate: string
  vaccines: { name: string; given: string; due: string }[]
  meds: PaperMed[]
  /** Fields Boo isn't sure about ("birthDate") — highlighted on the review card */
  unsure: string[]
}

export type ParsedPaper = {
  /** Every pet the paper is about, in the order they appear */
  pets: PaperPet[]
  title: string
  clinic: string
  date: string
  amount: string
  /** Everything the server read, as it came */
  source?: Paper
}

/** The sample certificate ("No paper at hand? Try a sample one"). No AI. */
export async function samplePaper(): Promise<ParsedPaper> {
  await wait(2600)
  const t = today()
  const given = addDays(t, -2)
  return {
    pets: [
      {
        name: 'Biscuit',
        species: 'dog',
        breed: 'Golden Retriever',
        birthDate: '2024-03-15',
        vaccines: [
          { name: 'Rabies (1-year)', given, due: addMonths(given, 12) },
          { name: 'DHPP', given, due: addMonths(given, 12) },
          { name: 'Bordetella', given, due: addMonths(given, 6) },
          { name: 'Leptospirosis', given, due: addDays(t, 19) },
        ],
        meds: [],
        unsure: ['birthDate'],
      },
    ],
    title: 'Vaccine certificate',
    clinic: 'Mission Bay Vet Hospital',
    date: given,
    amount: '$142.00',
  }
}

export type BooResult =
  | { kind: 'weight'; petId: string; value: number; unit: WeightUnit; text: string }
  | { kind: 'record'; petId: string; type: PetRecord['type']; title: string; text: string }
  | { kind: 'symptom'; petId: string; title: string; question: string }
  | {
      kind: 'meds'
      petId: string
      name: string
      /** The dose as said ("2 drops"); empty when only how often was said. */
      dose: string
      /** Not said: Boo asks in the review card ("For how long?", "How many times a day?"). */
      days?: number
      perDay?: number
      /** On which days, if said ("every other day", "on Mondays", "3 times a week"); not said = Boo asks. */
      often?: RoutineOften
      /** The days of the week, if said (0 = Sunday). "3 times a week" without days: Boo asks which. */
      weekdays?: number[]
      /** "3 times a week": how many days, while the days themselves are still to pick. */
      perWeek?: number
      /** Both (8b): the same course for each. */
      petIds?: string[]
    }
  /** "Remind me to book grooming on Friday at 3": a review card; the day stays empty if none was said. */
  | { kind: 'reminder'; petId: string; title: string; date?: string; time?: string; repeat?: Repeat }
  | {
      kind: 'answer'
      text: string
      /** Where it comes from (Figma 10 "Source: vaccine certificate · Paws & Claws · Nov 1, 2023"); tap opens `to`. */
      source?: { petId: string; label: string; detail?: string; to: string }
      /** A vaccine that is due: Book vet (the pet's vet) and Remind me (the open task to remind about tomorrow). */
      petId?: string
      taskId?: string
      /** A button under the answer (COMPONENTS §53): Call the vet, or Done for the one thing asked about. */
      action?: { kind: 'call'; phone: string } | { kind: 'done'; taskId: string }
    }
  /** Figma 8c: something that needs a vet today. No diagnosis, just a call and an option to save it. */
  | { kind: 'red-flag'; petId?: string; text: string }
  /** The owner is going away and says what the sitter needs: the pet's care sheet opens and reads the words there
   *  (COMPONENTS §55). Several pets: the sheet is for all of them, and each gets its own review in turn. */
  | { kind: 'trip'; petId: string; petIds: string[]; text: string }
  | { kind: 'which-pet'; candidates: string[]; text: string }
  | { kind: 'unclear'; text: string }
  /** Figma 6k: Boo heard about a new pet ("Rocky, my beagle, he's 7"). Saved only after "Looks right". */
  | { kind: 'new-pet'; name: string; species: Species; breed?: string; birthDate?: string; text: string }

// Words that tell the species, and breeds that tell it too (the fake Boo knows a few common ones).
const SPECIES_WORDS: [RegExp, Species][] = [
  [/\b(dog|puppy|pup)\b/, 'dog'],
  [/\b(cat|kitten|kitty)\b/, 'cat'],
  [/\b(rabbit|bunny)\b/, 'rabbit'],
  [/\bhamster\b/, 'hamster'],
  [/\bguinea pig\b/, 'guinea-pig'],
  [/\bparrot\b/, 'parrot'],
  [/\b(bird|budgie|canary)\b/, 'bird'],
  [/\bfish\b/, 'fish'],
  [/\b(turtle|tortoise)\b/, 'turtle'],
  [/\bferret\b/, 'ferret'],
]
const BREEDS: [string, Species][] = [
  ['Beagle', 'dog'], ['Labrador Retriever', 'dog'], ['Labrador', 'dog'], ['Golden Retriever', 'dog'], ['Poodle', 'dog'],
  ['French Bulldog', 'dog'], ['Bulldog', 'dog'], ['German Shepherd', 'dog'], ['Chihuahua', 'dog'], ['Dachshund', 'dog'],
  ['Husky', 'dog'], ['Corgi', 'dog'], ['Pug', 'dog'], ['Boxer', 'dog'], ['Shih Tzu', 'dog'],
  ['Maine Coon', 'cat'], ['Siamese', 'cat'], ['Persian', 'cat'], ['Bengal', 'cat'], ['Ragdoll', 'cat'], ['Sphynx', 'cat'], ['Tabby', 'cat'],
  ['Clownfish', 'fish'], ['Goldfish', 'fish'], ['Betta', 'fish'],
]
const NOT_NAMES = new Set(['My', 'Our', 'He', 'She', 'It', 'This', 'That', 'The', 'A', 'An', 'I', 'We', 'Meet', 'Hi', 'Hey', 'Just', 'New'])

/** "Rocky, my beagle, he's 7" → Rocky · dog · Beagle · born 7 years ago. Undefined when it isn't about a new pet. */
export function parseNewPet(text: string, pets: Pet[]): Omit<Extract<BooResult, { kind: 'new-pet' }>, 'kind' | 'text'> | undefined {
  const lower = text.toLowerCase()
  const breed = BREEDS.find(([b]) => new RegExp(`\\b${b.toLowerCase()}\\b`).test(lower))
  const species = SPECIES_WORDS.find(([re]) => re.test(lower))?.[1] ?? breed?.[1]
  const intro = /\b(my|our|new|got a|adopted)\b/.test(lower)
  if (!species && !(pets.length === 0 && intro)) return undefined

  // The name: "named Max" / "called Max" / "name is Max", else the first capitalised word that isn't a breed
  const called = text.match(/\b(?:named|called|name is|name's)\s+([A-Z][a-zA-Z'-]+)/)
  const breedWords = new Set((breed?.[0] ?? '').split(' '))
  const first = text.match(/[A-Z][a-zA-Z'-]+/g)?.find((w) => !NOT_NAMES.has(w) && !breedWords.has(w))
  const name = called?.[1] ?? first
  if (!name || pets.some((p) => p.name.toLowerCase() === name.toLowerCase())) return undefined

  // Age: "he's 7", "7 years old", "2 yrs", "5 months"
  let birthDate: string | undefined
  const months = lower.match(/(\d+)\s*(?:months?|mos?)\b/)
  const years = lower.match(/(\d+)\s*(?:years?|yrs?|y\.?o\.?)\b/) ?? lower.match(/\b(?:he|she|it)(?:'s| is)\s+(\d+)\b/)
  if (months) birthDate = addMonths(today(), -parseInt(months[1]))
  else if (years) birthDate = addMonths(today(), -12 * parseInt(years[1]))

  return { name, species: species ?? 'other', breed: breed?.[0] === 'Labrador' ? 'Labrador Retriever' : breed?.[0], birthDate }
}

export const RED_FLAGS = ['seizure', 'not breathing', 'collapsed', 'bleeding', 'poison', 'ate chocolate', 'bloated', "can't pee", 'cannot pee']

function findPets(text: string, pets: Pet[]): Pet[] {
  const lower = text.toLowerCase()
  const named = pets.filter((p) => lower.includes(p.name.toLowerCase()))
  if (named.length) return named
  if (/\bboth\b|\bcats\b/.test(lower)) return pets.filter((p) => p.species === 'cat')
  return []
}

/** "Rabies (3-year)" → "rabies"; a name in capitals (DHPP) stays as it is. */
const vaccineWord = (name: string) => {
  const short = name.split(' (')[0]
  return /[A-Z]/.test(short.slice(1)) ? short : short[0].toLowerCase() + short.slice(1)
}

/** Past: "Rocky's rabies was due on Nov 1 — that's 24 days ago. Want to book the vet?"
 *  Today or later: "Rocky's rabies is due on Dec 3 — in 1 week." */
export function vaccineAnswer(petName: string, vaccine: string, due: string): string {
  const when = formatDay(due)
  if (due < today()) return `${petName}'s ${vaccineWord(vaccine)} was due on ${when} — that's ${relative(due)}. Want to book the vet?`
  if (due === today()) return `${petName}'s ${vaccineWord(vaccine)} is due today.`
  return `${petName}'s ${vaccineWord(vaccine)} is due on ${when} — ${relative(due)}.`
}

/** The stand-in Boo: simple patterns only (VITE_BOO=fake, Storybook). */
export async function understandFake(
  text: string,
  ctx: { pets: Pet[]; vaccines: Vaccine[]; records: PetRecord[]; documents?: PetDocument[]; tasks?: Task[]; meds?: Med[] },
): Promise<BooResult> {
  await wait(900)
  const lower = text.toLowerCase().trim()

  // A new pet ("Rocky, my beagle, he's 7"): always when there are no pets yet
  const found = !lower.endsWith('?') ? parseNewPet(text, ctx.pets) : undefined
  if (found) return { kind: 'new-pet', ...found, text }
  // No pets yet and not a pet Boo could make out: never ask "which pet?" with nothing to pick
  if (!ctx.pets.length) return { kind: 'unclear', text }

  const matched = findPets(lower, ctx.pets)
  const pet = matched.length === 1 ? matched[0] : ctx.pets.length === 1 ? ctx.pets[0] : undefined

  if (RED_FLAGS.some((f) => lower.includes(f))) return { kind: 'red-flag', petId: pet?.id, text }

  // Questions
  if (lower.endsWith('?') || /^(when|what|how|did|is|has)\b/.test(lower)) {
    if (!pet) return { kind: 'which-pet', candidates: ctx.pets.map((p) => p.id), text }
    const vax = ctx.vaccines.filter((v) => v.petId === pet.id && lower.includes(v.name.split(' ')[0].toLowerCase()))
    if (vax.length && vax[0].due) {
      const v = vax[0]
      const doc = ctx.documents?.find((d) => d.id === v.documentId)
      // The open reminder task for this vaccine, if there is one (Remind me moves a copy to tomorrow)
      const task = ctx.tasks?.find((t) => t.petId === pet.id && t.kind === 'vaccine' && !t.doneAt && (t.detail === v.name || t.title.toLowerCase().includes(v.name.split(' ')[0].toLowerCase())))
      return {
        kind: 'answer',
        // Figma 10: "Rocky's rabies booster was due on Nov 1 — that's 3 days ago. Want to book the vet?"
        text: vaccineAnswer(pet.name, v.name, v.due!),
        source: {
          petId: pet.id,
          label: `Source: ${(doc?.title ?? 'Vaccine certificate').toLowerCase()}`,
          detail: doc ? [doc.clinic, formatDay(doc.date, { month: 'short', day: 'numeric', year: 'numeric' })].filter(Boolean).join(' · ') : undefined,
          to: `/pets/${pet.id}/vaccines`,
        },
        petId: pet.id,
        taskId: v.due! <= addDays(today(), 30) ? task?.id : undefined,
      }
    }
    const words = lower.replace(/[?.,!]/g, '').split(/\s+/).filter((w) => w.length > 3)
    const hit = ctx.records
      .filter((r) => r.petId === pet.id && words.some((w) => r.title.toLowerCase().includes(w)))
      .sort((a, b) => b.date.localeCompare(a.date))[0]
    if (hit) {
      return {
        kind: 'answer',
        text: `Last time: ${formatDay(hit.date, { month: 'long', day: 'numeric' })} (${relative(hit.date)}) — “${hit.title}”.`,
        source: { petId: pet.id, label: `Source: ${hit.title}`, detail: formatDay(hit.date, { month: 'short', day: 'numeric', year: 'numeric' }), to: `/pets/${pet.id}` },
      }
    }
    return { kind: 'answer', text: `I don't have that in ${pet.name}'s records yet.` }
  }

  if (!pet && matched.length !== 1) {
    if (matched.length > 1 && /\b(fed|walk|gave)\b/.test(lower)) {
      return { kind: 'which-pet', candidates: matched.map((p) => p.id), text }
    }
    return { kind: 'which-pet', candidates: (matched.length ? matched : ctx.pets).map((p) => p.id), text }
  }
  const p = pet!

  // Weight: "Cleo weighs 3.9 kg", "Tank 12 grams", "Rocky 25 lb". The unit stays as heard;
  // the sheet converts it once to the pet's unit (converting here too lost a tenth: 25 lb → 24.9 lb).
  const w = lower.match(/(\d+(?:\.\d+)?)\s*(kg|kilos?|g|grams?|lbs?|pounds?|oz|ounces?)\b/)
  if (w && /weigh|weight|kg|grams?|lbs?|pounds?|oz|ounces?/.test(lower)) {
    const u = w[2]
    const unit: WeightUnit = u.startsWith('k') ? 'kg' : u.startsWith('g') ? 'g' : u.startsWith('o') ? 'oz' : 'lb'
    return { kind: 'weight', petId: p.id, value: parseFloat(w[1]), unit, text }
  }

  // Meds course: "ear drops twice a day for 10 days"
  const course = lower.match(/(once|twice|three times|\d+ times) a day for (\d+) days?/)
  if (course) {
    const perDay = course[1] === 'once' ? 1 : course[1] === 'twice' ? 2 : course[1] === 'three times' ? 3 : parseInt(course[1])
    const name = text.replace(new RegExp(p.name, 'i'), '').split(/,|\bonce\b|\btwice\b|\bthree times\b|\d+ times/i)[0].replace(/\b(gets?|gave|give|start(ed)?|on|the|both|cats?|dogs?)\b/gi, '').replace(/\s+/g, ' ').trim()
    return { kind: 'meds', petId: p.id, name: name ? name[0].toUpperCase() + name.slice(1) : 'New medication', dose: `${course[1]} a day`, days: parseInt(course[2]), perDay, often: 'day' }
  }

  // Symptoms
  if (/threw up|vomit|diarrh|limp|cough|sneez|scratch|not eating|lethargic|itch/.test(lower)) {
    return { kind: 'symptom', petId: p.id, title: text.replace(/\.$/, ''), question: SYMPTOM_QUESTION }
  }

  // Simple records: fed, walked, note
  if (/\b(fed|walk(ed)?|gave|groom|bath|changed)\b/.test(lower)) {
    return { kind: 'record', petId: p.id, type: 'note', title: text.replace(/\.$/, ''), text }
  }

  return { kind: 'unclear', text }
}

export const RED_FLAG_NOTE = 'Boo keeps your pet’s records. It isn’t a vet.'

/** A symptom is a line in the pet's diary, not something Boo judges (COMPONENTS §62): one neutral question that
 *  fits any animal, for the record. Until Dec 11 Boo also asked whether the pet was eating; a snake that eats every
 *  two weeks made that meaningless, and a question about one sign reads as "the others don't matter". */
export const SYMPTOM_QUESTION = 'Just once?'
export const SYMPTOM_CHOICES: string[][] = [['Once', 'More than once']]
/** Records made before Dec 11 may carry an eating answer: their sheet still shows it. */
export const SYMPTOM_CHOICES_BEFORE: string[][] = [...SYMPTOM_CHOICES, ['Eating fine', 'Not eating']]

/** The picked answers as a record's detail line: "once, eating fine". */
export const answersLine = (answers: string[]) => answers.map((a) => a.toLowerCase()).join(', ')

/** The stand-in Boo for "Fill it in": every line of the care notes that gives a clock time ("Breakfast 7:30 am —
 *  1 cup") becomes an item. No AI; good enough for the demo and Storybook. */
export function routineFake(notes: string): { time?: string; title: string; detail?: string }[] {
  const items: { time?: string; title: string; detail?: string }[] = []
  for (const line of notes.split('\n')) {
    const m = line.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i)
    if (!m) continue
    let h = Number(m[1]) % 12
    if (m[3].toLowerCase() === 'pm') h += 12
    const time = `${String(h).padStart(2, '0')}:${m[2] ?? '00'}`
    const [title, ...rest] = line.replace(m[0], '').replace(/\bat\b/i, '').split(/[—,:-]/).map((x) => x.trim()).filter(Boolean)
    if (title) items.push({ time, title: title[0].toUpperCase() + title.slice(1), ...(rest.length && { detail: rest.join(', ') }) })
  }
  return items.sort((a, b) => a.time!.localeCompare(b.time!))
}

/** The stand-in for "Tell Boo about the trip": lines with a clock time become the routine, and what follows
 *  "bring", "pack" or "take" becomes the packing list. No dates. */
export function tripFake(text: string): { routine: { time?: string; title: string; detail?: string }[]; things: string[] } {
  const things = [...text.matchAll(/\b(?:bring|pack|take)\s+([^.\n]+)/gi)]
    .flatMap((m) => m[1].split(/,|\band\b/))
    .map((x) => x.replace(/\b(his|her|their|the|my)\b/gi, '').trim())
    .filter(Boolean)
    .map((x) => x[0].toUpperCase() + x.slice(1))
  return { routine: routineFake(text.replace(/\. /g, '\n')), things }
}
