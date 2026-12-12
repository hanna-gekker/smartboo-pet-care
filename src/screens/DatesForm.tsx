// "When are you away?" — the days away on the care sheet (COMPONENTS §50), also opened from Boo's trip review (§52).

import { useState } from 'react'
import { Button } from '../components/Button'
import { TextField } from '../components/TextField'
import { MAX_DAYS } from '../lib/careSheet'
import { addDays, daysBetween, today } from '../lib/dates'

/** When are you away? From and To, up to 28 days (pre-filled: tomorrow, five days). */
export function DatesForm({ stay, onSave }: { stay?: { from: string; to: string }; onSave: (s: { from: string; to: string }) => void }) {
  const [from, setFrom] = useState(stay?.from ?? addDays(today(), 1))
  const [to, setTo] = useState(stay?.to ?? addDays(today(), 5))
  const length = daysBetween(from, to) + 1
  const error = !from || !to ? undefined : length < 1 ? 'Pick a day on or after the first one' : length > MAX_DAYS ? `Up to ${MAX_DAYS} days` : undefined
  return (
    <form
      className="flex flex-col gap-16 pb-24"
      onSubmit={(e) => {
        e.preventDefault()
        if (from && to && !error) onSave({ from, to })
      }}
    >
      <h2 className="text-body font-medium text-text-primary">When are you away?</h2>
      <div className="grid grid-cols-2 gap-8">
        <TextField label="From" type="date" min={today()} value={from} onChange={(e) => setFrom(e.target.value)} />
        <TextField label="To" type="date" min={from} value={to} error={error} onChange={(e) => setTo(e.target.value)} />
      </div>
      <Button type="submit" full size="large" disabled={!from || !to || !!error}>
        Save
      </Button>
    </form>
  )
}
