/*
 * Phase 5a: Lenis smooth scroll. main.js loads this only for a mouse or trackpad with normal motion, after the intro (body.go),
 * or on touch for one load with ?lenis=touch (L3); ?lenis=off never loads it.
 * Lenis moves the real window scroll, so ScrollTrigger, the scroll listeners, hash links and keyboard scrolling keep working unchanged.
 * L4: the project panel glides the same way (allowNestedScroll); it still scrolls its real scrollTop, so panel.scrollTop readers (progress bar, Breakdown) keep working.
 * L5: one shared scroll speed (window.lenis.speed, px/s) and a consumer API (window.lenis.add) on the same clock; nothing reads them yet (K1, K2 will).
 */
import Lenis from 'lenis';

// Owner tuning values
const FEEL = {
  lerp: 0.12, // share of the remaining distance covered per frame: lower = floatier, higher = snappier (1 = no smoothing)
  wheelMultiplier: 1, // distance per wheel notch: above 1 travels further per flick
};

// premium.js calls ScrollTrigger.refresh() on every <html> class change, js/extras.js watches #panel's class, and Lenis would flip lenis-scrolling per gesture,
// so no instance writes classes. Patched on the prototype (L4) because the child that allowNestedScroll adopts on #panel is created inside Lenis and a subclass would not reach it.
Lenis.prototype.updateClassName = () => {};

const gsap = window.gsap;
const ST = window.ScrollTrigger;
if (gsap) {
  // Touch guard (L3). prevent(node) gets only the node, so the event in flight is kept here by a passive capture listener on window (runs before every other listener
  // of that event, one reference assignment, no allocation). prevent runs later, in Lenis's bubble listeners, after the hero's own touchmove handler on its element: a touch event
  // already defaultPrevented belongs to something else (the hero hold-drag), so Lenis must not scroll the page too. L4: the child Lenis adopts on #panel listens on #panel, below
  // window, and gets prevent but not virtualScroll, so the L3 copy taken in virtualScroll was one event old there; the capture listener is current for both.
  // Zone: a touch that starts on the turntable canvas is never Lenis's (touch-action pan-y lets the browser scroll the panel; the drag stays the turntable's). It follows the
  // turntable markup (.x-turn canvas): a rename breaks it and tests/lenis-checks.mjs check 14 catches that.
  let live = null;
  const track = (e) => { live = e; };
  for (const type of ['wheel', 'touchstart', 'touchmove', 'touchend']) addEventListener(type, track, { capture: true, passive: true });
  const lenis = new Lenis({
    lerp: FEEL.lerp,
    wheelMultiplier: FEEL.wheelMultiplier,
    syncTouch: new URLSearchParams(location.search).get('lenis') === 'touch', // touch moves the page through Lenis only when asked, per load; Lenis defaults, untuned (M1)
    respectReducedMotion: false, // main.js already applied the site's rule, ?motion=full included
    allowNestedScroll: 'smooth', // L4: a scroller under the pointer (the project panel) gets its own child Lenis, driven by this one's raf; it keeps its real scrollTop
    prevent: (node) => live !== null && live.type.includes('touch') && (live.defaultPrevented || node.matches('.x-turn canvas')),
    virtualScroll: () => { wake(); return true; }, // any wheel or touch input wakes the clock (also when a child takes the event); true = Lenis handles the event as before
  });

  // On demand: GSAP's ticker (a rAF every frame) runs only while Lenis moves, so the page idles at rest. Native scrolls (keys, scrollbar, hash links)
  // reach Lenis through its own scroll listener and need no frames. Sleep on isScrolling only: isTouching sticks true on a stopped parent (panel open).
  // L4: the child on #panel is advanced by lenis.raf, so the clock also stays awake while a child moves. Preallocated callbacks: no allocation per frame.
  // L5: the same clock also computes the shared speed and steps the consumers; it stays awake while any consumer is not settled.
  //   window.lenis.speed = { page, panel }: px/s, signed (down is positive), Lenis's animatedScroll change over the lenis.time change (time-based, so the same at any frame rate),
  //     exactly 0 at rest (zeroed when the clock sleeps) and on the first frame after a wake. page = the window; panel = the adopted child on #panel only.
  //     Native scrolls (keys, scrollbar) wake no clock, so they read 0: shortcut, K2 can listen to lenis.on('scroll') if it wants them.
  //   window.lenis.add(step) -> remove(): step(speed, dt) runs once per clock frame (dt in ms, 0 on the first frame after a wake) and returns true when it is settled
  //     (nothing left to animate). A step that returns nothing never settles and keeps the clock awake for ever. A step that throws is removed and logged once (console.error). add wakes the clock once so the step is seen at least once.
  let awake = false, busy = false, last = 0, dt = 0, pagePos = 0, panelV = 0;
  const speed = { page: 0, panel: 0 }, consumers = new Set(), childPos = new WeakMap(); // childPos grows by one number per child, once
  const readChild = (c) => {
    if (c.isScrolling) busy = true;
    if (c.options.wrapper.id !== 'panel') return; // only the project panel counts as `panel`: not the filter chips (sideways) or any other adopted scroller (.x-sheet); they still keep the clock awake above
    const p = childPos.get(c);
    childPos.set(c, c.animatedScroll);
    if (p !== undefined && dt > 0) panelV += ((c.animatedScroll - p) * 1000) / dt;
  };
  const step = (fn) => {
    let done;
    try { done = fn(speed, dt); } catch (err) { consumers.delete(fn); console.error('lenis.add: consumer threw and was removed', err); done = true; } // a throw would abort tick (no sleep, no speed reset, other listeners starved) every frame; the Set tolerates the delete during forEach
    if (!done) busy = true;
  };
  const zeroTime = (c) => { c.time = 0; };
  const tick = () => {
    lenis.raf(performance.now());
    dt = last ? lenis.time - last : 0;
    last = lenis.time;
    busy = !!lenis.isScrolling;
    panelV = 0;
    lenis.nestedInstances.forEach(readChild);
    speed.page = dt > 0 ? ((lenis.animatedScroll - pagePos) * 1000) / dt : 0;
    pagePos = lenis.animatedScroll;
    speed.panel = panelV;
    consumers.forEach(step);
    // Sleep only on a frame with time (dt > 0): wake() runs in Lenis's virtualScroll hook, before Lenis starts the glide for that event, and gsap.ticker.add runs tick at once when GSAP's own
    // ticker was asleep. That dt 0 call saw nothing scrolling and slept, so the glide was never advanced (the wheel prevented but not moved). Zeroing also keeps the last speed unreadable at rest.
    if (!busy && dt > 0) { speed.page = speed.panel = 0; gsap.ticker.remove(tick); awake = false; }
  };
  const wake = () => {
    if (awake) return;
    awake = true;
    last = 0;
    lenis.time = 0; // the first frame after a sleep must not count the whole sleep as one frame's time (the child's clock too, or its glide would jump)
    lenis.nestedInstances.forEach(zeroTime);
    gsap.ticker.add(tick);
  };
  window.lenis.speed = speed; // the constructor made the window.lenis marker (version, touch): it exists only where Lenis runs, so these two are absent everywhere else
  window.lenis.add = (fn) => { consumers.add(fn); wake(); return () => consumers.delete(fn); };
  if (ST) lenis.on('scroll', () => ST.update());

  // While it glides Lenis rewrites the scroll position every frame, which would cancel the browser's own scroll for a nav link or a scroll key
  // pressed mid-glide (landed far short in testing). So those end the glide first and the browser takes over.
  const SCROLL_KEYS = new Set([' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown']);
  // L4: the same for a glide on #panel, and an open, swap or close (hashchange) must not let an old glide write the old target over the new scrollTop 0 (measured: 800 after close + reopen).
  const endGlide = () => { lenis.reset(); lenis.nestedInstances.forEach((c) => c.reset()); };
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('a[href^="#"]')) endGlide(); }, true);
  addEventListener('keydown', (e) => { if (SCROLL_KEYS.has(e.key)) endGlide(); }, true);
  addEventListener('hashchange', endGlide);

  // the home page is locked while a project panel is open: stop Lenis then, resume on close
  const root = document.documentElement;
  const sync = () => (root.classList.contains('panel-open') ? lenis.stop() : lenis.start());
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
  sync();
}
