switch (process.argv[2]) {
  case 'worker': await import('../server/worker.mjs'); break
  case 'backup': await import('../scripts/backup-requests.mjs'); break
  case 'monitor': await import('./monitor.mjs'); break
  default: throw new Error('Unknown scheduled task.')
}
