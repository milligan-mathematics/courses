// Chapter 9. Three sheets of light, one per equation. Row operations tilt them about the points they share.
import { Level, THREE, COL, css, M, clamp, wordGate, pedestal, stone, pick, int, shuffle, cross, dot } from '../common.js';
import { grid, glow, sign, tube, num, rng, dots, bake, merge, solid, at, glowMat } from '../engine.js';

const U = 1.7, HI = 2.4, LO = [-5, -5, 0], TOP = [5, 5, 6], C3 = [0xff7f2a, 0x33b8ff, 0x35ec8a], CL = ['u', 'v', 'w'], SUB = ['₁', '₂', '₃'], VAR = ['x', 'y', 'z'], PZ = 14.4, GAP = 3.8;
const STONES = [[8.4, 13.8], [8.4, 17], [8.4, 20.2]];
export const STORY = [
  { nv: 3, rows: [[1, 1, 2, 7], [2, 5, 1, 20], [1, 2, 3, 11]], p: [2, 3, 1] },
  { nv: 3, rows: [[1, 2, 1, 5], [2, 4, 1, 9], [1, 2, 3, 7]], p: [4, 0, 1], d: [-2, 1, 0] },
  { nv: 3, rows: [[1, -1, 1, 4], [1, -1, -1, -2], [1, -1, 3, 5]], p: [1, 0, 3], d: [1, 1, 0], k: 10 },
];

/* ---------- arithmetic on rows ---------- */
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a), zero = r => r.slice(0, 3).every(x => !x);
const content = r => { const l = r.find(x => x); return l === undefined ? 0 : r.reduce((g, x) => gcd(g, x), 0) * Math.sign(l); };
const clean = r => r.map(x => x || 0);
export function apply(rows, o) { // o.i and o.j are 0, 1, 2
  const R = rows.map(r => r.slice()); if (o.t === 'add') R[o.i] = clean(R[o.i].map((x, c) => x + o.k * R[o.j][c])); else if (o.t === 'div') R[o.i] = clean(R[o.i].map(x => x / o.k)); else [R[o.i], R[o.j]] = [R[o.j], R[o.i]]; return R;
}
export const opText = o => { if (o.t === 'swap') return `R${SUB[o.i]} ↔ R${SUB[o.j]}`; const a = Math.abs(o.k); return o.t === 'div' ? `${o.k === -1 ? '−' : `(${o.k < 0 ? '−' : ''}1/${a})`}R${SUB[o.i]} → R${SUB[o.i]}` : `R${SUB[o.i]} ${o.k < 0 ? '−' : '+'} ${a === 1 ? '' : a}R${SUB[o.j]} → R${SUB[o.i]}`; };
export function isRREF(rows, nv = 3) {
  let last = -1, end = false; for (const [i, r] of rows.entries()) { const l = r.slice(0, 3).findIndex(x => x); if (l < 0) { end = true; continue; } if (end || l <= last || r[l] !== 1 || l >= nv || rows.some((q, j) => j !== i && q[l])) return false; last = l; } return true;
}
export function solve(rows, nv = 3) { // a sensible route to reduced row-echelon form, using only moves the player has
  let R = rows.map(r => r.slice()), pr = 0; const ops = [], piv = [], go = o => { ops.push(o); R = apply(R, o); }, n = R.length;
  const tidy = i => { const c = content(R[i]); if (c && c !== 1 && !zero(R[i])) go({ t: 'div', i, k: c }); };
  for (let c = 0; c < nv && pr < n; c++) {
    for (let g = 0; g < 40; g++) {
      for (let i = pr; i < n; i++) if (R[i][c]) tidy(i);
      const live = []; for (let i = pr; i < n; i++) if (R[i][c]) live.push(i); if (!live.length) break;
      const b = live.reduce((m, i) => Math.abs(R[i][c]) < Math.abs(R[m][c]) ? i : m); if (live.length === 1) { for (let i = b; i > pr; i--) go({ t: 'swap', i: i - 1, j: i }); break; }
      for (const i of live) if (i !== b) { const k = -Math.round(R[i][c] / R[b][c]); if (k) go({ t: 'add', i, j: b, k }); }
    }
    if (R[pr]?.[c]) { piv.push([pr, c]); pr++; }
  }
  for (const [i, c] of piv.reverse()) { tidy(i); for (let j = 0; j < i; j++) if (R[j][c] && R[i][c]) { const k = -R[j][c] / R[i][c]; if (Number.isInteger(k)) go({ t: 'add', i: j, j: i, k }); } }
  return ops;
}
const rank = A => { const R = A.map(r => r.slice()); let k = 0; for (let c = 0; c < R[0].length && k < R.length; c++) { let b = k; for (let i = k; i < R.length; i++) if (Math.abs(R[i][c]) > Math.abs(R[b][c])) b = i; if (Math.abs(R[b][c]) < 1e-9) continue; [R[k], R[b]] = [R[b], R[k]]; for (let i = k + 1; i < R.length; i++) { const f = R[i][c] / R[k][c]; R[i] = R[i].map((x, j) => x - f * R[k][j]); } k++; } return k; };
export const count = (rows, nv = 3) => { const a = rank(rows.map(r => r.slice(0, nv))), b = rank(rows.map(r => [...r.slice(0, nv), r[3]])); return a < b ? 'none' : a === nv ? 'one' : 'many'; };
export const eqn = (r, nv = 3, letter = () => null) => { let s = ''; for (let i = 0; i < nv; i++) { const l = letter(i); if (l) s += (s ? ' + ' : '') + l + VAR[i]; else if (r[i]) s += (s ? (r[i] < 0 ? ' − ' : ' + ') : r[i] < 0 ? '−' : '') + (Math.abs(r[i]) === 1 ? '' : Math.abs(r[i])) + VAR[i]; } return `${s || '0'} = ${letter(3) ?? num(r[3])}`; };

/* ---------- practice puzzles ---------- */
function scramble(r, base, nv, n, big, tall) { // undo row reduction at random, so whole-number moves always lead back
  for (;;) {
    let R = base.map(x => x.slice()); const m = R.length; for (let q = 0; q < n; q++) { const i = int(r, 0, m - 1), j = (i + int(r, 1, m - 1)) % m; if (r() < 0.22) { const f = pick(r, [-1, 2, 3, -2]); R[i] = clean(R[i].map(x => x * f)); } else R = apply(R, { t: 'add', i, j, k: pick(r, [-2, -1, 1, 1, 2]) }); }
    if (R.every(x => x.slice(0, nv).filter(y => y).length >= 2 && x.slice(0, 3).every(y => Math.abs(y) <= big) && Math.abs(x[3]) <= tall) && new Set(R.map(x => x.join())).size === m) return R;
  }
}
const point = r => { const p = [int(r, -3, 3), int(r, -3, 3), int(r, 1, 3)]; return new Set(p).size > 1 ? p : point(r); };
const lineBase = r => { for (;;) { const a = int(r, -2, 2), b = int(r, -2, 2), p = int(r, -3, 3), q = int(r, -3, 3); if (r() < 0.6) { if (!a && !b) continue; if (!p && !q) continue; return { base: [[1, 0, a, p], [0, 1, b, q], [0, 0, 0, 0]], p: [p, q, 0], d: [-a, -b, 1] }; } if (!a || !p) continue; const z = int(r, 1, 3); return { base: [[1, a, 0, p], [0, 0, 1, z], [0, 0, 0, 0]], p: [p, 0, z], d: [-a, 1, 0] }; } };
export function gen(tier, r, k) {
  const kind = (tier === 1 ? ['two', 'two', 'back', 'two', 'back'] : tier === 2 ? ['three', 'line', 'count', 'line', 'k'] : ['kk', 'moves', 'count', 'kk', 'moves'])[k - 1] ?? 'three';
  for (;;) {
    if (kind === 'two') { const p = point(r); p[2] = 0; if (!p[0] && !p[1]) continue; return { kind, nv: 2, rows: scramble(r, [[1, 0, 0, p[0]], [0, 1, 0, p[1]]], 2, 4, 5, 20), p }; }
    if (kind === 'back') { const p = point(r), a = int(r, -2, 2), b = int(r, -2, 2), c = int(r, -2, 2), m = pick(r, [2, 3, -1, -2]); if (!c || (!a && !b)) continue; const R = [[1, a, b], [0, 1, c], [0, 0, m]]; return { kind, nv: 3, rows: R.map(x => [...x, dot(x, p)].map(y => y || 0)), p }; }
    if (kind === 'three') { const p = point(r); return { kind, nv: 3, rows: scramble(r, [0, 1, 2].map(i => [...[0, 1, 2].map(j => +(i === j)), p[i]]), 3, 6, 4, 18), p }; }
    if (kind === 'line') { const L = lineBase(r); return { kind, nv: 3, rows: scramble(r, L.base, 3, 5, 5, 15), p: L.p, d: L.d, at: int(r, 0, 2) }; }
    if (kind === 'count') { const ans = pick(r, ['one', 'none', 'many']), L = lineBase(r), p = point(r), base = ans === 'one' ? [0, 1, 2].map(i => [...[0, 1, 2].map(j => +(i === j)), p[i]]) : L.base; if (ans === 'none') base[2] = [0, 0, 0, 1]; const rows = scramble(r, base, 3, tier === 2 ? 6 : 9, tier === 2 ? 4 : 7, 20); return { kind, nv: 3, rows, ans, ...(ans === 'one' ? { p } : ans === 'many' ? { p: L.p, d: L.d } : {}) }; }
    if (kind === 'moves') { // build it backward from the answer, one move at a time
      const n = k === 2 ? 4 : 5, p = point(r); let R = [0, 1, 2].map(i => [...[0, 1, 2].map(j => +(i === j)), p[i]]); const way = []; let bad = false, pairs = new Set();
      for (let q = 0; q < n; q++) { const i = int(r, 0, 2), j = (i + int(r, 1, 2)) % 3; if (r() < 0.25 && content(R[i]) === 1) { const f = pick(r, [2, 3, -2, -1]); R[i] = R[i].map(x => x * f || 0); way.unshift({ t: 'div', i, k: f }); if (pairs.has('d' + i)) bad = true; pairs.add('d' + i); } else { const f = pick(r, [-3, -2, -1, 1, 2, 3]); R = apply(R, { t: 'add', i, j, k: f }); way.unshift({ t: 'add', i, j, k: -f }); if (pairs.has(i + ',' + j)) bad = true; pairs.add(i + ',' + j); } }
      const m = content; if (bad || R.some(x => x.slice(0, 3).some(y => Math.abs(y) > 9) || Math.abs(x[3]) > 30) || R.filter(x => x.slice(0, 3).filter(y => y).length > 1).length < 3 || !way.every((o, a) => { let S = R; for (const w of way.slice(0, a)) S = apply(S, w); return o.t !== 'div' || m(S[o.i]) === o.k; })) continue;
      return { kind, nv: 3, rows: R, way, par: n, p };
    }
    const v = () => [int(r, -3, 3), int(r, -3, 3), int(r, -3, 3)], a = v(), b = v(), q = [int(r, -2, 2), int(r, -2, 2), int(r, 1, 2)], f = pick(r, [1, 1, -1, 2]), g = pick(r, [1, -1, 2, -2]); if (cross(a, b).every(x => !x) || [a, b].some(x => x.filter(y => y).length < 2)) continue;
    const c = a.map((x, i) => f * x + g * b[i] || 0), rows = [a, b, c].map(x => [...x, dot(x, q) || 0]); if (rows.flat().some(x => Math.abs(x) > 9) || c.filter(x => x).length < 2) continue;
    if (kind === 'k') { const want = pick(r, ['many', 'none']), col = want === 'many' ? 3 : int(r, 0, 2); if (want === 'none') rows[2][3] += pick(r, [-3, -2, 2, 3]); const key = rows[2][col], s = clamp(key + pick(r, [-1, 1]) * int(r, 3, 6), -9, 9); if (s === key || Math.abs(rows[2][3]) > 12) continue; const P = { kind, nv: 3, rows, want, ks: [{ i: 2, c: col, name: 'k', v: key, s }], p: q, d: cross(a, b) }; if (valid(P)) return P; continue; }
    const h = int(r, 0, 2), s1 = clamp(rows[1][h] + pick(r, [-1, 1]) * int(r, 3, 5), -9, 9), s2 = clamp(rows[2][3] + pick(r, [-1, 1]) * int(r, 3, 6), -9, 9), P = { kind: 'kk', nv: 3, rows, want: 'many', ks: [{ i: 1, c: h, name: 'h', v: rows[1][h], s: s1 }, { i: 2, c: 3, name: 'k', v: rows[2][3], s: s2 }], p: q, d: cross(a, b) };
    if (valid(P)) return P;
  }
}
export function valid(p) {
  const fits = q => p.rows.every(x => dot(x.slice(0, 3), q) === x[3]), whole = p.rows.every(x => x.length === 4 && x.every(y => Number.isInteger(y) && Math.abs(y) <= 60)); if (!whole) return false;
  if (['two', 'back', 'three', 'moves'].includes(p.kind)) { if (count(p.rows, p.nv) !== 'one' || !fits(p.p) || isRREF(p.rows, p.nv)) return false; let R = p.rows; for (const o of solve(R, p.nv)) R = apply(R, o); if (!isRREF(R, p.nv) || R.flat().some(x => !Number.isInteger(x))) return false; if (p.kind !== 'moves') return true; R = p.rows; for (const o of p.way) { if (o.t === 'div' && content(R[o.i]) !== o.k) return false; R = apply(R, o); } return p.way.length === p.par && isRREF(R); }
  if (p.kind === 'line') { let R = p.rows; for (const o of solve(R)) R = apply(R, o); return count(p.rows) === 'many' && fits(p.p) && p.rows.every(x => dot(x.slice(0, 3), p.d) === 0) && isRREF(R) && forms(p).filter(([a, d]) => fits(a) && fits(a.map((x, i) => x + d[i]))).length === 1; }
  if (p.kind === 'count') return count(p.rows) === p.ans && (!p.p || fits(p.p));
  let hits = 0, right = false; const R = p.rows.map(x => x.slice()), ks = p.ks, go = q => { if (q === ks.length) { if (count(R) === p.want) { hits++; right = ks.every(k => R[k.i][k.c] === k.v); } return; } for (let v = -9; v <= 9; v++) { R[ks[q].i][ks[q].c] = v; go(q + 1); } }; go(0); return hits === 1 && right && ks.every(k => k.s !== k.v);
}
const forms = p => { const f = p.d.lastIndexOf(1), out = [[p.p, p.d.map((x, i) => i === f ? 1 : -x || 0)], [p.p, p.d.map((x, i) => i === f ? 0 : x)]]; out.splice(p.at, 0, [p.p, p.d]); return out; };

/* ---------- a sheet: the part of a plane inside the big box ---------- */
function slice(n, d) {
  const out = []; for (let k = 0; k < 3; k++) { const i = (k + 1) % 3, j = (k + 2) % 3; if (Math.abs(n[k]) < 1e-9) continue; for (const a of [LO[i], TOP[i]]) for (const b of [LO[j], TOP[j]]) { const t = (d - n[i] * a - n[j] * b) / n[k]; if (t < LO[k] - 1e-9 || t > TOP[k] + 1e-9) continue; const v = [0, 0, 0]; v[i] = a; v[j] = b; v[k] = t; if (!out.some(o => Math.hypot(o[0] - a0(v, 0), o[1] - v[1], o[2] - v[2]) < 1e-6)) out.push(v); } }
  if (out.length < 3) return []; const c = [0, 1, 2].map(i => out.reduce((s, v) => s + v[i], 0) / out.length), e = out[0].map((x, i) => x - c[i]), f = cross(n, e); return out.map(v => { const w = v.map((x, i) => x - c[i]); return [Math.atan2(dot(w, f) / Math.hypot(...f), dot(w, e) / Math.hypot(...e)), v]; }).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
const a0 = (v, i) => v[i];
const sheetMat = color => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  uniforms: { c: { value: new THREE.Color(color) }, cen: { value: new THREE.Vector3() }, dir: { value: new THREE.Vector3() }, lo: { value: new THREE.Vector3(LO[0] * U, 0, -TOP[1] * U) }, hi: { value: new THREE.Vector3(TOP[0] * U, TOP[2] * U, -LO[1] * U) }, gone: { value: 0 }, amp: { value: 1 }, t: { value: 0 } },
  vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `uniform vec3 c, cen, dir, lo, hi; uniform float gone, amp, t; varying vec3 w;
    float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
    void main(){ vec3 q = w - cen; q -= dir * dot(q, dir); float r = length(q) / ${U.toFixed(1)}, d = max(fwidth(r), 1e-4);
      float ring = (1. - smoothstep(d * .5, d * 1.8, abs(fract(r + .5) - .5))) * exp(-r * .28) * (1. - smoothstep(.3, .8, d));
      vec3 e3 = min(abs(w - lo), abs(w - hi)); float e = min(e3.x, min(e3.y, e3.z));
      float a = .2 + .34 * ring + .42 * exp(-e * 14.) + .10 * exp(-e * 1.6) + .05 * sin(r * 2.2 - t * 1.1) * exp(-r * .2);
      float h = hash(floor(w * 2.6)); if (h < gone) discard; a += gone > 0. ? .6 * (1. - smoothstep(0., .12, h - gone)) : 0.;
      gl_FragColor = vec4(c, a * amp);
      #include <colorspace_fragment>
    }` });

function ruler(nums, w, h, vertical = false) { // a strip of numbers, one unit apart
  const k = 64 / U, cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k); const x = cv.getContext('2d'); x.fillStyle = 'rgba(20,8,16,.85)'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = x.strokeStyle = '#ffd98a'; x.font = '700 30px "Libre Franklin","Segoe UI",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  nums.forEach((v, i) => { const a = (i + 0.5) * 64; x.fillText(num(v), vertical ? cv.width / 2 + 5 : a, vertical ? cv.height - a : cv.height / 2 + 4); if (vertical) { x.beginPath(); x.arc(5, cv.height - a, 3, 0, 7); x.fill(); } else x.fillRect(a - 2, 0, 4, 8); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, fog: false }));
}

export default class extends Level {
  constructor(g) {
    super(g); this.speed = 6.5; this.eye = U; this.chord = [38, 50, 57, 62, 65]; this.lookWhileFrozen = true; this.start = { pos: new THREE.Vector3(0, HI, 18.6), yaw: 0, pitch: -0.04 };
    this.sky = { top: 0x12060f, mid: 0x6a2038, bot: 0x14060e, fog: 0x3a1226, density: 0.007, stars: 0.7, aurora: 0.12, ca: 0xffc857, cb: 0xff5d7a };
    const gr = this.add(grid({ size: 200, unit: U, fade: 34, alpha: 0.7, floor: 0x1a0a16, floorA: 0.92, colorA: 0xa86a62, colorB: 0xa86a62 })); this.every(() => gr.u.eye.value.copy(this.p.pos).setY(0));
    // The terrace, with steps down to the field, and a ring of standing stones.
    const parts = [bake(at(new THREE.BoxGeometry(23, HI, 13), 0, HI / 2, 19.5), 0x6b4a5e)], n = 8; for (let i = 0; i < n; i++) { const h = HI * (n - i) / (n + 1); parts.push(bake(at(new THREE.BoxGeometry(23, h, 3.6 / n), 0, h / 2, 13 - (i + 0.5) * 3.6 / n), 0x6b4a5e)); }
    const rt = rng(21); for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) parts.push(bake(at(new THREE.BoxGeometry(2.12, 0.06, 2.26), (i - 4.5) * 2.2, HI, 14.45 + j * 2.36), [0x7a5468, 0x72495f, 0x835c6e, 0x6b4a5e][Math.floor(rt() * 4)]));
    for (const s of [-1, 1]) parts.push(bake(at(new THREE.BoxGeometry(0.4, 0.5, 13), s * 11.3, HI + 0.25, 19.5), 0x8a5f70)); parts.push(bake(at(new THREE.BoxGeometry(23, 0.5, 0.4), 0, HI + 0.25, 25.8), 0x8a5f70));
    const r = rng(9); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832 + 0.17, q = 29 + 3 * r(); if (Math.sin(a) > 0.8) continue; const h = 6 + 7 * r(), b = new THREE.BoxGeometry(2.2 + r(), h, 1.2); b.rotateZ((r() - 0.5) * 0.12); b.rotateY(-a + Math.PI / 2); parts.push(bake(at(b, Math.cos(a) * q, h / 2 - 0.3, Math.sin(a) * q - 1), 0x54283f)); }
    this.add(new THREE.Mesh(merge(parts), solid()));
    const halo = this.add(new THREE.Mesh(new THREE.TorusGeometry(46, 0.5, 6, 90), new THREE.MeshBasicMaterial({ color: 0xffc98a, fog: false }))); halo.position.set(0, 34, -190); const h2 = this.add(new THREE.Mesh(new THREE.TorusGeometry(46, 2.4, 6, 90), glowMat(0xff8a5d, 0.16))); h2.position.copy(halo.position);
    const R0 = this.rulers = this.add(new THREE.Group()), xr = ruler([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5], 11 * U, 0.62); R0.add(xr); xr.scale.y = 1.7; xr.position.set(0, 0.55, -5 * U - 0.06); const yr = ruler([5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5], 11 * U, 0.62); yr.rotation.y = -Math.PI / 2; yr.position.set(5 * U + 0.06, 0.33, 0); const zr = ruler([0, 1, 2, 3, 4, 5, 6], 0.62, 7 * U, true); R0.add(yr, zr); zr.position.set(-5.35 * U, 3 * U, 5 * U);
    for (const [t, x, y, z] of [['x', 5.9 * U, 0.9, -5 * U], ['y', 5.3 * U, 0.7, 5.9 * U], ['z', -5.35 * U, 6.9 * U, 5 * U]]) { const s = sign(t, { size: 0.7, billboard: true, bg: null, color: '#ffd98a' }); R0.add(s); s.position.set(x, y, z); }
    const ash = this.add(dots(220, { color: 0xffc9a0, size: 0.13, opacity: 0.55 })), q = Array.from({ length: 220 }, () => [44 * (r() - 0.5), 14 * r(), 46 * (r() - 0.5), r()]); this.every((dt, t) => { q.forEach((v, i) => { v[1] = (v[1] + dt * (0.15 + 0.3 * v[3])) % 14; ash.p[3 * i] = v[0] + Math.sin(t * 0.3 + 9 * v[3]); ash.p[3 * i + 1] = v[1]; ash.p[3 * i + 2] = v[2]; }); ash.touch(); });
  }
  ground(x, z) { return z >= 13 ? HI : z <= 9.4 ? 0 : HI * (z - 9.4) / 3.6; }
  ok(x, z) { if (Math.abs(x) > 10.7 && z > 9.2) return false; if (Math.abs(x) > 14 || z > 25 || z < -21) return false; for (const b of this.blocks ?? []) { const q = b(); if (Math.hypot(x - q.x, z - q.z) < 0.7) return false; } return true; }
  coords() { const p = this.p.pos; return [p.x / U, -p.z / U, (p.y + this.eye) / U]; }

  /* ---- one system: rows, sheets, pillars ---- */
  system(q, { pillars = true, mode = 'reduce', grow = true } = {}) {
    this.clearRoom(); this.q = q; this.nv = q.nv; this.mode = mode; this.log = []; this.carry = null; this.blocks = []; this.solution = q.ans === 'none' || q.kind?.startsWith('k') ? null : q.p ? { p: q.p, d: q.d ?? (q.nv === 2 ? [0, 0, 1] : null) } : null; this.busy = false; this.lift = pillars ? 1 : 0;
    this.ks = (q.ks ?? []).map(k => ({ ...k, now: k.s })); const rows = q.rows.map(r => r.slice()); this.ks.forEach(k => { rows[k.i][k.c] = k.now; }); this.first = rows.map(r => r.slice());
    const cen = this.solution ?? { p: [0, 0, 2], d: null }, c3 = M(...cen.p, U), dd = cen.d ? M(...cen.d).normalize() : new THREE.Vector3();
    this.rows = rows.map((r, i) => {
      const w = { r, shown: r.slice(), from: r.slice(), x: 1, id: i, col: C3[i], cls: CL[i], n: r.slice(0, 3) }; w.geo = new THREE.BufferGeometry(); w.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(36), 3)); w.mesh = this.add(new THREE.Mesh(w.geo, sheetMat(C3[i]))); w.mesh.frustumCulled = false; w.mesh.renderOrder = 2; w.u = w.mesh.material.uniforms; w.u.cen.value.copy(c3); w.u.dir.value.copy(dd); w.u.gone.value = grow ? 1 : 0; w.gone = 0;
      return w;
    });
    this.order = this.rows.slice(); this.creases = [[0, 1], [0, 2], [1, 2]].filter(p => p[1] < rows.length).map(p => { const t = this.add(tube(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), 0xfff2dc, 0.022, 0.8)); t.pair = p; t.children[0].material.depthWrite = false; return t; });
    this.star = this.add(glow(COL.white, 2.6, 0.9)); this.star.position.copy(c3); this.star.visible = false; this.rows.forEach(w => { this.pillar(w); this.draw(w); }); this.crease();
    this.every((dt, t) => this.live(dt, t)); if (mode === 'reduce') { this.swapPosts(); this.undoPost(); this.item({ pos: new THREE.Vector3(), always: true, when: () => !!this.carry, label: '', labelQ: () => `Put row ${this.at(this.carry) + 1} down`, actQ: () => this.putDown() }); }
    this.show();
  }
  at(w) { return this.order.indexOf(w); }
  slotX(i) { return (i - (this.rows.length - 1) / 2) * GAP; }
  letter(w, c) { const k = this.ks.find(k => k.i === w.id && k.c === c); return k ? k.name : null; }
  tablet(w, size = 0.18) {
    const cells = [0, 1, 2].slice(0, this.nv).concat(3).map(c => this.letter(w, c) ?? num(w.r[c])); cells.splice(this.nv, 0, '|'); const k = this.ks.find(k => k.i === w.id);
    return sign([`R${SUB[this.at(w)]} `, { m: [cells] }, '\n' + eqn(w.r, this.nv, c => this.letter(w, c)) + (k ? `\n${k.name} = ${num(k.now)}` : '')], { size, billboard: true, color: css(w.col), edge: css(w.col) });
  }
  pillar(w) {
    const g = w.g = this.add(new THREE.Group()); g.position.set(this.slotX(w.id), HI - (this.lift ? 0 : 6), PZ); { const q = pedestal(0x8a6478); q.scale.set(1, 0.42, 1); g.add(q); } w.px = g.position.x; const l = glow(w.col, 1.5, 0.6); l.position.y = 0.6; g.add(l); this.blocks.push(() => g.position); this.label(w);
    const me = () => this.at(w) + 1, k = this.ks.find(k => k.i === w.id), it = { pos: () => g.position.clone().add(new THREE.Vector3(0, 0.95, 0)), r: 3.3, when: () => this.lift > 0.9 && !this.busy, row: w };
    if (this.mode === 'reduce') Object.assign(it, {
      label: () => !this.carry ? `Pick up a copy of row ${me()}` : this.carry === w ? `Put row ${me()} back` : `Add row ${this.at(this.carry) + 1} to row ${me()}`, act: () => !this.carry ? this.take(w) : this.carry === w ? this.putDown() : this.addRow(w, 1),
      labelQ: () => { if (this.carry) return this.carry === w ? `Put row ${me()} back` : `Subtract row ${this.at(this.carry) + 1} from row ${me()}`; const c = content(w.r); return !c || c === 1 ? 'Nothing to divide out here' : c === -1 ? `Flip the signs in row ${me()}` : `Divide row ${me()} by ${num(c)}`; },
      actQ: () => { if (this.carry) { if (this.carry === w) this.putDown(); else this.addRow(w, -1); } else this.divide(w); } });
    else if (k) Object.assign(it, { label: () => `${k.name} up to ${num(Math.min(9 + (this.wide ?? 0), k.now + 1))}`, labelQ: () => `${k.name} down to ${num(Math.max(-9, k.now - 1))}`, act: () => this.turnK(w, k, 1), actQ: () => this.turnK(w, k, -1) });
    else return; w.it = this.item(it);
  }
  label(w) { if (w.sign) { w.g.remove(w.sign); w.sign.material.map.dispose(); w.sign.material.dispose(); } const s = w.sign = this.tablet(w); s.position.y = 0.56 + s.userData.size[1] / 2; w.g.add(s); }
  swapPosts() {
    for (let i = 0; i + 1 < this.rows.length; i++) { const x = (this.slotX(i) + this.slotX(i + 1)) / 2, g = this.add(new THREE.Group()); g.position.set(x, HI, PZ - 0.5); g.add(new THREE.Mesh(merge([bake(at(new THREE.CylinderGeometry(0.16, 0.24, 0.7, 6), 0, 0.35, 0), 0x8a6478), bake(at(new THREE.OctahedronGeometry(0.26), 0, 0.92, 0), 0xffc98a)]), solid())); const s = sign('swap ↔', { size: 0.17, billboard: true, bg: null, color: '#ffd9a8' }); s.position.y = 1.36; g.add(s); this.blocks.push(() => g.position); this.every(() => { g.position.y = HI - 3 * (1 - this.lift); });
      this.item({ pos: new THREE.Vector3(x, HI + 0.9, PZ - 0.5), r: 2.7, swap: i, when: () => !this.carry && this.lift > 0.9 && !this.busy, label: () => `Swap rows ${i + 1} and ${i + 2}`, act: () => { this.push({ t: 'swap', i, j: i + 1 }); this.doSwap(i); } }); }
  }
  undoPost() {
    const g = this.add(new THREE.Group()), y = new THREE.Vector3(-8.6, HI, 15.4); g.position.copy(y); g.add(new THREE.Mesh(merge([bake(at(new THREE.CylinderGeometry(0.3, 0.42, 0.8, 7), 0, 0.4, 0), 0x8a6478), bake(at(new THREE.TorusGeometry(0.36, 0.09, 6, 16), 0, 1.25, 0), 0xb79cff)]), solid())); const s = sign('undo', { size: 0.24, billboard: true, color: '#d8c8ff' }); s.position.y = 1.95; g.add(s); this.blocks.push(() => g.position); this.every((dt, t) => { g.position.y = HI - 4 * (1 - this.lift); g.rotation.y = t * 0.5; });
    this.item({ pos: y.clone().add(new THREE.Vector3(0, 1.2, 0)), r: 3.2, undo: true, when: () => this.log.length && !this.carry && this.lift > 0.9 && !this.busy, label: 'Take back the last move', act: () => this.undo(), labelQ: 'Start this system over', actQ: () => { while (this.log.length) this.undo(true); this.say('Back to the system you started with. The sheets came back too.'); } });
  }
  take(w) { this.carry = w; this.s.note(64 + 3 * this.at(w)); const s = this.hand = this.add(this.tablet(w, 0.05)); s.material.depthTest = false; s.renderOrder = 9; if (!this.told) { this.told = true; this.say(`You are carrying a copy. Row ${this.at(w) + 1} itself stays where it is.`); } this.changed?.('take'); }
  putDown() { this.carry = null; if (this.hand) { this.hand.parent?.remove(this.hand); this.hand = null; } this.s.tick(); }
  push(o) { const l = this.log[this.log.length - 1]; if (o.t === 'add' && l?.t === 'add' && l.i === o.i && l.j === o.j) { l.k += o.k; if (!l.k) this.log.pop(); } else this.log.push(o); }
  addRow(w, s) {
    const c = this.carry, r = clean(w.r.map((x, i) => x + s * c.r[i])); if (r.some(x => Math.abs(x) > 60)) { this.s.no(); this.say('That row is getting heavy. Try subtracting instead, or take a move back.'); return; }
    this.push({ t: 'add', i: this.at(w), j: this.at(c), k: s }); this.s.note([60, 64, 67][this.at(w)] + 3 * s, { len: 1.1 }); this.tilt(w, r); this.after({ t: 'add', w, from: c });
  }
  divide(w) { const c = content(w.r); if (!c || c === 1) { this.s.tick(); this.say(c ? 'No number bigger than 1 divides every entry of that row.' : 'That row is all zeros.'); return; } this.push({ t: 'div', i: this.at(w), k: c }); this.scale(w, 1 / c); this.s.arp([67, 74]); if (!this.told2) { this.told2 = true; this.say('The numbers changed and the sheet did not move at all. It is the same plane.'); } this.after({ t: 'div', w }); }
  scale(w, f) { const m = a => clean(a.map(x => x * f)); w.r = clean(w.r.map(x => Math.round(x * f))); w.from = m(w.from); w.shown = m(w.shown); w.flash = 1; this.label(w); this.show(); }
  tilt(w, r) { w.from = w.shown.slice(); w.r = r; w.x = 0; this.label(w); this.show(); }
  doSwap(i) { [this.order[i], this.order[i + 1]] = [this.order[i + 1], this.order[i]]; this.s.arp([64, 60]); this.order.forEach((w, j) => { w.px = this.slotX(j); this.label(w); }); this.show(); this.after({ t: 'swap' }); }
  undo(quiet) {
    const o = this.log.pop(); if (!o) return; if (o.t === 'swap') { [this.order[o.i], this.order[o.j]] = [this.order[o.j], this.order[o.i]]; this.order.forEach((w, j) => { w.px = this.slotX(j); this.label(w); }); }
    else { const w = this.order[o.i]; if (o.t === 'div') this.scale(w, o.k); else this.tilt(w, clean(w.r.map((x, c) => x - o.k * this.order[o.j].r[c]))); } this.s.note(55); this.show(); this.hint(); if (!quiet) this.say(o.t === 'swap' ? 'Swapped back.' : 'Every row operation can be undone. That is why none of them can lose a solution.');
  }
  turnK(w, k, s) { const v = k.now + s; if (Math.abs(v) > 9 + (this.wide ?? 0)) { this.s.tick(); return; } k.now = v; const r = w.r.slice(); r[k.c] = v; this.s.note(62 + v, { len: 0.6 }); this.tilt(w, r); this.changed?.('k'); }

  /* ---- the picture follows the rows ---- */
  live(dt, t) {
    let moved = false; for (const w of this.rows) {
      w.u.t.value = t; if (w.x < 1) { w.x = Math.min(1, w.x + dt / 0.75); const e = w.x * w.x * (3 - 2 * w.x); w.shown = w.x >= 1 ? w.r.slice() : w.from.map((a, i) => a + (w.r[i] - a) * e); this.draw(w); moved = true; }
      const want = w.hide || (zero(w.r) && w.x >= 1) ? 1 : 0, g = w.u.gone; if (g.value !== want) { g.value = want ? Math.min(1, g.value + dt / 1.6) : Math.max(0, g.value - dt / 1.4); } w.mesh.visible = g.value < 1 && w.count > 0;
      w.flash = Math.max(0, (w.flash ?? 0) - dt * 1.4); w.u.amp.value = (w.dim ?? 1) * (1 + 1.1 * w.flash + (w.near ?? 0)); if (w.g) { w.g.position.x += (w.px - w.g.position.x) * (1 - Math.exp(-dt * 7)); w.g.position.y = HI - 6 * (1 - this.lift); }
      const f = this.facing(w); if (f !== w.face) { w.face = f; if (w.tag) { this.room.remove(w.tag); w.tag = null; } if (f && w.x >= 1) { const [i, v] = f.split('='); const s = w.tag = this.add(sign(`${VAR[+i]} = ${num(+v)}`, { size: 0.85, billboard: true, color: css(w.col), edge: css(w.col) })), d = +v; s.position.copy([M(d, -4.6, 5.6, U), M(-3.9, d, 5.1, U), M(4.2, 3, d + 0.35, U)][+i]); w.flash = 1; this.s.arp([72, 79]); } else if (f) w.face = null; }
    }
    if (moved) this.crease(); const cp = this.e.camera.position; for (const c of this.creases) if (c.visible) { const [a, b] = c.ends.map(e => M(...e, U)), d = b.clone().sub(a), q = clamp(cp.clone().sub(a).dot(d) / d.lengthSq(), 0, 1), f = clamp((cp.distanceTo(a.addScaledVector(d, q)) - 0.8) / 2, 0, 1); c.children[0].material.opacity = 0.8 * f; c.children[1].material.opacity = 0.08 * f; } if (this.hand) { const c = this.e.camera, a = Math.min(0.62, 0.3 * c.aspect); this.hand.position.set(a, -0.3, -1).applyMatrix4(c.matrixWorld); this.hand.position.y += 0.006 * Math.sin(t * 2.4); }
    if (this.star.visible) this.star.scale.setScalar(2.4 + 0.5 * Math.sin(t * 2.6));
  }
  facing(w) { const a = w.r.slice(0, 3), i = a.findIndex(x => x); return i >= 0 && a[i] === 1 && a.filter(x => x).length === 1 && w.x >= 1 && !w.hide ? `${i}=${w.r[3]}` : null; }
  draw(w) {
    const n = w.shown.slice(0, 3); if (Math.hypot(...n) < 1e-5) { if (Math.abs(w.shown[3]) > 1e-5) { w.count = 0; w.poly = []; } return; }
    w.n = n; const v = w.poly = slice(n, w.shown[3]), a = w.geo.attributes.position; let k = 0; for (let i = 1; i + 1 < v.length; i++) for (const q of [v[0], v[i], v[i + 1]]) M(...q, U).toArray(a.array, 3 * k++); w.count = k; w.geo.setDrawRange(0, k); a.needsUpdate = true;
  }
  crease() { // where two sheets meet
    for (const c of this.creases) {
      const [a, b] = c.pair.map(i => this.rows[i]), d = cross(a.shown.slice(0, 3), b.shown.slice(0, 3)), L = dot(d, d); c.visible = false; if (L < 1e-6 || a.hide || b.hide) continue;
      const q = cross(d, [0, 1, 2].map(i => a.shown[3] * b.shown[i] - b.shown[3] * a.shown[i])).map(x => -x / L); let t0 = -1e9, t1 = 1e9; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (q[i] < LO[i] || q[i] > TOP[i]) t1 = -1e10; continue; } const u = (LO[i] - q[i]) / d[i], v = (TOP[i] - q[i]) / d[i]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
      if (t1 <= t0) continue; c.visible = true; c.ends = [t0, t1].map(t => q.map((x, i) => x + t * d[i])); c.setEnds(M(...c.ends[0], U), M(...c.ends[1], U));
    }
  }
  show() { // the augmented matrix, always on screen
    if (this.mode === 'look') return; const cols = this.nv + 2, cells = this.order.map(w => [0, 1, 2].slice(0, this.nv).map(c => `<span class="${w.cls}">${this.letter(w, c) ?? num(w.r[c])}</span>`).join('') + `<span class="sub">|</span><span class="${w.cls}">${this.letter(w, 3) ?? num(w.r[3])}</span>`).join('');
    const last = this.log.slice(-3).map(opText), more = this.log.length - last.length; this.ui.read(`<span class="mat" style="grid-template-columns:repeat(${cols},auto)">${cells}</span>${this.ks.length ? `<br>${this.ks.map(k => `<b class="g">${k.name} = ${num(k.now)}</b>`).join(' &nbsp; ')}` : ''}${this.q.par ? `<br>Moves: <b class="${this.log.length > this.q.par ? 'g' : 'good'}">${this.log.length}</b> of ${this.q.par}` : ''}${last.length ? `<div class="sub">${more > 0 ? `${more} earlier, then ` : ''}${last.join('<br>')}</div>` : ''}`);
  }
  mat() { return this.order.map(w => w.r); }
  hint() { // the last hint always starts from where the rows are now
    if (this.mode !== 'reduce' || !this.ui.hints?.length || !this.route) return; if (this.q.par) { this.ui.hints[this.ui.hints.length - 1] = this.parHint(); return; } const s = solve(this.mat(), this.nv); this.ui.hints[this.ui.hints.length - 1] = s.length ? `From here: ${s.slice(0, 8).map(opText).join(',  ')}.` : 'You are already there.';
  }
  parHint() { // with a move limit, only the short route helps: say what is left of it, or send the player back to the start
    const { way, rows } = this.q, now = JSON.stringify(this.mat()), text = w => w.map(opText).join(',  '), is = R => JSON.stringify(R) === now; let R = rows;
    for (let a = 0; a <= way.length; a++) {
      if (is(R) && this.log.length <= a) return a === way.length ? 'You are already there.' : `From here: ${text(way.slice(a))}.`; const o = way[a]; if (!o) break;
      if (o.t === 'add' && this.log.length <= a + 1) for (let m = 1; m < Math.abs(o.k); m++) { const g = Math.sign(o.k); if (is(apply(R, { ...o, k: g * m }))) return `From here: ${text([{ ...o, k: o.k - g * m }, ...way.slice(a + 1)])}.`; }
      R = apply(R, o);
    }
    return `Start over with Q at the undo post. Then: ${text(way)}.`;
  }
  after(o) { this.show(); this.hint(); this.changed?.(o.t, o); }
  settle(fn) { const f = this.every(() => { if (this.rows.some(w => w.x < 1)) return; this.un(f); fn(); }); }
  sink() { this.putDown(); this.busy = true; return this.e.tween(1.1, x => { this.lift = 1 - x; }).then(() => { this.blocks = []; }); }

  /* ---- practice ---- */
  load(p) {
    this.changed = null; this.wide = 0; this.route = true; const K = p.kind; this.p.pos.set(0, HI, 18.6); this.p.yaw = 0; this.p.pitch = -0.04; this.system(p, { mode: K === 'k' || K === 'kk' ? 'k' : 'reduce' }); this.told = this.told2 = true;
    const claim = (i, text, ok, why) => { const o = stone(this, new THREE.Vector3(STONES[i][0], HI, STONES[i][1]), text, () => { if (this.T.done) return; if (ok()) return; this.s.no(); this.slip(); this.say(why()); }, { size: 0.26, color: 0xb08a9a, label: 'Say this' }); this.blocks.push(() => o.g.position); return o; };
    if (['two', 'back', 'three', 'moves'].includes(K)) {
      this.goal(K === 'two' ? 'Two walls. Turn them until each one faces an axis, and read off x and y.' : K === 'back' ? 'This one is almost done. Finish it from the bottom row up.' : K === 'moves' ? `Reach reduced row-echelon form in at most ${p.par} moves. Adding the same row again right away still counts as one move.` : 'Row-reduce until every sheet faces an axis.',
        [K === 'back' ? 'Clean up row 3 first. Then use it to clear the third column above it.' : K === 'moves' ? 'Look for a row that is already nearly finished, and use it on the others.' : 'Work on one column at a time. Get a 1, then use that row to clear the rest of its column.', K === 'moves' ? `The answer is ${p.p.map((x, i) => `${VAR[i]} = ${num(x)}`).join(', ')}. How far is each row from saying so?` : 'Pick up a copy of a row with E. At another pillar, E adds it and Q subtracts it.', '']);
      let over = false; this.changed = () => this.settle(() => { if (this.T.done) return; if (!isRREF(this.mat(), p.nv)) { if (this.rows.every(w => this.facing(w))) this.say('Every sheet faces an axis. Now swap rows until the leading 1s step down to the right.'); return; }
        if (p.par && this.log.length > p.par) { if (!over) { over = true; this.slip(); } this.s.no(); this.say(`Correct, but that took ${this.log.length} moves. It can be done in ${p.par}. Take some back, or start over with Q at the undo post.`); return; } this.win(p); });
    }
    if (K === 'line') { this.goal('Row-reduce this system all the way.', ['One row will turn into zeros. That is fine: it was a combination of the others.', 'Put the row of zeros at the bottom, and clear above every leading 1.', '']); this.changed = () => this.settle(() => { if (!isRREF(this.mat()) || this.asked) return; this.asked = true; this.askLine(p); }); this.asked = false; }
    if (K === 'count') { const says = { one: 'Exactly one solution', none: 'No solution', many: 'Infinitely many solutions' }, why = { one: 'Row-reduce it: there is a leading 1 in all three columns, so there is exactly one solution.', none: 'Row-reduce it, and some row says 0 = 1. No point can manage that.', many: 'Row-reduce it: one row turns into zeros and nothing says 0 = 1, so one variable is free.' };
      this.p.pos.x = -3.5; this.p.yaw = -0.42; this.goal('How many solutions does this system have? Choose a stone on your right. The pillars are there if you want to row-reduce.', ['Look at the bright lines where two sheets meet. Do they all pass through one point, or lie on one line, or never come together?', 'Clear column 1, then column 2, and see what row 3 turns into.', why[p.ans]]); this.route = false; Object.keys(says).forEach((k, i) => claim(i, says[k], () => { if (k !== p.ans) return false; this.solved(why[k]); return true; }, () => k === 'none' ? 'There is at least one point on all three sheets.' : p.ans === 'none' ? 'Not that. No point is on all three sheets.' : p.ans === 'many' ? 'There is more than one. Row-reduce and count the leading 1s.' : 'There are solutions, but not that many. Row-reduce and count the leading 1s.')); }
    if (K === 'k' || K === 'kk') { const names = K === 'kk' ? 'h and k' : 'k'; this.p.yaw = -0.4; this.p.pos.x = -3.2; this.goal(`Choose ${names} so that this system has ${p.want === 'many' ? 'infinitely many solutions' : 'no solution'}. Then say so at the stone.`, [p.want === 'many' ? 'All three sheets have to share a whole line.' : 'Row 3 has to end up as 0 = something that is not 0.', K === 'kk' ? 'Look for numbers with a times row 1 plus b times row 2 equal to row 3. The columns without h or k tell you a and b.' : `Row-reduce on paper with k left in. ${p.want === 'many' ? 'Choose k so row 3 becomes all zeros.' : 'Choose k so row 3 is 0, 0, 0 on the left.'}`, `${p.ks.map(k => `${k.name} = ${num(k.v)}`).join(' and ')}.`]);
      claim(1, p.want === 'many' ? 'Now it has infinitely many solutions.' : 'Now it has no solution.', () => { if (!this.ks.every(k => k.now === k.v)) return false; this.solution = p.want === 'many' ? { p: p.p, d: p.d } : null; this.rows.forEach(w => { w.flash = 1; }); this.solved(p.want === 'many' ? 'Yes. Row 3 is now a combination of the other two rows, constant and all, so it adds nothing new.' : 'Yes. The left side of row 3 is a combination of the others and the constant is not, so row 3 becomes 0 = something else.'); return true; }, () => { const c = count(this.mat()); return c === 'one' ? 'Right now the three sheets still meet in exactly one point.' : c === 'none' ? 'Right now there is no point on all three sheets.' : 'Right now there are infinitely many.'; }); }
    this.hint();
  }
  win(p) { this.putDown(); this.star.visible = true; this.rows.forEach(w => { w.flash = 1; }); this.solved(`${p.p.slice(0, p.nv).map((x, i) => `${VAR[i]} = ${num(x)}`).join(', ')}. The sheets turned the whole time, and that point never moved.`); }
  askLine(p) {
    this.route = false; this.say('A row of zeros, so one variable is free. The sheets share a whole line.'); this.sink().then(() => { this.goal(`Which one describes every point on the line? Here t is the free variable ${VAR[p.d.lastIndexOf(1)]}.`, ['Turn each row back into an equation and solve it for the variable with the leading 1.', 'Moving a term to the other side of the equation changes its sign.', `The first column is ${p.p.map(num).join(', ')} and the second one is ${p.d.map(num).join(', ')}.`]);
      forms(p).forEach(([a, d], i) => { const o = stone(this, new THREE.Vector3(this.slotX(i), HI, PZ), [{ m: a.map(x => [x]) }, ' + t', { m: d.map(x => [x]) }], () => { if (this.T.done) return; if (i === p.at) { this.solved('Yes. Put any t in, and all three equations hold.'); return; } this.s.no(); this.slip(); const bad = this.rows.find(w => dot(this.first[w.id].slice(0, 3), d)); this.say(bad ? `Try t = 1 in the first system. It breaks the equation ${eqn(this.first[bad.id])}.` : 'Not that one.'); }, { size: 0.3, color: 0xb08a9a, label: 'This one' }); this.blocks.push(() => o.g.position); }); });
  }

  /* ---- story ---- */
  begin() { if (this.tier) { this.practice({ gen, load: p => this.load(p) }); return; } this.find(); }
  find() { // stand at the point
    this.system(STORY[0], { pillars: false, mode: 'look' }); this.stage = 'find'; this.tell('Three huge sheets of light. Each one is an equation: every point on a sheet makes its equation true.', 'Somewhere out there is a point that is on all three.');
    this.goal('Walk down and stand at the point where all three sheets meet.', ['Your eyes are at z = 1. The bright lines show where two of the sheets cross.', 'The numbers at the bottom left show what each equation gives where you are. You want all three to match.', 'Stand at x = 2 and y = 3. The numbers along the edges will help.']);
    const f = this.every(() => {
      const c = this.coords(); let near = 0; const lines = this.rows.map(w => { const v = dot(w.r.slice(0, 3), c), d = Math.abs(v - w.r[3]) / Math.hypot(...w.r.slice(0, 3)); w.near = 0.9 * Math.max(0, 1 - d / 0.5); if (d < 0.22) near++; return `<span class="${w.cls}">${eqn(w.r).split(' = ')[0]}</span> = <span class="${d < 0.22 ? 'good' : ''}">${num(Math.round(v * 10) / 10)}</span> <span class="sub">${d < 0.22 ? '✓' : `should be ${w.r[3]}`}</span>`; });
      this.ui.read(`You are at (${c.map(x => num(Math.round(x * 10) / 10)).join(', ')})<br>${lines.join('<br>')}`); if (near < 3 || Math.hypot(c[0] - 2, c[1] - 3) > 0.42 || c[2] > 1.2) return;
      this.un(f); this.stage = 'found'; this.ui.read('<b class="good">(2, 3, 1)</b> solves all three equations.'); this.rows.forEach(w => { w.near = 0; w.flash = 1; }); this.star.visible = true; this.s.win(); const b = this.add(tube(M(2, 3, 0, U).setY(3), M(2, 3, 0, U).setY(26), COL.white, 0.04, 0.5)); this.e.tween(1.2, x => b.setEnds(M(2, 3, 0, U).setY(3), M(2, 3, 0, U).setY(3.1 + 23 * x)));
      this.tell('Here. (2, 3, 1) is on all three sheets at once, so it solves the whole system.', 'You found it by wandering. There is a better way, and it is waiting on the terrace.'); this.goal('Go back up to the terrace. Three pillars are rising there.', ['The terrace is where you started, up the steps.']); this.mode = 'wait'; this.e.tween(2.4, x => { this.lift = x; }); const up = this.every(() => { if (this.p.pos.z < 12.6) return; this.un(up); this.reduce(); });
    });
  }
  reduce() { // the main event
    this.system(STORY[0], { grow: false }); this.rows.forEach(w => { w.u.gone.value = 0; }); this.star.visible = true; this.add(tube(M(2, 3, 0, U).setY(3), M(2, 3, 0, U).setY(26), COL.white, 0.03, 0.35)); this.stage = 'first'; this.route = false; this.told = this.told2 = false;
    this.tell('One pillar for each equation: just the numbers, in a row.', 'You can carry a copy of one row to another pillar. Watch the sheets while you use it.');
    this.goal('Get rid of the x in row 2. Carry a copy of row 1 there and subtract it until the first number is 0.', ['Stand at the left pillar and press E. Walk to the middle one.', 'Row 2 starts with 2 and row 1 starts with 1. How many copies should you take away?', 'Subtract row 1 from row 2 twice, with Q.']);
    this.changed = (t, o) => { if (t === 'add' || t === 'div') this.settle(() => this.step(t, o)); else if (t === 'swap') this.settle(() => this.step(t, o)); };
  }
  step(t) {
    const R = this.mat();
    if (this.stage === 'first') { if (t === 'add' && !this.sawTilt) { this.sawTilt = true; this.say('The sheet swung around, but it still passes through the white point.'); } if (R.filter(r => !r[0]).length < 1) return; this.stage = 'one'; this.learn('row operation'); this.tell('The sheet tilted, and the point where all three meet stayed exactly where it was.', 'A point that solves both rows also solves their sum. So the solution is safe, whatever you add.');
      this.goal('Now clear the x from the other row too. If all the numbers in a row share a factor, divide it out: Q with empty hands.', ['Press Q away from the pillars to put down what you are carrying.', 'You want two rows that start with 0, and then one of them cleaned up so that its first nonzero number is a 1.', 'From the start: R₂ − 2R₁, then R₃ − R₁. Row 2 is then 0, 3, −3, 6, and you can divide it by 3.']); return this.step2(R); }
    if (this.stage === 'one') this.step2(R); else if (this.stage === 'rref') this.done1(R);
  }
  step2(R) {
    const low = R.filter(r => !r[0] && !zero(r)); if (low.length < 2 && !isRREF(R)) return; if (!low.some(r => r[r.findIndex(x => x)] === 1)) return; this.stage = 'rref'; this.learn('leading 1'); this.route = true; this.tell('That row begins with a 1 now. A 1 is easy to use: it can clear everything else in its column.', 'Keep going until every sheet faces along one axis.');
    this.goal('Finish the job. Turn every sheet until it faces an axis.', ['Next, use your row that starts 0, 1 to clear the y from the row below it. Then divide.', 'When row 3 has only z left, use it to clear the z from the rows above. Then clear the last y from row 1.', '']); this.hint(); this.done1(R);
  }
  done1(R) {
    if (this.stage !== 'rref') return; if (!isRREF(R)) { if (this.rows.every(w => this.facing(w))) this.say('Every sheet faces an axis. Swap rows so the 1s step down to the right.'); return; }
    this.stage = 'end1'; this.putDown(); this.busy = true; this.learn('reduced row-echelon form'); this.s.win(); this.rows.forEach(w => { w.flash = 1; }); this.goal('Read the answer off the sheets.', []); this.tell('x = 2, y = 3, z = 1. You can read the answer right off the walls.', 'It is the same point you stood on. Every sheet moved, and it never did.', 'Next system. This one is up to something.'); this.e.wait(9.5).then(() => this.leave(() => this.book()));
  }
  leave(next) { this.changed = null; this.putDown(); this.busy = true; this.star.visible = false; this.creases.forEach(c => { c.visible = false; }); this.rows.forEach(w => { w.hide = true; }); this.s.rush(1.8); this.e.wait(1.8).then(next); }
  book() {
    const q = STORY[1]; this.system(q); this.stage = 'book'; this.route = true; this.told = this.told2 = true; this.p.yaw = Math.atan2(Math.sin(this.p.yaw), Math.cos(this.p.yaw)); this.goal('Row-reduce this one. Watch what happens to the sheets.', ['Row 1 already starts with a 1. Clear the column below it.', 'Sometimes a row turns into all zeros. Let it, and move it to the bottom.', '']); this.hint(); this.say('Three new sheets. Look closely at where they meet.');
    let zeroed = false; this.changed = () => this.settle(() => { const R = this.mat(); if (!zeroed && R.some(r => r.every(x => !x))) { zeroed = true; this.s.rush(1.4); this.tell('That row says 0 = 0. It was a combination of the other two, so its sheet had nothing to add.', 'It is gone, and the solutions are the same as before.'); } if (this.stage !== 'book' || !isRREF(R)) return; this.stage = 'spine'; this.spine(q); });
  }
  spine(q) {
    this.putDown(); this.busy = true; this.s.win(); this.sink().then(() => { this.mode = 'look'; }); this.tell('Two leading 1s for three variables. The sheets share a whole line, like the pages of a book.', 'y is free: call it t. Go for a walk along the spine.'); const lamps = [0, 1, 2, 3].map(t => { const l = this.add(glow(COL.gold, 2, 0.9)); l.position.copy(M(4 - 2 * t, t, 1, U)); l.t = t; return l; });
    this.creases.forEach(c => { c.setColor(COL.gold); }); this.goal('Walk along the shared line and collect all four lights.', ['Go down the steps. The line is at the height of your eyes.', 'The lights are where t = 0, 1, 2 and 3.', 'They are at (4, 0, 1), (2, 1, 1), (0, 2, 1) and (−2, 3, 1).']); let got = 0;
    const f = this.every(() => { const c = this.coords(), on = Math.abs(c[0] + 2 * c[1] - 4) / Math.sqrt(5) < 0.3 && c[2] < 1.1, t = Math.round(c[1] * 10) / 10; this.ui.read(`(x, y, z) = (4 − 2t, t, 1)<br>${on ? `You are on the line, at <b class="good">t = ${num(t)}</b><br>(${num(4 - 2 * t)}, ${num(t)}, 1) solves every row.` : 'You are off the line.'}`);
      for (const l of lamps) if (l.visible && Math.hypot(c[0] - 4 + 2 * l.t, c[1] - l.t) < 0.55 && c[2] < 1.2) { l.visible = false; this.s.arp([67 + 2 * got, 74 + 2 * got]); got++; if (got === 4) { this.un(f); this.tell('Every point on that line is a solution: one for each t.', 'One more system. Head back up when you are ready.'); this.s.win(); this.goal('Go back up to the terrace.', ['Up the steps, where you started.']); const g = this.every(() => { if (this.p.pos.z < 12.8) return; this.un(g); this.leave(() => this.tent()); }); } } });
  }
  tent() {
    const q = { ...STORY[2], p: undefined, d: undefined }; this.system(q); this.stage = 'tent'; this.route = true; this.goal('Find where these three sheets meet, or find the row that proves they never do.', ['Look at the three bright lines. Do they ever touch?', 'Clear column 1. Then look at the third column of rows 2 and 3.', '']); this.hint(); this.say('These sheets lean on each other like a tent. Any two of them meet.');
    this.changed = () => this.settle(() => { if (this.stage !== 'tent' || !this.mat().some(r => zero(r) && r[3])) return; this.stage = 'gone'; const r = this.mat().find(r => zero(r) && r[3]); this.putDown(); this.busy = true; this.s.thud(); this.tell(`There it is: 0 = ${num(r[3])}. No x, y and z can make that true.`, 'So no point is on all three sheets. The numbers knew it all along.', 'What would it take to fix it? Let\'s put the tent back up and change one number.'); this.goal('There is no solution, and that row proves it.', []); this.e.wait(9).then(() => this.leave(() => this.slide())); });
  }
  slide() {
    const q = { ...STORY[2], ks: [{ i: 2, c: 3, name: 'k', v: 10, s: 5 }] }; this.wide = 5; this.system(q, { mode: 'k' }); this.solution = null; this.stage = 'k'; this.goal('Change k until the tent closes and the sheets share a line.', ['Stand at the right pillar. E and Q change k.', 'Row-reduce with k left in: R₃ − R₁ says 2z = k − 4, and rows 1 and 2 say z = 3.', 'k = 10.']); const base = this.show; this.show = () => { base.call(this); const k = this.ks[0].now; this.ui.read(this.ui.lastRead + `<div>Row-reduced, row 3 says <b class="${k === 10 ? 'good' : 'g'}">0 = ${num(k - 10)}</b></div>`); }; this.show();
    this.changed = () => this.settle(() => { if (this.stage !== 'k' || this.ks[0].now !== 10) return; this.stage = 'fan'; delete this.show; this.fan(); });
  }
  fan() { // every combination of the rows is a sheet through the same line
    this.busy = true; this.s.win(); this.ui.read(''); this.goal('Enjoy this for a moment.', []); this.tell('0 = 0. The tent closed, and now the sheets share a whole line.', 'Any combination of these rows is another sheet through that same line. Watch three of them turn.'); this.sink();
    const [a, b] = [STORY[2].rows[0], STORY[2].rows[1]], n = [a, b].map(r => Math.hypot(...r.slice(0, 3))), T = { v: 0 }, base = this.rows.map(w => Math.atan2(w.r[2], w.r[0] * Math.SQRT2)); let w0 = 0; void n;
    const c = [1, 0, 3], dir = M(1, 1, 0).normalize(), N = 260, sp = this.add(dots(N, { color: 0xffe2b0, size: 0.34, opacity: 0.95 })), r = rng(4), q = Array.from({ length: N }, () => [r() * 22 - 11, r() * 6.283, r()]); this.rows.forEach(w => { w.u.cen.value.copy(M(...c, U)); w.u.dir.value.copy(dir); });
    this.every((dt, t) => { w0 = Math.min(1, w0 + dt / 3); T.v += dt * 0.55 * w0; this.rows.forEach((w, i) => { const g = base[i] + T.v * (1 + 0.35 * i), m = [Math.cos(g) / Math.SQRT2, -Math.cos(g) / Math.SQRT2, Math.sin(g)]; w.shown = [...m, dot(m, c)]; w.x = 1; w.r = [w.shown[0] || 1e-9, 1, 1, 0]; this.draw(w); }); this.creases[0].setColor(COL.gold); this.crease();
      q.forEach((v, i) => { const s = ((v[0] + t * (1 + 2 * v[2]) + 11) % 22) - 11, R = 0.25 + 1.1 * v[2] * (0.6 + 0.4 * Math.sin(t + v[1])), p = M(...c, U).addScaledVector(dir, s), g = v[1] + t; p.y += R * Math.cos(g); p.x -= dir.z * R * Math.sin(g); p.z += dir.x * R * Math.sin(g); if (p.y < 0.1) p.y = 0.1; p.toArray(sp.p, 3 * i); }); sp.touch(); });
    this.e.wait(9).then(() => { this.stage = 'gate'; this.rulers.visible = false; this.rows.forEach(w => { this.e.tween(2, x => { w.dim = 1 - 0.72 * x; }); }); this.gateObj = wordGate(this, { center: new THREE.Vector3(0, 0, -15.5), yaw: 0, ask: 'You do R₂ − 3R₁ → R₂ on a system. What changes?', options: [
      { say: 'Sheet 1 tilts', why: 'Row 1 only lends a copy of itself. It stays as it was, and so does its sheet.' }, { say: 'Sheet 2 tilts, but the solutions stay the same', ok: true, why: 'Yes. Sheet 2 swings around the points it shares with sheet 1, so every solution stays put.' }, { say: 'The solutions change', why: 'You could undo it with R₂ + 3R₁ → R₂, so no solution can be lost or gained.' }], done: () => this.g.finish(9) }); this.say('Three arches just opened on the far side of the field.'); });
  }
}
