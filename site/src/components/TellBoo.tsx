// "Tell Boo": pick a phrase and watch what Boo does with it. A written script with the sample pets, not the real Boo:
// each phrase shows one of Boo's rules from docs/PRODUCT.md — saved right away with Undo, a review card,
// a reminder, an answer from the records, and "which pet?" when it is unclear.

import { useEffect, useRef, useState } from 'react'
import { BooCharacter, type BooPose } from '../../../src/components/BooCharacter'
import { Icon, type IconName } from '../../../src/components/Icon'

type Kind = 'weight' | 'symptom' | 'reminder' | 'question' | 'which'
type Step = 'typing' | 'ask' | 'saved'

const phrases: { kind: Kind; icon: IconName; text: string }[] = [
  { kind: 'weight', icon: 'weight', text: 'Cleo weighs 950 grams' },
  { kind: 'symptom', icon: 'thermometer', text: 'Rocky threw up' },
  { kind: 'reminder', icon: 'bell', text: 'Remind me to book Rocky’s grooming on Friday at 3' },
  { kind: 'question', icon: 'search', text: 'When is Rocky’s rabies due?' },
  { kind: 'which', icon: 'pill', text: 'Gave the flea drops' },
]

/** The coming Friday, the way the app writes a date. */
function friday() {
  const day = new Date()
  day.setDate(day.getDate() + ((5 - day.getDay() + 7) % 7 || 7))
  return day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

const poses: BooPose[] = ['listening', 'writing', 'happy', 'idle']

export function TellBoo() {
  const [pick, setPick] = useState(0)
  const [typed, setTyped] = useState(0)
  const [step, setStep] = useState<Step>('typing')
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [played, setPlayed] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const phrase = phrases[pick]

  // Starts by itself when it comes into view
  useEffect(() => {
    const el = box.current
    if (!el) return
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        seen.disconnect()
        setPlayed(true)
      },
      { threshold: 0.4 },
    )
    seen.observe(el)
    return () => seen.disconnect()
  }, [])

  // The phrase types itself into the field, then Boo answers
  useEffect(() => {
    if (!played || step !== 'typing') return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (calm) {
      setTyped(phrase.text.length)
      setStep(phrase.kind === 'weight' || phrase.kind === 'question' ? 'saved' : 'ask')
      return
    }
    if (typed < phrase.text.length) {
      const t = window.setTimeout(() => setTyped((n) => n + 1), 28)
      return () => window.clearTimeout(t)
    }
    const t = window.setTimeout(() => setStep(phrase.kind === 'weight' || phrase.kind === 'question' ? 'saved' : 'ask'), 500)
    return () => window.clearTimeout(t)
  }, [played, step, typed, phrase])

  const choose = (i: number) => {
    setPick(i)
    setTyped(0)
    setAnswers({})
    setStep('typing')
    setPlayed(true)
    // On a phone the phrases sit under the demo: bring it back into view
    const top = box.current?.getBoundingClientRect().top ?? 0
    if (top < 72) window.scrollBy({ top: top - 88, behavior: 'smooth' })
  }
  const answer = (group: string, value: string) => setAnswers((a) => ({ ...a, [group]: value }))

  const pose: BooPose = step === 'typing' ? 'listening' : step === 'ask' ? 'writing' : phrase.kind === 'question' ? 'idle' : 'happy'

  let says = 'Tell me what happened. I’ll file it.'
  if (step === 'ask') {
    if (phrase.kind === 'symptom') says = 'Once? Is he eating?'
    if (phrase.kind === 'reminder') says = 'A reminder for Rocky. Looks right?'
    if (phrase.kind === 'which') says = 'Which pet?'
  }
  if (step === 'saved') {
    if (phrase.kind === 'weight') says = 'Got it — Cleo, 950 g. That’s 30 g less than last week.'
    if (phrase.kind === 'symptom') says = 'Saved to Rocky’s history.'
    if (phrase.kind === 'reminder') says = 'Book grooming added to Rocky’s schedule.'
    if (phrase.kind === 'question') says = 'Rocky’s rabies is due Mar 12.'
    if (phrase.kind === 'which') says = `Flea drops — done${answers.pet === 'Both' ? ' for Milo and Cleo' : ` for ${answers.pet}`}.`
  }

  const chips = (group: string, options: string[]) => (
    <div className="tell-chips" role="group">
      {options.map((o) => (
        <button key={o} type="button" className="tell-chip press" aria-pressed={answers[group] === o} onClick={() => answer(group, o)}>
          {o}
        </button>
      ))}
    </div>
  )

  return (
    <div className="tell-grid">
      <div className="tell-head">
        <p className="eyebrow">Talk, type or snap</p>
        <h2 className="h2">
          Say it the way you’d <em>say it.</em>
        </h2>
        <p className="lede">No forms to fill in. Tell Boo what happened in your own words and it files it in the right pet’s folder.</p>
      </div>

      <div className="tell-pick">
          <p className="tell-pick-label">Try one:</p>
          {phrases.map((p, i) => (
            <button key={p.kind} type="button" className="tell-phrase" aria-pressed={i === pick} onClick={() => choose(i)}>
              <i>
                <Icon name={p.icon} size={20} />
              </i>
              “{p.text}”
            </button>
          ))}
      </div>

      <div className="tell-demo" ref={box}>
        <div className="tell" aria-live="polite">
          <div className="tell-top">
            <div className="tell-boo" aria-hidden="true">
              {poses.map((p) => (
                <div key={p} data-on={p === pose}>
                  <BooCharacter size={92} pose={p} />
                </div>
              ))}
            </div>
            <p className="tell-says" key={`${pick}-${step}-${answers.pet ?? ''}`}>
              {says}
            </p>
          </div>

          <div className="tell-field">
            <p data-empty={typed === 0}>
              {typed === 0 ? 'Tell Boo anything…' : phrase.text.slice(0, typed)}
              {step === 'typing' && played && <span className="tell-caret" />}
            </p>
            <span className="tell-mic" aria-hidden="true">
              <Icon name="mic" size={22} />
            </span>
          </div>

          <div className="tell-out">
            {phrase.kind === 'weight' && step === 'saved' && (
              <>
                <div className="tell-card">
                  <span className="tell-kind">Saved right away</span>
                  <h4>Cleo weighs 950 g</h4>
                  <p>Today · 30 g less than last week</p>
                </div>
                <span className="tell-toast">
                  Saved <u>Undo</u>
                </span>
              </>
            )}

            {phrase.kind === 'symptom' && step !== 'typing' && (
              <div className="tell-card">
                <span className="tell-kind">{step === 'saved' ? 'In Rocky’s history' : 'You check it first'}</span>
                <h4>Rocky threw up</h4>
                <p>Today</p>
                {step === 'ask' ? (
                  <>
                    {chips('times', ['Once', 'More than once'])}
                    {chips('eating', ['Eating fine', 'Not eating'])}
                    <button type="button" className="tell-go press" disabled={!answers.times || !answers.eating} onClick={() => setStep('saved')}>
                      Looks right
                    </button>
                  </>
                ) : (
                  <p className="tell-source">
                    <Icon name="check" size={18} />
                    {answers.times} · {answers.eating}
                  </p>
                )}
              </div>
            )}

            {phrase.kind === 'reminder' && step !== 'typing' && (
              <div className="tell-card">
                <span className="tell-kind">Reminder</span>
                <h4>Book grooming</h4>
                <p>Rocky</p>
                <dl className="tell-rows">
                  <div>
                    <dt>Date</dt>
                    <dd>{friday()}</dd>
                  </div>
                  <div>
                    <dt>Time</dt>
                    <dd>3:00 PM</dd>
                  </div>
                </dl>
                {step === 'ask' ? (
                  <button type="button" className="tell-go press" onClick={() => setStep('saved')}>
                    Looks right
                  </button>
                ) : (
                  <p className="tell-source">
                    <Icon name="check" size={18} />
                    In Rocky’s schedule
                  </p>
                )}
              </div>
            )}

            {phrase.kind === 'question' && step === 'saved' && (
              <div className="tell-card">
                <span className="tell-kind">Answered from the records · nothing saved</span>
                <h4>Rabies · due Mar 12</h4>
                <p>Rocky · given Mar 12 last year</p>
                <p className="tell-source">
                  <Icon name="file-text" size={18} />
                  From: Vaccine certificate
                </p>
              </div>
            )}

            {phrase.kind === 'which' && step !== 'typing' && (
              <div className="tell-card">
                <span className="tell-kind">{step === 'saved' ? 'Checked off' : 'Boo never guesses which pet'}</span>
                <h4>Flea drops</h4>
                <p>{step === 'saved' ? `${answers.pet === 'Both' ? 'Milo and Cleo' : answers.pet} · today` : 'Milo and Cleo both have them due'}</p>
                {step === 'ask' && (
                  <div className="tell-chips" role="group">
                    {['Milo', 'Cleo', 'Both'].map((o) => (
                      <button
                        key={o}
                        type="button"
                        className="tell-chip press"
                        onClick={() => {
                          answer('pet', o)
                          setStep('saved')
                        }}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <p className="note" style={{ marginTop: 14, textAlign: 'center' }}>
          A sample with made-up pets. The real Boo reads your own words.
        </p>
      </div>
    </div>
  )
}
