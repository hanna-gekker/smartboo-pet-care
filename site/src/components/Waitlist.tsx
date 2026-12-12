// The waitlist form at the end of the page. Sends the email to the site's own function (/api/waitlist),
// which keeps the address and nothing else. Boo listens while you type and is happy when you are on the list.

import { useState, type FormEvent } from 'react'
import { BooCharacter, type BooPose } from '../../../src/components/BooCharacter'

type State = 'idle' | 'typing' | 'sending' | 'done' | 'bad' | 'failed'
const poses: BooPose[] = ['wave', 'listening', 'writing', 'happy', 'oops']
const pose: Record<State, BooPose> = { idle: 'wave', typing: 'listening', sending: 'writing', done: 'happy', bad: 'listening', failed: 'oops' }

export function Waitlist() {
  const [email, setEmail] = useState('')
  const [trap, setTrap] = useState('')
  const [state, setState] = useState<State>('idle')

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (state === 'sending') return
    const value = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      setState('bad')
      return
    }
    setState('sending')
    try {
      const reply = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: value, website: trap }),
      })
      if (reply.status === 400) setState('bad')
      else setState(reply.ok ? 'done' : 'failed')
    } catch {
      setState('failed')
    }
  }

  return (
    <>
      <div className="join-boo" aria-hidden="true">
        {poses.map((p) => (
          <div key={p} data-on={p === pose[state]}>
            <BooCharacter size={164} pose={p} />
          </div>
        ))}
      </div>
      <h2 className="h2">
        Just hand it to <em>Boo.</em>
      </h2>
      <p className="lede">SmartBoo is in testing on iPhone. Leave your email and we’ll tell you when it’s ready.</p>

      {state === 'done' ? (
        <div className="join-done" role="status">
          <b>You’re on the list.</b>
          <p>We’ll email you when SmartBoo is ready.</p>
        </div>
      ) : (
        <form className="join-form" onSubmit={send} noValidate>
          <div className="join-row" data-bad={state === 'bad'}>
            <label className="sr-only" htmlFor="join-email">
              Email
            </label>
            <input
              id="join-email"
              className="join-input"
              type="email"
              name="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              aria-invalid={state === 'bad'}
              aria-describedby="join-msg"
              onChange={(e) => {
                setEmail(e.target.value)
                setState(e.target.value ? 'typing' : 'idle')
              }}
            />
            <button type="submit" className="join-btn press" aria-busy={state === 'sending'}>
              {state === 'sending' ? 'Adding you…' : 'Join the waitlist'}
            </button>
          </div>
          {/* A field people never see; a bot that fills it in is not added */}
          <div className="join-trap" aria-hidden="true">
            <label>
              Website
              <input type="text" name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
            </label>
          </div>
          <p id="join-msg" className="join-msg" data-kind={state === 'bad' || state === 'failed' ? 'error' : 'hint'} role={state === 'bad' || state === 'failed' ? 'alert' : undefined}>
            {state === 'bad' && 'That doesn’t look like an email. Check it?'}
            {state === 'failed' && 'Something went wrong on my side. Try again in a minute?'}
            {state !== 'bad' && state !== 'failed' && 'One email when it’s ready. Nothing else.'}
          </p>
        </form>
      )}
    </>
  )
}
