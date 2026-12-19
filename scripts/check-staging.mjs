import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { build } from 'vite'

const origin = 'https://stage.factory.test'
const env = { NEXT_PUBLIC_SITE_URL: origin, PILOT_PORT: '9191' }
function proxy(mode, settings = env) {
  return spawnSync(process.execPath, ['ops/nginx.mjs', mode], {
    env: settings, windowsHide: true, encoding: 'utf8',
  })
}
for (const mode of ['staging', 'gated', 'public']) {
  const { status, stdout } = proxy(mode)
  assert.equal(status, 0)
  assert.equal(stdout.includes('listen 127.0.0.1:443 ssl;'), mode !== 'public')
  assert.equal(stdout.includes('listen 127.0.0.1:80;'), mode !== 'public')
  assert.equal(stdout.includes('X-Robots-Tag "noindex'), mode !== 'public')
  assert.ok(stdout.includes('return 308 ' + origin + '$request_uri;'))
  assert.equal(stdout.match(/proxy_pass http:\/\/127\.0\.0\.1:9191;/g).length, 2)
  assert.equal(stdout.match(/client_max_body_size 4k;/g).length, 2)
  for (const path of ['early-access', 'events']) {
    const guard = [
      'location = /api/' + path + ' {',
      'if ($http_origin != "' + origin + '") { set $reject 1; }',
      'if ($request_method != POST) { set $reject 0; }',
      'if ($reject = 1) { return 403; }',
    ]
    assert.ok(stdout.replace(/\s+/g, ' ').includes(guard.join(' ')), path)
  }
}
assert.notEqual(proxy('unknown').status, 0)
assert.notEqual(proxy('staging', { ...env, PILOT_PORT: '0' }).status, 0)
assert.notEqual(proxy('staging', { NEXT_PUBLIC_SITE_URL: 'http://example.test' }).status, 0)

Object.assign(process.env, env, { DEMO_CONTACT_URL: 'https://booking.test/demo', RESEND_API_KEY: 'synthetic-private-marker' })
const bundle = await build({ mode: 'staging', build: { write: false }, logLevel: 'error' })
const files = new Map(bundle.output.map(f => [f.fileName, f.source ?? f.code]))
assert.match(files.get('robots.txt'), /Disallow: \//)
assert.equal(files.has('sitemap.xml'), false)
const pages = [...files.keys()].filter(f => f.endsWith('index.html'))
assert.equal(pages.length, 6)
for (const page of pages) assert.match(files.get(page), /noindex/)
for (const body of files.values()) {
  assert.ok(!String(body).includes('synthetic-private-marker'))
  assert.ok(!String(body).includes('/api/events'))
}
console.log('Staging build and generated proxy directives passed (no live proxy).')
