import { DatabaseSync } from 'node:sqlite'
import { closeSync, lstatSync, mkdirSync, openSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join, relative, sep } from 'node:path'
import { ensureFollowUp } from './follow-up.mjs'

// Never derive a path from a submitted field. Both Vite and the CLI run from the project root.
export function privateDirectory(dir, create = false) {
  const root = realpathSync(process.cwd())
  if (!dir || !isAbsolute(dir)) throw new Error('An absolute private directory is required.')
  if (create) mkdirSync(dir, { recursive: true, mode: 0o700 })
  const resolved = realpathSync(dir)
  const fromRoot = relative(root, resolved)
  if (!isAbsolute(fromRoot) && fromRoot !== '..' && !fromRoot.startsWith('..' + sep)) {
    throw new Error('Store pilot requests outside the project.')
  }
  return resolved
}

export function databasePath(directory, create = false) {
  const file = join(privateDirectory(directory || join(homedir(), '.vasooliguard'), create), 'early-access.sqlite')
  const stat = lstatSync(file, { throwIfNoEntry: false })
  if (stat && !stat.isFile()) throw new Error('Invalid database file.')
  return file
}

export function openPilotDatabase(directory, createDirectory = false) {
  const file = databasePath(directory, createDirectory)
  // Create owner-only on POSIX. On Windows, inherit the private directory ACL.
  try {
    closeSync(openSync(file, 'wx', 0o600))
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
  const db = new DatabaseSync(file)
  try {
    db.exec('PRAGMA busy_timeout = 2000')
    if (db.prepare("SELECT 1 FROM sqlite_master WHERE name='pilot_snapshot'").get()) {
      throw new Error('Use the private restore command before activating a snapshot.')
    }
    db.exec(`
      PRAGMA secure_delete = ON;
      PRAGMA synchronous = FULL;
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS requests (
        contact TEXT PRIMARY KEY,
        first_name TEXT NOT NULL,
        business_name TEXT NOT NULL,
        blocker TEXT,
        created_utc TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) STRICT;
      CREATE TABLE IF NOT EXISTS pilot_jobs (
        id TEXT PRIMARY KEY,
        contact TEXT NOT NULL REFERENCES requests(contact) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK(kind IN ('founder','ack','phone')),
        production INTEGER NOT NULL,
        state TEXT NOT NULL CHECK(state IN ('pending','sending','accepted','review','open','done')),
        attempts INTEGER NOT NULL DEFAULT 0,
        first_attempt INTEGER,
        due INTEGER NOT NULL DEFAULT 0,
        reason TEXT,
        provider_id TEXT,
        UNIQUE(contact, kind)
      ) STRICT;
      CREATE INDEX IF NOT EXISTS pilot_due ON pilot_jobs(production, state, due);
      CREATE TABLE IF NOT EXISTS pilot_counts (
        name TEXT PRIMARY KEY CHECK(name IN
          ('page_view','demo_started','pricing_view','booking_click','pilot_request_saved')),
        total INTEGER NOT NULL
      ) STRICT;
    `)
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE name='follow_up'").get()) {
      db.exec('BEGIN IMMEDIATE')
      ensureFollowUp(db)
      db.exec('COMMIT')
    }
    return db
  } catch (error) {
    db.close()
    throw error
  }
}

function increment(db, name) {
  db.prepare(`INSERT INTO pilot_counts VALUES (?,1)
    ON CONFLICT(name) DO UPDATE SET total=total+1`).run(name)
}

export function sqliteStore(directory, { createDirectory = true, production = false, measure = false } = {}) {
  return {
    count: production && measure ? name => {
      const db = openPilotDatabase(directory, createDirectory)
      try {
        increment(db, name)
      } finally {
        db.close()
      }
    } : undefined,
    save({ firstName, businessName, contact, blocker }) {
      const db = openPilotDatabase(directory, createDirectory)
      try {
        db.exec('BEGIN IMMEDIATE')
        const result = db.prepare(`
          INSERT INTO requests (first_name, business_name, contact, blocker)
          VALUES (?, ?, ?, ?) ON CONFLICT(contact) DO NOTHING
        `).run(firstName, businessName, contact, blocker || null)
        if (result.changes === 1) {
          // Commit the server-only event with its request, even under racing retries.
          if (production && measure && !contact.endsWith('.test')) increment(db, 'pilot_request_saved')
          const enqueue = db.prepare(`
            INSERT INTO pilot_jobs (id, contact, kind, production, state) VALUES (?, ?, ?, ?, ?)
          `)
          for (const kind of ['founder', contact.includes('@') ? 'ack' : 'phone']) {
            enqueue.run(crypto.randomUUID(), contact, kind, Number(production), kind === 'phone' ? 'open' : 'pending')
          }
        }
        db.exec('COMMIT')
        return result.changes === 1
      } catch (error) {
        if (db.isTransaction) db.exec('ROLLBACK')
        throw error
      } finally {
        db.close()
      }
    },
  }
}
