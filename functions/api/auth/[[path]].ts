// /api/auth/* — sign-in for SmartBoo accounts (Cloudflare Pages Function). The rules are in server/auth/auth.ts.
//
// The app calls it through Better Auth's client:
//   POST /api/auth/email-otp/send-verification-otp  { email, type: "sign-in" }   a code goes to the email
//   POST /api/auth/sign-in/email-otp                { email, otp }               answers with the session token
//   GET  /api/auth/get-session                      Authorization: Bearer <token>
//   POST /api/auth/sign-out · POST /api/auth/delete-user
// Kept in the database `smartboo` (D1): the email address, sessions, and codes until they expire. No passwords.

import { makeAuth, TRUSTED_ORIGINS, type AuthEnv } from '../../../server/auth/auth.ts'

const allowed = (origin: string | null) =>
  !!origin && TRUSTED_ORIGINS.some((o) => (o.includes('*') ? new RegExp(`^${o.replace(/[.]/g, '\\.').replace('*', '[a-z0-9-]+')}$`).test(origin) : o === origin))

const cors = (origin: string | null): Record<string, string> =>
  allowed(origin)
    ? {
        'Access-Control-Allow-Origin': origin!,
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        // The session token comes back in this header (the bearer plugin)
        'Access-Control-Expose-Headers': 'set-auth-token',
        'Access-Control-Max-Age': '86400',
        Vary: 'Origin',
      }
    : {}

export const onRequest: PagesFunction<AuthEnv> = async ({ request, env }) => {
  const headers = cors(request.headers.get('Origin'))
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  // Without the secret or the database nobody can sign in; say so instead of failing in a strange way
  if (!env.BETTER_AUTH_SECRET || !env.DB) return Response.json({ error: 'Accounts are not set up yet' }, { status: 503, headers })
  const res = await makeAuth({ ...env, BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET }, new URL(request.url).origin).handler(request)
  const out = new Response(res.body, res)
  for (const [k, v] of Object.entries(headers)) out.headers.set(k, v)
  return out
}
