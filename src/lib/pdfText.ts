// Letters the PDF's own font doesn't have. jsPDF's built-in Helvetica covers Western European text ("Zoë", "Señor",
// "½", "€"); anything else (Cyrillic, Greek, Chinese, emoji) came out as garbage. Embedding a font for every script
// would add megabytes, so a line with such letters is drawn by the phone itself onto a small canvas and placed as a
// picture, at the same spot, size, weight and colour. Plain lines stay real text.

import type { jsPDF } from 'jspdf'

/** What the built-in fonts can draw: Latin-1 and the extra signs of Windows-1252. */
const PLAIN = /^[\u0000-ÿ€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/
const SCALE = 3
const FONT = '-apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif'

let ctx: CanvasRenderingContext2D | undefined
const measure = (text: string, size: number, bold: boolean) => {
  ctx ??= document.createElement('canvas').getContext('2d')!
  ctx.font = `${bold ? 700 : 400} ${size}px ${FONT}`
  return ctx.measureText(text).width
}

/** Makes `doc.text` and `doc.getTextWidth` cope with any letters. Call once, right after the document is made. */
export function anyLetters(doc: jsPDF): void {
  const text = doc.text.bind(doc)
  const width = doc.getTextWidth.bind(doc)
  const bold = () => doc.getFont().fontStyle.includes('bold')

  doc.getTextWidth = (s: string) => (PLAIN.test(s) ? width(s) : measure(s, doc.getFontSize(), bold()))

  const draw = (s: string, x: number, y: number, align?: string) => {
    const size = doc.getFontSize()
    const w = measure(s, size, bold())
    const canvas = document.createElement('canvas')
    // Room above the baseline for tall letters and below it for tails
    const up = size * 1.1
    const down = size * 0.4
    canvas.width = Math.ceil(w * SCALE) + 2
    canvas.height = Math.ceil((up + down) * SCALE)
    const c = canvas.getContext('2d')!
    c.scale(SCALE, SCALE)
    c.font = `${bold() ? 700 : 400} ${size}px ${FONT}`
    c.fillStyle = doc.getTextColor()
    c.textBaseline = 'alphabetic'
    c.fillText(s, 0, up)
    const left = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x
    doc.addImage(canvas.toDataURL('image/png'), 'PNG', left, y - up, canvas.width / SCALE, canvas.height / SCALE)
  }

  doc.text = ((content: string | string[], x: number, y: number, options?: { align?: string }, ...rest: unknown[]) => {
    const lines = Array.isArray(content) ? content : [content]
    if (lines.every((l) => PLAIN.test(l))) return (text as (...a: unknown[]) => jsPDF)(content, x, y, options, ...rest)
    const step = doc.getFontSize() * doc.getLineHeightFactor()
    lines.forEach((l, i) => (PLAIN.test(l) ? (text as (...a: unknown[]) => jsPDF)(l, x, y + i * step, options) : draw(l, x, y + i * step, options?.align)))
    return doc
  }) as typeof doc.text
}
