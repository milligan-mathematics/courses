// Chapter 2. Bridges built tip to tail: a bridge lands when a linear combination of the vectors equals the target.
import { Level, THREE, COL, css, M, wordGate, island, treeGeo, pedestal } from '../common.js';
import { Arrow, glow, sign, tube, col, num, rng, bake, merge, solid, at, dots } from '../engine.js';

const U = 3, R = 5.2, CEN = [[0, 0, 0], [4, 5, 0], [7, 10, 2], [10, 14, 2]], C3 = [COL.u, COL.v, COL.w], CL = ['u', 'v', 'w'], VAR = ['a', 'b', 'c'];
const P = a => M(a[0], a[1], a[2] ?? 0, U);
export const PUZZLES = [
  { vecs: [[2, 1], [-1, 1]], b: [4, 5] },
  { vecs: [[2, 1, 0], [0, 1, 1], [1, -1, 0]], b: [3, 5, 2] },
  { vecs: [[2, 1], [-4, -2], [-1, 2]], b: [3, 4] },
];
export default class extends Level {
  constructor(g) {
    super(g); this.speed = 6.5; this.eye = 1.7; this.chord = [41, 53, 60, 64];
    this.sky = { top: 0x101f4d, mid: 0xd98a6a, bot: 0x2a2450, fog: 0x8a6a80, density: 0.009, sun: 1, stars: 0.5 };
    this.segs = []; this.arrows = []; this.k = 0; this.n = [0, 0, 0]; const r = rng(5);
    CEN.forEach((c, i) => { const s = this.add(island(R, { seed: i + 2, top: [0x5fa572, 0x6fae6a, 0x8aa85e, 0x5fa58c][i] })); s.position.copy(P(c)); });
    const trees = new THREE.InstancedMesh(treeGeo(1), solid(), 14), m = new THREE.Matrix4(); let i = 0;
    CEN.forEach((c, k) => { for (let j = 0; j < (k < 2 ? 4 : 3); j++) { const a = [2.6, 3.5, 4.0, 5.6][j] + k * 0.4, q = P(c); m.makeScale(1, 0.8 + 0.5 * r(), 1).setPosition(q.x + Math.cos(a) * R * 0.82, q.y, q.z - Math.sin(a) * R * 0.82); trees.setMatrixAt(i++, m); } }); this.add(trees);
    for (let j = 0; j < 16; j++) { const s = island(1 + 3 * r(), { seed: j + 20, top: 0x5b8f7a }), a = r() * 6.283, q = 38 + 45 * r(); s.position.copy(M(15 + Math.cos(a) * q, 21 + Math.sin(a) * q, -14 + 30 * r())); this.add(s); }
    const mist = this.add(dots(260, { color: 0xffc9a8, size: 26, opacity: 0.09 })); for (let j = 0; j < 260; j++) M(15 + 150 * (r() - 0.5), 21 + 150 * (r() - 0.5), -16 - 8 * r()).toArray(mist.p, 3 * j);
    const d = P(CEN[1]); this.start = { pos: P(CEN[0]).add(new THREE.Vector3(-d.x, 0, -d.z).setLength(3.6)), yaw: Math.atan2(-d.x, -d.z), pitch: -0.05 };
  }
  begin() { this.tell('An island in the evening, and another one across the gap.', 'The stones will build you a bridge, one step at a time.'); this.setup(0); }
  setup(k) {
    this.k = k; this.q = PUZZLES[k]; this.n = [0, 0, 0]; this.solved = false; this.o = P(CEN[k]); this.peds = []; this.live = this.q.vecs.map((_, i) => k !== 2 || i < 2);
    const t = this.beacon = this.add(tube(P(CEN[k + 1]), P(CEN[k + 1]).add(new THREE.Vector3(0, 9, 0)), COL.gold, 0.05, 0.6)), s = this.beaconSign = this.add(sign(['*b* = ', col(...this.q.b)], { size: 0.6, billboard: true })); s.position.copy(P(CEN[k + 1])).y += 4.2; t.name = 'beacon';
    this.live.forEach((on, i) => on && this.stone(i)); this.draw();
    const goals = ['Build a bridge from the middle of this island to *b*.', 'This island is higher. Three stones, three unknowns.', 'Build a bridge to *b* with these two stones.'];
    const hints = [['Stand at a stone. E adds one step of that vector and Q takes one away.', 'You need a and b with 2a − b = 4 and a + b = 5. Add the two equations.', '3a = 9, so a = 3 and b = 2.'],
      ['The height is the third coordinate. Only *v* goes up, so you know how many you need.', 'The equations are 2a + c = 3, a + b − c = 5, b = 2. A stone can go negative.', 'b = 2, so a − c = 3 and 2a + c = 3. That gives a = 2 and c = −1.'],
      ['Try adding both. Where does the bridge always end up?', '*v* = −2*u*. Both arrows lie on the same line. Is *b* on it?', 'It can\'t be done. Tell the gray stone so.']];
    this.goal(goals[k], hints[k]); if (k === 2) this.claim();
  }
  spot(i) { // stones stand in an arc between the player and the next island
    const d = P(CEN[this.k + 1]).sub(this.o).setY(0).normalize(), s = new THREE.Vector3(-d.z, 0, d.x), off = [-2.6, 2.6, this.k === 2 ? 0 : 0][i];
    return this.o.clone().addScaledVector(d, i === 2 ? -2.4 : 0.4).addScaledVector(s, off);
  }
  stone(i) {
    const p = this.spot(i), g = this.add(new THREE.Group()), v = this.q.vecs[i]; g.position.copy(p); g.add(pedestal(0x7d86ad));
    const a = new Arrow(C3[i], { r: 0.05 }), dir = P(v).multiplyScalar(0.2); a.set(dir.clone().multiplyScalar(-0.5).setY(1.75 - dir.y / 2), dir.clone().multiplyScalar(0.5).setY(1.75 + dir.y / 2)); g.add(a);
    const s = sign([`*${CL[i]}* = `, col(...v)], { size: 0.24, billboard: true }); s.position.y = 2.75; g.add(s);
    const nm = `*${CL[i]}*`, it = this.item({ pos: p.clone().add(new THREE.Vector3(0, 1.4, 0)), r: 3.4, label: () => [`Add one ${nm}`], labelQ: () => [`Take one ${nm} away`], act: () => this.step(i, 1), actQ: () => this.step(i, -1) }); this.peds[i] = { g, it };
    g.scale.setScalar(0.01); this.e.tween(0.8, x => g.scale.setScalar(Math.max(0.01, x)));
  }
  step(i, s) {
    if (this.solved || Math.abs(this.n[i] + s) > 9) return; this.n[i] += s; this.s.note([60, 64, 67][i] + 2 * this.n[i], { len: 0.7 }); this.draw(); this.check();
  }
  sum() { return this.q.b.map((_, j) => this.q.vecs.reduce((t, v, i) => t + this.n[i] * v[j], 0)); }
  path() { const pts = [[0, 0, 0]]; this.q.vecs.forEach((v, i) => { for (let j = 0; j < Math.abs(this.n[i]); j++) { const l = pts[pts.length - 1], s = Math.sign(this.n[i]); const p = [l[0] + s * v[0], l[1] + s * v[1], l[2] + s * (v[2] ?? 0)]; p.c = i; pts.push(p); } }); return pts; }
  draw() {
    const pts = this.path().map(p => Object.assign(P(p).add(this.o), { c: p.c })), up = new THREE.Vector3(0, 0.25, 0);
    while (this.arrows.length < pts.length - 1) { const a = new Arrow(COL.u, { r: 0.09 }); this.add(a); this.arrows.push(a); }
    this.arrows.forEach((a, i) => { a.visible = i < pts.length - 1; if (!a.visible) return; for (const m of [a.shaft, a.halo, a.spark]) m.material.color.set(C3[pts[i + 1].c]); a.set(pts[i].clone().add(up), pts[i + 1].clone().add(up)); });
    const sum = this.sum(), w = this.q.vecs.map((v, i) => this.live[i] && `<span class="${CL[i]}">${num(this.n[i])}</span>${this.ui.html([col(...v)])}`).filter(Boolean).join(' + '), hit = sum.every((x, j) => x === this.q.b[j]);
    const rows = this.q.b.map((b, j) => { let s = ''; this.q.vecs.forEach((v, i) => { const c = v[j]; if (!this.live[i] || !c) return; s += (s ? (c < 0 ? ' − ' : ' + ') : (c < 0 ? '−' : '')) + (Math.abs(c) === 1 ? '' : Math.abs(c)) + VAR[i]; }); return `${s || '0'} = ${num(b)}`; }).join(' &nbsp;·&nbsp; ');
    this.ui.read(`${w} = ${this.ui.html([col(...sum)])}<br><span class="${hit ? 'good' : 'g'}">target <b>b</b> = ${this.ui.html([col(...this.q.b)])}</span><div class="sub">As equations: ${rows}</div>`);
  }
  check() {
    const s = this.sum(), hit = s.every((x, j) => x === this.q.b[j]), zero = s.every(x => x === 0) && this.n.some(x => x);
    if (this.k === 2 && this.phase === 'loop') { if (zero) this.looped(); return; }
    if (this.k === 2 && this.phase === 'two') { if (hit) this.recipe(); return; }
    if (hit) this.land();
  }
  land() {
    this.solved = true; this.peds.forEach(p => p && this.drop(p.it)); const pts = this.path().map(p => P(p).add(this.o)), parts = [], q = new THREE.Quaternion(), m = new THREE.Matrix4();
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = a.distanceTo(b), dir = b.clone().sub(a).normalize(); this.segs.push([a, b]); const n = Math.round(L / 0.62);
      for (let j = 0; j <= n; j++) { const c = a.clone().lerp(b, j / n), flat = new THREE.Vector3(dir.x, 0, dir.z).normalize(); q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), flat); const g = bake(new THREE.BoxGeometry(2.1, 0.14, dir.y > 0.1 ? 0.5 : 0.56), 0xd9b27c); m.makeRotationFromQuaternion(q).setPosition(c.x, c.y - 0.04, c.z); parts.push(g.applyMatrix4(m)); } }
    const br = this.add(new THREE.Mesh(merge(parts), solid({ transparent: true }))); br.material.opacity = 0; this.e.tween(1.2, x => { br.material.opacity = x; }).then(() => { br.material.transparent = false; br.material.needsUpdate = true; });
    this.s.win(); this.beacon.visible = false; const k = this.k, tail = ['It landed. 3*u* + 2*v* = *b*, so this system has a solution.', 'Up you go. Taking away a step is allowed: that is a negative number in the recipe.', 'Cross over. You could have built this bridge in endlessly many ways.'][k];
    this.say(tail); this.goal('Cross the bridge.', ['The bridge starts in the middle of the island you are on.']); if (k === 0) this.learn('consistent');
    const f = this.every(() => { if (this.p.pos.distanceTo(P(CEN[k + 1])) > 3.4) return; this.tickers.splice(this.tickers.indexOf(f), 1); this.arrows.forEach(a => this.group.remove(a)); this.arrows = []; this.beaconSign.visible = false; if (k < 2) this.setup(k + 1); else this.gate(); });
  }
  claim() {
    this.phase = 'try'; const p = this.spot(2), g = this.add(new THREE.Group()); g.position.copy(p); g.add(new THREE.Mesh(merge([bake(at(new THREE.DodecahedronGeometry(0.8, 0), 0, 0.6, 0), 0x9aa0b8)]), solid())); const s = sign('It can\'t be done.', { size: 0.26, billboard: true }); s.position.y = 1.9; g.add(s);
    const it = this.item({ pos: p.clone().add(new THREE.Vector3(0, 1.1, 0)), r: 3.2, label: 'Say it: this system has no solution', act: () => {
      this.drop(it); this.s.thud(); this.learn('inconsistent'); this.tell('You are right. *v* = −2*u*, so every recipe stays on one line, and *b* is not on that line.', 'No amount of trying would have helped. Knowing that is worth something.');
      this.e.tween(1, x => { g.position.y = p.y - 3 * x; }).then(() => { this.group.remove(g); this.phase = 'loop'; this.n = [0, 0, 0]; this.draw(); this.goal('Take some steps with *u* and *v* that bring you right back to where you started.', ['Zero of each would work, but that is the trivial way. Use some of both.', '*v* = −2*u*. What cancels one *v*?', 'Two of *u* and one of *v*.']); this.say('One more thing about these two arrows.', { now: false }); });
    } });
  }
  looped() {
    this.phase = 'wait'; const loop = this.n.slice(0, 2); this.s.arp([64, 67, 71, 64]); this.learn('nontrivial solution'); this.tell(`${num(loop[0])}*u* ${loop[1] < 0 ? '−' : '+'} ${num(Math.abs(loop[1]))}*v* = *0*. A walk that goes nowhere.`, 'Remember it. Here is a third stone.');
    this.e.wait(1.5).then(() => { this.live[2] = true; this.stone(2); this.phase = 'two'; this.found = []; this.n = [0, 0, 0]; this.draw(); this.goal('Now reach *b*. The far island wants two different recipes.', ['Start with the new arrow: *w* leaves the line.', 'One recipe is 2*u* + *w*.', 'Your walk that goes nowhere can be added to any recipe without changing where it ends. Add 2 more *u* and 1 *v*.']); });
  }
  recipe() {
    const key = this.n.join(); if (this.found.includes(key)) return; this.found.push(key); this.s.arp([67, 71, 74, 79]); const l = this.add(glow(COL.gold, 4, 0.9)); l.position.copy(P(CEN[3])).add(new THREE.Vector3(this.found.length * 3 - 4.5, 3, 0));
    if (this.found.length === 1) { this.say(`One recipe found: (${this.n.map(num).join(', ')}). Now change it, and land on *b* again.`); this.goal('One recipe down. Find a different one.', ['Something you did a minute ago goes nowhere at all. Add it on.', 'Add two more *u* and one more *v*, or take away two *u* and one *v*.']); }
    else { this.learn('free variable'); this.land(); this.say('Two recipes. Add the walk that goes nowhere again and you have a third, and a fourth, and so on forever.'); }
  }
  gate() {
    this.ui.read(''); const d = P(CEN[3]).sub(P(CEN[2])).setY(0).normalize(), c = P(CEN[3]).addScaledVector(d, 15), pad = this.add(island(9.5, { seed: 9, top: 0x6a9a7a })); pad.position.copy(c); this.pad = c; this.segs.push([P(CEN[3]), c]);
    const n = Math.round(15 / 0.62), parts = [], q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d), m = new THREE.Matrix4(); for (let j = 0; j <= n; j++) { const x = P(CEN[3]).addScaledVector(d, 15 * j / n); m.makeRotationFromQuaternion(q).setPosition(x.x, x.y - 0.04, x.z); parts.push(bake(new THREE.BoxGeometry(2.6, 0.14, 0.56), 0xd9b27c).applyMatrix4(m)); } this.add(new THREE.Mesh(merge(parts), solid()));
    this.gateObj = wordGate(this, { center: c.clone().addScaledVector(d, 1), yaw: Math.atan2(-d.x, -d.z), ask: ['x₁', col(1, 2), ' + x₂', col(2, 4), ' = ', col(3, 7), '.  This system ...'], options: [
      { say: 'has exactly one solution', why: 'The two columns lie on one line, so if there were a solution, there would be infinitely many.' }, { say: 'is inconsistent', ok: true, why: 'Yes. Every combination lies on the line through (1, 2), and (3, 7) is not on it.' }, { say: 'has infinitely many solutions', why: 'It would, if *b* were on the line through (1, 2). But (3, 6) is on that line and (3, 7) is not.' }], done: () => this.g.finish(2) });
  }
  seg(x, z) { // height of the bridge here: the step whose middle line is closest, preferring one near your feet
    let best = null, score = 1e9; for (const [a, b] of this.segs) { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - a.x - t * dx, z - a.z - t * dz); if (d >= 1) continue; const y = a.y + t * (b.y - a.y), q = d + 0.4 * Math.max(0, Math.abs(y - this.p.pos.y) - 0.4); if (q < score) { score = q; best = y; } } return best;
  }
  isle(x, z) { for (const c of CEN) { const p = P(c); if (Math.hypot(x - p.x, z - p.z) < R - 0.4) return p.y; } return this.pad && Math.hypot(x - this.pad.x, z - this.pad.z) < 9.1 ? this.pad.y : null; }
  height(x, z) { const s = this.seg(x, z), i = this.isle(x, z); if (s === null) return i; if (i === null) return s; return Math.abs(s - this.p.pos.y) < Math.abs(i - this.p.pos.y) - 0.01 ? s : i; }
  ok(x, z) { const h = this.height(x, z); if (h === null || Math.abs(h - this.p.pos.y) > 0.9) return false; for (const p of this.peds) if (p && Math.hypot(x - p.g.position.x, z - p.g.position.z) < 0.75 && Math.abs(this.p.pos.y - p.g.position.y) < 1.5) return false; return true; }
  ground(x, z) { return this.height(x, z); }
}
