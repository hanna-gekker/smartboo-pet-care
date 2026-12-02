// Pet card — Figma "Pets · pet cards FINAL · 2026-12-01" (✏️ Drafts), COMPONENTS §46. One pet on Pets, as a card that
// shows the pet itself. Three sizes: `hero` (the only pet), `big` (two or three pets), `compact` (four or more).
// The picture depends on the photo:
// - a sticker (a cut-out) stands on the card's top edge, whole, in a stage box; the card covers its bottom 10 px and a
//   soft ground shadow sits on the edge. Nothing behind it. A side cut by the photo's edge fades out (12 px).
// - a plain photo fills the card's left part (hero: the top), edge to edge;
// - no photo: the same part in the pet's colour with the species drawing.
// The whole card is one button that opens the pet folder.

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import type { Pet } from '../data/types'
import type { PetColor } from '../lib/petColors'
import { isCutout, stickerInfo, type StickerInfo } from '../lib/photo'
import { Icon } from './Icon'
import { PetPlaceholder } from './PetPlaceholder'
import type { ShowState } from './showState'

export type PetCardSize = 'hero' | 'big' | 'compact'

type PetCardProps = {
  pet: Pet
  /** The pet's colour, for the no-photo part. */
  color: PetColor
  size: PetCardSize
  /** "Beagle · 7 y · 24 lb" (compact: "Beagle · 7 y"). */
  meta?: string
  /** What is next for the pet (`petStatus`). */
  nextUp: { label: string; overdue: boolean }
  /** Hero only: the last thing filed, "12 days ago" over "Started Apoquel". */
  last?: { when: string; what: string }
  onClick: () => void
  /** Glows once: the pet just added. */
  isNew?: boolean
  'data-state'?: ShowState
}

/** Stage boxes for a sticker, in px (Figma FINAL): width, height, and how much of it the card covers. */
const STAGE = {
  hero: { w: 240, h: 184, overlap: 12 },
  big: { w: 176, h: 124, overlap: 10 },
  compact: { w: 80, h: 88, overlap: 0 },
} as const

/** The pet's colour into its deeper shade, top left to bottom right (butter has its own deep pair). */
const colourFill = (c: PetColor): CSSProperties => ({
  background: `linear-gradient(135deg, var(--pet-${c}), var(--pet-${c}-deep${c === 'butter' ? '-end' : ''}) 60%)`,
})

/** A sticker trimmed to the pet (lib/photo), once it is read. */
function useSticker(photo?: string): StickerInfo | undefined {
  // Kept with the photo it was read from, so a new photo shows nothing until its own sticker is read
  const [read, setRead] = useState<{ photo: string; info: StickerInfo }>()
  useEffect(() => {
    let live = true
    if (isCutout(photo)) stickerInfo(photo!).then((info) => live && setRead({ photo: photo!, info }))
    return () => {
      live = false
    }
  }, [photo])
  return read && read.photo === photo ? read.info : undefined
}

/** A soft fade on each side the photo's edge cut (never the bottom: the card hides it). */
function fadeMask(c: StickerInfo['clipped']): CSSProperties | undefined {
  const masks = [c.left && 'linear-gradient(to right, transparent, black 12px)', c.right && 'linear-gradient(to left, transparent, black 12px)', c.top && 'linear-gradient(to bottom, transparent, black 12px)'].filter(Boolean) as string[]
  if (!masks.length) return undefined
  const image = masks.join(', ')
  return { maskImage: image, WebkitMaskImage: image, maskComposite: 'intersect', WebkitMaskComposite: 'source-in' }
}

/** The sticker fitted whole into its stage box, bottom-aligned (left in big, centred in hero and compact). */
function Sticker({ info, size }: { info: StickerInfo; size: PetCardSize }) {
  const s = STAGE[size]
  const ratio = info.width / info.height
  const w = Math.min(s.w, s.h * ratio)
  const h = w / ratio
  const left = size === 'big' ? 0 : (s.w - w) / 2
  return (
    <img
      src={info.src}
      alt=""
      draggable={false}
      className="absolute block"
      style={{ left, top: s.h - h, width: w, height: h, ...fadeMask(info.clipped) }}
    />
  )
}

/** The ground shadow where a sticker meets the card's top edge: an ellipse 70% of its drawn width. */
function GroundShadow({ info, size }: { info: StickerInfo; size: 'hero' | 'big' }) {
  const s = STAGE[size]
  const ratio = info.width / info.height
  const w = Math.min(s.w, s.h * ratio)
  const left = size === 'big' ? 0 : (s.w - w) / 2
  return <span aria-hidden="true" className="sticker-ground absolute h-8 rounded-full" style={{ left: left + w * 0.15, width: w * 0.7, top: s.h - s.overlap + 2 }} />
}

/** "Next up" as a tile (big, hero), honey when something is overdue. */
function NextUpTile({ nextUp, className = '' }: { nextUp: PetCardProps['nextUp']; className?: string }) {
  return (
    <span className={`flex min-w-0 flex-col gap-2 rounded-16 px-12 py-8 ${nextUp.overdue ? 'bg-status-waiting-bg ring-1 ring-status-waiting-border ring-inset' : 'bg-surface-subtle'} ${className}`}>
      <span className="text-caption text-text-secondary">Next up</span>
      <span className={`flex min-w-0 items-center gap-6 text-body font-medium ${nextUp.overdue ? 'text-status-waiting-text' : 'text-text-primary'}`}>
        {nextUp.overdue && <span aria-hidden="true" className="size-8 shrink-0 rounded-full bg-status-waiting-dot" />}
        <span className="truncate">{nextUp.label}</span>
      </span>
    </span>
  )
}

/** "Next up" at the right of a compact row. */
function NextUpShort({ nextUp }: { nextUp: PetCardProps['nextUp'] }) {
  if (nextUp.overdue)
    return (
      <span className="flex max-w-[140px] shrink-0 items-center gap-4 rounded-full bg-status-waiting-bg px-8 py-4 text-caption font-medium text-status-waiting-text ring-1 ring-status-waiting-border ring-inset">
        <span aria-hidden="true" className="size-6 shrink-0 rounded-full bg-status-waiting-dot" />
        <span className="truncate">{nextUp.label}</span>
      </span>
    )
  const calm = nextUp.label === 'All good'
  return <span className={`max-w-[140px] shrink-0 truncate text-caption ${calm ? 'text-text-secondary' : 'font-medium text-text-primary'}`}>{nextUp.label}</span>
}

/** Name, meta and the chevron. */
function Header({ pet, meta, size }: { pet: Pet; meta?: string; size: PetCardSize }) {
  const name = size === 'hero' ? 'font-display text-display font-medium' : size === 'big' ? 'font-display text-title font-medium' : 'text-body font-medium'
  return (
    <span className="flex min-w-0 items-start gap-8">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`truncate text-text-primary ${name}`}>{pet.name}</span>
        {meta && <span className={`truncate text-text-secondary ${size === 'compact' ? 'text-caption' : 'text-body-s'}`}>{meta}</span>}
      </span>
      {size !== 'compact' && <Icon name="chevron-right" size={24} className="mt-2 shrink-0 text-text-secondary" />}
    </span>
  )
}

/** The photo or the colour with the species drawing, filling a part of the card. */
function Picture({ pet, color, drawing }: { pet: Pet; color: PetColor; drawing: string }) {
  if (pet.photo) return <img src={pet.photo} alt="" draggable={false} className="size-full object-cover" />
  return (
    <span className="flex size-full items-center justify-center" style={colourFill(color)}>
      <span className={`block ${drawing}`}>
        <PetPlaceholder species={pet.species} color={color} bare />
      </span>
    </span>
  )
}

export function PetCard({ pet, color, size, meta, nextUp, last, onClick, isNew, 'data-state': state }: PetCardProps) {
  const cutout = isCutout(pet.photo)
  const info = useSticker(pet.photo)
  const s = STAGE[size]
  const label = `${pet.name}, ${nextUp.overdue ? 'overdue: ' : 'next up: '}${nextUp.label}`

  // The card's own face: an opaque backing (the panel is see-through in dark, the sticker would show through it)
  const face = (children: ReactNode, extra = '') => (
    <span className="relative block rounded-24 bg-surface-canvas">
      <span className={`panel-card relative flex overflow-hidden rounded-24 ${isNew ? 'card-new' : ''} ${extra}`}>{children}</span>
    </span>
  )

  let body: ReactNode
  if (size === 'compact') {
    body = (
      <span className="relative block pt-12">
        {face(
          <>
            <span className="relative block w-[76px] shrink-0">{!cutout && <Picture pet={pet} color={color} drawing="size-[50px]" />}</span>
            <span className="flex min-w-0 flex-1 items-center gap-8 py-12 pr-16 pl-16">
              <span className="min-w-0 flex-1">
                <Header pet={pet} meta={meta} size="compact" />
              </span>
              <NextUpShort nextUp={nextUp} />
            </span>
          </>,
          'min-h-[76px]',
        )}
        {cutout && (
          // The sticker rises 12 over the row and is clipped by the row's bottom-left corner
          <span aria-hidden="true" className="absolute bottom-0 -left-2 overflow-hidden rounded-bl-24" style={{ width: s.w, height: s.h }}>
            {info && <Sticker info={info} size="compact" />}
          </span>
        )}
      </span>
    )
  } else if (cutout) {
    // A sticker on the ledge: the stage box above the card, the card drawn over its bottom strip
    const stageLeft = size === 'big' ? 16 : `calc(50% - ${s.w / 2}px)`
    body = (
      <span className="relative block" style={{ paddingTop: s.h - s.overlap }}>
        <span aria-hidden="true" className="absolute top-0" style={{ left: stageLeft, width: s.w, height: s.h }}>
          {info && <Sticker info={info} size={size} />}
        </span>
        {face(
          <span className="flex min-w-0 flex-1 flex-col gap-12 p-16">
            <Header pet={pet} meta={meta} size={size} />
            {size === 'hero' ? <HeroTiles nextUp={nextUp} last={last} /> : <NextUpTile nextUp={nextUp} />}
          </span>,
        )}
        {info && (
          <span aria-hidden="true" className="absolute top-0" style={{ left: stageLeft, width: s.w, height: s.h }}>
            <GroundShadow info={info} size={size} />
          </span>
        )}
      </span>
    )
  } else if (size === 'hero') {
    body = face(
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="block h-[200px] shrink-0">
          <Picture pet={pet} color={color} drawing="size-[120px]" />
        </span>
        <span className="flex flex-col gap-12 p-16">
          <Header pet={pet} meta={meta} size="hero" />
          <HeroTiles nextUp={nextUp} last={last} />
        </span>
      </span>,
    )
  } else {
    body = face(
      <>
        <span className="block w-[148px] shrink-0 self-stretch">
          <Picture pet={pet} color={color} drawing="size-[100px]" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col justify-center gap-12 p-16">
          <Header pet={pet} meta={meta} size="big" />
          <NextUpTile nextUp={nextUp} />
        </span>
      </>,
      'min-h-[154px]',
    )
  }

  return (
    <button type="button" onClick={onClick} aria-label={label} data-state={state} className="pet-card press block w-full rounded-24 text-left">
      {body}
    </button>
  )
}

/** Hero: Next up and the last event side by side (Next up alone when nothing is filed yet). */
function HeroTiles({ nextUp, last }: { nextUp: PetCardProps['nextUp']; last?: PetCardProps['last'] }) {
  return (
    <span className="flex gap-8">
      <NextUpTile nextUp={nextUp} className="flex-1" />
      {last && (
        <span className="flex min-w-0 flex-1 flex-col gap-2 rounded-16 bg-surface-subtle px-12 py-8">
          <span className="truncate text-caption text-text-secondary">{last.when}</span>
          <span className="truncate text-body font-medium text-text-primary">{last.what}</span>
        </span>
      )}
    </span>
  )
}
