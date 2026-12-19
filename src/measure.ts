import { countedEvents, countEndpoint, track } from './events'

if (import.meta.env.MODE === 'launch' && !navigator.webdriver) {
  window.twerzEvent ??= async ({ name }) => {
    if (!countedEvents.some(value => value === name)) return
    await fetch(countEndpoint, {
      method: 'POST', mode: 'same-origin', credentials: 'omit', keepalive: true,
      referrerPolicy: 'origin', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })
  }
}

track({ name: 'page_view' })
const pricing = document.getElementById('pricing')
if (pricing && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return
    observer.disconnect()
    track({ name: 'pricing_view' })
  })
  observer.observe(pricing)
}
for (const link of document.querySelectorAll('a[data-booking]')) {
  link.addEventListener('click', () => track({ name: 'booking_click' }))
}
