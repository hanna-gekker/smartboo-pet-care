// Task row — Figma "Task row" (Patterns): a checkbox, the pet photo, what to do and a grey line with pet and time.
// States: default, done (a soft check, crossed out in place in text/tertiary; the photo stays as is), skipped (grey, not
// checked; its line says "Skipped") and waiting
// (overdue: the line and the circle take the waiting color).
// Rows sit in a list card with no fill and no dividers of their own. Data comes in as props; see src/lib/tasks.ts.
// The whole row is one checkbox (Figma "States"): a tap anywhere checks it; pressed = surface/subtle, focus = the ring
// inside the row (focus-inset). No shrink on press: the row fills the card edge to edge.
// With `onOpen` (Today, Schedule) the circle alone checks the task and the rest of the row opens it.

import type { Pet } from '../data/types'
import type { TaskState } from '../lib/tasks'
import { Checkbox } from './Checkbox'
import { PetAvatar } from './PetAvatar'
import type { ShowState } from './showState'

type TaskRowProps = {
  title: string
  /** Extra after the title, e.g. the dose "4 drops". */
  detail?: string
  /** The grey line: "Rocky · 8 AM". */
  meta: string
  state: TaskState
  /** Whose task it is: the photo, or the first letter. */
  pet?: Pet
  /** Tap on the row: done ⇄ not done. */
  onToggle: () => void
  /** With it, only the circle checks the task and a tap on the rest of the row opens it (Today, Schedule). */
  onOpen?: () => void
  /** No side padding, for a row inside a card that already has it (Next up). */
  flush?: boolean
  'data-state'?: ShowState
}

export function TaskRow({ title, detail, meta, state, pet, onToggle, onOpen, flush, 'data-state': show }: TaskRowProps) {
  const done = state === 'done'
  // Skipped: grey like a done task, but not checked and not crossed out
  const quiet = done || state === 'skipped'
  const label = [title, detail, meta, state === 'waiting' && !done ? 'Overdue' : ''].filter(Boolean).join(', ')
  const text = (
    <div className="min-w-0 flex-1">
      {/* The title alone on the first line, so it is never cut short by the dose; the second line is whose and
          when, then the dose or amount (Nov 30) */}
      <p className={`truncate text-body font-medium ${done ? 'text-text-tertiary line-through' : quiet ? 'text-text-secondary' : 'text-text-primary'}`}>{title}</p>
      <p className={`mt-2 truncate text-body-s ${done ? 'text-text-tertiary' : 'text-text-secondary'}`}>
        <span className={!quiet && state === 'waiting' ? 'font-medium text-status-waiting-text' : undefined}>{meta}</span>
        {detail && <> · {detail}</>}
      </p>
    </div>
  )
  // Two tap targets side by side: the circle (44 × 44) checks, the rest of the row opens. Everything sits where
  // it does in the one-button row: the circle 18 from the edge, the photo 14 after it.
  if (onOpen)
    return (
      <div data-state={show} className="flex w-full items-stretch">
        <button type="button" role="checkbox" aria-checked={done} aria-label={label} onClick={onToggle} className="focus-inset ml-8 flex min-h-control-44 w-control-44 shrink-0 items-center justify-center rounded-full">
          <Checkbox checked={done} quiet tone={state === 'waiting' ? 'waiting' : 'default'} />
        </button>
        <button type="button" aria-label={`Open ${title}`} onClick={onOpen} className="focus-inset flex min-w-0 flex-1 items-center gap-12 py-16 pr-16 pl-4 text-left active:bg-surface-subtle">
          <PetAvatar pet={pet} size="sm" />
          {text}
        </button>
      </div>
    )
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={label}
      onClick={onToggle}
      data-state={show}
      className={`focus-inset flex w-full items-center gap-12 py-16 text-left active:bg-surface-subtle data-[state=pressed]:bg-surface-subtle ${flush ? 'px-0' : 'px-16'}`}
    >
      {/* The 24 circle sits where the old 44 tap area put it: 18 from the row edge, 12 + 2 before the photo */}
      <span className="mx-2">
        <Checkbox checked={done} quiet tone={state === 'waiting' ? 'waiting' : 'default'} />
      </span>
      <PetAvatar pet={pet} size="sm" />
      {text}
    </button>
  )
}
