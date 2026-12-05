// Scroll and touch regression gate (Phase 8, stage L0): compares a CONTROL build and a CANDIDATE build of dist/ and exits 1 on a regression.
// Run: node tests/lenis-checks.mjs [--control <dist dir>] [--candidate <dist dir>]   (both default to ./dist; browser: PW_CHROMIUM or the installed Chrome, as in smoke.mjs)
// Make a control dist: clone the previous commit into a second folder, npm ci, npm run build. Software GL: numbers are relative (control vs candidate), never real-device results.
// Checks 8 to 10 (L3) load the CANDIDATE with ?lenis=touch and ?lenis=off. A control from before L3 ignores those params, so they are judged against the control's DEFAULT cells (checks 1 to 7).
// Checks 11 to 15 (L4, the project panel) run on BOTH builds in the same way: 11 and 12 desktop with a deep link, 14 phone with ?lenis=touch, 15 desktop with ?lenis=off (candidate only).
// Check 16 (L5, the shared scroll speed and the consumer API on window.lenis) runs on the candidate only (a control from before L5 has none) and judges the idle cells against the control's DEFAULT cells; 17 (End, Home, an anchor link, PageDown, a key pressed mid-glide) runs on both builds.
// Checks 18 to 21 (L5 follow-ups): 18 a throwing consumer is dropped; 19 a wheel after GSAP's ticker slept moves the page (both builds; the control shows the old bug); 20 the speed under ?lenis=touch; 21 the phone menu sheet is not the panel (all candidate only except 19).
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
const PROFILES = { desktop: { viewport: { width: 1440, height: 900 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, phoneShort: { viewport: { width: 390, height: 300 }, isMobile: true, hasTouch: true } }; // phoneShort (L5 follow-up): short enough that the phone menu sheet (.x-sheet) overflows and scrolls
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// One fresh context + page: goto, wait for body.go, fixed 7 s settle (fixed waits like smoke.mjs, no polling).
async function open(base, profile, { reduced, reqs, count, fps } = {}) {
  const ctx = await browser.newContext({ ...PROFILES[profile], colorScheme: 'dark', reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  if (reqs) page.on('request', (q) => reqs.push(q.url()));
  await page.addInitScript(() => {
    // test-only: a fixed strong device, so the QUALITY presets are the same in every run
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
    // test-only: count every requestAnimationFrame request (a counter, nothing else)
    window.__raf = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => { window.__raf++; return raf(cb); };
  });
  if (fps) await page.addInitScript((hz) => { // test-only (L5): frames delivered on a fixed grid of 1000/hz ms, so the frame rate is simulated (the sandbox's own rate varies); cancel must clear the timer too
    const grid = 1000 / hz; window.requestAnimationFrame = (cb) => { window.__raf++; return setTimeout(() => cb(performance.now()), grid - (performance.now() % grid)); }; window.cancelAnimationFrame = (id) => clearTimeout(id);
  }, fps);
  if (count) await page.addInitScript(() => { // test-only (L4): net wheel listeners on #panel = live Lenis children there (each Lenis instance adds exactly one); the shipped code exposes no instance
    window.__pw = 0; const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
    EventTarget.prototype.addEventListener = function (t, f, o) { if (t === 'wheel' && this.id === 'panel') window.__pw++; return add.call(this, t, f, o); };
    EventTarget.prototype.removeEventListener = function (t, f, o) { if (t === 'wheel' && this.id === 'panel') window.__pw--; return rem.call(this, t, f, o); };
  });
  await page.goto(base);
  await page.waitForFunction(() => document.body.classList.contains('go'), null, { timeout: 30000 });
  await wait(7000);
  return { ctx, page, cdp: await ctx.newCDPSession(page) };
}
const closePanel = async (page) => {
  await page.evaluate(() => { location.hash = ''; });
  await page.waitForFunction(() => !document.documentElement.classList.contains('panel-open'), null, { timeout: 15000 });
};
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
const hasSpeed = (page) => page.evaluate(() => !!(window.lenis && window.lenis.speed && typeof window.lenis.add === 'function')); // L5: the speed object and the consumer API live on that marker

async function measure(dist) {
  const srv = serve(dist); const base = `http://localhost:${srv.address().port}/`; const r = {};

  const reqs = [];
  let s = await open(base, 'desktop', { reqs }); // desktop home: idle, Lenis, wheel glide
  r.idleDH = await idle(s.page); r.lenisDesktop = await hasLenis(s.page); r.speedDesktop = await hasSpeed(s.page); r.chunkDefault = reqs.some((u) => /lenis/.test(new URL(u).pathname));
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
  s = await open(base, 'desktop', { reduced: true }); r.lenisReduced = await hasLenis(s.page); r.speedReduced = await hasSpeed(s.page); await s.ctx.close();

  s = await open(base, 'phone'); // phone home: idle, Lenis, hero hold-drag, plain swipe
  r.idlePH = await idle(s.page); r.lenisPhone = await hasLenis(s.page); r.speedPhone = await hasSpeed(s.page);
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
  r.touchLenis = await hasLenis(s.page); r.touchSpeed = await hasSpeed(s.page); r.touchSync = await s.page.evaluate(() => !!(window.lenis && window.lenis.touch));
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
  r.offLenis = await hasLenis(s.page); r.offSpeed = await hasSpeed(s.page); r.offChunk = reqs.some((u) => /lenis/.test(new URL(u).pathname)); // the path only: the page URL itself contains ?lenis=off
  await s.page.mouse.move(700, 450);
  await s.page.evaluate(() => { window.__nat = new Promise((done) => addEventListener('wheel', (e) => setTimeout(() => done(e.defaultPrevented), 0), { once: true, capture: true, passive: true })); });
  await s.page.mouse.wheel(0, 600);
  r.offPrevented = await s.page.evaluate(() => window.__nat); await wait(3000); r.offEnd = await s.page.evaluate(() => scrollY);
  await s.ctx.close();

  srv.close(); return r;
}


// L4 checks 11 and 12: the project panel on desktop, opened by a deep link on load. The control scrolls it natively, the candidate through a Lenis child.
async function measurePanel(dist) {
  const srv = serve(dist); const base = `http://localhost:${srv.address().port}/`; const r = {};
  const { ctx, page } = await open(base + '#work/realistic-ice', 'desktop', { count: true });
  const top = () => page.evaluate(() => document.getElementById('panel').scrollTop);
  r.deepLink = await page.evaluate(() => document.documentElement.classList.contains('panel-open') && location.hash === '#work/realistic-ice'); await wait(1500);
  const b0 = await page.evaluate(() => ({ pw: window.__pw, tl: window.gsap.ticker._listeners.length }));
  await page.evaluate(() => { window.__cm = 0; new MutationObserver((l) => { window.__cm += l.length; }).observe(document.getElementById('panel'), { attributes: true, attributeFilter: ['class'] }); });
  await page.mouse.move(700, 450);
  await page.evaluate(() => { // one 400 px wheel: scrollTop sampled per frame for 2.5 s; defaultPrevented read after every listener ran
    window.__g = new Promise((done) => addEventListener('wheel', (e) => { const t0 = performance.now(), v = new Set(); let prevented = null; setTimeout(() => { prevented = e.defaultPrevented; }, 0);
      const f = () => { const p = document.getElementById('panel'); v.add(p.scrollTop); if (performance.now() - t0 > 2500) done({ prevented, end: p.scrollTop, distinct: v.size }); else requestAnimationFrame(f); }; requestAnimationFrame(f); }, { once: true, capture: true, passive: true }));
  });
  await page.mouse.wheel(0, 400); r.glide = await page.evaluate(() => window.__g);
  for (let i = 0; i < 2; i++) { await page.mouse.wheel(0, 400); await wait(1500); }
  r.end3 = await top();
  Object.assign(r, await page.evaluate(() => ({ y: scrollY, cm: window.__cm, prog: parseFloat(document.querySelector('.x-progress i').style.transform.slice(7)), bd: document.querySelector('.bd-stage [aria-valuenow], .bd-stage[aria-valuenow], [role=slider][aria-valuenow]').getAttribute('aria-valuenow') })));
  await page.mouse.wheel(0, 20000); await wait(4500);
  r.bottom = await page.evaluate(() => { const p = document.getElementById('panel'); return { st: p.scrollTop, max: p.scrollHeight - p.clientHeight }; });
  await wait(1000); r.tlRest = (await page.evaluate(() => window.gsap.ticker._listeners.length)) - b0.tl; // listeners above the idle baseline: the on-demand tick must have left
  const slugs = ['realistic-ice', 'date-cookies-animation']; // 20 open + wheel + close cycles
  for (let i = 0; i < 20; i++) { await openPanel(page, slugs[i % 2]); await wait(250); await page.mouse.move(700, 450); await page.mouse.wheel(0, 300); await wait(300); await closePanel(page); await wait(200); }
  await wait(1500); r.cycles = (await page.evaluate(() => window.__pw)) - b0.pw;
  await openPanel(page, 'realistic-ice'); await wait(800); await page.mouse.wheel(0, 800); await wait(150); // close in the middle of a glide, reopen at once: scrollTop must be 0
  await closePanel(page); await openPanel(page, 'realistic-ice'); await wait(1200); r.reopen = await top();
  await ctx.close(); srv.close(); return r;
}

// L4 check 14: the panel on a phone with ?lenis=touch (the control is the L3 build, which honours the param and scrolls the panel natively).
async function measureTouch(dist) {
  const srv = serve(dist); const base = `http://localhost:${srv.address().port}/?lenis=touch`; const r = {};
  const track = (page) => page.evaluate(() => { window.__tm = []; addEventListener('touchmove', (e) => window.__tm.push(e), { capture: true, passive: true }); });
  const taken = (page) => page.evaluate(() => { const n = window.__tm.filter((e) => e.defaultPrevented).length; window.__tm = []; return n; }); // touchmoves Lenis took (it calls preventDefault)
  const st = (page) => page.evaluate(() => document.getElementById('panel').scrollTop);

  let s = await open(base, 'phone'); await openPanel(s.page, 'realistic-ice'); await wait(1500); await track(s.page);
  await swipe(s, [195, 700], [195, 300]); await wait(1800);
  r.swipe = await st(s.page); r.swipeY = await s.page.evaluate(() => scrollY); r.swipeTaken = await taken(s.page);
  await swipe(s, [195, 300], [195, 700]); await wait(1800); // swipe down in the middle of the panel: scrolls back, must not close it
  r.back = await st(s.page); r.stillOpen = await s.page.evaluate(() => document.documentElement.classList.contains('panel-open'));
  await s.ctx.close();

  s = await open(base, 'phone'); await openPanel(s.page, 'date-cookies-animation'); await s.page.waitForSelector('.x-turn canvas', { timeout: 20000 }); await track(s.page);
  const place = () => s.page.evaluate(() => { const p = document.getElementById('panel'), c = document.querySelector('.x-turn canvas'); p.scrollTop += c.getBoundingClientRect().top - 200; const b = c.getBoundingClientRect(); return { top: p.scrollTop, x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  const drag = () => s.page.evaluate(() => document.querySelector('.x-turn canvas').classList.contains('drag'));
  let c = await place(); await wait(500); c = await place(); await taken(s.page);
  r.turnH = { drag: await swipe(s, [c.x + 100, c.y], [c.x - 100, c.y + 36], { mid: drag }) }; await wait(300);
  r.turnH.move = Math.abs((await st(s.page)) - c.top); r.turnH.taken = await taken(s.page);
  await wait(1000); c = await place(); await taken(s.page);
  r.turnV = { drag: await swipe(s, [c.x, c.y], [c.x, c.y - 260], { mid: drag }) }; await wait(1500);
  r.turnV.taken = await taken(s.page); // the guard zone: a swipe that starts on the canvas is never Lenis's
  await s.ctx.close();

  s = await open(base, 'phone'); await openPanel(s.page, 'realistic-ice'); await wait(1500); await track(s.page);
  const bd = () => s.page.evaluate(() => { const e = document.querySelector('.bd-stage'), sl = document.querySelector('.bd-stage [aria-valuenow], .bd-stage[aria-valuenow], [role=slider][aria-valuenow]'), b = e.getBoundingClientRect(); return { v: sl.getAttribute('aria-valuenow'), x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  await s.page.evaluate(() => { const p = document.getElementById('panel'); p.scrollTop += document.querySelector('.bd-stage').getBoundingClientRect().top - 150; }); await wait(800);
  const b0 = await bd(), bt = await st(s.page); await taken(s.page);
  await swipe(s, [b0.x + 120, b0.y], [b0.x - 120, b0.y]); await wait(1500);
  const b1 = await bd(); r.bdH = { change: `${b0.v}>${b1.v}`, move: Math.abs((await st(s.page)) - bt) };
  await swipe(s, [b1.x, b1.y + 100], [b1.x, b1.y - 150]); await wait(1500); r.bdV = Math.abs((await st(s.page)) - bt);
  await s.ctx.close();

  s = await open(base, 'phone'); // filter chips, a horizontal scroller on phones: informational
  const rc = await s.page.evaluate(() => { const e = document.querySelector('.chips'); e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  await wait(800); const rc2 = await s.page.evaluate(() => { const b = document.querySelector('.chips').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  await swipe(s, [rc2.x + 100, rc2.y], [rc2.x - 100, rc2.y + 4]); await wait(1200); r.chips = await s.page.evaluate(() => document.querySelector('.chips').scrollLeft);
  await s.ctx.close();
  srv.close(); return r;
}

// L4 check 15: ?lenis=off on desktop, panel deep-linked: the panel scrolls natively again (candidate only).
async function measureOff(dist) {
  const srv = serve(dist); const base = `http://localhost:${srv.address().port}/`; const r = {};
  const { ctx, page } = await open(base + '?lenis=off#work/realistic-ice', 'desktop');
  await page.mouse.move(700, 450);
  await page.evaluate(() => { window.__nat = new Promise((done) => addEventListener('wheel', (e) => setTimeout(() => done(e.defaultPrevented), 0), { once: true, capture: true, passive: true })); });
  await page.mouse.wheel(0, 400); r.prevented = await page.evaluate(() => window.__nat); await wait(1000);
  r.st = await page.evaluate(() => document.getElementById('panel').scrollTop); r.lenis = await hasLenis(page);
  await ctx.close(); srv.close(); return r;
}


// L5 check 16: the shared scroll speed and the consumer API (candidate only). A recorder consumer stores [frame mid time, panel speed, page speed, dt] and settles when both speeds are 0.
// The glide starts at the first dt 0 frame after the wheel (a Lenis clock starts one frame after a wake), and each speed is placed at the middle of its frame: with that anchor 30 and 60 fps agree
// with the closed form 7.2 * D * exp(-7.2 * t) (lerp .12 * 60) within about 1 %; anchored on the wheel event itself they differ by up to 14 %, which is the frame phase, not the speed.
const recorder = (page) => page.evaluate(() => {
  const s = (window.__sp = []); let armed = false; window.__t0 = 0; window.__n = 0;
  window.lenis.add((sp, dt) => { const now = performance.now(); if (armed && dt === 0) { window.__t0 = now; armed = false; } window.__n++; s.push([now - dt / 2, sp.panel, sp.page, dt]); return sp.panel === 0 && sp.page === 0; });
  addEventListener('wheel', () => { armed = true; }, { capture: true, passive: true });
});
const summary = (page, from, lags) => page.evaluate(([a, lags]) => { // from sample index a to the end: the distance covered (sum of speed * dt), extremes, the speed at each lag after the glide start
  const s = window.__sp; let pd = 0, gd = 0, pMax = -Infinity, pMin = Infinity, pageAbs = 0, panelAbs = 0;
  for (let i = a; i < s.length; i++) { pd += (s[i][1] * s[i][3]) / 1000; gd += (s[i][2] * s[i][3]) / 1000; pMax = Math.max(pMax, s[i][1]); pMin = Math.min(pMin, s[i][1]); pageAbs = Math.max(pageAbs, Math.abs(s[i][2])); panelAbs = Math.max(panelAbs, Math.abs(s[i][1])); }
  const at = (lag, k) => { const T = window.__t0 + lag; for (let i = Math.max(a, 1); i < s.length; i++) if (s[i][0] >= T) { const p = s[i - 1], q = s[i], f = (T - p[0]) / (q[0] - p[0]); return p[k] + (q[k] - p[k]) * f; } return null; };
  const sp = window.lenis.speed;
  return { n: s.length, pd, gd, pMax, pMin, pageAbs, panelAbs, lags: lags.map((l) => at(l, 1)), restZero: Object.is(sp.page, 0) && Object.is(sp.panel, 0), scrollY: scrollY, top: document.getElementById('panel') ? document.getElementById('panel').scrollTop : null };
}, [from, lags]);
const tlen = (page) => page.evaluate(() => window.gsap.ticker._listeners.length);
const LAGS = [100, 200, 300, 400];

async function measureSpeed(dist) {
  const srv = serve(dist); const base = `http://localhost:${srv.address().port}/`; const r = { fps: {} };
  for (const fps of [60, 30]) { // the panel glide at two simulated frame rates: 400 down, then 250 up
    const { ctx, page } = await open(base + '#work/realistic-ice', 'desktop', { fps }); await wait(1000);
    const tl0 = await tlen(page); await recorder(page); await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 400); await wait(3000);
    const up = await summary(page, 0, LAGS); const mark = up.n; const top1 = up.top; const tl1 = (await tlen(page)) - tl0;
    await page.mouse.wheel(0, -250); await wait(3000);
    const down = await summary(page, mark, LAGS);
    r.fps[fps] = { up, down, top1, tl1, tl2: (await tlen(page)) - tl0 };
    await ctx.close();
  }
  let s = await open(base, 'desktop'); // the page glide (desktop home is render-bound here: the speed is time-based, so the frame rate does not matter)
  await s.page.mouse.move(700, 450); const tl0 = await tlen(s.page); await recorder(s.page);
  // A page wheel is now and then swallowed on BOTH builds (Lenis calls preventDefault, the page does not move; seen about 1 in 6 in a 6-cycle loop on the L4 control too, cause not found, unrelated to L5):
  // one test-only retry per gesture so that it cannot fail a speed check; the number of retries is an info row.
  r.retries = 0; const pageWheel = async (dy) => { const y0 = await s.page.evaluate(() => scrollY); await s.page.mouse.wheel(0, dy); await wait(4500); if ((await s.page.evaluate(() => scrollY)) === y0) { r.retries++; await s.page.mouse.wheel(0, dy); await wait(4500); } };
  await pageWheel(600); r.pageUp = await summary(s.page, 0, LAGS); const mark = r.pageUp.n;
  await pageWheel(-300); r.pageDown = await summary(s.page, mark, LAGS); r.pageTl = (await tlen(s.page)) - tl0; await s.ctx.close();

  s = await open(base + '#work/realistic-ice', 'desktop'); await wait(1000); // consumers: settled, removed, many add/remove cycles, never settled
  const { page } = s; const tl = await tlen(page); await page.mouse.move(700, 450);
  await page.evaluate(() => { window.__d = 0; window.__rmD = window.lenis.add(() => { window.__d++; return true; }); }); await wait(500);
  r.addSettled = (await tlen(page)) - tl; // a settled consumer wakes the clock once and lets it sleep again
  await page.mouse.wheel(0, 300); await wait(2500); r.dSteps = await page.evaluate(() => window.__d);
  await page.evaluate(() => { window.__rmD(); window.__d0 = window.__d; }); await page.mouse.wheel(0, -300); await wait(2500);
  r.dAfterRemove = await page.evaluate(() => window.__d - window.__d0);
  await page.evaluate(() => { for (let i = 0; i < 1000; i++) window.lenis.add(() => true)(); }); await wait(1000); r.cyclesTl = (await tlen(page)) - tl;
  r.idle = await idle(page); // after all of the above: the control's panel idle is the reference
  await page.evaluate(() => { window.__st = 0; window.__stuck = true; window.__rmS = window.lenis.add(() => { window.__st++; return !window.__stuck; }); }); await wait(600);
  r.stuckAdd = (await tlen(page)) - tl; await wait(3000); r.stuckLater = (await tlen(page)) - tl; // no scroll at all: the clock stays awake
  const f0 = await page.evaluate(() => window.gsap.ticker.frame); await wait(1000); r.stuckFrames = (await page.evaluate(() => window.gsap.ticker.frame)) - f0;
  await page.evaluate(() => { window.__stuck = false; }); await wait(1200); r.settledTl = (await tlen(page)) - tl; // it reports settled: the clock sleeps
  const n0 = await page.evaluate(() => window.__st); await wait(1000); r.settledSteps = (await page.evaluate(() => window.__st)) - n0;
  await page.evaluate(() => window.__rmS()); await s.ctx.close();
  srv.close(); return r;
}

// L5 check 17 (both builds): End, Home, an anchor link, PageDown and a key pressed in the middle of a glide land where the control lands.
async function measureKeys(dist) {
  const srv = serve(dist); const base = `http://localhost:${srv.address().port}/`; const r = {};
  const { ctx, page } = await open(base, 'desktop'); const y = () => page.evaluate(() => scrollY);
  await page.mouse.move(700, 450); await page.mouse.wheel(0, 600); await wait(150); await page.keyboard.press('End'); await wait(3500); r.end = await y(); // End in the middle of a glide
  await page.keyboard.press('Home'); await wait(3500); r.home = await y();
  await page.click('.nav a[href="#about"]'); await wait(3500); r.anchor = await y();
  await page.keyboard.press('Home'); await wait(3000); await page.keyboard.press('PageDown'); await wait(3000); r.pageDown = await y();
  await page.mouse.wheel(0, 500); await wait(150); await page.keyboard.press('Home'); await wait(3500); r.homeMid = await y();
  await ctx.close(); srv.close(); return r;
}

// L5 follow-ups, check 18 (candidate only: a throwing consumer is dropped) and check 19 (both builds: a wheel after GSAP's own ticker went to sleep moves the page).
// GSAP puts its ticker to sleep at a 120-frame checkpoint when only its root listener is left; gsap.ticker.sleep() is that state on demand. Before the fix the wake inside the wheel hook ran tick at once
// (dt 0, nothing scrolling yet), tick put the clock to sleep, and the glide Lenis started a moment later was never advanced: the wheel was prevented and nothing moved (the "swallowed wheel").
async function measureFix(dist) {
  const srv = serve(dist); const base = `http://localhost:${srv.address().port}/`; const r = {};
  let s = await open(base, 'desktop'); const y = () => s.page.evaluate(() => scrollY); await s.page.mouse.move(700, 450); const tl0 = await tlen(s.page);
  const asleep = async (dy) => { await s.page.evaluate(() => window.gsap.ticker.sleep()); const y0 = await y(); await s.page.mouse.wheel(0, dy); await wait(4500); return (await y()) - y0; };
  r.asleepDown = await asleep(600); r.asleepUp = await asleep(-300); await wait(1000); r.asleepTl = (await tlen(s.page)) - tl0; await s.ctx.close();
  s = await open(base + '#work/realistic-ice', 'desktop'); await wait(1000); await s.page.mouse.move(700, 450); const st = () => s.page.evaluate(() => document.getElementById('panel').scrollTop);
  await s.page.evaluate(() => window.gsap.ticker.sleep()); await s.page.mouse.wheel(0, 400); await wait(3000); r.asleepPanel = await st();
  const hasHandle = await s.page.evaluate(() => !!(window.lenis && window.lenis.add)); await s.ctx.close(); // the control has no add: check 18 is candidate only
  if (hasHandle) {
    s = await open(base + '#work/realistic-ice', 'desktop'); await wait(1000); const page = s.page; await page.mouse.move(700, 450); const tl = await tlen(page);
    r.thConsole = 0; r.thPageErr = 0; page.on('console', (m) => { if (m.type() === 'error' && m.text().includes('consumer threw')) r.thConsole++; }); page.on('pageerror', () => { r.thPageErr++; });
    await page.evaluate(() => { window.__th = 0; window.__ok = 0; window.lenis.add(() => { window.__th++; throw new Error('boom'); }); window.lenis.add((sp) => { window.__ok++; return sp.page === 0 && sp.panel === 0; }); });
    await page.mouse.move(700, 450); await page.mouse.wheel(0, 400); await wait(3000);
    r.thThrows = await page.evaluate(() => window.__th); r.thOk = await page.evaluate(() => window.__ok); r.thTop = await st();
    r.thTl = (await tlen(page)) - tl; r.thRest = await page.evaluate(() => Object.is(window.lenis.speed.page, 0) && Object.is(window.lenis.speed.panel, 0)); await s.ctx.close();
  }
  srv.close(); return r;
}

// L5 follow-ups, checks 20 and 21 (candidate only): the speed under ?lenis=touch (a phone), and the phone menu sheet (.x-sheet), which Lenis adopts like the panel but which is not the panel.
async function measureTouchSpeed(dist) {
  const srv = serve(dist); const base = `http://localhost:${srv.address().port}/?lenis=touch`; const r = {};
  let s = await open(base, 'phone'); const tl0 = await tlen(s.page); await recorder(s.page);
  await swipe(s, [195, 600], [195, 200]); await wait(3000);
  r.page = await summary(s.page, 0, []); r.pageTl = (await tlen(s.page)) - tl0; await s.ctx.close();
  s = await open(base, 'phone'); await openPanel(s.page, 'realistic-ice'); await wait(1500); const st = () => s.page.evaluate(() => document.getElementById('panel').scrollTop);
  const tl1 = await tlen(s.page); await recorder(s.page);
  await swipe(s, [195, 700], [195, 300]); await wait(3000); const top1 = await st(); r.panelUp = await summary(s.page, 0, []); r.panelUp.top1 = top1; const mark = r.panelUp.n;
  await swipe(s, [195, 300], [195, 500]); await wait(3000); r.panelDown = await summary(s.page, mark, []); r.panelDown.top2 = await st(); r.panelTl = (await tlen(s.page)) - tl1; await s.ctx.close();
  s = await open(base, 'phoneShort'); const sheet = () => s.page.evaluate(() => { const e = document.getElementById('xSheet'); return { top: e.scrollTop, over: e.scrollHeight - e.clientHeight }; });
  await s.page.tap('#xMenu'); await wait(1200); r.sheet0 = await sheet(); await recorder(s.page);
  await s.page.evaluate(() => { window.__tm = []; addEventListener('touchmove', (e) => window.__tm.push(e), { capture: true, passive: true }); });
  await swipe(s, [195, 280], [195, 100]); await wait(2500);
  r.sheet1 = await sheet(); r.sheetTaken = await s.page.evaluate(() => window.__tm.filter((e) => e.defaultPrevented).length); r.sheetSpeed = await summary(s.page, 0, []); await s.ctx.close();
  srv.close(); return r;
}

const ctl = dirArg('--control'), cand = dirArg('--candidate');
const control = await measure(ctl); const candidate = await measure(cand); const q = await measureQuery(cand);
const pC = await measurePanel(ctl); const pK = await measurePanel(cand); const tC = await measureTouch(ctl); const tK = await measureTouch(cand); const o = await measureOff(cand);
const v = await measureSpeed(cand); const kC = await measureKeys(ctl); const kK = await measureKeys(cand);
const fC = await measureFix(ctl); const fK = await measureFix(cand); const ts = await measureTouchSpeed(cand);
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

// L4: the project panel. 11 and 12 desktop (control native, candidate Lenis child), 14 phone with ?lenis=touch, 15 ?lenis=off.
const near = (a, b, d) => Math.abs(a - b) <= d;
row('11 deep link #work/<slug> opens the panel on load', pC.deepLink, pK.deepLink, pK.deepLink === true && pC.deepLink === true);
row('11 panel wheel 400: Lenis took the event (defaultPrevented)', pC.glide.prevented, pK.glide.prevented, pK.glide.prevented === true);
row('11 panel wheel 400: end scrollTop (within 2 px of control)', pC.glide.end, pK.glide.end, near(pK.glide.end, pC.glide.end, 2) && pC.glide.end > 300);
row('11 panel wheel 400: distinct scrollTop values in 2.5 s (eased >= 4; native 2)', pC.glide.distinct, pK.glide.distinct, pK.glide.distinct >= 4);
row('11 panel wheel x3: end scrollTop (within 2 px of control)', pC.end3, pK.end3, near(pK.end3, pC.end3, 2) && pC.end3 > 1000);
row('11 panel wheel x3: window.scrollY (the page behind must not move)', pC.y, pK.y, pK.y === 0 && pC.y === 0);
row('11 panel wheel x3: class mutations on #panel (must be 0)', pC.cm, pK.cm, pK.cm === 0);
row('11 progress bar after 3 wheels (within 0.01 of control)', pC.prog, pK.prog, near(pK.prog, pC.prog, 0.01) && pC.prog > 0.1);
row('11 Breakdown slider value after 3 wheels (equals control)', pC.bd, pK.bd, pK.bd === pC.bd);
row('11 panel wheel 20000: scrollTop reaches scrollHeight - clientHeight', pC.bottom.st, pK.bottom.st, near(pK.bottom.st, pK.bottom.max, 1) && near(pC.bottom.st, pC.bottom.max, 1));
row('11 GSAP ticker listeners 5.5 s after the last panel wheel, above idle (must be 0)', pC.tlRest, pK.tlRest, pK.tlRest === 0);
row('11 close in the middle of a glide + reopen: scrollTop (must be 0)', pC.reopen, pK.reopen, pK.reopen === 0); // the control (native scroll) is info only: a native wheel animation in flight can survive scrollTop = 0
row('12 20 open/close cycles with a wheel each: Lenis children left on #panel (at most 1; control: 0 before L4, 1 from L4)', pC.cycles, pK.cycles, pK.cycles <= 1 && pC.cycles <= 1);
row('14 ?lenis=touch panel swipe 400 up: scrollTop (> 300; control is native)', tC.swipe, tK.swipe, tK.swipe > 300);
row('14 ?lenis=touch panel swipe: touchmoves Lenis took (candidate > 0 and not below the control; control 0 before L4)', tC.swipeTaken, tK.swipeTaken, tK.swipeTaken > 0 && tK.swipeTaken >= tC.swipeTaken);
row('14 ?lenis=touch panel swipe: window.scrollY (must be 0)', tC.swipeY, tK.swipeY, tK.swipeY === 0);
row('14 ?lenis=touch swipe down mid-panel: back under 10, panel stays open', `${tC.back}/${tC.stillOpen}`, `${tK.back}/${tK.stillOpen}`, tK.back < 10 && tK.stillOpen === true);
row('14 ?lenis=touch turntable horizontal drag: "drag" class mid-gesture', tC.turnH.drag, tK.turnH.drag, tK.turnH.drag === true);
row('14 ?lenis=touch turntable horizontal drag: panel scrollTop change (< 5)', tC.turnH.move, tK.turnH.move, tK.turnH.move < 5);
row('14 ?lenis=touch turntable horizontal drag: touchmoves Lenis took (must be 0)', tC.turnH.taken, tK.turnH.taken, tK.turnH.taken === 0);
row('14 ?lenis=touch turntable vertical swipe from the canvas: "drag" mid-gesture (must be false)', tC.turnV.drag, tK.turnV.drag, tK.turnV.drag === false);
row('14 ?lenis=touch turntable vertical swipe from the canvas: touchmoves Lenis took (zone, must be 0)', tC.turnV.taken, tK.turnV.taken, tK.turnV.taken === 0);
row('14 ?lenis=touch Breakdown horizontal drag: slider change (equals control)', tC.bdH.change, tK.bdH.change, tK.bdH.change === tC.bdH.change && tC.bdH.change.split('>')[0] !== tC.bdH.change.split('>')[1]);
row('14 ?lenis=touch Breakdown horizontal drag: panel scrollTop change (< 5)', tC.bdH.move, tK.bdH.move, tK.bdH.move < 5);
row('14 ?lenis=touch Breakdown vertical swipe: panel scrolls (> 100)', tC.bdV, tK.bdV, tK.bdV > 100);
row('14 ?lenis=touch filter chips swipe: scrollLeft (info; the L3 control: Lenis took the swipe and the chips stayed at 0)', tC.chips, tK.chips, tK.chips > 100, true);
row('15 ?lenis=off desktop panel wheel 400: defaultPrevented (native = false)', '-', o.prevented, o.prevented === false);
row('15 ?lenis=off desktop panel wheel 400: scrollTop after 1 s (native 400)', '-', o.st, near(o.st, 400, 2) && o.lenis === false);

// L5: the speed object and the consumer API (candidate only; an L4 control has none, an L5 control has them).
const rel = (a, b) => (b === 0 ? (a === 0 ? 0 : Infinity) : Math.abs(a - b) / Math.abs(b));
row('16 window.lenis.speed and .add present, desktop default (control: info, an L4 control has none, an L5 control has them)', control.speedDesktop, candidate.speedDesktop, candidate.speedDesktop === true);
row('16 speed handle absent on a phone by default', control.speedPhone, candidate.speedPhone, candidate.speedPhone === false);
row('16 speed handle absent under reduced motion', control.speedReduced, candidate.speedReduced, candidate.speedReduced === false);
row('16 speed handle absent with ?lenis=off', '-', q.offSpeed, q.offSpeed === false);
row('16 speed handle present with ?lenis=touch on a phone', '-', q.touchSpeed, q.touchSpeed === true);
const v60 = v.fps[60], v30 = v.fps[30];
for (const [hz, e] of [[60, v60], [30, v30]]) {
  row(`16 panel wheel 400 at ${hz} fps: sum of speed * dt (equals the scrollTop change, within 1 px)`, e.top1, e.up.pd, near(e.up.pd, e.top1, 1) && e.top1 > 300);
  row(`16 panel wheel 400 at ${hz} fps: speed never negative (sign)`, '-', e.up.pMin, e.up.pMin >= 0 && e.up.pMax > 1000);
  row(`16 panel wheel up 250 at ${hz} fps: sum of speed * dt (-250, within 1 px) and speed never positive`, '-', `${f1(e.down.pd)}/${f1(e.down.pMax)}`, near(e.down.pd, -250, 1) && e.down.pMax <= 0 && e.down.pMin < -500);
  row(`16 panel gestures at ${hz} fps: page speed stays 0 and window.scrollY stays 0 (the panel is read from the child)`, '-', `${Math.max(e.up.pageAbs, e.down.pageAbs)}/${e.down.scrollY}`, e.up.pageAbs === 0 && e.down.pageAbs === 0 && e.up.scrollY === 0 && e.down.scrollY === 0);
  row(`16 panel at ${hz} fps: speed exactly 0 at rest (page and panel)`, '-', e.down.restZero, e.up.restZero === true && e.down.restZero === true);
  row(`16 panel at ${hz} fps: GSAP ticker listeners 3 s after a glide, above idle (must be 0)`, '-', e.tl2, e.tl1 === 0 && e.tl2 === 0);
}
LAGS.forEach((l, i) => row(`16 panel speed ${l} ms after the glide starts: 30 fps vs 60 fps (within 5 %)`, v60.up.lags[i], v30.up.lags[i], rel(v30.up.lags[i], v60.up.lags[i]) <= 0.05 && v60.up.lags[i] > 100));
row('16 page wheels that were swallowed and retried (info; the control swallows one too, section 7)', '-', v.retries, true, true);
row('16 page wheel 600: sum of speed * dt (equals the scrollY change, within 2 px)', v.pageUp.scrollY, v.pageUp.gd, near(v.pageUp.gd, v.pageUp.scrollY, 2) && v.pageUp.scrollY > 500);
row('16 page wheel up 300: sum of speed * dt (-300, within 2 px); speed never positive', '-', `${f1(v.pageDown.gd)}/${f1(v.pageDown.pMax)}`, near(v.pageDown.gd, -300, 2) && v.pageDown.pMax <= 0);
row('16 page glides: panel speed stays 0; speed exactly 0 at rest; ticker listeners above idle (must be 0)', '-', `${Math.max(v.pageUp.panelAbs, v.pageDown.panelAbs)}/${v.pageDown.restZero}/${v.pageTl}`, v.pageUp.panelAbs === 0 && v.pageDown.panelAbs === 0 && v.pageDown.restZero === true && v.pageTl === 0);
row('16 consumer added (settled): clock back asleep after 0.5 s, listeners above idle (must be 0)', '-', v.addSettled, v.addSettled === 0);
row('16 consumer added: stepped during a glide (> 5 steps), not at all after remove (must be 0)', v.dSteps, v.dAfterRemove, v.dSteps > 5 && v.dAfterRemove === 0);
row('16 1000 consumers added and removed: ticker listeners above idle (must be 0)', '-', v.cyclesTl, v.cyclesTl === 0);
row('16 idle rAF/s, panel, after consumers came and went (control: panel idle)', control.idleDP.raf, v.idle.raf, idleOk(control.idleDP, v.idle));
row('16 GSAP ticker frames/s, panel, after consumers came and went', control.idleDP.ticker, v.idle.ticker, v.idle.ticker <= control.idleDP.ticker + 2);
row('16 a consumer that never settles: wakes the clock at once and keeps it awake with no scroll (listeners above idle must be 1, then 1)', '-', `${v.stuckAdd}/${v.stuckLater}`, v.stuckAdd === 1 && v.stuckLater === 1);
row('16 a consumer that never settles: ticker frames in 1 s (clock awake, > 20)', control.idleDP.ticker, v.stuckFrames, v.stuckFrames > 20);
row('16 the same consumer reports settled: clock asleep (listeners above idle must be 0) and no more steps', '-', `${v.settledTl}/${v.settledSteps}`, v.settledTl === 0 && v.settledSteps === 0);

// L5: keys, an anchor link and a key in the middle of a glide land where the control lands.
for (const [label, k] of [['End pressed 150 ms into a wheel glide', 'end'], ['Home after End', 'home'], ['anchor link #about', 'anchor'], ['PageDown from the top', 'pageDown'], ['Home pressed 150 ms into a wheel glide', 'homeMid']]) {
  row(`17 ${label}: scrollY (within 2 px of control)`, kC[k], kK[k], near(kK[k], kC[k], 2));
}

// L5 follow-ups. 18: a consumer that throws is dropped. 19: a wheel after GSAP's ticker slept moves the page (the control shows the bug: it is not judged, the candidate must not).
row('18 a consumer that throws: stepped once, then removed (must be 1)', '-', fK.thThrows, fK.thThrows === 1);
row('18 a consumer that throws: console.error lines about it / uncaught page errors (must be 1/0)', '-', `${fK.thConsole}/${fK.thPageErr}`, fK.thConsole === 1 && fK.thPageErr === 0);
row('18 a healthy consumer next to it: still stepped during the glide (> 5), and the glide itself ran (panel scrollTop > 300)', fK.thTop, fK.thOk, fK.thOk > 5 && fK.thTop > 300);
row('18 after the throw: ticker listeners above idle 3 s after the glide (must be 0) and speed exactly 0', '-', `${fK.thTl}/${fK.thRest}`, fK.thTl === 0 && fK.thRest === true);
row('19 page wheel 600 with GSAP\'s ticker asleep: scrollY change (> 500; control: the swallowed wheel, not judged)', fC.asleepDown, fK.asleepDown, fK.asleepDown > 500, false);
row('19 page wheel up 300 with the ticker asleep: scrollY change (-300, within 2 px)', fC.asleepUp, fK.asleepUp, near(fK.asleepUp, -300, 2));
row('19 panel wheel 400 with the ticker asleep: scrollTop (> 300)', fC.asleepPanel, fK.asleepPanel, fK.asleepPanel > 300);
row('19 after those wheels: ticker listeners above idle 5 s later (must be 0)', fC.asleepTl, fK.asleepTl, fK.asleepTl === 0);

// L5 follow-ups. 20: the speed under ?lenis=touch (phone). 21: the phone menu sheet is adopted by Lenis but is not the panel.
row('20 ?lenis=touch phone page swipe 400: sum of speed * dt (equals the scrollY change, within 2 px) and speed never negative', ts.page.scrollY, ts.page.gd, near(ts.page.gd, ts.page.scrollY, 2) && ts.page.scrollY > 300 && ts.page.pMin >= 0 && ts.page.panelAbs === 0);
row('20 ?lenis=touch phone page swipe: speed exactly 0 at rest, ticker listeners above idle 3 s later (must be 0)', '-', `${ts.page.restZero}/${ts.pageTl}`, ts.page.restZero === true && ts.pageTl === 0);
row('20 ?lenis=touch phone panel swipe 400 up: sum of speed * dt (equals the scrollTop change, within 2 px), page speed stays 0', ts.panelUp.top1, ts.panelUp.pd, near(ts.panelUp.pd, ts.panelUp.top1, 2) && ts.panelUp.top1 > 300 && ts.panelUp.pageAbs === 0 && ts.panelUp.scrollY === 0);
row('20 ?lenis=touch phone panel swipe 200 down: sum of speed * dt (equals the scrollTop change, within 2 px)', ts.panelDown.top2 - ts.panelUp.top1, ts.panelDown.pd, near(ts.panelDown.pd, ts.panelDown.top2 - ts.panelUp.top1, 2) && ts.panelDown.top2 < ts.panelUp.top1 - 50);
row('20 ?lenis=touch phone panel: speed exactly 0 at rest, ticker listeners above idle 3 s later (must be 0)', '-', `${ts.panelDown.restZero}/${ts.panelTl}`, ts.panelDown.restZero === true && ts.panelTl === 0);
row('21 phone menu sheet swipe: the sheet overflows (> 80 px) and Lenis took touchmoves on it (> 0), so the cell is valid', ts.sheet0.over, ts.sheetTaken, ts.sheet0.over > 80 && ts.sheetTaken > 0);
row('21 phone menu sheet swipe: the sheet scrolled (> 50) and panel speed stayed 0 (the sheet is not the panel)', ts.sheet1.top, ts.sheetSpeed.panelAbs, ts.sheet1.top > 50 && ts.sheetSpeed.panelAbs === 0);

const w = Math.max(...rows.map((x) => x[0].length));
console.log(`${'check'.padEnd(w)}  ${'control'.padStart(8)}  ${'candidate'.padStart(9)}  verdict`);
for (const [name, c, k, ok, info] of rows) console.log(`${name.padEnd(w)}  ${c.padStart(8)}  ${k.padStart(9)}  ${info ? (ok ? 'info' : 'info (over limit)') : ok ? 'PASS' : 'FAIL'}`);
const failed = rows.filter((x) => !x[3] && !x[4]).length;
console.log(failed ? `FAIL: ${failed} of ${rows.length} checks` : `PASS: ${rows.length} checks`);
process.exit(failed ? 1 : 0);
