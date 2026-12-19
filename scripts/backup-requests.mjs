import { DatabaseSync } from 'node:sqlite'
import { closeSync, mkdtempSync, openSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { databasePath, privateDirectory } from '../server/store.mjs'

// Require explicit mounts. Never fall back to preview data or overwrite a good copy.
try {
  const data = privateDirectory(process.env.PILOT_DATA_DIR)
  const backups = privateDirectory(process.env.PILOT_BACKUP_DIR)
  if (data === backups) throw new Error()
  const source = new DatabaseSync(databasePath(data), { readOnly: true })
  const stamp = new Date().toISOString().replaceAll(':', '-')
  try {
    const dir = mkdtempSync(join(backups, stamp + '-'))
    const pending = join(dir, 'snapshot.partial')
    closeSync(openSync(pending, 'wx', 0o600))
    source.prepare('VACUUM INTO ?').run(pending)
    const copy = new DatabaseSync(pending, { readOnly: true })
    try {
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
