import { countedEvents, countEndpoint, track } from './events'
import { setupAnalytics } from './analytics'

if (import.meta.env.MODE === 'launch' && location.origin === 'https://twerz.com') setupAnalytics()
for (const link of document.querySelectorAll('a[download]')) {
  link.addEventListener('click', () => track({ name: 'file_download' }))
}

if (import.meta.env.MODE === 'launch' && import.meta.env.PUBLIC_MEASURE && !navigator.webdriver) {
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

const menuButton = document.querySelector<HTMLButtonElement>('[aria-controls="menu"]')
const menu = document.getElementById('menu')
if (menuButton && menu) {
  const narrow = matchMedia('(max-width: 62rem)')
  const setOpen = (open: boolean) => {
    menuButton.hidden = !narrow.matches
    menuButton.setAttribute('aria-expanded', String(open))
    menu.hidden = narrow.matches && !open
  }
  setOpen(false)
  narrow.addEventListener('change', () => setOpen(false))
  menuButton.onclick = () => setOpen(Boolean(menu.hidden))
  menu.onclick = event => {
    if (narrow.matches && event.target instanceof HTMLAnchorElement) {
      setOpen(false)
      menuButton.focus()
    }
  }
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && narrow.matches && !menu.hidden) {
      setOpen(false)
      menuButton.focus()
    }
  })
}
