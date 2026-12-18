// Checks the sign-in server function end to end, against a local server.
//
// Run:  npm run db:local                                     (once, and after a new file in migrations/)
//       npm run functions:auth > /tmp/auth.log 2>&1 &        (the function on http://localhost:8788, codes go to the log)
//       node scripts/auth-check.mjs --log=/tmp/auth.log
//
// Local only: it needs the code from the server log, which a real deployment never prints.

import fs from 'node:fs'

const option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1]
const BASE = `${option('url') ?? 'http://localhost:8788'}/api/auth`
const LOG = option('log')
if (!LOG) throw new Error('Pass --log=<the server log file>')
const APP = 'capacitor://localhost' // the iPhone app's origin
const EMAIL = `check-${Date.now()}@example.com`

const call = async (path, { method = 'POST', body, origin = APP, token } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { ...(origin && { Origin: origin }), ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  })
  return { status: res.status, headers: res.headers, json: await res.json().catch(() => null) }
}
const codeFor = async (email) => {
  for (let i = 0; i < 20; i++) {
    const m = [...fs.readFileSync(LOG, 'utf8').matchAll(new RegExp(`code for ${email}: (\\d{6})`, 'g'))].pop()
    if (m) return m[1]
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error('No code in the log: is the server running with AUTH_DEV=1?')
}

let ok = 0, all = 0
const check = (label, pass, seen) => { all++; if (pass) ok++; console.log(`  ${pass ? '✓' : '✗'} ${label}${pass ? '' : `  ${JSON.stringify(seen)}`}`) }

console.log(`\nAccounts → ${BASE}`)
const pre = await call('/get-session', { method: 'OPTIONS' })
check('the app may call it (CORS)', pre.status === 204 && pre.headers.get('access-control-allow-origin') === APP && /set-auth-token/.test(pre.headers.get('access-control-expose-headers') ?? ''), pre.status)
const evil = await call('/email-otp/send-verification-otp', { body: { email: EMAIL, type: 'sign-in' }, origin: 'https://evil.example' })
check('another site is refused', evil.status === 403 && !evil.headers.get('access-control-allow-origin'), evil.status)

const sent = await call('/email-otp/send-verification-otp', { body: { email: EMAIL, type: 'sign-in' } })
check('a code is sent', sent.status === 200 && sent.json?.success === true, sent)
const otp = await codeFor(EMAIL)
check('the code is 6 digits', /^\d{6}$/.test(otp), otp)

const wrong = await call('/sign-in/email-otp', { body: { email: EMAIL, otp: otp === '000000' ? '111111' : '000000' } })
check('a wrong code is refused', wrong.status >= 400 && wrong.status < 500, wrong.status)
const none = await call('/get-session', { method: 'GET' })
check('no session without a token', none.status === 200 && none.json === null, none.json)

const signIn = await call('/sign-in/email-otp', { body: { email: EMAIL, otp } })
const token = signIn.headers.get('set-auth-token')
check('the right code signs in', signIn.status === 200 && signIn.json?.user?.email === EMAIL && !!token, signIn.status)
const again = await call('/sign-in/email-otp', { body: { email: EMAIL, otp } })
check('a code works once', again.status >= 400 && again.status < 500, again.status)

const session = await call('/get-session', { method: 'GET', token })
check('the token opens the session', session.json?.user?.email === EMAIL, session.json)
check('nothing but the email is kept about the person', session.json?.user?.name === '' && session.json?.user?.image === null, session.json?.user)

const out = await call('/sign-out', { token, body: {} })
const after = await call('/get-session', { method: 'GET', token })
check('signing out ends the session', out.status === 200 && after.json === null, after.json)

// A second sign-in, then delete the account
await call('/email-otp/send-verification-otp', { body: { email: EMAIL, type: 'sign-in' } })
await new Promise((r) => setTimeout(r, 300))
const second = await call('/sign-in/email-otp', { body: { email: EMAIL, otp: await codeFor(EMAIL) } })
const token2 = second.headers.get('set-auth-token')
const del = await call('/delete-user', { token: token2, body: {} })
const gone = await call('/get-session', { method: 'GET', token: token2 })
check('the account can be deleted', del.status === 200 && gone.json === null, del.json)

// Too many codes in a minute from one address
let limited = false
for (let i = 0; i < 6 && !limited; i++) limited = (await call('/email-otp/send-verification-otp', { body: { email: `flood-${i}@example.com`, type: 'sign-in' } })).status === 429
check('asking for codes over and over is slowed down', limited, limited)

console.log(`\nScore: ${ok}/${all} checks right`)
process.exit(ok === all ? 0 : 1)
