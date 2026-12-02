// Checkbox — Figma "Checkbox" (Core components): a 24 circle, empty or filled with a 14 check drawn with a 2px line.
// The circle sits inside a 44×44 tap area. VoiceOver reads the label, then "checkbox, checked / not checked".
// Without onChange it is only the picture, for a row where the whole row is the checkbox (Share · Pick pets).
// Shapes (COMPONENTS §48): the circle ticks off a task ("done"); a square is a choice where several can be picked
// (Share · Pick pets, Boo's routine finds, "I don't know the exact date"). One of several is a Radio mark, below.

import type { ButtonHTMLAttributes } from 'react'
import { Icon } from './Icon'

type CheckboxProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label' | 'onChange'> & {
  checked: boolean
  /** What is being checked, e.g. the task title. Read by VoiceOver. */
  label?: string
  onChange?: (checked: boolean) => void
  /** Waiting: an overdue task, the empty circle takes the waiting color. */
  tone?: 'default' | 'waiting'
  /** A done task: checked, but soft (accent/primary-subtle with an accent/on-subtle check), so what is still to
   *  do stays the brightest thing in the list. A choice (Share · Pick pets) keeps the solid circle. */
  quiet?: boolean
  /** circle: a task (done / not done); square: a choice where several can be picked. */
  shape?: 'circle' | 'square'
}

export function Checkbox({ checked, label, onChange, tone = 'default', quiet, shape = 'circle', className = '', ...rest }: CheckboxProps) {
  const round = shape === 'square' ? 'rounded-8' : 'rounded-full'
  const empty = tone === 'waiting' ? 'bg-surface-card ring-[1.5px] ring-inset ring-status-waiting-text' : 'bg-surface-card ring-[1.5px] ring-inset ring-border-control'
  const circle = (
    <span className={`flex size-icon-24 shrink-0 items-center justify-center ${round} ${checked ? (quiet ? 'bg-accent-primary-subtle text-accent-on-subtle' : 'bg-accent-primary text-text-on-accent') : empty}`} aria-hidden={onChange ? undefined : true}>
      {checked && <Icon name="check" size={14} weight={2} className="check-pop" />}
    </span>
  )
  if (!onChange) return circle
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`press flex size-control-44 shrink-0 items-center justify-center ${shape === 'square' ? 'rounded-16' : 'rounded-full'} disabled:opacity-40 ${className}`}
      {...rest}
    >
      {circle}
    </button>
  )
}

/** Radio mark — one choice of several (Share · Who is it for?, list rows with `selected`): an empty 24 circle, or a
 *  solid accent/primary circle with a white 8 dot when chosen. Only the picture: the row is the radio. */
export function RadioMark({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex size-icon-24 shrink-0 items-center justify-center rounded-full ${checked ? 'bg-accent-primary' : 'bg-surface-card ring-[1.5px] ring-inset ring-border-control'}`}
    >
      {checked && <span className="check-pop size-8 rounded-full bg-text-on-accent" />}
    </span>
  )
}
