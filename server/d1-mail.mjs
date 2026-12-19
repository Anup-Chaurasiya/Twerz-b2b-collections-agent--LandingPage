import { completeJob, deliverJob, mailSettings, maxAttempts, retryWindow } from './mail.mjs'

const timeout = 10_000
const eligible = "dispatch=1 AND production=1"
const claim = `UPDATE pilot_jobs SET state='sending', first_attempt=coalesce(first_attempt, ?),
  attempts=attempts+1, due=?, reason=NULL
  WHERE id=(SELECT id FROM pilot_jobs
    WHERE ${eligible} AND state='pending' AND kind IN ('founder','ack') AND due<=?
      AND attempts<? AND (first_attempt IS NULL OR first_attempt>?)
      AND EXISTS (SELECT 1 FROM requests JOIN follow_up USING(contact)
        WHERE requests.contact=pilot_jobs.contact AND status!='do-not-contact'
        AND created_utc>datetime('now','-90 days'))
    ORDER BY due, rowid LIMIT 1)
  RETURNING id,kind,contact,attempts,first_attempt`

export async function runScheduled(env, transport, now = Date.now) {
  const db = env.DB
  const start = now()
  // A crashed sender may have reached the provider. Require verification.
  await db.batch([
    db.prepare(`DELETE FROM requests WHERE contact IN (SELECT contact FROM requests
      WHERE created_utc<=datetime('now','-90 days') ORDER BY created_utc LIMIT 100)`),
    db.prepare(`DELETE FROM removal_log WHERE rowid IN (SELECT rowid FROM removal_log
      WHERE recorded_utc<=datetime('now','-30 days') LIMIT 200)`),
    db.prepare(`UPDATE pilot_jobs SET state='review',reason='interrupted' WHERE id IN
      (SELECT id FROM pilot_jobs WHERE ${eligible} AND state='sending' AND due<=? LIMIT 100)`).bind(start),
    db.prepare(`UPDATE pilot_jobs SET state='review',reason='retry-window' WHERE id IN
      (SELECT id FROM pilot_jobs WHERE ${eligible} AND state='pending' AND first_attempt<=? LIMIT 100)`)
      .bind(start - retryWindow),
  ])
  if (env.MAIL_ENABLED !== 'true') return
  const settings = mailSettings(env)
  for (let i = 0; i < 10; i++) {
    const time = now()
    const job = await db.prepare(claim).bind(time, time + timeout + 60_000, time,
      maxAttempts, time - retryWindow).first()
    if (!job) break
    await deliverJob(job, settings, transport, now, timeout, (...args) =>
      db.prepare(completeJob).bind(...args).run())
  }
}
