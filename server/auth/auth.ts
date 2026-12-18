// Accounts — sign-in for SmartBoo (docs/ARCHITECTURE.md, "Accounts"). Better Auth on the D1 database `smartboo`.
// Two ways in, no passwords: a 6-digit code sent to the email, and (next) Sign in with Apple.
// An account is optional: the app works without one. Signing in is what lets a copy of the records be kept.
// One instance per request: the database binding only exists inside a request.

import { betterAuth } from 'better-auth'
import { bearer, emailOTP } from 'better-auth/plugins'

/** Cloudflare Email Service binding (send_email), once the sending domain smartboo.app is set up. */
type Mailer = { send(message: { from: string; to: string; subject: string; text: string }): Promise<unknown> }

export type AuthEnv = {
  DB: D1Database
  /** Signs sessions. A Cloudflare secret; locally from .dev.vars. */
  BETTER_AUTH_SECRET?: string
  EMAIL?: Mailer
  /** Local development only ("1"): the code is printed to the server log instead of being emailed. */
  AUTH_DEV?: string
}

export const FROM = 'SmartBoo <hello@smartboo.app>'
const CODE_MINUTES = 5

// The web version, its previews, the iPhone app (Capacitor) and local development
export const TRUSTED_ORIGINS = ['https://smartboo-pet-care.pages.dev', 'https://*.smartboo-pet-care.pages.dev', 'capacitor://localhost', 'http://localhost:5173', 'http://localhost:8788']

/** The email with the code. Plain text: nothing to render wrong, nothing to click. */
export const codeEmail = (otp: string) => ({
  subject: `${otp} is your SmartBoo code`,
  text: `Your SmartBoo sign-in code is ${otp}.\n\nIt works for ${CODE_MINUTES} minutes. If you didn't ask for it, you can ignore this email.`,
})

export const makeAuth = (env: AuthEnv & { BETTER_AUTH_SECRET: string }, baseURL: string) =>
  betterAuth({
    baseURL,
    secret: env.BETTER_AUTH_SECRET,
    database: env.DB,
    trustedOrigins: TRUSTED_ORIGINS,
    plugins: [
      // The iPhone app is another origin (capacitor://localhost), where a cookie would be a third-party one:
      // the app keeps the session token itself and sends it as a Bearer header.
      bearer(),
      emailOTP({
        otpLength: 6,
        expiresIn: CODE_MINUTES * 60,
        allowedAttempts: 3,
        async sendVerificationOTP({ email, otp, type }) {
          if (type !== 'sign-in') throw new Error('Only sign-in codes are sent')
          if (env.AUTH_DEV === '1') return console.log(`[auth dev] code for ${email}: ${otp}`)
          if (!env.EMAIL) throw new Error('Sending emails is not set up yet')
          await env.EMAIL.send({ from: FROM, to: email, ...codeEmail(otp) })
        },
      }),
    ],
    // Apple asks this of any app with an account: delete it from inside the app
    user: { deleteUser: { enabled: true } },
    // Counted in the database: a Worker's memory is not shared between requests
    rateLimit: {
      enabled: true,
      storage: 'database',
      window: 60,
      max: 60,
      // A code costs an email, and guesses are an attack: a few per minute from one address
      customRules: { '/email-otp/send-verification-otp': { window: 60, max: 3 }, '/sign-in/email-otp': { window: 60, max: 6 } },
    },
    advanced: { ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] } },
  })
