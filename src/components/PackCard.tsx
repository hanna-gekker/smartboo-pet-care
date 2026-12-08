// Pack card — Figma "W2 · Pack card" (✏️ Drafts, Nov 30): a new pet's card, like a collectible card. The card is the
// pet's frame colour with a soft shine and sparkles; a cut-out pet pops up over its top edge, a plain photo fills its
// top, and without a photo the species drawing sits there. A white panel carries the name, species · breed and up to
// three facts. Boo waves from the corner. `animated`: the card rises and turns in and the pet pops up (none with
// Reduce Motion). The same card is drawn as a picture for sharing in lib/packCard.ts.

import type { Pet } from '../data/types'
import { petColorAt, type PetColor } from '../lib/petColors'
import { isCutout } from '../lib/photo'
import { BooCharacter } from './BooCharacter'
import { PetSticker } from './PetSticker'

export type PackStat = { value: string; label: string }

type PackCardProps = {
  pet: Pet
  /** Species · breed, e.g. "Dog · Beagle". */
  subtitle: string
  /** Up to three facts under the name: "7 years" / "Age", "No. 3" / "In the pack". */
  stats: PackStat[]
  /** The arrival motion (Add your pet). */
  animated?: boolean
}

/** The card's gradient: the pet's colour into its deeper shade (butter has its own deep pair). */
const packGradient = (c: PetColor) => `linear-gradient(180deg, var(--pet-${c}), var(--pet-${c}-deep${c === 'butter' ? '-end' : ''}))`

/** Four-point sparkles on the card (Figma W2). */
const SPARKLES = [
  { x: 7, y: 6, s: 18 },
  { x: 86, y: 14, s: 14 },
  { x: 11, y: 35, s: 10 },
  { x: 88, y: 47, s: 20 },
]

function Sparkle({ s }: { s: number }) {
  return (
    <svg viewBox="0 0 20 20" width={s} height={s} aria-hidden="true">
      <path d="M10 0C11 7 13 9 20 10C13 11 11 13 10 20C9 13 7 11 0 10C7 9 9 7 10 0Z" style={{ fill: 'var(--pet-animal)' }} />
    </svg>
  )
}

export function PackCard({ pet, subtitle, stats, animated }: PackCardProps) {
  const cutout = isCutout(pet.photo)
  const color = pet.color ?? petColorAt(0)
  return (
    <div
      role="img"
      aria-label={`${pet.name}’s pack card. ${subtitle}. ${stats.map((s) => `${s.label}: ${s.value}`).join('. ')}.`}
      className={`relative mx-auto w-full max-w-[310px] pt-control-40 ${animated ? 'pack-in' : ''}`}
    >
      {/* The card itself: colour, shine, sparkles; a plain photo or the drawing fills its top */}
      <div className="pack-card relative h-[400px] overflow-hidden rounded-24" style={{ background: packGradient(color) }}>
        {pet.photo && !cutout && <img src={pet.photo} alt="" draggable={false} className="absolute inset-x-0 top-0 h-[300px] w-full object-cover" />}
        <span aria-hidden="true" className={`pack-shine pointer-events-none absolute -inset-x-1/2 top-48 h-[140px] -rotate-[28deg] ${animated ? 'pack-shine-run' : ''}`} />
        {SPARKLES.map((p) => (
          <span key={`${p.x}-${p.y}`} className="absolute" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
            <Sparkle s={p.s} />
          </span>
        ))}
      </div>

      {/* A cut-out pet (or the drawn sticker of a pet without a photo) pops up over the card's top edge, behind the panel */}
      {!pet.photo && (
        // Smaller than a cut-out photo's 296 box (a photo has air around the pet; the drawing has none): it stands just above the panel
        <span className={`absolute top-0 left-1/2 block h-[268px] w-[240px] -translate-x-1/2 ${animated ? 'pack-pop' : ''}`}>
          <PetSticker species={pet.species} color={color} tight />
        </span>
      )}
      {cutout && (
        <img
          src={pet.photo}
          alt=""
          draggable={false}
          className={`absolute top-0 left-1/2 size-[296px] -translate-x-1/2 pack-pet object-contain object-bottom ${animated ? 'pack-pop' : ''}`}
        />
      )}

      {/* The panel: name, species · breed, facts */}
      <div className="absolute inset-x-12 bottom-12 flex flex-col items-center gap-4 rounded-16 bg-surface-card px-16 pt-16 pb-16 text-center">
        <p className="w-full truncate font-display text-display font-medium text-text-primary">{pet.name}</p>
        <p className="w-full truncate text-body-s text-text-secondary">{subtitle}</p>
        {stats.length > 0 && (
          <dl className="mt-8 flex w-full">
            {stats.slice(0, 3).map((s) => (
              <div key={s.label} className="flex min-w-0 flex-1 flex-col gap-2 px-4">
                <dd className="truncate text-body font-medium text-text-primary">{s.value}</dd>
                <dt className="order-last truncate text-caption text-text-secondary">{s.label}</dt>
              </div>
            ))}
          </dl>
        )}
      </div>

      {/* Boo waves from the corner */}
      <span className="absolute -bottom-12 -left-16">
        <BooCharacter look="mini" pose="wave" size={64} animated={false} />
      </span>
    </div>
  )
}
