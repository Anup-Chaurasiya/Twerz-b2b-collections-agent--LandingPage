# Search and launch settings

React renders 13 pages to HTML during the Vite build. The home page includes the invoice demo and the [early-access form](PILOT.md). The guides, their links and the invoice remain readable without JavaScript.

| Page | Question it answers | Next step |
| --- | --- | --- |
| / | How can an Indian manufacturer follow up on an overdue B2B payment? | Trace a missed payment promise or book a demo when available. |
| /product/ | What changes after a buyer replies? | Try the sample. |
| /pricing/ | What is proposed after the free pilot? | Request early access. |
| /resources/ | Which tool fits my task? | Download the tracker or adapt a reminder. |
| /b2b-payment-collection-software-india/ | Which collections tool fits our team? | Run five buyer tests and compare costs. |
| /automated-payment-reminders-manufacturers/ | When should an automated reminder stop? | Test a schedule and choose a draft. |
| /tally-payment-follow-up-software/ | How do we work from a TallyPrime export? | Reconcile balances before following up. |
| /about/ | Who is behind Twerz? | Contact Anup. |
| /payment-reminder-messages/ | What should I write after a missed promise, transfer claim, challan request or part payment? | Check the balance in the sample or follow the tracker guide. |
| /outstanding-invoice-tracker/ | How do I calculate overdue days and the unpaid amount in Excel? | Try the invoice or choose a payment reminder. |
| /privacy/ | What does Twerz save and who can use it? | Ask for removal. |
| /terms/ | What does the guided pilot include? | Review pricing and request early access. |
| /contact/ | How do I reach Twerz? | Ask for support or stop follow-up. |

## Build settings

Public URLs and inbox overrides are blank in `.env.example`. Set them through the hosting environment or an ignored local `.env.local`. Rebuild after changes. Keep the pilot storage settings on the server.

- `NEXT_PUBLIC_SITE_URL` is the single approved HTTPS origin, including the preferred hostname. Omit paths, queries and fragments. Vite reads this exact key at build time. It determines the canonical links, sitemap locations, sitemap line in robots.txt, JSON-LD identifiers and full social image URLs.
- `DEMO_CONTACT_URL` is the approved public HTTPS booking or contact page. Without it, the main action links to early access. A configured URL enables direct booking links. Pilot requests always go to the site's own API.
- `PUBLIC_SUPPORT_EMAIL` and `PUBLIC_DELETION_EMAIL` are published as plain mail links. Set only approved, monitored addresses. If a single inbox serves both purposes, set both to the same address. Blank entries use the approved support@twerz.com and privacy@twerz.com inboxes. The private mail worker configuration is separate.

Run `npm ci`, then `npm run test:seo`. The test builds preview and launch variants in memory using reserved test hosts. It checks structured data, headings, links, canonicals, image sizes, sitemap entries, robots directives and contact behaviour.

For preview, use `npm run build` followed by `npm run preview`. This emits noindex HTML, restrictive robots.txt and no sitemap, even if the environment supplies a site origin. The dev server also stays non-indexable. Only the explicit launch build uses the configured origin for indexing and social links.

For launch, use `npm run build:launch`. It fails without the confirmed origin. Inspect `dist/robots.txt`, `dist/sitemap.xml` and all generated HTML files. The crawler wildcard allows public pages and resources, including Googlebot, Bingbot and OAI-SearchBot. The sitemap lists only canonical page URLs.

## Hosting checks after approval

1. Serve static files only from `dist/` and proxy `/api/early-access` to the private Node service as described in [Pilot requests](PILOT.md). Enable HTTPS and compression. Redirect alternate hosts and duplicate index.html URLs to their canonical equivalents. Serve each secondary page as a directory index and return a real 404 for unknown pages.
2. Cache hashed assets for a long period. Revalidate HTML, robots.txt and sitemap.xml. Purge cached fonts or sharing images when replacing files at stable paths.
3. Check the public HTTP status, canonical, social image and robots directives. Ensure the host or CDN does not add a noindex header or challenge legitimate search crawlers.
4. Verify the domain in Google Search Console and Bing Webmaster Tools, submit the sitemap and inspect all listed URLs. Check Google’s AI search visibility settings, Bing AI Performance and actual query impressions. Validate public JSON-LD and link previews against the live pages.
5. Keep request bodies and contact details out of analytics, logs and URLs. The form uses no tracking.

See [Google Search guidance](https://developers.google.com/search/docs/appearance/ai-features), [sitemap requirements](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [Bing Webmaster Tools](https://www.bing.com/webmasters/) and [OpenAI crawlers](https://developers.openai.com/api/docs/bots).
## Google measurement

The launch build on https://twerz.com loads GTM-N9C3JVJW only after a visitor allows analytics. Its Google Analytics tag sends the page view to G-N6H6GE5302. Do not install a second Google snippet. Keep automatic form detection, user-provided data and advertising off. The separate D1 counters remain disabled. Run `node scripts/check-analytics.mjs` after a launch build to check the published scripts against local pages with collection and form submissions intercepted.

Use campaign labels without personal data, for example `?utm_source=linkedin&utm_medium=organic_social&utm_campaign=invoice_tracker`. A booking_click is an outbound click. A generate_lead is a successful submission and can include repeat enquiries. Use D1 for unique requests and the scheduling service for confirmed appointments.
