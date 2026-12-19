import { createServer } from 'node:http'
import { publicSettings } from '../scripts/discovery.mjs'
import { earlyAccess } from './early-access.mjs'
import { databasePath, sqliteStore } from './store.mjs'

// Standalone API for a same-origin reverse proxy. Never fall back to local preview storage.
const { PILOT_DATA_DIR: directory, PILOT_PORT = '8787' } = process.env
const { origin } = publicSettings(process.env, true, true)
if (!directory) throw new Error('Set PILOT_DATA_DIR to a mounted private directory.')
databasePath(directory)
const api = createServer(earlyAccess(sqliteStore(directory, { createDirectory: false }), origin))
api.requestTimeout = 15_000
api.listen(Number(PILOT_PORT), '127.0.0.1', () => {
  console.log('Pilot API listening on loopback port ' + api.address().port)
})
