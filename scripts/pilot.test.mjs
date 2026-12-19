import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { mkdirSync, copyFileSync, unlinkSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test, { after } from 'node:test'
import { blockers, endpoint, validate } from '../src/pilot.ts'
import { databasePath, openPilotDatabase, sqliteStore } from '../server/store.mjs'
import { processNext, retryVerifiedUnsent, workerSettings } from '../server/mail.mjs'
import { day, deleteVerified, runRetention, scheduleRetention, snapshotTime, storagePaths } from '../server/retention.mjs'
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
async function withApi(directory, run, productionBackups) {
  const env = { ...process.env, NEXT_PUBLIC_SITE_URL: origin, DEMO_CONTACT_URL: '', PILOT_DATA_DIR: directory,
    PILOT_PORT: '0', NODE_ENV: 'test', PILOT_BACKUP_DIR: '' }
  if (productionBackups) {
    env.NODE_ENV = 'production'
    env.PILOT_BACKUP_DIR = productionBackups
    delete env.NODE_TEST_CONTEXT
  }
  const child = spawn(process.execPath, ['--experimental-strip-types', 'server/api.mjs'], {
    windowsHide: true,
    env,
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

// Windows requires every test connection to close before deleting SQLite files.
const directories = []
after(() => {
  for (const directory of directories) rmSync(directory, { recursive: true, force: true })
})

function privateDir() {
  const directory = mkdtempSync(join(tmpdir(), 'vg-pilot-'))
  directories.push(directory)
  return directory
}

test('only a new commit emits a private, field-free event even if the adapter fails', async t => {
  const dir = privateDir()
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

test('invalid requests, cross-origin posts, oversized bodies and public reads are rejected', async () => {
  const dir = privateDir()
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

test('first request survives restart and rapid duplicate submissions return the same response', async () => {
  const dir = privateDir()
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
      assert.deepEqual(db.prepare('SELECT kind, state FROM pilot_jobs ORDER BY rowid').all()
        .map(row => [row.kind, row.state]), [
        ['founder', 'pending'], ['ack', 'pending'], ['founder', 'pending'], ['phone', 'open'],
      ])
      assert.equal((await fetch(url)).status, 405)
      assert.equal((await fetch(new URL('/early-access.sqlite', url))).status, 404)
    } finally {
      db.close()
    }
  })
})

test('private backups reopen independently and never overwrite a previous snapshot', () => {
  const dir = privateDir()
  const backups = privateDir()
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
  const [first] = readdirSync(backups).filter(name => Number.isFinite(snapshotTime(name)))
  store.save(validate({ ...details, contact: 'another@example.test' }).fields)
  assert.equal(snapshot(backups), 0)
  assert.equal(readdirSync(backups).filter(name => Number.isFinite(snapshotTime(name))).length, 2)
  const copy = new DatabaseSync(databasePath(join(backups, first)), { readOnly: true })
  try {
    assert.deepEqual(copy.prepare('SELECT contact FROM requests').all().map(row => row.contact), ['owner@example.test'])
  } finally {
    copy.close()
  }
})

test('unavailable storage returns failure without paths or submitted data', async () => {
  const dir = privateDir()
  writeFileSync(databasePath(dir), 'unusable test database')
  await withApi(dir, async post => {
    const response = await post(details)
    assert.equal(response.status, 503)
    assert.deepEqual(await response.json(), { ok: false })
  })
})

const settings = {
  token: 'synthetic', from: 'sender@example.test', founder: 'founder@example.test', reply: 'reply@example.test',
}
const accepted = () => Response.json({ id: 'synthetic-id' })

function mailFixture(t) {
  const dir = privateDir()
  const store = sqliteStore(dir, { production: true })
  store.save(validate(details).fields)
  const db = openPilotDatabase(dir)
  t.after(() => db.close())
  return { db, store, dir, jobs: () => db.prepare('SELECT * FROM pilot_jobs ORDER BY rowid').all() }
}

test('additive migration preserves old requests and never backfills notifications', t => {
  const dir = privateDir()
  const db = new DatabaseSync(databasePath(dir))
  t.after(() => db.close())
  db.exec(`CREATE TABLE requests (contact TEXT PRIMARY KEY, first_name TEXT NOT NULL,
    business_name TEXT NOT NULL, blocker TEXT, created_utc TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP) STRICT;
    INSERT INTO requests VALUES ('owner@example.test','Old','Old Works',NULL,'2026-01-01')`)
  const store = sqliteStore(dir)
  assert.equal(store.save(validate(details).fields), false)
  assert.equal(db.prepare('SELECT count(*) AS n FROM pilot_jobs').get().n, 0)
  assert.equal(db.prepare('SELECT first_name FROM requests').get().first_name, 'Old')
  assert.ok(store.save(validate({ ...details, contact: 'new@example.test' }).fields))
  assert.equal(db.prepare('SELECT count(*) AS n FROM pilot_jobs').get().n, 2)
})

test('failure on the second job rolls back the request and founder alert', async t => {
  const dir = privateDir()
  const db = openPilotDatabase(dir)
  t.after(() => db.close())
  db.exec(`CREATE TRIGGER fail_ack BEFORE INSERT ON pilot_jobs WHEN NEW.kind='ack'
    BEGIN SELECT RAISE(ABORT, 'synthetic'); END`)
  await withApi(dir, async post => {
    assert.equal((await post(details)).status, 503)
    for (const table of ['requests', 'pilot_jobs']) {
      assert.equal(db.prepare('SELECT count(*) AS n FROM ' + table).get().n, 0)
    }
    db.exec('DROP TRIGGER fail_ack')
    assert.equal((await post(details)).status, 200)
    assert.equal(db.prepare('SELECT count(*) AS n FROM pilot_jobs').get().n, 2)
  })
})

test('two API processes racing on one new email commit only one pair of jobs', async t => {
  const dir = privateDir()
  await withApi(dir, a => withApi(dir, async b => {
    const results = await Promise.all([a(details), b(details)])
    assert.deepEqual(results.map(r => r.status), [200, 200])
  }))
  const db = openPilotDatabase(dir)
  t.after(() => db.close())
  assert.deepEqual(db.prepare('SELECT kind FROM pilot_jobs ORDER BY rowid').all().map(r => r.kind), ['founder', 'ack'])
})

test('one alert per new request, email-only acknowledgement, private phone task and concurrent workers', async t => {
  const { db, store, jobs, dir } = mailFixture(t)
  assert.equal(store.save(validate(details).fields), false)
  store.save(validate({ ...details, contact: '9876543210' }).fields)
  const other = openPilotDatabase(dir)
  t.after(() => other.close())
  const calls = []
  async function transport(url, options) {
    calls.push({ url, options, body: JSON.parse(options.body) })
    return accepted()
  }
  await Promise.all([db, other, db, other].map(conn => processNext(conn, settings, transport)))
  assert.equal(calls.length, 3)
  assert.deepEqual(calls.map(c => c.body.to[0]), [settings.founder, 'owner@example.test', settings.founder])
  assert.equal(new Set(calls.map(c => c.options.headers['Idempotency-Key'])).size, 3)
  for (const { url, options, body } of calls) {
    assert.equal(url, 'https://api.resend.com/emails')
    assert.equal(options.method, 'POST')
    assert.equal(body.reply_to, settings.reply)
    assert.equal(body.from, settings.from)
    assert.doesNotMatch(body.subject, /@|98765|आशा|Sample/i)
    assert.doesNotMatch(body.text, /meeting|booked|delivered/i)
  }
  assert.deepEqual(jobs().map(j => j.state), ['accepted', 'accepted', 'accepted', 'open'])
  assert.equal(jobs()[3].attempts, 0)
})

test('outage, restart, delayed recovery and stable idempotency key', async t => {
  const { db, jobs, dir } = mailFixture(t)
  let clock = 1000
  const options = { now: () => clock }
  const attempts = []
  const send = async (_, request) => {
    attempts.push(request)
    return attempts.length === 1 ? new Response(null, { status: 503 }) : accepted()
  }
  await processNext(db, settings, send, options)
  assert.equal(jobs()[0].state, 'pending')
  const restarted = openPilotDatabase(dir)
  t.after(() => restarted.close())
  await processNext(restarted, settings, send, options)
  assert.equal(await processNext(restarted, settings, send, options), false)
  clock += 60_000
  await processNext(restarted, settings, send, options)
  assert.equal(attempts.length, 3)
  assert.equal(attempts[0].headers['Idempotency-Key'], attempts[2].headers['Idempotency-Key'])
  assert.equal(attempts[0].body, attempts[2].body)
  assert.equal(jobs()[0].provider_id, 'synthetic-id')
  assert.equal(jobs()[0].attempts, 2)
})

test('timeout, interrupted claim and permanent rejection require private review', async t => {
  const { db, jobs } = mailFixture(t)
  const options = { now: () => 1000, timeoutMs: 5 }
  const timeout = async (_, { signal }) => {
    await new Promise(resolve => setTimeout(resolve, 15))
    signal.throwIfAborted()
    return accepted()
  }
  await processNext(db, settings, timeout, options)
  await processNext(db, settings, async () => new Response(null, { status: 422 }), options)
  assert.deepEqual(jobs().map(j => j.reason), ['uncertain', 'http-422'])
  assert.equal(await processNext(db, settings, accepted), false)
  const id = jobs()[0].id
  assert.equal(retryVerifiedUnsent(db, id, 2000), 1)
  assert.equal(retryVerifiedUnsent(db, id, 2000), 0)
  db.prepare("UPDATE pilot_jobs SET state='sending', due=3000 WHERE id=?").run(id)
  assert.equal(await processNext(db, settings, accepted, { now: () => 4000 }), false)
  assert.equal(jobs()[0].reason, 'interrupted')
  assert.equal(retryVerifiedUnsent(db, id, 4000), 1)
  await processNext(db, settings, accepted, { now: () => 5000 })
  assert.equal(jobs()[0].state, 'accepted')
})

test('rate limits, retry exhaustion and expired deduplication window', async t => {
  const { db, jobs } = mailFixture(t)
  let clock = 1000
  const options = { now: () => clock }
  const limited = async () => new Response(null, { status: 429, headers: { 'Retry-After': '120' } })
  await processNext(db, settings, limited, options)
  assert.equal(jobs()[0].due, 121000)
  await processNext(db, settings, limited, options)
  for (let i = 0; i < 4; i++) {
    clock = jobs()[0].due
    await processNext(db, settings, limited, options)
    await processNext(db, settings, limited, options)
  }
  assert.equal(jobs()[0].attempts, 5)
  assert.equal(jobs()[0].reason, 'attempt-limit')
  assert.equal(retryVerifiedUnsent(db, jobs()[0].id, clock), 0)
  db.prepare("UPDATE pilot_jobs SET state='pending', attempts=1 WHERE kind='ack'").run()
  clock += 24 * 3600_000
  assert.equal(await processNext(db, settings, accepted, options), false)
  assert.equal(jobs()[1].reason, 'retry-window')
  assert.equal(retryVerifiedUnsent(db, jobs()[1].id, clock), 0)
})

test('live delivery disabled in local and test contexts, inspection refuses redirected output', async t => {
  const dir = privateDir()
  sqliteStore(dir).save(validate(details).fields)
  const db = openPilotDatabase(dir)
  t.after(() => db.close())
  assert.equal(await processNext(db, settings, accepted), false)
  const env = { PILOT_DATA_DIR: dir, RESEND_API_KEY: settings.token, MAIL_FROM: settings.from,
    FOUNDER_EMAIL: settings.founder, REPLY_TO: settings.reply }
  assert.throws(() => workerSettings(env))
  assert.throws(() => workerSettings({ ...env, NODE_ENV: 'test' }))
  assert.throws(() => workerSettings({ ...env, NODE_ENV: 'production', NODE_TEST_CONTEXT: 'child-v8' }))
  assert.throws(() => workerSettings({ ...env, NODE_ENV: 'production', REPLY_TO: '' }))
  assert.equal(workerSettings({ ...env, NODE_ENV: 'production' }).directory, dir)
  const result = spawnSync(process.execPath, ['scripts/pilot-queue.mjs'], {
    env: { ...process.env, PILOT_DATA_DIR: dir }, windowsHide: true, encoding: 'utf8',
  })
  assert.equal(result.status, 1)
  assert.doesNotMatch(result.stdout + result.stderr, /owner@|Sample Works/i)
})

test('worker entry point refuses development and test runs before opening storage', () => {
  const dir = privateDir()
  for (const NODE_ENV of ['development', 'test']) {
    const result = spawnSync(process.execPath, ['server/worker.mjs'], {
      windowsHide: true, encoding: 'utf8',
      env: { ...process.env, NODE_ENV, PILOT_DATA_DIR: dir, RESEND_API_KEY: 'synthetic-key',
        MAIL_FROM: settings.from, FOUNDER_EMAIL: settings.founder, REPLY_TO: settings.reply },
    })
    assert.equal(result.status, 1)
    assert.doesNotMatch(result.stdout + result.stderr, /synthetic-key|example.test/)
    assert.equal(existsSync(databasePath(dir)), false)
  }
})

function retentionCommand(script, paths, ...args) {
  const result = spawnSync(process.execPath, ['scripts/' + script + '.mjs', ...args], {
    windowsHide: true, encoding: 'utf8',
    env: { ...process.env, PILOT_DATA_DIR: paths.data, PILOT_BACKUP_DIR: paths.backups },
  })
  assert.doesNotMatch(result.stdout + result.stderr, /owner@|9876543210|Sample Works/i)
  return result.status
}

function retentionFixture() {
  return storagePaths({ PILOT_DATA_DIR: privateDir(), PILOT_BACKUP_DIR: privateDir() })
}

function snapshot(paths) {
  assert.equal(retentionCommand('backup-requests', paths), 0)
  return readdirSync(paths.backups).find(name => Number.isFinite(snapshotTime(name)))
}

test('expiry uses the original submission, including phone tasks and duplicate submissions', t => {
  const paths = retentionFixture()
  const store = sqliteStore(paths.data)
  const phone = validate({ ...details, contact: '9876543210' }).fields
  store.save(phone)
  const db = openPilotDatabase(paths.data)
  t.after(() => db.close())
  const original = Date.parse('2026-01-01T00:00:00Z')
  db.exec("UPDATE requests SET created_utc='2026-01-01 00:00:00'")
  assert.equal(store.save(phone), false)
  store.save(validate(details).fields)
  db.prepare("UPDATE requests SET created_utc='2026-01-01 00:00:01' WHERE contact=?").run('owner@example.test')
  assert.equal(runRetention(paths, original + 90 * day - 1).requests, 0)
  assert.equal(runRetention(paths, original + 90 * day).requests, 1)
  assert.deepEqual(db.prepare('SELECT kind FROM pilot_jobs ORDER BY rowid').all().map(j => j.kind), ['founder', 'ack'])
  assert.equal(runRetention(paths, original + 90 * day + 1000).requests, 1)
  assert.equal(db.prepare('SELECT count(*) AS n FROM pilot_jobs').get().n, 0)
})

test('startup and daily timer both expire records while preserving fresh requests', t => {
  const paths = retentionFixture()
  const store = sqliteStore(paths.data)
  const db = openPilotDatabase(paths.data)
  t.after(() => db.close())
  store.save(validate(details).fields)
  db.exec("UPDATE requests SET created_utc=datetime('now','-91 days')")
  let tick
  scheduleRetention(paths, (fn, interval) => {
    assert.equal(interval, 86_400_000)
    tick = fn
  })
  assert.ok(store.save(validate(details).fields))
  db.exec("UPDATE requests SET created_utc=datetime('now','-91 days')")
  store.save(validate({ ...details, contact: 'fresh@example.test' }).fields)
  tick()
  assert.deepEqual(db.prepare('SELECT contact FROM requests').all().map(r => r.contact), ['fresh@example.test'])
})

test('backup expiry uses creation timestamp, skips unrelated files and refuses unsafe paths', () => {
  const paths = retentionFixture()
  sqliteStore(paths.data).save(validate(details).fields)
  const name = snapshot(paths)
  const timestamp = snapshotTime(name)
  assert.ok(Number.isFinite(timestamp))
  const dir = join(paths.backups, name)
  const unrelated = join(dir, 'unrelated.txt')
  writeFileSync(unrelated, 'test')
  writeFileSync(join(dir, 'snapshot.partial'), 'test')
  assert.equal(runRetention(paths, timestamp + 30 * day - 1).backups, 0)
  assert.ok(existsSync(databasePath(dir)))
  assert.equal(runRetention(paths, timestamp + 30 * day).backups, 2)
  assert.ok(existsSync(unrelated))
  assert.ok(!existsSync(databasePath(dir)))
  assert.equal(runRetention(paths, timestamp + 31 * day).backups, 0)
  assert.throws(() => storagePaths({ PILOT_DATA_DIR: dir, PILOT_BACKUP_DIR: paths.backups }))
  assert.equal(retentionCommand('restore-requests', { ...paths, data: privateDir() }, '../' + name), 1)
})

test('verified deletion survives recovery, expires stale leads and holds unsent mail', t => {
  const paths = retentionFixture()
  const store = sqliteStore(paths.data, { production: true })
  for (const contact of ['owner@example.test', 'other@example.test', '9876543210']) {
    store.save(validate({ ...details, contact }).fields)
  }
  const db = openPilotDatabase(paths.data)
  t.after(() => db.close())
  db.exec("UPDATE requests SET created_utc=datetime('now','-91 days') WHERE contact LIKE '+%'")
  const name = snapshot(paths)
  assert.throws(() => openPilotDatabase(join(paths.backups, name)))
  assert.throws(() => deleteVerified(paths, 'owner@example.test', false))
  assert.equal(retentionCommand('delete-request', paths), 1)
  assert.equal(deleteVerified(paths, 'owner@example.test', true), 1)
  assert.equal(db.prepare("SELECT count(*) AS n FROM pilot_jobs WHERE contact='owner@example.test'").get().n, 0)
  assert.equal(retentionCommand('restore-requests', paths, name), 1)
  const target = { ...paths, data: privateDir() }
  assert.equal(retentionCommand('restore-requests', target, name), 0)
  const copy = openPilotDatabase(target.data)
  t.after(() => copy.close())
  assert.deepEqual(copy.prepare('SELECT contact FROM requests').all().map(r => r.contact), ['other@example.test'])
  assert.deepEqual(copy.prepare('SELECT state FROM pilot_jobs').all().map(r => r.state), ['review', 'review'])
  assert.equal(retentionCommand('restore-requests', target, name), 1)
  assert.equal(retentionCommand('expire-requests', target), 0)
})

test('missing or mismatched ledger blocks restoration and raw backups cannot serve mail', () => {
  const paths = retentionFixture()
  sqliteStore(paths.data).save(validate(details).fields)
  const name = snapshot(paths)
  const target = { ...paths, data: privateDir() }
  const ledger = join(paths.backups, 'removals.sqlite')
  const other = retentionFixture()
  runRetention(other)
  unlinkSync(ledger)
  assert.throws(() => runRetention(paths))
  assert.equal(retentionCommand('restore-requests', target, name), 1)
  assert.deepEqual(readdirSync(target.data), [])
  copyFileSync(join(other.backups, 'removals.sqlite'), ledger)
  assert.equal(retentionCommand('restore-requests', { ...paths, data: privateDir() }, name), 1)
  assert.throws(() => runRetention(paths))
})

test('production API clears expired requests and backups before serving, without sending', async t => {
  const paths = retentionFixture()
  sqliteStore(paths.data).save(validate(details).fields)
  const db = openPilotDatabase(paths.data)
  t.after(() => db.close())
  db.exec("UPDATE requests SET created_utc=datetime('now','-91 days')")
  const expired = join(paths.backups, '2001-01-01T00-00-00.000Z-abc123')
  mkdirSync(expired)
  writeFileSync(join(expired, 'snapshot.partial'), 'synthetic')
  await withApi(paths.data, async post => {
    assert.equal(db.prepare('SELECT count(*) AS n FROM requests').get().n, 0)
    assert.equal(db.prepare('SELECT count(*) AS n FROM pilot_jobs').get().n, 0)
    assert.equal(existsSync(expired), false)
    assert.equal((await post(details)).status, 200)
    assert.equal(db.prepare("SELECT count(*) AS n FROM pilot_jobs WHERE production=1 AND state='pending'").get().n, 2)
  }, paths.backups)
})

test('failed deletion rolls back the removal marker and preserves the record', t => {
  const paths = retentionFixture()
  sqliteStore(paths.data).save(validate(details).fields)
  const db = openPilotDatabase(paths.data)
  t.after(() => db.close())
  db.exec("CREATE TRIGGER refuse_delete BEFORE DELETE ON requests BEGIN SELECT RAISE(ABORT,'test'); END")
  assert.throws(() => deleteVerified(paths, 'owner@example.test', true))
  db.exec('DROP TRIGGER refuse_delete')
  assert.equal(runRetention(paths).requests, 0)
  assert.equal(db.prepare('SELECT count(*) AS n FROM requests').get().n, 1)
  assert.equal(db.prepare('SELECT count(*) AS n FROM pilot_jobs').get().n, 2)
})

test('worker skips expired contacts even before the next daily pass', async t => {
  const { db, jobs } = mailFixture(t)
  db.exec("UPDATE requests SET created_utc=datetime('now','-90 days')")
  assert.equal(await processNext(db, settings, accepted), false)
  assert.deepEqual(jobs().map(job => job.attempts), [0, 0])
})

test('removal markers expire after the backup window, with no raw contact in the ledger', t => {
  const paths = retentionFixture()
  sqliteStore(paths.data).save(validate(details).fields)
  const removed = Date.now()
  deleteVerified(paths, 'owner@example.test', true, removed)
  const ledger = new DatabaseSync(join(paths.backups, 'removals.sqlite'), { readOnly: true })
  t.after(() => ledger.close())
  runRetention(paths, removed + 30 * day - 1)
  const row = ledger.prepare('SELECT * FROM removals').get()
  assert.match(row.fingerprint, /^[a-f0-9]{64}$/)
  assert.doesNotMatch(JSON.stringify(row), /owner@|example.test/)
  runRetention(paths, removed + 30 * day)
  assert.equal(ledger.prepare('SELECT count(*) AS n FROM removals').get().n, 0)
})

import { updateStatus } from '../server/follow-up.mjs'
import { attachLedger } from '../server/retention.mjs'

test('private milestones require confirmation and opt-out survives duplicates and recovery', async t => {
  const paths = retentionFixture()
  const store = sqliteStore(paths.data, { production: true })
  const fields = validate(details).fields
  store.save(fields)
  store.save(validate({ ...details, contact: '9876543210' }).fields)
  const db = openPilotDatabase(paths.data)
  t.after(() => db.close())
  const name = snapshot(paths)
  attachLedger(db, paths.backups)
  const [email, phone] = db.prepare('SELECT id FROM follow_up ORDER BY rowid').all()
  const change = (...args) => updateStatus(db, email.id, ...args)
  assert.throws(() => updateStatus(db, fields.contact, 'closed'))
  assert.throws(() => change('unknown'))
  change('contacted')
  assert.throws(() => change('booked'))
  assert.throws(() => change('attended', 'attendance-verified'))
  change('booked', 'provider-confirmed')
  change('booked', 'provider-confirmed')
  assert.throws(() => change('attended'))
  change('attended', 'attendance-verified')
  change('pilot-agreed')
  change('closed')
  assert.deepEqual(Object.values(db.prepare('SELECT sum(booked),sum(attended) FROM follow_up').get()), [1, 1])
  db.exec("UPDATE pilot_jobs SET state='review',first_attempt=unixepoch()*1000 WHERE kind='ack'")
  change('do-not-contact')
  updateStatus(db, phone.id, 'do-not-contact')
  assert.throws(() => change('new'))
  assert.equal(store.save(fields), false)
  assert.equal(retryVerifiedUnsent(db, db.prepare("SELECT id FROM pilot_jobs WHERE kind='ack'").get().id), 0)
  assert.equal(await processNext(db, settings, () => assert.fail()), false)
  const target = { ...paths, data: privateDir() }
  assert.equal(retentionCommand('restore-requests', target, name), 0)
  const copy = openPilotDatabase(target.data)
  t.after(() => copy.close())
  for (const source of [db, copy]) {
    assert.equal(source.prepare("SELECT count(*) n FROM follow_up WHERE status='do-not-contact'").get().n, 2)
    assert.equal(source.prepare("SELECT count(*) n FROM pilot_jobs WHERE state!='done'").get().n, 0)
  }
  deleteVerified(paths, fields.contact, true)
  assert.equal(db.prepare('SELECT count(*) n FROM follow_up').get().n, 1)
  runRetention(paths, Date.now() + 31 * day)
  assert.equal(db.prepare('SELECT count(*) n FROM vault.stops').get().n, 0)
})

test('anonymous event totals reject private fields and count only first measured inserts', async t => {
  const dir = privateDir()
  const store = sqliteStore(dir, { production: true, measure: true })
  const server = createServer(earlyAccess(store, origin))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const post = (body, path = '/api/events') => fetch(url + path, {
    method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body),
  })
  assert.equal((await fetch(url + '/api/events')).status, 405)
  const names = ['page_view', 'pricing_view', 'demo_started', 'booking_click']
  for (const name of names) assert.equal((await post({ name })).status, 200)
  for (const input of [{ name: 'pilot_request_saved' }, { name: 'booked' }, { name: 'page_view', test: true },
    { name: 'page_view', contact: details.contact }, { name: origin }, { name: 'demo_started', amount: 10 }]) {
    assert.equal((await post(input)).status, 400)
  }
  await post(details, endpoint)
  for (let i = 0; i < 2; i++) await post({ ...details, contact: 'synthetic@example.org' }, endpoint)
  sqliteStore(dir).save(validate({ ...details, contact: 'local@example.org' }).fields)
  const db = openPilotDatabase(dir)
  t.after(() => db.close())
  assert.deepEqual(Object.fromEntries(db.prepare('SELECT name,total FROM pilot_counts').all().map(r => [r.name,r.total])),
    Object.fromEntries([...names, 'pilot_request_saved'].map(name => [name, 1])))
  assert.equal(db.prepare('SELECT sum(booked) n FROM follow_up').get().n, 0)
})

test('staging restart, stuck queue alarm and isolated recovery with sending disabled', async t => {
  const paths = retentionFixture()
  for (let attempt = 0; attempt < 2; attempt++) {
    await withApi(paths.data, async post => {
      assert.equal((await post(details)).status, 200)
    }, paths.backups)
  }
  const db = openPilotDatabase(paths.data)
  t.after(() => db.close())
  const monitor = () => spawnSync(process.execPath, ['ops/task.mjs', 'monitor'], {
    windowsHide: true, encoding: 'utf8', env: { PILOT_DATA_DIR: paths.data },
  })
  assert.equal(monitor().status, 0)
  db.exec("UPDATE requests SET created_utc=datetime('now','-11 minutes')")
  const alarm = monitor()
  assert.equal(alarm.status, 2)
  assert.match(alarm.stderr, /TWERZ_QUEUE_STUCK/)
  assert.doesNotMatch(alarm.stderr, /owner@|Sample Works/)
  const name = snapshot(paths)
  const target = { ...paths, data: privateDir() }
  assert.equal(retentionCommand('restore-requests', target, name), 0)
  const restored = openPilotDatabase(target.data)
  t.after(() => restored.close())
  assert.equal(restored.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
  assert.deepEqual(restored.prepare('SELECT id,status FROM follow_up').all(),
    db.prepare('SELECT id,status FROM follow_up').all())
  assert.equal(restored.prepare('SELECT count(*) n FROM requests').get().n, 1)
  assert.equal(restored.prepare("SELECT count(*) n FROM pilot_jobs WHERE state='review'").get().n, 2)
  assert.equal(db.prepare("SELECT count(*) n FROM pilot_jobs WHERE state='pending'").get().n, 2)
  const disabled = spawnSync(process.execPath, ['ops/task.mjs', 'worker'], {
    windowsHide: true, env: { NODE_ENV: 'test', PILOT_DATA_DIR: target.data },
  })
  assert.equal(disabled.status, 1)
})

test('offline migration requires an empty first install or a matching pre-upgrade snapshot', () => {
  const paths = retentionFixture()
  const migrate = arg => spawnSync(process.execPath, ['ops/migrate.mjs', arg], {
    windowsHide: true, env: { PILOT_DATA_DIR: paths.data, PILOT_BACKUP_DIR: paths.backups },
  }).status
  assert.equal(migrate('--initialize'), 0)
  const store = sqliteStore(paths.data)
  store.save(validate(details).fields)
  assert.equal(migrate('--initialize'), 1)
  assert.equal(migrate('missing'), 1)
  const first = snapshot(paths)
  assert.equal(migrate(first), 0)
  store.save(validate({ ...details, contact: 'second@example.test' }).fields)
  assert.equal(migrate(first), 1)
  const db = openPilotDatabase(paths.data)
  try {
    assert.equal(db.prepare('SELECT count(*) n FROM requests').get().n, 2)
  } finally {
    db.close()
  }
})
