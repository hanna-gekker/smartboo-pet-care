// A pet sticker (COMPONENTS §51) as SVG markup with the theme's colours read in, for the places that draw a picture
// instead of a React tree: the shared Pack card (lib/packCard.ts) and the care sheet PDF (lib/careSheetPdf.ts).
// On screen the PetSticker component draws the same layers with CSS variables.

import { STICKERS, type StickerDrawing, type StickerLayer, type StickerRole, type StickerShape } from '../components/petStickers'
import type { PetColor, Species } from '../data/types'

/** The sticker's white border (stroke width around the silhouette) and its soft edge. */
export const STICKER_BORDER = 44
export const STICKER_EDGE = { extra: 12, dy: 8, opacity: 0.16 }

/** The CSS variable for each role, for a pet's colour. */
export const stickerVar = (role: StickerRole, color: PetColor): string =>
  role === 'fur' ? `--pet-${color}-fur` : role === 'patch' ? '--pet-patch' : role === 'line' ? '--pet-animal-eye' : '--pet-pink-fur'

/** A silhouette shape's path: an empty one is the body (the first layer). */
export const silhouette = (s: StickerDrawing, shape: StickerShape): string => shape.d || s.layers[0].d

/** The view box: the square one, or the tight one (the animal with its border, to stand on a ledge). */
export const stickerViewBox = (s: StickerDrawing, tight?: boolean): string => (tight ? s.tight : [s.view[0], s.view[1], s.view[2], s.view[2]]).join(' ')

/** A theme colour (a CSS variable) as a colour a canvas or an <img> understands. */
export function readColour(name: string): string {
  const el = document.createElement('span')
  el.style.color = `var(${name})`
  document.body.appendChild(el)
  const c = getComputedStyle(el).color
  el.remove()
  return c
}

/** The sticker as a standalone SVG, `size` px wide (and tall, unless tight). */
export function stickerSvg(species: Species, color: PetColor, { size, tight, edge = true }: { size: number; tight?: boolean; edge?: boolean }): string {
  const s = STICKERS[species]
  const vb = stickerViewBox(s, tight)
  const [, , vw, vh] = vb.split(' ').map(Number)
  const line = readColour('--pet-animal-eye')
  const border = readColour('--pet-animal')
  const shape = (sh: StickerShape, colour: string, extra: number) =>
    `<path d="${silhouette(s, sh)}" fill="${sh.open ? 'none' : colour}" stroke="${colour}" stroke-width="${(sh.w ?? 0) + extra}" stroke-linecap="round" stroke-linejoin="round"${sh.evenodd ? ' fill-rule="evenodd"' : ''}/>`
  const layer = (l: StickerLayer) =>
    `<path d="${l.d}" fill="${l.fill ? readColour(stickerVar(l.fill, color)) : 'none'}"${l.stroke ? ` stroke="${readColour(stickerVar(l.stroke, color))}" stroke-width="${l.w}" stroke-linecap="round" stroke-linejoin="round"` : ''}${l.evenodd ? ' fill-rule="evenodd"' : ''}/>`
  const edgeG = edge ? `<g opacity="${STICKER_EDGE.opacity}" transform="translate(0 ${STICKER_EDGE.dy})">${s.sil.map((sh) => shape(sh, line, STICKER_BORDER + STICKER_EDGE.extra)).join('')}</g>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${size}" height="${Math.round((size * vh) / vw)}">${edgeG}${s.sil.map((sh) => shape(sh, border, STICKER_BORDER)).join('')}${s.layers.map(layer).join('')}</svg>`
}

/** The sticker as an image source (an SVG data URL). */
export const stickerUrl = (species: Species, color: PetColor, opts: { size: number; tight?: boolean; edge?: boolean }): string =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(stickerSvg(species, color, opts))}`
