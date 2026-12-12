// Language pick — COMPONENTS §63: the language the owner talks to Boo in, next to a mic. A round chip with the
// language's short code ("EN", "RU"); an invisible native select covers it (as in the Picker row), so a tap opens the
// iPhone's own list with every language in its own name, and VoiceOver reads it as a field.

import type { ShowState } from './showState'

type LanguagePickProps = {
  languages: { value: string; label: string; code: string }[]
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  'data-state'?: ShowState
}

export function LanguagePick({ languages, value, onChange, disabled, 'data-state': state }: LanguagePickProps) {
  const chosen = languages.find((l) => l.value === value)
  return (
    <span className={`relative flex size-control-44 shrink-0 items-center justify-center ${disabled ? 'opacity-40' : ''}`}>
      <span
        aria-hidden="true"
        className={`flex size-control-40 items-center justify-center rounded-full text-body-s font-medium text-text-primary ring-1 ring-border-card ring-inset ${state === 'pressed' ? 'bg-surface-subtle' : 'bg-surface-card'}`}
      >
        {chosen?.code ?? value.slice(0, 2).toUpperCase()}
      </span>
      <select
        aria-label="Language you talk in"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        // iOS treats a tapped select as keyboard-focused; the outline is for the keyboard and Switch Control only
        onPointerDown={(e) => (e.currentTarget.dataset.touched = '')}
        onKeyDown={(e) => delete e.currentTarget.dataset.touched}
        onBlur={(e) => delete e.currentTarget.dataset.touched}
        data-state={state === 'focus' ? 'focus' : undefined}
        className="picker-select absolute inset-0 size-full cursor-pointer appearance-none rounded-full bg-transparent text-transparent"
      >
        {languages.map((l) => (
          <option key={l.value} value={l.value}>
            {l.label}
          </option>
        ))}
      </select>
    </span>
  )
}
