# Twerz release checklist

**Production updates** follow [Cloudflare operations](ops/cloudflare/README.md) to preserve live intake. Verify a D1 Time Travel bookmark and rehearse manual encrypted recovery with synthetic data. R2 and the backup Worker are deferred. [LANDING_RELEASE.md](LANDING_RELEASE.md) supersedes the legacy hosting, backup job, VPS and staging instructions below.

## Before authorizing deployment

- [ ] Confirm the approved HTTPS origin and booking destination. Verify support@twerz.com and privacy@twerz.com with controlled inboxes after approval. Rehearse verified deletion, 90-day request expiry and 30-day backup expiry. Monitor the production timer.
- [ ] Choose a host for HTTPS static files, a same-host reverse proxy and one long-running Node process. Arrange private persistent storage, separate backups and a private admin terminal. Static-only or ephemeral hosting needs a different [storage adapter](PILOT.md).
- [ ] From a fresh checkout or source copy, use Node 22.13+ with SQLite, npm and installed Chrome. Keep the public settings blank for the local browser suite. Run from the project root.

```sh
npm ci
npm run release:check
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open [the local demo](http://127.0.0.1:4173/#demo). Use fictional details only. Stop with Ctrl+C. The check runs model, API, backup, SEO, type and Chrome tests. It builds both SEO variants in memory with reserved hosts and replaces `dist/` with the preview. Run it **before** the launch build.

## Prepare the approved release

- [ ] Set `NEXT_PUBLIC_SITE_URL` to the approved HTTPS origin only on **both** builder and API. Set optional `DEMO_CONTACT_URL` to a public HTTPS page on the builder or leave it empty. Check the event, availability, invite, cancellation and rescheduling. Keep tokens out of both URLs. See [.env.example](.env.example).
- [ ] Run `npm run build:launch`. Check all ten `dist/**/index.html` files against the approved hostname, canonical paths, sharing images and indexing settings. Check the ten sitemap URLs and the sitemap line in `dist/robots.txt`. Verify all booking links or the fallback, plus the privacy contact. [Page inventory and caching](SEO.md).
- [ ] Save the matched static output, API source, lockfile and configuration reference privately. Keep the previous working release for rollback. This workspace has no Git history to recover a prior build from.

## Only after explicit deployment approval

- [ ] Keep public traffic gated. Configure the [private mounts and backup job](PILOT.md#backup-and-restore). Set `NODE_ENV=production`, `PILOT_DATA_DIR`, `PILOT_BACKUP_DIR` and `PILOT_PORT` (default `8787`) in the service environment. From the private project root run `npm run start:api` under supervision. Expose only `dist/` as static files. Proxy exactly `/api/early-access` to `http://127.0.0.1:8787/api/early-access` with the same port, method, Origin and body. Disable caching and body logging. Apply per-client limits and check the shared 20 POSTs/minute proxy limit.
- [ ] On the approved origin verify HTTPS, all ten pages, social images, robots and sitemap. Check for unwanted noindex headers, a real 404 for unknown paths and HTTP 405 for GET on the API. On a phone try the paid claim (₹2,40,000), confirm twice (₹1,40,000), reset and review DC-118.
- [ ] Keep analytics off. Submit one synthetic request through the deployed form using `Launch`, `VG Smoke Test`, `vg-smoke@example.test`. Repeat it. Restart the service and verify one matching row with `npm run pilot:requests` in a private, unrecorded terminal with the same mount. Test backup and recovery. Exclude the fixture from counts and outreach using the [cleanup steps](PILOT.md#controlled-launch-record). Share publicly only after these checks pass.

## Rollback

If saves, retrieval, links or privacy checks fail, keep traffic gated or return maintenance responses. Stop writes, preserve the current database and revert the static files, API and settings together. Reuse the current volume. Restart with `npm run start:api`, purge stale pages and repeat the smoke checks. On a first release without a known good version, stay offline. Restore data separately only for confirmed data loss.

## Private measurement

Launch pages send only a fixed event name to same-origin `POST /api/events`. Route this path to the same API as the form. Disable access and body logging for both endpoints. Keep `PILOT_MEASUREMENT` unset during smoke tests and staging. To record totals after testing, set `PILOT_MEASUREMENT=1` on the production API and restart. Leave it off for synthetic traffic. Preview and development storage never count events.

The browser counts page loads, sample starts, pricing visibility once per document and booking clicks. These are best-effort interactions, not unique visitors. SQLite increments `pilot_request_saved` inside the first successful insert transaction and excludes reserved .test contacts. No public report is available. See [private follow-up](PILOT.md#private-follow-up) for provider confirmation, manual attendance and counts.
