// A course of meds: the times of the doses and the day(s) they fall on, for a course Boo files from words or a paper.
// The med's days work like a routine item's (lib/routine.ts): every day, every other day (counted from its first day),
// on one day a week, or on some days of the week.

import type { Med, Repeat, Task } from '../data/types'
import { newId } from '../data/useApp'
import { addDays, fromDay, nowTime, today } from './dates'
import { dueOn, oftenLabel, type Often } from './routine'

/** Dose times for N doses a day: 8 AM; 8 AM and 8 PM; 8, 2 and 8; more spread evenly from 8 AM to 10 PM (half hours). */
export const courseTimes = (perDay: number): string[] => {
  if (perDay <= 1) return ['08:00']
  if (perDay === 2) return ['08:00', '20:00']
  if (perDay === 3) return ['08:00', '14:00', '20:00']
  const step = (14 * 60) / (perDay - 1)
  return Array.from({ length: perDay }, (_, i) => {
    const m = 8 * 60 + Math.round((i * step) / 30) * 30
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
  })
}

/** The med's days, as `dueOn` reads them ("every other day" counts from the course's first day). */
export const medOften = (m: Pick<Med, 'often' | 'weekdays' | 'start'>): Often => ({ often: m.often, weekdays: m.weekdays, next: m.start })

/** How often, for a line under the med's name: nothing for every day (as before), else "every other day",
 *  "Mondays", "Mon, Wed, Fri". */
export const oftenText = (m: Pick<Med, 'often' | 'weekdays'>): string => (!m.often || m.often === 'day' ? '' : m.often === 'other' ? 'every other day' : oftenLabel(m))

/** The dose tasks of a course from `from`: one per dose time on each day it is due. A course with an end (`until`)
 *  gets a dose for each of its days; one without an end gets reminders that come back (every day, every other day,
 *  or every week on each of its days). Today's doses whose time has passed are not planned (they'd be late at once). */
export function planDoses(o: { petId: string; medId: string; title: string; med: Pick<Med, 'often' | 'weekdays' | 'start' | 'until'>; times: string[]; from?: string }): Task[] {
  const start = o.from ?? today()
  const often = medOften(o.med)
  const past = (day: string, time: string) => day === today() && time <= nowTime()
  const tasks: Task[] = []
  if (o.med.until) {
    for (let day = start; day <= o.med.until; day = addDays(day, 1))
      if (dueOn(often, day)) for (const time of o.times) if (!past(day, time)) tasks.push({ id: newId('task'), petId: o.petId, kind: 'med', title: o.title, date: day, time, medId: o.medId })
    return tasks
  }
  // No end: the first due day of each dose (per weekday for Every week / Some days), then it comes back
  const first = (time: string, weekday?: number) => {
    for (let i = 0; i < 14; i++) {
      const day = addDays(start, i)
      if (dueOn(often, day) && (weekday === undefined || fromDay(day).getDay() === weekday) && !past(day, time)) return day
    }
    return start
  }
  const repeat: Repeat = often.often === 'other' ? 'other' : often.often === 'week' || often.often === 'days' ? 'week' : 'day'
  const weekdays = repeat === 'week' ? (often.weekdays ?? []) : [undefined]
  for (const wd of weekdays)
    for (const time of o.times) tasks.push({ id: newId('task'), petId: o.petId, kind: 'reminder', title: o.title, date: first(time, wd), time, medId: o.medId, remind: true, repeat })
  return tasks
}
