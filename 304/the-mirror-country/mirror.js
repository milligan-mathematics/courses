// Complex numbers, clines and mirrors on the flat floor. Shared by several chapters: import from here, don't edit it while others are building.
// A complex number is [re, im]. The extra point is INF. A cline is { c, a: [re, im], d }, meaning c z z̄ + a z + ā z̄ + d = 0 (c, d real). A motion is { m: [a, b, c, d], bar }, meaning
// (a z + b)/(c z + d), with z̄ in place of z when bar is true. So reflections, inversions, az + b and Möbius maps are all motions, and any of them can be composed.
import { THREE, COL, M } from './engine.js';
import { wire } from './calc.js';
export const INF = 'inf', C = (x, y = 0) => [x, y], add = (z, w) => [z[0] + w[0], z[1] + w[1]], sub = (z, w) => [z[0] - w[0], z[1] - w[1]], mul = (z, w) => [z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]], bar = z => (z === INF ? INF : [z[0], -z[1]]), sc = (t, z) => [t * z[0], t * z[1]], abs = z => Math.hypot(z[0], z[1]), abs2 = z => z[0] * z[0] + z[1] * z[1], arg = z => Math.atan2(z[1], z[0]), cis = t => [Math.cos(t), Math.sin(t)], div = (z, w) => sc(1 / abs2(w), mul(z, bar(w)));
export const near = (z, w, e = 1e-6) => (z === INF || w === INF ? z === w : abs(sub(z, w)) < e);
export const sqrt = z => sc(Math.sqrt(abs(z)), cis(arg(z) / 2));
// Text: cx([2, -1]) = '2 − i', cx([0, 0.5]) = '0.5i', cx(INF) = '∞'. Up to two decimals; make sure they are exact, or write ≈ yourself.
export function cx(z) { if (z === INF) return '∞'; const r = x => { const v = Math.round(x * 100) / 100; return Object.is(v, -0) ? 0 : v; }, a = r(z[0]), b = r(z[1]), t = x => String(Math.abs(x)); if (!b) return (a < 0 ? '−' : '') + t(a); const i = (Math.abs(b) === 1 ? '' : t(b)) + 'i'; return a ? `${a < 0 ? '−' : ''}${t(a)} ${b < 0 ? '−' : '+'} ${i}` : (b < 0 ? '−' : '') + i; }

/* motions */
export const linear = (a, b = [0, 0]) => ({ m: [a, b, [0, 0], [1, 0]], bar: false }), mobius = (a, b, c, d) => ({ m: [a, b, c, d], bar: false }), ID = linear([1, 0]);
export function act(T, z) { const [a, b, c, d] = T.m; if (z === INF) return abs(c) < 1e-12 ? INF : div(a, c); const w = T.bar ? bar(z) : z, q = add(mul(c, w), d), p = add(mul(a, w), b); return abs(q) < 1e-9 * (1 + abs(p)) ? INF : div(p, q); }
export function follow(T, S) { const [a, b, c, d] = S.m, [e, f, g, h] = S.bar ? T.m.map(bar) : T.m; return { m: [add(mul(a, e), mul(b, g)), add(mul(a, f), mul(b, h)), add(mul(c, e), mul(d, g)), add(mul(c, f), mul(d, h))], bar: T.bar !== S.bar }; } // first T, then S
export function undo(T) { const [a, b, c, d] = T.m, n = [d, sc(-1, b), sc(-1, c), a]; return { m: T.bar ? n.map(bar) : n, bar: T.bar }; }
export const mirrorIn = K => ({ m: [sc(-1, bar(K.a)), [-K.d, 0], [K.c, 0], K.a], bar: true }); // reflection in a line, inversion in a circle
export const sameMotion = (S, T, e = 1e-6) => S.bar === T.bar && [[0, 0], [1, 0], [0, 1], [0.7, -1.3]].every(z => near(act(S, z), act(T, z), e));
export function fixedPoints(T) { const [a, b, c, d] = T.m; if (abs(c) < 1e-12) { const k = sub(d, a); return abs(k) < 1e-12 ? [INF] : [div(b, k), INF]; } const B = sub(d, a), D = sqrt(add(mul(B, B), sc(4, mul(b, c)))), p = div(add(sc(-1, B), D), sc(2, c)), q = div(sub(sc(-1, B), D), sc(2, c)); return near(p, q, 1e-6) ? [p] : [p, q]; } // for motions without a bar, not the identity
export function to10inf(w, u, v) { // the Möbius map sending w, u, v to 1, 0, ∞; its value at z is the cross ratio (z, w; u, v)
  if (w === INF) return mobius([1, 0], sc(-1, u), [1, 0], sc(-1, v)); if (u === INF) return mobius([0, 0], sub(w, v), [1, 0], sc(-1, v)); if (v === INF) return mobius([1, 0], sc(-1, u), [0, 0], sub(w, u));
  const p = sub(w, v), q = sub(w, u); return mobius(p, sc(-1, mul(p, u)), q, sc(-1, mul(q, v))); }
export const crossRatio = (z, w, u, v) => act(to10inf(w, u, v), z), three = (from, to) => follow(to10inf(...from), undo(to10inf(...to))); // three([z1, z2, z3], [w1, w2, w3]): the one Möbius map that does it

/* clines */
export const circle = (z0, r) => ({ c: 1, a: sc(-1, bar(z0)), d: abs2(z0) - r * r }), line = (p, dir) => { const n = mul(dir, [0, 1]); return { c: 0, a: bar(n), d: -2 * (n[0] * p[0] + n[1] * p[1]) }; }; // line through p in direction dir
export const isLine = K => Math.abs(K.c) * 1e6 < abs(K.a), center = K => sc(-1 / K.c, bar(K.a)), radius = K => Math.sqrt(Math.max(0, abs2(K.a) - K.c * K.d)) / Math.abs(K.c);
export const level = (K, z) => K.c * abs2(z) + 2 * (K.a[0] * z[0] - K.a[1] * z[1]) + K.d, on = (K, z, e = 1e-6) => (z === INF ? isLine(K) : Math.abs(level(K, z)) < e * (Math.abs(K.c) * (1 + abs2(z)) + abs(K.a) * (1 + abs(z)) + Math.abs(K.d)));
export function through(p, q, r) { const P = [p, q, r], i = P.indexOf(INF); if (i >= 0) { const [s, t] = P.filter((_, j) => j !== i); return line(s, sub(t, s)); } const a = sub(q, p), b = sub(r, p), x = a[0] * b[1] - a[1] * b[0]; if (Math.abs(x) < 1e-9 * (abs(a) * abs(b) + 1e-12)) return line(p, abs(a) > abs(b) ? a : b); const A = abs2(a), B = abs2(b), o = [(b[1] * A - a[1] * B) / (2 * x), (a[0] * B - b[0] * A) / (2 * x)]; return circle(add(p, o), abs(o)); }
export function image(T, K) { const U = undo(T), [a, b, c, d] = U.m, k = U.bar ? { c: K.c, a: bar(K.a), d: K.d } : K; // where the motion T carries the cline K. With U(w) = (a w̄ + b)/(c w̄ + d) the bar is moved onto the numbers
  const [p, q, r, s] = U.bar ? [a, b, c, d].map(bar) : [a, b, c, d], re = z => z[0]; return { c: k.c * abs2(p) + 2 * re(mul(k.a, mul(p, bar(r)))) + k.d * abs2(r), a: add(add(sc(k.c, mul(p, bar(q))), mul(k.a, mul(p, bar(s)))), add(mul(bar(k.a), mul(bar(q), r)), sc(k.d, mul(r, bar(s))))), d: k.c * abs2(q) + 2 * re(mul(k.a, mul(q, bar(s)))) + k.d * abs2(s) }; }
export function crossing(K, J) { // the cosine of the angle between two clines where they meet: 0 means orthogonal, 1 or −1 tangent, beyond that they never meet
  return (2 * (K.a[0] * J.a[0] + K.a[1] * J.a[1]) - K.c * J.d - J.c * K.d) / (2 * Math.sqrt((abs2(K.a) - K.c * K.d) * (abs2(J.a) - J.c * J.d))); }
export const apollonius = (p, q, k) => ({ c: 1 - k * k, a: sub(sc(k * k, bar(q)), bar(p)), d: abs2(p) - k * k * abs2(q) }); // |z − p| = k |z − q|
// Points along a cline for drawing: the whole circle if it is small, or the part within about `span` of `at`.
export function points(K, { span = 40, at = [0, 0], n = 128 } = {}) {
  if (isLine(K)) { const v = sc(1 / abs(K.a), bar(K.a)), h = level(K, at) / (2 * abs(K.a)), p = sub(at, sc(h, v)), t = mul(v, [0, 1]); return Array.from({ length: n + 1 }, (_, i) => add(p, sc(span * (2 * i / n - 1), t))); }
  const o = center(K), R = radius(K), a0 = near(o, at) ? 0 : arg(sub(at, o)), w = Math.min(Math.PI, span / R); return Array.from({ length: n + 1 }, (_, i) => add(o, sc(R, cis(a0 + w * (2 * i / n - 1))))); }

/* on the floor (z = x + yi lies at M(x, y), U meters a unit) */
export const spot = (z, U = 1, h = 0) => M(z[0] * U, z[1] * U, h), read = (v, U = 1) => [v.x / U, -v.z / U];
export function draw(L, K, { U = 1, color = COL.gold, r = 0.06, h = 0.08, span = 40, at = null, n = 128, opacity = 1 } = {}) { // a glowing cline on the floor. o.set(K) redraws it, o.color(hex)
  const P = K => points(K, { span: span / U, n, at: at ?? [0, 0] }).map(z => spot(z, U, h)), o = wire(P(K), { color, r, opacity }); o.K = K; const set = o.set; o.redraw = K => { o.K = K; set(P(K)); return o; }; L.add(o); return o;
}

/* the globe: the unit sphere centered at 0, lamp at the north pole (0, 0, 1). It meets the plane along the unit circle. */
export const shadow = ([x, y, z]) => (z > 1 - 1e-12 ? INF : [x / (1 - z), y / (1 - z)]), lifted = z => { if (z === INF) return [0, 0, 1]; const q = abs2(z); return [2 * z[0] / (q + 1), 2 * z[1] / (q + 1), (q - 1) / (q + 1)]; }, antipode = z => (z === INF ? [0, 0] : near(z, [0, 0], 1e-12) ? INF : sc(-1, div([1, 0], bar(z))));
