// The real Boo: sends a paper or a phrase to the server function (functions/api/boo, Claude) and turns the
// answer into the shapes the Boo sheet already shows. Claude only reads and classifies; what to save and
// every answer's wording and dates come from here and from the app's own records.
// VITE_BOO=fake (or Storybook) uses the stand-in Boo in boo.ts instead.

import { Capacitor } from '@capacitor/core'
import type { Paper } from '../../server/boo/paper.ts'
import type { Phrase, PhraseContext } from '../../server/boo/phrase.ts'
import type { Routine } from '../../server/boo/routine.ts'
import type { Trip } from '../../server/boo/trip.ts'
import { useApp } from '../data/useApp'
import type { Pet, RoutineOften, Species } from '../data/types'
import { RED_FLAGS, routineFake, tripFake, understandFake, vaccineAnswer, type BooResult, type PaperPet, type ParsedPaper } from './boo'
import { ageAnswer, allergiesAnswer, dueAnswer, givenAnswer, insuranceAnswer, medsAnswer, microchipAnswer, shotsAnswer, spentAnswer, taskAnswer, vetAnswer, weightAnswer, type Answer } from './booAnswers'
import { BooPaperError } from './booErrors'
import { currentVaccines } from './vaccines'
import { addDays, addMonths, formatDay, relative, today } from './dates'

/** The web version calls its own origin; the iPhone app calls the web version's function. */
const BOO_URL = Capacitor.isNativePlatform() ? 'https://smartboo-pet-care.pages.dev/api/boo' : '/api/boo'
const FAKE = import.meta.env.VITE_BOO === 'fake'

/** Boo's "how often" as the app keeps it; nothing when it wasn't said. A named day list without a kind is Some days. */
const OFTEN_OF: Record<string, RoutineOften> = { 'every day': 'day', 'every other day': 'other', 'every week': 'week', 'some days': 'days' }
const WEEKDAY_OF = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
function oftenFrom(often?: string, weekdays: string[] = []): { often?: RoutineOften; weekdays?: number[] } {
  const days = [...new Set(weekdays.map((d) => WEEKDAY_OF.indexOf(d)).filter((d) => d >= 0))].sort()
  const kind = (often && OFTEN_OF[often]) || (days.length ? 'days' : undefined)
  if (!kind) return {}
  // Every week is one day; more named days make it Some days
  const k = kind === 'week' && days.length > 1 ? 'days' : kind
  return { often: k, ...((k === 'week' || k === 'days') && days.length && { weekdays: days }) }
}
const MAX_SIDE = 2000 // px: plenty for reading a paper, and small enough to send quickly
const MAX_PDF = 8 * 1024 * 1024

/** An anonymous id, made once and kept in Settings. Only for the server's daily limit. */
function deviceId() {
  const { settings, updateSettings } = useApp.getState()
  if (settings.deviceId) return settings.deviceId
  const id = crypto.randomUUID()
  updateSettings({ deviceId: id })
  return id
}

async function ask<T>(body: object): Promise<T> {
  if (!navigator.onLine) throw new BooPaperError('offline')
  let res: Response
  try {
    res = await fetch(BOO_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Boo-Device': deviceId() }, body: JSON.stringify(body) })
  } catch {
    throw new BooPaperError(navigator.onLine ? 'failed' : 'offline')
  }
  if (res.status === 429) throw new BooPaperError('limit')
  if (!res.ok) throw new BooPaperError('failed')
  return res.json() as Promise<T>
}

// --- Papers ---

/** The title Boo gives a paper of each kind (the paper's kind is read back from it: see paperIcon). */
export const PAPER_TITLES: Record<Paper['kind'], string> = {
  'vaccine certificate': 'Vaccine certificate',
  invoice: 'Invoice',
  'visit summary': 'Visit summary',
  'lab results': 'Lab results',
  prescription: 'Prescription',
  'other vet paper': 'Vet paper',
  'not a vet paper': 'Vet paper',
}

/** Reads a vet paper. A photo is made smaller first; a PDF goes as it is. */
export async function readPaper(file: File): Promise<ParsedPaper> {
  const { mediaType, data } = await prepare(file)
  const { paper } = await ask<{ paper: Paper }>({ type: 'paper', mediaType, data })
  if (paper.readable === 'too blurry') throw new BooPaperError('blurry')
  if (paper.kind === 'not a vet paper' || !paper.pets.length) throw new BooPaperError('not-paper')
  const date = paper.visitDate ?? paper.pets.flatMap((p) => p.vaccines).find((v) => v.given)?.given ?? today()
  return {
    pets: paper.pets.map((pet, i): PaperPet => ({
      name: pet.name ?? '',
      species: (pet.species ?? 'other') as Species,
      breed: pet.breed ?? '',
      birthDate: pet.birthDate ?? '',
      // A vaccine without a "given" date can't be filed; it stays on the paper
      vaccines: pet.vaccines.filter((v) => v.given).map((v) => ({ name: v.name, given: v.given!, due: v.due ?? '' })),
      meds: pet.meds.map((m) => ({
        name: m.name,
        where: m.where === 'given at the clinic' ? 'clinic' : m.where === 'to give at home' ? 'home' : 'unclear',
        dose: m.dose ?? '',
        ...(m.perDay && m.perDay > 0 && { perDay: m.perDay }),
        ...(m.days && m.days > 0 && { days: m.days }),
        ...oftenFrom(m.often, m.weekdays),
      })),
      unsure: paper.unsure.filter((f) => f.startsWith(`pets[${i}].`)).map((f) => f.slice(`pets[${i}].`.length)),
    })),
    title: PAPER_TITLES[paper.kind],
    clinic: paper.clinic ?? '',
    date,
    amount: paper.amount ?? '',
    source: paper,
  }
}

/** The paper as it is sent and kept: a photo made smaller (JPEG), a PDF as it is. */
export async function prepare(file: File): Promise<{ mediaType: string; data: string }> {
  if (file.type === 'application/pdf') {
    if (file.size > MAX_PDF) throw new BooPaperError('failed')
    return { mediaType: 'application/pdf', data: await base64(file) }
  }
  if (!file.type.startsWith('image/')) throw new BooPaperError('not-paper')
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) throw new BooPaperError('not-paper')
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85))
  if (!blob) throw new BooPaperError('not-paper')
  return { mediaType: 'image/jpeg', data: await base64(blob) }
}

const base64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(new BooPaperError('not-paper'))
    reader.readAsDataURL(blob)
  })

// --- Phrases ---

type Ctx = Parameters<typeof understandFake>[1]

/** What a phrase is about. Throws BooPaperError ('offline' | 'limit' | 'failed') when Boo can't be asked. */
export async function understand(text: string, ctx: Ctx): Promise<BooResult> {
  return (await understandAll(text, ctx)).result
}

/** The same, for a phrase that may say several things at once ("Rocky weighs 25 lb and remind me to book grooming"):
 *  the first thing as a result, and the others as phrases of their own, to be read one after another (COMPONENTS §54).
 *  `before`: what the owner said just before, while Boo was open, so "and Cleo?" can be understood (§57). */
export async function understandAll(text: string, ctx: Ctx, before?: string): Promise<{ result: BooResult; /** The owner's words for this first thing */ said: string; more: string[] }> {
  // Answers come from the vaccines as they stand now (an older entry of the same vaccine is history)
  ctx = { ...ctx, vaccines: ctx.pets.flatMap((p) => currentVaccines(ctx.vaccines, p.id)) }
  if (FAKE) return { result: await understandFake(text, ctx), said: text, more: [] }
  const lower = text.toLowerCase()
  const named = ctx.pets.filter((p) => new RegExp(`\\b${p.name.toLowerCase()}\\b`).test(lower))

  // Red flags don't wait for the AI (and work offline): a fixed list, checked here first
  if (RED_FLAGS.some((f) => lower.includes(f))) return { result: { kind: 'red-flag', petId: named.length === 1 ? named[0].id : ctx.pets.length === 1 ? ctx.pets[0].id : undefined, text }, said: text, more: [] }

  const context: PhraseContext = {
    today: today(),
    pets: ctx.pets.map((p) => ({ id: p.id, name: p.name, species: p.species, ...(p.breed && { breed: p.breed }) })),
    vaccines: ctx.vaccines.slice(-200).map((v) => ({ id: v.id, petId: v.petId, name: v.name, ...(v.given && { given: v.given }), ...(v.due && { due: v.due }) })),
    records: [...ctx.records].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 150).map((r) => ({ id: r.id, petId: r.petId, date: r.date, type: r.type, title: r.title })),
    // The rest of the picture: what is still to do (soonest first), and the meds being given now
    // (and what was checked off today, for "did I give him his drops?")
    tasks: [
      ...(ctx.tasks ?? []).filter((t) => t.doneAt && t.date === today()).slice(0, 20),
      ...(ctx.tasks ?? [])
        .filter((t) => !t.doneAt && !t.skippedAt)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 150),
    ].map((t) => ({ id: t.id, petId: t.petId, date: t.date, ...(t.time && { time: t.time }), title: t.title, ...(t.doneAt && { done: true }) })),
    meds: (ctx.meds ?? []).filter((m) => !m.until || m.until >= today()).slice(0, 60).map((m) => ({ id: m.id, petId: m.petId, name: m.name })),
  }
  const { phrase } = await ask<{ phrase: Phrase }>({ type: 'phrase', text, context, ...(before && { before: before.slice(0, 1000) }) })
  // Several things: the fields are about the first one, and so are the owner's words kept with it
  const parts = phrase.parts ?? []
  return { result: toResult(phrase, parts[0] ?? text, ctx), said: parts[0] ?? text, more: parts.slice(1, 3) }
}

function toResult(p: Phrase, text: string, ctx: Ctx): BooResult {
  const pet: Pet | undefined = p.petIds.length === 1 ? ctx.pets.find((x) => x.id === p.petIds[0]) : undefined
  const needsPet = ['weight', 'record', 'symptom', 'meds', 'reminder', 'question', 'trip'].includes(p.kind)
  // "What's due this week?" is about every pet (or the ones named): no "which one?"
  if (p.kind === 'question' && p.question?.topics[0] === 'due' && p.petIds.length !== 1 && ctx.pets.length) {
    const asked = ctx.pets.filter((x) => p.petIds.includes(x.id))
    return { kind: 'answer', ...dueAnswer(asked.length ? asked : ctx.pets, ctx.tasks ?? [], p.question.period) }
  }
  // Never guess a pet: anything about a pet that isn't clear goes back as "which one?" (a course of meds can be
  // for several pets at once; a note for two pets is picked with "Both" in the sheet)
  if (p.kind === 'which-pet' || (needsPet && !pet && !((p.kind === 'meds' || p.kind === 'trip') && p.petIds.length > 1))) {
    if (!ctx.pets.length) return { kind: 'unclear', text }
    return { kind: 'which-pet', candidates: p.petIds.length ? p.petIds : ctx.pets.map((x) => x.id), text }
  }

  switch (p.kind) {
    case 'new-pet': {
      if (!p.newPet) return { kind: 'unclear', text }
      const { name, species, breed, ageYears, ageMonths } = p.newPet
      const birthDate = ageMonths ? addMonths(today(), -ageMonths) : ageYears ? addMonths(today(), -12 * ageYears) : undefined
      return { kind: 'new-pet', name, species, breed: breed ?? undefined, birthDate, text }
    }
    case 'weight':
      return p.weight ? { kind: 'weight', petId: pet!.id, value: p.weight.value, unit: p.weight.unit, text } : { kind: 'unclear', text }
    case 'record':
      return { kind: 'record', petId: pet!.id, type: 'note', title: p.record?.title ?? text.replace(/\.$/, ''), text }
    case 'symptom':
      return { kind: 'symptom', petId: pet!.id, title: p.symptom?.title ?? text.replace(/\.$/, ''), question: p.symptom?.question ?? `Just once? Is ${pet!.name} eating normally?` }
    case 'meds': {
      // A course needs how often and how long; what the phrase doesn't say, Boo asks in the review card (never guesses)
      if (!p.meds?.name) return { kind: 'unclear', text }
      const { name, dose, perDay, days, often, weekdays, perWeek } = p.meds
      const on = oftenFrom(often, weekdays)
      return {
        kind: 'meds',
        petId: pet?.id ?? p.petIds[0],
        // "ear drops" → "Ear drops", as a title
        name: name[0].toUpperCase() + name.slice(1),
        dose: dose ?? '',
        ...(perDay && perDay > 0 && { perDay }),
        ...(days && days > 0 && { days }),
        ...on,
        // "3 times a week" with no days named: Boo asks which (a week has at most 7)
        ...(on.often === 'days' && !on.weekdays && perWeek > 0 && perWeek < 7 && { perWeek }),
        ...(p.petIds.length > 1 && { petIds: p.petIds }),
      }
    }
    case 'reminder': {
      if (!p.reminder?.title) return { kind: 'unclear', text }
      // Only a real day and time are kept; anything else stays empty for the owner to fill in
      const date = p.reminder.date && /^\d{4}-\d{2}-\d{2}$/.test(p.reminder.date) ? p.reminder.date : undefined
      const time = p.reminder.time && /^\d{2}:\d{2}$/.test(p.reminder.time) ? p.reminder.time : undefined
      return { kind: 'reminder', petId: pet!.id, title: p.reminder.title, date, time, repeat: p.reminder.repeat && p.reminder.repeat !== 'none' ? p.reminder.repeat : undefined }
    }
    case 'trip':
      return { kind: 'trip', petId: pet?.id ?? p.petIds[0], petIds: p.petIds, text }
    case 'question':
      return answer(p, pet!, ctx)
    case 'red-flag':
      return { kind: 'red-flag', petId: pet?.id, text }
    default:
      return { kind: 'unclear', text }
  }
}

/** Boo's answer, written from the records Claude pointed to (Figma 10). Dates never come from the AI. */
function answer(p: Phrase, pet: Pet, ctx: Ctx): BooResult {
  // The whole picture (COMPONENTS §53): the app writes these from its own records, one per thing asked
  const q = p.question
  const tasks = ctx.tasks ?? []
  const pointed = tasks.filter((t) => q?.taskIds.includes(t.id) && t.petId === pet.id)
  const next = pointed.filter((t) => !t.doneAt && !t.skippedAt).sort((a, b) => a.date.localeCompare(b.date))[0]
  const whole = [...new Set(q?.topics ?? [])]
    .slice(0, 3)
    .map((topic): Answer | undefined => {
      switch (topic) {
        case 'due':
          return dueAnswer([pet], tasks, q!.period)
        case 'task':
          return next && taskAnswer(pet, next)
        case 'given':
          return givenAnswer(pet, pointed, tasks)
        case 'meds':
          return medsAnswer(pet, ctx.meds ?? [], tasks)
        case 'weight':
          return weightAnswer(pet, ctx.records)
        case 'allergies':
          return allergiesAnswer(pet)
        case 'vet':
          return vetAnswer(pet)
        case 'insurance':
          return insuranceAnswer(pet)
        case 'spent':
          return spentAnswer(pet, ctx.records)
        case 'shots':
          return shotsAnswer(pet, ctx.vaccines)
        case 'age':
          return ageAnswer(pet)
        case 'microchip':
          return microchipAnswer(pet)
        default:
          return undefined
      }
    })
    .filter((a): a is Answer => !!a)
  // Two things asked: both answers, one after the other; the source and the button of the first that has one
  if (whole.length) return { kind: 'answer', text: whole.map((a) => a.text).join(' '), source: whole.find((a) => a.source)?.source, action: whole.find((a) => a.action)?.action }
  const v = ctx.vaccines.find((x) => p.question?.vaccineIds.includes(x.id) && x.petId === pet.id && x.due)
  if (v?.due) {
    const doc = ctx.documents?.find((d) => d.id === v.documentId)
    const word = v.name.split(' ')[0].toLowerCase()
    const task = ctx.tasks?.find((t) => t.petId === pet.id && t.kind === 'vaccine' && !t.doneAt && (t.detail === v.name || t.title.toLowerCase().includes(word)))
    return {
      kind: 'answer',
      text: vaccineAnswer(pet.name, v.name, v.due),
      source: {
        petId: pet.id,
        label: `Source: ${(doc?.title ?? 'Vaccine certificate').toLowerCase()}`,
        detail: doc ? [doc.clinic, formatDay(doc.date, { month: 'short', day: 'numeric', year: 'numeric' })].filter(Boolean).join(' · ') : undefined,
        to: `/pets/${pet.id}/vaccines`,
      },
      petId: pet.id,
      taskId: v.due <= addDays(today(), 30) ? task?.id : undefined,
    }
  }
  const hit = ctx.records.filter((r) => p.question?.recordIds.includes(r.id) && r.petId === pet.id).sort((a, b) => b.date.localeCompare(a.date))[0]
  if (hit) {
    return {
      kind: 'answer',
      text: `Last time: ${formatDay(hit.date, { month: 'long', day: 'numeric' })} (${relative(hit.date)}) — “${hit.title}”.`,
      source: { petId: pet.id, label: `Source: ${hit.title}`, detail: formatDay(hit.date, { month: 'short', day: 'numeric', year: 'numeric' }), to: `/pets/${pet.id}` },
    }
  }
  return { kind: 'answer', text: `I don't have that in ${pet.name}'s records yet.` }
}

// --- Daily routine from care notes ---

export type RoutineSuggestion = { time?: string; title: string; detail?: string }

/** Boo picks the everyday things out of a pet's care notes (Edit → Care → Daily routine → Fill it in). Only what
 *  the notes say; the owner checks each one before it is saved. Throws BooPaperError when Boo can't be asked. */
export async function routineFromNotes(notes: string, pet: Pick<Pet, 'name' | 'species'>): Promise<RoutineSuggestion[]> {
  if (FAKE) return routineFake(notes)
  const { routine } = await ask<{ routine: Routine }>({ type: 'routine', notes: notes.slice(0, 2000), pet: { name: pet.name, species: pet.species } })
  return routine.items.map((i) => ({ title: i.title, ...(i.time && { time: i.time }), ...(i.detail && { detail: i.detail }) }))
}

// --- A care sheet from what the owner says about a trip ---

export type TripFind = {
  /** The days away, when both were said. */
  stay?: { from: string; to: string }
  routine: (RoutineSuggestion & { often?: RoutineOften; weekdays?: number[] })[]
  things: string[]
}

/** Boo sorts what the owner said about a trip into the days away, the routine and the packing list (the care sheet →
 *  "Tell Boo about the trip…", COMPONENTS §52). Only what was said; the owner checks every line before it is saved.
 *  Throws BooPaperError when Boo can't be asked. */
export async function tripFromWords(text: string, pet: Pick<Pet, 'name' | 'species'>): Promise<TripFind> {
  if (FAKE) return tripFake(text)
  const { trip } = await ask<{ trip: Trip }>({ type: 'trip', text: text.slice(0, 2000), today: today(), pet: { name: pet.name, species: pet.species } })
  return {
    ...(trip.from && trip.to && { stay: { from: trip.from, to: trip.to } }),
    routine: trip.routine.map((i) => {
      const o = oftenFrom(i.often, i.weekdays)
      // Every week and Some days need their days: without them the item stays Every day, for the owner to set
      const needsDays = (o.often === 'week' || o.often === 'days') && !o.weekdays?.length
      return { title: i.title, ...(i.time && { time: i.time }), ...(i.detail && { detail: i.detail }), ...(!needsDays && o.often && o.often !== 'day' && o) }
    }),
    things: trip.things.map((x) => x.title),
  }
}
