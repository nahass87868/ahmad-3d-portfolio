/*
 * npm run build
 *   1. Vite builds the modern layer (src/main.js) into .build/modules
 *   2. the existing site is copied into dist/ UNCHANGED, plus the module bundle
 *   3. every copied file is compared with its source, byte for byte. A difference stops the build.
 * Only the files listed below are published. tools/, source/ and the like never are.
 */
import { build } from 'vite';
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const MODULES = join(ROOT, '.build', 'modules');

const SITE_URL = 'https://nahass87868.github.io/ahmad-3d-portfolio/'; // share cards need absolute addresses. If you ever get a custom domain, change this one line.
const FILES = ['content/works.js', 'css/style.css', 'css/premium.css', 'js/script.js', 'js/extras.js', 'js/fixes.js', 'js/about-photo.js', 'js/hero-3d-model.js', 'js/polish.js', 'js/premium.js', 'js/breakdown.js'];
// not published: the old three.js (replaced by the npm version), the .jpg masters, and these two unused PNG masters
const UNUSED_PNG_MASTERS = new Set(['images/smart-watch-image.png', 'images/vellum-image.png']);
const skipped = (r) => r === 'vendor/three.min.js' || (r.startsWith('images/') && r.endsWith('.jpg')) || UNUSED_PNG_MASTERS.has(r);
const rel = (p) => relative(ROOT, p).split('\\').join('/');
const DIRS = ['vendor', 'fonts', 'images', 'videos', 'og', 'models'];
const MODULE_TAG_SOURCE = 'src="src/main.js"'; // as written in index.html, which Vite's dev server serves from the project root
const MODULE_TAG_DIST = 'src="main.js"'; // the same file, as published next to index.html
const NOSCRIPT_MARKER = '<!-- NOSCRIPT_PROJECTS -->'; // in index.html: replaced by a plain list of the projects, for visitors and scrapers without JavaScript

const fail = (msg) => { console.error('\nBUILD FAILED: ' + msg); process.exit(1); };
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

console.log('1/3  building the modern layer with Vite');
await build({ configFile: join(ROOT, 'vite.config.js'), logLevel: 'warn' });
if (!existsSync(join(MODULES, 'main.js'))) fail('Vite did not produce main.js');

const ctx = { window: {} };
vm.runInNewContext(readFileSync(join(ROOT, 'content/works.js'), 'utf8'), ctx);
const works = ctx.window.__WORKS__;
if (!Array.isArray(works) || !works.length) fail('content/works.js has no projects');
// content check: collect every problem in works.js, then stop once with the full list
const ACCENT_BG = ['#11100f', '#f6f5f3']; // the panel's page colour in dark and light: keep equal to --bg in css/style.css
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (x, y) => { const [hi, lo] = [lum(x), lum(y)].sort((m, n) => n - m); return (hi + 0.05) / (lo + 0.05); }; // WCAG contrast ratio
const problems = [], slugs = new Set(), isText = (v) => typeof v === 'string' && v.trim() !== '';
works.forEach((w, i) => {
  const bad = (m) => problems.push(`project #${i + 1}${w && isText(w.slug) ? ' "' + w.slug + '"' : ''}: ${m}`);
  if (!w || typeof w !== 'object') return bad('is not an object');
  for (const k of ['slug', 'title', 'category', 'year', 'thumb', 'description', 'details']) if (!isText(w[k])) bad(`field "${k}" is missing or empty`);
  for (const k of ['images', 'videos', 'tools']) if (!Array.isArray(w[k])) bad(`field "${k}" must be a list`);
  if (Array.isArray(w.images) && !w.images.length) bad('"images" is empty');
  if (isText(w.slug)) { if (slugs.has(w.slug)) bad(`duplicate slug "${w.slug}"`); slugs.add(w.slug); }
  const media = [[w.thumb, 'images/thumbs/', '.webp'], ...[].concat(w.images || []).map((n) => [n, 'images/', '.webp']), ...[].concat(w.videos || []).map((n) => [n, 'videos/', '.mp4'])];
  for (const [n, dir, ext] of media) if (isText(n) && !existsSync(join(ROOT, dir + n + ext))) bad(`missing file ${dir}${n}${ext}`);
  if (!Array.isArray(w.thumbSize) || w.thumbSize.length !== 2 || !w.thumbSize.every((n) => Number.isInteger(n) && n > 0)) bad('"thumbSize" must be [width, height] of the thumbnail');
  if (w.breakdown) { // wire/clay/final trio: [width, height] of the images, and all 3 files must exist
    if (!Array.isArray(w.breakdown) || w.breakdown.length !== 2 || !w.breakdown.every((n) => Number.isInteger(n) && n > 0)) bad('"breakdown" must be [width, height]');
    if (isText(w.slug)) for (const l of ['wire', 'clay', 'final']) if (!existsSync(join(ROOT, `images/projects-breakdown/${w.slug}-image-${l}.webp`))) bad(`missing file images/projects-breakdown/${w.slug}-image-${l}.webp`);
  }
  if (w.model !== undefined) { // turntable model: the name of a file in models/ (built from source/ by tools/build-turntable-models.py)
    const f = `models/${w.model}.glb`;
    if (!isText(w.model) || !/^[a-z0-9-]+$/.test(w.model)) bad('"model" must be a file name such as "nike-shoe"');
    else if (!existsSync(join(ROOT, f))) bad(`missing file ${f}`);
    else if (readFileSync(join(ROOT, f)).subarray(0, 4).toString('latin1') !== 'glTF') bad(`${f} is not a GLB file`);
  }
  if (w.accent !== undefined) { // project panel accent [dark, light]: two #rrggbb colours, each at least 3:1 against the page colour of its mode (WCAG 1.4.11)
    if (!Array.isArray(w.accent) || w.accent.length !== 2 || !w.accent.every((c) => /^#[0-9a-f]{6}$/i.test(c))) bad('"accent" must be [dark, light], two colours such as "#c1865c"');
    else w.accent.forEach((c, k) => { const r = contrast(c, ACCENT_BG[k]); if (r < 3) bad(`accent ${['dark', 'light'][k]} ${c} has contrast ${r.toFixed(2)}:1 against the page (needs 3:1)`); });
  }
});
if (problems.length) fail(`content/works.js has ${problems.length} problem(s):\n  - ` + problems.join('\n  - '));
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

console.log('2/3  assembling dist/');
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
for (const f of FILES) { if (!existsSync(join(ROOT, f))) fail('missing ' + f); cpSync(join(ROOT, f), join(DIST, f)); }
for (const d of DIRS) { if (!existsSync(join(ROOT, d))) fail('missing folder ' + d); cpSync(join(ROOT, d), join(DIST, d), { recursive: true, filter: (src) => !skipped(rel(src)) }); }
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
if (html.split(MODULE_TAG_SOURCE).length !== 2) fail('index.html must contain exactly one ' + MODULE_TAG_SOURCE);
if (html.split(NOSCRIPT_MARKER).length !== 2) fail('index.html must contain exactly one ' + NOSCRIPT_MARKER);
const projectList = `<h2>Projects</h2>\n        <ul>\n${works.map((w) => `          <li><a href="work/${esc(w.slug)}/">${esc(w.title)}</a> (${esc(w.category)}, ${esc(w.year)})</li>`).join('\n')}\n        </ul>`;
writeFileSync(join(DIST, 'index.html'), html.replace(MODULE_TAG_SOURCE, MODULE_TAG_DIST).replace(NOSCRIPT_MARKER, () => projectList));

// one small page per project: its own title and preview image for chat apps; people are sent on to the project on the real site
let cards = 0;
for (const w of works) {
  const hasOg = existsSync(join(ROOT, 'og', w.slug + '.jpg'));
  if (!hasOg) console.warn('  warning: og/' + w.slug + '.jpg is missing, so ' + w.slug + ' shares without a preview image');
  const url = SITE_URL + 'work/' + w.slug + '/', title = w.title + ' \u2014 Ahmad Nahass';
  const page = `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1" />\n    <title>${esc(title)}</title>\n    <meta name="description" content="${esc(w.description)}" />\n    <link rel="canonical" href="${url}" />\n    <meta property="og:type" content="article" />\n    <meta property="og:site_name" content="Ahmad Nahass" />\n    <meta property="og:title" content="${esc(title)}" />\n    <meta property="og:description" content="${esc(w.description)}" />\n    <meta property="og:url" content="${url}" />\n${hasOg ? `    <meta property="og:image" content="${SITE_URL}og/${esc(w.slug)}.jpg" />\n    <meta property="og:image:width" content="1200" />\n    <meta property="og:image:height" content="630" />\n` : ''}    <meta name="twitter:card" content="${hasOg ? 'summary_large_image' : 'summary'}" />\n    <meta http-equiv="refresh" content="0; url=../../#work/${esc(w.slug)}" />\n    <script>location.replace('../../#work/${esc(w.slug)}');</script>\n  </head>\n  <body>\n    <main>\n      <h1>${esc(w.title)}</h1>\n      <p>${esc(w.category)}, ${esc(w.year)}</p>\n      <p>${esc(w.description)}</p>\n      <p>${esc(w.details)}</p>\n      <p>Tools: ${esc((w.tools || []).join(', '))}</p>\n      <p><a href="../../#work/${esc(w.slug)}">View the project</a> | <a href="../../">Ahmad Nahass, 3D artist</a></p>\n    </main>\n  </body>\n</html>\n`;
  mkdirSync(join(DIST, 'work', w.slug), { recursive: true });
  writeFileSync(join(DIST, 'work', w.slug, 'index.html'), page);
  cards++;
}
cpSync(MODULES, DIST, { recursive: true });

console.log('3/3  checking that the published copy is identical to the source');
let checked = 0, bytes = 0;
const same = (a, b) => readFileSync(a).equals(readFileSync(b));
for (const f of FILES) { if (!same(join(ROOT, f), join(DIST, f))) fail(f + ' differs from its source'); checked++; bytes += statSync(join(DIST, f)).size; }
for (const d of DIRS) for (const p of walk(join(ROOT, d))) {
  if (skipped(rel(p))) { if (existsSync(join(DIST, rel(p)))) fail(rel(p) + ' must not be published'); continue; }
  const q = join(DIST, relative(ROOT, p));
  if (!existsSync(q) || !same(p, q)) fail(relative(ROOT, p) + ' differs from its source');
  checked++; bytes += statSync(q).size;
}
if (readFileSync(join(DIST, 'index.html'), 'utf8').replace(MODULE_TAG_DIST, MODULE_TAG_SOURCE).replace(projectList, () => NOSCRIPT_MARKER) !== html) fail('index.html differs by more than the module tag and the project list');
console.log(`\nOK  ${checked} files identical to source (${(bytes / 1e6).toFixed(1)} MB) + index.html (only changes: the module tag and the no-JS project list) + ${cards} share-card pages + the modern layer (${walk(MODULES).length} files, ${(walk(MODULES).reduce((n, f) => n + statSync(f).size, 0) / 1e3).toFixed(0)} KB)`);
console.log('    published folder: dist/');
