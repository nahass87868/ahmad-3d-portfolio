/*
 * Phase 5a: Lenis smooth scroll. main.js loads this only for a mouse or trackpad with normal motion, after the intro (body.go),
 * or on touch for one load with ?lenis=touch (L3); ?lenis=off never loads it.
 * Lenis moves the real window scroll, so ScrollTrigger, the scroll listeners, hash links and keyboard scrolling keep working unchanged.
 */
import Lenis from 'lenis';

// Owner tuning values
const FEEL = {
  lerp: 0.12, // share of the remaining distance covered per frame: lower = floatier, higher = snappier (1 = no smoothing)
  wheelMultiplier: 1, // distance per wheel notch: above 1 travels further per flick
};

// premium.js calls ScrollTrigger.refresh() on every <html> class change and Lenis would flip lenis-scrolling per gesture, so it gets no classes.
class QuietLenis extends Lenis { updateClassName() {} }

const gsap = window.gsap;
const ST = window.ScrollTrigger;
if (gsap) {
  // Touch guard (L3). Lenis calls virtualScroll(data) and then prevent(node) for the SAME event, inside one listener call (window, bubble, passive:false,
  // checked in lenis 1.3.29), and the hero's own touchmove handler on its element has already run by then. So the event kept here is read after that handler:
  // if it is a touch event and already defaultPrevented, something else owns the gesture (the hero hold-drag) and Lenis must not scroll the page too.
  // One reference assignment per event, no allocation. L4 must re-check this for nested instances (they get prevent but not virtualScroll).
  let live = null;
  const lenis = new QuietLenis({
    lerp: FEEL.lerp,
    wheelMultiplier: FEEL.wheelMultiplier,
    syncTouch: new URLSearchParams(location.search).get('lenis') === 'touch', // touch moves the page through Lenis only when asked, per load; Lenis defaults, untuned (M1)
    respectReducedMotion: false, // main.js already applied the site's rule, ?motion=full included
    prevent: (node) => node.id === 'panel' || (live !== null && live.defaultPrevented && live.type.includes('touch')), // #panel: native scroll (Phase 4c reads panel.scrollTop; L4 removes this)
    virtualScroll: (data) => { live = data.event; wake(); return true; }, // any wheel or touch input wakes the clock; true = Lenis handles the event as before
  });

  // On demand: GSAP's ticker (a rAF every frame) runs only while Lenis moves, so the page idles at rest. Native scrolls (keys, scrollbar, hash links)
  // reach Lenis through its own scroll listener and need no frames. Sleep on isScrolling only: isTouching sticks true on a stopped parent (panel open).
  let awake = false;
  const tick = () => {
    lenis.raf(performance.now());
    if (!lenis.isScrolling) { gsap.ticker.remove(tick); awake = false; }
  };
  const wake = () => {
    if (awake) return;
    awake = true;
    lenis.time = 0; // the first frame after a sleep must not count the whole sleep as one frame's time
    gsap.ticker.add(tick);
  };
  if (ST) lenis.on('scroll', () => ST.update());

  // While it glides Lenis rewrites the scroll position every frame, which would cancel the browser's own scroll for a nav link or a scroll key
  // pressed mid-glide (landed far short in testing). So those end the glide first and the browser takes over.
  const SCROLL_KEYS = new Set([' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown']);
  const endGlide = () => lenis.reset();
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('a[href^="#"]')) endGlide(); }, true);
  addEventListener('keydown', (e) => { if (SCROLL_KEYS.has(e.key)) endGlide(); }, true);
  addEventListener('hashchange', endGlide);

  // the home page is locked while a project panel is open: stop Lenis then, resume on close
  const root = document.documentElement;
  const sync = () => (root.classList.contains('panel-open') ? lenis.stop() : lenis.start());
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
  sync();
}
