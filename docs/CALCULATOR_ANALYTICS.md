# AI calculator analytics

The standalone `/ai-calculator/` page bypasses the normal site layout; it explicitly loads `/js/analytics.js` before the domain-specific Umami tracker, then `ai-calculator/analytics.js` after the existing calculator. Existing calculator calculations, catalogue and branding are unchanged.

Automatic pageviews, referral/campaign data, supported performance metrics, normal link clicks and scroll depth use the site's existing website ID. The shared before-send privacy hook removes arbitrary queries and fragments, retains only valid campaign slugs, strips referrer queries, and honors DNT/GPC and production hosts.

Custom events: `calculator_start` (once on first meaningful interaction), `calculator_mode_change`, `calculator_filter_change`, `calculator_filters_reset`, `calculator_details_open`, `calculator_pricing_open` (once per pricing section), `calculator_assumptions_change` (600ms debounce per section), `calculator_source_click`, `calculator_enquiry_click`, `calculator_empty_results` (only on transition to empty).

Properties are only page path and fixed UI enums: mode `runtime|api`, control `model|size|provider|ownership|sovereign|supplier`, section `hosting|wallet|tokens|details|directory|reference`. No entered numbers, costs, margins, token volumes, calculated quotes, model/provider selections, row IDs, or arbitrary text are sent. Existing generic link/scroll events remain separate from the calculator-specific conversion events. Clicking an enquiry link is not a successfully submitted enquiry. Initial render is not a calculator-start conversion.

Use the site's existing Umami dashboard to filter page `/ai-calculator/` and Events prefix `calculator_`. Goals track calculator usage and enquiry clicks; the calculator funnel follows start → enquiry click (details/research is optional).

Regression harness: `tests/calculator-analytics.cjs`; routes built files under each production hostname and mocks collector delivery, exercising every interaction and ensuring private numbers never appear in payloads. Run with `PLAYWRIGHT_CORE` pointing to an installed playwright-core module, `CALCULATOR_SITE_HOST` set to the site's production hostname, `CALCULATOR_BUILD_DIR` pointing to the built output, and `UMAMI_TRACKER` pointing to a downloaded copy of the installed public script. Source/publication state is preserved using a separate worktree; final deployment verification waits for the Git-triggered build to finish. No tracking smoke events are injected into production datasets.

## Verification and dashboard configuration

Chrome regression harness passed on both domain-specific sources and the built TR artifact: all ten event types, once-per-page engagement, calculator modal/reset/mode functionality, privacy of entered numbers and URL queries, campaign preservation, DNT/GPC suppression, preview-host suppression and blocked-tracker fallback. Both site builds and existing unit regressions passed. All seven pre-existing TR production pages were compared byte-for-byte against the release build before publication and were unchanged. Calculator calculation/catalogue/branding/style files were hash-compared to the preceding commit and left unchanged.

Existing Umami acquisition/conversion board now includes goals “Calculator engaged” and “Calculator enquiry click”, plus a 60-minute “Calculator: engagement to enquiry click” funnel. Existing board widgets were preserved. Definitions and widget references were API-readback verified; server backup/manifest: Zenbook `/home/mark/umami/evidence/2026-11-15-calculator/`. Board visual rendering is not claimed as verified. Final release evidence is held on the M4 under `~/Development/runs/umami-calculator-2026-11-15/`.
