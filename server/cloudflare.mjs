import { handlePilot } from './early-access.mjs'
import { d1Store } from './d1.mjs'
import { runScheduled } from './d1-mail.mjs'
import { notify } from './notify.mjs'
import { endpoint } from '../src/pilot.ts'

const missingPage = `<!doctype html><html lang="en-IN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | Twerz</title>
<style>body{margin:12vh auto;padding:1.5rem;max-width:38rem;background:#f8f7f2;color:#102b27;font:1.125rem/1.6 system-ui}a{color:#006653}h1{font:normal 3rem Georgia}</style>
<main><a href="/">Twerz</a><h1>Page not found</h1><p>Try the <a href="/product/">product walkthrough</a>, browse <a href="/resources/">resources</a> or <a href="/contact/">contact us</a>.</p></main></html>`

let nextSignal = 0

async function handle(request, env) {
  const url = new URL(request.url)
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
  if (!local && url.origin !== env.SITE_ORIGIN) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } })
  // Static Assets serves known pages before falling through to this Worker.
  if (['GET', 'HEAD'].includes(request.method) && !/^\/(api|admin)(\/|$)/.test(url.pathname) &&
      request.headers.get('accept')?.includes('text/html')) {
    return new Response(request.method === 'HEAD' ? null : missingPage, { status: 404, headers: {
      'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex',
    } })
  }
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
