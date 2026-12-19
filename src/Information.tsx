import { Header } from './App'
import { Footer, pilotDuration, pilotPrice, proposedPrice } from './LandingSections'
import { pages, type InformationKey } from './pages'

type Inboxes = { support: string; deletion: string }

function Privacy({ deletion, booking }: Inboxes & { booking: string }) {
  const scheduler = booking && new URL(booking).hostname === 'cal.com' ? 'Cal.com' : 'the scheduling service'
  return (
    <>
      <p className="lead">Twerz operates this website. You can try the sample invoice and read the guides without giving us your contact details.</p>
      <h2>What we save</h2>
      <p>
        When you request early access, we save your first name, business name, email address or phone number,
        the time you submitted the form and any payment delay reason you selected.
        We also record the status of follow-up tasks and email attempts, including any message ID.
        We may record a confirmed booking, whether you attended and whether you agreed to a pilot.
      </p>
      <p>
        When measurement is enabled, we count page views, sample starts, pricing views, booking link clicks and new requests to see how people use this site.
        These totals contain no contact details, page addresses or invoice amounts. We don’t use tracking cookies.
      </p>
      <h2>Who receives your request?</h2>
      <p>
        Anup, the founder of Twerz, can review your request and contact you about the pilot using the details you gave us.
        If you give an email address, we may send a receipt. If you give a phone number, we create a private follow-up task.
      </p>
      <p>
        Cloudflare serves the website, limits repeated requests and stores early-access records in D1.
        When email is enabled, Resend processes the recipient address and message to send receipts and founder alerts.
        The alert directs Anup to the private request list.
      </p>
      {booking && <p>
        If you choose “Book a demo”, you leave this site. You share booking details directly with {scheduler}.
        We don’t add your early-access form entries to the booking link.
      </p>}
      <p>
        The sample invoice is fictional. This website doesn’t accept invoice uploads or contact buyers.
        Please keep buyer names, invoice numbers and bank details out of your request.
      </p>
      <h2>Storage and removal</h2>
      <p>
        Our retention period for an early-access request and its follow-up records is 90 days from your original submission.
        Submitting the same contact again doesn’t restart that period. After 90 days, we stop using your record
        and scheduled cleanup removes it and its tasks. Private encrypted backups expire 30 days from the creation of each backup.
      </p>
      <p>
        Email <a href={'mailto:' + deletion}>{deletion}</a> to stop follow-up or ask us to delete your request.
        Include the email address or phone number you used so we can find the record.
      </p>
      <p>
        We verify that you control the original email address or phone number before deleting your request.
        We remove verified requests from active records. A backup may still contain a copy until it expires.
        We keep a coded record of removal or opt-out for the backup period
        so a restore won’t put your request back into use.
      </p>
    </>
  )
}

function Terms() {
  return (
    <>
      <p className="lead">The Twerz demo and guides show how you might follow up on an overdue invoice. You decide whether and how to contact your buyer.</p>
      <h2>Using the sample invoice</h2>
      <p>
        The demo uses fictional replies and amounts. It doesn’t check your bank, accept invoice uploads or contact buyers.
        Verify payments in your own records before changing a balance. Twerz doesn’t guarantee recovery.
      </p>
      <h2>Joining the guided pilot</h2>
      <p>
        Requesting early access lets Anup contact you about the pilot. It doesn’t guarantee a place.
        Selected businesses pay {pilotPrice} for {pilotDuration} from onboarding.
      </p>
      <p>
        You choose whether to continue. The proposed price is {proposedPrice}.
        No card is required and there are no automatic charges.
      </p>
      <p>
        See <a href="/#pricing">pilot pricing</a> or <a href={pages.contact.path}>contact Twerz</a> with questions.
        Our <a href={pages.privacy.path}>privacy notice</a> explains how we use your details.
      </p>
    </>
  )
}

function Contact({ support, deletion }: Inboxes) {
  return (
    <>
      <p className="lead">
        For help with Twerz or questions about the pilot, email <a href={'mailto:' + support}>{support}</a>.
      </p>
      <h2>Privacy and deletion</h2>
      <p>
        Email <a href={'mailto:' + deletion}>{deletion}</a> to stop follow-up or request deletion.
        Include the email address or phone number you used for early access.
      </p>
      <p>Please leave out buyer details, invoices and bank information.</p>
      <p>Read the <a href={pages.privacy.path}>privacy notice</a> and <a href={pages.terms.path}>pilot terms</a>.</p>
    </>
  )
}

export function Information({ id, support, deletion, booking }: Inboxes & { id: InformationKey; booking: string }) {
  const Content = { privacy: Privacy, terms: Terms, contact: Contact }[id]
  return (
    <>
      <Header />
      <main className="guide information container">
        <nav aria-label="Breadcrumb"><a href="/">Twerz</a> / {pages[id].label}</nav>
        <h1>{pages[id].label}</h1>
        <Content support={support} deletion={deletion} booking={booking} />
      </main>
      <Footer />
    </>
  )
}
