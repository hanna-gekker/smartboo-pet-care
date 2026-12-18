// Checks the sign-in server function end to end, against a local server and a stand-in for WorkOS.
// The stand-in (started here, on port 8790) answers the WorkOS calls the function makes and signs real tokens,
// so every rule of ours is checked without a WorkOS account, an email or the network.
//
// Run:  npm run functions:auth        (in another terminal: the function on http://localhost:8788, pointed at the stand-in)
//       node scripts/auth-check.mjs
//
// What it cannot check: WorkOS itself (that the email arrives, its own limits). That is tried by hand with real keys.

import http from 'node:http'
import { SignJWT, exportJWK, generateKeyPair } from 'jose'

const option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1]
const BASE = `${option('url') ?? 'http://localhost:8788'}/api/auth`
const PORT = 8790
const CLIENT = 'client_check'
const KEY = 'sk_test_check'
const APP = 'capacitor://localhost' // the iPhone app's origin

// ---- The stand-in for WorkOS ----
const { publicKey, privateKey } = await generateKeyPair('RS256')
const jwk = { ...(await exportJWK(publicKey)), kid: 'check', alg: 'RS256', use: 'sig' }
const users = new Map() // email → { id, email }
const codes = new Map() // email → code
const sessions = new Map() // session id → { userId, refresh, revoked }
const seen = [] // what the function sent us
let n = 0
const accessToken = (userId, sid, { expired = false, issuer = `http://localhost:${PORT}/user_management/${CLIENT}`, client = CLIENT } = {}) =>
  new SignJWT({ sid, client_id: client })
    .setProtectedHeader({ alg: 'RS256', kid: 'check' })
    .setSubject(userId)
    .setIssuer(issuer)
    .setIssuedAt()
    .setExpirationTime(expired ? Math.floor(Date.now() / 1000) - 60 : '5m')
    .sign(privateKey)

const standIn = http.createServer(async (req, res) => {
  let raw = ''
  for await (const chunk of req) raw += chunk
  const body = raw ? JSON.parse(raw) : {}
  const send = (status, json) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(json))
  const keyed = req.headers.authorization === `Bearer ${KEY}`
  seen.push({ method: req.method, url: req.url, keyed, body })
  if (req.method === 'GET' && req.url === `/sso/jwks/${CLIENT}`) return send(200, { keys: [jwk] })
  if (req.method === 'POST' && req.url === '/user_management/magic_auth') {
    if (!keyed) return send(401, { message: 'Unauthorized' })
    if (body.email === 'slow@example.com') return send(429, { message: 'Rate limit exceeded' })
    if (body.email === 'down@example.com') return send(500, { message: 'Oops' })
    if (body.email === 'off@example.com') return send(400, { error: 'authentication_method_not_allowed' })
    const code = String(100000 + ((n++ * 7919) % 900000))
    codes.set(body.email, code)
    return send(201, { object: 'magic_auth', id: `magic_auth_${n}`, email: body.email, code })
  }
  if (req.method === 'POST' && req.url === '/user_management/authenticate') {
    if (body.client_id !== CLIENT || body.client_secret !== KEY) return send(401, { error: 'invalid_client' })
    if (body.grant_type === 'urn:workos:oauth:grant-type:magic-auth:code') {
      if (codes.get(body.email) !== body.code) return send(400, { code: 'invalid_one_time_code' })
      codes.delete(body.email)
      const user = users.get(body.email) ?? { id: `user_${++n}`, email: body.email }
      users.set(body.email, user)
      const sid = `session_${++n}`
      sessions.set(sid, { userId: user.id, refresh: `refresh_${n}` })
      return send(200, { user, access_token: await accessToken(user.id, sid), refresh_token: sessions.get(sid).refresh, authentication_method: 'MagicAuth' })
    }
    if (body.grant_type === 'refresh_token') {
      const [sid, s] = [...sessions].find(([, v]) => v.refresh === body.refresh_token && !v.revoked) ?? []
      const user = s && [...users.values()].find((u) => u.id === s.userId)
      if (!user) return send(400, { error: 'invalid_grant' })
      return send(200, { user, access_token: await accessToken(user.id, sid), refresh_token: s.refresh })
    }
    return send(400, { error: 'unsupported_grant_type' })
  }
  if (req.method === 'POST' && req.url === '/user_management/sessions/revoke') {
    if (!keyed) return send(401, {})
    const s = sessions.get(body.session_id)
    if (!s) return send(404, {})
    s.revoked = true
    return send(200, {})
  }
  const del = /^\/user_management\/users\/(.+)$/.exec(req.url)
  if (req.method === 'DELETE' && del) {
    if (!keyed) return send(401, {})
    for (const [email, u] of users) if (u.id === del[1]) users.delete(email)
    for (const s of sessions.values()) if (s.userId === del[1]) s.revoked = true
    return send(204, {})
  }
  send(404, {})
})
await new Promise((r) => standIn.listen(PORT, r))

// ---- The checks ----
// Each run is a caller of its own, so the limit on code requests starts from zero
const RUN = `check-${Date.now()}`
const call = async (path, { method = 'POST', body, origin = APP, token, caller = RUN } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'X-Check-Caller': caller, ...(origin && { Origin: origin }), ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  })
  return { status: res.status, headers: res.headers, text: await res.clone().text(), json: await res.json().catch(() => null) }
}
let ok = 0, all = 0
const check = (label, pass, saw) => { all++; if (pass) ok++; console.log(`  ${pass ? '✓' : '✗'} ${label}${pass ? '' : `  ${JSON.stringify(saw)}`}`) }
const EMAIL = `check-${Date.now()}@example.com`

console.log(`\nAccounts → ${BASE}  (WorkOS stand-in on :${PORT})`)
try {
  const pre = await call('/session', { method: 'OPTIONS' })
  check('the app may call it (CORS)', pre.status === 204 && pre.headers.get('access-control-allow-origin') === APP, pre.status)
  const evil = await call('/code', { body: { email: EMAIL }, origin: 'https://evil.example' })
  check('another site is refused', evil.status === 403 && !evil.headers.get('access-control-allow-origin'), evil.status)
  check('nothing reached WorkOS for it', seen.length === 0, seen)

  const bad = await call('/code', { body: { email: 'not an email' } })
  check('a broken email is refused here', bad.status === 400 && seen.length === 0, bad.status)
  const sent = await call('/code', { body: { email: `  ${EMAIL.toUpperCase()} ` } })
  check('a code is asked for', sent.status === 200 && sent.json?.ok === true && codes.has(EMAIL), sent.json)
  check('the address is tidied first (trimmed, lower case)', seen.at(-1)?.body.email === EMAIL, seen.at(-1)?.body)
  check('the API key goes to WorkOS', seen.at(-1)?.keyed === true, seen.at(-1))
  const code = codes.get(EMAIL)
  check('the code never comes back to the app', !sent.text.includes(code), sent.text)
  const slow = await call('/code', { body: { email: 'slow@example.com' } })
  check('WorkOS saying "too many" reaches the app as a limit', slow.status === 429 && slow.json?.error === 'limit', slow.json)
  const down = await call('/code', { body: { email: 'down@example.com' } })
  check('WorkOS being down is a server problem, not a crash', down.status === 502 && down.json?.error === 'server', down.json)

  const off = await call('/code', { body: { email: 'off@example.com' } })
  check('WorkOS refusing to make a code (sign-in by code switched off) is a server problem', off.status === 502 && off.json?.error === 'server', off.json)

  const shape = await call('/sign-in', { body: { email: EMAIL, code: '12ab' } })
  check('a code that is not 6 digits is refused here', shape.status === 400, shape.status)
  const wrong = await call('/sign-in', { body: { email: EMAIL, code: code === '000000' ? '111111' : '000000' } })
  check('a wrong code is refused', wrong.status === 401 && wrong.json?.error === 'code', wrong.json)
  const none = await call('/session', { method: 'GET' })
  check('no session without a token', none.status === 401 && none.json?.error === 'session', none.json)

  const signIn = await call('/sign-in', { body: { email: EMAIL, code } })
  const { token, refreshToken, user } = signIn.json ?? {}
  check('the right code signs in', signIn.status === 200 && user?.email === EMAIL && !!token && !!refreshToken, signIn.json)
  check('the answer is only the tokens and the person', Object.keys(signIn.json ?? {}).sort().join() === 'refreshToken,token,user' && Object.keys(user ?? {}).sort().join() === 'email,id', signIn.json)
  check('the API key is not in the answer', !signIn.text.includes(KEY), '')
  check('answers are not cached', signIn.headers.get('cache-control') === 'no-store', signIn.headers.get('cache-control'))
  const again = await call('/sign-in', { body: { email: EMAIL, code } })
  check('a code works once', again.status === 401, again.status)

  const session = await call('/session', { method: 'GET', token })
  check('the token opens the session', session.status === 200 && session.json?.userId === user?.id, session.json)
  const sid = [...sessions.keys()].at(-1)
  for (const [label, forged] of [
    ['an expired token', await accessToken(user.id, sid, { expired: true })],
    ['a token for another app', await accessToken(user.id, sid, { client: 'client_other' })],
    ['a token from another issuer', await accessToken(user.id, sid, { issuer: 'https://evil.example' })],
    ['a token signed by someone else', await new SignJWT({ sid, client_id: CLIENT }).setProtectedHeader({ alg: 'RS256', kid: 'check' }).setSubject(user.id).setIssuer(`http://localhost:${PORT}/user_management/${CLIENT}`).setExpirationTime('5m').sign((await generateKeyPair('RS256')).privateKey)],
    ['a token with its signature cut off', `${token.split('.').slice(0, 2).join('.')}.`],
  ]) {
    const r = await call('/session', { method: 'GET', token: forged })
    check(`${label} is refused`, r.status === 401, r.status)
  }

  const fresh = await call('/refresh', { body: { refreshToken } })
  check('the refresh token gets a new token', fresh.status === 200 && !!fresh.json?.token && fresh.json?.user?.id === user.id, fresh.json)
  const badRefresh = await call('/refresh', { body: { refreshToken: 'nope' } })
  check('a made-up refresh token is refused', badRefresh.status === 401 && badRefresh.json?.error === 'session', badRefresh.json)

  const out = await call('/sign-out', { token, body: {} })
  check('signing out ends the session at WorkOS', out.status === 200 && sessions.get(sid)?.revoked === true, out.json)
  const afterOut = await call('/refresh', { body: { refreshToken } })
  check('after signing out the refresh token is dead', afterOut.status === 401, afterOut.status)

  // A second sign-in, then delete the account
  await call('/code', { body: { email: EMAIL } })
  const second = await call('/sign-in', { body: { email: EMAIL, code: codes.get(EMAIL) } })
  check('the same address is the same account', second.json?.user?.id === user.id, second.json?.user)
  const noAuth = await call('/delete', { body: {} })
  check('nobody can delete an account without its session', noAuth.status === 401 && users.has(EMAIL), noAuth.status)
  const del = await call('/delete', { token: second.json?.token, body: {} })
  check('the account can be deleted', del.status === 200 && !users.has(EMAIL), del.json)
  const afterDel = await call('/refresh', { body: { refreshToken: second.json?.refreshToken } })
  check('after deleting, its session is dead', afterDel.status === 401, afterDel.status)

  // Our own limit: 5 code requests per caller in 10 minutes
  const flood = []
  for (let i = 0; i < 6; i++) flood.push((await call('/code', { body: { email: `flood-${i}@example.com` }, caller: `${RUN}-flood` })).status)
  check('the sixth code request from one caller in 10 minutes is refused', flood.join() === '200,200,200,200,200,429', flood)
  const reached = seen.filter((r) => r.url === '/user_management/magic_auth' && /^flood-/.test(r.body.email)).length
  check('and it never reaches WorkOS', reached === 5, reached)

  const unknown = await call('/nope', { body: {} })
  check('an unknown path is refused', unknown.status === 404, unknown.status)
} finally {
  standIn.close()
}

console.log(`\nScore: ${ok}/${all} checks right`)
process.exit(ok === all ? 0 : 1)
