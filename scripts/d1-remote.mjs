import { readFileSync } from 'node:fs'

export async function remoteQuery(sql, params) {
  const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env
  const { database_id: database } = JSON.parse(readFileSync('wrangler.json', 'utf8')).d1_databases[0]
  if (!token || !/^[a-f0-9]{32}$/.test(account || '') || !/[1-9a-f]/.test(database)) throw new Error()
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${database}/query`, {
    method: 'POST', redirect: 'error',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ sql, params }),
  })
  if (!response.ok) throw new Error()
  const body = await response.json()
  if (!body.success || !body.result[0].success) throw new Error()
  return body.result[0].results
}
