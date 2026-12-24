// Chapter 13. A lavender plain with lamps, beams and huge panes of glass. Lines are beams you ride; planes are glass you steer by its normal vector.
// Units: 1 math unit is U = 2 meters, and z = 0 is the ground.
import { Level, THREE, COL, css, M, clamp, wordGate, stone, pick, int, cross, dot } from '../common.js';
import { Arrow, glow, sign, tube, col, num, rng, dots, grid, bake, merge, solid, at } from '../engine.js';
import { Dials } from '../dials.js';

const U = 2, P = a => M(a[0], a[1], a[2] ?? 0, U), UP = new THREE.Vector3(0, 1, 0), C2 = [COL.u, COL.v], HUES = [0xff7aa8, 0xffb35c, 0xffe27a, 0x7ee0a8, 0x62cdf0, 0xa58cff];
const plus = (a, b, t = 1) => a.map((x, i) => x + t * b[i] || 0), len = a => Math.hypot(...a), gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a), low = v => { const g = v.reduce(gcd, 0) || 1; return v.map(x => x / g || 0); };
const zero = v => v.every(x => x === 0), par = (a, b) => zero(cross(a, b)), pt = a => `(${a.map(num).join(', ')})`, eq = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
const inBox = p => p.every(Number.isInteger) && Math.abs(p[0]) <= 5 && p[1] >= -1 && p[1] <= 7 && p[2] >= 0 && p[2] <= 5;
const flatGap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// side([2, -1, 3], ['x', 'y', 'z']) is "2x − y + 3z"
const side = (cs, names) => { let s = ''; cs.forEach((c, i) => { if (!c) return; s += (s ? (c < 0 ? ' − ' : ' + ') : (c < 0 ? '−' : '')) + (Math.abs(c) === 1 && names[i] ? '' : num(Math.abs(c))) + names[i]; }); return s || '0'; };
const XYZ = ['x', 'y', 'z'], plane = (n, d) => `${side(n, XYZ)} = ${num(d)}`;
// How two lines sit: where p1 + t d1 and p2 + s d2 meet, or that they are parallel or skew.
export function two(p1, d1, p2, d2) {
  const n = cross(d1, d2), w = plus(p2, p1, -1), q = dot(n, n); if (!q) return { type: par(w, d1) ? 'same' : 'parallel' };
  const t = dot(cross(w, d2), n) / q, s = dot(cross(w, d1), n) / q; return { type: dot(w, n) === 0 ? 'meet' : 'skew', t, s, at: plus(p1, d1, t) };
}

const KINDS = [null, ['aim', 'part', 'norm', 'aim', 'part'], ['plane3', 'hit', 'two', 'plane3', 'two'], ['shift', 'drones', 'foot', 'shift', 'drones']];
export function gen(tier, r, k) {
  const kind = KINDS[tier][(k - 1) % 5], box = () => [int(r, -5, 5), int(r, -1, 7), int(r, 0, 5)], dir = (m = 3) => [int(r, -m, m), int(r, -m, m), int(r, -2, 2)], some = (v, n) => v.filter(x => x).length >= n;
  for (;;) {
    if (kind === 'aim') { const p = box(), q = box(), d = plus(q, p, -1); if (!some(d, 2) || flatGap(p, q) < 3 || Math.max(...low(d).map(Math.abs)) > 6) continue; return { kind, p, q, d: low(d) }; }
    if (kind === 'part') { const n = int(r, 2, 4), m = int(r, 1, n - 1), w = dir(3), p = box(), q = plus(p, w, n); if (gcd(m, n) > 1 || !some(w, 2) || !inBox(q) || flatGap(p, q) < 3) continue; return { kind, p, q, m, n, ans: plus(p, w, m) }; }
    if (kind === 'norm') { const n = [int(r, -4, 4), int(r, -4, 4), int(r, -4, 4)], c = [int(r, -1, 1), int(r, 1, 4), int(r, 1, 2)], j = int(r, -1, 2); if (!some(n, 2) || n.reduce(gcd, 0) !== 1 || (j >= 0 && !n[j])) continue; return { kind, n, d: dot(n, c), c, j }; } // j: the letter written on the right-hand side (-1: none)
    if (kind === 'plane3') { const a = [box(), box(), box()], N = cross(plus(a[1], a[0], -1), plus(a[2], a[0], -1)); if (zero(N)) continue; const n = low(N), d = dot(n, a[0]); if (!some(n, 2) || Math.max(...n.map(Math.abs)) > 4 || Math.abs(d) > 12 || [[0, 1], [0, 2], [1, 2]].some(([i, j]) => flatGap(a[i], a[j]) < 2)) continue; return { kind, pts: a, n, d }; }
    if (kind === 'hit') { const p = box(), d = dir(2), t = int(r, 2, 4), n = dir(3), h = plus(p, d, t); if (!some(d, 2) || !some(n, 2) || !dot(n, d) || !inBox(h) || flatGap(p, h) < 2 || n.reduce(gcd, 0) !== 1 || d.reduce(gcd, 0) !== 1) continue; return { kind, p, d, n, c: dot(n, h), t, ans: h }; }
    if (kind === 'two') {
      const type = pick(r, ['meet', 'meet', 'meet', 'skew', 'skew', 'parallel']), d1 = dir(3), f = pick(r, [-1, 1, 2, -2]), d2 = type === 'parallel' ? d1.map(x => x * f || 0) : dir(3), t = int(r, 1, 3), s = pick(r, [-2, -1, 1, 2, 3]), h = box(), p1 = plus(h, d1, -t); let p2 = plus(h, d2, -s);
      if (type === 'parallel') p2 = plus(p1, dir(3)); else if (d1[0] * d2[1] === d1[1] * d2[0] || t === s) continue; if (type === 'skew') p2 = plus(p2, [0, 0, pick(r, [-2, -1, 1, 2])]);
      if (!some(d1, 2) || !some(d2, 2) || !inBox(p1) || !inBox(p2) || flatGap(p1, p2) < 2 || two(p1, d1, p2, d2).type !== type) continue; return { kind, type, p1, d1, p2, d2, ans: type === 'meet' ? h : null };
    }
    if (kind === 'shift') { // one number in the second line is missing: in its starting point (w = 'p') or in its direction (w = 'd')
      const w = k === 1 ? 'p' : 'd', i = w === 'p' ? 2 : int(r, 0, 2), d1 = dir(3), d2 = dir(3), t = int(r, 1, 3), s = pick(r, [-2, -1, 2, 3]), h = box(), p1 = plus(h, d1, -t), p2 = plus(h, d2, -s), o = [0, 1, 2].filter(j => j !== i);
      if (!some(d1, 2) || !some(d2, 2) || t === s || d1[o[0]] * d2[o[1]] === d1[o[1]] * d2[o[0]] || !inBox(p1) || !inBox(p2) || flatGap(p1, p2) < 2) continue; return { kind, w, i, p1, d1, p2, d2, t, s, h, ans: w === 'p' ? p2[i] : d2[i] };
    }
    if (kind === 'drones') {
      const never = r() < 0.25, d1 = dir(2), d2 = dir(2), t = int(r, 2, 6), s = int(r, 1, 5), h = box(), p1 = plus(h, d1, -t); let p2 = plus(h, d2, -s); if (never) p2 = plus(p2, [0, 0, pick(r, [-2, -1, 1, 2])]);
      if (h[2] < 1 || t < s || (t === s && r() < 0.8) || !some(d1, 2) || !some(d2, 2) || d1[0] * d2[1] === d1[1] * d2[0] || !inBox(p1) || !inBox(p2) || flatGap(p1, p2) < 2) continue; return { kind, p1, d1, p2, d2, t, s, never, ans: never ? null : t - s };
    }
    const base = pick(r, [[1, 2, 2], [2, 1, 2], [2, 2, 1], [1, 2, 2], [2, 1, 2], [0, 3, 4], [3, 0, 4], [4, 0, 3], [0, 4, 3], [2, 3, 6], [3, 6, 2], [6, 2, 3]]), n = base.map(x => x * pick(r, [-1, 1]) || 0), s = pick(r, [-2, -1, 1, 2]), q = box(), p = plus(q, n, s);
    if (!inBox(p) || flatGap(p, q) < 1.4) continue; return { kind: 'foot', p, n, c: dot(n, q), s, ans: q };
  }
}
export function valid(p) {
  if (p.kind === 'aim') return !zero(p.d) && par(p.d, plus(p.q, p.p, -1)) && p.d.every(x => Math.abs(x) <= 9);
  if (p.kind === 'part') return p.ans.every((x, i) => p.n * (x - p.p[i]) === p.m * (p.q[i] - p.p[i])) && inBox(p.ans);
  if (p.kind === 'norm') return !zero(p.n) && dot(p.n, p.c) === p.d;
  if (p.kind === 'plane3') return !zero(p.n) && p.pts.every(q => dot(p.n, q) === p.d) && !par(plus(p.pts[1], p.pts[0], -1), plus(p.pts[2], p.pts[0], -1));
  if (p.kind === 'hit') return dot(p.n, p.d) !== 0 && dot(p.n, p.ans) === p.c && par(plus(p.ans, p.p, -1), p.d) && inBox(p.ans);
  if (p.kind === 'two') { const q = two(p.p1, p.d1, p.p2, p.d2); return q.type === p.type && (p.type !== 'meet' || (eq(q.at, p.ans) && inBox(p.ans))); }
  if (p.kind === 'shift') { let n = 0, hit = null; for (let k = -9; k <= 9; k++) { const a = p.p2.slice(), d = p.d2.slice(); (p.w === 'p' ? a : d)[p.i] = k; if (!zero(d) && ['meet', 'same'].includes(two(p.p1, p.d1, a, d).type)) { n++; hit = k; } } return n === 1 && hit === p.ans; }
  if (p.kind === 'drones') { const q = two(p.p1, p.d1, p.p2, p.d2); return p.never ? q.type === 'skew' : q.type === 'meet' && Math.abs(q.t - q.s - p.ans) < 1e-9 && p.ans >= 0 && p.ans <= 9 && q.s > 0; }
  return p.kind === 'foot' && dot(p.n, p.ans) === p.c && dot(p.n, p.p) !== p.c && par(plus(p.p, p.ans, -1), p.n) && Number.isInteger(len(p.n));
}

// A pane of stained glass that can lie on any plane ax + by + cz = d.
class Pane {
  constructor(L, R, about, { opacity = 0.42, arrow = true } = {}) {
    this.L = L; this.about = about; const r = rng(31), n = 6, g = this.g = L.add(new THREE.Group()), pos = [], cl = [], ln = [], k = new THREE.Color(), v = []; g.visible = false;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const e = i % n && j % n ? 0.55 : 0; v.push([(2 * i / n - 1 + e * (r() - 0.5) * 2 / n) * R, (2 * j / n - 1 + e * (r() - 0.5) * 2 / n) * R]); }
    const tri = (a, b, c) => { k.setHex(HUES[Math.floor(r() * 6)]); for (const q of [a, b, c]) { pos.push(q[0], 0, q[1]); cl.push(k.r, k.g, k.b); } for (const [q, w] of [[a, b], [b, c], [c, a]]) ln.push(q[0], 0, q[1], w[0], 0, w[1]); };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = v[i * (n + 1) + j], b = v[i * (n + 1) + j + 1], c = v[(i + 1) * (n + 1) + j], d = v[(i + 1) * (n + 1) + j + 1]; if (r() < 0.5) { tri(a, b, c); tri(b, d, c); } else { tri(a, b, d); tri(a, d, c); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); this.glass = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(ln, 3)); this.lead = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xfff4e0, transparent: true, opacity: 0.4, depthWrite: false }));
    const bar = (x, z, a, b) => bake(at(new THREE.BoxGeometry(a, 0.09, b), x, 0, z), 0xfff1d0, { lo: 0.8 }); g.add(this.glass, this.lead, new THREE.Mesh(merge([bar(-R, 0, 0.09, 2 * R), bar(R, 0, 0.09, 2 * R), bar(0, -R, 2 * R, 0.09), bar(0, R, 2 * R, 0.09)]), solid()));
    this.arrow = arrow ? L.add(new Arrow(COL.gold, { r: 0.08 })) : null; if (this.arrow) this.arrow.visible = false; this.q = new THREE.Quaternion(); this.c = new THREE.Vector3(); this.n = null; this.fresh = true;
    this.fn = L.every(dt => { if (!this.n) return; const e = 1 - Math.exp(-dt * 9); g.quaternion.slerp(this.q, e); g.position.lerp(this.c, e); if (this.arrow) { const d = UP.clone().applyQuaternion(g.quaternion).multiplyScalar(this.len * U); this.arrow.set(g.position, g.position.clone().add(d)); } });
  }
  set(n, d) { // false when there is no plane
    if (zero(n)) { this.n = null; this.g.visible = false; if (this.arrow) this.arrow.visible = false; return false; }
    this.n = n; this.c.copy(P(plus(this.about, n, (d - dot(n, this.about)) / dot(n, n)))); this.q.setFromUnitVectors(UP, M(...n).normalize()); this.len = Math.min(8, len(n)); this.g.visible = true; if (this.fresh) { this.g.position.copy(this.c); this.g.quaternion.copy(this.q); this.fresh = false; } return true;
  }
  remove() { this.L.un(this.fn); this.g.removeFromParent(); this.arrow?.removeFromParent(); }
}

export default class extends Level {
  constructor(g) {
    super(g); this.speed = 7; this.eye = 1.7; this.chord = [43, 50, 59, 62, 66]; this.start = { pos: new THREE.Vector3(0, 0, 13.2), yaw: 0, pitch: 0.02 }; this.dials = null; this.ride = null;
    this.sky = { top: 0x232c66, mid: 0x9580c4, bot: 0x2b2550, fog: 0x7a6bab, density: 0.0085, sun: 0.35, stars: 0.35 };
    const floor = this.add(new THREE.Mesh(new THREE.CircleGeometry(300, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2c2a52 }))); floor.position.y = -0.04;
    const gr = this.gr = this.add(grid({ size: 240, unit: U, fade: 40, alpha: 0.55, floor: 0x2c2a52, floorA: 0.4, colorA: 0x8f86d8, colorB: 0x8f86d8 })); this.every(() => gr.u.eye.value.copy(this.p.pos).setY(0));
    for (const [t, x, y] of [['x', 6.6, 0], ['y', 0, 8.4]]) { const s = this.add(sign(t, { size: 0.6, billboard: true, bg: null, color: '#d9d2ff' })); s.position.copy(P([x, y, 0.35])); }
    const r = rng(8), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), k = new THREE.Color(), blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.09, 0, 0, 0.09, 0, 0, 0.05, 1, 0.12], 3));
    const N = 900, bl = this.add(new THREE.InstancedMesh(blade, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }), N)); // glass grass
    for (let i = 0; i < N; i++) { const a = r() * 6.283, R = 17 + 40 * Math.sqrt(r()), h = 0.4 + 1.1 * r(); m.compose(new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R - 4), q.setFromEuler(e.set(0.3 * (r() - 0.5), r() * 6.28, 0.5 * (r() - 0.5))), new THREE.Vector3(1.3, h, 1.3)); bl.setMatrixAt(i, m); bl.setColorAt(i, k.setHex(HUES[Math.floor(r() * 6)])); } bl.frustumCulled = false;
    const far = this.far = this.add(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.02).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }), 34)); // panes left standing across the plain
    for (let i = 0; i < 34; i++) { const a = r() * 6.283, R = 48 + 50 * r(), h = 9 + 22 * r(); m.compose(new THREE.Vector3(Math.cos(a) * R, -1, Math.sin(a) * R), q.setFromEuler(e.set(0.35 * (r() - 0.5), -a + Math.PI / 2 + (r() - 0.5), 0.3 * (r() - 0.5))), new THREE.Vector3(4 + 6 * r(), h, 1)); far.setMatrixAt(i, m); far.setColorAt(i, k.setHex(HUES[Math.floor(r() * 6)])); } far.frustumCulled = false;
    this.rose(M(26, 88, 0));
    const mo = this.add(dots(160, { color: 0xffe9ff, size: 0.22, opacity: 0.7 })); for (let i = 0; i < 160; i++) mo.p.set([60 * (r() - 0.5), 0.3 + 9 * r(), 60 * (r() - 0.5)], 3 * i); this.every((dt, t) => { mo.position.y = 0.4 * Math.sin(t * 0.3); mo.rotation.y = t * 0.006; });
  }
  rose(c) { // the landmark: a rose window as tall as a hill
    const g = this.add(new THREE.Group()), pos = [], cl = [], k = new THREE.Color(), R = 21, quad = (a, b, r0, r1, hue, dim) => { k.setHex(hue).multiplyScalar(dim); const p = (x, r) => [Math.sin(x) * r, Math.cos(x) * r, 0], q = [p(a, r0), p(b, r0), p(b, r1), p(a, r1)]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...q[i]); cl.push(k.r, k.g, k.b); } };
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, w = Math.PI / 6; quad(a + 0.03, a + w - 0.03, 3, 9, HUES[i % 6], 0.95); quad(a + 0.02, a + w / 2 - 0.02, 9.7, 15, HUES[(i + 2) % 6], 0.8); quad(a + w / 2 + 0.02, a + w - 0.02, 9.7, 15, HUES[(i + 4) % 6], 1); for (let j = 0; j < 3; j++) quad(a + j * w / 3 + 0.01, a + (j + 1) * w / 3 - 0.01, 15.7, R, HUES[(i + j + 1) % 6], 0.6 + 0.2 * j); } for (let i = 0; i < 6; i++) quad(i * Math.PI / 3, (i + 1) * Math.PI / 3, 0, 2.5, HUES[i], 1);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.85, fog: false })));
    g.add(new THREE.Mesh(merge([bake(new THREE.TorusGeometry(R + 0.6, 1, 6, 40), 0x4a4478), bake(new THREE.TorusGeometry(15.35, 0.35, 5, 36), 0x4a4478), bake(new THREE.TorusGeometry(9.35, 0.35, 5, 30), 0x4a4478), bake(at(new THREE.BoxGeometry(18, 6, 5), 0, -R - 2, 0), 0x4a4478)]), solid({ fog: false }))); const l = glow(0xffe0f0, 90, 0.35); l.position.z = -3; g.add(l);
    g.position.copy(c).setY(R + 1); g.lookAt(0, R - 6, 0);
  }
  // ---- things on the field ----
  near(s) { const [w, h] = s.userData.size, p = new THREE.Vector3(); this.every(() => { if (!s.parent?.parent) return; const k = clamp(s.getWorldPosition(p).distanceTo(this.p.pos) / 10, 0.35, 1.5); s.scale.set(w * k, h * k, 1); s.position.y = 0.6 + 0.5 * k; }); } // labels shrink as you walk up to them
  lantern(p, name, { color = COL.gold, label = true, lit = false } = {}) {
    const g = this.add(new THREE.Group()), q = P(p); g.position.copy(q); const body = new THREE.Mesh(bake(new THREE.OctahedronGeometry(0.34, 0).scale(1, 1.25, 1), color, { lo: 0.6 }), solid({ transparent: true })), l = glow(color, 2.6, 0.2); g.add(body, l); body.material.opacity = 0.75;
    if (q.y > 0.4) g.add(tube(new THREE.Vector3(0, -q.y, 0), new THREE.Vector3(0, -0.42, 0), 0xcfc8f0, 0.025, 0.6)); if (label) { const s = sign(`${name ? `${name} ` : ''}${pt(p)}`, { size: 0.46, billboard: true, color: css(color) }); s.position.y = 0.95; g.add(s); this.near(s); }
    const o = { p, q, g, lit: false, name, light: on => { if (on === o.lit) return; o.lit = on; l.scale.setScalar(on ? 5.5 : 2.6); l.material.opacity = on ? 0.95 : 0.2; body.material.opacity = on ? 1 : 0.75; } }; if (lit) o.light(true); return o;
  }
  lamp(p, color, name, d) { // a beam's starting point: a crystal in a brass ring, with its direction arrow drawn to scale
    const g = this.add(new THREE.Group()), q = P(p); g.position.copy(q); g.add(new THREE.Mesh(merge([bake(new THREE.TorusGeometry(0.42, 0.06, 6, 20).rotateX(Math.PI / 2), 0xd9b27c), bake(new THREE.IcosahedronGeometry(0.24, 0), color, { lo: 0.7 }), bake(at(new THREE.CylinderGeometry(0.3, 0.42, 0.12, 8), 0, -q.y + 0.03, 0), 0x6d679c), ...(q.y > 0.5 ? [bake(at(new THREE.CylinderGeometry(0.05, 0.07, q.y - 0.35, 6), 0, -q.y / 2 - 0.18, 0), 0x6d679c)] : [])]), solid())); g.add(glow(color, 2.4, 0.6));
    if (name) { const s = sign(name, { size: 0.42, billboard: true, color: css(color) }); s.position.y = 1.05; g.add(s); this.near(s); } const a = this.add(new Arrow(color, { r: 0.065 })), o = { p, q, g, a, aim: v => { if (zero(v)) a.visible = false; else a.set(q, P(plus(p, v))); }, remove: () => { g.removeFromParent(); a.removeFromParent(); } }; if (d) o.aim(d); else a.visible = false; return o;
  }
  range(p, d, R = 14) { let lo = -R / len(d), hi = R / len(d); if (d[2] > 0) lo = Math.max(lo, -p[2] / d[2]); if (d[2] < 0) hi = Math.min(hi, -p[2] / d[2]); return [lo, hi]; } // the part of a line above the ground
  beam(p, d, color, { opacity = 1, shadow = false, grow = 0, R = 14, half = false } = {}) {
    let [lo, hi] = this.range(p, d, R); if (half) lo = 0; const b = tube(P(plus(p, d, lo)), P(plus(p, d, hi)), color, 0.05, opacity); this.add(b); let sh = null; if (shadow) { const f = t => P(plus(p, d, t)).setY(0.03); sh = this.add(tube(f(lo), f(hi), 0x15122e, 0.05, 0.75)); sh.children[1].visible = false; }
    if (grow) this.e.tween(grow, x => b.setEnds(P(plus(p, d, lo * x)), P(plus(p, d, hi * x)))); return { p, d, lo, hi, b, sh, remove: () => { b.removeFromParent(); sh?.removeFromParent(); } };
  }
  marker(color = COL.white) { // a point you steer by its three coordinates, with a plumb line to the ground
    const g = this.add(new THREE.Group()), l = glow(color, 2.2, 0.9), b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshBasicMaterial({ color, fog: false })), t = tube(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), color, 0.018, 0.6), f = glow(color, 0.9, 0.5); g.add(l, b, t, f); this.every((dt, x) => l.scale.setScalar(2.2 + 0.3 * Math.sin(4 * x)));
    return { g, at: p => { const q = P(p); g.position.copy(q); t.visible = f.visible = Math.abs(q.y) > 0.3; t.setEnds(new THREE.Vector3(0, -q.y, 0), new THREE.Vector3(0, 0, 0)); f.position.y = -q.y; } };
  }
  dist(b, p) { return len(cross(plus(p, b.p, -1), b.d)) / len(b.d); }
  glide(pos, look, sec = 1.5) { // carry the player to a good place to see from
    const p0 = this.p.pos.clone(), y0 = this.p.yaw, t0 = this.p.pitch, v = look.clone().sub(pos.clone().setY(this.eye)), y1 = Math.atan2(-v.x, -v.z), dy = Math.atan2(Math.sin(y1 - y0), Math.cos(y1 - y0)), t1 = Math.atan2(v.y, Math.hypot(v.x, v.z)); this.ride = null; this.e.frozen = true;
    return this.e.tween(sec, x => { this.p.pos.lerpVectors(p0, pos, x); this.p.yaw = y0 + dy * x; this.p.pitch = t0 + (t1 - t0) * x; }).then(() => { this.e.frozen = false; });
  }
  home(sec) { return this.glide(new THREE.Vector3(0, 0, 13.2), new THREE.Vector3(0, 3, -4), sec); }
  row(o) { this.dials?.remove(); return this.dials = new Dials(this, { pos: new THREE.Vector3(0, 0, 10.4), ...o }); }
  // ---- riding a beam: W slides you along it, and your place is one number, t ----
  board(b, t) { this.e.frozen = true; const p0 = this.p.pos.clone(), p1 = P(plus(b.p, b.d, t)); this.s.rush(0.8, { vol: 0.2 }); this.ride = null; return this.e.tween(0.8, x => { this.p.pos.lerpVectors(p0, p1, x); this.p.pos.y += Math.sin(Math.PI * x) * 0.8; }).then(() => { this.ride = { b, t }; this.e.frozen = false; }); }
  hop() { const p0 = this.p.pos.clone(), p1 = p0.clone().setY(0); this.ride = null; this.e.frozen = true; this.s.rush(0.7, { vol: 0.15 }); return this.e.tween(0.3 + 0.12 * p0.y, x => this.p.pos.lerpVectors(p0, p1, x)).then(() => { this.e.frozen = false; }); }
  move(pos, d) {
    if (!this.ride) return super.move(pos, d); const { b } = this.ride, v = P(b.d), h = Math.hypot(v.x, v.z), L = v.length(); this.ride.t = clamp(this.ride.t + (d.x * v.x + d.z * v.z) / h / L, b.lo, b.hi); pos.copy(P(plus(b.p, b.d, this.ride.t)));
  }
  ok(x, z) { const c = this.gc, me = this.p.pos; if (this.dials?.hits(x, z, me)) return false; if (c && Math.hypot(x - c.x, z - c.z) < 15) return true; const R = Math.hypot(x, z + 2); return R < 21 || R < Math.hypot(me.x, me.z + 2); }
  line(b, t, color) { return `${this.ui.html([col(...b.p)])} + <span class="${color}">${t}</span>${this.ui.html([col(...b.d)])}`; }
  clearStage(...xs) { xs.forEach(x => x && (x.remove ? x.remove() : x.g.removeFromParent())); }

  // ================= story =================
  begin() {
    if (this.tier) { this.practice({ gen, load: p => this.load(p) }); return; }
    this.p0 = [-1, 0, 2]; this.L1 = this.lamp(this.p0, COL.u, '*p*₀ (−1, 0, 2)', [2, 0, 0]); this.A = this.lantern([3, 6, 4], ''); this.d = [2, 0, 0]; this.b1 = this.beam(this.p0, this.d, COL.u);
    this.row({ list: ['a', 'b', 'c'].map((name, i) => ({ name, v: this.d[i], min: -6, max: 6, color: COL.u })), change: () => this.aimed() }); this.stage = 'aim'; this.readAim();
    this.tell('A plain full of glass, and one lamp with a beam that misses everything.', 'The beam starts at *p*₀ and goes in the direction *d* = (a, b, c). You can turn it.'); this.goal('Turn the beam until it lights the lantern at (3, 6, 4).', ['Look at one of the three pedestals. E raises that number and Q lowers it.', 'What do you add to (−1, 0, 2) to get to (3, 6, 4)? Tip minus tail.', '*d* = (4, 6, 2) works, and so does (2, 3, 1).']);
  }
  readAim() { const b = { p: this.p0, d: this.d }, g = zero(this.d) ? 0 : this.dist(b, this.A.p); this.ui.read(`<b class="u">p</b> = ${this.line(b, 't', 'g')}<div class="sub">${zero(this.d) ? '<b>d</b> = <b>0</b> points nowhere, so there is no beam.' : g < 1e-9 ? '<span class="good">Right through the lantern.</span>' : `The beam misses the lantern by ${num(Math.round(g * 10) / 10)}.`}</div>`); }
  aimed() {
    this.d = this.dials.vals(); this.L1.aim(this.d); this.b1.remove(); if (!zero(this.d)) this.b1 = this.beam(this.p0, this.d, COL.u); this.readAim(); if (zero(this.d) || this.dist(this.b1, this.A.p) > 1e-9) return;
    this.A.light(true); this.s.win(); this.learn('direction vector'); this.dials.off = true; this.stage = 'ride'; this.B = this.lantern([-3, -3, 1], '');
    this.tell('*p*₀ says where the beam starts. *d* says which way it goes.', 'Beams like this are strong enough to stand on. Go and climb up.'); this.e.wait(1.2).then(() => { this.dials.remove(); this.A.light(false); }); this.readRide();
    this.goal('Climb onto the beam at its lamp. Ride it to the lantern, and then to the one behind the lamp.', ['Walk to the lamp and press E. On the beam, W takes you the way you look.', 'The second lantern is behind the lamp. Turn around and ride back past *p*₀.', 'Keep riding until both lanterns are lit. The lamp is t = 0, and the two lanterns are on opposite sides of it.']);
    this.lampItem = this.item({ pos: this.L1.q.clone().setY(1.4), r: 4.5, when: () => !this.ride, label: 'Climb onto the beam', act: () => { this.board(this.b1, 0); } }); this.off1 = this.item({ pos: new THREE.Vector3(), always: true, when: () => this.ride && !this.e.frozen, label: 'Hop down', act: () => this.hop() });
    this.rideFn = this.every(() => { if (!this.ride) return; const at = plus(this.b1.p, this.b1.d, this.ride.t); this.readRide(); for (const o of [this.A, this.B]) if (!o.done && len(plus(at, o.p, -1)) < 0.35) { o.done = true; o.light(true); this.s.arp([67, 71, 74, 79]); o.t = num(Math.round((o.p[0] - this.p0[0]) / this.d[0] * 100) / 100); this.say(`There it is, at t = ${o.t}.`); if (this.A.done && this.B.done) this.rode(); } });
  }
  readRide() { const t = this.ride?.t ?? 0; this.ui.read(`<b class="u">p</b> = ${this.line({ p: this.p0, d: this.d }, this.ride ? num(Math.round(t * 10) / 10) : 't', 'g')}${this.ride ? ` = ${this.ui.html([col(...plus(this.p0, this.d, t).map(x => (Math.round(x * 10) / 10 || 0).toFixed(1).replace('-', '−')))])}` : ''}<div class="sub">${this.ride ? 't is where you are on the beam. One number is enough.' : 'Every value of t is one point of the beam.'}</div>`); }
  rode() {
    this.un(this.rideFn); this.drop(this.lampItem); this.drop(this.off1); this.tell(`t = ${this.A.t} on one side and t = ${this.B.t} on the other. The lamp itself is t = 0.`, 'One number tells you exactly where you are on a line. That number is the parameter.');
    this.e.wait(3.2).then(() => this.cross());
  }
  // Two beams that meet. The second lamp is out of reach, so the only way up is to change beams at the crossing.
  cross() {
    this.home(); this.clearStage(this.L1, this.b1, this.A, this.B); const f1 = { p: [-5, 1, 0], d: [2, 1, 1] }, f2 = { p: [-1, 5, 2], d: [2, -1, 1] }; this.la = this.lamp(f1.p, COL.u, '*p*₁ (−5, 1, 0)', f1.d); this.lb = this.lamp(f2.p, COL.v, '*p*₂ (−1, 5, 2)', f2.d); this.X = this.lantern([5, 2, 5], '');
    this.b1 = this.beam(f1.p, f1.d, COL.u, { grow: 1.6, R: 13 }); this.b2 = this.beam(f2.p, f2.d, COL.v, { grow: 1.6, R: 13 }); this.stage = 'cross';
    this.tell('Two beams now, and a lantern a long way up.', 'You can reach the orange lamp, but the blue one is too high to climb.'); this.goal('Light the lantern at the top of the blue beam.', ['Climb on at the orange lamp and ride until you reach the blue beam.', 'Where the beams cross, press E to step across. Each beam has its own parameter.', 'The crossing is (1, 4, 3): t = 3 on the orange beam and s = 1 on the blue one. Then ride blue up to s = 3.']);
    this.lampItem = this.item({ pos: this.la.q.clone().setY(1), r: 4.2, when: () => !this.ride, label: 'Climb onto the orange beam', act: () => this.board(this.b1, 0) }); const X = [1, 4, 3], near = () => this.ride && len(plus(plus(this.ride.b.p, this.ride.b.d, this.ride.t), X, -1)) < 0.45;
    this.off1 = this.item({ pos: new THREE.Vector3(), always: true, when: () => this.ride && !this.e.frozen, label: () => near() ? `Step across to the ${this.ride.b === this.b1 ? 'blue' : 'orange'} beam` : 'Hop down', labelQ: 'Hop down', act: () => { if (!near()) return this.hop(); const to = this.ride.b === this.b1 ? this.b2 : this.b1; this.ride = { b: to, t: to === this.b2 ? 1 : 3 }; this.p.pos.copy(P(X)); this.s.arp([64, 71, 76]); if (!this.met) { this.met = true; this.say('Same point, two numbers: t = 3 on orange, and s = 1 on blue. Each beam keeps its own clock.'); } }, actQ: () => this.hop() });
    this.rideFn = this.every(() => {
      const f = x => num(Math.round(x * 10) / 10), r = this.ride, A = `<span class="u">orange</span>: ${this.line(this.b1, r?.b === this.b1 ? f(r.t) : 't', 'u')}`, B = `<span class="v">blue</span>: ${this.line(this.b2, r?.b === this.b2 ? f(r.t) : 's', 'v')}`; let sub = 'Two beams, two parameters.'; if (r) { const at = plus(r.b.p, r.b.d, r.t), o = r.b === this.b1 ? this.b2 : this.b1, g = this.dist(o, at); sub = near() ? '<span class="good">The beams cross here.</span>' : `You are ${f(g)} from the ${o === this.b1 ? 'orange' : 'blue'} beam.`; }
      this.ui.read(`${A}<br>${B}<div class="sub">${sub}</div>`); if (r?.b === this.b2 && len(plus(plus(r.b.p, r.b.d, r.t), this.X.p, -1)) < 0.4) { this.un(this.rideFn); this.drop(this.off1); this.drop(this.lampItem); this.X.light(true); this.s.win(); this.tell('Lit. The two beams share exactly one point, and you had to find it to get up here.', 'Do two beams that aren\'t parallel always meet somewhere?'); this.e.wait(4.5).then(() => this.skew()); }
    });
  }
  // Two beams that only seem to meet.
  skew() {
    this.home(1.8); this.clearStage(this.la, this.lb, this.b1, this.b2, this.X); this.stage = 'skew'; const f1 = { p: [-5, 1, 0], d: [2, 1, 0] }, f2 = { p: [-1, 6, 4], d: [1, -1, -1] };
    this.la = this.lamp(f1.p, COL.u, '', f1.d); this.lb = this.lamp(f2.p, COL.v, '', f2.d); this.b1 = this.beam(f1.p, f1.d, COL.u, { grow: 1.2 }); this.b2 = this.beam(f2.p, f2.d, COL.v, { grow: 1.2, shadow: true });
    this.goal('These two look like they cross too. Go and stand where they meet.', ['Walk up to them. Look from more than one side.', 'The blue beam\'s shadow crosses the orange beam on the ground. Stand there and look up.', 'Walk to (1, 4), where the shadow crosses the orange beam, and press E.']); this.ui.read(`<span class="u">orange</span>: ${this.line(f1, 't', 'u')}<br><span class="v">blue</span>: ${this.line(f2, 's', 'v')}<div class="sub">Set them equal: three equations, and only two unknowns.</div>`);
    this.say('They aren\'t parallel. So they meet, right?'); let hinted = false; const c = P([1, 4, 0]), it = this.item({ pos: c.clone().setY(1.6), r: 3.6, when: () => !this.e.frozen, label: 'Drop a string from the blue beam', act: () => {
      this.drop(it); this.un(watch); this.s.thud(); const s = this.gap = this.add(tube(P([1, 4, 2]), P([1, 4, 1.99]), COL.white, 0.03)); this.e.tween(1.1, x => s.setEnds(P([1, 4, 2]), P([1, 4, 1.99 - 1.99 * x]))).then(() => { this.learn('skew lines'); const g = this.gapSign = this.add(sign('2 units of nothing', { size: 0.26, billboard: true })); g.position.copy(P([1, 4, 1.6])); });
      this.ui.read(`<span class="u">orange</span> at t = 3: ${this.ui.html([col(1, 4, 0)])} &nbsp; <span class="v">blue</span> at s = 2: ${this.ui.html([col(1, 4, 2)])}<div class="sub">x and y agree, and z doesn't. These were the only t and s that had a chance.</div>`);
      this.tell('You are standing between them. They cross on the ground plan, and they miss in space.', 'In a flat world, lines that aren\'t parallel have to meet. Up here, they don\'t.'); this.goal('Look up at the gap, then look at the numbers on the left.', []); this.e.wait(9).then(() => this.steer());
    } }), watch = this.every(() => { if (!hinted && Math.hypot(this.p.pos.x - c.x, this.p.pos.z - c.z) < 4) { hinted = true; this.say('Hm. One of them is by your shoes, and the other one is over your head.'); } });
  }
  // Glass steered by its normal vector.
  steer() {
    this.home(1.8); this.clearStage(this.la, this.lb, this.b1, this.b2); this.gap.removeFromParent(); this.gapSign.removeFromParent(); this.stage = 'steer'; this.pts = [[0, 1, 3], [2, 4, 2], [4, 0, 1]].map(p => this.lantern(p, '')); this.pane = new Pane(this, 9, [1.6, 2, 2]); this.pane.set([0, 0, 1], 1);
    this.row({ list: [...['a', 'b', 'c'].map((name, i) => ({ name, v: [0, 0, 1][i], min: -6, max: 6, color: COL.gold })), { name: 'd', v: 1, min: -20, max: 20, color: COL.w }], change: () => this.steered() }); this.readPane();
    this.tell('A sheet of glass, on the plane ax + by + cz = d.', 'The gold arrow sticks straight out of it. Turn the numbers and see which ones tilt the glass, and which one slides it.'); this.goal('Steer the glass until it touches all three lanterns.', ['a, b and c turn the gold arrow, and the glass turns with it. d only slides the glass.', 'The lanterns drop from z = 3 to z = 1 as x goes from 0 to 4, and y makes no difference. So b = 0.', 'x + 2z = 6, so a = 1, b = 0, c = 2, d = 6.']);
  }
  readPane() {
    const v = this.dials.vals(), n = v.slice(0, 3), d = v[3], rows = this.pts.map(o => { const x = dot(n, o.p); return `<div class="sub">at ${pt(o.p)}: ${side(n, XYZ)} is ${num(x)}${zero(n) ? '' : x === d ? ' <span class="good">on the glass</span>' : `, off by ${num(Math.abs(x - d))}`}</div>`; }).join(''); this.ui.read(`<span class="g">${plane(n, d)}</span>${rows}`);
  }
  steered() {
    const v = this.dials.vals(), n = v.slice(0, 3), d = v[3]; if (!this.pane.set(n, d)) this.say('With a = b = c = 0 there is no arrow, so there is no plane.'); this.readPane(); const on = this.pts.map(o => !zero(n) && dot(n, o.p) === d); this.pts.forEach((o, i) => o.light(on[i])); if (!on.every(Boolean) || this.busy) return;
    this.busy = true; this.dials.off = true; this.s.win(); this.learn('normal vector'); this.tell('It fits. The numbers a, b and c are the arrow that sticks out of the glass.', 'You found that one by feel. The next three lanterns will not be so kind.'); this.goal('Three lanterns on one sheet of glass.', []); this.e.wait(7).then(() => { this.busy = false; this.thread(); });
  }
  // The cross product, walked out with two threads.
  thread() {
    this.clearStage(...this.pts, this.pane); this.dials.remove(); this.stage = 'thread'; const [p, q, r] = this.abc = [[2, 2, 1], [4, 4, 0], [2, 4, 2]]; this.pts = [this.lantern(p, 'P'), this.lantern(q, 'Q', { color: COL.u }), this.lantern(r, 'R', { color: COL.v })]; this.home(1.4);
    this.va = this.add(new Arrow(COL.u, { r: 0.07 })); this.wa = this.add(new Arrow(COL.v, { r: 0.07 })); this.na = this.add(new Arrow(COL.gold, { r: 0.1 })); [this.va, this.wa, this.na].forEach(a => { a.visible = false; }); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); this.sheet = this.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: COL.gold, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }))); this.sheet.frustumCulled = false; this.sheet.visible = false;
    this.k = 0; const tie = ['Tie a thread to P', 'Tie *v* to Q', 'Tie *w* to R'], g = ['Walk to P and pick up a thread.', 'Carry the thread to Q.', 'A second thread is on its way from P. Carry it to R, and watch the gold arrow.'], hs = [['P is the gold lantern at (2, 2, 1).', 'Stand next to P and press E.'], ['Q is the orange lantern at (4, 4, 0).', 'Stand next to Q and press E.'], ['Try walking along the orange arrow first. The gold arrow gets much shorter there.', 'R is the blue lantern at (2, 4, 2). Stand next to it and press E.']];
    const next = () => this.goal(g[this.k], hs[this.k]); next(); this.tell('This time, don\'t guess the arrow. Build it.', 'Two threads from P to the other lanterns both have to lie in the glass.');
    this.pts.forEach((o, i) => this.item({ pos: o.q.clone().setY(Math.min(o.q.y + 0.3, 2)), r: 4, when: () => this.k === i && !this.e.frozen, label: [tie[i]], act: () => { o.light(true); this.s.note(64 + 4 * i, { len: 0.8 }); this.k++; if (this.k < 3) next(); if (this.k === 2) this.tell('Walk around a little. The gold arrow is *v* × *w*, and it always sticks straight out of the sheet between them.', 'The bigger the sheet, the longer the arrow.'); if (this.k === 3) this.tied(); } }));
    this.thFn = this.every(() => {
      if (!this.k) { this.ui.read(`<b class="g">P</b> = ${pt(p)}, <b class="u">Q</b> = ${pt(q)}, <b class="v">R</b> = ${pt(r)}<div class="sub">We want the plane through all three.</div>`); return; } const hand = [this.p.pos.x / U, -this.p.pos.z / U, 0.5], v = plus(this.k > 1 ? q : hand, p, -1), w = this.k > 1 ? plus(this.k > 2 ? r : hand, p, -1) : null; this.va.set(P(p), P(plus(p, v)));
      const f = a => col(...a.map(x => Math.round(x * 10) / 10)); if (!w) { this.ui.read(`<b class="u">v</b> = ${this.ui.html([f(v)])}<div class="sub">from P to you</div>`); return; }
      const n = cross(v, w); this.wa.set(P(p), P(plus(p, w))); this.na.set(P(p), P(plus(p, n))); const a = geo.attributes.position; [p, plus(p, v), plus(plus(p, v), w), plus(p, w)].forEach((x, i) => { const s = P(x); a.setXYZ(i, s.x, s.y, s.z); }); a.needsUpdate = true; this.sheet.visible = true;
      this.ui.read(`<b class="u">v</b> × <b class="v">w</b> = ${this.ui.html([f(v)])} × ${this.ui.html([f(w)])} = <span class="g">${this.ui.html([f(n)])}</span><div class="sub">length of the gold arrow = area of the sheet = ${num(Math.round(len(n) * 10) / 10)}</div>`);
    });
  }
  tied() {
    this.learn('cross product'); this.tell('(4, −2, 4), and it is 6 long, because the sheet has area 6.', 'It is orthogonal to both threads, so it is a normal vector. Give it to the glass.'); this.goal('Back to the pedestals. a, b and c are set. Slide the glass into place with d.', ['The glass already has the right tilt. Only d is left.', 'Put P into 4x − 2y + 4z. That has to be d.', '4·2 − 2·2 + 4·1 = 8, so d = 8.']);
    this.e.wait(3.5).then(() => { this.un(this.thFn); this.stage = 'slide'; this.pts.forEach(o => o.light(false)); this.pane = new Pane(this, 9, [2.4, 3, 1.4], { arrow: false }); this.pane.set([4, -2, 4], -8); this.s.rush(1); this.row({ list: [...[4, -2, 4].map((v, i) => ({ name: 'abc'[i], v, min: v, max: v, color: COL.gold, locked: true })), { name: 'd', v: -8, min: -20, max: 20, color: COL.w }], change: () => this.slid() }); this.readPane(); });
  }
  slid() {
    const d = this.dials.vals()[3]; this.pane.set([4, -2, 4], d); this.readPane(); this.pts.forEach(o => o.light(d === 8)); if (d !== 8 || this.busy) return; this.busy = true; this.dials.off = true; this.s.win(); this.s.arp([55, 62, 67, 71, 74, 79], 0.16, { len: 3 }); this.tell('One cross product, one dot product, and the glass is exactly where it should be.', 'And here comes the sun.'); this.goal('Enjoy this for a second.', []); this.bloom(); this.e.wait(8).then(() => this.end());
  }
  bloom() { // the sun comes up behind the glass and paints the field
    const sky = this.e.sky.u, r = rng(5), N = 110, pats = this.add(new THREE.InstancedMesh(new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }), N)), spots = [], m = new THREE.Matrix4(), k = new THREE.Color(); pats.frustumCulled = false;
    for (let i = 0; i < N; i++) { spots.push([34 * (r() - 0.5), 34 * (r() - 0.5) - 4, 0.7 + 1.8 * r()]); pats.setColorAt(i, k.setHex(HUES[i % 6])); } const put = x => { spots.forEach(([a, b, s], i) => { const q = clamp(x * 3 - i / N * 2, 0.001, 1); m.makeScale(s * q, 1, s * 1.5 * q).setPosition(a, 0.03 + i * 0.0006, b); pats.setMatrixAt(i, m); }); pats.instanceMatrix.needsUpdate = true; }; put(0);
    const mid = sky.mid.value.clone(), to = new THREE.Color(0xf0b8b0), f0 = new THREE.Color(0x7a6bab), f1 = new THREE.Color(0xc79ab0), lead = this.pane.lead.material, gl = this.pane.glass.material; this.e.tween(6, x => { sky.sun.value = 0.35 + 0.9 * x; sky.mid.value.lerpColors(mid, to, x); this.e.scene.fog.color.lerpColors(f0, f1, x); this.far.material.opacity = 0.38 + 0.4 * x; gl.opacity = 0.42 + 0.25 * x; lead.opacity = 0.4 + 0.4 * x; put(x); });
  }
  end() {
    this.ui.read(''); this.dials.remove(); this.dials = null; [this.va, this.wa, this.na, this.sheet].forEach(o => o.removeFromParent()); this.gc = P([0, 13, 0]);
    this.gateObj = wordGate(this, { center: this.gc, yaw: 0, ask: 'Two lines in ℝ³ are not parallel. Then they ...', options: [{ say: 'have to meet somewhere', why: 'In a plane, yes. In space, one can pass over the other. You stood between two of them.' }, { say: 'meet in one point, or are skew', ok: true, why: 'Yes. Either they share one point, or they miss each other and are skew.' }, { say: 'have direction vectors with *d*₁ · *d*₂ = 0', why: 'That would make them perpendicular. Not parallel only means that neither direction is a multiple of the other.' }], done: () => this.g.finish(13) });
    this.say('Past the glass there are three arches.'); const l = this.add(glow(COL.gold, 9, 0.5)); l.position.copy(this.gc).setY(9.5);
  }

  // ================= practice =================
  stones(list) { list.forEach(([t, act], i) => stone(this, new THREE.Vector3(-4.8 - 3.9 * i, 0, 5), t, act, { label: `Say it: ${t.charAt(0).toLowerCase()}${t.slice(1)}`, size: 0.27, r: 3 })); }
  load(p) {
    this.dials = null; this.ride = null; this.p.pos.copy(this.start.pos); this.p.yaw = 0; this.p.pitch = 0.04; this.busy = false; const h = t => this.ui.html(t), dirs = ['a', 'b', 'c'], xyz = () => XYZ.map(name => ({ name, v: 0, min: -9, max: 9, color: COL.w })), f2 = x => num(Math.round(x * 100) / 100);
    const L2 = (t = 't', s = 's', q2 = p.p2, e2 = p.d2) => `<span class="u">orange</span>: ${this.line({ p: p.p1, d: p.d1 }, t, 'u')}<br><span class="v">blue</span>: ${this.line({ p: q2, d: e2 }, s, 'v')}`, no = t => { this.s.no(); this.slip(); this.say(t); }, flash = (b, sec = 2.6) => { this.busy = true; this.e.wait(sec).then(() => { b?.remove(); this.busy = false; }); };
    const go = (label, f) => ({ label, act: v => { if (!this.busy && !this.T.done) f(v); } }), won = (t, w) => { this.busy = true; this.dials.off = true; this.solved(t, w); };
    if (p.kind === 'aim') {
      const l = this.lamp(p.p, COL.u, `P ${pt(p.p)}`), q = this.lantern(p.q, 'Q'); this.ui.read(`<b class="u">p</b> = ${h([col(...p.p)])} + <span class="g">t</span>${h([{ m: [['a'], ['b'], ['c']] }])}`); this.goal('Aim the beam from P so that it goes through Q. Then switch it on.', ['The direction is the arrow from P to Q.', 'Tip minus tail: Q − P. Any nonzero multiple works too.', `*d* = ${pt(p.d)} works.`]);
      this.row({ list: dirs.map(name => ({ name, v: 0, color: COL.u })), change: () => l.aim(this.dials.vals()), go: go('Switch on the beam', d => { if (zero(d)) return no('(0, 0, 0) doesn\'t point anywhere, so there is no line.'); const hit = par(d, plus(p.q, p.p, -1)), b = this.beam(p.p, d, hit ? COL.gold : COL.red, { grow: 0.8 }); if (hit) { q.light(true); won(`Through both. *d* = ${pt(d)} is ${eq(d, plus(p.q, p.p, -1)) ? 'exactly Q − P' : 'a multiple of Q − P'}.`); } else { flash(b); no(`It misses Q by ${f2(this.dist(b, p.q))}. Which numbers take you from P to Q?`); } }) });
    }
    if (p.kind === 'part') {
      this.lantern(p.p, 'P', { color: COL.u }); this.lantern(p.q, 'Q', { color: COL.v }); const m = this.marker(COL.w), fr = `${p.m}/${p.n}`, bk = plus(p.q, plus(p.ans, p.p, -1), -1); m.at([0, 0, 0]); this.ui.read(`<b class="u">P</b> = ${pt(p.p)} &nbsp; <b class="v">Q</b> = ${pt(p.q)}<div class="sub">The green light is the point (x, y, z) on your pedestals.</div>`); this.goal(`Put the green light ${fr} of the way from P to Q.`, ['Walk from P: P + t(Q − P). What is t?', `Q − P = ${pt(plus(p.q, p.p, -1))}. Take ${fr} of it, and start from P.`, `${pt(p.ans)}.`]);
      this.row({ list: xyz(), change: () => m.at(this.dials.vals()), go: go('Check the spot', v => { const d = plus(p.q, p.p, -1), b = this.beam(p.p, d, COL.gold, { grow: 0.6 }); if (eq(v, p.ans)) return won(`${pt(v)} = P + ${fr}(Q − P).`); flash(b); no(eq(v, bk) ? `That is ${fr} of the way from Q to P. Start at P instead.` : par(plus(v, p.p, -1), d) ? 'It is on the line, but not at that spot.' : 'That spot isn\'t on the line through P and Q.'); }) });
    }
    if (p.kind === 'norm') {
      const pane = new Pane(this, 8, p.c, { arrow: false }), a = this.add(new Arrow(COL.gold, { r: 0.09 })), c = P(p.c); pane.set(p.n, p.d); a.visible = false; const txt = p.j < 0 ? plane(p.n, p.d) : `${side(p.n.map((x, i) => i === p.j ? 0 : x), XYZ)} = ${side([p.d, -p.n[p.j]], ['', XYZ[p.j]])}`;
      const s = this.add(sign(txt, { size: 0.55, billboard: true, depthTest: false })); s.position.copy(c).y += 5; this.ui.read(`the glass: <span class="g">${txt}</span>`); this.goal('Make the arrow stick straight out of the glass.', [p.j < 0 ? 'The normal vector is sitting in the equation.' : 'Get x, y and z on the same side first.', 'ax + by + cz = d has normal vector (a, b, c). A missing letter has coefficient 0.', `${plane(p.n, p.d)}, so the arrow is ${pt(p.n)}, or any nonzero multiple of it.`]);
      this.row({ list: dirs.map(name => ({ name, v: 0, color: COL.gold })), change: () => { const v = this.dials.vals(); if (zero(v)) a.visible = false; else a.set(c, c.clone().add(P(v).multiplyScalar(Math.min(1, 4 / len(v))))); }, go: go('Check the arrow', v => { if (zero(v)) return no('(0, 0, 0) can\'t be a normal vector. It has no direction.'); if (par(v, p.n)) return won(`${pt(v)} is orthogonal to every arrow in the glass.`); no('It leans. Read the coefficients of x, y and z once more, signs included.'); }) });
    }
    if (p.kind === 'plane3') {
      const ls = p.pts.map((q, i) => this.lantern(q, 'PQR'[i], { color: [COL.gold, COL.u, COL.v][i] })), mid = p.pts[0].map((_, i) => (p.pts[0][i] + p.pts[1][i] + p.pts[2][i]) / 3), pane = new Pane(this, 11, mid), N = cross(plus(p.pts[1], p.pts[0], -1), plus(p.pts[2], p.pts[0], -1)); this.ui.read(`<b class="g">P</b> = ${pt(p.pts[0])}<br><b class="u">Q</b> = ${pt(p.pts[1])}<br><b class="v">R</b> = ${pt(p.pts[2])}<div class="sub">the glass: ax + by + cz = d</div>`);
      this.goal('Find the plane through P, Q and R. Set it, then call the glass.', ['Two arrows in the plane: Q − P and R − P. What is orthogonal to both?', `The cross product is ${pt(N)}. You can divide it by a common factor. Then d is the normal dotted with P.`, `${plane(p.n, p.d)}, or any nonzero multiple of it.`]);
      this.row({ list: [...dirs.map(name => ({ name, v: 0, min: -30, max: 30, color: COL.gold })), { name: 'd', v: 0, min: -90, max: 90, color: COL.w }], go: go('Call the glass', x => { const n = x.slice(0, 3), d = x[3]; if (zero(n)) return no('With a = b = c = 0 there is no plane.'); pane.set(n, d); const on = p.pts.map(q => dot(n, q) === d); ls.forEach((l, i) => l.light(on[i])); if (on.every(Boolean)) return won(`${plane(n, d)} holds all three.`); const c = on.filter(Boolean).length; no(par(n, p.n) ? 'The tilt is right, but the glass is in the wrong place. Check d.' : c ? `The glass touches ${c === 1 ? 'only one lantern' : 'two lanterns'}. The tilt is off.` : 'The glass misses all three. Check the normal vector first.'); }) });
    }
    if (p.kind === 'hit') {
      this.lamp(p.p, COL.u, pt(p.p), p.d); const pane = new Pane(this, 7, p.ans.map((x, i) => 0.7 * x + 0.3 * [0, 2, 2][i]), { arrow: false, opacity: 0.36 }), m = this.marker(COL.w); pane.set(p.n, p.c); m.at([0, 0, 0]); this.ui.read(`the beam: ${this.line({ p: p.p, d: p.d }, 't', 'u')}<br>the glass: <span class="g">${plane(p.n, p.c)}</span>`);
      const co = dot(p.n, p.d), c0 = dot(p.n, p.p); this.goal('Put the green light where the beam will hit the glass. Then switch it on.', ['The point is on the beam for some t, and it has to satisfy the equation of the glass.', `Put x, y and z of the beam into the equation: ${side([c0, co], ['', 't'])} = ${num(p.c)}.`, `t = ${num(p.t)}, so the point is ${pt(p.ans)}.`]);
      this.row({ list: xyz(), change: () => m.at(this.dials.vals()), go: go('Switch on the beam', v => { if (eq(v, p.ans)) { this.beam(p.p, p.d, COL.gold, { half: true, grow: 1 }); return won(`Hit, at t = ${num(p.t)}.`); } const on = par(plus(v, p.p, -1), p.d), gl = dot(p.n, v) === p.c; flash(null, 1); no(on ? 'Your point is on the beam, but not on the glass.' : gl ? 'Your point is on the glass, but the beam doesn\'t go there.' : 'Your point is not on the beam and not on the glass.'); }) });
    }
    if (p.kind === 'two') {
      this.lamp(p.p1, COL.u, pt(p.p1), p.d1); this.lamp(p.p2, COL.v, pt(p.p2), p.d2); const m = this.marker(COL.w), show = () => { this.beam(p.p1, p.d1, COL.u, { grow: 1 }); this.beam(p.p2, p.d2, COL.v, { grow: 1 }); }, q = two(p.p1, p.d1, p.p2, p.d2), xy = p.type === 'parallel' ? null : this.xy(p); m.at([0, 0, 0]); this.ui.read(L2());
      this.goal('Do these two lines meet? Set the point where they do, or tell one of the stones why not.', ['First compare the direction vectors. Is one a multiple of the other?', p.type === 'parallel' ? 'One direction is a multiple of the other.' : 'Set the lines equal, with t on one and s on the other. Solve two of the equations, and test the third.', p.type === 'parallel' ? 'They are parallel.' : p.type === 'skew' ? `x and y agree only for t = ${f2(xy[0])} and s = ${f2(xy[1])}, and then z is different. They are skew.` : `t = ${f2(q.t)} and s = ${f2(q.s)}, so they meet at ${pt(p.ans)}.`]);
      this.row({ list: xyz(), change: () => m.at(this.dials.vals()), go: go('Say it: they meet here', v => { if (p.ans && eq(v, p.ans)) { show(); return won(`They meet, at t = ${f2(q.t)} and s = ${f2(q.s)}.`); } const a = par(plus(v, p.p1, -1), p.d1), b = par(plus(v, p.p2, -1), p.d2); no(a ? 'That point is only on the orange line.' : b ? 'That point is only on the blue line.' : 'That point isn\'t on either line.'); }) });
      const say = type => () => { if (this.T.done || this.busy) return; if (p.type === type) { show(); won(type === 'skew' ? 'Not parallel, and they never meet. Skew.' : 'Parallel directions, different places. They never meet.', 4); } else no(type === 'parallel' ? 'Parallel lines have direction vectors that are multiples of each other. These aren\'t.' : p.type === 'parallel' ? 'They never meet, but skew lines are never parallel. Look at the directions.' : 'They do meet somewhere. Solve for t and s.'); };
      this.stones([['They are parallel.', say('parallel')], ['They are skew.', say('skew')]]);
    }
    if (p.kind === 'shift') {
      this.lamp(p.p1, COL.u, pt(p.p1), p.d1); let b = null; const at2 = k => { const q = p.p2.slice(), d = p.d2.slice(); (p.w === 'p' ? q : d)[p.i] = k; return [q, d]; }, kq = p.p2.map((x, i) => p.w === 'p' && i === p.i ? 'k' : x), kd = p.d2.map((x, i) => p.w === 'd' && i === p.i ? 'k' : x), name = `(${kq.map(x => x === 'k' ? x : num(x)).join(', ')})`, put = () => { b?.remove(); const [q, d] = at2(this.dials.vals()[0]); b = this.lamp(q, COL.v, name, zero(d) ? null : d); };
      this.ui.read(L2('t', 's', kq, kd)); const o = [0, 1, 2].filter(j => j !== p.i).map(j => `${side([p.p1[j], p.d1[j]], ['', 't'])} = ${side([p.p2[j], p.d2[j]], ['', 's'])}`);
      this.goal('Find the k that makes the two lines meet.', [`Two of the equations have no k in them: ${o.join(' and ')}.`, `They give t = ${num(p.t)} and s = ${num(p.s)}. Now the third one tells you k.`, `k = ${num(p.ans)}, and they meet at ${pt(p.h)}.`]);
      this.row({ list: [{ name: 'k', v: p.ans === 0 ? 1 : 0, color: COL.v, min: p.w === 'p' ? 0 : -9 }], change: put, go: go('Switch on both beams', ([k]) => { const [q, d] = at2(k); if (zero(d)) return no('That direction is the zero vector, so there is no line.'); const x = this.beam(p.p1, p.d1, COL.u, { grow: 0.8 }), y = this.beam(q, d, COL.v, { grow: 0.8 }); if (k === p.ans) { this.lantern(p.h, '', { label: false, lit: true }); return won(`They meet at ${pt(p.h)}, with t = ${num(p.t)} and s = ${num(p.s)}.`, 4); } flash({ remove() { x.remove(); y.remove(); } }, 4); const n = cross(p.d1, d), g = zero(n) ? 0 : Math.abs(dot(plus(q, p.p1, -1), n)) / len(n); no(g ? `They miss. The closest they get is ${num(Math.max(0.01, Math.round(g * 100) / 100))}.` : 'With that k they are parallel.'); }) }); put();
    }
    if (p.kind === 'drones') {
      this.lamp(p.p1, COL.u, pt(p.p1), p.d1); this.lamp(p.p2, COL.v, pt(p.p2), p.d2); const dr = C2.map(c => { const g = this.add(new THREE.Group()); g.add(new THREE.Mesh(merge([bake(new THREE.SphereGeometry(0.22, 8, 6).scale(1, 0.6, 1), c, { lo: 0.6 }), ...[0, 1, 2, 3].flatMap(j => { const x = Math.cos(j * Math.PI / 2 + 0.78) * 0.45, z = Math.sin(j * Math.PI / 2 + 0.78) * 0.45; return [bake(at(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 10), x, 0.1, z), 0xf4f1ea), bake(at(new THREE.BoxGeometry(0.06, 0.06, 0.06), x, 0.05, z), c)]; })]), solid())); g.add(glow(c, 2, 0.7)); return g; });
      const land = [[p.p1, p.d1], [p.p2, p.d2]].map(([q, d]) => d[2] < 0 ? q[2] / -d[2] : 99), put = (x, k) => { dr[0].position.copy(P(plus(p.p1, p.d1, clamp(x, 0, land[0])))).y += 0.3; dr[1].position.copy(P(plus(p.p2, p.d2, clamp(x - k, 0, land[1])))).y += 0.3; }; put(0, 0); this.ui.read(`${L2('t', 's')}<div class="sub">t = seconds since orange took off. s = seconds since blue took off.</div>`);
      this.goal('Orange leaves now. How many seconds later should blue leave, so that they meet in the air?', ['Their paths have to share a point. Use t for one drone and s for the other, because they take off at different times.', p.never ? 'Solve the x and y equations. Then check z.' : `The paths cross when orange has flown ${p.t} seconds and blue has flown ${p.s}.`, p.never ? `x and y agree at t = ${p.t} and s = ${p.s}, but z doesn't. No delay can help.` : `Blue should wait ${p.t} − ${p.s} = ${p.ans} ${p.ans === 1 ? 'second' : 'seconds'}.`]);
      this.row({ list: [{ name: 'delay', v: p.ans === 0 ? 1 : 0, min: 0, max: 9, color: COL.v }], go: go('Launch', ([k]) => {
        this.busy = true; this.s.rush(3, { vol: 0.2 }); const good = !p.never && k === p.ans, T = good ? p.t : Math.max(p.t, p.s + k) + 1, a = this.beam(p.p1, p.d1, COL.u, { opacity: 0.35, half: true }), b = this.beam(p.p2, p.d2, COL.v, { opacity: 0.35, half: true });
        this.e.tween(0.55 * T, x => put(x * T, k), x => x).then(() => { if (good) { const l = this.add(glow(COL.gold, 7, 1)); l.position.copy(dr[0].position); won(`They meet after ${p.t} seconds. Orange flew ${p.t} and blue flew ${p.s}.`); return; } no(p.never ? 'They missed. Look closely at the two paths.' : 'The paths cross, but the drones get there at different times.'); this.e.wait(2).then(() => { a.remove(); b.remove(); put(0, 0); this.busy = false; }); });
      }) }); this.stones([['No delay will work.', () => { if (this.busy || this.T.done) return; if (p.never) { this.beam(p.p1, p.d1, COL.u, { grow: 1 }); this.beam(p.p2, p.d2, COL.v, { grow: 1 }); won('Right. The paths are skew, so there is no place to meet.', 4); } else no('The paths do cross. Find t and s for the crossing.'); }]]);
    }
    if (p.kind === 'foot') {
      const l = this.lantern(p.p, ''), pane = new Pane(this, 9, p.ans, { arrow: false, opacity: 0.36 }), m = this.marker(COL.w), nn = dot(p.n, p.n), c0 = dot(p.n, p.p); pane.set(p.n, p.c); m.at([0, 0, 0]); this.ui.read(`the glass: <span class="g">${plane(p.n, p.c)}</span><br>the lantern: ${pt(p.p)}`);
      this.goal('Which point of the glass is closest to the lantern? Put the green light there.', ['The shortest way to the glass is straight along its normal vector.', `Walk from the lantern: ${pt(p.p)} + t${pt(p.n)}. Put it into the equation: ${side([c0, nn], ['', 't'])} = ${num(p.c)}.`, `t = ${num(-p.s)}, so the point is ${pt(p.ans)}.`]);
      this.row({ list: xyz(), change: () => m.at(this.dials.vals()), go: go('Measure from here', v => { if (eq(v, p.ans)) { this.add(tube(l.q, P(v), COL.gold, 0.05)); l.light(true); return won(`Straight along the normal vector. The distance is ${num(Math.abs(p.s) * len(p.n))}.`); } no(dot(p.n, v) === p.c ? `That is on the glass, but ${f2(len(plus(v, p.p, -1)))} from the lantern. You can get closer.` : 'That point isn\'t on the glass. Put it into the equation and see.'); }) });
    }
  }
  xy({ p1, d1, p2, d2 }) { const D = d2[0] * d1[1] - d1[0] * d2[1], a = p2[0] - p1[0], b = p2[1] - p1[1]; return [(d2[0] * b - a * d2[1]) / D, (d1[0] * b - d1[1] * a) / D]; } // where two shadows cross on the ground
}
