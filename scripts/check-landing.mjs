import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const url = server.resolvedUrls.local[0]
const errors = []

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
  assert.equal(await page.locator('#faq details').count(), 5)
  assert.equal(await page.locator('form').count(), 1)
  assert.equal(await page.locator('#pilot-form button').isEnabled(), javaScriptEnabled)
  assert.equal(await page.locator('.invoice').count(), 1)
  assert.equal(await page.locator('.sequence .sketch').count(), 3)
  if (javaScriptEnabled) await capture('')
  const summaries = page.locator('#faq summary')
  await summaries.first().focus()
  for (let i = 0; i < 5; i++) {
    const item = summaries.nth(i)
    assert.ok(await item.evaluate(el => el === document.activeElement))
    await page.keyboard.press(i % 2 ? 'Space' : 'Enter')
    assert.ok(await page.locator('#faq details p').nth(i).isVisible())
    await page.keyboard.press('Tab')
  }
  await checkWidth()
  if (javaScriptEnabled && [390, 1440].includes(width)) await capture('-answers')
  await hit('#faq summary')
  assert.equal(await page.locator('#faq details[open]').count(), 4)
  for (const id of ['today', 'decisions', 'faq', 'pilot', 'top']) {
    await hit('.site-footer a[href="#' + id + '"]')
    await page.waitForURL(url + '#' + id)
    const rect = await page.locator('#' + id).boundingBox()
    assert.ok(rect.y < height && rect.y + rect.height > 0)
  }
  await hit('.masthead .status')
  await page.waitForURL(url + '#pilot')
  await hit('#pilot a')
  await page.waitForURL(url + '#demo')
  if (javaScriptEnabled) {
    assert.ok(await page.isVisible('#confirm'))
    assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1)
    await hit('#confirm')
    await hit('.masthead .status')
    await hit('#pilot a')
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
      const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
      return el.matches(':focus-visible') && el.contains(hit)
    })
    assert.ok(visibleFocus, 'Keyboard focus obscured on ' + selector)
  }
  await press('Tab', '.masthead .wordmark')
  await press('Tab', '.masthead .status')
  await press('Tab', '.actions > .primary')
  await press('Enter', '#booking a')
  await press('Tab', '#booking button')
  await press('Tab', '.secondary')
  assert.ok(!await page.isVisible('#booking'))
  await press('Tab', '.sample summary')
  await press('Enter', 'input[value=promise]')
  await press('Tab', '#confirm')
  await press('Enter', '[data-step=confirmed] h2')
  await press('Tab', '#reset')
  await press('Enter', 'input[value=promise]')
  await press('Shift+Tab', '#back')
  await press('Enter', '.sample summary')
  await page.close()
  console.log('Landscape keyboard focus and popover dismissal passed')
}

let browser
try {
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
  for (const size of [[1440, 900], [390, 844], [320, 700], [360, 800], [768, 1024], [1024, 768], [1920, 1080], [390, 844, false]]) {
    await inspect(browser, ...size)
  }
  await landscapeKeyboard(browser)
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server.close()
}
