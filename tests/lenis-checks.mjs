// Scroll and touch regression gate (Phase 8, stage L0): compares a CONTROL build and a CANDIDATE build of dist/ and exits 1 on a regression.
// Run: node tests/lenis-checks.mjs [--control <dist dir>] [--candidate <dist dir>]   (both default to ./dist; browser: PW_CHROMIUM or the installed Chrome, as in smoke.mjs)
// Make a control dist: clone the previous commit into a second folder, npm ci, npm run build. Software GL: numbers are relative (control vs candidate), never real-device results.
// Checks 8 to 10 (L3) load the CANDIDATE with ?lenis=touch and ?lenis=off. A control from before L3 ignores those params, so they are judged against the control's DEFAULT cells (checks 1 to 7).
// Checks 11 to 15 (L4, the project panel) run on BOTH builds in the same way: 11 and 12 desktop with a deep link, 14 phone with ?lenis=touch, 15 desktop with ?lenis=off (candidate only).
// Check 16 (L5, the shared scroll speed and the consumer API on window.lenis) runs on the candidate only (a control from before L5 has none) and judges the idle cells against the control's DEFAULT cells; 17 (End, Home, an anchor link, PageDown, a key pressed mid-glide) runs on both builds.
// Checks 18 to 21 (L5 follow-ups): 18 a throwing consumer is dropped; 19 a wheel after GSAP's ticker slept moves the page (both builds; the control shows the old bug); 20 the speed under ?lenis=touch; 21 the phone menu sheet is not the panel (all candidate only except 19).
// Checks 36 and up (P8B-K2-SCROLL-STRETCH, the heading scroll stretch) run on BOTH builds; `--k2` runs only those (checks 1 to 35 need more than 300 s of wall time in the sandbox). The scroll speed is scripted: the test sets window.lenis.speed (the L5 object the page reads) every frame of the manual clock and dispatches a scroll event, as a real glide would.
// Checks 32 to 35 (K1-PERF, the wave's timing and the morph's font-variation steps) also need --k1 <dist dir of the K1 commit> (check 22 then judges the morph against the control within the step size, not by hash; engine B keeps the exact hash).
// Checks 22 to 31 (K1, the heading hover wave) run on BOTH builds with the page's frame clock replaced by a manual one (every frame is stepped by the test, so a control and a candidate see the identical frames); 24, 28 and 29 judge the candidate only where the control has no wave.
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
const PROFILES = { desktop: { viewport: { width: 1440, height: 900 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, phoneShort: { viewport: { width: 390, height: 300 }, isMobile: true, hasTouch: true }, desktop1024: { viewport: { width: 1024, height: 768 } }, desktop800: { viewport: { width: 800, height: 700 } }, hybrid: { viewport: { width: 1440, height: 900 }, hasTouch: true }, desktop1920: { viewport: { width: 1920, height: 1080 } } }; // desktop1024/800 and hybrid (a desktop with a touch screen): K1 // phoneShort (L5 follow-up): short enough that the phone menu sheet (.x-sheet) overflows and scrolls
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// One fresh context + page: goto, wait for body.go, fixed 7 s settle (fixed waits like smoke.mjs, no polling).
async function open(base, profile, { reduced, reqs, count, fps, pe, fake } = {}) {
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
  if (pe) await page.addInitScript(() => { // test-only (K1): net pointerenter listeners on the headings (.px) = hover waves wired and not yet torn down
    window.__pe = 0; const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
    EventTarget.prototype.addEventListener = function (t, f, o) { if (t === 'pointerenter' && this.classList && this.classList.contains('px')) window.__pe++; return add.call(this, t, f, o); };
    EventTarget.prototype.removeEventListener = function (t, f, o) { if (t === 'pointerenter' && this.classList && this.classList.contains('px')) window.__pe--; return rem.call(this, t, f, o); };
  });
  if (fake) await page.addInitScript(() => { window.lenis = { speed: { page: 0, panel: 0 } }; }); // test-only (K2): where Lenis does not run (reduced motion) a stand-in speed object, so that the heading's own gate is what is tested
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

const ctl = dirArg('--control'), cand = dirArg('--candidate'), k1dir = process.argv.includes('--k1') ? dirArg('--k1') : null;
const K2ONLY = process.argv.includes('--k2');
let control, candidate, q, pC, pK, tC, tK, o, v, kC, kK, fC, fK, ts;
if (!K2ONLY) {
  control = await measure(ctl); candidate = await measure(cand); q = await measureQuery(cand);
  pC = await measurePanel(ctl); pK = await measurePanel(cand); tC = await measureTouch(ctl); tK = await measureTouch(cand); o = await measureOff(cand);
  v = await measureSpeed(cand); kC = await measureKeys(ctl); kK = await measureKeys(cand);
  fC = await measureFix(ctl); fK = await measureFix(cand); ts = await measureTouchSpeed(cand);
}

const f1 = (n) => (typeof n === 'number' ? String(Math.round(n * 10) / 10) : String(n));
// K1 (P8B-K1-HOVER-WAVE), checks 22 to 31. The page's requestAnimationFrame is replaced by a manual clock: the test steps every frame (kinStep) and dispatches the pointer events itself, so a control and a candidate run the
// identical frame sequence and any difference is the wave. The hash covers every letter's font-variation-settings and transform (what the morph and engine B write); the wave only ever writes `translate`.
const kinClock = (page) => page.evaluate(() => {
  window.__nraf = window.requestAnimationFrame; window.__q = []; window.__t = 1e6; window.__cls = 0;
  window.requestAnimationFrame = (cb) => { window.__q.push(cb); return window.__q.length; }; window.cancelAnimationFrame = () => {};
  window.__step = (ms) => { window.__t += ms; const q = window.__q; window.__q = []; for (const cb of q) cb(window.__t); };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift' }); } catch (e) { /* no layout-shift entries here */ }
});
// Enter heading `sel` at letter e0 (frame 0) and at letter e1 (frame reAt: a re-entry mid-wave), stepping `secs` seconds at `hz`. Returns per-frame hashes, the first frame each letter moved, offsets, jumps and (layout) the largest change of the layout numbers.
const kinRun = (page, o) => page.evaluate((o) => {
  const el = document.querySelector(o.sel), L = [...el.querySelectorAll('.l')], all = [...document.querySelectorAll('.px .l')];
  const R = L.map((l) => { const r = l.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }), fs = parseFloat(getComputedStyle(el).fontSize);
  const move = (x, y) => window.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'mouse' }));
  const enter = (i) => { move(R[i].x, R[i].y); const ev = new PointerEvent('pointerenter', { clientX: R[i].x, clientY: R[i].y, pointerType: 'mouse' }); Object.defineProperty(ev, 'timeStamp', { value: window.__t + 500 / o.hz }); el.dispatchEvent(ev); }; // like a real input event: it arrives half a frame before the next frame (the manual clock and the event clock are the same here)
  const ty = () => L.map((l) => { const t = l.style.translate; return t ? parseFloat(t.split(' ')[1]) : 0; });
  const hash = () => { let h = 2166136261; for (const l of all) { const t = l.style.fontVariationSettings + '|' + l.style.transform; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= 124; } return h >>> 0; };
  const pan = document.getElementById('panel'), nx = el.nextElementSibling;
  const lay = () => { const a = el.getBoundingClientRect(), b = nx ? nx.getBoundingClientRect() : a; return [a.left, a.top, a.width, a.height, b.left, b.top, b.width, b.height, pan ? pan.scrollWidth : 0, pan ? pan.clientWidth : 0, pan ? pan.scrollHeight : 0, document.documentElement.scrollWidth, scrollX, pan ? pan.scrollLeft : 0]; };
  const fv = (l, rest) => { const m = /"wght"\s*([\d.]+)\s*,\s*"wdth"\s*([\d.]+)/.exec(l.style.fontVariationSettings || rest); return m ? [+m[1], +m[2]] : [+(el.dataset.w0 || 860), 68]; }; // no inline value and nothing parseable from CSS: the heading's rest (data-w0, width 68)
  const restFv = L.map((l) => getComputedStyle(l).fontVariationSettings), vals = [], distinct = new Set(), mo = new MutationObserver(() => {}); mo.observe(el, { attributes: true, attributeFilter: ['style'], subtree: true }); let muts = 0;
  const lay0 = lay(), layD = lay0.map(() => 0), dt = 1000 / o.hz, N = Math.round(o.hz * o.secs), first = L.map(() => -1), digests = [];
  let maxOff = 0, maxJump = 0, prev = L.map(() => 0), lastLive = -1, maxLay = 0;
  // K2: the scroll speed is scripted (px/s, down positive): a wheel flick of D px starting at t0 (the closed form of Lenis's glide, 7.2 x D x exp(-7.2 t), set to exactly 0 once it is under 20 px/s, as the clock does) or a constant speed from t0 to t1.
  const spd = o.spd ? (t) => { const S = o.spd; if (S.k === 'max') return t >= S.t0 && t < S.t1 ? S.v : 0; if (t < S.t0) return 0; const v = 7.2 * S.D * Math.exp(-7.2 * (t - S.t0)); return v < 20 ? 0 : v; } : null;
  const sp = window.lenis && window.lenis.speed, W0 = L.map((l) => l.getBoundingClientRect().width), RX = /scaleY\(([\d.]+)\) skewX\(([-\d.]+)deg\)/, T0 = L.map(() => ''), Z = { maxScale: 1, maxDeg: 0, first: L.map(() => -1), peak: L.map(() => 0), pf: L.map(() => -1), last: -1, maxLean: 0, maxRight: 0, wrMax: 0, wrSum: 0, both: 0, bs: 1, bd: 0, haveSp: !!sp };
  const tyAll = [], zc = [], mo2 = new MutationObserver(() => {}); mo2.observe(el, { attributes: true, attributeFilter: ['style'], subtree: true });
  for (let f = 0; f < N; f++) {
    if (!o.noptr) { if (f === 0) enter(o.e0); else if (f === o.reAt) enter(o.e1); else { const i = f < o.reAt ? o.e0 : o.e1; move(R[i].x + (f % 7), R[i].y); } }
    if (spd && sp) { const v = spd(f / o.hz); if (o.spd.panel === 'both') { sp.panel = v; sp.page = v; } else if (o.spd.panel) sp.panel = v; else sp.page = v; window.dispatchEvent(new Event('scroll')); }
    window.__step(dt);
    if (o.spd || o.keepTy) {
      let n = 0, anyZ = false, anyT = false;
      L.forEach((l, i) => { const t = l.style.transform; if (t !== T0[i]) n++; T0[i] = t; if (l.style.translate) anyT = true; if (t) { anyZ = true; const m = RX.exec(t); if (m) { const sc = +m[1], dg = Math.abs(+m[2]); if (sc > Z.maxScale) Z.maxScale = sc; if (dg > Z.maxDeg) Z.maxDeg = dg; if (sc - 1 > Z.peak[i]) { Z.peak[i] = sc - 1; Z.pf[i] = f; } if (Z.first[i] < 0 && sc > 1.002) Z.first[i] = f; } if (o.lean) { const r = l.getBoundingClientRect(); Z.maxLean = Math.max(Z.maxLean, r.width - W0[i]); Z.maxRight = Math.max(Z.maxRight, r.right); } } });
      const bt = el.style.transform; if (bt) { anyZ = true; const m = RX.exec(bt); if (m) { Z.bs = Math.max(Z.bs, +m[1]); Z.bd = Math.max(Z.bd, Math.abs(+m[2])); } }
      if (anyZ) Z.last = f; if (anyZ && anyT) Z.both++; Z.wrSum += n; if (n > Z.wrMax) Z.wrMax = n; zc.push(n);
      if (o.keepTy) tyAll.push(ty().join(','));
    }
    const t = ty(); let live = 0;
    t.forEach((v, i) => { const a = Math.abs(v); if (a > maxOff) maxOff = a; if (a > 0.05 && first[i] < 0) first[i] = f; const j = Math.abs(v - prev[i]); if (j > maxJump) maxJump = j; if (a > 0) live++; });
    if (live) lastLive = f; prev = t; digests.push(hash());
    muts += mo.takeRecords().length; vals.push(L.map((l, i) => fv(l, restFv[i]))); L.forEach((l) => distinct.add(l.style.fontVariationSettings));
    if (o.layout) lay().forEach((v, i) => { const d = Math.abs(v - lay0[i]); if (d > maxLay) maxLay = d; if (d > layD[i]) layD[i] = d; });
  }
  Z.restZ = all.filter((l) => l.style.transform).length + [...document.querySelectorAll('.px')].filter((h) => h.style.transform).length; Z.tyRaw = o.keepTy ? tyAll : null; Z.zc = zc; Z.moMuts = mo2.takeRecords().length; Z.layD = layD; Z.q = window.__q.length; Z.fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (sp) { sp.page = 0; sp.panel = 0; }
  return { z: Z, vals, distinct: distinct.size, muts, fs, hz: o.hz, N, digest: digests.reduce((a, b) => (Math.imul(a, 31) + b) >>> 0, 7), first, maxOff, maxJump, lastLive, maxLay, n: L.length, R: R.map((r) => Math.round(r.x)),
    live: all.filter((l) => l.style.translate).length, // letters still carrying a wave style
    sr: [...document.querySelectorAll('.px')].map((h) => { const sr = h.querySelector('.sr'); return (sr ? sr.textContent : '?') + '/' + h.querySelectorAll('[aria-hidden]').length; }).join(';'),
    html: [...document.querySelectorAll('.px')].map((h) => h.outerHTML.replace(/ style="[^"]*"/g, '')).join('\n') };
}, o);
// The pointer leaves for good and the manual clock runs 400 more frames: the morph goes back to rest; then the real clock returns and the heading is photographed (same crop in both builds).
async function kinRest(page, sel) {
  const live = await page.evaluate((sel) => {
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 4, clientY: 4, pointerType: 'mouse' })); for (let i = 0; i < 400; i++) window.__step(1000 / 60);
    window.requestAnimationFrame = window.__nraf; const all = [...document.querySelectorAll('.px .l')]; return { live: all.filter((l) => l.style.translate).length, fv: all.filter((l) => l.style.fontVariationSettings).length, tr: all.filter((l) => l.style.transform).length + [...document.querySelectorAll('.px')].filter((h) => h.style.transform).length };
  }, sel);
  await wait(300);
  const c = await page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: Math.max(0, r.left - 20), y: Math.max(0, r.top - 30), width: Math.min(innerWidth - Math.max(0, r.left - 20), r.width + 40), height: Math.min(innerHeight - Math.max(0, r.top - 30), r.height + 60) }; }, sel);
  return { live, png: await page.screenshot({ clip: c }) };
}
// Two photos compared in the browser: how many pixels differ and by how much at most (any channel). Two runs of the SAME build already differ by a few faint pixels (animated layers behind the text), so check 23 judges against that.
async function pngDiff(a, b) {
  const pg = await browser.newPage();
  const r = await pg.evaluate(async ([a, b]) => {
    const dec = async (t) => { const bm = await createImageBitmap(new Blob([Uint8Array.from(atob(t), (c) => c.charCodeAt(0))])); const c = new OffscreenCanvas(bm.width, bm.height), x = c.getContext('2d'); x.drawImage(bm, 0, 0); return x.getImageData(0, 0, bm.width, bm.height); };
    const A = await dec(a), B = await dec(b); if (A.width !== B.width || A.height !== B.height) return { n: -1, m: -1 };
    let n = 0, m = 0; for (let i = 0; i < A.data.length; i += 4) { let d = 0; for (let k = 0; k < 3; k++) d = Math.max(d, Math.abs(A.data[i + k] - B.data[i + k])); if (d) { n++; if (d > m) m = d; } }
    return { n, m };
  }, [a.toString('base64'), b.toString('base64')]);
  await pg.close(); return r;
}
// A pointerenter of the given pointerType dispatched on #wt; the most letters carrying a wave style over the next 1.5 s (real clock).
const kinSynth = (page, type) => page.evaluate((type) => new Promise((done) => {
  const el = document.querySelector('#wt'), r = el.querySelector('.l').getBoundingClientRect();
  el.dispatchEvent(new PointerEvent('pointerenter', { clientX: r.left + 5, clientY: r.top + 5, pointerType: type }));
  let mx = 0, n = 0; const t = setInterval(() => { mx = Math.max(mx, [...document.querySelectorAll('.px .l')].filter((l) => l.style.translate).length); if (++n > 14) { clearInterval(t); done(mx); } }, 100);
}), type);
const longestSlug = (page) => page.evaluate(() => [...window.__WORKS__].sort((a, b) => b.title.length - a.title.length)[0]);
// One heading scene: open, bring the heading on screen, install the clock, run the wave, put the heading back to rest and photograph it.
async function kinScene(base, { profile = 'desktop', sel, url = '', panel, hz = 60, secs = 4, layout, pe, still, spd, noptr, lean, keepTy, perf, reduced } = {}) { // still: no hover at all, only the photo of the heading as loaded
  const { ctx, page, cdp } = await open(base + url, profile, { pe, reduced, fake: reduced }); let slug = null;
  if (panel) { slug = await longestSlug(page); await openPanel(page, slug.slug); await wait(2500); } else { await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await wait(5000); }
  await kinClock(page);
  const n = await page.evaluate((s) => document.querySelectorAll(s + ' .l').length, sel), pull = sel.includes('pull'); let m0 = null; if (perf) { await cdp.send('Performance.enable'); m0 = await cdp.send('Performance.getMetrics'); }
  const r = still ? await page.evaluate(({ hz, secs }) => { for (let f = 0; f < Math.round(hz * secs); f++) window.__step(1000 / hz); return { first: [], vals: [], maxOff: 0, fs: 0 }; }, { hz, secs }) : await kinRun(page, { sel, hz, secs, layout, spd, noptr, lean, keepTy, reAt: Math.round(hz * 0.5), e0: pull ? Math.floor(n / 2) : 0, e1: pull ? Math.floor(n / 2) + 3 : n - 1 });
  if (perf) { const m1 = await cdp.send('Performance.getMetrics'), g = (m, k) => m.metrics.find((x) => x.name === k).value; r.perf = { layout: g(m1, 'LayoutCount') - g(m0, 'LayoutCount'), style: g(m1, 'RecalcStyleCount') - g(m0, 'RecalcStyleCount'), frames: Math.round(hz * secs) }; }
  await wait(200); r.cls = await page.evaluate(() => window.__cls); if (slug) r.title = slug.title;
  const rest = await kinRest(page, sel); r.restLive = rest.live.live; r.restFv = rest.live.fv; r.restTr = rest.live.tr; r.png = rest.png; await ctx.close(); return r;
}
// Real mouse, real clock: how many letters carry a wave style while the mouse enters a heading and stays there for 1.8 s (max over 100 ms samples), and after 3 more seconds.
async function kinHover(page, sel) {
  await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await wait(4000);
  const p = await page.evaluate((s) => { const r = document.querySelector(s + ' .l').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  await page.mouse.move(Math.max(2, p.x - 400), p.y); await wait(400); await page.mouse.move(p.x, p.y, { steps: 3 });
  let max = 0; for (let i = 0; i < 18; i++) { max = Math.max(max, await page.evaluate(() => [...document.querySelectorAll('.px .l')].filter((l) => l.style.translate).length)); await wait(100); }
  await wait(3000); return { max, after: await page.evaluate(() => [...document.querySelectorAll('.px .l')].filter((l) => l.style.translate).length) };
}
async function measureKinetic(dist, second) { // second: also photograph each heading a second time (the control's own run-to-run noise for check 23)
  const srv = serve(dist); const base = `http://localhost:${srv.address().port}/`; const r = {};
  r.wt = await kinScene(base, { sel: '#wt' });                                  // 22, 23, 24, 31: WORKS heading, 60 Hz, an entry at the first letter and a re-entry at the last after 0.5 s
  r.wt30 = await kinScene(base, { sel: '#wt', hz: 30 });                        // 24: the same at 30 Hz
  r.pull = await kinScene(base, { sel: '.px.st.pull', hz: 30 });                // 22, 23, 24: the About pull-quote
  r.pt = await kinScene(base, { sel: '#pt', panel: true });                     // 22, 23: the panel title (longest project title)
  if (second) r.noise = { wt: (await kinScene(base, { sel: '#wt' })).png, pull: (await kinScene(base, { sel: '.px.st.pull', hz: 30 })).png, pt: (await kinScene(base, { sel: '#pt', panel: true })).png };
  if (!second) r.still = { wt: (await kinScene(base, { sel: '#wt', still: true })).png, pull: (await kinScene(base, { sel: '.px.st.pull', hz: 30, still: true })).png, pt: (await kinScene(base, { sel: '#pt', panel: true, still: true })).png }; // 23: the heading as loaded, never hovered
  r.engB = await kinScene(base, { sel: '#wt', url: '?engine=b', secs: 3 });     // 22: engine B (?engine=b) untouched
  r.lay = {}; for (const prof of ['desktop', 'desktop1024', 'desktop800']) r.lay[prof] = await kinScene(base, { profile: prof, sel: '#pt', panel: true, layout: true }); // 26: longest title, three desktop widths
  let s = await open(base + '#work/realistic-ice', 'desktop'); // 25: idle after a wave, on the panel (control: the same hover)
  const p = await s.page.evaluate(() => { const r = document.querySelector('#pt .l').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await s.page.mouse.move(Math.max(2, p.x - 300), p.y); await wait(300); await s.page.mouse.move(p.x, p.y, { steps: 3 }); await wait(3500);
  await s.page.mouse.move(Math.max(2, p.x - 300), 700, { steps: 3 }); await wait(1500); // leave the heading
  await s.page.evaluate(() => { window.__sm = 0; new MutationObserver((l) => { window.__sm += l.length; }).observe(document.getElementById('panel'), { attributes: true, attributeFilter: ['style'], subtree: true }); });
  r.mut = await s.page.evaluate(() => new Promise((d) => setTimeout(() => d(window.__sm), 2500))); // style writes in 2.5 s once the heading is at rest and the pointer is away
  r.idle = await idle(s.page); await s.ctx.close();
  s = await open(base, 'desktop', { reduced: true }); r.reduced = await kinHover(s.page, '#wt'); await s.ctx.close();                    // 27 reduced motion: off
  s = await open(base + '?motion=full', 'desktop', { reduced: true }); r.full = await kinHover(s.page, '#wt'); await s.ctx.close();       // 27 ?motion=full beats reduced motion
  s = await open(base + '?kinetic=off', 'desktop'); r.off = await kinHover(s.page, '#wt'); r.offStore = await s.page.evaluate(() => localStorage.getItem('pf_kinetic'));
  await s.page.goto(base); await s.page.waitForFunction(() => document.body.classList.contains('go'), null, { timeout: 30000 }); await wait(7000);
  r.offKept = await kinHover(s.page, '#wt');                                                                                              // 28 remembered: a reload without the parameter stays off
  await s.page.goto(base + '?kinetic=on'); await s.page.waitForFunction(() => document.body.classList.contains('go'), null, { timeout: 30000 }); await wait(7000);
  r.on = await kinHover(s.page, '#wt'); r.onStore = await s.page.evaluate(() => localStorage.getItem('pf_kinetic'));
  r.synthTouch = await kinSynth(s.page, 'touch'); await wait(2500); r.synthPen = await kinSynth(s.page, 'pen'); await s.ctx.close(); // 29: a touch pointerenter on a page that has a mouse never starts the wave, a pen does    // 28 ?kinetic=on clears it
  s = await open(base, 'phone'); await s.page.evaluate(() => document.querySelector('#wt').scrollIntoView({ block: 'center' })); await wait(3000);   // 29 phone: a tap on a heading
  const pc = await s.page.evaluate(() => { const r = document.querySelector('#wt .l').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, fine: matchMedia('(hover: hover) and (pointer: fine)').matches }; });
  r.phoneFine = pc.fine; await s.page.touchscreen.tap(pc.x, pc.y); let mx = 0; for (let i = 0; i < 15; i++) { mx = Math.max(mx, await s.page.evaluate(() => [...document.querySelectorAll('.px .l')].filter((l) => l.style.translate).length)); await wait(100); } r.phoneTap = mx; await s.ctx.close();
  s = await open(base, 'hybrid'); await s.page.evaluate(() => document.querySelector('#wt').scrollIntoView({ block: 'center' })); await wait(3000);   // 29 desktop with a touch screen: a tap, then the mouse
  const hc = await s.page.evaluate(() => { const r = document.querySelector('#wt .l').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, fine: matchMedia('(hover: hover) and (pointer: fine)').matches }; });
  r.hybridFine = hc.fine; await s.page.touchscreen.tap(hc.x, hc.y); mx = 0; for (let i = 0; i < 15; i++) { mx = Math.max(mx, await s.page.evaluate(() => [...document.querySelectorAll('.px .l')].filter((l) => l.style.translate).length)); await wait(100); } r.hybridTap = mx;
  r.hybridMouse = (await kinHover(s.page, '#wt')).max; await s.ctx.close();
  s = await open(base, 'desktop', { pe: true }); // 30: 20 panel open/close cycles, each with a hover that is cut off mid-wave
  r.peBase = await s.page.evaluate(() => window.__pe); const slugs = ['realistic-ice', 'date-cookies-animation']; r.peOpen = 0; r.peStyled = 0;
  for (let i = 0; i < 20; i++) {
    await openPanel(s.page, slugs[i % 2]); await wait(350); if (i === 0) r.peOpen = await s.page.evaluate(() => window.__pe);
    const q = await s.page.evaluate(() => { const r = document.querySelector('#pt .l').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await s.page.mouse.move(Math.max(2, q.x - 250), q.y); await s.page.mouse.move(q.x, q.y, { steps: 2 }); await wait(150); await closePanel(s.page); await wait(250);
  }
  await wait(1500); r.peAfter = await s.page.evaluate(() => window.__pe); r.peStyled = await s.page.evaluate(() => [...document.querySelectorAll('.px .l')].filter((l) => l.style.translate).length); await s.ctx.close();
  srv.close(); return r;
}

// K1-PERF (checks 32 to 35): the K1 commit's build, only the scenes those checks need; and each letter's offset against an ideal clock.
async function measureK1(dist) {
  const srv = serve(dist); const base = `http://localhost:${srv.address().port}/`; const r = {};
  r.wt = await kinScene(base, { sel: '#wt' }); r.wt30 = await kinScene(base, { sel: '#wt', hz: 30 }); r.pull = await kinScene(base, { sel: '.px.st.pull', hz: 30 }); r.pt = await kinScene(base, { sel: '#pt', panel: true });
  srv.close(); return r;
}
// Every letter's translate at each frame of a `hz` clock (seconds from the pointerenter), the pointer entering the middle letter half a frame before frame 0.
async function kinSeries(dist, sel, hz) {
  const srv = serve(dist); const { ctx, page } = await open(`http://localhost:${srv.address().port}/`, 'desktop');
  await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await wait(4000); await kinClock(page);
  const r = await page.evaluate(({ sel, hz }) => {
    const el = document.querySelector(sel), L = [...el.querySelectorAll('.l')], dt = 1000 / hz, e0 = Math.floor(L.length / 2);
    const R = L.map((l) => { const b = l.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    window.__step(dt); window.dispatchEvent(new PointerEvent('pointermove', { clientX: R[e0].x, clientY: R[e0].y, pointerType: 'mouse' }));
    const t = window.__t + dt * 0.5, ev = new PointerEvent('pointerenter', { clientX: R[e0].x, clientY: R[e0].y, pointerType: 'mouse' }); Object.defineProperty(ev, 'timeStamp', { value: t }); el.dispatchEvent(ev);
    const out = []; for (let f = 0, N = Math.round(hz * 1.4); f < N; f++) { window.__step(dt); out.push([window.__t - t, L.map((l) => { const v = l.style.translate; return v ? parseFloat(v.split(' ')[1]) : 0; })]); }
    return out;
  }, { sel, hz });
  await ctx.close(); srv.close(); return r;
}
const interp = (ref, t) => { let lo = 0, hi = ref.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ref[m][0] <= t) lo = m; else hi = m; } const [t0, a] = ref[lo], [t1, b] = ref[hi], k = t1 === t0 ? 0 : Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); return a.map((v, i) => v + (b[i] - v) * k); };
async function kinRipple(sel) { // largest error (px) of a 60 Hz and a 144 Hz run against the K1 build stepped at 1000 Hz
  const ref = await kinSeries(k1dir, sel, 1000); let peak = 0; ref.forEach(([, a]) => a.forEach((v) => { peak = Math.max(peak, Math.abs(v)); }));
  const err = async (dist, hz) => { let mx = 0; for (const [t, a] of await kinSeries(dist, sel, hz)) { const r = interp(ref, t); a.forEach((v, i) => { mx = Math.max(mx, Math.abs(v - r[i])); }); } return mx; };
  return { peak, k60: await err(k1dir, 60), c60: await err(cand, 60), k144: await err(k1dir, 144), c144: await err(cand, 144) };
}
// K2 (P8B-K2-SCROLL-STRETCH), checks 36 and up. Every scene runs on the manual frame clock; the scroll speed is scripted (kinRun `spd`: a 400 px wheel flick or a constant 6,000 px/s, written to window.lenis.speed each frame with a scroll event).
// Both builds get the same scenes: the control (the K1 commit) ignores the speed, so the morph and the wave can be compared frame by frame.
async function k2Cycles(base) { // 20 panel open/close cycles, each closed in the middle of a scripted scroll (real clock)
  const s = await open(base, 'desktop', { pe: true }); const r = { base: await s.page.evaluate(() => window.__pe) }; const slugs = ['realistic-ice', 'date-cookies-animation'];
  for (let i = 0; i < 20; i++) {
    await openPanel(s.page, slugs[i % 2]); await wait(350); if (i === 0) r.open = await s.page.evaluate(() => window.__pe);
    await s.page.evaluate(() => { const sp = window.lenis && window.lenis.speed; if (sp) { window.__fk = setInterval(() => { sp.panel = 2500; window.dispatchEvent(new Event('scroll')); }, 16); } });
    await wait(300); await closePanel(s.page);
    await s.page.evaluate(() => { clearInterval(window.__fk); const sp = window.lenis && window.lenis.speed; if (sp) { sp.panel = 0; sp.page = 0; } }); await wait(150);
  }
  await wait(1500); r.after = await s.page.evaluate(() => window.__pe); r.styled = await s.page.evaluate(() => [...document.querySelectorAll('.px .l')].filter((l) => l.style.transform).length + [...document.querySelectorAll('.px')].filter((h) => h.style.transform).length);
  r.heads = await s.page.evaluate(() => document.querySelectorAll('.px').length); await s.ctx.close(); return r;
}
async function k2Idle(base) { // after a scripted scroll on a panel: idle rAF/s, ticker frames and style writes once everything is at rest (real clock)
  const s = await open(base + '#work/realistic-ice', 'desktop');
  await s.page.evaluate(() => { const sp = window.lenis && window.lenis.speed; if (sp) { window.__fk = setInterval(() => { sp.panel = 3000; window.dispatchEvent(new Event('scroll')); }, 16); setTimeout(() => { clearInterval(window.__fk); sp.panel = 0; }, 900); } });
  await wait(4000);
  await s.page.evaluate(() => { window.__sm = 0; new MutationObserver((l) => { window.__sm += l.length; }).observe(document.getElementById('panel'), { attributes: true, attributeFilter: ['style'], subtree: true }); });
  const r = { mut: await s.page.evaluate(() => new Promise((d) => setTimeout(() => d(window.__sm), 2500))) }; r.idle = await idle(s.page); await s.ctx.close(); return r;
}
// Check 50 (candidate only): a real touch flick through CDP on a phone with no URL parameter. Counts letters carrying an inline transform while the finger moves and the glide runs, then 3 s after.
async function touchStretchReal(base) {
  const s = await open(base, 'phone'); const { page, cdp } = s;
  await page.evaluate(() => document.querySelector('#wt').scrollIntoView({ block: 'center' })); await wait(2500);
  const send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const n = () => page.evaluate(() => [...document.querySelectorAll('.px .l')].filter((l) => l.style.transform).length);
  const y0 = await page.evaluate(() => scrollY); let peak = 0;
  await send('touchStart', 200, 700);
  for (let i = 1; i <= 12; i++) { await send('touchMove', 200, 700 - i * 40); await wait(16); peak = Math.max(peak, await n()); }
  await send('touchEnd');
  for (let i = 0; i < 30; i++) { await wait(50); peak = Math.max(peak, await n()); }
  await wait(3000);
  const r = { peak, rest: await n(), moved: (await page.evaluate(() => scrollY)) - y0 };
  await s.ctx.close(); return r;
}
async function measureK2(dist) {
  const srv = serve(dist); const base = `http://localhost:${srv.address().port}/`; const r = {};
  const F = { k: 'flick', D: 400, t0: 0.3 }, FP = { ...F, panel: true }, MAX = { k: 'max', v: 6000, t0: 0.3, t1: 1.8 };
  r.wt = await kinScene(base, { sel: '#wt', spd: F, keepTy: true });                                  // 36 morph, 37 rest, 42 wave + stretch together: hover (entry + re-entry) while a flick scrolls
  r.wtNo = await kinScene(base, { sel: '#wt', keepTy: true });                                         // 42: the same hover, no scrolling
  r.pull = await kinScene(base, { sel: '.px.st.pull', hz: 30, spd: F });                               // 36, 37: the About pull-quote
  r.pt = await kinScene(base, { sel: '#pt', panel: true, spd: FP });                                   // 36, 37, 41: the panel title answers the PANEL's speed
  r.s60 = await kinScene(base, { sel: '#wt', noptr: true, lean: true, spd: F });                       // 38: the stretch alone, 60 Hz
  r.s30 = await kinScene(base, { sel: '#wt', noptr: true, spd: F, hz: 30 });                           // 38: 30 Hz
  r.wtPanel = await kinScene(base, { sel: '#wt', noptr: true, spd: FP });                              // 41: a heading of the page does not answer the panel's speed
  r.lay = {}; for (const prof of ['desktop', 'desktop1024', 'desktop800', 'desktop1920']) r.lay[prof] = await kinScene(base, { profile: prof, sel: '#pt', panel: true, layout: true, noptr: true, lean: true, spd: MAX, secs: 3 }); // 39: longest title at the maximum speed (page speed: a panel title answers the page too)
  r.layPull = {}; for (const prof of ['desktop', 'desktop800']) r.layPull[prof] = await kinScene(base, { profile: prof, sel: '.px.st.pull', layout: true, noptr: true, spd: MAX, secs: 3, hz: 30 });
  r.perf = await kinScene(base, { sel: '#wt', spd: F, perf: true, hz: 60, secs: 3 });                    // 48 layouts and style recalcs while the morph, the wave and the stretch run
  r.red = await kinScene(base, { sel: '#wt', noptr: true, spd: F, reduced: true, secs: 3 });           // 45 reduced motion: a stand-in speed object, nothing may move
  r.full = await kinScene(base, { sel: '#wt', noptr: true, spd: F, reduced: true, url: '?motion=full', secs: 3 }); // 45 ?motion=full overrides it
  r.off = await kinScene(base, { sel: '#wt', noptr: true, spd: F, url: '?kinetic=off', secs: 3 });     // 46 the switch
  r.phoneT = await kinScene(base, { profile: 'phone', sel: '#wt', noptr: true, spd: F, url: '?lenis=touch', secs: 3 }); // 44 phone with Lenis (the speed exists there): unchanged
  r.phone = await kinScene(base, { profile: 'phone', sel: '#wt', noptr: true, spd: F, secs: 3 });
  r.real = await touchStretchReal(base);                                                                 // 50 (M1-TOUCH-STRETCH) a real touch flick on a phone, default URL
  r.eb = await kinScene(base, { sel: '#wt', url: '?engine=b', noptr: true, spd: F, secs: 3 });         // 49 engine B is untouched
  r.cyc = await k2Cycles(base);                                                                         // 43
  r.idle = await k2Idle(base);                                                                          // 47
  srv.close(); return r;
}
async function rowsK2(C, K) {
  const dv = (a, b) => { let w = 0, d = 0, mv = 0, nf = 0; a.vals.forEach((fr, f) => { let bad = false; fr.forEach((v, i) => { const x = Math.abs(v[0] - b.vals[f][i][0]), y = Math.abs(v[1] - b.vals[f][i][1]); w = Math.max(w, x); d = Math.max(d, y); mv = Math.max(mv, Math.abs(v[0] - a.vals[0][i][0])); if (x > 1e-9 || y > 1e-9) bad = true; }); if (bad) nf++; }); return { w, d, mv, nf }; };
  const f2 = (n) => String(Math.round(n * 100) / 100);
  for (const [label, k] of [['#wt, 60 Hz, entry + re-entry while a flick scrolls', 'wt'], ['About pull-quote, 30 Hz', 'pull'], ['panel title #pt (longest project title), 60 Hz, panel speed', 'pt']]) {
    const d = dv(K[k], C[k]);
    row(`36 ${label}: every letter's wght / wdth in every frame against the control (largest difference; frames that differ at all; the stretch moved letters: transform written in ${K[k].z.last >= 0 ? 'yes' : 'NO'}; the morph moved wght by > 50)`, `${C[k].z.last >= 0 ? 'control has the stretch' : 'control has no stretch'}`, `${f2(d.w)}/${f2(d.d)}, ${d.nf} frames`, d.nf === 0 && d.mv > 50 && K[k].z.last >= 0); // M1-TOUCH-STRETCH: no longer requires a control WITHOUT the stretch (that only held for the K2 task, whose control was K1); the morph must still equal the control's
  }
  for (const [label, k] of [['#wt', 'wt'], ['About pull-quote', 'pull'], ['panel title #pt', 'pt']]) {
    const dif = await pngDiff(K[k].png, C[k].png);
    row(`37 ${label} back at rest after hover + scroll: letters or headings with an inline transform (must be 0), letters with a wave style / an inline font-variation value (0), and pixels that differ from the control after the same hover and scroll (px / largest channel level: must be <= 2 levels)`, `${C[k].restTr}/${C[k].restLive}/${C[k].restFv}`, `${K[k].restTr}/${K[k].restLive}/${K[k].restFv} ${dif.n}px/${dif.m}`, K[k].restTr === 0 && K[k].restLive === 0 && K[k].restFv === 0 && dif.m <= 2 && dif.n >= 0);
  }
  const S = K.s60.z, S3 = K.s30.z, hl = K.s60.fs * 0.86, bound = (Math.atan(8 / hl) * 180) / Math.PI, ord = S.pf.every((f, i, a) => i === 0 || f >= a[i - 1] - 1);
  row(`38 #wt flick, stretch alone: peak vertical scale (limit 1.06 = 6 %, and above 1.03) / peak skew in degrees (limit ${f2(bound)}: SKEW_MAX_PX 8 on a ${f2(hl)} px letter, and above 2) / widest sideways growth of any letter box in px (limit 8)`, '-', `${f2(S.maxScale)}/${f2(S.maxDeg)}/${f2(S.maxLean)}`, S.maxScale <= 1.0601 && S.maxScale > 1.045 && S.maxDeg <= bound + 0.01 && S.maxDeg > 2 && S.maxLean <= 8.2);
  row('38 #wt flick: the letters peak in order (each letter at the same frame or later than the one before, 1 frame of slack) and the last letter peaks later than the first (frames, 60 Hz)', '-', `${S.pf[0]}..${S.pf[S.pf.length - 1]}`, ord && S.pf[S.pf.length - 1] > S.pf[0]);
  const t0 = 0.3 + Math.log((7.2 * 400) / 20) / 7.2; // when the scripted speed reaches exactly 0
  row(`38 #wt: seconds from the speed reaching 0 (${f2(t0)} s) until the last letter is back at rest (must be < 1.5 s), letters or headings still carrying a transform at the end (0), rAF callbacks still queued at the end = the heading loop sleeps (0), style writes in the last 60 frames (0)`, '-', `${f2((S.last + 1) / 60 - t0)} s/${S.restZ}/${S.q}/${S.zc.slice(-60).reduce((a, b) => a + b, 0)}`, (S.last + 1) / 60 - t0 < 1.5 && S.last > 0 && S.restZ === 0 && S.q === 0 && S.zc.slice(-60).reduce((a, b) => a + b, 0) === 0);
  row('38 frame rate: peak scale at 30 Hz against 60 Hz (peak rise, within 10 %), same settle time within 0.15 s', '-', `${f2(S3.maxScale - 1)}/${f2(S.maxScale - 1)} ${f2((S3.last + 1) / 30 - (S.last + 1) / 60)} s`, Math.abs(S3.maxScale - S.maxScale) <= 0.1 * (S.maxScale - 1) && Math.abs((S3.last + 1) / 30 - (S.last + 1) / 60) <= 0.15);
  row('38 About pull-quote under a flick: it moves as one block (the heading carries the transform, no letter does: letters written = 0) up to scale 1.06 and the angle bound (peak scale / peak skew deg)', '-', `${f2(K.pull.z.bs)}/${f2(K.pull.z.bd)}/${K.pull.z.wrSum}`, K.pull.z.bs > 1.03 && K.pull.z.bs <= 1.0601 && K.pull.z.wrSum === 0 && K.pull.z.bd > 0);
  row('41 panel title: stretches under the PANEL speed alone (peak scale > 1.03), and a heading of the page behind does not (peak scale 1)', '-', `${f2(K.pt.z.maxScale)}/${f2(K.wtPanel.z.maxScale)}`, K.pt.z.maxScale > 1.03 && K.wtPanel.z.maxScale === 1 && K.wtPanel.z.last === -1);
  for (const prof of ['desktop', 'desktop1024', 'desktop800', 'desktop1920']) {
    const a = K.lay[prof], b = C.lay[prof], vw = { desktop: 1440, desktop1024: 1024, desktop800: 800, desktop1920: 1920 }[prof];
    row(`39 longest title ("${a.title}") at ${prof}, constant 6,000 px/s (the maximum) for 1.5 s: largest change of the heading box, the next element, panel and document scroll sizes and scroll position (px; must be 0) / widest letter box growth (px, <= 8) / rightmost letter edge against the viewport width ${vw} (px)`, b.maxLay, `${f1(a.maxLay)}/${f2(a.z.maxLean)}/${f2(a.z.maxRight)}`, a.maxLay === 0 && b.maxLay === 0 && a.z.maxScale > 1.05 && a.z.maxLean <= 8.2 && a.z.maxRight <= vw);
  }
  for (const prof of ['desktop', 'desktop800']) { const a = K.layPull[prof]; row(`39 About pull-quote at ${prof}, constant 6,000 px/s: change of the document scroll width and of scrollX (px; must be 0) and the panel scroll sizes (0)`, '-', `${f1(a.z.layD[11])}/${f1(a.z.layD[12])}/${f1(Math.max(a.z.layD[8], a.z.layD[9], a.z.layD[10]))}`, a.z.layD[11] === 0 && a.z.layD[12] === 0 && Math.max(a.z.layD[8], a.z.layD[9], a.z.layD[10]) === 0 && a.z.bs > 1.05); }
  const tyEq = K.wt.z.tyRaw.length === K.wtNo.z.tyRaw.length && K.wt.z.tyRaw.every((v, i) => v === K.wtNo.z.tyRaw[i]);
  row('42 hover wave + stretch together (#wt): every letter\'s `translate` in every frame equals the same hover without scrolling (the stretch never touches it); frames with a letter carrying both (> 0); both gone at rest (0)', '-', `${tyEq}/${K.wt.z.both}/${K.wt.restTr + K.wt.restLive}`, tyEq && K.wt.z.both > 0 && K.wt.restTr === 0 && K.wt.restLive === 0);
  row(`43 20 panel open/close cycles, each closed mid-scroll: pointerenter listeners at load / panel open / after (K1: 5, 6, 5), headings in the page (same at the end), letters or headings with an inline transform (0)`, `${C.cyc.base}/${C.cyc.open}/${C.cyc.after}`, `${K.cyc.base}/${K.cyc.open}/${K.cyc.after} ${K.cyc.heads}h ${K.cyc.styled}`, K.cyc.open === K.cyc.base + 1 && K.cyc.after === K.cyc.base && K.cyc.styled === 0 && K.cyc.heads === C.cyc.heads);
  row('44 phone (390 x 844) with ?lenis=touch (the speed object exists, no fine pointer): letters get a transform under a scripted flick (last frame with one, must be >= 0; M1-TOUCH-STRETCH: a control from before it never does, -1); fine pointer = false', `${C.phoneT.z.last}`, `${K.phoneT.z.last}/${K.phoneT.z.fine}/${K.phoneT.z.haveSp}`, K.phoneT.z.last >= 0 && K.phoneT.z.fine === false && K.phoneT.z.haveSp === true);
  row('44 phone, default (Lenis runs on touch now, so the speed object exists): the stretch runs under a scripted flick (>= 0)', `${C.phone.z.last}`, `${K.phone.z.last}/${K.phone.z.haveSp}`, K.phone.z.last >= 0 && K.phone.z.haveSp === true);
  row('50 phone, default, REAL touch flick (no scripted speed): letters carrying a transform at the peak (> 0), and at rest afterwards (must be 0); page moved (> 100 px)', '-', `${K.real.peak}/${K.real.rest}/${K.real.moved}`, K.real.peak > 0 && K.real.rest === 0 && K.real.moved > 100);
  row('45 reduced motion (OS setting emulated, a stand-in speed object): no transform ever written (must be 0 frames) / with ?motion=full: the stretch runs (> 0) and is gone at rest', '-', `${K.red.z.last}/${K.full.z.last}/${K.full.restTr}`, K.red.z.last === -1 && K.red.z.haveSp && K.full.z.last > 0 && K.full.restTr === 0);
  row('46 ?kinetic=off: no transform ever written (must be 0 frames)', '-', K.off.z.last, K.off.z.last === -1 && K.off.z.haveSp);
  row('49 ?engine=b: the stretch writes no scale or skew under a scripted flick (engine B keeps its own translate3d transforms), and the hash of every letter\'s font-variation-settings + transform over all frames equals the control (engine B is untouched)', C.eb.digest, K.eb.digest, K.eb.z.maxScale === 1 && K.eb.z.maxDeg === 0 && K.eb.z.haveSp && K.eb.digest === C.eb.digest);
  const idleOk2 = (c, k) => k.raf <= c.raf * 1.05 + 2;
  row('47 idle rAF/s, panel, after a scripted scroll (everything at rest)', C.idle.idle.raf, K.idle.idle.raf, idleOk2(C.idle.idle, K.idle.idle));
  row('47 GSAP ticker frames/s, panel, after the scroll', C.idle.idle.ticker, K.idle.idle.ticker, K.idle.idle.ticker <= C.idle.idle.ticker + 2);
  row('47 style attribute writes inside #panel in the 2.5 s once everything is at rest (must not exceed the control)', C.idle.mut, K.idle.mut, K.idle.mut <= C.idle.mut);
  const pf = (x) => x.perf.layout / x.perf.frames, ps = (x) => x.perf.style / x.perf.frames;
  row('48 frame cost during hover (morph + wave) with the flick on #wt, 60 Hz, 3 s: layouts per frame (the stretch must add none: <= the control + 0.05; the absolute number is shown, not limited: the control already has it) / style recalcs per frame (<= control + 0.05)', `${f2(pf(C.perf))}/${f2(ps(C.perf))}`, `${f2(pf(K.perf))}/${f2(ps(K.perf))}`, pf(K.perf) <= pf(C.perf) + 0.05 && ps(K.perf) <= ps(C.perf) + 0.05);
  row('48 style writes by the stretch: most letters written in one frame / mean letters written per frame (info: #wt has 5 letters; limit: no more than the letters of the heading)', '-', `${K.wt.z.wrMax}/${f2(K.wt.z.wrSum / K.wt.N)}`, K.wt.z.wrMax <= 5, false);
}

const kin1 = k1dir && !K2ONLY ? await measureK1(k1dir) : null; const rip = k1dir && !K2ONLY ? { wt: await kinRipple('#wt'), pull: await kinRipple('.px.st.pull') } : null;
const kinC = K2ONLY ? null : await measureKinetic(ctl, true); const kinK = K2ONLY ? null : await measureKinetic(cand); // (after the K1 helpers above: they are consts)
const rows = []; // [check, control, candidate, ok, info]: an info row is printed but never fails
const row = (name, c, k, ok, info = false) => rows.push([name, f1(c), f1(k), ok, info]);
async function report() {
  await browser.close();
  const w = Math.max(...rows.map((x) => x[0].length));
  console.log(`${'check'.padEnd(w)}  ${'control'.padStart(8)}  ${'candidate'.padStart(9)}  verdict`);
  for (const [name, c, k, ok, info] of rows) console.log(`${name.padEnd(w)}  ${c.padStart(8)}  ${k.padStart(9)}  ${info ? (ok ? 'info' : 'info (over limit)') : ok ? 'PASS' : 'FAIL'}`);
  const failed = rows.filter((x) => !x[3] && !x[4]).length;
  console.log(failed ? `FAIL: ${failed} of ${rows.length} checks` : `PASS: ${rows.length} checks`);
  process.exit(failed ? 1 : 0);
}
if (K2ONLY) { const a = await measureK2(ctl); const b = await measureK2(cand); await rowsK2(a, b); await report(); }
for (const [cell, key] of [['desktop home', 'DH'], ['desktop panel', 'DP'], ['phone home', 'PH'], ['phone panel', 'PP']]) {
  const info = key === 'DH'; // shortcut: desktop home is render-bound (about 11 frames/s in software GL) and swings 38 to 50 rAF/s between identical builds, so it is shown, not judged
  row(`1 idle rAF/s, ${cell}`, control['idle' + key].raf, candidate['idle' + key].raf, candidate['idle' + key].raf <= control['idle' + key].raf * 1.05 + 2, info);
  row(`2 GSAP ticker frames/s, ${cell}`, control['idle' + key].ticker, candidate['idle' + key].ticker, candidate['idle' + key].ticker <= control['idle' + key].ticker + 2, info);
}
for (const [cell, key, want] of [['desktop', 'lenisDesktop', true], ['reduced motion', 'lenisReduced', false]]) {
  row(`3 window.lenis present, ${cell}`, control[key], candidate[key], candidate[key] === control[key] && control[key] === want); // the control must also show the expected value
}
row('3 window.lenis present, phone default (M1-TOUCH-STRETCH: on; a control from before it has none, shown only)', control.lenisPhone, candidate.lenisPhone, candidate.lenisPhone === true);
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
row('16 speed handle present on a phone by default (M1-TOUCH-STRETCH; a control from before it has none)', control.speedPhone, candidate.speedPhone, candidate.speedPhone === true);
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

// K1 (P8B-K1-HOVER-WAVE). 22 the morph is unchanged, 23 rest state is pixel-identical, 24 the wave itself (candidate only), 25 idle, 26 layout, 27 reduced motion, 28 the switch, 29 touch, 30 teardown, 31 screen-reader text.
const W = kinK.wt, W3 = kinK.wt30, PU = kinK.pull, PT = kinK.pt, EB = kinK.engB;
const devA = (a, b) => { let w = 0, d = 0, mv = 0; a.vals.forEach((fr, f) => fr.forEach((v, i) => { w = Math.max(w, Math.abs(v[0] - b.vals[f][i][0])); d = Math.max(d, Math.abs(v[1] - b.vals[f][i][1])); mv = Math.max(mv, Math.abs(v[0] - a.vals[0][i][0])); })); return { w, d, mv }; };
for (const [label, k, rw, dd] of [['#wt, 60 Hz, entry + re-entry', 'wt', 700, 57], ['About pull-quote, 30 Hz', 'pull', 540, 32], ['panel title #pt (longest project title), 60 Hz', 'pt', 700, 57]]) {
  // K1-PERF: the morph writes in steps now (the control writes the exact values). Allowed: one step plus 1 % of the axis range (a 0.5 px change of a letter's position also changes its pull a little, and that feeds back)
  const dv = devA(kinK[k], kinC[k]), qn = Math.max(8, Math.ceil((kinK[k].fs * dd * 0.0077) / 0.5)), bw = rw / qn + 0.01 * rw, bd = dd / qn + 0.01 * dd;
  row(`22 ${label}: largest difference of any letter's wght / wdth from the control over all frames (limit ${f1(bw)} / ${f1(bd)} = one step + 1 % of the axis; the morph must have moved wght by > 50; the wave moved letters > 2 % of the font size)`, '-', `${f1(dv.w)}/${f1(dv.d)}`, dv.w <= bw && dv.d <= bd && dv.mv > 50 && kinK[k].maxOff > 0.02 * kinK[k].fs && kinC[k].maxOff === 0);
}
row(`22 #wt with ?engine=b, 60 Hz: hash of every letter's font-variation-settings + transform over all frames (engine B is untouched: must equal the control)`, kinC.engB.digest, kinK.engB.digest, kinK.engB.digest === kinC.engB.digest && kinK.engB.maxOff > 0.02 * kinK.engB.fs && kinC.engB.maxOff === 0);
for (const [label, k] of [['#wt', 'wt'], ['About pull-quote', 'pull'], ['panel title #pt', 'pt']]) {
  // K1-PERF: the morph no longer leaves a residual (the control stops within 0.3 wght / 0.15 wdth of rest, the candidate clears the inline value), so rest is judged against the candidate's OWN never-hovered photo; the control's photo is shown for information
  const self = await pngDiff(kinK[k].png, kinK.still[k]), noise = await pngDiff(kinC.noise[k], kinC[k].png), ctlDiff = await pngDiff(kinK[k].png, kinC[k].png), lvl = Math.max(noise.m, 1) + 1;
  const pix = k !== 'pt'; // the title of a never-hovered panel is photographed mid-reveal (the reveal only advances while the heading loop runs), so for it the DOM test stands in for the photo
  row(`23 ${label} back at rest after the wave: letters with a wave style / with an inline font-variation value (both must be 0: rest is the heading as loaded; the control keeps a residual of up to 0.3 wght)${pix ? ` / pixels that differ from the same heading never hovered (px/max channel level of 255, at most ${lvl}: the control's own two runs differ by ${noise.n} px / ${noise.m}, a faint animated layer)` : ''}; for information, against the control's photo after the same wave: ${ctlDiff.n} px / ${ctlDiff.m}`, `${kinC[k].restLive}/${kinC[k].restFv}`, `${kinK[k].restLive}/${kinK[k].restFv}${pix ? `/${self.n}px/${self.m}` : ''}`, kinK[k].restLive === 0 && kinK[k].restFv === 0 && (!pix || (self.n >= 0 && self.m <= lvl)));
}
const mono = W.first.every((f, i, a) => i === 0 || f > a[i - 1]); // letters further from the entry letter (index order, entry at 0) start later
row('24 #wt ripple: first frame each letter moves (entry letter first, then strictly later outward; 60 Hz)', '-', W.first.join(','), mono && W.first[0] <= 1);
row('24 #wt peak rise in px (6 % of the font size, within 15 %; 60 Hz) and at 30 Hz (within 10 % of 60 Hz)', '-', `${f1(W.maxOff)}/${f1(W3.maxOff)}`, near(W.maxOff, 0.06 * W.fs, 0.15 * 0.06 * W.fs) && rel(W3.maxOff, W.maxOff) <= 0.1);
row('24 #wt settle: seconds until the last letter is back at rest (about 0.8 s after its kick; must be < 2 s: includes the 0.5 s before the re-entry and the ripple), and none still moving after 4 s', '-', `${f1((W.lastLive + 1) / 60)}/${W.live}`, (W.lastLive + 1) / 60 < 2 && W.lastLive > 20 && W.live === 0);
row('24 #wt re-entry mid-wave: largest one-frame jump of any letter (px; 60 Hz, < 4 % of the font size = no restart from zero)', '-', f1(W.maxJump), W.maxJump < 0.04 * W.fs);
const reach = 2.5 * PU.fs, xe = [PU.R[Math.floor(PU.n / 2)], PU.R[Math.floor(PU.n / 2) + 3]], moved = PU.first.filter((f) => f >= 0).length;
row('24 About pull-quote: letters that moved / letters (some, not all) and none further than 2.5 font sizes from either entry letter', '-', `${moved}/${PU.n}`, moved > 2 && moved < PU.n && PU.first.every((f, i) => f < 0 || Math.min(Math.abs(PU.R[i] - xe[0]), Math.abs(PU.R[i] - xe[1])) <= reach + 1));
row('25 idle rAF/s, panel, after a wave and the pointer leaving (control: the same hover, no wave)', kinC.idle.raf, kinK.idle.raf, idleOk(kinC.idle, kinK.idle));
row('25 GSAP ticker frames/s, panel, after the wave', kinC.idle.ticker, kinK.idle.ticker, kinK.idle.ticker <= kinC.idle.ticker + 2);
row('25 style attribute writes inside #panel in the 2.5 s after the heading is at rest and the pointer is away (must not exceed the control)', kinC.mut, kinK.mut, kinK.mut <= kinC.mut);
for (const prof of ['desktop', 'desktop1024', 'desktop800']) {
  const a = kinK.lay[prof], b = kinC.lay[prof];
  row(`26 longest title ("${a.title}") at ${prof}: largest change of the heading box, the next element, panel/document scroll size and scroll position during the wave (px; must be 0) (layout shift, control vs candidate: ${Math.round(b.cls * 1e4) / 1e4} vs ${Math.round(a.cls * 1e4) / 1e4}, shown only: it varies between runs of the same build, the panel shifts by itself)`, b.maxLay, f1(a.maxLay), a.maxLay === 0 && a.maxOff > 0.02 * a.fs && b.maxLay === 0);
}
row('27 reduced motion (OS setting emulated): letters with a wave style while the mouse enters #wt (must be 0)', '-', kinK.reduced.max, kinK.reduced.max === 0);
row('27 reduced motion + ?motion=full: the wave runs (letters with a wave style > 0), none left 3 s later', '-', `${kinK.full.max}/${kinK.full.after}`, kinK.full.max > 0 && kinK.full.after === 0);
row('28 ?kinetic=off: letters with a wave style (must be 0), and pf_kinetic saved', '-', `${kinK.off.max}/${kinK.offStore}`, kinK.off.max === 0 && kinK.offStore === 'off');
row('28 reload without the parameter: still off (must be 0)', '-', kinK.offKept.max, kinK.offKept.max === 0);
row('28 ?kinetic=on: the wave is back (> 0), none left 3 s later, pf_kinetic saved', '-', `${kinK.on.max}/${kinK.on.after}/${kinK.onStore}`, kinK.on.max > 0 && kinK.on.after === 0 && kinK.onStore === 'on');
row('29 a pointerenter with pointerType touch dispatched on #wt of a page that has a mouse (must be 0), then one with pointerType pen (> 0)', '-', `${kinK.synthTouch}/${kinK.synthPen}`, kinK.synthTouch === 0 && kinK.synthPen > 0);
row('29 phone (no hover, no fine pointer): a tap on a heading leaves letters with a wave style (must be 0); matchMedia fine = false', '-', `${kinK.phoneTap}/${kinK.phoneFine}`, kinK.phoneTap === 0 && kinK.phoneFine === false);
row(`29 desktop with a touch screen (matchMedia fine = ${kinK.hybridFine}): a tap on a heading (must be 0), then the mouse on it (> 0 when fine)`, '-', `${kinK.hybridTap}/${kinK.hybridMouse}`, kinK.hybridTap === 0 && (kinK.hybridFine ? kinK.hybridMouse > 0 : kinK.hybridMouse === 0));
row('30 pointerenter listeners on headings: at load / panel open / after 20 open-hover-close cycles (control: none; candidate: 5, 6, 5)', `${kinC.peBase}/${kinC.peOpen}/${kinC.peAfter}`, `${kinK.peBase}/${kinK.peOpen}/${kinK.peAfter}`, kinK.peOpen === kinK.peBase + 1 && kinK.peAfter === kinK.peBase && kinK.peBase > 0 && kinC.peAfter === 0);
row('30 letters with a wave style after those 20 cycles (must be 0)', kinC.peStyled, kinK.peStyled, kinK.peStyled === 0);
row('31 screen-reader text: .sr text and aria-hidden counts of every heading, and the heading markup without style attributes, equal the control after the waves', '-', `${kinK.wt.sr === kinC.wt.sr}/${kinK.wt.html === kinC.wt.html}`, kinK.wt.sr === kinC.wt.sr && kinK.wt.html === kinC.wt.html && !kinK.wt.sr.includes('?'));

// K1-PERF (P8B-K1-PERF). 32 the wave starts in the entry frame, 33 the ripple follows the ideal timing, 34 the morph writes a few cached font-variation values, 35 no more style writes than K1.
const NEED = (name) => row(name, '-', 'needs --k1 <dist of the K1 commit>', false);
if (!kin1) { for (const n of ['32 wave start', '33 ripple accuracy', '34 font-variation steps', '35 style writes']) NEED(n); } else {
  const entry = { wt: 0, wt30: 0, pull: Math.floor(PU.n / 2), pt: 0 }, cs = { wt: W, wt30: W3, pull: PU, pt: PT }, ks = kin1;
  row('32 the entry letter first moves in the entry frame (frame index; #wt 60 Hz / #wt 30 Hz / pull-quote / panel title; K1 control: 1 on each)', ['wt', 'wt30', 'pull', 'pt'].map((k) => ks[k].first[entry[k]]).join('/'), ['wt', 'wt30', 'pull', 'pt'].map((k) => cs[k].first[entry[k]]).join('/'), ['wt', 'wt30', 'pull', 'pt'].every((k) => cs[k].first[entry[k]] === 0));
  for (const [label, key, sel] of [['#wt', 'wt', '#wt'], ['About pull-quote', 'pull', '.px.st.pull']]) {
    const r = rip[key], lim = 0.05 * r.peak;
    row(`33 ${label} ripple: largest error of any letter's offset against the ideal (K1 stepped at 1000 Hz), px, at 60 / 144 Hz (peak rise ${f1(r.peak)} px): must be <= 5 % of the peak and under a third of K1's error`, `${f1(r.k60 * 100) / 100}/${f1(r.k144 * 100) / 100}`, `${f1(r.c60 * 100) / 100}/${f1(r.c144 * 100) / 100}`, r.c60 <= lim && r.c144 <= lim && r.c60 < r.k60 / 3 && r.c144 < r.k144 / 3);
  }
  for (const [label, k, dd] of [['#wt', 'wt', 57], ['About pull-quote', 'pull', 32], ['panel title #pt', 'pt', 57]]) {
    const qn = Math.max(8, Math.ceil((cs[k].fs * dd * 0.0077) / 0.5)); // MOTION.Q_STEP_PX 0.5
    row(`34 ${label}: different font-variation-settings strings written during the run (incl. the empty one; must be <= steps + 2 = ${qn + 2})`, ks[k].distinct, cs[k].distinct, cs[k].distinct <= qn + 2);
  }
  for (const [label, k] of [['#wt', 'wt'], ['About pull-quote', 'pull'], ['panel title #pt', 'pt']]) row(`35 ${label}: style attribute writes in the heading during the run (must not exceed K1)`, ks[k].muts, cs[k].muts, cs[k].muts <= ks[k].muts);
}

{ const a = await measureK2(ctl); const b = await measureK2(cand); await rowsK2(a, b); } // K2 (checks 36 and up), after the K1 rows
await report(); // after the K1 checks, which use the browser too
