import { DatabaseSync } from 'node:sqlite'
import { closeSync, lstatSync, mkdirSync, openSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join, relative, sep } from 'node:path'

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

export function sqliteStore(directory, { createDirectory = true } = {}) {
  return {
    save({ firstName, businessName, contact, blocker }) {
      const file = databasePath(directory, createDirectory)
      // Create owner-only on POSIX. On Windows, inherit the private directory ACL.
      try {
        closeSync(openSync(file, 'wx', 0o600))
      } catch (error) {
        if (error.code !== 'EEXIST') throw error
      }
      const db = new DatabaseSync(file)
      try {
        db.exec(`
          PRAGMA busy_timeout = 2000;
          PRAGMA synchronous = FULL;
          CREATE TABLE IF NOT EXISTS requests (
            contact TEXT PRIMARY KEY,
            first_name TEXT NOT NULL,
            business_name TEXT NOT NULL,
            blocker TEXT,
            created_utc TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
          ) STRICT;
        `)
        // One atomic commit, even when two visitors submit the same contact concurrently.
        const result = db.prepare(`
          INSERT INTO requests (first_name, business_name, contact, blocker)
          VALUES (?, ?, ?, ?) ON CONFLICT(contact) DO NOTHING
        `).run(firstName, businessName, contact, blocker || null)
        return result.changes === 1
      } finally {
        db.close()
      }
    },
  }
}
