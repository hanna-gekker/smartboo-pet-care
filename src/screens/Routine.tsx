// Daily routine — Figma "CS2 · Edit pet · Daily routine" (✏️ Drafts, Nov 30): what someone looking after the pet
// does every day. Each item becomes a row with a box per day on the pet sitter's care sheet (lib/careSheet.ts).
// Opened from Edit → Care. Tap an item to change or delete it; Add to routine opens the same sheet empty.
// Saved straight away (it is its own screen), so Edit pet keeps the routine as it is here.
// With care notes and no routine yet, Boo offers to fill it in from the notes (booClient.routineFromNotes): the
// items it finds come up in a sheet with a box each, and only the ones left ticked are added.

import { useState } from 'react'
import { useParams } from 'react-router'
import { BooCharacter } from '../components/BooCharacter'
import { BooHint } from '../components/BooHint'
import { BottomSheet } from '../components/BottomSheet'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Checkbox } from '../components/Checkbox'
import { Icon } from '../components/Icon'
import { TextField } from '../components/TextField'
import { StackScreen } from '../components/ui'
import { newId, petById, useApp } from '../data/useApp'
import { useUi } from '../data/useUi'
import type { RoutineItem } from '../data/types'
import { routineFromNotes, type RoutineSuggestion } from '../lib/booClient'
import { BooPaperError } from '../lib/booErrors'
import { formatTime } from '../lib/dates'

/** Items in the order of the day; the ones without a time go last. */
const byTime = (a: RoutineItem, b: RoutineItem) => (a.time ?? '99').localeCompare(b.time ?? '99')

export function Routine() {
  const { id } = useParams()
  const { pets, updatePet, settings, updateSettings } = useApp()
  const showToast = useUi((s) => s.showToast)
  const pet = id ? petById(pets, id) : undefined
  const [editing, setEditing] = useState<RoutineItem>()
  const [hintOff, setHintOff] = useState(false)
  /** Boo's suggestions to check, or the one-time AI consent before Boo reads the notes. */
  const [review, setReview] = useState<'consent' | (RoutineSuggestion & { keep: boolean })[]>()
  if (!pet) return null
  const items = [...(pet.routine ?? [])].sort(byTime)

  const save = (item: RoutineItem) => {
    const clean = { ...item, title: item.title.trim(), detail: item.detail?.trim() || undefined, time: item.time || undefined }
    const rest = (pet.routine ?? []).filter((x) => x.id !== item.id)
    updatePet(pet.id, { routine: [...rest, clean] })
    setEditing(undefined)
  }
  /** `consented`: just said yes (Settings in this render still says no). */
  const fill = async (consented = settings.booConsent) => {
    if (!consented) return setReview('consent')
    try {
      const found = await routineFromNotes(pet.careNotes ?? '', pet)
      if (found.length) setReview(found.map((f) => ({ ...f, keep: true })))
      else showToast(`No everyday things in ${pet.name}’s care notes yet.`)
    } catch (e) {
      showToast(e instanceof BooPaperError && e.kind === 'offline' ? 'You’re offline. Try again when you’re back.' : e instanceof BooPaperError && e.kind === 'limit' ? 'That’s all I can read today. Add them by hand.' : 'Boo couldn’t read the notes. Try again.')
    }
  }
  const addFound = (found: (RoutineSuggestion & { keep: boolean })[]) => {
    const kept = found.filter((f) => f.keep).map(({ time, title, detail }) => ({ id: newId('rt'), time, title, detail }))
    updatePet(pet.id, { routine: [...(pet.routine ?? []), ...kept] })
    setReview(undefined)
    showToast(`Added ${kept.length} to ${pet.name}’s routine`)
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

      {pet.careNotes?.trim() && !items.length && !hintOff && (
        <div className="mt-16">
          <BooHint
            actions={
              <>
                <Button onClick={() => fill()}>Fill it in</Button>
                <Button variant="ghost" onClick={() => setHintOff(true)}>
                  Not now
                </Button>
              </>
            }
          >
            I can fill this in from {pet.name}’s care notes. You’ll check it first.
          </BooHint>
        </div>
      )}

      <div className="mt-16">
        <Button full variant="secondary" icon="plus" onClick={() => setEditing({ id: newId('rt'), title: '' })}>
          Add to routine
        </Button>
      </div>

      <BottomSheet open={!!editing} onClose={() => setEditing(undefined)} label="Routine item">
        {editing && <ItemForm item={editing} isNew={!pet.routine?.some((x) => x.id === editing.id)} onSave={save} onDelete={() => remove(editing)} />}
      </BottomSheet>

      <BottomSheet open={!!review} onClose={() => setReview(undefined)} label={review === 'consent' ? 'AI consent' : `From ${pet.name}’s care notes`}>
        {review === 'consent' ? (
          // The same one-time question as in the Boo sheet (Figma 6j)
          <div className="flex flex-col gap-24 pb-24">
            <div className="flex items-center gap-12">
              <BooCharacter look="mini" size={56} />
              <p className="min-w-0 flex-1 text-body text-text-primary">Boo sends your photo or words to an AI service to read them. Nothing is kept after that.</p>
            </div>
            <div className="flex flex-col gap-8">
              <Button
                full
                onClick={async () => {
                  updateSettings({ booConsent: true })
                  setReview(undefined)
                  await fill(true)
                }}
              >
                Continue
              </Button>
              <Button full variant="ghost" onClick={() => setReview(undefined)}>
                Not now
              </Button>
            </div>
          </div>
        ) : (
          review && <FoundList pet={pet.name} found={review} onChange={setReview} onAdd={() => addFound(review)} onCancel={() => setReview(undefined)} />
        )}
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

/** Boo's suggestions with a box each: only the ticked ones are added. */
function FoundList({ pet, found, onChange, onAdd, onCancel }: { pet: string; found: (RoutineSuggestion & { keep: boolean })[]; onChange: (f: (RoutineSuggestion & { keep: boolean })[]) => void; onAdd: () => void; onCancel: () => void }) {
  const n = found.filter((f) => f.keep).length
  return (
    <div className="flex flex-col gap-16 pb-24">
      <div className="flex flex-col gap-4">
        <h2 className="text-body font-medium text-text-primary">From {pet}’s care notes</h2>
        <p className="text-body-s text-text-secondary">Untick anything that isn’t right.</p>
      </div>
      <Card variant="list" className="overflow-hidden">
        {found.map((f, i) => (
          <button
            key={`${f.title}-${i}`}
            type="button"
            role="checkbox"
            aria-checked={f.keep}
            onClick={() => onChange(found.map((x, j) => (j === i ? { ...x, keep: !x.keep } : x)))}
            className="press focus-inset flex w-full items-center gap-12 px-16 py-12 text-left active:bg-surface-subtle"
          >
            <Checkbox shape="square" checked={f.keep} />
            <span className="w-[64px] shrink-0 text-body-s font-medium text-accent-primary">{f.time ? formatTime(f.time) : 'Any time'}</span>
            <span className="flex min-w-0 flex-1 flex-col gap-2">
              <span className="text-body text-text-primary">{f.title}</span>
              {f.detail && <span className="text-caption text-text-secondary">{f.detail}</span>}
            </span>
          </button>
        ))}
      </Card>
      <div className="flex flex-col gap-8">
        <Button full size="large" disabled={!n} onClick={onAdd}>
          {n ? `Add ${n}` : 'Add'}
        </Button>
        <Button full variant="ghost" onClick={onCancel}>
          Not now
        </Button>
      </div>
    </div>
  )
}
