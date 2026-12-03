// Code-built 3D objects used in the hero and on the About page.
import * as THREE from 'three';

const BLUE = '#8FA6FF';
const small = () => innerWidth <= 820;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- materials ---------- */
const mat = {
  pearl: () => new THREE.MeshPhysicalMaterial({ color: '#d9d6cf', roughness: .2, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .42 }),
  dark: () => new THREE.MeshPhysicalMaterial({ color: '#141827', roughness: .3, metalness: .55, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: .9 }),
  blue: () => new THREE.MeshPhysicalMaterial({ color: '#5f7dff', roughness: .22, metalness: .15, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .85 }),
  white: () => new THREE.MeshPhysicalMaterial({ color: '#c9ccd6', roughness: .26, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .42 }),
  steel: () => new THREE.MeshStandardMaterial({ color: '#9aa3b5', metalness: 1, roughness: .24, envMapIntensity: .7 }),
  mirror: () => new THREE.MeshStandardMaterial({ color: '#cfd8f2', metalness: 1, roughness: .04, envMapIntensity: .95 }),
  ink: () => new THREE.MeshStandardMaterial({ color: '#0a0c14', metalness: .4, roughness: .35 }),
};

/* ---------- geometry helpers ---------- */
export function extrude(shape, depth, bevel, material, curveSegments = 24) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments });
  g.center();
  return new THREE.Mesh(g, material);
}
function roundRect(w, h, r) {
  const x = -w / 2, y = -h / 2, s = new THREE.Shape();
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function capsule(a, b, r, material) {
  const A = new THREE.Vector3(...a, 0), B = new THREE.Vector3(...b, 0);
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, A.distanceTo(B), 10, 24), material);
  m.position.copy(A).add(B).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
}
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- hero objects ---------- */
export function tooth() {
  const s = new THREE.Shape();
  s.moveTo(0, .74);
  s.bezierCurveTo(.2, .74, .7, 1.08, .98, .62);
  s.bezierCurveTo(1.08, .3, .95, -.05, .82, -.35);
  s.bezierCurveTo(.72, -.75, .66, -1.15, .46, -1.28);
  s.bezierCurveTo(.28, -1.38, .2, -1, .14, -.72);
  s.bezierCurveTo(.1, -.5, -.1, -.5, -.14, -.72);
  s.bezierCurveTo(-.2, -1, -.28, -1.38, -.46, -1.28);
  s.bezierCurveTo(-.66, -1.15, -.72, -.75, -.82, -.35);
  s.bezierCurveTo(-.95, -.05, -1.08, .3, -.98, .62);
  s.bezierCurveTo(-.7, 1.08, -.2, .74, 0, .74);
  return extrude(s, .5, .26, mat.pearl(), 36);
}
export function browser() {
  const g = new THREE.Group();
  g.add(extrude(roundRect(3.3, 2.3, .2), .12, .07, mat.dark()));
  const tex = canvasTexture(1024, 620, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0b1020'); bg.addColorStop(1, '#223a9e');
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff'; c.font = '900 118px Archivo, Arial Black, sans-serif'; c.fillText('TU WEB', 62, 250);
    c.fillStyle = BLUE; c.fillRect(66, 300, 380, 24); c.fillRect(66, 348, 260, 24);
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(66, 430, 250, 86, 43); c.fill();
    c.fillStyle = 'rgba(143,166,255,.35)'; c.beginPath(); c.roundRect(640, 200, 310, 340, 26); c.fill();
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.02, 1.76), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  screen.position.set(0, -.16, .14);
  g.add(screen);
  ['#ff6b6b', '#ffd166', '#6ee7a8'].forEach((col, i) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(.065, 20, 20), new THREE.MeshStandardMaterial({ color: col, roughness: .3 }));
    d.position.set(-1.42 + i * .22, .9, .14);
    g.add(d);
  });
  return g;
}
export function bubble() {
  const g = new THREE.Group();
  const w = 2.3, h = 1.5, r = .5, x = -w / 2, y = -h / 2, s = new THREE.Shape();
  s.moveTo(x + r + .25, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y - .25, x - .22, y - .42);
  s.quadraticCurveTo(x + .32, y - .38, x + r + .25, y);
  g.add(extrude(s, .22, .12, mat.blue()));
  [-.56, 0, .56].forEach(px => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(.17, 28, 28), mat.white());
    d.scale.z = .45;
    d.position.set(px, .08, .24);
    g.add(d);
  });
  return g;
}
export function cursor() {
  const pts = [[0, 0], [0, -2], [.5, -1.55], [.95, -2.45], [1.35, -2.25], [.92, -1.38], [1.55, -1.35]];
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
  return extrude(s, .2, .09, mat.white());
}
export function brackets() {
  const g = new THREE.Group(), m = mat.blue(), d = mat.dark(), r = .13;
  g.add(capsule([-1.05, 0], [-.45, .75], r, d), capsule([-1.05, 0], [-.45, -.75], r, d));
  g.add(capsule([1.05, 0], [.45, .75], r, d), capsule([1.05, 0], [.45, -.75], r, d));
  g.add(capsule([-.22, -.95], [.22, .95], r, m));
  return g;
}
export function keycap() {
  const g = new THREE.Group();
  g.add(extrude(roundRect(1.45, 1.45, .28), .42, .15, mat.dark()));
  const tex = canvasTexture(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = BLUE; c.font = '900 170px Archivo, Arial Black, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('K', w / 2, h / 2 + 8);
  });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  top.position.z = .37;
  g.add(top);
  return g;
}

/* ---------- dental instruments ---------- */
function handle() {
  const p = [[0, -2], [.09, -2], [.15, -1.88], [.15, -1.2]];
  for (let i = 0; i < 18; i++) { const y = -1.2 + i * .1; p.push([.158, y], [.142, y + .05]); }
  p.push([.15, .62], [.15, .9], [.09, 1.3], [.04, 1.45], [0, 1.45]);
  return new THREE.Mesh(new THREE.LatheGeometry(p.map(a => new THREE.Vector2(...a)), 40), mat.steel());
}
function tube(points, radius, material) {
  const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], 0)));
  return new THREE.Mesh(new THREE.TubeGeometry(c, 80, radius, 14), material);
}
export function dentalMirror() {
  const g = new THREE.Group();
  g.add(handle());
  g.add(tube([[0, 1.3], [0, 1.9], [.08, 2.25]], .045, mat.steel()));
  const head = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .1, 56), mat.steel());
  rim.rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(new THREE.CircleGeometry(.45, 56), mat.mirror());
  face.position.z = .056;
  head.add(rim, face);
  head.position.set(.2, 2.65, 0);
  head.rotation.y = -.25;
  g.add(head);
  return g;
}
export function explorer() {
  const g = new THREE.Group();
  g.add(handle());
  g.add(tube([[0, 1.3], [0, 2], [.08, 2.45], [.38, 2.72], [.66, 2.55], [.68, 2.25], [.6, 2.08]], .034, mat.steel()));
  return g;
}
export function perioProbe() {
  const g = new THREE.Group();
  g.add(handle());
  g.add(tube([[0, 1.3], [0, 1.8], [.3, 2.15], [.32, 2.45], [.32, 3]], .04, mat.steel()));
  [2.48, 2.72].forEach(y => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.046, .046, .12, 16), mat.ink());
    b.position.set(.32, y, 0);
    g.add(b);
  });
  return g;
}

/* ---------- a real 3D phone: metal frame, glass front and back, cameras, side buttons ---------- */
export function iphone() {
  const g = new THREE.Group(), W = 1.5, H = 3.14, R = .27, D = .15;
  const std = ({ clearcoat, clearcoatRoughness, ...o }) => small() ? new THREE.MeshStandardMaterial(o) : new THREE.MeshPhysicalMaterial({ clearcoat: clearcoat ?? 0, clearcoatRoughness: clearcoatRoughness ?? 0, ...o });
  const frameM = std({ color: '#8c93a8', metalness: 1, roughness: .26, envMapIntensity: 1 });
  const glass = std({ color: '#04050a', roughness: .08, metalness: .1, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: .55 });
  const backM = std({ color: '#26314f', roughness: .34, metalness: .35, clearcoat: .7, clearcoatRoughness: .25, envMapIntensity: .8 });
  const bump = std({ color: '#2c3858', roughness: .16, metalness: .3, clearcoat: 1, envMapIntensity: .9 });
  const flat = (w, h, r, m, z, turn) => { const x = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(w, h, r), 24), m); x.position.z = z; if (turn) x.rotation.y = Math.PI; g.add(x); return x; };
  const half = D / 2 + .03;
  g.add(extrude(roundRect(W - .06, H - .06, R - .03), D, .03, frameM, 24));
  flat(W - .05, H - .05, R - .025, glass, half + .002);
  // screen: two screenshots on one strip, slid by the shader. Each image goes to the GPU once, already decoded.
  const sw = W - .13, sh = H - .13;
  const scrM = new THREE.ShaderMaterial({
    uniforms: { a: { value: null }, b: { value: null }, e: { value: 0 }, on: { value: 0 } },
    vertexShader: `varying vec2 v; void main(){ v = vec2(position.x / ${sw.toFixed(3)} + .5, position.y / ${sh.toFixed(3)} + .5); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform sampler2D a, b; uniform float e, on; varying vec2 v; void main(){ float y = v.y - e; vec3 c = y >= 0. ? texture2D(a, vec2(v.x, y)).rgb : texture2D(b, vec2(v.x, y + 1.)).rgb; gl_FragColor = vec4(mix(vec3(.02, .023, .04), c, on), 1.);
      #include <colorspace_fragment>
    }`,
  });
  flat(sw, sh, R - .065, scrM, half + .005);
  flat(.4, .115, .057, new THREE.MeshBasicMaterial({ color: '#000' }), half + .008).position.y = H / 2 - .19;
  flat(W - .05, H - .05, R - .025, backM, -half - .002, true);
  // camera island (seen from behind its left is our +x)
  const isl = new THREE.Group(); isl.rotation.y = Math.PI; isl.position.set(.31, 1.12, -half); g.add(isl);
  isl.add(extrude(roundRect(.74, .74, .2), .03, .025, bump, 20));
  const cyl = (r, h, m, x, y, z, seg = 40) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); c.rotation.x = Math.PI / 2; c.position.set(x, y, z); isl.add(c); };
  const blue = std({ color: '#15224f', roughness: .05, metalness: .4, clearcoat: 1, envMapIntensity: 1.4 });
  [[-.17, .17], [-.17, -.17], [.17, 0]].forEach(([x, y]) => { cyl(.145, .1, frameM, x, y, .06); cyl(.122, .105, glass, x, y, .06); cyl(.06, .109, blue, x, y, .06); });
  cyl(.045, .08, new THREE.MeshBasicMaterial({ color: '#e9e4d2' }), .19, .24, .03); cyl(.03, .08, glass, .19, -.24, .03);
  const kt = canvasTexture(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = BLUE; c.font = '900 210px Archivo, Arial Black, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('K', w / 2, h / 2 + 10); });
  const k = new THREE.Mesh(new THREE.PlaneGeometry(.46, .46), new THREE.MeshBasicMaterial({ map: kt, transparent: true, toneMapped: false }));
  k.rotation.y = Math.PI; k.position.set(0, -.05, -half - .006); g.add(k);
  const btn = (x, y, h) => g.add(capsule([x, y - h / 2], [x, y + h / 2], .022, frameM));
  btn(W / 2 + .004, .45, .34); btn(-W / 2 - .004, .85, .1); btn(-W / 2 - .004, .5, .2); btn(-W / 2 - .004, .17, .2);
  const texs = new Map(), io = x => x < .5 ? 8 * x ** 4 : 1 - Math.pow(-2 * x + 2, 4) / 2;
  const loader = new THREE.ImageBitmapLoader(); loader.setOptions({ imageOrientation: 'flipY' });
  // returns the texture when it is ready, and starts loading it otherwise
  const get = src => {
    if (!texs.has(src)) {
      texs.set(src, null);
      loader.load(src, bmp => {
        const t = new THREE.Texture(bmp); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true;
        g.userData.init(t); texs.set(src, t);
      }, undefined, () => {});
    }
    return texs.get(src);
  };
  g.userData.refresh = now => {
    const P = window.hubPhone; if (!P) return;
    const k = clamp((now - P.at) / 900), cur = get(P.src(P.i)); get(P.src(P.i + 1));
    const u = scrM.uniforms, prev = P.i > 0 && k < 1 ? get(P.src(P.i - 1)) : null;
    if (!cur) return;
    u.on.value = 1;
    if (prev) { u.a.value = prev; u.b.value = cur; u.e.value = io(k); } else { u.a.value = cur; u.b.value = cur; u.e.value = 0; }
  };
  g.userData.height = H;
  return g;
}

