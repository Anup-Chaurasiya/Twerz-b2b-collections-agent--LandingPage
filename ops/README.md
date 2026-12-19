# Private staging and production preparation

**Superseded.** Use the [Cloudflare runbook](cloudflare/README.md) and [LANDING_RELEASE.md](../LANDING_RELEASE.md). The historical VPS and staging steps below are inactive.

No host, DNS, certificate, storage or external activity is authorized by these instructions. Confirm the two HTTPS origins, provider, OS, volume IDs, backup destination, recovery interval and monitored alert destination first. This provisional procedure assumes a separate dedicated Ubuntu VPS per environment with systemd, Nginx, /usr/bin/node (22.13+ with SQLite and type stripping), npm, SSH and a certificate valid for that environment. Run Bash commands in a private admin session. Stop on any failure. Do not copy production records, mail credentials or removal ledgers to staging.

## Prepare a candidate

Use a fresh unprivileged source directory for each candidate. Include only the reviewed landing source, public assets, six HTML entries, scripts, ops, package files, TypeScript and Vite settings. Exclude dotenv files, private notes, snapshots, Git metadata and previous builds. Run the affected checks locally before provisioning.

```bash
npm ci
npm run test:pilot
npm run test:staging
```

After approval, use a dedicated host with no competing Nginx sites or wildcard listeners. Keep inbound HTTP and HTTPS blocked at the firewall. Permit SSH only from the operator network. Have the provider mount two distinct encrypted volumes at /mnt/twerz-data and /mnt/twerz-backups with persistent boot mounts and SQLite locking. The backup volume and current removal ledger must survive loss of the VM and data volume. Use separate storage per environment. Never use an object-store mount for SQLite. Check the IDs against the approved inventory before proceeding.

```bash
set -euo pipefail
mountpoint -q /mnt/twerz-data
mountpoint -q /mnt/twerz-backups
findmnt -no SOURCE,TARGET /mnt/twerz-data
findmnt -no SOURCE,TARGET /mnt/twerz-backups
test "$(stat -c %d /mnt/twerz-data)" != "$(stat -c %d /mnt/twerz-backups)"
id twerz >/dev/null 2>&1 || sudo useradd --system --home-dir /nonexistent --shell /usr/sbin/nologin twerz
sudo install -d -m 0700 -o twerz -g twerz /mnt/twerz-data/live /mnt/twerz-backups/vault
sudo install -d -m 0700 /etc/twerz
sudo install -d -m 0755 /srv/twerz/releases
sudoedit /etc/twerz/site.env
sudo chmod 0600 /etc/twerz/site.env
```

Set these five plain assignments in site.env, replacing the reserved origin. Use the same port for the proxy and API. Keep the certificate chain and private key in /etc/twerz/fullchain.pem and /etc/twerz/privkey.pem respectively, root-owned with the key mode 0600. Arrange renewal and a validated Nginx reload with the chosen certificate provider.

```dotenv
NEXT_PUBLIC_SITE_URL=https://stage.example.test
PILOT_PORT=8787
PILOT_DATA_DIR=/mnt/twerz-data/live
PILOT_BACKUP_DIR=/mnt/twerz-backups/vault
PILOT_MEASUREMENT=0
```

Build as the unprivileged operator in the clean candidate directory. Enter the same origin and the approved public booking URL when prompted. Use a controlled scheduler for authorized booking exercises. Leave the link blank for fallback checks. No server secrets belong on the builder.

```bash
read -rp 'Approved HTTPS origin: ' NEXT_PUBLIC_SITE_URL
read -rp 'Public booking URL: ' DEMO_CONTACT_URL
export NEXT_PUBLIC_SITE_URL DEMO_CONTACT_URL
export PILOT_PORT=8787
sudo grep -Fxq "NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL" /etc/twerz/site.env
sudo grep -Fxq "PILOT_PORT=$PILOT_PORT" /etc/twerz/site.env
npm run build:staging
node ops/nginx.mjs staging > candidate.conf
release=/srv/twerz/releases/$(date -u +%Y%m%dT%H%M%SZ)
sudo mkdir "$release"
sudo cp -a dist ops scripts server src package.json package-lock.json node_modules "$release/"
sudo install -m 0644 candidate.conf "$release/site.conf"
sudo chmod -R go-w "$release"
sudo chmod 0755 "$release"
sudo chmod -R a+rX "$release/dist"
```

For a gated production candidate on its own machine substitute `npm run build:launch` and `node ops/nginx.mjs gated > candidate.conf`. Both modes bind the edge to loopback and emit a noindex header. Staging also builds noindex HTML, disallows crawling and omits the sitemap and measurement adapter. The generated HTTP listener redirects to the configured HTTPS origin with 308. Do not switch to public mode during staging.

## Backup, migrate and switch

Run these functions in the same Bash session. Only the operator supplies the approved paths. Keep the service user out of the private configuration directory.

```bash
data=/mnt/twerz-data/live
vault=/mnt/twerz-backups/vault
pilot() {
  sudo -u twerz env -i PATH=/usr/bin:/bin NODE_ENV=test PILOT_DATA_DIR="$data" PILOT_BACKUP_DIR="$vault" /usr/bin/node "$@"
}
activate() {
  sudo ln -s "$1" /srv/twerz/current.next
  sudo mv -Tf /srv/twerz/current.next /srv/twerz/current
  sudo install -m 0644 "$1"/ops/*.service "$1"/ops/*.timer /etc/systemd/system/
  sudo install -m 0644 "$1/site.conf" /etc/nginx/conf.d/twerz.conf
  sudo systemctl daemon-reload
  sudo systemd-analyze verify /etc/systemd/system/twerz-api.service /etc/systemd/system/twerz@.service /etc/systemd/system/twerz-minute@.timer /etc/systemd/system/twerz-backup.timer
  sudo nginx -t
  sudo systemctl enable --now twerz-api.service
  sudo systemctl restart nginx
}
```

On a **first install only**, check that both new private directories are empty and the stock Nginx default site has been disabled. Never initialize an unexpected empty mount during recovery.

```bash
test ! -e /srv/twerz/current
test ! -e /etc/nginx/sites-enabled/default
cd "$release"
pilot ops/migrate.mjs --initialize
activate "$release"
```

For an **upgrade from Phase 14**, gate traffic and stop writes first. Keep the previous target, settings version and certificate references privately. Do not run any new API, worker, CLI or migration against the old database before the previous release finishes its backup. Never bypass a failed snapshot or ledger check.

```bash
previous=$(readlink -e /srv/twerz/current)
sudo systemctl stop twerz-minute@worker.timer twerz-minute@monitor.timer twerz-backup.timer
sudo systemctl stop twerz@worker.service twerz@monitor.service twerz@backup.service twerz-api.service
cd "$previous"
pilot scripts/backup-requests.mjs
sudo -u twerz ls -1t "$vault"
read -rp 'Just-verified snapshot directory name: ' snapshot
cd "$release"
pilot ops/migrate.mjs "$snapshot"
activate "$release"
```

Migration compares both directions of the Phase 14 request, job, status and count tables with the bound snapshot before opening the writable store. No schema change is required from Phase 14. Startup also runs scheduled retention. Stop if a previous release lacks these tables or uses a different retention scheme.

## Supervision and alerts

```bash
sudo systemctl enable --now twerz-backup.timer twerz-minute@monitor.timer
sudo systemctl start twerz@backup.service
sudo systemctl list-timers 'twerz*'
sudo journalctl -u twerz-api -u twerz@monitor -u twerz@backup -u twerz@worker -p err --since today
```

The nightly backup defaults to 02:15 UTC. Confirm the recovery interval. Configure the host monitor to notify the approved operator on TWERZ_SAVE_FAILED, TWERZ_QUEUE_STUCK, TWERZ_QUEUE_UNAVAILABLE, retention errors, failed units, API outages, mount loss or no successful backup in 26 hours. Forward only alarm codes and service state. Verify alert receipt separately. Every minute the read-only monitor checks review cases, expired claims and pending mail overdue by ten minutes. With mail intentionally paused, expect an alarm for old test jobs. Resolve fixtures before enabling a worker.

Keep worker timers disabled until explicit external send approval. Only then place the four worker-only assignments RESEND_API_KEY, MAIL_FROM, FOUNDER_EMAIL and REPLY_TO in /etc/twerz/worker.env via the host secret manager, root-only mode 0600. Use a verified sender and controlled inboxes. Review the entire queue privately before enabling any sends. Never enable a worker against a restore drill.

```bash
sudo systemctl enable --now twerz-minute@worker.timer
sudo systemctl disable --now twerz-minute@worker.timer
sudo systemctl stop twerz@worker.service
```

Run the first command alone to start the schedule. Run the last two only to pause it. Follow [PILOT.md](../PILOT.md) for review, retry and deletion procedures.

## Authorized staging checks

From the operator machine run `ssh -N -D 127.0.0.1:1080 -o ExitOnForwardFailure=yes operator@approved-host` with the approved SSH account and hostname. Use the SOCKS5 proxy at 127.0.0.1 port 1080 with remote DNS resolving the staging hostname to 127.0.0.1 on the staging VPS. Use a dedicated browser profile with the same proxy and a trusted certificate. Do not route calendar or mail traffic until separately authorized. For shell probes on the VPS use the following commands with the approved origin.

```bash
host=${NEXT_PUBLIC_SITE_URL#https://}
curl -sSI --resolve "$host:80:127.0.0.1" "http://$host/privacy/"
probe() { curl -sS --resolve "$host:443:127.0.0.1" -o /dev/null -w '%{http_code}\n' "$@"; }
probe "$NEXT_PUBLIC_SITE_URL/"
probe "$NEXT_PUBLIC_SITE_URL/api/early-access"
probe -X POST "$NEXT_PUBLIC_SITE_URL/api/early-access"
post() { probe -H "Origin: $NEXT_PUBLIC_SITE_URL" -H 'Content-Type: application/json' --data-binary @- "$NEXT_PUBLIC_SITE_URL/api/early-access"; }
head -c 4097 /dev/zero | post
for i in {1..9}; do printf '{}' | post; done
```

Expect 308 preserving the path, 200, 405, 403, 413, then validation errors and 429. Wait for the buckets to refill. Check six pages, noindex response headers, robots, missing sitemap, 404s and no public access to files outside dist. Verify private access from outside the tunnel is refused. Use a synthetic submission twice with the worker stopped. Restart with `sudo systemctl restart twerz-api` and check exactly one retained row and job pair via a private terminal. Test storage failure only on disposable isolated storage. Verify a 503, the save alarm and a successful retry. Delete the smoke fixture before any worker runs. With separate permissions, use a controlled address to verify founder and visitor delivery, reply routing, calendar confirmation, reschedule and cancellation. Check delivery in the receiving inbox. Rehearse failure and retry with a mock transport. Record outcomes privately.

## Rollback and isolated restore

On failure keep traffic gated. Stop timers, worker, backup and API as above. Restore the previous settings version and run `activate "$previous"` against the same live volume for a compatible rollback. Restart monitoring and backup after checks. Keep mail paused until reconciled. If there is no previous working release or compatibility is uncertain, remain offline. Never replace the live database for a code rollback.

For a drill use only synthetic staging data. Stop all services as for upgrades. Use a verified snapshot from the current vault, less than 30 days old. Stay in the chosen release directory. Do not change the service environment or repoint the live path.

```bash
sudo install -d -m 0700 -o twerz -g twerz /mnt/twerz-data/rehearsals
drill=$(sudo -u twerz mktemp -d /mnt/twerz-data/rehearsals/drill.XXXXXXXX)
(
  data=$drill
  pilot scripts/restore-requests.mjs "$snapshot"
  pilot scripts/view-requests.mjs
  pilot scripts/pilot-queue.mjs
)
```

Verify expected retained IDs, absent deleted records and held unsent jobs. The clean test environment contains no mail settings. Retire the drill copy securely under the same retention policy. For confirmed data loss, restore to an empty private directory on a replacement mount using the current independent ledger. Preserve the failed volume. After checking the restored data, update PILOT_DATA_DIR in site.env to the verified directory, update the operator variable and restart only the API, monitor and backup. Reconcile post-snapshot changes and provider history before reopening traffic or resuming mail.
