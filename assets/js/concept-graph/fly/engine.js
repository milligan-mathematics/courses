// Engine: renderer, first-person controls, tweens, and the shared building blocks (arrows, grids, signs, sky).
// Math coordinates are (x, y, z) with z up, as in class. M() converts them to three.js coordinates.
import * as THREE from '../three.module.min.js';
import { isTouch } from './touch.js';
export { THREE };

export const COL = {
  u: 0xff8a3d, v: 0x39c6dc, w: 0x3ddc97, gold: 0xffc857, white: 0xf4f1ea, red: 0xff5d5d,
  violet: 0xb79cff, dim: 0x6f7690, stone: 0x59607c,
};
export const css = c => '#' + c.toString(16).padStart(6, '0');
export const M = (x, y, z = 0, s = 1) => new THREE.Vector3(x * s, z * s, -y * s);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = t => t * t * (3 - 2 * t);
export const outCubic = t => 1 - Math.pow(1 - t, 3);
const FONT = '"Libre Franklin","Franklin Gothic Medium","Segoe UI",sans-serif';

// Seeded random numbers, so every visit (and every test) sees the same world.
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ---------- text: one token format, drawn on signs (canvas) or in the HUD (HTML) ----------
   A string, with *bold* for vectors, or {m: [[...], ...]} for a matrix. '\n' breaks a line. */
export const num = x => { const r = Math.round(x * 100) / 100; return String(Object.is(r, -0) ? 0 : r).replace('-', '\u2212'); };
export const col = (...a) => ({ m: a.map(x => [x]) });
const cell = x => typeof x === 'number' ? num(x) : x;

export function toHTML(tokens) {
  return (Array.isArray(tokens) ? tokens : [tokens]).map(t => {
    if (t.m) return `<span class="mat" style="grid-template-columns:repeat(${t.m[0].length},auto)">${t.m.map(r => r.map(x => `<span>${cell(x)}</span>`).join('')).join('')}</span>`;
    return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*(.+?)\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  }).join('');
}

function layout(ctx, tokens, size, maxW) {
  const lines = [[]]; let w = 0;
  const push = it => { // break lines only at spaces, so A*x* stays in one piece
    let l = lines[lines.length - 1];
    if (w + it.w > maxW && l.length && it.t !== ' ') { let k = l.length; while (k > 0 && l[k - 1].t !== ' ') k--; const tail = k ? l.splice(k) : []; l = tail; lines.push(l); w = tail.reduce((a, i) => a + i.w, 0); }
    l.push(it); w += it.w;
  };
  for (const t of Array.isArray(tokens) ? tokens : [tokens]) {
    if (t.m) {
      ctx.font = `600 ${size * 0.92}px ${FONT}`;
      const cols = t.m[0].map((_, j) => Math.max(...t.m.map(r => ctx.measureText(cell(r[j])).width)));
      push({ m: t.m, cols, w: cols.reduce((a, b) => a + b, 0) + size * (0.9 + 0.55 * (cols.length - 1)), h: t.m.length * size * 1.12 });
      continue;
    }
    t.split(/(\n|\*.+?\*|\s+)/).filter(s => s).forEach(s => {
      if (s === '\n') { lines.push([]); w = 0; return; }
      const bold = /^\*.+\*$/.test(s), txt = bold ? s.slice(1, -1) : s.replace(/\s+/, ' ');
      ctx.font = `${bold ? 800 : 500} ${size}px ${FONT}`;
      push({ t: txt, bold, w: ctx.measureText(txt).width, h: size * 1.3 });
    });
  }
  return lines.map(items => {
    while (items.length && items[items.length - 1].t === ' ') items.pop();
    return { items, w: items.reduce((a, i) => a + i.w, 0), h: Math.max(size * 1.3, ...items.map(i => i.h)) };
  });
}

function paintLine(ctx, l, x, cy, s) { // one laid-out line of text and matrices, starting at x and centered on cy
  for (const it of l.items) {
    if (it.m) {
      const h = it.h, x0 = x + s * 0.12, x1 = x + it.w - s * 0.12, k = s * 0.16;
      ctx.lineWidth = s * 0.07; ctx.beginPath();
      ctx.moveTo(x0 + k, cy - h / 2); ctx.lineTo(x0, cy - h / 2); ctx.lineTo(x0, cy + h / 2); ctx.lineTo(x0 + k, cy + h / 2);
      ctx.moveTo(x1 - k, cy - h / 2); ctx.lineTo(x1, cy - h / 2); ctx.lineTo(x1, cy + h / 2); ctx.lineTo(x1 - k, cy + h / 2); ctx.stroke();
      ctx.font = `600 ${s * 0.92}px ${FONT}`; ctx.textAlign = 'center';
      it.m.forEach((r, i) => { let cx = x + s * 0.45; r.forEach((v, j) => { ctx.fillText(cell(v), cx + it.cols[j] / 2, cy + (i - (it.m.length - 1) / 2) * s * 1.12 + s * 0.05); cx += it.cols[j] + s * 0.55; }); });
    } else {
      ctx.font = `${it.bold ? 800 : 500} ${s}px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(it.t, x, cy + s * 0.05);
    }
    x += it.w;
  }
}
// Left-aligned text for the whiteboard.
export function measureText(ctx, tokens, size) { const l = layout(ctx, tokens, size, 1e9); return [Math.max(...l.map(q => q.w)), l.reduce((a, q) => a + q.h, 0)]; }
export function drawText(ctx, tokens, x, y, size, color) { ctx.save(); ctx.fillStyle = ctx.strokeStyle = color; ctx.textBaseline = 'middle'; for (const l of layout(ctx, tokens, size, 1e9)) { paintLine(ctx, l, x, y + l.h / 2, size); y += l.h; } ctx.restore(); }

// A sign. `width` is in meters; the height follows from the text. Returns a Mesh, or a Sprite when billboard is set.
export function sign(tokens, { size = 0.32, maxW = 6, color = '#f4f1ea', bg = 'rgba(10,13,28,0.82)', edge = null, billboard = false, pad = 0.55, px = 96, depthTest = true } = {}) {
  const s = Math.min(px, 96), scale = s / size, cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  const lines = layout(ctx, tokens, s, maxW * scale), p = s * pad;
  const W = Math.ceil(Math.max(...lines.map(l => l.w)) + 2 * p), H = Math.ceil(lines.reduce((a, l) => a + l.h, 0) + 2 * p * 0.8);
  cv.width = Math.min(W, 4096); cv.height = Math.min(H, 4096);
  if (bg) { ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(3, 3, W - 6, H - 6, s * 0.35); ctx.fill(); }
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.roundRect(4, 4, W - 8, H - 8, s * 0.35); ctx.stroke(); }
  ctx.fillStyle = ctx.strokeStyle = color; ctx.textBaseline = 'middle';
  let y = p * 0.8;
  for (const l of lines) {
    paintLine(ctx, l, (W - l.w) / 2, y + l.h / 2, s);
    y += l.h;
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const w = W / scale, h = H / scale;
  let o;
  if (billboard) { o = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest, fog: false })); o.scale.set(w, h, 1); }
  else o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  o.userData.size = [w, h]; o.renderOrder = 5;
  return o;
}

/* ---------- geometry with the light baked in, so nothing in the game needs real lights ---------- */
const SUN = new THREE.Vector3(0.45, 0.8, 0.35).normalize();
export function bake(geo, color, { lo = 0.34, tint = 0x5a6cff, amt = 0.16 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals();
  const n = g.attributes.normal, c = new THREE.Color(color), t = new THREE.Color(tint), out = new Float32Array(n.count * 3), k = new THREE.Color(), v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) {
    v.fromBufferAttribute(n, i); const d = Math.max(0, v.dot(SUN)), b = Math.max(0, -v.dot(SUN));
    k.copy(c).multiplyScalar(lo + (1 - lo) * d).lerp(t, amt * b); k.toArray(out, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3)); g.deleteAttribute('uv');
  return g;
}
export function merge(list) {
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'color']) {
    const n = list.reduce((a, x) => a + x.attributes[name].count, 0), arr = new Float32Array(n * 3); let o = 0;
    for (const x of list) { arr.set(x.attributes[name].array, o); o += x.attributes[name].array.length; }
    g.setAttribute(name, new THREE.BufferAttribute(arr, 3));
  }
  return g;
}
export const solid = (opt = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, ...opt });
export const glowMat = (color, opacity = 1, opt = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...opt });
export const at = (geo, x, y, z, ry = 0) => { if (ry) geo.rotateY(ry); geo.translate(x, y, z); return geo; };

let glowTex = null;
export function glow(color, size = 2, opacity = 0.8) {
  if (!glowTex) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); glowTex = new THREE.CanvasTexture(cv); glowTex.userData = { keep: true };
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.setScalar(size); return s;
}

const UP = new THREE.Vector3(0, 1, 0);
export class Arrow extends THREE.Group {
  constructor(color, { r = 0.07, ghost = false } = {}) {
    super(); this.r = r;
    const mk = (geo, mat) => { const m = new THREE.Mesh(geo, mat); this.add(m); return m; };
    const body = ghost ? glowMat(color, 0.35) : new THREE.MeshBasicMaterial({ color, fog: false });
    this.shaft = mk(new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0), body);
    this.head = mk(new THREE.ConeGeometry(1, 1, 16).translate(0, 0.5, 0), body);
    this.halo = mk(new THREE.CylinderGeometry(1, 1, 1, 12, 1, true).translate(0, 0.5, 0), glowMat(color, ghost ? 0.05 : 0.09));
    this.spark = glow(color, r * 14, ghost ? 0.25 : 0.7); this.add(this.spark);
  }
  set(from, to) {
    const d = to.clone().sub(from), L = d.length(); this.visible = L > 1e-3; if (!this.visible) return this;
    this.position.copy(from); this.quaternion.setFromUnitVectors(UP, d.divideScalar(L));
    const r = this.r, h = Math.min(r * 5, L * 0.45), s = L - h;
    this.shaft.scale.set(r, s, r); this.halo.scale.set(r * 1.9, L * 0.98, r * 1.9);
    this.head.scale.set(r * 2.4, h, r * 2.4); this.head.position.y = s; this.spark.position.y = L;
    return this;
  }
}
export function tube(a, b, color, r = 0.04, opacity = 1) { // a straight glowing rod
  const g = new THREE.Group(), core = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, fog: false }));
  const halo = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, 0.5, 0), glowMat(color, 0.1 * opacity));
  g.add(core, halo);
  g.setEnds = (p, q) => { const d = q.clone().sub(p), L = Math.max(d.length(), 1e-4); g.position.copy(p); g.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); core.scale.set(r, L, r); halo.scale.set(r * 2.3, L, r * 2.3); return g; };
  g.setColor = c => { core.material.color.set(c); halo.material.color.set(c); };
  return g.setEnds(a, b);
}

// An endless-looking coordinate grid. Lines are drawn in the shader; `inv` turns local math coordinates into lattice coordinates.
export function grid({ size = 160, unit = 1, colorA = COL.u, colorB = COL.v, fade = 45, alpha = 0.75, floor = 0x0b1026, floorA = 0.55 } = {}) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { inv: { value: new THREE.Matrix3() }, unit: { value: unit }, ca: { value: new THREE.Color(colorA) }, cb: { value: new THREE.Color(colorB) }, cf: { value: new THREE.Color(floor) }, fa: { value: floorA }, eye: { value: new THREE.Vector3() }, fade: { value: fade }, reveal: { value: 1e4 }, alpha: { value: alpha }, pulse: { value: -1 }, origin: { value: new THREE.Vector3() } },
    vertexShader: `uniform mat3 inv; uniform float unit; varying vec2 vL; varying vec3 vW;
      void main(){ vec2 m = vec2(position.x, -position.z) / unit; vL = (inv * vec3(m, 0.)).xy; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 ca, cb, cf, eye, origin; uniform float fade, reveal, alpha, fa, pulse; varying vec2 vL; varying vec3 vW;
      float line(float x, float w){ float d = max(fwidth(x), 1e-5), a = abs(fract(x - .5) - .5); float t = 1. - smoothstep(d * w, d * (w + 1.2), a); return t * (1. - smoothstep(.35, .9, d)); }
      float axis(float x, float w){ float d = max(fwidth(x), 1e-5); return 1. - smoothstep(d * w, d * (w + 1.5), abs(x)); }
      void main(){ float r = distance(vW, origin), e = distance(vW, eye);
        float f = exp(-pow(e / fade, 2.)) * smoothstep(reveal, reveal - 3., r); if (f < .004) discard;
        float a = line(vL.y, .7), b = line(vL.x, .7), m = .35 * max(line(vL.x * 2., .3), line(vL.y * 2., .3)) * exp(-e * .12);
        float ax = axis(vL.y, 1.8), bx = axis(vL.x, 1.8);
        vec3 c = cf * fa; c = mix(c, (ca + cb) * .35, m); c = mix(c, ca, a * .75); c = mix(c, cb, b * .75); c = mix(c, ca * 1.25, ax); c = mix(c, cb * 1.25, bx);
        float k = max(max(a, b) * .8, max(max(ax, bx), max(m, fa)));
        float ring = exp(-pow((r - reveal + 3.) * .5, 2.)) + (pulse >= 0. ? .8 * exp(-pow((r - pulse) * .45, 2.)) : 0.); c += ring * vec3(1., .85, .6); k = max(k, ring);
        gl_FragColor = vec4(c, k * f * alpha);
        #include <colorspace_fragment>
      }`,
  });
  const g = new THREE.PlaneGeometry(size, size, 1, 1).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, mat); m.frustumCulled = false;
  m.setBasis = (a, b) => { const d = a[0] * b[1] - a[1] * b[0]; mat.uniforms.inv.value.set(b[1] / d, -b[0] / d, 0, -a[1] / d, a[0] / d, 0, 0, 0, 1); return m; };
  m.u = mat.uniforms; return m;
}

export class Sky extends THREE.Group {
  constructor() {
    super();
    const u = this.u = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, t: { value: 0 }, aur: { value: 0 }, sun: { value: 0 }, ca: { value: new THREE.Color(0x39c6dc) }, cb: { value: new THREE.Color(0xb79cff) } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: u,
      vertexShader: 'varying vec3 d; void main(){ d = position / 400.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 top, mid, bot, ca, cb; uniform float t, aur, sun; varying vec3 d;
        void main(){ vec3 n = normalize(d); float h = n.y; vec3 c = h > 0. ? mix(mid, top, pow(h, .55)) : mix(mid, bot, pow(-h, .45));
          if (aur > .01 && h > -.05) { float x = atan(n.x, n.z); float w = sin(x * 3. + t * .11 + sin(x * 5. - t * .07) * .8), v = sin(x * 7. - t * .16 + w * 1.6);
            float band = exp(-pow((h - .32 - .1 * w) * 5.5, 2.)) * (.55 + .45 * v); float ray = .75 + .25 * sin(x * 60. + v * 5.); c += aur * band * ray * mix(ca, cb, clamp(h * 2.2 + .3 * w, 0., 1.)) * .6 * smoothstep(-.05, .16, h); }
          if (sun > .01) { float s = max(0., dot(n, normalize(vec3(.4, .16, -.9)))); c += sun * (vec3(1., .62, .3) * pow(s, 9.) * .5 + vec3(1., .9, .7) * pow(s, 400.) * 1.5); }
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }` }));
    this.dome.renderOrder = -10; this.dome.frustumCulled = false; this.add(this.dome);
    const r = rng(7), n = 1700, p = new Float32Array(n * 3), c = new Float32Array(n * 3), k = new THREE.Color();
    for (let i = 0; i < n; i++) { const z = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - z * z); p.set([q * Math.cos(a) * 380, z * 380, q * Math.sin(a) * 380], i * 3); k.setHSL(r() < 0.5 ? 0.08 : 0.6, 0.6, 0.55 + 0.4 * r()).multiplyScalar(0.25 + 0.75 * Math.pow(r(), 2)).toArray(c, i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.stars.renderOrder = -9; this.stars.frustumCulled = false; this.add(this.stars);
  }
  look({ top, mid, bot, aurora = 0, sun = 0, stars = 1, ca = 0x39c6dc, cb = 0xb79cff }) { const u = this.u; u.top.value.set(top); u.mid.value.set(mid); u.bot.value.set(bot); u.aur.value = aurora; u.sun.value = sun; u.ca.value.set(ca); u.cb.value.set(cb); this.stars.material.opacity = stars; }
}

export function dots(n, { color = 0xffffff, size = 0.12, opacity = 0.9 } = {}) { // a cloud of soft points; write into .p then call .touch()
  glow(0xffffff); const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, color, size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  m.frustumCulled = false; m.p = p; m.touch = () => { g.attributes.position.needsUpdate = true; }; return m;
}

/* ---------- the engine ---------- */
export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x05060d);
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.FogExp2(0x05060d, 0.012);
    this.camera = new THREE.PerspectiveCamera(72, 1, 0.08, 900); this.camera.rotation.order = 'YXZ';
    this.sky = new Sky(); this.scene.add(this.sky);
    this.p = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, eye: 1.6 };
    this.keys = new Set(); this.stick = { x: 0, y: 0 }; this.paused = true; this.frozen = false; this.sens = 1; this.invert = false; this.gentle = false;
    this.tweens = []; this.time = 0; this.draws = 0; this.level = null; this.target = null; this.shake = 0; this.quality = 1; this.acc = [];
    this.onAction = () => {}; this.onLockLost = () => {};
    this.resize(); addEventListener('resize', () => this.resize());
    this.inputs();
    this.lost = false;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; document.getElementById('lost').hidden = false; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; document.getElementById('lost').hidden = true; });
    let last = 0; const loop = t => { requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000 || 0.016), raw = t - last; last = t; if (this.lost || document.hidden) return; this.adapt(raw); this.step(dt); this.render(); };
    requestAnimationFrame(loop);
  }
  resize() {
    const w = innerWidth, h = innerHeight; // never draw more than about 2 million pixels: laptop graphics chips thank us
    const cap = Math.sqrt(2.0e6 / (w * h)); this.ratio = Math.min(devicePixelRatio || 1, cap, 2) * this.quality;
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.baseFov = w < h ? 84 : 72; this.camera.fov = this.baseFov; this.camera.updateProjectionMatrix();
  }
  adapt(ms) { // if frames run slow for a while, lower the resolution a notch
    if (ms > 250 || this.paused) return; this.acc.push(ms); if (this.acc.length < 90) return;
    const s = this.acc.sort((a, b) => a - b)[45]; this.acc = [];
    if (s > 27 && this.quality > 0.5) { this.quality *= 0.85; this.resize(); }
  }
  inputs() {
    const cv = this.canvas, live = () => !this.paused;
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (live() && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(e.key)) e.preventDefault();
      if (e.repeat) return; this.keys.add(e.code); this.onAction(k, e);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    const turn = (dx, dy, k) => { if (!live()) return; this.lookBy(-dx * k * this.sens, -dy * k * this.sens * (this.invert ? -1 : 1)); };
    document.addEventListener('mousemove', e => { if (document.pointerLockElement === cv && Math.abs(e.movementX) < 400) turn(e.movementX, e.movementY, 0.0021); });
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== cv && this.locked) { this.locked = false; this.onLockLost(); } else this.locked = document.pointerLockElement === cv; });
    const touches = new Map(); let moved = 0;
    cv.addEventListener('pointerdown', e => {
      if (!live()) return; touches.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, stick: e.pointerType === 'touch' && e.clientX < innerWidth * 0.42 }); moved = 0;
      try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ }
      if (e.pointerType === 'mouse') { if (this.locked) this.onAction('click', e); else this.lock(); }
    });
    cv.addEventListener('pointermove', e => {
      const t = touches.get(e.pointerId); if (!t || this.locked) return;
      if (t.stick) { const r = 55; this.stick.x = clamp((e.clientX - t.x0) / r, -1, 1); this.stick.y = clamp((e.clientY - t.y0) / r, -1, 1); }
      else { moved += Math.abs(e.clientX - t.x); turn(e.clientX - t.x, e.clientY - t.y, e.pointerType === 'touch' ? 0.0052 : 0.0034); }
      t.x = e.clientX; t.y = e.clientY;
    });
    const up = e => { const t = touches.get(e.pointerId); if (t?.stick) this.stick.x = this.stick.y = 0; touches.delete(e.pointerId); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  lock() { if (isTouch() || !this.canvas.requestPointerLock) return; try { const r = this.canvas.requestPointerLock(); r?.catch?.(() => {}); } catch { /* dragging still works */ } }
  unlock() { this.locked = false; if (document.pointerLockElement) document.exitPointerLock(); }
  lookBy(dy, dp) { if (this.frozen && !this.level?.lookWhileFrozen) return; this.p.yaw += dy; this.p.pitch = clamp(this.p.pitch + dp, -1.5, 1.5); }
  // Direction of the gaze as a math vector (x, y, z), length 1.
  gaze() { const c = Math.cos(this.p.pitch); return [-Math.sin(this.p.yaw) * c, Math.cos(this.p.yaw) * c, Math.sin(this.p.pitch)]; }
  faceDir(v) { const L = Math.hypot(v.x, v.y, v.z) || 1; this.p.yaw = Math.atan2(-v.x, -v.z); this.p.pitch = Math.asin(clamp(v.y / L, -1, 1)); }
  tween(dur, fn, ease = smooth) { const owner = this.level; return new Promise(res => { this.tweens.push({ t: 0, dur, fn, ease, res, owner }); }); }
  wait(s) { return this.tween(s, () => {}); }
  newScene() { for (const w of this.tweens) w.old = true; } // whatever was moving the player before the scene changed may finish, but it may not move the player any more

  setLevel(level) {
    if (this.level) { this.scene.remove(this.level.group); dispose(this.level.group); }
    this.tweens = []; this.level = level; this.target = null; this.frozen = false; this.shake = 0; this.camera.fov = this.baseFov; this.camera.near = 0.08; this.camera.far = 900; this.camera.updateProjectionMatrix();
    this.p.vel.set(0, 0, 0); this.scene.add(level.group); this.scene.fog.color.set(level.sky.fog ?? level.sky.mid); this.scene.fog.density = level.sky.density ?? 0.012; this.sky.look(level.sky);
    this.p.pos.copy(level.start.pos); this.p.yaw = level.start.yaw ?? 0; this.p.pitch = level.start.pitch ?? 0; this.p.eye = level.eye ?? 1.6;
  }
  wish() {
    const k = this.keys, f = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0) - this.stick.y, s = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0) + this.stick.x;
    const p = this.p, cp = this.level.flight ? Math.cos(p.pitch) : 1, sp = this.level.flight ? Math.sin(p.pitch) : 0;
    const d = new THREE.Vector3(-Math.sin(p.yaw) * cp * f + Math.cos(p.yaw) * s, sp * f, -Math.cos(p.yaw) * cp * f - Math.sin(p.yaw) * s);
    if (d.lengthSq() > 1) d.normalize(); return d;
  }
  step(dt) {
    this.time += dt; this.sky.u.t.value = this.time;
    const L = this.level; if (!L) return;
    if (this.paused) { this.place(); return; }
    const k = this.keys, a = 1.9 * dt; this.lookBy(((k.has('ArrowLeft') ? 1 : 0) - (k.has('ArrowRight') ? 1 : 0)) * a, ((k.has('ArrowUp') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0)) * a);
    for (const w of [...this.tweens]) { w.t += dt; const x = Math.min(1, w.t / w.dur), p = this.p, was = w.old && [p.pos.clone(), p.yaw, p.pitch, p.eye]; w.fn(w.ease(x)); if (was) { p.pos.copy(was[0]); [, p.yaw, p.pitch, p.eye] = was; } if (x >= 1) { this.tweens.splice(this.tweens.indexOf(w), 1); if (w.owner === this.level) w.res(); } }
    if (this.level !== L) return;
    const d = this.frozen ? new THREE.Vector3() : this.wish(); this.tried = d.lengthSq() > 0.04;
    const run = k.has('ShiftLeft') || k.has('ShiftRight') ? 1.8 : 1; this.p.vel.lerp(d.multiplyScalar((L.speed ?? 6) * run), 1 - Math.exp(-dt * 10));
    if (this.p.vel.lengthSq() > 1e-6 && !this.frozen) L.move(this.p.pos, this.p.vel.clone().multiplyScalar(dt), this);
    L.update(dt, this.time); if (this.level !== L) return;
    this.place(); this.pick();
  }
  place() {
    const p = this.p, c = this.camera; c.position.copy(p.pos); c.position.y += p.eye; c.rotation.set(p.pitch, p.yaw, 0);
    if (this.shake > 0.001 && !this.gentle) { c.rotation.z = Math.sin(this.time * 41) * 0.012 * this.shake; c.position.y += Math.sin(this.time * 53) * 0.05 * this.shake; }
    this.level?.camera?.(c); c.updateMatrixWorld(); this.sky.position.copy(c.position);
  }
  pick() { // the nearest usable thing roughly in front of the player
    const c = this.camera, f = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion); let best = null, score = 1e9;
    if (!this.frozen || this.level.pickWhileFrozen) for (const it of this.level.items) {
      if (it.off || (it.when && !it.when())) continue; const o = (typeof it.pos === 'function' ? it.pos() : it.pos).clone().sub(c.position), r = o.length();
      if (it.always) { if (score > 1e6) { best = it; score = 1e6; } continue; }
      if (it.aim) { const a = Math.acos(clamp(o.dot(f) / r, -1, 1)); if (a < it.aim && a * 10 < score) { best = it; score = a * 10; } continue; }
      if (r > (it.r ?? 4)) continue; const cos = o.dot(f) / r; if (cos < 0.45 && r > 2.2) continue;
      const s = r * (1.6 - cos); if (s < score) { best = it; score = s; }
    }
    this.target = best;
  }
  render() { this.renderer.render(this.scene, this.camera); this.draws++; }
}

export function dispose(root) {
  root.traverse(o => { o.geometry?.dispose?.(); if (o.isInstancedMesh) o.dispose(); for (const m of [].concat(o.material ?? [])) { if (m.map && !m.map.userData?.keep) m.map.dispose(); m.dispose(); } });
}
