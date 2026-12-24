// Chapter 12. The Keeper says nothing ever leaves its sets. Take vectors from a set, add them or scale them, and see where they land.
import { Level, THREE, COL, css, M, wordGate, minimap, pick, int, cross, dot, combo } from '../common.js';
import { Arrow, grid, glow, sign, tube, col, num, rng, dots, bake, merge, solid, at } from '../engine.js';

const U = 1.8, R2 = 5, R3 = 4, MAXT = 6000, TOP = 4.05, CS = [-1, 0, 0.5, 2, -2, 3, 1.5, -0.5]; // units, reach of the tiles, scalars worth trying
export const vt = v => `(${v.map(num).join(', ')})`;
const lin = (c, x) => { let s = ''; c.forEach((a, i) => { if (a) s += (s ? (a < 0 ? ' − ' : ' + ') : a < 0 ? '−' : '') + (Math.abs(a) === 1 ? '' : num(Math.abs(a))) + x[i]; }); return s || '0'; };
const par = (a, x, c) => { const s = lin([a], [x]); return !a ? num(c) : c ? `${s} ${c < 0 ? '−' : '+'} ${num(Math.abs(c))}` : s; }; // a·s + c
const eq = (a, b) => Math.abs(a - b) < 1e-9, ln = (p, d) => t => [p[0] + d[0] * t, p[1] + d[1] * t];
const XYZ = ['x', 'y', 'z'], ge = s => s > 0 ? '≥' : '≤';
/* Each family of sets: text f, membership test on (x, y) or on (x, y) with height z(x, y), whether it is closed under adding and under scaling, and why.
   curves are drawn as strings of tiles, regions as mosaics. */
const LIB = {
  disk: n => ({ f: [`all (x, y) with x² + y² ≤ ${n}`], in: (x, y) => x * x + y * y <= n + 1e-9, add: 0, scl: 0, why: 'It has an edge, and big enough arrows get past any edge.' }),
  quad: (a, b) => ({ f: [`all (x, y) with x ${ge(a)} 0 and y ${ge(b)} 0`], in: (x, y) => a * x >= -1e-9 && b * y >= -1e-9, add: 1, scl: 0, why: 'Adding can never get you out of a corner like this one. A negative number can.' }),
  half: (m, s) => ({ f: [`all (x, y) with y ${ge(s)} ${lin([m], ['x'])}`], in: (x, y) => s * (y - m * x) >= -1e-9, add: 1, scl: 0, why: 'Half of the plane. Adding stays on this side, and a negative number flips you to the other one.' }),
  line: (p, q, c) => ({ f: [`all (x, y) with ${lin([p, q], XYZ)} = ${num(c)}`], in: (x, y) => eq(p * x + q * y, c), curves: [ln([p * c / (p * p + q * q), q * c / (p * p + q * q)], [-q, p])], add: +!c, scl: +!c, why: c ? 'A line that misses *0*. Zero times anything is *0*, so *0* has to be in.' : 'A line through *0*. Sums and multiples of vectors on it stay on it.' }),
  cross: t => ({ f: [t ? 'all (x, y) with x² = y²' : 'all (x, y) with xy = 0'], in: (x, y) => t ? eq(x * x, y * y) : eq(x * y, 0), curves: t ? [ln([0, 0], [1, 1]), ln([0, 0], [1, -1])] : [ln([0, 0], [1, 0]), ln([0, 0], [0, 1])], add: 0, scl: 1, why: 'Two lines through *0*. Scaling slides you along your own line, but adding one from each line steps off both.' }),
  para: s => ({ f: [`all (x, y) with y = ${s < 0 ? '−' : ''}x²`], in: (x, y) => eq(y, s * x * x), curves: [t => [t, s * t * t]], add: 0, scl: 0, why: 'It contains *0*, but it bends. Doubling x makes x² four times as big, not two.' }),
  bow: s => ({ f: [`all (x, y) with xy ${ge(s)} 0`], in: (x, y) => s * x * y >= -1e-9, add: 0, scl: 1, why: 'Scaling by c multiplies xy by c², which is never negative. But a sum can cross into another corner.' }),
  wedge: s => ({ f: [`all (x, y) with ${s > 0 ? 'y ≥ |x|' : 'y ≤ −|x|'}`], in: (x, y) => s * y >= Math.abs(x) - 1e-9, add: 1, scl: 0, why: 'A cone. Adding two of its arrows stays in the cone, and a negative number points out the back.' }),
  vee: s => ({ f: [`all (x, y) with x = ${s < 0 ? '−' : ''}|y|`], in: (x, y) => eq(x, s * Math.abs(y)), curves: [t => t < 0 ? null : [s * t, t], t => t <= 0 ? null : [s * t, -t]], add: 0, scl: 0, why: 'A line with a corner in it. The two halves point different ways.' }),
  ints: () => ({ f: ['all (x, y) where x and y are whole numbers (negative ones too)'], in: (x, y) => eq(x, Math.round(x)) && eq(y, Math.round(y)), lattice: 1, add: 1, scl: 0, why: 'Whole numbers add up to whole numbers. But half of a whole number can fall between the points.' }),
  ray: (m, s) => ({ f: [`all (${s < 0 ? '−' : ''}s², ${lin([s * m], ['s²'])})`], in: (x, y) => eq(y, m * x) && s * x >= -1e-9, curves: [t => s * t < 0 ? null : [t, m * t]], add: 1, scl: 0, why: 's² is never negative, so this is only half of a line.' }),
  cube: m => ({ f: [`all (s³, ${lin([m], ['s³'])})`], in: (x, y) => eq(y, m * x), curves: [ln([0, 0], [1, m])], add: 1, scl: 1, why: 's³ can be any number at all, so this is the whole line through *0*.' }),
  pline: (a, b, c, d) => ({ f: [`all (${par(a, 's', c)}, ${par(b, 's', d)})`], in: (x, y) => eq(b * (x - c), a * (y - d)), curves: [ln([c, d], [a, b])], add: +(a * d === b * c), scl: +(a * d === b * c), why: a * d === b * c ? 'One value of s gives *0*, so this is a line through *0* in disguise.' : 'No value of s makes both entries 0, so *0* is missing.' }),
  // sets in space, as surfaces z = z(x, y)
  plane: (a, b, c, d) => ({ dim: 3, f: [`all (x, y, z) with ${lin([a, b, c], XYZ)} = ${num(d)}`], z: (x, y) => (d - a * x - b * y) / c, add: +!d, scl: +!d, why: d ? 'A plane that misses *0*: put in zeros and you get 0, not ' + num(d) + '.' : 'A plane through *0*. If two vectors solve the equation with 0 on the right, so do their sum and their multiples.' }),
  sys: (a, b, c, k, d) => ({ ...LIB.plane(a, b, c, d), f: ['all *x* with ', { m: [[a, b, c], [k * a, k * b, k * c]] }, '*x* = ', col(d, k * d)], why: d ? 'These solve A*x* = *b* with *b* not *0*, so *0* is not a solution.' : 'This is null A. If A*x* = *0* and A*y* = *0*, then A(*x* + *y*) = *0* and A(c*x*) = *0*.' }),
  span: (...e) => { const a = e.slice(0, 3), b = e.slice(3), n = cross(a, b); return { ...LIB.plane(...n, 0), f: ['span of ', col(...a), ' and ', col(...b)], why: 'A span is every combination there is. Add two of them or scale one, and it is still a combination.' }; },
  bowl: () => ({ dim: 3, f: ['all (x, y, z) with z = x² + y²'], z: (x, y) => x * x + y * y, add: 0, scl: 0, why: 'It contains *0*, but it curves away from every straight step.' }),
  trough: () => ({ dim: 3, f: ['all (x, y, z) with z = x²'], z: x => x * x, add: 0, scl: 0, why: 'Flat along y, but bent along x.' }),
  fold: s => ({ dim: 3, f: [`all (x, y, z) with z = ${s < 0 ? '−' : ''}|x|`], z: x => s * Math.abs(x), add: 0, scl: 0, why: 'Two half planes with a crease. Steps from different sides cancel in x but not in z.' }),
  saddle: () => ({ dim: 3, f: ['all (x, y, z) with z = xy'], z: (x, y) => x * y, add: 0, scl: 0, why: 'Doubling x and y makes xy four times as big, not two.' }),
  cone: () => ({ dim: 3, f: ['all (x, y, z) with z = √(x² + y²)'], z: (x, y) => Math.hypot(x, y), add: 0, scl: 0, why: 'Only the skin of a cone. The sum of two arrows in the skin lands inside the cone.' }),
  halfp: (a, b) => ({ dim: 3, f: [`all (x, y, z) with z = ${lin([a, b], XYZ)} and x ≥ 0`], z: (x, y) => a * x + b * y, dom: x => x >= -1e-9, add: 1, scl: 0, why: 'Half of a plane through *0*. A negative number sends you to the missing half.' }),
  form: (a, b, p, q, r) => { const d = r - a * p - b * q; return { dim: 3, f: [`all (${par(1, 's', p)}, ${par(1, 't', q)}, ${lin([a, b], ['s', 't']) === '0' ? num(r) : r ? `${lin([a, b], ['s', 't'])} ${r < 0 ? '−' : '+'} ${Math.abs(r)}` : lin([a, b], ['s', 't'])})`], z: (x, y) => a * x + b * y + d, add: +!d, scl: +!d, why: d ? `To get zeros in the first two entries you need s = ${num(-p)} and t = ${num(-q)}, and then the third entry is ${num(d)}. So *0* is missing.` : `With s = ${num(-p)} and t = ${num(-q)} you get *0*. It is a plane through *0*, whatever the formula looks like.` }; },
};
export function make(id, p = []) { // a set, with its points of light (whole-number vectors you can stand on)
  const S = { dim: 2, ...LIB[id](...p), id, p }; S.planar = S.dim === 3 && ['plane', 'sys', 'span', 'form', 'halfp'].includes(id); S.zero = S.dim === 3 ? [0, 0, 0] : [0, 0]; S.sub = !!(S.add && S.scl); const D = S.dom ?? (() => true);
  if (S.dim === 3) { S.has = v => D(v[0], v[1]) && eq(v[2], S.z(v[0], v[1])); S.on = (x, y) => Math.hypot(x, y) <= R3 + 0.12 && D(x, y) && Math.abs(S.z(x, y)) <= TOP; } else S.has = v => S.in(v[0], v[1]);
  S.pts = []; const R = S.dim === 3 ? R3 : R2; for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { if (x * x + y * y > R * R) continue; if (S.dim === 3) { const z = S.z(x, y); if (S.on(x, y) && eq(z, Math.round(z))) S.pts.push([x, y, Math.round(z) || 0]); } else if (S.in(x, y)) S.pts.push([x, y]); }
  const len = v => v.reduce((s, x) => s + x * x, 0); S.pts.sort((a, b) => len(a) - len(b)); return S;
}
export const plus = (a, b) => a.map((x, i) => x + b[i]), times = (c, a) => a.map(x => c * x || 0);
// The simplest way to break a set with the points on hand (only: 'add' or 'scl' to allow just one kind of test), or null.
export function broken(S, only) {
  if (only !== 'add') for (const c of CS) for (const x of S.pts) if (!S.has(times(c, x))) return { by: 'scl', x, c, to: times(c, x) };
  if (only !== 'scl') for (const same of [0, 1]) for (const y of S.pts) for (const x of S.pts) { if ((x === y) !== !!same) continue; if (!S.has(plus(x, y))) return { by: 'add', x, y, to: plus(x, y) }; }
  return null;
}
export const STORY = [['disk', [9]], ['quad', [1, 1]], ['cross', [0]], ['plane', [1, 0, 2, 4]], ['sys', [1, 0, 2, 2, 0]], ['span', [1, -1, 1, 1, 1, 0]]];

const LINES = [[1, -1], [1, 1], [1, -2], [2, -1], [1, 2], [2, 1], [1, -3], [3, -1], [1, 3], [3, 1]];
export function gen(tier, r, k) {
  const pm = () => pick(r, [-1, 1]), kind = (tier === 1 ? ['flat', 'flat', 'flat', 'flat', 'flat'] : tier === 2 ? ['space', 'mix', 'space', 'mix', 'space'] : ['mix', 'form', 'image', 'mix', pick(r, ['form', 'image'])])[k - 1] ?? 'flat';
  const line = c => ['line', [...pick(r, LINES), c ? pm() * int(r, 1, 3) : 0]], mk = { disk: () => ['disk', [pick(r, [4, 9, 16])]], quad: () => ['quad', [pm(), pm()]], half: () => ['half', [int(r, -2, 2), pm()]], cross: () => ['cross', [int(r, 0, 1)]], para: () => ['para', [pm()]], bow: () => ['bow', [pm()]], wedge: () => ['wedge', [pm()]], vee: () => ['vee', [pm()]], ints: () => ['ints', []], ray: () => ['ray', [pick(r, [1, 2, -1, -2]), pm()]], cube: () => ['cube', [pick(r, [1, 2, -1, -2])]], line0: () => line(0), line1: () => line(1),
    pline: () => { const a = pick(r, [1, 1, 2]), b = pick(r, a === 2 ? [1, -1] : [1, -1, 2, -2, 3]), h = int(r, 1, 2) * pm(); let c = a * h, d = b * h; if (r() < 0.5) { d += pm(); } return ['pline', [a, b, c, d]]; },
    plane: d => { for (;;) { const a = int(r, -2, 2), b = int(r, -2, 2), c = pick(r, [1, 2]); if ((!a && !b) || Math.hypot(a / c, b / c) > 1.45 || (c === 2 && !(a % 2) && !(b % 2)) || b < 0) continue; return ['plane', [a, b, c, d ? pm() * c * int(r, 1, 2) : 0]]; } }, sys: d => { const [, p] = mk.plane(d); return ['sys', [p[0], p[1], p[2], pick(r, [2, -1, 3, -2]), p[3]]]; },
    span: () => { for (;;) { const v = () => [int(r, -2, 2), int(r, -2, 2), int(r, -1, 2)], a = v(), b = v(), n = cross(a, b); if (!n[2] || Math.hypot(n[0], n[1]) / Math.abs(n[2]) > 1.45 || !(n[0] || n[1]) || n[1] / n[2] < 0) continue; return ['span', [...a, ...b]]; } }, bowl: () => ['bowl', []], trough: () => ['trough', []], fold: () => ['fold', [pm()]], saddle: () => ['saddle', []], cone: () => ['cone', []], halfp: () => ['halfp', pick(r, [[1, 0], [1, -1], [-1, 0], [0, -1], [-1, -1]])],
    form: sub => { for (;;) { const a = int(r, -1, 1), b = int(r, -1, 0), p = int(r, -3, 3), q = int(r, -3, 3); if ((!a && !b) || (!p && !q)) continue; const d = a * p + b * q; const c = sub ? d : pick(r, [d + 1, d - 1, d ? 0 : d + 2]); if (Math.abs(c - d) > 3) continue; return ['form', [a, b, p, q, c]]; } } };
  for (;;) {
    let s; if (kind === 'flat') s = r() < 0.4 ? mk[pick(r, ['line0', 'line0', 'cube'])]() : mk[pick(r, ['disk', 'quad', 'half', 'cross', 'para', 'line1', 'line1', 'quad'])]();
    else if (kind === 'space') s = r() < 0.45 ? mk[pick(r, ['plane', 'sys', 'span'])](0) : r() < 0.5 ? mk[pick(r, ['plane', 'sys'])](1) : mk[pick(r, ['bowl', 'trough', 'fold', 'saddle', 'halfp', 'cone'])]();
    else if (kind === 'mix') s = mk[pick(r, tier === 2 ? ['quad', 'half', 'cross', 'line0', 'line1', 'bow', 'wedge'] : ['ints', 'bow', 'wedge', 'vee', 'ray', 'cross', 'pline', 'half', 'fold', 'halfp', 'cone'])]();
    else if (kind === 'form') s = r() < 0.65 ? mk.form(r() < 0.5) : mk[pick(r, ['pline', 'pline', 'ray', 'cube', 'halfp', 'saddle'])]();
    else {
      const v = () => [int(r, -2, 2), int(r, -2, 2), int(r, -1, 2)], a1 = v(), a2 = v(), n = cross(a1, a2); if (!n[2] || Math.hypot(n[0], n[1]) / Math.abs(n[2]) > 1.45 || !(n[0] || n[1]) || [a1, a2].some(a => Math.hypot(a[0], a[1]) < 1)) continue; const c = [int(r, -3, 3), int(r, -3, 3)], b = combo([a1, a2], c), yes = r() < 0.5; if (!c[0] || !c[1]) continue; if (!yes) b[int(r, 0, 2)] += pm();
      if (b[2] < 1 || b[2] > 4 || Math.hypot(b[0], b[1]) > 4.3 || Math.hypot(b[0], b[1]) < 1.5 || (dot(n, b) === 0) !== yes) continue; return { kind, a1, a2, b, yes, c: yes ? c : null };
    }
    const S = make(...s); if (S.pts.length < 3) continue; return { kind, set: s[0], p: s[1], sub: S.sub };
  }
}
export function valid(p) {
  if (p.kind === 'image') { const n = cross(p.a1, p.a2); return n[2] !== 0 && (dot(n, p.b) === 0) === p.yes && (!p.yes || combo([p.a1, p.a2], p.c).every((x, i) => x === p.b[i])); }
  const S = make(p.set, p.p), zero = S.dim === 3 ? [0, 0, 0] : [0, 0]; if (S.pts.length < 3 || (S.sub && !S.has(zero))) return false; if (S.dim === 3 && (!S.on(0, 0) || Math.abs(S.z(0, 0)) > 3)) return false; // the player and the Keeper both need somewhere to stand
  let a = true, s = true; for (const x of S.pts) { for (const y of S.pts) if (!S.has(plus(x, y))) a = false; for (const c of CS) if (!S.has(times(c, x))) s = false; }
  return a === !!S.add && s === !!S.scl && p.sub === (a && s) && !broken(S, 'add') === a && !broken(S, 'scl') === s && (S.has(zero) || !s);
}

const near = d => d < 5 ? d : 5 + 1.6 * Math.log2(d / 5); // far tiles join each ripple soon after the near ones
const TEAL = new THREE.Color(0x23b8b0), GOLD = new THREE.Color(0xffc45a), P = (v, up = 0) => M(v[0], v[1], v[2] ?? 0, U).add(new THREE.Vector3(0, up, 0));
export default class extends Level {
  constructor(g) {
    super(g); this.speed = 6.5; this.eye = 2.3; this.chord = [33, 45, 52, 56, 63]; this.sky = { top: 0x07040d, mid: 0x5a1236, bot: 0x0a0410, fog: 0x1c0716, density: 0.011, stars: 0.8 }; this.start = { pos: M(0, -5.6, 0, U), yaw: 0, pitch: -0.12 }; const r = rng(31);
    const gr = this.gr = this.add(grid({ size: 260, unit: U, fade: 34, alpha: 0.75, floor: 0x0d0612, floorA: 0.95, colorA: 0x6a3050, colorB: 0x6a3050 })); this.every(() => gr.u.eye.value.copy(this.p.pos).setY(0));
    // The eclipse, low in the north, and a ring of leaning black stones.
    const sun = this.add(glow(0xff5a4a, 150, 0.55)), sun2 = this.add(glow(0xffc49a, 84, 0.9)); for (const s of [sun, sun2]) { s.position.set(-46, 58, -215); s.renderOrder = -8; } const disc = this.add(new THREE.Mesh(new THREE.CircleGeometry(20, 48), new THREE.MeshBasicMaterial({ color: 0x07020a, fog: false }))); disc.position.set(-46, 58, -215).multiplyScalar(0.9); disc.scale.setScalar(0.9); disc.lookAt(0, 0, 0);
    const parts = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + 0.1 * r(), d = 34 + 16 * r(), h = 7 + 15 * r() ** 2; if (Math.sin(a) > 0.86) continue; const b = new THREE.BoxGeometry(2 + 2 * r(), h, 1.4 + r(), 1, 1, 1); b.rotateZ(0.35 * (r() - 0.5)); b.rotateX(0.3 * (r() - 0.5)); b.rotateY(r() * 3); parts.push(bake(at(b, Math.cos(a) * d, h * 0.42, -Math.sin(a) * d), 0x3a2340, { tint: 0xff5a7a, amt: 0.3 })); } this.add(new THREE.Mesh(merge(parts), solid()));
    const em = this.add(dots(160, { color: 0xff9a6a, size: 0.17, opacity: 0.8 })), ep = Array.from({ length: 160 }, () => [50 * (r() - 0.5), 12 * r(), 60 * (r() - 0.6), 0.3 + r()]); this.every(dt => { ep.forEach((p, i) => { p[1] = (p[1] + dt * 0.5 * p[3]) % 12; em.p.set([p[0] + Math.sin(p[1] + i), p[1], p[2]], i * 3); }); em.touch(); });
    const z = this.zero = this.add(glow(COL.white, 1.8, 0.9)); z.position.y = 0.15; const zs = this.add(sign(['*0*'], { size: 0.4, billboard: true, pad: 0.35 })); zs.position.y = 0.75; this.axis = this.add(tube(new THREE.Vector3(), new THREE.Vector3(0, TOP * U, 0), 0xffffff, 0.018, 0.35));
    // Tiles, points of light, and the arrows. Each is made once and reused for every set.
    this.im = this.add(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false }), MAXT)); this.im.frustumCulled = false; this.im.renderOrder = 1; for (let i = 0; i < MAXT; i++) this.im.setColorAt(i, TEAL); this.im.count = 0; this.tiles = [];
    this.lights = this.add(dots(90, { color: 0xfff1c8, size: 0.62, opacity: 1 })); this.halo = this.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 8, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: COL.gold, fog: false }))); this.halo.visible = false;
    this.ax = this.add(new Arrow(COL.u, { r: 0.075 })); this.ay = this.add(new Arrow(COL.v, { r: 0.075 })); this.as = this.add(new Arrow(COL.gold, { r: 0.06 })); this.fly = this.add(glow(COL.gold, 2.6, 1)); this.drop1 = this.add(tube(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), COL.red, 0.03, 0.8)); this.clearArrows();
    this.keeper(); minimap(this, 6.6, (c, m) => this.map2(c, m)); this.ui.map(false);
    // Standing on a point of light: E takes it, then E adds a second one, or Q scales the first.
    this.item({ always: true, pos: new THREE.Vector3(), when: () => !this.busy && !!this.S && !!(this.mode === 'scale' ? this.x : this.near), label: () => this.lab(0), labelQ: () => this.lab(1), act: () => this.use(0), get actQ() { const L = this.L; return L.mode === 'scale' || L.x ? () => L.use(1) : undefined; }, L: this });
    this.every(dt => this.tick(dt)); this.tests = {}; this.res = {};
  }
  keeper() { // a hooded statue with two lit eyes
    const g = this.K = this.add(new THREE.Group()), c = 0x4a3358, o = { tint: 0xff6a8a, amt: 0.3 }; const robe = new THREE.CylinderGeometry(0.75, 1.9, 4.6, 9, 3); const p = robe.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.09 * Math.sin(a * 5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    const hood = new THREE.ConeGeometry(1.15, 2.6, 8); hood.rotateX(0.28); g.add(new THREE.Mesh(merge([bake(at(robe, 0, 2.3, 0), c, o), bake(at(hood, 0, 5.7, -0.1), 0x5c4070, o), bake(at(new THREE.IcosahedronGeometry(0.72, 1), 0, 5.1, 0.42), 0x0c0610), bake(at(new THREE.BoxGeometry(0.5, 1.9, 0.5).rotateX(-0.9), -1.15, 3.6, 0.8), c, o), bake(at(new THREE.BoxGeometry(0.5, 1.9, 0.5).rotateX(-0.9), 1.15, 3.6, 0.8), c, o), bake(at(new THREE.OctahedronGeometry(0.5), 0, 3.1, 1.7), 0x8a6aa8, o)]), solid()));
    this.eyes = [-0.27, 0.27].map(x => { const e = glow(0xff5a5a, 0.95, 1); e.position.set(x, 5.2, 1.1); g.add(e); return e; }); this.every((dt, t) => { g.position.y = (this.kz ?? 0) + 0.12 * Math.sin(t * 0.9); const blink = Math.sin(t * 0.7) > 0.985 ? 0.1 : 1; this.eyes.forEach(e => e.scale.set(0.95, 0.95 * blink, 1)); });
    this.item({ pos: () => g.position.clone().add(new THREE.Vector3(0, 3.6, 0)), r: 7.5, id: 'keeper', once: true, when: () => !this.busy && (!!this.S || !!this.q12) && this.facing(), label: () => this.line(0), labelQ: () => this.line(1), act: () => this.tellK(0), get actQ() { const L = this.L; return L.line(1) ? () => L.tellK(1) : undefined; }, L: this });
  }
  facing() { const c = this.e.camera.position, d = this.K.position.clone().add(new THREE.Vector3(0, 4.4, 0)).sub(c); return Math.hypot(d.x, d.z) < 6 && d.normalize().dot(M(...this.e.gaze())) > 0.85; } // look at the Keeper to speak to it
  // The three questions, one at a time: is 0 in U, does adding stay in U, does scaling stay in U.
  get topic() { const open = ['zero', 'add', 'scl'].filter(k => this.res[k] === null); return open.includes(this.tp) ? this.tp : open[0]; }
  line(q) { if (this.q12) return q ? '' : 'Say it: b is not in im A'; const k = this.topic; if (!k) return ''; if (k === 'zero') return [q ? 'Say it: *0* is not in U' : 'Say it: *0* is in U']; const o = k === 'add' ? 'scl' : 'add'; return q ? this.res[o] === null ? `Talk about ${o === 'add' ? 'adding' : 'scaling'} instead` : '' : `Say it: ${k === 'add' ? 'adding' : 'scaling'} never leaves U`; }
  eye2(c) { this.eyes.forEach(e => e.material.color.set(c)); }

  /* ---- showing a set ---- */
  layout(S) { // where the tiles go: [x, y, z, turn, length, width]. A set that goes on forever is tiled all the way to the horizon.
    const out = []; if (S.lattice) { for (let x = -16; x <= 16; x++) for (let y = -16; y <= 16; y++) out.push([x, y, 0, 0.785, 0.4, 0.4]); return out; }
    if (S.curves) { for (const f of S.curves) { let last = null; for (let t = -46; t <= 46; t += 0.004) { const p = f(t), R = p && Math.hypot(...p); if (!p || R > 46) { last = null; continue; } const g = R < 7 ? 0.25 : R < 18 ? 0.5 : 1; if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < g) continue; const n = f(t + 0.004) ?? p; out.push([p[0], p[1], 0, Math.atan2(n[1] - p[1], n[0] - p[0]), g * 0.92, R < 18 ? 0.23 : 0.4]); last = p; } } return out; }
    const D = S.dom ?? (() => true), top = S.planar ? 60 : 9, test = S.dim === 3 ? (x, y) => D(x, y) && Math.abs(S.z(x, y)) <= top : S.in, put = (x, y, s) => out.push([x, y, S.dim === 3 ? S.z(x, y) : 0, 0, s * 0.92, s * 0.92]);
    const cell = (x, y, s) => { const h = s * 0.499; let n = 0; for (const [a, b] of [[0, 0], [h, h], [h, -h], [-h, h], [-h, -h]]) if (test(x + a, y + b)) n++; if (n === 5 || (n > 2 && s < 0.3)) put(x, y, s); else if (n && s >= 0.3) { const k = s > 2 ? 3 : s > 0.9 ? 4 : 2; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) cell(x + (i - (k - 1) / 2) * s / k, y + (j - (k - 1) / 2) * s / k, s / k); } };
    const ring = (s, a, b) => { for (let x = -b + s / 2; x < b; x += s) for (let y = -b + s / 2; y < b; y += s) if (Math.abs(x) > a || Math.abs(y) > a) cell(x, y, s); };
    ring(0.25, 0, 5); if (S.dim === 2 || S.planar) { ring(1, 5, 15); ring(3, 15, 45); } else ring(0.5, 5, 9); return out;
  }
  show(S) {
    this.S = S; this.res = { zero: null, add: null, scl: null }; this.ex = {}; this.tp = null; this.tried = 0; this.mode = null; this.x = null; this.near = null; this.tests = { add: 0, scl: 0 }; this.clearArrows(); this.eye2(0xff5a5a); this.solidNow = false; const r = rng(3), D = new THREE.Vector3(), T = this.layout(S).slice(0, MAXT), Z = S.z, c = new THREE.Color(), X = new THREE.Vector3(), Y = new THREE.Vector3(), N = new THREE.Vector3(), m = new THREE.Matrix4();
    this.tiles = T.map(([x, y, z, a, s, w], i) => { let gx = 0, gy = 0; if (Z) { const h = 1e-3, f = (p, q) => { const v = Z(p, q); return Number.isFinite(v) ? v : 0; }; gx = (f(x + h, y) - f(x - h, y)) / (2 * h); gy = (f(x, y + h) - f(x, y - h)) / (2 * h); } X.set(Math.cos(a), gx * Math.cos(a) + gy * Math.sin(a), -Math.sin(a)); Y.set(-Math.sin(a), -gx * Math.sin(a) + gy * Math.cos(a), -Math.cos(a)); N.crossVectors(X, Y).normalize(); m.makeBasis(X.clone().multiplyScalar(s * U), N, Y.clone().multiplyScalar(-w * U)); const h = r(); this.im.setColorAt(i, c.copy(TEAL).multiplyScalar(0.55 + 0.6 * h)); return { e: m.elements.slice(), p: P([x, y, z], 0.03 + (S.dim === 2 ? 0.015 : 0)), h, v: D.set(r() - 0.5, 0.3 + r(), r() - 0.5).clone().multiplyScalar(9), d: near(Math.hypot(x, y)), s }; });
    this.im.count = this.tiles.length; this.im.instanceColor.needsUpdate = true; this.im.visible = true; this.im.material.opacity = S.dim === 3 ? 0.72 : 0.8; this.dark = false; this.lights.geometry.setDrawRange(0, Math.min(90, S.pts.length)); S.pts.slice(0, 90).forEach((v, i) => P(v, 0.22).toArray(this.lights.p, i * 3)); this.lights.touch(); this.lights.visible = true;
    this.ui.map(S.dim === 2); this.axis.visible = S.dim === 3; let ky = R2 + 2.4; if (S.dim === 3) { ky = R3; while (ky > 0 && !S.on(0, ky)) ky -= 0.1; if (S.planar) { ky += 2.4; this.kz = S.z(0, ky) * U - 0.3; } else { this.kz = S.z(0, ky) * U - 0.4; ky += 1.5; } } else this.kz = 0; this.K.position.set(0, this.kz, -ky * U); this.claim(S.f);
    this.e.tween(1.1, x => this.pose(t => { const k = Math.min(1, Math.max(0, x * 3.6 - t.d * 0.22)); return [k, (1 - k) * -1.6]; }));
  }
  claim(f) { if (this.board) { this.K.remove(this.board); this.board.material.map.dispose(); this.board.material.dispose(); } const s = this.board = sign(['U = ', ...f], { size: 0.62, billboard: true, maxW: 13, edge: css(0xff7a6a) }); s.position.set(0, 7.9 + s.userData.size[1] / 2, 0); this.K.add(s); }
  pose(f) { const a = this.im.instanceMatrix.array; this.tiles.forEach((t, i) => { const [k, y, dx = 0, dz = 0] = f(t), e = t.e, o = i * 16; for (let j = 0; j < 12; j++) a[o + j] = e[j] * (j % 4 === 3 ? 1 : k); a[o + 12] = t.p.x + dx; a[o + 13] = t.p.y + y; a[o + 14] = t.p.z + dz; a[o + 15] = 1; }); this.im.instanceMatrix.needsUpdate = true; }
  shatter() { this.s.thud(); this.s.arp([84, 79, 75, 70, 63, 58], 0.05); this.e.tween(0.5, x => { this.e.shake = 0.8 * (1 - x); }); this.lights.visible = false; const O = this.p.pos.clone(); void O; return this.e.tween(1.7, x => { const t = x * 1.7; this.pose(q => [1 - x, q.v.y * t - 7 * t * t * (0.4 + q.h), q.v.x * t, q.v.z * t]); }, x => x).then(() => { this.im.visible = false; }); }
  harden() { // unbroken: the mosaic closes up and turns to gold
    this.solidNow = true; this.s.win(); this.eye2(COL.gold); const c = new THREE.Color(), wave = R => this.tiles.forEach((t, i) => { const k = Math.min(1, Math.max(0, R * 12 - t.d)); this.im.setColorAt(i, c.copy(TEAL).lerp(GOLD, k).multiplyScalar(0.62 + 0.45 * t.h)); }); return this.e.tween(1.6, x => { wave(x); this.im.instanceColor.needsUpdate = true; this.im.material.opacity = 0.75 + 0.25 * x; this.pose(t => [1 + 0.12 * Math.min(1, Math.max(0, x * 12 - t.d)), 0]); });
  }
  lantern() { this.pose(t => { const d = Math.hypot(t.p.x - this.p.pos.x, t.p.z - this.p.pos.z) / U; return [Math.min(1, Math.max(0, (2.9 - d) * 1.6)), 0]; }); this.S.pts.slice(0, 90).forEach((v, i) => { const q = P(v, 0.22), d = Math.hypot(q.x - this.p.pos.x, q.z - this.p.pos.z) / U; if (d > 2.7) q.y = -500; q.toArray(this.lights.p, i * 3); }); this.lights.touch(); }
  clearArrows() { for (const o of [this.ax, this.ay, this.as, this.fly, this.drop1]) o.visible = false; }

  /* ---- testing a set ---- */
  tick() {
    const S = this.S; if (!S) { this.halo.visible = false; return; } if (this.dark && !this.busy) this.lantern(); const x = this.p.pos.x / U, y = -this.p.pos.z / U; let best = null, d = 0.6; if (!this.busy) for (const v of S.pts) { const q = Math.hypot(v[0] - x, v[1] - y); if (q < d) { d = q; best = v; } }
    if (best !== this.near) { this.near = best; if (this.mode === 'scale' && best && best !== this.x) this.endScale(); this.draw(); } this.halo.visible = !!best && !this.solidNow; if (best) this.halo.position.copy(P(best, 0.12)); this.halo.rotation.y += 0.02;
  }
  lab(q) { const x = this.x, y = this.near; if (this.mode === 'scale') { const c = this.c + (q ? -0.5 : 0.5); return c > 3 || c < -2 ? ['As far as it goes'] : [`Scale to ${num(c)}*u*`]; } return !x ? [`Take *u* = ${vt(y)}`] : q ? ['Scale *u* instead'] : [`Add *v* = ${vt(y)}`]; }
  use(q) {
    const y = this.near; if (this.mode === 'scale') { const c = this.c + (q ? -0.5 : 0.5); if (c > 3 || c < -2) return; this.scaleTo(c); return; }
    if (q) { this.startScale(); return; } if (!this.x) { this.x = y; this.clearArrows(); this.s.note(64, { len: 0.5 }); const up = this.lift(); this.e.tween(0.35, k => { if (this.x === y) this.ax.set(P([0, 0, 0], up), P(times(k, y), up)); }); if (!y.some(v => v)) { this.fly.visible = true; this.fly.position.copy(P(y, 0.3)); } this.draw(); return; } this.addUp(this.x, y);
  }
  lift() { return this.S?.dim === 3 ? 0.06 : 0.16; }
  look(v) { const t = P(v, 0.2).sub(this.p.pos).sub(new THREE.Vector3(0, this.eye, 0)), p = this.p; if (Math.hypot(t.x, t.z) < 1.6) return; const y0 = p.yaw, p0 = p.pitch; let d = Math.atan2(-t.x, -t.z) - y0; d = Math.atan2(Math.sin(d), Math.cos(d)); const q = Math.min(0.5, Math.max(-0.7, Math.atan2(t.y, Math.hypot(t.x, t.z)))) - p0; this.e.tween(0.55, x => { p.yaw = y0 + d * x; p.pitch = p0 + q * x; }); }
  draw(extra) {
    const S = this.S; if (!S) return; const x = this.x, h = [`<b>U</b> = ${this.ui.html(S.f)}`], row = (k, t) => { const v = this.res[k]; return `<div class="chk ${v === null ? '' : v ? 'yes' : 'no'}"><i>${v === null ? '?' : v ? '✓' : '✗'}</i><span>${t}${this.ex[k] ? `<small>${this.ex[k]}</small>` : ''}</span></div>`; };
    h.push(row('zero', '<b>0</b> is in U') + row('add', 'closed under addition') + row('scl', 'closed under scalar multiplication')); if (x) h.push(`<span class="u"><b>u</b> = ${vt(x)}</span>${this.mode === 'scale' ? ` &nbsp; <span class="g">${num(this.c)}<b>u</b> = ${vt(times(this.c, x))}</span>` : ''}`); if (extra) h.push(extra);
    h.push(`<div class="sub">${x ? this.mode === 'scale' ? 'Walk to another light to let go.' : 'Now a second light, or scale this one.' : 'Stand on a light to take its vector. Look at the Keeper to say what passes.'}</div>`); this.ui.read(h.join(''));
  }
  gapTo(v) { const S = this.S; if (S.dim !== 3) return; if (S.dom && !S.dom(v[0], v[1])) return; const z = S.z(v[0], v[1]); if (Math.abs(z - v[2]) < 1e-6) return; this.drop1.visible = true; this.drop1.setEnds(P([v[0], v[1], z]), P(v)); }
  async addUp(x, y) {
    this.busy = true; this.e.frozen = true; const up = this.lift(), O = [0, 0, 0], s = plus(x, y); this.look(s); this.ay.set(P(O, up), P(y, up)); this.s.note(67, { len: 0.6 }); await this.e.wait(0.35);
    await this.e.tween(0.7, k => this.ay.set(P(times(k, x), up), P(plus(times(k, x), y), up))); this.fly.visible = true; this.s.rush?.(0.6); await this.e.tween(0.6, k => { this.as.set(P(O, up), P(times(k, s), up)); this.fly.position.copy(P(times(k, s), up)); }); const ok = this.S.has(s), t = `${vt(x)} + ${vt(y)} = ${vt(s)}`; this.last = { by: 'add', x, y, to: s }; this.tests.add++;
    this.draw(`<span class="${ok ? 'good' : 'g'}">${t}</span>`); if (!ok) { this.gapTo(s); await this.e.wait(0.5); this.didBreak('add', t); return; }
    this.s.note(72, { len: 0.8 }); this.say(`${t}. Still in U.`); await this.e.wait(0.9); this.e.frozen = false; this.busy = false; this.x = null; if (!this.oneShot('add', t)) this.draw(`<span class="good">${t}, in U</span>`); this.e.wait(1.6).then(() => { if (!this.x && !this.busy) this.clearArrows(); });
  }
  startScale() { this.tried = 0; this.mode = 'scale'; this.c = 1; this.ay.visible = false; this.drop1.visible = false; this.fly.visible = true; this.fly.position.copy(P(this.x, this.lift())); this.as.visible = false; this.draw(); if (!this.toldScale) { this.toldScale = true; this.say('E stretches it, Q shrinks it. Keep pressing Q to go through 0 and out the other side.'); } }
  endScale() { this.mode = null; const t = this.tried; this.tried = 0; this.x = null; this.clearArrows(); this.drop1.visible = false; if (t) this.oneShot('scl', 'Scaling that one'); }
  scaleTo(c) {
    const a = this.c, x = this.x, up = this.lift(), v = times(c, x), O = [0, 0, 0]; this.c = c; this.tried = 1; this.tests.scl++; this.busy = true; this.e.frozen = true; this.lookWhileFrozen = true; this.look(v); this.s.note(62 + 4 * c, { len: 0.4 }); this.last = { by: 'scl', x, c, to: v };
    this.e.tween(0.45, k => { const w = times(a + (c - a) * k, x); this.as.set(P(O, up + 0.05), P(w, up + 0.05)); this.fly.position.copy(P(w, up)); }).then(async () => { const ok = this.S.has(v), t = `${num(c)}${vt(x)} = ${vt(v)}`; this.draw(); if (ok) { this.busy = false; this.e.frozen = false; return; } this.tried = 0; this.gapTo(v); await this.e.wait(0.5); this.didBreak('scl', t); });
  }
  oneShot(k, t) { if (!this.hard || this.T.done || this.res[k] !== null) return false; this.s.no(); this.slip(); this.say(`${t} stays in U. On hard, make every test count: work it out first.`); this.draw(`<span class="g">${t}: still in U</span>`); return true; }
  didBreak(k, t) { // a counterexample: one of the three questions is settled
    const zero = k === 'scl' && this.c === 0; this.mode = null; this.x = null; this.tried = 0; this.halo.visible = false; this.s.thud(0.6); this.e.tween(0.5, x => { this.e.shake = 0.6 * (1 - x); }); this.eye2(0x8a5aff); this.e.wait(1.2).then(() => { if (this.S && !this.solidNow) this.eye2(0xff5a5a); });
    this.say(this.res[k] === false ? `${t} is not in U. You already had one like that.` : `${t} is not in U. ${k === 'add' ? 'So adding can take you out of this set.' : 'So scaling can take you out of this set.'}`); if (zero && this.res.zero === null) this.mark('zero', false, '0 times any vector is <b>0</b>, and it is outside', true); this.mark(k, false, `${t} is outside`);
    this.e.frozen = false; this.e.wait(1.8).then(() => { if (!this.x && !this.busy) { this.clearArrows(); } });
  }
  mark(k, v, ex, quiet) { // settle a question; when all three are settled, the set breaks or turns to gold
    if (this.res[k] === null) { this.res[k] = v; if (ex) this.ex[k] = ex; if (v && !quiet) this.s.arp([67, 71, 74], 0.07); if (v && !this.T && k !== 'zero') this.learn(k === 'add' ? 'closed under addition' : 'closed under scalar multiplication'); }
    this.draw(); if (quiet) return; if (Object.values(this.res).some(x => x === null)) { this.busy = false; return; } this.busy = true; this.e.wait(2.4).then(() => this.verdict());
  }
  verdict() { const S = this.S; this.mode = null; this.x = null; this.clearArrows(); this.halo.visible = false; if (S.sub) { this.stepBack(); this.harden().then(() => this.kept()); } else { this.eye2(0x8a5aff); this.shatter().then(() => this.broke()); } }
  tally(S) { return S.sub ? 'All three hold, so U is a subspace.' : `Not a subspace: ${[!S.has(S.zero) && '*0* is missing', !S.add && 'adding can leave it', !S.scl && 'scaling can leave it'].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`; }

  /* ---- telling the Keeper ---- */
  tellK(q) {
    if (this.q12) { this.answer(false); return; } const S = this.S, k = this.topic; this.tried = 0; this.mode = null; this.x = null; this.clearArrows();
    if (k === 'zero') { const said = !q, has = S.has(S.zero); if (said === has) { this.say(has ? 'The Keeper nods. *0* is in.' : 'The Keeper says nothing for a while. *0* is not in.'); this.mark('zero', has, has ? '' : '<b>0</b> does not fit the rule'); } else { this.s.no(); this.slip(); this.say(has ? 'Put zeros into the rule. It works, so *0* is in U.' : 'Put zeros into the rule. It fails, so *0* is not in U.'); } return; }
    if (q) { this.tp = k === 'add' ? 'scl' : 'add'; this.s.tick(); this.draw(); return; }
    if (!this.T && !this.tests[k]) { this.say(`The Keeper narrows its eyes. "You have not tried ${k === 'add' ? 'adding' : 'scaling'} anything yet."`); return; }
    const b = broken(S, k); if (!b) { this.say(k === 'add' ? 'The Keeper nods. The sum of any two vectors in U is in U.' : 'The Keeper nods. Every multiple of every vector in U is in U.'); this.mark(k, true); return; }
    this.s.no(); this.slip(); this.busy = true; this.lookWhileFrozen = true; this.e.frozen = true; const O = [0, 0, 0], up = this.lift(), t = b.by === 'add' ? `${vt(b.x)} + ${vt(b.y)} = ${vt(b.to)}` : `${num(b.c)}${vt(b.x)} = ${vt(b.to)}`; this.look(b.to); this.ax.set(P(O, up), P(b.x, up)); if (b.by === 'add') this.ay.set(P(b.x, up), P(b.to, up)); this.as.set(P(O, up + 0.05), P(b.to, up + 0.05)); this.fly.visible = true; this.fly.position.copy(P(b.to, up)); this.gapTo(b.to);
    this.say(`"Ha!" says the Keeper. "Even I know better." Look: ${t}, and that is not in U. Now do it yourself.`); this.e.wait(3.4).then(() => { this.busy = false; this.e.frozen = false; this.clearArrows(); this.draw(); });
  }

  /* ---- the story ---- */
  begin() { if (this.tier) { this.practice({ gen, load: p => this.load(p) }); return; } this.n = 0; this.tell('An eclipse that never ends, and something in a hood.', '"I am the Keeper," it says. "I keep sets of vectors, and I say every one is a subspace."', 'Check for yourself. A subspace has *0* in it, and neither adding nor scaling can ever take you out.'); this.next(); }
  answers(S) { const ex = k => { const b = broken(S, k); return b.by === 'add' ? `${vt(b.x)} + ${vt(b.y)} = ${vt(b.to)}` : `${num(b.c)}${vt(b.x)} = ${vt(b.to)}`; }, n = [S.has(S.zero), S.add, S.scl].filter(x => !x).length; return [n ? `${['', 'One', 'Two', 'All three'][n]} of the checks ${n === 1 ? 'fails' : 'fail'}.`.replace('All three of the checks', 'All three checks') : 'All three checks pass.', `*0* is ${S.has(S.zero) ? '' : 'not '}in U. ${S.add ? 'Adding never leaves U.' : `Adding can leave: ${ex('add')}.`} ${S.scl ? 'Scaling never leaves U.' : `Scaling can leave: ${ex('scl')}.`} Show the ways out on the lights, and tell the Keeper what passes.`]; }
  next() {
    const n = this.n, S = make(...STORY[n]); this.busy = false; this.moveTo(S); this.show(S); this.draw();
    const T = [
      ['Check all three. Is *0* in the disk? Can adding get you out? Can scaling?', 'Stand on a light and press E to take its vector. On another light, E adds it. Q scales the first one instead. Look at the Keeper to say what passes.', []],
      ['The first quadrant. Check all three.', 'Add a few pairs first. Then scale one down through 0 and out the other side.', ['"That one had an edge," says the Keeper. "This one goes on forever, up and to the right."']],
      ['Two lines that never end. Check all three.', 'Scale something and watch where it slides. Then add one vector from each line.', ['"No more corners," says the Keeper.']],
      ['Now you are standing in space, on a plane. Check all three.', 'The white light is *0*. Is it in the plane? Put zeros into the rule to be sure.', ['"Flat, endless, and no edges," says the Keeper.', 'This plane is every solution of x + 2z = 4.']],
      ['The same plane, moved until it goes through *0*. Check all three.', 'If x + 2z = 0 for two vectors, what is x + 2z for their sum? What about a multiple?', ['The white light is in the plane now. These are the solutions of A*x* = *0*.']],
      ['The last one is given only as a span. Check all three.', 'Every vector in here is some amount of (1, −1, 1) plus some amount of (1, 1, 0). Add two of those. What do you get?', ['"This is the oldest one I have," says the Keeper.']]][n];
    this.goal(T[0], [T[1], ...this.answers(S)]); T[2].forEach((x, i) => this.say(x, { now: i === 0 }));
  }
  stepBack() { // glide back to where you can see the whole thing turn to gold
    const S = this.S, p = this.p, x0 = p.pos.x, y0 = -p.pos.z, w0 = p.yaw, q0 = p.pitch, w1 = Math.round(w0 / 6.2832) * 6.2832; let y1 = -5.8 * U; if (S.dim === 3) { let y = -R3; while (!S.on(0, y)) y += 0.1; y1 = (y + 0.15) * U; } this.e.frozen = true;
    this.e.tween(1.3, k => { const x = x0 * (1 - k), y = y0 + (y1 - y0) * k; p.pos.set(x, this.ground(x, -y, S), -y); p.yaw = w0 + (w1 - w0) * k; p.pitch = q0 + (-0.14 - q0) * k; }).then(() => { this.e.frozen = false; });
  }
  moveTo(S) { if (S.dim === 2) { this.p.pos.copy(M(0, -5.6, 0, U)); this.p.yaw = 0; this.p.pitch = -0.12; } else { let y = -R3; while (!S.on(0, y)) y += 0.1; const p = this.p.pos; p.set(0, this.ground(0, -(y + 0.4) * U, S), -(y + 0.4) * U); this.p.yaw = 0; this.p.pitch = -0.08; } }
  broke() {
    const S = this.S; this.S = null; if (this.T) { this.solved(`${this.tally(S)} ${this.why}`, 4.4); this.goal('Not a subspace.'); return; }
    const n = this.n; this.ui.map(false); this.tell(...[['*0* was in the disk, but adding and scaling both got out.', 'One failure is enough. The disk is not a subspace.'], ['*0* is in, and adding never leaves. But one negative number and you are out.', 'Two out of three. The first quadrant is not a subspace.'], ['This time scaling was safe and adding was not. A sum of two different directions is on neither line.', 'Two out of three again. Not a subspace.'], ['*0* was missing, so scaling had to fail: 0 times any vector is *0*. Sums leave too, because 4 + 4 is not 4.', 'That happens to every A*x* = *b* with *b* not *0*. Checking for *0* first can save you some work.']][n]); this.goal('Not a subspace.'); this.n++; this.e.wait(9).then(() => this.back(() => this.next()));
  }
  back(f) { this.g.blink(f); }
  kept() {
    if (this.T) { this.solved(`${this.tally(this.S)} ${this.why}`, 4.4); this.goal('A subspace.'); this.S = null; return; }
    this.ui.read(''); if (this.n === 4) { this.learn('subspace'); this.tell('"At last," says the Keeper, and the plane turns to solid gold.', 'If A*x* = *0* and A*y* = *0*, then A(*x* + *y*) = *0* and A(c*x*) = *0*. So the null space passes all three.', 'That makes it a subspace.'); this.goal('A subspace.'); this.n++; this.e.wait(12).then(() => this.back(() => this.next())); return; }
    this.tell('Every combination of combinations is one more combination. A span always passes all three.', 'The Keeper lowers its head. "You may pass."'); this.goal('A subspace.'); this.e.wait(7.5).then(() => this.g.blink(() => this.finale()));
  }
  finale() { this.S = null; this.free = true; this.im.visible = false; this.lights.visible = false; this.halo.visible = false; this.axis.visible = false; this.kz = 0; this.K.position.set(9.5, 0, -22); this.K.rotation.y = -0.5; this.K.remove(this.board); this.board = null; this.p.pos.copy(M(0, 14)); this.p.yaw = 0; this.p.pitch = 0.08; const l = [this.sky.mid, 0x9a4a3a].map(x => new THREE.Color(x)); this.e.tween(4, x => { this.e.sky.u.mid.value.copy(l[0]).lerp(l[1], x); });
    this.gateObj = wordGate(this, { center: M(0, 33), yaw: 0, ask: ['U is the set of all (s, s + 1, t), where s and t can be any numbers.  Is U a subspace of ℝ³?'], options: [{ say: 'Yes, because s and t can be anything', why: 'They can, but no choice of s makes s and s + 1 both 0, so *0* is missing.' }, { say: 'No, because *0* is not in it', ok: true, why: 'Right. s and s + 1 are never both 0. Any vector in U times 0 is out.' }, { say: 'Yes, because it is a plane', why: 'It is a plane, but only planes through *0* are subspaces. This one misses it.' }], done: () => this.g.finish(12) }); }
  ground(x, z, S = this.S) { const s = S ?? this.last3; if (this.free || !s || s.dim !== 3) { if (S?.dim === 2) this.last3 = null; return 0; } this.last3 = s; const y = s.z(x / U, -z / U); return Number.isFinite(y) ? y * U : this.p.pos.y; }
  ok(x, z) { const s = this.S ?? this.last3; if (this.free) return -z < 37 && Math.hypot(x, z + 18) < 24 && Math.hypot(x - this.K.position.x, z - this.K.position.z) > 2.4; if (s?.dim === 3) { const a = x / U, b = -z / U; return (s.planar ? Math.hypot(a, b) <= 8.5 && (s.dom ?? (() => true))(a, b) && Math.abs(s.z(a, b)) <= 8 : s.on(a, b)) && Math.hypot(x - this.K.position.x, z - this.K.position.z) > 2.4; } return Math.hypot(x, z) < 12 * U && Math.hypot(x - this.K.position.x, z - this.K.position.z) > 2.6; }
  map2(c, { X, Y, arrow, me, k }) {
    const S = this.S ?? this.ghost; if (!S || S.dim !== 2) { me(this.p.pos.x / U, -this.p.pos.z / U); return; } this.ghost = null; c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, Y(0)); c.lineTo(999, Y(0)); c.moveTo(X(0), 0); c.lineTo(X(0), 999); c.stroke(); c.fillStyle = this.solidNow ? '#d9a84c' : '#23a8a0'; for (const t of this.tiles) { const s = Math.max(4, 1.12 * t.s * k), x = t.p.x / U, y = -t.p.z / U; if (Math.abs(x) < 9 && Math.abs(y) < 9) c.fillRect(X(x) - s / 2, Y(y) - s / 2, s, s); } c.fillStyle = '#fff'; c.beginPath(); c.arc(X(0), Y(0), 5, 0, 7); c.fill();
    if (this.x) arrow(0, 0, ...this.x, '#ff8a3d'); if (this.as.visible && this.last) arrow(0, 0, ...this.last.to, '#ffc857'); me(this.p.pos.x / U, -this.p.pos.z / U);
  }

  /* ---- practice ---- */
  load(p) {
    this.busy = false; this.q12 = null; this.hard = this.tier === 3; this.toldScale = this.tier > 1; this.last = null; this.last3 = null; this.S = null; this.clearArrows(); this.p.yaw = 0; this.p.pitch = -0.12; this.p.pos.copy(M(0, -5.6, 0, U)); this.halo.visible = false;
    if (p.kind === 'image') { this.image(p); return; } const S = make(p.set, p.p); this.show(S); this.why = S.why; if (S.dim === 3) this.moveTo(S); if (this.hard && p.kind === 'form') { this.dark = true; this.ui.map(false); this.p.pitch = -0.32; } this.draw();
    this.goal(`${this.hard ? (this.dark ? 'It is dark in here, so read the rule. ' : '') : ''}Is U a subspace? Settle all three checks.`, ['Put zeros into the rule. Then try a negative number and a fraction. Then try a sum of two very different vectors.', ...this.answers(S)]); if (this.hard && this.T.k === 1) this.say('On hard, a test that stays inside U counts as a wrong try. Think first, then test, or just tell the Keeper.');
  }
  image(p) {
    this.tiles = []; this.im.count = 0; this.lights.visible = false; this.axis.visible = true; this.ui.map(false); this.q12 = p; this.kz = 0; this.K.position.set(0, 0, -(R2 + 4) * U); this.eye2(0xff5a5a); const A = p.a1.map((x, i) => [x, p.a2[i]]); this.claim(['im A, with A = ', { m: A }]); const up = 0.06;
    [p.a1, p.a2].forEach((v, i) => { const a = this.add(new Arrow([COL.u, COL.v][i], { r: 0.075 })); a.set(P([0, 0, 0], up), P(v, up)); const s = this.add(sign([`*a*${'₁₂'[i]} = `, col(...v)], { size: 0.32, billboard: true, color: css([COL.u, COL.v][i]) })); s.position.copy(P(v, 1.1)); });
    const b = P(p.b), l = this.add(glow(COL.gold, 3.2, 1)); l.position.copy(b); this.add(tube(b.clone().setY(0), b, COL.gold, 0.03, 0.6)); const s = this.add(sign(['*b* = ', col(...p.b)], { size: 0.42, billboard: true, edge: css(COL.gold) })); s.position.copy(b).y += 1.5; const m = this.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshBasicMaterial({ color: COL.gold, fog: false }))); m.position.copy(b); this.every(dt => { m.rotation.y += dt; });
    this.item({ pos: b.clone().setY(1.5), r: 2.8, when: () => !this.busy, label: 'Say it: b is in im A', act: () => this.answer(true) }); this.ui.read(`A = ${this.ui.html([{ m: A }])} &nbsp; <span class="g"><b>b</b> = ${this.ui.html([col(...p.b)])}</span><div class="sub">im A is the plane spanned by the two columns. You can't see it yet.</div>`); this.p.pos.copy(M(0, -5.2, 0, U));
    const n = cross(p.a1, p.a2), g = n.reduce((a, x) => { let b = Math.abs(x); while (b) [a, b] = [b, a % b]; return a; }, 0) * (n.find(x => x) < 0 ? -1 : 1), e = lin(n.map(x => x / g), XYZ); this.imEq = e; this.goal('Does the plane im A pass through *b*? Answer at *b*, or tell the Keeper it does not.', ['*b* is in im A exactly when A*x* = *b* has a solution. Row-reduce.', `Every vector in im A satisfies ${e} = 0.`, p.yes ? `*b* = ${lin(p.c, ['*a*₁', '*a*₂'])}. It is in. Say so at *b*.` : `For *b*, ${e} is ${num(dot(n, p.b) / g)}, not 0. Tell the Keeper.`]);
  }
  answer(yes) { // the hidden plane unrolls and shows who was right
    const p = this.q12; if (yes !== p.yes) { this.s.no(); this.slip(); this.say(yes ? 'Not quite. Try to solve A*x* = *b*: do all three rows agree?' : 'It does get there. Look for the amounts of *a*₁ and *a*₂.'); return; } this.busy = true; this.q12 = null; const S = make('span', [...p.a1, ...p.a2]), n = cross(p.a1, p.a2); this.show(S); this.ui.map(false); this.lights.visible = false; const f = this.board; void f; this.S = null; this.last3 = null; const z = -(n[0] * p.b[0] + n[1] * p.b[1]) / n[2]; if (!yes) { this.drop1.visible = true; this.drop1.setEnds(P([p.b[0], p.b[1], z]), P(p.b)); }
    this.solved(yes ? `The plane runs right through *b*. *b* = ${lin(p.c, ['*a*₁', '*a*₂'])}.` : `The plane misses *b*. Every vector in im A satisfies ${this.imEq} = 0, and *b* does not. So A*x* = *b* has no solution.`, 3.6);
  }
}
