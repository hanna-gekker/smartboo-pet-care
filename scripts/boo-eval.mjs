// Checks Boo's server function end to end, the way the app will call it:
// the made-up papers (evals/boo/out, from make-papers.mjs), the test phrases (evals/boo/phrases.mjs), the care
// notes for Fill it in (evals/boo/routines.mjs) and the trips told to Boo on the care sheet (evals/boo/trips.mjs).
//
// Run:  npm run functions          (in another terminal: the function on http://localhost:8788)
//       node scripts/boo-eval.mjs [--url=https://smartboo-pet-care.pages.dev] [--only=papers|phrases|routines|trips] [--device=eval-2]

import fs from 'node:fs'
import path from 'node:path'
import { PAPERS } from '../evals/boo/papers.mjs'
import { CONTEXT, PHRASES } from '../evals/boo/phrases.mjs'
import { ROUTINES } from '../evals/boo/routines.mjs'
import { TODAY, TRIPS } from '../evals/boo/trips.mjs'
import { scorePaper } from '../evals/boo/score.mjs'

const option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1]
const URL_ = `${option('url') ?? 'http://localhost:8788'}/api/boo`
const ONLY = option('only')
// The function counts calls per device per day (50); another made-up device id for a second run on the same day
const DEVICE = option('device') ?? 'eval-script'
const MEDIA = { '.jpg': 'image/jpeg', '.png': 'image/png', '.pdf': 'application/pdf' }

// There are more test cases than one device may ask in a day, so every 40 calls go out under the next made-up id
let calls = 0
const ask = async (body) => {
  const started = performance.now()
  const res = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Boo-Device': `${DEVICE}-${Math.floor(calls++ / 40)}` }, body: JSON.stringify(body) })
  return { status: res.status, json: await res.json().catch(() => null), sec: ((performance.now() - started) / 1000).toFixed(1) }
}

let ok = 0, all = 0
const tally = (score) => { const [a, b] = score.split('/').map(Number); ok += a; all += b }

if (!ONLY || ONLY === 'papers') {
  console.log(`\nPapers → ${URL_}`)
  for (const p of PAPERS) {
    const file = path.join('evals/boo/out', p.file)
    if (!fs.existsSync(file)) { console.log(`  (missing ${file} — run node evals/boo/make-papers.mjs)`); continue }
    const { status, json, sec } = await ask({ type: 'paper', mediaType: MEDIA[path.extname(file)], data: fs.readFileSync(file).toString('base64') })
    const { score, misses } = status === 200 ? scorePaper(json.paper, p.expected) : { score: '0/1', misses: [`HTTP ${status} ${JSON.stringify(json)}`] }
    tally(score)
    console.log(`  ${misses.length ? '✗' : '✓'} ${p.file.padEnd(30)} ${score.padStart(6)}  ${sec}s${misses.length ? `  ${misses.join(' · ')}` : ''}`)
  }
}

if (!ONLY || ONLY === 'phrases') {
  console.log(`\nPhrases → ${URL_}`)
  for (const c of PHRASES) {
    const { status, json, sec } = await ask({ type: 'phrase', text: c.text, context: CONTEXT, ...(c.before && { before: c.before }) })
    const got = json?.phrase
    const misses = []
    let checks = 0
    const check = (label, pass, seen) => { checks++; if (!pass) misses.push(`${label}: ${JSON.stringify(seen)}`) }
    if (status !== 200 || !got) { checks++; misses.push(`HTTP ${status} ${JSON.stringify(json)}`) } else {
      check('kind', c.kinds.includes(got.kind), got.kind)
      const ids = [...got.petIds].sort().join(','), want = [...c.petIds].sort().join(',')
      if (!c.petIdsAny) check('pets', c.petIdsSubset ? got.petIds.length > 1 && got.petIds.every((id) => c.petIds.includes(id)) : ids === want, got.petIds)
      if (c.weight) check('weight', got.weight?.value === c.weight.value && got.weight?.unit === c.weight.unit, got.weight)
      if (c.vaccineIds) check('vaccines', (got.question?.vaccineIds ?? []).join(',') === c.vaccineIds.join(','), got.question?.vaccineIds)
      // Every phrase: how many separate things it was split into (none unless the case says so)
      check('parts', (got.parts ?? []).length === (c.parts ?? 0), got.parts)
      if (c.partsLike) check('parts say', c.partsLike.every((re, i) => re.test(got.parts?.[i] ?? '')), got.parts)
      if (c.topics) check('topics', (got.question?.topics ?? []).join() === c.topics.join(), got.question?.topics)
      if (c.topicsNot) check('topics', !(got.question?.topics ?? []).some((t) => c.topicsNot.includes(t)), got.question?.topics)
      if (c.taskIdsAny) check('tasks', (got.question?.taskIds ?? []).length > 0 && got.question.taskIds.every((id) => c.taskIdsAny.includes(id)), got.question?.taskIds)
      if (c.period) check('period', got.question?.period === c.period, got.question?.period)
      if (c.taskIds) check('tasks', (got.question?.taskIds ?? [])[0] === c.taskIds[0], got.question?.taskIds)
      if (c.recordIds) check('records', (got.question?.recordIds ?? [])[0] === c.recordIds[0], got.question?.recordIds)
      if (c.meds)
        check(
          'meds',
          got.meds?.perDay === c.meds.perDay &&
            got.meds?.days === c.meds.days &&
            (c.meds.often === undefined || got.meds?.often === c.meds.often) &&
            (c.meds.weekdays === undefined || [...(got.meds?.weekdays ?? [])].sort().join() === [...c.meds.weekdays].sort().join()) &&
            (c.meds.perWeek === undefined || got.meds?.perWeek === c.meds.perWeek),
          got.meds,
        )
      if (c.reminder) check('reminder', (got.reminder?.date ?? null) === c.reminder.date && (got.reminder?.time ?? null) === c.reminder.time && (got.reminder?.repeat ?? 'none') === (c.reminder.repeat ?? 'none'), got.reminder)
      // What Boo wrote, without the owner's own words it hands back (parts)
      const wrote = JSON.stringify({ ...got, parts: undefined, said: undefined })
      if (c.english) check('english', !/[\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF]/.test(wrote), wrote)
      if (c.like) check('wording', c.like.test(wrote), wrote)
      if (c.likeNot) check('wording', !c.likeNot.test(wrote), wrote)
      if (c.newPet) check('new pet', got.newPet?.name === c.newPet.name && got.newPet?.species === c.newPet.species && got.newPet?.ageMonths === c.newPet.ageMonths, got.newPet)
    }
    ok += checks - misses.length; all += checks
    const extra = got?.symptom?.question ? `  “${got.symptom.question}”` : ''
    console.log(`  ${misses.length ? '✗' : '✓'} ${c.text.padEnd(64)} ${got?.kind ?? ''} ${sec}s${extra}${misses.length ? `  ${misses.join(' · ')}` : ''}`)
  }
}

if (!ONLY || ONLY === 'routines') {
  console.log(`\nRoutines → ${URL_}`)
  for (const c of ROUTINES) {
    const { status, json, sec } = await ask({ type: 'routine', notes: c.notes, pet: c.pet })
    const items = json?.routine?.items
    const misses = []
    let checks = 0
    const check = (label, pass) => { checks++; if (!pass) misses.push(label) }
    if (status !== 200 || !items) { checks++; misses.push(`HTTP ${status} ${JSON.stringify(json)}`) } else {
      check(`count ${items.length} not in ${c.count.join('–')}`, items.length >= c.count[0] && items.length <= c.count[1])
      for (const w of c.want) check(`missing ${w.title} @ ${w.time}`, items.some((i) => w.title.test(`${i.title} ${i.detail ?? ''}`) && (i.time ?? null) === w.time))
      for (const n of c.never) check(`has ${n}`, !items.some((i) => n.test(`${i.title} ${i.detail ?? ''}`)))
      if (c.allTimesNull) check('made up a time', items.every((i) => i.time === null))
    }
    ok += checks - misses.length; all += checks
    const seen = items?.map((i) => `${i.time ?? '—'} ${i.title}${i.detail ? ` (${i.detail})` : ''}`).join(' · ') ?? ''
    console.log(`  ${misses.length ? '✗' : '✓'} ${c.name.padEnd(48)} ${sec}s  ${seen}${misses.length ? `  ✗ ${misses.join(' · ')}` : ''}`)
  }
}

if (!ONLY || ONLY === 'trips') {
  console.log(`\nTrips → ${URL_}`)
  for (const c of TRIPS) {
    const { status, json, sec } = await ask({ type: 'trip', text: c.text, today: TODAY, pet: c.pet })
    const t = json?.trip
    const misses = []
    let checks = 0
    const check = (label, pass) => { checks++; if (!pass) misses.push(label) }
    if (status !== 200 || !t) { checks++; misses.push(`HTTP ${status} ${JSON.stringify(json)}`) } else {
      const line = (i) => `${i.title} ${i.detail ?? ''}`
      check(`dates ${t.from}…${t.to}, want ${c.from}…${c.to}`, t.from === c.from && t.to === c.to)
      check(`routine count ${t.routine.length} not in ${c.counts.routine.join('–')}`, t.routine.length >= c.counts.routine[0] && t.routine.length <= c.counts.routine[1])
      check(`things count ${t.things.length} not in ${c.counts.things.join('–')}`, t.things.length >= c.counts.things[0] && t.things.length <= c.counts.things[1])
      for (const w of c.routine)
        check(`missing ${w.title} @ ${w.time}${w.often ? ` ${w.often}` : ''}`, t.routine.some((i) => w.title.test(line(i)) && (i.time ?? null) === w.time && (!w.often || (i.often === w.often && w.weekdays.every((d) => i.weekdays.includes(d))))))
      for (const w of c.things) check(`missing thing ${w}`, t.things.some((x) => w.test(x.title)))
      for (const n of c.neverRoutine) check(`routine has ${n}`, !t.routine.some((i) => n.test(line(i))))
      for (const n of c.neverThings) check(`things have ${n}`, !t.things.some((x) => n.test(x.title)))
      if (c.allTimesNull) check('made up a time', t.routine.every((i) => i.time === null))
    }
    ok += checks - misses.length; all += checks
    const seen = t ? `${t.from ?? '—'}…${t.to ?? '—'} | ${t.routine.map((i) => `${i.time ?? '—'} ${i.title}${i.often !== 'every day' ? ` [${i.often} ${i.weekdays.join(',')}]` : ''}`).join(' · ')} | ${t.things.map((x) => x.title).join(' · ')}` : ''
    console.log(`  ${misses.length ? '✗' : '✓'} ${c.name.padEnd(48)} ${sec}s  ${seen}${misses.length ? `  ✗ ${misses.join(' · ')}` : ''}`)
  }
}

console.log(`\nScore: ${ok}/${all} checks right (${Math.round((ok / all) * 100)}%)`)
