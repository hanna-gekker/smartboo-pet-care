// Boo's answers about the whole picture (COMPONENTS §53): what is due, one planned thing, the meds being given, the
// weight, allergies, the vet, insurance. The AI only says what was asked; every word, name, number and date here
// comes from the app's own records, so nothing in an answer is made up.

import type { Med, Pet, PetRecord, Repeat, Task, Vaccine } from '../data/types'
import { isDoseOf } from '../data/useApp'
import { addDays, ageLong, daysBetween, formatDay, formatTime, relative, today } from './dates'
import { formatUsd, spentInYear } from './money'
import { formatPhone } from './phone'
import { oftenLabel } from './routine'
import { currentVaccines, isOverdue, joinNames, shortName } from './vaccines'

/** A button under the answer: call the vet, or tick off the one thing the answer is about. */
export type AnswerAction = { kind: 'call'; phone: string } | { kind: 'done'; taskId: string }
export type Answer = { text: string; source?: { petId: string; label: string; detail?: string; to: string }; action?: AnswerAction }
export type Period = 'not said' | 'today' | 'tomorrow' | 'this week' | 'this month'

const open = (t: Task) => !t.doneAt && !t.skippedAt
const REPEAT: Record<Repeat, string> = { day: 'every day', other: 'every other day', week: 'every week', month: 'every month', year: 'every year' }
const short = (day: string) => formatDay(day, { month: 'short', day: 'numeric' })

/** "Flea drops (5 days late)", "Ear drops today at 8 PM", "Rabies Fri", "Grooming Dec 28" */
function dueItem(t: Task, now: string, oneDay: boolean): string {
  const n = daysBetween(now, t.date)
  const at = t.time ? ` at ${formatTime(t.time)}` : ''
  // "Today: …" and "Tomorrow: …" already say the day
  if (oneDay && n >= 0) return `${t.title}${at}`
  if (n < 0) return `${t.title} (${-n} ${n === -1 ? 'day' : 'days'} late)`
  if (n === 0) return `${t.title} today${at}`
  if (n === 1) return `${t.title} tomorrow${at}`
  return `${t.title} ${n < 7 ? formatDay(t.date, { weekday: 'short' }) : short(t.date)}${at}`
}

/** What is still to do in a stretch of time, for one pet or for several (each under its name). Overdue things count
 *  for every stretch but "tomorrow". A thing that comes back (a dose twice a day) is listed once, at its soonest. */
export function dueAnswer(pets: Pet[], tasks: Task[], period: Period, now = today()): Answer {
  const end = period === 'today' ? now : period === 'tomorrow' ? addDays(now, 1) : period === 'this month' ? addDays(now, 30) : addDays(now, 6)
  const words = period === 'not said' ? 'this week' : period
  const lead = words[0].toUpperCase() + words.slice(1)
  const one = pets.length === 1 ? pets[0] : undefined
  const lines = pets
    .map((p) => {
      const seen = new Set<string>()
      const mine = tasks
        .filter((t) => t.petId === p.id && open(t) && t.date <= end && (period !== 'tomorrow' || t.date === end))
        .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '99').localeCompare(b.time ?? '99'))
        .filter((t) => !seen.has(t.title.toLowerCase()) && seen.add(t.title.toLowerCase()))
      const shown = mine.slice(0, 5).map((t) => dueItem(t, now, period === 'today' || period === 'tomorrow'))
      if (mine.length > shown.length) shown.push(`and ${mine.length - shown.length} more`)
      return { pet: p, text: shown.join(', ') }
    })
    .filter((l) => l.text)
  const source = { petId: (one ?? lines[0]?.pet ?? pets[0])?.id ?? '', label: 'Source: schedule', to: '/schedule' }
  if (!lines.length) return { text: one ? `Nothing due for ${one.name} ${words}.` : `Nothing due ${words}.` }
  if (one) return { text: `${lead} for ${one.name}: ${lines[0].text}.`, source }
  return { text: `${lead}: ${lines.map((l) => `${l.pet.name} — ${l.text}`).join('; ')}.`, source }
}

/** One planned thing: "Book grooming is on Fri, Dec 18 at 3 PM — in 7 days." */
export function taskAnswer(pet: Pet, task: Task, now = today()): Answer {
  const day = formatDay(task.date, { weekday: 'short', month: 'short', day: 'numeric' })
  const at = task.time ? ` at ${formatTime(task.time)}` : ''
  const text = task.date < now ? `${task.title} was due on ${day} — that's ${relative(task.date, now)}.` : task.date === now ? `${task.title} is today${at}.` : `${task.title} is on ${day}${at} — ${relative(task.date, now)}.`
  return { text, source: { petId: pet.id, label: 'Source: schedule', to: '/schedule' }, ...(task.date <= now && { action: { kind: 'done' as const, taskId: task.id } }) }
}

/** The meds being given now: a course that hasn't ended, or one with no end. */
export function medsAnswer(pet: Pet, meds: Med[], tasks: Task[], now = today()): Answer {
  const mine = meds.filter((m) => m.petId === pet.id && (!m.start || m.start <= now) && (!m.until || m.until >= now))
  if (!mine.length) return { text: `${pet.name} isn't on any meds right now.` }
  /** How often, only as the records say it: the med's own days, else how its doses come back (a monthly flea
   *  tube), else every day for a course (older courses have no "how often"); otherwise nothing is said. */
  const how = (m: Med) => {
    const repeat = tasks.find((t) => isDoseOf(t, m) && t.repeat)?.repeat
    const label = m.often ? oftenLabel({ often: m.often, weekdays: m.weekdays, next: m.start }) : repeat ? REPEAT[repeat] : m.until ? 'every day' : ''
    // "Every day" reads as part of the sentence; "Mon, Wed, Fri" stays as it is
    return [/^Every/.test(label) ? label.toLowerCase() : label, m.until && `until ${short(m.until)}`].filter(Boolean).join(', ')
  }
  const one = (m: Med, open: string, close: string) => (how(m) ? `${m.name}${open}${how(m)}${close}` : m.name)
  const text = mine.length === 1 ? `${pet.name} is on ${one(mine[0], ': ', '')}.` : `${pet.name} is on ${joinNames(mine.map((m) => one(m, ' (', ')')))}.`
  return { text, source: { petId: pet.id, label: `Source: ${pet.name}'s meds`, to: `/pets/${pet.id}` } }
}

/** The last weight, and how it compares with the one before. */
export function weightAnswer(pet: Pet, records: PetRecord[]): Answer | undefined {
  const all = records.filter((r) => r.petId === pet.id && r.type === 'weight' && r.value !== undefined).sort((a, b) => b.date.localeCompare(a.date))
  const [last, before] = all
  if (!last) return undefined
  const unit = pet.weightUnit
  let text = `${pet.name} weighed ${last.value} ${unit} on ${short(last.date)}.`
  if (before) {
    const diff = Math.round((last.value! - before.value!) * 100) / 100
    text += diff === 0 ? ` The same as on ${short(before.date)}.` : ` That's ${Math.abs(diff)} ${unit} ${diff > 0 ? 'more' : 'less'} than on ${short(before.date)}.`
  }
  return { text, source: { petId: pet.id, label: 'Source: weight', detail: formatDay(last.date, { month: 'short', day: 'numeric', year: 'numeric' }), to: `/pets/${pet.id}` } }
}

const profile = (pet: Pet) => ({ petId: pet.id, label: `Source: ${pet.name}'s profile`, to: `/pets/${pet.id}` })

export function allergiesAnswer(pet: Pet): Answer {
  if (!pet.allergies.length) return { text: `No allergies in ${pet.name}'s profile.` }
  return { text: `${pet.name} is allergic to ${joinNames(pet.allergies.map((a) => a.toLowerCase()))}.`, source: profile(pet) }
}

export function vetAnswer(pet: Pet): Answer {
  if (!pet.vet?.name) return { text: `No vet in ${pet.name}'s profile.` }
  const { name, clinic, phone } = pet.vet
  return { text: `${pet.name}'s vet is ${name}${clinic ? ` at ${clinic}` : ''}${phone ? `, ${formatPhone(phone)}` : ''}.`, source: profile(pet), ...(phone && { action: { kind: 'call' as const, phone } }) }
}

export function insuranceAnswer(pet: Pet): Answer {
  if (!pet.insurance?.trim()) return { text: `No insurance in ${pet.name}'s profile.` }
  return { text: `${pet.name} is insured with ${pet.insurance.trim()}.`, source: profile(pet) }
}

/** "Did I give Milo his ear drops today?": today's things with that title, by what is checked off. */
export function givenAnswer(pet: Pet, pointed: Task[], tasks: Task[], now = today()): Answer | undefined {
  const title = pointed.find((t) => t.petId === pet.id)?.title
  if (!title) return undefined
  const mine = tasks.filter((t) => t.petId === pet.id && t.date === now && t.title === title && !t.skippedAt)
  if (!mine.length) return undefined
  const done = mine.filter((t) => t.doneAt)
  const left = mine.filter((t) => !t.doneAt).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'))
  const source = { petId: pet.id, label: 'Source: schedule', to: '/schedule' }
  if (!left.length) {
    const at = done.length === 1 && done[0].doneAt ? ` at ${new Date(done[0].doneAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}` : ''
    return { text: `Yes. ${title} was checked off today${at}.`, source }
  }
  const text = done.length ? `${done.length} of ${mine.length} today. ${title} still has ${left.length} to go.` : `Not yet. ${title} isn't checked off today.`
  return { text, source, action: { kind: 'done', taskId: left[0].id } }
}

/** The vaccines as a whole: up to date, or which ones are overdue. */
export function shotsAnswer(pet: Pet, vaccines: Vaccine[], now = today()): Answer {
  const mine = currentVaccines(vaccines, pet.id)
  if (!mine.length) return { text: `I don't know ${pet.name}'s shots yet.` }
  const source = { petId: pet.id, label: `Source: ${pet.name}'s vaccines`, to: `/pets/${pet.id}/vaccines` }
  const overdue = mine.filter((v) => isOverdue(v, now))
  if (overdue.length) return { text: `Not quite. ${pet.name}'s ${joinNames(overdue.map(shortName))} ${overdue.length === 1 ? 'is' : 'are'} overdue.`, source }
  const list = mine.map((v) => `${shortName(v)}${v.due ? ` (due ${formatDay(v.due, { month: 'short', day: 'numeric', year: 'numeric' })})` : ''}`)
  return { text: `${pet.name} is up to date: ${list.join(', ')}.`, source }
}

/** What was spent on the pet this calendar year. */
export function spentAnswer(pet: Pet, records: PetRecord[], now = today()): Answer {
  const sum = spentInYear(records, pet.id, now.slice(0, 4))
  if (!sum) return { text: `No expenses for ${pet.name} this year.` }
  return { text: `You've spent ${formatUsd(sum)} on ${pet.name} this year.`, source: { petId: pet.id, label: `Source: ${pet.name}'s expenses`, to: `/pets/${pet.id}` } }
}

export function ageAnswer(pet: Pet): Answer {
  if (!pet.birthDate) return { text: `No date of birth in ${pet.name}'s profile.` }
  const text = pet.birthApprox ? `${pet.name} is about ${ageLong(pet.birthDate)} old.` : `${pet.name} is ${ageLong(pet.birthDate)} old, born ${formatDay(pet.birthDate, { month: 'short', day: 'numeric', year: 'numeric' })}.`
  return { text, source: profile(pet) }
}

export function microchipAnswer(pet: Pet): Answer {
  if (!pet.microchip?.trim()) return { text: `No microchip in ${pet.name}'s profile.` }
  return { text: `${pet.name}'s microchip number is ${pet.microchip.trim()}.`, source: profile(pet) }
}
