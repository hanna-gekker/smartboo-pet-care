// The account's side of the app: calls the server function /api/auth (functions/api/auth, WorkOS behind it).
// Sign-in is a 6-digit code sent to the email; there are no passwords. An account is optional.
// The session is kept by the store (data/store, smartboo/session.json); screens use data/useAccount.

import { Capacitor } from '@capacitor/core'
import type { StoredSession } from '../data/store'

/** The web version calls its own origin; the iPhone app calls the web version's function. */
const AUTH_URL = Capacitor.isNativePlatform() ? 'https://smartboo-pet-care.pages.dev/api/auth' : '/api/auth'

/** Why it didn't work: a wrong or old code, too many tries, the session is over, no network, or the server. */
export type AccountProblem = 'code' | 'limit' | 'session' | 'offline' | 'failed'
export class AccountError extends Error {
  readonly kind: AccountProblem
  constructor(kind: AccountProblem) {
    super(kind)
    this.kind = kind
  }
}

/** What to tell the person (drafts, to be approved). */
export const ACCOUNT_ERRORS: Record<AccountProblem, string> = {
  code: 'That code didn’t work. Check it, or send a new one.',
  limit: 'Too many tries. Wait a few minutes, then try again.',
  session: 'Please sign in again.',
  offline: 'You’re offline. Try again when you’re back online.',
  failed: 'Something went wrong on my side. Try again in a minute?',
}

export const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text.trim())

async function call<T>(path: string, init: { method?: 'GET' | 'POST'; body?: object; token?: string } = {}): Promise<T> {
  if (!navigator.onLine) throw new AccountError('offline')
  let res: Response
  try {
    res = await fetch(`${AUTH_URL}/${path}`, {
      method: init.method ?? 'POST',
      headers: { ...(init.body && { 'Content-Type': 'application/json' }), ...(init.token && { Authorization: `Bearer ${init.token}` }) },
      body: init.body && JSON.stringify(init.body),
    })
  } catch {
    throw new AccountError(navigator.onLine ? 'failed' : 'offline')
  }
  if (res.ok) return res.json() as Promise<T>
  const error = ((await res.json().catch(() => null)) as { error?: string } | null)?.error
  throw new AccountError(error === 'code' || error === 'limit' || error === 'session' ? error : 'failed')
}

/** Ask for a code to be emailed. */
export const requestCode = (email: string) => call<{ ok: true }>('code', { body: { email: email.trim() } })

/** The code from the email → a session. */
export const signInWithCode = (email: string, code: string) => call<StoredSession>('sign-in', { body: { email: email.trim(), code } })

export const refreshSession = (refreshToken: string) => call<StoredSession>('refresh', { body: { refreshToken } })

export const signOutSession = (token: string) => call<{ ok: true }>('sign-out', { token, body: {} })

export const deleteAccount = (token: string) => call<{ ok: true }>('delete', { token, body: {} })
