import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { privateDirectory } from '../server/store.mjs'
import { snapshot, seal, openArchive, day } from '../ops/cloudflare/archive.mjs'
import { remoteQuery } from './d1-remote.mjs'

// REST reads are separate. The operator must freeze all writers for the entire export.
export async function manualBackup(directory, secret, query) {
  const root = privateDirectory(directory)
  if (!secret) throw new Error('key')
  const data = await snapshot({
    prepare: sql => sql,
    batch: statements => Promise.all(statements.map(async sql => ({ results: await query(sql, []) }))),
  })
  const file = join(root, 'landing-' + data.created + '.bin')
  const bytes = await seal(data, secret)
  writeFileSync(file, bytes, { flag: 'wx', mode: 0o600, flush: true })
  const saved = await openArchive(readFileSync(file), secret)
  if (JSON.stringify(saved) !== JSON.stringify(data)) throw new Error('verification')
  return { created: data.created, deleteBy: new Date(data.created + 30 * day).toISOString() }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (!process.stdin.isTTY || !process.stdout.isTTY || process.argv[2] !== '--paused-source') throw new Error()
    console.log('Verified encrypted archive', await manualBackup(process.env.INDEPENDENT_DIR,
      process.env.BACKUP_KEY, remoteQuery))
  } catch {
    console.error('No verified backup. Check the frozen source, active records, credentials, key and private directory.')
    process.exitCode = 1
  }
}
