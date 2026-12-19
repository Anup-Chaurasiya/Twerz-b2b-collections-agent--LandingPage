import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build } from 'vite'
import { publicSettings } from './discovery.mjs'

// Exercise the real build in memory. Reserved .test hosts never reach dist.
const testSite = 'https://factory.test'
const testContact = 'https://booking.test/demo'
const env = process.env
assert.throws(() => publicSettings({}, true, true), /NEXT_PUBLIC_SITE_URL/)
for (const origin of ['http://factory.test', testSite + '/subpath', 'https://localhost', 'https://example.test?x=1']) {
  assert.throws(() => publicSettings({ NEXT_PUBLIC_SITE_URL: origin }, true, false))
}
assert.throws(() => publicSettings({ DEMO_CONTACT_URL: 'javascript:alert(1)' }, true, false))
assert.equal(publicSettings({ NEXT_PUBLIC_SITE_URL: testSite }, true, false).origin, '')
for (const live of [false, true]) {
  // Even a preview inheriting a site setting must stay out of search results.
  env.NEXT_PUBLIC_SITE_URL = testSite
  env.DEMO_CONTACT_URL = live ? testContact : ''
  const result = await build({
    mode: live ? 'launch' : 'production',
    build: { write: false },
    logLevel: 'error',
  })
  const files = new Map(result.output.map(f => [f.fileName, f.source ?? f.code]))
  const pages = [...files.keys()].filter(name => name.endsWith('index.html'))
  assert.equal(pages.length, 3)
  const robots = files.get('robots.txt')
  const sitemap = files.get('sitemap.xml')
  assert.equal(Boolean(sitemap), live)
  assert.ok(robots.includes(live ? 'Allow: /' : 'Disallow: /'))
  if (live) {
    assert.ok(robots.includes('Sitemap: ' + testSite + '/sitemap.xml'))
    assert.equal(sitemap.match(/<loc>/g).length, pages.length)
  }
  const titles = new Set()
  for (const file of pages) {
    const html = files.get(file)
    const pathname = '/' + file.replace('index.html','')
    const canonical = testSite + pathname
    titles.add(html.match(/<title>(.*?)<\/title>/)[1])
    assert.equal(html.match(/<h1[ >]/g).length, 1)
    assert.ok(html.includes('name="description"'))
    assert.ok(html.includes('rel="icon" type="image/svg+xml" href="/shield.svg"'))
    assert.ok(html.includes(live ? 'index, follow, max-image-preview:large' : 'noindex, nofollow'))
    assert.equal(html.includes('rel="canonical"'), live)
    if (!live) assert.ok(!html.includes(testSite))
    assert.doesNotMatch(html, /localhost|\.preview|<!--page-->|PILOT_DATA_DIR|early-access\.sqlite/)
    assert.equal(html.match(/<form\b/g)?.length ?? 0, file === 'index.html' ? 1 : 0)
    if (file === 'index.html') {
      const form = html.match(/<form\b[^>]*>/)[0]
      assert.match(form, /method="post"/i)
      assert.match(form, /action="\/api\/early-access"/i)
    }
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph']
    const page = graph.find(obj => obj['@type'] === 'WebPage')
    assert.equal(page.url, live ? canonical : pathname)
    if (file !== 'index.html') assert.ok(graph.some(obj => obj['@type'] === 'Article'))
    const image = readFileSync('public' + new URL(page.image, testSite).pathname)
    assert.equal(image.readUInt32BE(16), 1200)
    assert.equal(image.readUInt32BE(20), 630)
    if (live) {
      assert.ok(sitemap.includes('<loc>' + canonical + '</loc>'))
      assert.ok(html.includes('rel="canonical" href="' + canonical + '"'))
      assert.ok(html.includes('property="og:url" content="' + canonical + '"'))
      assert.ok(html.includes('property="og:image" content="' + page.image + '"'))
      assert.ok(html.includes('name="twitter:image" content="' + page.image + '"'))
    }
    for (const [,href] of html.matchAll(/<a [^>]*href="([^"]+)"/g)) {
      if (live && href === testContact) continue
      const url = new URL(href, testSite + pathname)
      assert.equal(url.origin, testSite)
      const target = files.get(url.pathname.slice(1) + 'index.html')
      assert.ok(target, href)
      if (url.hash) assert.ok(target.includes('id="' + url.hash.slice(1) + '"'), href)
    }
  }
  assert.equal(titles.size, pages.length)
  assert.equal(files.get('index.html').includes('href="' + testContact + '"'), live)
  assert.equal(files.get('index.html').includes('id="booking"'), !live)
  console.log(live ? 'Launch checks passed' : 'Preview checks passed')
}
