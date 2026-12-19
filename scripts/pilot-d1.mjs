import { getPlatformProxy } from 'wrangler'
import { remoteQuery } from './d1-remote.mjs'
import { command } from './d1-command.mjs'

let proxy
try {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error()
  const args = process.argv.slice(2)
  const remote = args[0] === '--remote'
  if (remote) args.shift()
  const [sql, ...params] = command(args)
  let rows
  if (remote) rows = await remoteQuery(sql, params)
  else {
    proxy = await getPlatformProxy()
    rows = (await proxy.env.DB.prepare(sql).bind(...params).all()).results
  }
  if (/^(UPDATE|DELETE)/.test(sql) && rows.length !== 1) throw new Error()
  for (const row of rows) process.stdout.write(JSON.stringify(row) + '\n')
} catch {
  console.error('D1 unavailable or change refused. Check private terminal, credentials, ID, evidence and state.')
  process.exitCode = 1
} finally {
  await proxy?.dispose()
}
