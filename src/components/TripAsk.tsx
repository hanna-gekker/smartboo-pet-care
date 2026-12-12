// Trip ask — COMPONENTS §52: telling Boo about a trip on the care sheet, so Boo fills the sheet in.
// TripAskField: the pill on the care sheet (the mini Boo and the invitation); a tap opens the form in a Bottom sheet.
// TripAskForm: a four-line field to type or dictate into, a mic that listens until it is tapped again (what is heard
// goes into the field), the language to listen in (Language pick, §63), and Send. While Boo reads, Send shows loading and the field can't be changed.

import { BooCharacter } from './BooCharacter'
import { Button } from './Button'
import { IconButton } from './IconButton'
import { LanguagePick } from './LanguagePick'
import type { ShowState } from './showState'
import { TextField } from './TextField'

export function TripAskField({ placeholder, onClick, 'data-state': state }: { placeholder: string; onClick: () => void; 'data-state'?: ShowState }) {
  return (
    <button type="button" onClick={onClick} data-state={state} className="press flex h-control-56 w-full items-center gap-12 rounded-full bg-surface-card pr-16 pl-8 text-left ring-1 ring-border-card ring-inset">
      <BooCharacter look="mini" size={40} animated={false} />
      <span className="min-w-0 flex-1 truncate text-body text-text-secondary">{placeholder}</span>
    </button>
  )
}

type TripAskFormProps = {
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  onSend: () => void
  /** Boo is reading: Send shows loading, nothing can be changed. */
  busy?: boolean
  /** The mic is on. */
  listening?: boolean
  /** Starts or stops listening. Without it there is no mic (a browser that can't listen). */
  onTalk?: () => void
  /** The languages the mic can listen in and the chosen one. Fewer than two: no choice is shown. */
  languages?: { value: string; label: string; code: string }[]
  language?: string
  onLanguage?: (value: string) => void
}

export function TripAskForm({ label, placeholder, value, onChange, onSend, busy, listening, onTalk, languages, language, onLanguage }: TripAskFormProps) {
  return (
    <form
      className="flex flex-col gap-16 pb-24"
      onSubmit={(e) => {
        e.preventDefault()
        if (value.trim() && !busy) onSend()
      }}
    >
      <TextField multiline label={label} placeholder={placeholder} value={value} disabled={busy} onChange={(e) => onChange(e.target.value)} />
      <div className="flex items-center gap-12">
        {onTalk && <IconButton variant={listening ? 'primary' : 'soft'} icon="mic" label={listening ? 'Stop listening' : 'Talk to Boo'} aria-pressed={listening} disabled={busy} onClick={onTalk} />}
        {onTalk && onLanguage && language && languages && languages.length > 1 && <LanguagePick languages={languages} value={language} onChange={onLanguage} disabled={busy} />}
        <p className="min-w-0 flex-1 text-caption text-text-secondary" aria-live="polite">
          {listening ? 'Listening…' : ''}
        </p>
        <Button type="submit" size="large" loading={busy} disabled={!value.trim()}>
          Send
        </Button>
      </div>
    </form>
  )
}
