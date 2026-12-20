# Graph Report - ahmad-3d-portfolio  (2026-12-20)

## Corpus Check
- 29 files · ~0 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 673 nodes · 1030 edges · 35 communities (25 shown, 10 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 48 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- lenis-checks.mjs
-  + graph-map.py
- hero-3d.js + main.js
- script.js
- breakdown.js + fixes.js
- package.json + lenis.js
- smoke.mjs + 
- deploy.yml
- stack.js
- polish.js
- build-site.mjs + 
- planes.js
- lenis-checks.mjs
- premium.js
- turntable.js
- extras.js
- script.js
- hero-3d.js
- script.js + build-site.mjs
- hero-fallback.js
- script.js
- script.js
- script.js
- lenis-checks.mjs
- script.js
- lenis-checks.mjs
- script.js
- lenis-checks.mjs
- works.js

## God Nodes (most connected - your core abstractions)
1. `start()` - 29 edges
2. `run()` - 21 edges
3. `wait()` - 21 edges
4. `startStack()` - 15 edges
5. `tick()` - 15 edges
6. `serve()` - 14 edges
7. `wake()` - 13 edges
8. `startPlanes()` - 13 edges
9. `tick()` - 13 edges
10. `kinScene()` - 10 edges

## Surprising Connections (you probably didn't know these)
- `typeTagline()` --indirect_call--> `step()`  [INFERRED]
  js/script.js → src/hero/hero-3d.js
- `renderProject()` --indirect_call--> `esc()`  [INFERRED]
  js/script.js → tools/build-site.mjs
- `run()` --calls--> `createWorld()`  [EXTRACTED]
  src/hero/hero-3d.js → src/world/world.js

## Import Cycles
- None detected.

## Communities (35 total, 10 thin omitted)

### Community 0 - "lenis-checks.mjs"
Cohesion: 0.03
Nodes (35): cand, ctl, K2ONLY, LAGS, mono, PROFILES, rows, TYPES (+27 more)

### Community 1 - " + graph-map.py"
Cohesion: 0.09
Nodes (20): accessor(), main(), pad4(), read_glb(), accessor(), main(), orient(), pad4() (+12 more)

### Community 2 - "hero-3d.js + main.js"
Cohesion: 0.05
Nodes (15): fitName(), teardown(), watchName(), lenisQ, motionParam, panelEl, ttQ, createWorld() (+7 more)

### Community 5 - "package.json + lenis.js"
Cohesion: 0.07
Nodes (23): dependencies, lenis@1.3.29, three@0.186.1, description, devDependencies, playwright-core@1.65.1, vite@8.3.5, engines (+15 more)

### Community 6 - "smoke.mjs + "
Cohesion: 0.06
Nodes (8): DIST, server, TYPES, window.__pre, window.__rvMax, window.__ttDraws, window.__ttGl, window.__vtN

### Community 7 - "deploy.yml"
Cohesion: 0.06
Nodes (31): runs-on, steps, concurrency, cancel-in-progress, group, environment, needs, runs-on (+23 more)

### Community 8 - "stack.js"
Cohesion: 0.12
Nodes (21): clamp(), ease(), fs(), mod(), ramp(), sm(), startStack(), build() (+13 more)

### Community 10 - "build-site.mjs + "
Cohesion: 0.08
Nodes (14): ACCENT_BG, contrast(), ctx, DIRS, DIST, FILES, html, lum() (+6 more)

### Community 11 - "planes.js"
Cohesion: 0.14
Nodes (17): bezier(), FEEL, ramp(), smooth(), startPlanes(), build(), clearFx(), draw() (+9 more)

### Community 12 - "lenis-checks.mjs"
Cohesion: 0.19
Nodes (25): closePanel(), hasLenis(), hasSpeed(), idle(), k2Cycles(), kinHover(), kinSynth(), measure() (+17 more)

### Community 13 - "premium.js"
Cohesion: 0.09
Nodes (4): initIndex(), initPortrait(), initProject(), whenReady()

### Community 14 - "turntable.js"
Cohesion: 0.09
Nodes (5): mountTurntable(), tick(), wake(), parseGLB(), T

### Community 15 - "extras.js"
Cohesion: 0.13
Nodes (9): initAvailability(), initBackToTop(), initCopyLabel(), initCursorIdle(), initFilterTransition(), initNavActive(), initScrollProgress(), initToolbarTips() (+1 more)

### Community 16 - "script.js"
Cohesion: 0.15
Nodes (20): frame(), hudReport(), hudSweepStep(), initCards(), initCursor(), initGlobalUi(), initHudTriggers(), initPointer() (+12 more)

### Community 17 - "hero-3d.js"
Cohesion: 0.20
Nodes (17): run(), collide(), derivePointer(), frame(), measure(), onScroll(), place(), readTheme() (+9 more)

### Community 18 - "script.js + build-site.mjs"
Cohesion: 0.21
Nodes (13): closeFromUi(), closePanel(), disposeHeadings(), go(), initPanel(), openPanel(), parseHash(), renderProject() (+5 more)

### Community 19 - "hero-fallback.js"
Cohesion: 0.35
Nodes (9): ensureFallbackStyle(), fitName(), mountHeroFallback(), mountIntoHero(), observeHero(), queueSizeFallback(), sizeFallback(), sizeGhost() (+1 more)

### Community 20 - "script.js"
Cohesion: 0.24
Nodes (11): anyWave(), restCenter(), springStep(), stepEngineA(), stepHeadings(), stepStretchOnly(), stretchStep(), unBlock() (+3 more)

### Community 21 - "script.js"
Cohesion: 0.20
Nodes (10): bindHeadingMeasure(), buildWidthTable(), enableEngineB(), initHeadings(), layoutLines(), measureHeadings(), measureStretch(), splitHeading() (+2 more)

### Community 22 - "script.js"
Cohesion: 0.22
Nodes (9): boot(), categories(), render(), renderHome(), renderShellBottom(), renderShellTop(), runIntro(), tile() (+1 more)

### Community 23 - "lenis-checks.mjs"
Cohesion: 0.22
Nodes (9): interp(), kinClock(), kinRest(), kinRipple(), kinRun(), kinScene(), kinSeries(), longestSlug() (+1 more)

### Community 24 - "script.js"
Cohesion: 0.33
Nodes (6): bindMagnetRefresh(), initMedia(), initProjectVideos(), initScrollMotion(), mountPanelContent(), refreshMagnets()

### Community 25 - "lenis-checks.mjs"
Cohesion: 0.50
Nodes (5): f1(), NEED(), pngDiff(), row(), rowsK2()

### Community 26 - "script.js"
Cohesion: 0.67
Nodes (4): heroIntro(), showTagline(), snapHero(), typeTagline()

### Community 27 - "lenis-checks.mjs"
Cohesion: 0.67
Nodes (3): k2Idle(), measureK2(), touchStretchReal()

## Knowledge Gaps
- **33 isolated node(s):** `window.__BUILD__`, `window.__HERO3D_GLB__`, `window.__cls`, `window.__cm`, `window.__d` (+28 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 382 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `window.__WORKS__` connect `works.js` to `lenis-checks.mjs`, `hero-3d.js + main.js`, `script.js`, `smoke.mjs + `, `build-site.mjs + `?**
  _High betweenness centrality (0.273) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `start()` (e.g. with `boot()` and `stepCards()`) actually correct?**
  _`start()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **What connects `window.__BUILD__`, `window.__HERO3D_GLB__`, `window.__cls` to the rest of the system?**
  _33 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `lenis-checks.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.029411764705882353 - nodes in this community are weakly interconnected._
- **Why does `window.__turntable` connect `hero-3d.js + main.js` to `script.js`, `smoke.mjs + `, `turntable.js`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `run()` (e.g. with `frame()` and `onScroll()`) actually correct?**
  _`run()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should ` + graph-map.py` be split into smaller, more focused modules?**
  _Cohesion score 0.08599290780141844 - nodes in this community are weakly interconnected._