// Checkbox — Figma "Checkbox" (Core components): a 24 circle, empty or filled with a 14 check drawn with a 2px line.
// The circle sits inside a 44×44 tap area. VoiceOver reads the label, then "checkbox, checked / not checked".
// Without onChange it is only the picture, for a row where the whole row is the checkbox (Share · Pick pets).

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
}

export function Checkbox({ checked, label, onChange, tone = 'default', quiet, className = '', ...rest }: CheckboxProps) {
  const empty = tone === 'waiting' ? 'bg-surface-card ring-[1.5px] ring-inset ring-status-waiting-text' : 'bg-surface-card ring-[1.5px] ring-inset ring-border-control'
  const circle = (
    <span className={`flex size-icon-24 shrink-0 items-center justify-center rounded-full ${checked ? (quiet ? 'bg-accent-primary-subtle text-accent-on-subtle' : 'bg-accent-primary text-text-on-accent') : empty}`} aria-hidden={onChange ? undefined : true}>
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
      className={`press flex size-control-44 shrink-0 items-center justify-center rounded-full disabled:opacity-40 ${className}`}
      {...rest}
    >
      {circle}
    </button>
  )
}
