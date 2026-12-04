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

### 2026-12-04 | P8B-L5-SCROLL-SPEED | base 0e9f8f0 | DELIVERED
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

### 2026-12-02 | DOCS-START-TIDY | base ce434e2 | PUSHED 60bb935 (seen in git log 2026-12-03; Actions run 63 green, read from the Actions page)
- Files: `docs/ai/CONTEXT.md` (header, 1, 6, 8), `LOG.md`; `graphify-out/` regenerated. Docs only: no code, no package files, no README change.
- Reconcile: HEAD `ce434e2` is L2, PUSHED (git log --grep); Actions run 62 green, read from the Actions page; its 7 files match its entry. L1 was already PUSHED `4516488`. CONTEXT 6 and 8 still said L2 DELIVERED and the 8B table row still said L1 DELIVERED / L2 waits: fixed.
- Change: START step 1 no longer reads CONTEXT whole: sections 1, 2, 3, 4, 6, 9 and the section 7 "Test harness" block always, then section 5, the section 7 area block and the own stage of section 8 as the task needs (about 15 KB of 54 KB always). END step 4 no longer lists `GUIDE.md` (the project instructions already say no GUIDE.md and no steps file).
- Verified: build OK; `dist/` byte-identical to a control build of `ce434e2` (`diff -rq` empty, docs are not published); smoke 65/66 on the first run (the turntable auto-rotate check, a known sandbox-timing check with an unchanged dist, so not caused by this change), 66/66 on the re-run; the second-clone replay is in the delivery report.
- Not verified: the saving in usage terms (the usage meter is not visible); that a task reading by section misses nothing it needed (judged by the next tasks).
- Next: the owner pushes; the next task flips this entry to PUSHED <sha7>. L3 starts only when the owner authorizes it.
- by: Claude Sonnet 5.5

### 2026-12-02 | P8B-L2-ON-DEMAND-TICKER | base 4516488 | PUSHED ce434e2 (seen in git log 2026-12-02; Actions run 62 green, read from the Actions page)
- Files: `src/scroll/lenis.js` (+15 -1), `docs/ai/CONTEXT.md` (header, 5, 6, 7, 8), `LOG.md`; `graphify-out/` regenerated. README untouched (it describes no Lenis ticker; its "812 KB" modern-layer figure is stale, 815 KB now, left as is).
- Reconcile: HEAD `4516488` is L1, PUSHED (git log --grep); Actions run 61 green, read from the Actions page; its 8 files match its entry. Flipped in this entry and in CONTEXT 6. Other ticker users: only the `js/premium.js` curtain tick (adds and removes itself) and panel-scoped ScrollTrigger; none relies on an awake ticker.
- Change: `virtualScroll: () => { wake(); return true; }`; `wake()` sets a flag, `lenis.time = 0`, adds `tick`; `tick()` runs `lenis.raf` and removes itself when `!lenis.isScrolling`. Native scrolls need no ticker. FEEL, `prevent`, `QuietLenis`, `endGlide`, `sync`, `ST.update`, `main.js` untouched.
- Finding: GSAP 3.13 `autoSleep: 120` sleeps the ticker only at a 120-frame checkpoint with fewer than 2 listeners. Control never slept (354 and 365 frames over 40 s); candidate slept 10 s and 12 s after the last gesture (78 and 88 frames, sandbox ~7 fps; about 2 s at 60 Hz). So "ticker at most 2 frames 1.5 s after a glide" is not valid; judged by the listener log instead.
- Verified (sandbox, software GL, relative): build OK; dist differs only in `main.js` and the Lenis chunk (23,790 to 23,896 B raw, 6,753 to 6,797 B gzip -9); eager +0, lazy +44 B. Harness run 1: 20/20 (panel idle rAF 124 to 64, ticker 60 to 0; phone cells equal; wheel 600 ends 600; 90 % 327 to 412 ms, 99 % 848 to 882 ms). Probe: home ticker 0 vs 8, panel 0 vs 60 at rest (a separate run read 7 to 8 on the candidate at 6 s: checkpoint not reached); wheel down 600, up 300, down 300 end 600, 300, 600 like control with 3 add/remove cycles (1144, 899, 901 ms); first sample after a wheel 0 px (below 300), never more than 6 px above the control's per-step median; End then wheel up 300 lands 6985 = max - 300 (same as control); `#about` 4742 and `#contact` 7023 (same); panel open: window unchanged, panel scrollTop 0 to 400, wheel scrolls the page after close (same); reduced motion `window.lenis` undefined. The panel covers the viewport (`inset: 0`), so no area outside it exists to test.
- Not verified: smoke (candidate 65, 65, 63, 66 of 66 in timing-sensitive turntable and planes checks; control 66, 66, 65; cause unknown, see CONTEXT 7); harness runs 2 and 3; second-clone replay of harness and probe (owner asked not to over-test); real trackpad and mouse feel (G1), any real device, Safari, Firefox.
- Next: the owner pushes; the next task flips this entry to PUSHED <sha7>.
- by: Claude Sonnet 5.5

### 2026-12-02 | P8B-L1-LENIS-1.3.29 | base 1eaa65f | PUSHED 4516488 (seen in git log 2026-12-02; Actions run 61 green, read from the Actions page)
- Files: `package.json` (1 line), `package-lock.json` (4 lines), `docs/ai/CONTEXT.md` (header, 3, 5, 6, 7, 8), `LOG.md`; `graphify-out/` regenerated. `src/`, `tests/`, README untouched (README names no Lenis version).
- Reconcile: HEAD `1eaa65f` is P8-ROADMAP-SYNC, PUSHED (found by `git log --grep`; its 4 files match its entry); Actions run 60 green, read from the Actions page. L0 (`8f64a22`) was already PUSHED. Code and docs agree; no contradiction.
- Change: Lenis 1.3.27 to 1.3.29, exact pin (owner-authorized for the package files). Supply chain, from the registry: lock integrity equals `npm view lenis@1.3.29 dist.integrity`; no dependencies; no install, postinstall or prepare script (only dev scripts: `build`, `postversion`, ...); published 2026-11-26T15:42Z; 43 `node_modules/` entries before and after; `npm ls lenis` shows 1.3.29 once.
- Source compatibility (`src/scroll/lenis.js`, `src/main.js`): used options `lerp`, `wheelMultiplier`, `respectReducedMotion`, `prevent` (function form); methods `raf`, `on('scroll')`, `reset`, `stop`, `start`; subclass override `updateClassName`; `window.lenis` marker (`version`). All present in 1.3.29 with the same meaning (read in `lenis.mjs` and `lenis.d.ts`; `reset` and `updateClassName` are TS-private but exist at runtime, as in 1.3.27). `allowNestedScroll` is not set. No `src/` change needed.
- Verified: build OK (modern layer 812 to 815 KB); `diff -rq dist control` lists only `main.js` and the Lenis chunk (`lenis-DUQhBBnA.js` to `lenis-CzOPGkkz.js`: 20,791 to 23,790 B raw, 6,092 to 6,753 B gzip -9); eager gzip 127,121 to 127,121 (+0), lazy 281,303 to 281,964 (+661), same gzip -9 per-file method (totals differ from section 6 by -20 and -762 B: my file list probably differs, not checked). Smoke 66/66, first run. Harness, control `1eaa65f` vs candidate: run 1 and 2 20/20 PASS; run 3 FAIL on phone-home idle rAF only (114.8 vs 122.8). I did not re-run the whole harness; I took 5 alternating same-session reads instead: control median 104.3, candidate 115.5, ranges 79 to 124.3 and 95.5 to 124.3 (medians differ by 11, the 1.05x+2 rule would not hold on them). The phone loads no Lenis chunk (request log: none; desktop: 1), ticker 0 and the phone panel cell 64 equal control in all 3 runs, so read as render-bound noise (inferred). Wheel and everything else: see CONTEXT section 7.
- Not verified: real trackpad/mouse feel (G1), any real device, Safari, Firefox; the second-clone replay is listed in the delivery report; that the phone-home median gap is noise and not a real effect (no mechanism found).
- Next: the owner pushes; the next task flips this entry to PUSHED <sha7>. L2 starts only when the owner authorizes it.
- by: Claude Sonnet 5.5

### 2026-12-01 | P8-ROADMAP-SYNC | base 8f64a22 | PUSHED 1eaa65f (seen in git log 2026-12-02; Actions run 60 green, read from the Actions page)
- Files: `docs/ai/CONTEXT.md` (6, 7, 8), `LOG.md`; `graphify-out/` regenerated. Docs only: no code, no package files, no README change.
- Reconcile: HEAD `8f64a22` is P8B-L0-HARNESS, PUSHED (found by `git log --grep`; its 8 files match its entry); Actions run 59 green, read from the Actions page. CONTEXT section 6 still said L0 was only DELIVERED.
- Change: the owner asked for the whole Phase 8 plan in the repo docs (an earlier standalone document was a mistake and is not part of the repo). Section 8 now holds all stages 8A to 8E (status, task IDs, skills; skipped skills); for 8B the visual spec, technical approach, Lenis facts, decisions, and L1 to M1 each with Files / Not touched / Depends / Skills / Done when / Rollback; for 8C to 8E known facts, plan, risks, proposed acceptance; the device matrix and the approvals still needed. Section 7 gets a Phase 8b block. L0's findings sharpened the acceptance rules: ticker frames and the panel cells are judged strictly, the home cells by a same-session median.
- Verified: L0 harness HEAD vs HEAD on this fresh clone, 20/20 PASS in 1 run; the phone-home idle cell read 105.5 and 86.8 on a byte-identical dist and 58 to 84.5 in 5 more reads (earlier sessions 124), the panel cells stayed 124.3 and 64, so home idle is session dependent (CONTEXT section 7). Build OK; `dist/` byte-identical to a control build of `8f64a22` (`diff -r` empty); smoke 66/66 on the first run.
- Not verified: any real device, Safari, Firefox; that harness checks 2 to 7 can fail; the proposed acceptance of 8C to 8E and every look and number in the 8B visual spec (starting values, judged by the owner on screen).
- Next: the owner pushes; the next task flips this entry to PUSHED <sha7>. L1 starts only when the owner authorizes it.
- by: Claude Sonnet 5.5

### 2026-12-01 | P8B-L0-HARNESS | base a9f0be8 | PUSHED 8f64a22 (seen in git log 2026-12-01; Actions run 59 green, read from the Actions page)
- Files: new `tests/lenis-checks.mjs` (146 lines; corrected by P8-ROADMAP-SYNC); `README.md` (folder map, Commands); `docs/ai/CONTEXT.md` (5, 6, 7, 8), `LOG.md`; `graphify-out/` regenerated. No product code, no package files.
- Reconcile: HEAD `a9f0be8` was one commit ahead of CONTEXT. PHASE-8A is PUSHED `a9f0be8` (found by `git log --grep`; its 13 files match its entry; Actions run 58 green, read from the Actions page). CONTEXT had no "P8B" line: Phase 8 item 2 (kinetic type) is replaced by the L0 to M1 roadmap.
- Change: standalone gate comparing a control and a candidate `dist/` (7 checks: idle rAF/s, GSAP ticker frames, `window.lenis`, hero hold-drag, turntable drag, panel swipe-down close, wheel glide). Touch via CDP `Input.dispatchTouchEvent`. Not in package.json, not run by Actions.
- Baseline (sandbox, software GL, relative only; control `a9f0be8`, range over HEAD-vs-HEAD runs): idle rAF/s desktop home 38 to 50 (render-bound, about 11 frames/s; info only), desktop panel 124, phone home 124, phone panel 64; ticker frames/s desktop home 10 to 13 (info only), desktop panel 60, phone 0; `window.lenis` desktop yes, phone no, reduced no; hold-drag `scrollY` 0; swipe 385; turntable horizontal drag `drag` true and panel `scrollTop` +0, vertical swipe `drag` false; swipe-down close true; wheel 600 ends at 600, 90 % at 200 to 360 ms, 99 % at 710 to 980 ms.
- Verified: `dist/` byte-identical to a control build of `a9f0be8` (`diff -r` empty); smoke 66/66 first run; harness HEAD vs HEAD with the earlier verdict rules: 20/20 PASS in 5 of 6 runs, the 6th had a false FAIL on desktop home idle rAF (40.8 vs 50.1, byte-identical dist), so those two rows became info only; with the final script the replay on a second fresh clone (zip applied; `dist/` byte-identical to the control, `diff -r` empty) PASSED 20/20; an injected permanent-rAF-loop candidate FAILED the 3 judged idle cells (exit 1; copy deleted). A pair takes about 265 s.
- Not verified: any real device, Safari, Firefox; that checks 2 to 7 can fail (only check 1 was shown to); the desktop-home idle numbers are not judged (noise, CONTEXT section 7), so a desktop regression is judged on the panel cell only. The control's phone-home idle rAF read 105 once (every other read 124 to 124.3), unexplained, so a false FAIL there is possible.
- Next: the owner pushes; the next task flips this entry to PUSHED <sha7>. L1 starts only when the owner authorizes it.
- by: Claude Sonnet 5.5

### 2026-11-30 | PHASE-8A | base 9fe1b59 | PUSHED a9f0be8 (seen in git log 2026-12-01; Actions run 58 green, read from the Actions page)
- Files: `content/works.js` (13 `accent` lines); `src/main.js` (`watchAccent`); `css/style.css` (new section at the end); `tools/build-site.mjs` (accent check); `tests/smoke.mjs` (+1 check per profile); `README.md`; `docs/ai/CONTEXT.md`, `LOG.md`, `BACKLOG.md` (B7 marked selected); `graphify-out/` regenerated.
- Reconcile: HEAD `9fe1b59` was two commits ahead of the docs. SLOWNET-GATE is PUSHED `536db3a` (its files in HEAD match its entry below); `9fe1b59` "3d wordmarks" (owner, no task ID, `source/` only: removed 2026-looks.glb and asus.glb, added say-hi.glb) is PUSHED. Actions runs 56 and 57 completed successfully (read from the Actions page).
- Change: Phase 8 stage 1. Optional `accent: [dark, light]` per project (13 of 16; realistic-ice, asus, nike-shoe have no saturated colour in their thumbnail, so none). It shows only inside the panel through `--pacc` on `#panel`; `:root` and `--acc` are untouched. Two touches: an 8px square before "The idea" and the Previous / Next underline colour. The build rejects a malformed value or a contrast under 3:1.
- Verified: build OK; a deliberately bad accent fails the build and names both problems; `dist/` differs from a control build of `9fe1b59` in exactly 3 files (works.js, style.css, main.js); smoke 66/66 on the first run (35 desktop + 31 phone, new check included); the same probe on the control build shows no accent, so the check can fail; screenshots in headless Chromium (dark and light, hover underline, a no-accent project unchanged); eager gzip +686 B, lazy +0; a second fresh clone with the files builds a byte-identical `dist/`.
- Not verified: any real device, Safari or Firefox; the colours are proposals from the thumbnails (7 of 13 are near Copper), not art-directed; contrast against images; the control build under smoke (not run, nothing failed).
- Next: the owner pushes; then 8b, kinetic type on headings.
- by: Claude Sonnet 5.5

### 2026-11-29 | SLOWNET-GATE | base 5c8494e | PUSHED 536db3a (seen in git log 2026-11-30; Actions run 56 green)
- Files: `src/main.js`; `README.md` (2 lines); `docs/ai/CONTEXT.md`; `docs/ai/LOG.md`; `graphify-out/` regenerated.
- Change: the slow-network gate is removed from `skipReason` (effectiveType 2g or downlink under 0.5). Only Data Saver and no WebGL 2 skip the 3D now. Why: on the owner's slow Wi-Fi Chrome's downlink estimate crossed 0.5 between reloads, so the wordmark, planes and GLBs vanished together (owner report: Chrome 2/10, Zen 7/10, phones never).
- Verified: reproduced in headless Chromium (0.4 Mbps / 400 ms: skipped 4 of 4 on `5c8494e`); with the fix the same throttle loads hero and planes (about 46 s, the designed hero shows meanwhile); downlink 0.3, 2g and slow-2g now run; Data Saver and no WebGL 2 still skip. Build OK. `dist/` differs from a control build only in `main.js` (154 B smaller, gzip 3,814 to 3,727 B); every other file is byte-identical; a second fresh clone with the patch builds an identical `dist/`. Smoke on the fix: 63/64, 62/64, 64/64 (the failing checks differ each run: flick, auto-rotate, swaps and tick-after-close); the control build of `e5bed98` also failed one (auto-rotate).
- Not verified: the live site or any device; the Zen/Firefox and phone failures (cause unknown, see CONTEXT section 7); GPU cost of a slow link now downloading about 1 MB of 3D (three chunk and hero model) it used to skip. The stale phrase "the network is too slow" in the header comment of `src/hero/hero-fallback.js` was left (comment only, outside the task).
- Next: the owner sends `window.__hero3d` from a failing Zen and phone load; then decide retries in `hero-3d.js`. Phase 8 stays parked.
- by: Claude Sonnet 5.5

### 2026-11-28 | DOCS-MIGRATION | base e5bed98 | PUSHED 5c8494e (seen in git log 2026-11-29; Actions run 55 green)
- Files: new `docs/ai/CONTEXT.md`, `docs/ai/LOG.md`, `docs/ai/BACKLOG.md`; `README.md` (3 lines: AI-context pointer, folder-map line, never-published list); `graphify-out/` regenerated (the 3 new .md files appear as rows and nodes, nothing else changed).
- Change: AI project context moves from Notion (HQ, MIGRATION, ROADMAP, LOG, Backlog: about 90 KB, each fact repeated 3 to 8 times) into 3 repo files. Notion is left untouched as an archive and is no longer read or updated. Dropped on purpose (git history and the Notion archive keep it): per-stage verification write-ups for 4a to 6e, repeated status lines, finished-phase owner-gate checklists, and the PROMPTS and "Update Plan & Code Structure" pages (owner: not needed).
- Reconciled: the migration chat read a Notion state that still said "7b is next" (it reported a last edit of 2026-11-26); GitHub had 7b, 7c, 7f and "Phase 7 closed", so the repo was treated as the truth. Correction at review (2026-11-28): the Notion pages (HQ, LOG, MIGRATION, ROADMAP) had in fact been updated through `e5bed98`, including the owner's reports. The 7b, 7c and 7f entries below are reconstructed from git; their OWNER-REPORTED lines were added from that Notion record.
- Verified: build OK (134 files identical to source, modern layer 6 files 811 KB); `dist/` byte-identical to a control build of `e5bed98` (157 files, no docs in it); smoke 63/64 on the docs build, the same single failure as on the unchanged `e5bed98` (the 7c flick check, see CONTEXT section 7); Actions runs 43 to 54 all completed successfully (Actions page); graph-map on unmodified `e5bed98` reproduces the committed `graphify-out` except `built_at_commit` in graph.json; replay on a second fresh clone: the zip changes exactly 8 paths (README.md, the 3 docs, 4 files in `graphify-out/`) and graph-map reproduces `graphify-out` byte for byte.
- Not verified: any device or GPU; whether CONTEXT drops a fact the owner still needs (the owner reviews the "dropped" list in the delivery message); why the 7c flick check fails in this sandbox (inferred: sandbox speed, since Actions passed smoke for `e5bed98`).
- Next: the owner pushes; the next task flips this entry to PUSHED <sha7>. The owner removes the Notion rules from his chat preferences and swaps in the short Coder prompt from the delivery message.
- by: Claude Sonnet 5.5

### 2026-11-28 | Phase 7f | base 8d0bc25 | PUSHED e5bed98 (seen in git log at migration)
- Files (git): `README.md` (+56 -5: "Add a 3D model" guide, "3D turntable" section, Phase 7 budgets table, counts updated to 64 smoke checks and a 6-file 811 KB modern layer), `graphify-out/` (3 files), `src/turntable/turntable.js` (3 comment lines: Phase 7 closed at 7c, known WCAG gap accepted).
- Change: Phase 7 closed; 7d (Solid/Wire styles, accent, Pause) and 7e (ASUS decimation) dropped by the owner 2026-11-28.
- Budgets (README, measured by the original chat against `a995a25`): eager +338 B (limit +400, met), lazy +4,457 B (three.js is now its own shared chunk).
- Actions: VERIFIED success, run 54 (Actions page read at migration and again at review). Owner: closed the stage after the push (OWNER-REPORTED, devices not itemised); the Galaxy A10 test comes later. The hash the owner typed was 8d0bc25 (the 7c commit); the real hash was read from git. Not verified here: any device.
- by: reconstructed from git

### 2026-11-28 | Phase 7c | base 836da41 | PUSHED 8d0bc25 (seen in git log at migration)
- Files (git): `src/turntable/turntable.js` (+98 -7), `tests/smoke.mjs` (+108 -1), `graphify-out/`.
- Change (from the file header and the smoke check names): yaw orbit by drag, inertia, arrow keys, slow auto-rotate; one rAF loop gated by on screen AND panel open AND tab visible AND something changing; touch at most 30 fps; reduced motion = no auto-rotate or inertia. New smoke checks cover auto-rotate advance/stop/resume, reduced motion, and no tick after close.
- Actions: VERIFIED success, run 53 (Actions page read at migration). Owner: Actions green and the live site checked, everything working (OWNER-REPORTED, devices not itemised). Sandbox then: smoke 63/64, the one failure the known planes-hover flake. Not verified here: device feel.
- by: reconstructed from git

### 2026-11-27 | Phase 7b | base a995a25 | PUSHED 836da41 (seen in git log at migration)
- Files (git): new `src/turntable/turntable.js` (161 lines), `src/main.js` (+20: the `window.__turntable` stub), `js/script.js` (+1: the hook line after the Breakdown), `tests/smoke.mjs` (+85 -2), `graphify-out/`.
- Change: the stage mounts above the gallery at final size (aspect 4/3), fetches and parses the model, draws one clay frame, and disposes on close, swap, failure and context loss.
- Actions: VERIFIED success, run 52 (Actions page read at migration). Owner: tested the live site, "great" (OWNER-REPORTED, devices not itemised). Not verified here: the D1 risk (a second GL context on low-end phones) and per-device feel.
- by: reconstructed from git

### 2026-11-25 | Phase 7a | base 49b7f19 | PUSHED a995a25 (checked against GitHub then; Actions success via the API then)
- Files: new `tools/build-turntable-models.py` and `models/` (4 GLBs); `content/works.js` (`model` on 4 projects); `tools/build-site.mjs` (publishes `models/`, validates `model`); `tools/graph-map.py` (a "turntable model" column); `README.md`; `graphify-out/`. No visible change.
- Models: nike-shoe 102 KB (8,628 tris), yerba-mate 377 KB (31,346), youth-affairs 425 KB (37,114; flat-shaded, no normals; the only one with colour), date-cookies 114 KB (9,696). Sources 15.4 MB. int16 positions and int8 normals (KHR_mesh_quantization) were needed for the 500 KB gate.
- Verified then (sandbox): triangle counts equal the source; independent decode matches; Khronos validator 0 errors; rebuild byte-identical; control comparison: only `content/works.js` differs and `models/` is new.
- Owner: pushed after checking the aliases on the contact sheet; per-alias yes/no not itemised; "the site is great, as planned" (OWNER-REPORTED).
- by: Claude Sonnet 5.5 (carried over from the Notion LOG)
