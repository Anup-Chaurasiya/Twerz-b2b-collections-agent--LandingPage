import { loadEnv } from 'vite'
import { existsSync } from 'node:fs'
import { databasePath, openPilotDatabase } from '../server/store.mjs'
import { attachLedger, storagePaths } from '../server/retention.mjs'
import { updateStatus } from '../server/follow-up.mjs'

if (!process.stdout.isTTY || !process.stdin.isTTY) {
  throw new Error('Open a private interactive terminal to view pilot requests.')
}
const env = loadEnv('development', process.cwd(), ['PILOT_DATA_DIR', 'PILOT_BACKUP_DIR'])
const [action, id, status, evidence, ...extra] = process.argv.slice(2)
try {
  if (!existsSync(databasePath(env.PILOT_DATA_DIR))) throw new Error()
  const db = openPilotDatabase(env.PILOT_DATA_DIR)
  try {
    if (!action) {
      const rows = db.prepare(`SELECT id,status,booked,attended,created_utc,first_name,business_name,contact,blocker
        FROM requests JOIN follow_up USING(contact) ORDER BY created_utc DESC`)
      for (const row of rows.iterate()) process.stdout.write(JSON.stringify(row) + '\n')
    } else if (action === 'counts' && !id) {
      const totals = db.prepare('SELECT name,total FROM pilot_counts').all()
      console.log(JSON.stringify(Object.fromEntries(totals.map(r => [r.name, r.total]))))
      console.log(JSON.stringify(db.prepare(`SELECT total(booked) AS confirmed_bookings,
        total(attended) AS attended FROM follow_up WHERE contact NOT LIKE '%.test'
        AND EXISTS (SELECT 1 FROM pilot_jobs WHERE pilot_jobs.contact=follow_up.contact AND production=1)`).get()))
    } else if (action === 'status' && status && !extra.length) {
      if (status === 'do-not-contact') attachLedger(db, storagePaths(env).backups)
      updateStatus(db, id, status, evidence)
      console.log('Updated one request.')
    } else throw new Error()
  } finally {
    db.close()
  }
} catch {
  console.error('Request storage unavailable or change refused. Check mounts, ID, status and confirmation.')
  process.exitCode = 1
}
