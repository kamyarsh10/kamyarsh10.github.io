// One canvas, fixed behind every page: the sky, the particles and the 3D objects all share one renderer.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as O from './objects.js';
import { shapes, word, markShape } from './shapes.js';

const FOV = 30, DIST = 16, halfH = Math.tan(FOV / 2 * Math.PI / 180) * DIST;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = t => 1 - Math.pow(1 - t, 3);
const damp = (dt, k) => 1 - Math.exp(-dt * k);
const small = () => innerWidth <= 820;

export function createScene(canvas, reduce) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !small(), powerPreference: 'high-performance', stencil: false }); } catch (e) { return null; }
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, .1, 100);
  camera.position.z = DIST;
  const key = new THREE.DirectionalLight('#ffffff', 1.25); key.position.set(-5, 7, 8);
  const rim = new THREE.DirectionalLight('#8FA6FF', 3.2); rim.position.set(6, -5, 3);
  const back = new THREE.DirectionalLight('#8FA6FF', 3); back.position.set(-3, 2, -6);
  scene.add(key, rim, back);

  // ---------- particles ----------
  const N = small() ? 9000 : 26000;
  const A = new Float32Array(N * 3), B = new Float32Array(N * 3), rnd = new Float32Array(N * 4);
  for (let i = 0; i < N * 4; i++) rnd[i] = Math.random();
  const geo = new THREE.BufferGeometry();
  const aA = new THREE.BufferAttribute(A, 3).setUsage(THREE.DynamicDrawUsage), aB = new THREE.BufferAttribute(B, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', aA); geo.setAttribute('b', aB); geo.setAttribute('rnd', new THREE.BufferAttribute(rnd, 4));
  const MA = new THREE.Matrix4(), MB = new THREE.Matrix4();
  const U = { t: { value: 0 }, m: { value: 1 }, dpr: { value: 1 }, burst: { value: 0 }, op: { value: 0 }, MA: { value: MA }, MB: { value: MB }, fx: { value: new THREE.Vector4() }, mouse: { value: new THREE.Vector3(0, 0, 0) } };
  const pm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, uniforms: U,
    vertexShader: `
      attribute vec3 b; attribute vec4 rnd;
      uniform float t, m, dpr, burst; uniform mat4 MA, MB; uniform vec4 fx; uniform vec3 mouse; // fx: spinA, spinB, waveA, waveB
      varying float v; varying vec3 col;
      vec3 live(vec3 p, float s, float w){
        if (s > 0.) { float r = length(p.xz), a = t * s * (.05 + .07 / (r + .12)); p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz; }
        if (w > 0.) p.y += (sin(p.x * 3.1 + t * .7) * cos(p.z * 3.7 - t * .5) * .13 + sin(p.x * 1.3 - t * .4 + p.z * 2.) * .12) * w;
        return p;
      }
      void main(){
        float k = smoothstep(rnd.x * .42, rnd.x * .42 + .58, m), mid = 4. * k * (1. - k);
        vec3 pa = (MA * vec4(live(position, fx.x, fx.z), 1.)).xyz, pb = (MB * vec4(live(b, fx.y, fx.w), 1.)).xyz;
        vec3 p = mix(pa, pb, k);
        vec3 n = vec3(sin(p.y * 1.3 + t * .7 + rnd.x * 6.3), sin(p.x * .9 + t * .6 + rnd.y * 6.3), cos(p.x * 1.2 + p.y + t * .8 + rnd.z * 6.3));
        p += n * (.014 + mid * (.35 + rnd.y * .9) + burst * (.5 + rnd.y * 2.4));
        p.z += burst * (rnd.z - .25) * 5.;
        vec2 d = p.xy - mouse.xy; float f = exp(-dot(d, d) * 1.5) * mouse.z;
        p.xy += normalize(d + 1e-4) * f * (.35 + rnd.z * .55) + vec2(-d.y, d.x) * f * .35;
        p.z += f * (rnd.x - .3) * 1.2;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = dpr * (1.35 + rnd.w * rnd.w * 2.5 + mid * .6) * ${DIST}. / -mv.z;
        float hot = clamp(mid * .8 + f * .9 + burst * .6, 0., 1.);
        col = mix(mix(vec3(.3, .42, 1.), vec3(.66, .74, 1.), rnd.y), vec3(.95, .97, 1.), max(hot, step(.84, rnd.z)));
        v = (.5 + .65 * rnd.w) * (.72 + .28 * sin(t * 1.6 + rnd.x * 40.));
      }`,
    fragmentShader: `uniform float op; varying float v; varying vec3 col; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(col, op * v * smoothstep(.5, .12, d)); }`,
  });
  const pts = new THREE.Points(geo, pm); pts.frustumCulled = false; pts.renderOrder = -1; scene.add(pts);

  // ---------- the night sky: drifts up and follows the scroll a little, all on the GPU ----------
  const SN = small() ? 160 : 320, sp = new Float32Array(SN * 3), sr = new Float32Array(SN * 3);
  for (let i = 0; i < SN; i++) { sp[i * 3] = Math.random() * 2 - 1; sp[i * 3 + 1] = Math.random() * 2 - 1; sr[i * 3] = Math.random(); sr[i * 3 + 1] = Math.random(); sr[i * 3 + 2] = Math.random(); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('r', new THREE.BufferAttribute(sr, 3));
  const SU = { t: U.t, dpr: U.dpr, y: { value: 0 } };
  const sky = new THREE.Points(sg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, uniforms: SU,
    vertexShader: `attribute vec3 r; uniform float t, dpr, y; varying float a; varying vec3 c; void main(){ float q = mod(position.y + t * (.004 + r.x * .02) + y * (.03 + r.y * .1) + 1., 2.) - 1.; gl_Position = vec4(position.x, q, .999, 1.); gl_PointSize = dpr * (1. + r.y * 2.2); a = (.32 + .32 * sin(t * 1.1 + r.z * 6.3)) * (.75 - .25 * q); c = r.z < .2 ? vec3(1., .75, .83) : vec3(.77, .83, 1.); }`,
    fragmentShader: `varying float a; varying vec3 c; void main(){ gl_FragColor = vec4(c, a * smoothstep(.5, .2, length(gl_PointCoord - .5))); }`,
  }));
  sky.frustumCulled = false; sky.renderOrder = -2; scene.add(sky);

  // ---------- state ----------
  let W = 1, H = 1, u = 1, dpr = 1, scroll = 0, time = 0, born = 0, cur = null, want = 1, waveAmp = 0;
  const cache = new Map(), pointer = { x: 0, y: 0, tx: 0, ty: 0, px: 0, py: 0, f: 0 };
  const q = new THREE.Quaternion(), e3 = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const pos3 = (px, py) => [(px - W / 2) / u, (H / 2 - py) / u];

  // a target is {name, text?, el?, x, y, s, o, tilt}; with `el` the figure is pinned to that element and scrolls with it
  function matrix(T, M) {
    let x, y, s;
    if (T.el) { [x, y] = pos3(T.box.x + T.box.w / 2, T.box.y + T.box.h / 2 - scroll); s = T.box.w / 2 / u; }
    else { x = T.x * W / 2 / u; y = T.y * halfH; s = T.s * Math.min(W * .62, H) / 2 / u; }
    const sway = T.flat ? .05 : T.name === 'galaxy' || T.name === 'wave' || T.name === 'stars' ? .08 : .42;
    e3.set((T.tilt || 0) + pointer.y * sway * .5, Math.sin(time * .35) * sway + pointer.x * sway * .7, T.roll || 0);
    M.compose(V.set(x, y, T.z || 0), q.setFromEuler(e3), S.setScalar(s));
  }
  const measure = T => { if (T && T.el && T.el.isConnected) { const r = T.el.getBoundingClientRect(); T.box = { x: r.left, y: r.top + scroll, w: r.width, h: r.height }; } };
  function data(T) {
    if (T.name === 'mark') return markShape(T.el, N);
    if (T.name === 'word') return word(T.text, N, T.box.h / T.box.w);
    if (!cache.has(T.name)) cache.set(T.name, (shapes[T.name] || shapes.stars)(N));
    return cache.get(T.name);
  }
  function go(T, force) {
    if (!force && cur && cur.id === T.id) return;
    measure(T);
    if (T.el && !T.box.w) return;
    if (!cur) { A.set(data({ name: 'stars' })); e3.set(0, 0, 0); MA.makeScale(6, 6, 6); U.fx.value.x = U.fx.value.z = 0; }
    else if (U.m.value >= 1) { A.set(B); MA.copy(MB); U.fx.value.x = U.fx.value.y; U.fx.value.z = U.fx.value.w; }
    else { // interrupted half way: freeze every point where it is now
      const m = U.m.value, a = MA.elements, b = MB.elements;
      for (let i = 0; i < N; i++) {
        const r = rnd[i * 4] * .42; let k = clamp((m - r) / .58); k = k * k * (3 - 2 * k);
        const x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2], X = B[i * 3], Y = B[i * 3 + 1], Z = B[i * 3 + 2];
        for (let j = 0; j < 3; j++) { const p = a[j] * x + a[j + 4] * y + a[j + 8] * z + a[j + 12]; A[i * 3 + j] = p + (b[j] * X + b[j + 4] * Y + b[j + 8] * Z + b[j + 12] - p) * k; }
      }
      MA.identity(); U.fx.value.x = U.fx.value.z = 0;
    }
    B.set(data(T)); aA.needsUpdate = aB.needsUpdate = true;
    U.fx.value.y = T.name === 'galaxy' ? 2.4 : 0; U.fx.value.w = T.name === 'wave' ? 1 : 0;
    U.m.value = reduce ? 1 : 0; dur = T.dur || 1.7; cur = T; matrix(T, MB); want = T.o ?? 1;
    if (reduce) { U.op.value = want; draw(); }
  }
  let dur = 1.7, raw = 0;

  // ---------- 3D objects, built the first time a page needs them ----------
  let env = null;
  function ensureEnv() { if (env) return; const p = new THREE.PMREMGenerator(renderer); env = p.fromScene(new RoomEnvironment(renderer), .04).texture; scene.environment = env; p.dispose(); }
  const built = {}, sets = [];
  function set(id, cfg) {
    ensureEnv();
    if (!built[id]) {
      const group = new THREE.Group();
      built[id] = { group, items: cfg.items.map(d => { const pivot = new THREE.Group(); pivot.add(d.make()); group.add(pivot); return { ...d, pivot, phase: Math.random() * 6.28 }; }) };
      if (cfg.phone) { const ph = O.iphone(); ph.userData.init = t => renderer.initTexture(t); const pivot = new THREE.Group(); pivot.add(ph); group.add(pivot); built[id].phone = { ph, pivot }; }
    }
    const st = { ...built[id], cfg, t: 0, e: 0, ready: false, on: false };
    scene.add(st.group); st.group.visible = false; sets.push(st);
    const done = () => { st.ready = true; cfg.ready && cfg.ready(); if (reduce) { drawSet(st, 0); draw(); } };
    // shaders compile in the background, so the first frame with objects does not freeze
    st.group.visible = true;
    (renderer.compileAsync ? renderer.compileAsync(scene, camera).catch(() => {}) : Promise.resolve()).then(done);
    st.group.visible = false;
    st.measure = () => cfg.measure(st); st.measure();
    return () => { scene.remove(st.group); sets.splice(sets.indexOf(st), 1); };
  }
  function drawSet(st, dt) {
    const c = st.cfg, pr = c.progress(scroll, W, H);
    st.group.visible = st.ready && pr.visible;
    if (!st.group.visible) return;
    st.t += dt;
    st.e = reduce ? pr.p : st.e + (pr.p - st.e) * damp(dt, 7);
    const e = st.e * st.e * (3 - 2 * st.e), mob = small(), t = reduce ? 1.5 : st.t, pl = st.place;
    st.items.forEach((it, i) => {
      const p = mob && it.m ? it.m : it; it.pivot.visible = !mob || !!it.m || !!c.all;
      if (!it.pivot.visible) return;
      const intro = reduce ? 1 : easeOut(clamp((t - .15 - i * .09) / 1.1)), depth = it.depth ?? 1, [px, py] = pl.at(p), [x, y] = pos3(px, py - scroll), o = c.out(p, e);
      const d = reduce ? 0 : t;
      it.pivot.position.set(x + o[0] + pointer.x * .26 * depth, y + o[1] + Math.sin(d * .75 + it.phase) * .12 - pointer.y * .18 * depth, o[2]);
      it.pivot.scale.setScalar(Math.max((p.s ?? it.s) * intro * pl.scale, 1e-4));
      it.pivot.rotation.set(it.r[0] + Math.sin(d * .5 + it.phase) * .12 + pointer.y * .18 + e * (c.spin ?? 1), it.r[1] + Math.sin(d * .38 + it.phase) * .26 + pointer.x * .28 + e * 1.5 * (c.spin ?? 1), it.r[2] + Math.cos(d * .3 + it.phase) * .06);
    });
    if (st.phone && st.ph) {
      const P = window.hubPhone, rad = Math.PI / 180, { ph, pivot } = st.phone, b = st.ph, g = reduce ? 1 : easeOut(clamp((t - .1) / 1));
      ph.userData.refresh(performance.now());
      const [x, y] = pos3(b.x + b.w / 2, b.y + b.h / 2 - scroll + P.sy);
      pivot.position.set(x, y + (reduce ? 0 : Math.sin(t * 1.05) * .09), 0);
      pivot.scale.setScalar(Math.max(b.h / u / ph.userData.height * P.ss * (.8 + .2 * g) * Math.min(1, g * 6), 1e-4));
      pivot.rotation.set(-P.rx * rad, P.ry * rad, -P.rz * rad);
    }
  }

  // ---------- size ----------
  function size() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    W = w; H = h; u = H / (2 * halfH);
    dpr = Math.min(devicePixelRatio || 1, cap);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix(); U.dpr.value = dpr;
  }
  let cap = small() ? 1.5 : 1.75;
  function layout(y) { scroll = y; size(); measure(cur); if (cur && cur.name === 'mark' && cur.el.isConnected && cur.el.offsetWidth) { B.set(markShape(cur.el, N)); aB.needsUpdate = true; } sets.forEach(s => s.measure()); if (reduce) draw(); }

  // ---------- slow machine: drop the resolution first, then half of the particles ----------
  let slow = 0, frames = 0, level = 0;
  function watch(dt) {
    if (++frames < 120 || dt > .2) return;
    slow += ((dt > .0235 ? 1 : 0) - slow) * .02;
    if (slow > .6 && level < 3) { level++; slow = 0; frames = 0; if (level === 3) geo.setDrawRange(0, N >> 1); else { cap = Math.max(1, cap - .35); size(); } }
  }

  addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse') return; pointer.tx = ev.clientX / innerWidth * 2 - 1; pointer.ty = ev.clientY / innerHeight * 2 - 1; pointer.f = 1; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.f = 0; });

  function draw() {
    if (cur) { matrix(cur, MB); }
    renderer.render(scene, camera);
  }
  function frame(dt, y, burst) {
    time += dt; U.t.value = time; watch(dt);
    SU.y.value = y / H;
    scroll = y;
    pointer.x += (pointer.tx - pointer.x) * damp(dt, 3.2); pointer.y += (pointer.ty - pointer.y) * damp(dt, 3.2);
    const M = U.mouse.value; M.x += (pointer.tx * W / 2 / u - M.x) * damp(dt, 9); M.y += (-pointer.ty * halfH - M.y) * damp(dt, 9); M.z += (pointer.f - M.z) * damp(dt, 4);
    if (U.m.value < 1) U.m.value = Math.min(1, U.m.value + dt / dur);
    U.burst.value += ((cur && cur.name === 'mark' ? burst : 0) - U.burst.value) * damp(dt, 9);
    U.op.value += (want * (cur && cur.live ? cur.live() : 1) - U.op.value) * damp(dt, 4);
    sets.forEach(s => drawSet(s, dt));
    pts.visible = U.op.value > .01;
    draw();
  }
  if (reduce) sets.forEach(s => drawSet(s, 0));
  size();
  return { unit: () => u, vh: () => H, go, set, frame, layout, O, small, still(y) { scroll = y ?? scroll; sets.forEach(s => drawSet(s, 0)); draw(); }, get m() { return U.m.value; }, warm(names) { names.forEach(n => data({ name: n })); }, info: renderer.info, N };
}
