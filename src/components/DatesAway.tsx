// Dates away — Figma "Care sheet 2.0 · Dates away" (COMPONENTS §50): the days you are away are optional. Off: a soft
// pill "Add dates away" with a hint under it. On: the range and how many days, with × to remove them.

import { Icon } from './Icon'
import type { ShowState } from './showState'

type DatesAwayProps = {
  /** "Fri, Dec 5 – Tue, Dec 9"; none = no dates yet. */
  range?: string
  days?: number
  onOpen: () => void
  onClear: () => void
  'data-state'?: ShowState
}

export function DatesAway({ range, days, onOpen, onClear, 'data-state': state }: DatesAwayProps) {
  if (!range)
    return (
      <div className="flex flex-col items-start gap-4">
        <button type="button" onClick={onOpen} data-state={state} className="group flex min-h-control-44 items-center rounded-full focus-visible:outline-none">
          <span className="press flex h-[36px] items-center gap-6 rounded-full bg-accent-primary-subtle px-12 text-caption text-accent-on-subtle ring-1 ring-inset ring-accent-primary-soft group-focus-visible:ring-2 group-focus-visible:ring-text-primary group-active:bg-accent-primary-soft group-data-[state=pressed]:bg-accent-primary-soft">
            <Icon name="calendar" size={16} className="shrink-0 text-accent-primary" />
            Add dates away
          </span>
        </button>
        <p className="text-caption text-text-secondary">Optional. Each day then gets a box to tick.</p>
      </div>
    )
  return (
    <div className="inline-flex max-w-full min-h-control-44 items-center rounded-full bg-surface-card ring-1 ring-inset ring-border-control">
      <button type="button" onClick={onOpen} data-state={state} className="press flex min-h-control-44 min-w-0 items-center gap-8 rounded-full pr-4 pl-16 text-left active:bg-surface-subtle data-[state=pressed]:bg-surface-subtle">
        <Icon name="calendar" size={20} className="shrink-0 text-accent-primary" />
        <span className="truncate text-body-s font-medium text-text-primary">{range}</span>
        {days !== undefined && (
          <span className="shrink-0 text-body-s text-text-secondary">
            {days} {days === 1 ? 'day' : 'days'}
          </span>
        )}
      </button>
      <button type="button" onClick={onClear} aria-label="Remove dates" className="press flex size-control-44 shrink-0 items-center justify-center rounded-full text-text-secondary active:bg-surface-subtle">
        <Icon name="x" size={20} />
      </button>
    </div>
  )
}
