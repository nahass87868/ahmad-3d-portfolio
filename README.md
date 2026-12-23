# Ahmad Nahass — 3D artist portfolio

Portfolio site with 16 projects, a dark/light theme, project panels with galleries and video, and a 3D hero (the letters PORT / FOLIO with physics).
Live: https://nahass87868.github.io/ahmad-3d-portfolio/
AI coders: read `docs/ai/CONTEXT.md` first (rules, state, plan), then the top of `docs/ai/LOG.md` and `graphify-out/PROJECT_MAP.md`.

Stack: Vite 8.3.5 and three 0.186.1 (both pinned exactly) for the 3D layer; the rest of the site is plain scripts and CSS. GSAP and ScrollTrigger are vendored in `vendor/`. Hosted on GitHub Pages.

## Folder map

```txt
ahmad-3d-portfolio/
├── index.html
├── README.md, package.json, package-lock.json, vite.config.js
├── .gitignore, .nvmrc            Node version (22); GUIDE.md and APPLY.txt are git-ignored
├── .github/workflows/deploy.yml  build + smoke test + publish to GitHub Pages
├── css/        style.css, premium.css
├── js/         script.js, premium.js, polish.js (card CSS: 2 columns on phones), extras.js, fixes.js,
│               about-photo.js, breakdown.js, hero-3d-model.js (generated, base64)
├── content/    works.js            the project list (single source of truth)
├── src/        main.js, hero/,     the Vite layer: hero/ (hero-3d.js, hero-fallback.js),
│               world/, scroll/,    world/world.js (the one renderer and loop), scroll/lenis.js,
│               works/, turntable/  works/planes.js (the project-grid image layer),
│                                   works/stack.js (the opt-in ?stack=on works view),
│                                   turntable/turntable.js (the project-panel 3D stage)
├── tests/      smoke.mjs, lenis-checks.mjs (scroll and touch regression gate)
├── docs/ai/    CONTEXT.md, LOG.md, BACKLOG.md   project context for coding AIs (never published)
├── tools/      build-site.mjs, build-hero-model.py, build-turntable-models.py, build-say-hi-model.py, graph-map.py
├── source/     portfolio.glb, the 4 turntable models and say-hi.glb (the 3D "Say hi", built into models/) (never published)
├── models/     nike-shoe, yerba-mate, youth-affairs, date-cookies .glb (lean turntable models) and say-hi.glb (the 3D "Say hi", 5 letters), all generated from source/
├── images/     webp, jpg masters, 1 png master; thumbs/, projects-breakdown/
├── videos/     mp4
├── fonts/      archivo.woff2, space-mono.woff2
├── vendor/     gsap.min.js, ScrollTrigger.min.js
├── og/         <slug>.jpg share-card preview images
└── graphify-out/   code map (generated)
```

Published as-is: `images/`, `videos/`, `fonts/`, `vendor/`, `og/`, `models/`. Never published: `docs/`, `tools/`, `tests/`, `source/`, `.github/`, `graphify-out/`, the `.jpg` masters and the unused `.png` master in `images/`.

## Requirements

Node 22 (see `.nvmrc`; `package.json` allows >= 20.19). For the smoke test: Google Chrome installed, or set `PW_CHROMIUM=/path/to/chromium`.

## Commands

```bash
npm ci                 # install exact dependencies
npm run dev            # Vite dev server (http://localhost:5173). Not byte-identical to the published site
npm run build          # builds into dist/; must end with a line starting "OK"
npm run preview        # serves dist/ (the real published output)
npm run test:smoke     # run after npm run build; opens dist/ in Chrome at desktop and phone size
node tests/lenis-checks.mjs [--control <dist>] [--candidate <dist>] [--k1 <dist>] [--k2]   # scroll and touch regression gate: compares two builds (both default to ./dist); --k1 (the dist of the K1 commit 950599e) is only for checks 32 to 35; --k2 runs only checks 36 to 49 (the heading scroll stretch, about 25 minutes for both builds in the sandbox; checks 1 to 35 take longer and are not run with it)
```

A good build ends with: `OK  134 files identical to source (85.7 MB) + index.html ... + 16 share-card pages + the modern layer (6 files, 812 KB)` (main.js plus the hero, three, lenis, planes and turntable chunks). The build stops with a list of problems if `content/works.js` is wrong (see below) or if a published copy differs from its source.

The smoke test prints one PASS/FAIL line per check (99 in total: 50 desktop, 49 phone) and ends with `SMOKE TEST PASSED` or `SMOKE TEST FAILED (n)`. It takes a few minutes (software rendering, no GPU; the two reveal checks per profile add three page loads each) and uses fixed waits, so re-run once before blaming a change.

`tests/lenis-checks.mjs` compares a control build and a candidate build in headless Chromium (software GL, so the numbers are relative, never real-device results): idle rAF per second and GSAP ticker frames (home and an open project panel, desktop and phone; the desktop home page is shown but not judged, it is render-bound in software GL and too noisy), whether Lenis loads (`window.lenis`), the hero hold-drag, plain swipe, turntable drag, panel swipe-down close and the desktop wheel glide. Checks 8 to 10 load the candidate with `?lenis=touch` (phone) and `?lenis=off` (desktop) and judge those cells against the control's default cells when the control ignores the parameters. Checks 11, 12, 14 and 15 cover the project panel on both builds (smooth glide, no class changes on `#panel`, at most one child instance after 20 open/close cycles, touch with `?lenis=touch`, `?lenis=off`). Check 16 (candidate only) covers the shared scroll speed `window.lenis.speed` and the consumer API `window.lenis.add` (sums, sign, exactly 0 at rest, the same speed at a simulated 30 and 60 fps, the clock sleeping and staying awake); check 17 compares End, Home, an anchor link and PageDown on both builds. Checks 18 to 21 cover the L5 follow-ups: a throwing consumer is dropped (18, candidate only), a wheel after GSAP's own ticker went to sleep still moves the page and the panel (19, both builds; an L5 control shows the old swallowed wheel and is not judged), the speed under `?lenis=touch` (20) and the phone menu sheet not counting as the panel (21, candidate only). Checks 22 to 31 (K1, the heading hover wave) run on both builds with the page's frame clock replaced by a manual one, so both builds see identical frames: engine A's font-variation values stay within one step plus 1 % of the axis range of the control's at every frame while the wave runs (22, for `#wt`, the About pull-quote at 30 Hz and the panel title; since P8B-K1-PERF the morph writes in steps, so it is no longer a hash; `?engine=b` is untouched and still equals the control's hash); back at rest no letter keeps a wave style or an inline font-variation value (the control keeps a residual of up to 0.3 wght) and a photo of `#wt` and of the pull-quote equals one of the same heading never hovered within the control's own run-to-run level (23; the panel title is judged by the DOM test only, because a never-hovered panel title is photographed mid-reveal); the ripple order, peak, settle time, frame-rate independence, re-entry continuity and pull-quote locality (24, candidate only); idle cost after a wave (25); the longest project title at three desktop widths causes no layout or scroll-size change (26); reduced motion, `?motion=full` (27), `?kinetic=off` / `on` and its memory (28), a tap on a phone and on a desktop with a touch screen (29), pointerenter listeners after 20 panel open/hover/close cycles (30) and the screen-reader text and heading markup (31). Checks 32 to 35 (P8B-K1-PERF, need `--k1`): the entry letter first moves in the entry frame (32), each letter's offset follows the ideal timing (the K1 build stepped at 1000 Hz) to within 5 % of the peak and under a third of K1's error at 60 and 144 Hz (33), the number of different font-variation strings written stays within the step count (34), and the heading gets no more style writes than K1 (35). It prints one table and a PASS/FAIL line, exits 1 on a regression, and takes well over 10 minutes for a pair. To make a control dist: clone the previous commit into a second folder, then `npm ci && npm run build` there, and pass its `dist` as `--control`. Not part of `npm run test:smoke` and not run by Actions. Check 50 (candidate only) flicks a phone page with real touch events and counts letters carrying a stretch transform: some while it moves, none 3 s after. Checks 36 to 49 (the heading scroll stretch, `--k2`) script the scroll speed (the test writes `window.lenis.speed` every frame of a manual clock and dispatches a scroll event) and compare both builds: the morph frame by frame, the rest state, the stretch and its bounds, the longest title at 1440, 1024, 800 and 1920, the panel title, the hover wave together with the stretch, 20 open/close cycles, phones, reduced motion, `?kinetic=off`, idle cost, layouts per frame and engine B.

## Deployment

Push to `main`. GitHub Actions ("Deploy site", `.github/workflows/deploy.yml`) runs `npm ci`, `npm run build`, `npm run test:smoke`, uploads `dist/` and deploys it to Pages (about a minute). Pages source must be "GitHub Actions". Check the run in the repo's Actions tab: both jobs, build and deploy, must be green. The smoke step is a deploy gate: a failing smoke test fails the build job, so the deploy job does not run and the live site stays on the last good version.

## Add or edit a project

Edit `content/works.js` only. Each project has: `slug`, `title`, `category`, `year`, `thumb`, `images` (list), `videos` (list), `description`, `details`, `tools` (list), and optionally `breakdown: [width, height]` (the Wire / Clay / Final slider; 6 projects have it), `model: '<name>'` (the 3D model for the project-panel turntable; 4 projects have it; see "Add a 3D model") and `accent: ['#dark', '#light']` (the project's accent colour inside its panel; 13 projects have it; see below). File names are given without the extension.

| Field | File that must exist |
|---|---|
| `thumb` | `images/thumbs/<thumb>.webp` |
| each `images` entry | `images/<name>.webp` |
| each `videos` entry | `videos/<name>.mp4` |
| `breakdown` (if set) | `images/projects-breakdown/<slug>-image-wire.webp`, `-clay.webp`, `-final.webp` (all 3 required) |
| `model` (if set) | `models/<model>.glb` (must be a GLB file; generated, see "Rebuild the turntable models") |
| `slug` | `og/<slug>.jpg` (only a warning if missing: the share card has no preview image) |

`npm run build` stops with a readable list if a required field is empty, a list is missing, `images` is empty, a slug is duplicated, `breakdown` is malformed, `model` is not a plain file name, `accent` is not two `#rrggbb` colours or one of them has less than 3:1 contrast against the page colour of its mode (`#0c0c0b` dark, `#f1eee8` light; keep equal to `--bg` in `css/style.css`), or a file above is missing (`og/` excepted).

`accent` shows only inside that project's panel: a small square before "The idea" and the colour of the Previous / Next underline. It is a separate variable (`--pacc` on `#panel`), so the visitor's colour scheme (`--acc`) is never changed; a project without `accent`, and the Solid and Wire viewport modes, keep the scheme accent. To change a colour, edit the two hex values; pick light values that are dark enough for the light page.
Not checked by the build: add each new image's `[width, height]` to the `IMAGE_SIZES` map in `js/script.js` so the gallery reserves space while loading.

## Asset conventions

- File names are lowercase and match the project slug; GitHub Pages is case sensitive.
- Published images are `.webp`; the `.jpg` masters stay in the repo but are not published.
- Breakdown images: `images/projects-breakdown/<slug>-image-wire.webp`, `-clay.webp`, `-final.webp` (present for 6 projects; `js/breakdown.js` reads them for projects that have a `breakdown` field).
- Do not delete files from `images/`, `videos/`, `fonts/`, `og/` or `vendor/`.

## Rebuild the hero model

`js/hero-3d-model.js` is generated from `source/portfolio.glb`:

```bash
pip install numpy
python3 tools/build-hero-model.py
```

Needs Python 3 and numpy. Run it only when the model changes; on the unchanged model it reproduces the committed file byte for byte.

## Rebuild the "Say hi" model

`models/say-hi.glb` (the 3D "Say hi" in the contact block, fetched only when it nears the screen) is generated from `source/say-hi.glb`:

```bash
pip install numpy
python3 tools/build-say-hi-model.py
```

It orders the 5 letters left to right (S A Y H I), makes every face wind the same way and point outward (the I and Y were wholly inside out; the H was MIXED, 172 of its 304 faces pointed inward, so flipping the whole letter left holes: faces are oriented piece by piece over their shared edges), centres each, scales them all by one factor (a capital is 0.509 units tall, as in the hero) and drops the UVs. Every triangle stays (2,352); 70,212 B. Byte-identical on a rebuild. It prints the letter centres; the positions of the letters in the word are the `SAYHI_LETTERS` table in `src/hero/hero-3d.js` (the file stores no positions, the hero parser ignores node transforms).

## Rebuild the turntable models

`models/<name>.glb` is generated from `source/<name>.glb` (nike-shoe, yerba-mate, youth-affairs, date-cookies). Each output is geometry only: one mesh with the node transforms applied, no textures, centred with a bounding sphere of radius 1, positions int16 and normals int8 (`KHR_mesh_quantization`), `COLOR_0` only if the model has real colours, and no normals for a model that is entirely flat-shaded (glTF reads that as flat shading: youth-affairs). The triangle count is unchanged and checked. They are 0.1 to 0.4 MB each, from 15 MB of sources.

```bash
pip install numpy
python3 tools/build-turntable-models.py          # all four, or name some: ... nike-shoe
```

Needs Python 3 and numpy. Run it only when a source model changes (to add one, see "Add a 3D model"). Rerunning it on unchanged sources gives identical files.

## Add a 3D model

No code change is needed: the turntable stage appears for any project that has a `model` field, and no model name is written anywhere in `src/` or `js/`.

1. Export the model as a GLB 2.0 and save it as `source/<name>.glb`. `<name>` is lowercase letters, digits and hyphens (the build rejects anything else). `source/` is never published.
2. Add `<name>` to `MODELS` in `tools/build-turntable-models.py` (so "rebuild all" includes it), then run `python3 tools/build-turntable-models.py <name>`. It prints the triangle count and the output size; the triangle count must equal the source's (the tool stops if it does not).
3. In `content/works.js`, set `model: '<name>'` on the project.
4. `npm run build`. It stops if `models/<name>.glb` is missing or not a GLB, and it publishes `models/` byte for byte (the file count in the OK line goes up by one).
5. `npm run preview`, open the project and look: the model is centred and not clipped, faces the viewer sensibly, and a drag turns it. This step is by eye: the smoke test only exercises the existing models.
6. `npm run test:smoke`, then `python3 tools/graph-map.py`, then commit `source/<name>.glb`, `models/<name>.glb`, `content/works.js`, the tool and `graphify-out/`.

What the source file must be:

- Uncompressed glTF 2.0 binary. Draco, meshopt or quantized sources are refused; sparse accessors are refused.
- Every mesh primitive is a triangle list with `POSITION` and `NORMAL` (the tool stops with a message otherwise, and also if a mesh is inside out). Textures, UVs, animation and skins are dropped; all meshes of the default scene are merged into one.
- Colours (material base colour times vertex colour) are kept in the output only if the model has any, but the stage does not read them: every model is drawn in the same clay grey.

Size: the tool does not decimate. On the four existing models the output is about 12 KB per 1,000 triangles (8,628 triangles: 102 KB; 31,346: 377 KB; 37,114 flat-shaded: 425 KB; 9,696: 114 KB). The Phase 7 limit was about 500 KB per model, so about 40,000 triangles; decimate bigger models in Blender before they go into `source/`. Nothing above 37,114 triangles has been tried on a phone. The ASUS model (208,956 triangles, about 2.5 MB by the same rate: an estimate) was left out for this reason.

There is no per-model setting: the start angle is chosen from the model's proportions (`YAW` for a model wider than deep, `YAW_LONG` for a longer-than-wide one such as a shoe), and the look is the `T` block in `src/turntable/turntable.js` for every model. If a model fails to load or parse, the stage removes itself silently and the project simply has no turntable; nothing else breaks.

## 3D turntable (project panel)

A project with a `model` field gets an orbit view of its model in the project panel, in a section just above the gallery (after the Breakdown when a project has both). It is a lazy chunk (`src/turntable/turntable.js`); `src/main.js` holds a small stub, `window.__turntable(body, work)`, that `openPanel` in `js/script.js` calls. The stub inserts the empty stage at its final size (aspect 4/3) so nothing shifts, then imports the chunk, which fetches `models/<name>.glb` (a document-relative URL, so it works under a sub-path), reads it with its own short GLB parser, and draws it with its own renderer and canvas (the home world is frozen while a panel is open). The model is drawn in clay grey with a hero-style light rig; nothing but the geometry is used.

- Controls: drag (yaw only, no pitch, zoom or pan), ArrowLeft / ArrowRight on the focused canvas, inertia after a flick, and a slow auto-rotate that stops on any input and returns after a short idle time. `touch-action: pan-y` lets a vertical swipe scroll the panel; the wheel is never captured.
- One rAF loop, only while the stage is on screen, `html.panel-open` is set, the tab is visible and something changes (a drag, inertia or auto-rotate). Otherwise nothing is pending and nothing is drawn. Touch devices draw at most 30 frames per second when not dragging.
- Close, a project swap, any failure, context loss and a 20 s timeout all abort the fetch, release geometry, material, renderer and the GL context, and remove the section. Failure is silent.
- Off for Data Saver, no WebGL 2 (the hero's skip rules; connection speed never skips it), `html.vp-off` and `?turntable=off`. Reduced motion: no auto-rotate and no inertia; drag and keys still work.
- State for tests and the console: `window.__turntable.info` = `{ state: 'loading' | 'ready' | 'closed' | 'failed' | 'lost', reason, draws, ticks, yaw, auto, model }`.

| Query | Remembered as | Effect |
|---|---|---|
| `?turntable=off` / `?turntable=on` | `pf_turntable` | no turntable stage / back to the stage |

Owner-tunable values are the `T` block at the top of `src/turntable/turntable.js`: framing (`FOV`, `TILT`, `FIT`, `YAW`, `YAW_LONG`), the clay and light values, `DPR_MAX` 2, and the motion values `AUTO_SPEED` 0.3, `IDLE_MS` 2500, `INERTIA_TAU` 0.35, `DRAG_TURN` 5, `KEY_STEP` 0.15, `TOUCH_FPS` 30.

Not built, by owner decision (2026-11-28): Solid / Wire modes, a Pause control, and the ASUS model (it needs decimation). Known gap, accepted: auto-rotate runs for longer than 5 s with no Pause button (WCAG 2.2.2); reduced motion turns it off. Adding more models is the section above.

## 3D layers and safety switches

One renderer and one loop (`src/world/world.js`) serve two layers: the hero, and the project-grid planes (`src/works/planes.js`, a lazy chunk). Planes draw each project card's image in WebGL for the scroll wave, the desktop hover blur pulse and pointer fisheye, and the touch press zoom, and a card that is still fading in when it is first drawn plays an entry reveal (P8D1 to P8D3): in the card's own shader a soft front climbs from the bottom through grainy holes, splits red and blue (mouse devices only, never on touch) and glows in the page accent (`--acc`, read live), while the image settles from slightly zoomed in; then the card is exactly the settled plane. The reveal has its own 1.2 s clock and is not interruptible (hover, press and scroll still work on top of it); `?reveal=off` skips it and reduced motion never plays it. A tile shows its plane only after the plane has been drawn once; any failure (no WebGL 2, a texture error, context loss) returns that tile, or all tiles, silently to the plain DOM image. The loop runs only while something moves: at rest, with the grid off screen, with a project panel open and in a hidden tab it does (almost) nothing (numbers below). `window.__planes` = `{ state: 'on' | 'off' | 'lost', reason, guard, reveal: 'on' | 'off', revealing, tiles, ready, last }` (`revealing`: cards playing the entry reveal right now, 0 at rest).

Lenis (`src/scroll/lenis.js`) loads by default on every device, touch included (since P8B-M1-TOUCH-STRETCH; before it, touch needed `?lenis=touch`), with normal motion; reduced motion and `?lenis=off` keep it away. On touch it moves the page with `syncTouch` and the Lenis defaults (untuned); a touch gesture that something else already owns (the hero hold-drag calls `preventDefault`) does not scroll the page. The open project panel glides the same way (wherever Lenis runs); a touch that starts on the turntable canvas is left to the turntable. Where Lenis runs it exposes one shared scroll speed, `window.lenis.speed` (`{ page, panel }`, px/s, signed, exactly 0 at rest), and `window.lenis.add(step)` for code that animates with the scroll (`step(speed, dtMs)` returns `true` when settled; the returned function removes it; a step that throws is removed and logged once; `panel` is the project panel only); both are absent where Lenis does not run (reduced motion, `?lenis=off`). The heading scroll stretch reads the speed.

Planes do not start with reduced motion at load, with Data Saver (the hero is skipped), without WebGL 2, or with `?planes=off`.

Stack view (P8H1, on by default since P8H2, `?stack=off` to turn it off): a runway in the works section holds a sticky stage; the page scroll inside it moves the cards (no wheel hijack, one lap, the runway ending is the way out). Cards are planes on the same shared canvas, with the planes' hover blur and fisheye (`FEEL`), a hover lift and a pull towards the pointer; the camera drifts only while the pointer or scroll moved in the last 2.5 s, then everything stops (no draw call at rest). Each project is a real link in a hidden list (keyboard and screen readers); the front card opens the project, any other card comes to the front. On touch a guard (the planes' `FEEL.GUARD_*`) stops it for the load if the scroll draws are slow, and the grid is back. It starts only where planes start (not under reduced motion); the grid, the filter chips and the Index view are hidden while it is on. The camera is placed by the front card (`FRONT_W` 0.62 of the stage's width, `FRONT_W_NARROW` 0.88 on portrait phones), and the front card loads the project's full image resized to `HI_W` 1600 px (`HI_W_TOUCH` 1024). Tunables: the `T` block at the top of `src/works/stack.js` (`FRONT_W`, `FRONT_W_NARROW`, `PX_FINE` scroll per card, `DRIFT_HOLD_MS`, drift and parallax amplitudes, `GAP`, `EXIT_FADE`, `HI_W`).

The 3D "Say hi" (P8C-SAYHI-3D) is a third layer on the same world and the same canvas (no second WebGL context). It sits in the contact section: beside the contact column on screens 1000 px wide and up, below it on narrow ones (`.ct-grid` in `css/style.css`, markup at the end of the contact section in `js/script.js`); the footer under it keeps only the small print (tagline, Privacy, Back to top, ©). `run()` in `src/hero/hero-3d.js` runs a second time with that box (`.foot-hi`), the letters (`SAYHI_LETTERS`) and the model, so the parser, material, light, physics constants and touch hold are the hero's own. It differs in four ways: it has no portal ring (the hero's alone); it has no idle float, so once the letters settle nothing is drawn (the loop stops asking for frames); it fetches `models/say-hi.glb` only when the box is one screen height from the viewport (`T.FOOT_NEAR`); and it reads its box fresh once per drawn frame, because the page above it changes height. The box has its final size from the first paint. On screens 1000 px and wider the box spans the whole contact block (label, heading and body, `grid-area` in `css/style.css`), so the word is centred on the block with room above it for tilt and pull; there it uses `T.FOOT_FILL_H` (0.6) of the box height instead of the hero's `FILL_H`, which keeps it about the size it had. The DOM word "Say hi" (decorative, `aria-hidden`) fades once the first 3D frame is drawn and comes back if the 3D stops; every contact link is real DOM in `#contact`. It stays DOM when the canvas is docked (reduced motion; on touch also `?canvas=docked` or no `100lvh`), with `?sayhi=off`, without WebGL 2, with Data Saver, or if the model does not load. `window.__hero3d.foot` shows `{ state, reason }`. The phone Menu sheet takes its Email and social links from `#contact` (`js/polish.js`), not from the footer.

Touch guard (`src/works/planes.js`, `FEEL.GUARD_*`): on touch the fixed canvas is repainted from scroll positions read at frame time while the page scrolls on the compositor, so a slow device sees the cards lag the page. While the page scrolls, the planes measure the gap between their own consecutive draw passes. Eight gaps in a row, at least 70 % of them above 90 ms (under about 11 fps), stop the planes for that load: every card is its plain DOM image again (the same path as a lost WebGL context; `window.__planes.state` is `lost` and `reason` starts with `touch guard`). A gap over 1 s (idle, a one-off stall) is not counted, and a 30 fps device (33 ms gaps) never trips it. Nothing is stored: the next load starts with planes again. `?planes=on` skips the guard for that load; desktop (`(hover: hover) and (pointer: fine)`) never has it. The hero wordmark is not part of it.

| Query | Remembered as | Effect |
|---|---|---|
| `?planes=off` / `?planes=on` | `pf_planes` | grid images stay plain DOM / back to planes (and the touch guard is skipped for this load) |
| `?reveal=off` / `?reveal=on` | `pf_reveal` | the works-grid entry reveal off / on (dissolve, glow, red/blue split and settle zoom; tunables `FEEL.REVEAL_*` in `src/works/planes.js`) |
| `?stack=off` / `?stack=on` | `pf_stack` | the works grid back (nothing of the stack is fetched or run) / the 3D stack view, which is the default (`src/works/stack.js`, a lazy chunk; `?stack=on` also skips its touch guard for this load) |
| `?sayhi=off` / `?sayhi=on` | `pf_sayhi` | the contact block keeps its big DOM "Say hi" and never fetches the model / back to the 3D word |
| `?canvas=docked` / `?canvas=fixed` | `pf_canvas` | hero uses the old docked canvas / the fixed viewport canvas |
| `?motion=full` | `pf_motion` | keeps motion on although the OS asks for reduced motion |
| `?kinetic=off` / `?kinetic=on` | `pf_kinetic` | the heading hover wave (desktop mouse only) and the heading scroll stretch (mouse and touch, see below) are off / back on. This is also their rollback lever |
| `?lenis=off` | not remembered (this load only) | Lenis smooth scroll is never loaded: `window.lenis` stays undefined and the page and the project panel scroll natively (the rollback lever for the smooth scroll) |
| `?lenis=touch` | not remembered (this load only) | Accepted and does nothing extra: since P8B-M1-TOUCH-STRETCH Lenis starts on touch devices by default (`syncTouch` on, Lenis defaults, not tuned). The project panel and the phone filter chips glide through Lenis. Reduced motion still wins; `?motion=full` overrides that as above. To compare with native scrolling on a phone use `?lenis=off` |

Owner-tunable values live in one block at the top of each file; edit, rebuild, reload. In `src/works/planes.js` (`FEEL`): `WAVE_AMP` 0.10 (scroll wave strength; flip the sign to flip the direction), `BLUR_PX` 5 (hover blur), `LENS_STRENGTH` 0.25 (pointer fisheye), `PRESS_ZOOM` 1.04 (touch press), `REVEAL_MS` 1200 (entry reveal: a card's own clock), `REVEAL_EASE` [0.35, 0.1, 0.25, 1] (its cubic-bezier), `REVEAL_START_O` 0.2 (a card plays only if its opacity is still below this at its first drawn frame), `REVEAL_O_RAMP` 0.125 (the card's alpha reaches 1 when the DOM fade passes this), `REVEAL_GRAIN` 8 (noise cells per card height), `REVEAL_BIAS` 0.5 (share of the bottom-to-top sweep), `REVEAL_EDGE` 0.3 (front softness, keep above 0), `REVEAL_GLOW` 1 (accent glow, 0 = none), `REVEAL_CHROMA` 0.009 (red/blue split on the front as a fraction of the card width; mouse devices only, 0 = none), `REVEAL_ZOOM` 0.06 (the image settles from this much zoomed in, 0 = none; ten `REVEAL_*` values in all), plus hover zoom, ramp times and wave smoothing. In `js/polish.js` (`T`): the layout, scroll-motion and swipe values and the close-transition values `VT_VISIBLE` 0.4, `VT_CLOSE_WAIT_MS` 400, `VT_FAILSAFE_MS` 1500.

Heading hover wave (`js/script.js`, heading engine; stage K1): when a mouse or pen enters a heading (`#wt`, `#at`, the About pull-quote, `#kt`, `#ct`, the panel title `#pt`; never `#heroName`), a ripple travels outward from the letter nearest the entry point. Each letter is kicked up once and a damped spring carries it through one or two swings to rest in about 0.8 s; it runs on top of the weight/width morph. A re-entry mid-wave keeps every letter's current position and speed and only replaces the kicks that have not fired yet. On the pull-quote only letters within `PULL_REACH_EM` of the entry letter move. It writes only the individual `translate` property on the letters (never `transform`, which `?engine=b` uses) and removes it at rest, so a resting heading is identical to one without the wave; the loop sleeps once every letter is settled. It is off without `(hover: hover) and (pointer: fine)`, with reduced motion (`?motion=full` overrides, as above), without CSS `translate`, and with `?kinetic=off`; touch input never starts it. Timing (P8B-K1-PERF): the wave starts at the pointerenter event's own timestamp (so the entry letter already moves in the next frame) and every letter's spring starts at its exact kick time inside the frame (so the ripple does not snap to frame boundaries); an event timestamp older than 100 ms or from another clock is ignored and the frame time is used. The weight/width morph (engine A) now writes in steps: wght and wdth move together, so one step number 0 to N describes a letter and every letter of a heading shares the same N strings (a new font-variation value costs a new font instance in layout, a cached one is 2 to 4 times cheaper); N follows the font size so that one step changes a letter's width by at most about `MOTION.Q_STEP_PX` 0.5 px (smaller = finer and costlier; if the end of a hover looks stepped on a large heading, lower it), and step 0 removes the inline value, so a resting heading is the heading as loaded. The starting values are the `KINETIC` block next to `MOTION` at the top of `js/script.js`, to be judged on screen: `RISE` 0.06 (peak rise, as a fraction of the font size), `SPEED` 9 (ripple speed in font sizes per second), `PERIOD_S` 0.4 (one spring swing, seconds), `DAMP` 0.4 (damping ratio, 0.05 to 0.95; lower = more swings and a deeper dip below the baseline), `REACH_EM` 12 and `PULL_REACH_EM` 2.5 (letters farther than this from the entry letter get a weaker kick, none beyond it), `REST_PX` 0.03 and `REST_V` 2 (when a letter counts as at rest), `DT_MAX_S` 0.1 (longest time step after a stalled frame).

Heading scroll stretch (`js/script.js`, heading engine; stage K2): while the page or the project panel scrolls, headings (`#wt`, `#at`, `#kt`, `#ct`, the panel title `#pt`; never `#heroName`) stretch upward from the baseline and lean, letter by letter with a small lag, and settle when the scrolling stops; the About pull-quote moves as one block. It reads the shared scroll speed `window.lenis.speed` inside the heading loop that already sleeps (no loop of its own; where Lenis does not run, e.g. `?lenis=off`, nothing moves), writes the inline `transform` of the letters (scaleY, then skewX, anchored at the baseline) only when a rounded step changes, and removes it at rest, so a resting heading is identical to one without it. It does not use `translate` (the hover wave's) and does not touch the weight/width morph, which sees the letters where they would be at rest. Conditions (touch included since P8B-M1-TOUCH-STRETCH): no reduced motion (`?motion=full` overrides), `?kinetic` not off, Lenis running (so not with `?lenis=off`); a phone or tablet needs no fine pointer, and there only the stretch runs (no hover wave, no pointer morph: those stay desktop mouse only, and touch never starts a wave); headings that `?engine=b` owns are left alone. The values were chosen for a mouse wheel; a touch fling is faster, so on a phone the full effect is reached sooner (`SPEED_REF`), unjudged on a device. Starting values, to be judged on screen, are the `STRETCH` block beside `KINETIC` at the top of `js/script.js`: `SPEED_REF` 2000 (scroll speed in px/s that gives the full effect; a 400 px wheel flick peaks near 2,900, one notch near 720), `DEAD` 60 (below this speed nothing moves), `SY` 0.06 (vertical stretch at full speed), `SKEW_DEG` -4 (lean in degrees; the sign is the direction when scrolling down, flip it to lean the other way), `SKEW_MAX_PX` 8 (a letter's top edge never moves sideways more than this, so the angle is smaller on big type and long titles cannot push past the page edge), `PULL_SKEW_MAX_PX` 10 (the same for the whole pull-quote block; 0 = stretch only), `LAG` 0.8 (the last letter answers this much slower than the first; 0 = all together), `PERIOD_S` 0.3 and `DAMP` 0.6 (the spring: swing time in seconds and damping ratio), `STEPS` 48 (levels per side; cached strings), `REST_V`, `DT_MAX_S`. Lower `SY` or raise `SPEED_REF` for a quieter effect. The `transform-origin` that anchors it is in `css/style.css` (`.px .l`, `.pull`).

Closing a project with the X button or Escape runs a reverse View Transition from the project's top image to its card (`initCloseTransition` in `js/polish.js`). It runs only when the browser has `document.startViewTransition`, motion is not reduced (read at load), the opening was not an instant one, the project's card exists and is not filtered out, and at least 40% of both the card and the top image are on screen. In every other case, and always for Back and swipe-down, the normal close runs untouched.

## Budgets

Measured in 6f against the end of Phase 5 (`6e914d5`, built in a second clone), same harness, headless Chromium with software GL (no GPU), medians of 3. Not a PageSpeed, device or GPU result; the harness is not in this repo. "Eager" = the files `index.html` loads (HTML, CSS, vendor scripts, `js/*.js`, `content/works.js`, `main.js`); "lazy" = the hero, lenis and planes chunks and `js/hero-3d-model.js`. Sizes are gzip -9 of the built files.

| Budget | End of Phase 5 | Now | Change |
|---|---|---|---|
| Eager gzip | 125,362 B | 125,949 B | +587 B |
| Lazy gzip | 272,634 B | 278,193 B | +5,559 B (planes chunk 5,338; hero chunk +221) |
| CLS, 1440x900 (load, scroll grid, open/close) | 0.211 | 0.212 | within noise; about 0.21 is all at load and pre-existing |
| CLS, 390x844 | 0.005 | 0.006 | within noise |
| World rAF calls per 3 s at rest, grid off screen, hidden tab (mocked) | 0 | 0 | none |
| World rAF calls per 3 s, panel open (desktop / phone) | 1 / 0 | 2 / 0 | +1 |
| Page-wide rAF calls per 3 s at rest (desktop / phone) | 372 / 192 | 372 / 192 | none (gsap and ScrollTrigger tickers) |
| Console errors, page errors, failed requests, HTTP 4xx/5xx over 27 scenarios | 0 | 0 | none |

Eager growth comes from `js/polish.js` (+1,006 B, the close transition; the file ships unminified), partly offset by `js/script.js` (-373 B).

Phase 8C (3D "Say hi" in the contact block), against its base `3ea0f28` built in a second clone, gzip -9 per built file: eager +679 B (the layout and markup only: `css/style.css` +372, `js/polish.js` +88, `js/script.js` +8; nothing of the 3D or the model is eager). Lazy: the hero chunk +1,114 B (10,650 to 11,764); `models/say-hi.glb` 70,212 B raw, 20,580 B gzip, requested only when the box is within one screen height of the viewport (never at load). Draw cost, software GL, NOT a GPU or device figure: 5 draw calls a frame (the hero 9); script time per drawn frame while scrolling about 0.85 to 1.5 ms (hero 0.8 to 1.0), no layout. At rest on screen and off screen: 0 draw calls.


Phase 8D (works-grid entry reveal), gzip -9 per built file, each base built in a second clone: all of it is in the lazy planes chunk (the planes fragment shader and JS), the only other change is one byte of eager `main.js` (the chunk's file name). Planes chunk 5,463 B at `657f2d0`, 5,663 at D1 (`25f1f9f`, +200), 6,477 at D2 (`6fa85cb`, +814), 6,601 at D3 (+124 over its base, +1,138 B for the whole effect). Eager `main.js` 3,923 B at `657f2d0` and at D2, 3,922 at D3 (-1 either way); every other eager and lazy file is the same size. GPU cost, frame cost on the Galaxy A10 and Core Web Vitals were not measured (software GL only).

Phase 7 (turntable), measured at its close against the 7a base `a995a25` (built in a worktree, same method; the 7a base is itself +842 B eager over the Phase 5 end, mostly the Phase 6 close transition and the `model` fields in `content/works.js`):

| Budget | 7a base | Now | Change |
|---|---|---|---|
| Eager gzip | 126,204 B | 126,542 B | +338 B (budget was at most +400 B: met) |
| Lazy gzip | 277,608 B | 282,065 B | +4,457 B: turntable chunk 3,979 B; three.js is now its own shared chunk (hero and turntable both import it), so the hero chunk fell from 193,810 B to 10,630 B and the three chunk is 183,658 B |
| Models (4, published only when a project opens) | 1.0 MB | 1.0 MB | none |
| Turntable rAF ticks and GL draws at rest, off screen, hidden tab, panel closed | | 0 | measured in the smoke test (the stage's own counters; page-wide rAF not measured) |

Not measured for Phase 7: CLS inside the panel at 1440 and 390, errors over a scenario list, GL contexts alive on a real phone, PageSpeed, any GPU or device figure.

Stack view (P8H1, vs base `9e61d7b`, gzip -9, sandbox build): `stack.js` chunk 6,262 B (lazy, fetched on every visit unless `?stack=off`), `hero-3d.js` chunk +117 B, `planes.js` chunk +6 B, `main.js` +1 B; no other built file changed. P8H2 and P8H3 (default on, bigger cards, vs `3c0c699`): `stack.js` chunk +932 B (7,192 B in total), `hero-3d.js` chunk +31 B. Not a device result.

## Code map

```bash
pip install graphifyy          # two y
python3 tools/graph-map.py
```

Regenerates `graphify-out/` (`PROJECT_MAP.md`, `graph.json`, `GRAPH_REPORT.md`, `graph.html`). `PROJECT_MAP.md` lists the script load order and the `window.*` globals shared between scripts: read it before touching either. Do not change the order or the `defer` attributes of the script tags in `index.html`.

## Recovery

- Undo a commit: GitHub Desktop, History, right-click the commit, Revert this commit, Push origin.
- Branch `legacy`: the site before the Vite layer.
- Branch `pre-tidy`: the repo exactly as it was before the folder tidy (`abbdbb2`).
