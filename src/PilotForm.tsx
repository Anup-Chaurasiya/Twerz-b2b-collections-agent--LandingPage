import { Arrow } from './Icons'
import { pages } from './pages'
import { blockers, endpoint, limits } from './pilot'

export function PilotForm() {
  return (
    <>
      <h3 id="request-title">Request early access</h3>
      <form id="pilot-form" method="post" action={endpoint} aria-labelledby="request-title"
        aria-describedby="pilot-notice" autoComplete="off" noValidate>
        <fieldset disabled>
          <div className="pilot-names">
            <div>
              <label htmlFor="firstName">First name</label>
              <input id="firstName" name="firstName" required maxLength={limits.firstName}
                aria-describedby="firstName-error" />
              <p id="firstName-error" className="field-error" />
            </div>
            <div>
              <label htmlFor="businessName">Business name</label>
              <input id="businessName" name="businessName" required maxLength={limits.businessName}
                aria-describedby="businessName-error" />
              <p id="businessName-error" className="field-error" />
            </div>
          </div>
          <div>
            <label htmlFor="contact">Email or phone number</label>
            <input id="contact" name="contact" required maxLength={limits.contact}
              autoCapitalize="none" spellCheck={false} aria-describedby="contact-error" />
            <p id="contact-error" className="field-error" />
          </div>
          <div>
            <label htmlFor="blocker">What delays payment most often? <span>(optional)</span></label>
            <select name="blocker" id="blocker" aria-describedby="blocker-error">
              <option value="">Choose a reason</option>
              {blockers.map(reason => <option key={reason}>{reason}</option>)}
            </select>
            <p id="blocker-error" className="field-error" />
          </div>
          <p id="pilot-notice">
            Twerz keeps your request for 90 days from first submission. Anup may email or call you about the pilot.
            Leave out invoice, buyer and bank details. Read our <a href={pages.privacy.path}>privacy notice</a> and{' '}
            <a href={pages.terms.path}>pilot terms</a>. To stop follow-up or remove your details,{' '}
            <a href={pages.contact.path}>contact us</a>.
          </p>
          <button type="submit" className="button primary">
            <span>Request early access</span> <Arrow />
          </button>
        </fieldset>
        <noscript>Enable JavaScript to submit your request. The sample invoice is still available.</noscript>
      </form>
      <p id="request-error" role="alert" />
      <p id="request-status" role="status" tabIndex={-1} />
    </>
  )
}
