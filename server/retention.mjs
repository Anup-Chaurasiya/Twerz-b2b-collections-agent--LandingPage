import { createHmac, randomBytes } from 'node:crypto'
import { closeSync, lstatSync, openSync, readdirSync, rmdirSync, unlinkSync } from 'node:fs'
import { isAbsolute, join, relative, sep } from 'node:path'
import { openPilotDatabase, privateDirectory } from './store.mjs'

export const day = 86_400_000
const backupLife = 30 * day
const requestLife = 90 * day

function contains(parent, child) {
  const path = relative(parent, child)
  return !isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep)
}

export function storagePaths(env) {
  const data = privateDirectory(env.PILOT_DATA_DIR)
  const backups = privateDirectory(env.PILOT_BACKUP_DIR)
  if (contains(data, backups) || contains(backups, data) || contains(backups, process.cwd())) {
    throw new Error('Use separate private storage mounts.')
  }
  for (const dir of [data, backups]) {
    if (process.platform !== 'win32' && (lstatSync(dir).mode & 0o077)) {
      throw new Error('Restrict private storage permissions.')
    }
  }
  return { data, backups }
}

// Only the UTC names produced by pilot:backup qualify. Never follow links or
// recursively delete a directory. Ignore unrelated files on the private mount.
export function snapshotTime(name) {
  const parts = /^(\d{4}-\d\d-\d\dT\d\d)-(\d\d)-(\d\d\.\d{3}Z)-[A-Za-z0-9]{6}$/.exec(name)
  if (!parts) return NaN
  const iso = parts[1] + ':' + parts[2] + ':' + parts[3]
  const time = Date.parse(iso)
  return Number.isFinite(time) && new Date(time).toISOString() === iso ? time : NaN
}

export function snapshotDirectory(backups, name, now) {
  const created = snapshotTime(name)
  if (!(created > now - backupLife && created <= now)) throw new Error('Invalid or expired snapshot.')
  const path = join(backups, name)
  if (!lstatSync(path).isDirectory()) throw new Error('Invalid snapshot directory.')
  return path
}

function expireBackups(backups, now) {
  let count = 0
  for (const name of readdirSync(backups)) {
    if (!(snapshotTime(name) <= now - backupLife)) continue
    const dir = join(backups, name)
    if (!lstatSync(dir).isDirectory()) continue
    for (const file of ['early-access.sqlite', 'snapshot.partial']) {
      const path = join(dir, file)
      if (!lstatSync(path, { throwIfNoEntry: false })?.isFile()) continue
      unlinkSync(path)
      count++
    }
    if (!readdirSync(dir).length) rmdirSync(dir)
  }
  return count
}

// Keep removal markers outside the database being backed up. A random binding
// prevents a missing or different ledger from silently authorizing a restore.
export function attachLedger(db, backups, restoring = false) {
  const file = join(backups, 'removals.sqlite')
  const stat = lstatSync(file, { throwIfNoEntry: false })
  const bound = db.prepare("SELECT 1 FROM sqlite_master WHERE name='pilot_vault'").get()
  if (!stat && !restoring && !bound) closeSync(openSync(file, 'wx', 0o600))
  else if (!stat?.isFile()) throw new Error('Missing private removal ledger.')
  db.prepare('ATTACH DATABASE ? AS vault').run(file)
  db.exec('PRAGMA vault.secure_delete=ON; PRAGMA vault.synchronous=FULL')
  if (!restoring && !bound) {
    db.exec(`CREATE TABLE IF NOT EXISTS vault.identity (id INTEGER PRIMARY KEY, token TEXT, secret BLOB) STRICT;
      CREATE TABLE IF NOT EXISTS vault.removals (fingerprint TEXT PRIMARY KEY, removed INTEGER NOT NULL) STRICT;`)
    db.prepare('INSERT OR IGNORE INTO vault.identity VALUES (1, ?, ?)').run(crypto.randomUUID(), randomBytes(32))
    db.exec('CREATE TABLE IF NOT EXISTS main.pilot_vault AS SELECT token FROM vault.identity')
  }
  const identity = db.prepare('SELECT secret FROM vault.identity JOIN main.pilot_vault USING(token) WHERE id=1').get()
  if (!identity) throw new Error('Mismatched removal ledger.')
  db.exec('CREATE TABLE IF NOT EXISTS vault.stops (fingerprint TEXT PRIMARY KEY, stopped INTEGER NOT NULL) STRICT')
  db.function('fingerprint', contact => createHmac('sha256', identity.secret).update(contact).digest('hex'))
}

export function reconcile(db, now) {
  return db.prepare(`DELETE FROM requests WHERE unixepoch(created_utc)*1000 <= ?
    OR EXISTS (SELECT 1 FROM vault.removals
      WHERE fingerprint=fingerprint(requests.contact) AND removed >= unixepoch(requests.created_utc)*1000)`)
    .run(now - requestLife).changes
}

export function deleteVerified(paths, contact, verified, now = Date.now()) {
  if (verified !== true || !contact) throw new Error('Verify control of the original contact first.')
  const db = openPilotDatabase(paths.data)
  try {
    attachLedger(db, paths.backups)
    db.exec('BEGIN IMMEDIATE')
    // Also cover contacts present only in a still-retained snapshot.
    db.prepare('INSERT OR REPLACE INTO vault.removals VALUES (fingerprint(?), ?)').run(contact, now)
    db.prepare('DELETE FROM vault.stops WHERE fingerprint=fingerprint(?)').run(contact)
    const result = db.prepare('DELETE FROM requests WHERE contact=?').run(contact)
    db.exec('COMMIT')
    return result.changes
  } finally {
    db.close()
  }
}

export function runRetention(paths, now = Date.now()) {
  const db = openPilotDatabase(paths.data)
  try {
    attachLedger(db, paths.backups)
    const requests = reconcile(db, now)
    const backups = expireBackups(paths.backups, now)
    db.prepare('DELETE FROM vault.removals WHERE removed <= ?').run(now - backupLife)
    db.prepare('DELETE FROM vault.stops WHERE stopped <= ?').run(now - backupLife)
    return { requests, backups }
  } finally {
    db.close()
  }
}

export function scheduleRetention(paths, schedule = setInterval) {
  runRetention(paths)
  return schedule(() => {
    try {
      runRetention(paths)
    } catch {
      console.error('Daily pilot expiry failed. Check private storage and the removal ledger.')
    }
  }, day)
}
