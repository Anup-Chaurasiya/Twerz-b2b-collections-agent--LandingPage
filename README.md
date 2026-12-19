# VasooliGuard

**A clearer next step for overdue B2B payments.**

VasooliGuard is a pre-launch product for Indian manufacturers who sell on credit. This repository contains its landing page, an interactive invoice demo, two practical guides, and an early-access request form. The full recovery application is a separate project.

The demo follows a fictional ₹2,40,000 invoice. Visitors can review a buyer's promise, a claimed transfer, or a missing delivery challan. A payment claim leaves the balance unchanged; only confirming the sample receipt reduces it. The demo does not contact buyers, connect to a bank or accounting system, or process real invoices.

> **Status:** The demo is available for local review. Production lead capture requires a suitable host, private persistent storage, and the decisions in the [launch checklist](LAUNCH.md).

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
| `/payment-reminder-messages/` | Polite payment follow-up examples |
| `/outstanding-invoice-tracker/` | Guide to tracking invoices and receipts in Excel |

## Checks

```sh
npm run typecheck       # TypeScript
npm run test:demo       # Invoice state and balance logic
npm run test:pilot      # Form endpoint and storage
npm run test:seo        # Search metadata and discovery
npm run release:check   # Full local release suite, including browser checks
```

The browser checks require installed Chrome. `release:check` builds the project and replaces `dist/` with the local preview build. For individual browser checks, see the scripts in [package.json](package.json).

## Configuration and deployment

The example settings are documented in [.env.example](.env.example). Leave `NEXT_PUBLIC_SITE_URL` blank for a non-indexable preview. An approved HTTPS origin is required for `npm run build:launch`; `DEMO_CONTACT_URL` is an optional approved public contact or booking URL.

The standalone API uses `PILOT_DATA_DIR` and optionally `PILOT_PORT`. Static hosting alone cannot save requests: production needs a long-running Node process, a same-origin proxy, and private persistent storage, or a replacement durable storage adapter. The local database is not encrypted and does not automatically expire records. Do not expose it through the website.

Before collecting real requests, follow [PILOT.md](PILOT.md) and [LAUNCH.md](LAUNCH.md) for hosting, privacy, retrieval, backup, and smoke-test requirements. Review [SEO.md](SEO.md) for public-origin and discovery settings.

## Project map

- `src/` — page components, styles, invoice demo, and form logic.
- `server/` — early-access endpoint and SQLite storage.
- `scripts/` — tests, discovery, private request retrieval, and backup tools.
- `public/` — fonts, icons, and social sharing images.
- [VASOOLIGUARD_LANDING.md](VASOOLIGUARD_LANDING.md) — product brief, sample story, and original implementation phases.
- [DESIGN.md](DESIGN.md) — visual direction and design notes.

Built with React, TypeScript, Vite, and Node.js. The site is pre-rendered into static HTML; interactive parts run in the browser.
