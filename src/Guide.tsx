import { Arrow } from './Icons'
import { pages, type GuideKey } from './pages'
import { Automation, Collections, Tally } from './CollectionsGuides'

function Reminders() {
  return (
    <>
      <p className="lead">
        A useful reminder names the bill, states the amount you’re following up on and asks
        one question the buyer can answer. Check your bank receipts before you write.
      </p>
      <p>
        In this fictional example, invoice TW-1024 for machined flanges was due on 8 May.
        The buyer promised ₹1 lakh by Friday, 12 June. On Monday, 15 June, the full
        ₹2,40,000 is still outstanding. Choose a short WhatsApp message or use the same text in an email.
        For email, try the subject “Payment update requested for TW-1024”. Replace all sample details before sending.
      </p>

      <h2>1. The promised date has passed</h2>
      <p>Ask about the instalment the buyer promised. Keep the full balance in your records.</p>
      <blockquote>
        Hello, I’m following up on the ₹1,00,000 you mentioned for Friday against
        TW-1024. Could you confirm when we can expect it?
      </blockquote>
      <p lang="hi-Latn">Namaste, TW-1024 ke liye Friday tak ₹1 lakh ki baat hui thi. Payment kab tak ho payega?</p>

      <h2>2. The buyer says they paid</h2>
      <p>Pause the reminder while you match the transfer to a bank entry.</p>
      <blockquote>
        Thanks for the update. We haven’t been able to match the transfer to
        invoice TW-1024 yet. Could you share the payment reference or UTR?
      </blockquote>
      <p lang="hi-Latn">Thank you. TW-1024 ka payment match karne ke liye UTR share kar sakte hain?</p>

      <h2>3. The buyer needs a signed delivery challan</h2>
      <p>Check the delivery details and signature on DC-118 first. Use this draft only when the correct copy is attached.</p>
      <blockquote>
        I’ve attached signed delivery challan DC-118 for the machined flanges on
        TW-1024. Could you confirm whether your accounts team can now process the invoice?
      </blockquote>

      <p lang="hi-Latn">TW-1024 ka signed challan DC-118 saath bheja hai. Kya ab payment process ho sakti hai?</p>
      <h2>4. You’ve confirmed a partial payment</h2>
      <p>Use this version only after the ₹1,00,000 receipt appears in your records.</p>
      <blockquote>
        Thank you for the ₹1,00,000 payment against TW-1024. That leaves ₹1,40,000
        outstanding. What date should we note for the balance?
      </blockquote>
      <p lang="hi-Latn">₹1 lakh mil gaye, dhanyavaad. TW-1024 ke baaki ₹1,40,000 kab tak mil sakte hain?</p>
      <h2>5. The invoice just became overdue</h2>
      <p>Use this first reminder when you have no promise yet. Check whether the buyer received the bill before asking for a date.</p>
      <blockquote>Hello, our records show ₹2,40,000 open on TW-1024, due 8 May. Could you confirm the expected payment date? I can resend the invoice if needed.</blockquote>
      <p lang="hi-Latn">Namaste, TW-1024 ka ₹2,40,000 abhi baaki hai. Due date 8 May thi. Payment kis date tak ho payega? Zaroorat ho toh invoice phir se bhej sakte hain.</p>
      <h2>6. Accounts hasn’t replied</h2>
      <p>Check that your colleague hasn’t already called. Ask for the right contact before sending another copy of the invoice.</p>
      <blockquote>Hello, I’m checking who handles payment approval for TW-1024. Could you connect me with the person reviewing this bill?</blockquote>
      <p lang="hi-Latn">Namaste, TW-1024 ki payment approval kaun dekh rahe hain? Kya aap unse baat karwa sakte hain?</p>
      <h2>When should you stop following up?</h2>
      <p>Pause while accounts matches a transfer or dispatch resolves a delivery query. If the buyer gives a date, set a check for that date. See a <a href={pages.automation.path}>sample reminder schedule</a> for the next step. Twerz doesn’t send these drafts.</p>
    </>
  )
}

function Tracker() {
  return (
    <>
      <p className="lead">
        Keep the buyer’s promise and the amount received in separate columns.
        Subtract only confirmed receipts from the original invoice amount.
      </p>
      <a className="button primary" download href="/twerz-invoice-tracker.xlsx">Download Excel tracker (.xlsx) <Arrow /></a>
      <p>The workbook has separate Invoices and Receipts sheets. Start with the Guide tab and set the review date. Use a unique reference for each allocation. Check duplicates, unmatched entries and excess receipts before following up. Keep the file on your own device.</p>
      <h2>How much of a promise is still due?</h2>
      <p>On TW-1025, ₹30,000 of an ₹80,000 invoice has been paid towards a ₹50,000 promise. The open balance is ₹50,000. The shortfall is ₹20,000. Only enter amounts against this promise if they belong to it. Leave earlier payments out of that calculation.</p>
      <h2>How do you split one transfer across two invoices?</h2>
      <p>A buyer sends ₹65,000 and confirms that ₹40,000 belongs to one bill and ₹25,000 to another. Enter two allocation rows with distinct references, such as REF81-A and REF81-B. Keep the original bank reference with your reconciliation records. Check that the two rows add up to the single credit before you use either balance.</p>
      <p>Working from TallyPrime? Check <a href={pages.tally.path}>which balance to use from the report</a> before entering receipts.</p>
      <h2>Build a simpler sheet by hand</h2>
      <p>
        Here’s a worksheet for a manufacturer selling on credit. It uses a fictional invoice
        for machined flanges and a fixed review date of 15 June 2026. Enter the headings in
        row 1 and the values below in row 2. Format rupee amounts as numbers.
      </p>
      <h2>Set up one row per invoice</h2>
      <table>
        <caption>Worked example for TW-1024</caption>
        <thead><tr><th scope="col">Cell</th><th scope="col">Column heading</th><th scope="col">Example</th></tr></thead>
        <tbody>
          {[
            ['A2', 'Invoice number', 'TW-1024'],
            ['B2', 'Due date', '8 May 2026'],
            ['C2', 'Invoice amount', '₹2,40,000'],
            ['D2', 'Promised by', '12 Jun 2026'],
            ['E2', 'Promised amount', '₹1,00,000'],
            ['F2', 'Confirmed receipts', '₹0'],
            ['G2', 'Outstanding', '=C2-F2'],
            ['H2', 'Days overdue', '=IF(G2>0,MAX(0,$K$1-B2),0)'],
            ['I2', 'Signed challan', 'DC-118'],
          ].map(([cell, label, value]) => (
            <tr key={cell}><th scope="row">{cell}</th><td>{label}</td><td>{value}</td></tr>
          ))}
        </tbody>
      </table>
      <p>
        Put the review date in K1. Enter B2, D2 and K1 as Excel dates. For a daily check,
        replace the date in K1 with <code>=TODAY()</code>. Copy the formulas in G2 and H2
        down the sheet for each new invoice.
      </p>
      <h2>Which bills are more than 30 days overdue?</h2>
      <p>In this hand-built sheet, filter column H for values greater than 30 and sort it largest first. To total those open balances, put <code>{'=SUMIF(H2:H500,">30",G2:G500)'}</code> in an empty cell. Extend both ranges together if you have more rows. An invoice exactly 30 days late stays out of this total.</p>

      <h2>What happens when the buyer promises ₹1 lakh?</h2>
      <p>
        Update D2 and E2. Leave F2 at zero until you match a receipt. On 15 June, the
        balance in G2 is still ₹2,40,000 and H2 shows 38 days overdue. The promised
        date has passed, but the original due date still determines the age of the bill.
      </p>
      <h2>How do you record a part payment?</h2>
      <p>
        Once you verify ₹1,00,000 against TW-1024, enter that amount in F2. The open balance
        becomes ₹1,40,000. If another ₹40,000 arrives, update F2 to the cumulative
        ₹1,40,000. The remaining ₹1,00,000 is what you follow up on.
      </p>
      <p>
        Keep a separate list of receipt dates and references so you can check each
        transfer once. If the balance turns negative, review which invoice the receipt belongs to.
      </p>
    </>
  )
}

const guides = {
  reminders: [Reminders, 'Reminders', pages.tracker],
  tracker: [Tracker, 'Excel tracker', pages.reminders],
  collections: [Collections, 'Choosing software', pages.automation],
  automation: [Automation, 'Reminder schedule', pages.reminders],
  tally: [Tally, 'Tally follow-up', pages.collections],
} as const

export function Guide({ id }: { id: GuideKey }) {
  const [Content, label, related] = guides[id]
  return (
    <main className="guide container">
      <nav aria-label="Breadcrumb"><a href="/">Twerz</a> / <a href="/resources/">Resources</a> / {label}</nav>
      <article>
        <h1>{pages[id].heading}</h1>
        <p className="byline">By Twerz · Updated 20 December 2026</p>
        <Content />
      </article>
      <aside aria-label="Related resources">
        <a className="button primary" href="/#demo">Try the invoice demo <Arrow /></a>
        <a className="text-action" href="/#pilot">Request early access <Arrow /></a>
        <a className="text-action" href={related.path}>{related.heading} <Arrow /></a>
      </aside>
    </main>
  )
}
