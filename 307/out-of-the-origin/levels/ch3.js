// Chapter 3. Drag the two axis arrows and the whole world follows: the columns of a matrix, live.
import { Level, THREE, COL, css, M, wordGate, treeGeo, minimap, F_SHAPE, app, same } from '../common.js';
import { Arrow, grid, glow, glowMat, sign, col, num, rng, bake, merge, solid, at, clamp } from '../engine.js';

const U = 4, det = A => A[0][0] * A[1][1] - A[0][1] * A[1][0];
export const TARGETS = [[[2, 0], [0, 1]], [[0, -1], [1, 0]], [[0, 1], [1, 0]]];
const m4 = A => new THREE.Matrix4().set(A[0][0], 0, -A[0][1], 0, 0, 1, 0, 0, -A[1][0], 0, A[1][1], 0, 0, 0, 0, 1);
export default class extends Level {
  constructor(g) {
    super(g); this.speed = 8; this.eye = 3.3; this.chord = [43, 55, 59, 62, 66]; this.A = [[1, 0], [0, 1]]; this.held = -1; this.stage = -1;
    this.sky = { top: 0x1c3a78, mid: 0xf0a878, bot: 0x31406e, fog: 0xb58a88, density: 0.0075, sun: 1.1, stars: 0.25 }; this.start = { pos: M(0.6, -2.3, 0, U), yaw: 0, pitch: -0.22 };
    const W = this.W = this.add(new THREE.Group()); W.matrixAutoUpdate = false; const r = rng(11);
    const gr = this.gr = grid({ size: 200, unit: U, fade: 55, alpha: 0.95, floor: 0x24324f, floorA: 0.9 }); gr.position.y = 0; W.add(gr);
    const sh = new THREE.Shape(F_SHAPE.map(p => new THREE.Vector2(p[0] * U, p[1] * U))), F = new THREE.ExtrudeGeometry(sh, { depth: 0.9, bevelEnabled: false }).rotateX(-Math.PI / 2); W.add(new THREE.Mesh(bake(F, 0xff9d5c), solid()));
    const sq = this.sq = new THREE.Mesh(new THREE.PlaneGeometry(U, U).rotateX(-Math.PI / 2).translate(U / 2, 0.05, -U / 2), glowMat(COL.gold, 0.3, { side: THREE.DoubleSide })); W.add(sq);
    const spots = []; for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) { if (Math.abs(x) < 3 && Math.abs(y) < 3) continue; if (y < -3 && Math.abs(x) < 5) continue; if ((x + y) % 2 === 0 && x * x + y * y < 75) spots.push([x, y]); }
    const inst = (geo, list, j) => { const o = new THREE.InstancedMesh(geo, solid(), list.length), m = new THREE.Matrix4(); list.forEach((p, i) => { const s = 0.9 + 0.7 * r(); m.makeScale(s, s, s).setPosition(p[0] * U + (r() - 0.5) * j, 0, -p[1] * U + (r() - 0.5) * j); o.setMatrixAt(i, m); }); o.frustumCulled = false; W.add(o); return o; };
    inst(treeGeo(1.3, 0x3f9a78), spots.filter((_, i) => i % 3), 0.8);
    const house = merge([bake(at(new THREE.BoxGeometry(2, 1.5, 2), 0, 0.75, 0), 0xf0dcc0), bake(at(new THREE.ConeGeometry(1.75, 1.2, 4), 0, 2.1, 0, Math.PI / 4), 0xb8543a)]); inst(house, spots.filter((_, i) => i % 3 === 0), 0.4);
    this.ghost = this.add(new THREE.Group()); this.ghost.matrixAutoUpdate = false; const pts = F_SHAPE.concat([F_SHAPE[0]]); const parts = []; // the outline to match, as thin glowing walls
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) * U, g2 = new THREE.PlaneGeometry(L, 1.5).translate(L / 2, 0.75, 0).rotateY(Math.atan2(b[1] - a[1], b[0] - a[0])); g2.translate(a[0] * U, 0, -a[1] * U); parts.push(g2); }
    this.gmat = glowMat(COL.white, 0.34, { side: THREE.DoubleSide }); parts.forEach(p => this.ghost.add(new THREE.Mesh(p, this.gmat))); this.ghost.visible = false;
    this.ar = [0, 1].map(i => this.add(new Arrow([COL.u, COL.v][i], { r: 0.13 }))); this.tag = [0, 1].map(i => { const s = this.add(sign([`T(*e*${'₁₂'[i]})`], { size: 0.36, billboard: true, color: css([COL.u, COL.v][i]) })); return s; });
    const grab = i => { this.held = i; this.s.note(60 + 5 * i); }, both = () => this.tip(0).distanceTo(this.tip(1)) < 1.2; // when the tips sit together, E takes one and Q the other
    [0, 1].forEach(i => this.item({ pos: () => this.tip(i).setY(1.2), r: 7, when: () => this.held < 0 && this.stage >= 0 && !(i && both()), label: [`Grab T(*e*${'₁₂'[i]})`], act: () => grab(i), labelQ: () => !i && both() ? ['Grab T(*e*₂)'] : '', get actQ() { return !i && both() ? () => grab(1) : null; } }));
    this.item({ pos: new THREE.Vector3(), always: true, when: () => this.held >= 0, label: 'Let go', act: () => this.letGo() }); this.apply();
  }
  tip(i) { return M(this.A[0][i], this.A[1][i], 0, U); }
  begin() {
    minimap(this, 3.6, (c, m) => {
      const F = A => F_SHAPE.map(p => app(A, p)); c.globalAlpha = 0.35; for (let i = -3; i <= 3; i++) { m.poly([app(this.A, [i, -9]), app(this.A, [i, 9])], { stroke: '#5cd5e8', w: 1, open: true }); m.poly([app(this.A, [-9, i]), app(this.A, [9, i])], { stroke: '#ffa364', w: 1, open: true }); } c.globalAlpha = 1;
      m.poly([[0, 0], [1, 0], [1, 1], [0, 1]].map(p => app(this.A, p)), { fill: 'rgba(255,200,87,.35)' }); m.poly(F(this.A), { fill: 'rgba(255,140,70,.8)' }); if (this.ghost.visible) m.poly(F(TARGETS[this.stage]), { stroke: '#fff', w: 3, dash: [8, 6] });
      m.arrow(0, 0, this.A[0][0], this.A[1][0], '#ff8a3d', 6); m.arrow(0, 0, this.A[0][1], this.A[1][1], '#39c6dc', 6); m.me(this.p.pos.x / U, -this.p.pos.z / U);
    });
    this.tell('You have grown a little, so you can see.', 'Two arrows hold this world in place. Take hold of one.'); this.next(0);
  }
  apply() {
    this.W.matrix.copy(m4(this.A)); this.W.matrixWorldNeedsUpdate = true; const o = new THREE.Vector3(0, 0.15, 0); [0, 1].forEach(i => { const t = this.tip(i); this.ar[i].set(o, t.clone().setY(0.15)); this.tag[i].position.copy(t).setY(1.5 + 0.6 * i); });
    const d = det(this.A); this.sq.material.color.set(d < -1e-6 ? COL.violet : COL.gold);
    const A = this.A.map(r => r.map(x => Math.round(x * 100) / 100)), D = Math.round(d * 100) / 100, showDet = this.stage >= 2 || this.g.save.words.includes('determinant');
    this.ui.read(`A = ${this.ui.html([{ m: A }])}${showDet ? `<br>det A = <span class="${d < 0 ? 'u' : 'g'}"><b>${num(D)}</b></span>` : ''}<div class="sub">First column: where <b>e</b>₁ went. Second column: where <b>e</b>₂ went.</div>`);
  }
  update(dt, t) {
    super.update(dt, t); this.gr.u.eye.value.copy(this.p.pos).setY(0); this.gmat.opacity = 0.3 + 0.1 * Math.sin(t * 3);
    if (this.held >= 0) { const f = this.p.pos.clone().add(new THREE.Vector3(-Math.sin(this.p.yaw), 0, -Math.cos(this.p.yaw)).multiplyScalar(4.2)), L = Math.min(1, 3.2 * U / f.length()), i = this.held, k = 1 - Math.exp(-dt * 12); this.A[0][i] += (f.x * L / U - this.A[0][i]) * k; this.A[1][i] += (-f.z * L / U - this.A[1][i]) * k; this.apply(); }
  }
  set(B, dur = 0.35) { const a = this.A.map(r => r.slice()); return this.e.tween(dur, x => { this.A = a.map((r, i) => r.map((v, j) => v + (B[i][j] - v) * x)); this.apply(); }); }
  letGo() {
    this.held = -1; const B = this.A.map(r => r.map(x => Math.round(x * 2) / 2 || 0)); this.s.thud(0.25); if (!this.moved) { this.moved = true; this.learn('linear transformation'); this.say('Every tree and every house moved, and you only touched one arrow.'); }
    this.set(B).then(() => this.check());
  }
  check() {
    const d = det(this.A), s = this.stage; if (this.held >= 0 || this.busy) return;
    if (s < 3) { if (same(this.A, TARGETS[s])) this.win(); else if (s === 2 && same(this.A, TARGETS[1])) this.say('Look at the outline again. No turn will make it. It has to flip over.'); return; }
    if (s === 3) { if (Math.abs(d - 3) < 1e-6) this.win(); else if (Math.abs(d + 3) < 1e-6) this.say('The size is right, but your square is flipped over. That is −3.'); else this.say(`Area factor ${num(d)}. You want 3.`); return; }
    if (Math.abs(d) < 1e-6) { if (this.A[0].concat(this.A[1]).every(x => x === 0)) this.say('Both arrows are at zero, so the whole world is one point. Too far! Leave a line.'); else if ([0, 1].some(j => !this.A[0][j] && !this.A[1][j])) this.say('That works, but one arrow vanished. Do it with both arrows still showing.'); else this.win(); }
  }
  win() {
    this.busy = true; this.s.win(); const s = this.stage;
    if (s === 0) { this.learn('matrix of T'); this.tell('That fits. T(*e*₁) = (2, 0) and T(*e*₂) = (0, 1), and those are the columns.', 'You never moved a single tree yourself. Two arrows decide everything.'); }
    if (s === 1) this.tell('A quarter turn. *e*₁ went to (0, 1), and *e*₂ went to (−1, 0).', 'So that is the matrix of the turn. Nothing to memorize.');
    if (s === 2) { this.learn('determinant'); this.tell('The world flipped over, like a page held up to the light. The gold square turned violet.', 'Same size, other side: the determinant is −1.'); }
    if (s === 3) this.tell('Any square tile in this world now covers three times as much ground, and so does every other shape.');
    if (s === 4) { // step back so the whole flattened world is in view
      const a = this.A, k = Math.hypot(a[0][0], a[1][0]) > Math.hypot(a[0][1], a[1][1]) ? 0 : 1, l = M(a[0][k], a[1][k]).normalize(), n = new THREE.Vector3(-l.z, 0, l.x), sd = Math.sign(n.dot(this.p.pos)) || 1, p0 = this.p.pos.clone(), p1 = n.clone().multiplyScalar(17 * sd), f = n.multiplyScalar(-sd), y0 = this.p.yaw, y1 = Math.atan2(-f.x, -f.z), dy = Math.atan2(Math.sin(y1 - y0), Math.cos(y1 - y0)), t0 = this.p.pitch; this.e.frozen = true;
      this.e.tween(2.4, x => { this.p.pos.lerpVectors(p0, p1, x); this.p.yaw = y0 + dy * x; this.p.pitch = t0 + (0.02 - t0) * x; }).then(() => { this.e.frozen = false; });
      this.learn('rank'); this.tell('Everything is on one line. Two dimensions went in, and one came out.', 'The gold square has no area left, so det A = 0. You can\'t unflatten a pancake.'); }
    this.e.wait(s === 4 ? 7 : 3).then(() => { this.busy = false; if (s === 4) this.gate(); else this.next(s + 1); });
  }
  next(s) {
    this.stage = s; this.ghost.visible = s < 3; if (s < 3) { this.ghost.matrix.copy(m4(TARGETS[s])); this.ghost.matrixWorldNeedsUpdate = true; } this.apply();
    const t = [['Move the arrows until the orange F fills the white outline.', ['Walk to the tip of an arrow and press E. Walk to carry it, then press E to let go.', 'The outline is twice as wide and just as tall.', 'Put T(*e*₁) at (2, 0) and leave T(*e*₂) at (0, 1).']],
      ['The outline moved. Follow it with both arrows.', ['The bottom edge of the F lies along T(*e*₁), and its tall side lies along T(*e*₂).', 'The F has turned a quarter turn counterclockwise.', 'T(*e*₁) = (0, 1) and T(*e*₂) = (−1, 0).']],
      ['One more outline. This one is different.', ['Can you turn the F to fit? Look at which way its arms point.', 'It is a reflection across the line y = x.', 'T(*e*₁) = (0, 1) and T(*e*₂) = (1, 0).']],
      ['Make a world where every area is 3 times as big: det A = 3.', ['There are many ways. The gold square needs area 3.', 'Try a rectangle: one arrow at length 3, or 1.5 and 2.', 'T(*e*₁) = (3, 0) and T(*e*₂) = (0, 1).']],
      ['Now flatten the world. Make det A = 0 with both arrows still showing.', ['The gold square needs to have no area at all.', 'Put both arrows on the same line.', 'For example, T(*e*₁) = (1, 0) and T(*e*₂) = (2, 0).']]][s]; this.goal(...t);
    if (s === 3) this.say('No outline this time. Only a number.', { now: false }); if (s === 4) this.say('One last thing you can do to a world.', { now: false });
  }
  gate() {
    this.stage = -1; this.ui.map(false); this.ui.read(''); this.set([[1, 0], [0, 1]], 2.4).then(() => this.ui.read('')); this.say('There. Good as new, because this time you kept a copy. Turn toward the gate.'); this.s.rush(2);
    this.gateObj = wordGate(this, { center: M(0, -5.4, 0, U), yaw: Math.PI, ask: ['T is linear, T(*e*₁) = ', col(3, 1), ' and T(*e*₂) = ', col(2, 0), '.\nThe matrix of T is ...'], options: [
      { say: [{ m: [[3, 1], [2, 0]] }], why: 'Those are the outputs written as rows. They belong in the columns.' }, { say: [{ m: [[2, 3], [0, 1]] }], why: 'Right columns, wrong order. T(*e*₁) comes first.' }, { say: [{ m: [[3, 2], [1, 0]] }], ok: true, why: 'Yes. See where the axes go, and make those the columns.' }], done: () => this.g.finish(3) });
    this.say('The gate is behind you if you can\'t see it.', { now: false });
  }
  ok(x, z) { return Math.hypot(x, z) < 34; }
}
