import { DatabaseSync } from 'node:sqlite'
import { closeSync, existsSync, mkdtempSync, openSync, renameSync } from 'node:fs'
import { basename, join } from 'node:path'
import { databasePath, openPilotDatabase } from '../server/store.mjs'
import { attachLedger, storagePaths } from '../server/retention.mjs'

// Require explicit mounts. Never fall back to preview data or overwrite a good copy.
try {
  const { data, backups } = storagePaths(process.env)
  if (!existsSync(databasePath(data))) throw new Error()
  const source = openPilotDatabase(data)
  const stamp = new Date().toISOString().replaceAll(':', '-')
  try {
    attachLedger(source, backups)
    const dir = mkdtempSync(join(backups, stamp + '-'))
    const pending = join(dir, 'snapshot.partial')
    closeSync(openSync(pending, 'wx', 0o600))
    source.prepare('VACUUM main INTO ?').run(pending)
    const copy = new DatabaseSync(pending)
    try {
      copy.exec('CREATE TABLE pilot_snapshot (name TEXT NOT NULL) STRICT')
      copy.prepare('INSERT INTO pilot_snapshot VALUES (?)').run(basename(dir))
      if (copy.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') throw new Error()
      copy.prepare('SELECT contact, first_name, business_name, blocker, created_utc FROM requests LIMIT 0').all()
    } finally {
      copy.close()
    }
    renameSync(pending, databasePath(dir))
    console.log('Verified pilot snapshot for ' + stamp)
  } finally {
    source.close()
  }
} catch {
  console.error('Backup failed. Check both private mounts, the source database and available space.')
  process.exitCode = 1
}
