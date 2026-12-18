// Accounts — sign-in for SmartBoo goes through WorkOS (AuthKit / User Management), decided Dec 18.
// WorkOS keeps the people (their email address) and their sessions, and emails the sign-in code itself.
// This file is the only place that talks to it. The API key is a Cloudflare secret and never reaches the app.
// Reference: https://workos.com/docs/reference/authkit

import { createRemoteJWKSet, jwtVerify } from 'jose'

export type AuthEnv = {
  /** WorkOS → API Keys. Cloudflare secrets; locally in .dev.vars. */
  WORKOS_API_KEY?: string
  WORKOS_CLIENT_ID?: string
  /** Only for scripts/auth-check.mjs: a stand-in for WorkOS on this computer. */
  WORKOS_API_URL?: string
  BOO_LIMITS?: KVNamespace
  DB?: D1Database
}
export type Ready = AuthEnv & { WORKOS_API_KEY: string; WORKOS_CLIENT_ID: string }
export const isReady = (env: AuthEnv): env is Ready => !!env.WORKOS_API_KEY && !!env.WORKOS_CLIENT_ID

export type Person = { id: string; email: string }
export type Tokens = { token: string; refreshToken: string; user: Person }
/** What went wrong, as the app hears it. */
export type Problem = 'code' | 'limit' | 'session' | 'server'
export class AuthError extends Error {
  readonly problem: Problem
  readonly status: number
  constructor(problem: Problem, status: number) {
    super(problem)
    this.problem = problem
    this.status = status
  }
}

const api = (env: Ready) => env.WORKOS_API_URL ?? 'https://api.workos.com'
const MAGIC = 'urn:workos:oauth:grant-type:magic-auth:code'

/** Who is asking, passed on so WorkOS can spot abuse. */
export type Caller = { ip?: string; userAgent?: string }
const callerFields = (c: Caller) => ({ ...(c.ip && { ip_address: c.ip }), ...(c.userAgent && { user_agent: c.userAgent }) })

async function call(env: Ready, path: string, init: { method?: string; body?: unknown; key?: boolean }): Promise<Response> {
  try {
    return await fetch(`${api(env)}${path}`, {
      method: init.method ?? 'POST',
      headers: { ...(init.body !== undefined && { 'Content-Type': 'application/json' }), ...(init.key && { Authorization: `Bearer ${env.WORKOS_API_KEY}` }) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    })
  } catch {
    throw new AuthError('server', 502)
  }
}

/** A refused request, in the app's words. `refused` is what a plain "no" means here (a wrong code, an ended session). */
function problemOf(res: Response, refused: Problem): AuthError {
  // For us, in the server log: which call, and how WorkOS answered. Never the body: it can name a person.
  console.warn('workos', new URL(res.url || 'https://api.workos.com').pathname.replace(/\/users\/.+/, '/users/…'), res.status)
  if (res.status === 429) return new AuthError('limit', 429)
  if (res.status >= 500 || refused === 'server') return new AuthError('server', 502)
  return new AuthError(refused, 401)
}

type WorkosTokens = { access_token?: string; refresh_token?: string; user?: { id?: string; email?: string } }
function tokensOf(json: WorkosTokens | null): Tokens {
  if (!json?.access_token || !json.refresh_token || !json.user?.id || !json.user.email) throw new AuthError('server', 502)
  return { token: json.access_token, refreshToken: json.refresh_token, user: { id: json.user.id, email: json.user.email } }
}

/** Ask WorkOS for a 6-digit code for this address (it works for 10 minutes). The code itself never leaves the server. */
export async function sendCode(env: Ready, email: string, caller: Caller): Promise<void> {
  const res = await call(env, '/user_management/magic_auth', { key: true, body: { email, ...callerFields(caller) } })
  if (!res.ok) throw problemOf(res, 'server')
}

/** The code from the email → a session. A new address becomes a new account. */
export async function signIn(env: Ready, email: string, code: string, caller: Caller): Promise<Tokens> {
  const res = await call(env, '/user_management/authenticate', {
    body: { client_id: env.WORKOS_CLIENT_ID, client_secret: env.WORKOS_API_KEY, grant_type: MAGIC, email, code, ...callerFields(caller) },
  })
  if (!res.ok) throw problemOf(res, 'code')
  return tokensOf((await res.json().catch(() => null)) as WorkosTokens | null)
}

/** The access token is short-lived; the refresh token gets the next one for as long as the session lives. */
export async function refresh(env: Ready, refreshToken: string, caller: Caller): Promise<Tokens> {
  const res = await call(env, '/user_management/authenticate', {
    body: { client_id: env.WORKOS_CLIENT_ID, client_secret: env.WORKOS_API_KEY, grant_type: 'refresh_token', refresh_token: refreshToken, ...callerFields(caller) },
  })
  if (!res.ok) throw problemOf(res, 'session')
  return tokensOf((await res.json().catch(() => null)) as WorkosTokens | null)
}

// One key set per client id, fetched once and kept while this Worker instance lives
const keys = new Map<string, ReturnType<typeof createRemoteJWKSet>>()

export type Session = { userId: string; sessionId: string }

/** Checks the access token the app sent (signature, expiry, that it was made for this app). No call to WorkOS but for its public keys. */
export async function sessionOf(env: Ready, request: Request): Promise<Session> {
  const token = /^Bearer (.+)$/.exec(request.headers.get('Authorization') ?? '')?.[1]
  if (!token) throw new AuthError('session', 401)
  const url = `${api(env)}/sso/jwks/${env.WORKOS_CLIENT_ID}`
  if (!keys.has(url)) keys.set(url, createRemoteJWKSet(new URL(url)))
  try {
    const { payload } = await jwtVerify(token, keys.get(url)!, { issuer: `${api(env)}/user_management/${env.WORKOS_CLIENT_ID}` })
    // AuthKit tokens carry no `aud`; the client id says which app they are for
    if (payload.client_id !== undefined && payload.client_id !== env.WORKOS_CLIENT_ID) throw new Error('client')
    if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string') throw new Error('claims')
    return { userId: payload.sub, sessionId: payload.sid }
  } catch {
    throw new AuthError('session', 401)
  }
}

/** End this session everywhere (its refresh token stops working). */
export async function signOut(env: Ready, session: Session): Promise<void> {
  const res = await call(env, '/user_management/sessions/revoke', { key: true, body: { session_id: session.sessionId } })
  if (!res.ok && res.status !== 404) throw problemOf(res, 'server')
}

/** Delete the account at WorkOS. It cannot be undone. */
export async function deleteAccount(env: Ready, session: Session): Promise<void> {
  const res = await call(env, `/user_management/users/${encodeURIComponent(session.userId)}`, { method: 'DELETE', key: true })
  if (!res.ok && res.status !== 404) throw problemOf(res, 'server')
}
