import { maxAttempts, retryWindow } from '../server/mail.mjs'

const active = "created_utc>datetime('now','-90 days')"
const subject = `SELECT contact FROM requests JOIN follow_up USING(contact)
  WHERE ${active} AND status!='do-not-contact'`

export function command([action = 'requests', id, status, evidence, ...extra], now = Date.now()) {
  if (extra.length) throw new Error()
  if (['requests', 'queue', 'failed'].includes(action) && !status) {
    if (id && !/^\d{1,7}$/.test(id)) throw new Error()
    const sql = action === 'requests'
      ? `SELECT id,status,booked,attended,created_utc,first_name,business_name,contact,blocker
         FROM requests JOIN follow_up USING(contact) WHERE ${active}
         ORDER BY created_utc DESC,requests.rowid DESC`
      : `SELECT j.id,kind,production,dispatch,state,attempts,reason,provider_id,
         datetime(first_attempt/1000,'unixepoch') AS first_utc,
         datetime(nullif(due,0)/1000,'unixepoch') AS due_utc,contact
         FROM pilot_jobs j JOIN requests USING(contact) WHERE ${active}
         AND ${action === 'failed' ? "state='review'" : "state!='done'"} ORDER BY j.rowid DESC`
    return [sql + ' LIMIT 50 OFFSET ?', Number(id || 0)]
  }
  if (action === 'counts' && !id) return [`WITH active_leads AS (
    SELECT booked,attended FROM follow_up JOIN requests USING(contact)
    WHERE ${active} AND contact NOT LIKE '%.test' AND EXISTS
      (SELECT 1 FROM pilot_jobs j WHERE j.contact=follow_up.contact AND production=1))
    SELECT name,total FROM pilot_counts
    UNION ALL SELECT 'confirmed_bookings',total(booked) FROM active_leads
    UNION ALL SELECT 'attended',total(attended) FROM active_leads`]
  if (!id) throw new Error()
  if (action === 'resolve' && !status) return [
    "UPDATE pilot_jobs SET state='done' WHERE id=? AND state IN ('open','review') RETURNING id", id]
  if (action === 'retry-verified-unsent' && !status) return [
    `UPDATE pilot_jobs SET state='pending',due=?,reason=NULL WHERE id=? AND state='review'
      AND dispatch=1 AND production=1 AND attempts<? AND first_attempt>?
      AND contact IN (${subject}) RETURNING id`, now, id, maxAttempts, now - retryWindow]
  if (!/^[a-f0-9]{32}$/.test(id)) throw new Error()
  if (action === 'delete' && status === 'verified-owner' && !evidence) return [
    'DELETE FROM requests WHERE contact=(SELECT contact FROM follow_up WHERE id=?) RETURNING 1 AS removed', id]
  if (action === 'status' && status) {
    const required = status === 'booked' ? 'provider-confirmed'
      : status === 'attended' ? 'attendance-verified' : undefined
    if (evidence !== required) throw new Error()
    return [`UPDATE follow_up SET status=?,booked=max(booked,?='booked'),attended=max(attended,?='attended')
      WHERE id=? AND status!='do-not-contact' AND (?!='attended' OR booked=1)
      AND contact IN (SELECT contact FROM requests WHERE ${active}) RETURNING id`,
    status, status, status, id, status]
  }
  throw new Error()
}
