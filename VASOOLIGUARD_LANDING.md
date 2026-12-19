# VasooliGuard | Landing page brief and Codex prompts

Save this file as `VASOOLIGUARD_LANDING.md` at the root of the landing-page repo, outside the public assets folder. Send one numbered prompt at a time. Codex should read the shared brief and execute only the named phase. Each phase includes a concrete result you can check.

**Shortcut for the founder.** With this file in your repo, send `Read VASOOLIGUARD_LANDING.md and execute Phase 1 only. Show me the three visual options.` For the next turn, send `Read VASOOLIGUARD_LANDING.md and execute Phase 2 only. Use direction A.` Change the letter if needed. For phases 3–8 just change the phase number and omit the direction. The full prompts below also work individually with the shared brief.

**If a result looks generic**, run this before advancing.

```text
Keep the current phase and the tested behaviour. Open the actual desktop and phone previews. Identify the three biggest reasons this still looks interchangeable with a generic software template. Fix them using stronger typography, fewer competing elements and a more specific detail from VG-1024. Do not add new sections or change the framework. Show before and after at the same sizes.
```

## Shared brief for Codex

You are the designer, copywriter and engineer for the **public, pre-launch VasooliGuard landing page**. Work inside the open repo. Keep the scope to this page, its sample interactions, the early-access form and supporting tests. The full recovery application is a separate project.

**Visitor.** An owner of a small Indian manufacturing business who sells on credit, checks payments on a phone and has a buyer relationship to protect. They know what a challan is. They should never need to understand AI terminology.

**Goal.** In five seconds, the visitor recognises the overdue-invoice problem. In 30 seconds, they see how the product suggests a useful next action. The business outcome is a genuine request to join the pilot. Let people try the example first, without login or uploading anything.

**Positioning.** VasooliGuard is being built to help manufacturers see which payment is stuck, why, and what to do next. AI can suggest what a buyer meant. The owner checks the receipt, chooses the next action and stays in control of communication.

**Honesty.** Keep “Sample invoice · Interactive demo” visible with the example. Use only fictional data. Never imply a live AI, messaging, accounting or bank connection. Do not send messages, accept real invoices or produce legal demands. No fake testimonials, client logos, security certifications, guaranteed recovery, invented pricing, urgency, waitlist totals or claims of money recovered. Identify planned features as planned. Keep private roadmap notes off the public page.

**Working rules.** Read applicable repo instructions first. Inspect the working tree, preserve unrelated changes and use the existing package manager and conventions. Continue with the selected design in later phases. No forced migration, generated project inside another project, bulk dependency installation or secret disclosure. Use available design or browser tools when helpful. Missing plugins should not block progress. If no browser can run, give an exact local preview command and report unverified visual checks. Never claim you ran a test you could not run. Do not push, publish, purchase services, send leads externally or change DNS during these phases.

**After every phase.** Implement the requested output. Check the result, fix problems and report what changed, how to view it, checks passed or skipped, and the next decision in at most six short bullets. Include visual previews for visual changes when possible. Stop at the end of that phase.

## The single story used throughout

Monday, 15 June 2026, India time. This is a fixed sample, independent of the visitor’s clock. Invoice VG-1024 for machined flanges was due 8 May. It is 38 days overdue. Original principal ₹2,40,000. Bank receipts confirmed so far ₹0. Outstanding ₹2,40,000. The signed delivery challan is DC-118.

On Wednesday, 10 June, the buyer wrote “Friday tak ₹1 lakh bhej denge.” Pair the message with a short English translation. The promised date in this example is Friday, 12 June. The sample owner has confirmed the date. No money moves when the buyer speaks.

| Visitor action | What the demo shows | Outstanding |
|---|---|---|
| Review the promise | Highlight “Friday” and “₹1 lakh”. Show the confirmed date and amount. The date has passed. Suggest checking the bank. Allow the visitor to confirm the sample receipt or report none found. | ₹2,40,000 |
| Try “₹1 lakh transfer kar diya” | Mark the claim “Awaiting bank check”. Pause reminders. A buyer claim alone changes no balance. | ₹2,40,000 |
| Choose “Confirm sample receipt of ₹1,00,000” | Record the receipt once. Show “Promise met · Invoice partly paid”. Suggest asking when the balance will arrive. | ₹1,40,000 |
| Choose “No receipt found” instead | Keep the full outstanding amount. Show a polite draft asking for the payment reference. Never send it. | ₹2,40,000 |
| Try “Signed challan nahi mila” from the start | Pause the payment reminder. Reveal DC-118 and offer to review the sample proof. Do not treat this as a legal finding. | ₹2,40,000 |
| Reset or switch scenarios | Rebuild from the original sample. Clear confirmations, timers and prior messages. | ₹2,40,000 |

**Signature interaction.** Keep the same invoice visible as the buyer’s words become a dated promise. Only a confirmed receipt changes the amount. The distinction between a promise and money in the bank is the point of the demo.

---

## Phase 1 — Make three first screens I can actually compare

```text
Read VASOOLIGUARD_LANDING.md. Execute Phase 1 only.

Inspect the repo and identify the frontend entry point, stack, package manager, existing brand assets, test tools and how to preview locally. Keep this short. Then build three original, high-fidelity hero prototypes in an isolated local preview excluded from production. If the repo is empty, use plain HTML/CSS for this comparison. Leave production routes untouched.

A — The missed promise. Headline “They said Friday. It’s Monday.” Use warm invoice paper, dark editorial type and emerald ink. Put the buyer’s handwritten-looking “Friday tak” beside a precisely typeset invoice. Animate a fine underline from the quoted phrase to a calendar date on one tap.

B — The outstanding balance. Headline “What’s holding up ₹2,40,000?” Use a deep green background, striking tabular figures and a single horizontal ledger. Let the visitor reveal the split between promised and received. Keep the sample label beside the number.

C — The missing challan. Headline “One missing challan. One unpaid invoice.” Use an original line drawing of the flange, a purchase order and a delivery slip. One tap matches DC-118 to the invoice. Make the craft feel specific to Indian manufacturing.

Use the same brand, status, audience and actions in all three. Overline “For Indian manufacturers selling on credit”. Explain the product in one sentence. Show “Request early access” and “Try the demo”. Only the sample interactions need to work in these isolated concepts. Keep the trial form out of this phase.

Make the layouts genuinely different in hierarchy and composition. Use legible HTML text, custom SVG details and real numbers. Avoid generic dashboard collages, glowing AI orbs, stock robots, ornamental graphs and fake social proof.

Render each option at 390×844 and 1440×900. Inspect the results, correct defects and show all six previews or local equivalent. Recommend one based on clarity, mobile readability and trust. Stop before production implementation.
```

**Check.** Cover the brand name. Could a manufacturer still tell that this concerns overdue B2B invoices? Choose A by default if the other concepts add spectacle but obscure the problem.

## Phase 2 — Build the chosen first screen

```text
Read VASOOLIGUARD_LANDING.md. Execute Phase 2 only. Use my chosen direction, or A if I have not specified one.

Record the chosen direction in this project’s design notes so it survives a fresh session. Translate the selected preview into the production route. Keep the other prototypes outside the production build. If no frontend exists, initialise a minimal React + TypeScript + Vite app in place, preserving existing files. Otherwise keep the stack.

Create reusable spacing, typography, colour and focus styles. For A start with warm white #F8F7F2, ink #102B27, emerald #006653 and muted rust #A23F21. Use one expressive heading face and a legible body face, with tabular currency figures. A good starting point is 60–76 px headings on desktop, 38–46 px on mobile and 16–19 px body text. Adjust to the actual typeface and line breaks. Check rupee glyphs and contrast. Respect the chosen concept if B or C wins.

Build a compact wordmark, header, hero, sample invoice and normal-flow destinations for the demo and pilot sections. Use a clear primary “Request early access” link and secondary “Try the demo” link. Explain pilot status at the first destination until Phase 5 connects the form. Do not simulate a signup. Put a working initial sample interaction at the second. Avoid duplicating the invoice or placing a tiny desktop UI on phones.

For A use this supporting copy as a starting point.
“VasooliGuard helps Indian manufacturers track overdue invoices, check payment promises and decide who to call next.”
Keep “Early access” visible. Make the headline, explanation and action legible before animation or JavaScript. Show desktop and phone screenshots and run the production build.
```

**Check.** The amount is legible on a small phone. The visitor knows what the product does and can immediately try the example.

## Phase 3 — Make the invoice demonstration work

```text
Read VASOOLIGUARD_LANDING.md. Execute Phase 3 only. Implement every transition in the shared story table. Carry the selected hero’s sample into the interaction as a single coherent experience.

Ask “What did the buyer say?” Provide three plain-language choices for a promise, a paid claim and a missing challan. Start in the scenario shown by the selected hero. Keep the amount in the same position as the visitor moves between states. Avoid forcing scroll or requiring hover to continue. Use a short English translation beside each Hinglish reply. Show one recommended next action at a time and keep the initial amount, confirmed receipts and outstanding balance easy to compare. Include a clear reset.

Use local deterministic sample data and integer paise. Format INR for India. Derive balances from confirmed receipts. Block duplicate confirmation and negative balances. Use typed events or an equivalent small state model. No model keys, third-party calls, chat scraping, uploads or payment collection.

Write and run tests for all table rows, rapid double-click, switching scenarios mid-transition, keyboard operation and reset. Check the math separately from the visual presentation. Make updates accessible to screen readers. Show me the initial, claimed-paid and verified-payment states.
```

**Check.** “Transfer kar diya” leaves ₹2,40,000 outstanding. Only confirmation reduces it to ₹1,40,000. Pressing confirm twice cannot reduce it again.

## Phase 4 — Complete the page and write the copy

```text
Read VASOOLIGUARD_LANDING.md. Execute Phase 4 only. Finish the page around the existing example. Preserve the approved hero and demo.

Write a compact English page. Use natural Hinglish only in sample replies. Make each section answer a different buyer question. Keep the page to roughly 350 words outside the demo, form and FAQ.

1. Keep the hero and interactive invoice as the opening story.
2. Explain “What should I do today?” using one illustrated sequence linking a delivery challan, a promise and a receipt. Show the difference between calling a buyer, checking a payment and finding proof. Avoid repeating the interactive demo as another feature grid.
3. Explain “What stays in my hands?” Show one example of the AI suggestion and the owner's decision. Distinguish the current sample from the planned pilot. Explain how the pilot could use an existing outstanding-bills export. Never claim live Tally, bank or messaging access.
4. Answer five concrete FAQ questions about the intended customer, existing records, buyer contact, the difference between a promise and a payment, and what happens after requesting access.
5. End with a short founder invitation to discuss one anonymised overdue bill, the pilot section and a minimal footer. Do not request invoice uploads.

Connect navigation to real sections. Remove links without destinations. Make the FAQ keyboard accessible. Check the full page at mobile and desktop sizes. Cut any line that would work equally well on an unrelated AI startup.
```

**Check.** An owner can tell what they can try today, what is planned and whether trying the demo will contact a buyer.

## Phase 5 — Capture a real pilot request

```text
Read VASOOLIGUARD_LANDING.md. Execute Phase 5 only. Connect every “Request early access” CTA to one working accessible form. Ask for a first name, business name and either email or phone. Allow one optional question about their biggest payment blocker. Explain that Anup may contact them about the pilot. Do not collect invoices, buyer details or bank information.

Inspect the existing backend and hosting setup. Reuse a suitable existing server endpoint and storage if available. If there is none, implement a small server-side endpoint and durable local development storage outside the public bundle. Isolate storage so it can be replaced for deployment. Document configuration in an example environment file with no secrets. If hosting is unknown, state the exact production dependency. Never rely on an ephemeral filesystem for production leads.

Validate and normalise input on the server, bound field lengths, handle duplicates without revealing who signed up and limit spam. Keep contacts out of analytics, browser storage, URLs and logs. Provide labelled inputs, inline errors, pending, success, retry and offline states. Keep entered values after a recoverable error. Show success only after persistence. If storage is unavailable, fail visibly without pretending to save.

Use synthetic data locally. Test invalid, valid, duplicate, rapid repeat, offline and server-failure cases. Confirm a valid request persists across an app restart and document how the founder retrieves it privately. Include an accurate data-use notice. Flag any missing production contact, retention or hosting details for the founder. No external submissions. Use only server-controlled storage paths. Never create a public endpoint for reading the list of applicants.
```

**Check.** A test request is retrievable after restart. Turning off the backend produces an honest error. A public visitor cannot view submitted leads.

## Phase 6 — Add motion with a purpose

```text
Read VASOOLIGUARD_LANDING.md. Execute Phase 6 only. Refine the visual hierarchy and interaction timing without changing the selected design or the tested money logic.

Create one memorable sequence in the promise scenario. Preserve the selected hero if it opens on a different scenario. On the visitor's action, underline “Friday” and “₹1 lakh”, transfer the emphasis to the corresponding date and promised amount, then hold the balance steady. When the owner confirms the sample receipt, align ₹1,00,000 under “Received” and reveal the remaining ₹1,40,000. Use a small “Partly paid” mark. Never mark this bill fully paid.

Prefer CSS or the existing animation library. Add one lightweight motion dependency only if a specific effect requires it. Start with 160–240 ms feedback and 350–550 ms for a deliberate transition. Keep every state comprehensible with motion disabled. Support reduced motion, keyboard and touch. Never hijack scrolling, delay the CTA, auto-advance a payment, start a video with sound or animate idle decorations forever.

Inspect the page at 390 and 1440 px. Fix awkward wraps, misaligned figures, layout shifts, excess shadows and mismatched gutters. Compare before and after. Remove any flourish that makes the figures harder to read.
```

**Check.** The demo is just as usable with reduced motion. Every effect helps the visitor follow an action.

## Phase 7 — Test like a first-time customer

```text
Read VASOOLIGUARD_LANDING.md. Execute Phase 7 only. Run the production build locally. Use Playwright or available browser tooling to test the rendered result, repair issues and rerun tests.

Check 360, 390, 768, 1024, 1440 and 1920 px. Inspect actual screenshots of the first screen and the complete page. Test narrow landscape, touch, keyboard-only navigation, visible focus, 200% zoom, reduced motion, contrast, a slow network and failed form submission. Check every link, demo scenario, reset, mobile navigation and FAQ. Resolve horizontal overflow, clipped rupee figures, unexpected shifts, console errors and broken assets.

Verify one useful H1, title, description, favicon, sharing preview and descriptive alt text where needed. Keep previews out of search indexes. Derive canonical and sharing URLs from a confirmed public origin. Do not invent a domain. Remove unused packages, prototype routes, unnecessary JavaScript and large media. Check that the brief, private records, credentials and comparison previews are absent from the public build.

Run the repo’s lint, type checks, unit and browser tests plus a mobile performance and accessibility audit where available. Aim for 90+ mobile performance and 95+ accessibility on the local production build. Report actual measured scores, test conditions and remaining limitations. Save final screenshots and give a concise pass/fail checklist. Do not deploy.
```

**Check.** A visitor on a phone can understand the offer, try the sample and request access. Every claimed test has evidence or is explicitly marked as unrun.

## Phase 8 — Prepare for a controlled launch

```text
Read VASOOLIGUARD_LANDING.md. Execute Phase 8 only. Prepare the release and handoff without publishing.

Inspect the hosting, form and storage choices. Write a short launch checklist with exact commands for this repo, environment variable names, how to configure durable private storage, backup and retrieval, how to check the public origin and contact details, a smoke test and rollback steps. Include any missing founder decisions. Never print secret values.

If an analytics tool is already configured and appropriate, instrument demo_started, scenario_selected, receipt_confirmed_demo, early_access_clicked and pilot_request_saved. Fire the last event only for a new saved request. Use non-identifying event values only. Otherwise provide a small event interface disabled by default and document how to enable it. Do not install paid analytics or trackers by default.

Run a final clean build and local smoke test. Report separately whether the demo is ready to show and whether production lead capture is ready. List any blockers. Do not publish, create a paid resource, push changes, change DNS or contact prospects.
```

**Check.** Before sharing publicly, test the deployed form with a controlled record and verify private retrieval. Remove that record from live pilot metrics. Do this only after choosing a host and authorising deployment.

---

## Quick founder test

Show the page on a phone to five manufacturers individually. Give them five seconds with the first screen. Hide it and ask, “What would you use this for?” Then let them try the demo. Ask, “The buyer says they transferred ₹1 lakh. How much is still outstanding before you check the bank?” Finally ask, “Would you try this with one overdue bill next week?”

If they miss the purpose, rewrite the headline. If they mistake a claim for cash, fix the status and receipt step. If they understand both but decline a trial, ask what would have to change before adding new features.
