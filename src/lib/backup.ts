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

// ---- The shape of AppData (src/data/types.ts), checked strictly ----

const str = z.string().max(10_000)
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const time = z.string().regex(/^\d{2}:\d{2}$/)
const iso = z.string().max(40).refine((s) => !Number.isNaN(Date.parse(s)))
const id = z.string().min(1).max(200)
const fileName = z.string().refine(isSafeName)
// Species older data used ("reptile", "small mammal") are still read: migrate renames them
const species = z.enum([...SPECIES, 'reptile', 'small mammal'])
const vet = z.object({ name: str, clinic: str.optional(), phone: str })

const pet = z.object({
  id,
  name: str,
  species,
  breed: str.optional(),
  birthDate: day.optional(),
  birthApprox: z.boolean().optional(),
  // A photo is kept in the data as a data URL
  photo: z.string().max(20_000_000).optional(),
  color: z.enum(['ocean', 'lavender', 'butter', 'mint', 'pink', 'slate']).optional(),
  noFrame: z.boolean().optional(),
  weightUnit: z.enum(['kg', 'lb', 'g', 'oz']),
  allergies: z.array(str),
  careNotes: str.optional(),
  routine: z.array(z.object({ id, time: time.optional(), title: str, detail: str.optional() })).optional(),
  microchip: str.optional(),
  insurance: str.optional(),
  vet: vet.optional(),
})

const record = z.object({
  id,
  petId: id,
  type: z.enum(['health', 'meds', 'vaccine', 'weight', 'document', 'note', 'expense']),
  date: day,
  time: time.optional(),
  title: str,
  detail: str.optional(),
  value: z.number().finite().optional(),
  amount: z.number().finite().optional(),
  documentId: id.optional(),
  said: str.optional(),
  question: str.optional(),
  answers: z.array(str).optional(),
  medId: id.optional(),
})

const vaccine = z.object({ id, petId: id, name: str, given: day, due: day.optional(), documentId: id.optional() })
const med = z.object({ id, petId: id, name: str, dose: str, start: day.optional(), until: day.optional() })

const task = z.object({
  id,
  petId: id,
  kind: z.enum(['vaccine', 'med', 'lab', 'insurance', 'chore', 'vet', 'reminder']),
  title: str,
  detail: str.optional(),
  vaccine: str.optional(),
  date: day,
  time: time.optional(),
  doneAt: iso.optional(),
  repeat: z.enum(['day', 'week', 'month', 'year']).optional(),
  skippedAt: iso.optional(),
  remind: z.boolean().optional(),
  medId: id.optional(),
})

const document = z.object({ id, petId: id, title: str, clinic: str.optional(), date: day, fileName: fileName.optional() })

const settings = z.object({
  remindDaysBefore: z.number().int().min(0).max(365),
  booConsent: z.boolean(),
  gapHintHiddenUntil: day.optional(),
  owner: z.object({ name: str, phone: str, email: str.optional(), photo: z.string().max(20_000_000).optional() }).optional(),
  vets: z.array(vet).optional(),
  dailyTime: z.union([time, z.literal('off')]).optional(),
  theme: z.enum(['system', 'light', 'dark']).optional(),
  deviceId: str.optional(),
})

const appData = z.object({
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
  madeAt: iso,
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
