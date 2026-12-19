import { DatabaseSync } from 'node:sqlite'
import { existsSync } from 'node:fs'
import { loadEnv } from 'vite'
import { databasePath } from '../server/store.mjs'

// A private terminal only. Never send records to redirected output, CI logs or HTTP.
if (!process.stdout.isTTY || !process.stdin.isTTY) {
  throw new Error('Open a private interactive terminal to view pilot requests.')
}
const { PILOT_DATA_DIR } = loadEnv('development', process.cwd(), 'PILOT_DATA_DIR')
try {
  const file = databasePath(PILOT_DATA_DIR)
  if (!existsSync(file)) {
    console.log('No pilot requests yet.')
  } else {
    const db = new DatabaseSync(file, { readOnly: true })
    try {
      const rows = db.prepare('SELECT created_utc, first_name, business_name, contact, blocker FROM requests ORDER BY created_utc DESC')
      for (const row of rows.iterate()) process.stdout.write(JSON.stringify(row) + '\n')
    } finally {
      db.close()
    }
  }
} catch (error) {
  if (error.code === 'ENOENT' && !PILOT_DATA_DIR) console.log('No pilot requests yet.')
  else throw new Error('Could not read pilot storage. Check the directory and access permissions.')
}
