import { execFileSync } from 'node:child_process'
import config from '../wrangler.backup.json' with { type: 'json' }
import { privateDirectory } from '../server/store.mjs'
import { prefix } from '../ops/cloudflare/archive.mjs'
import { copyDaily } from './archive-copy.mjs'

try {
  const root = privateDirectory(process.env.INDEPENDENT_DIR)
  const { BACKUP_KEY, ...env } = process.env
  const bucket = config.r2_buckets[0].bucket_name
  await copyDaily(root,BACKUP_KEY,date => execFileSync(process.execPath,[
    'node_modules/wrangler/bin/wrangler.js','r2','object','get',
    bucket + '/' + prefix + date + '.bin','--remote','--pipe',
  ],{stdio:'pipe',maxBuffer:7_000_000,timeout:60_000,env:{...env,WRANGLER_SEND_METRICS:'false'}}))
  console.log('Independent encrypted copy current.')
} catch {
  console.error('Independent backup check failed. Check storage, source, age and credentials.')
  process.exitCode = 1
}
