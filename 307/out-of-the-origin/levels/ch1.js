// Chapter 1. The player can only move inside the span of the vectors they carry.
import { Level, THREE, COL, css, M, wordGate } from '../common.js';
import { Arrow, grid, glow, sign, tube, col, num, dots } from '../engine.js';

const U = 3, V = { u: [2, 1, 0], v: [-1, 2, 0], w: [1, 0, 2] };
const comb = (a, b, c = 0) => [0, 1, 2].map(i => a * V.u[i] + b * V.v[i] + c * V.w[i]);
const P = a => M(a[0], a[1], a[2], U);

export default class extends Level {
  constructor(g) {
    super(g); this.speed = 7.5; this.eye = 1.55; this.have = []; this.on = []; this.flight = false; this.chord = [38, 50, 57, 62];
    this.sky = { top: 0x04050c, mid: 0x0d1024, bot: 0x04050c, fog: 0x0a0d20, density: 0.008, stars: 0.55 };
    const d = P(V.u); this.start = { pos: M(0, 0, 0), yaw: Math.atan2(-d.x, -d.z) + 0.75, pitch: -0.08 };
    this.zero = this.add(glow(COL.white, 1.6, 0.9)); this.tag = this.add(sign(['*0*'], { size: 0.4, billboard: true, bg: null })); this.tag.position.set(0, -0.45, 0);
  }
  begin() {
    this.goal('Look around. Then try to walk.', ['Press W, A, S or D. Nothing will happen, and that is the point.']);
    this.tell('You are awake.', 'This is the origin. All of its coordinates are zero.'); this.stage = 'zero'; this.t = 0;
  }
  // Movement: project where you want to go onto the span of what you carry.
  setSpan() { this.on = []; for (const k of this.have) { let a = P(V[k]).normalize(); for (const q of this.on) a = a.addScaledVector(q, -a.dot(q)); this.on.push(a.normalize()); } }
  move(pos, d) {
    const r = new THREE.Vector3(); for (const q of this.on) r.addScaledVector(q, d.dot(q)); pos.add(r);
    const far = this.have.length === 3 ? 42 : 46; if (pos.length() > far) pos.setLength(far);
  }
  coords() { // a, b, c with position = a u + b v + c w
    const x = this.p.pos.x / U, y = -this.p.pos.z / U, z = this.p.pos.y / U, c = z / 2, X = x - c; return [(2 * X + y) / 5, (2 * y - X) / 5, c];
  }
  update(dt, t) {
    super.update(dt, t); this.zero.scale.setScalar(1.5 + 0.2 * Math.sin(t * 2));
    if (this.stage === 'zero') { if (this.e.tried) this.t += dt; if (this.t > 0.9) { this.stage = 'first'; this.first(); } }
    if (this.reading) {
      const [a, b, c] = this.coords(), n = this.have.length, f = x => num(Math.round(x * 100) / 100), s = (x, k) => `<span class="${k}">${f(x)}<b>${k}</b></span>`;
      const xyz = [this.p.pos.x / U, -this.p.pos.z / U, this.p.pos.y / U].map(x => Math.round(x * 10) / 10);
      this.ui.read(`<b>you</b> = ${[s(a, 'u'), n > 1 && s(b, 'v'), n > 2 && s(c, 'w')].filter(Boolean).join(' + ')} = ${this.ui.html([col(...xyz)])}<div class="sub">${this.have.map(k => `<span class="${k}"><b>${k}</b></span> = (${V[k].map(num).join(', ')})`).join(' &nbsp; ')}</div>`);
    }
  }
  floating(vec, at, color, act, name) { // an arrow waiting to be picked up
    const g = new THREE.Group(); g.position.copy(at); this.add(g); const dir = P(vec).multiplyScalar(0.22), a = new Arrow(color, { r: 0.05 }); g.add(a);
    const s = sign([col(...vec)], { size: 0.26, billboard: true }); s.position.y = 0.95; g.add(s); const base = at.y;
    this.every((dt, t) => { if (!g.parent) return; g.position.y = base + 0.08 * Math.sin(t * 1.6 + at.x); a.set(dir.clone().multiplyScalar(-0.5), dir.clone().multiplyScalar(0.5)); });
    const it = this.item({ pos: at, r: 4.2, label: [name ?? `Take (${vec.map(num).join(', ')})`], act: () => act(it, g) }); it.g = g; return it;
  }
  take(it) { this.drop(it); this.s.arp([67, 74, 79], 0.07); const g = it.g, s0 = g.position.clone(); this.e.tween(0.7, x => { g.position.lerpVectors(s0, this.p.pos.clone().setY(this.p.pos.y + 0.6), x); g.scale.setScalar(1 - 0.95 * x); }).then(() => this.group.remove(g)); }
  basisArrow(k) { const a = this.add(new Arrow(COL[k], { r: 0.09 })), tip = P(V[k]), s = this.add(sign([`*${k}*`], { size: 0.5, billboard: true, bg: null, color: css(COL[k]) })); s.position.copy(tip).add(new THREE.Vector3(0, 0.6, 0)); this.e.tween(1.4, x => a.set(new THREE.Vector3(), tip.clone().multiplyScalar(Math.max(x, 0.02)))); return a; }

  first() {
    this.tell('You pushed, and nothing happened. With no vectors, there is nowhere to go.', 'But something is drifting toward you.');
    this.learn('zero vector'); this.goal('Take the arrow in front of you.', ['Look for the orange arrow and press E.']);
    this.floating(V.u, new THREE.Vector3(-Math.sin(this.p.yaw) * 2.6, 1.3, -Math.cos(this.p.yaw) * 2.6), COL.u, it => { this.take(it); this.line(); });
  }
  line() {
    this.have = ['u']; this.setSpan(); this.stage = 'line'; this.reading = true; this.basisArrow('u'); this.s.rush(1.6);
    const far = P(V.u).setLength(60), rail = this.add(tube(new THREE.Vector3(), far, COL.u, 0.035)); this.rail = rail; this.e.tween(1.8, x => rail.setEnds(far.clone().multiplyScalar(-x), far.clone().multiplyScalar(x)));
    this.marks = this.add(new THREE.Group()); for (let i = -6; i <= 6; i++) if (i && i !== 1) { const m = glow(COL.u, 0.8, 0.8); m.position.copy(P(V.u).multiplyScalar(i)); this.marks.add(m); const s = sign([`${num(i)}*u*`], { size: 0.34, billboard: true, bg: null, color: css(COL.u) }); s.position.copy(m.position).y -= 0.45; this.marks.add(s); }
    this.goal('Walk along your line. Something is out there, in both directions.', ['Walk forward with W. Notice what happens when you try to go sideways.', 'One arrow is near 2.5*u*. The other is at −2.5*u*, behind you.']);
    this.tell('You can move! But only forward and back along this one arrow.', 'Every place you can stand is a number times *u*.'); this.e.wait(2.5).then(() => this.learn('scalar multiple'));
    const up = new THREE.Vector3(0, 1.2, 0);
    this.floating([4, 2, 0], P(V.u).multiplyScalar(2.5).add(up).add(new THREE.Vector3(0.5, 0, 1).setLength(1.1)), COL.violet, it => { // twice u: no help
      this.take(it); this.s.no(); this.learn('linearly dependent'); this.tell(['It hums, and nothing changes. ', col(4, 2, 0), ' is just 2*u*.'], 'You could already go there. This arrow adds no new direction.'); if (this.stage === 'line') this.goal('Find an arrow that is not on your line.', ['Turn around. There is one at −2.5*u*.']);
    });
    this.floating(V.v, P(V.u).multiplyScalar(-2.5).add(up), COL.v, it => { this.take(it); this.plane(); });
  }
  plane() {
    this.have = ['u', 'v']; this.setSpan(); this.stage = 'plane'; this.basisArrow('v'); this.s.win(); this.s.rush(2.5);
    const g = this.gridMesh = this.add(grid({ size: 200, unit: U, fade: 42, alpha: 0.8 }).setBasis(V.u, V.v)); g.position.y = -0.02; g.u.reveal.value = 0; g.u.origin.value.copy(this.p.pos);
    this.every(() => g.u.eye.value.copy(this.p.pos)); this.e.tween(3.2, x => { g.u.reveal.value = 95 * x; }, x => x * x);
    this.e.tween(3, x => { this.e.sky.u.mid.value.lerpColors(new THREE.Color(0x0d1024), new THREE.Color(0x2a2360), x); this.e.sky.stars.material.opacity = 0.55 + 0.45 * x; });
    this.tell('A whole plane, from one more arrow.', 'Now every place is some amount of *u* plus some amount of *v*.'); this.learn('linearly independent');
    const spots = [[1, 2], [-2, 1], [2, -1]]; let left = 3; const goal = () => this.goal(left ? `Collect the lights on the plane. ${left} left.` : 'All three.', ['Each light shows its coordinates. Watch the numbers at the bottom left as you walk.', 'The grid lines count steps of *u* and *v*. The lights are at *u* + 2*v*, −2*u* + *v*, and 2*u* − *v*.']);
    goal();
    spots.forEach(([a, b]) => {
      const x = comb(a, b), at = P(x), l = this.add(glow(COL.gold, 3, 0.9)), beam = this.add(tube(at, at.clone().setY(14), COL.gold, 0.03, 0.5)), s = this.add(sign([col(...x)], { size: 0.32, billboard: true })); l.position.copy(at).y = 1; s.position.copy(at).y = 2.3;
      const f = this.every(() => {
        if (this.p.pos.distanceTo(at) > 1.1) return; this.tickers.splice(this.tickers.indexOf(f), 1); left--; this.s.arp([72, 76, 81], 0.07); this.group.remove(l, beam, s);
        const t = (k, n) => `${num(k)}*${n}*`.replace(/^1\*/, '*').replace(/^−1\*/, '−*'); this.say([col(...x), ` = ${t(a, 'u')} ${b < 0 ? '−' : '+'} ${t(Math.abs(b), 'v')}. Exactly one recipe.`]); goal();
        if (left === 2) this.learn('linear combination'); if (left === 1) this.learn('span'); if (!left) this.lift();
      });
    });
  }
  lift() {
    this.stage = 'lift'; const top = P([2, 2, 6]); this.star = this.add(glow(COL.gold, 9, 1)); this.star.position.copy(top).y += 2; this.beacon = this.add(tube(P([2, 2, 0]), top, COL.gold, 0.05, 0.45));
    this.tell('Look up. There is a gate high above the plane.', 'No amount of *u* and *v* will lift you off this floor. The gate is outside your span.');
    this.goal('Choose one arrow that opens a new direction.', ['Which of these three is not a combination of *u* and *v*?', 'Every combination of *u* and *v* has the same third coordinate.', '*u* and *v* both have 0 in the third place, so every combination does too. Take the arrow (1, 0, 2).']);
    const opts = [[1, 3, 0], [1, 0, 2], [5, 0, 0]], why = { '1,3,0': '*u* + *v*', '5,0,0': '2*u* − *v*' }, c = this.p.pos.clone(), f = new THREE.Vector3(-Math.sin(this.p.yaw), 0, -Math.cos(this.p.yaw)), r = new THREE.Vector3(-f.z, 0, f.x);
    if (c.length() > 30) f.copy(c).normalize().negate(), r.set(-f.z, 0, f.x);
    const its = opts.map((x, i) => this.floating(x, c.clone().addScaledVector(f, 6).addScaledVector(r, (i - 1) * 3.2).setY(1.2), [COL.violet, COL.w, COL.gold][i], it => {
      if (x[2]) { this.take(it); its.filter(o => o !== it && !o.off).forEach(o => { this.drop(o); this.group.remove(o.g); }); this.space(); return; }
      this.take(it); this.s.no(); this.say([col(...x), ` = ${why[x.join()]}. Already in your span. The set you carry just became linearly dependent, so you let it go.`]);
    }));
  }
  space() {
    this.have = ['u', 'v', 'w']; this.setSpan(); this.flight = true; this.stage = 'space'; this.basisArrow('w'); this.s.win(); this.s.rush(3, { to: 3200 }); this.s.ambient([38, 50, 57, 66, 69]);
    const n = 5, pts = dots((2 * n + 1) ** 2 * 7, { color: 0xbfd0ff, size: 0.42 }); let i = 0; for (let c = -3; c <= 3; c++) for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) P(comb(a, b, c)).toArray(pts.p, 3 * i++); this.add(pts); pts.material.opacity = 0;
    this.e.tween(3, x => { pts.material.opacity = 0.9 * x; this.e.sky.u.aur.value = x; this.gridMesh.u.alpha.value = 0.8 - 0.4 * x; });
    const y0 = this.p.pos.y; this.e.tween(1.6, x => { if (!this.lifted) this.p.pos.y = y0 + 2.4 * x; });
    this.tell('You can fly.', 'Look where you want to go and walk that way. Nothing in this space is out of reach.'); this.learn('subspace', 'basis', 'dimension');
    this.goal('Fly to the gate.', ['Look at the gold star and hold W.', 'The gate is at (2, 2, 6).']); this.gateUp();
  }
  gateUp() {
    const c = P([2, 2, 6]), yaw = Math.atan2(this.p.pos.x - c.x, this.p.pos.z - c.z); this.group.remove(this.star);
    this.gate = wordGate(this, { center: c, yaw, ask: ['You carry *u* = ', col(2, 1, 0), ' and *v* = ', col(-1, 2, 0), '. Someone hands you ', col(3, 4, 0), ' = 2*u* + *v*.\nThe set of all three is ...'], options: [
      { say: 'linearly independent', why: 'The third is a combination of the first two, so it adds no new direction.' }, { say: 'a basis of ℝ³', why: 'All three have 0 in the third place. They can never leave the plane, so they do not span ℝ³.' }, { say: 'linearly dependent', ok: true, why: 'Yes. One of them is a combination of the others.' }],
      done: () => this.g.finish(1) });
    const goal = 'Fly to the gate, then go through the arch that tells the truth.'; document.getElementById('goal').textContent = goal;
    this.beaconStar = this.add(glow(COL.gold, 7, 0.9)); this.beaconStar.position.copy(c).y += 11; this.group.remove(this.beacon);
  }
}
