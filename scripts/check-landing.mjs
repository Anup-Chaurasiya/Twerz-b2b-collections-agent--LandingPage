import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const event = 'https://booking.test/demo'
assert.ok(!readFileSync('dist/index.html', 'utf8').includes('booking.test'))
const dir = mkdtempSync(join(tmpdir(), 'landing-'))
process.env.PILOT_DATA_DIR = dir
process.env.NEXT_PUBLIC_SITE_URL = ''
let server, url
const errors = []

async function serve(contact) {
  process.env.PUBLIC_MEASURE = 'true'
  process.env.DEMO_CONTACT_URL = contact
  process.env.PUBLIC_SUPPORT_EMAIL = contact ? 'help@factory.test' : ''
  process.env.PUBLIC_DELETION_EMAIL = contact ? 'remove@factory.test' : ''
  const outDir = join(dir, contact ? 'configured' : 'blank')
  if (contact) process.env.NEXT_PUBLIC_SITE_URL = 'https://factory.test'
  await build({ mode: contact ? 'launch' : 'production', build: { outDir }, logLevel: 'error' })
  server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0, open: false } })
  url = server.resolvedUrls.local[0]
}

async function checkInformation(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, javaScriptEnabled: false })
  page.setDefaultTimeout(5000)
  const guides = ['payment-reminder-messages/', 'outstanding-invoice-tracker/']
  const workflows = ['b2b-payment-collection-software-india/', 'automated-payment-reminders-manufacturers/', 'tally-payment-follow-up-software/']
  for (const path of ['product/', 'pricing/', 'resources/', 'about/', 'privacy/', 'terms/', 'contact/', ...workflows, ...guides]) {
    const response = await page.goto(url + path.slice(0, -1))
    assert.equal(response.status(), 200)
    assert.equal(page.url(), url + path)
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.getByRole('main').count(), 1)
    assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1)
    assert.equal(await page.getByRole('navigation', { name: 'Site information' }).getByRole('link').count(), 4)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, path)
    const links = page.locator('a:visible, button:visible, summary:visible')
    const count = await links.count()
    for (let i = 0; i < count; i++) {
      await page.keyboard.press('Tab')
      const link = links.nth(i)
      assert.ok(await link.evaluate(el => el.matches(':focus-visible')), path + ' link ' + i)
      assert.ok((await link.innerText()).trim() || await link.locator('img[alt]').count())
    }
    if (path === 'terms/') {
      assert.deepEqual((await page.innerText('main')).match(/₹[\d,]+/g), ['₹0', '₹1,499'])
    }
    if (path === 'contact/') {
      assert.deepEqual(await page.locator('main a[href^="mailto:"]').evaluateAll(
        links => links.map(link => [link.getAttribute('href'), link.textContent])),
      [['mailto:help@factory.test', 'help@factory.test'], ['mailto:remove@factory.test', 'remove@factory.test']])
    }
    if (path === 'resources/') {
      for (const slug of [...workflows, ...guides]) assert.ok(await page.isVisible('main a[href="/' + slug + '"]'))
    }
    if (workflows.includes(path)) {
      assert.ok(await page.isVisible('aside a[href="/#pilot"]'))
      assert.ok(await page.isVisible('aside a[href="/#demo"]'))
    }
    if (guides.includes(path)) {
      const related = guides.find(other => other !== path)
      await page.click('aside a[href="/' + related + '"]')
      await page.waitForURL(url + related)
      await page.click('aside a[href="/#demo"]')
      await page.waitForURL(url + '#demo')
      await page.click('#faq a[href="/' + path + '"]')
      await page.waitForURL(url + path)
    }
  }
  for (const path of ['privacy/', 'terms/', 'contact/']) {
    await page.goto(url + '#pilot')
    await page.locator('#pilot-notice a[href="/' + path + '"]').press('Enter')
    await page.waitForURL(url + path)
  }
  await page.close()
  console.log(width, 'direct loads, keyboard, contact addresses and guide links passed')
}

async function checkBooking(browser, width, height) {
  const phone = width === 390
  const page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone })
  page.setDefaultTimeout(5000)
  const visits = []
  const counts = []
  const waitForEvent = name => page.waitForResponse(response =>
    response.url() === url + 'api/events' && response.request().postDataJSON().name === name)
  // Exercise the launch adapter only against the local preview's disabled sink.
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { value: false }))
  page.on('response', response => {
    if (response.url() === url + 'api/events') {
      counts.push([response.status(), response.request().postDataJSON()])
    }
  })
  await page.route('**/*', route => {
    const request = route.request()
    if (request.url().startsWith(url)) return route.continue()
    visits.push([request.method(), request.url()])
    return route.fulfill({ status: 204 })
  })
  await page.goto(url)
  await page.fill('#contact', 'owner@example.test')
  for (const selector of ['.actions .primary', '#pilot > .text-action', '.site-footer [data-booking]']) {
    const link = page.locator(selector)
    assert.equal(await link.getAttribute('href'), event)
    assert.equal((await link.innerText()).trim(), 'Book a demo')
    const response = page.waitForResponse(event)
    const click = waitForEvent('booking_click')
    if (phone) await link.tap()
    else await link.press('Enter')
    await Promise.all([response, click])
  }
  assert.deepEqual(visits, Array(3).fill(['GET', event]))
  assert.deepEqual(counts.filter(([, e]) => e.name !== 'pricing_view'), [
    [200, { name: 'page_view' }], ...Array(3).fill([200, { name: 'booking_click' }]),
  ])
  counts.length = 0
  for (const guide of ['payment-reminder-messages/', 'outstanding-invoice-tracker/']) {
    await page.goto(url + guide)
    const pricing = waitForEvent('pricing_view')
    if (await page.isVisible('.masthead button')) await page.click('.masthead button')
    await page.click('#menu a[href="/pricing/"]')
    await page.waitForURL(url + 'pricing/')
    await pricing
    await page.click('#pricing a[href="/#pilot"]')
    await page.waitForURL(url + '#pilot')
    assert.ok(await page.isEnabled('#pilot-form button'))
  }
  const started = waitForEvent('demo_started')
  await page.click('.actions .secondary')
  assert.ok(await page.isVisible('#confirm'))
  await started
  assert.deepEqual(counts.map(([, e]) => e.name).sort(),
    ['demo_started', 'page_view', 'page_view', 'page_view', 'page_view', 'page_view', 'page_view', 'pricing_view', 'pricing_view'])
  await page.close()
  console.log(width, 'all three intercepted booking links, early access and sample passed')
}

async function inspect(browser, width, height, javaScriptEnabled = true) {
  const phone = width < 500
  const page = await browser.newPage({
    viewport: { width, height }, isMobile: phone, hasTouch: phone, javaScriptEnabled,
  })
  page.setDefaultTimeout(5000)
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('response', response => {
    if (!response.ok() || !response.url().startsWith(url)) errors.push(response.url())
  })
  const hit = selector => phone ? page.tap(selector) : page.click(selector)
  const checkWidth = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
  const capture = suffix => page.screenshot({
    fullPage: true, animations: 'disabled', path: '.preview/renders/landing-' + width + suffix + '.png',
  })
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  await checkWidth()
  assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1)
  assert.equal(await page.locator('#faq details').count(), 6)
  assert.equal(await page.locator('#pricing').count(), 1)
  const pricing = page.locator('#pricing')
  const priceAnswer = page.locator('#faq details').filter({ hasText: 'charged when the pilot ends' })
  for (const section of [pricing, priceAnswer]) {
    const copy = await section.textContent()
    assert.deepEqual(copy.match(/₹[\d,]+/g), ['₹0', '₹1,499'])
    assert.match(copy, /selected businesses/i)
    assert.match(copy, /30 days .*onboarding/)
    assert.match(copy, /proposed price is ₹1,499 per business per month/)
    assert.match(copy, /card/i)
    assert.match(copy, /no automatic charges|don’t ask for a card or charge you automatically/i)
  }
  assert.equal(await pricing.getByRole('link', { name: 'Request early access' }).getAttribute('href'), '#pilot')
  assert.equal(await page.locator('form').count(), 1)
  assert.equal(await page.locator('#pilot-form button').isEnabled(), javaScriptEnabled)
  assert.equal(await page.locator('.invoice').count(), 1)
  assert.equal(await page.locator('.sequence .sketch').count(), 3)
  if (javaScriptEnabled) await capture('')
  await hit('.site-footer a[href="#pricing"]')
  await page.waitForURL(url + '#pricing')
  await checkWidth()
  if (javaScriptEnabled && [390, 1440].includes(width)) {
    await pricing.screenshot({ path: '.preview/renders/pricing-' + width + '.png' })
  }
  await hit('#pricing a[href="#pilot"]')
  await page.waitForURL(url + '#pilot')
  await page.waitForSelector('#pilot:focus')
  const summaries = page.locator('#faq summary')
  await summaries.first().focus()
  const questionCount = await summaries.count()
  for (let i = 0; i < questionCount; i++) {
    const item = summaries.nth(i)
    assert.ok(await item.evaluate(el => el === document.activeElement))
    await page.keyboard.press(i % 2 ? 'Space' : 'Enter')
    assert.ok(await page.locator('#faq details p').nth(i).isVisible())
    await page.keyboard.press('Tab')
  }
  await checkWidth()
  if (javaScriptEnabled && [390, 1440].includes(width)) await capture('-answers')
  await hit('#faq summary')
  assert.equal(await page.locator('#faq details[open]').count(), 5)
  for (const id of ['today', 'decisions', 'pricing', 'faq', 'pilot', 'top']) {
    await hit('.site-footer a[href="#' + id + '"]')
    await page.waitForURL(url + '#' + id)
    const rect = await page.locator('#' + id).boundingBox()
    assert.ok(rect.y < height && rect.y + rect.height > 0)
  }
  await hit('.masthead .status')
  await page.waitForURL(url + '#pilot')
  assert.equal((await page.innerText('.actions .primary')).trim(), 'Request early access')
  await hit('.actions .primary')
  await page.waitForSelector('#pilot:focus')
  await hit('#pilot > .text-action')
  await page.waitForURL(url + '#demo')
  if (javaScriptEnabled) {
    assert.ok(await page.isVisible('#confirm'))
    assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1)
    await hit('#confirm')
    await hit('.masthead .status')
    await hit('#pilot > .text-action')
    assert.equal(await page.innerText('.outstanding [data-outstanding]'), '₹1,40,000')
    assert.ok(await page.isVisible('[data-step=confirmed]'))
  } else {
    await hit('.sample summary')
    assert.ok(await page.isVisible('.sample .result'))
  }
  await page.close()
  console.log(width, javaScriptEnabled ? 'interactive' : 'without JavaScript', 'passed')
}

async function landscapeKeyboard(browser) {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } })
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  const press = async (key, selector) => {
    await page.keyboard.press(key)
    const visibleFocus = await page.locator(selector).evaluate(el => {
      const rect = el.getBoundingClientRect()
      // The full form can be taller than a landscape viewport. Check its visible top.
      const y = rect.height > innerHeight ? rect.top + 16 : rect.y + rect.height / 2
      const hit = document.elementFromPoint(rect.x + rect.width / 2, y)
      return el.matches(':focus-visible') && el.contains(hit)
    })
    assert.ok(visibleFocus, 'Keyboard focus obscured on ' + selector)
  }
  await press('Tab', '.masthead .wordmark')
  await press('Tab', '.masthead button')
  await page.keyboard.press('Enter')
  await press('Tab', '#menu a[href="/product/"]')
  await press('Tab', '#menu a[href="/pricing/"]')
  await press('Escape', '.masthead button')
  await press('Tab', '.masthead .status')
  await press('Tab', '.actions > .primary')
  await press('Enter', '#pilot')
  await press('Tab', '#firstName')
  await page.focus('.actions > .primary')
  await press('Tab', '.secondary')
  await press('Tab', '.sample summary')
  await press('Enter', 'input[value=promise]')
  await press('Tab', '#confirm')
  await press('Enter', '[data-step=confirmed] h2')
  await press('Tab', '#reset')
  await press('Enter', 'input[value=promise]')
  await press('Shift+Tab', '#back')
  await press('Enter', '.sample summary')
  await page.close()
  console.log('Landscape keyboard focus and early access passed')
}

let browser
try {
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
  await serve('')
  for (const size of [[1440, 900], [390, 844], [320, 700], [360, 800], [768, 1024], [1024, 768], [1920, 1080], [390, 844, false]]) {
    await inspect(browser, ...size)
  }
  await landscapeKeyboard(browser)
  const mobile = await browser.newPage({ viewport: { width: 320, height: 700 }, hasTouch: true })
  mobile.setDefaultTimeout(5000)
  for (const path of ['product/', 'pricing/', 'about/', 'resources/', 'contact/', 'privacy/', 'terms/', 'outstanding-invoice-tracker/', 'payment-reminder-messages/']) {
    await mobile.goto(url + path)
    await mobile.tap('.masthead button')
    assert.ok(await mobile.isVisible('#menu'))
    assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, path)
    await mobile.keyboard.press('Escape')
    assert.ok(await mobile.isHidden('#menu'))
  }
  assert.equal(await mobile.locator('article textarea').count(), 12)
  await mobile.locator('article summary').first().tap()
  await mobile.locator('article textarea').first().fill('Test draft')
  await mobile.locator('article button').first().tap()
  await mobile.waitForSelector('article [role=status]:not(:empty)')
  await mobile.goto(url + 'resources/')
  const download = mobile.waitForEvent('download')
  await mobile.tap('a[download]')
  assert.equal((await download).suggestedFilename(), 'twerz-invoice-tracker.xlsx')
  await mobile.goto(url)
  await mobile.tap('.site-footer a[href="/#demo"]')
  assert.ok(await mobile.isVisible('#confirm'))
  await mobile.close()
  assert.deepEqual(errors, [])
  await server.close()
  await serve(event)
  await checkInformation(browser, 390, 844)
  await checkInformation(browser, 1440, 900)
  await checkBooking(browser, 390, 844)
  await checkBooking(browser, 1440, 900)
} finally {
  await browser?.close()
  await server?.close()
  rmSync(dir, { recursive: true, force: true })
}
