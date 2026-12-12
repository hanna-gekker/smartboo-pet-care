// Packing list — Figma "Pet sitter · packing list" (✏️ Drafts, 878:132505), COMPONENTS §52. What goes with the pet
// to the sitter: a card with a row per thing (a round checkbox, the title, where the app took it from), the species
// ideas as chips and Add an item. A packed row is ticked and struck through. The checkbox ticks; the text opens the
// item. With nothing in the list there is no card: the ideas and the button.

import { Button } from './Button'
import { Card } from './Card'
import { Checkbox } from './Checkbox'
import type { ShowState } from './showState'
import { Chip } from './ui'

export type PackingRow = { id: string; title: string; from?: string; packed: boolean }

type PackingListProps = {
  /** "dog", "bearded dragon": for "Often in a dog's bag". */
  kind: string
  rows: PackingRow[]
  /** Ideas for the species not in the list yet. */
  ideas: string[]
  onToggle: (id: string) => void
  onOpen: (id: string) => void
  /** Add an item, or an idea (added straight away). */
  onAdd: (title?: string) => void
  /** Check page only: show the first row's text pressed or focused. */
  'data-state'?: ShowState
}

export function PackingList({ kind, rows, ideas, onToggle, onOpen, onAdd, 'data-state': state }: PackingListProps) {
  return (
    <div className="flex flex-col gap-16">
      {rows.length > 0 && (
        <Card variant="list" className="flex flex-col px-16 py-8">
          {rows.map((r, i) => (
            <div key={r.id} className="flex items-center gap-4">
              <Checkbox checked={r.packed} label={r.title} onChange={() => onToggle(r.id)} className="-ml-8" />
              <button
                type="button"
                aria-label={`${r.title}${r.from ? `, ${r.from}` : ''}`}
                onClick={() => onOpen(r.id)}
                data-state={i === 0 ? state : undefined}
                className="press focus-inset flex min-h-control-44 min-w-0 flex-1 flex-col justify-center rounded-8 py-4 text-left"
              >
                <span className={`text-body font-medium break-words ${r.packed ? 'text-text-secondary line-through' : 'text-text-primary'}`}>{r.title}</span>
                {r.from && <span className="text-caption text-text-secondary">{r.from}</span>}
              </button>
            </div>
          ))}
        </Card>
      )}
      {ideas.length > 0 && (
        <div className="flex flex-col gap-4">
          <p className="text-caption text-text-secondary">Often in a {kind}’s bag</p>
          <div className="-my-4 flex flex-wrap gap-x-8">
            {(rows.length ? ideas.slice(0, 3) : ideas).map((i) => (
              <Chip key={i} role="button" icon="plus" tone="compact" onClick={() => onAdd(i)}>
                {i}
              </Chip>
            ))}
          </div>
        </div>
      )}
      <Button full variant="secondary" icon="plus" onClick={() => onAdd()}>
        Add an item
      </Button>
    </div>
  )
}
