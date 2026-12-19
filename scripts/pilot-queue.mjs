import { DatabaseSync } from 'node:sqlite'
import { existsSync } from 'node:fs'
import { loadEnv } from 'vite'
import { databasePath } from '../server/store.mjs'
import { retryVerifiedUnsent } from '../server/mail.mjs'

if (!process.stdout.isTTY || !process.stdin.isTTY) {
  throw new Error('Use a private interactive terminal to inspect the queue.')
}
const [action, id] = process.argv.slice(2)
try {
  const { PILOT_DATA_DIR } = loadEnv('development', process.cwd(), 'PILOT_DATA_DIR')
  const file = databasePath(PILOT_DATA_DIR)
  if (!existsSync(file)) {
    console.log('No pilot jobs yet.')
  } else {
    const db = new DatabaseSync(file, { readOnly: !action })
    try {
      if (!db.prepare("SELECT 1 FROM sqlite_master WHERE name='pilot_jobs'").get()) {
        console.log('No pilot jobs yet.')
      } else if (!action) {
        const rows = db.prepare(`SELECT id, kind, production, state, attempts, reason, provider_id,
          datetime(first_attempt/1000, 'unixepoch') AS first_utc,
          datetime(nullif(due,0)/1000, 'unixepoch') AS due_utc, contact
          FROM pilot_jobs WHERE state != 'done' ORDER BY rowid DESC`)
        for (const row of rows.iterate()) process.stdout.write(JSON.stringify(row) + '\n')
      } else {
        const changed = action === 'retry-verified-unsent'
          ? retryVerifiedUnsent(db, id)
          : action === 'resolve'
            ? db.prepare("UPDATE pilot_jobs SET state='done' WHERE id=? AND state IN ('review','open')").run(id).changes
            : 0
        if (!changed) throw new Error()
        console.log('Updated one job.')
      }
    } finally {
      db.close()
    }
  }
} catch {
  console.error('Queue unavailable or change refused. Check storage, job state and retry limits.')
  process.exitCode = 1
}
