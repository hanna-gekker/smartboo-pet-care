// Takes sharp pictures of the real app for the marketing site: opens the app in headless Chrome at iPhone size (3×),
// walks through "Try with sample pets" → Today → Boo → the sample vet paper → the review card, and saves each screen
// to site/src/assets/shots/. Nothing here calls the AI: the sample paper is read by the stand-in Boo.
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
async function tap(label) {
  const ok = await run(`(() => {
    const want = ${JSON.stringify(label)}.toLowerCase()
    const all = [...document.querySelectorAll('button, a, [role="button"], label')]
    const el = all.find((b) => b.offsetParent !== null && ((b.getAttribute('aria-label') ?? '').toLowerCase().includes(want) || b.textContent.trim().toLowerCase().includes(want)))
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

  await shot('welcome')
  await tap('Try with sample pets')
  await sleep(1500)
  await shot('today')

  await tap('Boo')
  await shot('boo-sheet')
  await tap('Snap')
  await shot('snap')
  await tap('Try a sample one')
  await sleep(1200)
  // The one-time AI consent, if the app asks for it here
  if ((await labels())?.includes('Continue')) await tap('Continue')
  await sleep(6000)
  await shot('review')
  if (process.env.DEBUG) console.log(await labels())
  await tap('Looks right')
  await sleep(1200)
  await shot('remind')
  if (process.env.DEBUG) console.log(await labels())
} finally {
  ws.close()
  chrome.kill()
}
