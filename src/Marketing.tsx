import { pages } from './pages'
import { pilotDuration, pilotPrice, proposedPrice } from './LandingSections'
import { Arrow } from './Icons'

export function Product() {
  return <>
    <p className="lead">A list of overdue bills tells you how much is open. The last buyer reply tells you whether to call accounts, check the bank or speak to dispatch.</p>
    <p>Try Twerz with fictional invoice TW-1024. The manufacturer supplied machined flanges worth ₹2,40,000 on credit. The buyer promised ₹1,00,000 by Friday. It’s Monday.</p>
    <a className="button primary" href="/#demo">Try the interactive sample <Arrow /></a>
    <h2>How it works</h2>
    <dl className="cases">
      <div><dt>“We’ll pay on Friday.”</dt><dd>Accounts checks for the promised instalment. If it’s missing, call for a new date and amount. Keep the original due date for ageing.</dd></div>
      <div><dt>“Please resend the challan.”</dt><dd>Ask dispatch for signed copy DC-118. Confirm that accounts has accepted the document before agreeing a payment date.</dd></div>
      <div><dt>“We already paid.”</dt><dd>Pause the reminder. Match the transfer reference to a bank credit and allocate it to this bill. Only a confirmed ₹1,00,000 receipt brings the balance down to ₹1,40,000.</dd></div>
    </dl>
    <h2>Which amount should you ask for?</h2>
    <p>On a second invoice for ₹80,000, the buyer promises ₹50,000. You match ₹30,000 to that promise. The bill still has ₹50,000 open, but only ₹20,000 is missing from Friday’s commitment. Ask about that instalment first.</p>
    <h2>What you can use today</h2>
    <p>The sample uses fixed replies. It has no live AI, Tally sync or bank access. It sends nothing to buyers. Use the <a href={pages.tracker.path}>Excel tracker</a> for your own records and adapt a <a href={pages.reminders.path}>reminder</a> after you check them.</p>
    <h2>What we’re exploring</h2>
    <p>Comparing options? Use our <a href={pages.collections.path}>five tests for payment collection software</a> before a vendor demo.</p>
    <p>In a guided pilot, an accounts team could start with an outstanding bills export, review buyer promises with Anup and agree a follow-up list. You would still approve every balance change and message.</p>
    <p>Read about <a href="/privacy/#data-handling">data handling</a> before you enquire. Keep real invoices out of the form.</p>
    <a className="text-action" href="/pricing/">See pilot scope and pricing <Arrow /></a>
  </>
}

export function PricingPage() {
  return <>
    <p className="lead">Request a conversation with Anup about how your team follows up on unpaid bills. Joining the interest list is free and doesn’t reserve a place.</p>
    <h2>Guided pilot</h2>
    <p className="price">{pilotPrice} for {pilotDuration}</p>
    <p>For selected businesses, the clock starts at onboarding. We’ll agree the scope and how to handle records before you start.</p>
    <p>The proposed pilot begins with a review of outstanding bills. Together we’d identify missed dates and missing documents, check payment claims and make a list of calls. At day 30, compare that list with your usual process.</p>
    <a className="button primary" href="/#pilot">Request early access <Arrow /></a>
    <h2>Optional continuation</h2>
    <p className="price">Proposed {proposedPrice}</p>
    <p>Ongoing reviews could include a list of buyer commitments, follow-up priorities, confirmed balances and support. These are proposed services. Availability, frequency, limits and taxes would be agreed before you decide.</p>
    <h2>Pricing questions</h2>
    <div className="answers">
      <details><summary>What happens if I stop?</summary><p>The pilot ends after 30 days. No card is required and there are no automatic charges. You can decline further contact.</p></details>
      <details><summary>When is it worth continuing?</summary><p>Compare the time spent checking promises and finding missed calls with your current sheet. If your sheet already gives you a reliable list in minutes, keep using it.</p></details>
      <details><summary>Does this include a software account?</summary><p>No. You can try the scripted sample now. There is no paid account, live integration or automated collection service for sale here.</p></details>
    </div>
    <p>See the <a href="/product/">workflow</a> and <a href="/terms/">pilot terms</a> or <a href="/contact/">ask Anup a question</a>.</p>
  </>
}

export function About() {
  return <>
    <p className="lead">Anup founded Twerz to help Indian manufacturers decide what to do after a buyer misses a payment date.</p>
    <h2>Why start with one bill?</h2>
    <p>A Friday promise might sit in a message, the signed challan with dispatch and the bank entry with accounts. On Monday morning, the owner needs to know which of those to check before calling again.</p>
    <p>That’s the question behind our <a href="/product/">sample invoice</a>. Twerz is at the early-access stage. Anup is asking manufacturers how they resolve these delays before deciding what to automate.</p>
    <h2>Talk to the founder</h2>
    <p>Anup reviews pilot enquiries. Describe one delay in your own words, leaving out buyer names, account details and invoices. See <a href="/privacy/">how we handle enquiries</a>.</p>
    <a className="button primary" href="/contact/">Contact Anup <Arrow /></a>
  </>
}

export function Resources() {
  return <>
    <p className="lead">Start with the balance. Then choose a reminder that fits the buyer’s last reply.</p>
    <h2>Check the amount due</h2>
    <p>Track promised dates, confirmed payments and days overdue. See why a ₹1 lakh promise leaves ₹2,40,000 outstanding.</p>
    <a className="text-action" href={pages.tracker.path}>Excel tracker and worked example <Arrow /></a>
    <p><a download href="/twerz-invoice-tracker.xlsx">Download the Excel workbook (.xlsx)</a></p>
    <h2>Write the next message</h2>
    <p>Adapt six English and Hinglish drafts, from a first overdue notice to a follow-up after a partial payment.</p>
    <a className="text-action" href={pages.reminders.path}>Read payment reminders <Arrow /></a>
    <h2>Choose a collections workflow</h2>
    <dl className="cases">
      <div><dt><a href={pages.tally.path}>Follow up from a TallyPrime export</a></dt><dd>Match open bills to receipts and build a call list without counting a payment twice.</dd></div>
      <div><dt><a href={pages.automation.path}>Plan automated payment reminders</a></dt><dd>Set a schedule and decide which buyer replies should stop a reminder.</dd></div>
      <div><dt><a href={pages.collections.path}>Compare B2B payment collection software</a></dt><dd>Run five vendor tests and estimate the cost of changing tools.</dd></div>
    </dl>
    <h2>Practise with a fictional invoice</h2>
    <p>Choose a buyer reply and see when to wait, check or call. No upload or sign-in required.</p>
    <a className="text-action" href="/product/">Explore the Twerz workflow <Arrow /></a>
  </>
}
