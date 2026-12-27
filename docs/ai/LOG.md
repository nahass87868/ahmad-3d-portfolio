# LOG: one entry per task, newest first, 15 entries max

Read the top 3 entries only. Prepend a new entry every task. When one falls off the bottom, its lasting facts must already be in CONTEXT.md (git history keeps the rest).
Keep an entry to about 10 lines: verification detail belongs in the commit message, not here. Never copy current state here (state lives in CONTEXT section 6).
Status words: DELIVERED (in the zip) | PUSHED <sha7> (seen in git log; flipped by the next task) | OWNER-REPORTED | VERIFIED | UNVERIFIED.

Template
```
### YYYY-MM-DD | <task id> | base <sha7> | DELIVERED
- Files: ...
- Change: ... (what and why, 1 to 3 lines)
- Verified: ... (what ran, what it showed)
- Not verified: ... (no GPU, no device, Actions, ...)
- Next: ...
- by: <model>
```

### 2026-12-27 | P9C-SYSTEM | base 6365414 (branch `redesign`) | DELIVERED
- Files: `css/style.css`, `js/script.js`, `js/extras.js`, docs, `graphify-out/`.
- Reconcile: P9B-LABELS is PUSHED `6365414` on `redesign`; `main` stays `a640c8a`; Actions runs on `main` only (read from `deploy.yml`).
- Change: type and spacing tokens (used by labels, header, footer); from 900px theme/colour controls sit in the header (bottom again while a panel is open; icon-only under 1200px, names kept for screen readers); footer in one row; dead clock and availability code removed; footer links at least 44px wide (the owner's smoke run failed that check).
- Verified (sandbox, software GL, NOT a device): build; smoke (result in the chat); no header overlap at 1440 and 900; footer and header screenshots; dock at bottom on a project page at 900.
- Not verified: devices, Safari, 1000 to 1100px by eye, screen reader, `lenis-checks`, Actions.
- Open: tokens not yet applied to works, project, About, Skills, Contact; style layers not merged (by choice).
- by: Claude Sonnet 5.6

### 2026-12-27 | P9B-LABELS | base a640c8a | DELIVERED
- Files: `js/script.js`, `css/style.css`, `js/extras.js` (one line), docs, `graphify-out/`.
- Reconcile: P9A is PUSHED `a640c8a`; run 83 green (read from the Actions page).
- Change: part of audit S2 plus the role from S3 (A05-A08): sentence-case body-face labels, no eyebrows or step numbers, no clock, Available line or X/Y read-out; hero shows the positioning line and "See the work". Meant for a `redesign` branch (no deploy).
- Verified (sandbox, software GL, NOT a device): build; smoke 96/96; 1280x800 and 390x844 screenshots, no page errors or horizontal overflow; second-clone build identical.
- Not verified: devices, GPU, Safari, other screens (project panel, About, Contact by eye), `lenis-checks`, Actions.
- Open: `extras.js` availability "busy" now has no line to change. S2 leftovers: type scale, spacing tokens, header/footer, merge style layers.
- by: Claude Sonnet 5.6

### 2026-12-24 | P9A-AUDIT-FIXES | base 74c7af9 | DELIVERED
- Files: `src/hero/hero-3d.js` (light-mode values, approved by the owner), `css/style.css`, `js/script.js`, `index.html` (meta tags only), README, `docs/ai/AUDIT.md` (new), docs, `graphify-out/`.
- Reconcile: P8F1 PUSHED `9e61d7b`; the stack view (P8H1 to P8H4) was removed by the owner in REVERT-STACK `74c7af9`; Actions runs 80 to 82 green (read from the Actions page).
- Change: audit fixes A01 light-mode letters, A02 Close and counter over phone text, A03 videos letterboxed in 16:9, A04 no share picture for the home page.
- Verified (sandbox, software GL, NOT a device): `npm ci`, build. Smoke, full suite with the change: 95/96, 92/96, 93/96; control (74c7af9) one run: 95/96. Every failure was a desktop turntable cell. Turntable checks alone, 3 runs each, alternating: each side passed 2 and failed the same two cells once, so those are timing; "10 quick swaps" (and the check that depends on it) failed only in full runs with the change, never in the 6 isolated runs: not proven either way. Letters 1.14:1 to 3.26:1; dark hero pixel-identical with motion frozen; 12 video boxes match their files at 1440 and 390; no text under the buttons at the end of the 9 video projects at 1440, 390, 360 and 844x390.
- Not verified: any real device or GPU, Safari, link previews in chat apps, Actions for this commit, `tests/lenis-checks.mjs`. Size: built JS + CSS +444 B gzip, `index.html` +158 B.
- Next: S2 when the owner says so.
- by: Claude Sonnet 5.6

### 2026-12-17 | P8F1-PHONE-GRID-2COL | base 0b77672 | DELIVERED
- Files: `js/polish.js` (named by the owner; the injected card CSS only), README (layout line), docs, `graphify-out/`.
- Reconcile: P8D3 is PUSHED `0b77672` (found with `git log --grep`), Actions run 78 completed successfully (read from the Actions page); its 7 files match its entry. D3 flipped to PUSHED in CONTEXT.
- Change: phones (720 px and below) show the works grid in two columns (`minmax(0, 1fr)`, gap 28/12), every tile one column, every `.th` 4 / 5, h3 15px with a 2-line clamp, meta 12px, MOTION mark 26px. Cause of the one column: `html #grid` in `polish.js` (`1fr`, gap 36) overrode the base `repeat(2, 1fr)`. Tablet and desktop untouched.
- Verified (sandbox, software GL, NOT a device): build; control showed 1 column of 354 px, cards 504 px tall; candidate 171 px columns at 390 and 156 px at 360, no horizontal overflow, no title overflow; tablet and desktop rects identical to the control; reveal plays and a card opens a project on the phone profile; smoke 93 of 96 (red: three desktop turntable stage cells); `js/polish.js` +153 B gzip, no other built file changed.
- Not verified: any real phone or GPU. Texture memory with two columns: 16 card textures live at once (control 7), about 45 MB by estimate; not tested on the A10. The touch guard with 16 planes on a slow phone. Safari and Firefox. Actions for this commit. Control smoke for the three red cells.
- Next: owner looks at it on a phone; if the A10 struggles, touch-only `NEAR` / `FAR_VH` in `planes.js` (needs naming).
- by: Claude Sonnet 5.5

### 2026-12-16 | P8D3-REVEAL-FINISH | base 6fa85cb | DELIVERED
- Files: `src/works/planes.js` (named by the owner), README, docs, `graphify-out/`.
- Reconcile: P8D2 is PUSHED `6fa85cb` (found with `git log --grep`), Actions run 77 completed successfully (read from the Actions page); its 7 files match its entry. D2 header flipped to PUSHED.
- Change: 8D stage 3 of 3, closes the effect. `REVEAL_CHROMA` 0.009 and `REVEAL_ZOOM` 0.06; shared `uChroma` (0 on touch); red/blue split on the front band before the saturation clamp (split, clamp, glow); the card's zoom `z` times `1 + REVEAL_ZOOM (1 - rp)` while playing, exactly 1 at rest. Header comment, README (ten `REVEAL_*` values, budgets) and CONTEXT cover the whole effect. No tuning notes from the owner.
- Verified (sandbox, software GL, NOT a device): build OK, no console or shader error; desktop fringe thin at fraction 0.25; phone profile no fringe; settled grid region max diff 0 vs control (heading box +-1, noise); smoke 95 of 96 twice, red on the turntable flick cell both times, control 96 of 96 (cause unexplained, section 7); planes chunk +124 B gzip over D2, +1,138 B over `657f2d0`, eager -1 B.
- Not verified: the look on the owner's devices, any GPU or device cost (A10), the touch guard with a playing reveal on a slow phone, the split's mip level on a real GPU, Safari and Firefox, Actions for this commit.
- Next: the owner judges the look on devices; 8E (project panel reveal) is still planned, not started.
- by: Claude Sonnet 5.5

### 2026-12-15 | P8D2-REVEAL-SHADER | base 25f1f9f | PUSHED 6fa85cb (seen in git log 2026-12-16; Actions run 77 green, read from the Actions page)
- Files: `src/works/planes.js` (named by the owner), README, docs, `graphify-out/`.
- Reconcile: P8D1 is PUSHED `25f1f9f` (found with `git log --grep`), Actions run 76 green (read from the Actions page); its 6 code and test files match its entry. D1 header flipped to PUSHED.
- Change: 8D stage 2 of 3: the reveal is drawn in the planes' fragment shader. `uReveal` (D1's eased clock) moves a soft front up the card through two-octave value noise (hash without `sin()`, `uSeed` per card), the alpha ramps in within `REVEAL_O_RAMP` of the DOM fade, and the front glows in `--acc` (one shared `uAccent`, read live in the READ pass only before a card decides). Five `FEEL.REVEAL_*` values, baked into the shader. At `uReveal = 1` the block is skipped. No red/blue split, no settle zoom (D3).
- Verified (sandbox, software GL, NOT a device): build; no console or shader error in any run; screenshots at clock fractions 0.1, 0.25, 0.55 look as specified; a blue `--acc` gives a blue front; settled 1440x900 vs control: grid region max diff 0 (5 pairs), whole frame max diff 1 in the heading box, which two control runs also show; the reveal ends and `revealing` reads 0; smoke 95 of 96 then 93 of 96, control 92 of 96 (see CONTEXT section 7: the red cells are turntable stage cells plus one planes hover cell that did not repeat in a 3 x 2 replay); lazy planes chunk +814 B gzip, eager +1 B.
- Not verified: the look on the owner's screens, any GPU or device (A10, iPad, iPhone), Safari, Firefox, the light theme by eye, Actions for this commit, the cause of the one red planes hover cell.
- Next: owner judges the look; D3 (red/blue split on mouse devices, settle zoom, tuning, budgets).
- by: Claude Sonnet 5.5

### 2026-12-15 | P8D1-REVEAL-STATE | base 657f2d0 | PUSHED 25f1f9f (seen in git log 2026-12-15; Actions run 76 green, read from the Actions page)
- Files: `src/works/planes.js` (named by the owner), `tests/smoke.mjs` (4 checks), README, docs, `graphify-out/`.
- Reconcile: P8C is PUSHED `657f2d0`, Actions run 75 green (read from the Actions page), its 15 files match its entry; K2 header flipped to PUSHED `be2b01d`.
- Change: 8D stage 1 of 3, plumbing only: `FEEL.REVEAL_*`, `?reveal=off|on` (`pf_reveal`), per-card state and clock, `__planes.reveal` / `revealing`. Shader, uniforms, alpha and zoom lines untouched.
- Verified (sandbox, software GL, NOT a device): build; settled 1440x900 screenshot candidate vs control max diff 0 (normal and slowed fade, 4 planes on screen); smoke 95 of 96 twice (all 4 new checks pass; red cell: desktop turntable flick, also red on the control; the 4 new checks fail on the control); scratch: `?planes=off` and reduced motion never start, reduced motion mid-play ends at once, panel open mid-play reads 0, images held until after the fade never play. Lazy planes chunk +200 B gzip.
- Not verified: any device or GPU, Safari, Firefox, Actions for this commit.
- Next: D2 (dissolve, accent glow, alpha ramp).
- by: Claude Sonnet 5.5

### 2026-12-11 | P8C-SAYHI-3D | base 3ea0f28 | PUSHED 657f2d0 (seen in git log 2026-12-15; Actions run 75 green, read from the Actions page)
- Files: `src/hero/hero-3d.js` (named by the owner for this task), `js/script.js`, `js/polish.js`, `css/style.css`, `tools/build-say-hi-model.py`, `models/say-hi.glb`, `tests/smoke.mjs`, README, docs, `graphify-out/`.
- Reconcile: M1 is PUSHED `3ea0f28` (git log --grep), Actions run 74 green (read from the Actions page); its 11 files match its entry.
- Change: a 3D "Say hi" (SAY over HI) in the contact block: beside the contact column from 1000 px, below it on narrow screens; the giant CONTACT heading stays, the footer keeps only the small print (no repeated links). `run()` became `run(THREE, X)`; the footer word is its second call on the shared canvas (no second context): same parser, material, light, constants and touch hold, no portal ring, no idle float so it rests. `models/say-hi.glb` (70,212 B, all 2,352 triangles) is fetched when the box is one screen away. The phone Menu sheet now reads its contact links from `#contact`. Off: `?sayhi=off`; the DOM word stays on docked canvas, no WebGL, a failed model. Revised after the owner's looks: ring removed, layout merged, then the box made to span the whole contact block on wide screens (word centred higher, headroom for the pull; `T.FOOT_FILL_H`), and the H fixed: it was a mixed mesh (172 of 304 faces pointed inward), which the tool had flipped as a whole, leaving holes; `build-say-hi-model.py` now orients faces piece by piece and a ray test finds 0 inward faces.
- Verified (sandbox, software GL, NOT a device), on this final build: build; smoke on the working clone 90 of 92 (two desktop turntable-stage cells, "10 quick swaps" and "no tick after close"), then 92 of 92 on the re-run; every footer and contact cell passed in both runs. Earlier builds of this task showed the same stage cells (and the flick cell) failing intermittently on the candidate while the control `3ea0f28` passed them in my runs: cause unresolved, not traced to the footer (it is not loaded at that point). The second-clone replay of the final build was build + byte-compare of `dist/` + model rebuild, not a smoke run. The H fix: independent ray test 0 inward faces on all 5 letters, contact sheet of H and Y from 8 angles (old holes, new solid); screenshots at 1920, 1440, 1100, 820 and 390 px, hover on the S and on the box's top edge (nothing clipped), switch off. Eager gzip +679 B, lazy hero chunk +1,114 B, model 20,580 B gzip; 5 draw calls a frame (hero 9); 0 draws at rest and off screen (earlier build).
- Not verified: A10, iPad, iPhone, any GPU frame cost, screen readers, the feel of the letters without the ring. Open decisions are in CONTEXT section 7.
- Next: owner tests on the devices; then 8D or G1.
- by: Claude Sonnet 5.5

### 2026-12-10 | P8B-M1-TOUCH-STRETCH | base be2b01d | PUSHED 3ea0f28 (seen in git log 2026-12-11; Actions run 74 green, read from the Actions page)
- Files: `src/main.js`, `src/scroll/lenis.js`, `js/script.js`, `tests/lenis-checks.mjs`, README, docs, `graphify-out/`.
- Change: Lenis (`syncTouch`) loads on touch by default; the heading scroll stretch (K2) runs on touch from the same speed. Hover wave and pointer morph stay desktop mouse only (owner: no hover on touch, no tap version). Rollback per load: `?lenis=off`, or `?kinetic=off` (remembered).
- Reconcile: K2 is PUSHED `be2b01d`, Actions run 73 green (read from the Actions page). The owner said "K1" but meant K2 (HEAD). OWNER-REPORTED: K2 works on the live site (desktop); the M1 test list passed on a device not named (smooth, better with Lenis, planes smoother, curtain fine).
- Verified (sandbox, software GL, Chromium touch emulation): see the commit message for numbers; own real-touch flick on a phone profile with no URL parameter: Lenis present, letters carry a transform during the flick, none 3 s after; control build has none of it.
- Not verified: any real device (A10, iPad, iPhone), iOS Safari with `syncTouch`, raster cost of the stretch on an A10, the feel of the constants on touch (a touch fling is faster than a wheel flick), a hybrid desktop with a touch screen.
- Next: owner looks on the phones; if the stretch is too strong or too early on touch, tell which value (`SPEED_REF`, `SY`, `SKEW_DEG`). Then 8C (needs the four decisions) or G1.
- by: Claude Sonnet 5.5

### 2026-12-09 | P8B-K2-SCROLL-STRETCH | base ad51aeb | PUSHED be2b01d (seen in git log; Actions run 73 green, read from the Actions page)
- Files: `js/script.js` (heading engine: `STRETCH` block, `stretchStep`, `zSpring`, `restCenter`, `unBlock`, `measureStretch`, the morph's and `waveEnter`'s letter read), `css/style.css` (two `transform-origin` lines), `tests/lenis-checks.mjs` (`--k2`, checks 36 to 49; 32 to 35 were taken), README, CONTEXT (5, 6, 7, 8), LOG, `graphify-out/`.
- Reconcile: K1 PUSHED `950599e` (run 71 green) and K1-PERF PUSHED `ad51aeb` (run 72 green), both read from the Actions page; their files match their entries. OWNER-REPORTED: K1 pushed and approved on the live site (browser, GPU, refresh rate not stated).
- Change: headings stretch, lean and lag letter by letter from `window.lenis.speed` inside the existing heading loop (letter `transform`; the pull-quote as one block; K1's `translate` and the morph untouched; letter-centre shifts subtracted from the morph and wave reads); off with `?kinetic=off`, reduced motion, phones, `?engine=b` headings, `#heroName`.
- Verified (sandbox, software GL, scripted speed, NOT device): 29 of 29 K2 rows on the second run (a first run failed 4, fixed: constants, wave-entry read, one limit of mine); morph equal to the control in every frame; no overflow or layout change on the longest title at 1440 to 1920; smoke, 4 runs of the candidate (one on the replay clone, byte-identical dist) and 2 of the control: candidate 71, 69 and 73 of 73 and 71 of 73 on the replay, control 73 of 73 and 71 of 73; every red cell is a desktop turntable-stage cell (auto-rotate, flick, 10 quick swaps, no tick after close), the control fails the same ones, none is a heading cell; cause unresolved (already listed as intermittent).
- Not verified: the full harness 1 to 35 against `ad51aeb`; any device, GPU raster cost; scrolling up; the feel (owner-on-screen). Eager gzip +3,419 B, lazy +0.
- Next: the owner pushes; then the owner judges the constants on screen; then G1 or M1 as the owner chooses.
- by: Claude Sonnet 5.5

### 2026-12-08 | P8B-K1-PERF | base 950599e | PUSHED ad51aeb (seen in git log 2026-12-09; Actions run 72 green, read from the Actions page)
- Files: `js/script.js` (heading engine: engine A's write path, `waveEnter`, `waveStep`, `springStep`, `onEnter`, `MOTION.Q_STEP_PX`), `tests/lenis-checks.mjs` (22 and 23 changed, 32 to 35 added, `--k1`), README (harness, wave timing, morph steps), CONTEXT (5, 6, 7, 8), LOG, `graphify-out/`.
- Reconcile: K1 is PUSHED `950599e`, Actions run 71 green (read from the Actions page); its files match its entry. OWNER-REPORTED: K1 look approved, stutter and uneven motion on the live site; owner trace read (hover frames about 31 to 35 per second; morph layouts 5 ms average, up to 19 ms; the wave step 1.5 ms in the whole trace).
- Change: (1) engine A writes the font variation in steps from a per-heading string table (a new value costs a new font instance in layout), step 0 clears the inline value; (2) the wave starts at the pointerenter timestamp and each letter's spring starts at its exact kick time. A task-order change was tried and dropped (no frame gain).
- Verified (sandbox, software GL, relative, NOT device): `#wt` layout 709 and 538 ms to 212 and 204 ms, frames over 20 ms 93 and 64 to 48 and 42; pull-quote layout 1,986 and 1,421 ms to 338 and 344 ms; ripple error 1.98 px to 0.12 px at 60 Hz; entry letter moves in frame 0; harness checks 22 to 35 38 of 38 (resumable scratch run); smoke 73 of 73 twice; replay clone dist byte-identical. Eager +928 B gzip, lazy +0.
- Not verified: any device or GPU; the full harness end to end; the end of a hover on a large heading may look stepped (owner on screen); smoke on the replay clone failed one turntable cell twice, then the same bytes passed twice, cause unresolved.
- Next: owner looks at a hover on each heading and sends a new 10 s trace of hovering; lower `MOTION.Q_STEP_PX` if stepped; K2 only on the owner's word.
- by: Claude Sonnet 5.5

### 2026-12-07 | P8B-K1-HOVER-WAVE | base d01620a | PUSHED 950599e (seen in git log; Actions run 71 green, read from the Actions page)
- Files: `js/script.js` (+174 -4, heading engine), `tests/lenis-checks.mjs` (checks 22 to 31, 3 profiles), README (switch, tunables, harness), CONTEXT (5, 6, 7, 8), LOG, `graphify-out/`.
- Reconcile: P8B-TOUCH-PLANES-GUARD is PUSHED `d01620a`, Actions run 70 green (read from the Actions page); its files match its entry; `js/script.js` untouched since L5-FIXES. G1 recorded PASSED, OWNER-REPORTED.
- Change: hover wave on `#wt #at .pull #kt #ct #pt` (not `#heroName`): `pointerenter` starts a ripple from the nearest letter, a damped spring per letter (exact step, dt-based) on the individual `translate`, removed at rest; engine A's rect read subtracts the written offset. `?kinetic=off` (pf_kinetic), `KINETIC` block beside `MOTION`.
- Verified (sandbox, software GL, manual frame clock, NOT device): morph hash equals control (4 scenes; negative control fails); peak 6 % of font size, ripple order, re-entry continuity, pull-quote reach, rest 0 styles, idle equal, layout deltas 0 at 3 widths, reduced motion, switch and memory, phone tap, 5/6/5 listeners over 20 cycles, markup equal; smoke 73/73 (first run 2 flaky turntable cells, re-run and control 73/73); eager +2,701 B gzip, lazy +0.
- Not verified: the full harness end to end (sandbox restarted, run killed twice; K1 part ran as a scratch copy); check 23 as committed (rule loosened twice after photo noise; its previous form failed `#pt` once, 307 px, while six isolated `#pt` photos were byte-identical); the feel (owner on screen); any device, GPU, Firefox; touch-screen laptop with a fine pointer.
- Next: owner judges the constants on screen (hover each heading, About quote, panel title after repeated opens, `?kinetic=off`, reduced motion); then K2 only on the owner's word.
- by: Claude Sonnet 5.5

### 2026-12-06 | P8B-TOUCH-PLANES-GUARD | base 2f78291 | PUSHED d01620a
- Files: `src/works/planes.js` (+21 -2), `tests/smoke.mjs` (4 new checks, phone main page on `?planes=on`), README (switches, guard paragraph, check count), CONTEXT (3, 5, 6, 7, 8), LOG (CURTAIN-TRANSITION flipped to PUSHED), `graphify-out/`.
- Reconcile: P8B-CURTAIN-TRANSITION is PUSHED `2f78291` (found with `git log --grep`), Actions run 69 green (read from the Actions page); its 7 files in HEAD match its LOG entry.
- Change: on touch (not with `?planes=on`) the planes measure the gap between consecutive scroll-driven draw passes. 8 gaps in a row with at least 70 % above 90 ms stop the planes for this load through the existing `fail()` (one wipe draw first, so no stale pixels). A gap over 1 s is not counted. Nothing stored. `window.__planes.guard` (armed) and `state 'lost'` + `reason 'touch guard: slow draw passes'` (tripped). Rule differs from the task text: its "8 passes within 2 s" cannot trip at 3 fps (about 6 passes fit), so the window is 8 consecutive passes instead.
- Verified (sandbox, software GL, injected rAF clock, NOT device): phone 16, 33, 89 ms no trip; 91, 120, 300 ms trip; 5 of 8 slow no trip, 6 of 8 trip; lone 400 ms or 1.5 s stall and a 3-slow burst no trip; `?planes=on` and desktop at 120 ms no trip. After a trip the cards are DOM images; hero out of view: canvas hidden; hero in view: hero redrawn, no ghost cards (screenshots). `.th img` transitions `transform` only, so no fade gap. Smoke 73 checks: the replay on a second fresh clone (zip extracted, same `dist` fingerprint as the first build) passed 73 of 73; the first candidate run had 69 PASS and 4 FAIL (desktop turntable cells), control `2f78291` with the same smoke the same 4 FAIL plus the 4 new checks by design; a throwaway build (guard forced on, 10 ms threshold) failed the desktop, healthy and `?planes=on` checks. Gzip -9: eager +1 B (chunk hash name), lazy +164 B.
- Not verified: any real device (A10 cadence, iPad false trip, smoothness after a trip); a real-clock trip (the sandbox cadence never trips); the lenis harness; Actions for this task.
- Next: owner tests the A10 (default vs `?planes=on`) and the iPad; if the wordmark is still slow on the A10, a separate task designed from data (suspect: off-screen tiles within `NEAR` are drawn on every scroll frame; inferred).
- by: Claude Sonnet 5.5

### 2026-12-05 | P8B-CURTAIN-TRANSITION | base db81172 | PUSHED 2f78291 (seen in git log; Actions run 69 green, read from the Actions page)
- Files: `js/premium.js` (3 lines), `tests/smoke.mjs` (1 new check on both profiles; the name check corrected), README (check count), CONTEXT (5, 6, 7, 8), LOG (CURTAIN-FIX flipped to PUSHED), `graphify-out/`.
- Reconcile: P8B-CURTAIN-FIX is PUSHED `db81172` (found with `git log --grep`), Actions run 68 green (read from the Actions page); its 10 files match its LOG entry. A zip named P8B-CURTAIN-EASE (ease and duration change) was produced but never applied (not in `git log`; the owner only previewed it). It is dropped: it rested on a wrong diagnosis.
- Owner report after CURTAIN-FIX: still no visible curtain (blank curtain, then the hero, a small tint at the bottom for one frame), on desktop and phone.
- Cause (verified): `#pre .pc` has a permanent CSS transition (transform and border-radius, 1.1 s; the lift for the no-GSAP fallback, with a 0.12 s delay on `.l2`). GSAP writes the inline transform on every frame, each write restarts the CSS transition from the current value with a slow-start curve, so the layers barely move. Measured on the build of `db81172` (desktop 1280x800, per-frame sampling): GSAP l1 reached -101 % while the rendered l1 was at 0 to 12 % and l2 at 0 to 2 %; then `onComplete` removed the curtain. So the lift was never rendered, on any device, since the curtain was built. The earlier explanations in this thread (the ease; software raster) were wrong: the missing frames in the probes were this bug.
- Change: `js/premium.js`: `l1.style.transition = l2.style.transition = 'none'` before the lift tweens (an inline style wins over the stylesheet; the CSS fallback for no-GSAP stays). Ease, duration, tint and layer offsets are unchanged.
- Smoke: new check `curtain: the lift is rendered frame by frame, not swallowed by a CSS transition` (desktop and phone: the rendered layer stays within 15 % of GSAP's value). The check `viewport and name stay put` only passed before because the layer was frozen (the name rises with the curtain now), so it became `the viewport does not change and the name never drops during the lift` (lowest name position within 40 px of its start; the jump was +163 px).
- Verified (sandbox, Chromium, software GL): after the fix the rendered l1 equals GSAP's value on every frame (43 samples against 27); truthful frames (dark and light): a curved dark curtain sweeps up over the accent band and reveals the hero. Control `db81172` with the new smoke: both new curtain checks fail (maxLag 98 % desktop, 101 % phone). Candidate smoke: 68 of 69 with only the turntable flick (known flaky cell, also fails on the control) on run 2. Gzip -9 (CLI): `js/premium.js` +144 B.
- Not verified: how it looks and feels on a real device (A10, iPad, desktop GPU).
- Next: owner check; then P8B-TOUCH-PLANES-GUARD (CONTEXT 7).
- by: Claude Sonnet 5.5

### 2026-12-05 | P8B-CURTAIN-FIX | base 7ead4b3 | PUSHED db81172 (seen in git log; Actions run 68 green)
- Files: `js/premium.js`, `css/style.css`, `tests/smoke.mjs` (1 phone check), README (check count), CONTEXT (5, 6, 7, 8), LOG (L5-FIXES flipped to PUSHED), `graphify-out/`.
- Reconcile: L5-FIXES is PUSHED `7ead4b3` (found with `git log --grep`), Actions run 67 green (read from the Actions page); its 9 files match its LOG entry. The first build of this task was on base `83da01c`; the remote had moved to `7ead4b3` before delivery, so it was redone on a fresh clone of `7ead4b3` (that zip was never delivered).
- Change: (1) `html.pre` (overflow:hidden) is released when the curtain lift completes, not when it starts. Released at the start, the layout viewport went 844 to 1007 px for about 165 ms (sandbox phone emulation), the fixed curtain grew and its bottom-anchored name dropped 163 px (NAHASS out of view). (2) `#pre .l2` is `color-mix(acc 30%, bg)` (the old `--surface` stays as fallback): both layers were almost the page colour, so the lift could not be seen. Timings, easing, name and hero sequence unchanged.
- Verified (sandbox, Chromium phone emulation 390x844, software GL): control innerHeight 844 and 1007, name top 604 to 777; candidate 844 only, 604 to 625 (dark, light, reduced motion). Timeline scrub: dark copper band, light peach band. The new smoke check fails on the control and passes on the candidate. Gzip -9 (CLI): style.css +51 B, premium.js +118 B.
- Not verified: a real phone (Android toolbar, A10, iPad Safari); the toolbar-sized offset on a device is inferred from the owner's screenshot.
- Next: P8B-TOUCH-PLANES-GUARD (planes stop themselves on touch when clearly slow; see CONTEXT 7).
- by: Claude Sonnet 5.5

### 2026-12-05 | P8B-L5-FIXES | base 83da01c | PUSHED 7ead4b3 (seen in git log; Actions run 67 green)
- Files: `src/scroll/lenis.js` (+11 -5), `tests/lenis-checks.mjs` (checks 18 to 21, row 16 made valid for an L5 control, profile `phoneShort`), README (harness, Lenis note), CONTEXT (5, 6, 7, 8), LOG (L5 flipped to PUSHED), `graphify-out/`.
- Reconcile: L5 is PUSHED `83da01c` (found with `git log --grep P8B-L5`; Actions run 66 green, read from the Actions page; the 9 files in HEAD match the zip).
- Change: (1) a throwing consumer is removed and logged once; (2) `panel` counts only the child on `#panel` (the `.x-sheet` and chips no longer count); (3) the clock sleeps only on a frame with `dt > 0`: the swallowed wheel (since L2) came from `gsap.ticker.add` running `tick` at once inside the wheel hook when GSAP's ticker was asleep, so the clock slept before Lenis started the glide.
- Verified (sandbox, software GL, NOT device): harness 117 of 118 vs control `83da01c` (the 1 FAIL was row 16 needing an L4 control, fixed, not re-run); swallowed wheel 6 of 6 stuck on `83da01c`, 4 of 4 on L4, 0 of 6 fixed; sheet `panel` speed 537 px/s before, 0 after; touch speed sums equal the distance (no fix needed); smoke 3 runs each: control 0 of 3, candidate 2 of 3, only the turntable flick cell failed; green run = 66 PASS lines. Gzip: eager +0, lazy +63 B (absolute totals in CONTEXT 6).
- Not verified: any device; Actions for this task; check 18 and the touch checks not shown to fail without the fix; the cause of the turntable smoke failures; frame rate on the page (the 30 vs 60 fps result is panel-only); native scrolls read 0 by design.
- Next: owner pushes; the next task flips this to PUSHED after `git log`; K1 and K2 only on the owner's go.
- by: Claude Sonnet 5.5

### 2026-12-04 | P8B-L5-SCROLL-SPEED | base 0e9f8f0 | PUSHED 83da01c (seen in git log 2026-12-05; Actions run 66 green, read from the Actions page)
- Files: `src/scroll/lenis.js`, `tests/lenis-checks.mjs` (checks 16, 17; rows 12 and 14 made valid for an L4 control), README (harness, Lenis note), CONTEXT (5, 6, 7, 8), LOG (L3 and L4 flipped to PUSHED), `graphify-out/`.
- Change: one preallocated `window.lenis.speed = { page, panel }` (px/s, signed, time-based, exactly 0 at rest) and `window.lenis.add(step)` (step returns true when settled; the clock stays awake while any step is not). Both on the existing marker, so absent where Lenis does not run. Nothing reads them yet; no visible change.
- Reconcile: L4 is PUSHED `0e9f8f0`, Actions run 65 green (read from the Actions page; the API was rate-limited); L3 run 64 green.
- Verified (sandbox, software GL): harness 103 of 103 against the L4 control; speed equal at a simulated 30 and 60 fps within 1.3 % (tolerance 5 %); sums equal the scroll distance; page and panel read separately; 0 at rest; clock sleeps and wakes as asked; End, Home, anchor, PageDown identical to control. Gzip -9: lazy +171 B, eager +1 B (chunk hash only).
- Not verified: any device; smoke: candidate 1 pass and 2 fails in 3 runs (`works planes hover`, then a turntable `stage: a flick` cell), control 2 of 2 passes, cause UNVERIFIED (CONTEXT 7); a throwing step; native scrolls read 0 by design. A page wheel is now and then swallowed on control and candidate alike (cause unknown, CONTEXT 7).
- Next: owner's go for G1 / K1; K1 and K2 must feature-detect `window.lenis` (it arrives lazily).
- by: Claude Sonnet 5.5

### 2026-12-04 | P8B-L4-PANEL-SMOOTH | base 2a57457 | PUSHED 0e9f8f0 (seen in git log 2026-12-04; Actions run 65 green, read from the Actions page)
- Files: `src/scroll/lenis.js`, `tests/lenis-checks.mjs` (checks 11, 12, 14, 15), README (harness, Lenis note, switches), CONTEXT (5, 6, 7, 8), `graphify-out/`.
- Change: the project panel glides through a child Lenis (`allowNestedScroll: 'smooth'`; `#panel` removed from `prevent`). Touch guard fed by capture listeners (the L3 copy was stale for the child) plus the zone `.x-turn canvas` (touch only). `Lenis.prototype.updateClassName` silencer replaces `QuietLenis`. Sleep check, `wake` and `endGlide` cover children (found by probes: stale glide on close + reopen, child clock jump).
- Verified (sandbox, software GL, NOT device): harness vs control `2a57457` all rows PASS on the re-run (run 1: one noise FAIL in check 7); panel eased, 0 class mutations, 1 child after 20 cycles, idle equals control; touch cells under `?lenis=touch` match the L3 control except the panel (smooth) and the chips (now scroll). Lazy gzip +86 B, eager 0.
- Not verified: smoke has no passing candidate run (the same `works planes hover` cell failed 3 of 3 on the candidate and 2 of 2 on the control); real devices; `.x-sheet`; key mid-glide in the panel. Behaviour change by design: panel wheel scroll is no longer native (revert or `?lenis=off`).
- Next: owner pushes; the next task flips L3 and L4 to PUSHED after `git log`; L5 only on the owner's go.

### 2026-12-03 | P8B-L3-INPUT-GUARD | base 60bb935 | PUSHED 2a57457 (seen in git log 2026-12-04; Actions run 64 green, read from the Actions page)
- Files: `src/scroll/lenis.js` (+10 -3), `src/main.js` (+4 -1, the gate only), `tests/lenis-checks.mjs` (checks 8 to 10), `README.md` (switches table, Lenis paragraph, Commands), `docs/ai/CONTEXT.md` (header, 3, 5, 6, 7, 8), `LOG.md`; `graphify-out/` regenerated. No package files, `index.html`, `js/*`, `hero-3d.js`, FEEL, `QuietLenis`, ticker or `#panel` entry touched.
- Reconcile: HEAD `60bb935` is DOCS-START-TIDY, PUSHED (found by `git log --grep`; Actions run 63 green, read from the Actions page; its 4 files match its entry). CONTEXT 6 still said HEAD `ce434e2`: fixed here.
- Change: `prevent(node)` also returns true for a touch event that is already `defaultPrevented`; `?lenis=touch` (per load) starts Lenis on touch with `syncTouch` on, Lenis defaults; `?lenis=off` (per load) never imports it. Reduced motion still wins over `?lenis=touch`. Defaults unchanged.
- Deviation from the task text: the live event is taken from Lenis's own `virtualScroll(data)` hook (1.3.29 calls it, then `prevent`, for the same event in one window/bubble/`passive:false` listener call; the hero's `touchmove` handler runs before it) instead of new capture-phase listeners: 0 extra listeners, same event read at the same moment. The capture variant was not built or measured.
- Verified (sandbox, Chromium touch emulation, software GL, relative; NOT device results): build OK; eager gzip -9 127,121 to 127,145 (+24 B), lazy 282,008 to 282,063 (+55 B); `dist/` differs from control only in `main.js` and the Lenis chunk; smoke 66/66 first run; second-clone replay (zip applied to a fresh clone, `git status` showed exactly the 10 files, `dist/` byte-identical): smoke 65/66 (the turntable flick check, a known sandbox-timing check) then 66/66 on the re-run; harness 2 runs: 36/37 (my new chunk detector matched the page URL; fixed) then 37/37. Hold-drag under `?lenis=touch`: 0 px (no-guard scratch variant: 300 px, 2 of 2). Numbers: CONTEXT 7.
- Not verified: any real device, Safari, Firefox; `?lenis=touch` feel; hybrid desktop with touch; the capture-phase variant; harness rows 9 and 10 cannot-fail demonstration (only row 8's gesture was shown to fail). Assumptions: both switches per load; reduced motion beats `?lenis=touch`; `syncTouch` uses Lenis defaults.
- Next: the owner pushes; the next task flips this entry to PUSHED <sha7>. L4 starts only when the owner authorizes it.
- by: Claude Sonnet 5.5
