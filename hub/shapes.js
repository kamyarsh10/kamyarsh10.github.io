// Particle shapes. Each one returns N points in a box of about 2 units, centred on 0.
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { tooth } from './objects.js';

const R = Math.random;

// sample the painted pixels of a canvas, with a little depth
function fromCanvas(cv, N, { depth = .16, unit, ox = .5, oy = .5 }) {
  const w = cv.width, h = cv.height, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, hit = [];
  for (let i = 3; i < d.length; i += 4) if (d[i] > 90) hit.push(i >> 2);
  const out = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const p = hit.length ? hit[(R() * hit.length) | 0] : 0;
    out[i * 3] = ((p % w) + R() - w * ox) / unit;
    out[i * 3 + 1] = -(((p / w) | 0) + R() - h * oy) / unit;
    out[i * 3 + 2] = (R() - .5) * depth;
  }
  return out;
}
const glyph = (draw, depth = .2) => N => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 320;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.strokeStyle = c.fillStyle = '#fff'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 9;
  draw(c);
  return fromCanvas(cv, N, { depth, unit: 160 });
};
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

export const shapes = {
  // loose field that fills the view between two figures
  stars: N => { const o = new Float32Array(N * 3); for (let i = 0; i < N; i++) { o[i * 3] = (R() - .5) * 5; o[i * 3 + 1] = (R() - .5) * 3; o[i * 3 + 2] = (R() - .5) * 2.4; } return o; },
  // a rolling floor of light (the shader lifts it in waves)
  wave: N => { const o = new Float32Array(N * 3), n = Math.ceil(Math.sqrt(N * 2.4)), m = Math.ceil(N / n); for (let i = 0; i < N; i++) { o[i * 3] = ((i % n) / n - .5) * 4.4; o[i * 3 + 1] = 0; o[i * 3 + 2] = (((i / n) | 0) / m - .5) * 2.6; } return o; },
  galaxy: N => {
    const o = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const r = .14 + Math.pow(R(), .75) * .95, arm = (i % 4) / 4 * Math.PI * 2, th = arm + Math.log(r * 8) * 2.6 + (R() + R() - 1) * .42;
      o[i * 3] = Math.cos(th) * r; o[i * 3 + 1] = (R() - .5) * .09 * r; o[i * 3 + 2] = Math.sin(th) * r;
    }
    return o;
  },
  tooth: N => {
    const m = tooth(), s = new MeshSurfaceSampler(m).build(), v = new THREE.Vector3(), o = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { s.sample(v); o[i * 3] = v.x * .72; o[i * 3 + 1] = v.y * .72; o[i * 3 + 2] = v.z * .72; }
    m.geometry.dispose();
    return o;
  },
  phone: glyph(c => {
    c.lineWidth = 11; rr(c, 86, 12, 148, 296, 30); c.stroke();
    rr(c, 132, 26, 56, 13, 7); c.fill();
    rr(c, 106, 58, 108, 92, 10); c.fill();
    c.lineWidth = 7; [172, 194, 216].forEach((y, i) => { c.beginPath(); c.moveTo(110, y); c.lineTo([208, 190, 150][i], y); c.stroke(); });
    rr(c, 106, 246, 108, 34, 17); c.fill();
  }),
  browser: glyph(c => {
    c.lineWidth = 8; rr(c, 8, 48, 304, 224, 18); c.stroke();
    c.lineWidth = 5; c.beginPath(); c.moveTo(10, 88); c.lineTo(310, 88); c.stroke();
    [32, 54, 76].forEach(x => { c.beginPath(); c.arc(x, 68, 6, 0, 7); c.fill(); });
    rr(c, 32, 112, 130, 26, 5); c.fill(); rr(c, 32, 150, 96, 26, 5); c.fill();
    rr(c, 32, 204, 78, 32, 16); c.fill();
    c.lineWidth = 6; rr(c, 188, 112, 100, 128, 12); c.stroke();
    c.beginPath(); c.moveTo(194, 222); c.lineTo(226, 176); c.lineTo(250, 206); c.lineTo(264, 192); c.lineTo(284, 222); c.stroke();
  }),
  key: glyph(c => {
    c.lineWidth = 26; c.beginPath(); c.arc(84, 160, 56, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(142, 160); c.lineTo(300, 160); c.moveTo(286, 160); c.lineTo(286, 214); c.moveTo(236, 160); c.lineTo(236, 202); c.stroke();
  }),
  euro: glyph(c => {
    c.lineWidth = 34; c.beginPath(); c.arc(190, 160, 112, -.82, .82, true); c.stroke();
    c.lineWidth = 24; c.beginPath(); c.moveTo(34, 134); c.lineTo(206, 134); c.moveTo(34, 188); c.lineTo(192, 188); c.stroke();
  }, .34),
  grid: glyph(c => { for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { c.lineWidth = 7; rr(c, 14 + x * 102, 34 + y * 88, 88, 70, 9); c.stroke(); rr(c, 26 + x * 102, 48 + y * 88, 44, 12, 4); c.fill(); rr(c, 26 + x * 102, 70 + y * 88, 64, 20, 4); c.fill(); } }),
  caret: glyph(c => { c.lineWidth = 8; rr(c, 10, 104, 300, 112, 22); c.stroke(); c.font = '900 78px Archivo, Arial, sans-serif'; c.textBaseline = 'middle'; c.fillText('Aa', 38, 164); c.fillRect(160, 124, 11, 74); }),
  chat: glyph(c => {
    c.lineWidth = 22; c.beginPath(); c.arc(166, 152, 122, 2.45, 2.05); c.stroke();
    c.beginPath(); c.moveTo(72, 230); c.lineTo(38, 292); c.lineTo(110, 261); c.stroke();
    // handset
    c.lineWidth = 30; c.beginPath(); c.arc(206, 106, 92, 1.95, 2.8); c.stroke();
    c.lineWidth = 38; c.beginPath(); c.moveTo(120, 112); c.lineTo(126, 128); c.moveTo(196, 196); c.lineTo(212, 204); c.stroke();
  }),
  insta: glyph(c => { c.lineWidth = 22; rr(c, 28, 28, 264, 264, 74); c.stroke(); c.beginPath(); c.arc(160, 160, 62, 0, 7); c.stroke(); c.beginPath(); c.arc(234, 86, 15, 0, 7); c.fill(); }),
  mail: glyph(c => { c.lineWidth = 18; rr(c, 16, 66, 288, 188, 24); c.stroke(); c.beginPath(); c.moveTo(30, 86); c.lineTo(160, 178); c.lineTo(290, 86); c.stroke(); }),
};

// a word, sized so that it is 2 units wide (and never taller than 2 * maxH)
export function word(text, N, maxH = .34) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true });
  const set = px => { c.font = `900 ${px}px Archivo, Arial Black, sans-serif`; try { c.fontStretch = 'extra-condensed'; } catch (e) {} c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; };
  cv.width = 1400; set(300);
  const px = Math.min(1380 / c.measureText(text).width * 300, 1400 * maxH * 1.2);
  cv.height = Math.ceil(px * 1.1); set(px);
  c.fillText(text, 700, cv.height / 2);
  return fromCanvas(cv, N, { depth: .05, unit: 700 });
}
// the wordmark, letter for letter on top of the DOM one: boxes are in px, relative to the mark
export function markShape(el, N) {
  const W = el.offsetWidth, H = el.offsetHeight, k = Math.min(1, 1400 / W), cv = document.createElement('canvas');
  cv.width = Math.ceil(W * k); cv.height = Math.ceil(H * k);
  const c = cv.getContext('2d', { willReadFrequently: true }), fs = parseFloat(getComputedStyle(el).fontSize) * k;
  c.font = `900 ${fs}px Archivo, Arial Black, sans-serif`; try { c.fontStretch = 'extra-condensed'; } catch (e) {}
  c.fillStyle = '#fff';
  const probe = document.createElement('b'); probe.style.cssText = 'display:inline-block;width:0;height:0';
  el.children[0].append(probe); const base = (probe.offsetTop + probe.offsetHeight) * k; probe.remove();
  [...el.children].forEach(i => { const t = i.textContent, w = c.measureText(t).width || 1; c.save(); c.translate(i.offsetLeft * k, base); c.scale(i.offsetWidth * k / w, 1); c.fillText(t, 0, 0); c.restore(); });
  return fromCanvas(cv, N, { depth: .06, unit: cv.width / 2 });
}
