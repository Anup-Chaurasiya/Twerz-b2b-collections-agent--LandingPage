import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import config from '../wrangler.json' with { type: 'json' }

export function migrateLocal(path) {
  execFileSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js','d1','migrations','apply',
    'DB','--local','--persist-to',path], { stdio:'pipe', env:{...process.env,
      WRANGLER_LOG_PATH:join(path,'logs'), WRANGLER_SEND_METRICS:'false'} })
}

export function isolatedD1(path) {
  migrateLocal(path)
  return new Miniflare(convertV4MiniflareOptions({
    modules:true, script:'export default {}', cf:false,
    resourcePersistencePath:join(path,'v3'),
    d1Databases:{ DB:config.d1_databases[0].database_id },
    outboundService: () => new Response(null, {status:403}),
  }))
}
