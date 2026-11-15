# Umami analytics

## Service and access

- Umami **3.4.1**, verified from the running container, on Zenbook `100.96.181.100:3005`.
- Dashboard: https://dash.trsolutions.dev/ (Cloudflare Access, then Umami login).
- Public collector: `https://umi.trsolutions.dev/script.js` and `/api/send`; management API remains private.
- Existing website IDs and historical analytics are unchanged. No server restart, upgrade, tunnel or Access changes were made.

## Instrumentation

The first deferred script is our local `/js/analytics.js`; the second is Umami. Preserve this order: the before-send hook must exist before the first automatic pageview. Both scripts are explicitly `is:inline` in Astro so Astro leaves their order and attributes intact.

Umami collects automatic pageviews, referrers, browser/device/language/country breakdowns, visits and Core Web Vitals (`data-performance=true`). Navigation detection stays enabled. Standard dashboard reports include pages, acquisition, journeys, retention, segmentation, cohorts and attribution; these do not need extra site scripts. Campaigns use only the five standard `utm_*` parameters. Use slug values, e.g. `?utm_source=linkedin&utm_medium=social&utm_campaign=poc-launch`; values must match `[a-zA-Z0-9_-]{1,80}`. Do not put personal information in campaign tags.

Custom events:

| Event | Meaning / properties |
|---|---|
| `navigation_click` | Internal non-button link; destination path, location |
| `cta_click` | Internal `.button`, `.btn` or `[data-analytics-cta]` link; destination path, location |
| `outbound_click` | External website; hostname only, location |
| `email_click`, `phone_click` | Contact link clicked; location only, no recipient/number |
| `download_click` | Download/PDF/document link clicked; not proof of download completion |
| `checkout_click` | Stripe checkout opened; fixed plan (`core`, `poc`, `premium`, `other`), location; **not a purchase** |
| `form_start` | First focus per recognized form per page; fixed form ID |
| `form_validation_error` | Required details missing; fixed form ID, never field contents |
| `form_submit_attempt` | Contact handler starts sending |
| `form_submit_success` | Contact endpoint returned HTTP success and `ok: true`; not a booked meeting |
| `form_submit_error` | Delivery/parsing failure; no raw exception or server response |
| `readiness_complete` | All five questions answered and result displayed; no answers or classification |
| `readiness_print` | Print dialog requested; not proof a file was saved |
| `readiness_discuss` | Clicked readiness-to-contact handoff; no summary |
| `scroll_depth` | Once each at 25/50/75/100% scrollable distance per page; pages with no scroll distance emit none |
| `gallery_open` | Gallery figure clicked; ordinal image number, not caption or image URL |

Every custom event includes the public source page path. Location is `header`, `footer` or `content`. The helper allowlists event names and property keys, ignores unexpected/free-text properties, never cancels navigation, and swallows analytics failures. It does not queue interactions before Umami loads: blocked or very early interactions can be missed. Counts are directional, not an accounting ledger. It does not track hover, keystrokes, copy/paste or arbitrary text.

## Privacy and limits

- The before-send hook removes all non-campaign queries and fragments from every payload URL, and all queries/fragments from referrers. This covers the readiness `?summary=` handoff and performance payloads using the URL field.
- Umami respects Do Not Track and Global Privacy Control; custom events also enforce the production-host allowlist. Localhost, preview hosts and GitHub preview domains are excluded.
- No cookies, distinct IDs, cross-site identity, session replay, heatmap recording, form values, raw exception messages or payment data are added.
- Session replay/heatmaps require a separate privacy decision and recorder/ingress review; not enabled just because supported.
- Automatic error capture requires Umami **3.5+** and is not available on this installed version. Generic form-failure events work without it. No upgrade was performed.
- Real revenue needs verified Stripe payment events/webhooks. Static payment links cannot truthfully establish purchases. No guessed revenue or payment-return conversion is emitted.
- Self-hosted Umami has no built-in Cloud email report delivery. No email automation, MCP activation, public share links or external integration credentials were added.
- Historic pageviews cannot be retroactively enriched; new events start after deployment.
- Existing readiness answers still travel in the contact-page URL and can remain in browser history/hosting logs. They are excluded from Umami, but changing that handoff is a separate follow-up.

## Verification (2026-11-15)

- Node privacy/event regression suite: **10 passed** in each repository.
- Real Chrome loaded the built pages at routed production hostnames with the exact public Umami tracker. Collector POSTs were intercepted: automatic URL sanitization, campaign preservation and GPC suppression passed on both sites. TR additionally passed mocked contact success, form-start/attempt/success events, readiness completion and handoff without any names, email addresses, messages or answers in captured payloads. No real enquiry or payment was sent.
- A synthetic event sent through the public collector was read back from the existing `umami-test` website. No test event was injected into either production website. A curl-default UA gets the intentional bot-filter response (`beep: boop`), so collector tests must use a browser UA.
- Saved goal, funnel and board definitions were read back through the authenticated API. Board UI rendering has not been visually verified.
- Server-side evidence: Zenbook `/home/mark/umami/evidence/2026-11-15-website-analytics/before.json` and `created.json`. Existing definitions were inspected and preserved; new objects only.

## Browser regression reproduction

`tests/browser-analytics.cjs` needs `playwright-core`, Chrome and a downloaded collector script. It routes built files locally under the production hostname; all collector and enquiry submissions are mocked.

```sh
curl -fsSL https://umi.trsolutions.dev/script.js -o /tmp/umami-tracker.js
# Set PLAYWRIGHT_CORE to your installed playwright-core package if not local.
# Set BUILT_DIR to the built site's absolute directory and SITE_HOST below.
PLAYWRIGHT_CORE=/path/to/playwright-core UMAMI_TRACKER=/tmp/umami-tracker.js \
  BUILT_DIR=/path/to/built/site SITE_HOST=www.gr8ful.dev node tests/browser-analytics.cjs
```

## Rollback

Revert only the analytics release files/hunks; never reset unrelated work in a dirty checkout. Old script snippets still point to the same website IDs and collector, so reverting preserves historical data. Restore the previous deploy using the site's existing deployment mechanism. If desired, delete only the newly created goals/funnels/boards listed in the server `created.json`; do not restore or wipe the database. Leave old events/history intact.

## This site

- Website ID: `0320ae5e-999d-4c4a-a9ec-afd85ae75951`.
- Board: https://dash.trsolutions.dev/boards/11cac5b8-b56e-4109-8c78-37635dba321f
- Goals: Email contact click; External link click; Gallery opened.
- Jekyll / GitHub Pages, branch `gh-pages`. Pushing this branch deploys publicly; obtain publication approval first. Build with the locked `github-pages` bundle (`bundle exec jekyll build`).
- Jekyll build passed with Ruby 3.4.1 and an isolated bundle at `/tmp/umami-work/bundle`. No lockfile or gem versions changed. Tests/docs are excluded from the generated site.
- Run `node --test tests/*.test.cjs`.
- Existing GoatCounter remains intact; the privacy page distinguishes it from Umami. DNT/GPC protections described for Umami do not control the independent GoatCounter script.
- Publication approved by Mark; release verification is recorded below.

## Published release — 2026-11-15

- Analytics-only commit: `d9689c1`. GitHub Pages reports commit built; live primary pages and tracker asset verified.
- Real Chrome loaded the public privacy page and received an accepted collector response. Zenbook authenticated stats read back one new pageview per website during the verification window. GPC suppressed all Umami beacon requests on the public homepage; no page JavaScript errors were observed.
- Public privacy pages were visually inspected. No enquiry, payment or synthetic production custom event was submitted.
- Evidence: `~/Development/runs/umami-analytics-2026-11-15/` on the M4: browser results/screenshots, live page/asset checks, pre-analytics baseline comparison, and previous Cloudflare deployment information.
