import { Brand } from './Brand'
import { Arrow, Play } from './Icons'
import { pages } from './pages'
import { Challan, PromiseNote, Receipt, Trail } from './PaperTrail'
import { PilotForm } from './PilotForm'

export function FollowUp() {
  return (
    <section id="today" className="follow-up section" aria-labelledby="today-title">
      <div className="container">
        <p className="eyebrow">Sample invoice · TW-1024</p>
        <h2 id="today-title">What should I do <em>today?</em></h2>
        <p className="body-copy">The flanges left your shop weeks ago. Before you ask for ₹2,40,000 again, check what’s holding up payment.</p>
        <ol className="sequence">
          <li>
            <div className="drawing"><Challan /><Trail /></div>
            <h3>Find the signed challan</h3>
            <p>If the buyer needs proof of delivery, match DC-118 to the invoice. Offer a signed copy before asking for payment.</p>
          </li>
          <li>
            <div className="drawing"><PromiseNote /><Trail /></div>
            <h3>Check Friday’s promise</h3>
            <p>The buyer promised ₹1&nbsp;lakh by 12&nbsp;June. Check your bank for that amount. If you can’t trace it, ask for the transfer reference.</p>
          </li>
          <li>
            <div className="drawing"><Receipt /></div>
            <h3>Call about the balance</h3>
            <p>If you confirm the ₹1,00,000 receipt, thank the buyer. Ask when they can pay the remaining ₹1,40,000.</p>
          </li>
        </ol>
      </div>
    </section>
  )
}

export function OwnerDecisions() {
  return (
    <section id="decisions" className="decisions section" aria-labelledby="decisions-title">
      <div className="container columns">
        <div>
          <h2 id="decisions-title">What stays in <em>my hands?</em></h2>
          <p className="body-copy">You confirm each receipt and decide whether to call, write or wait.</p>
          <p className="body-copy"><strong>Today’s demo</strong> uses a fictional invoice and fixed replies. It has no live AI or bank connection and sends no messages.</p>
          <p className="body-copy"><strong>In the planned pilot,</strong> you could start with an export of outstanding bills from Tally or Excel. Based on a buyer’s reply, AI could suggest which payment to check first.</p>
        </div>
        <div className="decision-example">
          <p className="eyebrow">Pilot example · TW-1024</p>
          <blockquote>
            <span lang="hi-Latn">“₹1 lakh transfer kar diya”</span>
            I’ve transferred ₹1 lakh.
          </blockquote>
          <dl>
            <div>
              <dt>AI suggestion</dt>
              <dd>Pause the reminder. Look for a matching ₹1,00,000 credit.</dd>
            </div>
            <div>
              <dt>Your decision</dt>
              <dd>“I can’t see it in the bank yet. I’ll ask for the reference and leave ₹2,40,000 outstanding.”</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  )
}

export const pilotPrice = '₹0'
export const pilotDuration = '30 days'
export const proposedPrice = '₹1,499 per business per month'

export function Pricing() {
  return (
    <section id="pricing" className="pricing section container columns" aria-labelledby="pricing-title">
      <div>
        <p className="eyebrow">Pricing · Guided pilot</p>
        <h2 id="pricing-title">{pilotPrice} for <em>{pilotDuration}</em></h2>
      </div>
      <div>
        <p className="body-copy">We’ll invite selected businesses to a guided pilot. Your {pilotDuration} start at onboarding.</p>
        <p className="body-copy">If you choose to continue, the proposed price is <strong>{proposedPrice}</strong>. No card required. No automatic charges.</p>
        <a className="button primary" href="#pilot">Request early access <Arrow /></a>
      </div>
    </section>
  )
}

const questions = [
  ['Who is Twerz for?',
    'Indian manufacturers who supply goods on credit. If you or your accounts team check overdue bills and chase payment dates, the pilot is being designed for you.'],
  ['Can I keep using Tally or Excel?',
    'Yes. The planned pilot could use an export with invoice numbers, due dates and outstanding amounts. The demo doesn’t connect to Tally or read your files.'],
  ['Will trying the demo contact my buyer?',
    'No. Every reply is fictional. Drafts stay on this page. You don’t need to sign in, upload a bill or enter a buyer’s number.'],
  ['Does a promise reduce the outstanding amount?',
    'No. Even if the buyer says they’ve paid, ₹2,40,000 stays outstanding on TW-1024. Only after you confirm the ₹1,00,000 receipt does the balance fall to ₹1,40,000.'],
  ['Will I be charged when the pilot ends?',
    `No. Selected businesses pay ${pilotPrice} for ${pilotDuration} from onboarding. You decide whether to continue. The proposed price is ${proposedPrice}. We don’t ask for a card or charge you automatically.`],
  ['What happens after I request early access?',
    'Anup may contact you to discuss how you follow up on overdue invoices and whether the pilot fits your business. A request doesn’t guarantee a place. Trying the demo doesn’t sign you up.'],
]

export function Questions() {
  return (
    <section id="faq" className="questions section container columns" aria-labelledby="faq-title">
      <h2 id="faq-title">Before you <em>join the pilot</em></h2>
      <div className="answers">
        {questions.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
      <nav aria-label="Payment follow-up guides">
        <p>Practical guides</p>
        <a href={pages.reminders.path}>Payment reminder messages <Arrow /></a>
        <a href={pages.tracker.path}>Track overdue invoices in Excel <Arrow /></a>
      </nav>
    </section>
  )
}

export function Pilot({ contact }: { contact: string }) {
  return (
    <section className="pilot section" aria-labelledby="pilot-title">
      <div className="container columns">
        <div>
          <p className="eyebrow">A note from the founder</p>
          <h2 id="pilot-title">Let’s talk about <em>one overdue bill.</em></h2>
          <p className="body-copy">
            I’d like to hear what happened after your buyer missed a payment date.
            What did they say, and what did you do next? Just tell me the story,
            without names or account details.
          </p>
          <p className="by-founder">Anup <span>Founder, Twerz</span></p>
        </div>
        <div id="pilot" className="availability" tabIndex={-1}>
          <PilotForm />
          {contact
            ? <a className="text-action" data-booking="" href={contact}>Book a demo <Arrow /></a>
            : <a className="text-action" href="#demo"><Play /> Try the sample invoice</a>}
        </div>
      </div>
    </section>
  )
}

export function Footer({ home = false }: { home?: boolean }) {
  return (
    <footer className="site-footer container">
      <Brand href={home ? '#top' : '/'} />
      {home && <nav aria-label="On this page">
        <a href="#today">How it works</a>
        <a href="#decisions">Your decisions</a>
        <a href="#pricing">Pricing</a>
        <a href="#faq">FAQ</a>
        <a href="#pilot">Early access</a>
      </nav>}
      <a className="text-action" href="#top">Back to top <Arrow /></a>
      <nav className="site-links" aria-label="Site information">
        {[pages.privacy, pages.terms, pages.contact].map(page =>
          <a key={page.path} href={page.path}>{page.label}</a>
        )}
      </nav>
    </footer>
  )
}
