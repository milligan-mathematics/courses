// Chapter 5. Look along the null space and a cloud of shards collapses into a picture.
// Each shard is (picture point) + (random amount of k), so along k the random part disappears.
import { Level, THREE, COL, css, M, wordGate, pedestal, treeGeo, pick, int, shuffle, cross, dot } from '../common.js';
import { glow, glowMat, sign, num, rng, bake, merge, solid, at, dots, clamp } from '../engine.js';

const unit = v => { const L = Math.hypot(...v); return v.map(x => x / L); };
export const LENS = [
  { A: [[1, -2, 0], [0, 0, 1]], k: [2, 1, 0], cloud: 0 },
  { A: [[2, 1, 0], [0, 0, 1]], k: [-1, 2, 0], cloud: 0 },
  { A: [[1, -1, 0], [0, 1, -1]], k: [1, 1, 1], cloud: 1 },
  { A: [[1, 2, 2]], cloud: 2 },
];
const FONT = { N: '10001 11001 11001 10101 10011 10011 10001', U: '10001 10001 10001 10001 10001 10001 01110', L: '10000 10000 10000 10000 10000 10000 11111', I: '111 010 010 010 010 010 111', M: '10001 11011 10101 10101 10001 10001 10001', A: '01110 10001 10001 11111 10001 10001 10001', G: '01111 10000 10000 10011 10001 10001 01111', E: '11111 10000 10000 11110 10000 10000 11111', 3: '11110 00001 00001 01110 00001 00001 11110', '=': '0000 0000 1111 0000 1111 0000 0000', 2: '01110 10001 00001 00010 00100 01000 11111', '+': '00000 00100 00100 11111 00100 00100 00000', 1: '010 110 010 010 010 010 111', S: '01111 10000 10000 01110 00001 00001 11110', P: '11110 10001 10001 11110 10000 10000 10000', R: '11110 10001 10001 11110 10100 10010 10001', K: '10001 10010 10100 11000 10100 10010 10001', B: '11110 10001 10001 11110 10001 10001 11110', O: '01110 10001 10001 10001 10001 10001 01110', W: '10001 10001 10001 10101 10101 11011 10001', V: '10001 10001 10001 10001 10001 01010 00100', T: '11111 00100 00100 00100 00100 00100 00100', C: '01111 10000 10000 10000 10000 10000 01111', H: '10001 10001 10001 11111 10001 10001 10001', X: '10001 10001 01010 00100 01010 10001 10001', D: '11110 10001 10001 10001 10001 10001 11110', Z: '11111 00001 00010 00100 01000 10000 11111' };
export function letters(word) { // rows from top to bottom; each row is a list of x positions, at double resolution
  const rows = Array.from({ length: 14 }, () => []); let x = 0; for (const ch of word) { const g = FONT[ch].split(' '); g.forEach((r, i) => [...r].forEach((b, j) => { if (b === '1') for (const a of [0, 0.5]) for (const c of [0, 1]) rows[2 * i + c].push(x + j + a); })); x += g[0].length + 1; }
  const mid = (x - 1.5) / 2; return rows.map(r => r.map(v => v - mid));
}
const S = 0.6, H = 11, CEN = new THREE.Vector3(0, 9.5, -36);
const add = (p, q, t) => p.map((x, i) => x + t * q[i]);

// Practice: a random null space with a random word hidden along it.
const WORDS5 = ['SPAN', 'RANK', 'BASIS', 'ZERO', 'VECTOR', 'MATRIX', 'SPACE', 'PLANE', 'LINE', 'SOLVE', 'COLUMN', 'BEACON', 'COMET', 'NICE', 'HELLO'].filter(w => [...w].every(c => FONT[c])), gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a), red = v => { const g = v.reduce(gcd, 0) || 1, s = v.find(x => x) < 0 ? -1 : 1; return v.map(x => x * s / g || 0); };
export function gen(tier, r, k) {
  if (tier > 1 && k % 3 === 0) for (;;) { const a = [int(r, -3, 3), int(r, -3, 3), int(r, -3, 3)]; if (a.filter(x => x).length < 2 || (tier === 3 && a.some(x => !x)) || red(a).join() !== a.join()) continue; return { kind: 'row', A: [a] }; }
  for (;;) {
    const m = tier === 1 ? 2 : 3, v = [int(r, -m, m), int(r, -m, m), int(r, -m, m)], L = Math.hypot(...v); if (!L || Math.abs(v[2]) > 0.8 * L || red(v).map(Math.abs).join() !== v.map(Math.abs).join()) continue; if (tier === 1 && v[2] && r() < 0.5) continue; if (tier > 1 && v.filter(x => x).length < 2 + (tier > 2 ? 1 : 0)) continue;
    const rows = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(e => cross(v, e)).filter(x => x.some(y => y)).map(red); let a = rows[0], b = rows.find(x => cross(a, x).some(y => y)); if (!b) continue;
    if (tier > 1) { const s = pick(r, [-1, 1, 2]); b = b.map((x, i) => x + s * a[i]); } if (tier > 2) { const s = pick(r, [-1, 1]); a = a.map((x, i) => x + s * b[i]); } const A = [a, b]; if (tier > 2) { const s = pick(r, [1, 2, -1]), t = pick(r, [1, -1]); A.push(a.map((x, i) => s * x + t * b[i])); } if (A.flat().some(x => Math.abs(x) > 7)) continue; return { kind: 'null', A: A.map(q => q.map(x => x || 0)), k: v, word: pick(r, WORDS5) };
  }
}
export function valid(p) { if (p.kind === 'row') { const [u, v] = twoWays(p.A[0]), c = Math.abs(dot(unit(u), unit(v))); return dot(p.A[0], u) === 0 && dot(p.A[0], v) === 0 && c < 0.95 && [u, v].every(w => Math.abs(unit(w)[2]) < 0.985); } return p.A.every(q => dot(q, p.k) === 0) && p.A.some((x, i) => p.A.some((y, j) => j > i && cross(x, y).some(z => z))) && [...p.word].every(c => FONT[c]); }
// Two independent directions that the row a sends to 0. The camera can't look straight up, so neither one is vertical.
export function twoWays(a) { const n1 = red(a[0] || a[1] ? [a[1], -a[0], 0] : [1, 0, 0]); if (!a[2]) return [n1, [n1[0], n1[1], 3]]; const n3 = red([0, a[2], -a[1]]); return [n1, cross(n1, n3).some(x => x) ? n3 : red(cross(a, n1))]; }
function hide(p, r) { // the word (or three sheets) for one practice puzzle
  if (p.kind === 'row') { const n = unit(p.A[0]), e = unit(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), f = cross(n, e); return Array.from({ length: 660 }, (_, i) => { const q = 8.5 * Math.sqrt(r()), t = r() * 6.283; return add(add(n.map(v => v * ((i % 3) - 1) * 4), e, q * Math.cos(t)), f, q * Math.sin(t)); }); }
  const g = unit(p.k), right = unit([g[1], -g[0], 0]), up = cross(right, g), out = [], s = p.word.length > 5 ? 0.5 : S; letters(p.word).forEach((row, i) => row.forEach(x => out.push(add(add(up.map(v => v * (6.5 - i) * s / 2), right, x * s), g, (r() - 0.5) * 17)))); return out;
}
export function clouds() {
  const r = rng(21), k1 = unit(LENS[0].k), k2 = unit(LENS[1].k), one = [], a = letters('NULL'), b = letters('IMAGE'); // one cloud, two pictures
  a.forEach((ra, i) => { const rb = b[i], n = Math.max(ra.length, rb.length), sh = l => { const o = []; while (o.length < n) o.push(...l.map(v => [r(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1])); return o.slice(0, n); }, x1 = sh(ra), x2 = sh(rb); for (let j = 0; j < n; j++) one.push(add(add([0, 0, (6.5 - i) * S / 2], k2, -x1[j] * S), k1, x2[j] * S)); });
  const g = unit(LENS[2].k), right = unit([g[1], -g[0], 0]), up = [right[1] * g[2] - right[2] * g[1], right[2] * g[0] - right[0] * g[2], right[0] * g[1] - right[1] * g[0]], two = [];
  letters('3=2+1').forEach((row, i) => row.forEach(x => two.push(add(add(up.map(v => v * (6.5 - i) * S / 2), right, x * S), g, (r() - 0.5) * 17))));
  const n = unit(LENS[3].A[0]), e = unit([2, -1, 0]), f = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]], three = []; for (let i = 0; i < 660; i++) { const q = 8.5 * Math.sqrt(r()), t = r() * 6.283; three.push(add(add(n.map(v => v * ((i % 3) - 1) * 4), e, q * Math.cos(t)), f, q * Math.sin(t))); }
  return [one, two, three];
}
export default class extends Level {
  constructor(g) {
    super(g); this.speed = 7; this.eye = 1.7; this.chord = [37, 49, 56, 63]; this.lookWhileFrozen = true; this.pickWhileFrozen = true; this.z = 0; this.lens = false; this.stage = 0; this.hold = 0; this.dirs = [];
    this.sky = { top: 0x03040f, mid: 0x122a52, bot: 0x04060f, fog: 0x0c1c38, density: 0.008, aurora: 0.55, stars: 1, ca: 0x3ddc97, cb: 0x39c6dc }; this.start = { pos: new THREE.Vector3(0, 0, 7), yaw: 0, pitch: 0.16 }; const env = this.env = this.add(new THREE.Group()); // hidden while the lens is in use, so nothing blocks the shards
    const rail = []; for (let i = 0; i < 60; i++) { const a = i / 60 * 6.2832; rail.push(bake(at(new THREE.BoxGeometry(0.16, 1, 0.16), Math.cos(a) * 21.6, 0.5, Math.sin(a) * 21.6), 0x8a94c8), bake(at(new THREE.BoxGeometry(2.3, 0.12, 0.14), Math.cos(a) * 21.6, 1, Math.sin(a) * 21.6, -a + Math.PI / 2), 0x8a94c8)); }
    env.add(new THREE.Mesh(merge([bake(at(new THREE.CylinderGeometry(22, 20, 0.8, 60), 0, -0.4, 0), 0x3d4a74), bake(at(new THREE.CylinderGeometry(3.2, 3.6, 0.24, 40), 0, 0.12, 0), 0x55639a), bake(at(new THREE.ConeGeometry(18, 26, 24).rotateX(Math.PI), 0, -13.8, 0), 0x2c3558), ...rail]), solid()));
    const tr = new THREE.InstancedMesh(treeGeo(1.2, 0x2c7f7a), solid(), 14), m = new THREE.Matrix4(); for (let i = 0; i < 14; i++) { const a = -0.35 + i * 0.29 - (i > 6 ? 0 : 0.2); m.makeTranslation(Math.cos(a) * 18.6, 0, Math.sin(a) * 18.6); tr.setMatrixAt(i, m); } env.add(tr);
    const T = this.scope = new THREE.Group(); env.add(T); T.add(pedestal(0x8a94c8)); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 10, 40), new THREE.MeshBasicMaterial({ color: COL.gold, fog: false })); ring.position.y = 1.95; T.add(ring); const gl = new THREE.Mesh(new THREE.CircleGeometry(0.58, 32), glowMat(COL.v, 0.25, { side: THREE.DoubleSide })); gl.position.y = 1.95; T.add(gl); T.position.y = 0.2; this.ring = ring;
    this.data = clouds(); this.pts = this.add(dots(700, { color: 0xa9d8ff, size: 0.95, opacity: 0.95 })); this.core = this.add(dots(700, { color: 0xffffff, size: 0.42, opacity: 0.6 })); this.fill(0, 0);
    this.item({ pos: new THREE.Vector3(0, 1.9, 0), r: 5, when: () => !this.lens && this.stage < 4 && !this.busy, label: 'Look through the lens', act: () => this.enter() }); this.item({ pos: new THREE.Vector3(), always: true, when: () => this.lens && !this.busy && !this.q, label: 'Step back', act: () => this.leave() });
  }
  fill(i, dur = 2) { // move the shards into cloud i
    const d = this.data[i], n = 700, to = new Float32Array(n * 3), from = this.pts.p.slice(); for (let j = 0; j < n; j++) M(...d[j % d.length]).add(CEN).toArray(to, 3 * j); const put = x => { for (let j = 0; j < 3 * n; j++) this.pts.p[j] = this.core.p[j] = from[j] + (to[j] - from[j]) * x; this.pts.touch(); this.core.touch(); }; if (dur) this.e.tween(dur, put); else put(1);
  }
  // ---- practice ----
  load(p) {
    this.q = p; this.busy = false; this.dirs = []; this.left = this.nag = false; this.hold = 0; this.stage = p.kind === 'row' ? 3 : 0; this.data = [hide(p, this.T.r)]; this.fill(0, 1.4); if (!this.lens) this.enter(); else this.e.frozen = true; this.p.yaw = 0; this.p.pitch = 0.1; const g = p.k && unit(p.k), deg = x => Math.round(x * 180 / Math.PI), side = g && deg(Math.atan2(g[0], g[1])), t = v => `(${v.map(num).join(', ')})`;
    if (p.kind === 'row') { const [n1, other] = twoWays(p.A[0]); this.goal('One row. Find two independent directions that A sends to 0.', ['One equation in three unknowns has two parameters.', 'Set one unknown to 0 and choose the other two to cancel.', `${t(n1)} works, and so does ${t(other)}.`]); }
    else this.goal('Find the null space of A. There is a word hidden along it.', ['Solve A*x* = *0* by row reduction, then look along your answer.', `${t(p.k)} is in the null space.`, `Look ${side ? `${Math.abs(side)}° to the ${side > 0 ? 'right' : 'left'} of straight ahead` : 'straight ahead'}${g[2] ? ` and ${Math.abs(deg(Math.asin(g[2])))}° ${g[2] > 0 ? 'up' : 'down'}` : ', level'}.`]);
  }
  begin() { if (this.tier) { this.p.pos.set(0, 0.2, 2); this.practice({ gen, load: p => this.load(p) }); return; } this.tell('A cloud of shards hangs over the edge. It looks like nothing at all.', 'The lens in the middle flattens whatever you see through it. Go and look.'); this.goal('Walk to the lens in the middle and look through it.', ['Press E at the gold ring.']); }
  enter() {
    this.lens = true; this.e.frozen = true; this.s.rush(1.4); this.p.pos.set(0, 0.2, 2); if (!this.q) this.goalFor(); const z0 = this.z; this.e.tween(this.e.gentle ? 0.01 : 1.5, x => { this.z = z0 + (1 - z0) * x; }); if (!this.told && !this.q) { this.told = true; this.tell('Now you circle the cloud as you look around. Try it.', 'Everything along your line of sight lands on one spot.'); }
  }
  leave() { this.lens = false; this.s.rush(1, { from: 900, to: 300 }); this.p.yaw = 0; this.p.pitch = 0.16; const z0 = this.z; this.e.tween(this.e.gentle ? 0.01 : 1.2, x => { this.z = z0 * (1 - x); }).then(() => { this.e.frozen = false; }); this.ui.read(''); }
  goalFor() {
    this.goal(...[['Find the direction *g* that A sends to *0*. Turn until A*g* = *0*.', ['Turn slowly and watch the numbers in A*g*. You want both to be 0.', 'The second row says z = 0, so look level. The first row says x = 2y.', '*g* points along (2, 1, 0): level, and about 63° to the right of straight ahead.']], ['Same cloud, different matrix. Turn until A*g* = *0*.', ['Solve A*x* = *0* for this new matrix.', 'z = 0, and 2x + y = 0.', '*g* points along (−1, 2, 0): level, and about 27° to the left of straight ahead.']], ['New shards, and this direction is tilted. Turn until A*g* = *0*.', ['Row one says x = y. Row two says y = z.', '*g* points along (1, 1, 1).', 'Look 45° to the right and about 35° up.']], ['This matrix has only one row. Find two different directions it sends to 0.', ['You need x + 2y + 2z = 0. That is one equation in three unknowns.', 'Two of the unknowns are free. For example, (2, −1, 0) works, and so does (0, 1, −1).', 'Look level and 117° to the right for (2, −1, 0). For (0, 1, −1), look straight ahead and 45° down.']]][this.stage]);
  }
  camera(c) { // pull back while zooming in, until the view is nearly a parallel projection
    const z = this.z; this.env.visible = z < 0.45; if (z <= 0) { if (this.far) { c.fov = this.e.baseFov; c.near = 0.08; c.updateProjectionMatrix(); this.far = false; } this.pts.material.size = 0.95; this.core.material.size = 0.42; return; }
    const b = this.e.baseFov * Math.PI / 360, tb = Math.tan(b), h = H * Math.max(1, 1.25 / c.aspect), fovT = h / 504, t = Math.exp(Math.log(tb) + (Math.log(fovT) - Math.log(tb)) * z), dist = h / t, g = M(...this.e.gaze()), eye = c.position.clone(), orbit = CEN.clone().addScaledVector(g, -dist), k = Math.min(1, z * 1.6);
    c.position.lerpVectors(eye, orbit, k * k * (3 - 2 * k)); c.fov = Math.atan(t) * 360 / Math.PI; c.near = z > 0.5 ? Math.max(0.08, Math.min(150, dist - 40)) : 0.08; c.updateProjectionMatrix(); this.far = true; this.pts.material.size = 0.95 * tb / t; this.core.material.size = 0.42 * tb / t;
  }
  update(dt, t) {
    super.update(dt, t); this.ring.rotation.y = t * 0.6; if (!this.lens || this.z < 0.98 || this.stage > 3) return;
    const L = this.q ?? LENS[this.stage], g = this.e.gaze(), y = L.A.map(r => r.reduce((s, x, i) => s + x * g[i], 0)), m = Math.max(...y.map(Math.abs)), near = clamp(1 - m / 1.2, 0, 1);
    this.ui.read(`A = ${this.ui.html([{ m: L.A }])}<br>looking along <b>g</b> = ${this.ui.html([{ m: g.map(x => [x.toFixed(2).replace('-', '−')]) }])}<br>A<b>g</b> = <span class="${m < 0.05 ? 'good' : 'g'}">${this.ui.html([{ m: y.map(x => [x.toFixed(2).replace('-', '−').replace(/^−0\.00$/, '0.00')]) }])}</span>${this.stage === 3 ? `<div class="sub">Directions found: ${this.dirs.length} of 2</div>` : ''}`);
    this.pts.material.color.setHSL(0.58 - 0.47 * near ** 3, 0.85, 0.72); if (this.busy) return;
    this.tickT = (this.tickT ?? 0) - dt; if (near > 0.55 && this.tickT < 0) { this.s.note(60 + Math.round(24 * near), { len: 0.12, vol: 0.05 }); this.tickT = 0.75 - 0.62 * near; }
    if (this.stage < 3 && m < 0.09 && !this.e.keys.size) { const k = M(...unit(L.k)), s = Math.sign(k.dot(M(...g))), w = k.multiplyScalar(s), yaw = Math.atan2(-w.x, -w.z), pit = Math.asin(w.y); let d = yaw - this.p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.p.yaw += d * dt * 2.2; this.p.pitch += (pit - this.p.pitch) * dt * 2.2; } // a little help at the end
    if (m > 0.3) this.left = this.dirs.length > 0; this.hold = m < 0.03 ? this.hold + dt : 0; if (this.hold > 0.7) { this.hold = 0; this.found(g); }
  }
  found(g) {
    const s = this.stage; if (this.q && s < 3) { this.busy = true; this.solved(`${this.q.word}. The scatter was all along (${this.q.k.map(num).join(', ')}), so A sent it to *0*.`, 4); return; }
    if (s === 3) { if (this.dirs.some(d => Math.abs(d[0] * g[0] + d[1] * g[1] + d[2] * g[2]) > 0.96)) { if (this.left && !this.nag) { this.nag = true; this.say('That direction is too close to the one you have. Turn further, and bring A*g* back to 0.'); } return; } this.dirs.push(g); this.s.arp([67, 74, 79]); if (this.dirs.length < 2) { this.say('Three sheets of shards turned into three lines. That is one direction. Find another.'); return; } }
    if (this.q) { this.busy = true; this.solved('Two independent directions, so the null space is a plane and the image is a line. 3 = 1 + 2.', 3.6); return; }
    this.busy = true; this.s.win(); const back = s < 3 && LENS[s].k.reduce((a, x, i) => a + x * g[i], 0) < 0;
    if (s === 0) { this.learn('null space'); this.tell(`The scatter was all along (2, 1, 0), and A sends (2, 1, 0) to *0*. So it vanished.${back ? ' You are reading it from behind, which works too: −*g* is also in null A.' : ''}`, 'Everything A sends to *0* is called its null space.'); }
    if (s === 1) { this.learn('image'); this.tell('The very same shards. Another null space, so another picture.', 'What is left after the collapse is flat. Every output of A lands there, and it is called the image.'); }
    if (s === 2) { this.learn('dimension theorem'); this.tell('3 = 2 + 1. Three dimensions went in, two survived in the image, and one collapsed.', 'That count works for every matrix.'); }
    if (s === 3) this.tell('Two independent directions, so the null space is a whole plane. Only one dimension survives.', '3 = 1 + 2 this time.');
    this.e.wait(s === 3 ? 6 : 7.5).then(() => { this.busy = false; this.stage++; if (s === 3) { this.leave(); this.gate(); return; } if (s > 0) this.fill(LENS[s + 1].cloud); this.goalFor(); this.say(['The lens changes. Look again.', 'New shards, new matrix.', 'One more matrix, with a single row.'][s], { now: false }); });
  }
  gate() {
    this.gateObj = wordGate(this, { center: new THREE.Vector3(0, 0, 14.5), yaw: Math.PI, ask: 'A is a 3 × 5 matrix with rank 3. The dimension of its null space is ...', options: [{ say: '0', why: 'Five dimensions can\'t fit into three without losing something.' }, { say: '2', ok: true, why: 'Yes. Five dimensions go in, three survive in the image, and two collapse.' }, { say: '3', why: 'Three is the dimension of the image. The null space gets what is left of the five.' }], done: () => this.g.finish(5) }); this.say('Turn around. The gate is behind the lens.', { now: false });
  }
  ground(x, z) { return Math.hypot(x, z) < 3.3 ? 0.24 : 0; }
  ok(x, z) { const r = Math.hypot(x, z); return r < 21 && r > 0.75; }
}
