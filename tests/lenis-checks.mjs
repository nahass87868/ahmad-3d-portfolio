// Scroll and touch regression gate (Phase 8, stage L0): compares a CONTROL build and a CANDIDATE build of dist/ and exits 1 on a regression.
// Run: node tests/lenis-checks.mjs [--control <dist dir>] [--candidate <dist dir>]   (both default to ./dist; browser: PW_CHROMIUM or the installed Chrome, as in smoke.mjs)
// Make a control dist: clone the previous commit into a second folder, npm ci, npm run build. Software GL: numbers are relative (control vs candidate), never real-device results.
// Checks 8 to 10 (L3) load the CANDIDATE with ?lenis=touch and ?lenis=off. The control ignores those params, so they are judged against the control's DEFAULT cells (checks 1 to 7).
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';

const dirArg = (flag) => { const i = process.argv.indexOf(flag); return resolve((i > 0 && process.argv[i + 1]) || 'dist'); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml' };
const serve = (dist) => http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = join(dist, p);
  if (!f.startsWith(dist) || !existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
}).listen(0);

const { chromium } = await import(process.env.PW_MODULE || 'playwright-core');
const browser = await chromium.launch({
  executablePath: process.env.PW_CHROMIUM || undefined,
  channel: process.env.PW_CHROMIUM ? undefined : 'chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], // software WebGL so CI has no GPU
});
const PROFILES = { desktop: { viewport: { width: 1440, height: 900 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// One fresh context + page: goto, wait for body.go, fixed 7 s settle (fixed waits like smoke.mjs, no polling).
async function open(base, profile, { reduced, reqs } = {}) {
  const ctx = await browser.newContext({ ...PROFILES[profile], colorScheme: 'dark', reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  if (reqs) page.on('request', (q) => reqs.push(q.url()));
  await page.addInitScript(() => {
    // test-only: a fixed strong device, so the QUALITY presets are the same in every run
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
    // test-only: count every requestAnimationFrame request (a counter, nothing else)
    window.__raf = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => { window.__raf++; return raf(cb); };
  });
  await page.goto(base);
  await page.waitForFunction(() => document.body.classList.contains('go'), null, { timeout: 30000 });
  await wait(7000);
  return { ctx, page, cdp: await ctx.newCDPSession(page) };
}
const openPanel = async (page, slug) => {
  await page.evaluate((s) => { location.hash = '#work/' + s; }, slug);
  await page.waitForFunction(() => document.documentElement.classList.contains('panel-open'), null, { timeout: 15000 });
};

// Finger down at a, optional hold, ~16 ms moves to b, finger up. `mid` runs while the finger is still down, at half way.
async function swipe({ page, cdp }, [x0, y0], [x1, y1], { hold = 0, steps = 20, mid } = {}) {
  const send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await send('touchStart', x0, y0);
  if (hold) await wait(hold);
  let m;
  for (let i = 1; i <= steps; i++) {
    await send('touchMove', x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps);
    await wait(16);
    if (i === steps / 2 && mid) m = await mid();
  }
  await send('touchEnd');
  return m;
}

// Checks 1 and 2 on a settled page: 4 s wait, then two consecutive 4 s rAF windows (mean rAF/s), then GSAP ticker frames advanced in 1 s.
async function idle(page) {
  await wait(4000);
  const rate = async () => { const a = await page.evaluate(() => window.__raf); await wait(4000); return ((await page.evaluate(() => window.__raf)) - a) / 4; };
  const raf = ((await rate()) + (await rate())) / 2;
  const f0 = await page.evaluate(() => window.gsap.ticker.frame); await wait(1000);
  return { raf, ticker: (await page.evaluate(() => window.gsap.ticker.frame)) - f0 };
}
const hasLenis = (page) => page.evaluate(() => typeof window.lenis !== 'undefined'); // 1.3.27 sets window.lenis in its constructor (a small marker object)

async function measure(dist) {
  const srv = serve(dist); const base = `http://localhost:${srv.address().port}/`; const r = {};

  const reqs = [];
  let s = await open(base, 'desktop', { reqs }); // desktop home: idle, Lenis, wheel glide
  r.idleDH = await idle(s.page); r.lenisDesktop = await hasLenis(s.page); r.chunkDefault = reqs.some((u) => /lenis/.test(new URL(u).pathname));
  await s.page.mouse.move(700, 450);
  await s.page.evaluate(() => { // time to 90 % and 99 % of the 600 px wheel, sampled per frame from the wheel event; ends 3 s after it
    window.__glide = new Promise((done) => addEventListener('wheel', (e) => {
      const t0 = performance.now(), g = { t90: null, t99: null, prevented: null };
      setTimeout(() => { g.prevented = e.defaultPrevented; }, 0); // read after every listener ran: Lenis calls preventDefault, a native wheel scroll does not
      const f = () => { const y = scrollY, t = performance.now() - t0; if (g.t90 === null && y >= 540) g.t90 = t; if (g.t99 === null && y >= 594) g.t99 = t; if (t > 3000) done({ ...g, end: y }); else requestAnimationFrame(f); };
      requestAnimationFrame(f);
    }, { once: true, capture: true, passive: true }));
  });
  await s.page.mouse.wheel(0, 600);
  r.glide = await s.page.evaluate(() => window.__glide);
  await s.ctx.close();

  s = await open(base, 'desktop'); await openPanel(s.page, 'realistic-ice'); r.idleDP = await idle(s.page); await s.ctx.close();
  s = await open(base, 'desktop', { reduced: true }); r.lenisReduced = await hasLenis(s.page); await s.ctx.close();

  s = await open(base, 'phone'); // phone home: idle, Lenis, hero hold-drag, plain swipe
  r.idlePH = await idle(s.page); r.lenisPhone = await hasLenis(s.page);
  await swipe(s, [195, 500], [195, 200], { hold: 650 }); await wait(800);
  r.holdY = await s.page.evaluate(() => scrollY);
  await swipe(s, [195, 600], [195, 200]); await wait(1000);
  r.swipeY = await s.page.evaluate(() => scrollY);
  await s.ctx.close();

  s = await open(base, 'phone'); await openPanel(s.page, 'realistic-ice'); r.idlePP = await idle(s.page); // phone panel: idle, then swipe-down close
  await swipe(s, [195, 200], [195, 650]); await wait(1800);
  r.closed = await s.page.evaluate(() => location.hash === '' && !document.documentElement.classList.contains('panel-open'));
  await s.ctx.close();

  s = await open(base, 'phone'); await openPanel(s.page, 'date-cookies-animation'); // phone turntable
  await s.page.waitForSelector('.x-turn canvas', { timeout: 20000 });
  const place = () => s.page.evaluate(() => { const p = document.getElementById('panel'), c = document.querySelector('.x-turn canvas'); p.scrollTop += c.getBoundingClientRect().top - 200; const b = c.getBoundingClientRect(); return { top: p.scrollTop, x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  const drag = () => s.page.evaluate(() => document.querySelector('.x-turn canvas').classList.contains('drag'));
  let c = await place(); await wait(500); c = await place();
  r.dragMid = await swipe(s, [c.x + 100, c.y], [c.x - 100, c.y + 36], { mid: drag });
  r.panelMove = Math.abs((await s.page.evaluate(() => document.getElementById('panel').scrollTop)) - c.top);
  await wait(1000); c = await place();
  r.vertMid = await swipe(s, [c.x, c.y], [c.x, c.y - 260], { mid: drag });
  await s.ctx.close();

  srv.close(); return r;
}

// L3: the candidate with ?lenis=touch (phone profile) and ?lenis=off (desktop). One fresh context per cell, as above.
async function measureQuery(dist) {
  const srv = serve(dist); const base = `http://localhost:${srv.address().port}/`; const r = {};
  const ticker = async (page) => { const f0 = await page.evaluate(() => window.gsap.ticker.frame); await wait(1000); return (await page.evaluate(() => window.gsap.ticker.frame)) - f0; };

  let s = await open(base + '?lenis=touch', 'phone'); // phone home: Lenis on touch, idle, hero hold-drag, plain swipe, ticker asleep afterwards
  r.touchLenis = await hasLenis(s.page); r.touchSync = await s.page.evaluate(() => !!(window.lenis && window.lenis.touch));
  r.touchIdlePH = await idle(s.page);
  await swipe(s, [195, 500], [195, 200], { hold: 650 }); await wait(800);
  r.touchHoldY = await s.page.evaluate(() => scrollY);
  await swipe(s, [195, 600], [195, 200]); await wait(1000);
  r.touchSwipeY = await s.page.evaluate(() => scrollY);
  await wait(8000); r.touchAfter = await ticker(s.page);
  await s.ctx.close();

  s = await open(base + '?lenis=touch', 'phone'); await openPanel(s.page, 'realistic-ice'); r.touchIdlePP = await idle(s.page); // phone panel: idle, swipe-down close
  await swipe(s, [195, 200], [195, 650]); await wait(1800);
  r.touchClosed = await s.page.evaluate(() => location.hash === '' && !document.documentElement.classList.contains('panel-open'));
  await s.ctx.close();

  s = await open(base + '?lenis=touch', 'phone', { reduced: true }); r.touchReduced = await hasLenis(s.page); await s.ctx.close(); // reduced motion wins over ?lenis=touch ...
  s = await open(base + '?lenis=touch&motion=full', 'phone', { reduced: true }); r.touchReducedFull = await hasLenis(s.page); await s.ctx.close(); // ... unless ?motion=full

  const reqs = [];
  s = await open(base + '?lenis=off', 'desktop', { reqs }); // desktop: Lenis never imported, the wheel scrolls natively
  r.offLenis = await hasLenis(s.page); r.offChunk = reqs.some((u) => /lenis/.test(new URL(u).pathname)); // the path only: the page URL itself contains ?lenis=off
  await s.page.mouse.move(700, 450);
  await s.page.evaluate(() => { window.__nat = new Promise((done) => addEventListener('wheel', (e) => setTimeout(() => done(e.defaultPrevented), 0), { once: true, capture: true, passive: true })); });
  await s.page.mouse.wheel(0, 600);
  r.offPrevented = await s.page.evaluate(() => window.__nat); await wait(3000); r.offEnd = await s.page.evaluate(() => scrollY);
  await s.ctx.close();

  srv.close(); return r;
}

const control = await measure(dirArg('--control')); const candidate = await measure(dirArg('--candidate')); const q = await measureQuery(dirArg('--candidate'));
await browser.close();

const f1 = (n) => (typeof n === 'number' ? String(Math.round(n * 10) / 10) : String(n));
const rows = []; // [check, control, candidate, ok, info]: an info row is printed but never fails
const row = (name, c, k, ok, info = false) => rows.push([name, f1(c), f1(k), ok, info]);
for (const [cell, key] of [['desktop home', 'DH'], ['desktop panel', 'DP'], ['phone home', 'PH'], ['phone panel', 'PP']]) {
  const info = key === 'DH'; // shortcut: desktop home is render-bound (about 11 frames/s in software GL) and swings 38 to 50 rAF/s between identical builds, so it is shown, not judged
  row(`1 idle rAF/s, ${cell}`, control['idle' + key].raf, candidate['idle' + key].raf, candidate['idle' + key].raf <= control['idle' + key].raf * 1.05 + 2, info);
  row(`2 GSAP ticker frames/s, ${cell}`, control['idle' + key].ticker, candidate['idle' + key].ticker, candidate['idle' + key].ticker <= control['idle' + key].ticker + 2, info);
}
for (const [cell, key, want] of [['desktop', 'lenisDesktop', true], ['phone', 'lenisPhone', false], ['reduced motion', 'lenisReduced', false]]) {
  row(`3 window.lenis present, ${cell}`, control[key], candidate[key], candidate[key] === control[key] && control[key] === want); // the control must also show the expected value
}
row('4 hero hold-drag: scrollY (must be 0)', control.holdY, candidate.holdY, candidate.holdY === 0);
row('4 plain swipe: scrollY (must be > 100)', control.swipeY, candidate.swipeY, candidate.swipeY > 100);
row('5 turntable horizontal drag: "drag" class mid-gesture', control.dragMid, candidate.dragMid, candidate.dragMid === true);
row('5 turntable horizontal drag: panel scrollTop change (< 5)', control.panelMove, candidate.panelMove, candidate.panelMove < 5);
row('5 turntable vertical swipe: "drag" class mid-gesture', control.vertMid, candidate.vertMid, candidate.vertMid === false);
row('6 panel swipe-down closes (hash empty, panel-open off, 1.8 s)', control.closed, candidate.closed, candidate.closed === true);
row('7 wheel 600: end scrollY (within 2 px of control)', control.glide.end, candidate.glide.end, Math.abs(candidate.glide.end - control.glide.end) <= 2 && control.glide.end > 500);
row('7 wheel 600: Lenis took the wheel event (defaultPrevented)', control.glide.prevented, candidate.glide.prevented, candidate.glide.prevented === true && control.glide.prevented === true);
for (const k of ['t90', 't99']) row(`7 wheel 600: ms to ${k.slice(1)} % (info; FAIL if control + 500)`, control.glide[k], candidate.glide[k], candidate.glide[k] !== null && candidate.glide[k] <= control.glide[k] + 500);

const idleOk = (c, k) => k.raf <= c.raf * 1.05 + 2; // same rules as checks 1 and 2, against the control's DEFAULT cell
row('8 ?lenis=touch phone: window.lenis present', control.lenisPhone, q.touchLenis, q.touchLenis === true);
row('8 ?lenis=touch phone: syncTouch marker (window.lenis.touch)', '-', q.touchSync, q.touchSync === true);
row('8 ?lenis=touch phone: hero hold-drag scrollY (must be 0)', control.holdY, q.touchHoldY, q.touchHoldY === 0);
row('8 ?lenis=touch phone: plain swipe scrollY (must be > 100)', control.swipeY, q.touchSwipeY, q.touchSwipeY > 100);
row('8 ?lenis=touch phone: idle rAF/s, home', control.idlePH.raf, q.touchIdlePH.raf, idleOk(control.idlePH, q.touchIdlePH));
row('8 ?lenis=touch phone: GSAP ticker frames/s, home', control.idlePH.ticker, q.touchIdlePH.ticker, q.touchIdlePH.ticker <= control.idlePH.ticker + 2);
row('8 ?lenis=touch phone: ticker frames/s, home, 8 s after the swipes', control.idlePH.ticker, q.touchAfter, q.touchAfter <= control.idlePH.ticker + 2);
row('8 ?lenis=touch phone: idle rAF/s, panel', control.idlePP.raf, q.touchIdlePP.raf, idleOk(control.idlePP, q.touchIdlePP));
row('8 ?lenis=touch phone: GSAP ticker frames/s, panel', control.idlePP.ticker, q.touchIdlePP.ticker, q.touchIdlePP.ticker <= control.idlePP.ticker + 2);
row('8 ?lenis=touch phone: panel swipe-down closes', control.closed, q.touchClosed, q.touchClosed === true);
row('9 ?lenis=touch + reduced motion: window.lenis absent', '-', q.touchReduced, q.touchReduced === false);
row('9 ?lenis=touch&motion=full + reduced motion: window.lenis present', '-', q.touchReducedFull, q.touchReducedFull === true);
row('10 ?lenis=off desktop: window.lenis absent', control.lenisDesktop, q.offLenis, q.offLenis === false && control.lenisDesktop === true);
row('10 ?lenis=off desktop: Lenis chunk requested', control.chunkDefault, q.offChunk, q.offChunk === false && control.chunkDefault === true);
row('10 ?lenis=off desktop: wheel event defaultPrevented (native = false)', control.glide.prevented, q.offPrevented, q.offPrevented === false && control.glide.prevented === true);
row('10 ?lenis=off desktop: wheel 600 end scrollY (info)', control.glide.end, q.offEnd, true, true);

const w = Math.max(...rows.map((x) => x[0].length));
console.log(`${'check'.padEnd(w)}  ${'control'.padStart(8)}  ${'candidate'.padStart(9)}  verdict`);
for (const [name, c, k, ok, info] of rows) console.log(`${name.padEnd(w)}  ${c.padStart(8)}  ${k.padStart(9)}  ${info ? (ok ? 'info' : 'info (over limit)') : ok ? 'PASS' : 'FAIL'}`);
const failed = rows.filter((x) => !x[3] && !x[4]).length;
console.log(failed ? `FAIL: ${failed} of ${rows.length} checks` : `PASS: ${rows.length} checks`);
process.exit(failed ? 1 : 0);
