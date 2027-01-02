/*
 * Ahmad Nahass — portfolio
 * A classic script, copied unchanged by tools/build-site.mjs. Project data is in content/works.js.
 *
 *   1. CONTENT        site text and contact details  ← the part you edit (projects: content/works.js)
 *   2. SETTINGS       colour schemes, motion tunables
 *   3. CORE           helpers, device checks, pointer, animation loop
 *   4. RENDER         builds the page HTML from the content
 *   5. FEATURES       intro, theme, cursor, magnetic controls, interactive headings, hero,
 *                     works grid, viewport shading (hold Z), performance HUD (Shift+D)
 *   6. PROJECT PANEL  in-page project / privacy panel + #hash navigation
 *   7. SCROLL MOTION  content slides in and out as you scroll
 *   8. START          boot order
 *
 * Desktop (mouse) gets the full interactive motion. Touch devices get the same look without the
 * custom cursor and without per-frame text animation.
 */
(function () {
  'use strict';

  /* ════════════════════════════════════════════════════════════════════════════
   1. CONTENT  —  everything you would edit lives in this section.
   ════════════════════════════════════════════════════════════════════════════
   Media files (all paths are relative to this page):
     images/<name>.webp             full image            (project pages; falls back to <name>.jpg if only that exists)
     images/thumbs/<thumb>.webp     grid thumbnail        (one per project; falls back to the full .webp)
     videos/<name>.mp4              video
   A project needs: slug (used in the URL #work/<slug>), thumb, images[], optional videos[].
   ════════════════════════════════════════════════════════════════════════════ */

  const SITE = {
    name: 'Ahmad Nahass',
    role: '3D Artist',
    tagline: 'Ideas, shaped into visuals.',
    positioning: '3D artist creating product visualization, motion, environments, and simulations.',
    response: 'Usually reply within 2–3 days.',
    contacts: {
      email: 'nahass87868@gmail.com',
      instagram: {
        handle: '@nahass.3d.vision',
        url: 'https://www.instagram.com/nahass.3d.vision/',
      },
      telegram: {
        handle: 'nahass3dvision',
        url: 'https://t.me/nahass3dvision',
      },
      whatsapp: {
        url: 'https://wa.me/963957538870',
      },
    },
  };

  const ABOUT = {
    label: 'The artist',
    lead: 'Curiosity, craft, and a deep respect for the small decisions that make an image feel real.',
    pull: "I'm Ahmad. I make things feel.",
    paragraphs: [
      "I'm a 3D artist focused on environments, product visualization, materials, lighting, and motion.",
      'My work combines technical control with a strong sense of composition and atmosphere. I’m interested in the tension between precision and imperfection: surfaces that feel tactile, light that tells a story, and images that make you stop for a second look.',
      'I build stylized and realistic scenes, product-focused visuals, logo animations, and procedural experiments using Blender and related creative tools.',
    ],
    facts: [
      ['Based in', 'Syria / Remote'],
      ['Working with', 'Studios & independent teams'],
      ['Focus', 'Image, motion, atmosphere'],
    ],
    principles: [
      [
        'Clarity over noise.',
        'Every element earns its place. The image should communicate before the explanation arrives.',
      ],
      [
        'Feeling through detail.',
        "Material, lighting and composition are not decoration. They're how the work speaks.",
      ],
      [
        'Curiosity stays open.',
        'From polished product frames to strange procedural tests, experimentation keeps the practice alive.',
      ],
    ],
  };

  const SERVICES = [
    {
      id: 'image',
      title: 'Product visualization',
      summary:
        'Studio renders, macro details, material studies, campaign imagery and product scenes built to make form and finish feel tangible.',
      items: [
        'Product modeling & look development',
        'Materials, lighting & rendering',
        'Commercial stills & hero imagery',
      ],
    },
    {
      id: 'time',
      title: 'Motion design',
      summary:
        'Movement with a reason: camera choreography, product reveals, logo animation, and short-form visual storytelling.',
      items: ['Product & logo animation', 'Camera movement & timing', 'Compositing & final delivery'],
    },
    {
      id: 'space',
      title: 'Environments & simulation',
      summary: 'Designed spaces, atmospheric scenes and procedural experiments that build a world around an idea.',
      items: [
        'Environment & interior scenes',
        'Procedural effects & simulations',
        'Look development & visual exploration',
      ],
    },
  ];

  /** [title, description] */
  const PROCESS = [
    ['Discover', 'Align on the idea, audience, references and what the final work needs to achieve.'],
    ['Develop', 'Explore composition, materials and movement before committing to final production.'],
    ['Deliver', 'Polish, render and package final assets for the intended platform or campaign.'],
  ];

  const WORKS = window.__WORKS__ || []; // the project list lives in content/works.js (loaded before this script)

  const PRIVACY = {
    lead: "A simple note on what this portfolio does and doesn't collect.",
    updated: 'Last updated: October 2026',
    blocks: [
      [
        'Personal information',
        'This portfolio is a personal showcase of 3D artwork and creative services. It does not provide an account system or collect information through a built-in contact form.',
      ],
      [
        'Contacting me',
        'If you contact me by email or through a linked social platform, the information you provide is handled by that service and used to respond to your message.',
      ],
      [
        'Local preferences',
        'This site stores your colour mode and colour scheme choice in your browser so it can remember it. The site does not use that preference to identify you.',
      ],
      [
        'Third-party services',
        'Fonts and media are served from this site. External links (Instagram, Telegram, WhatsApp) are subject to their own privacy policies.',
      ],
      ['Questions', 'For questions about this notice, email me at the address in the contact section.'],
    ],
  };

  /** Pixel size of each video [width, height] — shapes its box; a missing entry falls back to 16:9. */
  const VIDEO_SIZES = {
    'asus-animation': [2048, 1080],
    'blue-mall-animation': [1080, 1080],
    'dates-cookie-animation-1': [1920, 1080],
    'dates-cookie-animation-2': [1920, 1080],
    'folder-animation-1': [2048, 2048],
    'folder-animation-2': [2048, 2048],
    'soap-animation': [1080, 1920],
    'vellum-animation-1': [1080, 1920],
    'vellum-animation-2': [1080, 1920],
    'watch-animation': [1920, 1080],
    'yerba-mate-animation': [1080, 1080],
    'youth-affairs-animation': [1080, 1080],
  };

  /** Source pixel size of each full image [width, height] — reserves space so the gallery doesn't jump while loading. */
  const IMAGE_SIZES = {
    'realistic-ice-image-1': [2560, 1440],
    'realistic-ice-image-2': [2560, 1440],
    'soap-image-1': [1440, 2560],
    'soap-image-2': [1440, 2560],
    'soap-image-3': [1440, 2560],
    'soap-image-4': [1440, 2560],
    'yerba-mate-image-1': [2048, 2048],
    'yerba-mate-image-2': [2048, 2048],
    'asus-image': [2048, 1080],
    'real-water-glass-image-1': [1080, 1440],
    'real-water-glass-image-2': [1080, 1440],
    'smart-watch-image': [1920, 1080],
    'nike-shoe-image-1': [2560, 1440],
    'nike-shoe-image-2': [2560, 1440],
    'nike-shoe-image-3': [2560, 1440],
    'nike-shoe-image-4': [2560, 1440],
    'nike-shoe-image-5': [2560, 1440],
    'nike-shoe-image-6': [2560, 1440],
    'interior-image-1': [1920, 1080],
    'interior-image-2': [1920, 1080],
    'booth-01-image-01': [2560, 1440],
    'booth-01-image-02': [2560, 1440],
    'booth-01-image-03': [2560, 1440],
    'booth-01-image-04': [2560, 1440],
    'booth-01-image-05': [2560, 1440],
    'booth-01-image-06': [2560, 1440],
    'booth-01-image-07': [2560, 1440],
    'booth-01-image-08': [1920, 1050],
    'booth-01-image-09': [1920, 1050],
    'boooth-02-image-01': [2560, 1440],
    'boooth-02-image-02': [2560, 1440],
    'boooth-02-image-03': [2560, 1440],
    'boooth-02-image-04': [2560, 1440],
    'boooth-02-image-05': [2560, 1440],
    'boooth-02-image-06': [2560, 1440],
    'boooth-02-image-07': [2560, 1440],
    'boooth-02-image-08': [2560, 1440],
    '2026-looks': [3240, 2700],
    '2026-look-1': [2048, 2048],
    '2026-look-2': [2048, 2048],
    '2026-look-3': [2048, 2048],
    '2026-look-4': [2048, 2048],
    '2026-look-5': [2048, 2048],
    '2026-look-6': [2048, 2048],
    'folder-image-1': [2048, 2048],
    'folder-image-2': [2048, 2048],
    'vellum-image': [1080, 1920],
    'dates-cookie-image': [3840, 2160],
    'blue-mall-image': [1080, 1080],
    'youth-affairs-image-1': [1024, 1024],
    'youth-affairs-image-2': [1024, 1024],
    'youth-affairs-image-3': [1024, 1024],
  };

  /* ════════════════════════════════════════════════════════════════════════════
     2. SETTINGS
     ════════════════════════════════════════════════════════════════════════════ */

  const SCHEMES = {
    dark: [
      { name: 'Copper', accent: '#E08A5B', bg: '#11100F', surface: '#1B1A18', ink: '#EDEBE7', mut: '#A19D96' },
      { name: 'Sage', accent: '#A3BFA6', bg: '#0F1110', surface: '#181B19', ink: '#E9ECE9', mut: '#969D97' },
      { name: 'Ice', accent: '#93BDD8', bg: '#0E1012', surface: '#171A1E', ink: '#E9ECEF', mut: '#959DA5' },
    ],
    light: [
      { name: 'Copper', accent: '#9D4620', bg: '#F6F5F3', surface: '#EAE8E4', ink: '#161513', mut: '#57534D' },
      { name: 'Sage', accent: '#3A6046', bg: '#F4F5F3', surface: '#E7EAE6', ink: '#131614', mut: '#4F5651' },
      { name: 'Ice', accent: '#1F5C80', bg: '#F5F6F7', surface: '#E8EBED', ink: '#111417', mut: '#4E565D' },
    ],
  };
  /* one scheme colours the whole page. Copper must equal :root in style.css and theme-color in index.html */
  function paint(scheme) {
    const root = document.documentElement;
    for (const k of ['bg', 'surface', 'ink', 'mut']) root.style.setProperty('--' + k, scheme[k]);
    root.style.setProperty('--line', scheme.ink + '22');
    root.style.setProperty('--acc', scheme.accent);
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute('content', scheme.bg);
  }

  const MODE_KEY = 'mode';
  const SCHEME_KEY = 'scheme';

  const MOTION = {
    // interactive headings (variable-font axes)
    W_REST: 860,
    W_MIN: 160,
    D_REST: 68,
    D_MAX: 125,
    RADIUS: 1.15,
    EASE: 0.16,
    CALM_W_MIN: 480,
    Q_STEP_PX: 0.5, // engine A writes the font variation in steps that move a letter's width by at most about this many px (a few cached font instances per heading, not a new one every frame; smaller = finer, costlier)
    // stroke → fill reveal
    STROKE_STAGGER: 40,
    FILL_STAGGER: 70,
    FILL_MS: 2600,
    INTRO_END_MS: 4400,
    HOLD_MS: 1200,
    TYPE_MS: 26,
    // magnetic controls
    MAG_REACH: 90,
    MAG_PULL: 0.28,
    MAG_MAX: 14,
    MAG_EASE: 0.18,
    MAG_MAX_W: 320,
    MAG_MAX_H: 96,
  };

  /*
   * Heading hover wave (P8B-K1-HOVER-WAVE). Desktop only: it runs when the pointer ENTERS a heading, as a ripple that
   * travels outward from the entry letter; each letter is kicked up once and a damped spring carries it through one or
   * two swings back to rest. Starting values, judged by the owner on screen. ?kinetic=off switches it off.
   *   RISE          peak rise of a kicked letter, as a fraction of the font size (0.06 = 6 % of the font size)
   *   SPEED         how fast the ripple travels outward, in font sizes per second (higher = letters follow each other faster)
   *   PERIOD_S      one full swing of the spring, seconds (smaller = snappier; with DAMP this sets the settle time, about 0.8 s now)
   *   DAMP          damping ratio, 0.05 to 0.95 (1 would be no overshoot; lower = more swings and more dip below the baseline)
   *   REACH_EM      letters farther than this from the entry letter (in font sizes) get a weaker kick, none beyond it
   *   PULL_REACH_EM the same for the About pull-quote, where only letters near the entry point should move
   *   REST_PX/V     below this offset (px) and speed (px/s) a letter is put back to rest and its wave style is removed
   *   DT_MAX_S      longest time step (s): a frame after a stall is not integrated further than this
   */
  const KINETIC = {
    RISE: 0.06,
    SPEED: 9,
    PERIOD_S: 0.4,
    DAMP: 0.4,
    REACH_EM: 12,
    PULL_REACH_EM: 2.5,
    REST_PX: 0.03,
    REST_V: 2,
    DT_MAX_S: 0.1,
  };
  // the spring, derived once from PERIOD_S and DAMP: w0 natural frequency, g decay rate, wd damped frequency,
  // kick = starting speed (px/s) that gives a peak rise of 1 px (impulse response y = v/wd * e^(-g t) * sin(wd t))
  const SPRING = (function () {
    const w0 = (2 * Math.PI) / KINETIC.PERIOD_S;
    const z = Math.min(0.95, Math.max(0.05, KINETIC.DAMP));
    const g = z * w0;
    const wd = w0 * Math.sqrt(1 - z * z);
    const tp = Math.atan2(wd, g) / wd;
    return { w0, g, wd, kick: wd / (Math.exp(-g * tp) * Math.sin(wd * tp)) };
  })();

  /*
   * Heading scroll stretch (P8B-K2-SCROLL-STRETCH; touch too since P8B-M1-TOUCH-STRETCH). Needs Lenis (it reads window.lenis.speed, L5), which now runs on touch as well: while the page (or the project panel)
   * scrolls, a heading stretches upward from its baseline and leans, letter by letter with a small lag, and settles back when the scrolling stops.
   * Letters carry it in the inline `transform` (scaleY then skewX, origin at the baseline, `.px .l` in style.css); the About pull-quote carries it as one
   * block. Starting values, judged by the owner on screen. ?kinetic=off switches it off together with the hover wave.
   *   SPEED_REF        scroll speed (px/s) at which the effect is full; a 400 px wheel flick peaks near 2,900 (stretch about 90 % of full), one notch near 720 (about 20 %); a touch fling is faster, so on a phone it is full sooner (unjudged on a device, P8B-M1-TOUCH-STRETCH)
   *   DEAD             below this speed (px/s) a heading is at rest
   *   SY               vertical stretch at full speed (0.06 = 6 %)
   *   SKEW_DEG         lean at full speed, degrees; the sign is the direction when scrolling down (flip it to lean the other way)
   *   SKEW_MAX_PX      the top edge of a letter never moves sideways more than this many px: the angle shrinks on big type (bounds the push toward the page edge)
   *   PULL_SKEW_MAX_PX the same for the whole pull-quote block (its top line moves this far at most)
   *   LAG              the last letter of a heading answers this much slower than the first (0 = all letters together); the pull-quote has none
   *   PERIOD_S, DAMP   the spring (same kind as the hover wave): swing time in seconds and damping ratio; with these the stretch is gone about a third of a second after the speed reaches 0 (sandbox, scripted flick; judge the feel on screen)
   *   STEPS            levels per side the value is rounded to before it is written (a cached string per level, no string built per frame)
   *   REST_V           below this speed (levels/s) a letter that reached its rest is put back and its style removed
   *   DT_MAX_S         longest time step (s)
   */
  const STRETCH = {
    SPEED_REF: 2000,
    DEAD: 60,
    SY: 0.06,
    SKEW_DEG: -4,
    SKEW_MAX_PX: 8,
    PULL_SKEW_MAX_PX: 10,
    LAG: 0.8,
    PERIOD_S: 0.3,
    DAMP: 0.6,
    STEPS: 48,
    REST_V: 0.05,
    DT_MAX_S: 0.1,
  };
  const ZN = STRETCH.STEPS; // level index of rest (levels run 0 to 2 x ZN)
  const SPRING2 = (function () {
    const w0 = (2 * Math.PI) / STRETCH.PERIOD_S;
    const z = Math.min(0.95, Math.max(0.05, STRETCH.DAMP));
    return { w0, g: z * w0, wd: w0 * Math.sqrt(1 - z * z) };
  })();
  const INTRO = { COUNT_MS: 2600, COUNT_MS_REDUCED: 300, SETTLE_MS: 380, FAILSAFE_MS: 9000, CLEANUP_MS: 1900 };

  /* ════════════════════════════════════════════════════════════════════════════
     3. CORE
     ════════════════════════════════════════════════════════════════════════════ */

  const root = document.documentElement;
  /** @param {string} sel @param {ParentNode} [scope] @returns {HTMLElement | null} */
  const $ = (sel, scope = document) => scope.querySelector(sel);
  /** @param {string} sel @param {ParentNode} [scope] @returns {HTMLElement[]} */
  const $$ = (sel, scope = document) => Array.from(scope.querySelectorAll(sel));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const smooth = (t) => t * t * (3 - 2 * t);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ESC[c]);

  /** localStorage that never throws (private mode, blocked storage, sandboxed previews). */
  const store = {
    get: function (k) {
      try {
        return localStorage.getItem(k);
      } catch (e) {
        return null;
      }
    },
    set: function (k, v) {
      try {
        localStorage.setItem(k, v);
      } catch (e) {
        /* preferences just won't persist */
      }
    },
  };
  /** Debug flags: ?motion=full, ?engine=b, ?debug=1 (or the same keys saved as pf_<key>). */
  function param(key) {
    let q = null;
    try {
      q = new URLSearchParams(location.search).get(key);
    } catch (e) {
      /* ignore */
    }
    return q !== null ? q : store.get('pf_' + key);
  }

  const mq = (q) => matchMedia(q).matches;
  const PREFERS_REDUCED = mq('(prefers-reduced-motion: reduce)');
  const FORCE_FULL = param('motion') === 'full';
  /** Effective reduced-motion state. ?motion=full overrides the OS setting (testing only). */
  const REDUCED = PREFERS_REDUCED && !FORCE_FULL;
  /** A mouse / trackpad is the primary input: custom cursor, magnetic controls, hover previews, letter morphing. */
  const FINE = mq('(hover: hover) and (pointer: fine)');
  const ENGINE_B = param('engine') === 'b';
  const DEBUG = param('debug') === '1';
  /** ?kinetic=off turns the heading hover wave off; remembered in pf_kinetic like the other switches, ?kinetic=on clears it. */
  const KINETIC_ON = (function () {
    const v = param('kinetic');
    if ((v === 'off' || v === 'on') && /[?&]kinetic=/.test(location.search)) store.set('pf_kinetic', v);
    return v !== 'off';
  })();
  /** The hover wave needs a mouse, no reduced motion, the switch on and the individual `translate` property (engine B keeps `transform`). */
  const WAVE_ON = KINETIC_ON && FINE && !REDUCED && typeof CSS !== 'undefined' && !!CSS.supports && CSS.supports('translate', '0 0');
  /** The scroll stretch (K2, touch since P8B-M1-TOUCH-STRETCH): no reduced motion, the switch on, mouse or touch. It also needs window.lenis.speed at run time (where Lenis does not run, e.g. ?lenis=off, there is no signal and nothing moves). */
  const STRETCH_ON = KINETIC_ON && !REDUCED;

  /* ── pre-paint boot: theme + flags, so there is no flash of the wrong colours ── */
  (function boot() {
    const saved = store.get(MODE_KEY);
    const mode = saved === 'dark' || saved === 'light' ? saved : mq('(prefers-color-scheme: light)') ? 'light' : 'dark';
    const list = SCHEMES[mode];
    const index = (Number(store.get(SCHEME_KEY)) || 0) % list.length;
    root.dataset.theme = mode;
    paint(list[index]);
    root.classList.add('js', 'pre'); // js: content hidden by script only when script runs · pre: intro curtain up
    // failsafe: never leave the page covered if the intro cannot run
    setTimeout(function () {
      if (!root.classList.contains('pre')) return;
      const pre = document.getElementById('pre');
      if (pre) pre.classList.add('out');
      root.classList.remove('pre');
    }, INTRO.FAILSAFE_MS);
  })();

  /** Shared pointer state (mouse only; touch devices never use it). */
  const pointer = { x: innerWidth / 2, y: innerHeight / 2, on: false };

  /*
   * One requestAnimationFrame loop that SLEEPS: it runs only while something is moving
   * (pointer moved, scrolling, letters easing back…) and stops when everything has settled.
   * wake() is called by the events that can change something.
   */
  const probe = {}; // filled by the performance HUD (before/after hooks, keepAlive)
  let rafId = 0;
  const tasks = []; // each: function(now) → { writes?: number, active: boolean }
  function wake() {
    if (!rafId) rafId = requestAnimationFrame(frame);
  }
  function frame(now) {
    rafId = 0;
    const startedAt = performance.now();
    if (probe.before) probe.before(now);
    let active = false;
    let writes = 0;
    for (let i = 0; i < tasks.length; i++) {
      const r = tasks[i](now);
      if (r) {
        active = active || r.active;
        writes += r.writes || 0;
      }
    }
    if (probe.after) probe.after(startedAt, writes);
    if (active || probe.keepAlive) wake();
  }

  /* ════════════════════════════════════════════════════════════════════════════
     4. RENDER  —  builds the page HTML from the content in section 1.
     data-sa marks blocks that slide in/out while scrolling (section 7).
     ════════════════════════════════════════════════════════════════════════════ */

  const ICON_OUT =
    '<svg class="ico" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><path d="M3 9 9 3M4 3h5v5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';
  const ICON_BACK =
    '<svg class="ico" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><path d="M10 6H2M5.5 2.5 2 6l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';

  const findWork = (slug) => WORKS.find((w) => w.slug === slug);
  const initials = (name) =>
    name
      .split(/\s+/)
      .map((w) => w[0] || '')
      .join('')
      .toUpperCase();
  const num = (i) => '0' + (i + 1);

  /** [category, count] in order of first appearance. */
  function categories() {
    const counts = new Map();
    WORKS.forEach((w) => counts.set(w.category, (counts.get(w.category) || 0) + 1));
    return Array.from(counts);
  }

  /** Most-used tools across all projects, most frequent first (ties alphabetical). */
  function topTools(limit) {
    const counts = new Map();
    WORKS.forEach((w) => w.tools.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
    return Array.from(counts)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en'))
      .slice(0, limit)
      .map((e) => e[0]);
  }

  const fullImage = (id, alt, cls, eager) => {
    const size = IMAGE_SIZES[id];
    const dims = size ? ` width="${size[0]}" height="${size[1]}"` : '';
    const loading = eager ? 'loading="eager" decoding="async" fetchpriority="high"' : 'loading="lazy" decoding="async"';
    // .webp only: the .jpg masters are not published (tools/build-site.mjs), so a retry could never succeed; a missing file shows "Media missing"
    return `<img class="${cls}" src="images/${id}.webp"${dims} alt="${esc(alt)}" ${loading}>`;
  };

  const video = (id, label) => {
    const [w, h] = VIDEO_SIZES[id] || [16, 9], ar = +(w / h).toFixed(4);
    return (
      `<figure class="hero-media${ar < 1.5 ? ' tall' : ''}" style="--ar:${ar}" data-sa><video class="pv" muted loop playsinline preload="metadata" controls aria-label="${esc(label)}">` +
      `<source src="videos/${id}.mp4#t=0.001" type="video/mp4"></video></figure>`
    );
  };

  // ── shell ──
  function renderShellTop() {
    const ab = initials(SITE.name);
    const links = ['works', 'about', 'skills', 'contact']
      .map((id) => `<a href="#${id}" data-cur="Go">${id[0].toUpperCase() + id.slice(1)}</a>`)
      .join('');
    return (
      `<a class="skipnav" href="#top">Skip to content</a>` +
      `<button class="skip" id="skip" type="button">Skip intro</button>` +
      `<header class="nav"><a href="#top" class="mono" data-cur="Home" aria-label="${esc(SITE.name)}, home">${esc(ab)}</a>` +
      `<nav aria-label="Primary" class="mono">${links}</nav></header>`
    );
  }

  function renderShellBottom() {
    return (
      `<footer class="foot mono"><p>Independent 3D artist shaping ideas into images, motion and atmosphere.</p><div class="foot-links">` + // the contact links live in #contact: not repeated here
      `<a href="#privacy" data-panel data-cur="Go">Privacy</a></div><span>© 2026 ${esc(SITE.name)}</span></footer>` +
      `<div class="dock"><button class="md mono" id="md" type="button" data-cur="Mode"><i></i><span id="mdName">Dark</span></button>` +
      `<button class="sw mono" id="sw" type="button" data-cur="Scheme"><i></i><i></i><span id="swName">Copper</span></button></div>` +
      `<div class="sr" id="live" role="status" aria-live="polite"></div>` +
      // the custom cursor only exists on devices with a mouse
      (FINE
        ? `<div id="cl" aria-hidden="true"><i class="h"></i><i class="v"></i></div>` +
          `<div id="cur" aria-hidden="true"><b class="cs"></b><span id="cx" class="mono"></span></div>`
        : '') +
      `<section class="panel" id="panel" aria-label="Project" aria-hidden="true" inert><div class="panel-body"></div></section>` +
      `<button class="panel-x mono" id="panelX" type="button" aria-hidden="true" tabindex="-1">✕ Close</button>`
    );
  }

  // ── home ──
  /* The works grid: rows of cards at each render's own shape, so nothing is cropped. Composed by hand for "All"
     (wide: above 720px; narrow: phones). A project missing from these lists, and any filtered view, is packed by packRows. */
  const ROWS = {
    wide: [
      ['realistic-ice', 'vellum-simulation'],
      ['real-estate-exhibition-booth', 'yerba-mate-animation', 'soap-animation'],
      ['booth-design', 'asus-product-animation'],
      ['date-cookies-animation', 'folder-inflation', 'realistic-water-glass'],
      ['nike-shoe-modeling', '2026-modes-looks', 'youth-affairs-logo-animation'],
      ['smartwatch-animation', 'blue-mall-logo-animation', 'interior-room-design'],
    ],
    narrow: [
      ['realistic-ice'],
      ['vellum-simulation', 'yerba-mate-animation'],
      ['real-estate-exhibition-booth'],
      ['soap-animation', 'blue-mall-logo-animation'],
      ['booth-design'],
      ['realistic-water-glass', 'folder-inflation'],
      ['asus-product-animation'],
      ['date-cookies-animation'],
      ['youth-affairs-logo-animation', '2026-modes-looks'],
      ['nike-shoe-modeling'],
      ['smartwatch-animation'],
      ['interior-room-design'],
    ],
  };
  /* row "length" = sum of width/height. min: a last row shorter than this is not stretched to the full width.
     alone: on phones anything this wide gets a row to itself */
  const PACK = { wide: { target: 3.4, max: 3, min: 3.4 }, narrow: { target: 1.7, max: 2, min: 1, alone: 1.5 } };
  const narrow = matchMedia('(max-width: 720px)');
  const rowMode = () => (narrow.matches ? 'narrow' : 'wide');
  /* the order the cards are written in, so keyboard order matches what is seen */
  function gridOrder() {
    const slugs = ROWS[rowMode()].flat();
    const rank = (w) => (slugs.indexOf(w.slug) + 1 || slugs.length + 1);
    return [...WORKS].sort((a, b) => rank(a) - rank(b));
  }

  function tile(w) {
    const hasVideo = w.videos.length > 0;
    const has = [w.breakdown && 'Passes', w.model && 'Turntable'].filter(Boolean);
    return (
      `<article class="tile" data-sa data-cat="${esc(w.category)}" data-has="${has.join(' ').toLowerCase()}" data-slug="${w.slug}" data-year="${esc(w.year)}" data-ar="${w.thumbSize[0] / w.thumbSize[1]}">` +
      `<a href="#work/${w.slug}" data-panel data-cur="View"><div class="th">` +
      // grid thumbnail; if it is missing the full image is used instead (see initMediaFallback)
      `<img class="cov" src="images/thumbs/${w.thumb}.webp" data-full="images/${w.images[0]}.webp" width="${w.thumbSize[0]}" height="${w.thumbSize[1]}" style="aspect-ratio:${w.thumbSize[0]}/${w.thumbSize[1]}" alt="" loading="lazy" decoding="async">` +
      `${hasVideo ? '<span class="mono mot">Motion</span>' : ''}<span class="mono miss">Media missing</span></div>` +
      `<h3>${esc(w.title)}</h3><p class="mono">${esc(w.category)}${has.map((h) => ` <b>${h}</b>`).join('')}</p></a></article>`
    );
  }

  const outbound = (href, label, text) =>
    `<li><span class="mono">${label}</span><a href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-cur="Go">${esc(text)}${ICON_OUT}</a></li>`;

  function renderHome() {
    const chip = (attr, label, n) =>
      `<button type="button" class="chip" ${attr} aria-pressed="false" data-cur="Filter">${esc(label)} <i>${n}</i></button>`;
    const byCat = categories().map(([cat, n]) => chip(`data-cat="${esc(cat)}"`, cat, n));
    const byHas = [['passes', 'Passes', WORKS.filter((w) => w.breakdown).length], ['turntable', 'Turntable', WORKS.filter((w) => w.model).length]]
      .filter(([, , n]) => n)
      .map(([key, label, n]) => chip(`data-has="${key}"`, label, n));
    const chips =
      `<div class="chips" id="chips" role="group" aria-label="Filter works by category" data-sa hidden>` +
      `<button type="button" class="chip" data-cat="" aria-pressed="true" data-cur="Filter">All <i>${WORKS.length}</i></button>` +
      [...byHas, ...byCat].join('') + // passes and turntable first: on phones the row scrolls, and they must be seen
      `</div>`;
    const facts = ABOUT.facts.map(([k, v]) => `<div><dt class="mono">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    const principles = ABOUT.principles
      .map(([t, d], i) => `<li data-sa><span class="mono">${num(i)}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`)
      .join('');
    const groups = SERVICES.map(
      (s, i) =>
        `<article class="grp" data-sa><span class="mono">${num(i)} / ${esc(s.id)}</span><h3>${esc(s.title)}</h3><p>${esc(s.summary)}</p>` +
        `<ul>${s.items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul></article>`,
    ).join('');
    const steps = PROCESS.map(
      ([t, d], i) => `<li data-sa><span class="mono">${num(i)}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`,
    ).join('');
    const c = SITE.contacts;

    return (
      `<section class="hero" aria-label="Introduction"><h1 class="px st" id="heroName">${esc(SITE.name)}</h1>\n` +
      `<div class="hmeta mono"><div class="tagw" id="tag" data-text="${esc(SITE.tagline)}"><span class="sr">${esc(SITE.tagline)}</span><span class="ghost" aria-hidden="true">${esc(SITE.tagline)}</span><span class="typed" id="tagv" aria-hidden="true"></span></div>` +
      `<div>${esc(SITE.positioning)}</div>` +
      `<div><a href="#works" data-cur="Go">See the work</a></div></div></section>\n` +
      `<section class="s" id="works" aria-labelledby="wt"><div class="mono lab" data-sa>01 / Selected works · ${WORKS.length}</div><h2 class="px st" id="wt">Works</h2>${chips}<p class="sr" id="count" role="status"></p><div class="grid" id="grid">${gridOrder().map(tile).join('')}</div></section>\n` +
      `<section class="s" id="about" aria-labelledby="at"><div class="mono lab" data-sa>02 / ${esc(ABOUT.label)}</div><h2 class="px st" id="at">About</h2>` +
      `<div class="cols"><p class="px st pull" data-w0="700" data-dmax="100">${esc(ABOUT.pull)}</p><div class="copy" data-sa><p class="lead">${esc(ABOUT.lead)}</p>${ABOUT.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}<dl class="facts">${facts}</dl></div></div>` +
      `<ol class="princ">${principles}</ol></section>\n` +
      `<section class="s" id="skills" aria-labelledby="kt"><div class="mono lab" data-sa>03 / Skills &amp; services</div><h2 class="px st" id="kt">Skills</h2><div class="groups">${groups}</div>` +
      `<div class="tools" data-sa><span class="mono">Tools &amp; techniques</span><ul>${topTools(14)
        .map((t) => `<li class="mono">${esc(t)}</li>`)
        .join('')}</ul></div>` +
      `<div class="proc"><span class="mono" data-sa>The process</span><ol>${steps}</ol></div></section>\n` +
      `<section class="s" id="contact" aria-labelledby="ct"><div class="ct-grid"><div class="mono lab" data-sa>04 / Contact</div><h2 class="px st" id="ct">Contact</h2>` +
      `<div class="ct-body"><p class="lead" data-sa>Have a product, a scene, or a half-formed idea? Let's turn it into something with presence.</p>` +
      `<div class="cta" data-sa><a class="btn" href="mailto:${esc(c.email)}" data-cur="Email" data-mag>Email me${ICON_OUT}</a>` +
      `<button class="btn ghost" id="mail" type="button" data-cur="Copy" data-email="${esc(c.email)}">Copy address</button>` +
      `<span class="mono addr">${esc(c.email)}</span></div><span class="stat mono" id="stat" role="status"></span>` +
      `<ul class="clinks" data-sa>${outbound(c.instagram.url, 'Instagram', c.instagram.handle)}${outbound(c.telegram.url, 'Telegram', c.telegram.handle)}${outbound(c.whatsapp.url, 'WhatsApp', 'Message me')}</ul>` +
      `<p class="mono note" data-sa>${esc(SITE.response)} For a faster hello, find me on social.</p></div>` +
      `<div class="foot-hi" aria-hidden="true"><p class="foot-say">Say <span>hi</span></p></div></div></section>`
    );
  }

  // ── project (shown in the panel) ──
  function renderProject(slug) {
    const index = WORKS.findIndex((w) => w.slug === slug);
    const work = WORKS[index];
    const prev = WORKS[(index - 1 + WORKS.length) % WORKS.length];
    const next = WORKS[(index + 1) % WORKS.length];
    const alt = (i, total) => `${work.title}: image ${i} of ${total}`;

    let hero = '';
    let gallery = work.images;
    if (work.videos.length) {
      hero = video(work.videos[0], `${work.title}, animation`);
    } else if (gallery[0]) {
      hero = `<figure class="hero-media" data-sa>${fullImage(gallery[0], alt(1, work.images.length), 'gi', true)}</figure>`;
      gallery = gallery.slice(1);
    }
    // A second video sits between the project text and the image gallery.
    const moreVideos = work.videos
      .slice(1)
      .map((id, i) => video(id, `${work.title}, animation ${i + 2}`))
      .join('');
    // Alt-text numbering: with a video every image is in the gallery (starts at 1); otherwise image 1 is the hero.
    const offset = work.videos.length ? 1 : 2;

    return (
      `<article class="project" aria-labelledby="pt"><nav class="crumbs mono" aria-label="Breadcrumb"><a href="#works" data-close data-cur="Back">${ICON_BACK} All works</a><span>${esc(work.category)}</span><span>${esc(work.year)}</span></nav>` +
      `<h1 class="px st" id="pt">${esc(work.title)}</h1><p class="plead" data-sa>${esc(work.description)}</p>${hero}` +
      `<dl class="pmeta" data-sa><div><dt class="mono">Discipline</dt><dd>${esc(work.category)}</dd></div><div><dt class="mono">Year</dt><dd>${esc(work.year)}</dd></div><div><dt class="mono">Tools</dt><dd>${work.tools.map(esc).join(' / ')}</dd></div></dl>` +
      `<section class="story" data-sa aria-label="About this project"><span class="mono">The idea</span><p>${esc(work.details)}</p></section>` +
      moreVideos +
      (gallery.length
        ? `<section class="gallery" aria-label="Project gallery">${gallery
            .map(
              (id, i) => `<figure data-sa>${fullImage(id, alt(i + offset, work.images.length), 'gi', false)}</figure>`,
            )
            .join('')}</section>`
        : '') +
      `<nav class="pn" aria-label="More projects" data-sa><a href="#work/${prev.slug}" data-swap data-cur="Prev"><span class="mono">Previous</span><b>${esc(prev.title)}</b></a>` +
      `<a href="#work/${next.slug}" data-swap data-cur="Next"><span class="mono">Next</span><b>${esc(next.title)}</b></a></nav></article>`
    );
  }

  const renderPrivacy = () =>
    `<article class="doc"><nav class="crumbs mono" aria-label="Breadcrumb"><a href="#top" data-close data-cur="Back">${ICON_BACK} Home</a></nav>` +
    `<h1 class="px st" id="pt">Privacy</h1><p class="plead">${esc(PRIVACY.lead)}</p>` +
    PRIVACY.blocks.map(([t, d]) => `<section><h2 class="mono">${esc(t)}</h2><p>${esc(d)}</p></section>`).join('') +
    `<p class="mono">${esc(PRIVACY.updated)}</p></article>`;

  const renderNotFound = () =>
    `<article class="doc"><nav class="crumbs mono"><a href="#top" data-close data-cur="Back">${ICON_BACK} Home</a></nav>` +
    `<h1 class="px st" id="pt">Not found</h1><p class="plead">That project does not exist.</p></article>`;

  /* ════════════════════════════════════════════════════════════════════════════
     5. FEATURES
     ════════════════════════════════════════════════════════════════════════════ */

  /* ── intro: a 000 → 100 counter on a curtain that lifts away ── */
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /** Resolves when the curtain starts to lift, which is when the rest of the page starts up. */
  function runIntro() {
    const curtain = $('#pre');
    const counter = $('#pn');
    const bar = $('#pb');
    // premium.js (GSAP) drives the curtain when it is available; the code below stays as the fallback
    if (window.PREMIUM_INTRO && window.gsap && curtain && counter && bar) return window.PREMIUM_INTRO(curtain, counter, bar, INTRO);
    return new Promise((resolve) => {
      if (!curtain || !counter || !bar) {
        root.classList.remove('pre');
        resolve();
        return;
      }
      root.classList.add('pre');
      const duration = PREFERS_REDUCED ? INTRO.COUNT_MS_REDUCED : INTRO.COUNT_MS;
      const startedAt = performance.now();
      let finished = false;

      const finish = () => {
        if (finished) return;
        finished = true;
        curtain.classList.add('out');
        root.classList.remove('pre');
        resolve();
        setTimeout(() => curtain.remove(), INTRO.CLEANUP_MS);
      };
      const tick = (now) => {
        const t = Math.min(1, (now - startedAt) / duration);
        const value = Math.round(easeInOutCubic(t) * 100);
        counter.textContent = String(value).padStart(3, '0');
        bar.style.transform = 'scaleX(' + value / 100 + ')';
        if (t < 1) requestAnimationFrame(tick);
        else setTimeout(finish, INTRO.SETTLE_MS);
      };
      requestAnimationFrame(tick);
      setTimeout(finish, INTRO.FAILSAFE_MS); // rAF is paused in background tabs
    });
  }

  /* ── colour mode + accent scheme (saved) ── */
  function initTheme() {
    const saved = store.get(MODE_KEY);
    let mode = saved === 'dark' || saved === 'light' ? saved : mq('(prefers-color-scheme: light)') ? 'light' : 'dark';
    let index = Number(store.get(SCHEME_KEY)) || 0;
    const cap = (s) => s[0].toUpperCase() + s.slice(1);

    const apply = (announce) => {
      const list = SCHEMES[mode];
      index %= list.length;
      const scheme = list[index];
      const other = mode === 'dark' ? 'light' : 'dark';
      root.dataset.theme = mode;
      paint(scheme);
      $('#swName').textContent = scheme.name;
      $('#mdName').textContent = cap(mode);
      $('#sw').setAttribute('aria-label', scheme.name + ' colour scheme. Switch to next scheme');
      $('#md').setAttribute('aria-label', cap(mode) + ' mode. Switch to ' + other + ' mode');
      if (announce) $('#live').textContent = cap(mode) + ' mode, ' + scheme.name + ' scheme';
      store.set(MODE_KEY, mode);
      store.set(SCHEME_KEY, String(index));
    };
    $('#sw').addEventListener('click', () => {
      index = (index + 1) % SCHEMES[mode].length;
      apply(true);
    });
    $('#md').addEventListener('click', () => {
      mode = mode === 'dark' ? 'light' : 'dark';
      apply(true);
    });
    apply(false);
  }

  /* ── media fallbacks ──
     • a missing grid thumbnail falls back to the full .webp (a missing full .webp falls back to its .jpg)
     • anything still missing shows the hatched "Media missing" tile and logs the file name */
  function initMedia(scope) {
    $$('img', scope).forEach((img) => {
      const holder = img.closest('.th, figure');
      const fail = () => {
        const full = img.dataset.full;
        if (full && !img.dataset.tried) {
          img.dataset.tried = '1';
          img.src = full;
          return;
        }
        if (holder) holder.classList.add('missing');
        console.warn('Missing image:', img.getAttribute('src'));
      };
      img.addEventListener('error', fail); // always listen: the thumb -> full-size fallback must be able to fail too
      if (img.complete && img.naturalWidth === 0 && img.currentSrc) fail();
    });
    $$('video source', scope).forEach((source) => {
      source.addEventListener('error', () => {
        const holder = source.closest('figure');
        if (holder) holder.classList.add('missing');
        console.warn('Missing video:', source.getAttribute('src'));
      });
    });
  }

  /* ── small page-wide behaviour: copy e-mail ── */
  function initGlobalUi() {
    let clearTimer;
    document.addEventListener('click', async (e) => {
      const button = e.target.closest('#mail');
      const status = $('#stat');
      if (!button || !status) return;
      const email = button.dataset.email || '';
      try {
        await navigator.clipboard.writeText(email);
        status.textContent = 'Copied to clipboard';
      } catch (err) {
        status.textContent = 'Copy failed. Email: ' + email;
      }
      clearTimeout(clearTimer);
      clearTimer = setTimeout(() => {
        status.textContent = '';
      }, 2600);
    });
  }

  /* ── pointer tracking (mouse only) ── */
  function initPointer() {
    const update = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.on = true;
      wake();
    };
    addEventListener('pointermove', update, { passive: true });
    addEventListener('pointerdown', update, { passive: true });
    addEventListener('scroll', wake, { passive: true }); // content moving under a still pointer
    addEventListener('resize', wake);
  }

  /* ── custom cursor: crosshair + hover label (mouse only; the elements don't exist on touch) ── */
  const cursorState = { x: -1, y: -1, hover: '', shown: '' };
  let crossH, crossV, cursorEl, cursorLabel;

  function initCursor() {
    crossH = $('#cl .h');
    crossV = $('#cl .v');
    cursorEl = $('#cur');
    cursorLabel = $('#cx');
    addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'mouse') root.classList.add('cur-on', 'fine');
      },
      { passive: true },
    );
    root.addEventListener('mouseleave', () => root.classList.remove('cur-on'));
    document.addEventListener('pointerover', (e) => {
      const target = e.target.closest && e.target.closest('[data-cur],a,button');
      cursorState.hover = target ? target.dataset.cur || 'Go' : '';
      cursorEl.classList.toggle('hov', !!target);
      wake();
    });
  }

  function updateCursor() {
    if (!root.classList.contains('cur-on')) return null;
    const x = pointer.x;
    const y = pointer.y;
    const moved = x !== cursorState.x || y !== cursorState.y;
    cursorState.x = x;
    cursorState.y = y;
    crossH.style.transform = 'translate3d(0,' + y + 'px,0)';
    crossV.style.transform = 'translate3d(' + x + 'px,0,0)';
    cursorEl.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    const text = cursorState.hover;
    if (text !== cursorState.shown) {
      cursorLabel.textContent = text;
      cursorState.shown = text;
    }
    // flip the read-out to the other side near the right / bottom edges
    cursorEl.classList.toggle('fx', x > innerWidth - 190);
    cursorEl.classList.toggle('fy', y > innerHeight - 50);
    return { active: moved };
  }

  /* ── magnetic controls: links / buttons lean toward the pointer within MAG_REACH px ── */
  let magnets = [];
  const scrollerOffset = (t) => (t.scroller ? [t.scroller.scrollLeft, t.scroller.scrollTop] : [scrollX, scrollY]);

  function refreshMagnets() {
    magnets.forEach((t) => {
      t.el.style.translate = '';
    });
    const panel = $('#panel');
    const panelOpen = panel && panel.classList.contains('open');
    magnets = $$('a[href],button,[data-mag]')
      .filter(
        (el) =>
          !el.closest('#hud') &&
          !el.classList.contains('skipnav') &&
          !el.classList.contains('gone') &&
          !el.closest('[inert]'),
      )
      .map((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width || r.width > MOTION.MAG_MAX_W || r.height > MOTION.MAG_MAX_H) return null;
        const fixed = !!el.closest('.nav,.dock,.skip,.panel-x');
        const scroller = !fixed && panelOpen && panel.contains(el) ? panel : null;
        const t = { el, fixed, scroller, x: 0, y: 0, w: r.width, h: r.height, cx: 0, cy: 0, lx: 0, ly: 0 };
        const off = fixed ? [0, 0] : scrollerOffset(t);
        t.x = r.left + off[0];
        t.y = r.top + off[1];
        return t;
      })
      .filter(Boolean);
  }

  function bindMagnetRefresh() {
    let queued = false;
    const queue = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        refreshMagnets();
      });
    };
    addEventListener('resize', queue);
    addEventListener('load', queue);
    if (window.ResizeObserver) new ResizeObserver(queue).observe($('#top'));
    if (document.fonts) document.fonts.ready.then(queue);
  }

  function stepMagnets() {
    if (!magnets.length) return null;
    const { MAG_REACH, MAG_PULL, MAG_MAX, MAG_EASE } = MOTION;
    let active = false;
    for (const t of magnets) {
      const off = t.fixed ? [0, 0] : scrollerOffset(t);
      const left = t.x - off[0];
      const top = t.y - off[1];
      const dx = Math.max(left - pointer.x, 0, pointer.x - (left + t.w));
      const dy = Math.max(top - pointer.y, 0, pointer.y - (top + t.h));
      const strength = pointer.on ? Math.max(0, 1 - Math.hypot(dx, dy) / MAG_REACH) : 0;
      const goalX = strength ? clamp((pointer.x - (left + t.w / 2)) * MAG_PULL * strength, -MAG_MAX, MAG_MAX) : 0;
      const goalY = strength ? clamp((pointer.y - (top + t.h / 2)) * MAG_PULL * strength, -MAG_MAX, MAG_MAX) : 0;
      t.cx += (goalX - t.cx) * MAG_EASE;
      t.cy += (goalY - t.cy) * MAG_EASE;
      if (Math.abs(t.cx - goalX) > 0.05 || Math.abs(t.cy - goalY) > 0.05) active = true;
      if (Math.abs(t.cx - t.lx) > 0.05 || Math.abs(t.cy - t.ly) > 0.05) {
        t.lx = t.cx;
        t.ly = t.cy;
        t.el.style.translate =
          Math.abs(t.cx) < 0.05 && Math.abs(t.cy) < 0.05 ? '' : t.cx.toFixed(2) + 'px ' + t.cy.toFixed(2) + 'px';
      }
    }
    return { active };
  }

  /* ── interactive display headings (.px) ──
     Every heading is split into per-letter spans. They reveal as stroke → fill (all devices, once), and on
     desktop the letters morph along the font's weight/width axes near the mouse. Touch devices skip the
     morphing entirely: no per-frame work, same look. */
  const headings = [];
  const SAMPLES = 9; // engine B: widths sampled along the morph

  function splitHeading(el) {
    const text = (el.textContent || '').trim();
    const words = text.split(' ');
    const w0 = Number(el.dataset.w0) || MOTION.W_REST;
    const dmax = Number(el.dataset.dmax) || MOTION.D_MAX;
    const d0 = MOTION.D_REST;

    el.dataset.split = '1';
    el.textContent = '';
    el.style.setProperty('--w0', String(w0));
    el.style.setProperty('--d0', String(d0));

    const sr = document.createElement('span');
    sr.className = 'sr';
    sr.textContent = text;
    el.appendChild(sr);

    const letters = [];
    let n = 0;
    words.forEach((word, wi) => {
      const wordEl = document.createElement('span');
      wordEl.className = 'w';
      wordEl.setAttribute('aria-hidden', 'true');
      for (const ch of word) {
        const l = document.createElement('span');
        l.className = 'l';
        l.textContent = ch;
        l.dataset.c = ch; // the stroke → fill reveal draws the ink as a copy of this glyph (::after)
        l.style.setProperty('--d', (n * MOTION.STROKE_STAGGER) / 1000 + 's'); // stroke stagger
        l.style.setProperty('--f', (n * MOTION.FILL_STAGGER) / 1000 + 's'); // fill stagger
        n++;
        wordEl.appendChild(l);
        letters.push({
          el: l,
          ch,
          cw: w0,
          cd: d0,
          lq: 0, // engine A: index of the font-variation step last written (0 = rest)
          x: 0,
          y: 0,
          ck: 0,
          lk: -1,
          lx: 0,
          cx: 0,
          cy: 0,
          wpx: 0,
          ky: 0, // hover wave: offset (px, down positive), speed (px/s), pending kick time (ms) and speed, offset written to the DOM,
          kv: 0, // and the letter centre read when the wave started
          kt: 0,
          ka: 0,
          kw: 0,
          ox: 0,
          oy: 0,
          zy: 0, // scroll stretch: drive-following value (-1 to 1), its speed, level index last written (ZN = rest), the letter-centre shift that level causes (px; the morph subtracts it), time scale (lag)
          zv: 0,
          zi: ZN,
          sx: 0,
          sy: 0,
          zr: 1,
        });
      }
      el.appendChild(wordEl);
      if (wi < words.length - 1) el.appendChild(document.createTextNode(' '));
    });

    letters.forEach((l, i) => {
      l.zr = 1 / (1 + (STRETCH.LAG * i) / Math.max(1, letters.length - 1)); // later letters answer slower: the phase lag that bends a word
    });

    const pull = el.classList.contains('pull');
    const heading = {
      el,
      letters,
      index: headings.length,
      visible: false,
      fontSize: 100,
      busy: false,
      w0,
      d0,
      dmax,
      engineB: ENGINE_B && FINE && !REDUCED && (el.id === 'heroName' || el.tagName === 'H2'),
      table: null,
      lines: null,
      pageRect: { left: 0, top: 0, width: 1, height: 1 },
      reach: el.classList.contains('pull') ? KINETIC.PULL_REACH_EM : KINETIC.REACH_EM,
      onEnter: null, // pointerenter listener (hover wave), removed in disposeHeadings
      enter: false, // an entry is waiting for the next frame, at (ex, ey)
      ex: 0,
      ey: 0,
      wave: false, // letters of this heading are moving or have a kick pending
      et: 0, // timeStamp of the pointerenter that is waiting (the wave starts at that moment, not at the next frame)
      qf: 0, // engine A step table: the font size it was made for, the number of steps and the strings (made on first use)
      qn: 1,
      lut: [],
      k2: STRETCH_ON && el.id !== 'heroName' && !(ENGINE_B && FINE && !REDUCED && el.tagName === 'H2'), // scroll stretch applies (engine B headings and the hero name are left alone)
      blk: pull, // the pull-quote moves as one block (state in `b`), every other heading letter by letter
      b: { zy: 0, zv: 0, zi: ZN },
      ub: { left: 0, right: 0, top: 0, bottom: 0 }, // the block's untransformed box while it is stretched (preallocated)
      inPanel: !!el.closest('#panel'), // answers the panel's own scrolling as well as the page's
      kc: 0, // px from the letter's transform origin up (negative) or down to its centre: the shift of the letter centre is kc x (scale - 1) in y and kc x tan(skew) in x
      zk: '', // what the tables below were made for
      zlut: [], // transform string per level
      zT: [], // tan(skew) per level
      zS: [], // vertical scale per level
      zbusy: false, // some letter (or the block) is not at rest
    };
    headings.push(heading);
    return heading;
  }

  const pageRectOf = (el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left + scrollX, top: r.top + scrollY, width: r.width, height: r.height };
  };

  // which headings are on (or near) screen — desktop, and touch for the scroll stretch
  const visibilityObserver = FINE || STRETCH_ON
    ? new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const h = headings.find((x) => x.el === entry.target);
            if (h) h.visible = entry.isIntersecting;
          });
          wake();
        },
        { rootMargin: '120px' },
      )
    : null;

  // once a letter's ink copy (::after) has faded out, drop it, so finished headings carry no duplicate text to lay out while they morph
  document.addEventListener('transitionend', (e) => {
    if (e.pseudoElement === '::after' && e.propertyName === 'opacity' && e.target.classList && e.target.classList.contains('l')) e.target.classList.add('d');
  });

  // stroke → fill reveal the first time a heading scrolls into view
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add('stroke');
        setTimeout(() => el.classList.add('on'), MOTION.HOLD_MS);
        revealObserver.unobserve(el);
      });
    },
    { threshold: 0.25 },
  );

  // Scroll stretch tables (K2), made when the heading's letter (or block) size changes: one transform string, tan(skew) and scale per level, and kc.
  // The skew angle is bounded so that the top edge of a letter (or of the pull-quote block) moves sideways at most SKEW_MAX_PX (PULL_SKEW_MAX_PX).
  function measureStretch(h) {
    const cs = getComputedStyle(h.blk ? h.el : h.letters[0].el); // computed height and origin are the untransformed box, whatever is written now
    const hl = parseFloat(cs.height);
    const oy = parseFloat(cs.transformOrigin.split(' ')[1]);
    if (!(hl > 0) || !isFinite(oy)) return;
    const key = hl + '|' + oy;
    if (key === h.zk) return;
    h.zk = key;
    h.kc = h.blk ? 0 : hl / 2 - oy;
    const sgn = STRETCH.SKEW_DEG < 0 ? -1 : 1;
    const amax = Math.atan(Math.min(Math.tan((Math.abs(STRETCH.SKEW_DEG) * Math.PI) / 180), (h.blk ? STRETCH.PULL_SKEW_MAX_PX : STRETCH.SKEW_MAX_PX) / hl));
    h.zlut.length = h.zT.length = h.zS.length = 0;
    for (let k = 0; k <= 2 * ZN; k++) {
      const x = (k - ZN) / ZN;
      const a = sgn * amax * x;
      const sy = 1 + STRETCH.SY * Math.abs(x);
      h.zS.push(sy);
      h.zT.push(Math.tan(a));
      h.zlut.push(k === ZN ? '' : 'scaleY(' + sy.toFixed(4) + ') skewX(' + ((a * 180) / Math.PI).toFixed(3) + 'deg)');
    }
  }

  function measureHeadings() {
    if (!FINE && !STRETCH_ON) return;
    headings.forEach((h) => {
      if (FINE) {
        h.fontSize = parseFloat(getComputedStyle(h.el).fontSize); // the hover morph's inputs: not needed on touch
        h.pageRect = pageRectOf(h.el);
      }
      if (h.k2) measureStretch(h);
      if (h.engineB && h.table) {
        h.lines.forEach((line) => {
          line.rect = pageRectOf(line.word);
        });
        layoutLines(h, true);
      }
    });
  }

  function initHeadings(scope) {
    $$('.px', scope).forEach((el) => {
      if (el.dataset.split) return;
      const h = splitHeading(el);
      if (WAVE_ON && el.id !== 'heroName') {
        // a mouse or pen entering the heading starts the wave; touch never does (a hybrid's finger fires pointerenter too)
        h.onEnter = (e) => {
          if (e.pointerType === 'touch') return;
          h.enter = true;
          h.et = e.timeStamp;
          h.ex = e.clientX;
          h.ey = e.clientY;
          wake();
        };
        el.addEventListener('pointerenter', h.onEnter);
      }
      if (visibilityObserver) visibilityObserver.observe(el);
      if (el.id !== 'heroName') {
        // the hero name is revealed by the hero sequence
        if (REDUCED) el.classList.add('stroke', 'on');
        else revealObserver.observe(el);
      }
    });
    measureHeadings();
    if (FINE || STRETCH_ON) {
      (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
        // widths are only right once fonts are in
        headings.forEach((h) => {
          if (h.engineB && !h.table) enableEngineB(h);
        });
        measureHeadings();
        wake();
      });
    }
  }

  function disposeHeadings(scope) {
    for (let i = headings.length - 1; i >= 0; i--) {
      const h = headings[i];
      if (!scope.contains(h.el)) continue;
      if (h.onEnter) h.el.removeEventListener('pointerenter', h.onEnter);
      if (visibilityObserver) visibilityObserver.unobserve(h.el);
      revealObserver.unobserve(h.el);
      headings.splice(i, 1);
    }
  }

  function bindHeadingMeasure() {
    if (!FINE && !STRETCH_ON) return;
    addEventListener('resize', measureHeadings);
    addEventListener('load', measureHeadings);
    if (window.ResizeObserver) {
      let queued = false;
      new ResizeObserver(() => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
          queued = false;
          measureHeadings();
          wake();
        });
      }).observe($('#top'));
    }
  }

  // engine A (default): each letter's weight/width eases toward a target set by its distance from the pointer
  function stepEngineA(item) {
    const h = item.heading;
    const weightFloor = REDUCED ? MOTION.CALM_W_MIN : MOTION.W_MIN;
    // Steps: wght and wdth move together (same ease), so one number 0..qn describes a letter and every letter of a heading
    // shares the same few strings. A new font-variation value costs a new font instance in layout; a cached one is 2 to 4
    // times cheaper. qn follows the font size (a full morph widens a letter by about 0.0077 px per font px per width unit).
    if (h.qf !== h.fontSize) {
      h.qf = h.fontSize;
      h.qn = Math.max(8, Math.ceil((h.fontSize * (h.dmax - h.d0) * 0.0077) / MOTION.Q_STEP_PX));
      h.lut = [];
    }
    let moving = false;
    let writes = 0;
    for (const letter of h.letters) {
      let influence = 0;
      if (item.near)
        influence = smooth(clamp(1 - Math.hypot(letter.x - item.px, letter.y - item.py) / item.radius, 0, 1));
      const targetW = h.w0 - (h.w0 - weightFloor) * influence;
      const targetD = REDUCED ? h.d0 : h.d0 + (h.dmax - h.d0) * influence;
      letter.cw += (targetW - letter.cw) * MOTION.EASE;
      letter.cd += (targetD - letter.cd) * MOTION.EASE;
      if (Math.abs(letter.cw - targetW) > 0.4 || Math.abs(letter.cd - targetD) > 0.2) moving = true;
      const q = Math.round(((h.w0 - letter.cw) / (h.w0 - weightFloor)) * h.qn);
      if (q !== letter.lq) {
        letter.lq = q;
        letter.el.style.fontVariationSettings = q === 0 ? '' : h.lut[q] || (h.lut[q] = variation(h, q / h.qn)); // step 0 is the rest: no inline value at all, exactly the heading before any hover
        writes++;
      }
    }
    h.busy = moving;
    return writes;
  }

  // engine B (opt-in, ?engine=b): glyph widths are sampled once; letters are positioned by arithmetic, no DOM reads per frame
  const variation = (h, t) =>
    '"wght" ' + (h.w0 - (h.w0 - MOTION.W_MIN) * t).toFixed(1) + ',"wdth" ' + (h.d0 + (h.dmax - h.d0) * t).toFixed(1);

  function buildWidthTable(h) {
    const style = getComputedStyle(h.el);
    const chars = Array.from(new Set(h.letters.map((l) => l.ch)));
    const probeEl = document.createElement('div');
    probeEl.setAttribute('aria-hidden', 'true');
    probeEl.style.cssText =
      'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;font-size:100px;letter-spacing:-.01em;font-family:' +
      style.fontFamily +
      ';text-transform:' +
      style.textTransform;
    const spans = chars.map((ch) => {
      const s = document.createElement('span');
      s.textContent = ch;
      s.style.display = 'inline-block';
      probeEl.appendChild(s);
      return s;
    });
    document.body.appendChild(probeEl);
    const table = {};
    chars.forEach((ch) => {
      table[ch] = [];
    });
    for (let i = 0; i < SAMPLES; i++) {
      const settings = variation(h, i / (SAMPLES - 1));
      spans.forEach((s) => {
        s.style.fontVariationSettings = settings;
      }); // all writes…
      spans.forEach((s, n) => table[chars[n]].push(s.getBoundingClientRect().width / 100)); // …then all reads
    }
    probeEl.remove();
    h.table = table;
  }

  function widthAt(h, ch, k) {
    const row = h.table[ch];
    const pos = k * (SAMPLES - 1);
    const i = Math.min(SAMPLES - 2, pos | 0);
    const f = pos - i;
    return row[i] * (1 - f) + row[i + 1] * f;
  }

  function layoutLines(h, force) {
    let writes = 0;
    for (const line of h.lines) {
      let total = 0;
      for (const l of line.letters) {
        l.wpx = widthAt(h, l.ch, l.ck) * h.fontSize;
        total += l.wpx;
      }
      let offset = line.rightAligned ? line.rect.width - total : 0;
      for (const l of line.letters) {
        l.cx = line.rect.left + offset + l.wpx / 2;
        l.cy = line.rect.top + line.rect.height / 2;
        if (force || Math.abs(l.ck - l.lk) > 0.002 || Math.abs(offset - l.lx) > 0.3) {
          l.lk = l.ck;
          l.lx = offset;
          l.el.style.fontVariationSettings = variation(h, l.ck);
          l.el.style.transform = 'translate3d(' + offset.toFixed(2) + 'px,0,0)';
          writes++;
        }
        offset += l.wpx;
      }
    }
    return writes;
  }

  function enableEngineB(h) {
    buildWidthTable(h);
    h.lines = $$('.w', h.el).map((word, i, all) => ({
      word,
      letters: h.letters.filter((l) => l.el.parentNode === word),
      rightAligned: h.el.id === 'heroName' && i === all.length - 1,
      rect: { left: 0, top: 0, width: 0, height: 0 },
    }));
    h.el.classList.add('bm');
  }

  function stepEngineB(h, px, py, radius, near) {
    let moving = false;
    for (const line of h.lines) {
      for (const l of line.letters) {
        let influence = 0;
        if (near) influence = smooth(clamp(1 - Math.hypot(l.cx - px, l.cy - py) / radius, 0, 1));
        l.ck += (influence - l.ck) * MOTION.EASE;
        if (Math.abs(l.ck - influence) > 0.004) moving = true;
      }
    }
    h.busy = moving;
    return layoutLines(h, false);
  }

  /*
   * Hover wave (K1). The wave only writes the individual `translate` property on letters (never `transform`, which engine B owns)
   * and removes it at rest. No allocation: numbers on the letters, one time-based step per frame, nothing runs once settled.
   */
  let kLast = 0; // timestamp of the previous wave step; 0 = no wave was running (the first step then has dt 0)
  let waveOn = false;
  function anyWave() {
    for (let i = 0; i < headings.length; i++) if (headings[i].wave) return true;
    return false;
  }
  // A heading was entered: find the entry letter (the one nearest the pointer) and give every letter its kick time and size.
  // Reads only; runs before any write of the frame. A re-entry mid-wave keeps every letter's current offset and speed (it only
  // replaces the kicks that have not fired yet), so the motion is redirected from where it is.
  function waveEnter(now) {
    for (let i = 0; i < headings.length; i++) {
      const h = headings[i];
      if (!h.enter) continue;
      h.enter = false;
      // the wave starts when the pointer entered (event timestamp; at most 100 ms and never later than this frame), so the
      // entry letter already moves in this frame instead of one frame later
      const age = now - h.et;
      const t0 = h.et > 0 && age >= 0 && age <= 100 ? h.et : now;
      h.et = 0;
      if (!anyWave()) kLast = t0;
      const ls = h.letters;
      const ub = h.blk && h.b.zi !== ZN ? unBlock(h, h.el.getBoundingClientRect()) : null;
      let best = 0;
      let bd = Infinity;
      for (let j = 0; j < ls.length; j++) {
        const l = ls[j];
        restCenter(h, l, l.el.getBoundingClientRect(), ub); // the rect includes the offset written last frame and the scroll stretch
        l.ox = cX;
        l.oy = cY;
        const d = Math.hypot(l.ox - h.ex, l.oy - h.ey);
        if (d < bd) {
          bd = d;
          best = j;
        }
      }
      const bx = ls[best].ox;
      const by = ls[best].oy;
      const fs = h.fontSize;
      const reach = h.reach * fs;
      for (let j = 0; j < ls.length; j++) {
        const l = ls[j];
        const d = Math.hypot(l.ox - bx, l.oy - by);
        const a = smooth(clamp(1 - d / reach, 0, 1));
        l.kt = a > 0.02 ? t0 + (d / fs / KINETIC.SPEED) * 1000 : 0;
        l.ka = a * KINETIC.RISE * fs * SPRING.kick;
      }
      h.wave = true;
    }
  }
  // One damped-spring step of a letter over dt seconds (exact solution, so it is frame-rate independent): e = exp(-g dt), c = cos(wd dt), s = sin(wd dt) / wd.
  function springStep(l, e, c, s) {
    const { w0, g } = SPRING;
    const y = l.ky;
    const v = l.kv;
    l.ky = e * (y * c + (v + g * y) * s);
    l.kv = e * (v * c - (g * v + w0 * w0 * y) * s);
  }
  // One step of every letter's spring. A letter's kick is applied at its own kick time inside the step (the spring runs up to
  // it, gets the kick, then runs the rest), so the ripple does not snap to frame boundaries.
  function waveStep(now) {
    if (!anyWave()) {
      kLast = 0;
      waveOn = false;
      return 0;
    }
    const prev = kLast || now;
    const dt = Math.min((now - prev) / 1000, KINETIC.DT_MAX_S);
    kLast = now;
    const { g, wd } = SPRING;
    const e = Math.exp(-g * dt);
    const c = Math.cos(wd * dt);
    const s = Math.sin(wd * dt) / wd;
    let writes = 0;
    waveOn = false;
    for (let i = 0; i < headings.length; i++) {
      const h = headings[i];
      if (!h.wave) continue;
      const ls = h.letters;
      let busy = false;
      for (let j = 0; j < ls.length; j++) {
        const l = ls[j];
        let rest = dt; // seconds of this step still to integrate
        if (l.kt) {
          if (now >= l.kt) {
            const k = Math.min(Math.max(l.kt - prev, 0) / 1000, dt); // seconds from the step start to the kick
            if (k > 0 && (l.ky !== 0 || l.kv !== 0)) springStep(l, Math.exp(-g * k), Math.cos(wd * k), Math.sin(wd * k) / wd);
            l.kv = Math.max(l.kv - l.ka, -l.ka); // up is negative; a rapid re-entry cannot stack past one kick
            l.kt = 0;
            rest = dt - k;
          } else busy = true;
        }
        if (l.ky === 0 && l.kv === 0) continue;
        if (rest > 0) {
          if (rest === dt) springStep(l, e, c, s);
          else springStep(l, Math.exp(-g * rest), Math.cos(wd * rest), Math.sin(wd * rest) / wd);
        }
        if (Math.abs(l.ky) < KINETIC.REST_PX && Math.abs(l.kv) < KINETIC.REST_V) {
          l.ky = 0;
          l.kv = 0;
        } else busy = true;
        const q = Math.round(l.ky * 100) / 100;
        if (q !== l.kw) {
          l.kw = q;
          l.el.style.translate = q === 0 ? '' : '0 ' + q + 'px';
          writes++;
        }
      }
      h.wave = busy;
      if (busy) waveOn = true;
    }
    if (!waveOn) kLast = 0;
    return writes;
  }

  /*
   * Scroll stretch (K2), run by the heading loop (no loop of its own). The drive is the L5 scroll speed (window.lenis.speed, px/s: the page, and for a heading inside
   * the project panel also the panel's own), turned into -1..1. Every letter (or, for the pull-quote, the one block) follows it with the same exact damped spring as the
   * hover wave (zSpring: exact step over dt, frame-rate independent, nothing allocated); letter j answers with a time scale zr, so later letters lag. The value is rounded
   * to a level and written to the inline `transform` only when the level changes; at rest the style is removed. Reads nothing from layout.
   */
  let zLast = 0;
  let zOn = false;
  // The pull-quote's box before its block transform (origin: bottom edge; scale s and skew t from its level): the transformed box keeps its bottom, has height s x H and is
  // |t| x H wider, with its centre moved t x H / 2 sideways. Preallocated, so the morph's `near` test sees the same box as without the stretch.
  function unBlock(h, r) {
    const t = h.zT[h.b.zi];
    const H = r.height / h.zS[h.b.zi];
    const W = r.width - Math.abs(t) * H;
    const cx = r.left + r.width / 2 + (t * H) / 2;
    const u = h.ub;
    u.left = cx - W / 2;
    u.right = cx + W / 2;
    u.bottom = r.bottom;
    u.top = r.bottom - H;
    return u;
  }
  // The centre of a letter as it is at rest, from its live rect: minus the hover wave's offset (kw) and the scroll stretch's shift of the letter centre (sx, sy; 0 at rest).
  // In a stretched pull-quote (ub = its box before the transform) scale and skew are undone about the block's origin (ub.bottom) first; the wave offset sits inside the block's transform.
  let cX = 0;
  let cY = 0;
  function restCenter(h, l, r, ub) {
    if (ub) {
      const dy = (r.top + r.height / 2 - ub.bottom) / h.zS[h.b.zi];
      cX = r.left + r.width / 2 - h.zT[h.b.zi] * dy;
      cY = ub.bottom + dy - l.kw;
    } else {
      cX = r.left + r.width / 2 - l.sx;
      cY = r.top + r.height / 2 - l.kw - l.sy;
    }
  }
  function zSpring(o, u, d) {
    const { w0, g, wd } = SPRING2;
    const e = Math.exp(-g * d);
    const c = Math.cos(wd * d);
    const s = Math.sin(wd * d) / wd;
    const err = o.zy - u;
    const v = o.zv;
    o.zy = u + e * (err * c + (v + g * err) * s);
    o.zv = e * (v * c - (g * v + w0 * w0 * err) * s);
    if (u === 0 && Math.abs(o.zy) * ZN < 0.5 && Math.abs(o.zv) < STRETCH.REST_V) {
      o.zy = 0;
      o.zv = 0;
      return false;
    }
    return true;
  }
  const zLevel = (o) => ZN + Math.max(-ZN, Math.min(ZN, Math.round(o.zy * ZN)));
  function stretchStep(now) {
    const L = window.lenis;
    const sp = L && L.speed;
    const dt = Math.min((now - (zLast || now)) / 1000, STRETCH.DT_MAX_S); // 0 on the first frame after a rest
    zLast = now;
    let writes = 0;
    zOn = false;
    for (let i = 0; i < headings.length; i++) {
      const h = headings[i];
      if (!h.k2 || !h.zlut.length) continue;
      let u = 0;
      if (sp && h.visible) {
        const v = h.inPanel ? sp.page + sp.panel : sp.page;
        const a = Math.abs(v);
        if (a > STRETCH.DEAD) u = Math.min(1, (a - STRETCH.DEAD) / (STRETCH.SPEED_REF - STRETCH.DEAD)) * (v < 0 ? -1 : 1);
      }
      if (u === 0 && !h.zbusy) continue;
      let busy = false;
      if (h.blk) {
        const o = h.b;
        if (zSpring(o, u, dt)) busy = true;
        const k = zLevel(o);
        if (k !== o.zi) {
          o.zi = k;
          h.el.style.transform = h.zlut[k];
          writes++;
        }
      } else {
        const ls = h.letters;
        for (let j = 0; j < ls.length; j++) {
          const l = ls[j];
          if (u === 0 && l.zy === 0 && l.zv === 0) continue;
          if (zSpring(l, u, dt * l.zr)) busy = true;
          const k = zLevel(l);
          if (k !== l.zi) {
            l.zi = k;
            l.el.style.transform = h.zlut[k];
            l.sx = h.zT[k] * h.kc; // where the letter's centre went (the morph subtracts it)
            l.sy = (h.zS[k] - 1) * h.kc;
            writes++;
          }
        }
      }
      h.zbusy = busy;
      if (busy) zOn = true;
    }
    if (!zOn) zLast = 0;
    return writes;
  }

  function stepStretchOnly(now) {
    const writes = stretchStep(now);
    return { writes, active: zOn || writes > 0 };
  }

  /** Per frame (mouse devices only). */
  function stepHeadings(now) {
    // Reduced motion keeps the heading at its resting font variation; pointer proximity must not animate it.
    if (REDUCED) return { writes: 0, active: false };
    if (WAVE_ON) waveEnter(now);
    const queueA = [];
    let writes = 0;
    let active = false;

    for (const h of headings) {
      if (!h.visible) continue;
      const radius = Math.max(140, h.fontSize * MOTION.RADIUS);
      if (h.engineB && h.table) {
        const box = h.pageRect;
        const ox = pointer.x + scrollX;
        const oy = pointer.y + scrollY;
        const near =
          pointer.on &&
          ox > box.left - radius &&
          ox < box.left + box.width + radius &&
          oy > box.top - radius &&
          oy < box.top + box.height + radius;
        if (!near && !h.busy) continue;
        writes += stepEngineB(h, ox, oy, radius, near);
      } else {
        let box = h.el.getBoundingClientRect(); // live rect: correct inside the scrolling project panel too
        if (h.blk && h.b.zi !== ZN) box = unBlock(h, box); // a stretched pull-quote: the box it has at rest, so `near` is as before
        const near =
          pointer.on &&
          pointer.x > box.left - radius &&
          pointer.x < box.right + radius &&
          pointer.y > box.top - radius &&
          pointer.y < box.bottom + radius;
        if (!near && !h.busy) continue;
        queueA.push({ heading: h, px: pointer.x, py: pointer.y, radius, near, ub: h.blk && h.b.zi !== ZN ? box : null });
      }
    }
    // engine A: read every letter centre first (one layout), then write
    queueA.forEach((item) => {
      const hh = item.heading;
      const ub = item.ub;
      hh.letters.forEach((l) => {
        restCenter(hh, l, l.el.getBoundingClientRect(), ub); // the morph sees the resting position, as before
        l.x = cX;
        l.y = cY;
      });
    });
    queueA.forEach((item) => {
      writes += stepEngineA(item);
    });
    headings.forEach((h) => {
      if (h.busy) active = true;
    });
    if (WAVE_ON) writes += waveStep(now);
    if (STRETCH_ON) writes += stretchStep(now);
    return { writes, active: active || waveOn || zOn || writes > 0 };
  }

  /* ── hero sequence (home): name outline draws → ink wipes up → tagline types in → "Skip intro" fades ── */
  let typeToken = 0;
  let heroTimers = [];
  const later = (fn, ms) => {
    heroTimers.push(setTimeout(fn, ms));
  };
  const markReady = () => {
    root.dataset.ready = '1';
  }; // test hook: the hero sequence has finished
  const hideSkip = () => {
    const s = $('#skip');
    if (s) { s.classList.add('gone'); s.tabIndex = -1; }
  };

  function showTagline() {
    const typed = $('#tagv');
    const tag = $('#tag');
    if (!typed || !tag) return;
    typeToken++; // cancels a typing run in progress
    typed.textContent = tag.dataset.text || '';
  }
  function typeTagline() {
    const typed = $('#tagv');
    const tag = $('#tag');
    if (!typed || !tag) return;
    const token = ++typeToken;
    const text = tag.dataset.text || '';
    let n = 0;
    (function step() {
      if (token !== typeToken) return;
      typed.textContent = text.slice(0, ++n);
      if (n < text.length) setTimeout(step, MOTION.TYPE_MS);
    })();
  }
  function snapHero() {
    document.body.classList.add('go');
    const hero = $('#heroName');
    if (hero) hero.classList.add('snap', 'stroke', 'on');
    showTagline();
    hideSkip();
    markReady();
  }
  function heroIntro() {
    const hero = $('#heroName');
    if (REDUCED) {
      hero.classList.add('stroke', 'on');
      document.body.classList.add('go');
      showTagline();
      hideSkip();
      markReady();
      return;
    }
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        document.body.classList.add('go');
        hero.classList.add('stroke');
      }),
    );
    later(() => hero.classList.add('on'), MOTION.FILL_MS);
    later(typeTagline, MOTION.FILL_MS + 300);
    later(hideSkip, MOTION.INTRO_END_MS);
    later(markReady, MOTION.INTRO_END_MS + 700);
    $('#skip').addEventListener('click', () => {
      heroTimers.forEach(clearTimeout); // otherwise the tagline would start typing again after the skip
      heroTimers = [];
      snapHero();
    });
  }

  /* ── works grid: justified rows, filters ── */
  // cuts the cards, in order, into rows whose heights sit closest to the target's; only the last row may fall short
  function packRows(ars, { target, max, alone = Infinity }) {
    const best = [0];
    const from = [];
    for (let i = 1; i <= ars.length; i++) {
      best[i] = Infinity;
      for (let k = 1, sum = 0; k <= max && k <= i; k++) {
        sum += ars[i - k];
        if (k > 1 && ars.slice(i - k, i).some((ar) => ar >= alone)) continue;
        const short = i === ars.length && sum < target;
        const miss = short ? (1 - sum / target) / 2 : target / sum - 1; // height error: tall rows cost most
        const cost = best[i - k] + miss * miss + (short && k === 1 && i > 1 ? 0.5 : 0); // 0.5: no lonely last card
        if (cost < best[i]) {
          best[i] = cost;
          from[i] = i - k;
        }
      }
    }
    const ends = [];
    for (let i = ars.length; i > 0; i = from[i]) ends.unshift([from[i], i]);
    return ends;
  }

  // gives every visible card its share of a row (--s) and the row's card count (--n); polish.js turns them into widths
  function layoutRows(tiles) {
    const mode = rowMode();
    const shown = tiles.filter((t) => !t.hidden);
    const bySlug = new Map(shown.map((t) => [t.dataset.slug, t]));
    const rows = [];
    if (shown.length === tiles.length) ROWS[mode].forEach((row) => rows.push(row.map((s) => bySlug.get(s)).filter(Boolean)));
    const placed = new Set(rows.flat());
    const rest = shown.filter((t) => !placed.has(t));
    packRows(rest.map((t) => +t.dataset.ar), PACK[mode]).forEach(([a, b]) => rows.push(rest.slice(a, b)));
    rows.forEach((row, i) => {
      const sum = row.reduce((n, t) => n + +t.dataset.ar, 0);
      const full = i === rows.length - 1 ? Math.max(sum, PACK[mode].min) : sum; // a short last row is not blown up
      row.forEach((t) => {
        t.style.setProperty('--s', (+t.dataset.ar / full).toFixed(5));
        t.style.setProperty('--n', row.length);
      });
    });
  }

  function initWorks() {
    const grid = $('#grid');
    const tiles = $$('.tile', grid);
    const chips = $('#chips');
    const count = $('#count');
    layoutRows(tiles);
    narrow.addEventListener('change', () => {
      const bySlug = new Map(tiles.map((t) => [t.dataset.slug, t]));
      tiles.splice(0, tiles.length, ...gridOrder().map((w) => bySlug.get(w.slug)));
      tiles.forEach((t) => grid.appendChild(t));
      layoutRows(tiles);
    });

    chips.hidden = false; // shipped hidden: nothing to filter with if the script fails
    chips.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      const category = chip.dataset.cat || '';
      const has = chip.dataset.has || '';
      let shown = 0;
      tiles.forEach((tile) => {
        const match = (!category || tile.dataset.cat === category) && (!has || tile.dataset.has.split(' ').includes(has));
        tile.hidden = !match;
        if (match) shown++;
      });
      layoutRows(tiles);
      $$('.chip', chips).forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      count.textContent = shown + (shown === 1 ? ' project' : ' projects') + (category ? ' in ' + category : has ? ' with ' + has : '');
    });
  }

  /* ── cards: tiles near the mouse drift toward it and an accent glow follows (mouse only) ──
     Pointer events only record a position; the work happens once per frame: read all rects, then write. */
  const REACH = 48; // px from a card's edge before it reacts
  const DRIFT = 10; // max drift in px
  const desktopMouse = matchMedia('(min-width:900px) and (hover:hover)');
  const cards = { tiles: [], active: new Set(), x: 0, y: 0, dirty: false };

  function releaseCard(tile) {
    cards.active.delete(tile);
    tile.style.removeProperty('--tx');
    tile.style.removeProperty('--ty');
  }

  function initCards() {
    cards.tiles = $$('.tile', $('#grid'));
    if (!FINE || REDUCED) return;
    document.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse' || !desktopMouse.matches) return;
        cards.x = e.clientX;
        cards.y = e.clientY;
        cards.dirty = true;
        wake();
      },
      { passive: true },
    );
    root.addEventListener('mouseleave', () => {
      cards.dirty = false;
      cards.tiles.forEach(releaseCard);
    });
  }

  function stepCards() {
    if (!cards.dirty || viewportOff() || $('#panel').classList.contains('open')) return null;
    cards.dirty = false;
    const rects = cards.tiles.map((t) => (t.hidden ? null : t.getBoundingClientRect())); // read…
    cards.tiles.forEach((tile, i) => {
      // …then write
      const r = rects[i];
      if (!r) {
        if (cards.active.has(tile)) releaseCard(tile);
        return;
      }
      const gapX = Math.max(r.left - cards.x, 0, cards.x - r.right);
      const gapY = Math.max(r.top - cards.y, 0, cards.y - r.bottom);
      const distance = Math.hypot(gapX, gapY);
      if (distance > REACH) {
        if (cards.active.has(tile)) releaseCard(tile);
        return;
      }
      const strength = 1 - distance / REACH;
      const dx = clamp((cards.x - r.left - r.width / 2) / (r.width / 2), -1, 1);
      const dy = clamp((cards.y - r.top - r.height / 2) / (r.height / 2), -1, 1);
      cards.active.add(tile);
      tile.style.setProperty('--tx', (dx * DRIFT * strength).toFixed(1) + 'px');
      tile.style.setProperty('--ty', (dy * DRIFT * strength).toFixed(1) + 'px');
      tile.style.setProperty('--mx', cards.x - r.left - 1 + 'px'); // glow centre, inside the 1px border
      tile.style.setProperty('--my', cards.y - r.top - 1 + 'px');
    });
    return { active: false };
  }

  /* ── viewport shading (Blender-style easter egg) ──
     Toolbar in the header + hold Z (or Ctrl/Cmd+Z) for a pie menu: ← Wireframe  → Solid  ↓ Material  ↑ Rendered.
     Any mode except "Rendered", or paused, switches the page's motion off (html.vp-off). */
  const SHADING = [
    { key: 'wire', name: 'Wireframe', hotkey: 4, slot: 'W' },
    { key: 'solid', name: 'Solid', hotkey: 6, slot: 'E' },
    { key: 'mat', name: 'Material Preview', hotkey: 2, slot: 'S' },
    { key: 'ren', name: 'Rendered', hotkey: 8, slot: 'N' },
  ];
  const HOTKEYS = {
    4: 'wire',
    6: 'solid',
    2: 'mat',
    8: 'ren',
    ArrowLeft: 'wire',
    ArrowRight: 'solid',
    ArrowDown: 'mat',
    ArrowUp: 'ren',
  };
  const svgIcon = (body) => '<svg viewBox="0 0 16 16" aria-hidden="true">' + body + '</svg>';
  const SHADING_ICONS = {
    wire: svgIcon('<circle cx="8" cy="8" r="6"/><ellipse cx="8" cy="8" rx="2.6" ry="6"/><path d="M2 8h12"/>'),
    solid: svgIcon('<circle cx="8" cy="8" r="6" fill="currentColor"/>'),
    mat: svgIcon('<circle cx="8" cy="8" r="6"/><path d="M8 2a6 6 0 0 0 0 12z" fill="currentColor"/>'),
    ren: svgIcon('<circle cx="8" cy="8" r="6"/><circle cx="6" cy="6" r="2" fill="currentColor"/>'),
  };
  const PIE_HOLD_MS = 220; // holding Z longer than this and releasing picks the highlighted entry
  const PIE_DEAD_ZONE = 28;

  let shadingMode = 'ren';
  let shadingPaused = false;
  /** True when the page should be still: any non-rendered mode, or paused. */
  function viewportOff() {
    return shadingMode !== 'ren' || shadingPaused;
  }

  function initViewport() {
    const toolbar = document.createElement('div');
    toolbar.className = 'vpt';
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', 'Viewport shading');
    toolbar.innerHTML =
      SHADING.map(
        (m) =>
          '<button type="button" data-k="' +
          m.key +
          '" title="' +
          m.name +
          ' (Z)" aria-label="' +
          m.name +
          '">' +
          SHADING_ICONS[m.key] +
          '</button>',
      ).join('') + '<button type="button" class="vpz" title="Pause motion" aria-label="Pause motion">||</button>';
    $('.nav').appendChild(toolbar);

    const hint = document.createElement('div'); // "User Perspective / … shading" text outside Rendered
    hint.className = 'vph mono';
    document.body.appendChild(hint);

    const pie = document.createElement('div');
    pie.id = 'vpie';
    pie.hidden = true;
    pie.setAttribute('role', 'menu');
    pie.innerHTML =
      '<div class="pc">' +
      SHADING.map(
        (m) =>
          '<button type="button" role="menuitem" class="pi ' +
          m.slot +
          '" data-k="' +
          m.key +
          '">' +
          SHADING_ICONS[m.key] +
          '<span>' +
          m.name +
          '</span><em>' +
          m.hotkey +
          '</em></button>',
      ).join('') +
      '<div class="pd"><b>Shading</b><i></i></div></div>';
    document.body.appendChild(pie);
    const pieCentre = pie.firstElementChild;

    let menuOpen = false;
    let selected = null;
    let openedAt = 0;
    let px = innerWidth / 2;
    let py = innerHeight / 2;
    let cx = 0;
    let cy = 0;

    function apply() {
      root.dataset.vp = shadingMode;
      root.classList.toggle('vp-off', viewportOff());
      if (viewportOff()) {
        $$('video').forEach((v) => v.pause());
        if (shadingMode !== 'ren') {
          const skip = $('#skip');
          if (skip) skip.click();
        } // finish the intro sequence at once
      }
      const current = SHADING.find((m) => m.key === shadingMode);
      $$('[data-k]', toolbar).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === shadingMode)));
      toolbar.querySelector('.vpz').setAttribute('aria-pressed', String(shadingPaused));
      $$('.pi', pie).forEach((b) => b.toggleAttribute('aria-current', b.dataset.k === shadingMode));
      hint.innerHTML = 'User Perspective<br>(1) Collection | Portfolio<br><b>' + current.name + ' shading</b>';
      const live = $('#live');
      if (live) live.textContent = current.name + ' viewport shading';
    }
    const setMode = (m) => {
      shadingMode = m;
      apply();
      wake();
    };

    toolbar.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      if (button.classList.contains('vpz')) {
        shadingPaused = !shadingPaused;
        apply();
      } else setMode(button.dataset.k);
    });

    const pick = (x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      if (Math.hypot(dx, dy) < PIE_DEAD_ZONE) return null;
      return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'wire' : 'solid') : dy < 0 ? 'ren' : 'mat';
    };
    const highlight = () => {
      selected = pick(px, py);
      $$('.pi', pie).forEach((b) => b.classList.toggle('hv', b.dataset.k === selected));
    };
    const openMenu = () => {
      if (menuOpen) return;
      menuOpen = true;
      openedAt = Date.now();
      cx = clamp(px, 150, innerWidth - 150); // keep the whole menu on screen
      cy = clamp(py, 110, innerHeight - 110);
      pieCentre.style.left = cx + 'px';
      pieCentre.style.top = cy + 'px';
      pie.hidden = false;
      highlight();
    };
    const closeMenu = (choose) => {
      if (!menuOpen) return;
      menuOpen = false;
      pie.hidden = true;
      if (choose) setMode(choose);
    };

    /* Pointer tracking runs in the CAPTURE phase on window, ahead of every other listener. While the page is
       "off" (or the menu is open) it also stops the event, so the cursor, magnetic controls, heading morph and
       card drift receive nothing and the page goes still. */
    ['pointermove', 'mousemove'].forEach((type) => {
      addEventListener(
        type,
        (e) => {
          px = e.clientX;
          py = e.clientY;
          if (menuOpen) highlight();
          if (viewportOff() || menuOpen) e.stopImmediatePropagation();
        },
        true,
      );
    });
    pie.addEventListener('click', (e) => {
      const item = e.target.closest('.pi');
      closeMenu(item ? item.dataset.k : selected);
    });
    pie.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      closeMenu();
    });
    addEventListener(
      'keydown',
      (e) => {
        const t = e.target;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;
        if (menuOpen) {
          if (e.key === 'Escape') {
            closeMenu();
            e.preventDefault();
          } else if (HOTKEYS[e.key]) {
            closeMenu(HOTKEYS[e.key]);
            e.preventDefault();
          }
          return;
        }
        if ((e.key === 'z' || e.key === 'Z') && !e.shiftKey && !e.altKey) {
          e.preventDefault();
          if (!e.repeat) openMenu();
        }
      },
      true,
    );
    addEventListener(
      'keyup',
      (e) => {
        if (menuOpen && ['z', 'Z', 'Control', 'Meta'].indexOf(e.key) !== -1 && Date.now() - openedAt > PIE_HOLD_MS)
          closeMenu(selected);
      },
      true,
    );
    addEventListener('blur', () => closeMenu());
    apply();
  }

  /* ── performance HUD ──
     Shift+D, five quick taps on the logo, or ?debug=1. Frame times, JS and forced-layout cost per frame,
     Core Web Vitals (web-vitals is fetched from a CDN only when the HUD opens) and a 6-second pointer sweep. */
  const hud = {
    on: false,
    dt: [],
    js: [],
    lay: [],
    writes: [],
    last: 0,
    vitals: {},
    sweep: null,
    result: null,
    out: null,
  };
  const HUD_CAP = 300;
  const pushCapped = (arr, v) => {
    arr.push(v);
    if (arr.length > HUD_CAP) arr.shift();
  };
  const percentile = (arr, q) => {
    if (!arr.length) return 0;
    const s = arr.slice().sort((a, b) => a - b);
    return s[Math.min(s.length - 1, Math.floor(q * s.length))];
  };
  const mean = (arr) => (arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0);
  const f1 = (n) => n.toFixed(1);

  function hudReport(short) {
    const v = hud.vitals;
    const r = hud.result;
    const letters = headings.reduce((n, h) => n + h.letters.length, 0);
    const lines = [
      'engine ' +
        (ENGINE_B ? 'B' : 'A') +
        ' (B active on ' +
        headings.filter((h) => h.engineB && h.table).length +
        ' headings) | letters ' +
        letters +
        ' | motion ' +
        (REDUCED ? 'calm' : 'full'),
      'fps ' +
        f1(1000 / (mean(hud.dt) || 16.7)) +
        ' | frame ms p50 ' +
        f1(percentile(hud.dt, 0.5)) +
        ' p95 ' +
        f1(percentile(hud.dt, 0.95)) +
        ' max ' +
        f1(Math.max.apply(null, [0].concat(hud.dt))),
      'js ms avg ' +
        f1(mean(hud.js)) +
        ' | style+layout ms (forced) avg ' +
        f1(mean(hud.lay)) +
        ' p95 ' +
        f1(percentile(hud.lay, 0.95)) +
        ' | letters written/frame ' +
        f1(mean(hud.writes)),
      'LCP ' +
        (v.lcp ? Math.round(v.lcp) : '-') +
        ' ms | CLS ' +
        (v.cls != null ? v.cls.toFixed(3) : '-') +
        ' | INP ' +
        (v.inp ? Math.round(v.inp) : '-') +
        ' ms' +
        (v.err ? ' (web-vitals failed to load)' : ''),
    ];
    if (hud.sweep) lines.push('sweep running...');
    if (r)
      lines.push(
        'SWEEP 6s: frames ' +
          r.n +
          ' p50 ' +
          f1(r.p50) +
          ' p95 ' +
          f1(r.p95) +
          ' p99 ' +
          f1(r.p99) +
          ' max ' +
          f1(r.max) +
          ' | >18ms: ' +
          r.over18 +
          ' >33ms: ' +
          r.over33 +
          ' | js ' +
          f1(r.js) +
          ' layout avg ' +
          f1(r.layAvg) +
          ' p95 ' +
          f1(r.layP95),
      );
    if (!short)
      lines.push(
        'route ' +
          location.hash +
          ' | viewport ' +
          innerWidth +
          'x' +
          innerHeight +
          ' dpr ' +
          devicePixelRatio +
          ' | ' +
          navigator.userAgent,
      );
    return lines.join('\n');
  }

  function hudSweepStep(now) {
    const sw = hud.sweep;
    const t = (now - sw.t0) / 1000;
    if (t > 6) {
      hud.result = {
        n: sw.dt.length,
        p50: percentile(sw.dt, 0.5),
        p95: percentile(sw.dt, 0.95),
        p99: percentile(sw.dt, 0.99),
        max: Math.max.apply(null, [0].concat(sw.dt)),
        over18: sw.dt.filter((x) => x > 18).length,
        over33: sw.dt.filter((x) => x > 33).length,
        js: mean(sw.js),
        layAvg: mean(sw.lay),
        layP95: percentile(sw.lay, 0.95),
      };
      hud.sweep = null;
      return;
    }
    const hero = $('#heroName');
    const r = hero ? hero.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
    pointer.on = true; // drive the pointer along a Lissajous path over the hero
    pointer.x = r.left + r.width * (0.08 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.1)));
    pointer.y = r.top + r.height * (0.3 + 0.4 * (0.5 + 0.5 * Math.sin(t * 1.3 + 1)));
  }

  function openHud() {
    if (hud.on) return;
    hud.on = true;
    const el = document.createElement('div');
    el.id = 'hud';
    el.innerHTML =
      '<pre></pre><button type="button" data-a="a">Engine A</button><button type="button" data-a="b">Engine B</button>' +
      '<button type="button" data-a="sweep">Sweep 6s</button><button type="button" data-a="reset">Reset</button>' +
      '<button type="button" data-a="copy">Copy report</button><button type="button" data-a="motion">Motion</button>';
    document.body.appendChild(el);
    hud.out = $('pre', el);

    el.addEventListener('click', (e) => {
      const button = e.target;
      const action = button.dataset && button.dataset.a;
      if (!action) return;
      if (action === 'a' || action === 'b') {
        store.set('pf_engine', action);
        location.reload();
      } else if (action === 'motion') {
        store.set('pf_motion', FORCE_FULL ? 'os' : 'full');
        location.reload();
      } else if (action === 'sweep') {
        scrollTo(0, 0);
        hud.sweep = { t0: performance.now(), dt: [], js: [], lay: [] };
        hud.result = null;
        wake();
      } else if (action === 'reset') {
        hud.dt = [];
        hud.js = [];
        hud.lay = [];
        hud.writes = [];
        hud.result = null;
      } else if (action === 'copy') {
        navigator.clipboard.writeText(hudReport(false)).then(
          () => {
            button.textContent = 'Copied';
          },
          () => {
            button.textContent = 'Copy failed';
          },
        );
      }
    });

    probe.keepAlive = true; // frame stats need a running loop
    probe.before = (now) => {
      if (hud.last) {
        const dt = now - hud.last;
        pushCapped(hud.dt, dt);
        if (hud.sweep) hud.sweep.dt.push(dt);
      }
      hud.last = now;
      if (hud.sweep) hudSweepStep(performance.now());
    };
    probe.after = (startedAt, writes) => {
      const js = performance.now() - startedAt;
      const t = performance.now();
      void root.offsetWidth; // force style + layout so its cost can be timed
      const layout = performance.now() - t;
      pushCapped(hud.js, js);
      pushCapped(hud.lay, layout);
      pushCapped(hud.writes, writes);
      if (hud.sweep) {
        hud.sweep.js.push(js);
        hud.sweep.lay.push(layout);
      }
    };
    wake();

    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/web-vitals@4.2.4/dist/web-vitals.iife.js';
    script.onload = () => {
      const wv = window.webVitals;
      if (!wv) return;
      wv.onLCP(
        (m) => {
          hud.vitals.lcp = m.value;
        },
        { reportAllChanges: true },
      );
      wv.onCLS(
        (m) => {
          hud.vitals.cls = m.value;
        },
        { reportAllChanges: true },
      );
      wv.onINP(
        (m) => {
          hud.vitals.inp = m.value;
        },
        { reportAllChanges: true },
      );
    };
    script.onerror = () => {
      hud.vitals.err = true;
    };
    document.head.appendChild(script);
    setInterval(() => {
      hud.out.textContent = hudReport(true);
    }, 500);
  }

  function initHudTriggers() {
    addEventListener('keydown', (e) => {
      if (e.shiftKey && e.key === 'D') openHud();
    });
    let taps = 0;
    let last = 0;
    $('.nav a').addEventListener('click', () => {
      const now = performance.now();
      taps = now - last < 1500 ? taps + 1 : 1;
      last = now;
      if (taps >= 5) {
        taps = 0;
        openHud();
      }
    });
    if (DEBUG) openHud();
  }

  /* ════════════════════════════════════════════════════════════════════════════
     6. PROJECT PANEL  —  projects and the privacy page open in a panel on the same page.
     The home page stays mounted underneath (scroll position kept). The URL is #work/<slug> or #privacy,
     so Back closes the panel and a link opens it directly.
     ════════════════════════════════════════════════════════════════════════════ */
  const panelState = {
    open: false,
    key: '',
    lastFocus: null,
    cleanups: [],
    hideTimer: 0,
    baseTitle: '',
    baseDescription: '',
  };

  function parseHash(hash) {
    const project = /^#work\/([a-z0-9-]+)\/?$/.exec(hash);
    if (project) return { name: 'project', slug: project[1] };
    if (hash === '#privacy') return { name: 'privacy' };
    return null;
  }

  /** Videos in the panel play while they are on screen and pause when they leave. */
  function initProjectVideos(scope) {
    const videos = $$('.pv', scope);
    if (!videos.length || REDUCED) return () => {};
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.play().catch(() => {});
          else entry.target.pause();
        });
      },
      { threshold: 0.4 },
    );
    videos.forEach((v) => io.observe(v));
    return () => {
      io.disconnect();
      videos.forEach((v) => v.pause());
    };
  }

  function mountPanelContent(body, panel) {
    initHeadings(body);
    initMedia(body);
    panelState.cleanups.push(initProjectVideos(body), initScrollMotion(body, panel));
    if (FINE) refreshMagnets();
  }
  function unmountPanelContent(body) {
    panelState.cleanups.forEach((fn) => fn());
    panelState.cleanups = [];
    disposeHeadings(body);
  }

  function setPageMeta(title, description) {
    document.title = title;
    const meta = $('meta[name=description]');
    if (meta) meta.setAttribute('content', description);
  }

  function openPanel(target, instant) {
    const panel = $('#panel');
    const body = $('.panel-body', panel);
    const work = target.name === 'project' ? findWork(target.slug) : null;
    const key = target.name + (target.slug || '');
    if (panelState.open && panelState.key === key) return;

    let html;
    let title;
    let description = SITE.positioning;
    if (target.name === 'project' && work) {
      html = renderProject(work.slug);
      title = work.title + ' — ' + SITE.name + ' / ' + SITE.role;
      description = work.description;
    } else if (target.name === 'privacy') {
      html = renderPrivacy();
      title = 'Privacy — ' + SITE.name + ' / ' + SITE.role;
    } else {
      html = renderNotFound();
      title = 'Not found — ' + SITE.name;
    }

    clearTimeout(panelState.hideTimer);
    const wasOpen = panelState.open;
    if (!wasOpen) panelState.lastFocus = document.activeElement;
    unmountPanelContent(body);
    body.innerHTML = html;
    if (work && window.__breakdown) window.__breakdown(body, work); // js/breakdown.js: wire/clay/final slider above the gallery
    if (work && work.model && window.__turntable) panelState.cleanups.push(window.__turntable(body, work)); // src/turntable (7b): 3D stage, after the Breakdown
    panel.scrollTop = 0;
    mountPanelContent(body, panel);
    setPageMeta(title, description);

    if (!wasOpen) {
      if (instant) panel.classList.add('instant'); // deep link: appear without sliding
      panel.classList.add('open');
      panel.removeAttribute('inert');
      panel.setAttribute('aria-hidden', 'false');
      root.classList.add('panel-open');
      $('#top').inert = true;
      $('.foot').inert = true;
      const x = $('#panelX');
      x.setAttribute('aria-hidden', 'false');
      x.tabIndex = 0;
      x.classList.add('show');
      if (instant) requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.remove('instant')));
    }
    panelState.open = true;
    panelState.key = key;
    panel.focus({ preventScroll: true });
    $('#live').textContent = title;
    wake();
  }

  function closePanel() {
    if (!panelState.open) return;
    const panel = $('#panel');
    const body = $('.panel-body', panel);
    panelState.open = false;
    panelState.key = '';
    panel.classList.remove('open');
    panel.setAttribute('inert', '');
    panel.setAttribute('aria-hidden', 'true');
    root.classList.remove('panel-open');
    $('#top').inert = false;
    $('.foot').inert = false;
    const x = $('#panelX');
    x.setAttribute('aria-hidden', 'true');
    x.tabIndex = -1;
    x.classList.remove('show');
    setPageMeta(panelState.baseTitle, panelState.baseDescription);
    const back = panelState.lastFocus;
    if (back && document.contains(back) && back.focus) back.focus({ preventScroll: true });
    // empty the panel once it has slid away (players stop, observers go)
    panelState.hideTimer = setTimeout(() => {
      unmountPanelContent(body);
      body.innerHTML = '';
      if (FINE) refreshMagnets();
    }, 600);
    if (FINE) refreshMagnets();
    wake();
  }

  function scrollToSection(hash) {
    let el = null;
    try {
      el = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    } catch (e) {
      /* malformed hash */
    }
    if (el) el.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
  }

  /** Make the page match a hash. `initial`: first load (no slide, no scrolling). */
  function route(hash, initial) {
    const target = parseHash(hash);
    if (target) {
      openPanel(target, initial);
      return;
    }
    const wasOpen = panelState.open;
    closePanel();
    if (wasOpen && !initial) scrollToSection(hash); // e.g. a nav link clicked while a project is open
  }

  /** Change the hash (and history) from inside the page. replace: swap the current entry instead of adding one. */
  function go(hash, replace) {
    try {
      history[replace ? 'replaceState' : 'pushState']({ panel: 1 }, '', hash);
    } catch (e) {
      try {
        location.hash = hash;
        return;
      } catch (err) {
        /* history unavailable: fall through and just route */
      }
    }
    route(hash, false);
  }

  /** Close from the UI: step back if we pushed the entry, otherwise just drop the hash. */
  function closeFromUi() {
    if (history.state && history.state.panel) {
      history.back();
      return;
    }
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch (e) {
      /* ignore */
    }
    route('', false);
  }

  function initPanel() {
    panelState.baseTitle = document.title;
    const meta = $('meta[name=description]');
    panelState.baseDescription = meta ? meta.getAttribute('content') : '';
    try {
      history.scrollRestoration = 'manual';
    } catch (e) {
      /* older browsers */
    }

    const panel = $('#panel');
    panel.addEventListener('scroll', wake, { passive: true });

    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const t = e.target;
      const open = t.closest('a[data-panel]');
      if (open) {
        e.preventDefault();
        go(open.getAttribute('href'), false);
        return;
      }
      const swap = t.closest('a[data-swap]');
      if (swap) {
        e.preventDefault();
        go(swap.getAttribute('href'), true);
        return;
      }
      if (t.closest('[data-close]') || t.closest('#panelX')) {
        e.preventDefault();
        closeFromUi();
      }
    });
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && panelState.open && !e.defaultPrevented) closeFromUi();
    });
    addEventListener('popstate', () => route(location.hash, false));
    addEventListener('hashchange', () => route(location.hash, false));
  }

  /* ════════════════════════════════════════════════════════════════════════════
     7. SCROLL MOTION  —  blocks marked data-sa slide in from below as they enter the screen, and slide up and
     out as they pass the top. Scrolling back up plays it in reverse. Only transform + opacity, driven by an
     IntersectionObserver (no scroll handler, no loop). Reduced motion: everything simply stays visible.
     ════════════════════════════════════════════════════════════════════════════ */
  function initScrollMotion(scope, scroller) {
    const items = $$('[data-sa]', scope);
    if (!items.length) return () => {};
    if (REDUCED) {
      items.forEach((el) => el.classList.add('sa-in'));
      return () => {};
    }

    const set = (el, state, order) => {
      if (el.dataset.saState === state) return;
      el.dataset.saState = state;
      el.classList.remove('sa-in', 'sa-above', 'sa-below');
      el.classList.add(state);
      // blocks entering together cascade a little (max 5 steps of 50 ms)
      el.style.transitionDelay = state === 'sa-in' ? Math.min(order, 5) * 50 + 'ms' : '0ms';
    };
    const io = new IntersectionObserver(
      (entries) => {
        let order = 0;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            set(entry.target, 'sa-in', order++);
            return;
          }
          const rootTop = entry.rootBounds ? entry.rootBounds.top : 0;
          set(entry.target, entry.boundingClientRect.top < rootTop ? 'sa-above' : 'sa-below', 0);
        });
      },
      { root: scroller || null, rootMargin: '-3% 0px -3% 0px', threshold: 0 },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }

  /* ════════════════════════════════════════════════════════════════════════════
     8. START
     ════════════════════════════════════════════════════════════════════════════ */
  function start() {
    if (FORCE_FULL) root.classList.add('mfull');
    initTheme();
    initViewport();
    if (FINE) {
      initPointer();
      initCursor();
      bindMagnetRefresh();
      bindHeadingMeasure();
      tasks.push(updateCursor, stepMagnets, stepCards, stepHeadings);
    } else if (STRETCH_ON) {
      // touch (P8B-M1-TOUCH-STRETCH): only the scroll stretch runs here, no pointer engine. A scroll event is what wakes the loop (the pointer code that does it on desktop is FINE only).
      bindHeadingMeasure();
      addEventListener('scroll', wake, { passive: true });
      tasks.push(stepStretchOnly);
    }
    initGlobalUi();
    initHudTriggers();

    const main = $('#top');
    initHeadings(main);
    initWorks();
    initCards();
    initMedia(main);
    initScrollMotion(main, null);
    initPanel();
    if (FINE) refreshMagnets();

    // a link to a project (#work/…) opens it straight away; otherwise play the hero sequence
    if (parseHash(location.hash)) {
      snapHero();
      route(location.hash, true);
    } else {
      heroIntro();
      if (location.hash.length > 1) scrollToSection(location.hash);
    }
    wake();
  }

  function render() {
    document.body.insertAdjacentHTML(
      'beforeend',
      renderShellTop() + '<main id="top" tabindex="-1">' + renderHome() + '</main>' + renderShellBottom(),
    );
  }

  function boot() {
    render();
    runIntro().then(start);
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot);
  else boot();
})();
