# Calculator site integration

The calculator uses the site's actual shared navigation and footer, so links and future chrome changes no longer drift. TR uses an Astro route and Header/Footer/BaseHead components; Gr8ful uses a Jekyll calculator layout and shared head/header/footer includes. Calculator CSS is scoped beneath `.calculator-page` to avoid changing shared navigation, footer, or other pages. Typography inherits the site's body/display tokens; secondary calculator section links are separate from primary navigation.

Calculation code, provider catalogue, analytics adapter and input privacy remain unchanged. Build/browser verification: desktop 1440px and mobile 390px header styles/links/heights match the homepage; no horizontal page overflow; Gr8ful mobile menu opens/closes; exactly one Umami tracker; calculator event/privacy regressions passed. Local Gr8ful preview uses isolated Jekyll 4 tooling; canonical GitHub Pages dependencies/lockfile remain unchanged and the final Pages deployment is the canonical build gate.

Release evidence: `~/Development/runs/calculator-site-style-2026-11-15/`.
