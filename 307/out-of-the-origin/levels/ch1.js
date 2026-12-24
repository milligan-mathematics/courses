// Chapter 1. The player can only move inside the span of the vectors they carry.
import { Level, THREE, COL, css, M, wordGate, planeGrid, stone, pedestal, pick, int, shuffle, cross, combo, det3, onPlane } from '../common.js';
import { Arrow, grid, glow, sign, tube, col, num, dots } from '../engine.js';

const U = 3, V = { u: [2, 1, 0], v: [-1, 2, 0], w: [1, 0, 2] };
const len = a => Math.hypot(...a), big = a => Math.max(...a.map(Math.abs)), W = 1.7, Q = a => M(a[0], a[1], a[2], W);
// Practice puzzles. A walkable plane is spanned by u and v; its normal can't lean too far.
function plane(r, tier) { for (;;) { const v = () => [int(r, -2, 2), int(r, -2, 2), int(r, -2, 2)], a = v(), b = v(), n = cross(a, b); if (len(n) < 1.9 || Math.abs(n[2]) < 0.68 * len(n) || len(a) > 3.2 || len(b) > 3.2) continue; if (tier === 1 && a.concat(b).filter(x => x === 0).length < 2) continue; if (tier > 1 && n[0] === 0 && n[1] === 0) continue; return [a, b]; } }
const inside = (r, a, b, m) => { for (;;) { const c = [int(r, -m, m), int(r, -m, m)], x = combo([a, b], c); if (c[0] && c[1] && big(x) <= 7) return { x, c }; } };
const outside = (r, a, b, m) => { for (;;) { const { x } = inside(r, a, b, m), i = int(r, 0, 2), y = x.slice(); y[i] += pick(r, [-2, -1, 1, 2]); if (len(y) > 1 && big(y) <= 7 && Math.abs(det3(a, b, y)) > 0) return y; } };
export function gen(tier, r, k) {
  const kind = (tier === 1 ? ['opens', 'lose', 'opens', 'lose', 'in'] : ['opens', 'k', 'in', 'lose', 'k'])[(k - 1) % 5], m = tier === 1 ? 1 : tier, [u, v] = plane(r, tier);
  if (kind === 'opens') { const n = tier === 3 ? 4 : 3, opts = [{ x: outside(r, u, v, m), ok: true }]; while (opts.length < n) { const o = inside(r, u, v, m); if (!opts.some(p => p.x.join() === o.x.join())) opts.push(o); } return { kind, u, v, opts: shuffle(r, opts) }; }
  if (kind === 'lose') { const d = outside(r, u, v, m), t = pick(r, [-1, 2, -2]), s = tier === 1 ? [u, u.map(x => x * t || 0), v] : [u, v, inside(r, u, v, m).x, d], key = tier === 1 ? v : d; if (new Set(s.map(String)).size < s.length) return gen(tier, r, k); return { kind, u, v, set: shuffle(r, s), key }; }
  if (kind === 'in') { const yes = r() < 0.5, o = inside(r, u, v, m); return yes ? { kind, u, v, b: o.x, c: o.c } : { kind, u, v, b: outside(r, u, v, m) }; }
  for (;;) { const o = inside(r, u, v, m), i = int(r, 0, 2), w = o.x.slice(), e = [0, 0, 0]; e[i] = 1; if (!det3(u, v, e)) continue; let start; do start = w[i] + pick(r, [-5, -4, -3, 3, 4, 5]); while (Math.abs(start) > 9); return { kind, u, v, w, i, k: w[i], start, c: o.c }; }
}
export function valid(p) {
  const d = x => det3(p.u, p.v, x); if (p.kind === 'opens') return p.opts.filter(o => d(o.x)).length === 1 && p.opts.every(o => !!o.ok === !!d(o.x)); if (p.kind === 'in') return !!p.c === !d(p.b); if (p.kind === 'k') return d(p.w) === 0 && p.w[p.i] === p.k;
  const free = p.set.filter(x => { const rest = p.set.filter(y => y !== x); return rank(rest) < rank(p.set); }); return free.length === 1 && free[0].join() === p.key.join();
}
const rank = vs => { const A = vs.map(v => v.slice()); let r = 0; for (let j = 0; j < 3; j++) { const i = A.findIndex((x, k) => k >= r && Math.abs(x[j]) > 1e-9); if (i < 0) continue; [A[r], A[i]] = [A[i], A[r]]; for (let k = r + 1; k < A.length; k++) { const f = A[k][j] / A[r][j]; A[k] = A[k].map((x, l) => x - f * A[r][l]); } r++; } return r; };
const tup = v => `(${v.map(num).join(', ')})`, term = (c, n, first) => `${c < 0 ? (first ? '−' : ' − ') : first ? '' : ' + '}${Math.abs(c) === 1 ? '' : Math.abs(c)}*${n}*`, recipe = c => term(c[0], 'u', true) + term(c[1], 'v');
const comb = (a, b, c = 0) => [0, 1, 2].map(i => a * V.u[i] + b * V.v[i] + c * V.w[i]);
const P = a => M(a[0], a[1], a[2], U);

export default class extends Level {
  constructor(g) {
    super(g); this.speed = 7.5; this.eye = 1.55; this.have = []; this.on = []; this.flight = false; this.chord = [38, 50, 57, 62];
    this.sky = { top: 0x04050c, mid: 0x0d1024, bot: 0x04050c, fog: 0x0a0d20, density: 0.008, stars: 0.55 };
    const d = P(V.u); this.start = { pos: M(0, 0, 0), yaw: Math.atan2(-d.x, -d.z) + 0.75, pitch: -0.08 };
    this.zero = this.add(glow(COL.white, 1.6, 0.9)); this.tag = this.add(sign(['*0*'], { size: 0.4, billboard: true, bg: null })); this.tag.position.set(0, -0.45, 0);
  }
  // ---- practice ----
  load(p) {
    this.q = p; this.V = { u: p.u, v: p.v }; this.have = []; this.on = []; this.p.pos.set(0, 0, 0); this.p.yaw = 0; this.p.pitch = -0.05; this.flying = false; const carry = p.kind !== 'lose';
    const arrow = (v, c, name) => { const a = this.add(new Arrow(c, { r: 0.055 })).set(new THREE.Vector3(), Q(v)), s = this.add(sign([`*${name}* = `, col(...v)], { size: 0.24, billboard: true, color: css(c) })); s.position.copy(Q(v)).multiplyScalar(1.12).y += 0.55; return { a, s }; };
    this.pg = planeGrid(this, p.u, p.v, W); for (const x of [p.u, p.v]) { let a = Q(x).normalize(); for (const q of this.on) a.addScaledVector(q, -a.dot(q)); this.on.push(a.normalize()); }
    const n = cross(p.u, p.v), lift = (x, y, h) => { const z = -(n[0] * x + n[1] * y) / n[2]; return M(x, y, z).add(new THREE.Vector3(0, h, 0)); }, ring = (i, m, R = 5) => { const a = (i - (m - 1) / 2) * 0.62; return [R * Math.sin(a), R * Math.cos(a)]; };
    this.p.pos.copy(lift(0, -5, 0)); this.p.pitch = Math.max(-0.35, Math.min(0.35, Math.atan(-n[1] / n[2]))) - 0.08; if (carry) { arrow(p.u, COL.u, 'u'); arrow(p.v, COL.v, 'v'); this.ui.read(`You carry <span class="u"><b>u</b></span> = ${this.ui.html([col(...p.u)])} and <span class="v"><b>v</b></span> = ${this.ui.html([col(...p.v)])}<div class="sub">The glowing plane is their span.</div>`); } else this.ui.read('');
    if (p.kind === 'opens') {
      this.goal('Take the arrow that opens a new direction.', ['The others are combinations of *u* and *v*. Which one isn\'t?', `For each arrow, look for a and b with a*u* + b*v* equal to it. Two entries give you a and b, and the third is the check.`, `Take ${tup(p.opts.find(o => o.ok).x)}.`]);
      p.opts.forEach((o, i) => { const [x, y] = ring(i, p.opts.length); this.floating(o.x, lift(x, y, 1.3), [COL.violet, COL.w, COL.gold, COL.red][i], it => { if (o.ok) { this.take(it); this.fly(o.x); this.solved(`Yes. ${tup(o.x)} is not a combination of *u* and *v*, so now you can reach all of ℝ³.`); } else { this.take(it); this.s.no(); this.slip(); this.say(`${tup(o.x)} = ${recipe(o.c)}. It was already in your span.`); } }); });
    }
    if (p.kind === 'in') {
      const l = this.add(glow(COL.gold, 2.6, 0.95)), s = this.add(sign(['*b* = ', col(...p.b)], { size: 0.32, billboard: true })); l.position.copy(Q(p.b)); s.position.copy(l.position).y += 1.3; this.add(tube(Q(p.b), Q(p.b).setY(Q(p.b).y - 30), COL.gold, 0.02, 0.35));
      this.goal('Is *b* in the span of *u* and *v*?', ['You need a*u* + b*v* = *b*. That is three equations in two unknowns.', 'Solve two of the equations, then check the third.', p.c ? `It is: *b* = ${recipe(p.c)}.` : 'It isn\'t. The third equation fails.']);
      [['Yes, it is in the span', true, -0.8], ['No, it is not', false, 0.8]].forEach(([t, y, a]) => stone(this, lift(4.6 * Math.sin(a), 4.6 * Math.cos(a), 0), t, () => { if (y === !!p.c) this.solved(p.c ? `Right. *b* = ${recipe(p.c)}.` : 'Right. No amounts of *u* and *v* get there.'); else { this.s.no(); this.slip(); this.say(p.c ? 'Look again. There is a recipe for it.' : 'Look again. Try to find the recipe, and check all three entries.'); } }));
    }
    if (p.kind === 'k') {
      let k = p.start; const base = p.w.slice(), ent = x => x.map((e, i) => i === p.i ? 'k' : e), tip = this.add(new Arrow(COL.w, { r: 0.08 })), lab = this.add(sign(['*w* = ', col(...ent(base))], { size: 0.26, billboard: true, color: css(COL.w) })), dir = [0, 0, 0]; dir[p.i] = 1; const lo = base.slice(), hi = base.slice(); lo[p.i] = -9; hi[p.i] = 9; this.add(tube(Q(lo), Q(hi), COL.w, 0.015, 0.4));
      const show = () => { base[p.i] = k; tip.set(new THREE.Vector3(), Q(base)); lab.position.copy(Q(base)).y += 0.9; this.ui.read(`<span class="u"><b>u</b></span> = ${this.ui.html([col(...p.u)])} <span class="v"><b>v</b></span> = ${this.ui.html([col(...p.v)])} <span class="w"><b>w</b></span> = ${this.ui.html([col(...ent(base))])}<br>k = <span class="g"><b>${num(k)}</b></span>`); }; show();
      this.goal('Choose k so that *u*, *v* and *w* are linearly dependent.', ['Dependent means *w* lies in the plane of *u* and *v*. Watch its tip.', 'Find a and b from the two entries you know, then use them to get k.', `a = ${num(p.c[0])} and b = ${num(p.c[1])}, so k = ${num(p.k)}.`]);
      const at0 = lift(-2.6, 3.4, 0), g = this.add(pedestal(0x7d86ad)); g.position.copy(at0); const s = this.add(sign('k', { size: 0.4, billboard: true })); s.position.copy(at0).y += 1.7; this.item({ id: 'k', pos: at0.clone().add(new THREE.Vector3(0, 1.3, 0)), r: 3.2, label: 'k + 1', labelQ: 'k − 1', act: () => { if (k < 9) { k++; this.s.note(60 + k); show(); } }, actQ: () => { if (k > -9) { k--; this.s.note(60 + k); show(); } } });
      stone(this, lift(2.6, 3.4, 0), 'Lock it in', () => { if (k === p.k) this.solved(`Yes. With k = ${num(k)}, *w* = ${recipe(p.c)}, so it adds nothing new.`); else { this.s.no(); this.slip(); this.say('Those three are independent: *w* sticks out of the plane.'); } }, { label: 'Say they are dependent now' });
    }
    if (p.kind === 'lose') {
      const N = ['a', 'b', 'c', 'd'], C = [COL.u, COL.v, COL.w, COL.violet], A = p.set.map((x, i) => arrow(x, C[i], N[i]));
      this.goal('Which arrow can\'t you lose? Without it, your span gets smaller.', ['One arrow is not a combination of the others. All the rest are spare.', p.set.length === 3 ? 'Two of these are multiples of each other.' : 'Three of these lie in one plane. Which one is outside it?', `It is *${N[p.set.findIndex(x => x.join() === p.key.join())]}* = ${tup(p.key)}.`]);
      p.set.forEach((x, i) => { const [a, b] = ring(i, p.set.length, 5); stone(this, lift(a, b, 0), [`*${N[i]}* = `, col(...x)], () => { if (x.join() === p.key.join()) { this.group.attach?.(A[i].a); A[i].a.visible = A[i].s.visible = false; this.e.tween(1.6, q => { this.pg.grid.u.alpha.value = 0.75 * (1 - q); }); this.solved(`Yes. The others are all combinations of each other, but nothing replaces *${N[i]}*. Watch your world shrink without it.`); } else { this.s.no(); this.slip(); A[i].a.visible = A[i].s.visible = false; this.say(`Without *${N[i]}*, the others still reach everything it could. Here, have it back.`); this.e.wait(2.2).then(() => { if (!this.T.done) A[i].a.visible = A[i].s.visible = true; }); } }, { label: 'This one', color: 0x7d86ad, size: 0.24 }); });
    }
  }
  fly() { this.flying = true; const y0 = this.p.pos.clone(); this.e.sky.u.aur.value = 0.6; this.e.tween(2.6, x => { this.p.pos.y = y0.y + 3 * Math.sin(Math.PI * x / 2); this.e.sky.u.aur.value = 0.6 + 0.8 * Math.sin(Math.PI * x); }); }
  begin() {
    if (this.tier) { this.sky.aurora = 0.6; this.e.sky.look({ ...this.sky, mid: 0x2a2360, stars: 1 }); this.group.remove(this.tag); this.practice({ gen, load: p => this.load(p) }); return; }
    this.goal('Look around. Then try to walk.', ['Press W, A, S or D. Nothing will happen, and that is the point.']);
    this.tell('You are awake.', 'This is the origin. All of its coordinates are zero.'); this.stage = 'zero'; this.t = 0;
  }
  // Movement: project where you want to go onto the span of what you carry.
  setSpan() { this.on = []; for (const k of this.have) { let a = P(V[k]).normalize(); for (const q of this.on) a = a.addScaledVector(q, -a.dot(q)); this.on.push(a.normalize()); } }
  move(pos, d) {
    if (this.q) { if (!this.flying) onPlane(pos, d, cross(this.q.u, this.q.v)); return; }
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
