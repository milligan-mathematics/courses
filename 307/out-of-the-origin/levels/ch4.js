// Chapter 4. Arches multiply your key by a matrix. Walk through backward and they multiply by the inverse.
import { Level, THREE, COL, css, M, wordGate, stoneArch, treeGeo, pedestal, minimap, F_SHAPE, mul, app, same, I2, pick, int } from '../common.js';
import { glow, glowMat, sign, tube, grid, num, rng, bake, merge, solid, at } from '../engine.js';

export const MATS = { R: [[0, -1], [1, 0]], S: [[1, 1], [0, 1]], P: [[1, 0], [0, 0]], F: [[-1, 0], [0, 1]], D: [[2, 0], [0, 1]] };
export const INV = { R: [[0, 1], [-1, 0]], S: [[1, -1], [0, 1]], F: [[-1, 0], [0, 1]], D: [[0.5, 0], [0, 1]] };
const T1 = mul(MATS.S, MATS.R), SLIT = mul(MATS.R, MATS.P), INFO = { R: 'quarter turn', S: 'shear', P: 'press', F: 'flip', D: 'stretch' }, HUE = { R: COL.u, S: COL.v, P: COL.red, F: COL.w, D: COL.violet };
const emb = A => new THREE.Matrix4().set(A[0][0], A[0][1], 0, 0, A[1][0], A[1][1], 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
const shape = () => new THREE.Shape(F_SHAPE.map(p => new THREE.Vector2(...p)));

// Practice: the fewest passes from one key to another, found by trying everything (a pass is a letter, or a letter and '-' for backward).
const SETS = ['', 'RS', 'RSF', 'RSFD'], key = A => A.flat().map(x => Math.round(x * 8) / 8 || 0).join(), step = (A, w) => mul(w.length > 1 ? INV[w[0]] : MATS[w[0]], A);
const moves = s => [...s].flatMap(c => c === 'F' ? ['F'] : [c, c + '-']);
export function route(from, to, set, max = 4) { const goal = key(to), seen = new Map([[key(from), null]]); let layer = [from]; if (key(from) === goal) return []; for (let n = 0; n < max; n++) { const nx = []; for (const A of layer) for (const w of moves(set)) { const B = step(A, w), k = key(B); if (seen.has(k) || B.flat().some(x => Math.abs(x) > 4)) continue; seen.set(k, [key(A), w]); if (k === goal) { const out = []; for (let q = k; seen.get(q); q = seen.get(q)[0]) out.unshift(seen.get(q)[1]); return out; } nx.push(B); } layer = nx; } return null; }
export function gen(tier, r, k) {
  const set = SETS[tier], undo = k % 2 === 0; for (;;) { let A = I2; const n = tier + 1 + int(r, 0, 1); for (let i = 0; i < n; i++) A = step(A, pick(r, moves(set))); if (A.flat().some(x => Math.abs(x) > 3 || (x * 2) % 1)) continue; const from = undo ? A : I2, to = undo ? I2 : A, way = route(from, to, set); if (!way || way.length < Math.min(tier + (k > 2 ? 1 : 0), 4) || way.length > 4) continue; return { set, from, to, way, undo }; }
}
export function valid(p) { return same(p.way.reduce(step, p.from), p.to) && p.from[0][0] * p.from[1][1] - p.from[0][1] * p.from[1][0] !== 0; }

export default class extends Level {
  constructor(g) {
    super(g); this.speed = 6.5; this.eye = 1.7; this.chord = [40, 52, 59, 62]; this.K = I2; this.hist = []; this.seal = 0; this.pillars = [];
    this.sky = { top: 0x0c1230, mid: 0x4b3f78, bot: 0x151a33, fog: 0x3a3560, density: 0.014, aurora: 0.35, stars: 1 }; this.start = { pos: new THREE.Vector3(0, 0, 9), yaw: 0, pitch: 0 };
    const floor = this.add(new THREE.Mesh(merge([bake(at(new THREE.CylinderGeometry(19, 19, 0.6, 48), 0, -0.32, 0), 0x565f86), bake(at(new THREE.BoxGeometry(9, 0.6, 30), 0, -0.33, -30), 0x565f86), bake(at(new THREE.CylinderGeometry(14, 14, 0.6, 40), 0, -0.34, -44), 0x565f86)]), solid())); void floor;
    const gr = this.add(grid({ size: 38, unit: 1.5, fade: 16, alpha: 0.28, floorA: 0, colorA: 0xaab4e8, colorB: 0xaab4e8 })); gr.position.y = 0.01; this.every(() => gr.u.eye.value.copy(this.p.pos));
    const r = rng(3), wall = []; for (let i = 0; i < 44; i++) { const a = i / 44 * 6.2832; if (Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < 0.36) continue; const h = 2.6 + 1.6 * r(); wall.push(bake(at(new THREE.BoxGeometry(2.6, h, 1), Math.cos(a) * 19, h / 2 - 0.2, Math.sin(a) * 19, -a + Math.PI / 2), 0x6f78a5)); } this.add(new THREE.Mesh(merge(wall), solid()));
    const tr = new THREE.InstancedMesh(treeGeo(1.7, 0x2f7a7a), solid(), 40), m = new THREE.Matrix4(); for (let i = 0; i < 40; i++) { const a = r() * 6.283, q = 23 + 14 * r(), z = Math.sin(a) * q, s = 0.8 + r(); m.makeScale(s, s, s).setPosition(Math.cos(a) * q + (z < -10 ? Math.sign(Math.cos(a)) * 12 : 0), 0, z); tr.setMatrixAt(i, m); } this.add(tr);
    this.arches = {}; this.arch('R', -9.5, 0, Math.PI / 2); this.arch('S', 9.5, 0, -Math.PI / 2); if (!this.tier) this.arch('P', 0, 13.2, Math.PI); if (this.tier > 1) this.arch('F', -7, 10, Math.PI * 0.78); if (this.tier > 2) this.arch('D', 7, 10, -Math.PI * 0.78);
    // the door
    const D = this.door = this.add(new THREE.Group()); D.position.set(0, 0, -17.6); D.add(stoneArch(6, 4.6, 0x8b93c4, 0.9)); this.leaf = [-1, 1].map(s => { const l = new THREE.Mesh(bake(at(new THREE.BoxGeometry(3, 7.4, 0.35), s * 1.5, 3.7, 0), 0x3c4470), solid()); D.add(l); return l; });
    this.gems = [0, 1, 2].map(i => { const x = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), new THREE.MeshBasicMaterial({ color: 0x232a4d, fog: false })); x.position.set((i - 1) * 1.3, 6.3, 0.5); D.add(x); return x; });
    this.hole = new THREE.Group(); this.hole.position.set(0, 2.5, 0.42); D.add(this.hole);
    // the key in your hand, and its line when it has been flattened
    this.hand = this.add(new THREE.Group()); this.keyM = new THREE.Mesh(bake(new THREE.ExtrudeGeometry(shape(), { depth: 0.12, bevelEnabled: false }), COL.gold, { lo: 0.6 }), solid({ fog: false })); this.keyM.matrixAutoUpdate = false; this.hand.add(this.keyM); this.hand.add(this.halo = glow(COL.gold, 1.7, 0.35)); this.rod = tube(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), COL.gold, 0.035); this.hand.add(this.rod); this.hand.scale.setScalar(0.2);
    const f = this.forge = this.add(new THREE.Group()); f.position.set(0, 0, 0); f.add(pedestal(0x8b93c4)); this.fire = glow(COL.u, 1.6, 0); this.fire.position.y = 1.6; f.add(this.fire);
    this.item({ pos: new THREE.Vector3(0, 1.3, 0), r: 3.4, when: () => this.seal === 2, label: 'Take a fresh key', act: () => { this.hist = []; this.setKey(I2); this.s.arp([72, 79, 84]); } });
    this.item({ pos: new THREE.Vector3(0, 2.2, -17), r: 6, when: () => this.seal < 3 && !this.busy, label: 'Try the key', act: () => this.try() });
    this.prev = {}; this.setKey(I2);
  }
  arch(k, x, z, yaw) {
    const g = this.add(new THREE.Group()); g.position.set(x, 0, z); g.rotation.y = yaw; g.add(stoneArch(3, 2.8, 0x7b84b6)); const veil = new THREE.Mesh(new THREE.PlaneGeometry(3, 4.2).translate(0, 2.1, 0), glowMat(HUE[k], 0.22, { side: THREE.DoubleSide })); g.add(veil);
    const f = sign([`${k} = `, { m: MATS[k] }, `  ${INFO[k]}`], { size: 0.42, maxW: 9, edge: css(HUE[k]) }); f.position.set(0, 5.6, 0.4); g.add(f); const b = sign(k === 'P' ? 'P, backward?' : `${k}, backward`, { size: 0.42, edge: css(HUE[k]) }); b.position.set(0, 5.6, -0.4); b.rotation.y = Math.PI; g.add(b);
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[-0.8, 0], [0, 0.55], [0.8, 0], [0.8, 0.3], [0, 0.85], [-0.8, 0.3]].map(p => new THREE.Vector2(...p)))).rotateX(-Math.PI / 2), glowMat(HUE[k], 0.6 - 0.12 * i)); c.position.set(0, 0.03, 3.3 - i * 1.1); g.add(c); } // chevrons point the forward way
    g.updateMatrixWorld(true); this.arches[k] = { g, veil, inv: g.matrixWorld.clone().invert(), on: k !== 'P' }; g.visible = k !== 'P'; for (const s of [-1.75, 1.75]) this.pillars.push([new THREE.Vector3(s, 0, 0).applyMatrix4(g.matrixWorld), k]);
  }
  begin() {
    minimap(this, this.tier ? 3.4 : 2.2, (c, m) => { m.poly([[-3, 0], [3, 0]], { stroke: 'rgba(200,210,255,.35)', w: 1, open: true }); m.poly([[0, -3], [0, 3]], { stroke: 'rgba(200,210,255,.35)', w: 1, open: true }); const t = this.q ? this.q.to : [T1, I2, SLIT][this.seal], big = this.q ? Math.max(...[t, this.K].flatMap(A => F_SHAPE.flatMap(p => app(A, p))).map(Math.abs)) : 1, z = Math.min(1, 3.1 / big), on = A => F_SHAPE.map(p => app(A, p).map(x => x * z)); if (t) m.poly(on(t), { stroke: '#fff', w: 3, dash: [8, 6] }); const F = on(this.K); m.poly(F, { fill: '#ffc857', stroke: '#ffc857', w: 4 }); });
    if (this.tier) { this.seal = 0; this.practice({ gen, load: p => this.load(p) }); return; }
    this.tell('A locked door, and a key in your hand.', 'The key doesn\'t fit. The arches on either side can change it.'); this.next(0);
  }
  // ---- practice ----
  outline(t) { this.hole.clear(); const pts = F_SHAPE.map(p => app(t, p)), k = 1.25 / Math.max(1, Math.max(...pts.flat().map(Math.abs)) / 2); for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; this.hole.add(tube(new THREE.Vector3(a[0], a[1], 0).multiplyScalar(k), new THREE.Vector3(b[0], b[1], 0).multiplyScalar(k), COL.white, 0.045)); } }
  load(p) {
    this.q = p; this.busy = false; this.outline(p.to); this.hist = []; this.passes = 0; this.setKey(p.from); this.gems.forEach((g, i) => g.material.color.set(i < this.T.k - 1 ? COL.w : 0x232a4d)); const say = p.way.map(w => `${w[0]} ${w.length > 1 ? 'backward' : 'forward'}`).join(', then ');
    this.goal(p.undo ? 'This key has been changed. Turn it back into I, the identity.' : 'Shape your key to match the seal.', [`It can be done in ${p.way.length} ${p.way.length === 1 ? 'pass' : 'passes'}.`, p.undo ? 'Undoing means going in reverse order: the last thing done comes off first.' : 'Work backward from the seal: which arch could have come last?', `Go through ${say}.`]);
    this.item({ pos: new THREE.Vector3(0, 1.3, 0), r: 3.4, label: 'Start this key over', act: () => { this.hist = []; this.passes = 0; this.setKey(p.from); this.s.arp([72, 79, 84]); } });
  }
  next(s) {
    this.seal = s; this.hole.clear(); if (s > 2) return; const t = [T1, I2, SLIT][s]; const pts = F_SHAPE.map(p => app(t, p)); for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; this.hole.add(tube(new THREE.Vector3(a[0], a[1], 0).multiplyScalar(1.25), new THREE.Vector3(b[0], b[1], 0).multiplyScalar(1.25), COL.white, 0.045)); }
    this.goal(...[['Shape your key to match the first seal.', ['The arrows on the ground show the forward way through each arch. Watch the small map: the dashed line is the seal.', 'It takes both arches, one after the other. Does the order matter?', 'Go through R first, then S. Doing R and then S is the product SR.']], ['The second seal wants the key you started with.', ['You did two things to this key. Undo them.', 'Walking backward through an arch (against the arrows) undoes it.', 'Undo the last thing first: S backward, then R backward.']], ['The third seal is a slit. Something new has woken up behind you.', ['The slit has no width at all. Only a flat key fits.', 'The press P flattens the key onto a horizontal line. The slit is vertical.', 'Go through P first, then R. If you spoil the key, take a fresh one in the middle.']]][s]); this.show();
  }
  setKey(A) {
    this.K = A.map(r => r.map(x => x || 0)); this.hand.scale.setScalar(0.2 / Math.max(1, Math.max(...F_SHAPE.map(p => app(this.K, p)).flat().map(Math.abs)) / 2)); const d = this.K[0][0] * this.K[1][1] - this.K[0][1] * this.K[1][0], flat = Math.abs(d) < 1e-9; this.keyM.visible = !flat; this.rod.visible = flat;
    if (flat) { const pts = F_SHAPE.map(p => app(this.K, p)), a = pts.reduce((x, y) => x[0] + x[1] < y[0] + y[1] ? x : y), b = pts.reduce((x, y) => x[0] + x[1] > y[0] + y[1] ? x : y); this.rod.setEnds(new THREE.Vector3(...a, 0), new THREE.Vector3(...b, 0)); } else { this.keyM.matrix.copy(emb(this.K)); this.keyM.matrixWorldNeedsUpdate = true; }
    this.show();
  }
  show() { if (this.q) { const w = this.hist.slice().reverse().map(x => x.replace('-', '⁻¹')).join(' '); this.ui.read(`key = <span class="g">${w}</span>${w ? ' ' : ''}${this.ui.html([{ m: this.q.from }])}${w ? ` = ${this.ui.html([{ m: this.K }])}` : ''}<br>seal = ${this.ui.html([{ m: this.q.to }])}<div class="sub">Passes: ${this.passes}</div>`); return; } const h = this.hist.length ? this.hist.slice().reverse().map(x => x.replace('-', '⁻¹')).join(' ') : 'I'; this.ui.read(`key = <span class="g">${h}</span> = ${this.ui.html([{ m: this.K }])}<div class="sub">${this.hist.length > 1 ? 'Read it right to left: the rightmost matrix went first.' : this.hist.length ? 'What the arches have done so far.' : 'I is the identity: nothing has been done to it.'}</div>`); }
  pass(k, fwd) {
    const a = this.arches[k]; this.e.tween(0.6, x => { a.veil.material.opacity = 0.22 + 0.6 * (1 - x); });
    if (!fwd && k === 'P') { this.s.no(); if (this.K[0][0] * this.K[1][1] - this.K[0][1] * this.K[1][0] === 0) { this.learn('singular'); this.tell('Nothing comes back.', 'A whole column of points landed on each spot of that line. No arch can know which one to send where.'); } else this.say('The press has no backward. P has no inverse.'); return; }
    this.passes = (this.passes ?? 0) + 1; const from = this.K, to = mul(fwd ? MATS[k] : INV[k], this.K), last = this.hist[this.hist.length - 1], tok = fwd ? k : k + '-'; if (last && last !== tok && last[0] === k) this.hist.pop(); else this.hist.push(tok); if (!this.q && same(to, I2)) this.hist = [];
    this.s.rush(0.7, { from: fwd ? 300 : 900, to: fwd ? 1500 : 300 }); this.s.note({ R: 67, S: 72, P: 48, F: 64, D: 60 }[k] - (fwd ? 0 : 5));
    this.e.tween(0.55, x => { if (x < 1) this.setKeyView(from.map((r, i) => r.map((v, j) => v + (to[i][j] - v) * x))); }).then(() => this.setKey(to)); this.K = to;
    if (!fwd && !this.q) { if (!this.g.seen.has('inverse')) this.say(`Walking back through ${k} undid it.`); this.learn('inverse'); }
    if (k === 'P' && !this.pressed) { this.pressed = true; this.tell('Flat as a pancake. The key is only a line now.', 'Could you get the old key back? Try walking back through.'); }
    if (to.flat().every(x => !x)) this.say('Now the key is a single point. There is nothing left to shape. Take a fresh one in the middle.');
    if (this.hist.length > 7 && this.seal === 0 && !this.q) this.say('You can walk back through an arch to undo it.');
  }
  setKeyView(A) { this.keyM.matrix.copy(emb(A)); this.keyM.matrixWorldNeedsUpdate = true; }
  try() {
    if (this.q) { if (this.T.done) return; if (same(this.K, this.q.to)) { const n = this.passes, b = this.q.way.length; this.solved(n <= b ? `Click. ${n} ${n === 1 ? 'pass' : 'passes'}, and no one can do it in fewer.` : `Click. That took ${n} passes. It can be done in ${b}.`); } else { this.s.no(); this.slip(); this.say('It doesn\'t fit. Compare the two matrices, or the two shapes on the map.'); } return; }
    const K = this.K, s = this.seal, fit = s === 0 ? same(K, T1) : s === 1 ? same(K, I2) : !K[0][0] && !K[0][1] && (K[1][0] || K[1][1]);
    if (!fit) {
      this.s.no(); if (s === 0 && same(K, mul(MATS.R, MATS.S))) this.say('So close. That is RS: S first, then R. The other order makes a different key.'); else if (s === 2 && same(K, MATS.P)) this.say('Flat, but lying down. The slit stands up.'); else if (s === 2 && Math.abs(K[0][0] * K[1][1] - K[0][1] * K[1][0]) > 0) this.say('Too wide. This key still has area.'); else this.say('It doesn\'t fit. Compare your key with the outline on the door.'); return;
    }
    this.busy = true; this.s.win(); this.gems[s].material.color.set([COL.u, COL.v, COL.w][s]); const gl = glow([COL.u, COL.v, COL.w][s], 2.4, 0.9); gl.position.copy(this.gems[s].position); this.door.add(gl);
    if (s === 0) { this.learn('matrix product'); this.tell('Click. R first, then S: that key is SR.', 'S first would have given RS, a different key. Order matters.'); }
    if (s === 1) { this.learn('inverse'); this.tell('Back to I, the identity.', 'You undid the last step first. Socks go on before shoes, and shoes come off before socks.'); }
    if (s === 2) this.tell('The slit takes it. Every point of the old key went to that one vertical line.', 'P squashed a plane onto a line, so nothing can undo P.');
    this.e.wait(2.5).then(() => { this.busy = false; if (s === 2) this.open(); else { if (s === 1) { const p = this.arches.P; p.on = true; p.g.visible = true; p.g.scale.setScalar(0.01); this.e.tween(1.5, x => p.g.scale.setScalar(Math.max(0.01, x))); this.s.thud(); this.fire.material.opacity = 0.9; } this.next(s + 1); } });
  }
  open() {
    this.next(3); this.hand.visible = false; this.learn('singular'); this.s.rush(3); this.opened = true; this.hole.visible = false; this.ui.map(false); this.ui.read(''); this.e.tween(2.4, x => { this.leaf[0].position.x = -3.1 * x; this.leaf[1].position.x = 3.1 * x; });
    this.gateObj = wordGate(this, { center: new THREE.Vector3(0, 0, -45), yaw: 0, ask: 'A and B are invertible. What undoes AB?', options: [{ say: 'A⁻¹B⁻¹', why: 'AB does B first and A second. To undo it, start with A, the last thing done.' }, { say: 'B⁻¹A⁻¹', ok: true, why: 'Yes. Undo A first, because it was done last. Then undo B.' }, { say: 'Nothing. AB is singular.', why: 'A and B can each be undone, so doing both can be undone too.' }], done: () => this.g.finish(4) });
  }
  update(dt, t) {
    super.update(dt, t); const c = this.e.camera, h = this.hand; h.position.set(innerWidth < innerHeight ? 0.28 : 0.62, -0.34, -1.35).applyQuaternion(c.quaternion).add(c.position); h.quaternion.copy(c.quaternion); this.fire.scale.setScalar(1.5 + 0.2 * Math.sin(t * 7)); const l = new THREE.Vector3();
    for (const k in this.arches) { const a = this.arches[k]; l.copy(this.p.pos).applyMatrix4(a.inv); const z0 = this.prev[k]; this.prev[k] = l.z; if (!a.on || z0 === undefined || Math.abs(l.x) > 1.6 || Math.abs(l.z - z0) > 1.5) continue; if (z0 > 0 && l.z <= 0) this.pass(k, true); else if (z0 < 0 && l.z >= 0) this.pass(k, false); }
  }
  ok(x, z) {
    for (const [p, k] of this.pillars) if (this.arches[k].on && Math.hypot(x - p.x, z - p.z) < 0.5) return false; if (Math.hypot(x, z) < 0.8) return false;
    if (Math.hypot(x, z) < 18 && z > -16.9) return true; if (!this.opened) return false; return (Math.abs(x) < (z > -18.6 ? 2.6 : 4.1) && z <= -16.5 && z > -45) || Math.hypot(x, z + 44) < 13.5;
  }
}
