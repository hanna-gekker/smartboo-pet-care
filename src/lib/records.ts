// What a record is called and drawn with, wherever it shows (History, Schedule → Happened, the record sheet).

import type { IconName } from '../components/Icon'
import type { Pet, PetRecord, RecordType } from '../data/types'
import { ago, today } from './dates'

export const recordIcon: Record<RecordType, IconName> = {
  health: 'heart-pulse',
  meds: 'pill',
  vaccine: 'syringe',
  weight: 'weight',
  document: 'file-text',
  note: 'sparkle-ai',
  expense: 'bag',
}

/** The small accent line over a record's title in its sheet. */
export const recordKind: Record<RecordType, string> = {
  health: 'Health note',
  meds: 'Meds',
  vaccine: 'Vaccines',
  weight: 'Weight',
  document: 'Document',
  note: 'Note',
  expense: 'Expense',
}

/** The last thing filed for a pet, for the "last" line under its name: "3 weeks ago · Vet visit",
 *  "2 days ago · Weight 24.6 lb". When comes first, so a long title is what gets cut in a narrow row.
 *  Nothing yet → undefined. */
export function lastEvent(records: PetRecord[], pet: Pet, t = today()): string | undefined {
  const last = records
    .filter((r) => r.petId === pet.id && r.date <= t)
    .sort((a, b) => b.date.localeCompare(a.date) || (b.time ?? '').localeCompare(a.time ?? ''))[0]
  if (!last) return undefined
  const what = last.type === 'weight' && last.value !== undefined ? `Weight ${last.value} ${pet.weightUnit}` : last.title
  const when = ago(last.date, t)
  return `${when[0].toUpperCase()}${when.slice(1)} · ${what}`
}
