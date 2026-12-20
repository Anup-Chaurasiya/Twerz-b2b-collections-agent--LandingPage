import { Arrow, Play } from './Icons'
import { pages } from './pages'
import { Challan, PromiseNote, Receipt, Trail } from './PaperTrail'
import { PilotForm } from './PilotForm'

const upcoming = [
  ['Automatic payment reminders', 'M18 9a6 6 0 0 0-12 0c0 5-2 6-2 8h16c0-2-2-3-2-8ZM10 20a2.5 2.5 0 0 0 4 0M3 4l-1 3M21 4l1 3'],
  ['AI-powered customer reply tracking', 'M12 4H5a2 2 0 0 0-2 2v15l5-4h10a2 2 0 0 0 2-2v-3M7 9h5M7 13h8M18 2l1.2 3.8L23 7l-3.8 1.2L18 12l-1.2-3.8L13 7l3.8-1.2Z'],
  ['Tally integration', 'M3 7h18l-4-4m4 14H3l4 4M6 13v-2m6 2V9m6 4v-3'],
  ['Smart bank reconciliation', 'M2 8l10-6 10 6H2ZM5 11v6m5-6v6m5-6v2m4-2v1M2 20h9m3-2 3 3 5-6'],
  ['Customer payment portals', 'M2 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2ZM2 9h20M6 15h4m5 0h3'],
]

export function ComingSoon() {
  return (
    <section className="upcoming" aria-labelledby="upcoming-title">
      <div className="container">
        <h2 id="upcoming-title">Coming soon</h2>
        <ul>
          {upcoming.map(([label, path]) => (
            <li key={label}>
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
                strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d={path} />
              </svg>
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function FollowUp() {
  return (
    <section id="today" className="follow-up section" aria-labelledby="today-title">
      <div className="container">
        <p className="eyebrow">A morning in accounts</p>
        <h2 id="today-title">Which bill needs <em>a call today?</em></h2>
        <p className="body-copy">Three buyers missed a payment date. Only one needs a reminder right away.</p>
        <ol className="sequence">
          <li>
            <div className="drawing"><Challan /><Trail /></div>
            <h3>Dispatch checks proof</h3>
            <p>The buyer needs proof of delivery. Send signed challan DC-118 and wait for their accounts team to accept it.</p>
          </li>
          <li>
            <div className="drawing"><PromiseNote /><Trail /></div>
            <h3>Accounts checks the bank</h3>
            <p>The buyer says Friday’s ₹1 lakh is on its way. Pause the reminder while you check the transfer reference.</p>
          </li>
          <li>
            <div className="drawing"><Receipt /></div>
            <h3>Call about the shortfall</h3>
            <p>A buyer promised ₹50,000 on an ₹80,000 bill. You matched ₹30,000 to that promise. Ask when the other ₹20,000 will arrive.</p>
          </li>
        </ol>
        <a className="text-action" href="/product/">See how it works <Arrow /></a>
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
          <p className="body-copy">You or your accounts team check the bank. Only after you confirm the ₹1,00,000 receipt does TW-1024 fall from ₹2,40,000 to ₹1,40,000.</p>
          <p className="body-copy"><strong>Today’s demo</strong> uses a fictional invoice and fixed replies. It has no live AI or bank connection and sends no messages.</p>
          <p className="body-copy"><strong>In the planned pilot,</strong> you could start with an export of outstanding bills from Tally or Excel. Based on a buyer’s reply, AI could suggest which payment to check first.</p>
          <p className="body-copy"><a href="/privacy/#data-handling">How we handle data</a> · <a href={pages.tracker.path}>Use the Excel tracker</a></p>
        </div>
        <div className="decision-example">
          <p className="eyebrow">Scripted example · TW-1024</p>
          <blockquote>
            <span lang="hi-Latn">“₹1 lakh transfer kar diya”</span>
            I’ve transferred ₹1 lakh.
          </blockquote>
          <dl>
            <div>
              <dt>Suggested check</dt>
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
        <p><a className="text-action" href="/pricing/">Compare pilot and monthly pricing <Arrow /></a></p>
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
