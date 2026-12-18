// Who is signed in (docs/ARCHITECTURE.md, Accounts). The account is optional: without one, `user` is undefined and
// the app works as before. The session itself is kept by the store; the server calls are in lib/account.

import { create } from 'zustand'
import { AccountError, deleteAccount, refreshSession, requestCode, signInWithCode, signOutSession } from '../lib/account'
import { clearSession, loadSession, saveSession, type StoredSession } from './store'

type AccountState = {
  loaded: boolean
  user?: { id: string; email: string }
  /** Reads the session kept on this phone (once, when the app starts). */
  init: () => Promise<void>
  sendCode: (email: string) => Promise<void>
  signIn: (email: string, code: string) => Promise<void>
  /** Ends the session here and on the server. The records on this phone stay. */
  signOut: () => Promise<void>
  /** Deletes the account for good. The records on this phone stay. */
  remove: () => Promise<void>
}

let session: StoredSession | null = null

/** Runs a call with the access token; when it has run out (it lives a few minutes), gets a new one and tries once more. */
async function withToken<T>(run: (token: string) => Promise<T>): Promise<T> {
  if (!session) throw new AccountError('session')
  try {
    return await run(session.token)
  } catch (e) {
    if (!(e instanceof AccountError) || e.kind !== 'session') throw e
    session = await refreshSession(session.refreshToken)
    await saveSession(session)
    return run(session.token)
  }
}

export const useAccount = create<AccountState>((set) => {
  const forget = async () => {
    session = null
    await clearSession()
    set({ user: undefined })
  }
  return {
    loaded: false,
    init: async () => {
      session = await loadSession()
      set({ loaded: true, user: session?.user })
    },
    sendCode: async (email) => {
      await requestCode(email)
    },
    signIn: async (email, code) => {
      session = await signInWithCode(email, code)
      await saveSession(session)
      set({ user: session.user })
    },
    signOut: async () => {
      try {
        await withToken(signOutSession)
      } catch (e) {
        // A session that is already over is signed out; anything else (offline, the server) is told to the person
        if (!(e instanceof AccountError) || e.kind !== 'session') throw e
      }
      await forget()
    },
    remove: async () => {
      await withToken(deleteAccount)
      await forget()
    },
  }
})
