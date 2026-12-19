import { runRetention, storagePaths } from '../server/retention.mjs'

try {
  const { requests, backups } = runRetention(storagePaths(process.env))
  console.log('Expired or removed requests:', requests, 'Expired backup files:', backups)
} catch {
  console.error('Pilot expiry failed. Check both private mounts and the removal ledger.')
  process.exitCode = 1
}
