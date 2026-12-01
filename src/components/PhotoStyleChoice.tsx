// Photo style choice (COMPONENTS §45): one picked photo in its two versions side by side — the pet cut out as a
// sticker, and the plain photo in a circle — for the owner to pick one. Shown after picking a photo (Add pet's photo
// step, Edit pet, Boo's "Add a photo"), only when the pet could be cut out. Looks like the Species tile.

import type { ShowState } from './showState'

export type PhotoStyle = 'sticker' | 'photo'

type PhotoStyleChoiceProps = {
  /** The cut-out (a PNG with a see-through background), as a data URL. */
  sticker: string
  /** The plain photo, as a data URL. */
  photo: string
  value: PhotoStyle
  onChange: (style: PhotoStyle) => void
  'data-state'?: ShowState
}

export function PhotoStyleChoice({ sticker, photo, value, onChange, 'data-state': state }: PhotoStyleChoiceProps) {
  const tile = (style: PhotoStyle, label: string, picture: React.ReactNode) => {
    const selected = value === style
    return (
      <button
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={() => onChange(style)}
        data-state={selected ? state : undefined}
        className={`press flex min-h-control-44 w-full flex-col items-center gap-12 rounded-16 p-16 ring-1 ring-inset ${
          selected
            ? 'bg-accent-primary-subtle ring-accent-primary active:bg-accent-primary-soft data-[state=pressed]:bg-accent-primary-soft'
            : 'bg-surface-card ring-border-card active:bg-surface-subtle data-[state=pressed]:bg-surface-subtle'
        }`}
      >
        <span className="relative block aspect-square w-full">{picture}</span>
        <span className={`text-caption font-medium ${selected ? 'text-text-primary' : 'text-text-secondary'}`}>{label}</span>
      </button>
    )
  }
  return (
    <div role="radiogroup" aria-label="Photo style" className="grid grid-cols-2 gap-12">
      {tile('sticker', 'Sticker', <img src={sticker} alt="" className="pet-sticker absolute inset-0 size-full object-contain" style={{ ['--sticker-line' as string]: '3px' }} draggable={false} />)}
      {tile('photo', 'Photo', <img src={photo} alt="" className="absolute inset-0 size-full rounded-full object-cover" draggable={false} />)}
    </div>
  )
}
