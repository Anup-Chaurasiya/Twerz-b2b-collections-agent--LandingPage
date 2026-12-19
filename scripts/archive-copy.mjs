import { readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { day, openArchive } from '../ops/cloudflare/archive.mjs'

// Run on independently administered encrypted storage. Decrypt only in memory.
// The original authenticated creation time, never mtime, sets the deadline.
export async function copyDaily(root, secret, download, now = Date.now()) {
  const today = new Date(now).toISOString().slice(0,10)
  let current = false
  let invalid = false
  for (const entry of readdirSync(root,{withFileTypes:true})) {
    const match = /^landing-(\d{13})\.bin$/.exec(entry.name)
    if (!match || !entry.isFile()) continue
    const path = join(root,entry.name)
    const created = Number(match[1])
    if (created + 30 * day <= now) {
      unlinkSync(path)
    } else if (new Date(created).toISOString().slice(0,10) === today) {
      const data = await openArchive(readFileSync(path),secret,now).catch(() => null)
      if (data?.created === created) current = true
      else invalid = true
    }
  }
  if (invalid) throw new Error('invalid copy')
  if (current) return
  const bytes = await download(today)
  const data = await openArchive(bytes,secret,now)
  if (new Date(data.created).toISOString().slice(0,10) !== today) throw new Error('wrong day')
  writeFileSync(join(root,'landing-' + data.created + '.bin'),bytes,{flag:'wx',mode:0o600})
}
