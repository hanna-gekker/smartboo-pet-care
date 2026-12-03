// Day strip — Figma "Care sheet 2.0 · Day strip" (COMPONENTS §50): under a routine card when the care sheet has
// dates. A column per day: the weekday over a box on the days it is due, a dash on the others. A preview of the
// paper, not tappable: the sitter ticks on paper. More than seven days swipe sideways.

export type StripDay = { /** "Fri" */ label: string; /** "Friday, Dec 5" for VoiceOver */ name: string; on: boolean }

export function DayStrip({ days }: { days: StripDay[] }) {
  const due = days.filter((d) => d.on).map((d) => d.name)
  return (
    <div
      className={`-mx-16 flex overflow-x-auto px-16 ${days.length > 7 ? '' : 'justify-between'}`}
      role="img"
      aria-label={due.length ? `A box to tick on ${due.join(', ')}` : 'Nothing to tick on these days'}
    >
      {days.map((d, i) => (
        <span key={i} aria-hidden="true" className="flex w-[44px] shrink-0 flex-col items-center gap-4">
          <span className="text-caption text-text-secondary">{d.label}</span>
          <span className="flex size-icon-24 items-center justify-center">
            {d.on ? <span className="size-icon-24 rounded-8 bg-surface-card ring-[1.5px] ring-inset ring-border-control" /> : <span className="h-2 w-8 rounded-full bg-text-tertiary" />}
          </span>
        </span>
      ))}
    </div>
  )
}
