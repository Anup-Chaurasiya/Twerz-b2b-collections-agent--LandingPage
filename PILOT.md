# Early-access requests

## Local preview

Use Node 22.13 or newer with built-in SQLite. From the project root run `npm ci` once, then `npm run dev`. Alternatively, run `npm run build` and `npm run preview`. Open the printed URL with `/#pilot`. Both Vite servers attach the same local endpoint. Use the loopback address for local work.

The first successful save creates `~/.vasooliguard/early-access.sqlite`. On Windows this is under the account running the server, at `%USERPROFILE%\.vasooliguard\early-access.sqlite`. To change it, set `PILOT_DATA_DIR` to an absolute private directory outside the project in the server environment or an ignored `.env.local`. Restart the server. Using a different directory starts a separate set of records.

## Private retrieval

On the machine storing the requests, use a private interactive terminal with the same account, project root and storage setting. Run `npm run pilot:requests`. The command opens SQLite read-only and displays one request per line, newest first. It refuses redirected input or output. Keep terminal recording and screen sharing off and close the terminal afterwards. For a hosted service, use a private administrative session with the same mounted directory and `PILOT_DATA_DIR` set explicitly.

Each record has a UTC timestamp, first name, business name, one normalised contact and an optional payment blocker. Anyone with read access to the database can read these fields. Restrict the directory and backups to the authorised operator and service account. The app does not encrypt the file or automatically expire requests.

## Behaviour

- The browser requires JavaScript to submit. The page sends a same-origin JSON POST to `/api/early-access` only on explicit submission. It never sends messages to Anup or to buyers. Failed submissions retain entries on the current page. There is no offline queue.
- The server limits first names to 60 characters, business names to 120 and contact entries to 254. It trims and normalises text, lowercases email, and converts Indian mobile numbers to +91 format. International numbers need a country code with +. The optional reason comes from a fixed list. Unknown fields are rejected.
- The contact is unique. The original request wins, including its optional reason. A committed insert and an existing contact both return the same success. A failed write returns 503. No public route lists requests.
- The endpoint limits JSON to 4 KiB and allows 20 POST attempts per minute per socket address per process. Behind a proxy this includes requests sharing that proxy address. Configure per-client limits at the edge and review the shared limit before launch. Do not log request bodies.

## Before collecting production requests

Static hosting alone cannot accept requests. The supplied service needs a single long-running Node process with built-in SQLite and a private, persistent, writable volume supporting SQLite file locking. Mount it before starting the API. Keep the database outside any served directory. Confirm the volume survives redeployments and restarts. A directory path alone cannot prove durability.

1. Set the actual service environment variables `NEXT_PUBLIC_SITE_URL` (approved HTTPS origin) and `PILOT_DATA_DIR` (existing absolute path on the mounted volume). `PILOT_PORT` defaults to 8787. The standalone process reads the environment directly.
2. From the project root, run `npm run start:api`. Serve `dist/` over HTTPS and proxy the exact path `/api/early-access` to `http://127.0.0.1:8787/api/early-access` on the same host. Preserve method, body and Origin. Disable body capture and caching on this route. Vite preview is for local use.
3. For serverless or ephemeral hosts, replace `sqliteStore` in `server/store.mjs` with a durable database adapter and provide private retrieval. Keep a unique constraint on normalised contact. In `save`, return `true` only after a new commit, `false` for a duplicate and throw on failure. Replace the SQLite backup procedure as well.

**Founder decisions still open** — hosting and persistent storage, the public contact for privacy and deletion requests, and how long to keep requests and backups. Update the on-page notice and put the agreed deletion process in place before public collection.

## Backup and restore

Follow the [launch checklist](LAUNCH.md). Mount an encrypted persistent directory for `PILOT_DATA_DIR`. Restrict it to the service and authorised operators (POSIX mode 0700 or equivalent ACL). Make startup depend on the mount so a missing volume cannot silently redirect writes to local disk.

1. Give the backup job the same `PILOT_DATA_DIR` and a separate existing absolute `PILOT_BACKUP_DIR` on private encrypted storage that survives loss of the host. Both paths must be outside the project and web roots. Set actual process environment variables. The job does not load dotenv files.
2. After the first save, run `npm run pilot:backup` from the private project root. Schedule it at the agreed interval and before upgrades. Alert on nonzero exit or a missed run. SQLite writes a consistent snapshot into a unique timestamped directory. Only a copy passing integrity and schema checks becomes `early-access.sqlite`. Never restore a `.partial` file. Restrict and expire backups and partial files under the retention policy.
3. Rehearse recovery by copying a completed file to a fresh isolated private directory. In a separate private terminal set `PILOT_DATA_DIR` to that directory and run `npm run pilot:requests`. Verify the expected record, then retire the rehearsal copy. Never point a public server at a backup.
4. For actual recovery, stop writes, preserve the damaged volume and use a fresh persistent mount with the verified copy. Reconcile requests since the snapshot and reapply deletions before restarting the API. Repeat the gated smoke test.

## Controlled launch record

Only after deployment approval, reserve the synthetic identity in [LAUNCH.md](LAUNCH.md) for testing. Verify it was absent before the test. Keep reporting and outreach paused until the operator confirms the one matching row. From the private project root with the live `PILOT_DATA_DIR` explicitly set, start `node` in a private interactive terminal. Run these lines only for that verified fixture.

```js
const { databasePath, privateDirectory } = await import('./server/store.mjs')
const { DatabaseSync } = await import('node:sqlite')
const { realpathSync } = await import('node:fs')
const db = new DatabaseSync(realpathSync(databasePath(privateDirectory(process.env.PILOT_DATA_DIR))))
db.prepare('DELETE FROM requests WHERE contact = ? AND first_name = ? AND business_name = ?').run('vg-smoke@example.test', 'Launch', 'VG Smoke Test').changes
db.close()
```

Expect exactly one change. Exit with `.exit`, verify absence with `npm run pilot:requests` and take a new backup. Exclude that contact from reports and outreach after any restore. Keep the optional event callbacks disabled during this exercise.

## Synthetic checks

`npm run test:pilot` exercises the standalone API, including a process restart. `npm run test:pilot:browser` uses Chrome to test the built page and the Vite endpoints. Both use isolated temporary databases and remove them afterwards. Browser previews use fictional entries under `.preview/renders/pilot-*.png`.
