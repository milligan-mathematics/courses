// Data tools for this game. Shared by several chapters: import from here, don't edit it while others are building.
import { THREE, COL, M, dots, rng } from './engine.js';

/* ---------- numbers (all averages divide by n, as in the course) ---------- */
export const sum = a => a.reduce((s, x) => s + x, 0), mean = a => sum(a) / a.length, variance = a => { const m = mean(a); return mean(a.map(x => (x - m) ** 2)); }, sd = a => Math.sqrt(variance(a)), cov = (a, b) => { const m = mean(a), k = mean(b); return mean(a.map((x, i) => (x - m) * (b[i] - k))); }, corr = (a, b) => cov(a, b) / (sd(a) * sd(b));
export const dotp = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), norm = a => Math.sqrt(dotp(a, a));
export function solve(A, b) { // a square system, by elimination; null if it is singular
  const n = b.length, m = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(m[k][i]) > Math.abs(m[p][i])) p = k; if (Math.abs(m[p][i]) < 1e-11) return null; [m[i], m[p]] = [m[p], m[i]]; for (let k = 0; k < n; k++) if (k !== i) { const f = m[k][i] / m[i][i]; for (let j = i; j <= n; j++) m[k][j] -= f * m[i][j]; } } return m.map((r, i) => r[n] / r[i]); }
export function lsq(X, y, alpha = 0, free = [0]) { // least squares for the rows X: the parameters. alpha > 0: ridge, with no rent on the columns in `free` (the intercept)
  const p = X[0].length, A = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => sum(X.map(r => r[i] * r[j])) + (i === j && !free.includes(i) ? alpha : 0))); return solve(A, Array.from({ length: p }, (_, i) => sum(X.map((r, k) => r[i] * y[k])))); }
export const line = (xs, ys) => { const [c, m] = lsq(xs.map(x => [1, x]), ys); return { m, c }; }, sse = (f, xs, ys) => sum(xs.map((x, i) => (ys[i] - f(x)) ** 2)), poly = (th, x) => th.reduceRight((s, t) => s * x + t, 0), powers = (x, d) => Array.from({ length: d + 1 }, (_, i) => x ** i);
export function eig2(a, b, d) { // of the symmetric matrix [[a, b], [b, d]]: [{ val, vec }, { val, vec }], bigger first, unit vectors
  const t = (a + d) / 2, q = Math.hypot((a - d) / 2, b), th = Math.abs(b) < 1e-12 && a >= d ? 0 : Math.atan2(2 * b, a - d) / 2; return [{ val: t + q, vec: [Math.cos(th), Math.sin(th)] }, { val: t - q, vec: [-Math.sin(th), Math.cos(th)] }]; }
export const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), bell = (x, mu = 0, s = 1) => Math.exp(-((x - mu) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
export function area(z) { // the area under the standard bell to the left of z (good to about 1e-7)
  const t = 1 / (1 + 0.2316419 * Math.abs(z)), p = bell(z) * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - p : p; }
export const bell2 = (x, y, mx, my, a, b, d) => { const D = a * d - b * b, u = x - mx, v = y - my; return Math.exp(-(d * u * u - 2 * b * u * v + a * v * v) / (2 * D)) / (2 * Math.PI * Math.sqrt(D)); }; // covariance matrix [[a, b], [b, d]]
export const cloud = (r, n, mx, my, a, b, d) => { const l = Math.sqrt(a), k = b / l, q = Math.sqrt(d - k * k); return Array.from({ length: n }, () => { const u = gauss(r), v = gauss(r); return [mx + l * u, my + k * u + q * v]; }); }; // n random points from that bell
export const relu = z => Math.max(0, z), sigmoid = z => 1 / (1 + Math.exp(-z));

/* ---------- a swarm of fireflies: one point of data each ---------- */
// put(i, v3, color, size) or set(list) with list[i] = { p: Vector3, c: hex, s: meters }. flyTo(list, seconds) moves them smoothly. They bob a little unless still = true. at(i) is where one is (without the bob).
export class Swarm {
  constructor(L, max, { size = 0.5, core = 0.09, still = false } = {}) {
    this.L = L; this.n = 0; this.max = max; this.core = core; this.pos = Array.from({ length: max }, () => new THREE.Vector3()); this.c = new Float32Array(max * 3); this.s = new Float32Array(max).fill(1); this.run = 0; this.still = still;
    this.halo = dots(max, { size, opacity: 0.9 }); this.halo.geometry.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); this.halo.material.vertexColors = true; this.halo.material.color.set(0xffffff);
    this.body = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ fog: false }), max); this.body.frustumCulled = false; this.body.setColorAt(0, new THREE.Color(1, 1, 1)); L.add(this.halo, this.body); this.m4 = new THREE.Matrix4(); this.k = new THREE.Color(); L.every((dt, t) => this.draw(t)); this.draw(0);
  }
  put(i, p, c, s) { this.pos[i].copy(p); if (c !== undefined) this.paint(i, c); if (s !== undefined) this.s[i] = s; this.n = Math.max(this.n, i + 1); }
  paint(i, c) { this.k.set(c).toArray(this.c, 3 * i); this.body.setColorAt(i, this.k.clone().lerp(new THREE.Color(1, 1, 1), 0.35)); this.body.instanceColor.needsUpdate = true; this.halo.geometry.attributes.color.needsUpdate = true; }
  size(i, s) { this.s[i] = s; }
  set(list) { this.run++; list.forEach((q, i) => this.put(i, q.p, q.c, q.s ?? 1)); this.n = list.length; }
  at(i) { return this.pos[i].clone(); }
  flyTo(list, dur = 1.2) { const me = ++this.run, from = list.map((q, i) => (i < this.n ? this.pos[i].clone() : q.p.clone().add(new THREE.Vector3(0, 6, 0)))); this.n = list.length; list.forEach((q, i) => { if (q.c !== undefined) this.paint(i, q.c); if (q.s !== undefined) this.s[i] = q.s; }); return this.L.e.tween(dur, x => { if (me === this.run) list.forEach((q, i) => this.pos[i].lerpVectors(from[i], q.p, x)); }); }
  draw(t) { const p = this.halo.p; for (let i = 0; i < this.max; i++) { const q = this.pos[i], on = i < this.n && this.s[i] > 0, b = this.still ? 0 : 0.05 * Math.sin(t * 1.7 + i * 2.4); p[3 * i] = q.x; p[3 * i + 1] = on ? q.y + b : -999; p[3 * i + 2] = q.z; const s = on ? this.core * this.s[i] : 1e-5; this.body.setMatrixAt(i, this.m4.makeScale(s, s, s).setPosition(q.x, on ? q.y + b : -999, q.z)); } this.halo.touch(); this.halo.geometry.setDrawRange(0, this.n); this.body.count = this.n; this.body.instanceMatrix.needsUpdate = true; }
}

/* ---------- a landscape you can walk on: the graph of f(x, y) ---------- */
// x, y: ranges in math units; U: meters per unit (one number, or [Ux, Uy]); H: meters per unit of height; base: the height drawn at 0. lines: gap between contour lines, in f's units. color: hex or a function of (f value) => hex.
// t.h(x, z): ground height at a three.js place, for ground(x, z). t.pt(x, y, up): the three.js point above (x, y). t.math(v): [x, y] of a place. t.set(f) changes the function.
export function terrain(L, f, { x = [-4, 4], y = [-4, 4], U = 3, H = 1, base = 0, n = 90, lines = 1, color = 0x3d6b8f, ink = 0xffffff, inkA = 0.35, max = Infinity, center = new THREE.Vector3(), opacity = 1 } = {}) {
  const [ux, uy] = [].concat(U, U), geo = new THREE.PlaneGeometry(1, 1, n, n), P = geo.attributes.position, V = new Float32Array(P.count), C = new Float32Array(P.count * 3), k = new THREE.Color(), cx = (x[0] + x[1]) / 2, cy = (y[0] + y[1]) / 2; geo.setAttribute('val', new THREE.BufferAttribute(V, 1)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexColors: true, transparent: opacity < 1, depthWrite: opacity === 1, uniforms: { gap: { value: lines }, ink: { value: new THREE.Color(ink) }, inkA: { value: inkA }, op: { value: opacity }, fogc: { value: L.e.scene.fog.color }, fogd: { value: L.sky.density ?? 0.012 }, sky: { value: new THREE.Color(L.sky.fog ?? L.sky.mid) }, see: { value: 1e4 } },
    vertexShader: 'attribute float val; varying float v; varying vec3 c, n, w; void main(){ v = val; c = color; n = normalize(normal); vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `uniform float gap, inkA, op, fogd, see; uniform vec3 ink, sky; varying float v; varying vec3 c, n, w;
      void main(){ vec3 m = normalize(n); if (m.y < 0.) m = -m; vec3 o = c * (.5 + .5 * max(dot(m, normalize(vec3(.45, .8, .35))), 0.)); if (gap > 0.) { float q = v / gap, d = max(fwidth(q), 1e-5), a = abs(fract(q - .5) - .5); o = mix(o, ink, inkA * (1. - smoothstep(d * .8, d * 2., a)) * (1. - smoothstep(.3, .8, d))); }
        float r = distance(w, cameraPosition), e = r * fogd; o = mix(sky, o, exp(-e * e) * (1. - smoothstep(see * .55, see, r))); gl_FragColor = vec4(o, op);
        #include <colorspace_fragment>
      }` });
  const mesh = L.add(new THREE.Mesh(geo, mat)); mesh.frustumCulled = false; const T = { mesh, f, u: mat.uniforms, math: v => [cx + (v.x - center.x) / ux, cy - (v.z - center.z) / uy], up: (a, b) => (Math.min(T.f(a, b), max) - base) * H + center.y, h: (px, pz) => T.up(cx + (px - center.x) / ux, cy - (pz - center.z) / uy), pt: (a, b, up = 0) => new THREE.Vector3(center.x + (a - cx) * ux, T.up(a, b) + up, center.z - (b - cy) * uy),
    set(g) { T.f = g; let i = 0; for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++, i++) { const a = x[0] + (x[1] - x[0]) * c / n, b = y[1] - (y[1] - y[0]) * r / n, q = T.pt(a, b); P.setXYZ(i, q.x, q.y, q.z); V[i] = Math.min(g(a, b), max); k.set(typeof color === 'function' ? color(V[i], a, b) : color).toArray(C, 3 * i); } P.needsUpdate = true; geo.attributes.val.needsUpdate = geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); return T; } };
  return T.set(f);
}
export { THREE, COL, M, rng };
