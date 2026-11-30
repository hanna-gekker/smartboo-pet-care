// The care sheet as a PDF — Figma "Care sheet · Letter · page 1" (✏️ Drafts, Nov 30): US Letter, made to be printed
// and put on the fridge. Per pet and per week of the stay, one page: the header, the pet, the grid of things to do
// with a box for each day, Good to know, If something's wrong, and lines for the sitter's own notes.
// Colours are the light theme's (paper is white), as in lib/pdf.ts.

import { ACCENT, INK, MUTED, WARN, wordmarkPng } from './pdf'
import { rowTime, stayLabel, type CarePet, type CareSheet } from './careSheet'
import { formatDay } from './dates'
import { isCutout } from './photo'
import { petColorAt, type PetColor } from './petColors'
import { shareFile } from './shareFile'

const LINE = '#F3F5FA' // surface/subtle = neutral/90: row lines
const BOX = '#8E93AD' // border/control = navy/400: the boxes to tick
const TERTIARY = '#6E6E75' // text/tertiary = gray/500: "—" on a day with nothing to do
const PANEL = '#F8F9FD' // surface/canvas = neutral/80: the pet strip, Good to know
const HONEY = '#FFF6E5' // status/waiting-bg = honey/40: If something's wrong, the allergy pill
const DOT = '#EF4F6C' // status/waiting-dot = rose/500
/** The pet colours (light), behind a cut-out photo. */
const PET: Record<PetColor, string> = { ocean: '#9FBDF2', lavender: '#D2C4F6', pink: '#F7C3D8', butter: '#F7DD86', mint: '#B4E3CC', slate: '#C3CCDB' }

const W = 612
const H = 792
const M = 40
const WEEK = 7

/** The pet's photo as a round PNG (a cut-out on its colour), for jsPDF. */
async function roundPhoto(src: string, colour: string): Promise<string | undefined> {
  const img = new Image()
  img.src = src
  try {
    await img.decode()
  } catch {
    return undefined
  }
  const s = 132
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = s
  const ctx = canvas.getContext('2d')!
  ctx.beginPath()
  ctx.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2)
  ctx.clip()
  if (isCutout(src)) {
    ctx.fillStyle = colour
    ctx.fillRect(0, 0, s, s)
  }
  const k = Math.max(s / img.naturalWidth, s / img.naturalHeight)
  ctx.drawImage(img, (s - img.naturalWidth * k) / 2, (s - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k)
  return canvas.toDataURL('image/png')
}

export async function makeCareSheetPdf(sheet: CareSheet): Promise<Blob> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'pt', format: 'letter' })
  const logo = await wordmarkPng()
  const dates = stayLabel(sheet.from, sheet.to)
  let first = true

  const font = (size: number, color: string, style: 'normal' | 'bold' = 'normal') => {
    doc.setFont('helvetica', style)
    doc.setFontSize(size)
    doc.setTextColor(color)
  }
  /** Shortens a line with "…" until it fits. */
  const fit = (s: string, width: number) => {
    if (doc.getTextWidth(s) <= width) return s
    let t = s
    while (t.length > 1 && doc.getTextWidth(`${t}…`) > width) t = t.slice(0, -1)
    return `${t}…`
  }

  for (const p of sheet.pets) {
    const color = PET[p.pet.color ?? petColorAt(0)]
    const photo = p.pet.photo ? await roundPhoto(p.pet.photo, color) : undefined
    // A page per week of the stay
    for (let w = 0; w < Math.max(1, Math.ceil(sheet.days.length / WEEK)); w++) {
      if (!first) doc.addPage()
      first = false
      const days = sheet.days.slice(w * WEEK, w * WEEK + WEEK)
      await page(p, days, w * WEEK, photo)
    }
  }

  async function page(p: CarePet, days: string[], offset: number, photo?: string) {
    let y = M
    // Header: the wordmark; Care sheet and the dates on the right
    const lh = 20
    doc.addImage(logo.data, 'PNG', M, y, (logo.w / logo.h) * lh, lh)
    font(12, INK, 'bold')
    doc.text('Care sheet', W - M, y + 9, { align: 'right' })
    font(9, MUTED)
    doc.text(dates, W - M, y + 22, { align: 'right' })
    y += 40

    // The pet: photo, name, a line of facts, the allergy pill
    const stripH = 60
    doc.setFillColor(PANEL)
    doc.roundedRect(M, y, W - 2 * M, stripH, 12, 12, 'F')
    let x = M + 12
    if (photo) {
      doc.addImage(photo, 'PNG', x, y + 8, 44, 44)
      x += 56
    }
    const allergy = p.allergies.length ? `No ${p.allergies.join(', no ').toLowerCase()}` : ''
    font(8.5, WARN, 'bold')
    const pillW = allergy ? Math.min(180, doc.getTextWidth(allergy) + 34) : 0
    font(17, INK, 'bold')
    doc.text(fit(p.pet.name, W - M - 12 - pillW - x - 12), x, y + 27)
    font(8.5, MUTED)
    doc.text(fit(p.line, W - M - 12 - pillW - x - 12), x, y + 42)
    if (allergy) {
      const px = W - M - 12 - pillW
      doc.setFillColor(HONEY)
      doc.roundedRect(px, y + 19, pillW, 22, 11, 11, 'F')
      doc.setFillColor(DOT)
      doc.circle(px + 12, y + 30, 3, 'F')
      font(8.5, WARN, 'bold')
      doc.text(fit(allergy, pillW - 28), px + 20, y + 33)
    }
    y += stripH + 18

    // The grid: Every day, then the days as columns with a box in each
    // The days share what the task column leaves, up to 64 each
    const DW = Math.min(64, (W - 2 * M - 196) / days.length)
    const TW = W - 2 * M - DW * days.length
    const col = (i: number) => M + TW + i * DW + DW / 2
    const gridHead = (title: string) => {
      font(11, INK, 'bold')
      doc.text(title, M, y + 10)
      font(8.5, MUTED, 'bold')
      // "Tue 1"
      days.forEach((d, i) => doc.text(`${formatDay(d, { weekday: 'short' })} ${Number(d.slice(8))}`, col(i), y + 10, { align: 'center' }))
      y += 18
      doc.setDrawColor(LINE)
      doc.setLineWidth(1)
      doc.line(M, y, W - M, y)
    }
    gridHead('Every day')
    /** A long list goes on to the next page, under the same day columns. */
    const room = (h: number) => {
      if (y + h <= H - 48) return
      doc.addPage()
      y = M
      gridHead(`${p.pet.name} · continued`)
    }

    for (const g of p.groups) {
      room(48)
      y += 14
      font(7.5, MUTED, 'bold')
      doc.text(g.title.toUpperCase(), M, y)
      y += 4
      for (const r of g.rows) {
        room(30)
        const on = r.on.slice(offset, offset + days.length)
        // A thing that happens once: its day in place of a time
        const once = g.title === 'While you’re away' && on.filter(Boolean).length === 1
        const when = once ? formatDay(days[on.indexOf(true)], { weekday: 'short' }) : rowTime(r)
        const rowH = r.detail ? 30 : 22
        font(8.5, ACCENT, 'bold')
        doc.text(when, M, y + (r.detail ? 17 : 14))
        font(9.5, INK)
        doc.text(fit(r.title, TW - 64), M + 56, y + 13)
        if (r.detail) {
          font(8, MUTED)
          doc.text(fit(r.detail, TW - 64), M + 56, y + 24)
        }
        on.forEach((has, i) => {
          if (has) {
            doc.setDrawColor(BOX)
            doc.setLineWidth(0.9)
            doc.roundedRect(col(i) - 5.5, y + rowH / 2 - 5.5, 11, 11, 2.5, 2.5, 'S')
          } else {
            font(9, TERTIARY)
            doc.text('—', col(i), y + rowH / 2 + 3, { align: 'center' })
          }
        })
        y += rowH
        doc.setDrawColor(LINE)
        doc.setLineWidth(1)
        doc.line(M, y, W - M, y)
      }
    }
    if (!p.groups.length) {
      y += 18
      font(9.5, MUTED)
      doc.text('Nothing set yet. Add a daily routine in SmartBoo: Edit → Care.', M, y)
    }

    // Good to know (care notes) and If something's wrong (vets, owner), side by side, right under the grid; on the
    // next page if they don't fit with a couple of note lines under them
    y += 20
    if (y + 120 + 18 + 50 > H - 40) {
      doc.addPage()
      y = M
    }
    const cw = (W - 2 * M - 12) / 2
    const card = (cx: number, title: string, lines: [string, string?][], fill: string, titleColor: string) => {
      const height = 120
      doc.setFillColor(fill)
      doc.roundedRect(cx, y, cw, height, 12, 12, 'F')
      font(7.5, titleColor, 'bold')
      doc.text(title, cx + 12, y + 18)
      let ly = y + 34
      for (const [a, b] of lines) {
        if (ly > y + height - 10) break
        font(9, INK)
        const wrapped = doc.splitTextToSize(a, cw - 24) as string[]
        for (const l of wrapped.slice(0, 2)) {
          doc.text(l, cx + 12, ly)
          ly += 12
        }
        if (b) {
          font(8.5, MUTED)
          doc.text(b, cx + 12, ly)
          ly += 12
        }
        ly += 4
      }
    }
    card(M, 'GOOD TO KNOW', p.notes.length ? p.notes.map((n) => [n]) : [['No care notes yet.']], PANEL, MUTED)
    card(M + cw + 12, 'IF SOMETHING’S WRONG', sheet.contacts.length ? sheet.contacts.map((c) => [c.name, c.phone]) : [['Add your vet in SmartBoo.']], HONEY, WARN)
    y += 120 + 18

    // Lines for the sitter's own notes fill the rest of the page
    font(7.5, MUTED, 'bold')
    doc.text('NOTES FROM THE SITTER', M, y)
    doc.setDrawColor(BOX)
    doc.setLineWidth(0.4)
    for (let ly = y + 24; ly <= H - 52; ly += 22) doc.line(M, ly, W - M, ly)
    font(8, ACCENT)
    doc.text('Made with SmartBoo · Boo keeps your pet’s records. It isn’t a vet.', M, H - 24)
  }

  return doc.output('blob')
}

/** Makes the care sheet and opens the share sheet. */
export async function shareCareSheet(sheet: CareSheet): Promise<boolean> {
  const blob = await makeCareSheetPdf(sheet)
  const names = sheet.pets.map((p) => p.pet.name).join('-')
  return shareFile(blob, `${names} · Care sheet.pdf`, `${names} · Care sheet`)
}
