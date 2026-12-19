import { mkdtempSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isolatedD1 } from './isolated-d1.mjs'
import { privateDirectory } from '../server/store.mjs'
import { guardSQL, restore } from '../ops/cloudflare/restore.mjs'
import { remoteQuery } from './d1-remote.mjs'

let isolated
try {
  if (!process.stdin.isTTY || !process.stdout.isTTY || process.argv[2] !== '--paused-source') throw new Error()
  const root = privateDirectory(process.env.RECOVERY_DIR)
  const path = mkdtempSync(join(root,'isolated-'))
  const bytes = readFileSync(join(root,'archive.bin'))
  isolated = isolatedD1(path)
  const target = await isolated.getD1Database('DB')
  const [guard] = await remoteQuery(guardSQL, [])
  const report = await restore(target, bytes, process.env.BACKUP_KEY, guard)
  console.log('Isolated local restore only. Reconcile before use.', report)
  if (report.newerOrMissing || report.absentAtSource) process.exitCode = 2
} catch {
  console.error('Restore refused. Check the private directory, key, current source, retention and migration version.')
  process.exitCode = 1
} finally {
  await isolated?.dispose()
}
