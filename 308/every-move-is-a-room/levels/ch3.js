// Chapter 3. Every element is a room and every generator is a door: the Cayley graph of a dihedral group, from the inside.
import { Level, THREE, COL, css, wordGate, minimap, pick, int } from '../common.js';
import { glow, dots, num, rng } from '../engine.js';
import { House, LAYOUT, polygonPicture, distances, route, word, dirsOf, step } from '../house.js';
import A from '../groups.js';

const RS = G => [{ g: G.r, name: 'r', color: COL.u }, { g: G.s, name: 's', color: COL.v }], IJ = [{ g: 2, name: 'i', color: COL.u }, { g: 4, name: 'j', color: COL.v }];
export const group = n => n === 'Q' ? A.Q8() : A.D(n), gensOf = (n, G) => n === 'Q' ? IJ : RS(G);
// A random word, as a list of [door, direction]. No door right after its own inverse.
const ramble = (r, G, gens, len) => { const D = dirsOf(G, gens), w = []; while (w.length < len) { const m = pick(r, D), l = w[w.length - 1]; if (l && l[0] === m[0] && (l[1] !== m[1] || G.inv(gens[m[0]].g) === gens[m[0]].g)) continue; w.push(m); } return w; };
export const land = (G, gens, w, from = G.e) => w.reduce((a, [k, d]) => step(G, gens, a, k, d), from);

export function gen(tier, r, k) {
  const kind = (tier === 1 ? ['word', 'word', 'word', 'word', 'word'] : tier === 2 ? ['word', 'right', 'word', 'right', 'word'] : ['left', 'word', 'sand', 'left', 'word'])[k - 1] ?? 'word';
  for (;;) {
    const n = pick(r, tier === 1 ? [3, 4] : tier === 2 ? [4, 5, 6] : [5, 6, 'Q', 4]), G = group(n), gens = gensOf(n, G), d = distances(G, gens, G.e);
    if (kind === 'word') { const w = ramble(r, G, gens, tier === 1 ? int(r, 4, 6) : tier === 2 ? int(r, 6, 9) : int(r, 9, 13)), t = land(G, gens, w); if (d[t] < 1 || d[t] > w.length - 2) continue; return { kind, n, w, ans: t, par: d[t] }; }
    const a = int(r, 1, G.n - 1), b = int(r, 0, G.n - 1), c = int(r, 1, G.n - 1); if (kind === 'right' || kind === 'left') { const x = kind === 'right' ? G.op(G.inv(a), b) : G.op(b, G.inv(a)), y = kind === 'right' ? G.op(b, G.inv(a)) : G.op(G.inv(a), b); if (x === y || x === G.e || a === b || b === G.e) continue; return { kind, n, a, b, ans: x }; } // the two sides must give different answers
    const x = G.op(G.op(G.inv(a), b), G.inv(c)); if (x === G.e || a === c || x === b) continue; return { kind, n, a, b, c, ans: x };
  }
}
export function valid(p) {
  const G = group(p.n), gens = gensOf(p.n, G); if (p.kind === 'word') return land(G, gens, p.w) === p.ans && distances(G, gens, G.e)[p.ans] === p.par; const f = { right: x => G.op(p.a, x), left: x => G.op(x, p.a), sand: x => G.op(G.op(p.a, x), p.c) }[p.kind]; return G.elements().filter(x => f(x) === p.b).join() === String(p.ans);
}
const TONES = [0x46508a, 0x3f6f8a];
export default class extends Level {
  constructor(g) {
    super(g); this.speed = 5.5; this.eye = 1.7; this.chord = [38, 50, 57, 60, 65]; this.sky = { top: 0x0d1440, mid: 0x6a4a8a, bot: 0x120f2e, fog: 0x3a2f5e, density: 0.0085, aurora: 0.35, stars: 1, ca: 0x39c6dc, cb: 0xff8a3d }; this.start = { pos: new THREE.Vector3(), yaw: 0, pitch: 0 };
    const mist = this.add(dots(220, { color: 0x9a8ae0, size: 24, opacity: 0.08 })), r = rng(4); for (let i = 0; i < 220; i++) mist.p.set([150 * (r() - 0.5), -16 - 10 * r(), 150 * (r() - 0.5)], 3 * i);
  }
  // A house for D_n, with a little polygon in every room showing what that element does to it.
  build(n, { names = true, big = 15 } = {}) {
    if (this.H) { this.H.leave(); this.H.group.parent?.remove(this.H.group); this.pics?.forEach(p => p.parent?.remove(p)); this.tickers = this.tickers.filter(f => f.keep || f.inRoom); }
    const G = this.G = group(n), gens = this.gens = gensOf(n, G); this.H = new House(this, { G, gens, names, pos: n === 'Q' ? LAYOUT.spring(G, gens, { size: 17, seed: 3 }) : LAYOUT.prism(n, big), onMove: (a, k, d, b) => this.moved(a, k, d, b) }); G.elements().forEach(i => this.H.color(i, n !== 'Q' && i >= G.n / 2 ? TONES[1] : TONES[0])); this.H.color(G.e, 0x8a7430, 0.35);
    this.pics = n === 'Q' ? [] : G.elements().map(i => { const p = polygonPicture(n, 0.7).set(G.elements && this.G.perms ? this.G.perms[i] : A.permIdentity(n)); this.add(p); return p; }); this.every((dt, t) => this.pics.forEach((p, i) => { p.position.copy(this.H.P[i]).y += 2 + 0.08 * Math.sin(t + i); p.lookAt(this.e.camera.position.x, p.position.y, this.e.camera.position.z); }));
    this.H.faceDoor(0); this.p.pitch = 0.02; this.read();
  }
  moved(a, k, d, b) { this.read(); this.step2?.(a, k, d, b); }
  read(extra = '') { const H = this.H, w = H.word(), nm = this.known?.has(H.at) === false ? '?' : this.G.labels[H.at]; this.ui.read(`your walk: <span class="g"><b>${w}</b></span>${H.path.length ? ` = <b>${nm}</b>` : ''}<div class="sub">${extra || `Doors so far: ${H.path.length}. Each new door goes on the right.`}</div>`); }
  begin() {
    minimap(this, 1.18, (c, m) => this.H?.drawMap(c, m)); this.tickers.forEach(f => { f.keep = true; }); if (this.tier) { this.practice({ gen, load: p => this.load(p) }); return; }
    this.known = new Set([0]); this.build(3, { names: false }); this.H.rename(0, 'e'); this.tell('You know the six moves of a triangle. Here each one is a room.', 'The orange door is r, a turn. The blue door is s, a flip. This room is e: nothing done yet.');
    this.goal('Find all six rooms. Walk through the doors.', ['Orange doors turn the triangle and blue doors flip it. Look at the triangle floating in each room.', 'Go all the way around with r, then take one blue door and go around again.', 'From e: r, r, then s, then r, r.']); this.stage = 'six';
    this.step2 = (a, k, d, b) => { if (!this.known.has(b)) { this.known.add(b); const G = this.G; this.H.rename(b, G.labels[b]); this.H.color(b, b >= 3 ? 0x2f8fa8 : 0xb8662c, 0.25); this.s.arp([67, 71, 74], 0.07); this.read(); if (this.known.size === 2) this.tell(`You took the ${this.gens[k].name}${d < 0 ? '⁻¹' : ''} door, so this room is ${G.labels[b]}. Every room is named for the doors that lead there from e.`); if (this.known.size === 3) this.tell('Before, each new move went on the left. In a house, each new door goes on the right.', 'That is because a door moves the triangle from its own point of view: its own right, its own axis. Same group, same products.'); } if (this.known.size === 6) this.loop(); };
  }
  loop() {
    this.stage = 'loop'; this.learn('Cayley graph'); this.tell('All six, and there will never be a seventh. Any move you make from here lands in one of these rooms.', 'Now go home. Then find a walk that leaves e, uses both colors, and comes back to e without turning around.'); let home = this.H.at === 0;
    this.goal(home ? 'Walk a loop from e back to e that uses both colors and never doubles straight back.' : 'Go back to e first.', ['A blue door right after a blue door just undoes itself. So does r after r⁻¹.', 'Try blue, then orange, then blue again. Which door takes you home from there?', 'From e: s, r, s, r.']);
    if (home) this.H.path = []; this.read();
    this.step2 = (a, k, d, b) => {
      const P = this.H.path, G = this.G, l = P[P.length - 2]; if (home && l && l[0] === k && (l[1] !== d || k === 1)) { home = false; this.say('That door undid the one before it, so the loop starts over. Go back to e.'); this.goal('Go back to e first.', ['The room with the gold floor is e.']); }
      if (b !== 0) return; if (home && P.some(p => p[0] === 0) && P.some(p => p[0] === 1)) { const w = this.H.word(); this.s.win(); this.learn('relation'); this.tell(`${w} = e. You used ${P.length} doors and did nothing at all.`, 'Read the short one as srs = r⁻¹: from behind, the turn goes the other way.'); this.goal('Closed.'); this.step2 = null; this.e.wait(8).then(() => this.g.blink(() => this.four())); return; }
      home = true; this.H.path = []; this.read(); this.goal('Walk a loop from e back to e that uses both colors and never doubles straight back.', ['A blue door right after a blue door just undoes itself. So does r after r⁻¹.', 'Try blue, then orange, then blue again. Which door takes you home from there?', 'From e: s, r, s, r.']);
    };
  }
  four() {
    this.known = null; this.build(4, { big: 15 }); this.learn('dihedral group'); this.tell('A bigger house: the eight symmetries of a square.', 'Same two doors, and nearly the same rules. Now r⁴ = e.'); this.targets = [[[[0, 1], [0, 1], [0, 1]], 1], [[[1, 1], [0, 1], [1, 1], [0, 1], [0, 1]], 1], [[[1, 1], [0, 1], [0, 1], [0, 1]], 2]]; this.nth = 0; this.target();
  }
  target() { // walk there, but the door count is limited: simplify first
    const [w, par] = this.targets[this.nth], G = this.G, t = land(G, this.gens, w); this.H.jump(0); this.H.faceDoor(0); this.H.path = []; this.read(`Go to ${word(this.gens, w)} in at most ${num(par)} ${par === 1 ? 'door' : 'doors'}.`); const say = [['r³ takes three doors. Unless you know something.', 'Four orange doors bring you home. What does that say about going backward?', 'r³ = r⁻¹. Go through the other orange door, once.'], ['Work on the start of the word first: srs.', 'srs = r⁻¹. What is left after that?', 'srsr² = r⁻¹r² = r. One orange door.'], ['Slide the s past the turns. Every turn it passes gets reversed.', 'sr³ = r⁻³s, and r⁻³ = r.', 'sr³ = rs. Take r, then s.']][this.nth];
    this.goal(`Get to ${word(this.gens, w)} in at most ${['', 'one door', 'two doors'][par]}.`, say); this.step2 = (a, k, d, b) => { if (b === t) { this.s.win(); this.step2 = null; const how = word(this.gens, route(G, this.gens, 0, t)); this.say(`${word(this.gens, w)} = ${how === word(this.gens, w) ? G.labels[t] : how}. ${this.H.path.length} ${this.H.path.length === 1 ? 'door' : 'doors'} instead of ${w.length}.`); this.nth++; this.e.wait(4).then(() => this.g.blink(() => this.nth < this.targets.length ? this.target() : this.hundred())); } else if (this.H.path.length >= par) { this.s.no(); this.say(`Out of doors. This room is ${G.labels[b]}. Back to e.`); this.busy2 = true; this.e.wait(1.6).then(() => this.g.blink(() => this.target())); this.step2 = null; } };
  }
  hundred() {
    this.build(5, { big: 16 }); this.tell('One more house. This one belongs to a pentagon.', 'And here is a very long word.'); const G = this.G; this.H.path = []; this.read('Go to r¹⁰¹sr¹⁰¹ in one door.'); this.goal('Get to r¹⁰¹sr¹⁰¹ in one door.', ['In this house r⁵ = e. So what is r¹⁰¹?', 'r¹⁰¹ = r, because r¹⁰⁰ is twenty trips around. So the word is rsr.', 'rsr = s, because sr = r⁻¹s. Take the blue door.']);
    this.step2 = (a, k, d, b) => { this.step2 = null; if (b === G.s) { this.s.win(); this.tell('Two hundred and three moves, and you did it in one.', 'Two generators and three relations tell you everything about this group: r⁵ = e, s² = e, srs = r⁻¹.'); this.e.wait(8).then(() => this.g.blink(() => this.gate())); } else { this.s.no(); this.say(`That is ${G.labels[b]}. Back to e.`); this.e.wait(1.6).then(() => this.g.blink(() => { this.H.jump(0); this.hundred2(); })); } };
  }
  hundred2() { const f = this.G.s; this.H.faceDoor(1); this.read('Go to r¹⁰¹sr¹⁰¹ in one door.'); this.step2 = (a, k, d, b) => { this.step2 = null; if (b === f) { this.s.win(); this.tell('Two hundred and three moves, and you did it in one.', 'Two generators and three relations tell you everything about this group: r⁵ = e, s² = e, srs = r⁻¹.'); this.e.wait(8).then(() => this.g.blink(() => this.gate())); } else { this.s.no(); this.say('Not that one. Back to e.'); this.e.wait(1.6).then(() => this.g.blink(() => { this.H.jump(0); this.hundred2(); })); } }; }
  gate() { // a wide terrace beyond the house
    this.ui.read(''); this.ui.map(false); const c = this.c = new THREE.Vector3(0, 0, 60); this.floor = this.add(new THREE.Mesh(new THREE.CircleGeometry(16, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x46508a, fog: false }))); this.floor.position.copy(c); this.H.leave(); this.ok = (x, z) => Math.hypot(x - c.x, z - c.z) < 15; this.ground = () => 0; this.p.pos.copy(c).add(new THREE.Vector3(0, 0, 12)); this.p.yaw = 0; this.p.pitch = 0.1; const l = this.add(glow(COL.gold, 30, 0.35)); l.position.set(0, 10, 0);
    this.gateObj = wordGate(this, { center: c.clone().add(new THREE.Vector3(0, 0, -4)), yaw: 0, ask: 'In any dihedral group, sr is the same as ...', options: [{ say: 'rs', why: 'Only if the group were abelian. From behind, the turn goes the other way.' }, { say: 'r⁻¹s', ok: true, why: 'Yes. srs = r⁻¹, so sr = r⁻¹s. Moving s past a turn reverses the turn.' }, { say: 'e', why: 'That would make s and r inverses of each other, but s is its own inverse.' }], done: () => this.g.finish(3) });
  }
  // ---- practice ----
  load(p) {
    this.q = p; this.known = null; this.step2 = null; this.build(p.n, { big: Math.max(15, p.n * 3) }); const G = this.G, L = i => G.labels[i], H = this.H; H.path = [];
    const back = () => { H.jump(G.e); H.path = []; H.faceDoor(0); this.read(note); }; let note = '';
    if (p.kind === 'word') {
      note = `Get to ${word(this.gens, p.w)} in at most ${num(p.par)} ${p.par === 1 ? 'door' : 'doors'}.`; const how = word(this.gens, route(G, this.gens, G.e, p.ans)); G.elements().forEach(i => H.rename(i, i === G.e ? L(i) : null));
      this.goal(note, [p.n === 'Q' ? 'In Q₈, i² = j² = −1 and i⁴ = 1. Also ji = −ij, which is i³j.' : `Use r${{ 3: '³', 4: '⁴', 5: '⁵', 6: '⁶' }[p.n]} = e, s² = e and sr = r⁻¹s to shorten the word.`, `It simplifies to ${L(p.ans)}.`, `Walk ${how}.`]);
    } else { const eq = { right: `${L(p.a)} · x = ${L(p.b)}`, left: `x · ${L(p.a)} = ${L(p.b)}`, sand: `${L(p.a)} · x · ${L(p.c)} = ${L(p.b)}` }[p.kind], inv = a => L(G.inv(a)); note = `Find x: ${eq}`; this.goal(`Find the room x with ${eq}.`, ['Undo what is around x, on the same side it is on.', { right: `x = (${L(p.a)})⁻¹ · ${L(p.b)}. The first factor is ${inv(p.a)}.`, left: `x = ${L(p.b)} · (${L(p.a)})⁻¹. The last factor is ${inv(p.a)}.`, sand: `x = (${L(p.a)})⁻¹ · ${L(p.b)} · (${L(p.c)})⁻¹, which is ${inv(p.a)} · ${L(p.b)} · ${inv(p.c)}.` }[p.kind], `x = ${L(p.ans)}.`]); }
    back(); this.item({ always: true, pos: new THREE.Vector3(), when: () => !H.busy && !this.T.done, label: 'Say it: this is the room', labelQ: 'Back to the start', act: () => {
      if (H.at === p.ans) { if (p.kind === 'word' && H.path.length > p.par) { this.say(`Right room, but that took ${H.path.length} doors. It can be done in ${p.par}. Try again from the start.`); back(); return; } H.color(p.ans, 0x3ddc97, 0.6); H.rename(p.ans, L(p.ans)); this.solved(p.kind === 'word' ? `${word(this.gens, p.w)} = ${L(p.ans)}.` : `Yes. x = ${L(p.ans)}.`); }
      else { this.s.no(); this.slip(); this.say(p.kind === 'word' ? 'Not this one. Shorten the word first, then walk it.' : 'Not this one. Put it into the equation and see what you get.'); } }, actQ: () => this.g.blink(back) });
  }
}
