// Routine list — Figma "Care sheet 2.0 · Routine" (COMPONENTS §50): a pet's routine in its groups (Every day, Every
// other day, Every week, Some days, then While you're away with dates), Add to routine, and ideas for the species.
// Empty: a card that asks what the pet needs, with all the ideas. Used on the care sheet and in Edit pet → Routine.

import type { ReactNode } from 'react'
import type { RoutineItem } from '../data/types'
import { Button } from './Button'
import { RoutineCard } from './RoutineCard'
import type { StripDay } from './DayStrip'
import { Chip } from './ui'

export type RoutineListGroup = {
  title: string
  rows: { key: string; when?: string; title: string; detail?: string; photo?: string; days?: StripDay[]; item?: RoutineItem }[]
}

type RoutineListProps = {
  petName: string
  /** "dog", "bearded dragon": for "Often on a dog's list". */
  kind: string
  groups: RoutineListGroup[]
  /** Ideas for the species not in the routine yet. */
  ideas: string[]
  onEdit: (item: RoutineItem) => void
  /** Add to routine, or an idea (its title pre-filled). */
  onAdd: (title?: string) => void
  /** Under the empty card: Boo's offer to fill it in from the care notes. */
  emptyExtra?: ReactNode
}

export function RoutineList({ petName, kind, groups, ideas, onEdit, onAdd, emptyExtra }: RoutineListProps) {
  const add = (
    <Button full variant="secondary" icon="plus" onClick={() => onAdd()}>
      Add to routine
    </Button>
  )
  const chips = (list: string[]) => (
    <div className="-my-4 flex flex-wrap gap-x-8">
      {list.map((i) => (
        <Chip key={i} role="button" icon="plus" tone="compact" onClick={() => onAdd(i)}>
          {i}
        </Chip>
      ))}
    </div>
  )
  // Nothing in the routine yet (the "While you're away" group can still be there)
  if (!groups.some((g) => g.rows.some((r) => r.item)))
    return (
      <div className="flex flex-col gap-16">
        <div className="panel-card flex flex-col gap-16 rounded-24 p-16 pt-24">
          <div className="flex flex-col gap-4">
            <p className="text-body font-medium text-text-primary">What does {petName} need each day?</p>
            <p className="text-body-s text-text-secondary">Add it once. It goes into every care sheet you share.</p>
          </div>
          {ideas.length > 0 && chips(ideas)}
          {add}
        </div>
        {emptyExtra}
        {groups.map((g) => (
          <Group key={g.title} group={g} onEdit={onEdit} />
        ))}
      </div>
    )
  return (
    <div className="flex flex-col gap-16">
      {groups.map((g) => (
        <Group key={g.title} group={g} onEdit={onEdit} />
      ))}
      {add}
      {ideas.length > 0 && (
        <div className="flex flex-col gap-4">
          <p className="text-caption text-text-secondary">Often on a {kind}’s list</p>
          {chips(ideas.slice(0, 3))}
        </div>
      )}
    </div>
  )
}

function Group({ group, onEdit }: { group: RoutineListGroup; onEdit: (item: RoutineItem) => void }) {
  return (
    <section className="flex flex-col gap-8">
      <h3 className="text-caption text-text-secondary">{group.title}</h3>
      {group.rows.map((r) => (
        <RoutineCard key={r.key} when={r.when} title={r.title} detail={r.detail} photo={r.photo} days={r.days} onClick={r.item ? () => onEdit(r.item!) : undefined} />
      ))}
    </section>
  )
}
