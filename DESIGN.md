# Twerz design notes

The [Twerz logo kit](brand/README.md) contains the outlined masters. Use the horizontal logo with “AI-Powered Receivables” on light backgrounds. The shared `Brand` component uses the copy in `public/twerz.svg`. The folded invoice and speech tail represent a payment conversation. The rupee is transparent negative space.

The founder selected **A — The missed promise** for production. The reference is `.preview/a.html`. All three original concepts stay outside the production build.

Start with “They said Friday. It’s Monday.” The reader is an Indian manufacturer who sells on credit. Pair the buyer’s handwritten promise with a precise printed invoice. Follow the underline from the buyer’s note to Friday, 12 June 2026. A promise leaves the full ₹2,40,000 outstanding. Use one invoice across screen sizes and keep the sample label visible.

## Design system

- `src/system.css` defines colour, typography, spacing, focus, shared actions and page width. The warm paper, dark ink, emerald action colour and rust overdue mark come from the selected direction.
- Newsreader carries the headline and calendar date. Use DM Sans for interface and invoice text with tabular currency figures. Reserve Caveat for the buyer’s words. Local WOFF2 files and licenses are in `public/fonts`.
- `src/hero.css` handles the responsive page composition. `src/invoice.css` sizes the documents relative to their shared container. Keep the trace aligned to the note at both breakpoints.
- Keep one early-access form at `/#pilot`. The invoice demo is fictional and separate from requests. Only an explicit submission can create a record. See [Pilot requests](PILOT.md).
- The hero’s primary action is Book a demo. Until an approved booking destination is configured, the availability message links to the pilot form. See [SEO and launch settings](SEO.md).
- The two payment follow-up guides live on separate pages. Keep the first screen focused on TW-1024 and the buyer’s missed promise.

## Local checks

Use Node 22.13+ and npm. Run `npm ci`, `npm run dev`, or `npm run build` followed by `npm run preview`. The build type-checks the app and renders React to static HTML. Run `npm run test:seo` to check both build configurations. Check the hero at 1440 × 900 and 390 × 844, with and without JavaScript.

## Interactive invoice

Open `/#demo` or choose **Try the demo** or **Trace promise**. The demo keeps the paper invoice in place and replaces the introduction with buyer replies and bank checks. **Reset sample** returns to Friday’s promise. **Back** restores the introduction. With JavaScript off, the original promise disclosure still works.

The fixed sample uses Monday, 15 June 2026 in India. The state model in `src/recovery.ts` counts a single confirmed receipt in paise. Switching replies starts again with no receipts. No data leaves the page.

- `npm run test:demo` checks the model and currency formatting.
- `npm run test:demo:browser` builds and tests a local preview using Playwright and installed Chrome. It writes screenshots under `.preview/renders/demo-*.png`.

## Landing page

The illustration follows the signed challan, Friday’s promise and a possible receipt for TW-1024. The pilot example distinguishes suggested actions from the owner’s decisions. The FAQ uses native disclosures and keeps both payment guides accessible. Until a contact URL is configured, the founder invitation links back to the current sample without resetting it.

Run `npm run test:landing` for the full page, FAQ keyboard controls, section links and demo return path. Desktop and phone previews are written to `.preview/renders/landing-*.png`.
