// Run against a launch build. Serve local assets at the production origin,
// intercept all submissions and Google collection, and load only the published tag scripts.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { resolve, sep } from 'node:path'

const origin = 'https://twerz.com'
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const scripts = [], hits = []
  const root = resolve(process.argv[2] || 'dist')
  await page.route('**/*', async route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin === origin) {
      if (url.pathname === '/api/early-access') return route.fulfill({ json: { ok: true } })
      const path = resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''))
      assert(path.startsWith(root + sep))
      return route.fulfill({ path })
    }
    if (url.hostname === 'www.googletagmanager.com' && request.resourceType() === 'script') {
      scripts.push(url.pathname)
      return route.continue()
    }
    if (url.pathname.endsWith('/collect')) {
      for (const line of (request.postData() || '').split('\n')) {
        hits.push(new URLSearchParams(url.search + '&' + line))
      }
      return route.fulfill({ status: 204 })
    }
    return route.abort()
  })
  const events = () => hits.map(hit => hit.get('en'))
  const waitFor = async name => {
    for (let i = 0; i < 100 && !events().includes(name); i++) await new Promise(resolve => setTimeout(resolve, 150))
    assert(events().includes(name), 'Missing ' + name + ' after ' + scripts + ' events ' + events())
  }
  const click = name => page.getByRole('button', { name, exact: true }).click({ timeout: 5000 })
  await page.goto(origin + '/?utm_source=fixture&email=private#test')
  await click('Decline')
  await page.reload()
  assert.deepEqual(scripts, [])
  assert.deepEqual(hits, [])
  await click('Analytics settings')
  await click('Allow analytics')
  await waitFor('page_view')
  await page.click('.secondary')
  await page.click('input[value=claim]')
  await page.click('#confirm')
  await page.fill('#firstName', 'Example')
  await page.fill('#businessName', 'Sample Works')
  await page.fill('#contact', 'fixture@example.test')
  await page.click('#pilot-form button')
  await waitFor('generate_lead')
  for (const name of ['page_view', 'demo_started', 'receipt_confirmed_demo', 'generate_lead']) {
    assert.equal(events().filter(value => value === name).length, 1, name)
  }
  for (const hit of hits) {
    assert.equal(hit.get('tid'), 'G-N6H6GE5302')
    assert.equal(hit.get('dl'), origin + '/?utm_source=fixture')
    assert.doesNotMatch(decodeURIComponent(hit.toString()), /fixture@example|Sample.Works|private/)
  }
  await click('Analytics settings')
  await Promise.all([page.waitForEvent('load'), click('Decline')])
  assert(!(await page.context().cookies()).some(cookie => cookie.name.startsWith('_ga')))
  console.log('Consent, campaign filtering, demo, form, event counts and withdrawal passed', events())
} finally {
  await browser.close()
}
