import { day, openArchive } from './archive.mjs'

// Read once from the current, paused source, never from the rollback target.
// Keep the source intact until all post-snapshot activity has been reconciled.
export const guardSQL = `SELECT id, unixepoch()*1000 AS checked,
  (SELECT json_group_array(json_object('lead_id',lead_id,'action',action,'recorded_utc',recorded_utc))
   FROM (SELECT * FROM removal_log WHERE recorded_utc>datetime('now','-30 days') LIMIT 4001)) AS markers,
  (SELECT json_group_array(id) FROM (SELECT id FROM follow_up JOIN requests USING(contact)
    WHERE created_utc>datetime('now','-90 days') LIMIT 1001)) AS active
  FROM landing_installation`

export async function restore(target, bytes, secret, guard, now = Date.now()) {
  const data = await openArchive(bytes, secret, now)
  if (!guard || guard.id !== data.id || !Number.isSafeInteger(guard.checked) ||
      guard.checked < data.created || Math.abs(now - guard.checked) > 60_000) throw new Error('source')
  const markers = JSON.parse(guard.markers)
  const active = JSON.parse(guard.active)
  if (markers.length > 4000 || active.length > 1000) throw new Error('capacity')
  const deleted = new Set()
  const stopped = new Set()
  const ledger = new Map()
  for (const row of [...data.removals, ...markers]) {
    if (!['delete','stop'].includes(row.action)) throw new Error('marker')
    if (Date.parse(row.recorded_utc.replace(' ','T')+'Z') <= now - 30 * day) continue
    ledger.set(row.lead_id + row.action, row)
    if (row.action === 'delete') deleted.add(row.lead_id)
    else stopped.add(row.lead_id)
  }
  const leads = new Map()
  for (const row of data.leads) {
    const submitted = Date.parse(row.created_utc.replace(' ','T')+'Z')
    if (!Number.isFinite(submitted) || submitted > data.created || row.consent !== 'early-access-only' ||
        leads.has(row.id)) throw new Error('lead')
    if (deleted.has(row.id) || submitted <= now - 90 * day) continue
    if (stopped.has(row.id)) row.status = 'do-not-contact'
    leads.set(row.id,row)
  }
  const jobs = data.jobs.filter(job => leads.has(job.lead_id))
  for (const job of jobs) {
    job.contact = leads.get(job.lead_id).contact
    if (leads.get(job.lead_id).status === 'do-not-contact' && !['accepted','done'].includes(job.state)) {
      job.state = 'done'
      job.reason = 'suppressed'
    }
  }
  const existing = await target.prepare(`SELECT
    EXISTS(SELECT 1 FROM requests) OR EXISTS(SELECT 1 FROM pilot_counts)
    OR EXISTS(SELECT 1 FROM removal_log) AS occupied`).first()
  if (existing.occupied) throw new Error('target must be empty')

  // Bound JSON chunks keep statement size and parameter counts small.
  const statements = []
  function chunks(rows, sql) {
    for (let i = 0; i < rows.length; i += 40) {
      statements.push(target.prepare(sql).bind(JSON.stringify(rows.slice(i, i+40))))
    }
  }
  chunks([...leads.values()], `INSERT INTO requests(contact,first_name,business_name,blocker,created_utc)
    SELECT value->>'contact',value->>'first_name',value->>'business_name',value->>'blocker',
      value->>'created_utc' FROM json_each(?)`)
  chunks([...leads.values()], `UPDATE follow_up SET id=j.value->>'id',status=j.value->>'status',
    booked=j.value->>'booked',attended=j.value->>'attended' FROM json_each(?) j
    WHERE follow_up.contact=j.value->>'contact'`)
  chunks(jobs, `INSERT INTO pilot_jobs(id,contact,kind,production,state,attempts,first_attempt,due,reason,provider_id,dispatch)
    SELECT value->>'id',value->>'contact',value->>'kind',value->>'production',value->>'state',
    value->>'attempts',value->>'first_attempt',value->>'due',value->>'reason',value->>'provider_id',0 FROM json_each(?)`)
  chunks(data.counts, `INSERT INTO pilot_counts(name,total) SELECT value->>'name',value->>'total' FROM json_each(?)`)
  chunks([...ledger.values()], `INSERT OR REPLACE INTO removal_log(lead_id,action,recorded_utc)
    SELECT value->>'lead_id',value->>'action',value->>'recorded_utc' FROM json_each(?)`)
  statements.push(target.prepare('UPDATE landing_installation SET id=?').bind(data.id))
  await target.batch(statements)
  const report = await target.prepare(`SELECT count(*) AS leads, count(DISTINCT contact) AS contacts,
    (SELECT count(*) FROM pilot_jobs) AS jobs,
    (SELECT count(*) FROM pilot_jobs WHERE state='pending') AS pending,
    (SELECT count(*) FROM pilot_jobs WHERE dispatch!=0) AS enabled,
    (SELECT count(*) FROM follow_up WHERE status='do-not-contact') AS suppressed FROM requests`).first()
  if (report.leads !== leads.size || report.contacts !== leads.size || report.jobs !== jobs.length ||
      report.pending !== jobs.filter(j => j.state === 'pending').length || report.enabled ||
      report.suppressed !== [...leads.values()].filter(r => r.status === 'do-not-contact').length) {
    throw new Error('reconciliation')
  }
  return { ...report, newerOrMissing: active.filter(id => !leads.has(id)).length,
    absentAtSource: [...leads.keys()].filter(id => !active.includes(id)).length }
}
