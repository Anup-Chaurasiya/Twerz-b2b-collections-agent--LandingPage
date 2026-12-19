import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { blockers, endpoint, validate } from '../src/pilot.ts'
import { databasePath, sqliteStore } from '../server/store.mjs'
import { earlyAccess } from '../server/early-access.mjs'

const details = { firstName: '  आशा ', businessName: ' Sample   Works ', contact: 'owner@EXAMPLE.test ' }
const origin = 'https://factory.test'

test('validate names, contact and fixed optional choices', () => {
  assert.deepEqual(validate(details).fields, {
    firstName: 'आशा', businessName: 'Sample Works', contact: 'owner@example.test', blocker: '',
  })
  for (const phone of ['98765 43210', '09876543210', '+91-98765-43210', '919876543210']) {
    assert.equal(validate({ ...details, contact: phone }).fields.contact, '+919876543210')
  }
  for (const contact of ['no@domain', 'x@@a.in', '.x@a.in', 'x@a..in', '99999', '+91 1234567890', 'a'.repeat(255), [], null]) {
    assert.ok(validate({ ...details, contact }).errors.contact)
  }
  for (const bad of [{ firstName: '   ' }, { firstName: 'a'.repeat(61) }, { businessName: 'a'.repeat(121) },
    { businessName: 'a\nb' }, { blocker: 'free text' }, { blocker: null }]) {
    assert.ok(Object.keys(validate({ ...details, ...bad }).errors).length)
  }
  assert.throws(() => databasePath('relative'))
  assert.throws(() => databasePath(process.cwd()))
})

// Exercise an actual process restart, with its own database and no external traffic.
async function withApi(directory, run) {
  const child = spawn(process.execPath, ['--experimental-strip-types', 'server/api.mjs'], {
    windowsHide: true,
    env: { ...process.env, NEXT_PUBLIC_SITE_URL: origin, DEMO_CONTACT_URL: '', PILOT_DATA_DIR: directory, PILOT_PORT: '0' },
  })
  let output = ''
  child.stderr.on('data', chunk => { output += chunk })
  const closed = once(child, 'close')
  try {
    const line = await Promise.race([once(child.stdout, 'data'), closed.then(() => { throw new Error('API did not start') })])
    const port = /port (\d+)/.exec(String(line[0]))[1]
    child.stdout.on('data', chunk => { output += chunk })
    const url = 'http://127.0.0.1:' + port + endpoint
    const submit = (value, source = origin) => fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: source },
      body: typeof value === 'string' ? value : JSON.stringify(value),
    })
    await run(submit, url)
  } finally {
    child.kill()
    await closed
    assert.ok(!/owner@|9876543210|Sample Works/i.test(output))
  }
}

function privateDir(t) {
  const directory = mkdtempSync(join(tmpdir(), 'vg-pilot-'))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  return directory
}

test('only a new commit emits a private, field-free event even if the adapter fails', async t => {
  const dir = privateDir(t)
  const events = []
  const server = createServer(earlyAccess(sqliteStore(dir), origin, async event => {
    events.push(event)
    throw new Error('Simulated adapter failure')
  }))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  const post = body => fetch('http://127.0.0.1:' + server.address().port + endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify(body),
  })
  assert.equal((await post({})).status, 422)
  assert.deepEqual(events, [])
  assert.deepEqual(await (await post(details)).json(), { ok: true })
  assert.deepEqual(events, [{ name: 'pilot_request_saved' }])
  assert.deepEqual(await (await post({ ...details, contact: 'owner@example.test' })).json(), { ok: true })
  writeFileSync(databasePath(dir), 'unusable test database')
  assert.equal((await post(details)).status, 503)
  assert.deepEqual(events, [{ name: 'pilot_request_saved' }])
})

test('invalid requests, cross-origin posts, oversized bodies and public reads are rejected', async t => {
  const dir = privateDir(t)
  await withApi(dir, async (post, url) => {
    assert.equal((await fetch(url)).status, 405)
    assert.equal((await fetch(url + '/list')).status, 404)
    assert.equal((await post(details, 'https://another.test')).status, 403)
    assert.equal((await post('{')).status, 400)
    assert.equal((await post('a'.repeat(4097))).status, 413)
    assert.equal((await post({ ...details, path: 'not-allowed' })).status, 400)
    assert.equal((await post({ ...details, firstName: '' })).status, 422)
    assert.equal((await post({ ...details, contact: 'invalid' })).status, 422)
    assert.equal((await post({ ...details, blocker: 'arbitrary details' })).status, 422)
    for (let i = 0; i < 20; i++) await post({})
    assert.equal((await post(details)).status, 429)
    assert.equal(existsSync(databasePath(dir)), false)
  })
})

test('first request survives restart and rapid duplicate submissions return the same response', async t => {
  const dir = privateDir(t)
  const success = async response => {
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.deepEqual(await response.json(), { ok: true })
  }
  await withApi(dir, async post => success(await post(details)))
  await withApi(dir, async (post, url) => {
    const db = new DatabaseSync(databasePath(dir), { readOnly: true })
    try {
      const read = () => db.prepare('SELECT * FROM requests ORDER BY rowid').all()
      const [original] = read()
      assert.equal(original.contact, 'owner@example.test')
      assert.equal(original.business_name, 'Sample Works')
      assert.ok(original.created_utc)
      assert.equal(original.blocker, null)
      await success(await post({ ...details, firstName: 'Changed', contact: 'OWNER@example.TEST' }))
      await Promise.all(Array.from({ length: 8 }, async (_, index) => success(await post({
        ...details, contact: index % 2 ? '9876543210' : '+91 98765 43210', blocker: blockers[0],
      }))))
      const rows = read()
      assert.equal(rows.length, 2)
      assert.deepEqual(rows[0], original)
      assert.equal(rows[1].blocker, blockers[0])
      assert.equal(rows[1].contact, '+919876543210')
      assert.equal((await fetch(url)).status, 405)
      assert.equal((await fetch(new URL('/early-access.sqlite', url))).status, 404)
    } finally {
      db.close()
    }
  })
})

test('private backups reopen independently and never overwrite a previous snapshot', t => {
  const dir = privateDir(t)
  const backups = privateDir(t)
  function snapshot(destination) {
    const result = spawnSync(process.execPath, ['scripts/backup-requests.mjs'], {
      windowsHide: true, encoding: 'utf8',
      env: { ...process.env, PILOT_DATA_DIR: dir, PILOT_BACKUP_DIR: destination },
    })
    assert.doesNotMatch(result.stdout + result.stderr, /owner@|Sample Works/i)
    return result.status
  }
  assert.equal(snapshot(backups), 1)
  assert.equal(existsSync(databasePath(dir)), false)
  const store = sqliteStore(dir)
  store.save(validate(details).fields)
  assert.equal(snapshot(dir), 1)
  assert.equal(snapshot(process.cwd()), 1)
  assert.equal(snapshot(backups), 0)
  const [first] = readdirSync(backups)
  store.save(validate({ ...details, contact: 'another@example.test' }).fields)
  assert.equal(snapshot(backups), 0)
  assert.equal(readdirSync(backups).length, 2)
  const copy = new DatabaseSync(databasePath(join(backups, first)), { readOnly: true })
  try {
    assert.deepEqual(copy.prepare('SELECT contact FROM requests').all().map(row => row.contact), ['owner@example.test'])
  } finally {
    copy.close()
  }
})

test('unavailable storage returns failure without paths or submitted data', async t => {
  const dir = privateDir(t)
  writeFileSync(databasePath(dir), 'unusable test database')
  await withApi(dir, async post => {
    const response = await post(details)
    assert.equal(response.status, 503)
    assert.deepEqual(await response.json(), { ok: false })
  })
})
