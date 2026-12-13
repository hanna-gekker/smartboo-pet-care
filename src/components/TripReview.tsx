// Trip review — COMPONENTS §52: what Boo made of the owner's words about a trip, to check before anything is saved.
// Three groups, each only when Boo found something: Dates away (one row), Routine (when · what · details) and
// Packing list. Every row is a square checkbox, ticked to start with; only the ticked ones are kept. With `onEdit`
// the row's text is a second button (a chevron on the right) that opens the row to be changed; the checkbox still
// ticks and unticks it.

import { Button } from './Button'
import { Card } from './Card'
import { Checkbox } from './Checkbox'
import { Icon } from './Icon'

export type TripReviewRow = { key: string; title: string; when?: string; detail?: string; keep: boolean }
export type TripReviewGroup = { title: string; rows: TripReviewRow[] }

type TripReviewProps = {
  petName: string
  groups: TripReviewGroup[]
  onToggle: (key: string) => void
  /** Opens a row to change it. Without it a tap anywhere on the row ticks it. */
  onEdit?: (key: string) => void
  onAccept: () => void
  onCancel: () => void
}

export function TripReview({ petName, groups, onToggle, onEdit, onAccept, onCancel }: TripReviewProps) {
  const n = groups.reduce((sum, g) => sum + g.rows.filter((r) => r.keep).length, 0)
  return (
    <div className="flex flex-col gap-16 pb-24">
      <div className="flex flex-col gap-4">
        <h2 className="text-body font-medium text-text-primary">Care sheet for {petName}</h2>
        <p className="text-body-s text-text-secondary">{onEdit ? 'Untick anything that isn’t right, or tap a line to change it.' : 'Untick anything that isn’t right.'}</p>
      </div>
      {groups
        .filter((g) => g.rows.length)
        .map((g) => (
          <section key={g.title} className="flex flex-col gap-8">
            <h3 className="text-caption text-text-secondary">{g.title}</h3>
            <Card variant="list" className="overflow-hidden">
              {g.rows.map((r) => {
                const text = (
                  <span className="flex min-w-0 flex-1 flex-col gap-2">
                    {r.when && <span className="text-caption font-medium text-accent-primary">{r.when}</span>}
                    <span className="text-body break-words text-text-primary">{r.title}</span>
                    {r.detail && <span className="text-caption text-text-secondary">{r.detail}</span>}
                  </span>
                )
                if (!onEdit)
                  return (
                    <button key={r.key} type="button" role="checkbox" aria-checked={r.keep} onClick={() => onToggle(r.key)} className="press focus-inset flex w-full items-center gap-12 px-16 py-12 text-left active:bg-surface-subtle">
                      <Checkbox shape="square" checked={r.keep} />
                      {text}
                    </button>
                  )
                return (
                  <div key={r.key} className="flex items-stretch">
                    <button type="button" role="checkbox" aria-checked={r.keep} aria-label={r.title} onClick={() => onToggle(r.key)} className="press focus-inset flex min-h-control-44 shrink-0 items-center py-12 pr-12 pl-16 active:bg-surface-subtle">
                      <Checkbox shape="square" checked={r.keep} />
                    </button>
                    <button type="button" aria-label={`Edit ${r.title}`} onClick={() => onEdit(r.key)} className="press focus-inset flex min-w-0 flex-1 items-center gap-8 py-12 pr-16 text-left active:bg-surface-subtle">
                      {text}
                      <Icon name="chevron-right" size={20} className="shrink-0 text-text-secondary" />
                    </button>
                  </div>
                )
              })}
            </Card>
          </section>
        ))}
      <div className="flex flex-col gap-8">
        <Button full size="large" disabled={!n} onClick={onAccept}>
          Looks right
        </Button>
        <Button full variant="ghost" onClick={onCancel}>
          Not now
        </Button>
      </div>
    </div>
  )
}
