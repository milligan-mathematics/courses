// Chapter 7. A storm multiplies everything by A, including you. Two lines are never turned.
import { Level, THREE, COL, css, M, wordGate, minimap, app } from '../common.js';
import { Arrow, grid, glow, sign, tube, col, num, rng, dots, bake, merge, solid, at } from '../engine.js';

export const A = [[1.5, 1], [0.5, 1]], X1 = [2, 1], X2 = [-1, 1]; // A X1 = 2 X1, A X2 = (1/2) X2
const co = p => [(p[0] + p[1]) / 3, (2 * p[1] - p[0]) / 3], un = c => [2 * c[0] - c[1], c[0] + c[1]];
const flow = (p, t) => { const c = co(p); return un([c[0] * 2 ** t, c[1] * 2 ** -t]); }; // A to the power t
const ang = (p, q) => Math.abs(Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1])) * 180 / Math.PI, REACH = 13, CATCH = 6;
export default class extends Level {
  constructor(g) {
    super(g); this.speed = 6; this.eye = 1.8; this.chord = [34, 46, 53, 58, 61]; this.stage = 0; this.found = {}; this.calls = 0; this.start = { pos: M(1, -5), yaw: 0, pitch: -0.12 };
    this.sky = { top: 0x0b0d20, mid: 0x3a3f63, bot: 0x0a0c1a, fog: 0x2c3050, density: 0.012, aurora: 0.25, stars: 0.35, ca: 0x7f8cff, cb: 0xb79cff };
    const gr = this.gr = this.add(grid({ size: 260, unit: 1, fade: 34, alpha: 0.6, floor: 0x151a35, floorA: 0.95, colorA: 0x7f8cc8, colorB: 0x7f8cc8 })); this.every(() => gr.u.eye.value.copy(this.p.pos).setY(0));
    const post = new THREE.Mesh(merge([bake(at(new THREE.CylinderGeometry(0.1, 0.16, 2, 8), 0, 1, 0), 0x8a90b8), bake(at(new THREE.CylinderGeometry(0.5, 0.6, 0.16, 10), 0, 0.08, 0), 0x8a90b8)]), solid()); this.add(post); const l = this.add(glow(COL.white, 1.8, 0.9)); l.position.y = 2.2; const z = this.add(sign(['*0* never moves'], { size: 0.24, billboard: true })); z.position.y = 2.75;
    const r = this.r = rng(17); this.N = 850; this.fly = this.add(dots(this.N, { color: 0xffd9a0, size: 0.3, opacity: 0.9 })); this.fp = Array.from({ length: this.N }, () => this.spot(26)); this.fh = this.fp.map(() => 0.15 + 1.7 * r() ** 2);
    this.K = 150; this.cp = Array.from({ length: this.K }, () => this.spot(24)); const cg = bake(new THREE.OctahedronGeometry(0.28).scale(0.7, 1.7, 0.7).translate(0, 0.4, 0), 0x8f9be0); this.cr = this.add(new THREE.InstancedMesh(cg, solid(), this.K)); this.cr.frustumCulled = false; this.put(0);
    this.ax = this.add(new Arrow(COL.gold, { r: 0.07 })); this.aax = this.add(new Arrow(COL.v, { r: 0.07, ghost: true }));
    this.item({ pos: new THREE.Vector3(), always: true, when: () => !this.blowing && this.stage < 3 && this.ready, label: 'Let the storm blow: multiply by A', act: () => this.blow() });
  }
  spot(R) { const a = this.r() * 6.2832, q = 1.5 + R * Math.sqrt(this.r()); return [q * Math.cos(a), q * Math.sin(a)]; }
  put(t) { const m = new THREE.Matrix4(); this.fp.forEach((p, i) => { const q = t ? flow(p, t) : p; this.fly.p[3 * i] = q[0]; this.fly.p[3 * i + 1] = this.fh[i] + 0.7 * Math.sin(Math.PI * t) * (i % 5) / 4; this.fly.p[3 * i + 2] = -q[1]; }); this.fly.touch(); this.cp.forEach((p, i) => { const q = t ? flow(p, t) : p; m.makeRotationY(i + t * 5).setPosition(q[0], 0.25 * Math.sin(Math.PI * t), -q[1]); this.cr.setMatrixAt(i, m); }); this.cr.instanceMatrix.needsUpdate = true; }
  x() { return [this.p.pos.x, -this.p.pos.z]; }
  begin() {
    this.ready = true; minimap(this, 16, (c, m) => { const x = this.x(), y = app(A, x); for (const k in this.found) { const v = k === '1' ? X1 : X2; m.poly([[-20 * v[0], -20 * v[1]], [20 * v[0], 20 * v[1]]], { stroke: k === '1' ? '#ff8a3d' : '#3ddc97', w: 4, open: true }); } c.fillStyle = 'rgba(255,217,160,.55)'; for (let i = 0; i < this.N; i += 3) c.fillRect(m.X(this.fly.p[3 * i]) - 1, m.Y(-this.fly.p[3 * i + 2]) - 1, 2.5, 2.5); m.arrow(0, 0, ...y, 'rgba(57,198,220,.8)', 5); m.arrow(0, 0, ...x, '#ffc857', 6); m.me(...x); });
    this.tell('Hold on to something. Actually, there is nothing to hold on to.', 'This storm takes every *x* and moves it to A*x*. That includes you.'); this.goal('Let the storm blow once, and see what it does.', ['Press E anywhere.']);
  }
  read() {
    const x = this.x(), y = app(A, x), a = ang(x, y), r1 = v => col(...v.map(t => Math.round(t * 10) / 10)); if (Math.hypot(...x) < 0.3) { this.ui.read('You are very close to <b>0</b>, and A<b>0</b> = <b>0</b>. Move away from the center.'); return; }
    if (this.stage < 2) this.ui.read(`A = ${this.ui.html([{ m: A }])}<br><b class="g">x</b> = ${this.ui.html([r1(x)])} &nbsp; A<b>x</b> = <span class="v">${this.ui.html([r1(y)])}</span><br>the storm would turn you <span class="${a < CATCH ? 'good' : 'g'}">${Math.round(a)}°</span>`);
    else { const c = co(x), f = t => num(Math.round(t * 10) / 10); this.ui.read(`D = ${this.ui.html([{ m: [[2, 0], [0, 0.5]] }])}<br><b>x</b> = <span class="u">${f(c[0])}<b>x</b>₁</span> + <span class="w">${f(c[1])}<b>x</b>₂</span><br>A<b>x</b> = <span class="u">${f(2 * c[0])}<b>x</b>₁</span> + <span class="w">${f(c[1] / 2)}<b>x</b>₂</span>`); }
  }
  update(dt, t) {
    super.update(dt, t); if (this.stage > 2) { this.ax.visible = this.aax.visible = false; return; } const x = this.x(), y = app(A, x), h = 0.12; this.ax.set(new THREE.Vector3(0, h, 0), M(...x).setY(h)); if (this.blowing) this.aax.visible = false; else this.aax.set(new THREE.Vector3(0, h, 0), M(...y).setY(h)); if (this.ready) this.read();
  }
  blow() {
    let x = this.x(); const hit = this.stage === 1 && Math.hypot(...x) > 1 && ang(x, app(A, x)) < CATCH, c = co(x), k = Math.abs(c[0]) > Math.abs(c[1]) ? 1 : 2; if (hit) x = un(k === 1 ? [c[0], 0] : [0, c[1]]);
    this.blowing = true; this.e.frozen = true; this.lookWhileFrozen = true; this.calls++; this.s.rush(2.6, { to: 2600, vol: 0.5 }); this.s.thud(0.6); const p0 = this.p.pos.clone(), sky = this.e.sky.u, a0 = sky.aur.value, yaw0 = this.p.yaw, off = p0.distanceTo(M(...x)); void yaw0; void off;
    this.e.tween(2.1, q => { const y = flow(x, q), w = M(...y); this.p.pos.lerpVectors(p0, w, Math.min(1, q * 5)); if (q > 0.2) this.p.pos.copy(w); this.put(q); this.e.shake = Math.sin(Math.PI * q); sky.aur.value = a0 + 1.6 * Math.sin(Math.PI * q); this.gr.u.pulse.value = 60 * q; }, q => q * q * (3 - 2 * q)).then(() => {
      this.fp = this.fp.map(p => { const q = flow(p, 1); return Math.hypot(...q) > 42 ? this.spot(9) : q; }); this.cp = this.cp.map(p => { const q = flow(p, 1); return Math.hypot(...q) > 40 ? this.spot(9) : q; }); this.put(0); this.e.shake = 0; sky.aur.value = a0; this.gr.u.pulse.value = -1; this.blowing = false; this.after(hit ? k : 0);
    });
  }
  after(k) {
    const x = this.x(), r = Math.hypot(...x), c = co(x);
    if (this.stage === 2) { if (c[0] >= 12) { this.arrive(); return; } if (c[0] > 0 && r > REACH) { this.e.frozen = false; this.say(`${num(Math.round(c[0] * 10) / 10)} of *x*₁ now. Again!`); return; } if (Math.abs(c[0]) < 0.15) this.say('You are on the line that shrinks, so you have almost no *x*₁ to double. Step off it, toward the gate.'); if (c[0] < 0 && r > REACH) this.say('You are riding the same road the wrong way. The gate is on the other side of *0*.'); }
    const drift = () => { if (r < 1.4) { const p0 = this.p.pos.clone(), p1 = (r > 0.01 ? p0.clone() : M(1, -1)).setLength(2); this.e.tween(0.8, q => this.p.pos.lerpVectors(p0, p1, q)).then(() => { this.e.frozen = false; }); return; } if (r <= REACH - 1) { this.e.frozen = false; return; } const p0 = this.p.pos.clone(); this.e.tween(1.4, q => this.p.pos.copy(p0).multiplyScalar(1 + (6 / r - 1) * q)).then(() => { this.e.frozen = false; }); };
    if (this.stage === 0) { this.stage = 1; this.tell('It stretched you, turned you, and swept everything along with you.', 'Is there any place to stand where it doesn\'t turn you?'); this.goalFind(); }
    else if (k && !this.found[k]) this.line(k); else if (this.stage === 1 && k) this.say('You have this line already. There is one more, and it leans the other way.');
    else if (this.stage === 1 && this.calls === 4 && !this.found[1]) this.say('Look at the fireflies. After a few storms, where is everything going?');
    drift();
  }
  goalFind() { const n = Object.keys(this.found).length; this.goal(n ? 'One line found. Find the other one, and call the storm there.' : 'Find a line where the storm doesn\'t turn you, and call it there.', n ? (this.found[1] ? ['Watch the angle at the bottom left. It has to drop almost to 0.', 'The other line leans up and to the left on the map.', 'Stand near (−5, 5), then call the storm.'] : ['Step well off this line first. Then let the storm blow a few times and see where it takes you.', 'Stand near (8, 4), then call the storm.']) : ['The gold arrow is *x* and the blue one is A*x*. You want them to point the same way.', 'Let the storm blow a few times and see where everything ends up.', 'Stand near (8, 4), then call the storm.']); }
  line(k) {
    this.found[k] = true; this.s.win(); const v = k === 1 ? X1 : X2, c = k === 1 ? COL.u : COL.w, d = M(...v).setLength(90).setY(0.06); const tb = this.add(tube(new THREE.Vector3(0, 0.06, 0), d, c, 0.06)); this.e.tween(1.6, q => tb.setEnds(d.clone().multiplyScalar(-q).setY(0.06), d.clone().multiplyScalar(q).setY(0.06)));
    for (const s of [1, -1]) { const g = this.add(sign(k === 1 ? ['A*x*₁ = 2*x*₁'] : ['A*x*₂ = ½*x*₂'], { size: 0.38, billboard: true, color: css(c) })); g.position.copy(M(...v)).setLength(9 * s).setY(2.6); if (s < 0) g.position.y = 2.6; }
    this.learn('eigenvector'); if (k === 1) this.tell('No turn at all. The storm only pushed you straight out, to exactly twice as far.', 'On this line, multiplying by the matrix A is the same as multiplying by the number 2.'); else this.tell('No turn. This line pulls you straight in, to half as far.', 'On this line, A is just the number ½.');
    if (this.found[1] && this.found[2]) { this.learn('eigenvalue'); this.ready = false; this.e.wait(5).then(() => this.diag()); } else this.goalFind();
  }
  diag() {
    this.stage = 2; this.ready = true; this.s.rush(2); this.learn('diagonalization'); const a = [[1, 0], [0, 1]]; this.e.tween(3, q => { this.gr.setBasis([a[0][0] + (X1[0] - a[0][0]) * q, X1[1] * q], [X2[0] * q, 1 + (X2[1] - 1) * q]); this.gr.u.ca.value.lerpColors(new THREE.Color(0x7f8cc8), new THREE.Color(COL.u), q); this.gr.u.cb.value.lerpColors(new THREE.Color(0x7f8cc8), new THREE.Color(COL.w), q); });
    this.tell('Now measure with the two special lines instead of x and y.', 'In this grid the storm is easy to read: double the first number, halve the second.'); const s = this.star = this.add(glow(COL.gold, 14, 1)); s.position.copy(M(34, 17)).y = 8; this.bm = this.add(tube(M(34, 17), M(34, 17).setY(30), COL.gold, 0.08, 0.5));
    this.goal('The gate is far beyond where you can walk. Let the storm take you.', ['The gate is far out along the line of *x*₁. Which line grows?', 'Stand anywhere on the gold star\'s side of *0*, and call the storm again and again.', 'Each storm doubles the *x*₁ part and halves the *x*₂ part. Start near (4, 2) and call it three times.']);
  }
  arrive() {
    this.stage = 3; this.e.shake = 0; this.learn('dominant eigenvalue'); this.ui.map(false); this.ui.read(''); this.tell('The *x*₂ part shrank to almost nothing, and the *x*₁ part carried you here.', 'It hardly mattered where you started. The biggest eigenvalue wins.'); this.group.remove(this.star, this.bm);
    const dir = M(...X1).normalize(), c = this.c = M(...X1).multiplyScalar(17), p0 = this.p.pos.clone(), p1 = c.clone().addScaledVector(dir, -11), yaw = Math.atan2(-dir.x, -dir.z), y0 = this.p.yaw, dy = Math.atan2(Math.sin(yaw - y0), Math.cos(yaw - y0)), t0 = this.p.pitch;
    this.gateObj = wordGate(this, { center: c, yaw, ask: 'A*v* = 5*v*, and *v* is not *0*. So ...', options: [{ say: '5 is an eigenvector with eigenvalue *v*', why: 'The other way around. The vector is the eigenvector, and the number is the eigenvalue.' }, { say: '*v* is in null A', why: 'That would mean A*v* = *0*, but here A*v* = 5*v*, which is not *0*.' }, { say: '*v* is an eigenvector with eigenvalue 5', ok: true, why: 'Yes. A keeps *v* on its own line and stretches it by 5.' }], done: () => this.g.finish(7) });
    this.e.tween(1.6, q => { this.p.pos.lerpVectors(p0, p1, q); this.p.yaw = y0 + dy * q; this.p.pitch = t0 + (0.12 - t0) * q; }).then(() => { this.e.frozen = false; });
  }
  ok(x, z) { if (this.c) return Math.hypot(x - this.c.x, z - this.c.z) < 14; const r = Math.hypot(x, z); return r <= Math.max(REACH, Math.hypot(this.p.pos.x, this.p.pos.z)) && r > Math.min(0.35, Math.hypot(this.p.pos.x, this.p.pos.z)); }
}
