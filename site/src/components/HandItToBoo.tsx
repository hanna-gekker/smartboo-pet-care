// The hero scene of smartboo.app: the headline, made literal. A vet paper lies on the left; hand it to Boo (drag it,
// tap it, or just wait) and he takes it, reads it, and the real review card from the app appears on the right. Then he
// asks about reminders, as the app does. A written script: nothing here calls the real Boo.
//
// Words are the app's own: the Boo card on Today, "Reading…", the review card, the reminder question (docs/PRODUCT.md).

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { BooCharacter, type BooPose } from '../../../src/components/BooCharacter'

type Phase = 'idle' | 'handing' | 'reading' | 'found' | 'remind' | 'done'

const pose: Record<Phase, BooPose> = { idle: 'wave', handing: 'reading', reading: 'reading', found: 'writing', remind: 'bell', done: 'happy' }
const poses: BooPose[] = ['wave', 'reading', 'writing', 'bell', 'happy']

const says: Record<Phase, string> = {
  idle: 'Snap a vet paper or just tell me — I’ll file it.',
  handing: 'Reading…',
  reading: 'Reading…',
  found: 'New pet — I’ll create a folder.',
  remind: 'Remind you 2 weeks before each one?',
  done: 'All good. Next: Bordetella in 6 months.',
}

const steps: { label: string; phases: Phase[]; go: Phase }[] = [
  { label: 'Snap a vet paper', phases: ['idle', 'handing', 'reading'], go: 'idle' },
  { label: 'Looks right', phases: ['found'], go: 'found' },
  { label: 'Reminders', phases: ['remind', 'done'], go: 'remind' },
]

export function HandItToBoo({ paper, card }: { paper?: ReactNode; card?: ReactNode }) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [dragging, setDragging] = useState(false)
  const [vars, setVars] = useState<CSSProperties>({})
  const stage = useRef<HTMLDivElement>(null)
  const rest = useRef<HTMLDivElement>(null)
  const boo = useRef<HTMLDivElement>(null)
  const found = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLButtonElement>(null)
  const timers = useRef<number[]>([])
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const touched = useRef(false)
  const dropped = useRef(false)

  // Where the paper travels: to Boo's hands, then to the top right corner of the card it became (clear of the title)
  const measure = useCallback(() => {
    const r = rest.current?.getBoundingClientRect()
    const b = boo.current?.getBoundingClientRect()
    const c = found.current?.getBoundingClientRect()
    if (!r || !b || !c) return
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2
    setVars({
      '--to-boo-x': `${b.left + b.width / 2 - cx}px`,
      '--to-boo-y': `${b.top + b.height * 0.56 - cy}px`,
      '--to-card-x': `${c.right - 8 - cx}px`,
      '--to-card-y': `${c.top + 6 - cy}px`,
    } as CSSProperties)
  }, [])

  const stop = () => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
  }
  const later = (ms: number, next: Phase) => timers.current.push(window.setTimeout(() => setPhase(next), ms))

  const play = useCallback(() => {
    stop()
    measure()
    setPhase('handing')
    later(900, 'reading')
    later(3500, 'found')
    later(5900, 'remind')
  }, [measure])

  const jump = (to: Phase) => {
    touched.current = true
    stop()
    measure()
    setPhase(to)
  }

  useEffect(() => {
    measure()
    const el = stage.current
    if (!el) return
    const resize = new ResizeObserver(measure)
    resize.observe(el)
    // Plays once by itself when it comes into view, unless the visitor got there first or asked for less motion
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || calm) return
        seen.disconnect()
        timers.current.push(window.setTimeout(() => !touched.current && play(), 1800))
      },
      { threshold: 0.3 },
    )
    seen.observe(el)
    return () => {
      resize.disconnect()
      seen.disconnect()
      stop()
    }
  }, [measure, play])

  // The paper follows the finger; letting go anywhere hands it to Boo
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (phase !== 'idle') return
    touched.current = true
    stop()
    drag.current = { x: e.clientX, y: e.clientY, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d || !sheet.current) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 6) return
    d.moved = true
    setDragging(true)
    sheet.current.style.setProperty('--px', `${dx}px`)
    sheet.current.style.setProperty('--py', `${dy}px`)
  }
  const up = () => {
    const d = drag.current
    drag.current = null
    if (!d?.moved) return
    dropped.current = true
    setDragging(false)
    // Let the browser take one frame with the transition back on, so the paper glides from where it was dropped
    requestAnimationFrame(() => {
      sheet.current?.style.removeProperty('--px')
      sheet.current?.style.removeProperty('--py')
      play()
    })
  }
  const tap = () => {
    // The click that ends a drag is not a tap
    if (dropped.current) {
      dropped.current = false
      return
    }
    touched.current = true
    if (phase === 'idle') play()
    else jump('idle')
  }

  const step = steps.findIndex((s) => s.phases.includes(phase))

  return (
    <div className="hand" data-phase={phase} ref={stage} style={vars}>
      <div className="hand-stage">
        <div className="hand-rest" ref={rest}>
          <button
            type="button"
            ref={sheet}
            className={`hand-paper ${dragging ? 'is-dragging' : ''}`}
            aria-label={phase === 'idle' ? 'Hand this vet paper to Boo' : 'Start again'}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onClick={tap}
          >
            {paper}
          </button>
          <p className="hand-hint" aria-hidden="true">
            Drag it to Boo
          </p>
        </div>

        <div className="hand-boo" ref={boo}>
          <div className="hand-say" key={phase === 'handing' ? 'reading' : phase} aria-live="polite">
            <span>{says[phase]}</span>
            {phase === 'remind' && (
              <button type="button" className="hand-yes press" onClick={() => jump('done')}>
                Yes
              </button>
            )}
          </div>
          {poses.map((p) => (
            <div key={p} className="hand-pose" data-on={pose[phase] === p}>
              <BooCharacter size={260} pose={p} />
            </div>
          ))}
        </div>

        <div className="hand-slot">
          <div className="hand-skel" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="hand-card" ref={found}>
            {card}
          </div>
        </div>
      </div>

      <div className="hand-steps tab-capsule" role="group" aria-label="What happens to a vet paper">
        {steps.map((s, i) => (
          <button key={s.label} type="button" aria-pressed={i === step} className={`focus-inside ${i === step ? 'tab-on' : ''}`} onClick={() => (s.go === 'idle' ? jump('idle') : jump(s.go))}>
            <b>{i + 1}</b>
            <span>{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
