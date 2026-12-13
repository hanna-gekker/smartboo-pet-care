// Backup: everything on this phone in one file (Settings → Backup), and back again.
// There is no account and no server copy, so this file is the only way to keep the records when the phone is lost.
//
// The file: { app: 'smartboo', version: 1, madeAt, data, papers: { <file name>: base64 } }.
// A backup is user-supplied input, so reading it checks everything before anything on the phone changes.

import { z } from 'zod'
import { migrate, readPaperFile, savePaperFile } from '../data/store'
import { SPECIES, type AppData } from '../data/types'
import { dataOf, useApp } from '../data/useApp'

const APP = 'smartboo'
const VERSION = 1
/** Bigger than any real household with its papers; a bigger file is not one of ours. */
export const MAX_BACKUP_BYTES = 200 * 1024 * 1024

export type BackupProblem = 'too-big' | 'not-json' | 'not-smartboo' | 'newer-version' | 'bad-data' | 'bad-paper'

export class BackupError extends Error {
  readonly problem: BackupProblem
  constructor(problem: BackupProblem, detail?: string) {
    super(detail ? `${problem}: ${detail}` : problem)
    this.name = 'BackupError'
    this.problem = problem
  }
}

export type Backup = { madeAt: string; data: AppData; papers: Record<string, string> }

/** A paper's file name: a plain name in the papers folder, never a path ("../", "/"). */
const isSafeName = (name: string) => /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(name) && !name.includes('..')
const isBase64 = (s: string) => s.length % 4 === 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(s)

// ---- The shape of AppData (src/data/types.ts) ----
// Checked against what the app really stores, not only against types.ts:
// - A cleared field is often kept as '' (PetForm starts a pet with breed: '' and birthDate: '', a cleared date or
//   time input saves '', Boo's paper flow files a vaccine with due: '' when the paper has none), and a number that
//   was NaN comes back from JSON as null. In an optional field both mean "none": they are read as absent.
// - Dates and times are not format-checked: the dates on a vet paper are saved as Boo read them ("as written on the
//   paper", not checked on the server), so a real backup may hold a date in another shape. They are short strings.
// - Objects are loose: a field this schema doesn't know yet (added to the app later) survives the round trip
//   instead of being dropped. Known fields are still checked.

/** An optional field: '' and null count as absent. */
const opt = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v === '' || v === null ? undefined : v), schema.optional())

const str = z.string().max(10_000)
const day = z.string().max(40)
const time = z.string().max(20)
const iso = z.string().max(40)
const id = z.string().min(1).max(200)
const fileName = z.string().refine(isSafeName)
const num = z.number().finite()
// Species older data used ("reptile", "small mammal") are still read: migrate renames them
const species = z.enum([...SPECIES, 'reptile', 'small mammal'])
const vet = z.looseObject({ name: str, clinic: opt(str), phone: str })

const pet = z.looseObject({
  id,
  name: str,
  species,
  breed: opt(str),
  birthDate: opt(day),
  birthApprox: opt(z.boolean()),
  // A photo is kept in the data as a data URL
  photo: opt(z.string().max(20_000_000)),
  color: opt(z.enum(['ocean', 'lavender', 'butter', 'mint', 'pink', 'slate', 'cream', 'ginger', 'cocoa', 'charcoal'])),
  noFrame: opt(z.boolean()),
  weightUnit: z.enum(['kg', 'lb', 'g', 'oz']),
  allergies: z.array(str),
  careNotes: opt(str),
  routine: opt(
    z.array(
      z.looseObject({
        id,
        time: opt(time),
        title: str,
        detail: opt(str),
        often: opt(z.enum(['day', 'other', 'week', 'days'])),
        weekdays: opt(z.array(z.number().int().min(0).max(6)).max(7)),
        next: opt(day),
        photo: opt(z.string().max(20_000_000)),
      }),
    ),
  ),
  packing: opt(z.array(z.looseObject({ id, title: str, packed: opt(z.boolean()), key: opt(str), off: opt(z.boolean()) }))),
  microchip: opt(str),
  insurance: opt(str),
  vet: opt(vet),
})

const record = z.looseObject({
  id,
  petId: id,
  type: z.enum(['health', 'meds', 'vaccine', 'weight', 'document', 'note', 'expense']),
  date: day,
  time: opt(time),
  title: str,
  detail: opt(str),
  value: opt(num),
  amount: opt(num),
  documentId: opt(id),
  said: opt(str),
  question: opt(str),
  answers: opt(z.array(str)),
  medId: opt(id),
})

const vaccine = z.looseObject({ id, petId: id, name: str, given: day, due: opt(day), documentId: opt(id) })
const med = z.looseObject({ id, petId: id, name: str, dose: str, start: opt(day), until: opt(day), often: opt(z.enum(['day', 'other', 'week', 'days'])), weekdays: opt(z.array(z.number().int().min(0).max(6)).max(7)) })

const task = z.looseObject({
  id,
  petId: id,
  kind: z.enum(['vaccine', 'med', 'lab', 'insurance', 'chore', 'vet', 'reminder']),
  title: str,
  detail: opt(str),
  vaccine: opt(str),
  date: day,
  time: opt(time),
  doneAt: opt(iso),
  repeat: opt(z.enum(['day', 'other', 'week', 'month', 'year'])),
  skippedAt: opt(iso),
  remind: opt(z.boolean()),
  medId: opt(id),
})

const document = z.looseObject({ id, petId: id, title: str, clinic: opt(str), date: day, fileName: opt(fileName) })

const settings = z.looseObject({
  remindDaysBefore: z.number().int().min(0).max(365),
  booConsent: z.boolean(),
  gapHintHiddenUntil: opt(day),
  owner: opt(z.looseObject({ name: str, phone: str, email: opt(str), photo: opt(z.string().max(20_000_000)) })),
  vets: opt(z.array(vet)),
  dailyTime: opt(time),
  theme: opt(z.enum(['system', 'light', 'dark'])),
  deviceId: opt(str),
  away: opt(z.object({ from: day, to: day })),
  lastBackupAt: opt(day),
  backupHintHiddenUntil: opt(day),
  speechLanguage: opt(z.string().max(20)),
})

const appData = z.looseObject({
  version: z.literal(1),
  pets: z.array(pet),
  records: z.array(record),
  vaccines: z.array(vaccine),
  meds: z.array(med),
  tasks: z.array(task),
  documents: z.array(document),
  settings,
})

const backupFile = z.object({
  app: z.literal(APP),
  version: z.number(),
  madeAt: z.string().max(40).refine((s) => !Number.isNaN(Date.parse(s))),
  data: z.unknown(),
  papers: z.record(z.string(), z.string()),
})

// ---- Making a backup ----

/** Everything on this phone in one JSON file, with the vet papers the documents point to. */
export async function makeBackup(): Promise<Blob> {
  const data = dataOf(useApp.getState())
  // The anonymous id for Boo's daily limit belongs to this phone, not to the records
  const { deviceId: _, ...settings } = data.settings
  const papers: Record<string, string> = {}
  for (const name of new Set(data.documents.map((d) => d.fileName).filter((n): n is string => !!n && isSafeName(n)))) {
    const base64 = await readPaperFile(name)
    if (base64) papers[name] = base64
  }
  const file = { app: APP, version: VERSION, madeAt: new Date().toISOString(), data: { ...data, settings }, papers }
  return new Blob([JSON.stringify(file)], { type: 'application/json' })
}

// ---- Reading one ----

/** Reads and checks a backup file. Throws a BackupError when it isn't a SmartBoo backup this version can read. */
export async function readBackup(file: Blob): Promise<Backup> {
  if (file.size > MAX_BACKUP_BYTES) throw new BackupError('too-big')
  let json: unknown
  try {
    json = JSON.parse(await file.text())
  } catch {
    throw new BackupError('not-json')
  }
  const outer = backupFile.safeParse(json)
  if (!outer.success) throw new BackupError('not-smartboo', outer.error.message)
  if (outer.data.version !== VERSION) throw new BackupError('newer-version', String(outer.data.version))

  const inner = appData.safeParse(outer.data.data)
  if (!inner.success) throw new BackupError('bad-data', inner.error.message)

  const papers: Record<string, string> = {}
  for (const [name, base64] of Object.entries(outer.data.papers)) {
    if (!isSafeName(name) || !isBase64(base64)) throw new BackupError('bad-paper', name)
    papers[name] = base64
  }
  return { madeAt: outer.data.madeAt, data: migrate(inner.data as AppData), papers }
}

// ---- Restoring it ----

/** Puts the backup on this phone: its papers, then all its data in place of what is here. Returns what was here
 *  before, for Undo (`useApp.getState().restore(previous)`). This phone keeps its own Boo id and AI consent. */
export async function restoreBackup(backup: Backup): Promise<AppData> {
  const app = useApp.getState()
  const previous = dataOf(app)
  // Only the papers a document points to; the ones already here stay, so Undo still finds them
  const wanted = new Set(backup.data.documents.map((d) => d.fileName))
  for (const [name, base64] of Object.entries(backup.papers)) {
    if (wanted.has(name)) await savePaperFile(name, base64)
  }
  const { deviceId: _, booConsent: __, ...fromBackup } = backup.data.settings
  app.restore({
    ...backup.data,
    settings: { ...fromBackup, deviceId: previous.settings.deviceId, booConsent: previous.settings.booConsent },
  })
  return previous
}
