// Chapter 6. You are stuck in a subspace. How close can you get to a point outside it?
import { Level, THREE, COL, css, M, wordGate, dot, island, planeGrid, onPlane, cross, combo, pick, int } from '../common.js';
import { Arrow, glow, glowMat, sign, tube, col, num, rng, dots, clamp, grid } from '../engine.js';

const U = 2.4, d = [2, 1, 0], f = [-1, 1, 1], n = [1, -2, 3], P = a => M(a[0], a[1], a[2], U);
export const LAMPS = [{ b: [5, 5, 0], p: [6, 3, 0] }, { b: [-3, -4, 3], p: [-4, -2, 0] }, { b: [1, 1, 5], p: [0, 3, 2] }];
const HAND = new THREE.Vector3(0, 0.15, 0);
export function gen(tier, r, k) {
  const kind = (tier === 1 ? ['line', 'line', 'normal', 'line', 'plane'] : tier === 2 ? ['plane', 'normal', 'line', 'plane', 'normal'] : ['plane', 'line', 'normal', 'plane', 'normal'])[k - 1] ?? 'plane', blind = tier === 3, m = tier === 1 ? 2 : 3, v = (a, c) => [int(r, -a, a), int(r, -a, a), int(r, -c, c)], L = x => Math.hypot(...x);
  for (;;) {
    if (kind === 'line') { const d = v(m, tier > 1 ? 1 : 0), t = pick(r, [-3, -2, -1, 1, 2, 3]), e = v(4, 3), p = d.map(x => x * t); if (Math.hypot(d[0], d[1]) < 1.4 || dot(d, e) || L(e) < 2 || L(e) > 5 || e[2] < 0 || L(p) > 9 || (tier > 1 && !d[2])) continue; return { kind, blind, d, b: p.map((x, i) => x + e[i]), p, c: [t] }; }
    const d = v(2, 1), f = v(2, 1), n = cross(d, f); if (L(n) < 1.5 || L(n) > 6.5 || Math.abs(n[2]) < 0.68 * L(n) || (tier === 1 && d.concat(f).filter(x => !x).length < 2) || ((tier > 1 || kind === 'normal') && !n[0] && !n[1]) || (tier > 1 && dot(d, f) === 0)) continue;
    if (kind === 'normal') return { kind, d, f, n }; const c = [int(r, -3, 3), int(r, -3, 3)], p = combo([d, f], c), s = Math.sign(n[2]); if (!c[0] || !c[1] || L(p) > 8 || L(p) < 2) continue; return { kind, blind, d, f, b: p.map((x, i) => x + s * n[i]), p, c };
  }
}
export function valid(q) { if (q.kind === 'normal') return (q.n[0] || q.n[1]) && dot(q.n, q.d) === 0 && dot(q.n, q.f) === 0 && q.n.some(x => x); const e = q.b.map((x, i) => x - q.p[i]), on = q.kind === 'line' ? cross(q.p, q.d).every(x => x === 0) : dot(cross(q.d, q.f), q.p) === 0; return on && dot(e, q.d) === 0 && (q.kind === 'line' || dot(e, q.f) === 0) && e.some(x => x); }
export default class extends Level {
  constructor(g) {
    super(g); this.speed = 6; this.eye = 1.6; this.chord = [45, 52, 57, 61, 64]; this.stage = 0; this.span = [P(d).normalize()];
    this.sky = { top: 0x1d2f63, mid: 0xc98fa6, bot: 0x3a3160, fog: 0x8f6f94, density: 0.008, sun: 0.7, stars: 0.6 }; const v = P(d); this.start = { pos: P(d).multiplyScalar(-0.6), yaw: Math.atan2(-v.x, -v.z), pitch: 0 };
    const far = P(d).setLength(70); this.road = this.add(tube(far.clone().negate(), far, COL.u, 0.06)); const r = rng(9), w = new THREE.Mesh(new THREE.PlaneGeometry(140, 1.5).rotateX(-Math.PI / 2), glowMat(COL.u, 0.16, { side: THREE.DoubleSide })); w.rotation.y = Math.atan2(-v.z, v.x); this.add(w); // the road
    for (let i = -8; i <= 8; i++) { const m = this.add(glow(COL.u, 0.7, 0.7)); m.position.copy(P(d)).multiplyScalar(i); }
    this.arD = this.add(new Arrow(COL.u, { r: 0.09 })).set(new THREE.Vector3(), P(d)); const sd = this.add(sign(['*d* = ', col(...d)], { size: 0.32, billboard: true })); sd.position.copy(P(d).multiplyScalar(0.5)).y = -0.9;
    for (let j = 0; j < 12; j++) { const s = island(1.5 + 3 * r(), { seed: j + 40, top: 0xa8788f, rock: 0x5b5480 }), a = r() * 6.283, q = 38 + 40 * r(); s.position.copy(M(Math.cos(a) * q, Math.sin(a) * q, -22 + 34 * r())); s.userData.far = true; this.add(s); }
    const mist = this.add(dots(200, { color: 0xffb8c8, size: 26, opacity: 0.08 })); mist.userData.far = true; for (let j = 0; j < 200; j++) M(150 * (r() - 0.5), 150 * (r() - 0.5), -17 - 9 * r()).toArray(mist.p, 3 * j);
    this.thread = this.add(tube(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), COL.gold, 0.035)); this.thread.visible = false; this.lamp = this.add(new THREE.Group()); this.lamp.add(glow(COL.gold, 4.5, 0.95), new THREE.Mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshBasicMaterial({ color: 0xfff0c4, fog: false })));
    this.item({ pos: () => this.p.pos.clone().add(HAND), always: true, when: () => this.stage < 3 && !this.busy, label: 'Tie the thread here', act: () => this.tie() });
  }
  move(pos, dd) { if (this.q?.f) { onPlane(pos, dd, cross(this.q.d, this.q.f), 30); return; } const r = new THREE.Vector3(); for (const q of this.span) r.addScaledVector(q, dd.dot(q)); pos.add(r); const c = this.free ? 60 : 34; if (pos.length() > c) pos.setLength(c); }
  // ---- practice ----
  load(q) {
    this.q = q; this.stage = 9; this.busy = false; this.hold = 0; this.thread.visible = this.lamp.visible = q.kind !== 'normal'; const arrow = (v, c, name) => { this.add(new Arrow(c, { r: 0.07 })).set(new THREE.Vector3(), P(v)); const s = this.add(sign([`*${name}* = `, col(...v)], { size: 0.3, billboard: true, color: css(c) })); s.position.copy(P(v)).multiplyScalar(1.1).y += 0.7; }, t = v => `(${v.map(num).join(', ')})`;
    arrow(q.d, COL.u, 'd'); if (q.f) { arrow(q.f, COL.v, 'f'); planeGrid(this, q.d, q.f, U); } else { const far = P(q.d).setLength(70), a = Math.atan2(-far.x, -far.z); this.add(tube(far.clone().negate(), far, COL.u, 0.05)); for (let i = -6; i <= 6; i++) { const g = this.add(glow(COL.u, 0.7, 0.7)); g.position.copy(P(q.d)).multiplyScalar(i); } void a; this.span = [P(q.d).normalize()]; }
    const v = P(q.f ? [0, 1, 0] : q.d); this.p.pos.copy(q.f ? P([0, -1.5, 0]) : P(q.d).multiplyScalar(-0.5)); this.move(this.p.pos, new THREE.Vector3()); this.p.yaw = q.f ? 0 : Math.atan2(-v.x, -v.z); this.p.pitch = 0;
    if (q.kind === 'normal') { this.goal('Look in a direction orthogonal to both *d* and *f*.', ['You need *g* · *d* = 0 and *g* · *f* = 0. That is a null space.', 'Two equations in three unknowns leave one parameter.', `Look along ${t(q.n)} or its opposite.`]); return; }
    this.lamp.position.copy(P(q.b)); if (q.f) { const w = P(q.b).sub(this.p.pos); this.p.yaw = Math.atan2(-w.x, -w.z); this.p.pitch = Math.max(-0.5, Math.min(0.5, Math.atan2(w.y - 1.6, Math.hypot(w.x, w.z)))); } const s = this.add(sign(['*b* = ', col(...q.b)], { size: 0.34, billboard: true })); s.position.copy(P(q.b)).y += 1.5;
    this.goal(q.blind ? 'Tie the thread at the spot closest to *b*. No dot products this time, only coordinates.' : q.f ? 'Tie the thread at the spot of the plane closest to *b*.' : 'Tie the thread at the spot of the road closest to *b*.', q.f ? ['The leftover *b* − *p* has to be orthogonal to both *d* and *f*.', 'Write *p* = x*d* + y*f*. The two dot products give two equations for x and y.', `x = ${num(q.c[0])} and y = ${num(q.c[1])}, so *p* = ${t(q.p)}.`] : ['The leftover *b* − *p* has to be orthogonal to *d*.', 'The projection is *p* = (*b* · *d*)/(*d* · *d*) *d*.', `*p* = ${num(q.c[0])}*d* = ${t(q.p)}.`]);
    this.item({ pos: () => this.p.pos.clone().add(HAND), always: true, when: () => !this.busy, label: 'Tie the thread here', act: () => {
      const at = P(q.p), off = this.p.pos.distanceTo(at) / U; if (off > 0.2) { this.s.no(); this.slip(); this.say(q.blind ? 'It snaps loose. There is a closer spot.' : 'It snaps loose. At the closest spot every dot product is 0.'); return; }
      this.busy = true; const p0 = this.p.pos.clone(); this.e.tween(0.4, x => this.p.pos.lerpVectors(p0, at, x)).then(() => { this.thread.setEnds(at, this.lamp.position); }); this.thread.setColor(COL.w); this.solved(`*p* = ${t(q.p)}, and what is left over is ${t(q.b.map((x, i) => x - q.p[i]))}. That is orthogonal to ${q.f ? 'the whole plane' : 'the road'}.`, 4); } });
  }
  tickPractice(dt) {
    const q = this.q, at = [this.p.pos.x / U, -this.p.pos.z / U, this.p.pos.y / U], f1 = x => num(Math.round(x * 10) / 10 || 0), close = q.p && this.p.pos.distanceTo(P(q.p)) / U <= 0.2, good = (x, e) => `<span class="${Math.abs(x) < e ? 'good' : 'g'}">`; this.lamp.rotation.y += dt; if (this.busy) return;
    if (q.kind === 'normal') { const g = this.e.gaze(), a = dot(g, q.d), b = dot(g, q.f), z = x => x.toFixed(2).replace('-', '−').replace(/^−0\.00$/, '0.00'); this.ui.read(`looking along <b>g</b> = ${this.ui.html([{ m: g.map(x => [z(x)]) }])}${this.tier < 3 ? `<br><b>g</b> · <b>d</b> = ${good(a, 0.05)}${z(a)}</span><br><b>g</b> · <b>f</b> = ${good(b, 0.05)}${z(b)}</span>` : ''}`); const w = P(q.n).normalize(), k = Math.sign(w.dot(M(...g))) || 1, near = w.dot(M(...g)) * k; w.multiplyScalar(k); if (near > 0.985 && !this.e.keys.size) { let y = Math.atan2(-w.x, -w.z) - this.p.yaw; y = Math.atan2(Math.sin(y), Math.cos(y)); this.p.yaw += y * dt * 2; this.p.pitch += (Math.asin(w.y) - this.p.pitch) * dt * 2; }
      this.hold = near > 0.9992 ? this.hold + dt : 0; if (this.hold > 0.7) { this.busy = true; const b2 = this.add(tube(this.p.pos, this.p.pos.clone().addScaledVector(w, 60), COL.w, 0.05, 0.6)); void b2; this.solved(`(${q.n.map(num).join(', ')}) spans the orthogonal complement of the plane.`); } return; }
    const e = q.b.map((x, i) => x - at[i]); this.thread.setEnds(this.p.pos.clone().add(HAND), this.lamp.position); this.thread.setColor(COL.gold); this.ui.read(q.blind ? `you = ${this.ui.html([{ m: at.map(x => [f1(x)]) }])} &nbsp; <b>b</b> = ${this.ui.html([col(...q.b)])}` : `<b>e</b> = the thread, from you to <b>b</b><br><b>e</b> · <b>d</b> = ${good(dot(e, q.d), close ? 9 : 0)}${f1(dot(e, q.d))}</span>${q.f ? `<br><b>e</b> · <b>f</b> = ${good(dot(e, q.f), close ? 9 : 0)}${f1(dot(e, q.f))}</span>` : ''}`);
  }
  begin() { if (this.tier) { for (const o of this.group.children.slice()) if (o !== this.thread && o !== this.lamp && !o.userData.far) this.group.remove(o); this.practice({ gen, load: q => this.load(q) }); return; } this.tell('One road, along *d*, and you can\'t leave it. You know that feeling by now.', 'There is a lantern out there that you will never touch. How close can you get?'); this.next(0); }
  next(s) {
    this.stage = s; if (s < 3) { this.L = LAMPS[s]; this.lamp.position.copy(P(this.L.b)); this.thread.visible = true; this.best = 1e9; this.lamp.visible = true; }
    if (s === 0) this.goal('Your thread only holds at its shortest. Find that spot and tie it.', ['Walk along the road and watch the length of the thread.', 'Where the thread is shortest, look at the corner it makes with the road.', 'Stop at 3*d*, which is (6, 3, 0). The length there is about 2.24.']);
    if (s === 1) { this.goal('A new lantern, and no ruler. Use the dot product to find the closest spot.', ['Which way does the number tell you to walk? What was it at the closest spot last time?', 'Positive means the thread still leans forward along *d*, so keep going that way. You want 0.', 'Stop at −2*d*, which is (−4, −2, 0).']); }
    if (s === 2) {
      this.span = []; for (const k of [d, f]) { let a = P(k).normalize(); for (const q of this.span) a.addScaledVector(q, -a.dot(q)); this.span.push(a.normalize()); } this.s.rush(2.4); this.s.win();
      const g = this.pl = this.add(new THREE.Group()), gr = grid({ size: 150, unit: U, fade: 34, alpha: 0.7, floorA: 0.25 }); // the grid lives in the tilted plane: local math x along d, y along f
      gr.setBasis([1, 0], [0, 1]); const X = P(d).divideScalar(U), Y = P(f).divideScalar(U), N = P(n).normalize(); g.matrixAutoUpdate = false; g.matrix.makeBasis(X, N, Y.negate()); g.add(gr); g.matrixWorldNeedsUpdate = true; gr.u.reveal.value = 0; this.every(() => gr.u.eye.value.copy(this.p.pos)); this.e.tween(2.6, x => { gr.u.reveal.value = 70 * x; }); this.gr = gr;
      this.arF = this.add(new Arrow(COL.v, { r: 0.09 })).set(new THREE.Vector3(), P(f)); const sf = this.add(sign(['*f* = ', col(...f)], { size: 0.32, billboard: true })); sf.position.copy(P(f)).y += 0.9;
      this.goal('Your road is a plane now, spanned by *d* and *f*. Tie the thread at the closest spot.', ['Now there are two dot products. Both have to be 0.', 'Walk along *f* (the blue lines) until the second number is 0. Then fix the first. They affect each other a little, so go back and forth.', 'Stop at *d* + 2*f*, which is (0, 3, 2).']); this.say('A second arrow, *f*. The road opens into a tilted plane.');
    }
    if (s === 3) { this.thread.visible = this.lamp.visible = false; this.lampOff(); this.goal('Look straight away from the plane, in a direction orthogonal to both *d* and *f*.', ['Turn until both dot products are 0.', 'You need 2x + y = 0 and −x + y + z = 0. That is a null space, from the last chapter.', '(1, −2, 3) works, and so does its opposite. For (1, −2, 3), look about 53° up, and turn to where x is positive and y is negative.']); this.say('One more. This time, don\'t walk. Look.', { now: false }); }
  }
  lampOff() { this.beam = this.add(tube(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), COL.w, 0.05, 0.6)); this.beam.visible = false; this.hold = 0; }
  e_() { const x = [this.p.pos.x / U, -this.p.pos.z / U, this.p.pos.y / U]; return this.L.b.map((b, i) => b - x[i]); }
  update(dt, t) {
    super.update(dt, t); if (this.q) { this.tickPractice(dt); return; } const s = this.stage;
    if (s < 3 && this.L) {
      const e = this.e_(), len = Math.hypot(...e); if (!this.busy) this.thread.setEnds(this.p.pos.clone().add(HAND), this.lamp.position); const min = Math.hypot(...LAMPS[s].b.map((x, i) => x - LAMPS[s].p[i])), q = clamp(1 - (len - min) / 3, 0, 1); this.thread.setColor(new THREE.Color(COL.red).lerp(new THREE.Color(COL.w), q ** 4)); this.lamp.rotation.y = t;
      if (this.busy) return; const v = x => { const r = Math.round(x * 10) / 10 || 0; return `<span class="${Math.abs(x) < 0.25 ? 'good' : 'g'}">${num(r)}</span>`; };
      this.ui.read(`<b>e</b> = the thread, from you to the lantern<br>${s === 0 ? `length = <span class="g">${len.toFixed(2)}</span>` : `<b>e</b> · <b>d</b> = ${v(dot(e, d))}`}${s === 2 ? `<br><b>e</b> · <b>f</b> = ${v(dot(e, f))}` : ''}`);
    }
    if (s === 3 && !this.busy) {
      const g = this.e.gaze(), a = dot(g, d), b = dot(g, f), v = x => `<span class="${Math.abs(x) < 0.05 ? 'good' : 'g'}">${x.toFixed(2).replace('-', '−').replace(/^−0\.00$/, '0.00')}</span>`; this.ui.read(`looking along <b>g</b> = ${this.ui.html([{ m: g.map(x => [x.toFixed(2).replace('-', '−')]) }])}<br><b>g</b> · <b>d</b> = ${v(a)}<br><b>g</b> · <b>f</b> = ${v(b)}`);
      const m = Math.max(Math.abs(a), Math.abs(b)); if (m < 0.12 && !this.e.keys.size) { const w = P(n).normalize(), k = Math.sign(w.dot(P(g))) || 1; w.multiplyScalar(k); let y = Math.atan2(-w.x, -w.z) - this.p.yaw; y = Math.atan2(Math.sin(y), Math.cos(y)); this.p.yaw += y * dt * 2; this.p.pitch += (Math.asin(w.y) - this.p.pitch) * dt * 2; }
      this.hold = m < 0.045 ? this.hold + dt : 0; if (this.hold > 0.7) this.launch(Math.sign(dot(g, n)));
    }
  }
  tie() {
    const s = this.stage, at = P(this.L.p), off = this.p.pos.distanceTo(at) / U; if (off > 0.16) { this.s.no(); const e = this.e_(), a = dot(e, d); this.say(s === 0 ? 'It snaps loose. There is a spot where the thread is shorter.' : s === 1 ? `It snaps loose. *e* · *d* is ${a > 0 ? 'positive, so *d* points toward a closer spot' : 'negative, so walk against *d*'}.` : 'It snaps loose. At the closest spot, both numbers are 0.'); return; }
    this.busy = true; const p0 = this.p.pos.clone(); this.e.tween(0.4, x => this.p.pos.lerpVectors(p0, at, x)).then(() => { this.thread.setEnds(at, this.lamp.position); this.corner(at, this.lamp.position); }); this.s.win(); const e = this.L.b.map((x, i) => x - this.L.p[i]); this.ui.read(`<b>e</b> = ${this.ui.html([col(...e)])}<br><b>e</b> · <b>d</b> = <span class="good">${num(dot(e, d))}</span>${s === 2 ? `<br><b>e</b> · <b>f</b> = <span class="good">${num(dot(e, f))}</span>` : ''}`);
    if (s === 0) { this.learn('dot product', 'orthogonal'); this.tell('Look at the corner. The shortest thread meets the road at a right angle.', '*e* = (−1, 2, 0) and *d* = (2, 1, 0), so *e* · *d* = −2 + 2 + 0 = 0. That is how numbers say "perpendicular."'); }
    if (s === 1) { this.learn('projection'); this.tell('Right on it. You are standing at the lantern\'s shadow on the road.', 'That shadow is called the projection.'); }
    if (s === 2) { this.learn('least squares'); this.tell('The thread is orthogonal to the whole plane, so nothing in the plane is closer.', 'The lantern was out of reach, so you took the best spot there is. People do that with data every day.'); }
    this.e.wait(s === 0 ? 7 : 6).then(() => { this.busy = false; this.group.remove(this.sq); this.next(s + 1); });
  }
  corner(p, q) { // the little square that marks a right angle
    const a = q.clone().sub(p).normalize().multiplyScalar(0.55), b = this.span[0].clone().multiplyScalar(0.55), o = p.clone(), g = this.sq = this.add(new THREE.Group()); g.add(tube(o.clone().add(a), o.clone().add(a).add(b), COL.white, 0.025), tube(o.clone().add(b), o.clone().add(a).add(b), COL.white, 0.025));
  }
  launch(sg) {
    this.busy = true; this.s.win(); this.s.rush(2.6); this.learn('orthogonal complement'); this.tell(`(1, −2, 3)${sg < 0 ? ', or its opposite,' : ''} is perpendicular to everything in your plane.`, 'All its multiples together make a line: the orthogonal complement. Off you go.'); this.ui.read('');
    const N = P(n).normalize().multiplyScalar(sg), p0 = this.p.pos.clone(), p1 = p0.clone().addScaledVector(N, 13); this.beam.visible = true; this.beam.setEnds(p0, p0.clone().addScaledVector(N, 60)); this.e.frozen = true; this.e.wait(1.6).then(() => this.e.tween(3.2, x => this.p.pos.lerpVectors(p0, p1, x))).then(() => {
      const t0 = this.p.pitch; this.e.tween(1.3, x => { this.p.pitch = t0 * (1 - x); }).then(() => { this.e.frozen = false; }); this.free = true; this.flight = true; this.span = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)]; const fw = new THREE.Vector3(-Math.sin(this.p.yaw), 0, -Math.cos(this.p.yaw)), c = p1.clone().addScaledVector(fw, 17);
      this.gateObj = wordGate(this, { center: c, yaw: this.p.yaw, ask: 'A*x* = *b* has no solution, and least squares gives *z*. The error *b* − A*z* is ...', options: [{ say: 'orthogonal to im A', ok: true, why: 'Yes. A*z* is the closest point of im A, so the leftover meets im A at a right angle.' }, { say: 'the zero vector', why: 'Then A*z* would equal *b*, and the system would have a solution.' }, { say: 'inside im A', why: '*b* is outside im A. Taking away A*z* only removes the part inside.' }], done: () => this.g.finish(6) }); this.say('Three directions now: *d*, *f* and the one you just found. You can fly again.', { now: false });
    });
  }
}
