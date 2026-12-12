// What a task row shows: its state and the grey line under the title.
// Kept out of TaskRow, so the component only draws what it is given.

import type { Repeat, Task } from '../data/types'
import { addDays, addMonths, daysBetween, formatDay, formatTime, relative, today } from './dates'

export type TaskState = 'default' | 'done' | 'waiting' | 'skipped'

const clock = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

/** A dose of a course of meds (it has a time) that was not given on its day. It stays on that day in Schedule,
 *  unchecked, but is no longer asked for: not overdue, not in Today. A med without a time (monthly flea drops)
 *  does stay overdue. */
export const isMissedDose = (task: Task, t = today()) => task.kind === 'med' && task.time !== undefined && !task.doneAt && task.date < t

/** Still to do: not done, not skipped, and not a dose missed on a past day. */
export const isOpen = (task: Task, t = today()) => !task.doneAt && !task.skippedAt && !isMissedDose(task, t)

/** Today's task whose time has passed. Not overdue yet (the day isn't over); Next up says "Waiting · 8 AM". */
export const isLateToday = (task: Task, now = new Date()) => isOpen(task) && task.date === today() && task.time !== undefined && task.time < clock(now)

/** done — crossed out; skipped — greyed, "Skipped"; waiting — overdue: not done and its day has passed (a time
 *  that passed today is not overdue yet, so an evening isn't a wall of red); default — everything else. */
export function taskState(task: Task): TaskState {
  if (task.doneAt) return 'done'
  if (task.skippedAt) return 'skipped'
  const t = today()
  if (isMissedDose(task, t)) return 'default'
  return task.date < t ? 'waiting' : 'default'
}

/** "Rocky · 8 AM", "Rocky · Thu, Nov 19 · 8 AM", "Rocky · Dec 15 · Every month". An overdue task says how late, in rose: "Milo · 5 days late", or
 *  with `weekday` (Schedule, on its own day) "Cleo · 12 PM · 2 days late". */
/** Doses of one med for one pet on one day are one row in a list (Today → Coming up, the pet folder; §61): the
 *  soonest stays, and the times of the others go into its line ("8 AM, 8 PM"). Ticking it brings up the next one.
 *  Everything overdue of that med is one row too. The list keeps its order. */
export function collapseDoses(list: Task[], now = today()): { tasks: Task[]; alsoAt: Record<string, string[]> } {
  const first = new Map<string, Task>()
  const alsoAt: Record<string, string[]> = {}
  const tasks = list.filter((x) => {
    if (x.kind !== 'med' || x.doneAt || x.skippedAt) return true
    const key = `${x.petId}|${x.title}|${x.date < now ? 'late' : x.date}`
    const kept = first.get(key)
    if (!kept) return first.set(key, x), true
    if (x.time && x.date >= now) alsoAt[kept.id] = [...(alsoAt[kept.id] ?? []), x.time].sort()
    return false
  })
  return { tasks, alsoAt }
}

export function taskMeta(task: Task, petName: string | undefined, { showDate = false, weekday = false, alsoAt = [] as string[] } = {}): string {
  if (task.skippedAt) return [petName, 'Skipped'].filter(Boolean).join(' · ')
  let when = showDate ? formatDay(task.date, { weekday: 'short', month: 'short', day: 'numeric' }) : ''
  // (with the other doses of the day folded into this row: "8 AM, 8 PM")
  if (task.time) when = [when, [task.time, ...alsoAt].map(formatTime).join(', ')].filter(Boolean).join(' · ')
  // Overdue says how late in words, not only in colour (Nov 30): "Milo · 5 days late"; Schedule, on that day's
  // list, keeps the time: "Cleo · 12 PM · 2 days late"
  if (taskState(task) === 'waiting') {
    const days = daysBetween(task.date, today())
    const late = `${days} day${days === 1 ? '' : 's'} late`
    when = weekday && task.time ? `${formatTime(task.time)} · ${late}` : late
  }
  // A repeating task says so: "Rocky · Dec 15 · Every month"
  return [petName, when, repeatLabel(task.repeat)].filter(Boolean).join(' · ')
}

/** The pill on Next up: "Overdue · 3 days", "Waiting · 8 AM", "12:00 PM", "Tomorrow", "Nov 20". */
export function taskPill(task: Task, now = new Date()): { kind: 'waiting' | 'upcoming' | 'done'; label: string } {
  if (task.doneAt) return { kind: 'done', label: 'Done' }
  const t = today()
  if (isLateToday(task, now)) return { kind: 'waiting', label: `Waiting · ${formatTime(task.time)}` }
  if (taskState(task) === 'waiting') {
    const days = daysBetween(task.date, t)
    return { kind: 'waiting', label: `Overdue · ${days} day${days === 1 ? '' : 's'}` }
  }
  if (task.date === t) return { kind: 'upcoming', label: task.time ? formatTime(task.time) : 'Today' }
  const rel = relative(task.date)
  return { kind: 'upcoming', label: rel[0].toUpperCase() + rel.slice(1) }
}

/** The grey line on Next up (Figma 1): "Rocky · was due Nov 1 · Dr. Lee". */
export function nextUpMeta(task: Task, petName?: string, vetName?: string): string {
  const late = taskState(task) === 'waiting'
  const when = late ? `was due ${formatDay(task.date)}` : task.date === today() ? '' : formatDay(task.date)
  return [petName, when, vetName].filter(Boolean).join(' · ')
}

/** The grey part after a row's title. A vaccine's detail is the vaccine's name, which the title already says
 *  ("DHPP booster · DHPP"), so it is left out; a dose or an amount stays ("Ear drops · Otomax · 4 drops"). */
export const rowDetail = (task: Task) => (task.kind === 'vaccine' ? undefined : task.detail)

/**
 * The status on the right of a pet row (Figma "11 · Pets"):
 * "2 overdue" or "Flea drops" (overdue, red), "Ear drops today", "Rabies Dec 3", "All good".
 * Daily chores (feeding) don't count. `due` is true when something is overdue or due today.
 */
export function petStatus(tasks: Task[], petId: string, horizonDays = 60): { label: string; overdue: boolean; due: boolean } {
  const t = today()
  const open = tasks
    .filter((x) => x.petId === petId && isOpen(x, t) && x.kind !== 'chore')
    .sort((a, b) => (a.date + (a.time ?? '99')).localeCompare(b.date + (b.time ?? '99')))
  const late = open.filter((x) => x.date < t)
  if (late.length > 1) return { label: `${late.length} overdue`, overdue: true, due: true }
  if (late.length === 1) return { label: late[0].title, overdue: true, due: true }
  const next = open.find((x) => daysBetween(t, x.date) <= horizonDays)
  if (!next) return { label: 'All good', overdue: false, due: false }
  if (next.date === t) return { label: `${next.title} today`, overdue: false, due: true }
  return { label: `${next.title} ${formatDay(next.date)}`, overdue: false, due: false }
}

/** Repeat choices, as the forms show them. */
export const REPEATS: { value: Repeat | ''; label: string }[] = [
  { value: '', label: 'Never' },
  { value: 'day', label: 'Every day' },
  { value: 'other', label: 'Every other day' },
  { value: 'week', label: 'Every week' },
  { value: 'month', label: 'Every month' },
  { value: 'year', label: 'Every year' },
]
export const repeatLabel = (r?: Repeat) => (r ? REPEATS.find((x) => x.value === r)!.label : undefined)

const after = (day: string, r: Repeat) => (r === 'day' ? addDays(day, 1) : r === 'other' ? addDays(day, 2) : r === 'week' ? addDays(day, 7) : addMonths(day, r === 'month' ? 1 : 12))

/** The id of the task that follows a repeating one (so undoing "done" can take it back). */
export const nextIdOf = (id: string) => `next-${id}`

/** The next round of a repeating task, counted from the day it was done or skipped (`from`). */
export function nextRound(task: Task, from = today()): Task | undefined {
  if (!task.repeat) return undefined
  return { ...task, id: nextIdOf(task.id), date: after(from, task.repeat), doneAt: undefined, skippedAt: undefined }
}
