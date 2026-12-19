# VasooliGuard release checklist

**Local demo ready. Public launch on hold.** The current `dist/` is a non-indexable preview. No host or production origin has been selected.

## Before authorizing deployment

- [ ] Anup approves the HTTPS origin, the booking destination or the existing closed-booking message, and a monitored privacy/deletion contact. Confirm the founder name and follow-up wording. Add the contact and agreed retention period to `#pilot-notice` in `src/PilotForm.tsx`. Assign responsibility for deletion, backup expiry and failed saves.
- [ ] Choose a host for HTTPS static files, a same-host reverse proxy and one long-running Node process. Arrange private persistent storage, separate backups and a private admin terminal. Static-only or ephemeral hosting needs a different [storage adapter](PILOT.md).
- [ ] From a fresh checkout or source copy, use Node 22.13+ with SQLite, npm and installed Chrome. Keep the public settings blank for the local browser suite. Run from the project root.

```sh
npm ci
npm run release:check
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open [the local demo](http://127.0.0.1:4173/#demo). Use fictional details only. Stop with Ctrl+C. The check runs model, API, backup, SEO, type and Chrome tests. It builds both SEO variants in memory with reserved hosts and replaces `dist/` with the preview. Run it **before** the launch build.

## Prepare the approved release

- [ ] Set `NEXT_PUBLIC_SITE_URL` to the approved HTTPS origin only on **both** builder and API. Set optional `DEMO_CONTACT_URL` to a public HTTPS page on the builder or leave it empty. Keep tokens out of both URLs. See [.env.example](.env.example).
- [ ] Run `npm run build:launch`. Check all three `dist/**/index.html` files against the approved hostname, canonical paths, sharing images and indexing settings. Check the three sitemap URLs and the sitemap line in `dist/robots.txt`. Verify both booking links or the fallback, plus the privacy contact. [Page inventory and caching](SEO.md).
- [ ] Save the matched static output, API source, lockfile and configuration reference privately. Keep the previous working release for rollback. This workspace has no Git history to recover a prior build from.

## Only after explicit deployment approval

- [ ] Keep public traffic gated. Configure the [private mounts and backup job](PILOT.md#backup-and-restore). Set `PILOT_DATA_DIR` and `PILOT_PORT` (default `8787`) in the service environment. From the private project root run `npm run start:api` under supervision. Expose only `dist/` as static files. Proxy exactly `/api/early-access` to `http://127.0.0.1:8787/api/early-access` with the same port, method, Origin and body. Disable caching and body logging. Apply per-client limits and check the shared 20 POSTs/minute proxy limit.
- [ ] On the approved origin verify HTTPS, all three pages, social images, robots and sitemap. Check for unwanted noindex headers, a real 404 for unknown paths and HTTP 405 for GET on the API. On a phone try the paid claim (₹2,40,000), confirm twice (₹1,40,000), reset and review DC-118.
- [ ] Keep analytics off. Submit one synthetic request through the deployed form using `Launch`, `VG Smoke Test`, `vg-smoke@example.test`. Repeat it. Restart the service and verify one matching row with `npm run pilot:requests` in a private, unrecorded terminal with the same mount. Test backup and recovery. Exclude the fixture from counts and outreach using the [cleanup steps](PILOT.md#controlled-launch-record). Share publicly only after these checks pass.

## Rollback

If saves, retrieval, links or privacy checks fail, keep traffic gated or return maintenance responses. Stop writes, preserve the current database and revert the static files, API and settings together. Reuse the current volume. Restart with `npm run start:api`, purge stale pages and repeat the smoke checks. On a first release without a known good version, stay offline. Restore data separately only for confirmed data loss.

## Optional events

No tracker is installed. After approval, set `window.vasooliGuardEvent` to a callback before the home page module runs. It receives `{ name }` for `demo_started`, `receipt_confirmed_demo` and `early_access_clicked`, or `{ name: 'scenario_selected', scenario }` for `promise`, `claim` or `challan`. The static guides have no browser script.

For `pilot_request_saved`, pass a server callback as the third argument to `earlyAccess` in `server/api.mjs`. Only a new committed insert produces this name-only event. Never count browser success as a new lead. Forward only these fields, disable automatic data capture and update the notice before enabling. Rebuild and restart to apply changes. Omit both callbacks to disable.
