// A pet's routine (Care sheet 2.0, COMPONENTS §50): how often each thing comes up, the label on its card, the days
// it is due on, and the ideas offered for a species.

import type { RoutineItem, RoutineOften, Species } from '../data/types'
import { daysBetween, formatTime, fromDay } from './dates'

/** The groups of a routine, in this order on the screen and in the PDF. */
export const OFTEN: { key: RoutineOften; label: string }[] = [
  { key: 'day', label: 'Every day' },
  { key: 'other', label: 'Every other day' },
  { key: 'week', label: 'Every week' },
  { key: 'days', label: 'Some days' },
]

export const oftenOf = (item: RoutineItem): RoutineOften => item.often ?? 'day'

const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const WEEKDAY_NAMES = DAY_LONG

/** How often something comes up: a routine item, or a course of meds (`next` = its first day). */
export type Often = { often?: RoutineOften; weekdays?: number[]; next?: string }

/** Is it due on this day? */
export function dueOn(item: Often, day: string): boolean {
  const often = item.often ?? 'day'
  if (often === 'day') return true
  if (often === 'other') return !item.next || Math.abs(daysBetween(item.next, day)) % 2 === 0
  return (item.weekdays ?? []).includes(fromDay(day).getDay())
}

/** The days of the week it falls on: "Sundays" (one day of Every week), "Mon, Wed, Fri"; nothing for the others. */
export function weekdaysLabel(item: Often): string {
  const days = [...(item.weekdays ?? [])].sort()
  if (item.often === 'week' && days.length === 1) return `${DAY_LONG[days[0]]}s`
  return item.often === 'week' || item.often === 'days' ? days.map((d) => DAY_SHORT[d]).join(', ') : ''
}

/** "Every day", "Every other day", "Mondays", "Mon, Wed, Fri" */
export const oftenLabel = (item: Often): string => weekdaysLabel(item) || OFTEN.find((o) => o.key === (item.often ?? 'day'))!.label

/** Every week and Some days need their days picked. */
export const oftenSet = (item: Often): boolean => !!item.often && (item.often === 'day' || item.often === 'other' || !!item.weekdays?.length)

/** The line over the title: "7:30 AM", "Sundays · 10 AM", "Mon, Thu · 10 AM" (nothing for an untimed daily item). */
export function whenLabel(item: RoutineItem): string {
  return [weekdaysLabel(item), item.time ? formatTime(item.time) : ''].filter(Boolean).join(' · ')
}

/** By time of day; the ones without a time go last. */
export const byTime = <T extends { time?: string }>(a: T, b: T) => (a.time ?? '99').localeCompare(b.time ?? '99')

/** The routine in its groups (empty groups left out). */
export function groupRoutine(items: RoutineItem[]): { key: RoutineOften; label: string; items: RoutineItem[] }[] {
  return OFTEN.map((o) => ({ ...o, items: items.filter((i) => oftenOf(i) === o.key).sort(byTime) })).filter((g) => g.items.length)
}

/** Things a sitter often does for this kind of pet: offered as chips to add to the routine (COMPONENTS §50). */
const IDEAS: Partial<Record<Species, string[]>> = {
  dog: ['Breakfast', 'Walk', 'Dinner', 'Brush teeth', 'Play time', 'Brush coat'],
  cat: ['Breakfast', 'Dinner', 'Fresh water', 'Clean the litter box', 'Play time', 'Brush coat'],
  rabbit: ['Fresh hay', 'Fresh greens', 'Fresh water', 'Pellets', 'Spot-clean the cage', 'Time out of the cage'],
  'guinea-pig': ['Fresh hay', 'Fresh greens', 'Fresh water', 'Pellets', 'Spot-clean the cage', 'Time out of the cage'],
  chinchilla: ['Fresh hay', 'Fresh greens', 'Fresh water', 'Pellets', 'Spot-clean the cage', 'Time out of the cage'],
  hamster: ['Food', 'Fresh water', 'Spot-clean the cage', 'Play time'],
  rat: ['Food', 'Fresh water', 'Spot-clean the cage', 'Play time'],
  ferret: ['Breakfast', 'Dinner', 'Fresh water', 'Clean the litter box', 'Play time'],
  hedgehog: ['Dinner', 'Fresh water', 'Check the heat', 'Spot-clean the cage'],
  bird: ['Fresh food', 'Fresh water', 'Time out of the cage', 'Cover the cage at night', 'Clean the cage'],
  parrot: ['Fresh food', 'Fresh water', 'Time out of the cage', 'Cover the cage at night', 'Clean the cage'],
  fish: ['Feed', 'Check the water temperature', 'Lights on', 'Lights off'],
  turtle: ['Feed', 'Basking lamp on', 'Fresh water', 'Check the water temperature'],
  lizard: ['Mist the tank', 'Check the heat lamp', 'Feed', 'Fresh water', 'Spot-clean the tank'],
  snake: ['Fresh water', 'Check the heat', 'Check the humidity', 'Spot-clean the tank', 'Feed'],
  frog: ['Mist the tank', 'Feed', 'Fresh water', 'Check the temperature'],
}

/** All the ideas for a species, less the ones already in the routine. */
export function routineIdeas(species: Species, routine: RoutineItem[] = []): string[] {
  const have = new Set(routine.map((r) => r.title.trim().toLowerCase()))
  return (IDEAS[species] ?? ['Food', 'Fresh water', 'Clean up']).filter((i) => !have.has(i.toLowerCase()))
}

/** "Often on a dog’s list", "…on a bearded dragon’s list": the species for a dog or a cat, otherwise the breed. */
export function ideasKind(pet: { species: Species; breed?: string }): string {
  // ("Mixed breed" or "I'm not sure" is not a kind of animal)
  const kind = pet.breed && !/mix|not sure|unknown/i.test(pet.breed) ? pet.breed : undefined
  const name = pet.species !== 'dog' && pet.species !== 'cat' && kind ? kind : pet.species.replace('-', ' ')
  return name.toLowerCase()
}
