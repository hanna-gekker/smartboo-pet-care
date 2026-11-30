// Tab bar — Figma "Tab bar" + "Tab item" (Patterns).
// A solid capsule (surface/card, border/card hairline, soft shadow) with Today · Papers · Pets, and Boo to its right
// (Nov 30, 2026: Papers took Schedule's place; Schedule opens from Today).
// Capsule 62 high with 4 inside, tabs 54 high; the bar is 348 wide on a 390 phone (21 on each side).
// The selected tab is a soft pill with the filled icon (light: accent/primary-subtle + accent/on-subtle; dark:
// accent/primary-soft + text/primary; CSS .tab-on), marked for VoiceOver with aria-current="page".
// A coral dot on Today when something is overdue. Boo carries a small accent "+" badge: this is where things are added. Content scrolls under the bar; no fade behind it.

import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { BooCharacter } from './BooCharacter'
import { Icon, type IconName } from './Icon'

export type Tab = 'today' | 'papers' | 'pets'

const tabs: { key: Tab; to: string; label: string; icon: IconName; iconOn: IconName }[] = [
  { key: 'today', to: '/', label: 'Today', icon: 'sun', iconOn: 'sun-fill' },
  // No filled paper icon yet: the selected tab is marked by its pill
  { key: 'papers', to: '/papers', label: 'Papers', icon: 'file-text', iconOn: 'file-text' },
  { key: 'pets', to: '/pets', label: 'Pets', icon: 'paw', iconOn: 'paw-fill' },
]

type TabBarProps = {
  /** Which tab is open. None on screens like Settings. */
  active?: Tab
  /** Something is overdue: a dot on Today (Schedule opens from there). */
  overdue?: boolean
  /** What the Boo button does. */
  onBoo: () => void
  /** Changes each time something was just saved: Boo hops and looks happy for a moment. */
  cheer?: number
  /** Pinned to the bottom of the screen (the app). Off on /components, where it sits in the page. */
  docked?: boolean
  /** /components only: show this state on the first tab that isn't open. */
  'data-state'?: 'pressed' | 'focus'
}

export function TabBar({ active, overdue = false, onBoo, cheer, docked = true, 'data-state': state }: TabBarProps) {
  // Happy for a moment after each new `cheer`, then back to idle
  const [happy, setHappy] = useState<number>()
  useEffect(() => {
    if (cheer === undefined) return
    const on = setTimeout(() => setHappy(cheer), 0)
    const off = setTimeout(() => setHappy(undefined), 1600)
    return () => {
      clearTimeout(on)
      clearTimeout(off)
    }
  }, [cheer])
  const target = tabs.find((t) => t.key !== active)?.key
  const bar = (
    <div className="pointer-events-auto flex w-full max-w-420 items-center gap-8">
      <nav aria-label="Main" className="tab-capsule flex h-[62px] flex-1 items-center rounded-full p-4">
        {tabs.map((t) => {
          const on = t.key === active
          const dot = overdue && t.key === 'today'
          return (
            <Link
              key={t.key}
              to={t.to}
              aria-current={on ? 'page' : undefined}
              data-state={t.key === target ? state : undefined}
              aria-label={dot ? `${t.label}, overdue` : undefined}
              className={`press focus-inside relative flex h-[54px] flex-1 flex-col items-center justify-center gap-2 rounded-full text-tab-label font-medium ${
                on ? 'tab-on' : 'text-text-secondary active:bg-surface-subtle data-[state=pressed]:bg-surface-subtle'
              }`}
            >
              <Icon name={on ? t.iconOn : t.icon} size={20} />
              {t.label}
              {/* Due dot: 8px, on the icon's top-right corner, with a 2px ring outside: the pill's colour on the selected tab
                  (.tab-dot), else nav/dot-ring */}
              {dot && (
                <span
                  aria-hidden="true"
                  className={`tab-dot absolute top-8 left-[calc(50%+3px)] size-8 rounded-full bg-status-waiting-dot ring-2 ${on ? '' : 'ring-nav-dot-ring'}`}
                />
              )}
            </Link>
          )
        })}
      </nav>
      {/* Boo: just the mini flower at the bar's height, breathing instead of a glow */}
      <button type="button" aria-label="Open Boo" onClick={onBoo} className="press relative flex size-[62px] shrink-0 items-center justify-center rounded-full">
        {/* The key restarts the hop on every new save */}
        <span key={happy ?? 'idle'} className={happy !== undefined ? 'boo-hop block' : 'block'}>
          <BooCharacter look="mini" size={62} pose={happy !== undefined ? 'happy' : undefined} />
        </span>
        {/* A small plus says this is where things are added (like the camera badge on a pet's photo) */}
        <span aria-hidden="true" className="absolute -right-2 -bottom-2 flex size-[22px] items-center justify-center rounded-full bg-accent-primary text-text-on-accent ring-2 ring-surface-canvas">
          <Icon name="plus" size={14} />
        </span>
      </button>
    </div>
  )

  if (!docked) return bar
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-[21px] pb-safe-16">
      {/* Bottom scroll edge: content that scrolls below the capsule blurs and fades into the background */}
      <span aria-hidden="true" className="tab-bar-edge" />
      {bar}
    </div>
  )
}
