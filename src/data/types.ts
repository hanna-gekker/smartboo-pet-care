// The shape of SmartBoo's data. Everything lives on the phone until the demo.

export const SPECIES = [
  'dog', 'cat', 'rabbit', 'hamster', 'guinea-pig', 'rat', 'chinchilla', 'ferret', 'hedgehog',
  'bird', 'parrot', 'fish', 'turtle', 'lizard', 'snake', 'frog', 'other',
] as const
export type Species = (typeof SPECIES)[number]

/** A pet's colour (Figma pet/*): its drawn sticker and its Pack card. Token names from Figma (pet/*); the labels are Sky, Lavender, Honey, Mint, Pink, Smoke, Cream, Ginger, Cocoa, Charcoal. */
export type PetColor = 'ocean' | 'lavender' | 'butter' | 'mint' | 'pink' | 'slate' | 'cream' | 'ginger' | 'cocoa' | 'charcoal'

export type WeightUnit = 'kg' | 'lb' | 'g' | 'oz'

export type Pet = {
  id: string
  name: string
  species: Species
  breed?: string
  birthDate?: string // YYYY-MM-DD
  /** The birthday was worked out from an age ("he's 7"), not given as a date: fine for the age, but there is
   *  no real birthday to celebrate. */
  birthApprox?: boolean
  photo?: string
  /** Frame colour, picked when the pet is added. Older pets have none and get one by their place in the list. */
  color?: PetColor
  /** Edit → Frame colour → "No frame" (Figma 14): the photo without the flower around it. */
  noFrame?: boolean
  /** lb / kg for larger pets, g / oz for small ones. */
  weightUnit: WeightUnit
  allergies: string[]
  /** What someone looking after the pet needs to know: food, walks, habits. Free text, written by the owner. */
  careNotes?: string
  /** What someone looking after the pet does (Edit → Care → Routine, or the care sheet): a box on each day it is due. */
  routine?: RoutineItem[]
  /** What goes with the pet to the sitter, ticked off while packing (the care sheet, COMPONENTS §52). */
  packing?: PackItem[]
  microchip?: string
  insurance?: string
  vet?: Vet
}

/** One thing on a pet's packing list. The owner's own things have no `key`. A thing the app put in (food from the
 *  routine, a med, the vaccine papers) is stored only once it is ticked or deleted, under its `key`. */
export type PackItem = {
  id: string
  title: string
  packed?: boolean
  /** `food`, `med:<id>`, `papers`: a thing the app put in. */
  key?: string
  /** Deleted by the owner: it does not come back. */
  off?: boolean
}

/** How often a routine item comes up: every day, every other day, once a week, or on some days of the week. */
export type RoutineOften = 'day' | 'other' | 'week' | 'days'

/** One thing in a pet's routine: "7:30 AM · Breakfast · 1 cup kibble". */
export type RoutineItem = {
  id: string
  /** "07:30". None: any time of day. */
  time?: string
  title: string
  detail?: string
  /** None: every day (routines made before Dec 2 have none). */
  often?: RoutineOften
  /** Every week (one) and Some days (several): the days of the week, 0 = Sunday … 6 = Saturday. */
  weekdays?: number[]
  /** Every other day: a day it is due on, YYYY-MM-DD; it comes back every second day from there. */
  next?: string
  /** "Feed like this": a small photo, kept as a data URL like a pet's photo. */
  photo?: string
}

/** `expense`: money spent on the pet, added by hand. A document (an invoice) can carry an amount too. */
export type RecordType = 'health' | 'meds' | 'vaccine' | 'weight' | 'document' | 'note' | 'expense'

export type PetRecord = {
  id: string
  petId: string
  type: RecordType
  date: string // YYYY-MM-DD
  /** When it was logged, "09:20". Older records have none. */
  time?: string
  title: string
  detail?: string
  value?: number // weight
  /** Money spent, in US dollars: an expense added by hand, or the total on an invoice Boo read. */
  amount?: number
  documentId?: string // a record extracted from a document links back to it
  /** What the owner told Boo, word for word (Talk or Type). Older records have none. */
  said?: string
  /** Boo's follow-up question (a symptom) and the answers the owner picked. */
  question?: string
  answers?: string[]
  /** A "Started …" record: the course of meds it started (Stop course, and Delete takes the course with it). */
  medId?: string
}

export type Vaccine = {
  id: string
  petId: string
  name: string
  given: string // YYYY-MM-DD
  due?: string // YYYY-MM-DD
  documentId?: string
}

export type Med = {
  id: string
  petId: string
  name: string
  dose: string
  start?: string // YYYY-MM-DD
  until?: string // YYYY-MM-DD
  /** On which days the doses are given (none = every day). "Every other day" counts from `start`. */
  often?: RoutineOften
  /** Every week / Some days: 0 = Sunday … 6 = Saturday. */
  weekdays?: number[]
}

/** `reminder`: something the owner asked to be reminded of (by hand, or "remind me to…"). */
export type TaskKind = 'vaccine' | 'med' | 'lab' | 'insurance' | 'chore' | 'vet' | 'reminder'

/** How often a reminder comes back. The next one is counted from the day it was actually done. */
export type Repeat = 'day' | 'other' | 'week' | 'month' | 'year'

export type Task = {
  id: string
  petId: string
  kind: TaskKind
  title: string
  detail?: string // e.g. dose
  /** A vaccine task: the vaccine's name as on the paper, e.g. "Rabies (3-year)". Older tasks have none; their title is the name. */
  vaccine?: string
  date: string // YYYY-MM-DD
  time?: string // HH:mm
  doneAt?: string // ISO time when crossed out
  /** A repeating reminder: when this one is done (or skipped), the next is made, counted from that day. */
  repeat?: Repeat
  /** ISO time when the owner chose Skip: it stays on its day, greyed, and is no longer asked for. */
  skippedAt?: string
  remind?: boolean
  /** A dose of a course of meds: which course. Older tasks have none and are matched by the medicine's name. */
  medId?: string
}

export type PetDocument = {
  id: string
  petId: string
  title: string
  clinic?: string
  date: string // YYYY-MM-DD
  fileName?: string
}

/** A vet: the one in a pet's profile, or one added in Settings (emergency or specialist). */
export type Vet = { name: string; clinic?: string; phone: string }

/** Settings → Your profile (Figma 18a). */
export type Owner = { name: string; phone: string; email?: string; photo?: string }

export type Theme = 'system' | 'light' | 'dark'

export type Settings = {
  remindDaysBefore: number
  booConsent: boolean
  gapHintHiddenUntil?: string // YYYY-MM-DD
  owner?: Owner
  /** Vets added in Settings → "Add a vet" (the primary vet comes from the pets' profiles). */
  vets?: Vet[]
  /** Daily tasks summary time, HH:mm, or 'off'. Missing = 8:00 AM (Figma 18). */
  dailyTime?: string
  /** Appearance. Missing = follow the phone. */
  theme?: Theme
  /** An anonymous id made once, sent to Boo's server only for its daily limit. */
  deviceId?: string
  /** The days away set on the care sheet (COMPONENTS §56): kept until the trip is over, then cleared together
   *  with the packing lists' ticks. */
  away?: { from: string; to: string }
  /** The day of the last Export backup (YYYY-MM-DD), and until when Boo's reminder about it is put off (§58). */
  lastBackupAt?: string
  backupHintHiddenUntil?: string
  /** The language the owner talks to Boo in, as a locale ("ru-RU"; COMPONENTS §63). Missing = English (US). */
  speechLanguage?: string
}

export type AppData = {
  version: 1
  pets: Pet[]
  records: PetRecord[]
  vaccines: Vaccine[]
  meds: Med[]
  tasks: Task[]
  documents: PetDocument[]
  settings: Settings
}
