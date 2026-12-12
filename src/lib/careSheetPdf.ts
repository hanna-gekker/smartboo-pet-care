// The care sheet as a PDF — Figma "Pet sitter · care sheet 2.0 · PDF" (✏️ Drafts, Dec 1), COMPONENTS §50: US
// Letter, made to be printed and put on the fridge. Per pet one page (with dates: one per week of the stay): the
// header, the pet, the table of things to do in its groups (Every day … Meds now … While you're away) with a photo
// where there is one, then Good to know, If something's wrong and lines for the sitter's own notes. A pet with a
// packing list gets one more page, "Rocky's things": a box to tick when the sitter gets each thing and one for when
// it comes back (COMPONENTS §52).
// Without dates the table has a "when" column; with dates a box on each day a row is due and a dash on the others.
// Colours are the light theme's (paper is white), as in lib/pdf.ts. Meaning never rides on colour alone.

import { anyLetters } from './pdfText'
import { ACCENT, INK, MUTED, WARN, wordmarkPng } from './pdf'
import { AWAY, stayLabel, type CareGroup, type CarePet, type CareSheet } from './careSheet'
import { formatDay } from './dates'
import { isCutout } from './photo'
import { petColorAt } from './petColors'
import { stickerUrl } from './petSticker'
import { shareFile } from './shareFile'

const LINE = '#DFE3EE' // border/card on paper: row lines
const BOX = '#8E93AD' // border/control = navy/400: the boxes to tick
const TERTIARY = '#6E6E75' // text/tertiary = gray/500: "–" on a day with nothing to do
const PANEL = '#F3F5FA' // surface/subtle: Good to know
const HONEY = '#FFF6E5' // status/waiting-bg = honey/40: If something's wrong
const HONEY_EDGE = '#F2D9A6' // status/waiting-border

const W = 612
const H = 792
const M = 32
const WEEK = 7

/** A photo drawn into a square PNG for jsPDF: a sticker whole, a plain photo cropped to fill, corners rounded.
 *  `whole`: the source is a sticker that isn't a cut-out photo (a pet's drawn sticker). */
async function squarePhoto(src: string, size: number, radius: number, whole = false): Promise<string | undefined> {
  const img = new Image()
  img.src = src
  try {
    await img.decode()
  } catch {
    return undefined
  }
  const s = size * 3
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = s
  const ctx = canvas.getContext('2d')!
  const sticker = whole || isCutout(src)
  if (!sticker) {
    ctx.beginPath()
    ctx.roundRect(0, 0, s, s, radius * 3)
    ctx.clip()
  }
  const k = (sticker ? Math.min : Math.max)(s / img.naturalWidth, s / img.naturalHeight)
  ctx.drawImage(img, (s - img.naturalWidth * k) / 2, (s - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k)
  return canvas.toDataURL('image/png')
}

/** The pet's table: the routine's groups, Meds now, then While you're away. */
function tableOf(p: CarePet): CareGroup[] {
  const routine = p.groups.filter((g) => g.title !== AWAY)
  const away = p.groups.filter((g) => g.title === AWAY)
  return [...routine, ...(p.meds.length ? [{ title: 'Meds now', rows: p.meds }] : []), ...away]
}

export async function makeCareSheetPdf(sheet: CareSheet): Promise<Blob> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'pt', format: 'letter' })
  anyLetters(doc)
  const logo = await wordmarkPng()
  const dates = sheet.from && sheet.to ? stayLabel(sheet.from, sheet.to) : ''
  const withDates = sheet.days.length > 0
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
    // No photo: the pet's drawn sticker (COMPONENTS §51)
    const photo = p.pet.photo ? await squarePhoto(p.pet.photo, 64, 16) : await squarePhoto(stickerUrl(p.pet.species, p.pet.color ?? petColorAt(0), { size: 192 }), 64, 16, true)
    const table = tableOf(p)
    // The rows' own photos, once
    const thumbs = new Map<string, string | undefined>()
    for (const g of table) for (const r of g.rows) if (r.photo && !thumbs.has(r.photo)) thumbs.set(r.photo, await squarePhoto(r.photo, 32, 8))
    const weeks = withDates ? Math.ceil(sheet.days.length / WEEK) : 1
    for (let w = 0; w < weeks; w++) {
      if (!first) doc.addPage()
      first = false
      page(p, table, thumbs, sheet.days.slice(w * WEEK, w * WEEK + WEEK), w * WEEK, photo)
    }
    if (p.packing.length) {
      doc.addPage()
      things(p, photo)
    }
  }

  /** The top of every page: the wordmark, Care sheet and the dates, then the pet. Gives back where the page goes on. */
  function head(p: CarePet, photo?: string): number {
    let y = M
    // Header: the wordmark; Care sheet and the dates on the right
    const lh = 22
    doc.addImage(logo.data, 'PNG', M, y, (logo.w / logo.h) * lh, lh)
    font(11, INK, 'bold')
    doc.text('Care sheet', W - M, y + 9, { align: 'right' })
    if (dates) {
      font(9, MUTED)
      doc.text(dates, W - M, y + 23, { align: 'right' })
    }
    y += 44

    // The pet: photo, name, a line of facts, the allergy pill
    let x = M
    if (photo) {
      doc.addImage(photo, 'PNG', x, y, 64, 64)
      x += 80
    }
    font(24, INK, 'bold')
    doc.text(fit(p.pet.name, W - M - x), x, y + 24)
    font(9.5, MUTED)
    doc.text(fit(p.line, W - M - x), x, y + 40)
    if (p.allergies.length) {
      const text = `Allergic to ${p.allergies.map((a) => a.toLowerCase()).join(', ')}`
      font(9, WARN, 'bold')
      const pw = Math.min(W - M - x, doc.getTextWidth(text) + 34)
      doc.setDrawColor(WARN)
      doc.setLineWidth(0.8)
      doc.roundedRect(x, y + 47, pw, 18, 9, 9, 'S')
      // The alert icon: a ring with a bar, so it reads without colour
      doc.circle(x + 12, y + 56, 4.2, 'S')
      doc.setLineWidth(1)
      doc.line(x + 12, y + 53.8, x + 12, y + 56.6)
      doc.line(x + 12, y + 58, x + 12, y + 58.4)
      doc.text(fit(text, pw - 28), x + 22, y + 59.5)
    }
    return y + 64 + 20
  }

  /** The line and the words at the bottom of every page. */
  function foot() {
    doc.setDrawColor(LINE)
    doc.setLineWidth(0.6)
    doc.line(M, H - 40, W - M, H - 40)
    font(8.5, MUTED)
    doc.text('Made with SmartBoo · Boo keeps your pet’s records. It isn’t a vet.', M, H - 24)
  }

  /** "Rocky's things": the packing list, with a box for the sitter to tick when they get each thing and one for when
   *  it comes back. Food and meds get used up, so they have a dash under Back. */
  function things(p: CarePet, photo?: string) {
    let y = head(p, photo)
    const CW = 64
    const col = (i: number) => W - M - CW * (2 - i) + CW / 2
    const heads = () => {
      font(10, ACCENT, 'bold')
      doc.text(fit(`${p.pet.name}’s things`, W - 2 * M - 2 * CW - 8), M, y)
      font(8.5, INK, 'bold')
      doc.text('Got it', col(0), y, { align: 'center' })
      doc.text('Back', col(1), y, { align: 'center' })
      y += 6
      doc.setDrawColor(LINE)
      doc.setLineWidth(0.8)
      doc.line(M, y, W - M, y)
    }
    y += 14
    heads()
    const rowH = 30
    for (const r of p.packing) {
      if (y + rowH > H - 48) {
        foot()
        doc.addPage()
        y = M + 20
        heads()
      }
      const mid = y + rowH / 2
      font(10.5, INK)
      doc.text(fit(r.title, W - 2 * M - 2 * CW - 8), M, mid + 3.5)
      const back = r.from !== 'routine' && r.from !== 'meds'
      ;[true, back].forEach((box, i) => {
        if (box) {
          doc.setDrawColor(BOX)
          doc.setLineWidth(1)
          doc.roundedRect(col(i) - 9, mid - 9, 18, 18, 3.5, 3.5, 'S')
        } else {
          doc.setDrawColor(TERTIARY)
          doc.setLineWidth(1)
          doc.line(col(i) - 3, mid, col(i) + 3, mid)
        }
      })
      y += rowH
      doc.setDrawColor(LINE)
      doc.setLineWidth(0.8)
      doc.line(M, y, W - M, y)
    }
    foot()
  }

  function page(p: CarePet, table: CareGroup[], thumbs: Map<string, string | undefined>, days: string[], offset: number, photo?: string) {
    let y = head(p, photo)

    // The table: when · what (and a photo) · a column per day with dates
    const DW = withDates ? 36 : 0
    const daysX = W - M - DW * days.length
    const col = (i: number) => daysX + i * DW + DW / 2
    const WHEN = 92
    const textW = (has: boolean) => daysX - M - WHEN - (has ? 44 : 8)
    const dayHeads = () => {
      days.forEach((d, i) => {
        font(8.5, INK, 'bold')
        doc.text(formatDay(d, { weekday: 'short' }), col(i), y - 10, { align: 'center' })
        font(8, MUTED)
        doc.text(String(Number(d.slice(8))), col(i), y, { align: 'center' })
      })
    }
    /** A long list goes on to the next page, under the same day columns. */
    const room = (h: number) => {
      if (y + h <= H - 48) return
      doc.addPage()
      y = M + 20
      font(10, MUTED, 'bold')
      doc.text(`${p.pet.name} · continued`, M, y)
      if (withDates) dayHeads()
      y += 8
    }

    if (!table.length) {
      font(10, MUTED)
      doc.text('Nothing set yet. Add a routine in SmartBoo.', M, y + 8)
      y += 24
    }
    table.forEach((g, gi) => {
      room(56)
      y += gi === 0 && withDates ? 18 : 14
      if (gi === 0 && withDates) dayHeads()
      font(10, ACCENT, 'bold')
      doc.text(g.title, M, y)
      y += 6
      doc.setDrawColor(LINE)
      doc.setLineWidth(0.8)
      doc.line(M, y, W - M, y)
      for (const r of g.rows) {
        const thumb = r.photo ? thumbs.get(r.photo) : undefined
        // The when column wraps to two lines ("8 AM, 8 PM" over "Every day")
        font(9, INK, 'bold')
        const when = (doc.splitTextToSize(r.when.replace(' · ', '\n'), WHEN - 8) as string[]).slice(0, 2)
        const rowH = Math.max(withDates ? 36 : 32, r.detail || when.length > 1 ? 34 : 26, thumb ? 40 : 0)
        room(rowH)
        const mid = y + rowH / 2
        font(9, INK, 'bold')
        when.forEach((l, i) => doc.text(fit(l.trim(), WHEN - 8), M, mid + 3 + (i - (when.length - 1) / 2) * 11))
        font(10.5, INK)
        doc.text(fit(r.title, textW(!!thumb)), M + WHEN, r.detail ? mid - 2 : mid + 3.5)
        if (r.detail) {
          font(9, MUTED)
          doc.text(fit(r.detail, textW(!!thumb)), M + WHEN, mid + 10)
        }
        if (thumb) doc.addImage(thumb, 'PNG', daysX - 40, mid - 16, 32, 32)
        if (withDates)
          r.on.slice(offset, offset + days.length).forEach((has, i) => {
            if (has) {
              doc.setDrawColor(BOX)
              doc.setLineWidth(1)
              doc.roundedRect(col(i) - 9, mid - 9, 18, 18, 3.5, 3.5, 'S')
            } else {
              doc.setDrawColor(TERTIARY)
              doc.setLineWidth(1)
              doc.line(col(i) - 3, mid, col(i) + 3, mid)
            }
          })
        y += rowH
        doc.setDrawColor(LINE)
        doc.setLineWidth(0.8)
        doc.line(M, y, W - M, y)
      }
    })

    // Good to know (care notes) and If something's wrong (vets, owner), side by side; on the next page if they don't fit
    y += 20
    const cw = (W - 2 * M - 16) / 2
    const lines = (list: [string, string?][]) => {
      let n = 0
      font(9.5, INK)
      for (const [a, b] of list) n += (doc.splitTextToSize(a, cw - 24) as string[]).length + (b ? 1 : 0)
      return n
    }
    const notes: [string, string?][] = p.notes.length ? p.notes.map((n) => [n]) : [['No care notes yet.']]
    const contacts: [string, string?][] = sheet.contacts.length ? sheet.contacts.map((c) => [c.name, c.phone]) : [['Add your vet in SmartBoo.']]
    const boxH = Math.min(220, 40 + 14 * Math.max(lines(notes), lines(contacts)) + 6 * Math.max(notes.length, contacts.length))
    if (y + boxH > H - 48) {
      doc.addPage()
      y = M
    }
    const card = (cx: number, title: string, list: [string, string?][], fill: string, edge: string) => {
      doc.setFillColor(fill)
      doc.setDrawColor(edge)
      doc.setLineWidth(0.8)
      doc.roundedRect(cx, y, cw, boxH, 12, 12, 'FD')
      font(11, INK, 'bold')
      doc.text(title, cx + 14, y + 22)
      let ly = y + 40
      for (const [a, b] of list) {
        if (ly > y + boxH - 8) break
        font(9.5, INK)
        for (const l of doc.splitTextToSize(a, cw - 28) as string[]) {
          doc.text(l, cx + 14, ly)
          ly += 14
        }
        if (b) {
          font(9.5, INK, 'bold')
          doc.text(b, cx + 14, ly)
          ly += 14
        }
        ly += 6
      }
    }
    card(M, 'Good to know', notes, PANEL, LINE)
    card(M + cw + 16, 'If something’s wrong', contacts, HONEY, HONEY_EDGE)
    y += boxH + 22

    // Lines for the sitter's own notes fill the rest of the page
    if (y < H - 90) {
      font(9, MUTED, 'bold')
      doc.text('Notes from the sitter', M, y)
      doc.setDrawColor(LINE)
      doc.setLineWidth(0.6)
      for (let ly = y + 22; ly <= H - 56; ly += 22) doc.line(M, ly, W - M, ly)
    }
    foot()
  }

  return doc.output('blob')
}

/** Makes the care sheet and opens the share sheet. */
export async function shareCareSheet(sheet: CareSheet): Promise<boolean> {
  const blob = await makeCareSheetPdf(sheet)
  const names = sheet.pets.map((p) => p.pet.name).join('-')
  return shareFile(blob, `${names} · Care sheet.pdf`, `${names} · Care sheet`)
}
