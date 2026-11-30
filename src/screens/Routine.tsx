// Daily routine — Figma "CS2 · Edit pet · Daily routine" (✏️ Drafts, Nov 30): what someone looking after the pet
// does every day. Each item becomes a row with a box per day on the pet sitter's care sheet (lib/careSheet.ts).
// Opened from Edit → Care. Tap an item to change or delete it; Add to routine opens the same sheet empty.
// Saved straight away (it is its own screen), so Edit pet keeps the routine as it is here.

import { useState } from 'react'
import { useParams } from 'react-router'
import { BottomSheet } from '../components/BottomSheet'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Icon } from '../components/Icon'
import { TextField } from '../components/TextField'
import { StackScreen } from '../components/ui'
import { newId, petById, useApp } from '../data/useApp'
import type { RoutineItem } from '../data/types'
import { formatTime } from '../lib/dates'

/** Items in the order of the day; the ones without a time go last. */
const byTime = (a: RoutineItem, b: RoutineItem) => (a.time ?? '99').localeCompare(b.time ?? '99')

export function Routine() {
  const { id } = useParams()
  const { pets, updatePet } = useApp()
  const pet = id ? petById(pets, id) : undefined
  const [editing, setEditing] = useState<RoutineItem>()
  if (!pet) return null
  const items = [...(pet.routine ?? [])].sort(byTime)

  const save = (item: RoutineItem) => {
    const clean = { ...item, title: item.title.trim(), detail: item.detail?.trim() || undefined, time: item.time || undefined }
    const rest = (pet.routine ?? []).filter((x) => x.id !== item.id)
    updatePet(pet.id, { routine: [...rest, clean] })
    setEditing(undefined)
  }
  const remove = (item: RoutineItem) => {
    updatePet(pet.id, { routine: (pet.routine ?? []).filter((x) => x.id !== item.id) })
    setEditing(undefined)
  }

  return (
    <StackScreen title={`Edit ${pet.name}`} withTabBar={false}>
      <h2 className="mt-16 font-display text-title font-medium">Daily routine</h2>
      <p className="mt-8 text-body-s text-text-secondary">What the sitter does every day. It goes into the care sheet with a box to tick.</p>

      {items.length > 0 && (
        <Card variant="list" className="mt-16 overflow-hidden">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setEditing(item)}
              className="press focus-inset flex w-full items-center gap-12 px-16 py-12 text-left active:bg-surface-subtle"
            >
              <span className="w-[72px] shrink-0 text-body font-medium text-accent-primary">{item.time ? formatTime(item.time) : 'Any time'}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="truncate text-body text-text-primary">{item.title}</span>
                {item.detail && <span className="truncate text-caption text-text-secondary">{item.detail}</span>}
              </span>
              <Icon name="chevron-right" size={20} className="shrink-0 text-text-tertiary" />
            </button>
          ))}
        </Card>
      )}

      <div className="mt-16">
        <Button full variant="secondary" icon="plus" onClick={() => setEditing({ id: newId('rt'), title: '' })}>
          Add to routine
        </Button>
      </div>

      <BottomSheet open={!!editing} onClose={() => setEditing(undefined)} label="Routine item">
        {editing && <ItemForm item={editing} isNew={!pet.routine?.some((x) => x.id === editing.id)} onSave={save} onDelete={() => remove(editing)} />}
      </BottomSheet>
    </StackScreen>
  )
}

function ItemForm({ item, isNew, onSave, onDelete }: { item: RoutineItem; isNew: boolean; onSave: (i: RoutineItem) => void; onDelete: () => void }) {
  const [draft, setDraft] = useState(item)
  const set = (patch: Partial<RoutineItem>) => setDraft((d) => ({ ...d, ...patch }))
  return (
    <form
      className="flex flex-col gap-12 pb-24"
      onSubmit={(e) => {
        e.preventDefault()
        if (draft.title.trim()) onSave(draft)
      }}
    >
      <TextField label="Time" type="time" value={draft.time ?? ''} onChange={(e) => set({ time: e.target.value })} />
      <TextField label="What" required value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder="Breakfast" autoComplete="off" />
      <TextField label="Details" value={draft.detail ?? ''} onChange={(e) => set({ detail: e.target.value })} placeholder="1 cup kibble" autoComplete="off" />
      <Button type="submit" full size="large" disabled={!draft.title.trim()}>
        Save
      </Button>
      {!isNew && (
        <Button full variant="ghost" onClick={onDelete}>
          Delete
        </Button>
      )}
    </form>
  )
}
