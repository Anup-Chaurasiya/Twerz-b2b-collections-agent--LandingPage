import { endpoint, validate } from '../src/pilot.ts'
import { deliver } from '../src/events.ts'

const maxBytes = 4096
const allowed = new Set(['firstName', 'businessName', 'contact', 'blocker'])

function reply(res, status, body = { ok: false }) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(JSON.stringify(body))
}

// Bounded per-process burst protection. Never trust forwarded addresses from a visitor.
function limiter() {
  const clients = new Map()
  return (address) => {
    const now = Date.now()
    for (const [key, bucket] of clients) if (bucket.until <= now) clients.delete(key)
    if (!clients.has(address)) {
      if (clients.size >= 2048) return false
      clients.set(address, { count: 0, until: now + 60_000 })
    }
    return ++clients.get(address).count <= 20
  }
}

export function earlyAccess(store, origin, eventSink) {
  const accept = limiter()
  return async (req, res, next) => {
    if (req.url !== endpoint) return next ? next() : reply(res, 404)
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      return reply(res, 405)
    }
    const source = req.headers.origin
    const expected = origin || (req.socket.encrypted ? 'https://' : 'http://') + req.headers.host
    if ((source && source !== expected) || req.headers['sec-fetch-site'] === 'cross-site') return reply(res, 403)
    if (!accept(req.socket.remoteAddress)) {
      res.setHeader('Retry-After', '60')
      return reply(res, 429)
    }
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') return reply(res, 415)
    if (Number(req.headers['content-length']) > maxBytes) return reply(res, 413)

    let input
    try {
      const chunks = []
      let bytes = 0
      for await (const chunk of req) {
        bytes += chunk.length
        if (bytes > maxBytes) return reply(res, 413)
        chunks.push(chunk)
      }
      input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)))
    } catch {
      return reply(res, 400)
    }
    if (!input || typeof input !== 'object' || Array.isArray(input) ||
        Object.keys(input).some(key => !allowed.has(key))) return reply(res, 400)

    const { fields, errors } = validate(input)
    if (Object.keys(errors).length) return reply(res, 422, { ok: false, errors })
    let inserted
    try {
      inserted = await store.save(fields)
    } catch {
      // Database errors can include sensitive paths and values.
      return reply(res, 503)
    }
    reply(res, 200, { ok: true })
    // Keep the insert result private. A duplicate has the same browser response.
    if (inserted === true && eventSink) void deliver(eventSink, { name: 'pilot_request_saved' })
  }
}
