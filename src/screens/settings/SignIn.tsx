// Settings → Account → Sign in (mock-up approved Dec 17): the email, then the 6-digit code from the email.
// No password. An account is optional, and the screen says so.

import { useState } from 'react'
import { useNavigate } from 'react-router'
import { BooBubble } from '../../components/BooBubble'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Note } from '../../components/Note'
import { TextField } from '../../components/TextField'
import { StackScreen, TextLink } from '../../components/ui'
import { useAccount } from '../../data/useAccount'
import { useUi } from '../../data/useUi'
import { ACCOUNT_ERRORS, AccountError, isEmail } from '../../lib/account'

const say = (e: unknown) => ACCOUNT_ERRORS[e instanceof AccountError ? e.kind : 'failed']

export function SignIn() {
  const navigate = useNavigate()
  const { sendCode, signIn } = useAccount()
  const showToast = useUi((s) => s.showToast)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  /** The address the code went to; set once it is sent. */
  const [sentTo, setSentTo] = useState<string>()
  const [error, setError] = useState<string>()

  const send = async (again = false) => {
    const to = email.trim()
    if (!isEmail(to)) return setError('That doesn’t look like an email address.')
    setError(undefined)
    try {
      await sendCode(to)
      setSentTo(to)
      setCode('')
      if (again) showToast('New code sent')
    } catch (e) {
      setError(say(e))
    }
  }
  const enter = async () => {
    if (!sentTo) return
    if (!/^\d{6}$/.test(code)) return setError(ACCOUNT_ERRORS.code)
    setError(undefined)
    try {
      await signIn(sentTo, code)
      showToast('Signed in')
      navigate('/settings/account', { replace: true })
    } catch (e) {
      setError(say(e))
    }
  }

  if (sentTo)
    return (
      <StackScreen
        title="Check your email"
        withTabBar={false}
        onBack={() => {
          setSentTo(undefined)
          setError(undefined)
        }}
      >
        <form
          noValidate
          // Return on the keyboard presses the button below, which does the work (and shows it is busy)
          onSubmit={(e) => e.preventDefault()}
          className="mt-16 flex flex-col gap-16"
        >
          <p className="text-body text-text-primary">
            We sent a 6-digit code to <span className="font-medium break-words">{sentTo}</span>.
          </p>
          <Card className="flex flex-col gap-12">
            <TextField
              label="Code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus
              value={code}
              error={error}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, ''))
                setError(undefined)
              }}
            />
            <Button full type="submit" onClick={enter}>
              Continue
            </Button>
          </Card>
          <div className="flex justify-center">
            <TextLink onClick={() => void send(true)}>Send a new code</TextLink>
          </div>
        </form>
      </StackScreen>
    )

  return (
    <StackScreen title="Sign in" withTabBar={false}>
      <form
        noValidate
        onSubmit={(e) => e.preventDefault()}
        className="mt-16 flex flex-col gap-16"
      >
        <BooBubble>Sign in, and I’ll keep a copy of your records safe.</BooBubble>
        <Card className="flex flex-col gap-12">
          <TextField
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            placeholder="you@example.com"
            value={email}
            error={error}
            onChange={(e) => {
              setEmail(e.target.value)
              setError(undefined)
            }}
          />
          <Button full type="submit" onClick={() => send()}>
            Email me a code
          </Button>
        </Card>
        <Note icon="check">SmartBoo works without an account too.</Note>
      </form>
    </StackScreen>
  )
}
