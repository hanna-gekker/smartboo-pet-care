// Backup guard (runs with `npm run lint`): a backup the app makes can always be read back, and a bad one is refused.
// Runs src/lib/backup.ts in Node, without a browser: Node strips the TypeScript types itself, and the Capacitor
// plugins are swapped for small stand-ins (the files live in memory).

import { registerHooks } from 'node:module'

const stub = (code) => ({ format: 'module', source: code, shortCircuit: true })
const STUBS = {
  '@capacitor/filesystem': `
    const files = (globalThis.__files ??= new Map())
    export const Directory = { Data: 'DATA', Cache: 'CACHE' }
    export const Encoding = { UTF8: 'utf8' }
    export const Filesystem = {
      async writeFile({ path, data }) { files.set(path, data); return { uri: 'mem://' + path } },
      async readFile({ path }) { if (!files.has(path)) throw new Error('no file'); return { data: files.get(path) } },
      async deleteFile({ path }) { files.delete(path) },
      async rmdir({ path }) { for (const k of [...files.keys()]) if (k.startsWith(path + '/')) files.delete(k) },
      async getUri({ path }) { return { uri: 'mem://' + path } },
    }`,
  '@capacitor/core': `export const Capacitor = { isNativePlatform: () => false, getPlatform: () => 'web' }`,
  '@capacitor/local-notifications': `export const LocalNotifications = new Proxy({}, { get: () => async () => ({ display: 'denied', notifications: [] }) })`,
}

registerHooks({
  resolve(specifier, context, next) {
    if (specifier in STUBS) return { url: `stub:${specifier}`, shortCircuit: true }
    // The app's imports have no extension (Vite adds it): try .ts
    if (/^\.\.?\//.test(specifier) && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      try {
        return next(`${specifier}.ts`, context)
      } catch {
        // not a .ts file
      }
    }
    return next(specifier, context)
  },
  load(url, context, next) {
    if (url.startsWith('stub:')) return stub(STUBS[url.slice(5)])
    return next(url, context)
  },
})

const problems = []
const check = (ok, what) => {
  if (!ok) problems.push(what)
}

const { makeBackup, readBackup, restoreBackup, BackupError } = await import('../src/lib/backup.ts')
const { useApp } = await import('../src/data/useApp.ts')
const { sampleData, emptyData } = await import('../src/data/sample.ts')
const { savePaperFile, readPaperFile } = await import('../src/data/store.ts')

const app = () => useApp.getState()
const load = (data) => app().restore({ ...data, loaded: true })
const fileOf = async (obj) => new Blob([typeof obj === 'string' ? obj : JSON.stringify(obj)])
const roundTrip = async (what) => {
  const text = await (await makeBackup()).text()
  load(emptyData())
  try {
    await restoreBackup(await readBackup(await fileOf(text)))
  } catch (error) {
    problems.push(`${what}: the app's own backup was refused (${error?.problem ?? error})`)
  }
}
const rejects = async (obj, problem, what) => {
  try {
    await readBackup(await fileOf(obj))
    problems.push(`${what}: was accepted`)
  } catch (error) {
    check(error instanceof BackupError && error.problem === problem, `${what}: wanted ${problem}, got ${error?.problem ?? error}`)
  }
}

// (a) the sample household, with this phone's Boo id, and a kept paper
const sample = sampleData()
const doc = { id: 'doc-check', petId: sample.pets[0].id, title: 'Check paper', date: '2026-11-30', fileName: 'doc-check.jpg' }
load({ ...sample, documents: [...sample.documents, doc], settings: { ...sample.settings, deviceId: 'phone-A', booConsent: true } })
await savePaperFile('doc-check.jpg', 'iVBORw0KGgo=')
const counts = (s) => [s.pets.length, s.records.length, s.vaccines.length, s.meds.length, s.tasks.length, s.documents.length].join('/')
const before = counts(app())
const file = await makeBackup().then((b) => b.text()).then(JSON.parse)
check(!('deviceId' in file.data.settings), '(a) the backup carries the Boo device id')
check(file.papers['doc-check.jpg'] === 'iVBORw0KGgo=', '(a) the kept paper is missing from the backup')
load({ ...emptyData(), settings: { remindDaysBefore: 14, booConsent: false, deviceId: 'phone-B' } })
globalThis.__files.clear()
const previous = await restoreBackup(await readBackup(await fileOf(file)))
check(counts(app()) === before, `(a) sample: ${counts(app())} after restore, ${before} before`)
check((await readPaperFile('doc-check.jpg')) === 'iVBORw0KGgo=', '(a) the paper was not put back')
check(app().settings.deviceId === 'phone-B' && app().settings.booConsent === false, '(a) restore took the backup’s device id or AI consent')
check(previous.pets.length === 0, '(a) restore did not return what was there before (for Undo)')
console.log(`(a) sample data round trip: ${counts(app())} pets/records/vaccines/meds/tasks/documents, paper back, this phone's id kept`)

// (b) what the app really stores for cleared fields: '' (PetForm, a cleared date input, Boo's vaccine due)
const pip = { id: 'pet-pip', name: 'Pip', species: 'cat', breed: '', birthDate: '', weightUnit: 'lb', allergies: [], routine: [{ id: 'r1', time: '', title: 'Breakfast', detail: '' }] }
load({
  ...emptyData(),
  pets: [pip],
  vaccines: [{ id: 'v1', petId: 'pet-pip', name: 'Rabies', given: '2026-03-01', due: '' }],
  records: [{ id: 'r1', petId: 'pet-pip', type: 'document', date: '03/01/2026', title: 'Invoice', amount: Number.NaN }],
  tasks: [{ id: 't1', petId: 'pet-pip', kind: 'reminder', title: 'Brush', date: '2026-12-01', time: '' }],
  settings: { remindDaysBefore: 14, booConsent: false, gapHintHiddenUntil: '', dailyTime: 'off' },
})
await roundTrip('(b)')
check(app().pets[0]?.name === 'Pip' && !app().pets[0].birthDate && !app().pets[0].breed, '(b) a pet with empty breed / date of birth did not come back')
check(app().vaccines[0]?.name === 'Rabies' && !app().vaccines[0].due, '(b) a vaccine with due: "" did not come back')
check(app().records[0]?.date === '03/01/2026', '(b) a paper date in another shape did not come back')
console.log("(b) '' in breed, birthDate, due, time, gapHintHiddenUntil, a NaN amount, a date as written on a paper: restored")

// (c) a field the schema doesn't know (added to the app later) survives
load({ ...emptyData(), pets: [{ ...pip, nickname: 'Pipster', breed: 'Tabby' }], settings: { remindDaysBefore: 7, booConsent: false, futureSetting: { on: true } } })
await roundTrip('(c)')
check(app().pets[0]?.nickname === 'Pipster', '(c) an unknown field on a pet was dropped')
check(app().settings.futureSetting?.on === true, '(c) an unknown field in settings was dropped')
console.log('(c) unknown fields on a pet and in settings: kept')

// (d) still refused
const good = await makeBackup().then((b) => b.text()).then(JSON.parse)
await rejects({ ...good, app: 'other' }, 'not-smartboo', '(d) wrong app')
await rejects({ ...good, version: 2 }, 'newer-version', '(d) version 2')
await rejects({ ...good, papers: { '../x': 'AAAA' } }, 'bad-paper', '(d) a paper named ../x')
await rejects({ ...good, data: { ...good.data, documents: [{ ...doc, fileName: '../../x' }] } }, 'bad-data', '(d) a document pointing to ../../x')
await rejects({ ...good, data: { ...good.data, pets: [{ ...pip, species: 'dragon' }] } }, 'bad-data', "(d) species: 'dragon'")
await rejects({ ...good, data: { ...good.data, pets: 'nope' } }, 'bad-data', '(d) pets not a list')
await rejects({ hello: 'world' }, 'not-smartboo', '(d) a random JSON')
await rejects('not json at all', 'not-json', '(d) a non-JSON file')
console.log('(d) wrong app, version 2, ../x paper, ../../x document, dragon, broken pets, random JSON, non-JSON: refused')

if (problems.length) {
  console.error(`\nBackup check: ${problems.length} problem(s)\n${problems.map((p) => `- ${p}`).join('\n')}`)
  process.exit(1)
}
console.log('Backup check: ok')
