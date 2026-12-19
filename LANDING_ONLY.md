# VasooliGuard | Finish the marketing website

## Rules

Phase 9 is complete. Start at 10. This file replaces the older launch prompts. Work only in the landing repo. Keep React, Vite, TypeScript, Node, SQLite, the approved design, the sample invoice and both guides. Ignore the Python kit. Exclude the product app, accounts, dashboards, subscriptions, credits and checkout.

Read applicable repo instructions, this Rules section, the requested phase and its latest status row. Inspect only relevant code and tests. Preserve local edits and existing data. Implement, test, fix and record results. Do not repeat the audit. Use existing dependencies where practical. Keep private notes and all secrets out of the build, Git, logs and replies. Test with synthetic records. Obtain explicit permission before external test sends, bookings, purchases, DNS changes or deployment.

Update one row per phase in local LAUNCH_STATUS.md. Record local result, live result, remaining input and evidence. Never label a mock or click as live success. Missing provider details block only the dependent check. Continue independent work within the requested scope. Return at most five short bullets covering changes, tests, live status, blocker and next action. Omit full logs, unchanged files and code dumps. Run affected checks now and the full suite before release. Stop after requested phases.

## 10 Booking

Founder setup — Create one 15-minute Cal.com event, connect the calendar used for conflicts, select Google Meet, set real availability in Asia/Kolkata, add a buffer and enable invites, rescheduling and cancellation. Open the event link signed out. Put that public HTTPS event URL in DEMO_CONTACT_URL in ignored .env.local. Preserve other variables. Restart the dev server. No calendar API key is needed for a link.

Codex — Inspect Booking in src/App.tsx and Pilot in src/LandingSections.tsx. Both already accept contact. Reuse the URL validation in scripts/discovery.mjs and settings in vite.config.mjs. Prefer direct hosted booking for launch. Avoid new calendar code, SDKs or embeds. If no link exists, offer Request early access immediately instead of a closed-booking notice. Preserve the separate sample action. Keep early access available when slots run out. Do not send contact data in URLs.

Prove — Adapt scripts/check-landing.mjs and scripts/check-seo.mjs for both configured and blank states. Existing tests expect a popover. Preserve equivalent keyboard and fallback coverage. Test both links at 390 and 1440 px, malformed URL rejection and no production test URL. Run npm run test:seo and npm run test:landing. Isolate test settings from .env.local. For a controlled live booking verify both calendar entries, Meet access, reschedule and cancellation. Record pending if unavailable.

## 11 Early-access emails

Founder setup — Choose an owned domain, verify the Resend sender and prepare a monitored inbox. Set RESEND_API_KEY, MAIL_FROM, FOUNDER_EMAIL and REPLY_TO on the server only. Document names in .env.example. Keep live sending disabled in dev and tests.

Codex — Extend server/store.mjs and server/early-access.mjs. Keep POST /api/early-access, the existing schema and contact uniqueness. Migrate additively. In one transaction, save each new request and enqueue a founder alert plus an acknowledgement for email contacts only. No backfill sends. A duplicate queues nothing. A phone-only lead gets an on-page receipt and a private follow-up task. The scheduler owns meeting email. Use concise messages with no private details in subjects.

Add a restart-safe Node worker with a stable key per job, bounded retries, timeouts, permanent-failure review and private queue inspection. Keep retries within provider deduplication limits. Check uncertain sends before retrying. Never tell a visitor mail was delivered just because a row was saved.

Prove — Extend npm run test:pilot for email, phone, duplicate, simultaneous submit, migration, transaction rollback, outage, recovery and retry. Test the actual acknowledgement and reply path later using controlled inboxes. Verify the founder receives one alert per new request.

## 12 Offer and pricing

Preserve the UI. Add one clear pricing section and update FAQ and navigation. Recommended offer for founder approval — free 15-minute walkthrough, selected businesses get a guided 30-day pilot at ₹0 from onboarding, proposed continuation at ₹1,499 per business per month. No card or automatic charge. No recovery promises. Publish only approved terms the founder can deliver. If undecided, label pricing pending internally and use a truthful invitation. Link to booking or early access. Verify mobile copy, keyboard use, real destinations and consistent amounts with npm run test:landing.

## 13 Privacy, terms and contact

Confirm the public operator name, monitored support and deletion address, retention period, actual providers and pilot conditions. Add Privacy, Terms and Contact through the existing multi-page setup in src/pages.ts and vite.config.mjs. Update footer, src/PilotForm.tsx notice, navigation, metadata, sitemap and page-count tests. Explain permitted follow-up, stored data, removal method and who receives requests. No invoice uploads or buyer contact. Keep unconfirmed details out of the live build. Test direct page loads, accessibility, reply link, SEO and all existing guide links.

## 14 Lead follow-up and measurement

Extend npm run pilot:requests with private status updates by opaque ID. Track new, contacted, booked, attended, pilot agreed, closed and do-not-contact. Never expose a lead list over HTTP. Honour suppression in queued work. Keep deletion and backup expiry consistent with the published notice.

Reuse existing event hooks. Count page views, sample starts, pricing views, booking clicks and first successful saves. The server already supports pilot_request_saved on insert. Connect a private aggregate sink if absent. Use provider-confirmed bookings and manually record attendance for the first five businesses. Never count a click as a booking. Exclude test events, contact fields, free text, full URLs and invoice values. Verify duplicate handling, opt-out and counts. Update privacy copy if data use changes.

## 15 Production preparation and staging

Confirm domain, host and backup destination. Use one persistent Node service behind HTTPS serving the built site and proxying /api/early-access on the same origin. Keep the API loopback binding if proxy and API share a host. Static-only hosting loses form functionality. Follow LAUNCH.md and PILOT.md. Configure NEXT_PUBLIC_SITE_URL on builder and API, DEMO_CONTACT_URL at build time, PILOT_DATA_DIR on a private persistent mount, separate PILOT_BACKUP_DIR and optional PILOT_PORT. Include worker scheduling, private mail settings and alerts for failed saves and stuck jobs.

Prepare exact commands for the selected host, HTTPS redirects, migrations, rollback and restore. Keep staging private and non-indexable. Back up before migration. Verify an isolated restore with sending disabled. After authorisation test restart persistence, proxy limits, calendar, inbox delivery, reply and failure handling on staging. Preserve prior leads and the last good release.

## 16 Release and final verification

Run npm run release:check with isolated preview settings and installed Chrome. This rebuilds dist as a preview. Run npm run build:launch LAST with the approved production settings. Verify the final files, canonical origin, sitemap, robots, social preview, price, privacy links and both booking destinations. Never upload the preview build.

Deploy only when authorised. Before promotion, verify the live domain on phone and desktop. Use controlled test identities. Book, move and cancel one meeting. Test duplicate email submission and a phone-only request. Verify durable rows, mail delivery, replies, private lead access and correct counters. Test failure recovery in staging. Exclude controlled data from marketing metrics. If a critical path fails, pause promotion, restore the known-good release if needed and preserve new leads. Record GO only after every advertised path has live evidence. List unresolved checks individually.

## Founder shortcuts

Use the prompts below in the local Codex project. Each line is a separate turn. For a smaller run, request a single phase. On a failure resume only that phase with the failing check.

1. Read Rules and Phase 10 in LANDING_ONLY.md. Implement Phase 10 only. Phase 9 is done.
2. Follow LANDING_ONLY.md Rules and Phase 11. Implement and test email delivery locally.
3. Follow LANDING_ONLY.md Rules and Phases 12–13. Finish pricing and public pages in one pass.
4. Follow LANDING_ONLY.md Rules and Phase 14. Implement private follow-up and measurement.
5. Follow LANDING_ONLY.md Rules and Phase 15. Prepare staging and list remaining live setup.
6. Follow LANDING_ONLY.md Rules and Phase 16. Run release checks and report readiness.

Provider references — [Cal.com](https://cal.com/), [Google Meet](https://cal.com/apps/google-meet), [Resend domains](https://resend.com/docs/dashboard/domains/introduction), [safe retries](https://resend.com/docs/dashboard/emails/idempotency-keys).
