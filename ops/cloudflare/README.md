# Landing operations

**Local preparation only.** Follow [LANDING_RELEASE.md](../../LANDING_RELEASE.md). All remote commands below are for a later authorised release. Use Node 22.19+ and the locked npm dependencies in the repository root.

## Local checks

Run `npm ci`, `npm run test:worker`, `npm run test:operations`, `npm run test:pilot` and `npm run test:pilot:browser`. Tests use disposable data. The Worker and browser checks rebuild the preview. Finish them before the final launch build.

## Capacity and approval

- [R2 requires account activation](https://developers.cloudflare.com/r2/get-started/). Approve the optional subscription before enabling this backup design. [R2 Standard](https://developers.cloudflare.com/r2/pricing/) includes 10 GB-month, 1 million Class A and 10 million Class B operations monthly. Additional usage costs $4.50 and $0.36 per million operations respectively. Storage above the allowance costs $0.015/GB-month, moving to $0.0185 for new subscriptions from January 2027 and existing ones from March 15, 2027.
- [Workers Free](https://developers.cloudflare.com/workers/platform/limits/) allows 100,000 requests/day and 10 ms CPU per invocation. Measure the scheduled export under load. [Paid](https://developers.cloudflare.com/workers/platform/pricing/) starts at $5/month with 10 million requests and 30 million CPU ms, then $0.30 and $0.02 per additional million respectively.
- [D1 Free](https://developers.cloudflare.com/d1/platform/pricing/) includes 5 million rows read and 100,000 written daily, 5 GB total, [500 MB per DB and seven days of recovery](https://developers.cloudflare.com/d1/platform/limits/). Paid includes 25 billion reads, 50 million writes monthly and 5 GB, then $0.001/million reads, $1/million writes and $0.75/GB-month. Recheck prices and thresholds before provisioning.

## First release after approval

1. Verify ownership, DNS inventory, support and privacy replies, and the Cal.com event. Preserve MX, SPF, DKIM, DMARC and all subdomains including app. Use only the apex custom domain after approval. Redirect www preserving path and query. No wildcards, staging or public Worker previews.
2. Use one D1 database. Inspect `npx wrangler d1 list` first. Only for a new empty installation use `npx wrangler d1 create twerz-landing`. Put the same actual ID in both Wrangler files. Check `npx wrangler d1 migrations list DB --remote`. For existing data pause writers and verify a fresh encrypted copy, current removal markers and isolated recovery **before** schema changes. Never initialise over existing tables or reset the database. Apply reviewed additive changes with `npx wrangler d1 migrations apply DB --remote`.
3. Create a dedicated private bucket with `npx wrangler r2 bucket create twerz-private-landing`. Keep public access, custom domains and CORS off. Inspect `npx wrangler r2 bucket lifecycle list twerz-private-landing` before setting rules. Only on the new dedicated bucket run `npx wrangler r2 bucket lifecycle set twerz-private-landing --file ops/cloudflare/lifecycle.json`. Verify again. [Physical deletion can lag](https://developers.cloudflare.com/r2/buckets/object-lifecycles/). Recovery rejects archives at 30 days and hourly housekeeping also prunes them.
4. After the Phase 16 artifact checks, deploy initially with PAUSED true, mail and measurement off. Use `npx wrangler deploy --var PAUSED:true` and `npx wrangler deploy --config wrangler.backup.json`. Keep the backup Worker scheduled-only. Use `npx wrangler secret put BACKUP_KEY --config wrangler.backup.json` and repeat for ACCOUNT_ID, ANALYTICS_TOKEN (account analytics read only) and MONITOR_URL. Generate 32 random bytes as base64 in a private secret manager. Escrow the key separately through the last archive expiry. Set `npx wrangler secret put API_ALERT_URL` for the public Worker using a separate write-only alert destination. No backup key, storage binding or account token belongs there or in Vite.
5. Verify routes, versions, alarms and approved smoke checks before opening writes with `npx wrangler deploy` using the same artifact. Set private mail settings per [PILOT.md](../../PILOT.md). Enable mail and measurement only after separate approval and queue review.

## Watch and recover

Expect an HTTPS POST every hour at minute 07 UTC. Page on nonempty alerts or no heartbeat for 90 minutes. Check the independent API error signal too. Verify GraphQL schema, CPU units and webhook receipt live. Warnings start at 70% of configured limits, 70 pending emails, any review job or backup age over 26 hours. Watch R2 operations, billing and Resend quotas in their dashboards. Browser events cap at 5,000/day and pause for two hours under load. Inspect `npm run pilot:d1 -- --remote failed` privately. Keep promotion paused on failures.

The first successful daily D1 batch produces one authenticated AES-256-GCM object. Empty or failed exports alert and retry hourly. Stop growth before 1,000 active leads, 3,000 jobs, 4,000 removal markers or 6 MB plaintext. Scale the export and test CPU before raising caps. R2 shares account risk. Before significant intake, schedule `npm run pilot:mirror` hourly on independently controlled encrypted storage with INDEPENDENT_DIR outside the repository, escrowed BACKUP_KEY and read-only R2 credentials. Alert on nonzero exit or a missed run. Also enforce storage expiry independently if the scheduler stops. Copies retain their original deadline.

For recovery, pause writes and jobs, drain in-flight work and freeze founder edits. Use a fresh encrypted private RECOVERY_DIR, the matching BACKUP_KEY and read-only Cloudflare credentials. Copy the chosen encrypted object there as archive.bin or run in PowerShell with a selected UTC date in $date:

```powershell
npx wrangler r2 object get "twerz-private-landing/landing/v1/$date.bin" --remote --file "$env:RECOVERY_DIR/archive.bin"
npm run pilot:recover -- --paused-source
```

Recovery reads current removal markers from the original source. Never rewind it first. If missing, stale or mismatched, stop and recover authoritative deletion evidence separately. The new isolated local D1 has no sender. Exit 2 means ID differences. Reconcile even on exit 0, including changes to existing IDs, provider history and counts. Destroy temporary recovery data after review. Never copy the isolated DB over production.

## Rollback and portability

Record `npx wrangler versions list` before changes. Roll back compatible code with `npx wrangler rollback $previousVersion` using a recorded safe version with mail disabled and the same DB binding. Preserve additive schema and new leads. On migration failure keep writes paused, preserve both datasets, reconcile post-switch inserts and updates by stable ID and normalised contact, replay deletions and opt-outs first, then forward-fix or merge the delta into the prior compatible writer before reopening. Never replay old notification jobs.

For PostgreSQL, pause with PAUSED true, drain jobs, export a fresh v1 snapshot while frozen, import into an isolated target, reconcile, switch just one writer and reopen. Keep the old writer disabled for rollback. The future application requires no landing data move.

| v1 field | Mapping |
|---|---|
| id, created | Installation ID and UTC epoch milliseconds |
| leads | Stable follow_up.id, unique normalised contact, names, blocker, original created_utc (UTC), status, booked and attended. Consent means early-access request only, without inferred marketing permission. |
| jobs | Stable job ID, lead_id, kind, state, attempts, first_attempt and due in UTC ms, production flag, reason and provider_id. Preserve pending counts but force dispatch off. |
| removals, counts | Reapply delete and stop markers by lead ID with recorded_utc. Preserve anonymous totals without recounting. Recreate transient budgets and omit request nonces. |
