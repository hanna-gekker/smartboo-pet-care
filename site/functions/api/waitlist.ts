// The waitlist of smartboo.app: POST /api/waitlist { email }. A Cloudflare Pages Function of the "smartboo-site"
// project. It keeps the email address and the day it was added in the KV namespace WAITLIST, and nothing else:
// no IP address, no browser details, no cookies.

type KV = { get(key: string): Promise<string | null>; put(key: string, value: string): Promise<void> }
type Context = { request: Request; env: { WAITLIST?: KV } }

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

export async function onRequestPost({ request, env }: Context) {
  // Only the site's own form may post here
  const origin = request.headers.get('origin')
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ ok: false }, 403)
  if (Number(request.headers.get('content-length') ?? 0) > 2000) return json({ ok: false }, 413)

  let body: { email?: unknown; website?: unknown }
  try {
    body = await request.json()
  } catch {
    return json({ ok: false }, 400)
  }
  // "website" is a field people never see. A bot that fills it in gets a friendly answer and is not added.
  if (typeof body.website === 'string' && body.website) return json({ ok: true })

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ ok: false }, 400)
  if (!env.WAITLIST) return json({ ok: false }, 503)

  const key = `email:${email}`
  if (!(await env.WAITLIST.get(key))) await env.WAITLIST.put(key, JSON.stringify({ added: new Date().toISOString().slice(0, 10) }))
  return json({ ok: true })
}
