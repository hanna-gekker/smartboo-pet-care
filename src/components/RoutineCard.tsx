// Routine card — Figma "Care sheet 2.0 · Routine card" (COMPONENTS §50): one thing a sitter does. When it comes up
// (accent), what, the details, a photo on the right ("feed like this"); with dates, the Day strip under a hairline.
// Meds now uses it too, with a category chip on the left and a note under it. With onClick the whole card is a
// button (it opens the edit sheet).

import type { ReactNode } from 'react'
import { DayStrip, type StripDay } from './DayStrip'
import { Icon, type IconName } from './Icon'
import type { ShowState } from './showState'

type RoutineCardProps = {
  /** "7:30 AM", "Sundays · 10 AM", "Sun, Dec 7" */
  when?: string
  title: string
  detail?: string
  photo?: string
  /** A meaning icon in a 40 category chip (Meds now: the pill). */
  icon?: IconName
  /** A line under it all, e.g. "Filled in from Rocky's meds." */
  note?: ReactNode
  /** With dates: the strip of days. */
  days?: StripDay[]
  onClick?: () => void
  'data-state'?: ShowState
}

export function RoutineCard({ when, title, detail, photo, icon, note, days, onClick, 'data-state': state }: RoutineCardProps) {
  const top = (
    <span className="flex items-center gap-12">
      {icon && (
        <span className="chip-category flex size-control-40 shrink-0 items-center justify-center rounded-full text-icon-category-on-chip" aria-hidden="true">
          <Icon name={icon} size={20} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        {when && <span className="text-caption font-medium text-accent-primary">{when}</span>}
        <span className="text-body font-medium text-text-primary">{title}</span>
        {detail && <span className="text-body-s text-text-secondary">{detail}</span>}
      </span>
      {photo && <img src={photo} alt="" draggable={false} className="size-avatar-72 shrink-0 rounded-16 object-cover" />}
    </span>
  )
  const body = (
    <>
      {top}
      {days && days.length > 0 && (
        <span className="block border-t border-border-card pt-12">
          <DayStrip days={days} />
        </span>
      )}
      {note && <span className="text-caption text-text-secondary">{note}</span>}
    </>
  )
  const cls = 'panel-card flex w-full flex-col gap-12 rounded-24 p-16 text-left'
  if (onClick)
    return (
      <button type="button" onClick={onClick} data-state={state} className={`press active:bg-surface-subtle data-[state=pressed]:bg-surface-subtle ${cls}`}>
        {body}
      </button>
    )
  return (
    <div data-state={state} className={cls}>
      {body}
    </div>
  )
}
