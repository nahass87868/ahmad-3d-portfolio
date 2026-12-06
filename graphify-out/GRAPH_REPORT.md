# Graph Report - ahmad-3d-portfolio  (2026-12-06)

## Corpus Check
- 27 files · ~0 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 569 nodes · 834 edges · 30 communities (20 shown, 10 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 45 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- lenis-checks.mjs
- script.js
-  + graph-map.py
- hero-3d.js + main.js
- breakdown.js + fixes.js
- package.json + lenis.js
- deploy.yml
- smoke.mjs + 
- polish.js
- build-site.mjs + 
- planes.js
- premium.js
- turntable.js + main.js
- extras.js
- hero-3d.js + script.js
- script.js
- script.js + build-site.mjs
- hero-fallback.js
- script.js
- script.js
- script.js
- script.js
- script.js
- works.js

## God Nodes (most connected - your core abstractions)
1. `start()` - 28 edges
2. `run()` - 20 edges
3. `wake()` - 13 edges
4. `startPlanes()` - 13 edges
5. `tick()` - 13 edges
6. `wait()` - 13 edges
7. `serve()` - 10 edges
8. `start()` - 9 edges
9. `route()` - 9 edges
10. `tick()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `renderProject()` --indirect_call--> `esc()`  [INFERRED]
  js/script.js → tools/build-site.mjs
- `typeTagline()` --indirect_call--> `step()`  [INFERRED]
  js/script.js → src/hero/hero-3d.js
- `run()` --calls--> `createWorld()`  [EXTRACTED]
  src/hero/hero-3d.js → src/world/world.js

## Import Cycles
- None detected.

## Communities (30 total, 10 thin omitted)

### Community 0 - "lenis-checks.mjs"
Cohesion: 0.05
Nodes (48): cand, closePanel(), ctl, f1(), hasLenis(), hasSpeed(), idle(), LAGS (+40 more)

### Community 2 - " + graph-map.py"
Cohesion: 0.09
Nodes (15): accessor(), main(), pad4(), read_glb(), accessor(), convert(), instances(), local_matrix() (+7 more)

### Community 3 - "hero-3d.js + main.js"
Cohesion: 0.06
Nodes (13): fitName(), watchName(), lenisQ, motionParam, panelEl, ttQ, createWorld(), QUALITY (+5 more)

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

### Community 12 - "turntable.js + main.js"
Cohesion: 0.09
Nodes (6): mountTurntable(), tick(), wake(), parseGLB(), T, window.__turntable

### Community 13 - "extras.js"
Cohesion: 0.13
Nodes (9): initAvailability(), initBackToTop(), initCopyLabel(), initCursorIdle(), initFilterTransition(), initNavActive(), initScrollProgress(), initToolbarTips() (+1 more)

### Community 14 - "hero-3d.js + script.js"
Cohesion: 0.21
Nodes (17): typeTagline(), run(), collide(), derivePointer(), frame(), measure(), onScroll(), place() (+9 more)

### Community 15 - "script.js"
Cohesion: 0.19
Nodes (15): bindMagnetRefresh(), heroIntro(), initGlobalUi(), initMedia(), initProjectVideos(), initScrollMotion(), initTheme(), mountPanelContent() (+7 more)

### Community 16 - "script.js + build-site.mjs"
Cohesion: 0.21
Nodes (13): closeFromUi(), closePanel(), disposeHeadings(), go(), initPanel(), openPanel(), parseHash(), renderProject() (+5 more)

### Community 17 - "hero-fallback.js"
Cohesion: 0.35
Nodes (9): ensureFallbackStyle(), fitName(), mountHeroFallback(), mountIntoHero(), observeHero(), queueSizeFallback(), sizeFallback(), sizeGhost() (+1 more)

### Community 18 - "script.js"
Cohesion: 0.22
Nodes (10): bindHeadingMeasure(), buildWidthTable(), enableEngineB(), frame(), initCursor(), initHeadings(), initPointer(), measureHeadings() (+2 more)

### Community 19 - "script.js"
Cohesion: 0.22
Nodes (9): boot(), categories(), render(), renderHome(), renderShellBottom(), renderShellTop(), runIntro(), tile() (+1 more)

### Community 20 - "script.js"
Cohesion: 0.40
Nodes (6): initCards(), initViewport(), apply(), releaseCard(), stepCards(), viewportOff()

### Community 21 - "script.js"
Cohesion: 0.40
Nodes (5): layoutLines(), stepEngineA(), stepEngineB(), stepHeadings(), widthAt()

### Community 22 - "script.js"
Cohesion: 0.50
Nodes (4): hudReport(), hudSweepStep(), initHudTriggers(), openHud()

## Knowledge Gaps
- **24 isolated node(s):** `window.__BUILD__`, `window.__HERO3D_GLB__`, `window.__cm`, `window.__d`, `window.__d0` (+19 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 336 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `window.__WORKS__` connect `works.js` to `script.js`, `hero-3d.js + main.js`, `build-site.mjs + `, `smoke.mjs + `?**
  _High betweenness centrality (0.161) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `start()` (e.g. with `boot()` and `stepCards()`) actually correct?**
  _`start()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **What connects `window.__BUILD__`, `window.__HERO3D_GLB__`, `window.__cm` to the rest of the system?**
  _24 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `lenis-checks.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.052214452214452214 - nodes in this community are weakly interconnected._
- **Why does `window.__turntable` connect `turntable.js + main.js` to `script.js`, `hero-3d.js + main.js`, `smoke.mjs + `?**
  _High betweenness centrality (0.112) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `run()` (e.g. with `frame()` and `onScroll()`) actually correct?**
  _`run()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `script.js` be split into smaller, more focused modules?**
  _Cohesion score 0.045454545454545456 - nodes in this community are weakly interconnected._