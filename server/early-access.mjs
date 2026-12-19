import { endpoint, validate } from '../src/pilot.ts'
import { countedEvents, countEndpoint, deliver } from '../src/events.ts'

const maxBytes = 4096
const allowed = new Set(['firstName', 'businessName', 'contact', 'blocker'])

function reply(status, body = { ok: false }, extra = {}) {
  return { status, body: JSON.stringify(body), headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extra,
  } }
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
  const acceptEvent = limiter()
  return async (req, res, next) => {
    if (next && req.url !== endpoint && req.url !== countEndpoint) return next()
    const expected = origin || (req.socket.encrypted ? 'https://' : 'http://') + req.headers.host
    const result = await handlePilot(
      { url: req.url, method: req.method, headers: req.headers, body: req }, store, expected,
      event => (event ? acceptEvent : accept)(req.socket.remoteAddress), eventSink)
    res.writeHead(result.status, result.headers)
    res.end(result.body)
  }
}

export async function handlePilot(req, store, expected, permit, eventSink) {
  const event = req.url === countEndpoint
  if (!event && req.url !== endpoint) return reply(404)
  if (req.method !== 'POST') return reply(405, undefined, { Allow: 'POST' })
  const source = req.headers.origin
  if ((source && source !== expected) || req.headers['sec-fetch-site'] === 'cross-site') return reply(403)
  if (event && source !== expected) return reply(403)
  if (!await permit(event)) return reply(429, undefined, { 'Retry-After': '60' })
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') return reply(415)
  if (Number(req.headers['content-length']) > maxBytes) return reply(413)

  let input
  try {
    const data = new Uint8Array(maxBytes)
    let bytes = 0
    for await (const chunk of req.body ?? []) {
      bytes += chunk.length
      if (bytes > maxBytes) return reply(413)
      data.set(chunk, bytes - chunk.length)
    }
    input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data.subarray(0, bytes)))
  } catch {
    return reply(400)
  }
  if (event) {
    if (!countedEvents.includes(input?.name) || Object.keys(input).length !== 1) return reply(400)
    await deliver(store.count, input.name)
    return reply(200, { ok: true })
  }
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(key => !allowed.has(key))) return reply(400)

  const { fields, errors } = validate(input)
  if (Object.keys(errors).length) return reply(422, { ok: false, errors })
  let inserted
  try {
    inserted = await store.save(fields)
  } catch {
    // Database errors can include sensitive paths and values.
    return reply(503)
  }
  // Confirm only the committed request. Keep duplicates and job status private.
  if (inserted === true && eventSink) void deliver(eventSink, { name: 'pilot_request_saved' })
  return reply(200, { ok: true })
}
