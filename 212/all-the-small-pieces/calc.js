// Small shared helpers for the calculus game. Chapters import from here; don't edit it while others are building.
import { THREE, COL, bake, merge, solid, glowMat, M } from './engine.js';

// Numbers
export function integrate(f, a, b, n = 400) { let s = 0; const h = (b - a) / n; for (let i = 0; i <= n; i++) s += f(a + i * h) * (i === 0 || i === n ? 1 : i % 2 ? 4 : 2); return s * h / 3; } // Simpson; for smooth f
export const sumOf = (f, a, b, n, where = 0.5) => { let s = 0; const h = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + (i + where) * h) * h; return s; }; // where: 0 left, 0.5 middle, 1 right
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export function frac(p, q = 1) { const g = gcd(p, q), s = p * q < 0 ? '\u2212' : '', a = Math.abs(p / g), b = Math.abs(q / g); return s + (b === 1 ? a : `${a}/${b}`); } // frac(6, -4) = '−3/2'
export function piText(p, q = 1) { if (!p) return '0'; const g = gcd(p, q), s = p * q < 0 ? '\u2212' : '', a = Math.abs(p / g), b = Math.abs(q / g); return s + (a === 1 ? '' : a) + 'π' + (b === 1 ? '' : `/${b}`); } // piText(8, 3) = '8π/3'
export const sup = n => String(n).replace(/[-0-9n]/g, c => ({ '-': '⁻', n: 'ⁿ' }[c] ?? '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])); // sup(12) = '¹²'
export const sub = n => String(n).replace(/[0-9n]/g, c => (c === 'n' ? 'ₙ' : '₀₁₂₃₄₅₆₇₈₉'[+c]));
export const fact = n => { let p = 1; for (let i = 2; i <= n; i++) p *= i; return p; };

// Pictures. `put(x, y)` turns plane coordinates into a three.js Vector3; the default stands the plane upright: x across, y up, at depth z = 0.
const upright = (x, y) => new THREE.Vector3(x, y, 0), flat = (x, y) => M(x, y, 0);
export { upright, flat };

// A glowing curve through given points (Vector3 list) or along a function. set(points) redraws it without making a new mesh.
export function wire(pts, { color = COL.gold, r = 0.05, opacity = 1, sides = 6 } = {}) {
  const g = new THREE.Group(), core = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, fog: false })), halo = new THREE.Mesh(new THREE.BufferGeometry(), glowMat(color, 0.12 * opacity)); g.add(core, halo);
  const build = (P, rad) => {
    const n = P.length, pos = new Float32Array(n * sides * 3), idx = [], T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), ref = new THREE.Vector3(0.31, 0.9, 0.29).normalize(), q = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      T.subVectors(P[Math.min(i + 1, n - 1)], P[Math.max(i - 1, 0)]).normalize(); if (i === 0) { N.crossVectors(T, ref); if (N.lengthSq() < 1e-6) N.set(1, 0, 0); N.normalize(); } else { N.addScaledVector(T, -N.dot(T)).normalize(); } B.crossVectors(T, N);
      for (let k = 0; k < sides; k++) { const a = 6.28319 * k / sides; q.copy(P[i]).addScaledVector(N, Math.cos(a) * rad).addScaledVector(B, Math.sin(a) * rad).toArray(pos, 3 * (i * sides + k)); if (i < n - 1) { const u = i * sides + k, v = i * sides + (k + 1) % sides; idx.push(u, v, u + sides, v, v + sides, u + sides); } }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx); return geo;
  };
  g.set = P => { core.geometry.dispose(); halo.geometry.dispose(); if (P.length < 2) { g.visible = false; return g; } g.visible = true; core.geometry = build(P, r); halo.geometry = build(P, r * 2.4); return g; };
  g.setColor = c => { core.material.color.set(c); halo.material.color.set(c); return g; };
  return g.set(pts);
}
export const along = (f, a, b, put = upright, n = 80) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return put(x, f(x)); });
export const ribbon = (f, a, b, { put = upright, n = 80, ...o } = {}) => wire(along(f, a, b, put, n), o);

// The plane region between y = g(x) (default 0) and y = f(x), as a see-through sheet. set(f, g, a, b) redraws it.
export function region(f, g = () => 0, a = 0, b = 1, { put = upright, n = 60, color = COL.u, opacity = 0.35 } = {}) {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  m.set = (f, g, a, b) => { const pos = new Float32Array((n + 1) * 6), idx = []; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; put(x, g(x)).toArray(pos, 6 * i); put(x, f(x)).toArray(pos, 6 * i + 3); if (i < n) { const k = 2 * i; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } m.geometry.dispose(); m.geometry = new THREE.BufferGeometry(); m.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.geometry.setIndex(idx); return m; };
  return m.set(f, g, a, b);
}

// A solid of revolution about the vertical axis from a profile [[r, y], ...]; close the profile yourself if the solid has a hole. turn < 1 leaves it open so you can look inside.
export function solidOf(profile, { color = 0xc9855a, turn = 1, seg = 48, glass = false, opacity = 0.35 } = {}) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 0), y)), Math.max(3, Math.round(seg * turn)), 0, 6.28319 * turn);
  return glass ? new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })) : new THREE.Mesh(merge([bake(g, color)]), solid());
}
// A flat ring (washer): outer radius R, inner radius r, thickness h, lying flat with its bottom at y = 0. And a thin tube (shell): radius r, height h, thickness t, standing on y = 0.
export const washerGeo = (R, r, h, seg = 48) => new THREE.LatheGeometry([[r, 0], [R, 0], [R, h], [r, h], [r, 0]].map(p => new THREE.Vector2(...p)), seg);
export const shellGeo = (r, h, t, seg = 48) => washerGeo(r + t / 2, Math.max(r - t / 2, 0), h, seg);
// A box slab from its size and center.
export const slab = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/* ---------- added by the pilot (chapters 1 and 2) ---------- */
// A lit material: stone, clay, wood, wet ground. Needs a geometry with normals (every three.js geometry and loft() has them; bake/merge ones do not). Works on an InstancedMesh, with setColorAt too.
// vein: 0 to 1, marble veins. joint: meters between floor joints (0 = none). It fades into the chapter's fog. Material.cutAt(x, side) hides everything with local x below (side 1) or above (side -1) x.
export function lit(L, color, { vein = 0, veinScale = 1, joint = 0, glow = 0, opacity = 1, lo = 0.36, fog = 1 } = {}) {
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: opacity < 1, depthWrite: opacity === 1,
    uniforms: { color: { value: new THREE.Color(color) }, vein: { value: vein }, vs: { value: veinScale }, joint: { value: joint }, glow: { value: glow }, opacity: { value: opacity }, lo: { value: lo }, cut: { value: new THREE.Vector4(0, 0, 0, 1) }, fogc: { value: new THREE.Color(L.sky.fog ?? L.sky.mid) }, fogd: { value: (L.sky.density ?? 0.012) * fog } },
    vertexShader: `varying vec3 vN, vL, vW, vC; void main(){ vec4 p = vec4(position, 1.); vec3 n = normal; vC = vec3(1.);
      #ifdef USE_INSTANCING
        n /= max(vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)), vec3(1e-6)); p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
      #endif
      #ifdef USE_INSTANCING_COLOR
        vC = instanceColor;
      #endif
      vL = p.xyz; vec4 w = modelMatrix * p; vW = w.xyz; vN = mat3(modelMatrix) * n; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 color, fogc; uniform float vein, vs, joint, glow, opacity, lo, fogd; uniform vec4 cut; varying vec3 vN, vL, vW, vC;
      void main(){ if (dot(vL, cut.xyz) > cut.w) discard; vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 c = color * vC;
        if (vein > 0.) { vec3 q = vL * vs; float a = sin(q.x * 1.3 + q.y * 1.9 + 2.2 * sin(q.z * .8 + q.x * .6) + 1.4 * sin(q.y * 1.7 - q.z * .5)), b = sin(q.z * 2.3 - q.x * 1.1 + 1.8 * sin(q.y * 1.2 + q.x * .9)); c *= 1. - vein * (.42 * pow(1. - abs(a), 9.) + .22 * pow(1. - abs(b), 14.) + .06 * sin(q.x * .7 + q.y + q.z)); }
        if (joint > 0.) { vec2 g = vW.xz / joint, f = abs(fract(g - .5) - .5), d = max(fwidth(g), vec2(1e-4)); float l = max(1. - smoothstep(d.x, d.x * 2.2, f.x), 1. - smoothstep(d.y, d.y * 2.2, f.y)); c *= 1. - .3 * l * (1. - smoothstep(.1, .5, max(d.x, d.y))); }
        float s = max(dot(n, normalize(vec3(.45, .8, .35))), 0.), u = .5 + .5 * n.y; vec3 o = c * (lo * mix(vec3(.72, .78, 1.05), vec3(1.05, 1., .98), u) + (1. - lo) * s * vec3(1.06, 1., .9)) + c * glow;
        float e = distance(vW, cameraPosition) * fogd; gl_FragColor = vec4(mix(fogc, o, exp(-e * e)), opacity);
        #include <colorspace_fragment>
      }` });
  m.cutAt = (x, side = 1) => { m.uniforms.cut.value.set(-side, 0, 0, -side * x); return m; }; return m;
}

// A group whose own coordinates are math coordinates (x, y, z), z up, one unit = U meters. Default: x points away from the player (north), y to the left. With ahead = false, x points right and y away, like M().
// Put loft(), slabs and so on in it with plain math numbers. f.pt(x, y, z) is the world place of a math point, f.to(v) the math point of a world place.
export function frame(L, origin, U = 1, ahead = true) {
  const g = L.add(new THREE.Group()), X = ahead ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(1, 0, 0), Y = ahead ? new THREE.Vector3(-1, 0, 0) : new THREE.Vector3(0, 0, -1), Z = new THREE.Vector3(0, 1, 0);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); g.position.copy(origin); g.scale.setScalar(U); g.updateMatrixWorld(true); g.U = U;
  g.pt = (x, y = 0, z = 0) => origin.clone().addScaledVector(X, x * U).addScaledVector(Y, y * U).addScaledVector(Z, z * U); g.to = v => { const d = v.clone().sub(origin).divideScalar(U); return [d.dot(X), d.dot(Y), d.dot(Z)]; }; return g;
}

// A solid from its cross sections: sec(x) is a list of corners [[y, z], ...] of the slice at x (always the same number of corners, going around once, convex if you want caps). Math coordinates, smooth along x, sharp at the corners.
export function loft(sec, a, b, n = 48, caps = true) {
  const S = Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, sec(x)]; }), k = S[0][1].length, pos = [], idx = []; let o = 0;
  for (let j = 0; j < k; j++) { for (const [x, P] of S) pos.push(x, ...P[j], x, ...P[(j + 1) % k]); for (let i = 0; i < n; i++) { const u = o + 2 * i; idx.push(u, u + 2, u + 1, u + 1, u + 2, u + 3); } o += 2 * (n + 1); }
  if (caps) for (const [x, P] of [S[0], S[n]]) { for (const p of P) pos.push(x, ...p); for (let j = 1; j < k - 1; j++) idx.push(o, o + j, o + j + 1); o += k; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// Many small pieces that fly to their places: one InstancedMesh, one draw call. geo: a unit shape centered at 0 (default a unit cube). Put it in any parent.
// set(list, { dur, stagger, drop, each }) sends piece i to list[i] = { p: [x, y, z], s: [sx, sy, sz], c: color, d: extra delay }. New pieces fall in from `drop` along z; pieces no longer in the list vanish. each(i) runs as piece i lands. Returns a promise.
export class Pieces {
  constructor(L, parent, { geo = new THREE.BoxGeometry(1, 1, 1), mat, max = 128, up = [0, 0, 1] } = {}) { this.L = L; this.m = new THREE.InstancedMesh(geo, mat, max); this.m.frustumCulled = false; this.m.count = 0; this.max = max; this.up = up; this.now = []; parent.add(this.m); this.M = new THREE.Matrix4(); this.K = new THREE.Color(); this.run = 0; }
  put(i, p, s, c) { this.now[i] = { p, s, c }; this.m.setMatrixAt(i, this.M.makeScale(...s.map(x => Math.max(x, 1e-4))).setPosition(...p)); if (c !== undefined) this.m.setColorAt(i, this.K.set(c)); }
  touch(n = this.now.length) { this.now.length = Math.min(this.now.length, n); this.m.count = n; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
  set(list, { dur = 0.45, stagger = 0.02, drop = 0, each = null } = {}) {
    const me = ++this.run, was = this.now.slice(), n = list.length, T = dur + stagger * Math.max(0, n - 1) + Math.max(0, ...list.map(q => q.d ?? 0)), done = new Set(); if (n > this.max) throw new Error('too many pieces: ' + n); list.forEach((q, i) => { const w = was[i]; q.from = w ? { p: w.p, s: w.s } : { p: q.p.map((x, j) => x + drop * this.up[j]), s: drop ? q.s : q.s.map(() => 0) }; q.new = !w; });
    return this.L.e.tween(Math.max(T, 0.01), x => { if (me !== this.run) return; list.forEach((q, i) => { const t = Math.min(1, Math.max(0, (x * T - stagger * i - (q.d ?? 0)) / dur)), e = q.new && drop ? t * t : t * t * (3 - 2 * t); this.put(i, q.p.map((v, j) => q.from.p[j] + (v - q.from.p[j]) * e), t > 0 || !q.new ? q.s.map((v, j) => q.from.s[j] + (v - q.from.s[j]) * e) : [0, 0, 0], q.c); if (t >= 1 && !done.has(i)) { done.add(i); each?.(i); } }); this.touch(n); }, x => x);
  }
  clear() { this.run++; this.now = []; this.touch(0); }
}

// A small graph in the corner, with its own scale for x and y. draw(h) runs ten times a second; h has X, Y (to pixels), ctx, curve(f, a, b, color, width), fill(f, g, a, b, color), bar(x0, x1, y0, y1, color), line(x0, y0, x1, y1, color, width, dash), dot(x, y, color), text(s, x, y, color, align).
// xt, yt: tick values. xl, yl: axis names. set(opts) changes the window. Only one thing can use the corner at a time: call hide() before minimap(), or the other way around.
export function chart(L, opts) {
  const cv = L.ui.map(true), ctx = cv.getContext('2d'), n = cv.width, o = { x: [0, 1], y: [0, 1], xt: [], yt: [], xl: 'x', yl: 'y', draw: () => {}, ...opts }, F = '"Libre Franklin","Segoe UI",sans-serif'; let wait = 0;
  const l = 52, r = 26, t = 34, b = 46, X = x => l + (n - l - r) * (x - o.x[0]) / (o.x[1] - o.x[0]), Y = y => n - b - (n - t - b) * (y - o.y[0]) / (o.y[1] - o.y[0]);
  const h = { ctx, X, Y, n, line(x0, y0, x1, y1, c = '#fff', w = 3, dash = []) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(X(x0), Y(y0)); ctx.lineTo(X(x1), Y(y1)); ctx.stroke(); ctx.setLineDash([]); },
    curve(f, a, b, c = '#ffc857', w = 5) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.beginPath(); for (let i = 0; i <= 80; i++) { const x = a + (b - a) * i / 80; ctx[i ? 'lineTo' : 'moveTo'](X(x), Y(f(x))); } ctx.stroke(); },
    fill(f, g, a, b, c) { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i <= 60; i++) { const x = a + (b - a) * i / 60; ctx[i ? 'lineTo' : 'moveTo'](X(x), Y(f(x))); } for (let i = 60; i >= 0; i--) { const x = a + (b - a) * i / 60; ctx.lineTo(X(x), Y(g(x))); } ctx.fill(); },
    bar(x0, x1, y0, y1, c) { ctx.fillStyle = c; const w = X(x1) - X(x0); ctx.fillRect(X(x0), Y(y1), Math.max(w - (w > 7 ? 2 : 0), 1), Y(y0) - Y(y1)); }, dot(x, y, c = '#fff', q = 8) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X(x), Y(y), q, 0, 7); ctx.fill(); },
    text(s, x, y, c = '#fff', a = 'center', size = 22) { ctx.fillStyle = c; ctx.font = `600 ${size}px ${F}`; ctx.textAlign = a; ctx.textBaseline = 'middle'; ctx.fillText(s, X(x), Y(y)); } };
  const tick = L.every(dt => { wait -= dt; if (wait > 0) return; wait = 0.1; ctx.clearRect(0, 0, n, n); const y0 = Math.min(Math.max(0, o.y[0]), o.y[1]), x0 = Math.min(Math.max(0, o.x[0]), o.x[1]); ctx.save(); ctx.beginPath(); ctx.rect(l - 4, t - 8, n - l - r + 8, n - t - b + 12); ctx.clip(); o.draw(h); ctx.restore();
    h.line(o.x[0], y0, o.x[1], y0, '#8b93b5', 3); h.line(x0, o.y[0], x0, o.y[1], '#8b93b5', 3); ctx.font = `600 20px ${F}`; ctx.fillStyle = '#c3c8dd'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; for (const v of o.xt) { ctx.fillText(String(v).replace('-', '\u2212'), X(v), n - b + 20); ctx.fillRect(X(v) - 1, Y(y0) - 4, 2, 8); } ctx.textAlign = 'right'; for (const v of o.yt) { ctx.fillText(String(v).replace('-', '\u2212'), l - 10, Y(v)); ctx.fillRect(X(x0) - 4, Y(v) - 1, 8, 2); }
    ctx.fillStyle = '#ffc857'; ctx.font = `700 22px ${F}`; ctx.textAlign = 'right'; ctx.fillText(o.xl, n - 6, n - 14); ctx.textAlign = 'left'; ctx.fillText(o.yl, 10, 16); });
  return { set: p => { Object.assign(o, p); wait = 0; }, hide: () => { L.un(tick); L.ui.map(false); }, h };
}
