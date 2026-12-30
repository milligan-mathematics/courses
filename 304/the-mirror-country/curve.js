// Walking around in curved space. Shared by several chapters: import from here, don't edit it while others are building.
//
//   class Curved   the player lives INSIDE a surface of curvature k (-1 hyperbolic, 0 flat, +1 elliptic or spherical) and sees along its straight lines.
//   class Globe    the player walks ON a small ball in ordinary space and can see that it is a ball.
//
// How Curved works: the player never leaves the middle of the three.js world. Walking changes this.F, the player's frame, and everything else is redrawn from there, in the
// shader, with the exact formulas (up and down stay ordinary). So whatever the player sees is true: what lies straight ahead looks straight, squares don't close, and a walk
// around a loop brings you home TURNED. (Seen from the side, a straight line on the ground looks bowed when k is not 0. That is real: it leaves you faster, or slower, than a flat one.) A world point is [x, y, w] with x² + y² + k w² = k (k = ±1), or [x, y, 1] when flat. Lengths are in "units" (radius of curvature = 1); R is how many
// meters one unit is.  To and from the page: W.disk(P) = [x, y] is the Poincaré disk (k = -1), stereographic (k = 1) or the plain plane divided by 2 (k = 0); W.point(x, y) undoes it.
import { THREE, bake, merge, rng, dispose } from './engine.js';
import { minimap } from './common.js';

/* ---------- the math, by itself (robots and generators use it too) ---------- */
export const Sk = (k, t) => (k < 0 ? Math.sinh(t) : k > 0 ? Math.sin(t) : t), Ck = (k, t) => (k < 0 ? Math.cosh(t) : k > 0 ? Math.cos(t) : 1);
export const mm = (A, B) => [0, 1, 2].map(i => [0, 1, 2].map(j => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j])), mv = (A, p) => A.map(r => r[0] * p[0] + r[1] * p[1] + r[2] * p[2]);
export const spin = a => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
export function push(k, dx, dy) { const r = Math.hypot(dx, dy); if (r < 1e-12) return spin(0); const a = Math.atan2(dy, dx), S = Sk(k, r), C = Ck(k, r); return mm(spin(a), mm([[k ? C : 1, 0, S], [0, 1, 0], [-k * S, 0, C]], spin(-a))); } // slide straight by (dx, dy)
export function inverse(k, F) { // of a motion of the world
  if (k) return [0, 1, 2].map(i => [0, 1, 2].map(j => F[j][i] * (i === 2 ? k : 1) * (j === 2 ? k : 1)));
  const [a, b, x] = F[0], [c, d, y] = F[1]; return [[a, c, -(a * x + c * y)], [b, d, -(b * x + d * y)], [0, 0, 1]];
}
export const form = (k, a, b) => a[0] * b[0] + a[1] * b[1] + k * a[2] * b[2];
export function tidy(k, F) { // rounding errors pile up over a long walk: make F an exact motion again
  const c = j => [F[0][j], F[1][j], F[2][j]], P = c(2), e1 = c(0), mix = (a, s, b) => a.map((x, i) => x + s * b[i]);
  if (k) { const n = Math.sqrt(Math.abs(form(k, P, P))); for (let i = 0; i < 3; i++) P[i] /= n; } else P[2] = 1;
  let a = k ? mix(e1, -form(k, e1, P) / form(k, P, P), P) : [e1[0], e1[1], 0]; const n = Math.sqrt(form(k, a, a)); a = a.map(x => x / n);
  let b = c(1); b = k ? mix(b, -form(k, b, P) / form(k, P, P), P) : [b[0], b[1], 0]; b = mix(b, -form(k, b, a), a); const m = Math.sqrt(form(k, b, b)); b = b.map(x => x / m);
  return [0, 1, 2].map(i => [a[i], b[i], P[i]]);
}
export const point = (k, x, y) => { const q = x * x + y * y, d = 1 + k * q; return k ? [2 * x / d, 2 * y / d, (1 - k * q) / d] : [2 * x, 2 * y, 1]; }, disk = (k, P) => [P[0] / (1 + P[2]), P[1] / (1 + P[2])];
const len = (k, q) => { const s = Math.hypot(q[0], q[1]); return k < 0 ? Math.asinh(s) : k > 0 ? Math.atan2(s, q[2]) : s; };
export function frameAt(k, P, ang = 0) { const s = Math.hypot(P[0], P[1]), d = len(k, P); return mm(s < 1e-12 ? spin(0) : push(k, P[0] / s * d, P[1] / s * d), spin(ang)); } // the motion that slides 0 straight to P, then turns by ang
export function seen(k, F, Q) { const q = mv(inverse(k, F), Q), s = Math.hypot(q[0], q[1]), d = len(k, q); return s < 1e-9 ? [0, 0, d] : [q[0] / s * d, q[1] / s * d, d]; } // where Q appears from frame F: [right, ahead, distance], all straight-line
export const dist = (k, P, Q) => seen(k, frameAt(k, P), Q)[2];
export const headTo = (k, P, Q) => { const s = seen(k, frameAt(k, P), Q); return Math.atan2(s[1], s[0]); }; // the angle for frameAt(k, P, angle) whose first axis aims at Q
export const go = (k, F, dx, dy) => mm(F, push(k, dx, dy)), where = F => [F[0][2], F[1][2], F[2][2]];
export const between = (k, P, Q, t) => where(go(k, frameAt(k, P, headTo(k, P, Q)), t * dist(k, P, Q), 0)); // the point a fraction t of the way along the straight segment
export function angleAt(k, A, B, C) { let a = Math.abs(headTo(k, A, B) - headTo(k, A, C)); return a > Math.PI ? 2 * Math.PI - a : a; } // the angle of triangle ABC at A
// Lines as mirrors. axis(F): the unit normal of the line that runs along the first axis of the frame F. side(k, n, P): 0 on the line, + on one side, - on the other, and Sk(k, distance) in size.
// mirror(k, n): the reflection in that line, as a motion with determinant -1. Multiply it onto points or frames. ends(F), k = -1: the two ideal points of F's line, ahead first, as points [x, y] of the unit circle.
export const axis = F => [F[0][1], F[1][1], F[2][1]], side = (k, n, P) => form(k, n, P);
export const mirror = (k, n) => { if (!k) throw new Error('mirror() is for k = 1 and k = -1'); return [0, 1, 2].map(i => [0, 1, 2].map(j => (i === j ? 1 : 0) - 2 * n[i] * n[j] * (j === 2 ? k : 1))); };
export const ends = F => [1, -1].map(s => { const x = F[0][2] + s * F[0][0], y = F[1][2] + s * F[1][0], h = Math.hypot(x, y); return [x / h, y / h]; });
// Regular tiles {n, q}: n sides, q around every corner. Inner radius (center to the middle of a side), outer radius (center to a corner), and the motions of all tiles within `far` of 0.
export const tileKind = (n, q) => Math.sign(Math.round(1e6 * (1 / n + 1 / q - 0.5)));
export function tileSize(n, q, flat = 1) { const k = tileKind(n, q), a = Math.PI / n, b = Math.PI / q; if (!k) return { k, inner: flat, outer: flat / Math.cos(a), side: 2 * flat * Math.tan(a) }; const ac = k < 0 ? Math.acosh : Math.acos; return { k, inner: ac(Math.cos(b) / Math.sin(a)), outer: ac(1 / (Math.tan(a) * Math.tan(b))), side: 2 * ac(Math.cos(a) / Math.sin(b)) }; }
export function tiles(n, q, far = 4, flat = 1) { // [{ F, P, gen (steps from the middle tile), id, next: [ids across each side] }]
  const { k, inner } = tileSize(n, q, flat), T = [{ F: spin(0), gen: 0 }], cell = 0.02, at = new Map(), key = P => { const d = disk(k, P); return P[2] < -0.999999 ? 'far' : k > 0 && P[2] < 0 ? 's' + Math.round(-d[0] / (d[0] ** 2 + d[1] ** 2) / cell) + ',' + Math.round(-d[1] / (d[0] ** 2 + d[1] ** 2) / cell) : P.slice(0, 2).map(x => Math.round(x / cell)).join(','); };
  const find = P => { const m = key(P); if (at.has(m)) return at.get(m); for (const t of near(P)) return t; return null; }, grid = new Map(), gk = P => P.map(x => Math.floor(x * 4)), put = t => { t.P = where(t.F); at.set(key(t.P), t); const g = gk(t.P).join(','); if (!grid.has(g)) grid.set(g, []); grid.get(g).push(t); };
  const near = P => { const [a, b, c] = gk(P), out = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let l = -1; l <= 1; l++) for (const t of grid.get([a + i, b + j, c + l].join(',')) ?? []) if (Math.hypot(t.P[0] - P[0], t.P[1] - P[1], t.P[2] - P[2]) < 1e-3 * (1 + Math.abs(P[2]))) out.push(t); return out; };
  T[0].id = 0; put(T[0]);
  for (let i = 0; i < T.length; i++) { const t = T[i]; t.next = []; for (let s = 0; s < n; s++) { const F = tidy(k, mm(t.F, mm(spin(2 * Math.PI * s / n), mm(push(k, 2 * inner, 0), spin(Math.PI))))), P = where(F); let u = find(P); if (!u && len(k, P) <= far && T.length < 6000) { u = { F, gen: t.gen + 1, id: T.length }; T.push(u); put(u); } t.next.push(u ? u.id : -1); } }
  return T;
}

/* ---------- drawing ---------- */
const VERT = `uniform mat3 A; uniform float k, R; attribute vec4 emb; varying vec3 vC, vQ; varying vec2 vO; varying float vD;
  float len(vec3 q){ float s = length(q.xy); return k < -.5 ? log(s + sqrt(s * s + 1.)) : k > .5 ? atan(s, q.z) : s; }
  void main(){ vec3 h; float up;
    #ifdef EMB
      h = emb.xyz; up = emb.w;
    #else
      vec2 p = vec2(position.x, -position.z) / R; float r = length(p); up = position.y; h = r < 1e-6 ? vec3(p, 1.) : k < -.5 ? vec3(p / r * sinh(r), cosh(r)) : k > .5 ? vec3(p / r * sin(r), cos(r)) : vec3(p, 1.);
    #endif
    #ifdef USE_INSTANCING
      h = mat3(instanceMatrix) * h;
    #endif
    vec3 q = A * h; float s = length(q.xy), d = len(q); vec2 o = s < 1e-6 ? q.xy : q.xy / s * d; vC = vec3(1.);
    #ifdef USE_COLOR
      vC = color;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vC *= instanceColor;
    #endif
    vD = d; vQ = q; vO = o; gl_Position = projectionMatrix * viewMatrix * vec4(o.x * R, up, -o.y * R, 1.); }`;
const FRAG = `uniform vec3 tint, fogc; uniform float opacity, fogd, add, k, soft; varying vec3 vC, vQ; varying vec2 vO; varying float vD;
  void main(){ if (k > .5) { float s = length(vQ.xy), d = atan(s, vQ.z); if (d > 3.05 || distance(vO, vQ.xy / max(s, 1e-5) * d) > .22) discard; } // a triangle that reaches past the far pole would be smeared all over the view
    if (soft > 0. && smoothstep(soft * .6, soft, vD) < .002 + .998 * fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453)) discard; // things in the player's face dissolve
    float f = exp(-pow(vD * fogd, 2.)); vec3 c = vC * tint; gl_FragColor = add > .5 ? vec4(c, opacity * f) : vec4(mix(fogc, c, f), opacity);
    #include <colorspace_fragment>
  }`;

export class Curved {
  // k: -1, 0 or 1. R: meters in one unit. fog: how fast things fade with distance (per unit). It takes over the player's walking; limit: how far from `home` the player may go.
  constructor(L, { k = -1, R = 8, fog = 0.28, fogColor = null, limit = Infinity, home = [0, 0, 1] } = {}) {
    Object.assign(this, { L, k, R, fog, limit, home, F: spin(0), pins: [], seen: [], trail: null }); this.fogc = new THREE.Color(fogColor ?? L.sky.fog ?? L.sky.mid); this.walked = 0;
    this.ok = () => true; // set this to a test on world points, to build walls: W.ok = P => ...
    L.W = this; L.move = (pos, d) => this.step(d.x / R, -d.z / R); L.every(() => this.redraw());
  }
  get P() { return where(this.F); }                      // where the player is
  goTo(P, ang = 0) { this.F = frameAt(this.k, P, ang); this.redraw(); }   // the player's compass starts out turned by ang from the straight slide out of 0
  step(dx, dy) { // (right, ahead) in the player's fixed directions; engine yaw turns the head on top of that
    const tr = (a, b) => { const F = tidy(this.k, go(this.k, this.F, a, b)), P = where(F); if (!this.ok(P) || (dist(this.k, this.home, P) > this.limit && dist(this.k, this.home, P) > dist(this.k, this.home, this.P))) return false; this.F = F; this.walked += Math.hypot(a, b); return true; };
    if (tr(dx, dy)) return; const turn = t => tr(dx * Math.cos(t) - dy * Math.sin(t), dx * Math.sin(t) + dy * Math.cos(t)); turn(0.7) || turn(-0.7) || turn(1.4) || turn(-1.4);
  }
  at(P, h = 0) { const s = seen(this.k, this.F, P); return new THREE.Vector3(s[0] * this.R, h, -s[1] * this.R); }       // where a world point appears now, as a three.js point. For items: pos: () => W.at(P, 1.2)
  to(v) { return where(go(this.k, this.F, v.x / this.R, -v.z / this.R)); }                                              // the world point that appears at a three.js place (for "where am I looking": see aim())
  aim(max = 40) { const c = this.L.e.camera, d = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion); if (d.y > -0.01) return null; const t = -c.position.y / d.y; return t > max ? null : this.to(new THREE.Vector3(c.position.x + d.x * t, 0, c.position.z + d.z * t)); }
  dist(P, Q = this.P) { return dist(this.k, P, Q); }
  disk(P = this.P) { return disk(this.k, P); }
  point(x, y) { return point(this.k, x, y); }
  heading() { // the player's gaze on the page at W.disk(): an angle for drawing an arrow on a map
    const a = this.L.p.yaw + Math.PI / 2, p = this.disk(), q = this.disk(where(go(this.k, this.F, Math.cos(a) * 1e-3, Math.sin(a) * 1e-3))); return Math.atan2(q[1] - p[1], q[0] - p[0]); }

  mat({ color = 0xffffff, opacity = 1, add = false, emb = false, vertexColors = false, side = THREE.DoubleSide, fog = 1, soft = 0 } = {}) { // soft: closer than this (in units) it dissolves, so that a tree or a post is never in the player's face
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side, vertexColors, transparent: add || opacity < 1, depthWrite: !add && opacity === 1, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, defines: emb ? { EMB: 1 } : {}, uniforms: { A: { value: new THREE.Matrix3() }, k: { value: this.k }, R: { value: this.R }, tint: { value: new THREE.Color(color) }, fogc: { value: this.fogc }, opacity: { value: opacity }, fogd: { value: this.fog * fog }, add: { value: add ? 1 : 0 }, soft: { value: soft } } });
    m.color = m.uniforms.tint.value; m.fade = x => { m.uniforms.opacity.value = x; if (x < 1) m.transparent = true; }; return m;
  }
  show(mesh, F = spin(0)) { mesh.frustumCulled = false; mesh.F = F; mesh.onBeforeRender = () => { const a = mm(inverse(this.k, this.F), mesh.F), u = mesh.material.uniforms; u.A.value.set(...a.flat()); mesh.material.uniformsNeedUpdate = true; }; return this.L.add(mesh); }
  // A solid thing (merge([bake(...), ...]) geometry, in meters, its middle at 0) standing at P, turned by ang. Move it later by changing mesh.F = frameAt(k, P, ang).
  put(geo, P, ang = 0, opt = {}) { return this.show(new THREE.Mesh(geo, this.mat({ vertexColors: !!geo.attributes.color, ...opt })), frameAt(this.k, P, ang)); }
  // The same thing many times: list of { F } or { P, ang }, with color c.
  many(geo, list, opt = {}) { const m = new THREE.InstancedMesh(geo, this.mat({ vertexColors: !!geo.attributes.color, ...opt }), list.length), M4 = new THREE.Matrix4(), c = new THREE.Color(); list.forEach((q, i) => { this.place(m, i, q.F ?? frameAt(this.k, q.P, q.ang ?? 0), M4); m.setColorAt(i, c.set(q.c ?? 0xffffff)); }); return this.show(m); }
  place(m, i, F, M4 = new THREE.Matrix4()) { M4.set(F[0][0], F[0][1], F[0][2], 0, F[1][0], F[1][1], F[1][2], 0, F[2][0], F[2][1], F[2][2], 0, 0, 0, 0, 1); m.setMatrixAt(i, M4); m.instanceMatrix.needsUpdate = true; }
  // Something that always faces the player (a sign or a glow): keep it at P, h meters up. Returns { P, h, obj, off() }.
  pin(obj, P, h = 1.6) { this.L.add(obj); const p = { P, h, obj, off: () => { this.pins.splice(this.pins.indexOf(p), 1); obj.removeFromParent(); } }; this.pins.push(p); obj.position.copy(this.at(P, h)); return p; }
  redraw() { for (const p of this.pins) p.obj.position.copy(this.at(p.P, p.h)); }

  geom(verts, idx) { const g = new THREE.BufferGeometry(), a = new Float32Array(verts.length * 4); verts.forEach((v, i) => { a.set(v[0], 4 * i); a[4 * i + 3] = v[1]; }); g.setAttribute('emb', new THREE.BufferAttribute(a, 4)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts.length * 3), 3)); g.setIndex(idx); return g; } // verts: [[world point, height], ...]
  // A straight line on the ground from P to Q (or a wall, with h > 0). w: width in meters. set(P, Q) redraws it.
  line(P, Q, { color = 0xffc857, w = 0.16, h = 0, y = 0.03, opacity = 1, add = false, fog = 1 } = {}) {
    const build = (P, Q) => { const D = dist(this.k, P, Q), n = Math.max(2, Math.ceil(D * 6)), F0 = frameAt(this.k, P, headTo(this.k, P, Q)), v = [], ix = []; for (let i = 0; i <= n; i++) { const F = go(this.k, F0, D * i / n, 0); if (h) { const p = where(F); v.push([p, y], [p, y + h]); } else v.push([where(go(this.k, F, 0, w / 2 / this.R)), y], [where(go(this.k, F, 0, -w / 2 / this.R)), y]); if (i < n) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); } return this.geom(v, ix); };
    const m = this.show(new THREE.Mesh(build(P, Q), this.mat({ color, opacity, add, emb: true, fog }))); m.set = (P, Q) => { m.geometry.dispose(); m.geometry = build(P, Q); return m; }; return m;
  }
  // The whole straight line through P at angle ang (as in frameAt), `far` units each way.
  ray(P, ang, far = 5, opt = {}) { const F = frameAt(this.k, P, ang); return this.line(where(go(this.k, F, opt.half ? 0 : -far, 0)), where(go(this.k, F, far, 0)), opt); }
  circle(P, r, { color = 0xffc857, w = 0.16, y = 0.03, opacity = 1, add = false, fill = false, n = 96 } = {}) { // all the points at distance r from P
    const build = (P, r) => { const F = frameAt(this.k, P), e = w / 2 / this.R, v = [], ix = []; for (let i = 0; i <= n; i++) { const a = 2 * Math.PI * i / n, c = Math.cos(a), s = Math.sin(a), r0 = fill ? 0 : r - e, r1 = fill ? r : r + e; v.push([where(go(this.k, F, c * r0, s * r0)), y], [where(go(this.k, F, c * r1, s * r1)), y]); if (i < n) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); } return this.geom(v, ix); };
    const m = this.show(new THREE.Mesh(build(P, r), this.mat({ color, opacity, add, emb: true }))); m.set = (P, r) => { m.geometry.dispose(); m.geometry = build(P, r); return m; }; return m;
  }
  // A filled triangle with straight sides. Bigger polygons: several triangles.
  tri(A, B, C, { color = 0xff8a3d, opacity = 0.4, add = false, y = 0.02, n = 18 } = {}) {
    const build = (A, B, C) => { const v = [], ix = [], id = (i, j) => i * (i + 1) / 2 + j; for (let i = 0; i <= n; i++) { const X = between(this.k, A, B, i / n), Y = between(this.k, A, C, i / n); for (let j = 0; j <= i; j++) { v.push([i ? between(this.k, X, Y, j / i) : A, y]); if (i < n) { ix.push(id(i, j), id(i + 1, j), id(i + 1, j + 1)); if (j < i) ix.push(id(i, j), id(i + 1, j + 1), id(i, j + 1)); } } } return this.geom(v, ix); };
    const m = this.show(new THREE.Mesh(build(A, B, C), this.mat({ color, opacity, add, emb: true }))); m.set = (A, B, C) => { m.geometry.dispose(); m.geometry = build(A, B, C); return m; }; return m;
  }
  // A floor of regular tiles {n, q}. colors: a function (tile) => hex. gap: how much of each tile to shrink away, 0 to 1. Returns { list, mesh, paint(id, hex), at(P) } where at(P) is the tile under P.
  floor(n, q, { far = 4.5, colors = t => (t.gen % 2 ? 0x24324f : 0x2d3d61), gap = 0.05, flat = 1, y = 0, opt = {} } = {}) {
    const S = tileSize(n, q, flat); if (S.k !== this.k) throw new Error(`{${n}, ${q}} tiles live in curvature ${S.k}, not ${this.k}`);
    const list = tiles(n, q, far, flat), F0 = spin(0), m = 5, rows = 4, v = [[[0, 0, 1], y]], ix = [], N = n * m, C = Array.from({ length: n }, (_, i) => where(go(this.k, F0, S.outer * Math.cos((2 * i + 1) * Math.PI / n), S.outer * Math.sin((2 * i + 1) * Math.PI / n)))); // corners; side s is centered at angle 2πs/n
    for (let r = 1; r <= rows; r++) for (let i = 0; i < N; i++) { const e = between(this.k, C[(Math.floor(i / m) + n - 1) % n], C[Math.floor(i / m)], (i % m) / m); v.push([between(this.k, [0, 0, 1], e, (1 - gap) * r / rows), y]); }
    const id = (r, i) => (r ? 1 + (r - 1) * N + (i % N) : 0); for (let r = 0; r < rows; r++) for (let i = 0; i < N; i++) { ix.push(id(r, i), id(r + 1, i), id(r + 1, i + 1)); if (r) ix.push(id(r, i), id(r + 1, i + 1), id(r, i + 1)); }
    const mesh = this.many(this.geom(v, ix), list.map(t => ({ F: t.F, c: colors(t) })), { emb: true, ...opt }), c = new THREE.Color(); mesh.renderOrder = -1;
    return { list, mesh, size: S, corner: (t, i) => mv(t.F, C[i]), paint: (i, hex) => { mesh.setColorAt(i, c.set(hex)); mesh.instanceColor.needsUpdate = true; }, at: P => { let best = null, b = 1e9; for (const t of list) { const f = this.k ? -this.k * form(this.k, t.P, P) : Math.hypot(t.P[0] - P[0], t.P[1] - P[1]); if (f < b) { b = f; best = t; } } return best; } };
  }
  // A ribbon on the ground (or, with h, a wall) through any list of world points: for paths that are not straight.
  path(pts, { color = 0xffc857, w = 0.16, h = 0, y = 0.03, opacity = 1, add = false, fog = 1 } = {}) {
    const build = pts => { const v = [], ix = [], n = pts.length - 1; pts.forEach((P, i) => { const a = i < n ? headTo(this.k, P, pts[i + 1]) : headTo(this.k, P, pts[i - 1]) + Math.PI, F = frameAt(this.k, P, a); if (h) v.push([P, y], [P, y + h]); else v.push([where(go(this.k, F, 0, w / 2 / this.R)), y], [where(go(this.k, F, 0, -w / 2 / this.R)), y]); if (i < n) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); }); return this.geom(v, ix); };
    const m = this.show(new THREE.Mesh(build(pts), this.mat({ color, opacity, add, emb: true, fog }))); m.set = pts => { m.geometry.dispose(); m.geometry = build(pts); return m; }; return m;
  }
  // ENDLESS ground (k = -1): a tile floor that follows the player, so there is no last tile. It is the same floor wherever they go; only its label for "the middle tile" changes.
  // When q is a multiple of n ({5, 5}, {4, 8}, {6, 6}) every tile gets a class c, 0 to 2^(n-1) - 1, that belongs to the place, neighbors always differ, and each class can have its own garden:
  //   decor: [{ geo, opt, spots: c => [{ x, y, ang, c: hex }] }], with x, y in units from the tile's middle. For other tiles with q even ({5, 4}) c is 0 or 1, and decor must be a single thing in the middle.
  // keep: P => bool, false where nothing may grow (call .fill() after changing it). far: about 5.3. Returns { list, base, near(P), corners, fill(), keep }.
  land(n, q, { far = 5.3, colors = c => (c % 2 ? 0x24324f : 0x2d3d61), decor = [], keep = () => true, gap = 0.03, m = 5, rows = 2, under = null } = {}) {
    const k = this.k, S = tileSize(n, q); if (k !== -1 || S.k !== k) throw new Error('land() is for tiles of the hyperbolic plane'); const list = tiles(n, q, far), many = q % n === 0, bit = Array.from({ length: n }, (_, i) => (i < n - 1 ? 1 << i : (1 << (n - 1)) - 1));
    const half = Array.from({ length: n }, (_, s) => mm(spin(2 * Math.PI * s / n), mm(push(k, 2 * S.inner, 0), spin(Math.PI - 2 * Math.PI * s / n)))); // half turns about the middles of the sides
    if (many) { const done = new Set([0]); for (const t of list) { const old = t.next.filter(u => u >= 0); t.next = half.map(h => { const G = tidy(k, mm(t.F, h)), P = where(G), u = old.find(j => Math.abs(list[j].P[0] - P[0]) + Math.abs(list[j].P[1] - P[1]) < 1e-3 * P[2]) ?? -1; if (u >= 0 && !done.has(u)) { done.add(u); list[u].F = G; } return u; }); } } // turn each tile so that these half turns alone carry it around: then a place has one frame, whatever the road
    list.forEach(t => { t.cls = many ? null : t.gen % 2; }); list[0].cls = 0; if (many) for (const t of list) t.next.forEach((u, s) => { if (u >= 0) list[u].cls ??= t.cls ^ bit[s]; });
    const N = n * m, C = Array.from({ length: n }, (_, i) => where(go(k, spin(0), S.outer * Math.cos((2 * i + 1) * Math.PI / n), S.outer * Math.sin((2 * i + 1) * Math.PI / n)))), edge = Array.from({ length: N }, (_, i) => between(k, C[(Math.floor(i / m) + n - 1) % n], C[Math.floor(i / m)], (i % m) / m)), v = [[[0, 0, 1], 0]], ix = [];
    for (let r = 1; r <= rows; r++) for (const e of edge) v.push([between(k, [0, 0, 1], e, (1 - gap) * r / rows), 0]); const id = (r, i) => (r ? 1 + (r - 1) * N + (i % N) : 0); for (let r = 0; r < rows; r++) for (let i = 0; i < N; i++) { ix.push(id(r, i), id(r + 1, i), id(r + 1, i + 1)); if (r) ix.push(id(r, i), id(r + 1, i + 1), id(r, i + 1)); }
    const mesh = this.many(this.geom(v, ix), list.map(t => ({ F: t.F })), { emb: true }), col = new THREE.Color(), M4 = new THREE.Matrix4(); mesh.renderOrder = -1;
    const kinds = many ? 1 << (n - 1) : 2, D = decor.map(d => { const spots = Array.from({ length: kinds }, (_, c) => d.spots(c).map(s => ({ F: go(k, spin(0), s.x ?? 0, s.y ?? 0), ang: s.ang ?? 0, c: s.c ?? 0xffffff })).map(s => ({ F: mm(s.F, spin(s.ang)), c: s.c }))), most = Math.max(1, ...spots.map(s => s.length)); return { spots, far: d.far ?? far - 1, mesh: this.many(d.geo, Array.from({ length: list.length * most }, () => ({ F: spin(0) })), { soft: 0.26, ...d.opt }) }; });
    if (under !== false) { const g = new THREE.Mesh(new THREE.CircleGeometry(700, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: under ?? this.fogc, fog: false })); g.position.y = -0.08; g.renderOrder = -2; this.L.add(g); }
    const near = (P, b = { F: spin(0), cls: 0 }) => { for (let i = 0; i < 60; i++) { const p = mv(inverse(k, b.F), P); let best = list[0], f = p[2] * 1.0005; for (const t of list) { const g = -form(k, t.P, p); if (g < f) { f = g; best = t; } } if (best === list[0]) break; b = { F: tidy(k, mm(b.F, best.F)), cls: b.cls ^ best.cls }; } return b; };
    const X = { list, mesh, corners: C, edge, size: S, keep, near, base: { F: spin(0), cls: 0 }, color: colors, fill: () => {
      const { F, cls } = X.base; mesh.F = F; list.forEach((t, i) => mesh.setColorAt(i, col.set(colors(t.cls ^ cls)))); mesh.instanceColor.needsUpdate = true;
      for (const d of D) { let i = 0; d.mesh.F = F; const lim = Math.cosh(d.far); for (const t of list) if (t.P[2] < lim) for (const s of d.spots[t.cls ^ cls]) { const G = mm(t.F, s.F); if (!X.keep(mv(F, where(G)))) continue; this.place(d.mesh, i, G, M4); d.mesh.setColorAt(i, col.set(s.c)); i++; } d.mesh.count = i; d.mesh.instanceMatrix.needsUpdate = d.mesh.instanceColor.needsUpdate = true; }
    } };
    const follow = () => { const b = near(this.P, X.base); if (b !== X.base) { X.base = b; X.fill(); } }; X.fill(); this.L.every(follow); return X;
  }
  // The way out of the curved world: clears everything and gives the player ordinary legs on ordinary flat ground, standing at pos. Call it inside this.g.blink(() => W.leave(...)), then build the flat room.
  leave({ pos = new THREE.Vector3(), yaw = 0, pitch = 0 } = {}) { const L = this.L; for (const o of [...L.group.children]) { o.removeFromParent(); dispose(o); } L.items = []; L.tickers = []; L.room = null; this.pins = []; delete L.move; L.W = null; L.ui.map(false); L.ui.read(''); const p = L.p; p.pos.copy(pos); p.vel.set(0, 0, 0); p.yaw = yaw; p.pitch = pitch; p.eye = L.eye ?? 1.6; L.e.frozen = false; }
  scatter(seed, n, far, make) { const r = rng(seed), out = []; for (let i = 0; i < n; i++) { const u = r(), a = 2 * Math.PI * r(), d = this.k < 0 ? Math.acosh(1 + u * (Math.cosh(far) - 1)) : this.k > 0 ? Math.acos(1 - u * (1 - Math.cos(far))) : far * Math.sqrt(u); out.push(make(where(push(this.k, d * Math.cos(a), d * Math.sin(a))), r, i)); } return out; } // n places spread evenly by AREA within `far` of 0
  // For a map of the world on a page (use inside minimap(L, 1.05, draw), or your own canvas): the points of the straight segment PQ in the disk.
  page(P, Q, n = 24) { return Array.from({ length: n + 1 }, (_, i) => this.disk(between(this.k, P, Q, i / n))); }
}

// The Poincaré disk as the corner map of a Curved world with k = -1. Live: the player's arrow, the land's tiles, and whatever draw functions are in `layers` ((ctx, atlas) => ..., use seg, line, dot, ring, words).
// F says which place (and which direction) is at the middle of the paper: center(P, seconds) slides a new place there. The world never notices.
export class Atlas {
  constructor(W, { land = null, rim = '#ffc857', paper = '#10142c', me = '#ffffff', shade = c => '#' + new THREE.Color(land.color(c)).getHexString() } = {}) {
    Object.assign(this, { W, land, F: spin(0), layers: [], trail: null, rim, showMe: true, hidden: false, busy: false }); const cv = document.createElement('canvas'); let key = '';
    minimap(W.L, 1.09, (ctx, h) => { this.ctx = ctx; this.h = h; const { X, Y, k: s, n } = h; if (this.hidden) { ctx.fillStyle = '#c3c8dd'; ctx.font = '600 24px "Libre Franklin","Segoe UI",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('no map here', n / 2, n / 2); return; }
      const now = this.F.flat().map(x => x.toFixed(5)).join(); if (now !== key) { key = now; cv.width = cv.height = n; const c = cv.getContext('2d'); c.fillStyle = paper; c.beginPath(); c.arc(X(0), Y(0), s, 0, 7); c.fill(); if (land) { const b = land.near(where(this.F), land.base), I = mm(inverse(-1, this.F), b.F); for (const t of land.list) { const A = mm(I, t.F), pts = land.edge.map(e => disk(-1, mv(A, e))); c.fillStyle = shade(t.cls ^ b.cls); c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); c.fill(); } } }
      ctx.drawImage(cv, 0, 0); ctx.save(); ctx.beginPath(); ctx.arc(X(0), Y(0), s, 0, 7); ctx.clip(); if (this.trail) this.curve(this.trail.map(P => this.z(P)), { c: '#ffffff', w: 4 }); ctx.restore(); for (const f of this.layers) { ctx.save(); f(ctx, this); ctx.restore(); }
      ctx.strokeStyle = this.rim; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(X(0), Y(0), s, 0, 7); ctx.stroke();
      if (this.showMe) { const [x, y] = this.z(W.P), a = -this.heading(), q = (r, b) => [X(x) + r * Math.cos(a + b), Y(y) + r * Math.sin(a + b)]; ctx.fillStyle = me; ctx.strokeStyle = '#10142c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...q(15, 0)); ctx.lineTo(...q(11, 2.5)); ctx.lineTo(...q(4, Math.PI)); ctx.lineTo(...q(11, -2.5)); ctx.closePath(); ctx.stroke(); ctx.fill(); } });
  }
  z(P) { return disk(-1, mv(inverse(-1, this.F), P)); }                 // where a world point is on the paper
  at(x, y) { return mv(this.F, point(-1, x, y)); }                       // the world point drawn at x + iy
  heading() { const a = this.W.L.p.yaw + Math.PI / 2, p = this.z(this.W.P), q = this.z(where(go(-1, this.W.F, Math.cos(a) * 1e-3, Math.sin(a) * 1e-3))); return Math.atan2(q[1] - p[1], q[0] - p[0]); }
  curve(pts, { c = '#ffc857', w = 4, dash = [], fill = null } = {}) { const { ctx, h: { X, Y } } = this; ctx.beginPath(); pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (c) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]); } }
  seg(P, Q, o) { this.curve(Array.from({ length: 25 }, (_, i) => this.z(between(-1, P, Q, i / 24))), o); }
  line(G, o = {}) { // the whole hyperbolic line along the first axis of frame G. square: mark the right angles at the rim
    const [p, q] = ends(mm(inverse(-1, this.F), G)), d = 1 + p[0] * q[0] + p[1] * q[1]; let pts; if (d < 1e-4) pts = [p, q]; else { const x = (p[0] + q[0]) / d, y = (p[1] + q[1]) / d, r = Math.sqrt(Math.max(0, x * x + y * y - 1)), a = Math.atan2(p[1] - y, p[0] - x); let b = Math.atan2(q[1] - y, q[0] - x) - a; b = Math.atan2(Math.sin(b), Math.cos(b)); pts = Array.from({ length: 41 }, (_, i) => [x + r * Math.cos(a + b * i / 40), y + r * Math.sin(a + b * i / 40)]); }
    this.curve(pts, o); if (o.square) for (const e of [p, q]) { const s = 0.085, t = [-e[1], e[0]], g = (u, v) => [e[0] * (1 - u) + t[0] * v, e[1] * (1 - u) + t[1] * v]; this.curve([g(s, 0), g(s, s), g(0, s)], { c: '#ffffff', w: 3 }); }
  }
  dot(P, c = '#ffc857', r = 7) { const [x, y] = this.z(P); this.spot(x, y, c, r); }
  spot(x, y, c = '#ffc857', r = 7) { const { ctx, h: { X, Y } } = this; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X(x), Y(y), r, 0, 7); ctx.fill(); }
  ring(P, r, o) { const G = frameAt(-1, P); this.curve(Array.from({ length: 73 }, (_, i) => this.z(where(go(-1, G, r * Math.cos(i * Math.PI / 36), r * Math.sin(i * Math.PI / 36))))), o); }
  words(t, x, y, c = '#ffffff', size = 22) { const { ctx, h: { X, Y } } = this; ctx.fillStyle = c; ctx.font = `700 ${size}px "Libre Franklin","Segoe UI",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, X(x), Y(y)); }
  center(P, sec = 1.6) { // slide the paper straight, so that P comes to its middle
    const from = this.F, s = seen(-1, from, P); this.busy = true; return this.W.L.e.tween(sec, x => { this.F = go(-1, from, s[0] * x, s[1] * x); }).then(() => { this.busy = false; });
  }
}

// A ball of radius R meters with the player standing on top. Walking rolls the ball, so three.js things inside `ball` just ride along. Points on it are unit vectors in the ball's own coordinates.
export class Globe {
  constructor(L, { R = 14, limit = null } = {}) { Object.assign(this, { L, R, k: 1, walked: 0, limit }); this.ball = L.add(new THREE.Group()); this.ball.position.y = -R; this.ok = () => true; L.G = this; L.move = (pos, d) => this.step(d.x / R, -d.z / R); }
  get P() { return new THREE.Vector3(0, 1, 0).applyQuaternion(this.ball.quaternion.clone().invert()); }
  step(dx, dy) { const old = this.ball.quaternion.clone(), a = Math.hypot(dx, dy); if (a < 1e-9) return; this.ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(dy, 0, dx).divideScalar(a), a)).normalize(); if (!this.ok(this.P)) { this.ball.quaternion.copy(old); return; } this.walked += a; this.ball.updateMatrixWorld(true); }
  spot(lat, lon) { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b)); } // degrees; the north pole (90, 0) is on top at the start
  goTo(P, up = null) { this.ball.quaternion.setFromUnitVectors(P.clone().normalize(), new THREE.Vector3(0, 1, 0)); if (up) { const v = up.clone().applyQuaternion(this.ball.quaternion); v.y = 0; if (v.lengthSq() > 1e-9) this.ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(v.x, -v.z))); } this.ball.updateMatrixWorld(true); } // with `up`: that point ends up straight ahead at yaw 0
  at(P, h = 0) { return P.clone().normalize().multiplyScalar(this.R + h).applyQuaternion(this.ball.quaternion).add(this.ball.position); }                                          // for items: pos: () => G.at(P, 1.2)
  dist(P, Q = this.P) { return P.angleTo(Q); }                                                                                                                                     // in radians; times R for meters
  stand(obj, P, turn = 0) { const n = P.clone().normalize(); obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn)); obj.position.copy(n.multiplyScalar(this.R)); this.ball.add(obj); return obj; } // feet on the ground, head up
  arc(P, Q, { color = 0xffc857, w = 0.2, y = 0.04, opacity = 1, long = false } = {}) { // the straight path (great circle) from P to Q; long: the other way around
    const build = (P, Q) => { const p = P.clone().normalize(), n = p.clone().cross(Q).normalize(), t = n.clone().cross(p); let a = P.angleTo(Q); if (long) { a = 2 * Math.PI - a; t.negate(); n.negate(); } const N = Math.max(2, Math.ceil(a * 16)), v = [], ix = []; for (let i = 0; i <= N; i++) { const c = p.clone().multiplyScalar(Math.cos(a * i / N)).addScaledVector(t, Math.sin(a * i / N)), e = w / 2 / this.R; for (const s of [e, -e]) v.push(...c.clone().addScaledVector(n, s).normalize().multiplyScalar(this.R + y).toArray()); if (i < N) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); return g; };
    const m = new THREE.Mesh(build(P, Q), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false, transparent: opacity < 1, opacity })); m.set = (P, Q) => { m.geometry.dispose(); m.geometry = build(P, Q); return m; }; this.ball.add(m); return m;
  }
}
export { bake, merge };
