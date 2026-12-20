# Twerz • Landing website release

**Start in the current local landing repository.** This plan supersedes earlier VPS and staging instructions for Phases 15–16. Leave Phases 10–14 intact except for compatibility fixes. Preserve the approved VasooliGuard presentation and Twerz operator details. Check the actual working tree and current LAUNCH_STATUS.md first. GitHub may be behind. Protect uncommitted work. Use the current package manager. Avoid another general audit.

**Scope** — One production site and local testing. No staging host or staging domain. Only after domain ownership and DNS control are confirmed, use https://twerz.com with www redirected to the same path and query. Reserve app.twerz.com for the separate future application. Leave its DNS, code, sessions and data untouched. No wildcard routes, public product login, checkout, credits, invoice upload, customer dashboard or new application infrastructure.

**Run one phase at a time.** Use targeted file reads and tests. Record evidence privately in LAUNCH_STATUS.md. End in five bullets or fewer with changes, local tests, live checks, missing inputs and next action. No secrets or raw lead records in logs, screenshots, chat, Git or public assets. Never mark a live check passed on fixtures. Do not publish, change DNS, purchase services, migrate live records, send email or create a real booking without specific authorisation.

## Marketing update after Phase 16

The ten-page release stays local pending separate publication approval. The only approved live change was the HTTP apex redirect in [the scoped rule](ops/cloudflare/https-redirect.json). The www rule remains separate. Disable only the apex rule to roll back that change. Recheck HTTP and both www schemes with a nested path and query.

- Anup should review private D1 enquiries daily while mail is off. Arrange cover and verify support and privacy round trips before promotion. Reconcile pending jobs before enabling any sends.
- Set `DEMO_CONTACT_URL` to the public Cal.com event for booking. Clear it to use the early-access fallback. Before promotion, verify the fictional walkthrough description, duration, slots, invitations, cancellation and rescheduling.
- Keep `PUBLIC_MEASURE=false` on the builder and `MEASURE=false` on the Worker until aggregate counts are approved. Cloudflare Web Analytics runs separately. Check the provider settings, notice and retention on release.
- Verify the pilot scope, onboarding, data handling and proposed continuation with the founder. With five manufacturers, check whether at least four can explain the fictional sample, receipt confirmation and optional continuation. Record any misunderstanding privately.
- Run `npm run release:check`, `npm run test:worker`, and `npm run test:operations` before the final `npm run build:launch` for https://twerz.com. Preserve live intake with PAUSED=false and keep mail and measurement disabled. The paused initial-deployment defaults below are historical for this release.
- After publication approval, verify all ten live pages, workbook, custom HTML 404, API responses and mobile intake. With Search Console access, verify property ownership, submit the ten-page sitemap and inspect each canonical URL. Record indexing evidence separately.

## 15A • Adapt existing code locally

1. Keep Vite’s generated multi-page HTML, guide URLs, approved responsive UI and domain settings. Use Cloudflare Workers Static Assets for dist and Worker handlers for dynamic requests. Set workers_dev and preview_urls explicitly false for production. Preserve real 404 responses and API status codes. Serve public files directly, without invoking the Worker unnecessarily. Never expose private pages as static assets.
2. Preserve POST /api/early-access and its response format. Isolate storage and mail logic behind small functions. Implement a D1 adapter for production and local Wrangler tests. The current Node listener, filesystem, node:sqlite, background process and terminal scripts need equivalents. Do not assume a compatibility flag makes a persistent local file available. Reuse validation and business logic. Avoid duplicate public endpoints, databases or workers.
3. Create versioned, additive migrations. Preserve existing IDs or map old IDs to stable new ones. Keep the unique normalised contact constraint. Commit a new lead and its notification jobs atomically with a D1-supported transaction mechanism such as batch. A duplicate must create no new notifications or analytics conversions. Test concurrent submissions. A retried request must be safe after a lost response.
4. Use a scheduled Worker to process bounded batches of queued jobs. Claim jobs atomically with an expiring lease. Use stable Resend idempotency keys, limited retries and a private failed-job view. Recover interrupted work and flag uncertain deliveries for review before provider retry protection expires. Skip suppressed, deleted or expired leads. Email lead gets one receipt plus founder alert. Phone lead gets a private callback task plus founder alert. Preserve the saved lead if delivery fails. Do not resubmit old jobs during import.
5. Preserve existing founder lead management. If /admin exists, protect it and every private API with a founder-only policy, enforce identity server-side, deny by default, protect state changes against CSRF and disable caching. For Cloudflare Access verify the token, issuer, audience, expiry and allowed identity. Ensure alternate routes cannot bypass access. If only CLI management exists, provide a working private D1 equivalent and report what is available. Do not expose a lead list or build a CRM.
6. Keep the real Cal.com event URL in DEMO_CONTACT_URL. Always leave the early-access form reachable. If booking is unavailable, keep a verified support route. Log a click only as a click. Count confirmed bookings from the provider, reconcile manually if necessary. Use Cloudflare Web Analytics for traffic if configured. Keep anonymous aggregate conversion counts separate. Never send identifiers, emails, names, phone numbers or arbitrary URLs to analytics. Check privacy copy against actual providers and enabled features.

**Pass** — Run affected repository tests plus Worker integration tests against disposable local D1. Include a synthetic old-schema migration and compare counts, unique contacts, dates, suppression flags and pending jobs. Test failures from the matrix below. Keep outbound provider calls disabled. Report missing live settings and any CPU or quota concerns.

## 15B • Backups, scale and release preparation

- Retain active early-access records for 90 days from original submission and expire associated tasks and customer data. Remove access to expired data on time and run scheduled cleanup. Give each backup a 30-day lifetime from creation. Keep the privacy text accurate about removal from active records versus backup rotation.
- Use D1 Time Travel within seven days. Verify a live bookmark. Follow the [manual encrypted backup and recovery procedure](ops/cloudflare/README.md#active-recovery-procedure) before schema changes. Check isolated recovery with mail held and reapply deletion and expiry. R2, automated exports, mirror and backup Worker are deferred.
- Monitor API errors, database rows read and written, storage, Worker CPU, mail backlog, quota use and manual archive deletion deadlines. Review dashboards manually at 70% of each quota. Index contact, pending jobs and expiry queries. Bound analytics writes and paginate private lists. Drop low-priority analytics first. Never label a failed save successful. Set a verified support email and booking link as independent fallbacks.
- Prepare a private, versioned data export and import test using synthetic data. Include field mappings, UTC timestamps, IDs, consent, suppression and send status. For later PostgreSQL moves, briefly pause writes and job processing, export, import, reconcile counts and pending jobs, switch one writer, then reopen. Have a rollback plan for any post-switch records. Switching the future main application on requires no landing database move.
- Prepare exact commands and a short operator runbook. Preserve mail DNS records and future subdomains. Document a non-destructive first release, a previous-version rollback and how to retain new leads if a migration fails. Keep production secrets out of Vite public settings. Report optional R2 subscription and paid limits before provisioning.

## 16 • Launch without permanent staging

Run npm run release:check with local fixtures and installed Chrome. Then run npm run build:launch LAST with the confirmed NEXT_PUBLIC_SITE_URL and event link. Verify dist and the production Worker configuration locally with isolated data and the mail transport disabled. Check the actual release artifact. Do not rebuild a preview over it. Validate deployment packaging with a dry run. Keep a proven fallback artifact and a current backup before database changes.

| Failure case | Required evidence |
|---|---|
| Tap twice, reconnect or retry after a timeout | One lead, one set of jobs and one saved conversion |
| Invalid input, spam, database outage or quota exhaustion | Honest response, preserved form values, rate limits and contact fallback |
| Mail outage, repeated scheduled run or interrupted task | Saved lead survives, no repeated sends, failure visible privately |
| Calendar unavailable, full or cancelled | Contact option remains available, no false conversion |
| Unauthorised visitor | No private data through pages, APIs, caches, preview URLs or alternate hosts |
| Backup restoration and deletion | Counts reconcile, deleted contacts stay removed and no old emails go out |
| Traffic surge | Static pages remain accessible, expensive work bounded and alerts observable |
| Mobile, keyboard and search | Check 360, 390 and 1440 px, focus, INR demo maths, guide links, metadata, canonical HTTPS, sitemap, robots and real 404 |
| Bad release | Previous compatible code can return without losing new leads or replaying mail |

After approval, release before promotion. Use controlled contacts for a real booking, reschedule, cancellation, email, reply, duplicate request and phone callback. Verify maintenance scheduling, access controls and D1 recovery. Verify analytics only when separately enabled. Remove test data from live metrics. Test support@twerz.com and privacy@twerz.com, including replies. Keep personal Gmail private. Confirm the actual public host is indexable, submit the sitemap in Google Search Console and inspect the home page and both guides. Preserve URLs when changing hosts. Report GO only for proven paths. If something fails, hide or roll back the affected path and keep marketing paused until fixed.

## Reference links

[Workers prices](https://developers.cloudflare.com/workers/platform/pricing/) · [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) · [D1 transactions](https://developers.cloudflare.com/d1/worker-api/d1-database/) · [D1 exports](https://developers.cloudflare.com/d1/best-practices/import-export-data/) · [R2 prices](https://developers.cloudflare.com/r2/pricing/) · [Local testing](https://developers.cloudflare.com/workers/local-development/) · [Access verification](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) · [Google hosting moves](https://developers.google.com/search/docs/crawling-indexing/site-move-no-url-changes)
