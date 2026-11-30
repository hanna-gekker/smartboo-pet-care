// Share card: the Pack card (components/PackCard.tsx) drawn as a picture, then the iOS share sheet (a share sheet or
// a download in a browser). Drawn on a canvas by hand, with the app's colours read from the theme, so it looks like
// the card on screen. "Made with SmartBoo" goes under the card.

import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import wave from '../assets/boo/wave.webp'
import { animals } from '../components/petAnimals'
import type { PackStat } from '../components/PackCard'
import type { Pet } from '../data/types'
import { petColorAt } from './petColors'
import { isCutout } from './photo'
import { isNative } from './reminders'

const W = 390 // the picture, in points (drawn at 3×)
const H = 540
const SCALE = 3
const CARD = { x: 40, y: 60, w: 310, h: 400 } // the card; the pet pops up 40 above it

/** A theme colour (a CSS variable) as a colour the canvas understands. */
function colour(name: string): string {
  const el = document.createElement('span')
  el.style.color = `var(--${name})`
  document.body.appendChild(el)
  const c = getComputedStyle(el).color
  el.remove()
  return c
}

const font = (size: number, weight = 400) => `${weight} ${size}px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif`

async function load(src: string): Promise<HTMLImageElement> {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const p = new Path2D('M10 0C11 7 13 9 20 10C13 11 11 13 10 20C9 13 7 11 0 10C7 9 9 7 10 0Z')
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s / 20, s / 20)
  ctx.fill(p)
  ctx.restore()
}

/** Shortens a line with "…" until it fits. */
function fit(ctx: CanvasRenderingContext2D, text: string, width: number): string {
  if (ctx.measureText(text).width <= width) return text
  let t = text
  while (t.length > 1 && ctx.measureText(`${t}…`).width > width) t = t.slice(0, -1)
  return `${t}…`
}

/** The Pack card as a PNG. */
export async function drawPackCard(pet: Pet, subtitle: string, stats: PackStat[]): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = W * SCALE
  canvas.height = H * SCALE
  const ctx = canvas.getContext('2d')!
  ctx.scale(SCALE, SCALE)
  const c = pet.color ?? petColorAt(0)
  const ink = colour('text-primary')
  const muted = colour('text-secondary')
  const white = colour('pet-animal')

  ctx.fillStyle = colour('surface-canvas')
  ctx.fillRect(0, 0, W, H)

  // The card: shadow, gradient, shine, sparkles
  ctx.save()
  ctx.shadowColor = colour('glass-shadow')
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 18
  const grad = ctx.createLinearGradient(0, CARD.y, 0, CARD.y + CARD.h)
  grad.addColorStop(0, colour(`pet-${c}`))
  grad.addColorStop(1, colour(`pet-${c}-deep${c === 'butter' ? '-end' : ''}`))
  ctx.fillStyle = grad
  roundRect(ctx, CARD.x, CARD.y, CARD.w, CARD.h, 24)
  ctx.fill()
  ctx.restore()

  ctx.save()
  roundRect(ctx, CARD.x, CARD.y, CARD.w, CARD.h, 24)
  ctx.clip()
  if (pet.photo && !isCutout(pet.photo)) {
    const img = await load(pet.photo)
    const s = Math.max(CARD.w / img.naturalWidth, 300 / img.naturalHeight)
    ctx.drawImage(img, CARD.x + (CARD.w - img.naturalWidth * s) / 2, CARD.y + (300 - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s)
  }
  if (!pet.photo) {
    // The species drawing, like PetPlaceholder `bare`
    ctx.save()
    ctx.translate(CARD.x + (CARD.w - 220) / 2, CARD.y + 24)
    ctx.scale(2.2, 2.2)
    for (const p of animals[pet.species]) {
      const path = new Path2D(p.d)
      const fill = p.face ? colour('pet-animal-eye') : white
      if (p.stroke) {
        ctx.strokeStyle = fill
        ctx.lineWidth = p.stroke
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.stroke(path)
      }
      if (!p.line) {
        ctx.fillStyle = fill
        ctx.fill(path)
      }
    }
    ctx.restore()
  }
  ctx.save()
  ctx.translate(CARD.x + CARD.w / 2, CARD.y + 118)
  ctx.rotate((-28 * Math.PI) / 180)
  const shine = ctx.createLinearGradient(0, -70, 0, 70)
  // The same white at 0 → 45% → 0 ("transparent" would fade through grey on a canvas)
  const clear = white.replace('rgb(', 'rgba(').replace(')', ', 0)')
  shine.addColorStop(0, clear)
  shine.addColorStop(0.5, white.replace('rgb(', 'rgba(').replace(')', ', 0.45)'))
  shine.addColorStop(1, clear)
  ctx.fillStyle = shine
  ctx.fillRect(-CARD.w, -70, CARD.w * 2, 140)
  ctx.restore()
  ctx.fillStyle = white
  for (const [x, y, s] of [[0.07, 0.06, 18], [0.86, 0.14, 14], [0.11, 0.35, 10], [0.88, 0.47, 20]]) sparkle(ctx, CARD.x + CARD.w * x, CARD.y + CARD.h * y, s)
  ctx.restore()
  ctx.strokeStyle = colour('border-card')
  ctx.lineWidth = 1.5
  roundRect(ctx, CARD.x + 0.75, CARD.y + 0.75, CARD.w - 1.5, CARD.h - 1.5, 24)
  ctx.stroke()

  // A cut-out pet pops up over the card's top edge
  if (pet.photo && isCutout(pet.photo)) {
    const img = await load(pet.photo)
    ctx.save()
    ctx.shadowColor = colour('glass-shadow')
    ctx.shadowBlur = 12
    ctx.shadowOffsetY = 8
    // Fitted into a 296 square, standing on its bottom edge (like object-contain object-bottom on screen)
    const k = Math.min(296 / img.naturalWidth, 296 / img.naturalHeight)
    const w = img.naturalWidth * k
    const h = img.naturalHeight * k
    ctx.drawImage(img, CARD.x + (CARD.w - w) / 2, CARD.y - 40 + 296 - h, w, h)
    ctx.restore()
  }

  // The panel: name, species · breed, facts
  const panelH = stats.length ? 150 : 96
  const px = CARD.x + 12
  const pw = CARD.w - 24
  const py = CARD.y + CARD.h - 12 - panelH
  ctx.fillStyle = colour('surface-card')
  roundRect(ctx, px, py, pw, panelH, 16)
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = ink
  ctx.font = font(32, 500)
  ctx.fillText(fit(ctx, pet.name, pw - 32), px + pw / 2, py + 52)
  ctx.fillStyle = muted
  ctx.font = font(15)
  ctx.fillText(fit(ctx, subtitle, pw - 32), px + pw / 2, py + 76)
  const shown = stats.slice(0, 3)
  shown.forEach((s, i) => {
    const cw = (pw - 32) / shown.length
    const cx = px + 16 + cw * i + cw / 2
    ctx.fillStyle = ink
    ctx.font = font(17, 500)
    ctx.fillText(fit(ctx, s.value, cw - 8), cx, py + 112)
    ctx.fillStyle = muted
    ctx.font = font(13)
    ctx.fillText(fit(ctx, s.label, cw - 8), cx, py + 132)
  })

  // Boo waves from the corner
  const boo = await load(wave)
  const bw = 64
  ctx.drawImage(boo, CARD.x - 16, CARD.y + CARD.h + 12 - bw * (boo.naturalHeight / boo.naturalWidth), bw, bw * (boo.naturalHeight / boo.naturalWidth))

  ctx.fillStyle = muted
  ctx.font = font(13)
  ctx.fillText('Made with SmartBoo', W / 2, H - 28)

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No picture'))), 'image/png'))
}

const base64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).split(',')[1])
    r.onerror = reject
    r.readAsDataURL(blob)
  })

/** Draws the Pack card and opens the share sheet. False when it was closed or nothing could share. */
export async function sharePackCard(pet: Pet, subtitle: string, stats: PackStat[]): Promise<boolean> {
  const blob = await drawPackCard(pet, subtitle, stats)
  const title = `${pet.name}’s pack card`
  const fileName = `${pet.name.replace(/[^\w-]+/g, '-') || 'pet'}-pack-card.png`
  if (isNative()) {
    const { uri } = await Filesystem.writeFile({ path: fileName, data: await base64(blob), directory: Directory.Cache })
    try {
      await Share.share({ title, files: [uri], dialogTitle: title })
      return true
    } catch {
      return false
    }
  }
  const files = [new File([blob], fileName, { type: 'image/png' })]
  if (navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files, title })
      return true
    } catch {
      return false
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = fileName
  a.click()
  return true
}
