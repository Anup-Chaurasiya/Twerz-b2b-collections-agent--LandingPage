import { backup, inventory, day } from './archive.mjs'
import { notify } from '../../server/notify.mjs'

// Account usage since UTC midnight. CPU quantiles are in microseconds.
async function usage(env, transport, now) {
  const start = new Date(now).toISOString().slice(0,10) + 'T00:00:00Z'
  const query = `query($account:string!, $start:Time!, $end:Time!) {
    viewer { accounts(filter:{accountTag:$account}) {
      d1AnalyticsAdaptiveGroups(limit:1,filter:{datetime_geq:$start,datetime_leq:$end}) {
        sum { rowsRead rowsWritten }
      }
      workersInvocationsAdaptive(limit:1,filter:{datetime_geq:$start,datetime_leq:$end}) {
        sum { requests errors }
      }
      landing:workersInvocationsAdaptive(limit:2,filter:{datetime_geq:$start,datetime_leq:$end,
        scriptName_in:["twerz-landing","twerz-landing-backup"]}) {
        dimensions { scriptName }
        quantiles { cpuTimeP99 }
      }
    } }
  }`
  if (!env.ACCOUNT_ID || !env.ANALYTICS_TOKEN) throw new Error('metrics')
  const response = await transport('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
    headers: { Authorization: 'Bearer ' + env.ANALYTICS_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables: { account: env.ACCOUNT_ID, start, end: new Date(now).toISOString() } }),
  })
  if (!response.ok) throw new Error('metrics')
  const { data, errors } = await response.json()
  if (errors?.length) throw new Error('metrics')
  const account = data.viewer.accounts[0]
  const metrics = { ...account.d1AnalyticsAdaptiveGroups[0].sum,
    ...account.workersInvocationsAdaptive[0].sum,
    cpuUs: Math.max(...account.landing.map(row => row.quantiles.cpuTimeP99)) }
  if (!['rowsRead','rowsWritten','requests','errors','cpuUs'].every(k => Number.isFinite(metrics[k]))) {
    throw new Error('metrics')
  }
  return metrics
}

export const limits = { rowsRead: 5_000_000, rowsWritten: 100_000, requests: 100_000,
  cpuUs: 10_000, dbBytes: 500_000_000, archiveBytes: 10_000_000_000, backlog: 100 }

export async function check(env, transport, now = Date.now()) {
  const alerts = []
  const metrics = {}
  try {
    const { last, bytes } = await inventory(env.VAULT, now)
    metrics.lastGood = last
    metrics.archiveBytes = bytes
    if (last && now - last > 26 * 3600_000) alerts.push('stale')
    if (Math.floor(last/day) !== Math.floor(now/day)) {
      try {
        metrics.lastGood = await backup(env)
      } catch (error) {
        alerts.push(['empty','capacity'].includes(error.message) ? error.message : 'export-failed')
      }
    }
    if (!metrics.lastGood) alerts.push('missing')
  } catch {
    alerts.push('inventory-failed')
  }
  try {
    const result = await env.DB.prepare(`SELECT
      (SELECT count(*) FROM pilot_jobs WHERE dispatch=1 AND production=1 AND state='pending') AS backlog,
      (SELECT count(*) FROM pilot_jobs WHERE dispatch=1 AND production=1 AND state='review') AS review,
      (SELECT used FROM event_budget WHERE singleton=1 AND day=date('now')) AS events,
      EXISTS(SELECT 1 FROM requests WHERE created_utc<=datetime('now','-90 days')) AS overdue`).all()
    Object.assign(metrics, result.results[0], { dbBytes: result.meta.size_after })
    if (metrics.review) alerts.push('mail-review')
    if (metrics.overdue) alerts.push('cleanup-overdue')
    if (metrics.events >= 3500) alerts.push('event-budget')
    if (!Number.isFinite(metrics.dbBytes)) alerts.push('storage-unavailable')
  } catch {
    alerts.push('database-unavailable')
  }
  try {
    Object.assign(metrics, await usage(env, transport, now))
    if (metrics.errors) alerts.push('worker-errors')
  } catch {
    alerts.push('metrics-unavailable')
  }
  for (const [name, limit] of Object.entries(limits)) {
    if (metrics[name] >= limit * 0.7) alerts.push(name)
  }
  if (['rowsRead','rowsWritten','requests','cpuUs','dbBytes'].some(k => alerts.includes(k))) {
    try {
      await env.DB.prepare('UPDATE event_budget SET paused_until=unixepoch()+7200 WHERE singleton=1').run()
    } catch {
      alerts.push('pause-failed')
    }
  }
  await notify(env.MONITOR_URL, { alerts, metrics }, transport)
  return alerts
}

// No fetch handler, routes, mail secrets or public bindings.
export default {
  async scheduled(_, env) {
    try {
      const alerts = await check(env, (...args) => fetch(...args))
      if (alerts.length) console.warn('Landing operations', alerts.join(','))
    } catch {
      throw new Error('Landing monitor missed heartbeat')
    }
  },
}
