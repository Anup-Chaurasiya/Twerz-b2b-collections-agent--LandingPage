import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { build } from 'esbuild'
import config from '../wrangler.json' with { type: 'json' }
import { command } from './d1-command.mjs'
import { runScheduled } from '../server/d1-mail.mjs'
import { d1Store } from '../server/d1.mjs'
import worker from '../server/cloudflare.mjs'

process.env.WRANGLER_SEND_METRICS = 'false'
process.env.WRANGLER_HIDE_BANNER = 'true'
const path = mkdtempSync(join(tmpdir(), 'landing-d1-'))
process.env.WRANGLER_LOG_PATH = join(path, 'logs')
const local = (...args) => {
  execFileSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js',
    'd1', ...args, '--local', '--persist-to', path], { stdio: 'pipe' })
}
const fixture = { firstName: 'Test', businessName: 'Sample', contact: 'Synthetic@Example.org' }
const endpoint = '/api/early-access'
const origin = 'https://twerz.com'
const post = body => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
let dev
try {
  const seed = join(path, 'legacy.sql')
  writeFileSync(seed, `
    INSERT INTO requests(contact,first_name,business_name,created_utc) VALUES
      ('old@example.test','Test','Sample',datetime('now','-1 day')),
      ('stop@example.test','Test','Sample',datetime('now','-2 days'));
    UPDATE follow_up SET status='do-not-contact' WHERE contact='stop@example.test';
    INSERT INTO pilot_jobs(id,contact,kind,state,production)
      VALUES ('legacy','old@example.test','founder','pending',1);
    INSERT INTO pilot_counts VALUES('page_view',5);
    CREATE TABLE before_upgrade AS SELECT id,contact,created_utc,status FROM requests JOIN follow_up USING(contact);
  `)
  local('execute', 'DB', '--file', 'migrations/0001_legacy.sql')
  local('execute', 'DB', '--file', seed)
  local('migrations', 'apply', 'DB')
  assert.equal(config.workers_dev, false)
  assert.equal(config.preview_urls, false)
  const bundle = await build({ entryPoints:[config.main], bundle:true, format:'esm', write:false })
  const { directory, run_worker_first, ...assetConfig } = config.assets
  const { name, ...limit } = config.ratelimits[0]
  dev = new Miniflare(convertV4MiniflareOptions({
    modules:true, script:bundle.outputFiles[0].text, cf:false,
    compatibilityDate:config.compatibility_date, compatibilityFlags:config.compatibility_flags,
    bindings:{...config.vars, PAUSED:'false', MEASURE:'true', MAIL_ENABLED:'false'},
    ratelimits:{[name]:limit},
    assets:{directory,run_worker_first,assetConfig,routerConfig:{has_user_worker:true}},
    resourcePersistencePath:join(path,'v3'),
    d1Databases:{DB:config.d1_databases[0].database_id},
  }))
  const request = (route, options) => dev.dispatchFetch(origin + route, options)
  for (const url of ['/', '/product/', '/pricing/', '/about/', '/resources/', '/twerz-invoice-tracker.xlsx', '/payment-reminder-messages/', '/outstanding-invoice-tracker/', '/privacy/', '/contact/', '/terms/', '/robots.txt']) {
    assert.equal((await request(url)).status, 200, url)
  }
  for (const url of ['/missing', '/admin', '/admin/', '/api/private', '/.env', '/LAUNCH_STATUS.md']) {
    assert.equal((await request(url)).status, 404, url)
  }
  const htmlRequest = { headers: { Accept: 'text/html' } }
  const missing = await request('/missing-page', htmlRequest)
  assert.equal(missing.status, 404)
  assert.match(await missing.text(), /Page not found/)
  const apiMiss = await request('/api/unknown', htmlRequest)
  assert.equal(apiMiss.status, 404)
  assert.match(apiMiss.headers.get('content-type'), /json/)
  assert.equal((await request(endpoint)).status, 405)
  const alternate = await dev.dispatchFetch('https://other.example/api/early-access', post(fixture))
  assert.equal(alternate.status,404)
  assert.equal(alternate.headers.get('cache-control'),'no-store')
  assert.equal((await request(endpoint, { method:'POST', body:'invalid' })).status,415)
  assert.equal((await request(endpoint, post({}))).status, 422)
  assert.equal((await request(endpoint, post('x'.repeat(5000)))).status, 413)
  const send = data => request(endpoint, post(data))
  // Consume each Miniflare stream immediately, even while the other retries are pending.
  const expectSaved = async data => {
    const response = await send(data)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.deepEqual(await response.json(), {ok:true})
  }
  await Promise.all(Array.from({length: 8}, () => expectSaved(fixture)))
  await expectSaved({...fixture, contact:'synthetic@example.org'})
  assert.equal((await send({...fixture, contact:'9876543210'})).status, 200)
  assert.equal((await send({...fixture, contact:'+91 98765 43210'})).status, 200)
  let limited = false
  for (let i=0;i<22;i++) {
    if ((await send({})).status===429) { limited = true; break }
  }
  assert.ok(limited)
  assert.equal((await request('/')).status, 200)
  console.log('Worker assets, API, rate limits and racing retries passed')
  const DB = await dev.getD1Database('DB')
  const rows = async (sql,...args) => (await DB.prepare(sql).bind(...args).all()).results
  const scalar = sql => DB.prepare(sql).first('n')
  const cli = (...args) => rows(...command(args))
  assert.equal(await scalar('SELECT count(*) n FROM requests'),4)
  assert.equal(await scalar('SELECT count(DISTINCT contact) n FROM requests'),4)
  assert.equal(await scalar(`SELECT count(*) n FROM before_upgrade JOIN
    (SELECT id,contact,created_utc,status FROM requests JOIN follow_up USING(contact))
    USING(id,contact,created_utc,status)`),2)
  assert.equal(await scalar("SELECT count(*) n FROM pilot_jobs WHERE state='pending'"),4)
  assert.equal(await scalar("SELECT count(*) n FROM pilot_jobs WHERE kind='phone' AND state='open'"),1)
  assert.equal(await scalar("SELECT total n FROM pilot_counts WHERE name='pilot_request_saved'"),2)
  assert.equal(await scalar("SELECT total n FROM pilot_counts WHERE name='page_view'"),5)
  console.log('D1 migration, IDs, dates, suppression, pending jobs and totals passed')
  const env = { DB, MAIL_ENABLED:'true', RESEND_API_KEY:'fixture', MAIL_FROM:'from@example.test',
    FOUNDER_EMAIL:'founder@example.test', REPLY_TO:'reply@example.test' }
  const sent = new Set()
  const accept = async (_, options) => {
    const key = options.headers['Idempotency-Key']
    if (sent.has(key)) throw new Error()
    sent.add(key)
    return Response.json({ id: crypto.randomUUID() })
  }
  await runScheduled({DB}, accept)
  assert.equal(sent.size,0)
  const leads = await cli('requests')
  const phone = leads.find(r => r.contact.startsWith('+')).id
  assert.throws(() => command(['status',phone,'booked']))
  await cli('status',phone,'booked','provider-confirmed')
  await cli('status',phone,'attended','attendance-verified')
  assert.equal((await cli('counts')).find(r=>r.name==='attended').total,1)
  await cli('status',phone,'do-not-contact')
  assert.equal((await cli('status',phone,'new')).length,0)
  await Promise.all([runScheduled(env,accept),runScheduled(env,accept)])
  await runScheduled(env,accept)
  assert.equal(sent.size,2)
  assert.equal((await cli('queue')).filter(r=>r.state==='accepted').length,2)
  assert.equal(await scalar("SELECT count(*) n FROM pilot_jobs WHERE id='legacy' AND state='pending'"),1)
  const save = contact => d1Store(DB,false).save({...fixture,contact})
  await save('+919876543211')
  let key
  await runScheduled(env, async (_,options) => {
    key = options.headers['Idempotency-Key']
    return new Response(null,{status:503})
  })
  assert.equal(await scalar("SELECT count(*) n FROM requests"),5)
  const later = Date.now()+120000
  let secondKey
  await runScheduled(env,async (_,options) => {
    secondKey = options.headers['Idempotency-Key']
    throw new Error()
  },()=>later)
  assert.equal(secondKey,key)
  const [failed] = await cli('failed')
  assert.equal(failed.reason,'uncertain')
  assert.equal('pilot/'+failed.id,key)
  await cli('retry-verified-unsent',failed.id)
  await rows("UPDATE pilot_jobs SET state='sending',due=0 WHERE id=?",failed.id)
  await runScheduled(env,accept)
  assert.equal((await cli('failed'))[0].reason,'interrupted')
  await rows("UPDATE pilot_jobs SET state='pending',first_attempt=1 WHERE id=?",failed.id)
  await runScheduled(env,accept)
  assert.equal((await cli('failed'))[0].reason,'retry-window')
  assert.equal((await cli('retry-verified-unsent',failed.id)).length,0)
  await cli('resolve',failed.id)
  await cli('delete',phone,'verified-owner')
  assert.equal(await scalar("SELECT count(*) n FROM removal_log"),2)
  await save('expire@example.test')
  await rows("UPDATE requests SET created_utc=datetime('now','-90 days') WHERE contact='expire@example.test'")
  await runScheduled(env,accept)
  assert.equal(sent.size,2)
  assert.equal(await scalar("SELECT count(*) n FROM pilot_jobs WHERE contact='expire@example.test'"),0)
  console.log('Scheduled claims, outage, retries, review, expiry and private commands passed')

  const context = { DB, SITE_ORIGIN:origin, MEASURE:'true', LIMITER:{ limit:async()=>({success:true}) } }
  const call = (route,data,source=origin) => {
    const init = post(data)
    init.headers.Origin = source
    return worker.fetch(new Request(origin+route,init),context)
  }
  assert.equal((await call(endpoint,fixture,'https://other.test')).status,403)
  context.PAUSED = 'true'
  assert.equal((await call(endpoint,fixture)).status,503)
  await call('/api/events',{name:'booking_click'})
  assert.equal(await scalar("SELECT count(*) n FROM pilot_counts WHERE name='booking_click'"),0)
  context.PAUSED = 'false'
  assert.equal((await call('/api/events',{name:'booking_click',url:'private'})).status,400)
  assert.equal((await call('/api/events',{name:'pilot_request_saved'})).status,400)
  assert.equal((await call('/api/events',{name:'booking_click'})).status,200)
  assert.equal(await scalar("SELECT total n FROM pilot_counts WHERE name='booking_click'"),1)
  await rows(`CREATE TRIGGER quota BEFORE INSERT ON pilot_jobs WHEN NEW.kind='ack'
    BEGIN SELECT RAISE(ABORT,'quota'); END`)
  const retry = {...fixture,contact:'rollback@example.org'}
  assert.equal((await call(endpoint,retry)).status,503)
  assert.equal(await scalar("SELECT count(*) n FROM requests WHERE contact='rollback@example.org'"),0)
  assert.equal(await scalar("SELECT total n FROM pilot_counts WHERE name='pilot_request_saved'"),2)
  await rows('DROP TRIGGER quota')
  assert.equal((await call(endpoint,retry)).status,200)
  context.DB = null
  assert.equal((await call(endpoint,fixture)).status,503)
  assert.equal((await call('/api/events',{name:'page_view'})).status,200)
  console.log('Conversion boundaries, quota rollback and database failure passed')
  for (let i=0;i<6;i++) await save(`batch${i}@example.test`)
  await runScheduled(env,accept)
  assert.equal(sent.size,12)
  assert.equal(await scalar("SELECT count(*) n FROM pilot_jobs WHERE dispatch=1 AND state='pending'"),4)
  console.log('Ten-job scheduled batch limit passed')
} finally {
  await dev?.dispose()
  rmSync(path, { recursive: true, force: true })
}
