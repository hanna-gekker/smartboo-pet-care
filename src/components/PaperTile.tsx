// Paper tile — one vet paper on the Papers shelf (decided Nov 30, 2026; no Figma frame yet).
// A picture of the paper on top (the kept photo, cropped to a 4:3 window from its top, where the clinic's header
// is). With no picture (a PDF, or a paper from before originals were kept) the window shows a small sheet of paper
// on surface/subtle: a surface/card sheet with the soft card shadow, the kind's icon in a
// 40px category chip, a few short text lines, and a tiny "PDF" under them for a PDF. Under the window the title (Body S Strong) and a grey line, e.g. "Rocky · May 6". Radius 16, a 1px border/card
// edge inside. A real button; the whole tile is the tap area.

import { Icon, type IconName } from './Icon'
import type { ShowState } from './showState'

type PaperTileProps = {
  title: string
  /** The grey line under the title: whose paper and when. */
  meta: string
  /** The kept photo of the paper (a data URL). */
  picture?: string
  /** No picture: the icon for the kind of paper (a syringe for a vaccine certificate…). */
  icon?: IconName
  /** No picture: the paper is a PDF. */
  pdf?: boolean
  onOpen: () => void
  'data-state'?: ShowState
}

export function PaperTile({ title, meta, picture, icon = 'file-text', pdf, onOpen, 'data-state': state }: PaperTileProps) {
  return (
    <button type="button" onClick={onOpen} data-state={state} className="press flex w-full min-w-0 flex-col gap-8 rounded-16 text-left">
      <span className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-16 bg-surface-subtle ring-1 ring-inset ring-border-card">
        {picture ? <img src={picture} alt="" className="size-full object-cover object-top" draggable={false} /> : <Sheet icon={icon} pdf={pdf} />}
      </span>
      <span className="flex min-w-0 flex-col gap-2 px-4">
        <span className="truncate text-body-s font-medium text-text-primary">{title}</span>
        <span className="truncate text-caption text-text-secondary">{meta}</span>
      </span>
    </button>
  )
}

/** The drawn sheet of paper for a tile with no picture. */
function Sheet({ icon, pdf }: { icon: IconName; pdf?: boolean }) {
  return (
    <span className="shadow-card flex aspect-[3/4] h-4/5 flex-col items-center gap-8 rounded-8 bg-surface-card px-12 pt-12">
      <span className="chip-category flex size-control-40 shrink-0 items-center justify-center rounded-full text-icon-category-on-chip">
        <Icon name={icon} size={20} />
      </span>
      <span className="flex w-full flex-col items-center gap-4">
        <span className="h-4 w-full rounded-full bg-border-card" />
        <span className="h-4 w-3/4 rounded-full bg-border-card" />
        {pdf ? <span className="text-tab-label font-medium leading-14 text-text-secondary">PDF</span> : <span className="h-4 w-1/2 rounded-full bg-border-card" />}
      </span>
    </span>
  )
}
