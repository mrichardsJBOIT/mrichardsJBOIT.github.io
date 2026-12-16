# Markdown copies for AI agents

Every page advertises a Markdown version with `<link rel="alternate" type="text/markdown">`
(`_includes/head.html`). The `.md` files beside the pages are **generated**; don't edit them.

- `.github/workflows/agent-markdown.yml` rebuilds the site on every push to `gh-pages`, runs
  `generate.mjs`, and commits any changed `.md` files back. GitHub Pages then publishes them as-is.
- `_config.yml` has `require_front_matter: true` so Jekyll copies these front-matter-less `.md`
  files verbatim instead of turning them into HTML pages.
- `generated.json` lists the generated files so removed pages get their `.md` deleted.
- The AI calculator is left out.

Run by hand: `bundle exec jekyll build && (cd tools/agent-markdown && npm ci) && node tools/agent-markdown/generate.mjs _site .`

GitHub Pages can't vary a response by `Accept` or add `Link` headers, so those two agent-visibility
checks would need a Worker in front (Cloudflare DNS).
