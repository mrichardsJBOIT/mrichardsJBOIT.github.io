// Writes a Markdown copy of every built page into the repo, next to where Jekyll will publish it:
//   _site/index.html                    -> index.md
//   _site/blog/index.html               -> blog/index.md
//   _site/2026/10/18/some-post.html     -> 2026/10/18/some-post.md
// The Markdown is converted from the built HTML, so it can't drift from the page. Jekyll copies
// these files verbatim because they have no front matter (`require_front_matter: true`).
// Usage: node tools/agent-markdown/generate.mjs <built-site-dir> <repo-root>
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, statSync } from 'node:fs';
import { join, relative, dirname, sep } from 'node:path';
import { NodeHtmlMarkdown } from 'node-html-markdown';
import { parse } from 'node-html-parser';

const SITE = 'https://www.gr8ful.dev';
const EXCLUDED = ['ai-calculator/', '404.html'];
const [site, repo] = process.argv.slice(2);
const manifestPath = join(repo, 'tools/agent-markdown/generated.json');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

function toMarkdown(html, url) {
  const doc = parse(html);
  const title = doc.querySelector('title')?.textContent.trim() ?? '';
  const description = doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() ?? '';
  const root = doc.querySelector('main') ?? doc.querySelector('body') ?? doc;
  for (const el of root.querySelectorAll('script, style, noscript, svg, template, video, audio, iframe, form, nav, [hidden], [aria-hidden="true"]')) el.remove();
  for (const el of root.querySelectorAll('button, input, select, textarea')) el.replaceWith(el.textContent);
  const inner = root.innerHTML.replace(/<\/(span|a|strong|em|b)>(?=<(span|a)\b)/g, '</$1> ');
  const body = NodeHtmlMarkdown.translate(inner, { useLinkReferenceDefinitions: false })
    .replace(/\]\(\/(?!\/)/g, `](${SITE}/`)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return `<!-- ${title} -->\n\n${description ? `> ${description}\n\n` : ''}Source: ${url}\n\n${body}\n`;
}

const previous = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : [];
const written = [];
for (const file of walk(site).sort()) {
  const rel = relative(site, file).split(sep).join('/');
  if (EXCLUDED.some((e) => rel.startsWith(e) || rel === e)) continue;
  const html = readFileSync(file, 'utf8');
  if (!/<link rel="alternate" type="text\/markdown"/.test(html)) continue; // only pages that advertise it
  const mdRel = rel.replace(/\.html$/, '.md');
  const url = `${SITE}/${rel.replace(/index\.html$/, '')}`;
  const target = join(repo, mdRel);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, toMarkdown(html, url));
  written.push(mdRel);
}
for (const old of previous) if (!written.includes(old)) rmSync(join(repo, old), { force: true });
writeFileSync(manifestPath, JSON.stringify(written, null, 2) + '\n');
console.log(`wrote ${written.length} Markdown files`);
