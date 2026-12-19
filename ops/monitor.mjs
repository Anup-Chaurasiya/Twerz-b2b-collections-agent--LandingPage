import { DatabaseSync } from 'node:sqlite'
import { databasePath } from '../server/store.mjs'

// Exit nonzero for the host monitor. Never print rows, identifiers or provider errors.
try {
  if (!process.env.PILOT_DATA_DIR) throw new Error()
  const db = new DatabaseSync(databasePath(process.env.PILOT_DATA_DIR), { readOnly: true })
  try {
    const stuck = db.prepare(`SELECT 1 FROM pilot_jobs JOIN requests USING(contact)
      WHERE production=1 AND (
        state='review' OR (state='sending' AND due <= ?)
        OR (state='pending' AND due <= ? AND created_utc <= datetime('now','-10 minutes'))
      ) LIMIT 1`).get(Date.now(), Date.now() - 600000)
    if (stuck) {
      console.error('TWERZ_QUEUE_STUCK')
      process.exitCode = 2
    }
  } finally {
    db.close()
  }
} catch {
  console.error('TWERZ_QUEUE_UNAVAILABLE')
  process.exitCode = 1
}
