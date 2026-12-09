// Care pet header — Figma "Care sheet 2.0" (COMPONENTS §50): the pet at the top of its care sheet. A sticker stands
// whole in an 80 box; a plain photo fills an 80 square (radius 24); no photo: its drawn sticker (PetSticker).

import type { Pet } from '../data/types'
import type { PetColor } from '../lib/petColors'
import { isCutout } from '../lib/photo'
import { PetSticker } from './PetSticker'

export function CarePetHeader({ pet, color, meta }: { pet: Pet; color: PetColor; meta?: string }) {
  return (
    <div className="flex items-center gap-16">
      <span className="flex size-avatar-80 shrink-0 items-center justify-center overflow-hidden rounded-24">
        {pet.photo ? (
          <img src={pet.photo} alt="" draggable={false} className={`size-full ${isCutout(pet.photo) ? 'object-contain' : 'object-cover'}`} />
        ) : (
          <PetSticker species={pet.species} color={color} />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="truncate font-display text-display font-medium text-text-primary">{pet.name}</span>
        {meta && <span className="text-body-s text-text-secondary">{meta}</span>}
      </span>
    </div>
  )
}
