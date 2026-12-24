// What every chapter shares: walking, the word gate, picking things up.
import { THREE, COL, css, M, clamp, sign, glow, bake, merge, solid, at, glowMat, outCubic, rng, grid, dispose } from './engine.js';

export class Level {
  constructor(game) {
    this.g = game; this.e = game.engine; this.ui = game.ui; this.s = game.sound; this.p = game.engine.p;
    this.tier = game.tier ?? 0; this.room = null; this.group = new THREE.Group(); this.items = []; this.tickers = [];
    this.sky = { top: 0x05060f, mid: 0x141a3a, bot: 0x03040a }; this.start = { pos: new THREE.Vector3() }; this.chord = [36, 48, 55, 62];
  }
  begin() {}
  add(...o) { (this.room ?? this.group).add(...o); return o[0]; }
  item(it) { it.inRoom = !!this.room; this.items.push(it); return it; }
  drop(it) { it.off = true; const i = this.items.indexOf(it); if (i >= 0) this.items.splice(i, 1); }
  every(fn) { fn.inRoom = !!this.room; this.tickers.push(fn); return fn; }
  un(fn) { const i = this.tickers.indexOf(fn); if (i >= 0) this.tickers.splice(i, 1); }
  update(dt, t) { for (const f of [...this.tickers]) f(dt, t); }
  ground() { return 0; }
  ok() { return true; }
  move(pos, d) { // walk on the ground, sliding along edges
    const tr = (x, z) => { if (this.ok(x, z)) { pos.x = x; pos.z = z; return true; } return false; };
    if (!tr(pos.x + d.x, pos.z + d.z)) { const turn = a => tr(pos.x + d.x * Math.cos(a) - d.z * Math.sin(a), pos.z + d.x * Math.sin(a) + d.z * Math.cos(a)); turn(0.7) || turn(-0.7) || turn(1.4) || turn(-1.4); } // slide around whatever is in the way
    pos.y = this.ground(pos.x, pos.z);
  }
  learn(...ids) { ids.forEach(i => this.g.learn(i)); }
  say(t, o) { this.ui.say(t, o); }
  tell(...ms) { ms.forEach((m, i) => this.ui.say(m, { now: i === 0 })); }
  goal(t, hints = []) { this.ui.goal(t, hints); }

  /* ---- practice mode: this.tier is 1, 2 or 3 (0 in the story) ----
     practice({ gen, load }): gen(tier, r, k) returns a puzzle as plain data (r() is a random number in [0, 1), k counts from 1);
     load(p) builds it. Call slip() for a wrong try and solved(text) when it is done; the next puzzle loads by itself.
     Everything made with add, item and every after practice() starts belongs to the current puzzle and is cleared for the next one. */
  practice({ gen, load, of = 5 }) { this.T = { gen, load, of, k: 0, slips: 0, hints: 0, seen: new Set(), r: rng(this.g.seed ?? (Math.random() * 2 ** 31)) }; this.puzzle(); }
  puzzle() {
    const T = this.T; T.k++; T.done = false; let key; for (let i = 0; i < 40; i++) { T.p = T.gen(this.tier, T.r, T.k); key = JSON.stringify(T.p); if (!T.seen.has(key)) break; } T.seen.add(key);
    this.clearRoom(); this.g.progress(this); T.load(T.p);
  }
  clearRoom() { if (this.room) { this.group.remove(this.room); dispose(this.room); } this.room = new THREE.Group(); this.group.add(this.room); this.items = this.items.filter(i => !i.inRoom); this.tickers = this.tickers.filter(f => !f.inRoom); }
  slip() { if (this.T) this.T.slips++; }
  solved(text, wait = 3.2) {
    const T = this.T; if (T.done) return; T.done = true; this.s.win(); if (text) this.say(text); this.goal(T.k < T.of ? 'Solved. The next one is on its way.' : 'Solved. That was the last one.');
    this.e.wait(wait).then(() => { if (T.k < T.of) this.g.blink(() => { this.e.frozen = false; this.ui.read(''); this.puzzle(); }); else this.g.practiced(this); });
  }
}

export const pick = (r, a) => a[Math.floor(r() * a.length)];
export const int = (r, a, b) => a + Math.floor(r() * (b - a + 1)); // a to b, both included
export const shuffle = (r, a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const combo = (vs, c) => vs[0].map((_, j) => vs.reduce((s, v, i) => s + v[j] * c[i], 0));
export const det3 = (a, b, c) => dot(cross(a, b), c);

// A glowing grid on the plane through 0 spanned by a and b (math vectors in space), with a's and b's lattice lines. U is meters per unit.
export function planeGrid(L, a, b, U, opt = {}) {
  const X = M(...a), Y = M(...b), N = X.clone().cross(Y).normalize(), g = L.add(new THREE.Group()), gr = grid({ size: 160, unit: U, fade: 36, alpha: 0.75, floorA: 0.3, ...opt }); gr.setBasis([1, 0], [0, 1]);
  g.matrixAutoUpdate = false; g.matrix.makeBasis(X, N, Y.negate()); g.matrixWorldNeedsUpdate = true; g.add(gr); g.grid = gr; L.every(() => gr.u.eye.value.copy(L.p.pos)); return g;
}
// Walk on the plane through 0 with normal n (math vector, not vertical): you go where you point, and the height follows.
export function onPlane(pos, d, n, R = 14) { let x = pos.x + d.x, y = -(pos.z + d.z); const q = Math.hypot(x, y); if (q > R) { x *= R / q; y *= R / q; } pos.set(x, -(n[0] * x + n[1] * y) / n[2], -y); }
// A stone you can choose by pressing E. Returns { it, g }.
export function stone(L, pos, tokens, act, { label = 'Choose this', color = 0x9aa0b8, r = 3.4, size = 0.32 } = {}) {
  const g = L.add(new THREE.Group()); g.position.copy(pos); g.add(new THREE.Mesh(merge([bake(at(new THREE.DodecahedronGeometry(0.75, 0), 0, 0.55, 0), color)]), solid())); const s = sign(tokens, { size, billboard: true, maxW: 5 }); s.position.y = 1.65 + s.userData.size[1] / 2; g.add(s);
  const it = L.item({ pos: pos.clone().add(new THREE.Vector3(0, 1.1, 0)), r, label, act: () => act(o) }), o = { it, g, sign: s }; return o;
}

export function stoneArch(w = 2.6, h = 3.4, color = COL.stone, t = 0.45) {
  const parts = [bake(at(new THREE.BoxGeometry(t, h, t * 1.2), -w / 2 - t / 2, h / 2, 0), color), bake(at(new THREE.BoxGeometry(t, h, t * 1.2), w / 2 + t / 2, h / 2, 0), color)];
  const n = 9, R = w / 2 + t / 2;
  for (let i = 0; i < n; i++) { const a = Math.PI * (i + 0.5) / n, b = new THREE.BoxGeometry(t * 1.05, Math.PI * R / n * 1.04, t * 1.2); b.rotateZ(a); parts.push(bake(at(b, Math.cos(a) * R, h + Math.sin(a) * R, 0), color)); }
  return new THREE.Mesh(merge(parts), solid());
}

// A floating island: grassy top, rock tapering away below.
export function island(R, { top = 0x4e9a6b, rock = 0x59607c, seed = 1, h = 1.3 } = {}) {
  const r = rng(seed), cap = bake(at(new THREE.CylinderGeometry(R, R * 0.97, 0.5, 28), 0, -0.25, 0), top), g = new THREE.CylinderGeometry(R * 0.96, R * 0.12, R * h, 13, 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > R * h * 0.45) continue; const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.22 * Math.sin(a * 3 + seed) + 0.14 * Math.sin(a * 5 + y); p.setXYZ(i, p.getX(i) * k, y - R * 0.1 * Math.sin(a * 2 + seed), p.getZ(i) * k); }
  const parts = [cap, bake(at(g, 0, -0.5 - R * h / 2, 0), rock)];
  for (let i = 0; i < R * 1.6; i++) { const a = r() * 6.283, q = R * (0.72 + 0.22 * r()), s = 0.12 + 0.3 * r(); parts.push(bake(at(new THREE.IcosahedronGeometry(s, 0), Math.cos(a) * q, s * 0.4, Math.sin(a) * q), rock)); }
  return new THREE.Mesh(merge(parts), solid());
}
export function treeGeo(s = 1, leaf = 0x3f8f72, trunk = 0x6b4a3a) {
  return merge([bake(at(new THREE.CylinderGeometry(0.09 * s, 0.14 * s, 0.9 * s, 6), 0, 0.45 * s, 0), trunk), bake(at(new THREE.ConeGeometry(0.8 * s, 1.3 * s, 7), 0, 1.4 * s, 0), leaf), bake(at(new THREE.ConeGeometry(0.58 * s, 1.1 * s, 7), 0, 2.1 * s, 0), leaf), bake(at(new THREE.ConeGeometry(0.36 * s, 0.9 * s, 7), 0, 2.75 * s, 0), leaf)]);
}
export function pedestal(color = COL.stone) {
  return new THREE.Mesh(merge([bake(at(new THREE.CylinderGeometry(0.42, 0.55, 0.25, 8), 0, 0.12, 0), color), bake(at(new THREE.CylinderGeometry(0.3, 0.36, 0.75, 8), 0, 0.6, 0), color), bake(at(new THREE.CylinderGeometry(0.48, 0.34, 0.18, 8), 0, 1.05, 0), color)]), solid());
}

// Three arches, one true statement. Walk through it to finish the chapter.
export function wordGate(L, { center, yaw = 0, ask, options, done }) {
  const G = new THREE.Group(); G.position.copy(center); G.rotation.y = yaw; L.add(G);
  const board = sign(ask, { size: 0.42, maxW: 12.5, edge: css(COL.gold) }); board.position.set(0, 6.9 + board.userData.size[1] / 2, -0.4); G.add(board);
  const gap = 5, arches = options.map((o, i) => {
    const x = (i - (options.length - 1) / 2) * gap, g = new THREE.Group(); g.position.x = x; G.add(g);
    const a = stoneArch(2.5, 2.7, 0x7c85ad); g.add(a);
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.9).translate(0, 1.95, 0), glowMat(COL.gold, 0.2, { side: THREE.DoubleSide })); g.add(veil);
    const s = sign(o.say, { size: 0.36, maxW: 4.1 }); s.position.set(0, 4.55 + s.userData.size[1] / 2, 0.35); g.add(s);
    const l = glow(COL.gold, 3.2, 0.35); l.position.set(0, 1.7, 0); g.add(l);
    return { o, g, veil, s, l, x };
  });
  G.updateMatrixWorld(true);
  const q = `${L.ui.html(ask)}<ol class="opts">${options.map((o, i) => `<li><i>${['Left', 'Middle', 'Right'][i]}</i> ${L.ui.html(o.say)}</li>`).join('')}</ol>`;
  L.goal('Walk through the arch that tells the truth.', options.map((o, i) => o.ok ? null : `Not the ${['left', 'middle', 'right'][i]} one. ${o.why}`).filter(Boolean));
  let busy = false, shown = false; const back = new THREE.Vector3(0, 0, 9), c = new THREE.Vector3();
  const gate = { options, arches, G, go(i) { const a = arches[i]; L.p.pos.copy(a.g.getWorldPosition(new THREE.Vector3())); } };
  L.every((dt, t) => {
    arches.forEach((a, i) => { a.veil.material.opacity = a.shut ? 0.03 : 0.16 + 0.06 * Math.sin(t * 2 + i); });
    if (!shown && L.p.pos.distanceTo(G.position) < 30) { shown = true; L.ui.read(q); }
    if (busy) return;
    if (L.flight) { const f = L.p.pos.clone().sub(G.position), h = Math.hypot(f.x, f.z); if (h < 16 && Math.abs(f.y) < 14) L.p.pos.y -= f.y * (1 - Math.exp(-dt * 2.4 * (1 - h / 18))); } // when flying, settle onto the arches' level on the way in
    for (const a of arches) {
      a.g.getWorldPosition(c); const d = L.p.pos.clone().sub(c);
      if (Math.hypot(d.x, d.z) > 1.05 || d.y < -1.8 || d.y > 3.2 || a.shut) continue;
      busy = true; L.e.frozen = true;
      if (a.o.ok) { L.s.win(); L.ui.read(''); L.say(a.o.why); a.l.material.opacity = 1; L.e.tween(1.6, x => a.l.scale.setScalar(3 + x * 40)).then(done); }
      else {
        L.s.no(); a.shut = true; a.s.material.opacity = 0.35; a.l.material.opacity = 0.05; L.say(`Not that one. ${a.o.why}`, { hold: 1.4 });
        const from = L.p.pos.clone(), to = G.localToWorld(back.clone()); L.e.tween(0.7, x => L.p.pos.lerpVectors(from, to, x), outCubic).then(() => { busy = false; L.e.frozen = false; });
      }
      return;
    }
  });
  return gate;
}

// A small top-down map in the corner. draw(ctx, X, Y) gets helpers that turn math coordinates into pixels.
export function minimap(L, span, draw) {
  const cv = L.ui.map(true), ctx = cv.getContext('2d'), n = cv.width, k = n / (2 * span), X = x => n / 2 + x * k, Y = y => n / 2 - y * k; let wait = 0;
  const arrow = (x0, y0, x1, y1, c, w = 5) => { const a = Math.atan2(Y(y1) - Y(y0), X(x1) - X(x0)), l = Math.hypot(X(x1) - X(x0), Y(y1) - Y(y0)), h = Math.min(14, l * 0.5); ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(X(x0), Y(y0)); ctx.lineTo(X(x1) - Math.cos(a) * h * 0.8, Y(y1) - Math.sin(a) * h * 0.8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(X(x1), Y(y1)); ctx.lineTo(X(x1) - Math.cos(a - 0.45) * h, Y(y1) - Math.sin(a - 0.45) * h); ctx.lineTo(X(x1) - Math.cos(a + 0.45) * h, Y(y1) - Math.sin(a + 0.45) * h); ctx.fill(); };
  const poly = (ps, { fill, stroke, w = 3, dash = [], open = false }) => { ctx.beginPath(); ps.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); if (!open) ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]); } };
  const me = (x, y) => { const a = -L.p.yaw - Math.PI / 2; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(X(x) + Math.cos(a) * 11, Y(y) + Math.sin(a) * 11); ctx.lineTo(X(x) + Math.cos(a + 2.5) * 9, Y(y) + Math.sin(a + 2.5) * 9); ctx.lineTo(X(x) + Math.cos(a - 2.5) * 9, Y(y) + Math.sin(a - 2.5) * 9); ctx.fill(); };
  L.every(dt => { wait -= dt; if (wait > 0) return; wait = 0.05; ctx.clearRect(0, 0, n, n); draw(ctx, { X, Y, arrow, poly, me, n, k }); });
}

export const F_SHAPE = [[0, 0], [0.32, 0], [0.32, 0.62], [0.78, 0.62], [0.78, 0.9], [0.32, 0.9], [0.32, 1.22], [1, 1.22], [1, 1.5], [0, 1.5]];
export const mul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
export const app = (A, p) => A.map(r => r.reduce((s, x, k) => s + x * p[k], 0));
export const same = (A, B, e = 1e-6) => A.every((r, i) => r.every((x, j) => Math.abs(x - B[i][j]) < e));
export const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
export const I2 = [[1, 0], [0, 1]];
export { THREE, COL, css, M, clamp };
