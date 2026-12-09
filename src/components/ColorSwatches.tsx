// Colour swatch — the ten pet/* colours (COMPONENTS §51) as 32 circles in two rows of five: Natural (like real
// coats), then Fun. The token names stay as in Figma (butter = Honey, slate = Smoke, ocean = Sky); only the labels
// say otherwise. The chosen one has a 2px accent/primary ring with a gap. A radio group; each circle has a 44 tap area.
// With `allowNone`, a 7th circle "No frame" (Figma 14): an empty surface/card circle with a border/control edge
// and a diagonal line; chosen, it gets the same accent ring as a colour.

import type { PetColor } from '../data/types'

// The sticker's fill (pet/<colour>-fur), so the circle is the colour the pet will be, in both themes
const COLORS: { value: PetColor; label: string; fill: string }[] = [
  { value: 'cream', label: 'Cream', fill: 'bg-pet-cream-fur' },
  { value: 'butter', label: 'Honey', fill: 'bg-pet-butter-fur' },
  { value: 'ginger', label: 'Ginger', fill: 'bg-pet-ginger-fur' },
  { value: 'cocoa', label: 'Cocoa', fill: 'bg-pet-cocoa-fur' },
  { value: 'slate', label: 'Smoke', fill: 'bg-pet-slate-fur' },
  { value: 'charcoal', label: 'Charcoal', fill: 'bg-pet-charcoal-fur' },
  { value: 'lavender', label: 'Lavender', fill: 'bg-pet-lavender-fur' },
  { value: 'mint', label: 'Mint', fill: 'bg-pet-mint-fur' },
  { value: 'pink', label: 'Pink', fill: 'bg-pet-pink-fur' },
  { value: 'ocean', label: 'Sky', fill: 'bg-pet-ocean-fur' },
]

type ColorSwatchesProps = {
  /** The group's name, read by VoiceOver ("Frame colour"). */
  label: string
  value: PetColor | 'none'
  onChange: (color: PetColor | 'none') => void
  /** Adds the "No frame" circle. */
  allowNone?: boolean
  disabled?: boolean
  /** /components only: show this state on the chosen swatch. */
  'data-state'?: 'pressed' | 'focus'
}

export function ColorSwatches({ label, value, onChange, allowNone, disabled, 'data-state': state }: ColorSwatchesProps) {
  return (
    <div role="radiogroup" aria-label={label} className="grid w-fit grid-cols-5">
      {COLORS.map((c) => (
        <button
          key={c.value}
          type="button"
          role="radio"
          aria-checked={c.value === value}
          aria-label={c.label}
          onClick={() => onChange(c.value)}
          disabled={disabled}
          data-state={c.value === value ? state : undefined}
          className="press flex size-control-44 items-center justify-center rounded-full disabled:opacity-40"
        >
          <span className={`size-control-32 rounded-full border border-border-card ${c.fill} ${c.value === value ? 'ring-2 ring-accent-primary ring-offset-2 ring-offset-surface-card' : ''}`} />
        </button>
      ))}
      {allowNone && (
        <button
          type="button"
          role="radio"
          aria-checked={value === 'none'}
          aria-label="No frame"
          onClick={() => onChange('none')}
          disabled={disabled}
          className="press flex size-control-44 items-center justify-center rounded-full disabled:opacity-40"
        >
          <span
            className={`flex size-control-32 items-center justify-center rounded-full border border-border-control bg-surface-card text-text-secondary ${
              value === 'none' ? 'ring-2 ring-accent-primary ring-offset-2 ring-offset-surface-card' : ''
            }`}
          >
            <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
              <line x1="9" y1="23" x2="23" y2="9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </span>
        </button>
      )}
    </div>
  )
}
