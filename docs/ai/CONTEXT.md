# CONTEXT: ahmad-3d-portfolio (source of truth for coding AIs)

Audience: AI coders (Claude, GPT). Terse on purpose. Facts only. Each fact lives in ONE place.
Companions: `docs/ai/LOG.md` (read the top 3 entries), `graphify-out/PROJECT_MAP.md` (generated code map), `docs/ai/BACKLOG.md` (only on demand).
Last updated: 2026-12-01, task P8B-L0-HARNESS, base `a9f0be8`. Notion is retired (an archive the owner will delete): never read it, never update it.

## 1. Protocol (every task, no exceptions)

START
1. Read this file whole. Read the top 3 entries of `docs/ai/LOG.md`. Read `graphify-out/PROJECT_MAP.md` whole (about 7 KB).
2. Fresh clone, `git log -10`. Compare HEAD with section 6. HEAD newer than section 6 = the repo is the truth: reconcile the docs first (flip LOG statuses, fix section 6) and say so. Anything that contradicts instead of merely lagging = STOP and ask.
3. Find the files and callers the task touches by querying `graphify-out/graph.json` (nodes carry file + line). Read those line ranges, not whole files. NEVER read `graph.json` whole (260 KB). NEVER open `graph.html` (320 KB, for humans). Read `GRAPH_REPORT.md` only for structure questions (god nodes, communities).
4. Do not read `BACKLOG.md` unless the task names a backlog item. Read only the README section the task needs (map in section 3).
5. Say in 3 lines: what exists, what changes, what stays identical.

END
1. Prepend a LOG entry (template in `LOG.md`). Keep 15 entries max; when one falls off, its lasting facts must already be here.
2. Edit this file only where a fact changed: rules (4), architecture (5), state (6), open items (7), plan (8). State lives ONLY in section 6; never copy it into LOG.
3. Regenerate the graph LAST (section 9). Never hand-edit `graphify-out/`.
4. Deliver ONE zip outside the clone: the changed files + `docs/ai/LOG.md` (always) + `docs/ai/CONTEXT.md` (if changed) + `graphify-out/` + `GUIDE.md` (the delivery note; git-ignored, never committed; add it AFTER graph-map, because graph-map scans it).
5. A commit cannot contain its own hash. Write DELIVERED + base SHA. The next task flips it to PUSHED <sha7> after seeing it in `git log`.

Status words (fixed): DELIVERED = in the zip. PUSHED = seen in `git log`. OWNER-REPORTED = the owner said so (not verified). VERIFIED = a tool or command checked it, named in the entry. UNVERIFIED = not checked. Never write device, GPU or Actions results that were not seen.

## 2. Truth hierarchy

- What exists: code > graph (generated; if it disagrees with code, regenerate) > docs. Rules, intent and decisions: docs > code. Commit state: GitHub only. Docs never prove a push.
- Docs, code and the task disagree, or the task is risky: STOP and ask.
- `docs/ai/` is public (the repo is public). No secrets, keys, private data.

## 3. Project facts

- Repo `github.com/nahass87868/ahmad-3d-portfolio`; live `https://nahass87868.github.io/ahmad-3d-portfolio/`; GitHub Pages via Actions; no custom domain; every path relative (works under the sub-path).
- Site: Ahmad Nahass, 3D artist. 16 projects, dark/light theme, project panels with gallery and video, 3D hero (letters PORT / FOLIO with physics), works grid drawn as WebGL planes, Breakdown slider, project-panel turntable, per-project accent inside the panel.
- Stack: Vite 8.3.5 and three 0.186.1 (modern layer, `src/`); everything else plain scripts and CSS; GSAP + ScrollTrigger vendored in `vendor/`; Lenis 1.3.27 (desktop only); playwright-core 1.65.1 (smoke). Node 22 (`.nvmrc`; package.json allows >= 20.19). No framework.
- Branches: `main`; `legacy` (before Vite); `pre-tidy` (before the folder tidy, `abbdbb2`); old `fix/phase-3-*` branches.
- Commands: `npm ci`; `npm run build` (must end with a line starting `OK`); `npm run test:smoke` (66 checks: 35 desktop + 31 phone; software GL; fixed waits); `npm run preview`.
- Deploy: push to `main` runs Actions "Deploy site": npm ci, build, smoke (a deploy gate: failure = no deploy), upload `dist/`, deploy. The Pages source must be "GitHub Actions" (not verifiable from the repo).
- Published = a whitelist in `tools/build-site.mjs` (copied byte for byte and checked identical) + the Vite layer. `docs/`, `tools/`, `tests/`, `source/`, `.github/`, `graphify-out/` are never published.
- Owner workflow: free chat apps only (no API, no Claude Code). Coders never push. The owner applies the zip on Windows (Git Bash / GitHub Desktop), tests on his devices (desktop, iPad Pro Safari, Galaxy A10, iPhone), commits and pushes himself, and reports back. Owner priorities: desktop appearance first, then Galaxy A10 smoothness, then PageSpeed (mobile score may drop at most 3 points).
- README.md is the operating manual; do not duplicate it here. Read only the section you need: Folder map; Commands; Deployment; Add or edit a project (`content/works.js` fields and the files each needs); Asset conventions; Rebuild the hero model; Rebuild the turntable models; Add a 3D model; 3D layers and safety switches (planes, `?planes ?canvas ?motion`, tunable FEEL/T blocks, close-transition gate); 3D turntable; Budgets; Code map; Recovery.

## 4. Rules

Process
- One task per chat, one zip, one commit. State and check the base SHA first.
- Smallest complete change: no new dependency, abstraction or class unless the task requires it; no extras; surgical diffs; every changed line traces to the task. Mention unrelated problems, do not fix them.
- Always: build and `test:smoke`. Prove behaviour against a control build of the previous commit (compare `dist/` or script a check). Replay the zip on a second fresh clone. State what was verified and what was not.
- The sandbox has no GPU, no real device, no Safari/iOS: those results are UNVERIFIED unless the owner reports them.
- Backlog items and future phases are not approved scope until the owner selects them.

Protected unless the task names them: hero letters, physics, shaders, ring, ghost text, curtain, Lenis feel, QUALITY values, panel logic, Breakdown slider, `index.html` (script order and `defer` attributes), package files.

Runtime
- One world RAF loop (`src/world/world.js`). Exceptions, owner-approved: the turntable has its own loop; the Breakdown slider has its own. Each runs only while needed.
- Idle at rest. Nothing drawn off screen or in a hidden tab. No per-frame allocation. Dispose what you own (geometry, material, texture, renderer, GL context). One batched rect read per active frame.
- Motion uses transform, opacity or shader uniforms only. Frame-rate-independent smoothing. Site `--ease-out`. Hover about 350 ms max. Interruptible and reversible from the current value.
- Every 3D feature has an off switch (`?x=off`, remembered in localStorage `pf_x`) and is disabled by Data Saver, no WebGL 2, and `html.vp-off`. Connection speed never disables it (owner decision 2026-11-29: the browser's downlink estimate flips between reloads, so the 3D came and went). Reduced motion: no looping or eased motion (planes do not start; the turntable has no auto-rotate or inertia, drag and keys still work). Any failure falls back silently to plain DOM, or removes the feature.
- Hover only behind `(hover: hover)` and `(pointer: fine)`; no sticky hover after touch; passive listeners; no `100vh` (use `svh`); feature-detect newer APIs.
- No layout shift: reserve the final size before async content arrives.
- Never delete files from `images/`, `videos/`, `fonts/`, `og/`, `vendor/`. File names lowercase and equal to the project slug (Pages is case sensitive).

## 5. Architecture notes (gotchas the graph cannot show; file lists and `window.*` globals are in PROJECT_MAP.md)

- `index.html`: the script order and `defer` attributes are deliberate (PROJECT_MAP "Load order"). The build changes only its module tag and the no-JS project list.
- Build (`tools/build-site.mjs`): Vite bundles only `src/main.js` and its chunks; the older files are copied unchanged. Validates `content/works.js`; generates 16 share-card pages (`dist/work/<slug>/`). OK line today: 134 files identical to source (85.7 MB) + the modern layer (6 files, 812 KB).
- `content/works.js`: the single source of truth for the 16 projects. Optional fields: `breakdown: [w, h]` (6 projects), `model: '<name>'` (4 projects: nike-shoe, yerba-mate, youth-affairs, date-cookies) and `accent: ['#dark', '#light']` (13 projects; none for realistic-ice, asus-product-animation, nike-shoe-modeling). The build checks the format and a 3:1 contrast against `#0c0c0b` / `#f1eee8` (keep equal to `--bg`). Add each new image's `[w, h]` to `IMAGE_SIZES` in `js/script.js` (not checked by the build).
- `src/main.js`: capability checks (`skipReason` = Data Saver or no WebGL 2; RAM, CPU core count and connection speed never skip the 3D: owner decisions, Fix 07 and 2026-11-29), lazy hero load, the `window.__turntable` stub, and `watchAccent` (Phase 8a). `html.vp-off` is set by the viewport-shading pie menu (hold Z, `js/script.js`) when its mode is not "Rendered" or it is paused; it switches page motion off.
- `src/world/world.js`: the shared WebGLRenderer and the only RAF loop; hosts layers; QUALITY presets; pause rules; context-loss handling. It clears the shared canvas once per pass, tracks which layer drew, and redraws in-view layers that did not draw (current state, no simulation step), so a redrawn layer appears above the others on overlap. In fixed mode the world owns canvas visibility. Touch uses one fixed viewport canvas; `?canvas=docked` is the safety switch back to the docked canvas.
- `src/hero/hero-3d.js` (scene, simulation, pointer; passes the world and THREE to planes), `hero-fallback.js` (plain DOM fallback), `js/hero-3d-model.js` (generated base64 from `source/portfolio.glb` by `tools/build-hero-model.py`; rebuild is byte-identical). The hero reads only POSITION, NORMAL and indices with its own `parseGLB`. Nothing imports GLTFLoader, DRACO or OrbitControls. three is its own lazy chunk shared by the hero and the turntable.
- `src/works/planes.js` (lazy chunk, no imports): one plane per grid card on the shared canvas; DOM cards stay the click, focus and accessibility layer; planes cover the grid only (Index view stays DOM). A tile gets `.x-pl` only after its plane was drawn once; `html.x-planes` raises tiles above the canvas; plane and DOM card align within 1 px (measured <= 0.49 px). Effects, all in the `FEEL` block: scroll wave (in-plane vertical shift with pinned edges, `uWave*sin(PI*uv.y)`, SEGMENTS 24, lighter on touch), desktop hover blur pulse (9-tap, fragment shader) plus pointer fisheye (mouse/pen only), touch press zoom 1.04. The clicked tile reverts to its DOM image synchronously for the View Transition and is held until the panel has opened and closed. `vtHold` keeps one card a DOM image during the reverse close transition (`data-x-hold`, `html.x-vt-close`, resolved once in the root MutationObserver, never per frame). Exposes `window.__planes`. Off: `?planes=off`.
- `js/polish.js`: card presentation, the opening View Transition, and `initCloseTransition` (reverse on close by X or Escape). It runs only if: `startViewTransition` exists, motion not reduced (read at load), panel open, no running opening (`.instant`), no inline panel transform (swipe-close), a `#work/` hash, Index view off, the card exists and is not hidden, and at least 40% of both the card and the top image are on screen. Any doubt = the normal close. Back and swipe always use the normal close. A second X or Escape during the transition is swallowed; Escape is left alone while the pie menu `#vpie` is open. Tunables: `T` block (`VT_VISIBLE` 0.4, `VT_CLOSE_WAIT_MS` 400, `VT_FAILSAFE_MS` 1500).
- `js/premium.js` + `css/premium.css`: loading curtain (`PREMIUM_INTRO`, called by `runIntro` in script.js; GSAP path only; `T` block timings), Grid/Index view, gallery. Curtain label: a `| / - \` spinner (`SPIN_MS` 100, inside the existing `tick()`); reduced motion and the no-GSAP path keep "...".
- `js/script.js`: grid and cards, filters, project panel, navigation. `openPanel` calls `window.__breakdown(body, work)` then `window.__turntable(body, work)` and keeps the returned cleanups in `panelState.cleanups` (internal to script.js).
- `js/breakdown.js`: Wire / Clay / Final slider, scroll-driven; reads `images/projects-breakdown/<slug>-image-{wire,clay,final}.webp` (all 3 required); validated by the build. Complete and protected.
- Turntable (`src/turntable/turntable.js`, lazy chunk): the stub inserts `<section class="x-turn">` (aspect 4/3, no shift) above `.gallery`, after the Breakdown. The chunk fetches `models/<name>.glb` (document-relative), parses it with its own GLB reader, and draws with its own renderer and canvas (the home world is frozen while a panel is open, so a world layer could not show there). Clay grey, hero-style light rig, yaw-only orbit: drag, arrow keys, inertia, slow auto-rotate. One rAF, only while the stage is on screen AND `html.panel-open` AND the tab is visible AND something changes. Touch draws at most 30 fps when not dragging; DPR <= 2; 20 s load timeout. Close, project swap, failure, context loss and timeout all abort the fetch, dispose, release the GL context and remove the section; failure is silent. `window.__turntable.info`. Off: `?turntable=off`. Model-per-project is data only (`model` field); no model name appears in `src/` or `js/`. Tunables: `T` block.
- Models: `models/<name>.glb` built from `source/<name>.glb` by `tools/build-turntable-models.py` (Python 3 + numpy): geometry only, one mesh, node transforms baked, bounding sphere radius 1 centred on the origin, Y up, glTF with KHR_mesh_quantization (POSITION int16, NORMAL int8, optional COLOR_0 ubyte, indices u16/u32), triangle count equal to the source. About 12 KB per 1,000 triangles; the limit is about 500 KB (about 40,000 triangles). Adding a model: README "Add a 3D model".
- Project accent (Phase 8a): `watchAccent` in `src/main.js` observes the children of `#panel .panel-body` (replaced on every open, swap and close), reads the slug from `location.hash` (`#work/<slug>`), finds the work in `window.__WORKS__`, and sets `data-pacc` plus `--pacc-d` / `--pacc-l` inline on `#panel`. The CSS at the end of `css/style.css` turns them into `--pacc` (dark or `:root[data-theme='light']`; solid and wire viewport modes force `--acc` with `!important`). Only two touches use it: the 8px square before "The idea" (`.story > span:before`, only with `data-pacc`) and `.pn a b` underline colour. `:root` and `--acc` are never written, so the visitor's scheme stays in charge and the hero (which reads `--acc`) is not retinted. The Breakdown handle is deliberately not recoloured (protected). Nothing in `js/script.js`, `index.html` or the hero changed.
- `tests/smoke.mjs`: desktop and phone checks against `dist/`.
- `tests/lenis-checks.mjs` (P8B-L0, standalone, not in package.json, not run by Actions): compares a CONTROL and a CANDIDATE `dist/` in headless Chromium and exits 1 on a regression. 7 checks: idle rAF/s and GSAP ticker frames (desktop and phone, home and `#work/realistic-ice`; the desktop-home rows are info only), `window.lenis` (desktop, phone, reduced motion), hero hold-drag and plain swipe, turntable drag on `date-cookies-animation`, panel swipe-down close, desktop wheel glide. Touch goes through CDP `Input.dispatchTouchEvent` (`synthesizeScrollGesture` delivered nothing). Usage in README "Commands". Every later P8B stage (section 8) uses it as its regression gate.
- Lenis scroll layer facts. VERIFIED = measured by `tests/lenis-checks.mjs` in the sandbox (software GL, relative numbers) on `a9f0be8`. UNVERIFIED = no real device.
  - VERIFIED: Lenis 1.3.27 loads only on `(hover: hover) and (pointer: fine)` without reduced motion (`src/main.js`); `window.lenis` is defined only then (the constructor sets a small marker object `{version, ...}`, not the instance). Desktop yes, phone no, desktop with reduced motion no.
  - VERIFIED: on touch Lenis is not loaded and GSAP's ticker is asleep at idle (0 frames in 1 s). On desktop with a panel open it is awake (60 frames in 1 s). Desktop home measures only 10 to 12 ticker frames/s and 38 to 46 rAF/s in the sandbox: the 3D page is render-bound there (software GL), so those two numbers are noisy.
  - VERIFIED: idle rAF/s on a phone profile: about 124 on the home page, 64 with a project panel open; repeatable (124 to 124.3 and 64 to 64.1 over 3 runs). Desktop with a panel open: 124.
  - VERIFIED: hero hold-and-drag (touch) relies on `preventDefault` on `touchmove` (`hero-3d.js`; `HOLD_MS` 380): hold 650 ms, drag up 300 px leaves `scrollY` at 0; a plain swipe scrolls (385 px).
  - VERIFIED: turntable (`.x-turn canvas`) and Breakdown (`.bd-stage`) use `touch-action: pan-y` plus pointer events. On `date-cookies-animation` a horizontal drag sets class `drag` mid-gesture and does not scroll the panel; a vertical swipe from the canvas leaves `drag` unset.
  - VERIFIED: a panel opens with `location.hash = '#work/<slug>'` (`html.panel-open`); on a phone a swipe down at `scrollTop` 0 closes it (`js/polish.js`, `initSwipeClose`, touch only): hash empty and `panel-open` removed within 1.8 s, 3 of 3 runs.
  - VERIFIED: desktop wheel 600 px ends at `scrollY` 600; time to 90 % about 200 to 360 ms, to 99 % about 710 to 980 ms (varies run to run).
  - VERIFIED by reading the Lenis 1.3.29 tarball (not run here; the installed version is 1.3.27): a child instance adopted by `allowNestedScroll: 'smooth'` receives `prevent` but not `virtualScroll`; `allowNestedScroll: 'smooth'` and `nestedInstances` do not exist in 1.3.27; with `syncTouch` the touch handler calls `preventDefault` when the event is cancelable (native compositor scroll off on touch).
  - UNVERIFIED: everything above on real devices (Galaxy A10, iPhone, iPad, real trackpad), in Safari and in Firefox.

## 6. Current state (the only place state lives)

- main HEAD: `a9f0be8` (2026-11-30) PHASE-8A. Before it: `9fe1b59` (2026-11-29) "3d wordmarks", an owner commit with no task ID, `source/` only (no code, no docs): deleted `source/2026-looks.glb` and `source/asus.glb`, added `source/say-hi.glb`. Chain: `a995a25` 7a, `836da41` 7b, `8d0bc25` 7c, `e5bed98` 7f, `5c8494e` docs migration, `536db3a` SLOWNET-GATE, `9fe1b59`, `a9f0be8` 8a. Code last changed at `a9f0be8`.
- `source/say-hi.glb` (for Phase 8 stage 3), measured from its header: 88,968 B, glTF 2, 5 meshes and 5 nodes, 2,352 triangles, no materials, images, textures or extensions; attributes POSITION, NORMAL, TEXCOORD_0 (no vertex colours).
- DOCS-MIGRATION is PUSHED `5c8494e`. SLOWNET-GATE is PUSHED `536db3a`; Actions run 56 completed successfully. `9fe1b59` is PUSHED; Actions run 57 completed successfully. PHASE-8A (project accent, see section 5) is PUSHED `a9f0be8`; Actions run 58 completed successfully (all read from the Actions page). The files of `a9f0be8` match what its LOG entry listed.
- P8B-L0-HARNESS (`tests/lenis-checks.mjs`, section 5; no product change) is DELIVERED, base `a9f0be8`.
- Active phase: Phase 8 (owner's decisions in section 8). 8a is pushed; the kinetic-type work is the staged roadmap in section 8 (L0 to M1); L0 is delivered and L1 starts only when the owner authorizes it. Phases 0 to 7 are closed.
- Budgets (README "Budgets" keeps the 6f and 7f tables): eager gzip 127,141 B after 8a (control `9fe1b59` built here: 126,455 B; +686 B = style.css +282, works.js +199, main.js +205), lazy 282,065 B unchanged. Same method as the README: gzip -9 per built file; it reproduces the 7f figure (126,542 B minus SLOWNET-GATE's 87 B). Smoke 66 checks. Phase 8 has no byte limit yet.
- Actions: "Deploy site" runs 43 to 58 (Phase 5f to `a9f0be8`) all completed successfully, read from the Actions page (run 52 = 7b, 53 = 7c, 54 = 7f, 55 = docs migration, 56 = SLOWNET-GATE, 57 = `9fe1b59`, 58 = `a9f0be8`). The workflow runs smoke before deploy, so smoke passed on GitHub's runner for them. Owner reports for Phase 7 (OWNER-REPORTED, devices and browsers not itemised): after 7b the live site tested, "great"; after 7c Actions green and the live site checked, everything working; 7f pushed and the phase closed by the owner. The Galaxy A10 test is pending (the owner will do it later).

## 7. Open and unverified (one list; delete an item when it is verified or decided)

Intermittent 3D (owner report 2026-11-29, before SLOWNET-GATE: live site on a slow Wi-Fi showed the 3D on about 2 of 10 reloads in Chrome desktop, 7 of 10 in Zen/Firefox, never on phones)
- Chrome cause is VERIFIED in the sandbox: the downlink estimate under 0.5 Mbps skipped the whole 3D (wordmark, planes, GLBs); removed by SLOWNET-GATE. Not verified on the live site or a real device.
- Zen/Firefox and phone failures are NOT explained: Firefox desktop has no `navigator.connection`, so that gate cannot fire there. Unverified suspects: no retry on the hero model script and the lazy chunk imports (a dropped request ends the 3D for that load), and the 15 s waits (`hero-fallback.js` mount, `hero-3d.js` `whenReady`). Needed: `window.__hero3d` (state and reason) from a failing load on each browser, and the phone browser name. Retries touch the protected `hero-3d.js`: owner's OK needed.

Device and GPU (never verified; the sandbox has neither)
- Planes (6b to 6e): GPU frame cost of the 9-tap blur and the lens; real phone smoothness; iOS Safari View Transition; real-finger touch and scroll cancel; real trackpad with Lenis. The owner reported the whole Phase 6 device gate done on iPad Pro Safari ("excellent, native"); the per-device matrix (A10, iPhone, desktop) was never itemised.
- Turntable (7b, 7c): a second GL context on low-end phones (the D1 risk); drag/inertia/auto-rotate feel; vertical swipe vs orbit on a phone; sharpness. The owner reported the live site checked and working after 7b and 7c (devices not itemised); the Galaxy A10 check is pending.

Phase 8a (project accent)
- Not seen on a real device or in Safari/Firefox; checked in headless Chromium only (computed values in the smoke test, plus screenshots).
- The 13 colours are proposals derived from each project's thumbnail by a one-off script (not in the repo): the dominant saturated hue, lightness moved until the contrast was at least 4.5:1 in each mode. 7 projects came out as a similar warm orange-brown (hue about 25), close to the Copper scheme, so the accent differs little from the default there. Not art-directed: the owner edits the two hex values in `content/works.js`. Contrast is checked against the page colour only, not against images.
- Touch colour feel on the Galaxy A10 and the hover underline colour on real hardware are unverified.

Budgets and measurements
- Eager gzip is +1,779 B over the end of Phase 5 (125,362 to 127,141 after 8a; SLOWNET-GATE saved 87 B, 8a added 686 B). The stage rule "initial-load bytes must not exceed the baseline" was already broken at 6f (+587 B) and never decided (proposal, not applied: minify `js/polish.js` or accept). The Phase 7 limit (+400 B over 7a) was met (+338 B).
- CLS about 0.21 at 1440x900 comes at load and is pre-existing, unfixed (390x844: 0.006).
- Not measured: PageSpeed / Lighthouse (the 2026-11-20 report is contaminated by browser extensions: not a baseline); CLS inside the panel with the stage; errors over a scenario list for Phase 7; GL contexts alive on a real phone.

Accepted gap
- Turntable auto-rotate runs longer than 5 s with no Pause control (WCAG 2.2.2); reduced motion turns it off. Owner decision 2026-11-28 (Solid/Wire modes, Pause and the ASUS model were dropped).

Review notes from 6f (read-only, not fixed)
- Escape-close runs a transition of about 600 ms (over the 300 ms bar; same as the opening: owner's call).
- Planes hover zoom (700 ms) is not gated by runtime reduced motion; `polish.js` reads reduced motion once at load.
- `grid.getAnimations({subtree:true})` in the planes idle check allocates once on the would-be-idle frame.
- Closure `sn` is created per tile per frame (negligible).
- Desktop keeps 16 textures resident; GPU memory unmeasured.
- `html.vp-off` while hero and tiles are both on screen may leave stale plane pixels. Hover tween vs CSS mid-reversal. Keyboard-focus lift of a card during the close transition. One cold run showed 0 handed-over tiles at first scroll (not reproduced in 6 retries).

Choices made, never formally confirmed by the owner
- Hover zoom 700 ms (a copy of the CSS) vs the 350 ms charter; tiles raised above the canvas for the whole planes session; wave direction (middle lags the scroll; flip the sign of `WAVE_AMP`); the 40% on-screen rule; X on touch uses the close transition but swipe-close does not; a deep link closed at scroll 0 never uses the transition; DOM `.tile > a:active` 0.985 stacks with the plane press zoom 1.04; touch-only devices never get the blur.
- 7a: the per-alias yes/no for the 4 models was not itemised; the owner pushed after checking, so the aliases are treated as accepted.

Test harness
- `tests/lenis-checks.mjs` limits (L0): only check 1 was shown to fail (a throwaway candidate with a permanent rAF loop failed the 3 judged idle cells, exit 1); checks 2 to 7 pass on HEAD vs HEAD but their ability to fail was not demonstrated. The desktop-home rows of checks 1 and 2 are info only: that page runs at about 11 frames/s in the sandbox, idle rAF/s read 38 to 50 and ticker frames 10 to 13 between byte-identical builds (one run of 7 broke the +5 % + 2 limit: 40.8 vs 50.1), and an injected rAF loop added only about 12 there, inside that noise. The desktop panel cell (124 rAF/s, 60 ticker frames) is the judged desktop signal. The phone-home control read 105 rAF/s once (about 10 other reads 124 to 124.3), unexplained: a false FAIL there is possible, so re-run once before blaming a change. All numbers are relative sandbox numbers. A pair takes about 265 s.
- Slow-sandbox failures (1 CPU, software GL, no GPU): the desktop check "works planes hover" (fixed 1.5 s wait) failed on the control builds of 49b7f19 and a995a25. At migration the 7c check "stage: a flick keeps turning after release, decays to exactly 0 and the loop stops, then auto-rotate returns" failed (63/64, yaw did not advance after the flick) on the unchanged `e5bed98` and on the docs build alike, while Actions passed smoke for `e5bed98` (run 54). The turntable stage checks are timing-sensitive in this sandbox: on 2026-11-29 the failing check changed from run to run (flick; auto-rotate; swaps and tick-after-close), on the control build too, and one run was 64/64. So all of them are read as sandbox-speed artefacts (inferred, not proven). Rule: re-run once and compare with a control build of the previous commit before blaming a change; a real-hardware failure of the flick check would be a real finding.

## 8. Plan

Closed (never reopen; a later issue is a separate fix)

| Phase | What | Commits |
|---|---|---|
| 0 to 3 | foundation, Vite migration, three.js upgrade, asset pipeline, fixes | closed by the owner Nov 2026; no SHAs kept (see git history) |
| Code-org Stages 0 to 9 | `js/`, `css/`, `source/`, README, smoke as deploy gate (own numbering, not the roadmap's) | done 2026-11-16, Stage 9 `077b95e` |
| 4 | Breakdown slider | 4a `3cb13aa`, 4b `1d64bcf`, 4c `d25b5b9` |
| 5 | persistent WebGL world | 5a `de27e80` Lenis, 5b `4e85256` shell, 5c `c1e6c65` fixed canvas, 5d `fd3b511` quality + lifecycle, 5e `8bb718a` budgets, 5f `6e914d5` touch; closed 2026-11-21 |
| 6 | works as live planes | 6a `dc2dd7c`, 6b `d8ad659`, 6c `1660197`, 6d `84a9cfe`, 6e `fb325ed`, 6f `4ecd0ef`; closed 2026-11-24 |
| side | loading-curtain spinner (not a phase) | `49b7f19` |
| 7 | project-panel turntable | 7a `a995a25`, 7b `836da41`, 7c `8d0bc25`, 7f `e5bed98`; 7d (Solid/Wire/Pause) and 7e (ASUS decimation) dropped by the owner; closed 2026-11-28 |

Future (none approved or scheduled)
- Phase 8: decided by the owner 2026-11-30, one task and one commit per stage, in this order (this replaces the earlier four-item list; the Contact-line kinetic type and the closing CTA became stages 2 and 3):
  1. Per-project accent: PUSHED `a9f0be8` as PHASE-8A (section 5). Panel only, separate variable, one or two small touches, no colour all over the page.
  2. Kinetic type on every heading except the hero name (protected), approved 2026-12-01 as the staged roadmap below. One stage = one task = one commit; the owner authorizes each stage separately. Replaces the earlier one-line plan.
     - L0 P8B-L0-HARNESS: `tests/lenis-checks.mjs`. Depends on nothing.
     - L1 P8B-L1-LENIS-1.3.29: `package.json`, `package-lock.json` (4 lines: root dep, version, resolved, integrity), CONTEXT version lines. Depends on L0.
     - L2 P8B-L2-ON-DEMAND-TICKER: `src/scroll/lenis.js`. GSAP ticker listener only while Lenis works (wake via the Lenis `virtualScroll` option, reset `lenis.time = 0` on wake, sleep when parent and `nestedInstances` are not `isScrolling`; never use `isTouching`, it sticks true on a stopped parent). Depends on L1.
     - L3 P8B-L3-INPUT-GUARD: `src/scroll/lenis.js`, `src/main.js` (gate only), README switches. Capture-phase listeners keep the live event; `prevent(node)` ignores touch events that are already `defaultPrevented`. Adds `?lenis=touch` (per load, enables Lenis + `syncTouch` on touch) and `?lenis=off` (native scroll). Default behaviour unchanged. Depends on L2.
     - L4 P8B-L4-PANEL-SMOOTH: `src/scroll/lenis.js`. `allowNestedScroll: 'smooth'` (exists only in Lenis >= 1.3.28), remove the `#panel` entry from `prevent`, touch-only guard zone `.x-turn canvas`, `Lenis.prototype.updateClassName` silencer (replaces `QuietLenis`; the adopted child is a plain Lenis and would flip `lenis*` classes on `#panel`, which `js/extras.js` observes). Depends on L1, L2, L3.
     - L5 P8B-L5-SCROLL-SPEED: `src/scroll/lenis.js`. One shared object, px/s, signed, frame-rate independent (computed from `lenis.time` deltas; `lenis.velocity` is px per step), covering page and panel child; consumers register a step callback and report "settled" so the clock can sleep. Depends on L4.
     - G1: owner desktop validation, no code.
     - K1 P8B-K1-HOVER-WAVE: `js/script.js` (heading engine only), README tunables, `?kinetic=off`. Depends on G1.
     - K2 P8B-K2-SCROLL-STRETCH: `js/script.js` (heading engine), `css/style.css` (heading rules only), README. Depends on K1 and L5.
     - M1: real-device test (Galaxy A10 first) with `?lenis=touch`, then the mobile-default decision.
     - Decisions: phone idle rAF must equal the baseline exactly (about 124 home, 64 with a panel); desktop idle must be at or below baseline (L2 lowers it); phones get no scroll deformation until M1 (this replaces "phones get the scroll stretch only"); mobile Lenis is a planned objective, not dropped; the About pull-quote gets whole-block stretch only; hover wave only behind `(hover: hover) and (pointer: fine)`; the existing weight-and-width morph keeps working; off with reduced motion.
  3. Footer "Say hi" 3D, merged with BACKLOG B7 (footer as a second hero): `source/say-hi.glb` behaves like the 3D wordmark. At that stage decide whether it follows the wordmark's generated-model pipeline.
  4. Shader reveal on the grid: a uniform on the existing planes, no new canvas.
  5. Shader reveal on the panel: needs its own canvas; a second GL context is untested on the Galaxy A10.
  Skills per stage (besides graphify, karpathy-guidelines, ponytail, webapp-testing, ponytail-review): 1 accessibility-review; 2 animate, apple-design, animation-performance, review-animations, mobile-native; 3 impeccable, accessibility-review, animation-performance, mobile-native; 4 animate, animation-performance, review-animations; 5 the same as 4.
- Phase 9 (mostly dropped): dropped = reel, fullscreen 2K/4K image viewer, sound. Optional: cursor labels, desktop only.
- Phase 10: Lighthouse on the deployed site, real-device runs, a capture script.
- More models (owner's candidates, not exported yet): Blue Mall logo animation, Folder.exe folder inflation, realistic glass water render, aloe vera soap animation, realistic ice render. Data-driven: README "Add a 3D model", no viewer change. Validate each GLB when it exists. The ASUS model (208,956 triangles) needs decimation first; its `source/asus.glb` was deleted in `9fe1b59` (restore it from git history before decimating).
- Backlog (parked ideas, owner-approved only): `docs/ai/BACKLOG.md`.

Global decisions
- GitHub Pages; no custom domain; deploy through Actions. three.js, GSAP/ScrollTrigger, Lenis (desktop only). No framework.
- Rejected: globe, pinned scroll, 3D gallery room, chat widgets, React Three Fiber, Theatre.js, physics engine, sound, reel, fullscreen viewer, hero parallax.

Task loop for any new phase or stage
1. Analyse: these docs, fresh clone, base SHA, code map.
2. Diagnose: read only the touched lines; measure the current state.
3. Options: two or three, with cost and risk. Conflict or risk = STOP and ask.
4. Smallest change: file list, what stays identical.
5. Code.
6. Test: build, smoke, control build, second-clone replay; verified vs unverified.
7. Deliver: zip, Git Bash steps, owner preview, commit message, push, Actions, revert. Update LOG (and CONTEXT if needed), regenerate the graph.

## 9. Graph and sandbox

- Graph: `python3 tools/graph-map.py` writes `graphify-out/` (`PROJECT_MAP.md`, `GRAPH_REPORT.md`, `graph.json`, `graph.html`). Install: `pip install graphifyy` (two y; the sandbox needs `--break-system-packages`). Run it LAST, in a clone folder named `ahmad-3d-portfolio` (the report title and graph.json carry the folder name), with `GUIDE.md` absent (it scans it), then delete `graphify-out/cache`. Files under `docs/ai/` appear in it as rows and nodes: expected.
- Sandbox: `npm ci`. Smoke needs a Chromium: in a separate folder `npm i @sparticuz/chromium`, then `(await import('@sparticuz/chromium')).default.executablePath()` with NO argument (it extracts to `/tmp/chromium`), then `export PW_CHROMIUM=/tmp/chromium`. Check a detached run with `ps -C node` (`pgrep -f` matches its own command line). Smoke takes minutes in software GL: start it fully detached (`setsid nohup ... &`) and poll its log, because a plain background job dies when the tool call returns. The unauthenticated GitHub API is rate-limited; Actions status can still be read without it: `curl -sL https://github.com/nahass87868/ahmad-3d-portfolio/actions/workflows/deploy.yml` and grep the `aria-label="completed successfully: Run N of Deploy site. ..."` lines. If that fails too, say UNVERIFIED.
- Windows (owner): Git Bash for the steps; GitHub Desktop for revert (README "Recovery").
