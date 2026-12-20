import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const url = server.resolvedUrls.local[0]
const errors = []

async function inspect(browser, width, height) {
  const phone = width < 500
  const page = await browser.newPage({
    viewport: { width, height }, isMobile: phone, hasTouch: phone,
    reducedMotion: width === 360 ? 'reduce' : 'no-preference',
    timezoneId: 'America/New_York',
  })
  page.setDefaultTimeout(4000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', r => { if (!r.url().startsWith(url) || r.method() !== 'GET') errors.push(r.url()) })
  page.on('response', r => { if (!r.ok()) errors.push(r.url()) })
  const hit = selector => phone ? page.tap(selector) : page.click(selector)
  const choose = value => hit('input[value="' + value + '"]')
  const text = selector => page.locator(selector).innerText()
  const check = async (name, paid = false) => {
    const position = await page.locator('.outstanding').boundingBox()
    const bottom = await page.locator('#reset').boundingBox()
    console.log(width, name, Math.round(position.y), Math.round(bottom.y + bottom.height))
    if (width === 390 || width === 1440 || (width === 320 && name === 'initial')) {
      await page.screenshot({ path: '.preview/renders/demo-' + width + '-' + name + '.png', animations: 'disabled' })
    }
    assert.equal(await text('.invoice-row:first-child dd'), '₹2,40,000')
    assert.equal(await text('.invoice-row:last-child dt'), 'Received')
    assert.equal(await text('.stamp'), paid ? 'PARTLY PAID' : '38 DAYS OVERDUE')
    assert.equal(await text('#received'), paid ? '₹1,00,000' : '₹0')
    assert.equal(await text('.outstanding [data-outstanding]'), paid ? '₹1,40,000' : '₹2,40,000')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    assert.equal(await page.evaluate(() => window.scrollY), 0)
    assert.equal(await page.locator('.note:visible').count(), 1)
    assert.equal(await page.locator('.outcomes > div:visible').count(), 1)
    assert.ok(await page.isVisible('#sample-caption'))
    assert.equal(await page.locator('.invoice').count(), 1)
    return position
  }
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  await page.locator('.papers').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)))
  assert.equal((await text('#headline')).replace(/\s+/g, ' '), 'They said Friday. It’s Monday.')
  assert.equal(await page.locator('.upcoming li').count(), 5)
  await hit('.secondary')
  assert.equal(await text('.invoice-row[data-reply]:visible dd'), '₹1,00,000')
  assert.match(await text('.note:visible'), /We’ll send ₹1 lakh by Friday/)
  assert.match(await text('.outcomes'), /Friday, 12 June/)
  assert.equal(await page.locator('mark:visible').count(), 2)
  const start = await check('initial')
  await choose('claim')
  assert.equal(await text('.invoice-row[data-reply]:visible dt'), 'Claimed')
  assert.match(await text('.note:visible'), /I’ve transferred ₹1 lakh/)
  assert.match(await text('.outcomes'), /Awaiting bank check/)
  assert.match(await text('.outcomes'), /Reminders paused/)
  const claim = await check('claim')
  await hit('#confirm')
  assert.match(await text('.outcomes'), /Promise met · Invoice partly paid/)
  assert.match(await text('.outcomes'), /remaining ₹1,40,000/)
  assert.equal(await page.isVisible('#confirm'), false)
  const verified = await check('verified', true)
  await choose('promise')
  await hit('#no-receipt')
  assert.match(await text('.outcomes'), /UTR or payment reference/)
  const missing = await check('missing')
  await hit('#reset')
  await choose('challan')
  assert.match(await text('.note:visible'), /I didn’t get the signed challan/)
  assert.match(await text('.outcomes'), /Payment reminder paused/)
  assert.equal(await page.isVisible('#confirm'), false)
  const challan = await check('challan')
  await hit('#review')
  assert.match(await text('.outcomes'), /Signed delivery challan · DC-118/)
  const proof = await check('proof')
  await hit('#reset')
  assert.ok(await page.isChecked('[value=promise]'))
  assert.ok(await page.isVisible('#confirm'))
  if (phone) await hit('#confirm')
  else await page.dblclick('#confirm')
  const direct = await check('direct', true)
  await hit('#reset')
  assert.equal(await text('#received'), '₹0')
  await choose('claim')
  await hit('#no-receipt')
  assert.match(await text('.outcomes'), /payment reference/)
  assert.equal(await text('#received'), '₹0')
  await hit('#back')
  assert.ok(await page.isVisible('#headline'))
  await hit('summary')
  assert.ok(await page.isChecked('[value=promise]'))
  for (const rect of [claim, verified, missing, challan, proof, direct]) {
    assert.ok(Math.abs(rect.y - start.y) < 1 && Math.abs(rect.x - start.x) < 1, 'balance moved at ' + width)
  }
  await page.close()
}

async function motion(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  const papers = page.locator('.papers')
  // Sample the same frame as the click so the checks don't depend on machine speed.
  const cues = selector => papers.evaluate((el, trigger) => {
    document.querySelector(trigger).click()
    return el.getAnimations({ subtree: true }).map(a => {
      a.pause()
      return { text: a.effect.target.textContent, delay: a.effect.getTiming().delay }
    }).sort((a, b) => a.delay - b.delay).map(cue => cue.text)
  }, selector)
  const promise = await cues('.sample summary')
  assert.deepEqual(promise.slice(0, 2), ['Friday', '₹1 lakh'])
  assert.deepEqual(promise.slice(-2).sort(), ['12', '₹1,00,000'])
  assert.equal(await page.innerText('#received'), '₹0')
  assert.deepEqual(await cues('#confirm'), ['₹1,00,000', '₹1,40,000', 'Partly paid'])
  assert.equal(await page.innerText('.outstanding [data-outstanding]'), '₹1,40,000')
  assert.deepEqual(await cues('#reset'), [])
  assert.equal(await page.innerText('#received'), '₹0')
  await page.tap('#back')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.tap('.secondary')
  assert.equal(await papers.evaluate(el => getComputedStyle(el.querySelector('.trace')).opacity), '1')
  assert.equal(await papers.evaluate(el => el.getAnimations({ subtree: true }).length), 0)
  assert.deepEqual(await cues('#confirm'), [])
  assert.equal(await page.innerText('#received'), '₹1,00,000')
  assert.equal(await page.innerText('.outstanding [data-outstanding]'), '₹1,40,000')
  await page.close()
}

async function entryPoints(browser) {
  const page = await browser.newPage()
  await page.addInitScript(() => {
    window.events = []
    window.twerzEvent = event => {
      window.events.push(event)
      throw new Error('Simulated adapter failure')
    }
  })
  await page.goto(url + '#demo')
  assert.ok(await page.isVisible('#confirm'))
  await page.click('input[value=claim]')
  await page.evaluate(() => {
    document.querySelector('#confirm').click()
    document.querySelector('#confirm').click()
  })
  assert.equal(await page.innerText('#received'), '₹1,00,000')
  await page.click('#reset')
  await page.click('#pricing a[href="#pilot"]')
  assert.deepEqual(await page.evaluate(() => window.events.filter(e => e.name !== 'pricing_view')), [
    { name: 'page_view' },
    { name: 'demo_started' },
    { name: 'scenario_selected', scenario: 'claim' },
    { name: 'receipt_confirmed_demo' },
    { name: 'early_access_clicked' },
  ])
  await page.close()
  const fallback = await browser.newPage({ javaScriptEnabled: false })
  await fallback.goto(url)
  await fallback.click('summary')
  assert.ok(await fallback.isVisible('.result'))
  assert.equal(await fallback.isVisible('#confirm'), false)
  await fallback.close()
}

async function keyboard(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(url)
  await page.focus('.secondary')
  const press = key => page.keyboard.press(key)
  const focused = sel => page.locator(sel).evaluate(el => document.activeElement === el)
  await press('Enter')
  assert.ok(await focused('input[value=promise]'))
  await press('ArrowRight')
  assert.ok(await focused('input[value=claim]'))
  await press('Tab')
  assert.ok(await focused('#confirm'))
  await press('Space')
  assert.ok(await focused('[data-step=confirmed] h2'))
  assert.match(await page.innerText('[role=status]'), /Outstanding ₹1,40,000/)
  await press('Tab')
  assert.ok(await focused('#reset'))
  await press('Enter')
  assert.ok(await focused('input[value=promise]'))
  await press('ArrowLeft')
  await press('Tab')
  assert.ok(await focused('#review'))
  await press('Enter')
  assert.ok(await focused('[data-step=proof] h2'))
  await press('Shift+Tab')
  await press('Shift+Tab')
  await press('Space')
  assert.ok(await focused('.secondary'))
  // Interrupt the CSS trace before it finishes. No delayed result may replace the new reply.
  await page.evaluate(() => {
    document.querySelector('.secondary').click()
    document.querySelector('.trace').getBoundingClientRect()
    document.querySelector('input[value=claim]').click()
    document.querySelector('input[value=challan]').click()
  })
  await page.waitForTimeout(850)
  assert.ok(await page.isVisible('#review'))
  assert.ok(!await page.isVisible('.trace'))
  assert.doesNotMatch(await page.innerText('[role=status]'), /Friday|Awaiting bank check/)
  assert.equal(await page.innerText('#received'), '₹0')
  await page.close()
}

let browser
try {
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
  for (const size of [[1440, 900], [390, 844], [360, 800], [320, 700], [820, 900], [1280, 720]]) {
    await inspect(browser, ...size)
  }
  await keyboard(browser)
  await motion(browser)
  await entryPoints(browser)
  assert.deepEqual(errors, [])
  console.log('Demo browser checks passed')
} finally {
  await browser?.close()
  await server.close()
}
