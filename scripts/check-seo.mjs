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
for (const contact of ['bad url', 'javascript:alert(1)', 'http://booking.test/demo',
  'https://user:secret@booking.test/demo', 'https://localhost/demo', 'https://127.0.0.1/demo']) {
  assert.throws(() => publicSettings({ DEMO_CONTACT_URL: contact }, true, false))
}
assert.equal(publicSettings({ NEXT_PUBLIC_SITE_URL: testSite }, true, false).origin, '')
assert.equal(publicSettings({ DEMO_CONTACT_URL: testContact }, true, false).contact, testContact)
for (const [live, contact] of [[false, ''], [false, testContact], [true, ''], [true, testContact]]) {
  // Even a preview inheriting a site setting must stay out of search results.
  env.NEXT_PUBLIC_SITE_URL = testSite
  env.DEMO_CONTACT_URL = contact
  env.PUBLIC_SUPPORT_EMAIL = contact ? 'help@factory.test' : ''
  env.PUBLIC_DELETION_EMAIL = contact ? 'remove@factory.test' : ''
  env.REPLY_TO = 'worker-only@factory.test'
  const result = await build({
    mode: live ? 'launch' : 'production',
    build: { write: false },
    logLevel: 'error',
  })
  const files = new Map(result.output.map(f => [f.fileName, f.source ?? f.code]))
  const pages = [...files.keys()].filter(name => name.endsWith('index.html'))
  assert.deepEqual(pages.sort(), [
    'about/index.html', 'automated-payment-reminders-manufacturers/index.html', 'b2b-payment-collection-software-india/index.html',
    'contact/index.html', 'index.html', 'outstanding-invoice-tracker/index.html',
    'payment-reminder-messages/index.html', 'pricing/index.html', 'privacy/index.html', 'product/index.html', 'resources/index.html',
    'tally-payment-follow-up-software/index.html', 'terms/index.html',
  ])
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
    assert.ok(html.includes('rel="icon" type="image/svg+xml" href="/favicon.svg"'))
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
    const publisher = graph.find(obj => obj['@type'] === 'Organization')
    assert.equal(publisher.name, 'Twerz')
    assert.equal(publisher.logo, (live ? testSite : '') + '/icon-512.png')
    assert.match(html, /alt="Twerz — AI-Powered Receivables"/)
    assert.doesNotMatch(html, /vasooliguard|shield\.svg|VG-1024/i)
    assert.equal(page.url, live ? canonical : pathname)
    const guide = ['/payment-reminder-messages/', '/outstanding-invoice-tracker/', '/tally-payment-follow-up-software/',
      '/automated-payment-reminders-manufacturers/', '/b2b-payment-collection-software-india/'].includes(pathname)
    assert.equal(graph.some(obj => obj['@type'] === 'Article'), guide)
    assert.ok(html.includes('property="og:type" content="' + (guide ? 'article' : 'website') + '"'))
    const header = html.match(/<header\b.*?<\/header>/s)[0]
    assert.ok(header.includes('href="/#pilot">Request early access</a>'))
    assert.ok(!header.includes('data-booking'))
    const footer = html.match(/<footer\b.*?<\/footer>/s)[0]
    for (const path of ['/privacy/', '/terms/', '/contact/']) assert.ok(footer.includes('href="' + path + '"'))
    const mailLinks = [...html.matchAll(/href="mailto:([^"]+)"/g)].map(match => match[1])
    const privacy = env.PUBLIC_DELETION_EMAIL || 'privacy@twerz.com'
    const expectedMail = pathname === '/contact/' ? [env.PUBLIC_SUPPORT_EMAIL || 'support@twerz.com', privacy]
      : pathname === '/privacy/' ? [privacy] : []
    if (pathname === '/privacy/') {
      assert.match(html, /90 days from your original submission/)
      assert.match(html, /D1 Time Travel .*past seven days/)
      assert.match(html, /encrypted backups manually/)
      assert.match(html, /delete each manual backup within 30 days of creation/)
      assert.doesNotMatch(html, /\bR2\b|automatic daily backups/i)
      assert.ok(html.includes('Resend'))
    }
    assert.deepEqual(mailLinks, expectedMail.filter(Boolean))
    assert.ok(!html.includes(env.REPLY_TO))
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
      if (contact && href === contact) continue
      if (pathname === '/tally-payment-follow-up-software/' && [
        'https://help.tallysolutions.com/receivables-payables-tracking-methods/',
        'https://help.tallysolutions.com/tally-prime/data-management/export-data-in-tally/',
      ].includes(href)) continue
      if (pathname === '/privacy/' && href === 'https://policies.google.com/technologies/partner-sites') continue
      if (href === '/twerz-invoice-tracker.xlsx') {
        assert.equal(readFileSync('public' + href).subarray(0,2).toString(), 'PK')
        continue
      }
      if (href.startsWith('mailto:')) continue
      const url = new URL(href, testSite + pathname)
      assert.equal(url.origin, testSite)
      const target = files.get(url.pathname.slice(1) + 'index.html')
      assert.ok(target, href)
      if (url.hash) assert.ok(target.includes('id="' + url.hash.slice(1) + '"'), href)
    }
  }
  assert.equal(titles.size, pages.length)
  const home = files.get('index.html')
  assert.equal(home.split('href="' + testContact + '"').length - 1, contact ? 3 : 0)
  assert.ok(!home.includes('id="booking"'))
  assert.ok(home.includes('id="pilot-form"'))
  assert.ok(home.includes('class="button primary" href="' + (contact || '#pilot') + '"'))
  assert.ok(home.includes('class="button secondary" href="#demo"'))
  console.log(live ? 'Launch' : 'Preview', contact ? 'booking' : 'early access', 'passed')
}
