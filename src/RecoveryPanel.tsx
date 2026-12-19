import { Arrow, DocumentIcon } from './Icons'
import { formatINR, promised, type Scenario } from './recovery'

const choices: Record<Scenario, string> = {
  promise: 'Promise',
  claim: 'Says they paid',
  challan: 'Missing challan',
}

const amount = formatINR(promised)

export function RecoveryPanel() {
  return (
    <section className="recovery" hidden aria-labelledby="question">
      <div className="demo-top">
        <button type="button" className="text-action" id="back"><Arrow /> Back</button>
        <time dateTime="2026-06-15">Monday, 15 June 2026 · IST</time>
      </div>
      <div id="question" role="heading" aria-level={1}>What did the buyer say?</div>
      <div className="choices" role="radiogroup" aria-labelledby="question">
        {Object.entries(choices).map(([value, label]) => (
          <label key={value}>
            <input type="radio" name="reply" value={value} defaultChecked={value === 'promise'} />
            {label}
          </label>
        ))}
      </div>
      <div className="outcomes">
        <div data-step="check">
          <div className="check-replies">
            <div data-reply="promise">
              <h2>Friday has passed</h2>
              <p>They promised <strong>{amount}</strong> by <strong>Friday, 12 June</strong>. <br />Check your bank for the payment.</p>
            </div>
            <div data-reply="claim">
              <h2>Awaiting bank check</h2>
              <p>Reminders paused. Check your bank for the <strong>{amount}</strong> they say they paid.</p>
            </div>
          </div>
          <div className="demo-actions">
            <button type="button" className="button primary" id="confirm">Confirm sample receipt of {amount}</button>
            <button type="button" className="text-action" id="no-receipt">No receipt found</button>
          </div>
        </div>
        <div data-step="confirmed">
          <h2>Promise met · Invoice partly paid</h2>
          <p>Ask when the balance will arrive.</p>
          <div className="draft">
            <span>Draft only · Nothing sent</span>
            <blockquote>Thank you for the {amount}. When can we expect the remaining <strong data-outstanding /> for <span className="invoice-id">TW-1024?</span></blockquote>
          </div>
        </div>
        <div data-step="missing">
          <h2>No receipt found</h2>
          <p>Ask the buyer for the payment reference.</p>
          <div className="draft">
            <span>Draft only · Nothing sent</span>
            <blockquote>We couldn’t trace the {amount} for <span className="invoice-id">TW-1024</span>. Could you please share the UTR or payment reference?</blockquote>
          </div>
        </div>
        <div data-step="locate">
          <h2>Payment reminder paused</h2>
          <p>The buyer needs the signed delivery challan. Check <strong>DC-118</strong> against TW-1024 before following up.</p>
          <button className="button primary" id="review" type="button"><DocumentIcon /> Review sample proof</button>
        </div>
        <div data-step="proof">
          <h2>Signed delivery challan · DC-118</h2>
          <p>Payment reminder paused. Check the details before sharing a copy with the buyer.</p>
          <dl className="proof">
            <div><dt>Invoice</dt><dd>TW-1024 · Machined flanges</dd></div>
            <div><dt>Buyer’s acknowledgement</dt><dd>Signed</dd></div>
          </dl>
        </div>
      </div>
      <p className="sr-only" role="status" aria-atomic="true" />
    </section>
  )
}
