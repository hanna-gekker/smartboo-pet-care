// App state on top of data/store: screens read from here and update instantly when Boo saves something.

import { create } from 'zustand'
import { addDays, nowTime, today } from '../lib/dates'
import { afterTrip } from '../lib/packing'
import { pickPetColor } from '../lib/petColors'
import { drawSamplePaper } from '../lib/samplePapers'
import { syncReminders } from '../lib/reminders'
import { nextRound } from '../lib/tasks'
import { shortVaccine } from '../lib/vaccines'
import { emptyData, sampleData } from './sample'
import { clearData, loadData, saveData, savePaperFile } from './store'
import type { AppData, Med, Pet, PetDocument, PetRecord, Settings, Task, Vaccine, Vet } from './types'

export const newId = (prefix = 'id') => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

type AppState = AppData & {
  loaded: boolean
  init: () => Promise<void>
  toggleTask: (id: string) => void
  skipTask: (id: string) => void
  updateVaccine: (id: string, patch: { given?: string; due?: string }) => void
  addTask: (task: Task) => void
  removeTask: (id: string) => void
  updateTask: (id: string, patch: Partial<Task>) => void
  /** Deletes a vet paper with everything filed from it: its vaccines and their open tasks, its records, and the
   *  courses of meds it started. */
  removeDocument: (id: string) => void
  /** Changes a vet everywhere it is used (the pets' profiles and Settings); `next` undefined deletes it. */
  changeVet: (name: string, next?: Vet) => void
  addPet: (pet: Pet) => void
  updatePet: (id: string, patch: Partial<Pet>) => void
  /** Deletes the pet with everything filed for it. For Undo, keep the data from before and give it to `restore`. */
  removePet: (id: string) => void
  /** Stops a course of meds: it ended yesterday, and the doses not given from today on leave Schedule. */
  stopMed: (id: string) => void
  /** Deletes a course of meds with all its doses. */
  removeMed: (id: string) => void
  /** Puts back what an Undo kept. */
  restore: (data: Partial<AppData>) => void
  addRecord: (record: PetRecord) => void
  removeRecord: (id: string) => void
  updateRecord: (id: string, patch: Partial<PetRecord>) => void
  addPaper: (input: {
    pet: Pet
    isNewPet: boolean
    /** None when this paper is already in the pet's folder (snapped twice). */
    document?: PetDocument
    vaccines: Vaccine[]
    records: PetRecord[]
  }) => void
  addMed: (med: Med, tasks: Task[], record: PetRecord) => void
  /** Puts the paper's vaccines that are still ahead into Schedule; `remind: false` keeps them quiet (no push). */
  remindVaccines: (petId: string, documentId: string, remind?: boolean) => number
  updateSettings: (patch: Partial<Settings>) => void
  loadSample: () => void
  startFresh: () => Promise<void>
}

/** Just the data (no actions): what is saved, and what a backup or an Undo keeps. */
export const dataOf = (s: AppData): AppData => ({
  version: 1,
  pets: s.pets,
  records: s.records,
  vaccines: s.vaccines,
  meds: s.meds,
  tasks: s.tasks,
  documents: s.documents,
  settings: s.settings,
})

export const useApp = create<AppState>((set, get) => ({
  ...emptyData(),
  loaded: false,

  init: async () => {
    const saved = await loadData()
    // The first launch is empty and shows Welcome; "Try with sample pets" there (and "Load sample pets" in
    // Settings) fills the app with the sample household.
    const data = saved ?? emptyData()
    // A trip that is over: its dates and the packing lists' ticks are cleared (COMPONENTS §56)
    set({ ...data, ...afterTrip(data, today()), loaded: true })
  },

  // Checking off a vaccine task means the owner says it was given today: the vaccine is filed as given today
  // (no due date: only a paper knows the next one) with a line in History. Unchecking takes both back.
  toggleTask: (id) =>
    set((s) => {
      const task = s.tasks.find((t) => t.id === id)
      if (!task) return s
      const undo = !!task.doneAt
      let tasks = s.tasks.map((t) => (t.id === id ? { ...t, skippedAt: undefined, doneAt: undo ? undefined : new Date().toISOString() } : t))
      // A repeating reminder: done makes the next round, counted from today; unchecking takes it back (unless
      // that one was already dealt with)
      const next = nextRound(task)
      if (next && !undo && !tasks.some((t) => t.id === next.id)) tasks = [...tasks, next]
      if (next && undo) tasks = tasks.filter((t) => !(t.id === next.id && !t.doneAt && !t.skippedAt))
      if (task.kind !== 'vaccine') return { tasks }
      const vaxId = `vax-done-${id}`
      const recId = `rec-done-${id}`
      if (undo) return { tasks, vaccines: s.vaccines.filter((v) => v.id !== vaxId), records: s.records.filter((r) => r.id !== recId) }
      const name = task.vaccine ?? task.title
      return {
        tasks,
        vaccines: [...s.vaccines, { id: vaxId, petId: task.petId, name, given: today() }],
        records: [...s.records, { id: recId, petId: task.petId, type: 'vaccine' as const, date: today(), time: nowTime(), title: `${shortVaccine(name)} given` }],
      }
    }),

  // Not this time: the task stays on its day, greyed. A repeating one still comes back.
  skipTask: (id) =>
    set((s) => {
      const task = s.tasks.find((t) => t.id === id)
      if (!task) return s
      const tasks = s.tasks.map((t) => (t.id === id ? { ...t, skippedAt: new Date().toISOString() } : t))
      const next = nextRound(task)
      return { tasks: next && !tasks.some((t) => t.id === next.id) ? [...tasks, next] : tasks }
    }),

  // A vaccine's dates corrected by hand. Its reminder follows the due date: the old open one goes, and a due date
  // still ahead gets a new one.
  updateVaccine: (id, patch) =>
    set((s) => {
      const was = s.vaccines.find((v) => v.id === id)
      if (!was) return s
      const now = { ...was, ...patch, due: patch.due || undefined }
      const isIts = (t: Task) => t.kind === 'vaccine' && t.petId === was.petId && !t.doneAt && (t.vaccine ?? t.title) === was.name && t.date === was.due
      const tasks = s.tasks.filter((t) => !isIts(t))
      if (now.due && now.due >= today()) tasks.push({ id: newId('task'), petId: now.petId, kind: 'vaccine', title: now.name, detail: 'vaccine due', vaccine: now.name, date: now.due, remind: true })
      return { vaccines: s.vaccines.map((v) => (v.id === id ? now : v)), tasks }
    }),

  // A new pet gets a frame colour no other pet of its species uses
  addTask: (task) => set((s) => ({ tasks: [...s.tasks, task] })),

  removeTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),

  updateTask: (id, patch) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),

  removeDocument: (id) =>
    set((s) => {
      const records = s.records.filter((r) => r.documentId === id)
      const vaccines = s.vaccines.filter((v) => v.documentId === id)
      const meds = s.meds.filter((m) => records.some((r) => medOfRecord(r, s.meds) === m))
      const gone = (t: Task) =>
        meds.some((m) => isDoseOf(t, m)) || (t.kind === 'vaccine' && !t.doneAt && vaccines.some((v) => v.petId === t.petId && v.due === t.date && (t.vaccine ?? t.title) === v.name))
      return {
        documents: s.documents.filter((d) => d.id !== id),
        records: s.records.filter((r) => r.documentId !== id),
        vaccines: s.vaccines.filter((v) => v.documentId !== id),
        meds: s.meds.filter((m) => !meds.includes(m)),
        tasks: s.tasks.filter((t) => !gone(t)),
      }
    }),

  changeVet: (name, next) =>
    set((s) => ({
      pets: s.pets.map((p) => (p.vet?.name === name ? { ...p, vet: next } : p)),
      settings: { ...s.settings, vets: (s.settings.vets ?? []).flatMap((v) => (v.name === name ? (next ? [next] : []) : [v])) },
    })),

  addPet: (pet) => set((s) => ({ pets: [...s.pets, { ...pet, color: pet.color ?? pickPetColor(pet.species, s.pets) }] })),

  updatePet: (id, patch) => set((s) => ({ pets: s.pets.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),

  removePet: (id) =>
    set((s) => ({
      pets: s.pets.filter((p) => p.id !== id),
      records: s.records.filter((x) => x.petId !== id),
      vaccines: s.vaccines.filter((x) => x.petId !== id),
      meds: s.meds.filter((x) => x.petId !== id),
      tasks: s.tasks.filter((x) => x.petId !== id),
      documents: s.documents.filter((x) => x.petId !== id),
    })),

  stopMed: (id) =>
    set((s) => {
      const med = s.meds.find((m) => m.id === id)
      if (!med) return s
      return {
        meds: s.meds.map((m) => (m.id === id ? { ...m, until: addDays(today(), -1) } : m)),
        tasks: s.tasks.filter((t) => !(isDoseOf(t, med) && !t.doneAt && t.date >= today())),
      }
    }),

  removeMed: (id) =>
    set((s) => {
      const med = s.meds.find((m) => m.id === id)
      if (!med) return s
      return { meds: s.meds.filter((m) => m.id !== id), tasks: s.tasks.filter((t) => !isDoseOf(t, med)) }
    }),

  restore: (data) => set(data),

  addRecord: (record) => set((s) => ({ records: [...s.records, record] })),

  removeRecord: (id) => set((s) => ({ records: s.records.filter((r) => r.id !== id) })),

  updateRecord: (id, patch) => set((s) => ({ records: s.records.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),

  addPaper: ({ pet, isNewPet, document, vaccines, records }) =>
    set((s) => ({
      pets: isNewPet ? [...s.pets, { ...pet, color: pet.color ?? pickPetColor(pet.species, s.pets) }] : s.pets,
      documents: document ? [...s.documents, document] : s.documents,
      vaccines: [...s.vaccines, ...vaccines],
      records: [...s.records, ...records],
    })),

  addMed: (med, tasks, record) =>
    set((s) => ({ meds: [...s.meds, med], tasks: [...s.tasks, ...tasks], records: [...s.records, record] })),

  remindVaccines: (petId, documentId, remind = true) => {
    const s = get()
    // Not twice: a vaccine that already has an open task on that day keeps the one it has
    const planned = (v: Vaccine) => s.tasks.some((x) => x.petId === petId && x.kind === 'vaccine' && !x.doneAt && x.date === v.due && (x.vaccine ?? x.title) === v.name)
    const vax = s.vaccines.filter((v) => v.petId === petId && v.documentId === documentId && v.due && v.due >= today() && !planned(v))
    const tasks: Task[] = vax.map((v) => ({
      id: newId('task'),
      petId,
      kind: 'vaccine',
      title: v.name,
      detail: 'vaccine due',
      vaccine: v.name,
      date: v.due!,
      remind,
    }))
    set({ tasks: [...s.tasks, ...tasks] })
    return tasks.length
  },

  updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

  loadSample: () => {
    set({ ...sampleData() })
    // The sample papers' pictures, drawn and kept like snapped papers (lib/samplePapers.ts); a tile shows its
    // picture once its file is there
    void (async () => {
      const kept: Record<string, string> = {}
      for (const doc of get().documents) {
        const picture = drawSamplePaper(doc, get())
        const name = `${doc.id}.jpg`
        if (picture && (await savePaperFile(name, picture))) kept[doc.id] = name
      }
      set((s) => ({ documents: s.documents.map((d) => (kept[d.id] && !d.fileName ? { ...d, fileName: kept[d.id] } : d)) }))
    })()
  },

  startFresh: async () => {
    await clearData()
    set({ ...emptyData() })
  },
}))

// Save after every change (once the data has been loaded).
useApp.subscribe((s) => {
  if (s.loaded) void saveData(dataOf(s))
})

// Keep iOS reminders in step with the tasks: rebuilt a moment after tasks, pets or the reminder settings
// change (and once after loading). Only when notifications are allowed; it never asks.
let reminderTimer: ReturnType<typeof setTimeout> | undefined
const resync = (s: AppState) => {
  clearTimeout(reminderTimer)
  reminderTimer = setTimeout(() => void syncReminders(s.tasks, s.pets, s.settings).catch(() => {}), 400)
}
useApp.subscribe((s, prev) => {
  if (!s.loaded) return
  if (!prev.loaded || s.tasks !== prev.tasks || s.pets !== prev.pets || s.settings.remindDaysBefore !== prev.settings.remindDaysBefore || s.settings.dailyTime !== prev.settings.dailyTime) resync(s)
})

/** Whether a task is a dose of this course of meds. */
export const isDoseOf = (t: Task, med: Med) => t.kind === 'med' && t.petId === med.petId && (t.medId ? t.medId === med.id : t.title === med.name)

/** The course of meds a "Started …" record began, if any. */
export const medOfRecord = (r: PetRecord, meds: Med[]) =>
  r.type !== 'meds' ? undefined : r.medId ? meds.find((m) => m.id === r.medId) : meds.find((m) => m.petId === r.petId && r.title.startsWith(`Started ${m.name}`))

export const petById = (pets: Pet[], id: string) => pets.find((p) => p.id === id)
