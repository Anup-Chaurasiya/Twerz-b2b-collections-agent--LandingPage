import { DatabaseSync } from 'node:sqlite'
import { existsSync, readdirSync } from 'node:fs'
import { databasePath, openPilotDatabase } from '../server/store.mjs'
import { attachLedger, snapshotDirectory, storagePaths } from '../server/retention.mjs'

// Offline only. Require the previous release's verified backup before opening a
// populated store with code that may add tables or triggers.
try {
  const { data, backups } = storagePaths(process.env)
  const name = process.argv[2]
  const file = databasePath(data)
  if (name === '--initialize') {
    if (readdirSync(data).length) throw new Error()
  } else {
    if (!existsSync(file)) throw new Error()
    const snapshot = databasePath(snapshotDirectory(backups, name, Date.now()))
    const check = new DatabaseSync(snapshot, { readOnly: true })
    try {
      if (check.prepare('SELECT name FROM pilot_snapshot').get()?.name !== name ||
          check.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') throw new Error()
      check.prepare('ATTACH DATABASE ? AS prior').run(file)
      if (check.prepare('SELECT token FROM main.pilot_vault JOIN prior.pilot_vault USING(token)').get() == null) throw new Error()
      for (const table of ['requests', 'pilot_jobs', 'follow_up', 'pilot_counts']) {
        for (const [a, b] of [['prior', 'main'], ['main', 'prior']]) {
          if (check.prepare(`SELECT * FROM ${a}.${table} EXCEPT SELECT * FROM ${b}.${table} LIMIT 1`).get()) throw new Error()
        }
      }
    } finally {
      check.close()
    }
  }
  const db = openPilotDatabase(data)
  try {
    attachLedger(db, backups)
    if (db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok' ||
        db.prepare('PRAGMA foreign_key_check').get()) throw new Error()
  } finally {
    db.close()
  }
  console.log('Pilot schema and ledger verified.')
} catch {
  console.error('Migration refused or incomplete. Keep writes stopped and check mounts, schema and snapshot.')
  process.exitCode = 1
}
