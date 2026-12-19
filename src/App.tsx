import { Brand } from './Brand'
import { SampleInvoice } from './SampleInvoice'
import { RecoveryPanel } from './RecoveryPanel'
import { Arrow, Play } from './Icons'
import { FollowUp, OwnerDecisions, Pricing, Questions, Pilot, Footer } from './LandingSections'

export function Header() {
  return (
    <header className="masthead container" id="top">
      <Brand href="/" />
      <nav aria-label="Main">
        <a href="/#pricing">Pricing</a>
        <a className="status" href="/#pilot">Early access</a>
      </nav>
    </header>
  )
}

function Booking({ contact }: { contact: string }) {
  return (
    <a className="button primary" href={contact || '#pilot'} data-booking={contact ? '' : undefined}>
      {contact ? 'Book a demo' : 'Request early access'} <Arrow />
    </a>
  )
}

export function App({ contact }: { contact: string }) {
  return (
    <>
      <Header />
      <main>
        <div className="hero">
          <div className="hero-layout container" id="demo">
            <section className="intro" aria-labelledby="headline">
              <p className="eyebrow">For Indian manufacturers selling on credit</p>
              <h1 id="headline">They said Friday.<br /><em>It’s Monday.</em></h1>
              <p className="body-copy">
                Twerz helps you track overdue invoices, check buyer promises
                and decide who to call next.
              </p>
              <div className="actions">
                <Booking contact={contact} />
                <a className="button secondary" href="#demo">
                  <Play /> Try the demo
                </a>
              </div>
            </section>
            <RecoveryPanel />
            <SampleInvoice />
          </div>
        </div>
        <FollowUp />
        <OwnerDecisions />
        <Pricing />
        <Questions />
        <Pilot contact={contact} />
      </main>
      <Footer home />
    </>
  )
}
