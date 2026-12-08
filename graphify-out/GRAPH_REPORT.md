# Graph Report - ahmad-3d-portfolio  (2026-12-08)

## Corpus Check
- 27 files · ~0 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 605 nodes · 900 edges · 34 communities (24 shown, 10 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 45 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- lenis-checks.mjs
- script.js
- hero-3d.js + main.js
-  + graph-map.py
- breakdown.js + fixes.js
- package.json + lenis.js
- deploy.yml
- smoke.mjs + 
- polish.js
- build-site.mjs + 
- planes.js
- premium.js
- turntable.js
- extras.js
- hero-3d.js + script.js
- lenis-checks.mjs
- script.js
- script.js + build-site.mjs
- hero-fallback.js
- script.js
- script.js
- script.js
- lenis-checks.mjs
- script.js
- script.js
- lenis-checks.mjs
- lenis-checks.mjs
- works.js

## God Nodes (most connected - your core abstractions)
1. `start()` - 28 edges
2. `run()` - 20 edges
3. `wait()` - 18 edges
4. `wake()` - 13 edges
5. `startPlanes()` - 13 edges
6. `tick()` - 13 edges
7. `serve()` - 13 edges
8. `start()` - 9 edges
9. `route()` - 9 edges
10. `kinScene()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `renderProject()` --indirect_call--> `esc()`  [INFERRED]
  js/script.js → tools/build-site.mjs
- `typeTagline()` --indirect_call--> `step()`  [INFERRED]
  js/script.js → src/hero/hero-3d.js
- `run()` --calls--> `createWorld()`  [EXTRACTED]
  src/hero/hero-3d.js → src/world/world.js

## Import Cycles
- None detected.

## Communities (34 total, 10 thin omitted)

### Community 0 - "lenis-checks.mjs"
Cohesion: 0.03
Nodes (34): cand, ctl, LAGS, mono, PROFILES, rows, TYPES, w (+26 more)

### Community 2 - "hero-3d.js + main.js"
Cohesion: 0.05
Nodes (14): fitName(), watchName(), lenisQ, motionParam, panelEl, ttQ, createWorld(), QUALITY (+6 more)

### Community 3 - " + graph-map.py"
Cohesion: 0.09
Nodes (15): accessor(), main(), pad4(), read_glb(), accessor(), convert(), instances(), local_matrix() (+7 more)

### Community 5 - "package.json + lenis.js"
Cohesion: 0.07
Nodes (23): dependencies, lenis@1.3.29, three@0.186.1, description, devDependencies, playwright-core@1.65.1, vite@8.3.5, engines (+15 more)

### Community 6 - "deploy.yml"
Cohesion: 0.06
Nodes (31): runs-on, steps, concurrency, cancel-in-progress, group, environment, needs, runs-on (+23 more)

### Community 7 - "smoke.mjs + "
Cohesion: 0.07
Nodes (7): DIST, server, TYPES, window.__pre, window.__ttDraws, window.__ttGl, window.__vtN

### Community 9 - "build-site.mjs + "
Cohesion: 0.08
Nodes (14): ACCENT_BG, contrast(), ctx, DIRS, DIST, FILES, html, lum() (+6 more)

### Community 10 - "planes.js"
Cohesion: 0.14
Nodes (17): bezier(), FEEL, ramp(), smooth(), startPlanes(), build(), clearFx(), draw() (+9 more)

### Community 11 - "premium.js"
Cohesion: 0.09
Nodes (4): initIndex(), initPortrait(), initProject(), whenReady()

### Community 12 - "turntable.js"
Cohesion: 0.09
Nodes (5): mountTurntable(), tick(), wake(), parseGLB(), T

### Community 13 - "extras.js"
Cohesion: 0.13
Nodes (9): initAvailability(), initBackToTop(), initCopyLabel(), initCursorIdle(), initFilterTransition(), initNavActive(), initScrollProgress(), initToolbarTips() (+1 more)

### Community 14 - "hero-3d.js + script.js"
Cohesion: 0.21
Nodes (17): typeTagline(), run(), collide(), derivePointer(), frame(), measure(), onScroll(), place() (+9 more)

### Community 15 - "lenis-checks.mjs"
Cohesion: 0.24
Nodes (20): hasLenis(), hasSpeed(), idle(), measure(), measureFix(), measureKeys(), measureOff(), measurePanel() (+12 more)

### Community 16 - "script.js"
Cohesion: 0.21
Nodes (15): closeFromUi(), go(), heroIntro(), initGlobalUi(), initPanel(), initTheme(), parseHash(), route() (+7 more)

### Community 17 - "script.js + build-site.mjs"
Cohesion: 0.18
Nodes (13): bindMagnetRefresh(), closePanel(), disposeHeadings(), initMedia(), initProjectVideos(), initScrollMotion(), mountPanelContent(), openPanel() (+5 more)

### Community 18 - "hero-fallback.js"
Cohesion: 0.35
Nodes (9): ensureFallbackStyle(), fitName(), mountHeroFallback(), mountIntoHero(), observeHero(), queueSizeFallback(), sizeFallback(), sizeGhost() (+1 more)

### Community 19 - "script.js"
Cohesion: 0.24
Nodes (10): frame(), initCards(), initCursor(), initPointer(), initViewport(), apply(), releaseCard(), stepCards() (+2 more)

### Community 20 - "script.js"
Cohesion: 0.22
Nodes (9): bindHeadingMeasure(), buildWidthTable(), enableEngineB(), initHeadings(), layoutLines(), measureHeadings(), splitHeading(), stepEngineB() (+1 more)

### Community 21 - "script.js"
Cohesion: 0.22
Nodes (9): boot(), categories(), render(), renderHome(), renderShellBottom(), renderShellTop(), runIntro(), tile() (+1 more)

### Community 22 - "lenis-checks.mjs"
Cohesion: 0.22
Nodes (9): interp(), kinClock(), kinRest(), kinRipple(), kinRun(), kinScene(), kinSeries(), longestSlug() (+1 more)

### Community 23 - "script.js"
Cohesion: 0.40
Nodes (6): anyWave(), springStep(), stepEngineA(), stepHeadings(), waveEnter(), waveStep()

### Community 24 - "script.js"
Cohesion: 0.50
Nodes (4): hudReport(), hudSweepStep(), initHudTriggers(), openHud()

### Community 25 - "lenis-checks.mjs"
Cohesion: 0.50
Nodes (4): closePanel(), kinHover(), kinSynth(), measureKinetic()

### Community 26 - "lenis-checks.mjs"
Cohesion: 0.67
Nodes (3): f1(), NEED(), row()

## Knowledge Gaps
- **31 isolated node(s):** `window.__BUILD__`, `window.__HERO3D_GLB__`, `window.__cls`, `window.__cm`, `window.__d` (+26 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 355 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `window.__WORKS__` connect `works.js` to `lenis-checks.mjs`, `script.js`, `hero-3d.js + main.js`, `smoke.mjs + `, `build-site.mjs + `?**
  _High betweenness centrality (0.285) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `start()` (e.g. with `boot()` and `stepCards()`) actually correct?**
  _`start()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **What connects `window.__BUILD__`, `window.__HERO3D_GLB__`, `window.__cls` to the rest of the system?**
  _31 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `lenis-checks.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.03225806451612903 - nodes in this community are weakly interconnected._
- **Why does `window.__turntable` connect `hero-3d.js + main.js` to `script.js`, `turntable.js`, `smoke.mjs + `?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `run()` (e.g. with `frame()` and `onScroll()`) actually correct?**
  _`run()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `script.js` be split into smaller, more focused modules?**
  _Cohesion score 0.045454545454545456 - nodes in this community are weakly interconnected._