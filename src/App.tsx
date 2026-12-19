import { SampleInvoice } from './SampleInvoice'
import { RecoveryPanel } from './RecoveryPanel'
import { Arrow, Play } from './Icons'
import { FollowUp, OwnerDecisions, Questions, Pilot, Footer } from './LandingSections'

export function Header() {
  return (
    <header className="masthead container" id="top">
      <a className="wordmark" href="/">
        <img src="/shield.svg" alt="" width="36" height="40" />
        VasooliGuard
      </a>
      <a className="status" href="/#pilot">Early access</a>
    </header>
  )
}

function Booking({ contact }: { contact: string }) {
  if (contact) return <a className="button primary" href={contact}>Book a demo <Arrow /></a>
  return (
    <>
      <button type="button" className="button primary" popoverTarget="booking">Book a demo <Arrow /></button>
      <div id="booking" popover="auto" aria-labelledby="booking-title" role="group">
        <h2 id="booking-title">Demo bookings haven’t opened yet.</h2>
        <p>You can request early access to the pilot or try the sample invoice now.</p>
        <a href="#pilot" className="button primary" autoFocus>Request early access <Arrow /></a>
        <button className="text-action" type="button" popoverTarget="booking" popoverTargetAction="hide">
          Back to the sample <Arrow />
        </button>
      </div>
    </>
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
                VasooliGuard helps you track overdue invoices, check buyer promises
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
        <Questions />
        <Pilot contact={contact} />
      </main>
      <Footer />
    </>
  )
}
