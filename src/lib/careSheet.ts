// The pet sitter's care sheet (Share → Pet sitter) — Figma "Pet sitter · care sheet 2.0" (✏️ Drafts, Dec 1),
// COMPONENTS §50. One builder for the screen and the PDF.
//
// Without dates it is a plain instruction: the routine in its groups (Every day, Every other day, Every week, Some
// days), the meds being given now, good to know, who to call. With the days you are away, every row gets a box on
// each day it is due, and the things due in those days (a reminder, a monthly flea tube, a vet visit) are added
// under "While you're away". Not the owner's insurance claims.

import type { AppData, Med, Pet, RoutineItem, Task } from '../data/types'
import { isDoseOf } from '../data/useApp'
import { addDays, addMonths, ageShort, daysBetween, formatDay, formatTime, today } from './dates'
import { formatPhone } from './phone'
import { packingRows, type PackRow } from './packing'
import { byTime, dueOn, groupRoutine, oftenLabel, weekdaysLabel, whenLabel } from './routine'
import { speciesLabel } from './species'

/** The longest stay a care sheet covers (four pages of a week each per pet). */
export const MAX_DAYS = 28

export type CareRow = {
  /** The line over the title: "7:30 AM", "Sundays · 10 AM", "Sun, Dec 7", "9 AM · Every day". */
  when: string
  time?: string
  title: string
  detail?: string
  photo?: string
  /** With dates: is it due on each day (indexes into `days`)? Empty without dates. */
  on: boolean[]
  /** The routine item behind the row (tap → edit it). */
  item?: RoutineItem
}
export type CareGroup = { title: string; rows: CareRow[] }
export type CarePet = {
  pet: Pet
  line: string
  allergies: string[]
  notes: string[]
  /** The routine's groups, then "While you're away" (with dates). */
  groups: CareGroup[]
  /** Meds now: courses and daily meds. */
  meds: CareRow[]
  /** What goes with the pet (COMPONENTS §52). */
  packing: PackRow[]
}
export type CareContact = { name: string; phone?: string }
export type CareSheet = { from?: string; to?: string; days: string[]; pets: CarePet[]; contacts: CareContact[] }

export const AWAY = 'While you’re away'

/** "Fri, Dec 5 – Tue, Dec 9, 2026" (`year: false`: without the year) */
export function stayLabel(from: string, to: string, year = true): string {
  const a = formatDay(from, { weekday: 'short', month: 'short', day: 'numeric' })
  const b = formatDay(to, { weekday: 'short', month: 'short', day: 'numeric', year: year ? 'numeric' : undefined })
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
    d = task.repeat === 'day' ? addDays(d, 1) : task.repeat === 'other' ? addDays(d, 2) : task.repeat === 'week' ? addDays(d, 7) : task.repeat === 'month' ? addMonths(d, 1) : addMonths(d, 12)
  }
  return on
}

/** The dose without how often, when the line over it gives the times: "16 mg · daily" → "16 mg", "4 drops, twice a day"
 *  → "4 drops". Without times, "twice a day" is the only place that says it, so it stays. */
const HOW_OFTEN = /[\s,]*(?:(?:once|twice|three times|\d+ times)\s+)?(?:a|per|every)\s+day$|[\s,]*daily$/i
const doseOnly = (dose: string, timed: boolean) => {
  const d = dose.split(' · ')[0]
  return (timed ? d.replace(HOW_OFTEN, '') : d).trim()
}

/** A med being given while the sheet is in use: a course (it has an end), or one whose doses come back (every day,
 *  every other day, on some days of the week). Not one given once a month (a flea tube): that is under While you're away. */
function medsNow(p: Pet, data: AppData, first: string, last: string): Med[] {
  return data.meds.filter((m) => {
    if (m.petId !== p.id || (m.until && m.until < first) || (m.start && m.start > last)) return false
    return !!m.until || data.tasks.some((t) => isDoseOf(t, m) && (t.repeat === 'day' || t.repeat === 'other' || t.repeat === 'week'))
  })
}

export function buildCareSheet(petIds: string[], from: string | undefined, to: string | undefined, data: AppData): CareSheet {
  const days = from && to ? stayDays(from, to) : []
  const first = from ?? today()
  const last = days[days.length - 1] ?? first
  const pets = petIds.map((id) => data.pets.find((p) => p.id === id)).filter((p): p is Pet => !!p)

  const carePets: CarePet[] = pets.map((p) => {
    const groups: CareGroup[] = groupRoutine(p.routine ?? []).map((g) => ({
      title: g.label,
      rows: g.items.map((item) => ({ when: whenLabel(item), time: item.time, title: item.title, detail: item.detail, photo: item.photo, item, on: days.map((d) => dueOn(item, d)) })),
    }))

    // Meds now, at each time a dose is set for, on the days of the course
    const meds = medsNow(p, data, first, last)
    const medRows: CareRow[] = meds.map((m) => {
      const times = [...new Set(data.tasks.filter((x) => isDoseOf(x, m) && x.time).map((x) => x.time!))].sort()
      const often = { often: m.often, weekdays: m.weekdays, next: m.start }
      const at = times.map(formatTime).join(', ')
      return {
        // "8 AM, 8 PM · Every day", "8 AM · Every other day", "Mon, Wed, Fri · 8 AM, 8 PM"
        when: weekdaysLabel(often) ? [weekdaysLabel(often), at].filter(Boolean).join(' · ') : [at, oftenLabel(often)].filter(Boolean).join(' · '),
        time: times[0],
        title: [m.name, doseOnly(m.dose, times.length > 0)].filter(Boolean).join(' '),
        detail: m.until ? `until ${formatDay(m.until)}` : undefined,
        on: days.map((d) => (!m.start || d >= m.start) && (!m.until || d <= m.until) && dueOn(often, d)),
      }
    })

    // With dates: anything else due during the stay, on its own day(s). Not the owner's own paperwork (an insurance
    // claim), not a dose of a med already in Meds now.
    if (days.length) {
      const away: CareRow[] = data.tasks
        .filter((x) => x.petId === p.id && x.kind !== 'insurance' && !meds.some((m) => isDoseOf(x, m)) && !x.doneAt && !x.skippedAt)
        .map((x) => {
          const on = taskDays(x, days)
          const once = on.filter(Boolean).length === 1
          const when = [once && formatDay(days[on.indexOf(true)], { weekday: 'short', month: 'short', day: 'numeric' }), x.time && formatTime(x.time)].filter(Boolean).join(' · ')
          return { when, time: x.time, title: x.title, detail: x.detail, on }
        })
        .filter((r) => r.on.some(Boolean))
        .sort((a, b) => a.on.indexOf(true) - b.on.indexOf(true) || byTime(a, b))
      if (away.length) groups.push({ title: AWAY, rows: away })
    }

    return {
      pet: p,
      line: [speciesLabel(p.species), p.breed, ageShort(p.birthDate), lastWeight(p, data), p.microchip && `Chip ${p.microchip}`].filter(Boolean).join(' · '),
      allergies: p.allergies,
      notes: (p.careNotes ?? '').split('\n').map((l) => l.trim()).filter(Boolean),
      groups,
      meds: medRows,
      packing: packingRows(p, data, days.length, meds.map((m, i) => ({ id: m.id, title: medRows[i].title }))),
    }
  })

  // The vets of these pets and the ones added in Settings (the emergency clinic), then the owner
  const vets = [...new Map([...pets.filter((p) => p.vet).map((p) => p.vet!), ...(data.settings.vets ?? [])].map((v) => [v.name, v])).values()]
  const owner = data.settings.owner
  const contacts: CareContact[] = [
    ...vets.map((v) => ({ name: [v.name, v.clinic].filter(Boolean).join(' · '), phone: v.phone ? formatPhone(v.phone) : undefined })),
    ...(owner?.name ? [{ name: `${owner.name} (owner)`, phone: owner.phone ? formatPhone(owner.phone) : undefined }] : []),
  ]
  return { from: days.length ? from : undefined, to: days.length ? to : undefined, days, pets: carePets, contacts }
}

function lastWeight(p: Pet, data: AppData): string | undefined {
  const w = data.records.filter((r) => r.petId === p.id && r.type === 'weight' && r.value !== undefined).sort((a, b) => b.date.localeCompare(a.date))[0]
  return w ? `${w.value} ${p.weightUnit}` : undefined
}

/** The care sheet's days as a Day strip: "Fri" over a box or a dash. */
export const stripOf = (days: string[], on: boolean[]) =>
  days.map((d, i) => ({ label: formatDay(d, { weekday: 'short' }), name: formatDay(d, { weekday: 'long', month: 'short', day: 'numeric' }), on: on[i] }))
