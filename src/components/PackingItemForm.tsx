// Packing item form — COMPONENTS §52, inside a Bottom sheet: What, Save and (for an item already in the list)
// Delete. A thing the app put in (`from`: "From routine") can't be renamed: its title and source, and Delete.

import { useState } from 'react'
import { Button } from './Button'
import { TextField } from './TextField'

type PackingItemFormProps = {
  title: string
  /** Where the app took it from: the item is shown, not edited. */
  from?: string
  isNew: boolean
  onSave: (title: string) => void
  onDelete: () => void
}

export function PackingItemForm({ title, from, isNew, onSave, onDelete }: PackingItemFormProps) {
  const [draft, setDraft] = useState(title)
  const ok = !!draft.trim()
  if (from)
    return (
      <div className="flex flex-col gap-16 pb-24">
        <div className="flex flex-col gap-4">
          <h2 className="text-body font-medium text-text-primary">{title}</h2>
          <p className="text-body-s text-text-secondary">{from}</p>
        </div>
        <Button variant="ghost" size="large" onClick={onDelete}>
          Delete
        </Button>
      </div>
    )
  return (
    <form
      className="flex flex-col gap-16 pb-24"
      onSubmit={(e) => {
        e.preventDefault()
        if (ok) onSave(draft.trim())
      }}
    >
      <TextField label="What" required value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Leash and harness" autoComplete="off" />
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
