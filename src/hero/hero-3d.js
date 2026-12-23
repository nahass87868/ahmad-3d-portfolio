import * as THREE from 'three';
import { createWorld } from '../world/world.js';
/*
 * hero-3d.js — isolated add-on. It never edits script.js, style.css, extras.js, fixes.js or about-photo.js.
 * It only ADDS: one <style>, one <div> inside the hero (canvas + ghost text), and one ring <div>. Nothing existing is renamed or removed.
 *
 * Look and behaviour follow your prototype (portfolio-3d.html): clay letters in two rows, collision physics,
 * a pull toward the cursor, and a ring that reveals the mesh inside it.
 *
 * Switch it all off with ONE flag: HERO3D.enabled = false (or delete the <script src="hero-3d.js"> line in index.html).
 * Flag off, no WebGL, Data Saver on, or the 3D files failing to load: none of the new CSS is applied,
 * so the hero is exactly the hero you had before. Every one of those cases says why in the console.
 *
 * Files it uses: hero-3d-model.js (your portfolio.glb, baked by tools/build-hero-model.py, as base64 text,
 * so it also works when you open index.html straight from disk).
 *
 * P8C-SAYHI-3D: the footer's "Say hi" is the SAME run() a second time (run(THREE, X): X says which region, letters and model), on the world's shared
 * canvas (no second WebGL context). It starts when the footer is within T.FOOT_NEAR of the screen and fetches models/say-hi.glb (tools/build-say-hi-model.py).
 * Same parser, material, lights, physics and touch hold; no portal ring (the hero's alone) and no idle float, so it can rest (nothing drawn at rest). Off: ?sayhi=off.
 */
(() => {
  'use strict';

  /* ══════════════════════════════════════════════════════════════════════════
     FLAGS
     ══════════════════════════════════════════════════════════════════════════ */
  // main.js creates window.__hero3dReady before this module loads, so the loading curtain can wait for the 3D.
  // Every path that ends WITHOUT a running scene must resolve it too, or the curtain would wait for its full time cap.
  const resolveReady = window.__hero3dResolve || (() => {});

  const HERO3D = {
    enabled: true, // MASTER SWITCH. false = this file does nothing at all.
    layout: true, // name on one line, hairlines hidden, 3D cluster under the name. false = 3D only, hero layout untouched.
    pull: true, // desktop: the cluster is pulled toward the cursor
    portal: true, // the ring that reveals the mesh
    touchHold: true, // phones: press and hold on the 3D area, then drag, to move the ring
    model: 'js/hero-3d-model.js',
  };

  /* ══════════════════════════════════════════════════════════════════════════
     TUNABLES — art-direct by editing these numbers
     ══════════════════════════════════════════════════════════════════════════ */
  const T = {
    // ── name ──
    BREAKPOINT: 900, // px. At and above: one line. Below: AHMAD over NAHASS (same breakpoint as your work grid).
    NAME_FIT: 0.92, // how much of the free width the name fills. 1 = touching the page padding; .92 leaves a safe margin
    //                 so the cursor morph (letters widen near the pointer) does not push the ends off screen.
    NAME_ONE_LINE_EM: 6.196, NAME_TWO_LINE_EM: 3.178, // only a first-paint fallback: the page then MEASURES the real name and sets the exact size
    PAGE_PAD: 36, SCROLLBAR_RESERVE: 20, // px

    // ── region the 3D lives in (under the name) ──
    REGION_H_WIDE: 'clamp(300px, 50svh, 540px)',
    REGION_H_NARROW: 'clamp(230px, 34svh, 330px)',
    FILL_W: 0.86, FILL_H: 0.80, // how much of the region the cluster may use (the rest is room for tilt and pull). The camera now frames the real silhouettes, so 0.80 gives the same on-screen size the old 0.74 did

    // ── motion: values from your prototype ──
    PULL: 0.3, // how far a letter is pulled toward the cursor (share of the distance). Higher = stronger.
    FALLOFF: 0.4, // how wide the cursor's influence is, in world units squared
    K: 60, C: 8.5, // spring stiffness and damping of the letters
    LIFT: 0.22, TILT: 0.75, EASE: 0.07, // forward lift, turn toward the cursor, and how smoothly both follow
    FLOAT_Y: 0.012, FLOAT_ROLL: 0.03, // idle float
    // ── lights and exposure: fitted so three 0.186 (physical light units) renders the same as the old r128 look. Scale together to brighten or darken ──
    LIGHT_HEMI: 1.283, LIGHT_KEY: 2.923, LIGHT_RIM: 1.011, EXPOSURE: 1.513,
    THICK: 1, // thickness multiplier. 1 = the modelled depth (the 2026 model is already chunky). 0.7 gives the old, slimmer look
    // ── colliders: built from each letter's real silhouette, so any model collides with its true shape ──
    COLLIDER_CELL: 0.012, // size of one silhouette sample, in world units (0.012 = 4.5 px on the 1200 px reference). Smaller = more exact but slower to build (0.008 is ~1.5x the time)
    COLLIDER_GROW: 1.08, // 1 = circles sit exactly inside the letter (corners can poke out a little); >1 pads them so corners are covered too. Below 1 lets letters visibly sink into each other
    COLLIDER_COVER: 0.97, // stop adding circles once this share of the letter's area is covered
    COLLIDER_MAX: 12, // at most this many circles per letter
    COLLIDER_MIN_R: 0.022, // never make a circle smaller than this (world units)
    IDLE_FPS: 30, // when only the slow idle float is moving, draw this many frames per second. The float drifts ~2 px, so 30 looks identical to 60 at half the GPU cost. 60 = no throttle
    RELAX_PASSES: 300, // on load, overlapping letters are pushed until they just touch
    RELAX_HOME: 0.02, // while pushing, each letter is also pulled this share of the way back to the position you composed, every pass. Keeps the layout the nearest non-overlapping one to yours. 0 = push only
    RELAX_FINISH: 80, // the last passes are pure collision (no pull-back), so the settled layout never overlaps

    // ── ring ──
    OPEN_DIST: 0.42, OPEN_HOLD: 300, // ring opens within this distance of a letter (world units) and stays open this long (ms)
    RING_IDLE: 20, RING_OPEN_MAX: 120, // radius in px when idle and when open (open scales down in small regions)
    RING_FOLLOW: 0.22, RING_EASE: 0.12, // how the ring follows the cursor and opens
    WIRE_INSET: 1, // the mesh circle sits this many px inside the ring line (1 = flush, no gap)

    // ── colours (clay, from your prototype) ──
    CLAY_DARK: '#a8a8a8', CLAY_LIGHT: '#8f8f8d', // letter colour in dark and light mode
    CLAY_TINT: 0.12, // 0–1: how much of your accent colour the clay picks up (0 = pure grey like the prototype)
    ROUGH: 0.85,
    WIRE: '#111111', WIRE_OPACITY: 0.35,
    GHOST_ALPHA: 0.045, // faint PORT / FOLIO behind the letters

    // ── phones ──
    HOLD_MS: 380, HOLD_SLOP_PX: 10, // press this long, without moving more than this, to start the ring
    TOUCH_OFFSET_PX: 80, // the ring sits this far above the finger

    FOV: 30,

    // ── footer "Say hi" (P8C-SAYHI-3D): everything above applies to it too; these only say where its model is and when to fetch it ──
    FOOT_MODEL: 'models/say-hi.glb', // document-relative, built from source/say-hi.glb by tools/build-say-hi-model.py
    FOOT_NEAR: '0px 0px 100% 0px', // IntersectionObserver rootMargin: fetch it when the footer is one screen height below the viewport
    FOOT_TIMEOUT: 20000, // ms: a model that has not arrived by then is dropped (the DOM word stays)
    FOOT_FILL_H: 0.6, // two-column layout only (viewport 1000 px and up): the box then spans the whole contact block (label to note), so the word uses this much of its height instead of FILL_H and keeps its size, with plenty of room above for tilt and pull
  };

  /* Each letter, from your prototype. p: px in the 1200x900 reference image · s: scale · r: rotation in degrees (x, y, z) ·
     k: collision circles [x, y, radius] in letter units. Order: P O R T F O L I O. */
  const LETTERS = [
    { p: [290, 325], s: 1.0, r: [-10, 14, 6], k: [[-0.1, -0.15, 0.1], [-0.1, 0, 0.11], [-0.1, 0.15, 0.11], [0.06, 0.12, 0.13]] },
    { p: [480, 350], s: 1.05, r: [-14, 26, 10], k: [[0, 0, 0.24]] },
    { p: [665, 345], s: 1.0, r: [-8, -16, -9], k: [[-0.1, -0.15, 0.1], [-0.1, 0.05, 0.12], [0, 0.15, 0.12], [0.08, -0.12, 0.12]] },
    { p: [845, 325], s: 1.1, r: [-12, -20, -10], k: [[-0.13, 0.17, 0.1], [0, 0.17, 0.1], [0.13, 0.17, 0.1], [0, -0.05, 0.1], [0, -0.2, 0.08]] },
    { p: [270, 555], s: 1.0, r: [-5, 8, -6], k: [[-0.07, -0.15, 0.09], [-0.07, 0, 0.1], [-0.07, 0.17, 0.1], [0.08, 0.18, 0.09], [0.06, 0.02, 0.08]] },
    { p: [440, 565], s: 1.0, r: [0, 6, 0], k: [[0, 0, 0.24]] },
    { p: [630, 565], s: 1.0, r: [-10, -42, 4], k: [[-0.1, -0.15, 0.1], [-0.1, 0, 0.1], [-0.1, 0.15, 0.1], [0, -0.2, 0.08], [0.1, -0.2, 0.08]] },
    { p: [765, 560], s: 1.05, r: [-5, 55, 0], k: [[0, -0.18, 0.06], [0, 0, 0.06], [0, 0.18, 0.06]] },
    { p: [915, 570], s: 1.12, r: [-5, -15, 8], k: [[0, 0, 0.24]] },
  ];
  const REF_SCALE = 375; // reference px per world unit (the 1200x900 image is 3.2 x 2.4 units)
  /* The footer's letters, in the order tools/build-say-hi-model.py writes them: S A Y H I (SAY over HI, like PORT over FOLIO). Same fields as LETTERS.
     p: the build script prints the letter centres in this reference (x 146 353 569 885 1054 in one row); here SAY and HI are each centred on x = 600.
     k: only used if the silhouette fit throws (fitColliders), so a few plain circles. */
  const SAYHI_LETTERS = [
    { p: [392, 335], s: 1.0, r: [-10, 14, 6], k: [[0, 0, 0.24]] },
    { p: [598, 350], s: 1.05, r: [-14, -22, 8], k: [[0, 0, 0.24]] },
    { p: [810, 340], s: 1.0, r: [-8, 24, -7], k: [[0, 0, 0.24]] },
    { p: [512, 562], s: 1.05, r: [-5, -18, -6], k: [[0, 0, 0.24]] },
    { p: [684, 572], s: 1.12, r: [-5, 38, 5], k: [[0, -0.18, 0.07], [0, 0, 0.07], [0, 0.18, 0.07]] },
  ];

  if (!HERO3D.enabled) { resolveReady(); return; }
  const debug = new URLSearchParams(location.search).get('debug') === '1';
  const status = { state: 'starting', reason: '' };
  window.__hero3d = status;
  const note = (state, reason, level) => {
    status.state = state; status.reason = reason || '';
    if (reason) console[level || 'info']('[hero-3d] ' + state + ': ' + reason);
    const el = document.getElementById('hero3d-status');
    if (el) el.textContent = 'hero-3d: ' + state + (reason ? '\n' + reason : '');
  };
  if (debug) {
    const el = document.createElement('div');
    el.id = 'hero3d-status';
    el.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:95;background:#000c;color:#fff;font:10px/1.4 monospace;padding:6px 8px;white-space:pre;max-width:90vw;pointer-events:none';
    (document.body || document.documentElement).appendChild(el);
    setInterval(() => {
      const h = document.querySelector('.hero'), n = document.getElementById('heroName'), r = document.querySelector('.x-h3d');
      el.textContent = 'hero-3d: ' + status.state + (status.reason ? '\n' + status.reason : '') + '\nviewport ' + innerWidth + 'x' + innerHeight + ' dpr ' + devicePixelRatio +
        '\nhero ' + (h ? h.clientWidth : '-') + 'px · region ' + (r ? Math.round(r.getBoundingClientRect().width) + 'x' + Math.round(r.getBoundingClientRect().height) : 'none') +
        '\nname ' + (n ? getComputedStyle(n).fontSize : '-') + ' · touch ' + (matchMedia('(hover: hover) and (pointer: fine)').matches ? 'no' : 'yes');
    }, 700);
  }

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const TOUCH = !FINE;
  // Phase 5f: on touch the hero draws into the one fixed canvas too. Safety switch: ?canvas=docked forces the old docked canvas (5b path) and is remembered
  // in localStorage pf_canvas; ?canvas=fixed clears it; without a query the stored value is used (same style as ?motion=full). Touch also needs the stable
  // viewport unit 100lvh (the canvas must not change size when the URL bar shows or hides); a browser without it stays docked.
  const canvasMode = (() => {
    let m = null;
    try { m = new URLSearchParams(location.search).get('canvas'); } catch (e) { /* ignore */ }
    try {
      if (m === 'docked') localStorage.setItem('pf_canvas', 'docked');
      else if (m === 'fixed') localStorage.removeItem('pf_canvas');
      else if (m === null) m = localStorage.getItem('pf_canvas');
    } catch (e) { /* storage blocked */ }
    return m;
  })();
  const TOUCH_FIXED = TOUCH && !reduced && canvasMode !== 'docked' && !!(window.CSS && CSS.supports && CSS.supports('height', '100lvh'));
  const FIXED = (FINE && !reduced) || TOUCH_FIXED; // Phase 5c: one fixed full-viewport canvas, the hero draws into its region's rectangle. Reduced motion keeps the docked canvas of 5b.
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const STACK = (() => { // P8H1: the stack view of the works; on by default, ?stack=off | on (remembered in localStorage pf_stack; ?stack=on clears it), like every other 3D switch
    let q = null; try { q = new URLSearchParams(location.search).get('stack'); } catch (e) { /* no URL API */ }
    if (q === 'off') { try { localStorage.setItem('pf_stack', 'off'); } catch (e) { /* storage blocked */ } return false; }
    if (q === 'on') { try { localStorage.removeItem('pf_stack'); } catch (e) { /* storage blocked */ } return true; }
    try { return localStorage.getItem('pf_stack') !== 'off'; } catch (e) { return true; }
  })();

  /* Bail out before touching anything if the 3D cannot work: the site stays exactly as it was. */
  if (navigator.connection && navigator.connection.saveData) { note('skipped', 'Data Saver is on'); resolveReady(); return; }
  try {
    const c = document.createElement('canvas');
    if (!c.getContext('webgl2')) { note('skipped', 'WebGL 2 is not available in this browser'); resolveReady(); return; }
  } catch (e) {
    note('skipped', 'WebGL 2 check threw: ' + e.message); resolveReady();
    return;
  }

  const q = (s, scope = document) => scope.querySelector(s);
  function whenReady(selector, fn) {
    if (q(selector)) return fn();
    const mo = new MutationObserver(() => {
      if (!q(selector)) return;
      mo.disconnect();
      fn();
    });
    mo.observe(root, { childList: true, subtree: true });
    setTimeout(() => mo.disconnect(), 15000);
  }
  const loadScript = (src) =>
    new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = res;
      s.onerror = () => rej(new Error('failed: ' + src));
      document.head.appendChild(s);
    });

  /* ══════════════════════════════════════════════════════════════════════════
     CSS (injected only when everything above says the 3D can run)
     ══════════════════════════════════════════════════════════════════════════ */
  const avail = `(100vw - ${T.PAGE_PAD + T.SCROLLBAR_RESERVE}px)`;
  const layoutCss = `
/* hairlines above and below the name are hidden (not deleted) */
html .hero .px:before, html .hero .px:after { display: none; }

/* name: centred; sized by measurement (see fitName), with a safe margin (NAME_FIT) */
html .hero #heroName { text-align: center; margin-top: auto; }
html .hero .px .w:last-of-type { text-align: center; }
@media (min-width: ${T.BREAKPOINT}px) {
  html .hero #heroName { font-size: var(--x-fs, calc(${avail} * ${T.NAME_FIT} / ${T.NAME_ONE_LINE_EM})); }
  html .hero .px .w { display: inline-block; }
}
@media (max-width: ${T.BREAKPOINT - 1}px) {
  html .hero #heroName { font-size: var(--x-fs, calc(${avail} * ${T.NAME_FIT} / ${T.NAME_TWO_LINE_EM})); }
}
`;
  const regionCss = `
.x-h3d { position: relative; flex: 0 0 auto; height: ${T.REGION_H_NARROW}; margin-bottom: auto;
  -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
@media (min-width: ${T.BREAKPOINT}px) { .x-h3d { height: ${T.REGION_H_WIDE}; } }
.x-h3d canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; pointer-events: none; opacity: 0; transition: ${reduced ? 'none' : 'opacity .8s ease'}; }
.x-h3d.x-on canvas, .x-h3d.x-on .x-ghost { opacity: 1; }
/* desktop (FIXED): the canvas leaves the region and covers the viewport: above the hero text and the ghost like before, under every fixed bar, never takes a click */
.x-world { position: fixed; inset: 0; width: 100%; height: 100%; display: block; z-index: 1; pointer-events: none; opacity: 0; transition: opacity .8s ease; }
.x-world.x-on { opacity: 1; }
/* touch: 100lvh does not change when the URL bar shows or hides (a browser without lvh never gets here: it stays docked) */
.x-world.x-touch { height: 100lvh; }
/* faint PORT / FOLIO behind the letters, as in the prototype */
.x-ghost { opacity: 0; transition: ${reduced ? 'none' : 'opacity .8s ease'}; position: absolute; inset: 0; overflow: hidden; display: flex; flex-direction: column; justify-content: center; align-items: center;
  font-family: var(--font-display); font-weight: 900; line-height: .82; letter-spacing: -.04em; white-space: nowrap; text-transform: uppercase;
  color: var(--x-ghost, rgba(255,255,255,.045)); pointer-events: none; }
.x-h3d-hint { position: absolute; left: 50%; bottom: 4px; transform: translateX(-50%); margin: 0; color: var(--mut);
  white-space: nowrap; pointer-events: none; display: none; transition: opacity .3s; z-index: 2; }
@media (pointer: coarse) { .x-h3d-hint { display: ${reduced ? 'none' : 'block'}; } }
.x-h3d-hint.x-hide { opacity: 0; }
/* the ring: a plain thin line, no glow */
.x-ring { position: fixed; left: 0; top: 0; z-index: 40; pointer-events: none; box-sizing: border-box; border-radius: 50%;
  border: 1.5px solid var(--ink); opacity: 0; transition: ${reduced ? 'none' : 'opacity .25s ease'}; }
/* while the ring is on screen the X/Y read-out would sit inside it */
#cur.x-portal #cx { opacity: 0; }
`;
  let styleEl, region, ringEl, unfix, disposeWorld, planes, planesAsked, stack, stackAsked, torn, theWorld, foot; // planes: Phase 6b works planes (lazy chunk); theWorld and foot: the footer joins the hero's world (P8C)
  function mountDom(hero) {
    styleEl = document.createElement('style');
    styleEl.id = 'hero3d-css';
    styleEl.textContent = (HERO3D.layout ? layoutCss : '') + regionCss;
    document.head.appendChild(styleEl);
    region = document.createElement('div');
    region.className = 'x-h3d';
    region.setAttribute('aria-hidden', 'true'); // decoration: the name stays the real, readable heading
    region.innerHTML = '<div class="x-ghost"><div>Port</div><div>Folio</div></div><canvas></canvas><p class="mono x-h3d-hint">Hold and drag</p>';
    hero.insertBefore(region, q('.hmeta', hero));
    ringEl = document.createElement('div');
    ringEl.className = 'x-ring';
    ringEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ringEl);
  }
  function teardown(why) {
    // Restores the original hero completely.
    if (why) note('stopped', why, 'warn');
    if (unfix) unfix();
    if (styleEl) styleEl.remove();
    if (region) region.remove();
    if (ringEl) ringEl.remove();
    const cur = q('#cur');
    if (cur) cur.classList.remove('x-portal');
    torn = true; if (planes) planes.stop(); // before the world goes: the tiles are DOM images again
    if (stack) stack.stop(); // P8H1: the stack view, same reason
    if (foot) foot.stop(); // the footer's scene, ring and listeners, before the world goes (its DOM word is the fallback)
    if (disposeWorld) disposeWorld(); // last, so the hero is already restored: stops the loop, removes the world's listeners, releases the GL context
  }

  /* The name is sized by MEASURING it, not by assuming font metrics: a hidden copy of the name is laid out at 100px
     with the same font settings, its real width is read, and the font-size that fills the hero's real content width
     (times NAME_FIT, the safe margin) is set on the heading. This holds on any browser, font fallback or odd viewport. */
  let fitKey = '';
  function fitName(force) {
    const hero = q('.hero'), h1 = q('#heroName');
    if (!hero || !h1 || !styleEl || !HERO3D.layout) return;
    const cs = getComputedStyle(hero);
    const avail = hero.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const two = !matchMedia('(min-width: ' + T.BREAKPOINT + 'px)').matches;
    const srEl = q('.sr', h1), text = ((srEl ? srEl.textContent : h1.textContent) || '').trim();
    const key = Math.round(avail) + '|' + two + '|' + text + '|' + (document.fonts && document.fonts.status);
    if (!force && key === fitKey) return;
    if (!(avail > 40) || !text) return;
    const probe = document.createElement('div');
    probe.className = 'px x-probe';
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:fixed;left:-99999px;top:0;visibility:hidden;font-size:100px;width:max-content;max-width:none;margin:0;padding:0;' +
      '--w0:' + (h1.style.getPropertyValue('--w0') || 860) + ';--d0:' + (h1.style.getPropertyValue('--d0') || 68);
    text.split(' ').forEach((word, i, all) => {
      const w = document.createElement('span');
      w.className = 'w';
      for (const ch of word) { const l = document.createElement('span'); l.className = 'l'; l.textContent = ch; w.appendChild(l); }
      probe.appendChild(w);
      if (i < all.length - 1) probe.appendChild(document.createTextNode(' '));
    });
    document.body.appendChild(probe);
    const width = two ? Math.max(...Array.from(probe.querySelectorAll('.w')).map((e) => e.getBoundingClientRect().width)) : probe.getBoundingClientRect().width;
    probe.remove();
    if (!(width > 0)) return;
    fitKey = key;
    h1.style.setProperty('--x-fs', ((avail * T.NAME_FIT) / (width / 100)).toFixed(2) + 'px');
    status.nameFit = { avail: Math.round(avail), emWidth: +(width / 100).toFixed(3), two };
  }
  function watchName(hero) {
    const go = () => fitName(false);
    fitName(true);
    if (document.fonts) document.fonts.ready.then(() => fitName(true));
    new ResizeObserver(go).observe(hero);
    matchMedia('(min-width: ' + T.BREAKPOINT + 'px)').addEventListener('change', go);
    const h1 = q('#heroName');
    if (h1) new MutationObserver(() => fitName(true)).observe(h1, { attributes: true, attributeFilter: ['data-split'], childList: true }); // when the page splits the name into letters
    addEventListener('load', go);
  }



  /* ══════════════════════════════════════════════════════════════════════════
     3D
     ══════════════════════════════════════════════════════════════════════════ */
  function run(THREE, X) { // X = { region, ringEl, letters, buf?, foot?, world?, fail? }: the hero, or (foot) the footer's second instance on the hero's world
    const FOOT = !!X.foot, region = X.region, ringEl = X.ringEl, LETTERS = X.letters; // these three shadow the module's hero ones
    const wide = matchMedia('(min-width: 1000px)'); // the same query as css/style.css: the footer's box is beside the contact column
    const PORTAL = !FOOT; // the ring that shows the wireframe belongs to the hero; the footer's "Say hi" has none (X.ringEl is then an unattached stand-in, so the shared code needs no null checks)
    let dead = false;
    const offs = []; // what stop() undoes (the hero lives as long as the page and never stops)
    const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); offs.push(() => t.removeEventListener(type, fn, o)); };
    const bail = (why) => (FOOT ? X.fail(why) : teardown(why)); // a footer failure never takes the hero down
    const canvas = FOOT ? X.world.renderer.domElement : q('canvas', region);
    if (FIXED && !FOOT) { // the canvas leaves the region before the renderer is made; teardown() puts everything back
      canvas.classList.add('x-world'); if (TOUCH_FIXED) canvas.classList.add('x-touch'); document.body.appendChild(canvas);
      unfix = () => { removeEventListener('scroll', onScroll); removeEventListener('load', resize); canvas.remove(); };
    }
    const ghost = q('.x-ghost', region);
    const hint = q('.x-h3d-hint', region);
    const cur = q('#cur');
    const world = X.world || createWorld(canvas, FIXED); // the world owns the renderer, the one rAF loop, the pause rules and the quality presets (src/world/world.js)
    if (!FOOT) { disposeWorld = world.dispose; theWorld = world; }
    const renderer = world.renderer;
    THREE.ColorManagement.enabled = false; // keeps r128-style colour so the hero looks exactly as before (set before any colour is made)
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = T.EXPOSURE;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(T.FOV, 1, 0.1, 50);

    // lights exactly as in the prototype
    scene.add(new THREE.HemisphereLight(0xffffff, 0x303040, T.LIGHT_HEMI));
    const key = new THREE.DirectionalLight(0xffffff, T.LIGHT_KEY); key.position.set(-2, 3, 4); scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, T.LIGHT_RIM); rim.position.set(3, -1, 2); scene.add(rim);

    /* ── read the model: plain positions + normals + indices, so no loader library is needed ── */
    function parseGLB(buf) {
      const dv = new DataView(buf), jl = dv.getUint32(12, true);
      const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl)));
      const bin = 20 + jl + 8, TY = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }, N = { SCALAR: 1, VEC3: 3 };
      const read = (i) => {
        const a = json.accessors[i], v = json.bufferViews[a.bufferView], C = TY[a.componentType];
        const o = bin + (v.byteOffset || 0) + (a.byteOffset || 0);
        return new C(buf.slice(o, o + a.count * N[a.type] * C.BYTES_PER_ELEMENT));
      };
      return json.nodes.map((n) => {
        const p = json.meshes[n.mesh].primitives[0], g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(read(p.attributes.POSITION), 3));
        g.setAttribute('normal', new THREE.BufferAttribute(read(p.attributes.NORMAL), 3));
        g.setIndex(new THREE.BufferAttribute(read(p.indices), 1));
        return g;
      });
    }
    const geos = parseGLB(X.buf || Uint8Array.from(atob(window.__HERO3D_GLB__), (c) => c.charCodeAt(0)).buffer);
    if (geos.length !== LETTERS.length) throw new Error('expected ' + LETTERS.length + ' letters, found ' + geos.length);

    /* ── materials: one clay for every letter; the mesh overlay is clipped to the ring by a fragment discard ── */
    const U = { uCur: { value: new THREE.Vector3(-999, -999, 0) } };
    const clay = new THREE.MeshStandardMaterial({ color: 0xa8a8a8, roughness: T.ROUGH, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const wireMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(T.WIRE), wireframe: true, transparent: true, opacity: T.WIRE_OPACITY, depthWrite: false });
    wireMat.onBeforeCompile = (sh) => {
      sh.uniforms.uCur = U.uCur;
      sh.fragmentShader = 'uniform vec3 uCur;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n if(distance(gl_FragCoord.xy,uCur.xy)>uCur.z) discard;');
    };

    const d2r = Math.PI / 180;
    const P = [], wires = [];

    /* Colliders from the letter's real shape. The letter is projected onto the screen plane in its rest pose (same
       rotation order and scale as the scene), filled into a grid, holes closed (nothing slots into a counter), and covered
       with the largest inscribed circles first (medial-axis cover). Returns circles as [x, y, r] in the units circ() expects,
       plus the silhouette's bounding box. */
    function fitColliders(geo, f) {
      const pos = geo.attributes.position.array, idx = geo.index.array;
      const el = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(f.r[0] * d2r, f.r[1] * d2r, f.r[2] * d2r, 'YXZ')).elements;
      const n = pos.length / 3, X = new Float32Array(n), Y = new Float32Array(n);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < n; i++) {
        const vx = pos[i * 3], vy = pos[i * 3 + 1], vz = pos[i * 3 + 2];
        X[i] = f.s * (el[0] * vx + el[4] * vy + el[8] * vz); Y[i] = f.s * (el[1] * vx + el[5] * vy + el[9] * vz);
        x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]);
      }
      const cell = T.COLLIDER_CELL, gw = Math.ceil((x1 - x0) / cell) + 4, gh = Math.ceil((y1 - y0) / cell) + 4;
      const u = (x) => (x - x0) / cell + 2, v = (y) => (y - y0) / cell + 2; // grid coordinates, 2 cells of padding
      const grid = new Uint8Array(gw * gh);
      for (let t = 0; t < idx.length; t += 3) { // fill the projected front faces (a closed mesh's silhouette is the union of them; side walls a tilt reveals are front faces too)
        const a = idx[t], b = idx[t + 1], c = idx[t + 2];
        const ax = u(X[a]), ay = v(Y[a]), bx = u(X[b]), by = v(Y[b]), cx = u(X[c]), cy = v(Y[c]);
        const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
        if (den < -1e-9) continue; // back face
        const i0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), i1 = Math.min(gw - 1, Math.ceil(Math.max(ax, bx, cx)));
        const j0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), j1 = Math.min(gh - 1, Math.ceil(Math.max(ay, by, cy)));
        if (den < 1e-9) { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) grid[j * gw + i] = 1; continue; } // edge-on sliver: mark its cells
        const a1 = (by - cy) / den, b1 = (cx - bx) / den, c1 = -(a1 * cx + b1 * cy); // barycentric weights are linear in the cell centre
        const a2 = (cy - ay) / den, b2 = (ax - cx) / den, c2 = -(a2 * cx + b2 * cy);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const px = i + 0.5, py = j + 0.5, w1 = a1 * px + b1 * py + c1, w2 = a2 * px + b2 * py + c2;
          if (w1 >= -0.05 && w2 >= -0.05 && 1 - w1 - w2 >= -0.05) grid[j * gw + i] = 1; // a little slack so thin walls never leave gaps
        }
      }
      // close holes: whatever the outside cannot reach is part of the letter. (The grid has 2 cells of padding, so cell 0 is outside.)
      const N = gw * gh, out = new Uint8Array(N), stack = new Int32Array(N);
      let sp = 0; stack[sp++] = 0; out[0] = 1;
      while (sp) {
        const q = stack[--sp], qi = q % gw;
        if (qi > 0 && !out[q - 1] && !grid[q - 1]) { out[q - 1] = 1; stack[sp++] = q - 1; }
        if (qi < gw - 1 && !out[q + 1] && !grid[q + 1]) { out[q + 1] = 1; stack[sp++] = q + 1; }
        if (q >= gw && !out[q - gw] && !grid[q - gw]) { out[q - gw] = 1; stack[sp++] = q - gw; }
        if (q < N - gw && !out[q + gw] && !grid[q + gw]) { out[q + gw] = 1; stack[sp++] = q + gw; }
      }
      let area = 0;
      const shape = [];
      for (let q = 0; q < N; q++) if (!out[q]) { grid[q] = 1; area++; shape.push(q); }
      // distance to the outside (two-pass chamfer, in cells). Border cells are outside, so the loops can skip them.
      const dt = new Float32Array(N);
      for (let q = 0; q < N; q++) dt[q] = grid[q] ? 1e6 : 0;
      const D = 1.4142;
      for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) {
        const q = j * gw + i;
        if (dt[q]) dt[q] = Math.min(dt[q], dt[q - 1] + 1, dt[q - gw] + 1, dt[q - gw - 1] + D, dt[q - gw + 1] + D);
      }
      for (let j = gh - 2; j >= 1; j--) for (let i = gw - 2; i >= 1; i--) {
        const q = j * gw + i;
        if (dt[q]) dt[q] = Math.min(dt[q], dt[q + 1] + 1, dt[q + gw] + 1, dt[q + gw + 1] + D, dt[q + gw - 1] + D);
      }
      // largest circle first; each one covers the cells inside it; stop when enough of the letter is covered
      shape.sort((m, n) => dt[n] - dt[m]); // candidate centres, deepest first (one sort, then a single pass over the list)
      const covered = new Uint8Array(N), c = Math.max(0.2, Math.abs(Math.cos(f.r[1] * d2r)));
      const k = []; let left = area, next = 0;
      while (k.length < T.COLLIDER_MAX && left > area * (1 - T.COLLIDER_COVER)) {
        while (next < shape.length && covered[shape[next]]) next++;
        if (next >= shape.length) break;
        const best = shape[next], bd = dt[best], r = (bd - 0.5) * cell * T.COLLIDER_GROW;
        if (r < T.COLLIDER_MIN_R) break;
        const bi = best % gw, bj = (best - bi) / gw, rc = r / cell + 0.5;
        for (let j = Math.max(0, Math.floor(bj - rc)); j <= Math.min(gh - 1, Math.ceil(bj + rc)); j++) for (let i = Math.max(0, Math.floor(bi - rc)); i <= Math.min(gw - 1, Math.ceil(bi + rc)); i++) {
          const q = j * gw + i;
          if (!covered[q] && (i - bi) * (i - bi) + (j - bj) * (j - bj) <= rc * rc) { covered[q] = 1; if (grid[q]) left--; }
        }
        const wx = x0 + (bi - 2 + 0.5) * cell, wy = y0 + (bj - 2 + 0.5) * cell;
        k.push([wx / (f.s * c), wy / f.s, r / f.s]); // back into the "letter units" circ() multiplies by scale and cos(ry)
      }
      if (!k.length) throw new Error('no circles');
      return { k, bb: [x0, x1, y0, y1] };
    }
    LETTERS.forEach((f, i) => {
      const geo = geos[i];
      geo.scale(1, T.THICK, 1); geo.rotateX(Math.PI / 2); geo.center(); // chunkier, stand upright (letter up was -Z), pivot at its centre
      const solid = new THREE.Mesh(geo, clay);
      const grp = new THREE.Group();
      grp.add(solid);
      if (PORTAL) { const wire = new THREE.Mesh(geo, wireMat); wire.renderOrder = 1; wires.push(wire); grp.add(wire); } // the footer has no ring, so no wire pass
      let fit = null;
      try { fit = fitColliders(geo, f); } catch (err) { console.warn('[hero-3d] colliders for letter ' + i + ' fell back to the table:', err.message); }
      const kk = fit ? fit.k : f.k;
      const x = (f.p[0] - 600) / REF_SCALE, y = (450 - f.p[1]) / REF_SCALE;
      grp.scale.setScalar(f.s);
      grp.rotation.set(f.r[0] * d2r, f.r[1] * d2r, f.r[2] * d2r, 'YXZ');
      scene.add(grp);
      P.push({ g: grp, pos: new THREE.Vector2(x, y), home: new THREE.Vector2(x, y), vel: new THREE.Vector2(), r: grp.rotation.clone(),
        ry: f.r[1] * d2r, s: f.s, k: kk, cc: new Float64Array(kk.length * 3), bb: fit ? fit.bb : null, inf: 0, ro: new THREE.Vector3(), z: 0 });
    });

    /* ── 2D collision physics in the screen plane (circle colliders), straight from the prototype ── */
    // circles are written in place as flat [x, y, r, x, y, r, ...] (no allocation: arrays built per pass caused GC stutter on phones)
    // it also records the letter's reach (br) from where it stood when the circles were built (cx, cy): collide() skips pairs too far apart to touch
    const circ = (p) => {
      const c = Math.cos(p.ry), o = p.cc; let br = 0;
      for (let i = 0; i < p.k.length; i++) {
        const k = p.k[i], ox = k[0] * p.s * c, oy = k[1] * p.s, r = k[2] * p.s;
        o[i * 3] = p.pos.x + ox; o[i * 3 + 1] = p.pos.y + oy; o[i * 3 + 2] = r;
        br = Math.max(br, Math.sqrt(ox * ox + oy * oy) + r);
      }
      p.br = br; p.cx = p.pos.x; p.cy = p.pos.y;
      return o;
    };
    function collide(vel) {
      for (let i = 0; i < P.length; i++) circ(P[i]); // circles built once per pass
      for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
        const A = P[a], B = P[b], ca = A.cc, cb = B.cc;
        const px = B.cx - A.cx, py = B.cy - A.cy, reach = A.br + B.br + 0.006;
        if (px * px + py * py > reach * reach) continue; // too far apart for any of their circles to touch
        for (let ui = 0; ui < ca.length; ui += 3) for (let vi = 0; vi < cb.length; vi += 3) {
          let dx = cb[vi] - ca[ui], dy = cb[vi + 1] - ca[ui + 1], d = Math.hypot(dx, dy);
          const m = ca[ui + 2] + cb[vi + 2] + 0.006;
          if (d < m) {
            if (d < 1e-6) { dx = 1; dy = 0; d = 1; }
            const nx = dx / d, ny = dy / d, o = (m - d) / 2;
            A.pos.x -= nx * o; A.pos.y -= ny * o; B.pos.x += nx * o; B.pos.y += ny * o;
            if (vel) {
              const vn = (B.vel.x - A.vel.x) * nx + (B.vel.y - A.vel.y) * ny;
              if (vn < 0) { const j = -vn * 0.65; A.vel.x -= nx * j; A.vel.y -= ny * j; B.vel.x += nx * j; B.vel.y += ny * j; }
            }
          }
        }
      }
    }
    // overlaps from the reference image are pushed apart until letters just touch; the weak pull-back keeps every letter as close to its composed position as it can be
    const ref = P.map((p) => p.pos.clone());
    for (let i = 0; i < T.RELAX_PASSES; i++) {
      collide(false);
      if (i < T.RELAX_PASSES - T.RELAX_FINISH) P.forEach((p, n) => { p.pos.x += (ref[n].x - p.pos.x) * T.RELAX_HOME; p.pos.y += (ref[n].y - p.pos.y) * T.RELAX_HOME; });
    }
    P.forEach((p) => p.home.copy(p.pos));

    // bounds of the settled cluster (from the colliders), used to fit the camera to any region shape
    let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
    P.forEach((p) => {
      const c = circ(p);
      for (let i = 0; i < c.length; i += 3) { const x = c[i], y = c[i + 1], r = c[i + 2]; bx0 = Math.min(bx0, x - r); bx1 = Math.max(bx1, x + r); by0 = Math.min(by0, y - r); by1 = Math.max(by1, y + r); }
      if (p.bb) { bx0 = Math.min(bx0, p.pos.x + p.bb[0]); bx1 = Math.max(bx1, p.pos.x + p.bb[1]); by0 = Math.min(by0, p.pos.y + p.bb[2]); by1 = Math.max(by1, p.pos.y + p.bb[3]); }
    });
    const cw = bx1 - bx0, ch = by1 - by0, ccx = (bx0 + bx1) / 2, ccy = (by0 + by1) / 2;

    /* ── colours follow your mode + scheme: clay picks up a little of the accent ── */
    const css = (n) => getComputedStyle(root).getPropertyValue(n).trim();
    const clayTarget = new THREE.Color(), tmp = new THREE.Color();
    function readTheme() {
      const light = root.dataset.theme === 'light';
      const acc = css('--acc') || '#d4663a';
      clayTarget.set(light ? T.CLAY_LIGHT : T.CLAY_DARK).lerp(tmp.set(acc), T.CLAY_TINT);
      tmp.set(acc);
      region.style.setProperty('--x-ghost', light ? 'rgba(20,19,16,' + T.GHOST_ALPHA + ')' : 'rgba(255,255,255,' + T.GHOST_ALPHA + ')');
      S.force = true;
      wake();
    }
    clay.color.copy(clayTarget.set(root.dataset.theme === 'light' ? T.CLAY_LIGHT : T.CLAY_DARK)); // first paint; readTheme tints it
    let themeRaf = 0;
    const themeMo = new MutationObserver(() => { if (!themeRaf) themeRaf = requestAnimationFrame(() => { themeRaf = 0; if (!dead) readTheme(); }); });
    themeMo.observe(root, { attributes: true, attributeFilter: ['data-theme', 'style'] });

    /* ── state ── */
    const S = { w: 1, h: 1, dpr: Math.min(devicePixelRatio || 1, world.quality.dpr), vW: 3.2, vH: 2.4,
      last: 0, acc: 0, ema: 16, slow: 0, drawn: 0, calm: false, force: false };
    // pointer in region pixels (mx,my = -999 means "no pointer"); cx,cy = the ring's smoothed position; rr/tr = ring radius and its target
    const I = { px: -999, py: -999, mx: -999, my: -999, wx: 0, wy: 0, cx: -999, cy: -999, rr: T.RING_IDLE, openT: -1e9, inside: false };
    const ringOpenR = () => clamp(S.h * 0.3, 60, T.RING_OPEN_MAX);
    let rect = FIXED ? { left: 0, top: 0, width: 1, height: 1 } : region.getBoundingClientRect(); // FIXED: the region in viewport px, from the cache below
    const V = { w: 1, h: 1, dpr: 0 }; // FIXED: the canvas is the viewport (CSS px)
    if (FOOT) { const sz = renderer.getSize(new THREE.Vector2()); V.w = sz.x; V.h = sz.y; V.dpr = S.dpr = renderer.getPixelRatio(); } // joins the canvas as the hero left it (pixel ratio included): measure() reallocates the buffer only on a real change
    let pageLeft = 0, pageTop = 0; // FIXED: the region's place in the page, read once per resize so no frame asks the layout for it

    function measure() { // FIXED. Runs from the ResizeObserver, where the layout is clean
      const r = region.getBoundingClientRect();
      pageLeft = r.left + scrollX; pageTop = r.top + scrollY;
      rect.width = S.w = Math.max(1, r.width); rect.height = S.h = Math.max(1, r.height);
      const vw = TOUCH_FIXED ? canvas.clientWidth : root.clientWidth, vh = TOUCH_FIXED ? canvas.clientHeight : root.clientHeight; // touch: the canvas' own stable size (100lvh), so the URL bar never resizes the buffer
      if (V.w !== vw || V.h !== vh || V.dpr !== S.dpr) { // only a real viewport or pixel-ratio change reallocates the big buffer
        V.w = vw; V.h = vh; V.dpr = S.dpr;
        renderer.setPixelRatio(S.dpr); renderer.setSize(V.w, V.h, false);
      }
      place(); if (!FOOT) setView(seen()); // the footer's view comes from its IntersectionObserver
    }
    function place() { // the scroll offset is not a layout query. The footer sits far down a page whose height changes (grid filters, images), so it reads its box fresh, once per drawn frame
      if (FOOT) { const r = region.getBoundingClientRect(); rect.left = r.left; rect.top = r.top; return; }
      rect.left = pageLeft - scrollX; rect.top = pageTop - scrollY;
    }
    function seen() { return rect.top < V.h && rect.top + S.h > 0; }
    function setView(v) { // FIXED: decided from the cached rectangle, so it is right in the same frame as the scroll (no observer delay)
      if (v === layer.inView) return;
      layer.view(v); // the world records it, tells layer.visible() and hides the fixed canvas when nothing is in view
    }
    function onScroll() { if (FOOT) { S.force = true; wake(); return; } place(); setView(seen()); S.force = true; wake(); } // wake() does nothing while the footer is off screen
    function resize() {
      if (dead) return;
      if (FIXED) measure();
      else {
        rect = region.getBoundingClientRect();
        S.w = Math.max(1, rect.width); S.h = Math.max(1, rect.height);
        renderer.setPixelRatio(S.dpr); renderer.setSize(S.w, S.h, false);
      }
      const aspect = S.w / S.h;
      camera.aspect = aspect;
      const fillH = FOOT && wide.matches ? T.FOOT_FILL_H : T.FILL_H; // the footer's word beside the contact column (see T.FOOT_FILL_H)
      S.vH = Math.max(ch / fillH, cw / (T.FILL_W * aspect)); // the cluster fills the region, whatever its shape
      S.vW = S.vH * aspect;
      camera.position.set(ccx, ccy, S.vH / 2 / Math.tan((T.FOV / 2) * d2r));
      camera.updateProjectionMatrix();
      const fs = Math.min(S.h * 0.5, (S.w * 0.9) / 3.1);
      if (ghost) ghost.style.fontSize = fs + 'px';
      S.force = true;
      wake();
    }
    function setPointer(clientX, clientY) {
      I.px = clientX; I.py = clientY;
      if (I.cx < -900) { I.cx = clientX; I.cy = clientY; }
    }
    function derivePointer() { // region coordinates from the stored client position: stays right when the page scrolls under a still pointer
      if (I.px < -900) { I.mx = I.my = -999; I.inside = false; return; }
      I.mx = I.px - rect.left; I.my = I.py - rect.top;
      I.wx = camera.position.x + (I.mx / S.w * 2 - 1) * S.vW / 2;
      I.wy = camera.position.y - (I.my / S.h * 2 - 1) * S.vH / 2;
      I.inside = I.mx >= 0 && I.my >= 0 && I.mx <= S.w && I.my <= S.h;
    }
    const hideUi = () => { ringEl.style.opacity = 0; if (cur) cur.classList.remove('x-portal'); }; // gives the site's cursor label back
    const clearPointer = () => { I.px = I.py = -999; I.mx = I.my = -999; I.inside = false; hideUi(); wake(); };

    /* ── input ── */
    if (FINE && !reduced) {
      on(window, 'pointermove', (e) => { if (e.pointerType !== 'mouse') return; setPointer(e.clientX, e.clientY); wake(); }, { passive: true });
      on(window, 'pointerdown', (e) => { if (e.pointerType === 'mouse') setPointer(e.clientX, e.clientY); }, { passive: true });
      on(root, 'mouseleave', clearPointer);
    }
    const hold = { timer: 0, on: false, id: -1, sx: 0, sy: 0 };
    if (TOUCH && HERO3D.touchHold && !reduced) {
      let used = false;
      try { used = sessionStorage.getItem('hero3d_hint') === '1'; } catch (e) { /* private mode */ }
      if (used && hint) hint.classList.add('x-hide');
      // the ring is held above the finger and kept fully inside the frame (both directions)
      const place = (e) => {
        const r = region.getBoundingClientRect(), rr = Math.min(ringOpenR(), r.width / 2, r.height / 2);
        const x = clamp(e.clientX - r.left, rr, Math.max(r.width - rr, r.width / 2));
        const y = clamp(e.clientY - r.top - T.TOUCH_OFFSET_PX, rr, Math.max(r.height - rr, r.height / 2));
        setPointer(r.left + x, r.top + y);
      };
      const end = () => { clearTimeout(hold.timer); hold.on = false; hold.id = -1; clearPointer(); };
      region.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'touch' || world.frozen()) return;
        hold.id = e.pointerId; hold.sx = e.clientX; hold.sy = e.clientY;
        clearTimeout(hold.timer);
        hold.timer = setTimeout(() => {
          hold.on = true; place(e); // the first position is where the finger rests
          if (navigator.vibrate) navigator.vibrate(10);
          if (hint) hint.classList.add('x-hide'); // the hint disappears as soon as the hold starts, and stays gone this session
          try { sessionStorage.setItem('hero3d_hint', '1'); } catch (err) { /* ignore */ }
          wake();
        }, T.HOLD_MS);
      }, { passive: true });
      region.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'touch' || e.pointerId !== hold.id) return;
        if (hold.on) { place(e); wake(); }
        else if (Math.hypot(e.clientX - hold.sx, e.clientY - hold.sy) > T.HOLD_SLOP_PX) clearTimeout(hold.timer); // moved early: it is a scroll
      }, { passive: true });
      // Once the hold has started, dragging moves the ring instead of scrolling. Before it starts, scrolling is untouched.
      region.addEventListener('touchmove', (e) => { if (hold.on) e.preventDefault(); }, { passive: false });
      ['pointerup', 'pointercancel'].forEach((n) => region.addEventListener(n, (e) => { if (e.pointerType === 'touch') end(); }));
      region.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    /* ── physics step (fixed 1/120 s), straight from the prototype ── */
    function step(dt) {
      P.forEach((p) => {
        const dx = I.wx - p.home.x, dy = I.wy - p.home.y;
        const inf = reduced || !HERO3D.pull || I.mx < -900 || !(FINE || hold.on) ? 0 : Math.exp(-(dx * dx + dy * dy) / T.FALLOFF);
        p.inf = inf;
        const tx = p.home.x + dx * T.PULL * inf, ty = p.home.y + dy * T.PULL * inf;
        p.vel.x += (T.K * (tx - p.pos.x) - T.C * p.vel.x) * dt; p.vel.y += (T.K * (ty - p.pos.y) - T.C * p.vel.y) * dt;
        p.pos.x += p.vel.x * dt; p.pos.y += p.vel.y * dt;
      });
      for (let i = 0; i < 3; i++) collide(i === 0);
    }

    /* ── loop: the world runs the rAF and applies the pause rules (tab hidden, panel open, hero off screen) ── */
    function wake() { layer.wake(); }
    function frame(now) {
      // calm = only the idle float is moving: skip frames until 1/IDLE_FPS has passed (3 ms slack for rAF jitter)
      if (S.calm && !S.force && now - S.drawn < 1000 / T.IDLE_FPS - 3) { wake(); return; }
      try { tick(now); } catch (err) { bail('runtime error: ' + (err && err.message)); }
    }
    function tick(now) {
      S.force = false; S.drawn = now;
      const wasCalm = S.calm;
      if (FIXED) place(); else rect = region.getBoundingClientRect(); // read fresh: the hero can shift when the web font arrives (FIXED: the ResizeObserver re-measures it)
      derivePointer();
      const t = now / 1000, off = world.frozen(); // frozen here only on a forced repaint (theme, resize): the world calls no other frame while a panel is open
      const gap = S.last ? now - S.last : 16; // ms since the last frame
      S.acc += Math.min(gap / 1000, 3 / 120); S.last = now; // never more than 3 physics steps in one frame
      if (!off && !reduced) while (S.acc >= 1 / 120) { step(1 / 120); S.acc -= 1 / 120; }
      else S.acc = 0;

      // theme: clay eases toward the current colour
      const colourBusy = Math.abs(clay.color.r - clayTarget.r) + Math.abs(clay.color.g - clayTarget.g) + Math.abs(clay.color.b - clayTarget.b) > 0.003;
      if (colourBusy && !reduced) clay.color.lerp(clayTarget, 0.12);
      else clay.color.copy(clayTarget);

      // the ring opens while the cursor is near any letter (covers holes and gaps) and stays open a moment after leaving
      const near = !reduced && I.mx > -900 && P.some((p) => Math.hypot(I.wx - p.pos.x, I.wy - p.pos.y) < T.OPEN_DIST);
      if (near && HERO3D.portal && !off) I.openT = now;
      const target = now - I.openT < T.OPEN_HOLD ? ringOpenR() : T.RING_IDLE;
      I.rr += (target - I.rr) * T.RING_EASE;
      const px = I.mx + rect.left, py = I.my + rect.top;
      if (I.mx > -900) { I.cx += (px - I.cx) * T.RING_FOLLOW; I.cy += (py - I.cy) * T.RING_FOLLOW; }
      const showRing = PORTAL && !reduced && HERO3D.portal && !off && I.mx > -900 && (TOUCH ? hold.on : I.inside);
      ringEl.style.opacity = showRing ? 1 : 0;
      if (showRing) {
        ringEl.style.width = ringEl.style.height = I.rr * 2 + 'px';
        ringEl.style.transform = 'translate(' + (I.cx - I.rr) + 'px,' + (I.cy - I.rr) + 'px)';
      }
      if (cur) cur.classList.toggle('x-portal', showRing && FINE);
      // mesh circle, in canvas pixels (gl_FragCoord origin is the canvas' bottom-left, whatever the viewport). FIXED: the canvas is the viewport, so the origin is 0,0 and the height is the viewport's
      const dpr = renderer.getPixelRatio(), wr = showRing ? Math.max(0, I.rr - T.WIRE_INSET) : 0;
      const ox = FIXED ? 0 : rect.left, oy = FIXED ? 0 : rect.top, ch = FIXED ? V.h : rect.height;
      U.uCur.value.set((I.cx - ox) * dpr, (ch - (I.cy - oy)) * dpr, wr * dpr);
      wires.forEach((w) => { w.visible = wr > 0; }); // no mesh pass at all while the ring is idle

      P.forEach((p, i) => {
        const dx = I.wx - p.pos.x, dy = I.wy - p.pos.y, inf = p.inf;
        p.z += (inf * T.LIFT - p.z) * T.EASE;
        p.ro.x += (-dy * T.TILT * inf - p.ro.x) * T.EASE; p.ro.y += (dx * T.TILT * inf - p.ro.y) * T.EASE;
        const fy = reduced || FOOT ? 0 : Math.sin(t * 0.9 + i * 1.3) * T.FLOAT_Y, fr = reduced || FOOT ? 0 : Math.sin(t * 0.7 + i) * T.FLOAT_ROLL; // the footer has no idle float: it can come to rest
        p.g.position.set(p.pos.x, p.pos.y + fy, p.z);
        p.g.rotation.set(p.r.x + p.ro.x, p.r.y + p.ro.y, p.r.z + fr);
      });
      if (FIXED) world.renderRegion(scene, camera, rect.left, rect.top, S.w, S.h); else renderer.render(scene, camera);
      if (FOOT && !shown) { shown = true; region.classList.add('x-on'); } // the DOM word gives way once the first frame is drawn
      if (FIXED && !FOOT && STACK && !stackAsked) { stackAsked = true; Promise.all([import('../works/stack.js'), import('../works/planes.js')]).then(([s, p]) => { if (!torn) stack = s.startStack(world, THREE, p.FEEL); }).catch(() => {}); } // P8H1, unless ?stack=off
      if (FIXED && !FOOT && !planesAsked) { planesAsked = true; import('../works/planes.js').then((m) => { if (!torn) planes = m.startPlanes(world, THREE); }).catch(() => {}); } // after the first drawn frame

      // adaptive quality: sustained slow frames step the pixel ratio down toward 1
      if (!wasCalm) { S.ema += (Math.min(60, gap) - S.ema) * 0.05; S.slow = S.ema > 26 ? S.slow + 1 : 0; } // calm frames are slow on purpose
      if (S.slow > 90 && S.dpr > 1) { S.dpr = Math.max(1, S.dpr - 0.25); S.slow = 0; resize(); }
      const moving = P.some((p) => Math.abs(p.vel.x) + Math.abs(p.vel.y) > 0.002 || p.inf > 0.001 || Math.abs(p.z) > 0.001);
      S.calm = !moving && !near && !showRing && !hold.on && !colourBusy && Math.abs(I.rr - target) <= 0.3;
      if (FOOT) { // at rest means nothing CHANGES: a pointer that stays put (pull held) draws the same picture again, and letters pressed together by it keep trading tiny pushes, so only a real move or an easing in progress counts
        let settling = false;
        for (let i = 0; i < P.length; i++) {
          const p = P[i], mv = Math.abs(p.pos.x - lp[i * 2]) + Math.abs(p.pos.y - lp[i * 2 + 1]);
          lp[i * 2] = p.pos.x; lp[i * 2 + 1] = p.pos.y;
          if (mv > 0.0004 || Math.abs(p.z - p.inf * T.LIFT) > 0.001 || Math.abs(p.ro.x + (I.wy - p.pos.y) * T.TILT * p.inf) > 0.001 || Math.abs(p.ro.y - (I.wx - p.pos.x) * T.TILT * p.inf) > 0.001) settling = true;
        }
        S.calm = !settling && !colourBusy;
      }
      if (FOOT ? !S.calm : !reduced || moving || near || Math.abs(I.rr - target) > 0.3) wake(); // the footer stops asking for frames when nothing moves
    }
    // FIXED: another layer drew and the canvas was cleared: draw the current scene again, no stepping
    function redraw() {
      try { place(); world.renderRegion(scene, camera, rect.left, rect.top, S.w, S.h); } catch (err) { bail('runtime error: ' + (err && err.message)); }
    }
    /* ── life-cycle ── */
    const layer = world.add({ frame, visible: (shown) => { if (shown) { S.last = 0; wake(); } else { hideUi(); S.acc = 0; S.last = 0; } }, urgent: () => S.force, redraw, lost: () => bail('WebGL context was lost') });
    let shown = false; // the footer: has a frame been drawn (the DOM word then fades)
    const lp = new Float32Array(LETTERS.length * 2); // the footer: where each letter stood at the last frame (rest = no letter moved)
    readTheme();
    let io = null;
    if (!FIXED) new IntersectionObserver((en) => layer.view(en[0].isIntersecting)).observe(region);
    else if (FOOT) { layer.view(false); io = new IntersectionObserver((en) => layer.view(en[en.length - 1].isIntersecting)); io.observe(region); } // in view only while the box is on screen
    const ro = new ResizeObserver(resize);
    ro.observe(region);
    if (FIXED) { // anything that can move the region, or change the viewport, re-measures it
      (FOOT ? [canvas] : [canvas, q('.hero'), q('#heroName')]).forEach((el) => el && ro.observe(el));
      on(window, 'scroll', onScroll, { passive: true });
      on(window, 'load', resize);
      if (document.fonts) document.fonts.ready.then(resize);
    }
    resize();

    // the canvas fades in with the hero sequence (body.go), so the letters arrive with the name, not behind the intro curtain
    const show = () => { region.classList.add('x-on'); if (FIXED) canvas.classList.add('x-on'); wake(); };
    if (FOOT) wake(); // nothing to fade in: the canvas is the hero's, and the first drawn frame fades the DOM word (tick)
    else if (reduced || document.body.classList.contains('go')) show();
    else {
      const mo = new MutationObserver(() => { if (document.body.classList.contains('go')) { mo.disconnect(); show(); } });
      mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      setTimeout(() => { mo.disconnect(); show(); }, 9000); // failsafe
    }
    // the footer's way out (hero teardown, a footer failure, context loss): its listeners, observers, ring and GPU objects; the shared renderer and canvas stay the world's
    return function stop() {
      if (dead) return;
      dead = true;
      offs.forEach((f) => f());
      ro.disconnect(); themeMo.disconnect(); if (io) io.disconnect();
      layer.view(false); // the layer stays registered (the world has no remove) but is never in view again, so it is never asked for a frame
      region.classList.remove('x-on');
      ringEl.remove();
      geos.forEach((g) => g.dispose()); clay.dispose(); wireMat.dispose();
    };
  }

  /* ══════════════════════════════════════════════════════════════════════════
     the footer's "Say hi" (P8C-SAYHI-3D). The markup is in js/script.js (renderShellBottom): a real h2 inside .foot-hi, a box with its final size from the
     first paint (css/style.css), so nothing shifts when the 3D arrives. This only runs run() a second time into that box.
     Nothing happens (the DOM word stays) when: ?sayhi=off, the canvas is docked (reduced motion; on touch ?canvas=docked or no 100lvh), or the model does not arrive.
     ══════════════════════════════════════════════════════════════════════════ */
  function startFoot() {
    const fs = (status.foot = { state: 'off', reason: '' }); // window.__hero3d.foot
    const out = (state, reason) => { fs.state = state; fs.reason = reason; };
    let sw = null;
    try {
      sw = new URLSearchParams(location.search).get('sayhi');
      if (sw === 'off') localStorage.setItem('pf_sayhi', 'off');
      else if (sw === 'on') localStorage.removeItem('pf_sayhi');
      else if (sw === null) sw = localStorage.getItem('pf_sayhi');
    } catch (e) { /* storage blocked */ }
    if (sw === 'off') return out('off', '?sayhi=off');
    if (!FIXED) return out('off', 'the canvas is docked (reduced motion; on touch also ?canvas=docked or no 100lvh): the DOM word stays');
    const box = q('.foot-hi');
    if (!box || !theWorld) return out('off', 'no footer box');
    out('waiting', '');
    const io = new IntersectionObserver((en) => {
      if (!en.some((e) => e.isIntersecting)) return;
      io.disconnect();
      load();
    }, { rootMargin: T.FOOT_NEAR });
    io.observe(box);
    let stopRun = null;
    const stop = () => { // idempotent
      if (fs.state === 'waiting' || fs.state === 'loading' || fs.state === 'running') out('off', 'stopped');
      io.disconnect();
      if (stopRun) { stopRun(); stopRun = null; }
      box.classList.remove('x-on');
    };
    const fail = (why) => { stop(); out('failed', why); console.info('[hero-3d] footer: ' + why); };
    foot = { stop };
    function load() {
      out('loading', '');
      const ac = new AbortController(), timer = setTimeout(() => ac.abort(), T.FOOT_TIMEOUT);
      fetch(T.FOOT_MODEL, { signal: ac.signal })
        .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
        .then((buf) => {
          clearTimeout(timer);
          if (torn || fs.state !== 'loading') return;
          stopRun = run(THREE, { foot: true, world: theWorld, region: box, ringEl: document.createElement('div'), letters: SAYHI_LETTERS, buf, fail }); // no ring in the footer: the div is never attached
          out('running', '');
        })
        .catch((err) => { clearTimeout(timer); fail('model: ' + (err && err.message)); });
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     start
     ══════════════════════════════════════════════════════════════════════════ */
  // premium.js waits on this (capped) so the curtain lifts when the 3D is ready, not before
    const ready3d = resolveReady;
  whenReady('.hero .hmeta', () => {
    const hero = q('.hero');
    if (!hero) { ready3d(); return; }
    mountDom(hero); // layout is in place before the intro curtain lifts, so nothing jumps
    watchName(hero);
    loadScript(HERO3D.model)
      .then(() => {
        if (!window.__HERO3D_GLB__) throw new Error('3D files missing');
        try {
          run(THREE, { region, ringEl, letters: LETTERS });
          note('running', '');
          startFoot();
        } catch (err) {
          teardown('startup error: ' + (err && err.message));
        }
        ready3d();
      })
      .catch((err) => {
        teardown('files did not load (' + (err && err.message) + '). Check that js/hero-3d-model.js is uploaded');
        ready3d();
      });
  });
})();

