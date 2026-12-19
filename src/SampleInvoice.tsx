import { Arrow, DocumentIcon, Paperclip } from './Icons'
import { formatINR, principal, promised } from './recovery'

function Invoice() {
  return (
    <div className="invoice">
      <h2 className="invoice-heading">Invoice <span>VG-1024</span></h2>
      <p className="invoice-item">
        Machined flanges <time dateTime="2026-05-08">Due 8 May 2026</time>
      </p>
      <p className="outstanding">
        <span className="paper-label">Outstanding amount</span>
        <span data-outstanding>{formatINR(principal)}</span>
      </p>
      <p className="stamp">38 days overdue</p>
      <dl className="ledger">
        <div className="invoice-row"><dt>Invoice total</dt><dd>{formatINR(principal)}</dd></div>
        <div className="invoice-row" data-reply="promise"><dt>Promised</dt><dd>{formatINR(promised)}</dd></div>
        <div className="invoice-row" data-reply="claim" hidden><dt>Claimed</dt><dd>{formatINR(promised)}</dd></div>
        <div className="invoice-row" data-reply="challan" hidden><dt>Challan</dt><dd>DC-118</dd></div>
        <div className="invoice-row"><dt>Received</dt><dd id="received">{formatINR(0)}</dd></div>
      </dl>
    </div>
  )
}

function BuyerNote() {
  return (
    <>
      <div className="note" data-reply="promise">
        <p className="paper-label">Buyer’s message &nbsp;·&nbsp; <time dateTime="2026-06-10">10 June</time></p>
        <blockquote lang="hi-Latn">“<mark>Friday</mark> tak <mark>₹1 lakh</mark><br /> bhej denge.”</blockquote>
        <p>We’ll send ₹1 lakh by Friday.</p>
      </div>
      <div className="note" data-reply="claim" hidden>
        <p className="paper-label">Buyer’s message</p>
        <blockquote lang="hi-Latn">“₹1 lakh transfer<br /> kar diya”</blockquote>
        <p>I’ve transferred ₹1 lakh.</p>
      </div>
      <div className="note" data-reply="challan" hidden>
        <p className="paper-label">Buyer’s message</p>
        <blockquote lang="hi-Latn">“Signed challan<br /> nahi mila”</blockquote>
        <p>I didn’t get the signed challan.</p>
      </div>
      <svg className="trace" data-reply="promise" aria-hidden="true" viewBox="0 0 160 90" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <path pathLength="1" d="M3 12C42 4 84 9 87 49C90 88 23 82 61 49Q100 19 154 54l-13-18 13 18-22 4" />
      </svg>
      <time className="calendar" data-reply="promise" dateTime="2026-06-12" aria-label="Promised for Friday, 12 June 2026">
        <span>June 2026</span>
        <strong>12</strong>
        Friday
      </time>
      <div className="calendar slip" data-reply="claim" hidden>
        <span>Bank check</span>
        <svg viewBox="0 0 48 44" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <path d="M3 14 24 3l21 11v2H3zM9 20v14m10-14v14m10-14v14m10-14v14M5 36h38M2 41h44" />
        </svg>
        <b id="bank-status">Pending</b>
      </div>
      <div className="calendar slip" data-reply="challan" hidden>
        <span>Challan</span>
        <b>DC-118</b>
        <svg viewBox="0 0 84 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 26C25 18 38-8 26 5S9 45 39 12c-12 24 13-14 7 6 14-10-1 6 33-11M24 28l45-7" />
        </svg>
        Signed
      </div>
    </>
  )
}

export function SampleInvoice() {
  return (
    <section className="sample" aria-labelledby="sample-caption">
      <div className="papers">
        <Invoice />
        <Paperclip />
        <BuyerNote />
      </div>
      <div className="sample-controls">
        <p id="sample-caption"><DocumentIcon /> Sample invoice · Interactive demo</p>
        <details>
          <summary className="text-action">
            <span className="trace-label">Trace promise</span>
            <span className="reset-label">Reset sample</span>
            <Arrow />
          </summary>
          <p className="result" role="status">Friday has passed. Check your bank for ₹1,00,000.</p>
        </details>
        <button className="text-action" type="button" id="reset" hidden>
          <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M4 4v6h6M4 10a8.5 8.5 0 1 1 .6 6" />
          </svg>
          Reset sample
        </button>
      </div>
    </section>
  )
}
