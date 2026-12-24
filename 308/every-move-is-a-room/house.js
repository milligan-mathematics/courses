// A house for a finite group: every element is a room, every generator is a door.
// From room g, the door s leads to room gs, so a walk spells a product from left to right. Doors are the same in every room.
import { THREE, M, COL, css, bake, merge, solid, at, sign, glow, glowMat, tube, rng } from './engine.js';
import { stoneArch } from './common.js';

const V3 = THREE.Vector3, INVERSE = '⁻¹';
// gens: [{ g: element index, name: 'r', color }]. An element of order 2 is its own inverse and gets one door; others get two.
export const dirsOf = (G, gens) => gens.flatMap((s, k) => G.inv(s.g) === s.g ? [[k, 1]] : [[k, 1], [k, -1]]);
export const step = (G, gens, a, k, d) => G.op(a, d > 0 ? gens[k].g : G.inv(gens[k].g));
export function distances(G, gens, from) { const d = Array(G.n).fill(Infinity), q = [from]; d[from] = 0; for (const a of q) for (const [k, s] of dirsOf(G, gens)) { const b = step(G, gens, a, k, s); if (d[b] === Infinity) { d[b] = d[a] + 1; q.push(b); } } return d; }
export function route(G, gens, a, b) { const via = new Map([[a, null]]), q = [a]; for (const x of q) { if (x === b) break; for (const [k, s] of dirsOf(G, gens)) { const y = step(G, gens, x, k, s); if (!via.has(y)) { via.set(y, [x, k, s]); q.push(y); } } } if (!via.has(b)) return null; const out = []; for (let y = b; via.get(y); y = via.get(y)[0]) out.unshift(via.get(y).slice(1)); return out; }
// A walk [[k, d], ...] as a word: r, r, s⁻¹ becomes r²s⁻¹.
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = n => (n < 0 ? '⁻' : '') + [...String(Math.abs(n))].map(c => SUP[c]).join('');
export function word(gens, path, id = 'e') { const out = []; for (const [k, d] of path) { const l = out[out.length - 1]; if (l && l[0] === k && Math.sign(l[1]) === d) l[1] += d; else out.push([k, d]); } return out.map(([k, n]) => gens[k].name + (n === 1 ? '' : sup(n))).join('') || id; }

/* Where the rooms go. Each layout returns a function from element index to a three.js position (meters). */
export const LAYOUT = {
  ring: (n, r = 14) => i => new V3(r * Math.sin(i / n * 2 * Math.PI), 0, -r * Math.cos(i / n * 2 * Math.PI)), // Z_n: element i at hour i
  prism: (n, r = 16, rise = 5, r2 = r * 1.6) => i => { const a = (i % n) / n * 2 * Math.PI, R = i < n ? r : r2; return new V3(R * Math.sin(a), i < n ? 0 : rise, -R * Math.cos(a)); }, // D_n in the order e, r, ..., s, rs, ...
  grid: (a, b, d = 11) => i => new V3((Math.floor(i / b) - (a - 1) / 2) * d, 0, -((i % b) - (b - 1) / 2) * d), // Z_a x Z_b
  spring(G, gens, { size = 12, seed = 1, flat = 0.6 } = {}) { // any group: neighbors pull together, everything else pushes apart
    const r = rng(seed), P = G.elements().map(() => new V3(r() - 0.5, (r() - 0.5) * flat, r() - 0.5).multiplyScalar(size * 3)), E = []; for (const a of G.elements()) gens.forEach((s, k) => E.push([a, step(G, gens, a, k, 1)])); const d = new V3();
    for (let t = 0; t < 500; t++) { const F = P.map(() => new V3()), c = 0.12 * (1 - t / 520); for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) { d.subVectors(P[i], P[j]); const L = Math.max(0.5, d.length()), f = size * size * 1.3 / (L * L); d.multiplyScalar(f / L * 4); F[i].add(d); F[j].sub(d); } for (const [i, j] of E) { if (i === j) continue; d.subVectors(P[j], P[i]); const L = d.length(); d.multiplyScalar((L - size) / L * 1.6); F[i].add(d); F[j].sub(d); } P.forEach((p, i) => { F[i].clampLength(0, size); p.addScaledVector(F[i], c); p.y *= 1 - 0.02 * (1 - flat); }); }
    return i => P[i].clone(); },
};

const G2 = (H, k) => H.G.inv(H.gens[k].g) !== H.gens[k].g;
export class House {
  // onMove(from, k, d, to) runs on arrival; canGo(from, k, d) may return false (or a message) to keep a door shut.
  constructor(L, { G, gens, pos, start = G.e, R = 5, names = true, name = i => G.labels[i], color = 0x3b4470, top = 0x59649c, onMove, canGo } = {}) {
    Object.assign(this, { L, G, gens, R, name, onMove, canGo, at: start, path: [], busy: false, locked: new Set(), P: G.elements().map(i => pos(i)) }); this.group = L.add(new THREE.Group()); const n = G.n;
    const rock = new THREE.CylinderGeometry(R * 0.96, R * 0.25, R * 1.1, 9).translate(0, -R * 0.55 - 0.3, 0); this.rock = new THREE.InstancedMesh(merge([bake(new THREE.CylinderGeometry(R, R * 0.97, 0.3, 24).translate(0, -0.15, 0), top), bake(rock, color)]), solid(), n); this.rock.frustumCulled = false; this.group.add(this.rock);
    this.disc = new THREE.InstancedMesh(new THREE.CircleGeometry(R * 0.82, 28).rotateX(-Math.PI / 2).translate(0, 0.03, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, fog: true }), n); this.disc.frustumCulled = false; this.group.add(this.disc); this.tone = Array(n).fill(0x46508a); this.halo = G.elements().map(() => { const g = glow(0xffffff, R * 3, 0); this.group.add(g); return g; });
    this.sign = Array(n).fill(null); this.beams = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 7, 1, true), glowMat(0xffffff, 0.75), n * gens.length); this.beams.frustumCulled = false; this.group.add(this.beams); this.beads = new THREE.InstancedMesh(new THREE.ConeGeometry(0.3, 0.9, 8), glowMat(0xffffff, 0.95), n * gens.length); this.beads.frustumCulled = false; this.group.add(this.beads); // cones drift along each beam the forward way
    this.edges = []; for (const a of G.elements()) gens.forEach((s, k) => { const b = step(G, gens, a, k, 1), two = G.inv(s.g) === s.g; if (a !== b && !(two && b < a)) this.edges.push([a, b, k, two]); }); this.dim = new Set();
    this.doors = dirsOf(G, gens).map(([k, d]) => { const g = new THREE.Group(), c = gens[k].color; g.add(stoneArch(1.7, 2, 0x8d97c8, 0.3)); const v = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.85).translate(0, 1.42, 0), glowMat(c, 0.45, { side: THREE.DoubleSide })); g.add(v); const s = sign([`*${gens[k].name}*${d < 0 ? INVERSE : ''}`], { size: 0.5, billboard: true, color: css(c) }); s.position.y = 3.65; g.add(s); this.group.add(g); return { k, d, g, v, s }; });
    G.elements().forEach(i => { if (names) this.rename(i, name(i)); }); this.place(); this.doorsHere(); this.stand(); L.ok = this.floor = (x, z) => this.ok(x, z); L.ground = () => this.P[this.at].y; L.every((dt, t) => this.tick(dt, t));
  }
  center(i) { return this.P[i].clone(); }
  color(i, c, shine = 0) { this.tone[i] = c; this.disc.setColorAt(i, new THREE.Color(c)); this.disc.instanceColor.needsUpdate = true; this.halo[i].material.color.set(c); this.halo[i].material.opacity = shine; }
  rename(i, t, c) { const o = this.sign[i]; if (o) { this.group.remove(o); o.material.map.dispose(); o.material.dispose(); } this.sign[i] = null; if (!t) return; const s = sign(Array.isArray(t) ? t : [`*${t}*`], { size: 1, billboard: true, color: c ? css(c) : '#f4f1ea', bg: 'rgba(10,13,28,.7)', pad: 0.35 }); s.position.copy(this.P[i]).y += 5.4; this.sign[i] = s; this.group.add(s); }
  place() { // put every room and beam where P says
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0), d = new V3(), one = new V3(1, 1, 1); this.P.forEach((p, i) => { m.makeTranslation(p.x, p.y, p.z); this.rock.setMatrixAt(i, m); this.disc.setMatrixAt(i, m); this.disc.setColorAt(i, new THREE.Color(this.tone[i])); this.halo[i].position.copy(p).y += 0.6; if (this.sign[i]) this.sign[i].position.copy(p).y += 5.4; });
    this.span = this.edges.map(([a, b, k, two], j) => { const A = this.P[a], B = this.P[b]; d.subVectors(B, A); const L = Math.max(0.01, d.length()), u = d.clone().divideScalar(L), side = new V3(-u.z, 0, u.x).multiplyScalar(two ? 0 : 0.0), c = new THREE.Color(this.gens[k].color).multiplyScalar(this.dim.has(k) ? 0.18 : 1), from = A.clone().addScaledVector(u, Math.min(this.R * 0.9, L / 2)).add(side), len = Math.max(0.01, L - 2 * this.R * 0.9); q.setFromUnitVectors(up, u); m.compose(from.clone().addScaledVector(u, len / 2), q, new V3(0.09, len, 0.09)); this.beams.setMatrixAt(j, m); this.beams.setColorAt(j, c); this.beads.setColorAt(j, c); return { from, u, len, q: q.clone(), two }; });
    void one; this.beams.count = this.beads.count = this.edges.length; for (const o of [this.rock, this.disc, this.beams]) o.instanceMatrix.needsUpdate = true; for (const o of [this.disc, this.beams, this.beads]) if (o.instanceColor) o.instanceColor.needsUpdate = true;
  }
  moveRooms(pos, sec = 3, ride = true) { const a = this.P.map(p => p.clone()), b = this.G.elements().map(i => pos(i)), off = this.L.p.pos.clone().sub(this.P[this.at]); return this.L.e.tween(sec, x => { if (this.gone) return; this.P = a.map((p, i) => p.clone().lerp(b[i], x)); this.place(); this.doorsHere(); if (ride) this.L.p.pos.copy(this.P[this.at]).add(off); }); }
  lock(k, on = true) { on ? this.locked.add(k) : this.locked.delete(k); on ? this.dim.add(k) : this.dim.delete(k); this.place(); this.doorsHere(); }
  doorsHere() { // the doors of the room you are in, each facing the room it leads to and kept apart from the others
    const c = this.P[this.at], A = this.doors.map(o => { const t = this.P[step(this.G, this.gens, this.at, o.k, o.d)]; return { o, a: Math.atan2(t.x - c.x, -(t.z - c.z)) }; }).sort((p, q) => p.a - q.a), N = A.length, gap = Math.min(0.8, 5.6 / N); for (let n = 0; n < 80 && N > 1; n++) for (let i = 0; i < N; i++) { const p = A[i], q = A[(i + 1) % N], d = q.a + (i === N - 1 ? 2 * Math.PI : 0) - p.a; if (d < gap - 1e-3) { p.a -= (gap - d) / 2; q.a += (gap - d) / 2; } } // the doors keep their order, so two can never trade places and overlap
    for (const { o, a } of A) { o.a = a; o.g.position.set(c.x + Math.sin(a) * (this.R - 0.25), c.y, c.z - Math.cos(a) * (this.R - 0.25)); o.g.rotation.y = -a; const shut = this.locked.has(o.k); o.v.material.color.set(shut ? 0x20242e : this.gens[o.k].color); o.v.material.opacity = shut ? 0.9 : 0.45; o.v.material.blending = shut ? THREE.NormalBlending : THREE.AdditiveBlending; o.s.material.opacity = shut ? 0.35 : 1; }
  }
  ok(x, z) { const c = this.P[this.at], r = Math.hypot(x - c.x, z - c.z); return r < this.R - 0.75 || (r < this.R + 0.6 && this.doors.some(o => Math.hypot(x - o.g.position.x, z - o.g.position.z) < 0.8)); }
  tick(dt, t) {
    const m = new THREE.Matrix4(), q = new V3(), s1 = new V3(1, 1, 1), s0 = new V3(0.001, 0.001, 0.001); this.span.forEach((e, j) => { const u = (t * 0.16 + (j * 0.37) % 1) % 1; q.copy(e.from).addScaledVector(e.u, e.len * u); m.compose(q, e.q, e.two ? s0 : s1); this.beads.setMatrixAt(j, m); }); this.beads.instanceMatrix.needsUpdate = true; if (this.busy || this.L.e.frozen) return;
    const p = this.L.p.pos, c = this.P[this.at]; if (this.L.ok !== this.floor || this.ok(p.x, p.z)) this.lost = 0; else if ((this.lost = (this.lost ?? 0) + dt) > 0.4) { this.lost = 0; this.L.g.rescued = (this.L.g.rescued ?? 0) + 1; this.stand(); return; } // never leave anyone in midair
    for (const o of this.doors) if (Math.hypot(p.x - o.g.position.x, p.z - o.g.position.z) < 0.75 && Math.hypot(p.x - c.x, p.z - c.z) > this.R - 0.85) { this.go(o.k, o.d); return; }
  }
  bounce(msg) { const L = this.L, p0 = L.p.pos.clone(), to = this.P[this.at].clone().add(p0.clone().sub(this.P[this.at]).setY(0).multiplyScalar(0.45)); this.busy = true; L.e.frozen = true; L.s.no(); if (msg) L.say(msg); this.was0 = L.lookWhileFrozen; this.ride(0.35, x => L.p.pos.lerpVectors(p0, to, x)).then(here => { if (!here) return; this.busy = false; L.e.frozen = false; }); }
  go(k, d) { // ride the beam to the next room
    const L = this.L, a = this.at, b = step(this.G, this.gens, a, k, d); if (this.locked.has(k)) { this.bounce(`The ${this.gens[k].name} door is locked.`); return null; } const can = this.canGo?.(a, k, d); if (can === false || typeof can === 'string') { this.bounce(can || ''); return null; }
    this.busy = true; L.e.frozen = true; const was = this.was0 = L.lookWhileFrozen; L.lookWhileFrozen = true; const p0 = L.p.pos.clone(), u = this.P[b].clone().sub(this.P[a]), len = u.length(), flat = u.clone().setY(0); if (flat.length() < 0.5) flat.set(Math.sin(L.p.yaw + Math.PI), 0, Math.cos(L.p.yaw + Math.PI)); const p1 = this.P[b].clone().addScaledVector(flat.normalize(), -(this.R - 1.7)); this.doors.forEach(o => { o.g.visible = false; }); L.s.rush(0.8, { from: 300, to: 1100, vol: 0.18 }); L.s.note([64, 71, 67, 74][k % 4] - (d < 0 ? 5 : 0), { len: 0.8 });
    this.at = b; this.doorsHere(); const nx = this.doors.find(o => o.k === k && o.d === d && G2(this, k)) ?? this.doors.find(o => o.k !== k) ?? this.doors[0], y0 = L.p.yaw, w1 = Math.atan2(-(nx.g.position.x - p1.x), -(nx.g.position.z - p1.z)); let dy = w1 - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); let last = 0; // turn toward the next door on the way
    return this.ride(Math.min(1.6, 0.55 + len / 30), x => { const turn = x * x * (3 - 2 * x); L.p.yaw += dy * (turn - last); last = turn; L.p.pos.lerpVectors(p0, p1, x); L.p.pos.y += Math.sin(Math.PI * x) * Math.min(2.5, len * 0.08); }).then(here => { if (!here) return; this.path.push([k, d]); this.doors.forEach(o => { o.g.visible = true; }); this.busy = false; L.e.frozen = false; L.lookWhileFrozen = was; if (L.ok === this.floor && !this.ok(L.p.pos.x, L.p.pos.z)) this.stand(); this.onMove?.(a, k, d, b); });
  }
  ride(sec, fn) { // move the player; true at the end, or false if the ride was called off on the way
    const me = this.trip = {}; return this.L.e.tween(sec, x => { if (this.trip === me) fn(x); }).then(() => { if (this.trip !== me) return false; this.trip = null; return true; });
  }
  callOff() { if (!this.trip) return; this.trip = null; this.busy = false; this.L.e.frozen = false; this.L.lookWhileFrozen = this.was0; this.doors.forEach(o => { o.g.visible = true; }); }
  leave() { this.callOff(); this.gone = this.busy = true; } // call it before taking the house down
  stand() { const o = this.doors[0], c = this.P[this.at], b = this.R * 0.55; this.L.p.pos.set(c.x - Math.sin(o.a) * b, c.y, c.z + Math.cos(o.a) * b); this.L.p.yaw = -o.a; } // a step back from the middle, facing the first door
  jump(i) { this.callOff(); this.at = i; this.path = []; this.doorsHere(); this.stand(); this.busy = false; }
  word() { return word(this.gens, this.path); }
  faceDoor(k, d = 1) { const o = this.doors.find(q => q.k === k && q.d === d) ?? this.doors.find(q => q.k === k), c = this.P[this.at], p = this.L.p.pos; this.L.p.yaw = Math.atan2(-(o.g.position.x - p.x), -(o.g.position.z - p.z)); void c; return o; }
  // The whole house on the corner map: drawMap(ctx, tools) inside a minimap callback with span 1.15.
  drawMap(c, m) { const X = this.P.map(p => p.x), Z = this.P.map(p => p.z), lift = 0.35, Y = this.P.map((p, i) => -Z[i] + p.y * lift), cx = (Math.min(...X) + Math.max(...X)) / 2, cy = (Math.min(...Y) + Math.max(...Y)) / 2, s = Math.max(1, ...X.map(x => Math.abs(x - cx)), ...Y.map(y => Math.abs(y - cy))), q = i => [(X[i] - cx) / s, (Y[i] - cy) / s]; for (const [a, b, k] of this.edges) m.poly([q(a), q(b)], { stroke: css(this.gens[k].color) + (this.dim.has(k) ? '44' : 'cc'), w: 3, open: true }); this.P.forEach((_, i) => { const [x, y] = q(i); c.fillStyle = css(this.tone[i]); c.strokeStyle = i === this.at ? '#fff' : 'rgba(255,255,255,.4)'; c.lineWidth = i === this.at ? 5 : 1.5; c.beginPath(); c.arc(m.X(x), m.Y(y), i === this.at ? 11 : 8, 0, 7); c.fill(); c.stroke(); }); }
}
// A small flat polygon with colored corners, set down by the permutation p of its corners: corner i of the shape sits at place p[i]. For dihedral elements.
export function polygonPicture(n, r = 1.1, thick = 0.12) {
  const g = new THREE.Group(), C = [0xff8a3d, 0x39c6dc, 0x3ddc97, 0xffc857, 0xb79cff, 0xff6b8a, 0xa8e05f, 0xf4f1ea], P = i => new V3(r * Math.sin(i / n * 2 * Math.PI), r * Math.cos(i / n * 2 * Math.PI), 0), sh = new THREE.Shape(Array.from({ length: n }, (_, i) => new THREE.Vector2(P(i).x, P(i).y))), body = new THREE.Mesh(bake(new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2), 0xcfd6f5), solid({ fog: false })); g.add(body); g.corner = Array.from({ length: n }, (_, i) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r * 0.17, 14, 10), new THREE.MeshBasicMaterial({ color: C[i % 8], fog: false })); g.add(s); return s; }); g.set = p => { g.corner.forEach((s, i) => s.position.copy(P(p[i]))); return g; }; return g.set(Array.from({ length: n }, (_, i) => i));
}
