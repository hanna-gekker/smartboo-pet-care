// /api/auth/* — sign-in for SmartBoo accounts (Cloudflare Pages Function). WorkOS does the work: server/auth/workos.ts.
//
//   POST /api/auth/code      { email }                  → { ok: true }   WorkOS emails a 6-digit code
//   POST /api/auth/sign-in   { email, code }            → { token, refreshToken, user: { id, email } }
//   POST /api/auth/refresh   { refreshToken }           → the same, with a fresh token
//   GET  /api/auth/session   Authorization: Bearer …    → { userId }
//   POST /api/auth/sign-out  Authorization: Bearer …    → { ok: true }
//   POST /api/auth/delete    Authorization: Bearer …    → { ok: true }   the account is gone
// Errors: { error: "code" | "limit" | "session" | "server" | "bad-request" | "origin" | "not-configured" }.
//
// Nothing about people is kept here: WorkOS holds the email address and the sessions. No passwords anywhere.

import { z } from 'zod'
import { AuthError, deleteAccount, isReady, refresh, sendCode, sessionOf, signIn, signOut, type AuthEnv, type Caller } from '../../../server/auth/workos.ts'

// The web version, its previews, the iPhone app (Capacitor) and local development
const ALLOWED_ORIGIN = /^(https:\/\/([a-z0-9-]+\.)?smartboo-pet-care\.pages\.dev|capacitor:\/\/localhost|http:\/\/localhost(:\d+)?)$/
// Asking for a code costs an email: a few per address of the asker. WorkOS also allows 3 a minute per email.
const CODES_PER_10_MIN = 5

const Email = z.string().trim().toLowerCase().pipe(z.email().max(254))
const CodeBody = z.object({ email: Email })
const SignInBody = z.object({ email: Email, code: z.string().regex(/^\d{6}$/) })
const RefreshBody = z.object({ refreshToken: z.string().min(1).max(4096) })

const cors = (origin: string | null): Record<string, string> =>
  origin && ALLOWED_ORIGIN.test(origin)
    ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '86400', Vary: 'Origin' }
    : {}

/** Counts code requests per caller in 10-minute windows (KV, kept 20 minutes). Without KV (local runs) nothing is counted. */
async function mayAskForCode(kv: KVNamespace | undefined, ip: string): Promise<boolean> {
  if (!kv) return true
  const key = `auth:code:${ip}:${Math.floor(Date.now() / 600_000)}`
  const n = Number((await kv.get(key)) ?? 0)
  if (n >= CODES_PER_10_MIN) return false
  await kv.put(key, String(n + 1), { expirationTtl: 1200 })
  return true
}

export const onRequest: PagesFunction<AuthEnv> = async ({ request, env, params }) => {
  const origin = request.headers.get('Origin')
  const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...cors(origin) } })
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) })
  // Only our own pages and app (a browser on another site can't call this)
  if (origin && !ALLOWED_ORIGIN.test(origin)) return reply({ error: 'origin' }, 403)
  if (!isReady(env)) return reply({ error: 'not-configured' }, 503)

  const path = [params.path].flat().join('/')
  const route = `${request.method} ${path}`
  // With the stand-in for WorkOS (scripts/auth-check.mjs, local only) the script says who is calling, to try the limit
  const ip = (env.WORKOS_API_URL && request.headers.get('X-Check-Caller')) || request.headers.get('cf-connecting-ip') || undefined
  const caller: Caller = { ip, userAgent: request.headers.get('User-Agent') ?? undefined }
  const body = async <T extends z.ZodType>(shape: T): Promise<z.infer<T> | null> => {
    const parsed = shape.safeParse(await request.json().catch(() => null))
    return parsed.success ? parsed.data : null
  }

  try {
    switch (route) {
      case 'POST code': {
        const b = await body(CodeBody)
        if (!b) return reply({ error: 'bad-request' }, 400)
        if (!(await mayAskForCode(env.BOO_LIMITS, caller.ip ?? 'unknown'))) return reply({ error: 'limit' }, 429)
        await sendCode(env, b.email, caller)
        return reply({ ok: true })
      }
      case 'POST sign-in': {
        const b = await body(SignInBody)
        if (!b) return reply({ error: 'bad-request' }, 400)
        return reply(await signIn(env, b.email, b.code, caller))
      }
      case 'POST refresh': {
        const b = await body(RefreshBody)
        if (!b) return reply({ error: 'bad-request' }, 400)
        return reply(await refresh(env, b.refreshToken, caller))
      }
      case 'GET session':
        return reply({ userId: (await sessionOf(env, request)).userId })
      case 'POST sign-out':
        await signOut(env, await sessionOf(env, request))
        return reply({ ok: true })
      case 'POST delete':
        await deleteAccount(env, await sessionOf(env, request))
        return reply({ ok: true })
      default:
        return reply({ error: 'bad-request' }, 404)
    }
  } catch (e) {
    if (e instanceof AuthError) return reply({ error: e.problem }, e.status)
    console.error('auth', e instanceof Error ? e.name : 'error')
    return reply({ error: 'server' }, 500)
  }
}
