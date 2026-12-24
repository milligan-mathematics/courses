// Chapter 11. A crystal built on the three rows of a matrix. Its volume is |det A|, and a tank of light shows it.
import { Level, THREE, COL, css, M, wordGate, stoneArch, pedestal, pick, int, shuffle, det3, clamp } from '../common.js';
import { Arrow, grid, glow, glowMat, sign, tube, num, rng, dots, bake, merge, solid, at } from '../engine.js';

const C3 = [COL.u, COL.v, COL.w], SUB = ['₁', '₂', '₃'], CLS = ['u', 'v', 'w'], POS = 0x8fe4ff, NEG = 0xff7ad0;
export const det = A => det3(...A);
export const STORY = { box: [[2, 0, 0], [0, 3, 0], [0, 0, 2]], ring: [2, 3], crooked: [[2, 0, 0], [-4, 3, 0], [2, -3, 3]], wall: [[3, 0, 0], [0, 0, 3], [1, -2, 1]], carry: [[1, 0, 0], [0, 1, 0], [0, 0, 2]], A: [[1, 1, 0], [-1, 1, 0], [0, 0, 1]], B: [[1, 0, 1], [0, 3, 0], [0, 0, 1]] };
const term = (c, s) => `${c < 0 ? '−' : '+'} ${Math.abs(c) === 1 ? '' : Math.abs(c) === 0.5 ? '½' : num(Math.abs(c))}${s}`;
const R = i => 'R' + SUB[i];
// Row operations as data: ['swap', i, j], ['mul', i, c], ['add', i, j, c] (row i gets c times row j), ['all', c].
export const opName = o => o[0] === 'swap' ? `${R(o[1])} ↔ ${R(o[2])}` : o[0] === 'mul' ? `${term(o[2], R(o[1])).replace('+ ', '').replace('− ', '−')} → ${R(o[1])}` : o[0] === 'all' ? `${num(o[1])}A → A` : `${R(o[1])} ${term(o[3], R(o[2]))} → ${R(o[1])}`;
export const doOp = (A, o) => { const B = A.map(r => r.slice()); if (o[0] === 'swap') [B[o[1]], B[o[2]]] = [B[o[2]], B[o[1]]]; else if (o[0] === 'mul') B[o[1]] = B[o[1]].map(x => x * o[2]); else if (o[0] === 'all') return B.map(r => r.map(x => x * o[1])); else B[o[1]] = B[o[1]].map((x, k) => x + o[3] * B[o[2]][k]); return B; };
export const factor = o => o[0] === 'swap' ? -1 : o[0] === 'mul' ? o[2] : o[0] === 'all' ? o[1] ** 3 : 1;
const MOVES = [['swap', 0, 1], ['mul', 0, 2], ['mul', 1, 3], ['all', 2], ['mul', 2, 0.5], ['add', 2, 0, 1]];
export function fewest(from, to, max = 5) { let F = [[from, []]]; const seen = new Set([from]); for (let n = 1; n <= max; n++) { const G = []; for (const [v, w] of F) for (const m of MOVES) { const x = v * factor(m); if (seen.has(x)) continue; if (x === to) return [...w, m]; seen.add(x); G.push([x, [...w, m]]); } F = G; } return null; }
const big = A => Math.max(...A.flat().map(Math.abs)), put = (p, k) => p.A.map((r, i) => r.map((x, j) => p.at.some(q => q[0] === i && q[1] === j) ? k : x)); // the matrix with k filled in
// Expressions for "det of ...": the text, the steps (what each piece multiplies by), and the reason.
const RULES = {
  '2A': (a) => [['2, in all three rows', 8], ['A', a]], '−A': (a) => [['−1, in all three rows', -1], ['A', a]], 'A²B': (a, b) => [['B', b], ['A', a], ['A', a]], '2AB': (a, b) => [['B', b], ['A', a], ['2, in all three rows', 8]],
  'AᵀB': (a, b) => [['B', b], ['Aᵀ', a]], 'A⁻¹B': (a, b) => [['B', b], ['A⁻¹', 1 / a]], '2A⁻¹': (a) => [['A⁻¹', 1 / a], ['2, in all three rows', 8]], 'A⁻¹B²': (a, b) => [['B', b], ['B', b], ['A⁻¹', 1 / a]], '2B⁻¹A': (a, b) => [['A', a], ['B⁻¹', 1 / b], ['2, in all three rows', 8]], 'A⁻¹BA': (a, b) => [['A', a], ['B', b], ['A⁻¹', 1 / a]],
};
const ruleVal = p => Math.round(RULES[p.expr](p.a, p.b).reduce((s, x) => s * x[1], 1) * 1e6) / 1e6;

export function gen(tier, r, k) {
  const kind = (tier === 1 ? ['tri', 'tri', 'near', 'tri', 'near'] : tier === 2 ? ['full', 'ops', 'full', 'ops', 'full'] : [pick(r, ['k', 'k2']), 'few', 'rule', pick(r, ['k', 'k2']), pick(r, ['few', 'rule'])])[k - 1] ?? 'tri';
  const nz = (a, b) => { let x; do x = int(r, a, b); while (!x); return x; };
  for (;;) {
    if (kind === 'tri' || kind === 'near') {
      const a = int(r, 1, 4), b = int(r, 1, 4), c = int(r, 1, 4), d = a * b * c; if (d < 4 || d > 36) continue; let r1 = [a, 0, 0], r2 = [0, b, 0], r3 = [0, 0, c]; const add = (x, y, m) => x.map((v, i) => v + m * y[i]);
      r2 = add(r2, r1, nz(-2, 2)); if (kind === 'near') r1 = add(r1, r2, pick(r, [-1, 1])); r3 = add(add(r3, r1, int(r, -2, 2)), r2, int(r, -1, 1)); const A = [r1, r2, r3]; if (big(A) > 6 || !(r3[0] || r3[1])) continue; return { kind, A, d };
    }
    if (kind === 'full') {
      const T = [[nz(-2, 3), int(r, -2, 3), int(r, -2, 3)], [0, nz(-3, 3), int(r, -2, 3)], [0, 0, r() < 0.12 ? 0 : nz(-4, 4)]]; const m = nz(-2, 2), n = int(r, -2, 2), q = nz(-2, 2); let A = doOp(T, ['add', 2, 1, q]); A = doOp(A, ['add', 1, 0, m]); A = doOp(A, ['add', 2, 0, n]);
      const d = det(A); if (big(A) > 8 || Math.abs(d) > 36 || A.flat().filter(x => !x).length > 2 || Math.abs(d) === 1) continue; return { kind, A, d, ops: [m, n, q] };
    }
    if (kind === 'ops') {
      const A = [0, 1, 2].map(() => [int(r, -2, 3), int(r, -2, 3), int(r, -2, 3)]), d0 = det(A); if (Math.abs(d0) < 2 || Math.abs(d0) > 7) continue;
      const some = shuffle(r, [0, 1, 2]), s = shuffle(r, [0, 1, 2]).slice(0, 2).sort(), t = shuffle(r, [0, 1, 2]); const ops = shuffle(r, [['swap', ...s], ['mul', some[0], pick(r, [2, 3, -2, -1])], ['add', t[0], t[1], nz(-3, 3)], r() < 0.5 ? ['mul', some[1], pick(r, [2, -1, 3])] : ['swap', ...shuffle(r, [0, 1, 2]).slice(0, 2).sort()]]).slice(0, 3 + (r() < 0.5));
      const F = ops.reduce(doOp, A), d = det(F); if (big(F) > 14 || Math.abs(d) > 48 || d === d0 || !ops.some(o => o[0] === 'add')) continue; return { kind, A, d0, ops, d };
    }
    if (kind === 'k') {
      const A = [0, 1, 2].map(() => [int(r, -2, 3), int(r, -2, 3), int(r, -2, 3)]), at = [[int(r, 0, 2), int(r, 0, 2)]], f = x => det(put({ A, at }, x)), b = f(0), a = f(1) - b, k0 = nz(-4, 5), t = a * k0 + b; if (!a || Math.abs(a) > 5 || Math.abs(t) > 30 || (r() < 0.4 && t) || A.flat().filter(x => !x).length > 2) continue;
      let start; do start = int(r, -5, 5); while (Math.abs(start - k0) < 2); return { kind, A, at, t, ks: [k0], start };
    }
    if (kind === 'k2') {
      const A = [0, 1, 2].map(() => [int(r, -2, 3), int(r, -2, 3), int(r, -2, 3)]), i = shuffle(r, [0, 1, 2]), j = shuffle(r, [0, 1, 2]), at = [[i[0], j[0]], [i[1], j[1]]], f = x => det(put({ A, at }, x)), ks = []; for (let x = -6; x <= 6; x++) if (f(x) === 0) ks.push(x); if (ks.length !== 2 || f(0) === 0 && ks.includes(1)) continue;
      const start = pick(r, [-2, -1, 0, 1, 2, 3]); if (ks.includes(start)) continue; return { kind, A, at, t: 0, ks, start };
    }
    if (kind === 'rule') { const p = { kind, a: pick(r, [2, 3, 4, 5, -2, -3, -4]), b: pick(r, [2, 3, 6, -2, -3, -6, -5, 4]), expr: pick(r, Object.keys(RULES)) }; p.d = ruleVal(p); if (!Number.isInteger(p.d) || Math.abs(p.d) > 80 || p.a === p.b) continue; return p; }
    const d0 = pick(r, [1, 2, 3, 5, -1, -2, -3]), n = int(r, 2, 4); let t = d0; for (let i = 0; i < n; i++) t *= factor(pick(r, MOVES)); if (!Number.isInteger(t) || Math.abs(t) > 72 || Math.abs(t) === Math.abs(d0)) continue; const w = fewest(d0, t); if (!w || w.length !== n) continue; return { kind: 'few', d0, t, n };
  }
}
export function valid(p) {
  if (p.kind === 'tri') return p.A[0][1] === 0 && p.A[0][2] === 0 && p.A[1][2] === 0 && p.A[0][0] * p.A[1][1] * p.A[2][2] === p.d && det(p.A) === p.d && p.d > 0;
  if (p.kind === 'near') { const c = -p.A[0][1] / p.A[1][1]; if (!Number.isInteger(c) || !c) return false; const B = doOp(p.A, ['add', 0, 1, c]); return det(p.A) === p.d && p.d > 0 && !B[0][1] && !B[0][2] && !B[1][2] && B[0][0] * B[1][1] * B[2][2] === p.d; } // the lean in the hint makes it triangular
  if (p.kind === 'full') return det(p.A) === p.d;
  if (p.kind === 'ops') return det(p.A) === p.d0 && p.d === p.d0 * p.ops.reduce((s, o) => s * factor(o), 1) && det(p.ops.reduce(doOp, p.A)) === p.d;
  if (p.kind === 'k' || p.kind === 'k2') { const all = []; for (let k = -9; k <= 9; k++) if (det(put(p, k)) === p.t) all.push(k); return all.join() === p.ks.join() && !p.ks.includes(p.start); }
  if (p.kind === 'rule') { const { a, b } = p, v = { '2A': 8 * a, '−A': -a, 'A²B': a * a * b, '2AB': 8 * a * b, 'AᵀB': a * b, 'A⁻¹B': b / a, '2A⁻¹': 8 / a, 'A⁻¹B²': b * b / a, '2B⁻¹A': 8 * a / b, 'A⁻¹BA': b }[p.expr]; return Math.abs(v - p.d) < 1e-9 && Number.isInteger(p.d); }
  const w = fewest(p.d0, p.t); return w.length === p.n && w.reduce((s, o) => s * factor(o), p.d0) === p.t && !fewest(p.d0, p.t, p.n - 1);
}

const lerpA = (A, B, x) => A.map((r, i) => r.map((v, j) => v + (B[i][j] - v) * x)), corner = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], QUADS = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]], SHADE = [0.35, 1, 0.55, 0.75, 0.62, 0.85];
const UP = new THREE.Vector3(0, 1, 0);

class Crystal { // the box on three rows: faces, edges, unit pieces and sparks, redrawn whenever a row changes
  constructor(L, { r = 0.09, arrows = true } = {}) {
    this.g = L.add(new THREE.Group()); this.rows = null; const col = new Float32Array(108); QUADS.forEach((_, q) => { for (let i = 0; i < 6; i++) col.fill(SHADE[q], q * 18 + i * 3, q * 18 + i * 3 + 3); });
    const fg = this.fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(108), 3)); fg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.face = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ vertexColors: true, color: POS, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    this.edge = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: POS, fog: false }), 12); this.er = r * 0.42;
    const lg = this.lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(1800), 3)); this.line = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: POS, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.dust = dots(150, { color: 0xffffff, size: 0.2, opacity: 0.8 }); const q = rng(4); this.dp = Array.from({ length: 150 }, () => [q(), q(), q()]);
    this.g.add(this.face, this.edge, this.line, this.dust); for (const o of [this.face, this.edge, this.line]) o.frustumCulled = false;
    this.arr = arrows ? C3.map((c, i) => { const a = new Arrow(c, { r }), s = sign(R(i), { size: 0.4, billboard: true, color: css(c), pad: 0.35 }); this.g.add(a, s); a.tag = s; return a; }) : [];
  }
  map(c) { const A = this.rows, m = j => c[0] * A[0][j] + c[1] * A[1][j] + c[2] * A[2][j]; return M(m(0), m(1), m(2), this.U).add(this.O); }
  set(rows, U = this.U, O = this.O, cells = this.cells ?? [1, 1, 1]) {
    this.rows = rows; this.U = U; this.O = O.clone(); this.cells = cells; const p = corner.map(c => this.map(c)), a = this.fg.attributes.position, d = this.det = det(rows);
    QUADS.forEach((q, i) => [0, 1, 2, 0, 2, 3].forEach((v, j) => p[q[v]].toArray(a.array, (i * 6 + j) * 3))); a.needsUpdate = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(); EDGES.forEach(([i, j], n) => { const e = p[j].clone().sub(p[i]), l = Math.max(e.length(), 1e-4); q.setFromUnitVectors(UP, e.divideScalar(l)); m.compose(p[i], q, s.set(this.er, l, this.er)); this.edge.setMatrixAt(n, m); }); this.edge.instanceMatrix.needsUpdate = true;
    const l = this.lg.attributes.position; let n = 0; for (let ax = 0; ax < 3; ax++) { const b = (ax + 1) % 3, c = (ax + 2) % 3; for (let i = 0; i <= cells[b]; i++) for (let j = 0; j <= cells[c]; j++) { if (n > 298) break; const x = [0, 0, 0]; x[b] = i / cells[b]; x[c] = j / cells[c]; this.map(x).toArray(l.array, n++ * 3); x[ax] = 1; this.map(x).toArray(l.array, n++ * 3); } } l.needsUpdate = true; this.lg.setDrawRange(0, n);
    this.dp.forEach((c, i) => this.map(c).toArray(this.dust.p, i * 3)); this.dust.touch(); const c = Math.abs(d) < 0.02 ? 0xffffff : d > 0 ? POS : NEG; for (const o of [this.face, this.edge, this.line]) o.material.color.set(c);
    this.arr.forEach((a, i) => { const t = p[[1, 2, 4][i]]; a.set(p[0], t); a.tag.position.copy(t).addScaledVector(t.clone().sub(p[0]).normalize(), 0.45); a.tag.position.y += 0.3; }); return this;
  }
}
const H = 8;
class Tank { // a glass column: the light stands at the volume, blue for positive and pink for negative
  constructor(L) {
    this.L = L; const g = this.g = L.add(new THREE.Group()); g.add(new THREE.Mesh(merge([bake(at(new THREE.CylinderGeometry(1.35, 1.6, 0.5, 12), 0, 0.25, 0), 0x6f8fb0), bake(at(new THREE.CylinderGeometry(1.35, 1.25, 0.3, 12), 0, H + 0.65, 0), 0x6f8fb0)]), solid()));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, H, 24, 1, true).translate(0, H / 2 + 0.5, 0), glowMat(0x9fd8ff, 0.09, { side: THREE.DoubleSide })));
    this.liq = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: POS, transparent: true, opacity: 0.75, fog: false })); this.liq.position.y = 0.5; this.top = glow(POS, 4.5, 0.6); g.add(this.liq, this.top);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.09, 8, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: COL.gold, fog: false })); this.ring.visible = false; g.add(this.ring); this.val = 0; this.show = true; this.cap = 20; this.tag = null; this.mtag = null; this.scale(20); this.set(0);
  }
  scale(cap) { this.cap = cap; if (this.ticks) { this.g.remove(this.ticks); this.ticks.traverse(o => { o.material?.map?.dispose(); o.geometry?.dispose(); }); } const T = this.ticks = new THREE.Group(), p = []; const st = cap <= 20 ? 1 : cap <= 40 ? 5 : 10; for (let v = 0; v <= cap; v += st) { const y = 0.5 + v / cap * H; for (let i = 0; i < 24; i++) for (const j of [0, 1]) { const a = (i + j) / 24 * 6.2832; p.push(Math.cos(a) * 1.17, y, Math.sin(a) * 1.17); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); T.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.35, fog: false }))); this.g.add(T); this.y = v => 0.5 + Math.min(1.02, Math.abs(v) / cap) * H; this.set(this.val); if (this.mark !== undefined) this.setMark(this.mark); }
  text(k, s, x, y, color) { const o = this[k]; if (o?.txt !== s) { if (o) { this.g.remove(o); o.material.map.dispose(); o.material.dispose(); } if (!s) { this[k] = null; return; } const n = this[k] = sign(s, { size: 0.62, billboard: true, color }); n.txt = s; this.g.add(n); } this[k]?.position.set(x, y, 0); }
  set(v) { this.val = v; const c = v < -1e-6 ? NEG : POS, h = this.show ? this.y(v) - 0.5 : 0; this.liq.visible = h > 0.004; this.liq.scale.y = Math.max(h, 0.001); this.liq.material.color.set(c); this.top.material.color.set(c); this.top.position.y = 0.5 + h; this.top.visible = this.liq.visible; this.text('tag', this.show ? num(Math.round(v * 10) / 10) : '?', -2.1, this.show ? this.y(v) : 1.2, this.show ? css(c) : '#f4f1ea'); }
  setMark(v) { this.mark = v; if (v === undefined) { this.ring.visible = false; this.text('mtag', null); return; } this.ring.visible = true; const c = v < 0 ? NEG : COL.gold; this.ring.material.color.set(c); this.ring.position.y = this.y(v); this.text('mtag', num(v), 2.3, this.y(v), css(c)); }
}

export default class extends Level {
  constructor(g) {
    super(g); this.speed = 6; this.eye = 1.7; this.chord = [45, 52, 57, 64, 68]; this.sky = { top: 0x06182c, mid: 0x1d6f8f, bot: 0x03101c, fog: 0x0b3148, density: 0.014, aurora: 1.1, stars: 1, ca: 0x5ff0e0, cb: 0x9fb4ff };
    this.start = { pos: M(-0.7, -11.5), yaw: 0, pitch: 0.05 }; this.posts = []; this.hall = false; this.stage = 0; const r = rng(23);
    // The cave: a faceted shell, open above (stars) and open to the north (the hall).
    const sh = new THREE.IcosahedronGeometry(24, 3), sp = sh.attributes.position, keep = []; const wob = v => { const n = v.clone().normalize(), k = 1 + 0.1 * Math.sin(n.x * 7 + n.y * 5) + 0.09 * Math.sin(n.z * 8 - n.y * 6 + 1); return v.multiplyScalar(k); };
    for (let i = 0; i < sp.count; i += 3) { const t = [0, 1, 2].map(j => wob(new THREE.Vector3().fromBufferAttribute(sp, i + j))), c = t[0].clone().add(t[1]).add(t[2]).divideScalar(3); if (c.y < -7 || (c.y > 15 && Math.hypot(c.x, c.z) < 13) || (c.z < -13 && Math.abs(c.x) < 6.5 && c.y < 11)) continue; t.forEach(v => keep.push(v.x, v.y, v.z)); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(keep.length / 3 * 2), 2)); this.rock = solid(); this.rock.color.setScalar(0.62); this.add(new THREE.Mesh(bake(cg, 0x2f7f9f, { lo: 0.3, tint: 0x7a6bff, amt: 0.35 }), this.rock));
    const spike = bake(new THREE.ConeGeometry(0.5, 1, 5).translate(0, 0.5, 0), 0x9fe6ff, { lo: 0.28, tint: 0x6a5cff, amt: 0.3 }), N = 190, im = this.add(new THREE.InstancedMesh(spike, solid(), N)), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); im.frustumCulled = false; this.ice = im.material; this.ice.color.setScalar(0.62);
    for (let i = 0; i < N; i++) { const hall = i > 120, s = 0.6 + 2.2 * r() ** 2, h = s * (2 + 2.5 * r()); let p, down = false;
      if (hall) { const w = r() < 0.5 ? -1 : 1, y = 20 + 46 * r(); p = M(w * ((y > 39 ? 11.5 : 6.4) + 3 * r()), y); down = r() < 0.25; } else { const a = r() * 6.2832, d = 18.2 + 3 * r(); if (Math.sin(a) > 0.8) { m.makeScale(0, 0, 0); im.setMatrixAt(i, m); continue; } down = i % 3 === 0; p = down ? M(Math.cos(a) * (12 + 6 * r()), Math.sin(a) * (12 + 6 * r())) : M(Math.cos(a) * d, Math.sin(a) * d); }
      e.set((down ? Math.PI : 0) + 0.3 * (r() - 0.5), r() * 6, 0.3 * (r() - 0.5)); q.setFromEuler(e); if (down) p.y = hall ? 11 + 3 * r() : 24 - 0.36 * Math.hypot(p.x, p.z); m.compose(p, q, new THREE.Vector3(s, h * (down ? 1.3 : 1), s)); im.setMatrixAt(i, m); }
    const gr = this.gr = this.add(grid({ size: 220, unit: 1.7, fade: 30, alpha: 0.9, floor: 0x0a2a40, floorA: 1, colorA: 0x4f9fc0, colorB: 0x4f9fc0 })); this.every(() => gr.u.eye.value.copy(this.p.pos).setY(0)); const z0 = this.zero = this.add(glow(COL.white, 1.6, 0.8)); z0.position.y = 0.1;
    const snow = this.add(dots(220, { color: 0xdff6ff, size: 0.16, opacity: 0.7 })), sn = Array.from({ length: 220 }, () => [36 * (r() - 0.5), 18 * r(), 90 * r() - 68, 0.3 + r()]); this.every(dt => { sn.forEach((p, i) => { p[1] -= dt * 0.35 * p[3]; if (p[1] < 0) p[1] += 18; snow.p.set([p[0] + 0.5 * Math.sin(p[1] + p[3] * 9), p[1], p[2]], i * 3); }); snow.touch(); });
    this.tank = new Tank(this); this.tank.g.position.copy(M(8.2, 7.5)); this.every(() => { this.tank.top.scale.setScalar(4.2 + 0.4 * Math.sin(this.e.time * 2)); });
    this.held = null; this.every(() => this.carryOn());
  }
  begin() { if (this.tier) { this.practice({ gen, load: p => this.load(p) }); return; } this.step1(); }

  /* ---- the crystal ---- */
  fit(list, floor = false) { // choose a scale and a corner so that every matrix in the list fits on the pad
    const P = list.flatMap(A => corner.map(c => [0, 1, 2].map(j => c[0] * A[0][j] + c[1] * A[1][j] + c[2] * A[2][j]))), lo = [0, 1, 2].map(j => Math.min(...P.map(p => p[j]))), hi = [0, 1, 2].map(j => Math.max(...P.map(p => p[j])));
    const U = Math.min(floor ? 1.7 : 2.3, (floor ? 9 : 10.5) / (hi[0] - lo[0]), 9 / (hi[1] - lo[1]), 7 / (hi[2] - lo[2])); return { U, O: M(-(lo[0] + hi[0]) / 2 * U - (floor ? 2 : 0.5), 1.5 - (lo[1] + hi[1]) / 2 * U, floor ? 0.02 : 0.25 - lo[2] * U), box: [lo, hi] };
  }
  place(c, A, f, cells) { c.set(A, f.U, f.O, cells); this.gr.position.set(f.O.x, 0, f.O.z); this.gr.u.unit.value = f.U; this.zero.position.copy(f.O); if (f.O.y > 0.5) { const t = this.add(tube(new THREE.Vector3(f.O.x, 0, f.O.z), f.O, 0x5f8fb0, 0.05)); void t; } }
  morph(B, s = 0.8, live = this.tank.show) { const A = this.C.rows; this.busy = true; return this.e.tween(s, x => { this.C.set(lerpA(A, B, x)); if (live) this.tank.set(this.C.det); }).then(() => { this.C.set(B); if (live) this.tank.set(this.C.det); this.busy = false; this.draw?.(); }); }
  matHTML(A, hide) { return `<span class="mat" style="grid-template-columns:repeat(3,auto)">${A.map((r, i) => r.map((x, j) => `<span class="${CLS[i]}">${hide?.(i, j) ?? num(x)}</span>`).join('')).join('')}</span>`; }
  // Take hold of the tip of a row and walk. mode 'lean': it slides along the other rows. mode 'free': it goes where you go.
  handle(i, mode = 'lean') {
    const tip = () => this.C.map([0, 1, 2].map(j => +(j === i))), hand = () => { const t = tip(); const o = new THREE.Vector3(); for (const j of [0, 1, 2]) if (j !== i) { const d = t.clone().sub(this.C.map([0, 1, 2].map(k => +(k === j)))).setY(0), l = d.length(); if (l < 1.6) o.add((l < 0.05 ? d.set(i - j, 0, 0) : d).setLength(Math.max(0, 1.6 - l) / 2)); } return new THREE.Vector3(t.x + o.x, 1.25, t.z + o.z); }, rod = this.add(tube(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), C3[i], 0.025, 0.8)), knob = this.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshBasicMaterial({ color: C3[i], fog: false }))), h = this.add(glow(C3[i], 1.6, 0.7));
    const it = this.item({ pos: hand, r: 3.6, when: () => !this.held && !this.busy && !h.gone, label: () => `Take hold of ${R(i)}`, act: () => this.grab(i, mode) }); const f = this.every(t0 => { void t0; const p = hand(), t = tip(); rod.setEnds(p, t.distanceTo(p) < 0.05 ? t.clone().setY(t.y + 0.05) : t); knob.position.copy(p); h.position.copy(p); h.scale.setScalar(1.5 + 0.3 * Math.sin(this.e.time * 4 + i)); });
    const o = { i, it, hand, off: () => { h.gone = true; this.drop(it); this.un(f); for (const x of [rod, knob, h]) x.removeFromParent(); } }; (this.hands ??= []).push(o); return o;
  }
  noHands() { this.letGo(true); (this.hands ?? []).forEach(h => h.off()); this.hands = []; }
  grab(i, mode) {
    this.s.grab?.(); this.s.note(55 + 4 * i, { len: 0.5 }); const it = this.item({ always: true, pos: new THREE.Vector3(), label: 'Let go', act: () => this.letGo() }); this.held = { i, mode, p0: this.p.pos.clone(), r0: this.C.rows.map(r => r.slice()), it, c: [0, 0] };
    if (mode === 'lean') { const t = this.C.map([0, 1, 2].map(j => +(j === i))), rails = []; for (const j of [0, 1]) if (j !== i) { const d = M(...this.C.rows[j], this.C.U).normalize().multiplyScalar(9); rails.push(this.add(tube(t.clone().sub(d), t.clone().add(d), C3[j], 0.02, 0.5))); } this.held.rails = rails; }
  }
  carryOn() {
    const h = this.held; if (!h) return; const U = this.C.U, d = [(this.p.pos.x - h.p0.x) / U, -(this.p.pos.z - h.p0.z) / U], soft = x => { const n = Math.round(x), t = Math.abs(x - n); return n + (t < 0.28 ? 0 : Math.sign(x - n) * (t - 0.28) / 0.22 * 0.5); }, A = h.r0.map(r => r.slice()), i = h.i;
    if (h.mode === 'free') { const y = soft(h.r0[i][1] + d[1]); A[i][0] = h.r0[i][0] + d[0]; A[i][1] = clamp(y, -3, 3); h.next = () => { const B = A.map(r => r.slice()); B[i] = B[i].map(Math.round); return B; }; }
    else {
      let c = [0, 0]; if (i === 2) { const [a, b] = A, D = a[0] * b[1] - a[1] * b[0]; c = [(d[0] * b[1] - d[1] * b[0]) / D, (a[0] * d[1] - a[1] * d[0]) / D]; } else { const o = A[1 - i], n = o[0] ** 2 + o[1] ** 2; c[1 - i] = (d[0] * o[0] + d[1] * o[1]) / n; }
      c = c.map(x => clamp(x, -5, 5)); h.c = c.map(Math.round); const s = c.map(soft); for (let j = 0; j < 3; j++) A[i][j] += s[0] * h.r0[0][j] * (i !== 0) + s[1] * h.r0[1][j] * (i !== 1); h.next = () => { const B = h.r0.map(r => r.slice()); for (let j = 0; j < 3; j++) B[i][j] += (i !== 0 ? h.c[0] * h.r0[0][j] : 0) + (i !== 1 ? h.c[1] * h.r0[1][j] : 0); return B; };
    }
    const key = A.flat().map(x => x.toFixed(3)).join(); if (key !== h.key) { if (h.key && h.mode === 'lean' && String(h.c) !== h.cc) this.s.note(67 + 2 * h.c[0] - 2 * h.c[1], { len: 0.25 }); h.cc = String(h.c); h.key = key; this.C.set(A); if (this.tank.show) this.tank.set(this.C.det); this.draw?.(); }
  }
  opText() { const h = this.held; if (!h || h.mode !== 'lean') return ''; const t = [0, 1].filter(j => j !== h.i && h.c[j]).map(j => ' ' + term(h.c[j], R(j))).join(''); return `${R(h.i)}${t} → ${R(h.i)}`; }
  letGo(quiet) { const h = this.held; if (!h) return; this.held = null; this.drop(h.it); h.rails?.forEach(x => x.removeFromParent()); if (h.next) this.C.set(h.next()); if (this.tank.show) this.tank.set(this.C.det); this.draw?.(); if (!quiet) { this.s.thud?.(); this.onLet?.(); } }
  matSolid(A) { return A.every((r, i) => r.every((x, j) => i === j || x === 0)); }

  /* ---- posts, the mark and the valve ---- */
  post(x, y, text, it, { color = 0x6f8fb0, tag = null } = {}) {
    const g = this.add(new THREE.Group()); g.position.copy(M(x, y)); g.add(new THREE.Mesh(pedestalGeo(color), solid())); const s = sign(text, { size: 0.3, billboard: true, maxW: /valve/.test(text) ? 1.4 : 2.2, color: tag ?? '#f4f1ea' }); s.position.y = 1.55 + s.userData.size[1] / 2; g.add(s);
    const o = { g, it: this.item({ pos: () => g.position.clone().setY(1.35), r: 3.2, ...it, when: () => !this.busy && !this.held && (it.when?.() ?? true) }), off: () => { g.removeFromParent(); this.drop(o.it); this.posts = this.posts.filter(p => p !== o); } }; this.posts.push(o); return o;
  }
  dials(x, y, target, done, { pour, valve = 'Open the valve' } = {}) { // two dials move the mark, the valve fills the tank
    const T = this.tank; T.show = false; T.set(0); T.setMark(0); const turn = n => ({ label: () => `Raise the mark by ${n}`, labelQ: () => `Lower the mark by ${n}`, act: () => mv(n), actQ: () => mv(-n) }), mv = n => { const v = T.mark + n; if (Math.abs(v) > 99) return; if (Math.abs(v) > T.cap) T.scale(Math.abs(v) > 40 ? 100 : 40); T.setMark(v); this.s.note(60 + clamp(v, -20, 24), { len: 0.3 }); this.draw?.(); };
    const ps = [this.post(x, y, 'mark ± 1', turn(1), { color: 0xb89a5a }), this.post(x + 2.2, y + 0.3, 'mark ± 10', turn(10), { color: 0xb89a5a })];
    ps.push(this.post(x + 4.5, y + 0.8, valve, { label: () => `${valve}: is it ${num(T.mark)}?`, act: () => {
      this.busy = true; this.s.rush?.(1.4); T.show = true; T.set(0); const go = pour ? pour() : this.e.tween(1.5, x => T.set(target * x)); go.then(() => { this.busy = false; if (T.mark === target) { ps.forEach(p => p.off()); done(); return; } this.s.no(); this.slip(); const a = Math.abs(target), b = Math.abs(T.mark);
        this.say(a === b ? 'Right size, wrong color. The sign of the determinant is off.' : `The light stopped ${a < b ? 'below' : 'above'} your mark. Think again, then move the mark.`); this.busy = true; this.e.wait(1.6).then(() => this.e.tween(0.7, x => T.set(target * (1 - x)))).then(() => { T.show = false; T.set(0); this.busy = false; this.wrong?.(); }); }); } }, { color: 0x5ab0c8 })); return ps;
  }

  /* ---- the story ---- */
  step1() {
    this.C = new Crystal(this); const f = { U: 1.7, O: M(-2.4, -1, 0.02) }; this.place(this.C, STORY.box, f, [2, 3, 2]); this.tank.scale(20); this.tank.show = true; this.tank.set(0); this.draw = () => this.ui.read(`The rows of A are the edges: ${this.matHTML(this.held || this.stage ? this.C.rows : STORY.box)}<div class="sub">${this.stage ? `volume = |det A| = ${num(Math.abs(this.C.det))}${this.held ? ` &nbsp;·&nbsp; ${this.opText()}` : ''}` : 'Three arrows, three rows'}</div>`); this.draw();
    this.tell('A cave of ice, and a crystal the size of a room.', 'It is built on three arrows. They are the rows of a matrix A.'); this.goal('Step inside the crystal.', ['Its walls are only light. Walk right in.', 'It is straight ahead of where you started.', 'Walk forward until you are between the walls.']);
    const w = this.every(() => { const p = this.p.pos, x = (p.x - f.O.x) / f.U, y = -(p.z - f.O.z) / f.U; if (x < 0.15 || x > 1.85 || y < 0.3 || y > 2.8) return; this.un(w); this.s.win(); this.e.tween(2.4, x => this.tank.set(12 * x)).then(() => { this.stage = 1; this.draw(); this.tell('It holds 12 blocks of light: 2 · 3 · 2. The tank keeps count.', 'That number is |det A|, the volume of the box.'); this.step2(); }); });
  }
  step2() {
    const f = this.C, t = M(STORY.ring[0], STORY.ring[1], 0, f.U).add(f.O), ring = this.add(new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.07, 8, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: COL.gold, fog: false }))); ring.position.copy(t).y = 0.1; const beam = this.add(tube(t, t.clone().setY(3.4), COL.gold, 0.03, 0.5));
    this.handle(2); this.goal('Take hold of R₃ and lean the crystal until the tip of R₃ stands over the gold ring. Watch the tank.', ['A green cord hangs from the tip of R₃. Stand by it, press E, and walk.', 'The top slides as you walk. It clicks into place when you have added a whole number of R₁ and R₂.', 'You want R₃ + R₁ + R₂ → R₃. Walk along R₁ (orange) by its length, and along R₂ (blue) by its length. Then press E to let go.']);
    this.onLet = () => { const r = this.C.rows[2]; if (r[0] !== STORY.ring[0] || r[1] !== STORY.ring[1]) { this.say('Not over the ring yet. But look at the tank: still 12.'); return; } this.onLet = null; this.noHands(); ring.removeFromParent(); beam.removeFromParent(); this.s.win(); this.busy = true; this.tell('Not one drop spilled. Same floor, same height, same volume.', 'Adding a multiple of one row to another leans the crystal. It never changes the determinant.'); this.goal('Look at the tank: still 12.'); this.e.wait(7.5).then(() => this.step3()); };
  }
  swapIn(A, f, cells) { const C = this.C, y = C.g.position.y; this.busy = true; return this.e.tween(1, x => { C.g.position.y = y - 8 * x; }).then(() => { C.g.position.y = -8; this.place(C, A, f, cells); return this.e.tween(1.2, x => { C.g.position.y = -8 * (1 - x); }); }).then(() => { C.g.position.y = 0; this.busy = false; this.draw?.(); }); }
  step3() {
    this.tank.show = false; this.tank.set(0); this.tank.scale(20); this.stage = 0; this.draw = () => { const ok = this.matSolid(this.C.rows); this.ui.read(`A = ${this.matHTML(this.C.rows)}<div class="sub">${this.held ? this.opText() : ok ? 'A straight box. You know how much a box holds.' : 'How much light will it hold?'}</div>`); };
    this.goal('A crooked one. How much does it hold? Lean it straight if that helps, then set the mark on the tank and open the valve.', ['Leaning is free, so make it a box. Slide the tip of R₂ along R₁, and the tip of R₃ along both.', 'R₂ + 2R₁ → R₂ squares up the floor. Then R₃ + R₂ − R₁ → R₃ stands it up straight.', 'The box is 2 by 3 by 3. Set the mark to 18 with the gold posts, then open the valve.']);
    this.swapIn(STORY.crooked, { U: 1.7, O: M(-1.2, -1, 0.02) }, [2, 3, 3]).then(() => { this.handle(1); this.handle(2); this.say('This one is a mess. But you know a move that is free.'); let told = false; this.onLet = () => { if (!told && this.matSolid(this.C.rows)) { told = true; this.s.arp?.([67, 71, 76]); this.say('Straight as a shoebox. Now set the mark.'); } };
      this.dials(4.6, -4.2, 18, () => { this.noHands(); this.onLet = null; this.learn('triangular matrix'); this.tell('18 = 2 · 3 · 3. And those three numbers were on the diagonal the whole time.', 'With zeros on one side of the diagonal, leaning it straight never touches the diagonal. So just multiply.'); this.goal('18, straight off the diagonal.'); this.busy = true; this.e.wait(8).then(() => this.step4()); }); });
  }
  step4() {
    this.tank.setMark(undefined); this.tank.show = true; this.tank.scale(20); this.stage = 1; this.draw = () => this.ui.read(`A = ${this.matHTML(this.C.rows)}<div class="sub">det A = ${num(this.C.det)}</div>`); let flat = false, still = 0;
    this.goal('Make this crystal hold nothing at all. Take hold of R₃ and walk.', ['R₁ and R₂ make a wall. How far R₃ sticks out from the wall is the height of the box.', 'Carry the tip of R₃ to the wall.', 'Take R₃, face the wall and walk 2 units toward it, until the light is gone.']);
    this.swapIn(STORY.wall, { U: 1.7, O: M(-3, 1.2, 0.02) }, [3, 3, 1]).then(() => { this.tank.set(this.C.det); this.handle(2, 'free'); this.say('R₁ and R₂ make a wall this time. R₃ pokes out of it, toward you.'); });
    const w = this.every(dt => { if (this.busy) return; const d = this.C.det; if (!flat) { still = Math.abs(d) < 0.02 ? still + dt : 0; if (still > 0.25) { flat = true; this.s.thud?.(); this.shakeIt(); this.tell('Flat as a pane of glass. R₃ lies in the plane of R₁ and R₂, so the rows are dependent.', 'No volume: det A = 0, and A is singular. Now keep walking.'); this.goal('Go on through, and pull R₃ out the other side.', ['You are holding a flat crystal. Keep walking the way you were going.', 'If you let go, take hold of R₃ again.', 'Carry R₃ at least 1 unit past the wall.']); } }
      else if (d < -8.9) { this.un(w); this.s.win(); this.tell('Inside out. The box is back, but R₁, R₂, R₃ now turn the other way, like a left hand and a right hand.', 'That is what a negative determinant means in space. The volume is still |det A|.'); this.goal('Nice. Something is opening at the far end of the cave.'); this.busy = true; this.e.wait(7).then(() => { this.noHands(); this.busy = false; this.step5(); }); } });
  }
  shakeIt() { this.e.tween(0.6, x => { this.e.shake = 0.7 * (1 - x); }); }
  door(y, name, A, d) { const g = this.add(new THREE.Group()); g.position.copy(M(0, y)); g.add(stoneArch(2.8, 3, 0x7fb8d8)); const v = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 4.2).translate(0, 2.1, 0), glowMat(d === 2 ? COL.u : COL.w, 0.22, { side: THREE.DoubleSide })); g.add(v); const s = sign([`${name} = `, { m: A }, `   det ${name} = ${num(d)}`], { size: 0.46, maxW: 9 }); s.position.set(0, 6.4, 0.3); g.add(s); return g; }
  step5() {
    this.tank.set(0); this.tank.show = false; this.draw = null; this.ui.read(''); const C = this.C; this.e.tween(1.5, x => { C.g.position.y = -9 * x; }).then(() => { C.g.visible = false; }); this.hall = true; this.zero.visible = false; this.shakeIt();
    const ped = this.add(pedestal(0x7fa8c8)); ped.position.copy(M(0, 14.5)); this.pedAt = ped.position; const c = this.K = new Crystal(this, { r: 0.04, arrows: false }); const mid = A => corner.reduce((s, q) => { const v = [0, 1, 2].map(j => q[0] * A[0][j] + q[1] * A[1][j] + q[2] * A[2][j]); return s.add(M(...v, 0.42).multiplyScalar(1 / 8)); }, new THREE.Vector3());
    const { carry, A, B } = STORY, app = (X, E) => E.map(v => X.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2])), Ks = [carry, app(A, carry), app(B, app(A, carry))]; this.Ks = Ks; const cells = [1, 1, 2]; let at = 0, cur = carry; const spot = new THREE.Vector3(0, 2.1, -14.5); c.dust.material.size = 0.1;
    const draw = () => c.set(cur, 0.42, spot.clone().sub(mid(cur)), cells); draw(); this.door(27, 'A', A, 2); this.door(35, 'B', B, 3); let taken = false;
    const read = () => this.ui.read(`The crystal held 2 at the start.<br>${at ? 'Through door A: every volume times <b>det A = 2</b>.<br>' : ''}${at > 1 ? 'Through door B: every volume times <b>det B = 3</b>.<br>' : ''}${this.tank.mark !== undefined && at > 1 ? `<span class="g">Your mark: ${num(this.tank.mark)}</span>` : ''}`);
    this.tell('The north wall is gone. Take the small crystal with you.'); this.goal('Pick up the small crystal at the north end of the cave.', ['North is the way you faced at the start.', 'It floats over a stone post, in front of the opening.', 'Stand at the post and press E.']);
    const it = this.item({ pos: spot.clone().setY(1.6), r: 3.6, label: 'Pick up the crystal (it holds 2)', act: () => { this.drop(it); taken = true; this.carrying = true; this.s.win(); read(); this.goal('Carry it through both doors. How much will it hold at the other end?', ['Every door is a transformation. Its determinant says what it does to volumes.', 'Walk down the hall, through A and then B.', '2, then times 2, then times 3.']); this.tank.g.position.copy(M(6.8, 50)); this.tank.scale(20); this.dials(-3.2, 43.5, 12, () => this.finale(), { valve: 'Pour it in' }); this.draw = read; } });
    this.every((dt, t) => { if (this.poured) return; if (!taken) { spot.y = 2.1 + 0.08 * Math.sin(t * 2); } else { const y = this.p.yaw, w = new THREE.Vector3(-Math.sin(y) * 2.4 + Math.cos(y) * 0.9, 1.25, -Math.cos(y) * 2.4 - Math.sin(y) * 0.9).add(this.p.pos); spot.lerp(w, 1 - Math.exp(-dt * 7)); const n = -this.p.pos.z > 35 ? 2 : -this.p.pos.z > 27 ? 1 : 0; if (n !== at) { const from = cur; if (n > at) { this.s.arp?.([60 + 4 * n, 67 + 4 * n]); this.say(n === 1 ? 'Door A turned it and stretched it. Two times as much inside.' : 'Door B made it three times as wide. Now, how much is in there?'); } at = n; if (n === 2) this.goal('Set the mark to what the crystal holds now, then pour it in.', ['It held 2 before the doors.', 'det A = 2 and det B = 3, one after the other.', '2 · 2 · 3 = 12.']); this.e.tween(0.9, x => { cur = lerpA(from, Ks[n], x); }); read(); } } draw(); });
  }
  finale() {
    this.poured = true; this.K.g.visible = false; this.draw = null; this.ui.read(''); this.learn('product rule for determinants'); this.tell('12 = 2 · 2 · 3. A then B is the single matrix BA, and it multiplies volumes by 6.', 'det(BA) = det B · det A. The factors just multiply.'); const c0 = 0.62, burst = this.add(dots(300, { color: 0xbff4ff, size: 0.3 })), r = rng(9), b = Array.from({ length: 300 }, () => [r() * 6.283, r(), 2 + 9 * r()]);
    this.e.tween(4.5, x => { this.ice.color.setScalar(c0 + 0.75 * x); this.rock.color.setScalar(c0 + 0.6 * x); this.e.sky.u.aur.value = 1.1 + x; b.forEach((q, i) => burst.p.set([6.8 + Math.cos(q[0] + x * 2) * q[2] * x * 1.6, 9 + 8 * x * q[1] - 5 * x * x * q[1], -50 + Math.sin(q[0] + x * 2) * q[2] * x * 1.6], i * 3)); burst.touch(); burst.material.opacity = 0.9 * (1 - x * 0.8); });
    this.goal('Look up. Then go on to the arches.'); this.e.wait(3.2).then(() => { this.gateObj = wordGate(this, { center: M(0, 62), yaw: 0, ask: ['A is a 3 by 3 matrix and det A = 5.  Then det(2A) is ...'], options: [{ say: '10', why: '2A doubles all three rows, not just one. Each doubled row doubles the volume again.' }, { say: '40', ok: true, why: 'Yes. Twice as long, twice as wide, twice as tall: 2 · 2 · 2 · 5 = 40.' }, { say: '5', why: 'Doubling the edges certainly changes the volume. Leaning is what leaves it alone.' }], done: () => this.g.finish(11) }); });
  }
  ok(x, z) {
    const y = -z, c = this.p.pos; for (const p of this.posts) if (Math.hypot(x - p.g.position.x, z - p.g.position.z) < 0.75) return Math.hypot(c.x - p.g.position.x, c.z - p.g.position.z) < 0.75; const t = this.tank.g.position; if (Math.hypot(x - t.x, z - t.z) < 1.9) return false; if (this.pedAt && Math.hypot(x - this.pedAt.x, z - this.pedAt.z) < 0.7) return false;
    if (Math.hypot(x, z) < 17) return true; if (!this.hall || y < 0) return false; if (y > 19 && !this.carrying) return false; if (Math.abs(y - 27) < 0.7 || Math.abs(y - 35) < 0.7) return Math.abs(x) < 1.35; return y < 38.5 ? Math.abs(x) < 5 : y < 66 && Math.abs(x) < 10;
  }

  /* ---- practice ---- */
  load(p) {
    this.held = null; this.hands = []; this.posts = []; this.onLet = null; this.wrong = null; this.busy = false; this.gr.u.unit.value = 1.7; const T = this.tank; T.show = false; T.setMark(undefined); T.scale(20); T.set(0); this.p.pos.copy(M(0.8, -10.5)); this.p.yaw = -0.02; this.p.pitch = 0.05; this.draw = null; this.zero.visible = true;
    const done = why => { this.noHands(); this.solved(why); }, DX = 4.2, DY = -4; this.C = p.kind === 'rule' ? new Crystal(this, { arrows: false }) : new Crystal(this);
    if (p.kind === 'tri' || p.kind === 'near') {
      const D = [[p.A[0][0], 0, 0], [0, p.A[1][1], 0], [0, 0, p.A[2][2]]]; this.place(this.C, p.A, this.fit([p.A, D], true), p.kind === 'tri' ? p.A.map((r, i) => r[i]) : [1, 1, 1]); (p.kind === 'near' ? [0, 1, 2] : [1, 2]).forEach(i => this.handle(i));
      this.draw = () => this.ui.read(`A = ${this.matHTML(this.C.rows)}<div class="sub">${this.held ? this.opText() : this.matSolid(this.C.rows) ? 'A straight box now.' : 'Leaning never changes how much it holds.'}</div>`); this.onLet = () => { if (this.matSolid(this.C.rows)) this.s.arp?.([67, 71, 76]); };
      this.goal('How much does this crystal hold? Lean it straight if you like. Set the mark, then open the valve.', p.kind === 'tri' ? ['Every number above the diagonal is 0.', 'So this matrix is triangular. Multiply down the diagonal.', `${p.A.map((r, i) => r[i]).join(' · ')} = ${p.d}.`] : ['Only one entry above the diagonal is not 0. Lean R₁ along R₂ until that entry is 0.', `${opName(['add', 0, 1, -p.A[0][1] / p.A[1][1]])} does it. Then multiply down the diagonal.`, `The floor has area ${Math.abs(p.d / p.A[2][2])} and the height is ${p.A[2][2]}, so the answer is ${p.d}.`]);
      this.dials(DX, DY, p.d, () => done(p.kind === 'tri' ? `Triangular, so det A = ${p.A.map((r, i) => r[i]).join(' · ')} = ${p.d}.` : `det A = ${p.d}. Leaning it triangular was free.`));
    }
    if (p.kind === 'full') {
      this.place(this.C, p.A, this.fit([p.A])); const go = o => { const B = doOp(this.C.rows, o); if (big(B) > 24) { this.s.no(); this.say('Any farther and it would poke out of the cave.'); return; } const f = this.fit([B]), U0 = this.C.U, O0 = this.C.O.clone(), A = this.C.rows; this.s.note(60 + 3 * o[1] + 2 * o[3], { len: 0.4 }); this.busy = true; this.e.tween(0.55, x => { const o1 = O0.clone().lerp(f.O, x); this.C.set(lerpA(A, B, x), U0 + (f.U - U0) * x, o1); this.zero.position.copy(o1); this.gr.position.set(o1.x, 0, o1.z); this.gr.u.unit.value = this.C.U; }).then(() => { this.C.set(B); this.busy = false; this.draw(); }); };
      [[1, 0], [2, 0], [2, 1]].forEach(([i, j], n) => this.post(-6.8 + 2.2 * n, -3.6, `${R(i)} ± ${R(j)}`, { label: opName(['add', i, j, 1]), labelQ: opName(['add', i, j, -1]), act: () => go(['add', i, j, 1]), actQ: () => go(['add', i, j, -1]) }, { tag: css(C3[i]) }));
      const tri = () => { const A = this.C.rows; return !A[1][0] && !A[2][0] && !A[2][1]; }; this.draw = () => this.ui.read(`A → ${this.matHTML(this.C.rows)}<div class="sub">${tri() ? 'Triangular. Multiply down the diagonal.' : 'These moves lean the crystal. det A stays put.'}</div>`); const [m, n, q] = p.ops.map(x => -x);
      this.goal('Find det A, sign and all. Use the machines on the left to make A triangular. Then set the mark and open the valve.', ['Make zeros below the diagonal. Start with the first column.', `One way: ${[m && opName(['add', 1, 0, m]), n && opName(['add', 2, 0, n]), q && opName(['add', 2, 1, q])].filter(Boolean).join(', then ')}.`, `det A = ${num(p.d)}.`]); this.dials(DX, DY, p.d, () => done(p.d ? `det A = ${num(p.d)}.` : 'det A = 0. This crystal is flat: its rows are dependent.'));
    }
    if (p.kind === 'ops') {
      const seq = p.ops.reduce((s, o) => [...s, doOp(s[s.length - 1], o)], [p.A]); this.place(this.C, p.A, this.fit(seq)); const list = p.ops.map((o, i) => `${i + 1}.&nbsp; ${opName(o)}`).join('<br>'); this.draw = () => this.ui.read(`<b>det A = ${num(p.d0)}</b> right now. The machine will do:<br>${list}`); this.draw();
      const s = sign(p.ops.map((o, i) => `${i + 1}.  ${opName(o)}`).join('\n'), { size: 0.5, edge: css(COL.gold), billboard: true, maxW: 8 }); s.position.copy(M(-6.8, 4.5, 3.4)); this.add(s); const say = p.ops.map(o => o[0] === 'swap' ? 'a swap: times −1' : o[0] === 'mul' ? `times ${num(o[2])}` : 'a lean: no change');
      this.goal(`det A = ${num(p.d0)}. What will it be after these ${p.ops.length} row operations? Set the mark, then run the machine.`, ['A swap turns the crystal inside out. Multiplying a row stretches it. Adding a multiple of another row only leans it.', `In order: ${say.join('; ')}.`, `${num(p.d0)} becomes ${num(p.d)}.`]);
      this.dials(DX, DY, p.d, () => done(`${num(p.d0)} became ${num(p.d)}: ${say.join('; ')}.`), { valve: 'Run the machine', pour: async () => { for (const [i, B] of seq.entries()) { if (!i) { await this.e.tween(0.5, x => this.tank.set(p.d0 * x)); this.busy = true; continue; } this.say(`${opName(p.ops[i - 1])}: ${say[i - 1]}.`); await this.morph(B, 1.2, true); this.busy = true; await this.e.wait(0.5); } } }); this.wrong = () => { this.C.set(p.A); this.draw(); };
    }
    if (p.kind === 'k' || p.kind === 'k2') {
      let k = p.start; const f = this.fit([-3, 0, 3].map(x => put(p, x))); this.place(this.C, put(p, k), f); const isK = (i, j) => p.at.some(q => q[0] === i && q[1] === j) ? '<b style="color:#ffc857">k</b>' : null; this.draw = () => this.ui.read(`A = ${this.matHTML(this.C.rows, isK)}<br><b style="color:#ffc857">k = ${num(k)}</b><div class="sub">wanted: det A = ${num(p.t)}</div>`); this.draw(); T.show = false; T.setMark(p.t); T.scale(Math.abs(p.t) > 20 ? 40 : 20); this.kNow = () => k;
      const mv = s => { if (Math.abs(k + s) > 9) return; k += s; this.s.note(62 + k, { len: 0.3 }); const g = this.fit([put(p, k)]); if (g.U < this.C.U * 0.98) this.refit(this.C.rows, g); this.morph(put(p, k), 0.3, false); };
      this.post(DX, DY, 'k ± 1', { label: () => `Make k = ${num(k + 1)}`, labelQ: () => `Make k = ${num(k - 1)}`, act: () => mv(1), actQ: () => mv(-1) }, { color: 0xb89a5a, tag: css(COL.gold) });
      const a = det(put(p, 1)) - det(put(p, 0)), b = det(put(p, 0)); this.goal(p.t ? `Choose k so that det A = ${num(p.t)}. Then open the valve.` : p.kind === 'k2' ? 'Choose k so that the crystal is perfectly flat. (Two values work. One is enough.) Then open the valve.' : 'Choose k so that the crystal is perfectly flat. Then open the valve.', ['Keep k as a letter and expand along a row or column that has it.', p.kind === 'k' ? `det A = ${`${a === 1 ? '' : a === -1 ? '−' : num(a)}k ${b < 0 ? '−' : '+'} ${Math.abs(b)}`.replace(' + 0', '')}.` : 'You get a quadratic in k. Set it equal to 0 and factor.', `k = ${p.ks.map(num).join(' or k = ')}.`]);
      const v = this.post(DX + 2.6, DY + 0.4, 'Open the valve', { label: () => `Open the valve with k = ${num(k)}`, act: () => { const d = det(put(p, k)); this.busy = true; T.show = true; this.s.rush?.(1); this.e.tween(1.2, x => T.set(d * x)).then(() => { if (d === p.t) { v.off(); this.solved(`k = ${num(k)} makes det A = ${num(p.t)}.${p.kind === 'k2' ? ` So does k = ${num(p.ks.find(x => x !== k))}.` : ''}${p.t ? '' : ' Flat: the rows are dependent.'}`); return; } this.s.no(); this.slip(); this.say(`With k = ${num(k)}, det A = ${num(d)}. You want ${num(p.t)}.`); this.e.wait(1.8).then(() => { T.show = false; T.set(0); this.busy = false; }); }); } }, { color: 0x5ab0c8 });
    }
    if (p.kind === 'rule') {
      const steps = RULES[p.expr](p.a, p.b), vals = steps.reduce((s, x) => [...s, s[s.length - 1] * x[1]], [1]), shape = (s, g) => [[s, 0, 0], [0.3 * s, s, 0], [0.2 * s, 0.3 * s, s * g]], big = Math.cbrt(Math.max(...vals.map(Math.abs))), f = this.fit([shape(big, 1), shape(big, -1)]); this.place(this.C, shape(1, 1), f);
      this.draw = () => this.ui.read(`A and B are 3 by 3.<br><b>det A = ${num(p.a)}</b> &nbsp; <b>det B = ${num(p.b)}</b><br><span class="g">det(${p.expr}) = ?</span>`); this.draw(); const s = sign([`det(${p.expr}) = ?`], { size: 0.8, billboard: true, edge: css(COL.gold) }); s.position.copy(M(-3.4, 7, 8.8)); this.add(s); const word = steps.map(x => `${x[0]}: times ${Number.isInteger(x[1]) ? num(x[1]) : `${x[1] < 0 ? '−' : ''}1/${Math.abs(Math.round(1 / x[1]))}`}`);
      this.goal(`det A = ${num(p.a)} and det B = ${num(p.b)}. A block of volume 1 is about to go through ${p.expr}. What is det(${p.expr})?`, ['One factor for each piece of the product. An inverse undoes, so its determinant is 1 over the original.', 'A number in front multiplies every row, and there are three rows.', `${word.join('; ')}. That makes ${num(p.d)}.`]);
      this.dials(DX, DY, p.d, () => done(`det(${p.expr}) = ${num(p.d)}.`), { valve: 'Send the block through', pour: async () => { let s0 = 1, g0 = 1; await this.e.tween(0.4, x => T.set(x)); for (const [i, x] of steps.entries()) { this.say(word[i] + '.'); const s1 = Math.cbrt(Math.abs(vals[i + 1])), g1 = Math.sign(vals[i + 1]), a = s0, b = g0; await this.e.tween(1.1, t => { this.C.set(shape(a + (s1 - a) * t, b + (g1 - b) * t)); T.set(this.C.det); }); T.set(Math.round(vals[i + 1] * 100) / 100); s0 = s1; g0 = g1; void x; await this.e.wait(0.5); } } }); this.wrong = () => { this.C.set(shape(1, 1)); this.draw(); };
    }
    if (p.kind === 'few') {
      const s = Math.cbrt(Math.abs(p.d0)), A0 = [[1, 0, 0], [1, Math.sign(p.d0), 0], [0, 1, Math.abs(p.d0)]], way = fewest(p.d0, p.t); void s; let left = p.n, used = []; const f = this.fit(way.reduce((l, o) => [...l, doOp(l[l.length - 1], o)], [A0])); this.place(this.C, A0, f); T.show = true; T.scale(Math.abs(p.t) > 40 ? 100 : Math.abs(p.t) > 20 ? 40 : 20); T.set(p.d0); T.setMark(p.t);
      this.draw = () => this.ui.read(`A = ${this.matHTML(this.C.rows)}<br>det A = ${num(this.C.det)} &nbsp; <span class="g">wanted: ${num(p.t)}</span><div class="sub">moves left: ${left}</div>`); this.draw(); this.leftNow = () => left;
      const back = () => { used = []; left = p.n; this.morph(A0, 0.9).then(() => this.refit(A0, f)); }, go = o => { if (!left) return; left--; used.push(o); const B = doOp(this.C.rows, o); this.s.note(58 + 2 * used.length, { len: 0.4 }); const g = this.fit([B]); if (g.U < this.C.U * 0.999) this.refit(this.C.rows, g); this.morph(B, 0.9).then(() => { if (Math.abs(this.C.det - p.t) < 1e-9) { this.busy = true; this.solved(`${num(p.d0)} to ${num(p.t)} in ${used.length}: ${used.map(opName).join(', ')}.`); return; } if (!left) { this.s.no(); this.slip(); this.busy = true; this.say(`Out of moves, and det A = ${num(this.C.det)}. Back to the start.`); this.e.wait(1.8).then(back); } }); };
      MOVES.forEach((o, i) => this.post(-6 + 2.1 * i + (i > 2 ? 1.6 : 0), -3.7, opName(o), { label: opName(o), act: () => go(o) }, { tag: o[0] === 'all' ? css(COL.gold) : css(C3[o[1]]) }));
      this.goal(`Take det A from ${num(p.d0)} to ${num(p.t)} in ${p.n} moves.`, ['Work out what each machine multiplies the determinant by. One of them does nothing to it.', `You need to multiply by ${num(p.t / p.d0)} altogether. Doubling the whole matrix is times 8.`, `${way.map(opName).join(', then ')}.`]);
    }
    this.draw?.();
  }
  refit(A, f) { this.C.set(A, f.U, f.O); this.zero.position.copy(f.O); this.gr.position.set(f.O.x, 0, f.O.z); this.gr.u.unit.value = f.U; }
}
const pedestalGeo = c => pedestal(c).geometry;
