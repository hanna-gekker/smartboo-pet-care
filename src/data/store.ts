// The ONE module that reads and writes SmartBoo's data.
// Screens never touch storage directly — they go through the app state in ./useApp.
//
// Where: one JSON file, smartboo/data.json, in the app's own Data directory (@capacitor/filesystem).
// iOS may clear a web view's localStorage when space is low; the app's own files are kept.
// In the browser (web version, Storybook) the same plugin keeps the file in IndexedDB.
// A copy on a server for people who sign in (docs/ARCHITECTURE.md, Accounts) is added behind this module.

import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { parseUsd } from '../lib/money'
import { petColorAt } from '../lib/petColors'
import type { AppData, Pet } from './types'

const FILE = { path: 'smartboo/data.json', directory: Directory.Data }

// Before this module used files, the data lived in localStorage under this key.
const OLD_KEY = 'smartboo:data:v1'

export async function loadData(): Promise<AppData | null> {
  try {
    const { data } = await Filesystem.readFile({ ...FILE, encoding: Encoding.UTF8 })
    return migrate(JSON.parse(data as string) as AppData)
  } catch {
    // No file yet (first launch) or it could not be read: try the old storage once.
    return moveFromLocalStorage()
  }
}

// Saves run one after another, so quick changes (three tasks ticked in a row) never overlap.
let queue: Promise<void> = Promise.resolve()

export function saveData(data: AppData): Promise<void> {
  const json = JSON.stringify(data)
  queue = queue.then(async () => {
    await writeFile(json)
  })
  return queue
}

export async function clearData(): Promise<void> {
  await queue
  try {
    await Filesystem.deleteFile(FILE)
  } catch {
    // Nothing to delete.
  }
  try {
    await Filesystem.rmdir({ path: PAPERS, directory: Directory.Data, recursive: true })
  } catch {
    // No papers kept.
  }
}

// The account session (docs/ARCHITECTURE.md, Accounts): who is signed in and the tokens that prove it.
// A file of its own, smartboo/session.json: it never goes into a backup, and "Start fresh" doesn't touch it.
// It stays inside the app's own folder, which iOS keeps from other apps.
const SESSION = { path: 'smartboo/session.json', directory: Directory.Data }
export type StoredSession = { token: string; refreshToken: string; user: { id: string; email: string } }

export async function loadSession(): Promise<StoredSession | null> {
  try {
    const { data } = await Filesystem.readFile({ ...SESSION, encoding: Encoding.UTF8 })
    const s = JSON.parse(data as string) as Partial<StoredSession>
    return s.token && s.refreshToken && s.user?.id && s.user.email ? (s as StoredSession) : null
  } catch {
    return null
  }
}

export async function saveSession(session: StoredSession): Promise<void> {
  await Filesystem.writeFile({ ...SESSION, data: JSON.stringify(session), encoding: Encoding.UTF8, recursive: true })
}

export async function clearSession(): Promise<void> {
  try {
    await Filesystem.deleteFile(SESSION)
  } catch {
    // Not signed in.
  }
}

// The vet papers themselves (the photo, made smaller, or the PDF) are kept as files next to the data,
// smartboo/papers/<name>, so the data file stays small. A document points to its file by name.
const PAPERS = 'smartboo/papers'

export async function savePaperFile(name: string, base64: string): Promise<boolean> {
  try {
    await Filesystem.writeFile({ path: `${PAPERS}/${name}`, data: base64, directory: Directory.Data, recursive: true })
    return true
  } catch (error) {
    console.error('SmartBoo: could not keep the paper', error)
    return false
  }
}

/** The paper as base64, or null when it isn't there (an older document, or the file could not be kept). */
export async function readPaperFile(name: string): Promise<string | null> {
  try {
    const { data } = await Filesystem.readFile({ path: `${PAPERS}/${name}`, directory: Directory.Data })
    if (typeof data === 'string') return data
    return await new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result).split(',')[1] ?? null)
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(data)
    })
  } catch {
    return null
  }
}

/** Where the paper is on the phone (for the share sheet / Quick Look). */
export async function paperFileUri(name: string): Promise<string | null> {
  try {
    return (await Filesystem.getUri({ path: `${PAPERS}/${name}`, directory: Directory.Data })).uri
  } catch {
    return null
  }
}

async function writeFile(json: string): Promise<boolean> {
  try {
    await Filesystem.writeFile({ ...FILE, data: json, encoding: Encoding.UTF8, recursive: true })
    return true
  } catch (error) {
    // Storage full or blocked — the app keeps working in memory and tries again on the next change.
    console.error('SmartBoo: could not save data', error)
    return false
  }
}

// One-time move: data saved by the earlier version goes into the file, then the old copy is removed.
async function moveFromLocalStorage(): Promise<AppData | null> {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(OLD_KEY)
  } catch {
    return null
  }
  if (!raw) return null
  try {
    const data = migrate(JSON.parse(raw) as AppData)
    // Keep the old copy until the file is really written.
    if (await writeFile(raw)) localStorage.removeItem(OLD_KEY)
    return data
  } catch {
    return null
  }
}

// Older data used fewer species: "reptile" is now "lizard" and "small mammal" is now "hamster".
// Pets saved before frame colours were stored get the colour they already showed (by their place in the list).
// A photo saved as a dead link is dropped.
const OLD_SPECIES: Record<string, Pet['species']> = { reptile: 'lizard', 'small mammal': 'hamster' }

/** Brings data saved by an older version (or read from an older backup) up to date. */
export function migrate(data: AppData): AppData {
  return {
    ...data,
    // Invoices read before amounts were kept as numbers have theirs in the title or the detail ("Invoice · $148.00")
    records: data.records.map((r) => (r.type === 'document' && r.amount === undefined ? { ...r, amount: parseUsd(r.title) ?? parseUsd(r.detail) } : r)),
    pets: data.pets.map((p, i) => ({
      ...p,
      species: OLD_SPECIES[p.species] ?? p.species,
      color: p.color ?? petColorAt(i),
      // Photos used to be saved as a link to the picked file, which is dead after a restart: back to the drawing
      photo: p.photo?.startsWith('blob:') ? undefined : p.photo,
    })),
  }
}
