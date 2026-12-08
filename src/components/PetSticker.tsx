// Pet sticker — COMPONENTS §51, Figma "Pets · stickers v2 · Anna's style" (✏️ Drafts). A pet without a photo: its
// species drawn chubby and round in the pet's colour (pet/<colour>-fur), with cream patches (pet/patch) and a dark
// line (pet/animal-eye), cut out with a white sticker border (pet/animal; off-white in dark) and a soft edge so it
// reads on white. Fills its box: square with the animal centred, or `tight` (the animal with its border, standing on
// the box's bottom edge, for a sticker on a card's ledge). Decorative: the pet's name is read elsewhere.

import type { PetColor, Species } from '../data/types'
import { silhouette, STICKER_BORDER, STICKER_EDGE, stickerVar, stickerViewBox } from '../lib/petSticker'
import { STICKERS } from './petStickers'

type PetStickerProps = {
  species: Species
  color: PetColor
  /** The soft edge under the border (off for 24 and less). */
  edge?: boolean
  /** The animal's own box, bottom-aligned, instead of a square. */
  tight?: boolean
}

const v = (name: string) => `var(${name})`

export function PetSticker({ species, color, edge = true, tight }: PetStickerProps) {
  const s = STICKERS[species]
  const shapes = (colour: string, extra: number) =>
    s.sil.map((sh, i) => (
      <path
        key={i}
        d={silhouette(s, sh)}
        fillRule={sh.evenodd ? 'evenodd' : undefined}
        strokeWidth={(sh.w ?? 0) + extra}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ fill: sh.open ? 'none' : colour, stroke: colour }}
      />
    ))
  return (
    <svg viewBox={stickerViewBox(s, tight)} preserveAspectRatio={tight ? 'xMidYMax meet' : undefined} className="block size-full overflow-visible" aria-hidden="true">
      {edge && (
        <g opacity={STICKER_EDGE.opacity} transform={`translate(0 ${STICKER_EDGE.dy})`}>
          {shapes(v('--pet-animal-eye'), STICKER_BORDER + STICKER_EDGE.extra)}
        </g>
      )}
      {shapes(v('--pet-animal'), STICKER_BORDER)}
      {s.layers.map((l, i) => (
        <path
          key={i}
          d={l.d}
          fillRule={l.evenodd ? 'evenodd' : undefined}
          strokeWidth={l.w}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ fill: l.fill ? v(stickerVar(l.fill, color)) : 'none', stroke: l.stroke ? v(stickerVar(l.stroke, color)) : undefined }}
        />
      ))}
    </svg>
  )
}
