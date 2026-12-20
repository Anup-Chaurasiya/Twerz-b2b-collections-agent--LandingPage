import { pages } from './pages'

export function Collections() {
  return <>
    <p className="lead">Ask a vendor to show you Monday’s call list after a buyer pays half a bill on Friday. If the list still asks for the full amount, a faster reminder will only make the mistake sooner.</p>
    <p>For a manufacturer selling on credit, a payment link solves one part of collection. Someone still has to identify the bill, check the receipt, resolve delivery queries and agree the next date with the buyer. Start by finding which step takes your team the most time.</p>
    <h2>Which tool fits your accounts team?</h2>
    <dl className="cases">
      <div><dt>One person handles follow-up</dt><dd>Start with an <a href={pages.tracker.path}>Excel invoice tracker</a> if one person can refresh balances before calling. A shared sheet becomes harder to manage when two people can contact the same buyer.</dd></div>
      <div><dt>Accounts needs an accurate list of open bills</dt><dd>Check your <a href={pages.tally.path}>TallyPrime receivables report</a> first. If payments regularly sit against the wrong bill, correct those allocations before introducing another tool.</dd></div>
      <div><dt>Sales, dispatch and accounts share responsibility</dt><dd>Look for software that gives each action an owner and a deadline. Dispatch should see a request for a signed challan while accounts sees that the reminder is on hold.</dd></div>
    </dl>
    <h2>Five tests to run in a vendor demo</h2>
    <p>Give every vendor the same fictional orders. Score each test 2 if your team can complete it unaided, 1 if it needs a manual workaround and 0 if it fails. Record the workaround beside the score.</p>
    <ol>
      <li><strong>Part payment.</strong> Apply ₹35,000 to a ₹90,000 bill. Open the next reminder and check that it asks for ₹55,000.</li>
      <li><strong>Two invoices, one buyer.</strong> Put the second bill on hold for a quantity dispute. Check whether the first remains eligible for follow-up.</li>
      <li><strong>Payment claimed.</strong> Reply “paid by NEFT” before the bank credit appears. The next reminder should pause and the balance should stay open for review.</li>
      <li><strong>Repeat import.</strong> Load the same export twice. Count open invoices, reminders and assigned tasks. None should double.</li>
      <li><strong>Handover.</strong> Give a colleague the account. Can they find the last promise, its owner, the next action and an exportable history without reading your chats?</li>
    </ol>
    <p>A high total can hide a costly failure. If a tool asks a buyer to repay a settled invoice, keep sending under manual approval until the cause is fixed.</p>
    <h2>What would the software need to save?</h2>
    <p>Suppose a team spends 25 minutes each working day assembling its call list. A trial cuts that to 10 minutes. Over 22 days that frees 330 minutes, or 5½ hours. At an assumed staff cost of ₹400 an hour, that time is worth ₹2,200 a month.</p>
    <p>For a hypothetical ₹1,800 monthly quote plus ₹600 in messaging charges, the cost exceeds that time estimate by ₹200. Ask about setup, extra users, connector fees and support. Measure follow-up errors separately. Time saved doesn’t automatically reduce payroll or bring cash in earlier.</p>
    <h2>Run a small trial before switching</h2>
    <p>For one week, compare the proposed call list with your current list before anyone sends a message. Count incorrect balances, duplicate contacts and bills with no owner. Review each mismatch with accounts. Keep a copy of your current records so you can return to the old process.</p>
    <p>Twerz offers a <a href="/product/">fictional invoice walkthrough</a> and is exploring a guided pilot. The sample lets you test a claimed payment and a missing challan. It has no live bank feed, Tally sync or automatic sending. See <a href="/pricing/">pilot scope and proposed pricing</a>.</p>
  </>
}

export function Automation() {
  return <>
    <p className="lead">Before scheduling a reminder, decide what should cancel it. A buyer who reports a transfer at 9 am shouldn’t receive a demand for the same amount at 10 am while accounts checks the bank.</p>
    <p>Start by generating drafts for review. Use the buyer’s agreed payment terms and preferred channel. The schedule below is an example for a manufacturer that supplies parts on credit. Adjust it to the buyer’s payment run and your working days.</p>
    <h2>A reminder schedule for an invoice due on Monday</h2>
    <table className="workflow">
      <caption>Example for a ₹72,000 invoice due on Monday, 15 June 2026</caption>
      <thead><tr><th scope="col">When</th><th scope="col">Action if still open</th><th scope="col">Skip when</th></tr></thead>
      <tbody>
        <tr><th scope="row">Fri 12 Jun</th><td>Check that accounts has the invoice and delivery proof.</td><td>The buyer has acknowledged both.</td></tr>
        <tr><th scope="row">Mon 15 Jun</th><td>Check receipts and the buyer’s payment run.</td><td>A transfer is being matched.</td></tr>
        <tr><th scope="row">Tue 16 Jun</th><td>Send one polite request for an expected date.</td><td>A later date is already agreed.</td></tr>
        <tr><th scope="row">Thu 18 Jun</th><td>Assign a call to the account owner if there is no reply.</td><td>The buyer has raised a query.</td></tr>
      </tbody>
    </table>
    <h2>What changes when the buyer replies?</h2>
    <p>Suppose the buyer promises ₹50,000 for Friday, 19 June. Cancel Thursday’s call. Set a check for the next working day after Friday. Leave the original due date in the ledger so the team can still see how long the bill has been open.</p>
    <p>On Monday, accounts matches ₹35,000 to that promise. The bill has ₹37,000 outstanding, but the missed portion of the promise is ₹15,000. A useful message asks about that difference.</p>
    <blockquote>Thanks for the ₹35,000 received against invoice MF-216. We had noted ₹50,000 for Friday. When should we expect the remaining ₹15,000 from that instalment?</blockquote>
    <p>Record the other ₹22,000 separately and agree when to discuss it. For other situations, use the <a href={pages.reminders.path}>editable English and Hinglish reminders</a>.</p>
    <h2>Four rules for pausing a scheduled message</h2>
    <ul>
      <li><strong>Payment reported.</strong> Ask accounts to match the reference. Resume only after checking which bills the transfer covers.</li>
      <li><strong>Delivery disputed.</strong> Send the document request to dispatch. Record the buyer’s acceptance before restarting reminders.</li>
      <li><strong>Balance changed.</strong> Discard the old draft, refresh the amount and close the task if nothing remains.</li>
      <li><strong>Someone already called.</strong> Check the latest contact across channels and cancel any duplicate message.</li>
    </ul>
    <h2>How to test the schedule without contacting buyers</h2>
    <p>Run the schedule against fictional orders in draft mode. Enter a receipt after the draft is created but before the send time. Then repeat with a disputed delivery and a new promise. Check that each change stops the old draft. If a balance refresh fails, hold the entire batch for review.</p>
    <p>Use the Twerz sample to practise the decision after a buyer replies. It sends no messages. If you’re comparing vendors, take these <a href={pages.collections.path}>five collections software tests</a> to the demo.</p>
  </>
}

export function Tally() {
  return <>
    <p className="lead">If your team already uses TallyPrime, start with Bills Receivable. A bill-wise report can tell you what remains open. Add the buyer’s latest promise, who owns the next call and what could delay payment.</p>
    <h2>1. Check the bill references</h2>
    <p>Choose one buyer with two unpaid invoices. Can you see each bill’s reference, due date and pending amount? If you have only the party total, ask the person maintaining the books to check how receipts are allocated before sending invoice-specific reminders.</p>
    <p>Tally explains the difference between <a href="https://help.tallysolutions.com/receivables-payables-tracking-methods/">bill-wise tracking and other outstanding tracking methods</a>. Check the setup with your accountant before changing existing records.</p>
    <h2>2. Export the report for review</h2>
    <ol>
      <li>Open Bills Receivable in the correct company and check the report date and filters. Note the total pending amount.</li>
      <li>With the report open, press <kbd>Ctrl+E</kbd> to export the current report. Choose Excel and check the destination folder. See <a href="https://help.tallysolutions.com/tally-prime/data-management/export-data-in-tally/">Tally’s export instructions</a> for report settings.</li>
      <li>Keep a dated original in a restricted folder. In a working copy, separate invoice rows from headings and subtotals. Compare the sum of the pending amounts with the report total.</li>
    </ol>
    <h2>3. Avoid counting a part payment twice</h2>
    <p>Imagine two bills for the same dealer. The first has already received ₹25,000. Your export shows the following pending amounts.</p>
    <table className="workflow">
      <caption>Fictional dealer account after receipt allocation</caption>
      <thead><tr><th scope="col">Bill</th><th scope="col">Original</th><th scope="col">Pending</th></tr></thead>
      <tbody>
        <tr><th scope="row">A-41</th><td>₹60,000</td><td>₹35,000</td></tr>
        <tr><th scope="row">A-42</th><td>₹40,000</td><td>₹40,000</td></tr>
        <tr><th scope="row">Total</th><td>₹1,00,000</td><td>₹75,000</td></tr>
      </tbody>
    </table>
    <p>If you start with ₹35,000 pending on A-41 and subtract the same ₹25,000 again, your sheet will show only ₹10,000. For a call list, use the pending figure as exported. For the <a href={pages.tracker.path}>Excel receipt tracker</a>, enter the original ₹60,000 and the ₹25,000 receipt once instead.</p>
    <h2>4. Turn the two rows into different actions</h2>
    <p>The dealer promised the ₹35,000 on A-41 by Thursday. Set a Friday bank check for accounts. A-42 is waiting for a signed delivery note, so dispatch owns that task today. A single ₹75,000 reminder would miss both details.</p>
    <p>On the next export, match the company, financial year, party and bill reference before carrying notes forward. Review ambiguous matches manually. If a bill disappears, check for changed filters or a settlement before marking it paid.</p>
    <h2>When is a Tally connector worth testing?</h2>
    <p>If balances often change between export and follow-up, ask a vendor to demonstrate the refresh interval, how it reports a failed sync and whether it can run read-only. Test a cancelled voucher and two bills with similar references. A stale import should stop the reminder.</p>
    <p>Twerz has no live Tally integration. The proposed guided pilot starts from an export. You can <a href="/#pilot">ask about the pilot</a> without sharing a ledger or buyer details.</p>
  </>
}
