# Search and launch settings

React renders the three pages to HTML during the Vite build. The home page includes the invoice demo and the [early-access form](PILOT.md). The guides, their links and the invoice remain readable without JavaScript.

| Page | Question it answers | Next step |
| --- | --- | --- |
| / | How can an Indian manufacturer follow up on an overdue B2B payment? | Trace a missed payment promise or book a demo when available. |
| /payment-reminder-messages/ | What should I write after a missed promise, transfer claim, challan request or part payment? | Check the balance in the sample or follow the tracker guide. |
| /outstanding-invoice-tracker/ | How do I calculate overdue days and the unpaid amount in Excel? | Try the invoice or choose a payment reminder. |

## Build settings

The two public settings below are blank in `.env.example`. Set them through the hosting environment or an ignored local `.env.local`. Rebuild when either changes. Keep the pilot storage settings on the server.

- `NEXT_PUBLIC_SITE_URL` is the single approved HTTPS origin, including the preferred hostname. Omit paths, queries and fragments. Vite reads this exact key at build time. It determines the canonical links, sitemap locations, sitemap line in robots.txt, JSON-LD identifiers and full social image URLs.
- `DEMO_CONTACT_URL` is the approved public HTTPS booking or contact page. Without it, Book a demo shows availability information and links to early access. Setting it creates a direct link. Pilot requests always go to the site's own API.

Run `npm ci`, then `npm run test:seo`. The test builds preview and launch variants in memory using reserved test hosts. It checks structured data, headings, links, canonicals, image sizes, sitemap entries, robots directives and contact behaviour.

For preview, use `npm run build` followed by `npm run preview`. This emits noindex HTML, restrictive robots.txt and no sitemap, even if the environment supplies a site origin. The dev server also stays non-indexable. Only the explicit launch build uses the configured origin for indexing and social links.

For launch, use `npm run build:launch`. It fails without the confirmed origin. Inspect `dist/robots.txt`, `dist/sitemap.xml` and the three HTML files. The crawler wildcard allows public pages and resources, including Googlebot, Bingbot and OAI-SearchBot. The sitemap lists only canonical page URLs.

## Hosting checks after approval

1. Serve static files only from `dist/` and proxy `/api/early-access` to the private Node service as described in [Pilot requests](PILOT.md). Enable HTTPS and compression. Redirect alternate hosts and duplicate index.html URLs to their canonical equivalents. Serve each guide as a directory index and return a real 404 for unknown pages.
2. Cache hashed assets for a long period. Revalidate HTML, robots.txt and sitemap.xml. Purge cached fonts or sharing images when replacing files at stable paths.
3. Check the public HTTP status, canonical, social image and robots directives. Ensure the host or CDN does not add a noindex header or challenge legitimate search crawlers.
4. Verify the domain in Google Search Console and Bing Webmaster Tools, submit the sitemap and inspect all three URLs. Check Google’s AI search visibility settings, Bing AI Performance and actual query impressions. Validate public JSON-LD and link previews against the live pages.
5. Keep request bodies and contact details out of analytics, logs and URLs. The form uses no tracking.

See [Google Search guidance](https://developers.google.com/search/docs/appearance/ai-features), [sitemap requirements](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [Bing Webmaster Tools](https://www.bing.com/webmasters/) and [OpenAI crawlers](https://developers.openai.com/api/docs/bots).
