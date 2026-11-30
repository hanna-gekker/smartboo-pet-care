// The pet sitter's care sheet (Share → Pet sitter): for the days you are away, what to do for each pet, with a box
// per day to tick — Figma "Care sheet · Letter" (✏️ Drafts, Nov 30). One builder for the preview and the PDF.
//
// Rows come from three places:
//  - the pet's Daily routine (Edit → Care): every day;
//  - a course of meds during the stay, at the times its doses are set for: on the days of the course;
//  - anything else due during the stay (a reminder, a monthly flea tube, a vet visit, a repeating chore): only on
//    its own day(s). Not the owner's insurance claims.

import type { AppData, Pet, Task } from '../data/types'
import { isDoseOf } from '../data/useApp'
import { addDays, ageShort, daysBetween, formatDay, formatTime } from './dates'
import { formatPhone } from './phone'
import { speciesLabel } from './species'

/** The longest stay a care sheet covers (four pages of a week each per pet). */
export const MAX_DAYS = 28

export type CareRow = { time?: string; title: string; detail?: string; /** a box on each of these days (indexes into `days`) */ on: boolean[] }
export type CareGroup = { title: string; rows: CareRow[] }
export type CarePet = { pet: Pet; line: string; allergies: string[]; notes: string[]; groups: CareGroup[] }
export type CareContact = { name: string; phone?: string }
export type CareSheet = { from: string; to: string; days: string[]; pets: CarePet[]; contacts: CareContact[] }

/** "Fri, Dec 5 – Tue, Dec 9, 2026" */
export function stayLabel(from: string, to: string): string {
  const a = formatDay(from, { weekday: 'short', month: 'short', day: 'numeric' })
  const b = formatDay(to, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
  return from === to ? b : `${a} – ${b}`
}

/** All the days from `from` to `to`, both included. */
export function stayDays(from: string, to: string): string[] {
  const n = Math.min(MAX_DAYS, Math.max(0, daysBetween(from, to)) + 1)
  return Array.from({ length: n }, (_, i) => addDays(from, i))
}

/** The days a task falls on during the stay: its own day, and for a repeating one each time it comes back. */
function taskDays(task: Task, days: string[]): boolean[] {
  const on = days.map(() => false)
  if (!days.length) return on
  let d = task.date
  const last = days[days.length - 1]
  for (let guard = 0; d <= last && guard < 400; guard++) {
    const i = days.indexOf(d)
    if (i >= 0) on[i] = true
    if (!task.repeat) break
    d = task.repeat === 'day' ? addDays(d, 1) : task.repeat === 'week' ? addDays(d, 7) : task.repeat === 'month' ? addMonth(d, 1) : addMonth(d, 12)
  }
  return on
}
const addMonth = (day: string, n: number) => {
  const [y, m, dd] = day.split('-').map(Number)
  const date = new Date(y, m - 1 + n, dd)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** Morning before noon, Afternoon before 5 PM, then Evening; a row without a time goes under Any time. */
const partOfDay = (time?: string) => (!time ? 'Any time' : time < '12:00' ? 'Morning' : time < '17:00' ? 'Afternoon' : 'Evening')
const PARTS = ['Morning', 'Afternoon', 'Evening', 'Any time']

export function buildCareSheet(petIds: string[], from: string, to: string, data: AppData): CareSheet {
  const days = stayDays(from, to)
  const last = days[days.length - 1] ?? from
  const pets = petIds.map((id) => data.pets.find((p) => p.id === id)).filter((p): p is Pet => !!p)

  const carePets: CarePet[] = pets.map((p) => {
    const daily: CareRow[] = []
    // The routine: every day
    for (const r of p.routine ?? []) daily.push({ time: r.time, title: r.title, detail: r.detail, on: days.map(() => true) })
    // A course of meds (it has an end: a dose every day until then) during the stay, at each time a dose is set for,
    // on the days of the course. Meds with no end (a monthly flea tube) come in below, on the days they are due.
    const courses = data.meds.filter((x) => x.petId === p.id && x.until && x.until >= from && (!x.start || x.start <= last))
    for (const m of courses) {
      const times = [...new Set(data.tasks.filter((x) => isDoseOf(x, m) && x.time).map((x) => x.time!))].sort()
      const on = days.map((d) => (!m.start || d >= m.start) && (!m.until || d <= m.until))
      for (const time of times.length ? times : [undefined]) daily.push({ time, title: m.name, detail: m.dose, on })
    }
    // Anything else due during the stay, on its own day(s)
    const once: CareRow[] = data.tasks
      // Not the owner's own paperwork (an insurance claim), not a dose of a course already in the rows above
      .filter((x) => x.petId === p.id && x.kind !== 'insurance' && !courses.some((m) => isDoseOf(x, m)) && !x.doneAt && !x.skippedAt)
      .map((x) => ({ time: x.time, title: x.title, detail: x.detail, on: taskDays(x, days) }))
      .filter((r) => r.on.some(Boolean))

    const byTime = (a: CareRow, b: CareRow) => (a.time ?? '99').localeCompare(b.time ?? '99')
    const groups: CareGroup[] = PARTS.map((title) => ({ title, rows: daily.filter((r) => partOfDay(r.time) === title).sort(byTime) })).filter((g) => g.rows.length)
    if (once.length) groups.push({ title: 'While you’re away', rows: once.sort((a, b) => a.on.indexOf(true) - b.on.indexOf(true) || byTime(a, b)) })

    return {
      pet: p,
      line: [speciesLabel(p.species), p.breed, ageShort(p.birthDate), lastWeight(p, data), p.microchip && `Chip ${p.microchip}`].filter(Boolean).join(' · '),
      allergies: p.allergies,
      notes: (p.careNotes ?? '').split('\n').map((l) => l.trim()).filter(Boolean),
      groups,
    }
  })

  // The vets of these pets and the ones added in Settings (the emergency clinic), then the owner
  const vets = [...new Map([...pets.filter((p) => p.vet).map((p) => p.vet!), ...(data.settings.vets ?? [])].map((v) => [v.name, v])).values()]
  const owner = data.settings.owner
  const contacts: CareContact[] = [
    ...vets.map((v) => ({ name: [v.name, v.clinic].filter(Boolean).join(' · '), phone: v.phone ? formatPhone(v.phone) : undefined })),
    ...(owner?.name ? [{ name: `${owner.name} (owner)`, phone: owner.phone ? formatPhone(owner.phone) : undefined }] : []),
  ]
  return { from, to, days, pets: carePets, contacts }
}

function lastWeight(p: Pet, data: AppData): string | undefined {
  const w = data.records.filter((r) => r.petId === p.id && r.type === 'weight' && r.value !== undefined).sort((a, b) => b.date.localeCompare(a.date))[0]
  return w ? `${w.value} ${p.weightUnit}` : undefined
}

/** "7:30 AM" or "" */
export const rowTime = (r: CareRow) => (r.time ? formatTime(r.time) : '')
