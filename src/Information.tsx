import { pilotDuration, pilotPrice, proposedPrice } from './LandingSections'
import { Product, PricingPage, About, Resources } from './Marketing'
import { pages, type InformationKey } from './pages'

type Inboxes = { support: string; deletion: string }

function Privacy({ deletion, booking }: Inboxes & { booking: string }) {
  const scheduler = booking && new URL(booking).hostname === 'cal.com' ? 'Cal.com' : 'the scheduling service'
  return (
    <>
      <p className="lead">Twerz operates this website. You can try the sample invoice and read the guides without giving us your contact details.</p>
      <h2 id="data-handling">What we save</h2>
      <p>
        When you request early access, we save your first name, business name, email address or phone number,
        the time you submitted the form and any payment delay reason you selected.
        We also record the status of follow-up tasks and email attempts, including any message ID.
        We may record a confirmed booking, whether you attended and whether you agreed to a pilot.
      </p>
      <p>
        Cloudflare Web Analytics measures traffic and performance separately. We store your analytics choice in this browser.
        You can change it at any time using Analytics settings in the footer.
      </p>
      <p>
        If you allow analytics, we load Google Analytics through Google Tag Manager. Google uses cookies to measure visits,
        traffic sources, page views, demo interactions, downloads, booking clicks and successful enquiry submissions.
        We don’t send form entries or invoice details to Google Analytics. Advertising features are disabled.
        Declining leaves the site fully usable. See <a href="https://policies.google.com/technologies/partner-sites">how Google uses data</a>.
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
        and remove it and its tasks during cleanup.
      </p>
      <p>
        We use Cloudflare D1 Time Travel to recover records from the past seven days.
        We may also make encrypted backups manually. We delete each manual backup within 30 days of creation.
      </p>
      <p>
        Email <a href={'mailto:' + deletion}>{deletion}</a> to stop follow-up or ask us to delete your request.
        Include the email address or phone number you used so we can find the record.
      </p>
      <p>
        We verify that you control the original email address or phone number before deleting your request.
        We remove verified requests from active records. Recovery history and existing backups may still contain a copy
        until they expire. We keep a coded record of removal or opt-out for 30 days and reapply these choices
        before using restored records.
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
        The pilot ends on day 30. You choose whether to continue. The proposed price is {proposedPrice}.
        No card is required and there are no automatic charges.
      </p>
      <p>
        See <a href="/pricing/">pilot pricing</a> or <a href={pages.contact.path}>contact Twerz</a> with questions.
        Our <a href={pages.privacy.path}>privacy notice</a> explains how we use your details.
      </p>
    </>
  )
}

function Contact({ support, deletion, booking }: Inboxes & { booking: string }) {
  return (
    <>
      <p className="lead">
        For help with Twerz or questions about the pilot, email <a href={'mailto:' + support}>{support}</a>.
      </p>
      <p>Anup reviews early-access requests. For a conversation about a missed payment date, <a href="/#pilot">request early access</a>. A request doesn’t guarantee an invitation or a reply by a specific date.</p>
      {booking && <p><a href={booking} data-booking="">Book a demo</a> to walk through the fictional invoice with Anup.</p>}
      <h2 id="privacy">Privacy and deletion</h2>
      <p>
        Email <a href={'mailto:' + deletion}>{deletion}</a> to stop follow-up or request deletion.
        Include the email address or phone number you used for early access. Anup will check that you control it before removing the request.
      </p>
      <p>Please leave out buyer details, invoices and bank information.</p>
      <p>Read the <a href={pages.privacy.path}>privacy notice</a> and <a href={pages.terms.path}>pilot terms</a>.</p>
    </>
  )
}

const headings: Partial<Record<InformationKey, string>> = {
  product: 'Which overdue bill needs a call today?',
  pricing: 'Pilot and pricing',
  about: 'About Twerz',
  resources: 'Payment follow-up tools',
}

export function Information({ id, support, deletion, booking }: Inboxes & { id: InformationKey; booking: string }) {
  const Content = { product: Product, pricing: PricingPage, about: About, resources: Resources, privacy: Privacy, terms: Terms, contact: Contact }[id]
  return (
    <main className="guide information container" id={id === 'pricing' ? id : undefined}>
      <nav aria-label="Breadcrumb"><a href="/">Twerz</a> / {pages[id].label}</nav>
      <h1>{headings[id] ?? pages[id].label}</h1>
      <Content support={support} deletion={deletion} booking={booking} />
    </main>
  )
}
