import { handlePilot } from './early-access.mjs'
import { d1Store } from './d1.mjs'
import { runScheduled } from './d1-mail.mjs'
import { notify } from './notify.mjs'
import { endpoint } from '../src/pilot.ts'

let nextSignal = 0

async function handle(request, env) {
  const url = new URL(request.url)
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
  if (!local && url.origin !== env.SITE_ORIGIN) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } })
  const origin = local ? url.origin : env.SITE_ORIGIN
  if (env.PAUSED === 'true' && request.method === 'POST' && url.pathname === endpoint) {
    return Response.json({ ok: false }, { status: 503, headers: {
      'Cache-Control': 'no-store', 'Retry-After': '60',
    } })
  }
  const limit = async event => {
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    const key = (event ? 'event:' : 'form:') + ip
    return (await env.LIMITER.limit({ key })).success
  }
  const { body, status, headers } = await handlePilot({
    url: url.pathname + url.search, method: request.method,
    headers: Object.fromEntries(request.headers), body: request.body,
  }, d1Store(env.DB, env.MEASURE === 'true' && env.PAUSED !== 'true'), origin, limit)
  return new Response(body, { status, headers })
}

export default {
  async fetch(request, env, ctx) {
    let response
    try {
      response = await handle(request, env)
    } catch {
      response = Response.json({ ok: false }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
    }
    if (response.status >= 500 && env.API_ALERT_URL && ctx && Date.now() >= nextSignal) {
      nextSignal = Date.now() + 60_000
      ctx.waitUntil(notify(env.API_ALERT_URL, { alerts: ['api-unavailable'] })
        .catch(() => console.error('API alert delivery failed')))
    }
    return response
  },
  async scheduled(_, env) {
    if (env.PAUSED === 'true') return
    try {
      await runScheduled(env, fetch)
    } catch {
      throw new Error('Landing maintenance failed. Check D1 and mail settings.')
    }
  },
}
