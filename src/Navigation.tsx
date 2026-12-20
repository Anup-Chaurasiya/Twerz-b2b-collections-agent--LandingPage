import { Brand } from './Brand'
import { Arrow } from './Icons'
import { pages, type PageKey } from './pages'

export function Header({ id }: { id: PageKey }) {
  return (
    <header className="masthead container" id="top">
      <Brand href="/" />
      <button hidden type="button" aria-controls="menu" aria-expanded="false">Menu</button>
      <nav aria-label="Main" id="menu">
        {(['product', 'pricing', 'resources', 'about', 'contact'] as const).map(key =>
          <a key={key} href={pages[key].path} aria-current={key === id ? 'page' : undefined}>{pages[key].label}</a>
        )}
      </nav>
      <a className="status" href="/#pilot">Request early access</a>
    </header>
  )
}

export function Footer({ home, booking }: { home: boolean; booking: string }) {
  return (
    <footer className="site-footer container">
      <div>
        <Brand href={home ? '#top' : '/'} />
        <p>Payment follow-up for Indian manufacturers.</p>
        <small>Early access</small>
      </div>
      <nav aria-label="Product">
        <strong>Product</strong>
        <a href="/product/">How it works</a>
        <a href="/#demo">Try the sample</a>
        <a href="/pricing/">Pilot &amp; pricing</a>
        <a href="/#pilot">Request early access</a>
      </nav>
      <nav aria-label="Resources">
        <strong>Resources</strong>
        <a href="/resources/">All resources</a>
        <a href={pages.reminders.path}>Reminder messages</a>
        <a href={pages.tracker.path}>Excel tracker</a>
      </nav>
      <nav aria-label="Company">
        <strong>Company</strong>
        <a href="/about/">About Twerz</a>
        <a href="/contact/">Contact</a>
        {booking && <a href={booking} data-booking="">Book a demo</a>}
      </nav>
      <nav aria-label="Site information">
        <strong>Trust</strong>
        <a href="/privacy/#data-handling">Data handling</a>
        <a href="/privacy/">Privacy</a>
        <a href="/terms/">Terms</a>
        <a href="/contact/#privacy">Deletion help</a>
      </nav>
      <div className="footer-end">
        <button type="button" id="analytics-settings" hidden>Analytics settings</button>
        {home && <nav aria-label="On this page">
          <a href="#today">Workflow</a>
          <a href="#decisions">Your decisions</a>
          <a href="#pricing">Pricing</a>
          <a href="#faq">FAQ</a>
          <a href="#pilot">Early access</a>
        </nav>}
        <a className="text-action" href="#top">Back to top <Arrow /></a>
      </div>
    </footer>
  )
}
