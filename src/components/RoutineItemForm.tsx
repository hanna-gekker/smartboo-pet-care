// Routine item form — Figma "Care sheet 2.0 · Edit sheet" (COMPONENTS §50), inside a Bottom sheet: What, Details,
// How often, Time (Every other day: Next time beside it; Every week and Some days: the days of the week), a photo
// that shows the sitter how, Delete and Save. Used on the care sheet and in Edit pet → Routine.

import { useRef, useState } from 'react'
import type { RoutineItem, RoutineOften } from '../data/types'
import { fromDay, today } from '../lib/dates'
import { shrinkPhoto } from '../lib/photo'
import { OFTEN } from '../lib/routine'
import { Button } from './Button'
import { Icon } from './Icon'
import { TextField } from './TextField'
import { Chip } from './ui'
import { WeekdayPicker } from './WeekdayPicker'

type RoutineItemFormProps = {
  item: RoutineItem
  isNew: boolean
  onSave: (item: RoutineItem) => void
  onDelete: () => void
}

/** Only what goes with its How often, trimmed. */
function clean(d: RoutineItem): RoutineItem {
  const often = d.often ?? 'day'
  return {
    id: d.id,
    title: d.title.trim(),
    detail: d.detail?.trim() || undefined,
    time: d.time || undefined,
    often: often === 'day' ? undefined : often,
    weekdays: often === 'week' || often === 'days' ? d.weekdays : undefined,
    next: often === 'other' ? d.next : undefined,
    photo: d.photo,
  }
}

export function RoutineItemForm({ item, isNew, onSave, onDelete }: RoutineItemFormProps) {
  const [draft, setDraft] = useState(item)
  const set = (patch: Partial<RoutineItem>) => setDraft((d) => ({ ...d, ...patch }))
  const often = draft.often ?? 'day'
  const days = draft.weekdays ?? []
  const pickOften = (o: RoutineOften) => {
    const weekday = fromDay(today()).getDay()
    if (o === 'other') set({ often: o, next: draft.next ?? today() })
    else if (o === 'week') set({ often: o, weekdays: [days[0] ?? weekday] })
    else if (o === 'days') set({ often: o, weekdays: days.length ? days : [weekday] })
    else set({ often: o })
  }
  const ok = !!draft.title.trim() && (often !== 'other' || !!draft.next) && (often === 'day' || often === 'other' || days.length > 0)
  const file = useRef<HTMLInputElement>(null)

  return (
    <form
      className="flex flex-col gap-16 pb-24"
      onSubmit={(e) => {
        e.preventDefault()
        if (ok) onSave(clean(draft))
      }}
    >
      <TextField label="What" required value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder="Breakfast" autoComplete="off" />
      <TextField label="Details" value={draft.detail ?? ''} onChange={(e) => set({ detail: e.target.value })} placeholder="1 cup of kibble, the blue bowl" autoComplete="off" />

      <div className="flex flex-col gap-8">
        <p id="often-label" className="text-body-s text-text-field-label">
          How often
        </p>
        <div role="radiogroup" aria-labelledby="often-label" className="flex flex-wrap gap-8">
          {OFTEN.map((o) => (
            <Chip key={o.key} role="radio" active={often === o.key} onClick={() => pickOften(o.key)}>
              {o.label}
            </Chip>
          ))}
        </div>
        {(often === 'week' || often === 'days') && <WeekdayPicker label={often === 'week' ? 'Which day' : 'Which days'} multiple={often === 'days'} value={days} onChange={(w) => set({ weekdays: w })} />}
      </div>

      <div className={often === 'other' ? 'grid grid-cols-2 gap-12' : ''}>
        <TextField label="Time" type="time" value={draft.time ?? ''} onChange={(e) => set({ time: e.target.value })} />
        {often === 'other' && <TextField label="Next time" type="date" value={draft.next ?? ''} onChange={(e) => set({ next: e.target.value })} />}
      </div>

      <div className="flex flex-col gap-8">
        <p className="text-body-s text-text-field-label">Photo · shows the sitter how</p>
        <div className="flex items-center gap-16">
          {draft.photo ? (
            <img src={draft.photo} alt="" className="size-avatar-72 shrink-0 rounded-16 object-cover" />
          ) : (
            <span aria-hidden="true" className="flex size-avatar-72 shrink-0 items-center justify-center rounded-16 bg-surface-subtle text-text-secondary outline-dashed outline-1 -outline-offset-1 outline-border-control">
              <Icon name="image" size={24} />
            </span>
          )}
          <div className="flex flex-col items-start gap-4">
            <Button variant="secondary" icon="camera" onClick={() => file.current?.click()}>
              {draft.photo ? 'Replace photo' : 'Add photo'}
            </Button>
            {draft.photo && (
              <Button variant="ghost" onClick={() => set({ photo: undefined })}>
                Remove
              </Button>
            )}
          </div>
        </div>
        <input
          ref={file}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) set({ photo: await shrinkPhoto(f) })
          }}
        />
      </div>

      <div className="mt-8 flex gap-12">
        {!isNew && (
          <Button variant="ghost" size="large" onClick={onDelete}>
            Delete
          </Button>
        )}
        <Button type="submit" size="large" disabled={!ok} className="flex-1">
          Save
        </Button>
      </div>
    </form>
  )
}
