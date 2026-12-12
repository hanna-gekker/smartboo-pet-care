// Pet avatar — the pet's photo or, without one, its drawn sticker (PetSticker, COMPONENTS §51) in the pet's colour.
// Sizes come from the Figma size/avatar-* tokens; `tiny` (20) is for calendar day tiles: the sticker without its edge.
// A sticker (a cut-out photo, the pet without its background) stands on its own: no circle, a thin white outline.
// The flower frame is gone (Dec 1). The hero can carry an "add photo" badge (onAddPhoto); `initial` puts the first
// letter in a small badge, to tell apart two pets of one species that share a colour. The picture is decorative: the
// pet's name is always next to it, except where `label` is given (then it reads "<Name>, no photo" or the name).

import type { Pet } from '../data/types'
import { petColorAt, type PetColor } from '../lib/petColors'
import { isCutout } from '../lib/photo'
import { Icon } from './Icon'
import { PetSticker } from './PetSticker'

export type AvatarSize = 'tiny' | 'sm' | 'md' | 'lg' | 'xl' | 'hero' | 'card' | 'photo'

/** Box and the sticker's outline width. */
const sizes: Record<AvatarSize, { box: string; line: string }> = {
  tiny: { box: 'size-icon-20', line: '1px' }, // Calendar day tiles
  sm: { box: 'size-avatar-40', line: '1.5px' }, // Task row, Boo cards
  md: { box: 'size-avatar-48', line: '1.5px' }, // List row (Pets list), Species tile
  lg: { box: 'size-avatar-72', line: '2px' }, // Next up
  xl: { box: 'size-avatar-80', line: '2px' }, // Your pack
  hero: { box: 'size-avatar-128', line: '3px' }, // Pet folder, Edit profile, Add your pet
  card: { box: 'size-[112px]', line: '3px' }, // Add your pet: the "all set" card (Figma 112, no token)
  photo: { box: 'size-[200px]', line: '4px' }, // Add your pet: the photo step (Figma draft 200, no token)
}

type PetAvatarProps = {
  pet?: Pet
  size?: AvatarSize
  /** A small dot: something is due soon for this pet. */
  dueSoon?: boolean
  /** A white ring around the photo (Next up). */
  outlined?: boolean
  /** The pet's colour, for its drawn sticker (defaults to the pet's own). */
  color?: PetColor
  /** Hero only: an "add photo" badge at the bottom right. */
  onAddPhoto?: () => void
  /** Show the first letter in a small badge (two pets of one species share a colour). */
  initial?: boolean
  /** Read by VoiceOver when the avatar stands alone (no name next to it). */
  label?: boolean
}

/** A small round badge with the pet's first letter (Figma 22: surface/card, border/card, text/primary). */
function Initial({ pet }: { pet?: Pet }) {
  return (
    <span aria-hidden="true" className="absolute -right-2 -bottom-2 flex size-[22px] items-center justify-center rounded-full bg-surface-card text-caption font-medium text-text-primary ring-1 ring-border-card ring-inset">
      {pet?.name[0]?.toUpperCase()}
    </span>
  )
}

/** Hero "add photo" badge. */
function AddPhoto({ pet, onClick, corner }: { pet?: Pet; onClick: () => void; /** A sticker has no circle to sit on: the badge goes to the box's corner, clear of the paws */ corner?: boolean }) {
  return (
    // Figma: a 32 badge at 45° bottom right, its centre 0.45 × size from the avatar centre along the diagonal (58 on a 128);
    // the tap area around it is 44
    <button
      type="button"
      aria-label={`Add a photo of ${pet?.name ?? 'your pet'}`}
      onClick={onClick}
      className={`press absolute flex size-control-44 items-center justify-center rounded-full ${corner ? 'top-[calc(92%-22px)] left-[calc(92%-22px)]' : 'top-[calc(82%-22px)] left-[calc(82%-22px)]'}`}
    >
      <span className="shadow-card flex size-control-32 items-center justify-center rounded-full bg-surface-card text-text-primary ring-1 ring-border-card ring-inset">
        <Icon name="camera" size={18} />
      </span>
    </button>
  )
}

export function PetAvatar({ pet, size, dueSoon, outlined, color, onAddPhoto, initial, label }: PetAvatarProps) {
  const c = color ?? pet?.color ?? petColorAt(0)
  const s = sizes[size ?? 'sm']
  const small = size === 'tiny'
  const sticker = isCutout(pet?.photo)
  // Decorative unless it stands alone; never hide the add-photo button from VoiceOver.
  const a11y = label && pet ? { role: 'img', 'aria-label': pet.photo ? pet.name : `${pet.name}, no photo` } : onAddPhoto ? {} : { 'aria-hidden': true as const }
  return (
    <span
      className={`relative inline-block shrink-0 rounded-full ${s.box} ${outlined && pet?.photo && !sticker ? 'ring-2 ring-surface-card' : ''}`}
      {...a11y}
    >
      {pet?.photo ? (
        sticker ? (
          <img src={pet.photo} alt="" className="pet-sticker size-full object-contain" style={{ ['--sticker-line' as string]: s.line }} draggable={false} />
        ) : (
          <img src={pet.photo} alt="" className="size-full rounded-full object-cover" draggable={false} />
        )
      ) : (
        <PetSticker species={pet?.species ?? 'other'} color={c} edge={!small} />
      )}
      {dueSoon && <span className="absolute top-0 right-0 size-12 rounded-full border-2 border-surface-card bg-status-waiting-dot" />}
      {initial && <Initial pet={pet} />}
      {onAddPhoto && <AddPhoto pet={pet} onClick={onAddPhoto} corner={!pet?.photo || sticker} />}
    </span>
  )
}
