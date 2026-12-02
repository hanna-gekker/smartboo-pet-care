// Action tile (COMPONENTS §49): one thing to do, named by its purpose — an icon over a short label. Used in a
// swipeable row (Pet folder · Share with: Boarding, Pet sitter, New vet, Insurance, Emergency). The icon is neutral
// (a soft accent circle): coloured chips are for meaning icons only. Looks like the Species tile.

import { Icon, type IconName } from './Icon'
import type { ShowState } from './showState'

type ActionTileProps = {
  icon: IconName
  label: string
  onClick: () => void
  'data-state'?: ShowState
}

export function ActionTile({ icon, label, onClick, 'data-state': state }: ActionTileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-state={state}
      className="press flex w-[104px] shrink-0 flex-col items-center gap-8 rounded-16 bg-surface-card px-8 py-12 ring-1 ring-border-card ring-inset active:bg-surface-subtle data-[state=pressed]:bg-surface-subtle"
    >
      <span className="flex size-avatar-40 items-center justify-center rounded-full bg-accent-primary-subtle text-accent-on-subtle">
        <Icon name={icon} size={20} />
      </span>
      <span className="text-caption font-medium text-text-primary">{label}</span>
    </button>
  )
}
