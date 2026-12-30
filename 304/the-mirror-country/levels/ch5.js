// Chapter 5. The Hall of Mirrors: a twin across the glass, a twin of the twin, two mirrors that carry you, and three that put anything back.
import { Level, THREE, COL, css, M, wordGate, minimap, pick, int, clamp } from '../common.js';
import { grid, glow, glowMat, sign, bake, merge, solid, at, tube } from '../engine.js';
import * as Q from '../mirror.js';

export const U = 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z), DEG = Math.PI / 180;
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); export const n1 = x => { const v = Math.round(x * 10) / 10; return String(Object.is(v, -0) ? 0 : v).replace('-', '−'); }, n2 = x => String(Math.round(x * 100) / 100).replace('-', '−');
export const near1 = z => Q.cx([Math.round(z[0] * 10) / 10, Math.round(z[1] * 10) / 10]);

/* ---------- the numbers behind the practice puzzles ---------- */
const REF = { x: (k, [x, y]) => [2 * k - x, y], y: (k, [x, y]) => [x, 2 * k - y], d: (k, [x, y]) => [y - k, x + k], a: (k, [x, y]) => [k - y, k - x] };
export const nameOf = l => l.t === 'x' ? `x = ${n2(l.k)}` : l.t === 'y' ? `y = ${n2(l.k)}` : l.t === 'd' ? `y = x${l.k ? (l.k > 0 ? ' + ' : ' − ') + Math.abs(l.k) : ''}` : `x + y = ${n2(l.k)}`;
const place = l => l.t === 'x' ? [[l.k, 0], 90] : l.t === 'y' ? [[0, l.k], 0] : l.t === 'd' ? [[-l.k / 2, l.k / 2], 45] : [[l.k / 2, l.k / 2], 135];
export const lineOf = l => { const [p, th] = place(l); return Q.line(p, Q.cis(th * DEG)); }, hop = (l, z) => REF[l.t](l.k, z), eq = (a, b, e = 1e-6) => Q.abs(Q.sub(a, b)) < e, polar = (c, r, deg) => Q.add(c, Q.sc(r, Q.cis(deg * DEG)));
const bisector = (P, R) => Q.line(Q.sc(0.5, Q.add(P, R)), Q.mul(Q.sub(R, P), [0, 1]));
// One mirror for each corner that is out of place, in order. Returns the mirrors.
export function putBack(from, to) { let F = from.map(z => z.slice()); const out = []; to.forEach((t, i) => { if (eq(F[i], t)) return; const K = bisector(F[i], t), R = Q.mirrorIn(K); out.push(K); F = F.map(z => Q.act(R, z)); }); return F.every((z, i) => eq(z, to[i])) ? out : null; }
const rline = (r, tier) => ({ t: pick(r, tier === 1 ? ['x', 'y', 'x', 'y', 'd', 'a'] : ['x', 'y', 'd', 'a']), k: int(r, -3, 3) });
const WHEEL = [1, -3.8];
export function gen(tier, r, k) {
  const kind = [['spot', 'carry', 'turn', 'slide', 'spot'], ['spot', 'turn', 'carry', 'slide', 'tri'], ['back', 'turn', 'tri', 'slide', 'tri']][tier - 1][k - 1];
  const far = z => Math.abs(z[0]) <= 7 && z[1] <= 7 && z[1] >= -5;
  for (;;) {
    if (kind === 'spot' || kind === 'back') {
      const n = tier === 1 ? 1 : 2, L = Array.from({ length: n }, () => rline(r, tier)), z = [int(r, -5, 5), int(r, -4, 5)], w = L.reduce((q, l) => hop(l, q), z), mid = hop(L[0], z); if (!far(w) || !far(mid) || Q.abs(Q.sub(w, z)) < 2 || Q.abs(Q.sub(mid, z)) < 1) continue;
      if (n === 2) { const other = [L[1], L[0]].reduce((q, l) => hop(l, q), z), undone = L.reduce((q, l) => hop(l, q), w); if (Q.abs(Q.sub(other, w)) < 1.5 || Q.abs(Q.sub(undone, z)) < 1.5 || Q.abs(Q.sub(w, mid)) < 1) continue; }
      return { kind, L, z, w };
    }
    if (kind === 'carry') { const A = [int(r, -5, 5), int(r, -3, 5)], B = [int(r, -5, 5), int(r, -3, 5)], d = Q.abs(Q.sub(A, B)); if (d < 3 || d > 8 || (tier > 1 && (A[0] === B[0] || A[1] === B[1]))) continue; return { kind, A, B, ghost: tier === 1 }; }
    if (kind === 'turn') {
      const c = tier === 1 ? [0, 0] : [int(r, -1, 1), int(r, 0, 2)], phi = 15 * int(r, 1, 11), one = tier === 1 ? 0 : 15 * int(r, 0, 11), two = (one + phi) % 180, boat = 15 * int(r, 0, 23), dock = (boat + 2 * phi) % 360, R = 4, set = tier === 3 ? 0 : 1, ans = [one, two][set], start = pick(r, [30, 60, 90, 120, 150]);
      if (phi === 90 || start === ans || start === [one, two][1 - set] || [boat, dock].some(a => { const z = polar(c, R, a); return z[1] < -4 || Q.abs(Q.sub(z, WHEEL)) < 1.8; })) continue; return { kind, c, R, one, two, boat, dock, set, start };
    }
    if (kind === 'slide') {
      const t = tier === 1 ? 'x' : tier === 2 ? pick(r, ['x', 'y']) : pick(r, ['a', 'd']), m = int(r, 2, 8) * pick(r, tier === 1 ? [1] : [1, -1]), one = int(r, -2, 2), dir = { x: [1, 0], y: [0, 1], a: [1, 1], d: [-1, 1] }[t], step = t === 'x' || t === 'y' ? m / 2 : m, two = one + step, z = [int(r, -5, 5), int(r, -3, 4)], w = Q.add(z, Q.sc(m, dir)), set = tier === 3 ? 0 : 1, ans = [one, two][set], start = [one, two][1 - set] + pick(r, [-1, 1]);
      if (!far(w) || w[1] < -3.5 || Math.abs(two) > 6 || start === ans || [z, w].some(q => Q.abs(Q.sub(q, WHEEL)) < 1.8)) continue; return { kind, t, one, two, z, w, set, start };
    }
    if (kind === 'tri') {
      const s = pick(r, [1, -1]), o = [int(r, -2, 1), int(r, -1, 2)], to = [[0, 0], [3 * s, 0], [3 * s, 2]].map(z => Q.add(z, o)), n = tier === 2 ? 2 : k === 3 ? 2 : 3, L = Array.from({ length: n }, () => rline(r, 3)), from = to.map(z => L.reduce((q, l) => hop(l, q), z)), back = putBack(from, to);
      if (!back || back.length !== n || !from.every(z => far(z) && z[1] > -3.5) || from.some((z, i) => Q.abs(Q.sub(z, to[i])) < 1.5)) continue; let F = from, ok = true; for (const K of back) { F = F.map(z => Q.act(Q.mirrorIn(K), z)); if (!F.every(z => Q.abs(z) < 11)) ok = false; } if (!ok) continue; return { kind, from, to, n, ghost: tier === 2 };
    }
  }
}
export function valid(p) { // everything again, this time with the mirrors of mirror.js instead of coordinates
  const go = (Ks, z) => Ks.reduce((q, K) => Q.act(Q.mirrorIn(K), q), z);
  if (p.kind === 'spot' || p.kind === 'back') return eq(go(p.L.map(lineOf), p.z), p.w) && eq(go(p.L.map(lineOf).reverse(), p.w), p.z);
  if (p.kind === 'carry') return eq(go([bisector(p.A, p.B)], p.A), p.B);
  if (p.kind === 'turn') { const good = a => { const v = [p.one, p.two]; v[p.set] = a; return eq(go(v.map(x => Q.line(p.c, Q.cis(x * DEG))), polar(p.c, p.R, p.boat)), polar(p.c, p.R, p.dock)); }; const all = Array.from({ length: 12 }, (_, i) => 15 * i).filter(good); return all.length === 1 && all[0] === [p.one, p.two][p.set]; }
  if (p.kind === 'slide') { const good = a => { const v = [p.one, p.two]; v[p.set] = a; return eq(go(v.map(k => lineOf({ t: p.t, k })), p.z), p.w); }; const all = Array.from({ length: 41 }, (_, i) => -10 + i / 2).filter(good); return all.length === 1 && all[0] === [p.one, p.two][p.set]; }
  const d = (P, i, j) => Q.abs(Q.sub(P[i], P[j])), b = putBack(p.from, p.to); return b?.length === p.n && [[0, 1], [1, 2], [0, 2]].every(([i, j]) => Math.abs(d(p.from, i, j) - d(p.to, i, j)) < 1e-9);
}

/* ---------- the figure: everybody in the mirror country looks like this. It faces -z and holds a lantern in its left hand (local x < 0). ---------- */
export const LAMP = V3(-0.62, 1.32, -0.42);
export function figureGeo(cloak, trim) {
  const cone = (r0, r1, h, y, n = 9) => at(new THREE.CylinderGeometry(r0, r1, h, n), 0, y, 0), o = { lo: 0.55 }, parts = [bake(cone(0.2, 0.52, 1.25, 0.63), cloak, o), bake(cone(0.5, 0.56, 0.12, 0.08), trim, o), bake(at(new THREE.SphereGeometry(0.23, 10, 8), 0, 1.45, -0.02), 0xf2d3b0, { lo: 0.75 }), bake(cone(0.24, 0.3, 0.14, 1.3), trim, o), bake(cone(0.4, 0.42, 0.05, 1.6, 12), trim, o)];
  const hat = new THREE.ConeGeometry(0.27, 0.7, 9, 4).translate(0, 0.35, 0), p = hat.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + 0.28 * y * y); p.setZ(i, p.getZ(i) + 0.18 * y * y); } parts.push(bake(hat.translate(0, 1.6, 0), cloak, o)); // the hat bends to the right
  for (const s of [-1, 1]) parts.push(bake(at(new THREE.SphereGeometry(0.035, 6, 5), s * 0.09, 1.48, -0.235), 0x141225, { lo: 1 }));
  const arm = (x0, y0, z0, x1, y1, z1, r) => { const a = V3(x0, y0, z0), b = V3(x1, y1, z1), d = b.clone().sub(a), g = new THREE.CylinderGeometry(r * 0.8, r, d.length(), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); return g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); };
  parts.push(bake(arm(-0.2, 1.15, 0, -0.6, 1.5, -0.4, 0.1), cloak, o), bake(arm(0.2, 1.1, 0, 0.42, 0.72, -0.1, 0.1), cloak, o), bake(at(new THREE.SphereGeometry(0.09, 7, 6), -0.61, 1.53, -0.42), 0xf2d3b0, { lo: 0.75 }), bake(at(new THREE.SphereGeometry(0.09, 7, 6), 0.43, 0.68, -0.11), 0xf2d3b0, { lo: 0.75 }));
  return merge([...parts, ...lanternGeo().map(g => g.translate(LAMP.x, LAMP.y - 0.02, LAMP.z))]);
}
export const lanternGeo = (light = 0xffe2a0) => [bake(at(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 6), 0, -0.14, 0), 0x8a6a35, { lo: 0.7 }), bake(at(new THREE.CylinderGeometry(0.03, 0.12, 0.09, 6), 0, 0.14, 0), 0x8a6a35, { lo: 0.7 }), bake(new THREE.CylinderGeometry(0.075, 0.075, 0.22, 6), light, { lo: 1 }), bake(at(new THREE.TorusGeometry(0.05, 0.012, 5, 10), 0, 0.21, 0), 0x8a6a35, { lo: 0.7 })];
export const WARM = [0xb5533c, 0xffc857], COOL = [0x2f6f9f, 0x9fe8ff];
export class Figure extends THREE.Group { // even number of mirrors: warm, like you. Odd: cool.
  constructor(odd) { super(); const [c, t] = odd ? COOL : WARM; this.add(new THREE.Mesh(figureGeo(c, t), solid({ fog: false }))); const l = glow(odd ? 0x7fdcff : COL.gold, 1.5, 0.75); l.position.copy(LAMP); this.add(l); const f = new THREE.Mesh(new THREE.CircleGeometry(1.1, 28).rotateX(-Math.PI / 2).translate(0, 0.04, 0), glowMat(odd ? 0x7fdcff : COL.gold, 0.1)); this.add(f); this.matrixAutoUpdate = false; }
}
// The three.js matrix of a rigid motion of the floor (z -> az + b or a z̄ + b, |a| = 1).
export function floorMatrix(T, U = 2) { const o = Q.act(T, [0, 0]), u = Q.sub(Q.act(T, [1, 0]), o), v = Q.sub(Q.act(T, [0, 1]), o); return new THREE.Matrix4().set(u[0], 0, -v[0], o[0] * U, 0, 1, 0, 0, -u[1], 0, v[1], -o[1] * U, 0, 0, 0, 1); }
export const readTime = ms => ms.reduce((s, m) => s + Math.max(3.4, String(Array.isArray(m) ? m.join(' ') : m).split(/\s+/).length * 0.36) + 0.15, 0);

const BRASS = 0xa9824a;
export default class extends Level {
  constructor(g) {
    super(g); this.speed = 6.5; this.eye = 1.65; this.chord = [38, 50, 57, 60, 65]; this.start = { pos: M(0.5, -4.5, 0, U), yaw: 0, pitch: -0.03 };
    this.sky = { top: 0x05061a, mid: 0x2b1f4f, bot: 0x05040d, fog: 0x15102e, density: 0.011, aurora: 0.5, ca: 0x6f4bd8, cb: 0x2d7fb8, stars: 1 };
    this.flip = 1; this.hand = 1; this.mir = []; this.tw = []; this.rings = []; this.z = [0, 0]; this.busy = false; this.bob = 0;
    const gr = this.gr = this.add(grid({ size: 180, unit: U, fade: 46, alpha: 0.95, colorA: 0x4b4480, colorB: 0x4b4480, floor: 0x0b0a1c, floorA: 1 })); this.every(() => gr.u.eye.value.copy(this.p.pos)); this.hall();
    const lamp = this.lamp = this.add(new THREE.Group()); lamp.add(new THREE.Mesh(merge(lanternGeo()), solid({ fog: false }))); const l = glow(COL.gold, 0.9, 0.45); lamp.add(l); lamp.scale.setScalar(0.62);
    this.prints = [0, 1].map(i => { const s = new THREE.Shape(); s.ellipse(0, 0, 0.1, 0.2, 0, 7); const m = this.add(new THREE.InstancedMesh(new THREE.ShapeGeometry(s, 6).rotateX(-Math.PI / 2).translate(0, 0.03, 0), glowMat(i ? 0x7fdcff : COL.gold, 0.4, { side: 2 }), 60)); m.count = 0; m.frustumCulled = false; m.at = 0; return m; });
    this.steer();
  }
  add(...o) { for (const x of o) x.traverse?.(c => { if (c.material) c.material.side = THREE.DoubleSide; }); return super.add(...o); } // seen through a mirror, front and back trade
  hall() { // a ring of tall arches with colored glass, open to the night
    const parts = [], R = 46, N = 20, box = (w, h, d, x, y, z, a) => bake(at(new THREE.BoxGeometry(w, h, d).translate(0, y, 0).rotateY(a), x, 0, z), 0x4a4172, { lo: 0.42 }), hues = [0x8e5bd6, 0x3f8fd0, 0xd0763f, 0x3fae8a];
    for (let i = 0; i < N; i++) {
      const a = 2 * Math.PI * (i + 0.5) / N, x = Math.sin(a) * R, z = Math.cos(a) * R; parts.push(box(1.5, 17, 1.5, x, 8.5, z, a), box(2.3, 1, 2.3, x, 0.5, z, a), box(2.1, 0.8, 2.1, x, 17, z, a));
      const b = 2 * Math.PI * i / N, X = Math.sin(b) * R, Z = Math.cos(b) * R; parts.push(box(15, 1.1, 1.2, X, 20.4, Z, b)); for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(5.4, 0.8, 0.9).rotateZ(s * -0.62).translate(s * 4.9, 18.6, 0).rotateY(b).translate(X, 0, Z); parts.push(bake(g, 0x4a4172, { lo: 0.42 })); }
      const w = this.add(new THREE.Mesh(new THREE.PlaneGeometry(11.6, 15).translate(0, 8.4, 0).rotateY(b + Math.PI).translate(X, 0, Z), glowMat(hues[i % 4], 0.13))); w.userData.k = i;
    }
    this.add(new THREE.Mesh(merge(parts), solid()));
    for (const [y, yaw] of [[19.5, 0], [-19.5, Math.PI]]) { const s = this.add(sign('THE MIRROR COUNTRY', { size: 1.7, maxW: 40, color: '#ffd98a', bg: 'rgba(20,14,44,.7)', edge: '#a9824a' })); s.position.copy(M(0, y, 7.2 / U, U)); s.rotation.y = yaw; (this.names ??= []).push(s); }
  }

  /* ---- you, your lantern, and your twins ---- */
  body() { const b = 0.05 * Math.sin(this.bob), m = new THREE.Matrix4().makeTranslation(this.p.pos.x, Math.abs(b), this.p.pos.z); return m.multiply(new THREE.Matrix4().makeRotationY(this.p.yaw)).multiply(new THREE.Matrix4().makeRotationZ(b)).multiply(new THREE.Matrix4().makeScale(this.hand, 1, 1)); }
  steer() { // while you are the mirrored one, left and right are traded for your hands too, so the controls still feel right
    const E = this.e, L = this, P = Object.getPrototypeOf(E); E.lookBy = function (dy, dp) { if (E.level !== L) { delete E.lookBy; } P.lookBy.call(E, E.level === L ? dy * L.hand : dy, dp); };
    E.wish = function () { if (E.level !== L) { delete E.wish; return P.wish.call(E); } if (L.hand > 0) return P.wish.call(E); const k = E.keys, a = k.has('KeyA'), d = k.has('KeyD'), sx = E.stick.x; const put = (c, on) => (on ? k.add(c) : k.delete(c)); put('KeyA', d); put('KeyD', a); E.stick.x = -sx; const w = P.wish.call(E); put('KeyA', a); put('KeyD', d); E.stick.x = sx; return w; };
  }
  camera(c) { // a mirrored eye: the picture is squeezed flat and comes out the other way around
    c.updateProjectionMatrix(); const s = this.flip; if (s !== 1) { c.projectionMatrix.elements[0] *= Math.sign(s || 1) * Math.max(Math.abs(s), 0.03); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }
    this.e.sky.dome.material.side = THREE.DoubleSide; const h = this.hand, wide = Math.min(1, c.aspect / 1.5), off = V3(-0.78 * wide * h, -0.24 + 0.012 * Math.sin(this.bob), -1).applyEuler(c.rotation); this.lamp.position.copy(c.position).add(off); this.lamp.rotation.y = this.p.yaw; this.lamp.visible = Math.abs(s) > 0.5 && !this.noLamp;
  }
  update(dt, t) {
    const v = this.p.vel.length(); this.bob += (this.e.frozen ? 0 : v) * dt * 1.5; this.z = Q.read(this.p.pos, U); super.update(dt, t); const B = this.body(); this.now = t;
    for (const w of this.tw) { w.T = w.f(); w.fig.matrix.copy(floorMatrix(w.T, U)).multiply(B); w.fig.matrixWorldNeedsUpdate = true; w.z = Q.act(w.T, this.z); w.fig.visible = !w.hide && Q.abs(Q.sub(w.z, this.z)) * U > 0.55; }
    for (const m of this.mir) m.mat.uniforms.t.value = t;
    if (!this.lastPrint || this.lastPrint.distanceTo(this.p.pos) > 0.75) { if (this.lastPrint && this.tw.length && !this.tier && !this.kal) this.foot(); this.lastPrint = this.p.pos.clone(); }
  }
  foot() { this.fs = -(this.fs ?? 1); const m = new THREE.Matrix4().makeTranslation(this.p.pos.x, 0, this.p.pos.z).multiply(new THREE.Matrix4().makeRotationY(this.p.yaw)).multiply(new THREE.Matrix4().makeTranslation(0.17 * this.fs, 0, 0)); this.prints.forEach((p, i) => { if (i && !this.tw[0]) return; p.setMatrixAt(p.at % 60, i ? floorMatrix(this.tw[0].T, U).multiply(m) : m); p.at++; p.count = Math.min(60, p.at); p.instanceMatrix.needsUpdate = true; }); }
  noPrints() { for (const p of this.prints) p.at = p.count = 0; }
  twin(f, odd) { const w = { f, fig: this.add(new Figure(odd)), odd, T: Q.ID, z: [0, 0] }; this.tw.push(w); return w; }
  clear() { for (const w of this.tw) w.fig.removeFromParent(); for (const m of this.mir) m.g.removeFromParent(); for (const r of this.rings) r.g.removeFromParent(); this.tw = []; this.mir = []; this.rings = []; this.noPrints(); }

  /* ---- things in the hall ---- */
  mirror(p, th, color, name = '') { // the line through p in direction th (degrees)
    const g = this.add(new THREE.Group()), len = 40, H = 6.2, mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, t: { value: 0 }, a: { value: 1 } }, vertexShader: 'varying vec3 q, w; void main(){ q = position; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `uniform vec3 c; uniform float t, a; varying vec3 q, w; void main(){ float y = q.y / 6.2, e = exp(-distance(w, cameraPosition) * .035), s = pow(.5 + .5 * sin(q.x * .55 + q.y * .8 + t * .15), 26.) + .6 * pow(.5 + .5 * sin(q.x * .83 + q.y * 1.2 - t * .1 + 2.), 40.), k = .075 + .15 * pow(1. - y, 3.) + .05 * pow(y, 8.) + .1 * s; gl_FragColor = vec4(mix(c, vec3(.75, .85, 1.), .45), k * a * (.35 + .65 * e)); }` });
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(len, H, 1, 1).translate(0, H / 2, 0), mat)); const fr = [bake(at(new THREE.BoxGeometry(len, 0.12, 0.16), 0, H, 0), BRASS, { lo: 0.6 })]; for (let i = 0; i <= 4; i++) fr.push(bake(at(new THREE.CylinderGeometry(0.07, 0.1, H, 6), (i - 2) * len / 4 + (i === 2 ? 0.001 : 0), H / 2, 0), BRASS, { lo: 0.6 })); fr.splice(3, 1); g.add(new THREE.Mesh(merge(fr), solid()));
    const line = tube(V3(-80, 0.05, 0), V3(80, 0.05, 0), color, 0.045); g.add(line); if (name) for (const s of [-1, 1]) { const q = sign(name, { size: 0.5, billboard: true, color: css(color) }); q.position.set(s * 9, H + 0.7, 0); g.add(q); }
    const m = { g, mat, color, line, set: (p, th) => { m.p = p; m.th = th; m.K = Q.line(p, Q.cis(th * DEG)); m.R = Q.mirrorIn(m.K); g.position.copy(M(p[0], p[1], 0, U)); g.rotation.y = th * DEG; return m; } }; this.mir.push(m); g.traverse(c => { if (c.material) c.material.side = THREE.DoubleSide; }); return m.set(p, th);
  }
  raise(m, up = true, s = 1.6) { return this.e.tween(s, x => { m.g.position.y = up ? 9 * (1 - x) : 9 * x; m.g.visible = true; }); }
  ring(z, color = COL.gold, r = 0.42) { const g = this.add(new THREE.Group()); g.position.copy(Q.spot(z, this.U ?? U)); const a = new THREE.Mesh(new THREE.RingGeometry(r * (this.U ?? U) - 0.14, r * (this.U ?? U), 40).rotateX(-Math.PI / 2).translate(0, 0.06, 0), glowMat(color, 0.95, { side: 2 })), b = new THREE.Mesh(new THREE.CylinderGeometry(r * (this.U ?? U), r * (this.U ?? U), 5, 28, 1, true).translate(0, 2.5, 0), glowMat(color, 0.09, { side: 2 })), l = glow(color, 2.6, 0.25); l.position.y = 0.4; g.add(a, b, l); const o = { g, z, r, on: false, light: () => { o.on = true; b.material.opacity = 0.22; l.material.opacity = 0.9; }, dim: () => { o.on = false; b.material.opacity = 0.09; l.material.opacity = 0.25; } }; this.rings.push(o); return o; }
  boat(z, yaw = 0) { // you stand in it. A red pennant on its left side shows which way round it is
    const g = this.add(new THREE.Group()), sh = new THREE.Shape(); sh.moveTo(0, 2); sh.quadraticCurveTo(0.95, 0.7, 0.8, -1.2); sh.lineTo(-0.8, -1.2); sh.quadraticCurveTo(-0.95, 0.7, 0, 2); const hull = new THREE.ExtrudeGeometry(sh, { depth: 0.34, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2), seat = new THREE.BoxGeometry(1.5, 0.08, 0.3).translate(0, 0.42, 0.7); // the bow points along -z
    const mesh = new THREE.Mesh(merge([bake(hull, 0xb98a52, { lo: 0.55 }), bake(seat, 0x7d5a34, { lo: 0.6 }), bake(at(new THREE.CylinderGeometry(0.04, 0.05, 2.1, 6), -0.72, 1.2, 0.9), 0x7d5a34, { lo: 0.6 }), bake(new THREE.ConeGeometry(0.22, 0.9, 3).rotateX(Math.PI / 2).translate(-0.72, 2.05, 1.35), 0xff5d5d, { lo: 0.8 })]), solid({ fog: false })); g.add(mesh); const l = glow(COL.gold, 1.8, 0.45); l.position.y = 0.5; g.add(l); g.matrixAutoUpdate = false;
    const o = { g, set: (p, yaw, h) => { o.p = p.clone(); o.yaw = yaw; o.h = h; g.matrix.makeTranslation(p.x, 0, p.z).multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(new THREE.Matrix4().makeScale(h, 1, 1)); g.matrixWorldNeedsUpdate = true; } }; o.set(Q.spot(z, this.U ?? U), yaw, 1); return o;
  }
  dock(z) { const r = this.ring(z, COL.w, 0.75), s = sign('dock', { size: 0.36, billboard: true, color: css(COL.w) }); s.position.y = 3.6; r.g.add(s); return r; }
  wheel(z, { text, label, labelQ, turn, when = () => true }) { // a ship's wheel on a post
    const g = this.add(new THREE.Group()); g.position.copy(Q.spot(z, this.U ?? U)); g.add(new THREE.Mesh(merge([bake(at(new THREE.CylinderGeometry(0.16, 0.26, 1, 8), 0, 0.5, 0), BRASS, { lo: 0.55 })]), solid())); const w = new THREE.Group(); w.position.set(0, 1.15, 0.12); const sp = [bake(new THREE.TorusGeometry(0.34, 0.045, 6, 20), 0xc98d4b, { lo: 0.6 })]; for (let i = 0; i < 3; i++) sp.push(bake(new THREE.BoxGeometry(0.95, 0.05, 0.05).rotateZ(i * Math.PI / 3), 0xc98d4b, { lo: 0.6 })); w.add(new THREE.Mesh(merge(sp), solid())); g.add(w);
    const o = { g, z, show: () => { if (o.s) { g.remove(o.s); o.s.material.map.dispose(); o.s.material.dispose(); } o.s = sign(text(), { size: 0.2, billboard: true, maxW: 5 }); o.s.position.y = 1.86; g.add(o.s); } }; o.show();
    const go = d => { if (this.busy) return; if (turn(d) === false) { this.s.no(); return; } this.s.note(62 + d * 2, { len: 0.3, vol: 0.12 }); const a = w.rotation.z; this.e.tween(0.25, x => { w.rotation.z = a - d * 0.5 * x; }); o.show(); };
    o.it = this.item({ pos: g.position.clone().setY(1.2), r: this.tier ? 5.6 : 3.6, when: () => !this.busy && when(), label, labelQ, act: () => go(1), actQ: () => go(-1) }); return o;
  }

  /* ---- being carried ---- */
  turnTo(yaw, pitch = 0, s = 0.6) { const y0 = this.p.yaw, d = wrap(yaw - y0), p0 = this.p.pitch; return this.e.tween(s, x => { this.p.yaw = y0 + d * x; this.p.pitch = p0 + (pitch - p0) * x; }); }
  yawTo(z) { const d = Q.sub(z, this.z); return Math.atan2(-d[0], d[1]); }
  async through(m, boat) { // look along the glass, then go through it: exactly at the glass the picture is flat, and beyond it you are the other-handed one
    const a = m.th * DEG - Math.PI / 2, y = Math.abs(wrap(a - this.p.yaw)) < Math.PI / 2 ? a : a + Math.PI; const f = boat && this.every(() => { boat.set(this.p.pos, this.p.yaw, boat.h); }); await this.turnTo(y, boat ? -0.3 : 0, 0.55); if (f) { boat.set(this.p.pos, this.p.yaw, boat.h); this.un(f); } const p0 = this.p.pos.clone(), p1 = Q.spot(Q.act(m.R, Q.read(p0, U)), U), h0 = this.hand; this.s.rush(1.5, { from: 300, to: 1500, vol: 0.2 }); let half = false; const by = boat && boat.yaw, by1 = boat && 2 * a - by; // a reflection sends heading b to 2a - b
    await this.e.tween(1.7, x => { this.p.pos.lerpVectors(p0, p1, x); const s = 1 - 2 * x; this.flip = this.e.gentle ? (x < 0.5 ? h0 : -h0) : h0 * s; if (x >= 0.5 && !half) { half = true; this.hand = -h0; this.s.note(h0 > 0 ? 74 : 79, { len: 1.6 }); } if (boat) boat.set(this.p.pos, half ? by1 : by, half ? -boat.h0 : boat.h0); });
    this.flip = this.hand; if (boat) boat.h0 = -boat.h0;
  }
  async ride(ms, boat) { this.busy = true; this.e.frozen = true; if (boat) { boat.h0 = boat.h; const p = this.p.pos.clone(); await this.e.tween(0.5, x => this.p.pos.lerpVectors(p, boat.p, x)); } for (const m of ms) await this.through(m, boat); this.z = Q.read(this.p.pos, U); }
  free() { this.busy = false; this.e.frozen = false; }
  speak(...ls) { this.tell(...ls); return this.e.wait(readTime(ls)); }

  /* ---- the story ---- */
  begin() {
    this.map(); if (this.tier) { this.eye = this.p.eye = 4.2; this.noLamp = true; this.practice({ gen, load: p => this.load(p) }); return; }
    this.glass();
  }
  map() {
    minimap(this, this.tier ? 8.2 : 7.5, (c, m) => {
      m.poly([[-20, 0], [20, 0]], { stroke: 'rgba(150,150,200,.3)', w: 1, open: true }); m.poly([[0, -20], [0, 20]], { stroke: 'rgba(150,150,200,.3)', w: 1, open: true }); const dotAt = (z, col, r = 7, ring) => { c.beginPath(); c.arc(m.X(z[0]), m.Y(z[1]), r, 0, 7); if (ring) { c.strokeStyle = col; c.lineWidth = 3; c.stroke(); } else { c.fillStyle = col; c.fill(); } };
      if (this.kal) for (const T of this.kal) m.poly(this.tri.to.map(z => Q.act(T, z)), { fill: 'rgba(190,130,255,.35)', stroke: '#ffd98a', w: 1 });
      for (const q of [...this.mir, ...(this.held ? [this.held] : [])]) if (q.g.visible) { const d = Q.cis(q.th * DEG); m.poly([Q.add(q.p, Q.sc(-30, d)), Q.add(q.p, Q.sc(30, d))], { stroke: css(q.color), w: 4, open: true }); }
      for (const r of this.rings) dotAt(r.z, r.on ? '#3ddc97' : '#ffc857', 9, true); if (this.bt) dotAt(Q.read(this.bt.p, U), '#d9a566', 9);
      const T = this.tri; if (T && !this.kal) { m.poly(T.to, { stroke: '#fff', w: 2, dash: [6, 5] }); m.poly(T.at, { fill: 'rgba(190,130,255,.5)' }); T.at.forEach((z, i) => dotAt(z, ['#ff8a3d', '#39c6dc', '#3ddc97'][i], 6)); T.to.forEach((z, i) => dotAt(z, ['#ff8a3d', '#39c6dc', '#3ddc97'][i], 9, true)); } if (this.pt) { dotAt(this.pt.z, '#ffc857', 7); }
      for (const w of this.tw) if (!w.hide) dotAt(w.z, w.odd ? '#7fdcff' : '#ffb25e', 6); m.me(...this.z);
    });
  }
  // 1. One mirror, one twin.
  glass() {
    this.clear(); this.stage = 'glass'; const m = this.m1 = this.mirror([0, 0], 0, COL.u); this.tw1 = this.twin(() => m.R, true); this.wall = true; [[3, 3], [-4, 1.5], [0, 0.6]].forEach(z => this.ring(z)); let met = 0;
    this.tell('A hall at midnight, and one tall mirror. Somebody in there has been waiting for you.', 'Take a few steps. Turn around. Watch what they do.'); this.goal('Three rings on the far side of the glass. Only your twin can stand in them.', ['You can’t go in there, but your twin goes wherever you send them. Walk, and watch.', 'Your twin is straight across the glass from you, just as far away on their side.', 'The rings are at 3 + 3i, −4 + 1.5i and 0.6i. Stand at 3 − 3i, −4 − 1.5i and −0.6i.']);
    const f = this.every(() => {
      const w = this.tw1.z, d = Math.abs(this.z[1]); this.ui.read(`<span class="g">you</span>: z ≈ ${near1(this.z)}<br><span class="v">your twin</span>: ${near1(w)}<br>to the glass: you ${n1(d)}, twin ${n1(d)}<div class="sub">You hold your lantern in your left hand. Your twin holds it in the right.</div>`);
      for (const r of this.rings) if (!r.on && Q.abs(Q.sub(r.z, w)) < r.r) { r.light(); met++; this.s.note(67 + 4 * met); if (met === 1) this.say('Lit. You stood in no ring at all, and your twin stood in theirs.'); if (met === 2 && this.rings.some(q => !q.on)) this.say('Did you see them turn? When you turn left, they turn right.'); if (met === 3) { this.un(f); this.met(); } }
    });
  }
  async met() { this.busy = true; this.s.win(); this.learn('reflection'); this.goal('Three lit.'); await this.speak('Straight across, the same distance on the other side, left and right traded.', 'This mirror lies along the real axis. So your twin stands at z̄.'); this.busy = false; this.trade(); }
  // 2. Go through the glass.
  trade() {
    this.stage = 'trade'; this.goal('The glass is only light. Trade places with your twin.', ['Press E, from anywhere.', 'Then read the big sign.', 'Press E to go through, and E again to come back.']); let n = 0; this.ui.read(`<span class="g">you</span>: on your own side<br><div class="sub">times through the mirror: 0</div>`);
    const it = this.item({ pos: V3(), always: true, once: true, when: () => !this.busy, label: () => (n % 2 ? 'Come back through' : 'Trade places with your twin'), act: async () => {
      await this.ride([this.m1]); n++; const odd = n % 2 === 1; this.wall = false; this.side = odd ? 1 : -1; this.ui.read(`<span class="${odd ? 'v' : 'g'}">you</span>: ${odd ? 'reflected' : 'yourself again'}<br><div class="sub">times through the mirror: ${n}</div>`); await this.turnTo(this.z[1] > 0 ? 0 : Math.PI, 0.16, 1.1); this.free();
      if (n === 1) { this.tell('Now you are the one in the mirror. Try to read the sign.', 'You would swear that nothing happened to you, and that the whole hall was turned over instead.', 'One mirror did that. Come back when you’ve had enough.'); this.goal('Read the sign, then come back through.', ['Look up. Is that how you spell it?', 'The same mirror undoes what it did.', 'Press E.']); }
      if (n === 2) { this.drop(it); this.busy = true; await this.speak('There. The same mirror twice puts everything back.', 'But what if the second mirror is a different one?'); this.busy = false; this.cross(); }
    } });
  }
  // 3. Two mirrors that cross.
  async cross() {
    this.stage = 'cross'; this.wall = false; this.m2 = this.mirror([0, 0], 45, COL.v, 'second mirror'); const s = sign('first mirror', { size: 0.5, billboard: true, color: css(COL.u) }); s.position.set(-9, 6.9, 0); this.m1.g.add(s); for (const r of this.rings) r.g.removeFromParent(); this.rings = []; this.noPrints();
    this.raise(this.m2); this.s.thud(0.4); this.tw2 = this.twin(() => Q.follow(this.m1.R, this.m2.R), false); const w = this.ring([-2, 4]); this.stage = 'pair';
    this.tell('A second mirror. It makes a twin of your twin.', 'Look at the lantern of the new one. Left hand, like you.'); this.goal('Bring your twin’s twin, the one in red, to the ring.', ['Walk in a circle around the crossing point and watch the red one.', 'The red one is always a quarter turn ahead of you, counterclockwise.', 'The ring is at −2 + 4i. A quarter turn back from there is 4 + 2i. Stand there.']);
    const ang = z => ((Q.arg(z) / DEG) + 360) % 360, f = this.every(() => {
      const a = ang(this.z), b = ang(this.tw2.z), d = Math.round((b - a + 360) % 360); this.ui.read(`between the mirrors: <b>${this.m2.th - this.m1.th}°</b><br><span class="g">you</span>: ${Math.round(a) % 360}° around<br><span class="v">twin</span>: ${Math.round(ang(this.tw1.z)) % 360}° around<br><span class="u">twin’s twin</span>: ${Math.round(b) % 360}° around<div class="sub">From you to the twin’s twin: ${d}°</div>`);
      if (this.stage === 'pair' && !w.on && Q.abs(Q.sub(w.z, this.tw2.z)) < w.r) { w.light(); this.together(); } if (this.stage === 'boat' || this.stage === 'slide') this.un(f);
    });
  }
  async together() {
    this.s.win(); this.stage = 'told'; this.goal('Lit.'); await this.speak('Turned over once, then turned over again, so right side up. That one isn’t your mirror image. That is you, turned.', 'You are a quarter turn apart. Now stand still and turn both mirrors.'); this.stage = 'both'; let n = 0;
    this.goal('Turn both mirrors together at the wheel. Who moves?', ['The wheel is at 2 − 3i. Look at it, and press E or Q.', 'Watch the blue twin, then the red one, while you stand still.', 'Stand at the wheel and press E four times.']);
    this.wh = this.wheel([2, -3], { text: () => 'both mirrors', label: 'Turn both mirrors left', labelQ: 'Turn both mirrors right', when: () => this.stage === 'both', turn: d => { this.spin(d); if (++n === 1) this.say('The blue twin jumps. The red one doesn’t move at all.'); if (n === 4) this.e.wait(1).then(() => this.apart()); } });
  }
  spin(d) { const a = this.m1.th, b = this.m2.th; this.aim = [(this.aim?.[0] ?? a) + 15 * d, (this.aim?.[1] ?? b) + 15 * d]; const t = this.aim.slice(); this.e.tween(0.4, x => { this.m1.set([0, 0], a + (t[0] - a) * x); this.m2.set([0, 0], b + (t[1] - b) * x); }); }
  async apart() {
    if (this.stage !== 'both') return; this.stage = 'told'; this.busy = true; await this.speak('Both mirrors swung around, and the twin’s twin stayed put. With the crossing point fixed, only the angle between the mirrors matters.', 'So let’s use that. Climb into a boat.'); const a = this.m1.th, b = this.m2.th; await this.e.tween(1.2, x => { this.m1.set([0, 0], a * (1 - x)); this.m2.set([0, 0], b + (45 - b) * x); }); this.busy = false;
    this.wh.g.removeFromParent(); this.drop(this.wh.it); for (const r of this.rings) r.g.removeFromParent(); this.rings = []; this.stage = 'boat'; this.tw.forEach(w => { w.hide = true; }); this.noPrints();
    this.sail({ z: polar([0, 0], 4, -30), dock: [0, 4], wheelAt: [1.6, -4.2], yaw: 0, info: () => `boat: 330° around<br>dock: 90° around<br>between the mirrors: <b>${this.m2.th}°</b>`,
      wheel: { text: () => `between the mirrors: *${this.m2.th}°*`, label: 'Open the angle by 15°', labelQ: 'Close the angle by 15°', turn: d => { const t = this.m2.th + 15 * d; if (t < 15 || t > 165) return false; this.m2.set([0, 0], t); } },
      goal: ['Set the angle between the mirrors so the boat lands at the dock. Then board it.', ['The boat goes through the first mirror, then the second. How far around does it have to go?', 'From 330° to 90° is a turn of 120°. When the mirrors were 45° apart, your twin’s twin was 90° ahead.', 'Set the angle to 60°, then board the boat.']], open: ['The boat goes through the orange mirror first, then the blue one, and you go with it.', 'It lands where your twin’s twin would stand. Set the angle first.'], miss: () => `From the first mirror to the second was ${this.m2.th}° counterclockwise, so you turned ${2 * this.m2.th}° counterclockwise. The dock is 120° counterclockwise from where you started.`,
      win: async () => { this.learn('rotation'); await this.speak('Mirrors 60° apart, and you turned 120° about the crossing point.', 'Backwards after one mirror, right again after two. Now uncross them.'); this.slide(); } });
  }
  // A boat, two mirrors, a dock. Used by the story and by the practice.
  sail(o) {
    this.bt = this.boat(o.z, o.yaw ?? 0); const d = this.dockR = this.dock(o.dock); let out = false; if (o.open) this.tell(...o.open); this.goal(...o.goal); const read = () => { if (!this.busy) this.ui.read(o.info()); }; read(); const f = this.every(read);
    const wh = this.wh = this.wheel(o.wheelAt, { ...o.wheel, when: () => !out }); const ms = () => [this.m1, this.m2];
    const it = this.item({ pos: () => (out ? this.p.pos.clone().setY(1.2) : this.bt.p.clone().setY(1)), get always() { return out; }, r: this.tier ? 5.4 : 3.4, when: () => !this.busy, label: () => (out ? 'Go back the way you came' : 'Board the boat'), act: async () => {
      if (out) { await this.ride(ms().reverse(), this.bt); out = false; await this.turnTo(this.yawTo(o.wheelAt), -0.05); this.free(); this.goal(...o.goal); return; }
      this.ui.read(o.info()); await this.ride(ms(), this.bt); const there = Q.abs(Q.sub(this.z, d.z)) < 0.05; if (there) { d.light(); this.s.win(); this.drop(it); this.drop(wh.it); this.un(f); await this.turnTo(this.yawTo([0, 0]), -0.05, 0.8); this.free(); o.win(); } else { out = true; this.s.no(); if (this.tier) this.slip(); await this.turnTo(this.yawTo(d.z), 0, 0.8); this.free(); this.say(o.miss()); this.goal('Not the dock. Go back the way you came: second mirror first, then the first one.', ['Press E.']); }
    } });
    this.endSail = () => { this.bt.g.removeFromParent(); this.bt = null; d.g.removeFromParent(); wh.g.removeFromParent(); this.rings = []; };
  }
  // 4. Two mirrors that don't.
  async slide() {
    this.busy = true; this.goal('The mirrors are moving.'); const b = this.m2.th; this.endSail(); this.stage = 'slide'; await this.e.tween(2, x => { this.m1.set([-2 * x, 0], 90 * x); this.m2.set([0, 0], b + (90 - b) * x); }); this.gap = 2; this.busy = false; this.tw.forEach(w => { w.hide = false; }); this.noPrints(); const w = this.p.pos.clone(), to = Q.spot([-4, -3.5], U); this.e.frozen = true; const y0 = this.p.yaw, dy = wrap(-0.5 - y0); await this.e.tween(1.2, x => { this.p.pos.lerpVectors(w, to, x); this.p.yaw = y0 + dy * x; }); this.e.frozen = false;
    this.sail({ z: [-4, -1], dock: [3, -1], wheelAt: [-3, -4.6], yaw: 0, info: () => `boat: −4 − i<br>dock: 3 − i<br>gap between the mirrors: <b>${n2(this.gap)}</b><div class="sub">From you to your twin’s twin: ${n2(2 * this.gap)} to the right</div>`,
      wheel: { text: () => `gap: *${n2(this.gap)}*`, label: 'Widen the gap by 0.5', labelQ: 'Narrow the gap by 0.5', turn: d => { const t = this.gap + d / 2; if (t < 0.5 || t > 5) return false; this.gap = t; this.m2.set([-2 + t, 0], 90); } },
      goal: ['Now they are parallel. Set the gap so the boat lands at the dock.', ['Walk and turn, and watch the red one, your twin’s twin. They always face the same way you do.', 'The dock is 7 to the right of the boat. With a gap of 2, your twin’s twin is 4 to the right of you.', 'Set the gap to 3.5, then board the boat.']], open: ['Parallel mirrors. They never cross, so there is nothing to turn around.', 'Your twin’s twin just walks beside you, always the same way off.'], miss: () => `A gap of ${n2(this.gap)} slid you ${n2(2 * this.gap)} to the right. The dock is 7 to the right of where you started.`,
      win: async () => { this.learn('translation'); await this.speak('A gap of 3.5, and you slid 7. A turn is twice the angle, and a slide is twice the gap.', 'So turns and slides were made of mirrors all along.', 'Is every motion that keeps distances made of mirrors? There is a window in pieces over here.'); this.scatter(); } });
  }
  // 5. Three mirrors put anything back.
  scatter() {
    this.endSail(); this.clear(); this.stage = 'tri'; this.panes([[-6, -1], [-6, 3], [-4, 3]], [[0, 0], [4, 0], [4, 2]], true); this.p.pos.copy(Q.spot([-0.5, -5], U)); this.turnTo(0.25, -0.12, 0.8); this.carry();
    this.tell('A pane of colored glass fell out of its frame. A, B and C belong at the white corners.', 'You are carrying a mirror now. It stands one step in front of you, and it moves when you move.'); this.triGoal();
  }
  panes(from, to, ghost) { // the triangle of colored glass, its place, and (perhaps) its live image in the mirror you carry
    const T = this.tri = { from, to, at: from.map(z => z.slice()), M: new THREE.Matrix4(), used: 0, ghost }; T.geo = paneGeo(from); T.g = this.add(new THREE.Group()); T.g.matrixAutoUpdate = false; T.g.add(new THREE.Mesh(T.geo, paneMat(0.92))); T.g.add(this.edge(from, 0xffe6b0, 0.05)); this.add(T.frame = this.edge(to, 0xffffff, 0.035)); T.gh = this.add(new THREE.Group()); T.gh.matrixAutoUpdate = false; T.gh.add(new THREE.Mesh(T.geo, paneMat(0.3))); T.gh.visible = false; T.g.traverse(c => { if (c.material) c.material.side = 2; });
    const cs = [COL.u, COL.v, COL.w]; T.tag = from.map((_, i) => { const s = this.add(sign('ABC'[i], { size: 0.62, billboard: true, color: css(cs[i]) })); return s; }); T.home = to.map((z, i) => { const s = this.add(sign('ABC'[i] + '′', { size: 0.5, billboard: true, color: css(cs[i]), bg: 'rgba(10,13,28,.45)' })), p = this.add(new THREE.Mesh(new THREE.RingGeometry(0.34, 0.5, 28).rotateX(-Math.PI / 2), glowMat(cs[i], 0.9))); p.position.copy(Q.spot(z, U, 0.07)); (T.spots ??= []).push(p); s.position.copy(Q.spot(z, U, 0.75)); return s; });
    this.every(() => T.at.forEach((z, i) => { const v = Q.spot(T.from[i], U).applyMatrix4(T.M).applyMatrix4(T.fold ?? new THREE.Matrix4()); T.tag[i].position.copy(v).add(V3(0, 1.45, 0)); T.home[i].visible = !eq(T.at[i], T.to[i], 0.01); if (!this.kal) for (const s of [T.tag[i], T.home[i]]) s.material.opacity = clamp((s.position.distanceTo(this.e.camera.position) - 1.6) / 1.2, 0, 1); }));
  }
  edge(P, color, r) { const g = new THREE.Group(); P.forEach((z, i) => g.add(tube(Q.spot(z, U, 0.09), Q.spot(P[(i + 1) % 3], U, 0.09), color, r))); return g; }
  triGoal() {
    const T = this.tri, i = T.at.findIndex((z, j) => !eq(z, T.to[j], 0.01)); if (i < 0) return; const c = 'ABC'[i], mid = Q.sc(0.5, Q.add(T.at[i], T.to[i])), left = T.at.map((z, j) => (eq(z, T.to[j], 0.01) ? null : 'ABC'[j])).filter(Boolean);
    this.goal(this.tier ? 'Put the pane back in its frame. Each mirror has to send one more corner home.' : left.length === 3 ? 'Place the mirror so that one corner lands on its own white corner.' : `${left.length === 2 ? 'One corner is home. Now send another one home' : 'Two are home. One more mirror, for the last corner'}, without moving ${left.length === 2 ? 'it' : 'them'}.`, [`The mirror has to be equally far from ${c} and from ${c}′, so it crosses the middle of the segment between them.`, `The mirror is square to that segment. Stand between ${c} and ${c}′, and face ${c}′.`, `Halfway from ${c} to ${c}′ is about ${near1(mid)}. Stand one step short of it, on the side of ${c}, face ${c}′, and press E.`]);
  }
  carry(ok) { // hold a mirror one step ahead; place it; snap to the exact line if it is close
    const m = this.held = this.mirror([0, 0], 0, COL.gold); this.mir.pop(); this.heldOn = true; const T = this.tri;
    this.every(() => { if (!this.held || this.busy) return; const f = [-Math.sin(this.p.yaw), Math.cos(this.p.yaw)], p = Q.add(this.z, Q.sc(0.7, f)); m.set(p, this.p.yaw / DEG); m.g.visible = this.heldOn; m.mat.uniforms.t.value = this.now ?? 0; if (T?.ghost) { T.gh.visible = this.heldOn; T.gh.matrix.copy(floorMatrix(m.R, U)).multiply(T.M); T.gh.matrixWorldNeedsUpdate = true; } this.triRead?.(); });
    if (T) this.triRead = () => this.ui.read(`mirrors used: <b>${T.used}</b><br>${T.at.map((z, i) => `<span class="${'uvw'[i]}">${'ABC'[i]}</span> ${near1(z)} → ${Q.cx(T.to[i])}${eq(z, T.to[i], 0.01) ? ' <span class="good">home</span>' : ''}`).join('<br>')}`);
    this.item({ pos: V3(), always: true, once: true, when: () => this.heldOn && !this.busy, label: 'Stand the mirror here', act: () => (ok ?? (() => this.standTri())).call(this) });
  }
  close(pairs) { // the exact mirror for one of these pairs, if the one you hold is nearly that
    const m = this.held, d = Q.cis(m.th * DEG); for (const [P, R] of pairs) { const mid = Q.sc(0.5, Q.add(P, R)), n = Q.sub(R, P), u = Q.sc(1 / Q.abs(n), n), dist = Math.abs(u[0] * (m.p[0] - mid[0]) + u[1] * (m.p[1] - mid[1])), tilt = Math.asin(clamp(Math.abs(d[0] * u[0] + d[1] * u[1]), 0, 1)) / DEG; if (dist < 0.4 && tilt < 9) return { p: mid, th: Q.arg(Q.mul(u, [0, 1])) / DEG }; } return null;
  }
  async fold(R, axisP, th) { // the pane turns over about the mirror, like a page
    const T = this.tri, p = Q.spot(axisP, U), ax = V3(Math.cos(th * DEG), 0, -Math.sin(th * DEG)), mid = Q.spot(Q.sc(1 / 3, T.at.reduce((a, z) => Q.add(a, z))), U).sub(p); if (ax.clone().cross(mid).y < 0) ax.negate(); // turn it upward, not through the floor
    this.s.rush(1.4, { from: 250, to: 1200, vol: 0.16 }); await this.e.tween(1.5, x => { T.fold = new THREE.Matrix4().makeTranslation(p.x, 0, p.z).multiply(new THREE.Matrix4().makeRotationAxis(ax, Math.PI * x)).multiply(new THREE.Matrix4().makeTranslation(-p.x, 0, -p.z)); T.g.matrix.copy(T.fold).multiply(T.M); T.g.matrixWorldNeedsUpdate = true; });
    T.fold = null; T.M = floorMatrix(R, U).multiply(T.M); T.at = T.at.map(z => Q.act(R, z)); T.g.matrix.copy(T.M); T.g.matrixWorldNeedsUpdate = true;
  }
  async standTri() {
    const T = this.tri, m = this.held, home = () => T.at.map((z, i) => eq(z, T.to[i], 0.01)), was = home(), hit = this.close(T.at.map((z, i) => [z, T.to[i]]).filter((_, i) => !was[i])); this.busy = true; if (hit) m.set(hit.p, hit.th); const K = { p: m.p, th: m.th }, stay = this.mirror(K.p, K.th, hit ? COL.gold : COL.red); m.g.visible = false; T.gh.visible = false; this.s.thud(0.35); await this.fold(m.R, K.p, K.th); const now = home(), new1 = now.findIndex((h, i) => h && !was[i]), lost = was.findIndex((h, i) => h && !now[i]);
    if (new1 < 0 || lost >= 0) { this.s.no(); if (this.tier) this.slip(); this.say(lost >= 0 ? `That moved ${'ABC'[lost]}, and it was already home.` : 'The pane turned over, but no corner landed on its own white corner. Look where the mirror stood, halfway or not.'); await this.e.wait(2.4); await this.fold(m.R, K.p, K.th); this.drop2(stay); this.busy = false; this.triGoal(); return; }
    T.used++; this.s.note(64 + 5 * T.used, { len: 1.6 }); this.e.wait(1.6).then(() => { stay.mat.uniforms.a.value = 0.35; });
    if (now.every(Boolean)) { this.heldOn = false; this.held = null; this.triRead?.(); this.s.win(); if (this.tier) { this.busy = false; const n = T.used; this.solved(`Home, with ${n} mirror${n > 1 ? 's' : ''}. ${n === 1 ? 'So it was a reflection.' : n === 2 ? 'Turned over twice, so it was a rotation or a translation.' : 'One for each corner. Three are always enough.'}`); return; } this.rose(); return; }
    this.busy = false; const c = 'ABC'[new1]; this.triGoal(); if (!this.tier) this.say(T.used === 1 ? `${c} is home. The next mirror has to leave it there, so ${c} has to stand on that mirror.` : 'Two home. They are equally far from the last corner and from its place, so the next mirror runs right through them.');
  }
  drop2(m) { m.g.removeFromParent(); this.mir = this.mir.filter(x => x !== m); }
  // 6. All of it at once.
  async rose() {
    this.stage = 'rose'; this.busy = false; this.triRead = null; this.learn('Euclidean isometry'); this.goal('Back in its frame.'); await this.speak('Three corners, three mirrors, and the whole pane is home.', 'It doesn’t matter how it fell. If no distance changes, at most three mirrors put it back.', 'Now watch what one pane and two mirrors can do.');
    for (const m of this.mir) m.g.removeFromParent(); this.mir = []; const a = this.mirror([0, 0], 0, COL.u), b = this.mirror([0, 0], 30, COL.v); this.raise(a); this.raise(b); this.s.thud(0.4); await this.e.wait(1.7); const T = this.tri; T.g.visible = T.frame.visible = false; for (const s of [...T.tag, ...T.home, ...T.spots]) s.material.opacity = 0;
    const G = this.kal = [Q.ID]; for (let i = 1; i < 12; i++) G.push(Q.follow(G[i - 1], i % 2 ? a.R : b.R)); // reflecting back and forth makes all twelve
    const geo = paneGeo(T.to), im = this.add(new THREE.InstancedMesh(geo, paneMat(0.95), 12)); im.frustumCulled = false; im.count = 1; G.forEach((g, i) => im.setMatrixAt(i, floorMatrix(g, U)));
    const nf = [0, 1].map(o => { const m = this.add(new THREE.InstancedMesh(figureGeo(...(o ? COOL : WARM)), solid({ fog: false }), 6)); m.frustumCulled = false; m.count = 0; return m; }), gl = G.slice(1).map((g, i) => { const l = this.add(glow(i % 2 ? COL.gold : 0x7fdcff, 1.6, 0)); return l; }); let shown = 1;
    this.every(() => { const B = this.body(), c = [0, 0]; G.forEach((g, i) => { if (!i) return; const X = floorMatrix(g, U).multiply(B); const close = Math.hypot(X.elements[12] - this.p.pos.x, X.elements[14] - this.p.pos.z) < 0.55; if (i < shown && !close && !this.gateObj) nf[i % 2].setMatrixAt(c[i % 2]++, X); gl[i - 1].position.copy(LAMP).applyMatrix4(X); gl[i - 1].material.opacity = i < shown && !close && !this.gateObj ? 0.7 : 0; }); nf.forEach((m, o) => { m.count = c[o]; m.instanceMatrix.needsUpdate = true; }); });
    this.e.tween(2, x => { this.p.eye = 1.65 + 5 * x; }); this.turnTo(this.yawTo([0, 0]), -0.42, 1.6); this.goal('Walk around in it. How many of you are there?', ['Count the lanterns, and don’t forget your own.', 'Half of them hold the lantern in the left hand, like you.', 'Twelve: six the right way around and six turned over.']);
    this.tell('First one mirror, then the other, then the first again, around and around.'); this.ui.read('panes: <b>1</b>'); for (let i = 2; i <= 12; i++) { await this.e.wait(0.42); shown = i; im.count = i; this.s.note([60, 63, 67, 70, 72, 75, 79, 82, 84, 87, 91][i - 2], { vol: 0.13 }); this.ui.read(`panes: <b>${i}</b>`); }
    this.ui.read('panes: <b>12</b>, and twelve of you<div class="sub">6 turned over, 6 right way around</div>'); this.every((dt, t) => { im.material.opacity = 0.86 + 0.1 * Math.sin(t * 1.4); }); await this.speak('One pane, two mirrors, and a rose window. Twelve panes, and twelve of you.', 'Six hold the lantern like you do. Six are turned over.', 'Every motion you will meet in this country is made this way. Go on, there is a gate past the rose.');
    await this.e.tween(1.5, x => { this.p.eye = 6.65 - 5 * x; a.g.position.y = b.g.position.y = 9 * x; }); this.drop2(a); this.drop2(b); this.gate();
  }
  gate() {
    this.stage = 'gate'; this.ui.map(false); for (const s of this.names) s.visible = false; this.gateObj = wordGate(this, { center: M(0, 11, 0, U), yaw: 0, ask: 'Two mirrors cross at an angle of 40°. Reflect in one, then in the other. All together, that is ...', options: [
      { say: 'a reflection in a third mirror', why: 'Two mirrors turn you over twice, so you come out right way around. One mirror can’t do that.' }, { say: 'a rotation by 40°', why: 'Mirrors 60° apart turned your boat 120°, not 60°.' }, { say: 'a rotation by 80°', ok: true, why: 'Yes. Twice the angle between them, about the point where they cross.' }], done: () => this.g.finish(5) });
    this.turnTo(this.yawTo([0, 11]), 0.05, 1.2);
  }
  ok(x, z) { if (Math.hypot(x, z) > 37) return false; if (this.wall && z < 0.5) return false; return true; }

  /* ---- practice ---- */
  load(p) {
    this.mir = []; this.tw = []; this.rings = []; this.tri = this.bt = this.pt = this.held = this.triRead = null; this.heldOn = false; this.busy = false; this.flip = this.hand = 1; this.p.pos.copy(M(0, -6.6, 0, U)); this.p.yaw = 0; this.p.pitch = -0.2; const cs = [COL.u, COL.v], nm = ['first mirror', 'second mirror'];
    const lamp = z => { const g = this.add(new THREE.Group()); g.add(new THREE.Mesh(merge(lanternGeo()).scale(3.4, 3.4, 3.4).translate(0, 0.75, 0), solid({ fog: false }))); const l = glow(COL.gold, 3.4, 0.6); l.position.y = 0.8; g.add(l); g.position.copy(Q.spot(z, this.U ?? U)); return { g, z }; };
    if (p.kind === 'spot' || p.kind === 'back') {
      const two = p.L.length > 1, ms = p.L.map((l, i) => this.mirror(...place(l), cs[i], two ? `${nm[i]}: ${nameOf(l)}` : nameOf(l))), back = p.kind === 'back', from = back ? p.w : p.z, to = back ? p.z : p.w; this.m1 = ms[0]; this.m2 = ms[1]; const o = this.pt = lamp(from), names = p.L.map(nameOf), seq = back ? ms.slice().reverse() : ms, mid = Q.act(seq[0].R, from);
      const s = this.add(sign(Q.cx(from), { size: 0.5, billboard: true, color: css(COL.gold) })); s.position.copy(Q.spot(from, U, 2.4 / U)); s.position.y = 2.5;
      this.goal(back ? 'This lantern has already been through both mirrors, first the orange one, then the blue one. Stand where it started.' : two ? 'The lantern will go through the first mirror, then the second. Stand where it will land.' : 'Stand where the lantern’s mirror image will be.', [two ? (back ? 'Undo the last thing first: the blue mirror, then the orange one.' : 'Find where the first mirror sends it. Then reflect that point in the second mirror.') : 'Straight across the mirror, the same distance on the other side.', two ? `After ${back ? 'undoing the second' : 'the first'} mirror it is at ${Q.cx(mid)}.` : `The mirror is the line ${names[0]}, and the lantern is at ${Q.cx(from)}. ${p.L[0].t === 'x' || p.L[0].t === 'y' ? 'Only one of its two coordinates changes.' : 'Both of its coordinates change.'}`, `Stand at ${Q.cx(to)}.`]);
      this.every(() => { if (!this.busy) this.ui.read(`${two ? `<span class="u">first: ${names[0]}</span><br><span class="v">second: ${names[1]}</span>` : `<span class="u">mirror: ${names[0]}</span>`}<br><span class="g">lantern: ${Q.cx(from)}</span><br>you: ≈ ${near1(this.z)}`); });
      this.item({ pos: V3(), always: true, once: true, when: () => !this.busy, label: back ? 'It started here' : 'It lands here', act: async () => { this.busy = true; const good = Q.abs(Q.sub(this.z, to)) < 0.45, f = this.ring(this.z.slice(), good ? COL.w : COL.red, 0.35); let z = from; for (const m of seq) { const w = Q.act(m.R, z), a = Q.spot(z, this.U ?? U), b = Q.spot(w, U); await this.e.tween(1, x => { o.g.position.lerpVectors(a, b, x); o.g.scale.x = Math.max(Math.abs(1 - 2 * x), 0.05); }); z = w; } o.z = z;
        if (good) { this.solved(two ? `${Q.cx(from)}, then ${Q.cx(mid)}, then ${Q.cx(to)}.` : `Yes: ${Q.cx(from)} goes to ${Q.cx(to)}.`); return; } this.s.no(); this.slip(); this.say(back ? 'It went back to somewhere else. Undo the blue mirror first, then the orange one.' : 'It landed somewhere else. Look where, and try to see why.'); await this.e.wait(2.6); o.g.position.copy(Q.spot(from, U)); o.z = from; f.g.removeFromParent(); this.rings = []; this.busy = false; } });
    }
    if (p.kind === 'turn') {
      const v = [p.one, p.two]; v[p.set] = p.start; this.m1 = this.mirror(p.c, v[0], cs[0], nm[0]); this.m2 = this.mirror(p.c, v[1], cs[1], nm[1]); const m = [this.m1, this.m2][p.set], w = nm[p.set], phi = ((p.dock - p.boat + 360) % 360) / 2, ans = [p.one, p.two][p.set]; const pin = this.add(glow(COL.white, 2, 0.8)); pin.position.copy(Q.spot(p.c, U, 0.2));
      this.sail({ z: polar(p.c, p.R, p.boat), dock: polar(p.c, p.R, p.dock), wheelAt: WHEEL, info: () => `mirrors cross at ${Q.cx(p.c)}<br>boat: ${p.boat}° around, dock: ${p.dock}° around<br><span class="u">first mirror at ${this.m1.th}°</span><br><span class="v">second mirror at ${this.m2.th}°</span>`, wheel: { text: () => `${w}: *${m.th}°*`, label: () => `Turn the ${w} to ${(m.th + 15) % 180}°`, labelQ: () => `Turn the ${w} to ${(m.th + 165) % 180}°`, turn: d => { m.set(p.c, (m.th + 15 * d + 180) % 180); } },
        goal: [`Set the ${w} so the boat lands at the dock. It goes through the orange mirror first.`, [`Counterclockwise, how far is it around the crossing point from the boat to the dock?`, `It is ${2 * phi}°, so the second mirror has to be ${phi}° counterclockwise from the first. A mirror at 180° is the same as a mirror at 0°.`, `Set the ${w} to ${ans}°.`]], miss: () => `The turn is twice the angle from the first mirror to the second. Counterclockwise from ${this.m1.th}° around to ${this.m2.th}° is ${(this.m2.th - this.m1.th + 180) % 180}°, so you turned ${(2 * (this.m2.th - this.m1.th) + 720) % 360}° counterclockwise.`, win: () => this.solved(`Counterclockwise from the first mirror to the second is ${phi}°${p.two < p.one ? ` (a mirror at ${p.two}° is also a mirror at ${p.two + 180}°)` : ''}, and twice that is ${2 * phi}°.`) });
    }
    if (p.kind === 'slide') {
      const v = [p.one, p.two]; v[p.set] = p.start; const mk = k => place({ t: p.t, k }), diag = p.t === 'a' || p.t === 'd'; this.m1 = this.mirror(...mk(v[0]), cs[0], nm[0]); this.m2 = this.mirror(...mk(v[1]), cs[1], nm[1]); const m = [this.m1, this.m2][p.set], w = nm[p.set], name = i => nameOf({ t: p.t, k: v[i] }), ans = [p.one, p.two][p.set], st = diag ? 1 : 0.5, D = Q.sub(p.w, p.z), gap = Math.abs(p.two - p.one);
      this.sail({ z: p.z, dock: p.w, wheelAt: WHEEL, info: () => `boat: ${Q.cx(p.z)}, dock: ${Q.cx(p.w)}<br><span class="u">first mirror: ${name(0)}</span><br><span class="v">second mirror: ${name(1)}</span>`, wheel: { text: () => `${w}: *${name(p.set)}*`, label: () => `Move the ${w} to ${nameOf({ t: p.t, k: v[p.set] + st })}`, labelQ: () => `Move the ${w} to ${nameOf({ t: p.t, k: v[p.set] - st })}`, turn: d => { const k = v[p.set] + st * d; if (Math.abs(k) > 10) return false; v[p.set] = k; m.set(...mk(k)); } },
        goal: [`Slide the ${w} so the boat lands at the dock. It goes through the orange mirror first.`, ['The slide is twice the gap, in the direction from the first mirror toward the second.', diag ? `The boat has to move by ${Q.cx(D)}. Half of that is ${Q.cx(Q.sc(0.5, D))}, and that is the step from the first mirror straight across to the second. Where must the ${w} be?` : `The boat has to slide ${n2(2 * gap)}, so the gap is ${n2(gap)}. Which side of the first mirror?`, `Set the ${w} to ${nameOf({ t: p.t, k: ans })}.`]], miss: () => `The slide is twice the gap, from the first mirror toward the second. With these two, you moved by ${Q.cx(Q.sub(this.z, p.z))}.`, win: () => this.solved(`The gap, twice: the boat moved by ${Q.cx(D)}.`) });
    }
    if (p.kind === 'carry') {
      const a = this.pt = lamp(p.A), r = this.ring(p.B, COL.w, 0.5), mid = Q.sc(0.5, Q.add(p.A, p.B)), g = lamp(p.A).g; g.visible = false; g.traverse(c => { if (c.material) { c.material.transparent = true; c.material.opacity = 0.35; } }); this.rings = [r]; for (const [z, y] of [[p.A, 2.5], [p.B, 2.2]]) { const s = this.add(sign(Q.cx(z), { size: 0.5, billboard: true })); s.position.copy(Q.spot(z, this.U ?? U)); s.position.y = y; }
      this.goal('Stand one mirror so the lantern’s image lands in the green ring.', ['Every point of the mirror has to be equally far from the lantern and from the ring.', 'So the mirror goes through the middle of the segment between them, square to it. The mirror stands one step in front of you, so stand one step short of the middle and face the ring.', `The middle is ${Q.cx(mid)}. Stand one step short of it, on the lantern’s side, and face the ring. Watch the gold line reach the middle.`]);
      const m0 = async () => { const m = this.held, hit = this.close([[p.A, p.B]]); this.busy = true; g.visible = false; if (hit) m.set(hit.p, hit.th); this.s.thud(0.35); const w = Q.act(m.R, p.A), x0 = Q.spot(p.A, U), x1 = Q.spot(w, U); await this.e.tween(1.2, x => a.g.position.lerpVectors(x0, x1, x)); a.z = w; if (hit) { r.light(); this.heldOn = false; this.solved(`The mirror goes through ${Q.cx(mid)}, square to the segment: the perpendicular bisector.`); return; } this.s.no(); this.slip(); this.say('Not in the ring. The mirror wasn’t the same distance from both.'); await this.e.wait(2.4); a.g.position.copy(x0); a.z = p.A; this.busy = false; };
      this.carry(m0); this.every(() => { if (this.busy) return; this.ui.read(`<span class="g">lantern: ${Q.cx(p.A)}</span><br><span class="w">ring: ${Q.cx(p.B)}</span><br>you: ≈ ${near1(this.z)}`); if (p.ghost && this.held) { g.visible = true; g.position.copy(Q.spot(Q.act(this.held.R, p.A), U)); } });
    }
    if (p.kind === 'tri') { this.panes(p.from, p.to, p.ghost); this.carry(); this.triGoal(); }
  }
}

/* ---------- colored glass ---------- */
const HUES = [0xff7a4d, 0xffc857, 0x6fd3ff, 0x9d6bff, 0x3ddc97, 0xff5d8f, 0x4c7dff, 0xffa13d, 0xc77dff];
function paneGeo(P) { // a triangle cut into nine smaller ones, with dark lead between them
  const pos = [], col = [], c = new THREE.Color(), at2 = (i, j) => { const a = i / 3, b = j / 3, z = [0, 1].map(k => P[0][k] + a * (P[1][k] - P[0][k]) + b * (P[2][k] - P[0][k])); return Q.spot(z, U, 0.07); }; let n = 0; const tri = (a, b, d) => { const m = a.clone().add(b).add(d).divideScalar(3); c.set(HUES[n++ % 9]); for (const [k, s, h] of [[0x0c0a18, 1, 0], [null, 0.86, 0.02]]) { for (const v of [a, b, d]) { const q = v.clone().sub(m).multiplyScalar(s).add(m); pos.push(q.x, q.y + h, q.z); (k === null ? c : new THREE.Color(k)).toArray(col, col.length); } } };
  for (let i = 0; i < 3; i++) for (let j = 0; i + j < 3; j++) { tri(at2(i, j), at2(i + 1, j), at2(i, j + 1)); if (i + j < 2) tri(at2(i + 1, j), at2(i + 1, j + 1), at2(i, j + 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
const paneMat = o => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: o, side: THREE.DoubleSide, fog: false, depthWrite: o > 0.6 });
