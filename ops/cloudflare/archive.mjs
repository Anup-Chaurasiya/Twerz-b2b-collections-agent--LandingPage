export const day = 86_400_000
export const prefix = 'landing/v1/'
const encoder = new TextEncoder()
const format = 'twerz-landing-v1'
const maxLeads = 1000
const maxMarkers = 4000

// All reads share one D1 transaction. A sentinel row prevents silent truncation.
export async function snapshot(db) {
  const [info, leads, jobs, counts, removals] = await db.batch([
    db.prepare("SELECT id, unixepoch()*1000 AS created FROM landing_installation"),
    db.prepare(`SELECT f.id,r.contact,r.first_name,r.business_name,r.blocker,r.created_utc,
      f.status,f.booked,f.attended,'early-access-only' AS consent
      FROM requests r JOIN follow_up f USING(contact)
      WHERE created_utc>datetime('now','-90 days') ORDER BY created_utc LIMIT 1001`),
    db.prepare(`SELECT j.id,f.id AS lead_id,j.kind,j.production,j.state,j.attempts,
      j.first_attempt,j.due,j.reason,j.provider_id,j.dispatch
      FROM pilot_jobs j JOIN follow_up f USING(contact) JOIN requests USING(contact)
      WHERE created_utc>datetime('now','-90 days') LIMIT 3001`),
    db.prepare('SELECT name,total FROM pilot_counts'),
    db.prepare(`SELECT lead_id,action,recorded_utc FROM removal_log
      WHERE recorded_utc>datetime('now','-30 days') LIMIT 4001`),
  ])
  if (info.results.length !== 1 || !leads.results.length) throw new Error('empty')
  if (leads.results.length > maxLeads || jobs.results.length > maxLeads * 3 ||
      removals.results.length > maxMarkers) throw new Error('capacity')
  return { format, ...info.results[0], leads: leads.results, jobs: jobs.results,
    counts: counts.results, removals: removals.results }
}

async function key(secret, usage) {
  const bytes = Uint8Array.from(atob(secret), c => c.charCodeAt(0))
  if (bytes.length !== 32) throw new Error('key')
  return crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, [usage])
}

// Authenticated binary envelope: format tag, random IV, ciphertext and GCM tag.
const tag = encoder.encode(format)
export async function seal(data, secret) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const plain = encoder.encode(JSON.stringify(data))
  if (plain.length > 6_000_000) throw new Error('capacity')
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: tag },
    await key(secret, 'encrypt'), plain)
  const output = new Uint8Array(tag.length + iv.length + encrypted.byteLength)
  output.set(tag)
  output.set(iv, tag.length)
  output.set(new Uint8Array(encrypted), tag.length + iv.length)
  return output
}

export async function openArchive(bytes, secret, now = Date.now()) {
  if (bytes.length > 6_001_000 || !tag.every((v,i) => bytes[i] === v)) throw new Error('format')
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM',
    iv: bytes.subarray(tag.length, tag.length + 12), additionalData: tag },
    await key(secret, 'decrypt'), bytes.subarray(tag.length + 12))
  const data = JSON.parse(new TextDecoder().decode(plain))
  if (data.format !== format || !data.leads.length || !Number.isSafeInteger(data.created) ||
      data.created > now || now - data.created >= 30 * day) throw new Error('invalid or expired')
  return data
}

export async function backup(env) {
  const data = await snapshot(env.DB)
  const bytes = await seal(data, env.BACKUP_KEY)
  const key = prefix + new Date(data.created).toISOString().slice(0,10) + '.bin'
  const object = await env.VAULT.put(key, bytes, {
    onlyIf: { etagDoesNotMatch: '*' },
    customMetadata: { created: String(data.created), leads: String(data.leads.length) },
    sha256: await crypto.subtle.digest('SHA-256', bytes),
  })
  const verified = await env.VAULT.head(key)
  if (!object || !verified || verified.size !== bytes.length || object.etag !== verified.etag) {
    throw new Error('verification')
  }
  return data.created
}

export async function inventory(bucket, now) {
  const list = await bucket.list({ prefix, include: ['customMetadata'], limit: 100 })
  if (list.truncated) throw new Error('inventory')
  let last = 0
  let bytes = 0
  for (const item of list.objects) {
    const created = Number(item.customMetadata?.created)
    if (!Number.isSafeInteger(created) || created <= 0 || created > now ||
        !(Number(item.customMetadata?.leads) > 0) || item.size < 50) throw new Error('invalid backup')
    if (now - created >= 30 * day) await bucket.delete(item.key)
    else {
      last = Math.max(last, created)
      bytes += item.size
    }
  }
  return { last, bytes }
}
