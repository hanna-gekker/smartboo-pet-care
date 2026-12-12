// List row — Figma "List row" + "Summary row" (Patterns): a row inside a list card.
// Leading: an icon in a soft circle, a pet photo, a round photo, or nothing.
// Text: title with an optional subtitle; or, like Summary row, a small label above the title.
// Trailing: a chevron (opens something), an action pill like "Call", or a value on the right.
// The whole row is the tap target: a link (href, e.g. tel:) or a button (onClick). Rows have no fill and no dividers.
// The leading icon is a category chip (a meaning icon): a diagonal icon/category-chip-* gradient with a white icon
// (iconTone="accent"), or a soft pale circle with an accent outline icon for action rows like Settings ("soft").

import type { ReactNode } from 'react'
import type { Pet, PetColor } from '../data/types'
import { RadioMark } from './Checkbox'
import { Icon, type IconName } from './Icon'
import { PetAvatar } from './PetAvatar'
import type { ShowState } from './showState'

type ListRowProps = {
  title: ReactNode
  /** A long title wraps onto as many lines as it needs instead of being cut off (Meds now with two medicines). */
  wrap?: boolean
  subtitle?: ReactNode
  /** Small grey text above the title (Figma Summary row "Label"). */
  label?: string
  /** Text at the right end (Figma "Value"), e.g. a date or "—". */
  value?: ReactNode
  /** One more grey line under the title and the value, across the whole width (it is never squeezed by the value):
   *  the last thing filed for a pet. */
  note?: ReactNode
  /** Leading icon in a circle. */
  icon?: IconName
  /** accent: the filled category chip (default); soft: accent-primary-subtle with an accent-on-subtle icon (Figma 18 Settings). */
  iconTone?: 'accent' | 'soft'
  /** Leading pet photo (48). */
  pet?: Pet
  /** The pet's colour for its avatar placeholder. */
  petColor?: PetColor
  /** Leading round photo (40), e.g. the owner in Settings. Shown in place of the icon. */
  photo?: string
  /** Leading emoji, e.g. for the share sets. */
  emoji?: string
  /** Trailing: chevron, or an action pill (Summary row Trailing=Action). Never both.
   *  A pill with its own `href` on a row with `onClick` is a second tap target: the row opens, the pill calls. */
  trailing?: 'chevron' | { label: string; icon?: IconName; href?: string }
  href?: string
  onClick?: () => void
  /** A choice in a list (Share → Who is it for?): the row is a radio, tinted accent/primary-subtle with a Radio mark
   *  (a circle with a white dot) when chosen, an empty circle when not. */
  selected?: boolean
  'data-state'?: ShowState
}

export function ListRow({ title, wrap, subtitle, label, value, note, icon, iconTone = 'accent', pet, petColor, photo, emoji, trailing, href, onClick, selected, 'data-state': state }: ListRowProps) {
  const pill = trailing && trailing !== 'chevron' ? trailing : undefined
  // The row opens and the pill has its own link: two tap targets side by side
  const split = !!(pill?.href && onClick)
  const pillCls = 'flex h-control-32 shrink-0 items-center gap-4 rounded-full bg-accent-primary-subtle px-12 text-body font-medium text-accent-on-subtle'
  const pillBody = pill && (
    <span className={pillCls}>
      {pill.icon && <Icon name={pill.icon} size={16} />}
      {pill.label}
    </span>
  )
  const text = (
    <span className="flex min-w-0 flex-1 flex-col gap-2 text-left">
      {label && <span className="text-caption text-text-secondary">{label}</span>}
      <span className={`${wrap ? 'break-words' : 'truncate'} text-body font-medium text-text-primary`}>{title}</span>
      {subtitle && <span className={`${label ? 'text-caption' : 'text-body-s'} text-text-secondary`}>{subtitle}</span>}
    </span>
  )
  const valueEl = value !== undefined && <span className="min-w-0 max-w-3/5 truncate text-right text-body-s text-text-secondary">{value}</span>
  const content = (
    <>
      {photo && <img src={photo} alt="" className="size-control-40 shrink-0 rounded-full object-cover" draggable={false} />}
      {icon && !photo && (
        <span
          className={`flex size-control-40 shrink-0 items-center justify-center rounded-full ${
            iconTone === 'soft' ? `${selected ? 'bg-surface-card' : 'bg-accent-primary-subtle'} text-accent-on-subtle` : 'chip-category text-icon-category-on-chip'
          }`}
        >
          <Icon name={icon} size={20} />
        </span>
      )}
      {pet && <PetAvatar pet={pet} size="md" color={petColor} />}
      {emoji && (
        <span className="flex size-control-40 shrink-0 items-center justify-center text-title" aria-hidden="true">
          {emoji}
        </span>
      )}
      {note ? (
        // Title and value share a line; the note runs under both
        <span className="flex min-w-0 flex-1 flex-col gap-2 text-left">
          <span className="flex items-center gap-16">
            {text}
            {valueEl}
          </span>
          <span className="truncate text-body-s text-text-secondary">{note}</span>
        </span>
      ) : (
        <>
          {text}
          {valueEl}
        </>
      )}
      {selected !== undefined && <RadioMark checked={selected} />}
      {trailing === 'chevron' && <Icon name="chevron-right" size={20} className="shrink-0 text-text-secondary" />}
      {pill && !split && pillBody}
    </>
  )
  // Rows sit inside cards that clip their corners, so the focus outline is drawn inside the row
  const cls = 'flex w-full min-h-control-56 items-center gap-16 px-24 py-16 focus-inset'
  if (split)
    return (
      <div data-state={state} className="flex w-full items-stretch">
        <button type="button" onClick={onClick} className="press focus-inset flex min-h-control-56 min-w-0 flex-1 items-center gap-16 py-16 pr-8 pl-24 active:bg-surface-subtle">
          {content}
        </button>
        <a href={pill!.href} aria-label={`${pill!.label} ${typeof title === 'string' ? title : ''}`.trim()} className="press focus-inset flex min-h-control-44 shrink-0 items-center pr-24 pl-8">
          {pillBody}
        </a>
      </div>
    )
  if (href)
    return (
      <a href={href} data-state={state} className={`press ${cls} active:bg-surface-subtle data-[state=pressed]:bg-surface-subtle`}>
        {content}
      </a>
    )
  if (onClick)
    return (
      <button
        type="button"
        onClick={onClick}
        role={selected !== undefined ? 'radio' : undefined}
        aria-checked={selected}
        data-state={state}
        className={`press ${cls} ${selected ? 'bg-accent-primary-subtle' : 'active:bg-surface-subtle data-[state=pressed]:bg-surface-subtle'}`}
      >
        {content}
      </button>
    )
  return <div className={cls}>{content}</div>
}
