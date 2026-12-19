// Resend retains idempotency keys for 24 hours. Leave an hour of margin.
export const retryWindow = 23 * 60 * 60 * 1000
const delays = [60_000, 300_000, 1_800_000, 7_200_000]
export const maxAttempts = delays.length + 1

export function workerSettings(env) {
  const { NODE_ENV, NODE_TEST_CONTEXT, PILOT_DATA_DIR } = env
  if (NODE_ENV !== 'production' || NODE_TEST_CONTEXT || !PILOT_DATA_DIR) throw new Error('Private production storage required.')
  return { directory: PILOT_DATA_DIR, ...mailSettings(env) }
}

export function mailSettings({ RESEND_API_KEY, MAIL_FROM, FOUNDER_EMAIL, REPLY_TO }) {
  if (!RESEND_API_KEY?.trim() ||
      ![MAIL_FROM, FOUNDER_EMAIL, REPLY_TO].every(value => value && /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i.test(value))) {
    throw new Error('Check production worker environment and private storage settings.')
  }
  return { token: RESEND_API_KEY, from: MAIL_FROM, founder: FOUNDER_EMAIL, reply: REPLY_TO }
}

function message(job, settings) {
  const founder = job.kind === 'founder'
  return {
    from: settings.from,
    to: [founder ? settings.founder : job.contact],
    reply_to: settings.reply,
    subject: founder ? 'New Twerz early-access request' : 'Your Twerz early-access request',
    text: founder
      ? 'A new request is on file. Check the private pilot queue for reference ' + job.id + '.' +
        (job.contact.includes('@') ? '' : ' A phone follow-up is open.')
      : 'Thanks for requesting early access to Twerz. Your request is on file. Anup may contact you about the pilot. You can reply to this email with questions.',
  }
}

async function send(job, settings, transport, timeoutMs) {
  try {
    const response = await transport('https://api.resend.com/emails', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(timeoutMs),
      headers: {
        Authorization: 'Bearer ' + settings.token,
        'Content-Type': 'application/json',
        'Idempotency-Key': 'pilot/' + job.id,
      },
      body: JSON.stringify(message(job, settings)),
    })
    if (response.ok) {
      const { id } = await response.json()
      if (typeof id === 'string' && id.trim()) return { state: 'accepted', providerId: id }
    } else {
      const status = response.status
      const retryAfter = Number(response.headers.get('retry-after'))
      await response.body?.cancel()
      if (status === 429 || status === 503) {
        return { state: 'pending', reason: 'http-' + status, wait: Math.max(0, retryAfter || 0) * 1000 }
      }
      if (status >= 400 && status < 500 && status !== 408 && status !== 409) {
        return { state: 'review', reason: 'http-' + status }
      }
    }
  } catch {
    // Network exceptions can contain secrets and do not prove rejection.
  }
  return { state: 'review', reason: 'uncertain' }
}

// Claim with a single SQLite write. A crashed sender may already have reached
// Resend, so an expired claim always needs reconciliation before another POST.
export async function processNext(db, settings, transport, { now = Date.now, timeoutMs = 10_000 } = {}) {
  const start = now()
  db.prepare(`UPDATE pilot_jobs SET state='review', reason='interrupted'
    WHERE production=1 AND state='sending' AND due <= ?`).run(start)
  db.prepare(`UPDATE pilot_jobs SET state='review', reason='retry-window'
    WHERE production=1 AND state='pending' AND first_attempt <= ?`).run(start - retryWindow)
  const job = db.prepare(`
    UPDATE pilot_jobs SET state='sending', first_attempt=coalesce(first_attempt, ?),
      attempts=attempts+1, due=?, reason=NULL
    WHERE id=(SELECT id FROM pilot_jobs
      WHERE production=1 AND state='pending' AND kind IN ('founder','ack') AND due <= ?
        AND EXISTS (SELECT 1 FROM requests JOIN follow_up USING(contact)
          WHERE requests.contact=pilot_jobs.contact AND status!='do-not-contact'
          AND created_utc > datetime('now', '-90 days'))
      ORDER BY due, rowid LIMIT 1)
    RETURNING *
  `).get(start, start + timeoutMs + 60_000, start)
  if (!job) return false
  await deliverJob(job, settings, transport, now, timeoutMs, (...args) =>
    db.prepare(completeJob).run(...args))
  return true
}

export const completeJob = `UPDATE pilot_jobs SET state=?, due=?, reason=?, provider_id=?
  WHERE id=? AND state='sending' AND attempts=?`

export async function deliverJob(job, settings, transport, now, timeoutMs, finish) {
  const result = await send(job, settings, transport, timeoutMs)
  let due = 0
  if (result.state === 'pending') {
    due = now() + Math.max(delays[job.attempts - 1] ?? 0, result.wait)
    if (job.attempts >= maxAttempts || due >= job.first_attempt + retryWindow) {
      result.state = 'review'
      result.reason = job.attempts >= maxAttempts ? 'attempt-limit' : 'retry-window'
      due = 0
    }
  }
  await finish(result.state, due, result.reason ?? null, result.providerId ?? null, job.id, job.attempts)
}

// The operator must first check provider logs for the original request.
export function retryVerifiedUnsent(db, id, now = Date.now()) {
  return db.prepare(`UPDATE pilot_jobs SET state='pending', due=?, reason=NULL
    WHERE id=? AND state='review' AND attempts < ? AND first_attempt > ?
      AND EXISTS (SELECT 1 FROM follow_up WHERE contact=pilot_jobs.contact AND status!='do-not-contact')`)
    .run(now, id, maxAttempts, now - retryWindow).changes
}
