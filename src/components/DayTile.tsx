// Day tile — Figma "Day tile" (Schedule · unified): one day in the Week strip and the Month grid.
// 46 × 58: always this tall shape (aspect 46:58), sized by its column; radius 16; the number and the photos are centred, 4 apart (the number 6 from
// the top, as in Figma). Default: surface/card with a 1px border/card edge inside.
// The number on top (SB/Caption Strong, text/primary) in a 22 slot; today: the slot is an accent/primary circle with
// text/on-accent. Selected: accent/primary-subtle fill with a 1px accent/primary edge (marked by fill, not by weight).
// Under the number up to two 20 pet photos with a 2px ring in the tile's own fill; more than two: one photo and a
// "+N" badge on top of it (text/secondary fill, surface/card number, SB/Tab label). A real button; the whole tile is the
// tap area. Each photo sits in a 20 box, so its ring never reaches the tile's edge.
// Compact (the Month grid, Nov 30, 2026): 44 high, the number and a 6 dot under it instead of the photos.

import type { Pet } from '../data/types'
import { PetAvatar } from './PetAvatar'
import type { ShowState } from './showState'

type DayTileProps = {
  /** The day number, "4". */
  day: number
  /** What VoiceOver reads, e.g. "Wednesday, November 4, 3 tasks". */
  label: string
  today?: boolean
  selected?: boolean
  /** Pets with something on that day. */
  pets?: Pet[]
  /** Month grid: a short tile (44 high) with a dot under the number instead of the photos, so the selected day's
   *  list fits under the calendar. */
  compact?: boolean
  /** Compact only: the dot is rose when something on that day is overdue. */
  overdue?: boolean
  onSelect: () => void
  'data-state'?: ShowState
}

export function DayTile({ day, label, today = false, selected = false, pets = [], compact = false, overdue = false, onSelect, 'data-state': state }: DayTileProps) {
  const ring = selected ? 'ring-accent-primary-subtle' : 'ring-surface-card'
  const shown = pets.length > 2 ? pets.slice(0, 1) : pets
  const more = pets.length > 2 ? pets.length - 1 : 0
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={label}
      onClick={onSelect}
      data-state={state}
      className={`press flex w-full flex-col items-center justify-center rounded-16 ring-1 ring-inset ${compact ? 'h-control-44 gap-2' : 'aspect-[46/58] gap-4'} ${
        selected
          ? 'bg-accent-primary-subtle ring-accent-primary active:bg-accent-primary-soft data-[state=pressed]:bg-accent-primary-soft'
          : 'bg-surface-card ring-border-card active:bg-surface-subtle data-[state=pressed]:bg-surface-subtle'
      }`}
    >
      <span className={`flex size-[22px] items-center justify-center rounded-full text-caption font-medium ${today ? 'bg-accent-primary text-text-on-accent' : 'text-text-primary'}`}>
        {day}
      </span>
      {compact ? (
        // A 6 dot: something is planned that day (accent/primary), or something is overdue (status/waiting-dot)
        <span aria-hidden="true" className={`size-6 rounded-full ${pets.length === 0 ? '' : overdue ? 'bg-status-waiting-dot' : 'bg-accent-primary'}`} />
      ) : (
        <span className="flex h-icon-20 items-center" aria-hidden="true">
          {shown.map((p, i) => (
            <span key={p.id} className={`flex size-icon-20 rounded-full ring-2 ${ring} ${i > 0 ? '-ml-8' : ''}`}>
              <PetAvatar pet={p} size="tiny" />
            </span>
          ))}
          {more > 0 && (
            <span className={`relative -ml-8 flex size-icon-20 items-center justify-center rounded-full bg-text-secondary text-tab-label font-medium text-surface-card ring-2 ${ring}`}>
              +{more}
            </span>
          )}
        </span>
      )}
    </button>
  )
}
