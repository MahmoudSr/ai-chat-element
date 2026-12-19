// Checks every internal link in the built site: the page must exist, and so must
// the #section it points to. Run after `npm run build:pages`:
//   npm run verify:links
//
// VitePress checks links between pages but not their #sections, so the sidebar
// shipped three that went nowhere.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'site/.vitepress/dist');
const SITE = 'https://ai-chat-element.dev';
const isFile = (f) => fs.existsSync(f) && fs.statSync(f).isFile();

/** The file Pages would serve for a path, or undefined for a 404. */
function fileFor(pathname) {
  const p = decodeURIComponent(pathname).slice(1);
  const tries = p === '' || p.endsWith('/') ? [p + 'index.html'] : [p, p + '.html', p + '/index.html'];
  return tries.map((t) => path.join(dist, t)).find(isFile);
}

const ids = new Map();
function idsIn(file) {
  if (!ids.has(file)) {
    ids.set(file, new Set([...fs.readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  }
  return ids.get(file);
}

const pages = fs.existsSync(dist)
  ? fs.readdirSync(dist, { recursive: true }).map((f) => String(f).replace(/\\/g, '/')).filter((f) => f.endsWith('.html'))
  : [];
if (!pages.includes('index.html')) {
  console.error('verify:links: no built site. Run `npm run build:pages` first.');
  process.exit(1);
}

const broken = new Map();
let count = 0;

// The files for AI assistants: llms.txt, and the Markdown copy of every page.
const texts = fs.readdirSync(dist, { recursive: true }).map((f) => String(f).replace(/\\/g, '/'))
  .filter((f) => f === 'llms.txt' || f.endsWith('.md'));
const docs = pages.filter((p) => !['index.html', '404.html', 'playground/index.html', 'examples/playground.html'].includes(p));
for (const page of docs) {
  const md = page.replace(/\.html$/, '.md');
  if (!texts.includes(md)) broken.set(`/${md}`, [page]);
}
for (const file of texts) {
  for (const [, raw] of fs.readFileSync(path.join(dist, file), 'utf8').matchAll(/\]\((https?:[^)\s]+)\)/g)) {
    const url = new URL(raw);
    if (url.origin !== SITE) continue;
    count++;
    if (!fileFor(url.pathname)) broken.set(url.pathname, [...(broken.get(url.pathname) ?? []), file]);
  }
}

for (const page of pages) {
  const html = fs.readFileSync(path.join(dist, page), 'utf8');
  const base = `${SITE}/${page.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '')}`;
  for (const [, raw] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url = new URL(raw.replace(/&amp;/g, '&'), base);
    if (url.origin !== SITE) continue;
    count++;
    const file = fileFor(url.pathname);
    const hash = decodeURIComponent(url.hash.slice(1));
    const ok = file && (!hash || !file.endsWith('.html') || idsIn(file).has(hash));
    if (!ok) {
      const target = url.pathname + url.hash;
      broken.set(target, [...(broken.get(target) ?? []), page]);
    }
  }
}
for (const [target, from] of broken) {
  console.error(`FAIL ${target}  (on ${from.length} page${from.length > 1 ? 's' : ''}, e.g. ${from[0]})`);
}
if (broken.size) process.exit(1);
console.log(`verify:links: ${count} internal links on ${pages.length} pages and ${texts.length} Markdown files all reach a real page and section`);
