// Takes sharp pictures of the real app for the marketing site: opens the app in headless Chrome at iPhone size (3×),
// loads the sample pets, saves the screens the page shows (today, papers, folder, schedule, and Rocky's pack card),
// then walks Boo → the sample vet paper → the review card and saves that too. Everything lands in
// site/src/assets/shots/ as <name>-light.png / <name>-dark.png. Nothing here calls the AI: the sample paper is read
// by the stand-in Boo. After a run, cut the pack card out of its sheet (the page shows card-*.png):
//   sips -c 1240 1010 --cropOffset 765 62 packcard-light.png --out card-light.png   (and the same for dark)
//
//   1. start the app:  npm run dev -- --port 5174
//   2. run:            node site/scripts/shots.mjs [light|dark]
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const APP = process.env.APP_URL ?? 'http://localhost:5174'
const theme = process.argv[2] === 'dark' ? 'dark' : 'light'
const out = new URL('../src/assets/shots/', import.meta.url).pathname
const chromePath = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PORT = 9333

mkdirSync(out, { recursive: true })
const chrome = spawn(chromePath, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'smartboo-shots-'))}`, '--no-first-run', '--lang=en-US', '--accept-lang=en-US', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const pages = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()
      const page = pages.find((p) => p.type === 'page')
      if (page) return page.webSocketDebuggerUrl
    } catch {}
    await sleep(200)
  }
  throw new Error('Chrome did not start')
}

const ws = new WebSocket(await connect())
await new Promise((r) => ws.addEventListener('open', r, { once: true }))
let seq = 0
const waiting = new Map()
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data)
  if (msg.id && waiting.has(msg.id)) {
    waiting.get(msg.id)(msg)
    waiting.delete(msg.id)
  }
})
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const id = ++seq
    waiting.set(id, resolve)
    ws.send(JSON.stringify({ id, method, params }))
  })
const run = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value

/** Taps the first visible button or link whose label or text contains `label`. */
async function tap(label, how = 'includes') {
  const ok = await run(`(() => {
    const want = ${JSON.stringify(label)}.toLowerCase()
    const hit = (text) => (${JSON.stringify(how)} === 'exact' ? text === want : ${JSON.stringify(how)} === 'starts' ? text.startsWith(want) : text.includes(want))
    const all = [...document.querySelectorAll('button, a, [role="button"], label')]
    const el = all.find((b) => b.offsetParent !== null && (hit((b.getAttribute('aria-label') ?? '').toLowerCase()) || hit(b.textContent.trim().toLowerCase())))
    if (!el) return false
    el.click()
    return true
  })()`)
  if (!ok) console.log(`  (no button "${label}")`)
  await sleep(900)
  return ok
}

async function shot(name) {
  const { result } = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(join(out, `${name}-${theme}.png`), Buffer.from(result.data, 'base64'))
  console.log(`saved ${name}-${theme}.png`)
}

const labels = () => run(`[...document.querySelectorAll('button, a')].filter((b) => b.offsetParent !== null).map((b) => b.getAttribute('aria-label') || b.textContent.trim()).filter(Boolean).join(' | ')`)

try {
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true })
  await send('Emulation.setLocaleOverride', { locale: 'en-US' })
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] })
  await send('Page.navigate', { url: APP })
  await sleep(5000)

  await tap('Try with sample pets')
  await sleep(1500)

  // The tour: the screens the page shows inside its phone, with the sample pets
  const debug = async (name) => process.env.DEBUG && console.log(`[${name}]`, await labels())
  await shot('today')
  await debug('today')
  await tap('Papers', 'exact')
  await sleep(800)
  await shot('papers')
  await debug('papers')
  await tap('Pets', 'exact')
  await sleep(800)
  await shot('pets')
  await debug('pets')
  await tap('Rocky', 'starts')
  await sleep(1200)
  await shot('folder')
  await debug('folder')
  await tap('pack card')
  await sleep(1500)
  await shot('packcard')
  await send('Page.navigate', { url: APP })
  await sleep(3000)
  await tap('Schedule', 'exact')
  await sleep(1000)
  await shot('schedule')
  await debug('schedule')
  await send('Page.navigate', { url: APP })
  await sleep(3000)

  await tap('Boo')
  await tap('Snap')
  await tap('Try a sample one')
  await sleep(1200)
  // The one-time AI consent, if the app asks for it here
  if ((await labels())?.includes('Continue')) await tap('Continue')
  await sleep(6000)
  // Date fields: Chrome on a Mac draws them in the Mac's own region format (15.03.2024 here), whatever --lang says.
  // An iPhone set to the US shows a date field as plain text, "Mar 15, 2024", with no calendar icon. Draw them that
  // way, so the picture shows what a US owner sees.
  await run(`document.querySelectorAll('input[type="date"]').forEach((field) => {
    if (!field.value) return
    const [y, m, d] = field.value.split('-').map(Number)
    const shown = new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    field.type = 'text'
    field.value = shown
  })`)
  await sleep(300)
  await shot('review')
  if (process.env.DEBUG) console.log(await labels())
} finally {
  ws.close()
  chrome.kill()
}
