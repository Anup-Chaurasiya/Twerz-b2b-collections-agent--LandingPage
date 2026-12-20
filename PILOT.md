# Early-access requests

## Cloudflare and local D1

[LANDING_RELEASE.md](LANDING_RELEASE.md) governs release. The Node and SQLite instructions below this section apply only to the older local tools. Never run two production writers or mail processors.

Run `npm run test:worker` for disposable synthetic checks. For manual testing with fictional details, run `npm run build`, `npx wrangler d1 migrations apply DB --local` and `npx wrangler dev --local --var PAUSED:false`. The local database stays under ignored `.wrangler/`. The configuration references production D1 and the apex domain. Keep tests local.

Use [D1 Time Travel and manual encrypted archives](ops/cloudflare/README.md#active-recovery-procedure) for production. The legacy SQLite backup command does not cover D1.

Use `npm run pilot:d1 -- <command>` in a private terminal. Do not capture or redirect output. Commands default to local D1. The optional leading `--remote` requires the configured database ID and founder-only Cloudflare account ID and token in `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. Keep those outside Worker and Vite settings. No web admin exists.

- `requests`, `queue` and `failed` accept an optional numeric offset and return up to 50 rows. `counts` shows anonymous totals and verified outcomes.
- `status <lead-id> <status>` uses the existing follow-up states. Append `provider-confirmed` for booked and `attendance-verified` for attended. Reconcile cancellations with Cal.com manually. A click never confirms a booking.
- `status <lead-id> do-not-contact` stops follow-up. Use `delete <lead-id> verified-owner` only after verifying control of the original contact and matching the ID. Deletion cascades to jobs. Removal and suppression markers use the stable lead ID.
- `resolve <job-id>` closes a callback or review. Use `retry-verified-unsent <job-id>` only after checking provider logs. Imported jobs default to dispatch disabled. Preserve IDs and UTC dates, omit submission nonces and leave dispatch at zero on imports.

Mail and aggregate counting default off. Match the build setting `PUBLIC_MEASURE` to the Worker flag `MEASURE`. The scheduler processes up to ten eligible jobs every five minutes when enabled. Keep `MAIL_ENABLED` false during local development. Before enabling it, verify the queue and private Worker settings `RESEND_API_KEY`, `MAIL_FROM`, `FOUNDER_EMAIL` and `REPLY_TO`. Keep `MEASURE` false until authorised. Cloudflare Web Analytics is unconfigured. Continue using the approved Cal.com event in `DEMO_CONTACT_URL`.

## Local preview

Use Node 22.13 or newer with built-in SQLite. From the project root run `npm ci` once, then `npm run dev`. Alternatively, run `npm run build` and `npm run preview`. Open the printed URL with `/#pilot`. Both Vite servers attach the same local endpoint. Use the loopback address for local work.

The first successful save creates `~/.vasooliguard/early-access.sqlite`. On Windows this is under the account running the server, at `%USERPROFILE%\.vasooliguard\early-access.sqlite`. To change it, set `PILOT_DATA_DIR` to an absolute private directory outside the project in the server environment or an ignored `.env.local`. Restart the server. Using a different directory starts a separate set of records.

## Private retrieval

On the machine storing the requests, use a private interactive terminal with the same account, project root and storage setting. Run `npm run pilot:requests`. The command assigns opaque IDs to older records on first use and displays one request per line, newest first. It refuses redirected input or output. Keep terminal recording and screen sharing off and close the terminal afterwards. For a hosted service, use a private administrative session with the same mounted directory and `PILOT_DATA_DIR` set explicitly.

Each record has a UTC timestamp, first name, business name, one normalised contact and an optional payment blocker. Anyone with read access to the database can read these fields. Restrict the directory and backups to the authorised operator and service account. Use encrypted volumes. Vite has no expiry timer. Keep local testing synthetic.

## Private follow-up

Use only the request ID from that list. Never paste contact details, meeting links or notes into command arguments.

- Run `npm run pilot:requests -- status ID contacted` after contact. Other ordinary states are `new`, `pilot-agreed` and `closed`.
- For the first five businesses, match each request privately to a confirmed provider booking before running `npm run pilot:requests -- status ID booked provider-confirmed`. A click alone tells you nothing about confirmation. For bookings without a matching request, use the provider's records separately.
- After the meeting, verify actual participation and run `npm run pilot:requests -- status ID attended attendance-verified`. Skip no-shows. Each milestone counts once per request and survives later status changes.
- On opt-out, pause the worker and manual outreach. With both private mounts configured, run `npm run pilot:requests -- status ID do-not-contact`. Verify the status before resuming. This permanently stops follow-up for that request, including phone tasks and retries. A message already submitted cannot be recalled. If the command fails, keep outreach paused. A keyed stop marker protects older snapshots for 30 days. Verified deletion and normal expiry also remove follow-up records.
- Run `npm run pilot:requests -- counts` to see cumulative anonymous event totals (missing events mean zero) and separate confirmed and attended totals for retained production requests. These milestones leave the report on deletion or expiry. Check for multiple requests from the same business manually.

## Behaviour

- The browser requires JavaScript to submit. The page sends a same-origin JSON POST to `/api/early-access` only on explicit submission. The receipt confirms a saved request. Failed submissions retain entries on the current page. There is no offline queue.
- The server limits first names to 60 characters, business names to 120 and contact entries to 254. It trims and normalises text, lowercases email, and converts Indian mobile numbers to +91 format. International numbers need a country code with +. The optional reason comes from a fixed list. Unknown fields are rejected.
- The contact is unique. The original request wins, including its optional reason. A committed insert and an existing contact both return the same success. A failed write returns 503. No public route lists requests.
- The endpoint limits JSON to 4 KiB and allows 20 POST attempts per minute per socket address per process. Behind a proxy this includes requests sharing that proxy address. Configure per-client limits at the edge and review the shared limit before launch. Do not log request bodies.

## Before collecting production requests

Static hosting alone cannot accept requests. The supplied service needs a single long-running Node process with built-in SQLite and a private, persistent, writable volume supporting SQLite file locking. Mount it before starting the API. Keep the database outside any served directory. Confirm the volume survives redeployments and restarts. A directory path alone cannot prove durability.

1. Set `NODE_ENV=production`, `NEXT_PUBLIC_SITE_URL` (approved HTTPS origin), `PILOT_DATA_DIR` and `PILOT_BACKUP_DIR` (separate existing absolute paths). `PILOT_PORT` defaults to 8787. The standalone process reads the environment directly.
2. From the project root, run `npm run start:api`. Serve `dist/` over HTTPS and proxy the exact path `/api/early-access` to `http://127.0.0.1:8787/api/early-access` on the same host. Preserve method, body and Origin. Disable body capture and caching on this route. Vite preview is for local use.
3. For serverless or ephemeral hosts, replace `sqliteStore` in `server/store.mjs` with a durable database adapter and provide private retrieval. Keep a unique constraint on normalised contact. In `save`, return `true` only after a new commit, `false` for a duplicate and throw on failure. Replace the SQLite backup procedure as well.

## Retention and verified deletion

Twerz operates the site. Support uses support@twerz.com. Privacy and deletion requests go to privacy@twerz.com. Cal.com handles bookings and Resend handles pilot email when enabled. Hosting is undecided.

The production API runs retention before listening and then every 24 hours while running. The first pass after downtime catches up. A failed initial check stops startup. Monitor subsequent expiry errors and service uptime. Run `npm run pilot:expire` for a one-off pass with both mounts configured. This permanently removes eligible data. Validate the mounted paths and rehearse with synthetic data first. No production schedule has been verified.

- Requests expire 90 days from the original UTC submission. A duplicate leaves that date unchanged. Removal also deletes associated email jobs and phone tasks. The daily sweep can run up to one day after the cutoff.
- Snapshot and partial files expire 30 days after their UTC creation time, recorded in the backup directory name. Keep those names intact. Other files are outside the sweep. Apply the same policy to any storage-level copies.
- Keep the current `removals.sqlite` on the private backup mount. It holds a private key, a storage identifier and 30 days of keyed contact fingerprints with removal times. Never roll it back with a snapshot. Protect this ledger like the requests themselves. Losing it prevents supported restoration.

For a deletion request, pause follow-up and the mail worker. Check control of the original address by a confirmation reply sent through that address, or verify by calling the original number. Never rely on an unverified incoming address or a new number supplied by someone else. Do not ask for invoices or bank details. If verification fails, do not disclose whether there is a record.

After verification, use an unrecorded private terminal with both mounts configured. Run `npm run pilot:delete` without arguments. Enter the original contact and attest to verification with `VERIFIED DELETE`. The command normalises the contact, records the removal and deletes the request and jobs in one transaction. It can record a removal even if only backups remain. Confirm absence privately, handle any separate provider copies as appropriate and resume the worker. The command cannot recall messages already sent or delete external bookings.

## Early-access mail and phone follow-up

The first save adds a private jobs table. Each new request and its two jobs commit together. Every new contact gets one founder alert. Email contacts get an acknowledgement, while phone contacts get an open follow-up task. Existing records and duplicate submissions generate no new jobs. The scheduler handles meeting email separately.

1. Verify an owned domain in Resend. Set `NODE_ENV=production` on the standalone API and the separate worker, using the same private `PILOT_DATA_DIR`. Only requests made through the production API are eligible for sending. Vite and test requests stay local. Keep test and production databases separate.
2. Inject `RESEND_API_KEY`, `MAIL_FROM` (verified address), `FOUNDER_EMAIL` (alert inbox) and `REPLY_TO` (monitored inbox) into the worker environment only. Use plain addresses. Keep credentials out of browser builds, shell history and logs.
3. When sending is authorized, run `npm run pilot:worker` on a server timer every minute. Each run processes up to 50 due jobs and exits. Monitor failed runs and queue age. Exit code 1 indicates an operational error and 2 means jobs need review. A provider ID and `accepted` mean Resend accepted the message. Check provider activity for delivery and bounces.
4. In a private interactive terminal run `npm run pilot:queue`. Match the founder alert reference to the job ID. Use `npm run pilot:requests` for details. After phone follow-up, run `npm run pilot:queue -- resolve JOB_ID` with the phone task ID.

The worker times out after 10 seconds. HTTP 429 and 503 trigger backoff with at most five total attempts within 23 hours of the first attempt. Each retry uses the same job key within [Resend's 24-hour window](https://resend.com/docs/dashboard/emails/idempotency-keys). Keep sender settings stable during retries.

For a timeout, interrupted worker or other uncertain outcome, check Resend activity by recipient, time and alert reference before taking action. Leave unresolved cases in review. For confirmed acceptance or a closed case use `npm run pilot:queue -- resolve JOB_ID`. Only after confirming the message was unsent and correcting any cause, use `npm run pilot:queue -- retry-verified-unsent JOB_ID`. Expired or exhausted jobs stay blocked from retry.

Before a restore, stop the timer. Reconcile queued jobs against provider history before resuming, since an older snapshot can predate successful sends. Pause the timer for synthetic launch checks and remove the fixture before resuming. With explicit permission, verify one alert per new request in a controlled founder inbox, check the acknowledgement in a controlled visitor inbox and reply to confirm routing. Repeat a submission to check for duplicates.

## Backup and restore

Follow the [launch checklist](LAUNCH.md). Mount an encrypted persistent directory for `PILOT_DATA_DIR`. Restrict it to the service and authorised operators (POSIX mode 0700 or equivalent ACL). Make startup depend on the mount so a missing volume cannot silently redirect writes to local disk.

1. Give the backup job the same `PILOT_DATA_DIR` and a separate existing absolute `PILOT_BACKUP_DIR` on private encrypted storage that survives loss of the host. Both paths must be outside the project and web roots. Set actual process environment variables. The job does not load dotenv files.
2. After the first save, run `npm run pilot:backup` from the private project root. Schedule it at the agreed interval and before upgrades. Alert on nonzero exit or a missed run. SQLite writes a consistent snapshot into a unique timestamped directory. Only a copy passing integrity and schema checks becomes `early-access.sqlite`. Never restore a `.partial` file. Restrict and expire backups and partial files under the retention policy.
3. For a rehearsal or real restore, stop the API, worker and backup jobs. Set `PILOT_DATA_DIR` to a fresh empty private directory. Keep `PILOT_BACKUP_DIR` on the current mount. Run `npm run pilot:restore -- SNAPSHOT_DIRECTORY_NAME` with the single timestamped directory name. The command rejects expired, unmarked, incomplete or mismatched snapshots, reconciles removals and expiry before publishing the database and puts outstanding mail in review. Never activate a raw copy. Pre-upgrade snapshots lack the ledger binding. Take a new snapshot before relying on this recovery path.
4. Check `npm run pilot:requests` and `npm run pilot:queue` privately. Reconcile recent changes and email history before resuming services. Retire rehearsal copies and failed staging files securely. Repeat the gated smoke test.

## Controlled launch record

Only after deployment approval, reserve the synthetic identity in [LAUNCH.md](LAUNCH.md). Verify it was absent before testing and keep outreach paused. Confirm the matching record privately. Use the verified deletion command for the controlled fixture, verify absence and take a new backup. Never use a direct SQL delete that bypasses the removal ledger.

## Synthetic checks

`npm run test:pilot` exercises the standalone API, including a process restart. `npm run test:pilot:browser` uses Chrome to test the built page and the Vite endpoints. Both use isolated temporary databases and remove them afterwards. Browser previews use fictional entries under `.preview/renders/pilot-*.png`.
