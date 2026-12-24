// Chapter 6. You are stuck in a subspace. How close can you get to a point outside it?
import { Level, THREE, COL, css, M, wordGate, dot, island } from '../common.js';
import { Arrow, glow, glowMat, sign, tube, col, num, rng, dots, clamp, grid } from '../engine.js';

const U = 2.4, d = [2, 1, 0], f = [-1, 1, 1], n = [1, -2, 3], P = a => M(a[0], a[1], a[2], U);
export const LAMPS = [{ b: [5, 5, 0], p: [6, 3, 0] }, { b: [-3, -4, 3], p: [-4, -2, 0] }, { b: [1, 1, 5], p: [0, 3, 2] }];
const HAND = new THREE.Vector3(0, 0.15, 0);
export default class extends Level {
  constructor(g) {
    super(g); this.speed = 6; this.eye = 1.6; this.chord = [45, 52, 57, 61, 64]; this.stage = 0; this.span = [P(d).normalize()];
    this.sky = { top: 0x1d2f63, mid: 0xc98fa6, bot: 0x3a3160, fog: 0x8f6f94, density: 0.008, sun: 0.7, stars: 0.6 }; const v = P(d); this.start = { pos: P(d).multiplyScalar(-0.6), yaw: Math.atan2(-v.x, -v.z), pitch: 0 };
    const far = P(d).setLength(70); this.road = this.add(tube(far.clone().negate(), far, COL.u, 0.06)); const r = rng(9), w = new THREE.Mesh(new THREE.PlaneGeometry(140, 1.5).rotateX(-Math.PI / 2), glowMat(COL.u, 0.16, { side: THREE.DoubleSide })); w.rotation.y = Math.atan2(-v.z, v.x); this.add(w); // the road
    for (let i = -8; i <= 8; i++) { const m = this.add(glow(COL.u, 0.7, 0.7)); m.position.copy(P(d)).multiplyScalar(i); }
    this.arD = this.add(new Arrow(COL.u, { r: 0.09 })).set(new THREE.Vector3(), P(d)); const sd = this.add(sign(['*d* = ', col(...d)], { size: 0.32, billboard: true })); sd.position.copy(P(d).multiplyScalar(0.5)).y = -0.9;
    for (let j = 0; j < 12; j++) { const s = island(1.5 + 3 * r(), { seed: j + 40, top: 0xa8788f, rock: 0x5b5480 }), a = r() * 6.283, q = 38 + 40 * r(); s.position.copy(M(Math.cos(a) * q, Math.sin(a) * q, -22 + 34 * r())); this.add(s); }
    const mist = this.add(dots(200, { color: 0xffb8c8, size: 26, opacity: 0.08 })); for (let j = 0; j < 200; j++) M(150 * (r() - 0.5), 150 * (r() - 0.5), -17 - 9 * r()).toArray(mist.p, 3 * j);
    this.thread = this.add(tube(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), COL.gold, 0.035)); this.thread.visible = false; this.lamp = this.add(new THREE.Group()); this.lamp.add(glow(COL.gold, 4.5, 0.95), new THREE.Mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshBasicMaterial({ color: 0xfff0c4, fog: false })));
    this.item({ pos: () => this.p.pos.clone().add(HAND), always: true, when: () => this.stage < 3 && !this.busy, label: 'Tie the thread here', act: () => this.tie() });
  }
  move(pos, dd) { const r = new THREE.Vector3(); for (const q of this.span) r.addScaledVector(q, dd.dot(q)); pos.add(r); const c = this.free ? 60 : 34; if (pos.length() > c) pos.setLength(c); }
  begin() { this.tell('One road, along *d*, and you can\'t leave it. You know that feeling by now.', 'There is a lantern out there that you will never touch. How close can you get?'); this.next(0); }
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
    super.update(dt, t); const s = this.stage;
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
