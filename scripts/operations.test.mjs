import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readdirSync } from 'node:fs'
import { copyDaily } from './archive-copy.mjs'
import { manualBackup } from './manual-d1.mjs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { build } from 'esbuild'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { isolatedD1, migrateLocal } from './isolated-d1.mjs'
import config from '../wrangler.backup.json' with { type: 'json' }
import landing from '../wrangler.json' with { type: 'json' }
import lifecycle from '../ops/cloudflare/lifecycle.json' with { type: 'json' }
import { check } from '../ops/cloudflare/backup.mjs'
import { day, inventory, openArchive, prefix, snapshot } from '../ops/cloudflare/archive.mjs'
import { guardSQL, restore } from '../ops/cloudflare/restore.mjs'
import { d1Store } from '../server/d1.mjs'
import { runScheduled } from '../server/d1-mail.mjs'
import { command } from './d1-command.mjs'

const root = mkdtempSync(join(tmpdir(), 'ops-'))
process.env.WRANGLER_LOG_PATH = join(root, 'logs')
process.env.WRANGLER_SEND_METRICS = 'false'
process.env.WRANGLER_HIDE_BANNER = 'true'
let source, isolated
try {
  assert.deepEqual(config.d1_databases, landing.d1_databases)
  assert.ok(!landing.r2_buckets && !config.routes && !config.workers_dev && !config.preview_urls)
  assert.equal(lifecycle.rules[0].deleteObjectsTransition.condition.maxAge, 30*day/1000)
  const path = join(root,'a')
  const recovery = join(root,'b')
  migrateLocal(path)
  const bundle = await build({entryPoints:[config.main],bundle:true,format:'esm',write:false})
  const bindings = { BACKUP_KEY:Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64'),
    MONITOR_URL:'https://fixture.invalid/', ACCOUNT_ID:'fixture', ANALYTICS_TOKEN:'fixture' }
  source = new Miniflare(convertV4MiniflareOptions({
    modules:true,script:bundle.outputFiles[0].text,cf:false,
    compatibilityDate:config.compatibility_date, compatibilityFlags:config.compatibility_flags,resourcePersistencePath:join(path,'v3'),
    d1Databases:{DB:config.d1_databases[0].database_id},
    r2Buckets:{VAULT:config.r2_buckets[0].bucket_name},
    bindings,
    outboundService: async request => {
      return mock(request.url,{body:await request.text()})
    },
  }))
  const DB = await source.getD1Database('DB')
  const VAULT = await source.getR2Bucket('VAULT')
  const env = { DB, VAULT, ...bindings }
  const sql = (query,...args) => DB.prepare(query).bind(...args)
  const cli = (...args) => sql(...command(args)).all()
  let report
  let reads = 1
  const mock = async (url, init) => {
    if (url === env.MONITOR_URL) {
      report = JSON.parse(init.body)
      return new Response(null)
    }
    assert.equal(url,'https://api.cloudflare.com/client/v4/graphql')
    return Response.json({data:{viewer:{accounts:[{
      d1AnalyticsAdaptiveGroups:[{sum:{rowsRead:reads,rowsWritten:1}}],
      workersInvocationsAdaptive:[{sum:{requests:1,errors:0}}],
      landing:[{quantiles:{cpuTimeP99:500}}],
    }]}}})
  }
  const empty = await check(env,mock)
  assert.ok(empty.includes('empty') && empty.includes('missing'))
  assert.ok((await check({...env,VAULT:null},mock)).includes('inventory-failed'))
  assert.ok((await check({...env,ANALYTICS_TOKEN:''},mock)).includes('metrics-unavailable'))
  await assert.rejects(check({...env,MONITOR_URL:''},mock))
  const store = d1Store(DB,true)
  const save = contact => store.save({firstName:'Fixture',businessName:'Sample',contact})
  for (const name of ['keep','remove','stop','expire','accepted']) await save(name+'@example.test')
  await save('+919876543210')
  await sql("UPDATE requests SET created_utc=datetime('now','-89 days') WHERE contact='expire@example.test'").run()
  await sql("UPDATE pilot_jobs SET state='accepted',attempts=1,provider_id='synthetic' WHERE contact='accepted@example.test'").run()
  const id = name => sql("SELECT id FROM follow_up WHERE contact=?",name+'@example.test').first('id')
  await cli('status',await id('keep'),'booked','provider-confirmed')
  await store.count('booking_click')
  const manual = await manualBackup(root, env.BACKUP_KEY, async query => (await sql(query).all()).results)
  assert.equal(Date.parse(manual.deleteBy), manual.created + 30 * day)
  assert.ok(readdirSync(root).includes('landing-' + manual.created + '.bin'))
  assert.ok((await check({...env,BACKUP_KEY:''},mock)).includes('export-failed'))
  const scheduled = await source.getWorker()
  report = null
  const outcome = await scheduled.scheduled({cron:config.triggers.crons[0]})
  assert.equal(outcome.outcome,'ok')
  assert.deepEqual(report.alerts,[])
  assert.ok(report.metrics.lastGood && !JSON.stringify(report).includes('@'))
  await check(env,mock)
  const objects = await VAULT.list({prefix})
  assert.equal(objects.objects.length,1)
  const key = objects.objects[0].key
  const bytes = new Uint8Array(await (await VAULT.get(key)).arrayBuffer())
  assert.ok(!new TextDecoder().decode(bytes).includes('example.test'))
  const data = await openArchive(bytes,env.BACKUP_KEY)
  assert.equal(data.leads.length,6)
  assert.equal(data.jobs.length,12)
  assert.ok(data.leads.every(row => row.consent==='early-access-only'))
  const corrupt = bytes.slice()
  corrupt[corrupt.length-1] ^= 1
  await assert.rejects(openArchive(corrupt,env.BACKUP_KEY))
  await assert.rejects(openArchive(bytes,env.BACKUP_KEY,data.created+30*day))
  const copy = mkdtempSync(join(root,'copy-'))
  await copyDaily(copy,env.BACKUP_KEY,()=>bytes,data.created)
  await copyDaily(copy,env.BACKUP_KEY,()=>{throw new Error()},data.created)
  assert.equal(readdirSync(copy).length,1)
  await assert.rejects(copyDaily(copy,env.BACKUP_KEY,()=>bytes,data.created+30*day))
  assert.equal(readdirSync(copy).length,0)
  console.log('Private encrypted R2, empty/failed alerts, daily deduplication and tamper rejection passed')

  await cli('delete',await id('remove'),'verified-owner')
  await cli('status',await id('stop'),'do-not-contact')
  await save('after@example.test')
  isolated = isolatedD1(recovery)
  const target = await isolated.getD1Database('DB')
  const now = data.created+day
  const guard = await sql(guardSQL).first()
  await assert.rejects(restore(target,bytes,env.BACKUP_KEY,guard,now))
  guard.checked = now
  await assert.rejects(restore(target,bytes,env.BACKUP_KEY,{...guard,id:'other'},now))
  const result = await restore(target,bytes,env.BACKUP_KEY,guard,now)
  assert.deepEqual(result,{leads:4,contacts:4,jobs:8,pending:3,enabled:0,suppressed:1,newerOrMissing:2,absentAtSource:0})
  await assert.rejects(restore(target,bytes,env.BACKUP_KEY,guard,now))
  const restored = await snapshot(target)
  assert.ok(!restored.leads.some(row => /^(remove|expire)@/.test(row.contact)))
  assert.ok(restored.leads.every(row => data.leads.some(old => old.id===row.id && old.created_utc===row.created_utc)))
  assert.equal(restored.leads.filter(row=>row.booked).length,1)
  assert.equal(restored.jobs.filter(row=>row.provider_id==='synthetic').length,2)
  assert.ok(restored.jobs.every(job=>data.jobs.some(old=>old.id===job.id && old.lead_id===job.lead_id)))
  assert.deepEqual(restored.counts,data.counts)
  let calls = 0
  await runScheduled({DB:target},async()=>{ calls++ })
  assert.equal(calls,0)
  assert.equal(await target.prepare("SELECT count(*) n FROM pilot_jobs WHERE dispatch=1").first('n'),0)
  console.log('Isolated restore, expiry, deletion, suppression, delta detection and mail hold passed')

  await sql("UPDATE event_budget SET used=4999,event='page_view'").run()
  await Promise.all(Array.from({length:8},()=>store.count('page_view')))
  assert.equal(await sql('SELECT used FROM event_budget').first('used'),5000)
  const saved = () => sql("SELECT total FROM pilot_counts WHERE name='pilot_request_saved'").first('total')
  const before = await saved()
  await save('saved@example.org')
  assert.equal(await saved(),before+1)
  reads = 3500000
  const warnings = await check(env,mock)
  assert.ok(warnings.includes('rowsRead') && warnings.includes('event-budget'))
  assert.ok(await sql('SELECT paused_until>unixepoch() AS paused FROM event_budget').first('paused'))
  await sql("UPDATE event_budget SET day='2000-01-01'").run()
  await store.count('page_view')
  assert.equal(await sql('SELECT used FROM event_budget').first('used'),5000)
  await sql('UPDATE event_budget SET paused_until=0').run()
  await store.count('page_view')
  assert.equal(await sql('SELECT used FROM event_budget').first('used'),1)
  assert.ok((await check({...env,BACKUP_KEY:''},mock,data.created+27*3600_000)).includes('stale'))
  assert.equal((await inventory(VAULT,data.created+30*day)).last,0)
  assert.equal(await VAULT.head(key),null)
  await sql("UPDATE removal_log SET recorded_utc=datetime('now','-30 days')").run()
  await runScheduled({DB},async()=>{ calls++ })
  assert.equal(await sql('SELECT count(*) n FROM removal_log').first('n'),0)
  assert.equal(calls,0)
  const expiredId = await id('expire')
  await sql("UPDATE requests SET created_utc=datetime('now','-90 days') WHERE contact='expire@example.test'").run()
  assert.ok(!(await cli('requests')).results.some(r=>r.id===expiredId))
  assert.ok(!(await cli('queue')).results.some(r=>r.contact==='expire@example.test'))
  assert.equal(await save('expire@example.test'),true)
  assert.ok(await id('expire')!==expiredId)
  assert.equal(await sql("SELECT count(*) n FROM removal_log WHERE lead_id=? AND action='delete'",expiredId).first('n'),1)
  console.log('Analytics budget, lead priority, quota warnings, stale alert and 30-day removal passed')
} finally {
  await isolated?.dispose()
  await source?.dispose()
  rmSync(root,{recursive:true,force:true})
}
