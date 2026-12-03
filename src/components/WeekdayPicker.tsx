// Weekday picker — Figma "Care sheet 2.0 · How often" (COMPONENTS §50): seven round toggles, Sunday first. One day
// (Every week) or several (Some days).

const LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

type WeekdayPickerProps = {
  /** 0 = Sunday … 6 = Saturday */
  value: number[]
  onChange: (days: number[]) => void
  /** Several days (Some days); otherwise one (Every week). */
  multiple?: boolean
  label: string
}

export function WeekdayPicker({ value, onChange, multiple, label }: WeekdayPickerProps) {
  return (
    <div role={multiple ? 'group' : 'radiogroup'} aria-label={label} className="flex justify-between gap-4">
      {LETTERS.map((l, d) => {
        const on = value.includes(d)
        return (
          <button
            key={d}
            type="button"
            role={multiple ? 'checkbox' : 'radio'}
            aria-checked={on}
            aria-label={NAMES[d]}
            onClick={() => onChange(multiple ? (on ? value.filter((x) => x !== d) : [...value, d].sort()) : [d])}
            className={`press flex size-control-44 shrink-0 items-center justify-center rounded-full text-body-s font-medium ${on ? 'pressable-primary bg-accent-primary text-text-on-accent' : 'bg-surface-card text-text-primary ring-1 ring-inset ring-border-control active:bg-surface-subtle'}`}
          >
            {l}
          </button>
        )
      })}
    </div>
  )
}
