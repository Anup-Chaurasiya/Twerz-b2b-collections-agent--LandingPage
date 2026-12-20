import { SampleInvoice } from './SampleInvoice'
import { RecoveryPanel } from './RecoveryPanel'
import { Arrow, Play } from './Icons'
import { ComingSoon, FollowUp, OwnerDecisions, Pricing, Questions, Pilot } from './LandingSections'

function Booking({ contact }: { contact: string }) {
  return (
    <a className="button primary" href={contact || '#pilot'} data-booking={contact ? '' : undefined}>
      {contact ? 'Book a demo' : 'Request early access'} <Arrow />
    </a>
  )
}

export function App({ contact }: { contact: string }) {
  return (
    <main>
      <div className="hero">
        <div className="hero-layout container" id="demo">
          <section className="intro" aria-labelledby="headline">
            <p className="eyebrow">For Indian manufacturers selling on credit</p>
            <h1 id="headline">They said Friday.<br /><em>It’s Monday.</em></h1>
            <p className="body-copy">
              Twerz helps you keep track of who owes you money, which payments are overdue, who needs a reminder and what customers have promised to pay. Everything stays organized, so you can spend less time following up and more time running your business.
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
      <ComingSoon />
      <FollowUp />
      <OwnerDecisions />
      <Pricing />
      <Questions />
      <Pilot contact={contact} />
    </main>
  )
}
