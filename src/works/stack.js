/*
 * P8H1-WORKS-STACK: an alternative works view. The project cards float in 3D depth on a cascade (front card, the next ones up and to the right and further back),
 * seen through a drifting camera, like a Blender viewport recording. Only with ?stack=on (per load, never remembered); nothing changes without it: hero-3d.js imports
 * this file only for that switch, so with the switch off no byte of it is fetched and no line of it runs.
 * Lazy chunk, no imports: hero-3d.js passes the world, THREE and planes.js's FEEL (the blur pulse and fisheye numbers are the planes' own: BLUR_PX, LENS_R, LENS_STRENGTH and the ramps).
 * Layout: a runway (.xs-run, height = (N - 1) x PX + one stage) holds a sticky stage (.xs-vp, 100svh, transparent, above the shared fixed canvas). The page scroll inside the runway IS the
 * stack's position (scroll-linked): no wheel or touch hijack, Lenis stays in charge, and the runway ending is the way out (no loop trap). P is one lap, clamped to [0, N-1]; the geometry
 * still wraps (mod N) so the cascade is full at both ends. Cards are stacked in reverse list order so scrolling down walks the projects 1 to N, the next one arriving from the bottom-left.
 * After SNAP_MS without scroll movement the page is scrolled to the nearest whole card (the prototype's snap); a click on a card that is not in front scrolls to it, a click on the front card
 * clicks its DOM link (the existing panel path). The DOM layer is a list of real links (href #work/<slug>, data-panel), visually hidden, focusable: focus brings that card to the front.
 * Idle: the layer asks for a frame only while something changes. The camera drift runs only while the pointer or the scroll moved in the last DRIFT_HOLD_MS, then its amplitude eases to 0 and
 * the layer sleeps (no draw call at rest). Reduced motion: no drift, no parallax, no pull (the stack itself is only started where the world has a fixed canvas, i.e. not under reduced motion).
 * Textures: only cards near the front are live (built from the thumb of the card's grid tile, loaded on demand, one upload per frame); the others are disposed.
 * window.__stack = { state: 'starting'|'on'|'paused'|'lost', reason, active, count, live, front, p, frames }
 */

// Tuning: the one place. The scene numbers are the approved prototype's (works-stack-prototype.html).
const T = {
  W: 3.2, H: 2.0, FOV: 32, GAP: 1.45, // card (16:10 plane), camera fov, cascade gap
  PX_FINE: 625, PX_TOUCH_VH: 0.625, // scroll per card: px with a mouse (the prototype's wheel: 0.0016 per px), viewport heights on touch (its drag: 1.6 per viewport height)
  SNAP_MS: 170, P_TAU: 0.22, // idle time before the snap to a whole card; smoothing time of P
  ORBIT: 0.5, ORBIT_TAU: 2.6, ORBIT_FOLLOW: 0.25, YAW: 0.22, PITCH: 0.05, ROLL_PER_V: 0.016, ROLL_MAX: 0.04, // calm camera orbit from scrolling
  DRIFT_X: 0.55, DRIFT_Y: 0.3, DRIFT_YAW: 0.07, DRIFT_ROLL: 0.035, // idle drift (amplitudes)
  PAR_X: 1.3, PAR_Y: 0.8, PAR_YAW: 0.13, PAR_TAU: 0.35, // pointer parallax
  DRIFT_HOLD_MS: 2500, DRIFT_IN: 0.3, DRIFT_OUT: 0.5, // the drift keeps going this long after the last pointer or scroll movement, then its amplitude eases out (tau, s)
  LIFT_Z: 0.35, LIFT_Y: 0.06, LIFT_S: 0.03, LIFT_TAU: 0.12, // hover lift
  PULL: 1, PULL_HOVER: 0.16, PULL_NEIGHBOUR: 0.05, PULL_TAU: 0.18, // cursor pull: slide and tilt towards the pointer
  TEX_WANT: 7, TEX_KEEP: 8, // cards with s below WANT load; they are disposed above KEEP (hysteresis)
  SETTLE_FRAMES: 3, // frames without any change before the layer goes idle
};

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mod = (a, n) => ((a % n) + n) % n;
const sm = (x) => x * x * (3 - 2 * x);
const ramp = (v, to, d) => (to > v ? Math.min(to, v + d) : Math.max(to, v - d));
const ease = (v, to, dt, tau, eps) => { const n = v + (to - v) * (1 - Math.exp(-dt / tau)); return Math.abs(n - to) < eps ? to : n; }; // frame-rate independent, lands exactly

const CSS = `
html:not(.x-stack) .xs-run { display: none; }
html.x-stack #grid, html.x-stack #chips, html.x-stack #xIndex { display: none !important; }
.xs-run { position: relative; width: 100vw; margin-left: calc(50% - 50vw); }
.xs-vp { position: sticky; top: 0; height: 100svh; z-index: 2; touch-action: pan-y; -webkit-tap-highlight-color: transparent; }
.xs-dom { list-style: none; margin: 0; padding: 0; }
.xs-dom a { position: absolute; left: 50%; bottom: 24px; transform: translateX(-50%); width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.xs-dom a:focus-visible { width: auto; height: auto; overflow: visible; clip-path: none; padding: 8px 14px; background: var(--bg); color: var(--ink); outline: 2px solid var(--acc); }`;

const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const fs = (FEEL) => `
uniform sampler2D uMap; uniform vec2 uC, uPx, uCover; uniform float uBlur, uLens, uAlpha, uShade; varying vec2 vUv;
const vec2 SZ = vec2(${T.W.toFixed(1)}, ${T.H.toFixed(1)});
const float LR = ${FEEL.LENS_R.toFixed(1)}, BLUR = ${FEEL.BLUR_PX.toFixed(2)};
void main() {
  vec2 q = abs((vUv - 0.5) * SZ) - (SZ * 0.5 - 0.09);
  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.09; // rounded-rect distance in card units
  float a = (1.0 - smoothstep(-0.006, 0.006, sd)) * uAlpha;
  vec2 p = vUv;
  if (uLens > 0.0) { // the planes' fisheye (uPx = the card's size in CSS px, so LR and BLUR mean what they mean on the grid)
    float k = 1.0 - clamp(length((vUv - uC) * uPx) / LR, 0.0, 1.0);
    p = uC + (vUv - uC) * (1.0 - uLens * k * k);
  }
  vec2 st = 0.5 + (p - 0.5) * uCover;
  vec3 c = texture2D(uMap, st).rgb; // raw sRGB, like the planes
  if (uBlur > 0.0) { // the planes' 3x3 tent
    vec2 o = uBlur * BLUR / uPx * uCover, ox = vec2(o.x, 0.0), oy = vec2(0.0, o.y);
    c = (c * 4.0 + (texture2D(uMap, st + ox).rgb + texture2D(uMap, st - ox).rgb + texture2D(uMap, st + oy).rgb + texture2D(uMap, st - oy).rgb) * 2.0
      + texture2D(uMap, st + o).rgb + texture2D(uMap, st - o).rgb + texture2D(uMap, st + vec2(o.x, -o.y)).rgb + texture2D(uMap, st + vec2(-o.x, o.y)).rgb) / 16.0;
  }
  c = (c + 0.07 * smoothstep(-0.03, 0.0, sd)) * uShade; // slight rim, darker towards the back
  gl_FragColor = vec4(c * a, a); // premultiplied
}`;

export function startStack(world, THREE, FEEL) {
  const S = (window.__stack = { state: 'starting', reason: '', active: false, count: 0, live: 0, front: 0, p: 0, frames: 0 });
  const root = document.documentElement, renderer = world.renderer, grid = document.getElementById('grid');
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches, REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
  const off = (reason) => { S.state = 'lost'; S.reason = reason; return null; };
  if (!grid || !FEEL) return off('no grid');
  const tiles = Array.from(grid.querySelectorAll('.tile')).filter((t) => t.querySelector('img.cov') && t.querySelector('a[data-panel]'));
  const N = tiles.length;
  if (N < 3) return off('too few tiles');
  S.count = N;
  const FOVT = Math.tan((T.FOV / 2) * Math.PI / 180);

  // DOM: the runway, the sticky stage, the list of links (the accessibility layer and the open path)
  const style = document.createElement('style'); style.id = 'stack-css'; style.textContent = CSS; document.head.appendChild(style);
  const run = document.createElement('div'); run.className = 'xs-run'; run.id = 'xStack';
  const vp = document.createElement('div'); vp.className = 'xs-vp'; vp.setAttribute('role', 'group'); vp.setAttribute('aria-label', 'Selected works, stack view');
  const ol = document.createElement('ol'); ol.className = 'xs-dom'; ol.setAttribute('aria-label', 'Projects');
  const cards = new Array(N); // cards[i]: i is the stack index, the project is k = N - 1 - i
  tiles.forEach((tile, k) => {
    const src = tile.querySelector('a[data-panel]'), img = tile.querySelector('img.cov'), i = N - 1 - k;
    const li = document.createElement('li'), a = document.createElement('a');
    a.href = src.getAttribute('href'); a.setAttribute('data-panel', ''); a.textContent = (tile.querySelector('h3') || src).textContent.trim();
    li.appendChild(a); ol.appendChild(li);
    cards[i] = { i, k, a, src: img.src, full: img.getAttribute('data-full') ? new URL(img.getAttribute('data-full'), document.baseURI).href : '', tried: false,
      state: 0, img: null, tex: null, mat: null, mesh: null, aspect: 1.6, al: 1, hv: 0, bl: 0, bUp: false, ln: 0, isH: false, px: 0, py: 0 }; // state: 0 none, 1 loading, 2 loaded, -1 failed
  });
  vp.appendChild(ol); run.appendChild(vp); grid.before(run);

  const ac = new AbortController();
  const on = (t, type, fn, extra) => t.addEventListener(type, fn, { passive: true, signal: ac.signal, ...extra });
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(T.FOV, 1, 0.1, 100);
  const geo = new THREE.PlaneGeometry(T.W, T.H), FSRC = fs(FEEL);
  const L = new THREE.Vector3(), sz = new THREE.Vector2(), m4 = new THREE.Matrix4(), o3 = new THREE.Vector3(), d3 = new THREE.Vector3(), ro = new THREE.Vector3(), rd = new THREE.Vector3(), nd = new THREE.Vector3();
  const sl = [0, 0, 0];

  let layer = null, activated = false, hadDrawn = false, calm = 0, last = 0, tt = 0;
  let vx = 0, vy = 0, vw = 1, vh = 1, vpH = 1, PX = T.PX_FINE, runH = 1, D = 7, xs = 1, ys = 1, aspect = 1;
  let P = 0, Pt = 0, vP = 0, C = 0, Ct = 0, roll = 0, A = 0, spPrev = 0, lastScroll = -1e9, act = -1e9, firstFrame = true;
  const par = { x: 0, y: 0 }, ptr = { x: 0, y: 0, in: false, down: false, type: 'mouse' };
  let dn = null, hitU = 0.5, hitV = 0.5, hovI = -1, curOn = false;

  const poke = () => { if (S.state === 'lost' || !layer) return; layer.wake(); };
  const stamp = () => { act = performance.now(); };

  // layout adapts to the stage: wide screens spread the cascade sideways, tall ones stack it upwards, and the camera backs off until the front card and the next two fit
  function layout() {
    const a = aspect, g = T.GAP; xs = clamp(a / 1.6, 0.35, 1.4); ys = a < 1.2 ? 1 + (1.2 - a) * 1.1 : 1;
    const sx = 0.95 * g * xs, sy = 0.6 * g * ys, sz = 1.35 * g, x1 = -T.W / 2, x2 = sx * 2 + T.W / 2, y1 = -T.H / 2, y2 = sy * 2 + T.H / 2;
    L.set((x1 + x2) / 2, (y1 + y2) / 2, -sz);
    D = Math.max(5, (x2 - x1) / 2 / (FOVT * a * 0.86), (y2 - y1) / 2 / (FOVT * 0.86)) + sz;
    cam.aspect = a; cam.updateProjectionMatrix();
  }
  function size() { // on resize only: the stage height sets the runway
    vpH = vp.offsetHeight || innerHeight; PX = FINE ? T.PX_FINE : T.PX_TOUCH_VH * vpH; runH = (N - 1) * PX + vpH; run.style.height = runH + 'px';
    aspect = (vw || innerWidth) / vpH; layout(); poke();
  }
  const slot = (s) => { const g = T.GAP; if (s >= 0) { sl[0] = xs * 0.95 * g * s; sl[1] = 0.6 * g * ys * s; sl[2] = -1.35 * g * s; } else { sl[0] = xs * 1.5 * s; sl[1] = 0.85 * ys * s; sl[2] = -1.6 * s; } };

  function build(c) {
    const t = new THREE.Texture(c.img);
    t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
    c.tex = t; c.aspect = c.img.naturalWidth / c.img.naturalHeight;
    if (!c.mat) {
      c.mat = new THREE.ShaderMaterial({
        vertexShader: VS, fragmentShader: FSRC, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false,
        uniforms: { uMap: { value: t }, uC: { value: new THREE.Vector2(0.5, 0.5) }, uPx: { value: new THREE.Vector2(400, 250) }, uCover: { value: new THREE.Vector2(1, 1) }, uBlur: { value: 0 }, uLens: { value: 0 }, uAlpha: { value: 1 }, uShade: { value: 1 } },
      });
      c.mesh = new THREE.Mesh(geo, c.mat); c.mesh.visible = false; scene.add(c.mesh);
    } else c.mat.uniforms.uMap.value = t;
  }
  function load(c) { // on demand, from the grid tile's thumb (the browser cache already has it when the grid was seen); a missing thumb falls back to the full image like the grid does
    if (c.state) return; c.state = 1;
    const im = new Image(); im.decoding = 'async';
    im.onload = () => { if (S.state === 'lost') return; c.img = im; c.state = 2; poke(); };
    im.onerror = () => { if (!c.tried && c.full) { c.tried = true; im.src = c.full; } else { c.state = -1; } };
    im.src = c.src;
  }
  function drop(c) { if (c.tex) { c.tex.dispose(); c.tex = null; } if (c.mesh) c.mesh.visible = false; c.img = null; if (c.state > 0) c.state = 0; }

  function pick(x, y) { // analytic ray against the cards (no allocation); returns the stack index of the nearest card under the pointer or -1, and leaves the ray in ro / rd
    nd.set(((x - vx) / vw) * 2 - 1, -((y - vy) / vh) * 2 + 1, 0.5).unproject(cam);
    ro.copy(cam.position); rd.copy(nd).sub(ro).normalize();
    let best = -1, bt = 1e9;
    for (let i = 0; i < N; i++) {
      const c = cards[i];
      if (!c.mesh || !c.mesh.visible || c.al <= 0.35) continue;
      m4.copy(c.mesh.matrixWorld).invert(); o3.copy(ro).applyMatrix4(m4); d3.copy(rd).transformDirection(m4);
      if (Math.abs(d3.z) < 1e-6) continue;
      const t = -o3.z / d3.z; if (t <= 0 || t >= bt) continue;
      const hx = o3.x + d3.x * t, hy = o3.y + d3.y * t;
      if (hx >= -T.W / 2 && hx <= T.W / 2 && hy >= -T.H / 2 && hy <= T.H / 2) { best = i; bt = t; hitU = hx / T.W + 0.5; hitV = hy / T.H + 0.5; }
    }
    return best;
  }
  const runAbs = () => scrollY + run.getBoundingClientRect().top;
  const goTo = (i) => { window.scrollTo({ top: runAbs() + (N - 1 - i) * PX, behavior: 'instant' }); stamp(); poke(); }; // P follows the scroll position (tau P_TAU)

  function draw() {
    const ac0 = renderer.autoClear;
    renderer.autoClear = false;
    try { world.renderRegion(scene, cam, vx, vy, vw, vh); } finally { renderer.autoClear = ac0; }
  }
  function sync() {
    if (root.classList.contains('vp-off')) { // a viewport mode that switches motion off: the grid is back
      if (S.state === 'on') { S.state = 'paused'; root.classList.remove('x-stack'); S.active = false; hadDrawn = false; layer.view(false); }
      return false;
    }
    if (S.state === 'paused') { S.state = 'on'; S.active = true; root.classList.add('x-stack'); firstFrame = true; }
    return true;
  }
  function fail(reason) {
    if (S.state === 'lost') return;
    S.state = 'lost'; S.reason = reason; S.active = false; S.live = 0;
    ac.abort(); io.disconnect(); rso.disconnect();
    for (const c of cards) { drop(c); if (c.mat) c.mat.dispose(); }
    geo.dispose(); root.classList.remove('x-stack'); run.remove(); style.remove();
    try { layer.view(false); } catch (e) { /* world already gone */ }
  }

  function tick(now) {
    S.frames++;
    if (!sync()) return;
    const dtMs = last && now - last < 200 ? Math.min(50, now - last) : 16.7; last = now;
    const dt = dtMs / 1000; tt += dt;
    // texture window from the TARGET position, so textures arrive before the cards move
    let uploads = 0, busy = false, live = 0;
    if (!activated) { // wait for the first picture, then switch the page over (the grid is hidden by html.x-stack)
      for (let i = 0; i < N; i++) { const s = mod(i - (N - 1) + 1.5, N) - 1.5; if (s < T.TEX_WANT) load(cards[i]); }
      let any = false; for (let i = 0; i < N; i++) if (cards[i].state === 2 || cards[i].tex) any = true;
      if (!any) return; // an image load pokes the layer
      activated = true; root.classList.add('x-stack'); S.state = 'on'; S.active = true; io.observe(run); rso.observe(vp); size();
    }
    // 1. READ: one rectangle
    const rr = run.getBoundingClientRect();
    if (Math.abs(rr.width - vw) > 0.5 || Math.abs(rr.height - runH) > 1) { vw = rr.width; aspect = vw / vpH; layout(); }
    vx = rr.left; vw = rr.width; vh = vpH;
    const top = rr.top, sp = clamp(-top, 0, Math.max(0, runH - vpH));
    vy = Math.min(Math.max(top, 0), rr.bottom - vpH);
    renderer.getSize(sz);
    if (!(vy < sz.y && vy + vh > 0 && vw > 0)) { if (layer.inView) layer.view(false); return; } // off screen: IntersectionObserver brings it back
    // 2. UPDATE
    if (firstFrame) { spPrev = sp; Pt = P = (N - 1) - sp / PX; firstFrame = false; }
    if (Math.abs(sp - spPrev) > 0.01) { lastScroll = now; stamp(); Ct = clamp(Ct + ((sp - spPrev) / PX) * T.ORBIT, -1, 1); spPrev = sp; }
    Pt = (N - 1) - sp / PX;
    if (now - lastScroll > T.SNAP_MS && !ptr.down && sp > 0.5 && sp < runH - vpH - 0.5) { // idle: the page itself goes to the nearest whole card, so a later small scroll does not shift the cards by the remainder
      const Y = scrollY + top + Math.round(sp / PX) * PX;
      if (Math.abs(Y - scrollY) > 0.5) window.scrollTo({ top: Y, behavior: 'instant' });
    }
    const Pprev = P, C0 = C, A0 = A, px0 = par.x, py0 = par.y, r0 = roll; P = ease(P, Pt, dt, T.P_TAU, 1e-4);
    vP += ((P - Pprev) / dt - vP) * (1 - Math.exp(-dt / 0.12)); if (P === Pt && Math.abs(vP) < 1e-3) vP = 0;
    const rm = REDUCED.matches;
    Ct *= Math.exp(-dt / T.ORBIT_TAU); if (Math.abs(Ct) < 0.003) Ct = 0;
    C = ease(C, Ct, dt, T.ORBIT_FOLLOW, 1e-4);
    A = ease(A, !rm && now - act < T.DRIFT_HOLD_MS ? 1 : 0, dt, now - act < T.DRIFT_HOLD_MS ? T.DRIFT_IN : T.DRIFT_OUT, 2e-3);
    par.x = ease(par.x, !rm && ptr.in ? ptr.x / vw * 2 - 1 : 0, dt, T.PAR_TAU, 1e-4);
    par.y = ease(par.y, !rm && ptr.in ? -(ptr.y / vh * 2 - 1) : 0, dt, T.PAR_TAU, 1e-4);
    const B = rm ? 0 : 1;
    // hover target
    const live0 = ptr.in && (ptr.type === 'mouse' || ptr.down);
    hovI = live0 ? pick(ptr.x + vx, ptr.y + vy) : -1;
    const fine = FINE && ptr.type !== 'touch'; // blur and fisheye: mouse or pen only, like the planes
    let moved = P !== Pprev || A > 0 || A !== A0 || par.x !== px0 || par.y !== py0;
    const front = clamp(Math.round(P), 0, N - 1);
    for (let i = 0; i < N; i++) {
      const c = cards[i], s = mod(i - P + 1.5, N) - 1.5, sT = mod(i - Pt + 1.5, N) - 1.5;
      if (sT < T.TEX_WANT) load(c); else if (sT > T.TEX_KEEP && (c.tex || c.state)) drop(c);
      if (c.state === 2 && !c.tex) { if (uploads < 1) { try { build(c); uploads++; } catch (e) { c.state = -1; } } else busy = true; }
      if (c.tex) live++;
      if (!c.tex) continue;
      const isH = i === hovI;
      if (isH !== c.isH) { c.isH = isH; c.bUp = isH && fine; }
      c.bl = ramp(c.bl, c.bUp ? 1 : 0, dtMs / (c.bUp ? FEEL.BLUR_IN_MS : FEEL.BLUR_OUT_MS)); if (c.bl === 1) c.bUp = false;
      c.ln = ramp(c.ln, isH && fine ? 1 : 0, dtMs / (isH && fine ? FEEL.LENS_IN_MS : FEEL.LENS_OUT_MS));
      const hv0 = c.hv; c.hv = ease(c.hv, isH ? 1 : 0, dt, T.LIFT_TAU, 1e-3);
      if (c.bl > 0 || c.ln !== (isH && fine ? 1 : 0) || c.hv !== hv0 || c.hv !== (isH ? 1 : 0)) busy = true;
      c.al = s < 0 ? clamp(1 + s / 1.2, 0, 1) : clamp((5.5 - s) / 2.5, 0, 1);
      slot(s);
      const lf = c.hv;
      let tx = 0, ty = 0;
      if (live0 && !rm) { // the card slides and tilts a little towards the pointer (the hovered one most, its neighbours barely)
        const k = (sl[2] - ro.z) / rd.z, ex = ro.x + rd.x * k - sl[0], ey = ro.y + rd.y * k - sl[1], pw = ((isH ? T.PULL_HOVER : 0) + T.PULL_NEIGHBOUR * Math.exp(-(ex * ex + ey * ey) / 3.2)) * T.PULL;
        tx = clamp(ex, -1.4, 1.4) * pw; ty = clamp(ey, -1, 1) * pw;
      }
      const ppx = c.px, ppy = c.py; c.px = ease(c.px, tx, dt, T.PULL_TAU, 1e-4); c.py = ease(c.py, ty, dt, T.PULL_TAU, 1e-4);
      if (c.px !== ppx || c.py !== ppy) moved = true;
      c.mesh.position.set(sl[0] + c.px, sl[1] + lf * T.LIFT_Y + c.py, sl[2] + lf * T.LIFT_Z); c.mesh.rotation.set(-c.py * 0.3, c.px * 0.3, 0); c.mesh.scale.setScalar(1 + lf * T.LIFT_S);
      c.mesh.visible = c.al > 0.01;
      const u = c.mat.uniforms, ra = T.W / T.H;
      u.uAlpha.value = c.al; u.uShade.value = 1 - 0.14 * clamp(s, 0, 4);
      u.uBlur.value = sm(c.bl); u.uLens.value = FEEL.LENS_STRENGTH * sm(c.ln); if (isH) u.uC.value.set(hitU, hitV);
      u.uCover.value.set(c.aspect > ra ? ra / c.aspect : 1, c.aspect > ra ? 1 : c.aspect / ra);
      const ppu = vh / 2 / (FOVT * c.mesh.position.distanceTo(cam.position)); u.uPx.value.set(T.W * ppu, T.H * ppu); // the card's size in CSS px at its depth
    }
    S.live = live; S.front = N - 1 - front; S.p = P;
    // camera: idle drift, pointer parallax, scroll orbit and roll (positions are the prototype's)
    const dx = Math.sin(tt * 0.23) * T.DRIFT_X * A - par.x * T.PAR_X * B, dy = Math.cos(tt * 0.19) * T.DRIFT_Y * A - par.y * T.PAR_Y * B;
    const yaw = C * T.YAW + Math.sin(tt * 0.17 + 1) * T.DRIFT_YAW * A - par.x * T.PAR_YAW * B, pit = C * T.PITCH;
    roll = ease(roll, rm ? 0 : clamp(vP * T.ROLL_PER_V, -T.ROLL_MAX, T.ROLL_MAX), dt, 0.2, 1e-5);
    const x2 = dx * Math.cos(yaw) + D * Math.sin(yaw), z2 = -dx * Math.sin(yaw) + D * Math.cos(yaw);
    cam.position.set(L.x + x2, L.y + dy + pit * D, L.z + z2); cam.lookAt(L); cam.rotateZ(roll + Math.sin(tt * 0.13) * T.DRIFT_ROLL * A);
    if (C !== C0 || Ct !== 0 || roll !== r0) moved = true;
    // 3. DRAW
    draw(); hadDrawn = true;
    if ((hovI >= 0) !== curOn) { curOn = hovI >= 0; if (curOn) vp.setAttribute('data-cur', 'View'); else vp.removeAttribute('data-cur'); } // the site's own cursor label, written on change only
    // 4. next frame? only while something changed in the last SETTLE_FRAMES frames or is animating
    calm = moved || busy ? 0 : calm + 1;
    if (calm < T.SETTLE_FRAMES || busy) layer.wake();
  }
  function frame(now) { try { tick(now); } catch (err) { fail('runtime error: ' + (err && err.message)); } }
  function redraw() { if (S.state === 'on' && hadDrawn && layer.inView) { try { draw(); } catch (err) { fail('runtime error: ' + (err && err.message)); } } }

  layer = world.add({ frame, redraw, lost: () => fail('WebGL context was lost'), visible: (shown) => { if (shown) poke(); } });

  const io = new IntersectionObserver((en) => { for (const e of en) { if (e.isIntersecting) { if (!layer.inView) layer.view(true); stamp(); poke(); } else if (layer.inView) layer.view(false); } });
  const rso = new ResizeObserver(() => { size(); });

  on(window, 'scroll', poke);
  on(window, 'resize', () => { size(); });
  on(vp, 'pointermove', (e) => { ptr.type = e.pointerType; ptr.x = e.clientX - vx; ptr.y = e.clientY - vy; ptr.in = true; stamp(); poke(); });
  on(vp, 'pointerenter', (e) => { ptr.type = e.pointerType; ptr.x = e.clientX - vx; ptr.y = e.clientY - vy; ptr.in = true; stamp(); poke(); });
  on(vp, 'pointerleave', (e) => { if (e.pointerType === 'mouse') { ptr.in = false; poke(); } });
  on(vp, 'pointerdown', (e) => { ptr.type = e.pointerType; ptr.x = e.clientX - vx; ptr.y = e.clientY - vy; ptr.in = true; ptr.down = true; dn = { x: e.clientX, y: e.clientY, t: performance.now(), sy: scrollY }; stamp(); poke(); });
  const up = (e, cancel) => {
    ptr.down = false; if (ptr.type !== 'mouse') ptr.in = false; poke();
    if (!dn) return; const d = dn; dn = null;
    if (cancel || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10 || performance.now() - d.t > 600 || Math.abs(scrollY - d.sy) > 10) return; // a tap, not a scroll
    const i = pick(e.clientX, e.clientY);
    if (i < 0) return;
    if (i === clamp(Math.round(P), 0, N - 1)) cards[i].a.click(); // the front card opens its project through the existing panel path
    else goTo(i); // any other card comes to the front
  };
  on(vp, 'pointerup', (e) => up(e, false));
  on(vp, 'pointercancel', (e) => up(e, true));
  on(ol, 'focusin', (e) => { const a = e.target.closest('a'); const c = a && cards.find((q) => q.a === a); if (c) goTo(c.i); });
  addEventListener('keydown', (e) => { // arrow keys and PageUp / PageDown step one card while the stage is pinned; at the first or last card the page scrolls on
    if (S.state !== 'on' || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !(vy <= 0.5 && vy + vh >= innerHeight - 0.5)) return;
    const t = e.target, tag = t && t.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    const f = clamp(Math.round(P), 0, N - 1), k = e.key;
    const next = k === 'ArrowDown' || k === 'ArrowRight' || k === 'PageDown', prev = k === 'ArrowUp' || k === 'ArrowLeft' || k === 'PageUp';
    if ((next && f > 0) || (prev && f < N - 1)) { e.preventDefault(); goTo(next ? f - 1 : f + 1); }
  }, { signal: ac.signal });

  poke();
  return { stop: () => fail('stopped') };
}
