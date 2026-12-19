import { openPilotDatabase } from './store.mjs'
import { processNext, workerSettings } from './mail.mjs'

// A bounded run for a server timer. Neither Vite nor the API imports this entry point.
try {
  const settings = workerSettings(process.env)
  const db = openPilotDatabase(settings.directory)
  try {
    for (let i = 0; i < 50; i++) {
      if (!await processNext(db, settings, fetch)) break
    }
    if (db.prepare("SELECT 1 FROM pilot_jobs WHERE production=1 AND state='review' LIMIT 1").get()) {
      console.error('Pilot jobs require private review.')
      process.exitCode = 2
    }
  } finally {
    db.close()
  }
} catch {
  console.error('Worker unavailable. Check production settings and private storage.')
  process.exitCode = 1
}
