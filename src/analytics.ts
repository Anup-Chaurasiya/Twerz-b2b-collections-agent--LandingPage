const key = 'twerz.analytics.v1'
const measurement = 'G-N6H6GE5302'
const container = 'GTM-N9C3JVJW'

declare global {
  interface Window { dataLayer?: unknown[] }
}

function choice() {
  try { return localStorage.getItem(key) } catch { return null }
}

function start() {
  if (window.analyticsEvent) return
  const queue = window.dataLayer ??= []
  function gtag(..._args: unknown[]) { queue.push(arguments) }
  gtag('consent', 'default', {
    analytics_storage: 'granted', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied',
  })
  // Keep arbitrary fragments, form parameters and full referring URLs out of reports.
  const page = new URL(location.pathname, location.origin)
  const params = new URLSearchParams(location.search)
  for (const name of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
    const value = params.get(name)
    if (value && /^[a-z0-9 _-]{1,80}$/i.test(value)) page.searchParams.set(name, value)
  }
  gtag('set', {
    page_location: page.href, page_referrer: document.referrer ? new URL(document.referrer).origin : '',
    allow_google_signals: false, allow_ad_personalization_signals: false,
  })
  gtag('js', new Date())
  queue.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
  const script = document.createElement('script')
  script.async = true
  script.referrerPolicy = 'origin'
  script.src = 'https://www.googletagmanager.com/gtm.js?id=' + container
  document.head.append(script)
  window.analyticsEvent = name => {
    // The Google tag sends the initial page view.
    if (name !== 'page_view') gtag('event', name, { send_to: measurement })
  }
}

function stop() {
  if (!window.analyticsEvent) return
  window.analyticsEvent = undefined
  Object.assign(window, { ['ga-disable-' + measurement]: true })
  for (const pair of document.cookie.split(';')) {
    const name = pair.trim().split('=')[0]
    if (name === '_ga' || name === '_ga_' + measurement.slice(2)) {
      for (const domain of ['', '; Domain=twerz.com']) document.cookie = name + '=; Max-Age=0; Path=/' + domain
    }
  }
  location.reload()
}

export function setupAnalytics() {
  const settings = document.querySelector<HTMLButtonElement>('#analytics-settings')
  if (!settings) return
  const bar = document.createElement('aside')
  bar.className = 'analytics-choice'
  bar.setAttribute('aria-label', 'Analytics settings')
  bar.innerHTML = '<span>Allow Google Analytics cookies to help us improve this site? <a href="/privacy/#data-handling">Privacy</a></span><button type="button">Decline</button><button type="button">Allow analytics</button>'
  const [decline, allow] = bar.querySelectorAll('button')
  const initial = choice()
  bar.hidden = initial === 'yes' || initial === 'no'
  document.body.append(bar)
  settings.hidden = false
  settings.onclick = () => {
    bar.hidden = false
    decline.focus()
  }
  function choose(value: 'yes' | 'no') {
    try { localStorage.setItem(key, value) } catch { /* This page only. */ }
    bar.hidden = true
    if (value === 'yes') start()
    else stop()
  }
  decline.onclick = () => choose('no')
  allow.onclick = () => choose('yes')
  const sync = () => {
    if (choice() !== 'yes') stop()
  }
  window.addEventListener('storage', sync)
  window.addEventListener('pageshow', e => { if (e.persisted) sync() })
  if (initial === 'yes') start()
}
