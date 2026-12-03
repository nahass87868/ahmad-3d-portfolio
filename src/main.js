/*
 * The modern layer. Features are written here as ES modules (three, GSAP, Lenis ... imported from npm) and loaded lazily,
 * so the page's first load does not grow. Type  __BUILD__  in the browser console to see which build you are looking at.
 */
import { mountHeroFallback } from './hero/hero-fallback.js';

window.__BUILD__ = { tool: 'vite', phase: 3 };

// The loading curtain (premium.js) waits on this while the hero is prepared. It must exist before either hero module loads.
let done;
window.__hero3dReady = new Promise((resolve) => { done = resolve; });
window.__hero3dResolve = done;

// Always prepare the lightweight design first. It contains the real hero spacing and the faint PORT / FOLIO backdrop,
// but no Three.js, model download, WebGL context or animation loop.
const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
const saveData = !!(connection && connection.saveData);
// Owner decision (Fix 07): RAM and CPU core count never skip the 3D, every device gets it. Owner decision 2026-11-29: neither does connection speed (the browser's downlink estimate flips between reloads, so the 3D came and went). Only Data Saver and a missing WebGL 2 fall back to the designed hero.
let webgl2 = false;
if (!saveData) {
  try { webgl2 = !!document.createElement('canvas').getContext('webgl2'); } catch (e) { webgl2 = false; }
}
const skipReason = saveData
  ? 'Data Saver is on'
  : !webgl2
    ? 'WebGL 2 is not available in this browser'
    : '';

mountHeroFallback()
  .then((fallbackRegion) => {
    if (!fallbackRegion) {
      window.__hero3d = { state: 'fallback-unavailable', reason: 'The hero layout was not ready' };
      done();
      return;
    }
    if (skipReason) {
      window.__hero3d = { state: 'skipped', reason: skipReason };
      done();
      return;
    }

    // Load Three.js and the hero only after the matching lightweight fallback is visible.
    import('./hero/hero-3d.js').catch((err) => {
      console.warn('[hero-3d] could not load:', err);
      window.__hero3d = { state: 'failed', reason: err && err.message ? err.message : String(err) };
      done();
    });
  })
  .catch((err) => {
    console.warn('[hero-fallback] could not mount:', err);
    window.__hero3d = { state: 'fallback-failed', reason: err && err.message ? err.message : String(err) };
    done();
  });

// Phase 5a: Lenis smooth scroll, desktop only. The test is the same as FINE and REDUCED in js/script.js (including the ?motion=full override),
// so touch and reduced motion never download it. It starts once the intro is done (body.go).
// L3, per load and never remembered: ?lenis=off never imports it (native scroll, a rollback lever); ?lenis=touch also starts it on touch devices
// (lenis.js turns syncTouch on). Reduced motion still wins over ?lenis=touch.
const lenisQ = new URLSearchParams(location.search).get('lenis');
const motionParam = (() => {
  try { const q = new URLSearchParams(location.search).get('motion'); if (q !== null) return q; } catch (e) { /* ignore */ }
  try { return localStorage.getItem('pf_motion'); } catch (e) { return null; }
})();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches && motionParam !== 'full';
if (lenisQ !== 'off' && (matchMedia('(hover: hover) and (pointer: fine)').matches || lenisQ === 'touch') && !reducedMotion) {
  const startLenis = () => import('./scroll/lenis.js').catch((err) => console.warn('[lenis] could not load:', err));
  if (document.body.classList.contains('go')) startLenis();
  else {
    const mo = new MutationObserver(() => {
      if (!document.body.classList.contains('go')) return;
      mo.disconnect();
      startLenis();
    });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
}

// Phase 7b: the project-panel turntable (src/turntable/turntable.js, a lazy chunk). js/script.js calls this right after the Breakdown hook and keeps the returned cleanup.
// The empty stage goes in NOW at its final size, so nothing shifts while the chunk and the model load. Off: Data Saver / no WebGL 2 (skipReason),
// html.vp-off, and ?turntable=off (remembered in pf_turntable; ?turntable=on clears it).
const ttQ = new URLSearchParams(location.search).get('turntable');
let ttOff = ttQ === 'off';
try {
  if (ttQ === 'off') localStorage.setItem('pf_turntable', 'off');
  else if (ttQ === 'on') localStorage.removeItem('pf_turntable');
  else ttOff = localStorage.getItem('pf_turntable') === 'off';
} catch (e) { /* storage blocked: ?turntable still works for this page */ }
window.__turntable = (body, work) => {
  const host = body.querySelector('.gallery') || body.querySelector('.pn');
  if (!host || skipReason || ttOff || document.documentElement.classList.contains('vp-off')) return () => {};
  host.insertAdjacentHTML('beforebegin', '<section class="x-turn" style="aspect-ratio:4/3;width:min(100%,106svh);margin:0 auto 48px;background:var(--surface)"></section>');
  const el = host.previousElementSibling;
  let stop, dead;
  import('./turntable/turntable.js').then((m) => { if (!dead) stop = m.mountTurntable(el, work); }).catch(() => el.remove());
  return () => { dead = 1; if (stop) stop(); el.remove(); };
};

// Phase 8a: per-project accent, inside the project panel only. content/works.js `accent: [dark, light]` becomes --pacc on #panel (css/style.css, end of file).
// :root and --acc (the visitor's scheme, which the hero reads) are never touched. Watching the panel body keeps the panel code in js/script.js untouched.
const watchAccent = (panel) => {
  const body = panel.querySelector('.panel-body');
  new MutationObserver(() => { // the body's children are replaced on every open, every project swap and (after the slide-out) every close
    const m = /^#work\/([a-z0-9-]+)\/?$/.exec(location.hash);
    const w = body.querySelector('.project') && m && (window.__WORKS__ || []).find((x) => x.slug === m[1]);
    const on = !!(w && w.accent);
    panel.toggleAttribute('data-pacc', on);
    if (on) { panel.style.setProperty('--pacc-d', w.accent[0]); panel.style.setProperty('--pacc-l', w.accent[1]); }
  }).observe(body, { childList: true });
};
const panelEl = document.getElementById('panel'); // script.js builds the page after this module runs, so usually it is not there yet
if (panelEl) watchAccent(panelEl);
else {
  const mo = new MutationObserver(() => { const p = document.getElementById('panel'); if (p) { mo.disconnect(); watchAccent(p); } });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(() => mo.disconnect(), 15000);
}
