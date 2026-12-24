// Chapter 7. A storm multiplies everything by A, including you. Two lines are never turned.
import { Level, THREE, COL, css, M, wordGate, minimap, app, stone, pick, int } from '../common.js';
import { Arrow, grid, glow, sign, tube, col, num, rng, dots, bake, merge, solid, at } from '../engine.js';

export const A = [[1.5, 1], [0.5, 1]], X1 = [2, 1], X2 = [-1, 1]; // A X1 = 2 X1, A X2 = (1/2) X2
const co = p => [(p[0] + p[1]) / 3, (2 * p[1] - p[0]) / 3], un = c => [2 * c[0] - c[1], c[0] + c[1]];
const flow = (p, t) => { const c = co(p); return un([c[0] * 2 ** t, c[1] * 2 ** -t]); }; // A to the power t
const ang = (p, q) => Math.abs(Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1])) * 180 / Math.PI, REACH = 13, CATCH = 6;
// Practice storms. lines: [{ v, l }] are the eigenvector directions with their eigenvalues (none for a rotation, one for a shear).
const mix = (a, b, la, lb) => { const d = a[0] * b[1] - a[1] * b[0]; return [[(la * a[0] * b[1] - lb * b[0] * a[1]) / d, (lb - la) * a[0] * b[0] / d], [(la - lb) * a[1] * b[1] / d, (lb * a[0] * b[1] - la * b[0] * a[1]) / d]]; };
export function gen(tier, r, k) {
  const count = tier > 1 && k % 2 === 0, V = () => pick(r, tier === 1 ? [[1, 0], [0, 1], [1, 1], [-1, 1], [2, 1], [1, 2]] : [[1, 1], [-1, 1], [2, 1], [1, 2], [-2, 1], [-1, 2], [3, 1], [1, 3], [1, 0], [0, 1]]);
  for (;;) {
    const a = V(), b = V(), d = a[0] * b[1] - a[1] * b[0], n = count ? pick(r, [0, 1, 2]) : 2; let A, lines;
    if (n === 2) { const la = pick(r, tier === 1 ? [2, 1.5, 3] : [2, 3, -1, 1, -2]), lb = pick(r, tier === 1 ? [0.5, 1] : [1, -1, 2, 0, 3, -2]); if (!d || la === lb) continue; A = mix(a, b, la, lb); lines = [{ v: a, l: la }, { v: b, l: lb }]; }
    if (n === 1) { const l = pick(r, [1, 2, -1]), s = pick(r, [1, -1]); A = [[l - s * a[0] * a[1], s * a[0] * a[0]], [-s * a[1] * a[1], l + s * a[0] * a[1]]]; lines = [{ v: a, l }]; }
    if (n === 0) { A = [[int(r, -2, 2), int(r, -2, 2)], [int(r, -2, 2), int(r, -2, 2)]]; if ((A[0][0] - A[1][1]) ** 2 + 4 * A[0][1] * A[1][0] >= 0) continue; lines = []; }
    const f = A.flat().map(x => x || 0); if (f.some(x => Math.abs(x) > 5 || (x * 2) % 1) || (tier > 1 && f.some(x => x % 1)) || (tier > 1 && n === 2 && f.filter(x => !x).length > 1)) continue; return { kind: count ? 'count' : 'lines', A: [f.slice(0, 2), f.slice(2)], lines, blind: tier === 3 };
  }
}
export function valid(p) { const [[a, b], [c, d]] = p.A, D = (a - d) ** 2 + 4 * b * c, n = D < -1e-9 ? 0 : D > 1e-9 ? 2 : 1; return n === p.lines.length && p.lines.every(({ v, l }) => app(p.A, v).every((x, i) => Math.abs(x - l * v[i]) < 1e-9)); }
export default class extends Level {
  constructor(g) {
    super(g); this.A = A; this.flow = flow; this.speed = 6; this.eye = 1.8; this.chord = [34, 46, 53, 58, 61]; this.stage = 0; this.found = {}; this.calls = 0; this.start = { pos: M(1, -5), yaw: 0, pitch: -0.12 };
    this.sky = { top: 0x0b0d20, mid: 0x3a3f63, bot: 0x0a0c1a, fog: 0x2c3050, density: 0.012, aurora: 0.25, stars: 0.35, ca: 0x7f8cff, cb: 0xb79cff };
    const gr = this.gr = this.add(grid({ size: 260, unit: 1, fade: 34, alpha: 0.6, floor: 0x151a35, floorA: 0.95, colorA: 0x7f8cc8, colorB: 0x7f8cc8 })); this.every(() => gr.u.eye.value.copy(this.p.pos).setY(0));
    const post = new THREE.Mesh(merge([bake(at(new THREE.CylinderGeometry(0.1, 0.16, 2, 8), 0, 1, 0), 0x8a90b8), bake(at(new THREE.CylinderGeometry(0.5, 0.6, 0.16, 10), 0, 0.08, 0), 0x8a90b8)]), solid()); this.add(post); const l = this.add(glow(COL.white, 1.8, 0.9)); l.position.y = 2.2; const z = this.add(sign(['*0* never moves'], { size: 0.24, billboard: true })); z.position.y = 2.75;
    const r = this.r = rng(17); this.N = 850; this.fly = this.add(dots(this.N, { color: 0xffd9a0, size: 0.3, opacity: 0.9 })); this.fp = Array.from({ length: this.N }, () => this.spot(26)); this.fh = this.fp.map(() => 0.15 + 1.7 * r() ** 2);
    this.K = 150; this.cp = Array.from({ length: this.K }, () => this.spot(24)); const cg = bake(new THREE.OctahedronGeometry(0.28).scale(0.7, 1.7, 0.7).translate(0, 0.4, 0), 0x8f9be0); this.cr = this.add(new THREE.InstancedMesh(cg, solid(), this.K)); this.cr.frustumCulled = false; this.put(0);
    this.ax = this.add(new Arrow(COL.gold, { r: 0.07 })); this.aax = this.add(new Arrow(COL.v, { r: 0.07, ghost: true }));
    this.item({ pos: new THREE.Vector3(), always: true, when: () => !this.blowing && this.stage < 3 && this.ready, label: 'Let the storm blow: multiply by A', act: () => this.blow() });
  }
  spot(R) { const a = this.r() * 6.2832, q = 1.5 + R * Math.sqrt(this.r()); return [q * Math.cos(a), q * Math.sin(a)]; }
  put(t) { const m = new THREE.Matrix4(); this.fp.forEach((p, i) => { const q = t ? this.flow(p, t) : p; this.fly.p[3 * i] = q[0]; this.fly.p[3 * i + 1] = this.fh[i] + 0.7 * Math.sin(Math.PI * t) * (i % 5) / 4; this.fly.p[3 * i + 2] = -q[1]; }); this.fly.touch(); this.cp.forEach((p, i) => { const q = t ? this.flow(p, t) : p; m.makeRotationY(i + t * 5).setPosition(q[0], 0.25 * Math.sin(Math.PI * t), -q[1]); this.cr.setMatrixAt(i, m); }); this.cr.instanceMatrix.needsUpdate = true; }
  x() { return [this.p.pos.x, -this.p.pos.z]; }
  begin() {
    this.ready = true; minimap(this, 16, (c, m) => { const x = this.x(), y = app(this.A, x); if (this.q) this.q.lines.forEach((L, i) => this.got.has(i) && m.poly([[-20 * L.v[0], -20 * L.v[1]], [20 * L.v[0], 20 * L.v[1]]], { stroke: i ? '#3ddc97' : '#ff8a3d', w: 4, open: true })); else for (const k in this.found) { const v = k === '1' ? X1 : X2; m.poly([[-20 * v[0], -20 * v[1]], [20 * v[0], 20 * v[1]]], { stroke: k === '1' ? '#ff8a3d' : '#3ddc97', w: 4, open: true }); } c.fillStyle = 'rgba(255,217,160,.55)'; for (let i = 0; i < this.N; i += 3) c.fillRect(m.X(this.fly.p[3 * i]) - 1, m.Y(-this.fly.p[3 * i + 2]) - 1, 2.5, 2.5); m.arrow(0, 0, ...y, 'rgba(57,198,220,.8)', 5); m.arrow(0, 0, ...x, '#ffc857', 6); m.me(...x); });
    if (this.tier) { this.practice({ gen, load: p => this.load(p) }); return; }
    this.tell('Hold on to something. Actually, there is nothing to hold on to.', 'This storm takes every *x* and moves it to A*x*. That includes you.'); this.goal('Let the storm blow once, and see what it does.', ['Press E anywhere.']);
  }
  // ---- practice ----
  load(p) {
    this.q = p; this.A = p.A; this.flow = (x, t) => { const y = app(p.A, x); return x.map((v, i) => v + (y[i] - v) * t); }; this.got = new Set(); this.stage = 1; this.blowing = false; this.ready = true; this.p.pos.copy(M(1, -5)); this.p.yaw = 0; this.p.pitch = -0.12; this.fp = this.fp.map(() => this.spot(26)); this.cp = this.cp.map(() => this.spot(24)); this.put(0);
    const names = p.lines.map(L => `(${L.v.map(num).join(', ')}) with λ = ${num(L.l)}`).join(', and '), tr = p.A[0][0] + p.A[1][1], de = p.A[0][0] * p.A[1][1] - p.A[0][1] * p.A[1][0], poly = 'x²' + (tr ? ` ${tr > 0 ? '−' : '+'} ${Math.abs(tr) === 1 ? '' : num(Math.abs(tr))}x` : '') + (de ? ` ${de < 0 ? '−' : '+'} ${num(Math.abs(de))}` : '');
    if (p.kind === 'lines') this.goal(p.blind ? 'Find both eigenvector lines and call the storm on each. No angles this time.' : 'Find both lines the storm keeps you on, and call it on each one. Being flipped through *0* is fine.', [`The eigenvalues are the roots of ${poly}.`, `They are ${p.lines.map(L => num(L.l)).join(' and ')}. For each one, row-reduce λI − A to get the line.`, `Eigenvectors: ${names}.`]);
    else { this.goal('How many lines does this storm leave alone? None, one, or two?', [`Look for real roots of ${poly}.`, 'Two different real roots give two lines. A repeated root can give only one. No real roots, no lines.', p.lines.length ? `Eigenvectors: ${names}.` : 'There are no real eigenvalues, so every arrow gets turned.']); [['None', 0], ['One line', 1], ['Two lines', 2]].forEach(([t, n], i) => stone(this, M(-4 + 4 * i, 4.5), t, () => { if (n === p.lines.length) this.solved(n ? `Right. ${names}.` : 'Right. There are no real eigenvalues, so everything gets turned.', 4); else { this.s.no(); this.slip(); this.say('That isn\'t it. Call the storm a few more times, or check the characteristic polynomial.'); } }, { label: t, color: 0x6f78a8 })); }
  }
  hitLine(x) { let b = -1, best = this.q.blind ? 9 : CATCH; this.q.lines.forEach((L, i) => { const a = ang(x, L.v), t = Math.min(a, 180 - a); if (t < best) { best = t; b = i; } }); return b; }
  afterPractice(i) {
    const p = this.q, x = this.x(), r = Math.hypot(...x); if (i >= 0 && p.kind === 'lines' && !this.got.has(i)) { this.got.add(i); const L = p.lines[i], c = i ? COL.w : COL.u, d = M(...L.v).setLength(90).setY(0.06); this.add(tube(d.clone().multiplyScalar(-1).setY(0.06), d, c, 0.06)); this.s.win(); if (this.got.size === 2) this.solved(`Both found: ${p.lines.map(q => `(${q.v.map(num).join(', ')}) with λ = ${num(q.l)}`).join(', and ')}.`, 4); else this.say(`That is one. (${L.v.map(num).join(', ')}) is an eigenvector with eigenvalue ${num(L.l)}. Now the other.`); }
    else if (i < 0 && p.kind === 'lines' && p.blind) { this.slip(); this.say('It took you off your line. Work out the eigenvectors first, then stand on one.'); }
    else if (i < 0 && p.kind === 'lines' && !p.blind) this.say('It moved you off your line. Stand where the angle is as close to 0° as you can get it.');
    if (r > REACH - 1 || r < 1.4) { const p0 = this.p.pos.clone(), to = (r > 0.01 ? p0.clone() : M(1, -1)).setLength(r < 1.4 ? 2 : 6); this.e.tween(1.1, q => this.p.pos.lerpVectors(p0, to, q)).then(() => { this.e.frozen = false; }); } else this.e.frozen = false;
  }
  read() {
    const x = this.x(), y = app(this.A, x), a = ang(x, y), r1 = v => col(...v.map(t => Math.round(t * 10) / 10)); if (Math.hypot(...x) < 0.3) { this.ui.read('You are very close to <b>0</b>, and A<b>0</b> = <b>0</b>. Move away from the center.'); return; }
    if (this.q?.blind) { this.ui.read(`A = ${this.ui.html([{ m: this.A }])}<br><b class="g">x</b> = ${this.ui.html([r1(x)])}`); return; }
    if (this.stage < 2) this.ui.read(`A = ${this.ui.html([{ m: this.A }])}<br><b class="g">x</b> = ${this.ui.html([r1(x)])} &nbsp; A<b>x</b> = <span class="v">${this.ui.html([r1(y)])}</span><br>${this.q ? 'A<b>x</b> is off your line by' : 'the storm would turn you'} <span class="${(this.q ? this.hitLine(x) >= 0 : a < CATCH) ? 'good' : 'g'}">${Math.round(this.q ? Math.min(a, 180 - a) : a)}°</span>`);
    else { const c = co(x), f = t => num(Math.round(t * 10) / 10); this.ui.read(`D = ${this.ui.html([{ m: [[2, 0], [0, 0.5]] }])}<br><b>x</b> = <span class="u">${f(c[0])}<b>x</b>₁</span> + <span class="w">${f(c[1])}<b>x</b>₂</span><br>A<b>x</b> = <span class="u">${f(2 * c[0])}<b>x</b>₁</span> + <span class="w">${f(c[1] / 2)}<b>x</b>₂</span>`); }
  }
  update(dt, t) {
    super.update(dt, t); if (this.stage > 2) { this.ax.visible = this.aax.visible = false; return; } const x = this.x(), y = app(this.A, x), h = 0.12; this.ax.set(new THREE.Vector3(0, h, 0), M(...x).setY(h)); if (this.blowing || this.q?.blind) this.aax.visible = false; else this.aax.set(new THREE.Vector3(0, h, 0), M(...y).setY(h)); if (this.ready) this.read();
  }
  blow() {
    if (this.T?.done) return; let x = this.x(); const pi = this.q ? this.hitLine(x) : -1; const hit = !this.q && this.stage === 1 && Math.hypot(...x) > 1 && ang(x, app(A, x)) < CATCH, c = co(x), k = Math.abs(c[0]) > Math.abs(c[1]) ? 1 : 2; if (hit) x = un(k === 1 ? [c[0], 0] : [0, c[1]]); if (pi >= 0) { const v = this.q.lines[pi].v, s = (x[0] * v[0] + x[1] * v[1]) / (v[0] ** 2 + v[1] ** 2); x = v.map(t => t * s); }
    this.blowing = true; this.e.frozen = true; this.lookWhileFrozen = true; this.calls++; this.s.rush(2.6, { to: 2600, vol: 0.5 }); this.s.thud(0.6); const p0 = this.p.pos.clone(), sky = this.e.sky.u, a0 = sky.aur.value, yaw0 = this.p.yaw, off = p0.distanceTo(M(...x)); void yaw0; void off;
    this.e.tween(2.1, q => { const y = this.flow(x, q), w = M(...y); this.p.pos.lerpVectors(p0, w, Math.min(1, q * 5)); if (q > 0.2) this.p.pos.copy(w); this.put(q); this.e.shake = Math.sin(Math.PI * q); sky.aur.value = a0 + 1.6 * Math.sin(Math.PI * q); this.gr.u.pulse.value = 60 * q; }, q => q * q * (3 - 2 * q)).then(() => {
      this.fp = this.fp.map(p => { const q = this.flow(p, 1); return Math.hypot(...q) > 42 ? this.spot(9) : q; }); this.cp = this.cp.map(p => { const q = this.flow(p, 1); return Math.hypot(...q) > 40 ? this.spot(9) : q; }); this.put(0); this.e.shake = 0; sky.aur.value = a0; this.gr.u.pulse.value = -1; this.blowing = false; if (this.q) this.afterPractice(pi); else this.after(hit ? k : 0);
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
