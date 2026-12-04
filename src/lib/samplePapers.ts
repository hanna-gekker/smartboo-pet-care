// The sample household's vet papers as pictures: drawn on the phone when the sample pets load (Welcome → Try with
// sample pets, Settings → Load sample pets) and kept like a snapped paper, so the Papers tiles, the paper itself and
// Share all have something to show. Drawn, not shipped as files, because the sample dates are counted from today:
// the paper always says what the app says. Plain black on white, like a scan; not part of the app's UI (no tokens).

import type { AppData, PetDocument } from '../data/types'
import { formatDay } from './dates'

const W = 1275 // US Letter at 150 dpi
const H = 1650
const M = 96 // page margin
const INK = '#1c1c1e'
const GREY = '#6b6b70'
const LINE = '#c9c9ce'
const FONT = '-apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif'

const CLINIC = { name: 'PAWS & CLAWS VETERINARY CLINIC', line: 'Dr. Lee · (415) 555-0142', vet: 'Dr. Lee, DVM' }

type Paper = {
  title: string
  date: string
  patient: [string, string][]
  table?: { head: string[]; rows: string[][]; widths: number[]; total?: string }
  notes?: { title: string; lines: string[] }[]
}

const day = (d: string) => formatDay(d, { month: 'short', day: 'numeric', year: 'numeric' })

/** What each sample paper says, from the sample data (lib/../data/sample.ts). */
function paperOf(doc: PetDocument, data: AppData): Paper | undefined {
  const pet = data.pets.find((p) => p.id === doc.petId)
  if (!pet) return undefined
  const patient: [string, string][] = [
    ['Patient', pet.name],
    ['Species', `${pet.species[0].toUpperCase()}${pet.species.slice(1)}${pet.breed ? ` · ${pet.breed}` : ''}`],
    ['Date of birth', pet.birthDate ? day(pet.birthDate) : '—'],
    ['Owner', data.settings.owner?.name || '—'],
  ]
  const shots = data.vaccines.filter((v) => v.documentId === doc.id)
  if (shots.length)
    return {
      title: 'Certificate of Vaccination',
      date: doc.date,
      patient,
      table: { head: ['Vaccine', 'Given', 'Next due'], widths: [0.5, 0.25, 0.25], rows: shots.map((v) => [v.name, day(v.given), v.due ? day(v.due) : '—']) },
    }
  if (doc.title.startsWith('Invoice'))
    return {
      title: 'Invoice',
      date: doc.date,
      patient,
      table: {
        head: ['Service', 'Qty', 'Amount'],
        widths: [0.6, 0.15, 0.25],
        rows: [
          ['Exam', '1', '$65.00'],
          ['Ear cytology', '1', '$38.00'],
          ['Apoquel 16 mg', '30 tablets', '$45.00'],
        ],
        total: '$148.00',
      },
      notes: [{ title: 'Instructions', lines: ['Apoquel 16 mg: 1 tablet daily for 30 days.'] }],
    }
  if (doc.title.startsWith('Spay'))
    return {
      title: 'Discharge Instructions',
      date: doc.date,
      patient,
      notes: [
        { title: 'Procedure', lines: ['Spay (ovariohysterectomy).'] },
        { title: 'Vaccines given today', lines: ['FVRCP, Rabies (1-year).'] },
        { title: 'Home care', lines: ['Keep the cone on for 10 days.', 'Limit jumping and running.', 'Check the incision daily.', 'Recheck in 10–14 days.'] },
      ],
    }
  return undefined
}

/** A sample paper as a JPEG (base64, no data: prefix), or undefined if it isn't one of the sample papers. */
export function drawSamplePaper(doc: PetDocument, data: AppData): string | undefined {
  const paper = paperOf(doc, data)
  if (!paper) return undefined
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d')
  if (!c) return undefined
  const text = (s: string, x: number, y: number, size: number, opts: { weight?: number; color?: string; align?: CanvasTextAlign } = {}) => {
    c.font = `${opts.weight ?? 400} ${size}px ${FONT}`
    c.fillStyle = opts.color ?? INK
    c.textAlign = opts.align ?? 'left'
    c.fillText(s, x, y)
  }
  const rule = (y: number, color = LINE, width = 2) => {
    c.fillStyle = color
    c.fillRect(M, y, W - 2 * M, width)
  }

  c.fillStyle = '#ffffff'
  c.fillRect(0, 0, W, H)

  // Clinic
  let y = M + 30
  text(CLINIC.name, M, y, 34, { weight: 700 })
  y += 40
  text(CLINIC.line, M, y, 22, { color: GREY })
  y += 28
  rule(y, INK, 3)

  // Title and date
  y += 80
  text(paper.title, M, y, 44, { weight: 600 })
  text(day(paper.date), W - M, y, 26, { color: GREY, align: 'right' })

  // Patient
  y += 60
  const half = (W - 2 * M) / 2
  paper.patient.forEach(([k, v], i) => {
    const x = M + (i % 2) * half
    const row = y + Math.floor(i / 2) * 76
    text(k.toUpperCase(), x, row, 18, { weight: 600, color: GREY })
    text(v, x, row + 34, 28)
  })
  y += Math.ceil(paper.patient.length / 2) * 76 + 20
  rule(y)

  // Table
  if (paper.table) {
    const { head, rows, widths, total } = paper.table
    const xs = widths.map((_, i) => M + widths.slice(0, i).reduce((a, b) => a + b, 0) * (W - 2 * M))
    const right = (i: number) => i === head.length - 1 && (total || head[i] === 'Amount')
    y += 60
    head.forEach((h, i) => text(h.toUpperCase(), right(i) ? W - M : xs[i], y, 18, { weight: 600, color: GREY, align: right(i) ? 'right' : 'left' }))
    y += 18
    rule(y)
    for (const r of rows) {
      y += 52
      r.forEach((cell, i) => text(cell, right(i) ? W - M : xs[i], y, 28, { align: right(i) ? 'right' : 'left' }))
      y += 22
      rule(y)
    }
    if (total) {
      y += 56
      text('TOTAL', xs[head.length - 2], y, 22, { weight: 700 })
      text(total, W - M, y, 30, { weight: 700, align: 'right' })
    }
  }

  // Notes
  for (const n of paper.notes ?? []) {
    y += 70
    text(n.title.toUpperCase(), M, y, 18, { weight: 600, color: GREY })
    for (const l of n.lines) {
      y += 42
      text(l, M, y, 28)
    }
  }

  // Signature
  const sy = H - M - 60
  c.fillStyle = INK
  c.fillRect(M, sy, 420, 2)
  text(CLINIC.vet, M, sy + 36, 24)

  return canvas.toDataURL('image/jpeg', 0.85).split(',')[1]
}
