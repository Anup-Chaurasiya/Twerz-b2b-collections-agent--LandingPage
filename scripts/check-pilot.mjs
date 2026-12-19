import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { chromium } from 'playwright'
import { createServer, preview } from 'vite'

const dir = mkdtempSync(join(tmpdir(), 'vg-browser-'))
const database = join(dir, 'early-access.sqlite')
process.env.PILOT_DATA_DIR = dir
process.env.DEMO_CONTACT_URL = ''
const route = '**/api/early-access'
const errors = []

function countRows() {
  const db = new DatabaseSync(database, { readOnly: true })
  try {
    return db.prepare('SELECT count(*) AS total FROM requests').get().total
  } finally {
    db.close()
  }
}

async function checkForm(browser, url, width, height, contact) {
  const phone = width < 500
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone })
  page.setDefaultTimeout(6000)
  let posts = 0
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', r => {
    if (!r.url().startsWith(url) || r.url().includes(contact)) errors.push('Unexpected request URL')
    if (r.method() === 'POST') {
      posts++
      assert.equal(r.url(), url + 'api/early-access')
    }
  })
  const submit = page.locator('#pilot-form button')
  const hit = selector => phone ? page.tap(selector) : page.click(selector)
  const shot = async suffix => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    await page.screenshot({ path: '.preview/renders/pilot-' + width + suffix + '.png', animations: 'disabled' })
  }
  const expectFailure = async pattern => {
    await page.waitForSelector('#request-error:not(:empty)')
    assert.match(await page.innerText('#request-error'), pattern)
      assert.equal(await page.getAttribute('#request-error a', 'href'), '/contact/')
    assert.equal(await page.inputValue('#contact'), contact)
    assert.equal(await page.inputValue('#businessName'), 'Sample Works')
    assert.equal(await page.inputValue('#firstName'), 'Asha')
    assert.equal(await page.inputValue('#blocker'), 'Missed payment promises')
    assert.ok(await submit.isEnabled())
    assert.equal(await page.innerText('#request-status'), '')
  }
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  await hit('.masthead .status')
  await page.waitForURL(url + '#pilot')
  await shot('')
  await page.keyboard.press('Tab')
  assert.ok(await page.locator('#firstName:focus').count())
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('[aria-invalid=true]').count(), 3)
  assert.ok(await page.locator('#firstName:focus').count())
  await page.fill('#firstName', 'Asha')
  await page.fill('#businessName', 'Sample Works')
  await page.fill('#contact', 'invalid')
  await submit.click()
  assert.ok(await page.locator('#contact:focus').count())
  assert.equal(posts, 0)
  await shot('-validation')
  await page.fill('#contact', contact)
  await page.selectOption('#blocker', { label: 'Missed payment promises' })
  await page.context().setOffline(true)
  await submit.click()
  await expectFailure(/offline/)
  await page.context().setOffline(false)

  if (!phone) {
    // Real SQLite failure, then repair only this fixture and retry the same form.
    writeFileSync(database, 'unusable fixture', { flag: 'wx' })
    const failure = page.waitForResponse(route)
    await submit.click()
    assert.equal((await failure).status(), 503)
    await expectFailure(/couldn’t confirm/)
    await shot('-failure')
    unlinkSync(database)
  }
  await page.route(route, request => request.abort('connectionrefused'), { times: 1 })
  await submit.click()
  await expectFailure(/couldn’t confirm/)
  await page.route(route, request => request.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }), { times: 1 })
  await submit.click()
  await expectFailure(/couldn’t confirm/)

  const before = posts
  let resume
  const pause = new Promise(resolve => { resume = resolve })
  await page.route(route, async request => {
    await pause
    await request.continue()
  }, { times: 1 })
  const saved = page.waitForResponse(route)
  await submit.click()
  await page.locator('#pilot-form').evaluate(form => form.requestSubmit())
  assert.ok(await submit.isDisabled())
  assert.match(await page.innerText('#request-status'), /Saving/)
  resume()
  assert.equal((await saved).status(), 200)
  await page.waitForSelector('#pilot-form', { state: 'hidden' })
  assert.equal(posts - before, 1)
  const success = await page.innerText('#request-status')
  assert.match(success, /on file/)
  assert.equal(await page.inputValue('#contact'), '')
  await shot('-success')
  await page.reload()
  await page.fill('#firstName', 'Other')
  await page.fill('#businessName', 'Duplicate')
  await page.fill('#contact', contact)
  await submit.click()
  await page.waitForSelector('#pilot-form', { state: 'hidden' })
  assert.equal(await page.innerText('#request-status'), success)
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0)
  assert.equal(page.url(), url + '#pilot')
  await page.close()
  console.log(width, 'validation, pending, retry, offline, success and duplicate passed')
}

let browser, server
try {
  server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
  const url = server.resolvedUrls.local[0]
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
  await checkForm(browser, url, 1440, 900, 'owner@example.test')
  assert.equal(countRows(), 1)
  await checkForm(browser, url, 390, 844, '+91 98765 43210')
  assert.equal(countRows(), 2)
  assert.equal((await fetch(url + 'api/early-access')).status, 405)
  assert.equal((await fetch(url + 'early-access.sqlite')).status, 404)
  await server.close()
  server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } })
  await server.listen()
  const devUrl = server.resolvedUrls.local[0]
  const result = await fetch(devUrl + 'api/early-access', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ firstName: 'Asha', businessName: 'Sample Works', contact: 'owner@example.test' }),
  })
  assert.equal(result.status, 200)
  assert.equal(countRows(), 2)
  assert.deepEqual(errors, [])
  console.log('Preview and dev servers share durable private storage')
} finally {
  await browser?.close()
  await server?.close()
  rmSync(dir, { recursive: true, force: true })
}
