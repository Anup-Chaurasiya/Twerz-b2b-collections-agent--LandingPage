import { DatabaseSync } from 'node:sqlite'
import { closeSync, constants, copyFileSync, openSync, readdirSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { databasePath } from '../server/store.mjs'
import { ensureFollowUp } from '../server/follow-up.mjs'
import { attachLedger, reconcile, snapshotDirectory, storagePaths } from '../server/retention.mjs'

function restore({ data, backups }, name) {
  const dir = snapshotDirectory(backups, name, Date.now())
  if (readdirSync(data).length) throw new Error()
  const pending = join(data, 'restore.partial')
  closeSync(openSync(pending, 'wx', 0o600))
  try {
    const source = new DatabaseSync(databasePath(dir), { readOnly: true })
    try {
      if (source.prepare('SELECT name FROM pilot_snapshot').get()?.name !== name) throw new Error()
      source.prepare('VACUUM INTO ?').run(pending)
    } finally {
      source.close()
    }
    prepareRestore(pending, backups)
    copyFileSync(pending, databasePath(data), constants.COPYFILE_EXCL)
  } finally {
    unlinkSync(pending)
  }
}

function prepareRestore(pending, backups) {
  const db = new DatabaseSync(pending)
  try {
    db.exec('PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON')
    if (db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') throw new Error()
    attachLedger(db, backups, true)
    db.exec('BEGIN IMMEDIATE')
    reconcile(db, Date.now())
    ensureFollowUp(db)
    db.exec(`UPDATE follow_up SET status='do-not-contact' WHERE contact IN (
      SELECT contact FROM requests JOIN vault.stops ON fingerprint=fingerprint(contact)
      WHERE stopped >= unixepoch(created_utc)*1000)`)
    db.exec(`UPDATE pilot_jobs SET state='review', reason='restored'
      WHERE state IN ('pending','sending'); DROP TABLE pilot_snapshot;`)
    if (db.prepare('PRAGMA foreign_key_check').get()) throw new Error()
    db.exec('COMMIT')
  } finally {
    db.close()
  }
}

try {
  restore(storagePaths(process.env), process.argv[2])
  console.log('Reconciled snapshot restored. Review outstanding jobs before restarting mail.')
} catch {
  console.error('Restore refused. Check snapshot, current ledger and empty private destination.')
  process.exitCode = 1
}
