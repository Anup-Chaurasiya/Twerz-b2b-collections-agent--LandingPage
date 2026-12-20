# Twerz

**A clearer next step for overdue B2B payments.**

Twerz is a pre-launch product for Indian manufacturers who sell on credit. This repository contains a ten-page marketing site with an interactive invoice demo, two practical guides, an Excel tracker and an early-access request form. The full recovery application is a separate project.

The demo follows a fictional ₹2,40,000 invoice. Visitors can review a buyer's promise, a claimed transfer, or a missing delivery challan. A payment claim leaves the balance unchanged; only confirming the sample receipt reduces it. The demo does not contact buyers, connect to a bank or accounting system, or process real invoices.

> **Status** — The ten-page update is for local review until release approval. [LANDING_RELEASE.md](LANDING_RELEASE.md) supersedes earlier VPS and staging plans.

## Run locally

You need **Node.js 22.13 or later** with built-in SQLite and npm. From the project root:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Visit `/#demo` to try the sample or `/#pilot` to see the early-access form. Use fictional details when testing. Stop the server with `Ctrl+C`.

To build and preview the production output locally:

```sh
npm run build
npm run preview
```

Both Vite servers attach a local form endpoint. The first successful request creates a SQLite database under `~/.vasooliguard/`, outside the project. To use another private directory, set `PILOT_DATA_DIR` to an absolute path and restart the server. See [PILOT.md](PILOT.md) for storage, retrieval, backups, and privacy details.

## Pages

| Path | Purpose |
| --- | --- |
| `/` | Landing page, interactive invoice, and early-access form |
| `/product/` | Follow-up decisions and scripted examples |
| `/pricing/` | Invitation terms and proposed continuation |
| `/resources/` | Guides and direct Excel download |
| `/about/` | Founder and early-access stage |
| `/payment-reminder-messages/` | Editable English and Hinglish follow-up examples |
| `/outstanding-invoice-tracker/` | Guide to tracking invoices and receipts in Excel |
| `/privacy/` | Early-access privacy and deletion information |
| `/terms/` | Website and pilot terms |
| `/contact/` | Support and data requests |

## Checks

```sh
npm run typecheck       # TypeScript
npm run test:demo       # Invoice state and balance logic
npm run test:pilot      # Form endpoint and storage
npm run test:worker     # Build, Worker assets and disposable local D1
npm run test:operations # Isolated backup, restore, retention and quota checks
npm run test:seo        # Search metadata and discovery
npm run release:check   # Full local release suite, including browser checks
```

The browser checks require installed Chrome. `release:check` builds the project and replaces `dist/` with the local preview build. For individual browser checks, see the scripts in [package.json](package.json).

## Configuration and deployment

The example settings are documented in [.env.example](.env.example). Leave `NEXT_PUBLIC_SITE_URL` blank for a non-indexable preview. An approved HTTPS origin is required for `npm run build:launch`; `DEMO_CONTACT_URL` is an optional public booking URL. Leave the URL blank to use early access instead.

The landing target is one public Cloudflare Worker with Static Assets and D1. A scheduled-only Worker handles private backups and monitoring. See [local D1 checks](PILOT.md#cloudflare-and-local-d1) and the [operations runbook](ops/cloudflare/README.md). Vite and the original SQLite tools remain available for local development and legacy data only.

Follow [LANDING_RELEASE.md](LANDING_RELEASE.md) before collecting real requests. Review [SEO.md](SEO.md) for public-origin and discovery settings.

## Project map

- `src/` — page components, styles, invoice demo, and form logic.
- `server/` — early-access endpoint, local SQLite storage and Cloudflare D1 integration.
- `scripts/` — tests, discovery, private request retrieval, and backup tools.
- `public/` — fonts, icons, and social sharing images.
- [DESIGN.md](DESIGN.md) — visual direction and design notes.

Built with React, TypeScript, Vite, and Node.js. The site is pre-rendered into static HTML; interactive parts run in the browser.
