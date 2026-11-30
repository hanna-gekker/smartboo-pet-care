// Paper tile — one vet paper on the Papers shelf (decided Nov 30, 2026; no Figma frame yet).
// A picture of the paper on top (the kept photo, cropped to a 4:3 window from its top, where the clinic's header
// is), or a file icon on surface/subtle when there is no picture (a PDF, or a paper from before originals were
// kept). Under it the title (Body S Strong) and a grey line, e.g. "Rocky · May 6". Radius 16, a 1px border/card
// edge inside. A real button; the whole tile is the tap area.

import { Icon } from './Icon'
import type { ShowState } from './showState'

type PaperTileProps = {
  title: string
  /** The grey line under the title: whose paper and when. */
  meta: string
  /** The kept photo of the paper (a data URL). */
  picture?: string
  onOpen: () => void
  'data-state'?: ShowState
}

export function PaperTile({ title, meta, picture, onOpen, 'data-state': state }: PaperTileProps) {
  return (
    <button type="button" onClick={onOpen} data-state={state} className="press flex w-full min-w-0 flex-col gap-8 rounded-16 text-left">
      <span className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-16 bg-surface-subtle text-text-secondary ring-1 ring-inset ring-border-card">
        {picture ? <img src={picture} alt="" className="size-full object-cover object-top" draggable={false} /> : <Icon name="file-text" size={24} />}
      </span>
      <span className="flex min-w-0 flex-col gap-2 px-4">
        <span className="truncate text-body-s font-medium text-text-primary">{title}</span>
        <span className="truncate text-caption text-text-secondary">{meta}</span>
      </span>
    </button>
  )
}
