// Shared pieces of the toyshop, so that every shelf looks like part of one shop at night. You are three inches tall: 1 unit here is about an inch and a half.
// Chapters import from here; don't edit it while others are building.
import { THREE, COL, bake, merge, solid, glow, glowMat, sign, at, rng, dots, clamp } from './engine.js';
import { wordGate } from './common.js';

export const WOOD = { oak: 0x9a6a42, dark: 0x5b3b2a, pale: 0xc79a66, red: 0xc4513f, blue: 0x3f7fb0, green: 0x5c9a5a, yellow: 0xe0b04a, cream: 0xf0e2c4, brass: 0xc9a14a };
// A sky for a room at night: warm near the floor, dark above. Spread it and change the hue per chapter: this.sky = { ...NIGHT, mid: 0x3a2350 }
export const NIGHT = { top: 0x0a0b1c, mid: 0x2b1c33, bot: 0x120b14, fog: 0x1c1320, density: 0.011, stars: 0 };

// A wooden shelf: planks along x, top at y = 0, a lip at the front (+z). Returns one mesh.
export function shelf(w = 60, d = 24, { color = WOOD.oak, plank = 4, lip = true, seed = 3 } = {}) {
  const r = rng(seed), parts = [], c = new THREE.Color();
  for (let z = -d / 2; z < d / 2 - 0.01; z += plank) { const p = Math.min(plank, d / 2 - z); c.set(color).multiplyScalar(0.86 + 0.26 * r()); parts.push(bake(at(new THREE.BoxGeometry(w, 0.8, p - 0.07), 0, -0.4, z + p / 2), c.getHex())); }
  if (lip) parts.push(bake(at(new THREE.BoxGeometry(w, 1.1, 0.5), 0, -0.25, d / 2 + 0.25), WOOD.dark));
  return new THREE.Mesh(merge(parts), solid());
}
// The back wall of a shelf bay: boards standing up behind you, with posts at both ends. Its face is at z = 0, looking toward +z.
export function backWall(w = 60, h = 34, { color = 0x3a2a3c, post = WOOD.dark, seed = 9 } = {}) {
  const r = rng(seed), parts = [], c = new THREE.Color(), n = Math.round(w / 5);
  for (let i = 0; i < n; i++) { c.set(color).multiplyScalar(0.8 + 0.35 * r()); parts.push(bake(at(new THREE.BoxGeometry(w / n - 0.08, h, 0.5), -w / 2 + (i + 0.5) * w / n, h / 2, -0.25), c.getHex())); }
  for (const s of [-1, 1]) parts.push(bake(at(new THREE.BoxGeometry(2.2, h + 2, 2.6), s * (w / 2 + 1.1), h / 2, 0.6), post));
  return new THREE.Mesh(merge(parts), solid());
}
// A warm hanging lamp with a pool of light under it. No real light: the glow is painted. Put it at (x, y, z) with y the height of the bulb above the floor.
export function lamp({ y = 14, color = 0xffc27a, pool = 9 } = {}) {
  const g = new THREE.Group(), shade = new THREE.Mesh(merge([bake(at(new THREE.ConeGeometry(2.1, 1.7, 20, 1, true), 0, y + 0.9, 0), WOOD.brass), bake(at(new THREE.CylinderGeometry(0.06, 0.06, 14, 5), 0, y + 8.6, 0), 0x2a2020)]), solid()), a = glow(color, 7, 0.55), b = glow(0xfff0d0, 1.8, 0.9); a.position.y = b.position.y = y;
  const spot = new THREE.Mesh(new THREE.CircleGeometry(pool, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, R: { value: pool } }, vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 c; uniform float R; varying vec2 p; void main(){ float d = length(p) / R; gl_FragColor = vec4(c, .30 * pow(max(0., 1. - d), 1.6)); }' })); spot.position.y = 0.03;
  g.add(shade, a, b, spot); return g;
}
// A wooden toy block with a letter or number on its front and back. size is the edge.
export function block(text, { size = 2, color = WOOD.red, face = WOOD.cream } = {}) {
  const g = new THREE.Group(), s = size, t = s * 0.86; g.add(new THREE.Mesh(merge([bake(at(new THREE.BoxGeometry(s, s, s), 0, s / 2, 0), color, { lo: 0.6 }), bake(at(new THREE.BoxGeometry(t, t, s * 1.02), 0, s / 2, 0), face, { lo: 0.72 })]), solid()));
  if (text !== '') for (const k of [1, -1]) { const q = sign([`*${text}*`], { size: s * 0.5, bg: null, color: '#3a2a22', pad: 0.1 }); q.position.set(0, s / 2, k * s * 0.53); if (k < 0) q.rotation.y = Math.PI; g.add(q); }
  return g;
}
// Many beads at once, perfectly round and cheap (two triangles each, one draw call for all of them). n beads; place them with set(i, x, y, z, s = 1), recolor one with color(i, c),
// and call done() when you have changed any. hide(i) shrinks one away. shine(0 to 1) makes them all glow like little bulbs. They follow the group you put them in.
export function beads(n, { color = COL.gold, r = 0.42 } = {}) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const P = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), C = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), k = new THREE.Color(color); P.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', P); g.setAttribute('aC', C); for (let i = 0; i < n; i++) k.toArray(C.array, i * 3);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ fog: true, alphaToCoverage: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), rad: { value: r }, shine: { value: 0 } },
    vertexShader: `attribute vec4 aP; attribute vec3 aC; uniform float rad; varying vec2 q; varying vec3 vC, X, Y, D, S; varying float vFogDepth;
      void main(){ vec4 c = modelViewMatrix * vec4(aP.xyz, 1.); float R = rad * aP.w * length(modelMatrix[0].xyz), d = length(c.xyz); D = -c.xyz / d; X = normalize(cross(vec3(0., 1., 0.), D)); Y = cross(D, X); q = position.xy * 1.06; vC = aC;
        S = normalize((viewMatrix * vec4(.35, .85, .45, 0.)).xyz); vec3 p = c.xyz + (X * q.x + Y * q.y) * R * d / sqrt(max(d * d - R * R, .01)); vFogDepth = -p.z; gl_Position = projectionMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float shine, fogDensity; uniform vec3 fogColor; varying vec2 q; varying vec3 vC, X, Y, D, S; varying float vFogDepth;
      void main(){ float h = length(q), w = fwidth(h), a = 1. - smoothstep(1. - w, 1. + .3 * w, h); if (a < .02) discard; float z = sqrt(max(0., 1. - h * h)); vec3 n = X * q.x + Y * q.y + D * z;
        float l = max(0., dot(n, S)), s = pow(max(0., dot(reflect(-S, n), D)), 36.); vec3 c = vC * (.42 + .68 * l) + s * .5 * vec3(1., .93, .8) + vC * .22 * pow(1. - z, 2.); c = mix(c, vC * (.75 + .7 * z) + .25 * z, shine);
        c = mix(fogColor, c, max(shine, exp(-fogDensity * fogDensity * vFogDepth * vFogDepth))); gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false;
  m.set = (i, x, y, z, s = 1) => { const a = P.array, j = i * 4; a[j] = x; a[j + 1] = y; a[j + 2] = z; a[j + 3] = s; return m; }; m.hide = i => m.set(i, 0, -99, 0, 0); m.color = (i, c) => { k.set(c).toArray(C.array, i * 3); C.needsUpdate = true; return m; }; m.shine = v => { m.material.uniforms.shine.value = v; return m; };
  m.done = () => { P.needsUpdate = true; return m; }; for (let i = 0; i < n; i++) m.hide(i); return m.done();
}
// A flat ribbon along x from 0 to len, lying at y = 0.04. cuts(b) draws b equal parts, share(a) colors the first a of them.
export function ribbon(len = 24, { w = 1.6, color = 0xd96a7b, on = 0xffc857 } = {}) {
  const g = new THREE.Group(), base = new THREE.Mesh(merge([bake(at(new THREE.BoxGeometry(len, 0.08, w), len / 2, 0.04, 0), color)]), solid()), top = new THREE.Mesh(new THREE.BoxGeometry(1, 0.03, w * 0.96).translate(0.5, 0.1, 0), new THREE.MeshBasicMaterial({ color: on, transparent: true, opacity: 0.85 })), lines = new THREE.Group(); top.visible = false; g.add(base, top, lines); let parts = 1; g.len = len;
  g.cuts = b => { parts = b; lines.clear(); const geo = new THREE.BoxGeometry(0.07, 0.16, w * 1.12), mat = new THREE.MeshBasicMaterial({ color: 0x2a1720 }); for (let i = 0; i <= b; i++) { const l = new THREE.Mesh(geo, mat); l.position.set(len * i / b, 0.08, 0); lines.add(l); } return g; };
  g.share = a => { top.visible = a > 0; top.scale.x = Math.max(len * a / parts, 1e-4); return g; };
  return g.cuts(1);
}
// A paper price tag on a string, for numbers and labels on things. tokens as in sign().
export function tag(tokens, { size = 0.5, billboard = false, color = '#3a2a22', maxW = 6 } = {}) { return sign(tokens, { size, billboard, maxW, bg: 'rgba(240,226,196,0.96)', color, edge: '#c9a14a', pad: 0.6 }); }
// A round shaft of moonlight or lamplight standing on the floor, to say "here".
export function here(color = COL.gold, h = 7, r = 0.9) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20, 1, true).translate(0, h / 2, 0), glowMat(color, 0.16, { side: THREE.DoubleSide })); return m; }

/* ---------- added by the builder of chapters 1 and 2 ---------- */
// One bay of the shop: a shelf with its back wall, the shelf above, and warm lamps. x0 to x1 along the wall, z from -d/2 (the wall) to d/2 (the open edge). lamps: [[x, z], ...].
export function bay(L, { x0 = -30, x1 = 30, d = 26, h = 22, wall = 0x80586a, color = WOOD.oak, lamps = [[0, 2]], lampY = 11.5, pool = 11, seed = 3 } = {}) { // each lamp also throws a glow on the wall behind it
  const g = L.add(new THREE.Group()), w = x1 - x0, cx = (x0 + x1) / 2, s = shelf(w, d, { color, seed }), b = backWall(w, h, { color: wall, seed: seed + 6 }), up = new THREE.Mesh(merge([bake(new THREE.BoxGeometry(w + 4.4, 1.2, d + 1), WOOD.dark, { lo: 0.6 })]), solid());
  s.position.x = cx; b.position.set(cx, 0, -d / 2); up.position.set(cx, h + 0.6, 0); g.add(s, b, up); for (const [x, z] of lamps) { const q = lamp({ y: lampY, pool }); q.position.set(x, 0, z); const o = glow(0xffa860, 1, 1), W = new THREE.Mesh(new THREE.PlaneGeometry(26, 21), new THREE.MeshBasicMaterial({ map: o.material.map, color: 0xffa860, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); W.position.set(x, 8.6, -d / 2 + 0.06); g.add(q, W); } return g;
}
// The rest of the shop, across the aisle from an open shelf: a tall window with a moon and falling snow, dark shelves full of toys, and the floor far below. It stands toward +z.
export function shopView(L, { x = 0, z = 62, seed = 5 } = {}) {
  const g = L.add(new THREE.Group()), r = rng(seed), parts = [], c = new THREE.Color(), dim = (geo, col, k = 0.42) => parts.push(bake(geo, c.set(col).multiplyScalar(k).lerp(new THREE.Color(0x2a2a5c), 0.35).getHex(), { lo: 0.5 })); g.position.set(x, 0, z); g.rotation.y = Math.PI;
  const W = 24, H = 34, cv = document.createElement('canvas'); cv.width = 480; cv.height = 680; const q = cv.getContext('2d'), sky = q.createLinearGradient(0, 0, 0, 680); sky.addColorStop(0, '#16245c'); sky.addColorStop(0.6, '#4a62ab'); sky.addColorStop(1, '#9fb3dd'); q.fillStyle = sky; q.fillRect(0, 0, 480, 680);
  const halo = q.createRadialGradient(330, 150, 20, 330, 150, 170); halo.addColorStop(0, 'rgba(255,248,225,.75)'); halo.addColorStop(1, 'rgba(255,248,225,0)'); q.fillStyle = halo; q.fillRect(0, 0, 480, 680); q.fillStyle = '#fff6dc'; q.beginPath(); q.arc(330, 150, 44, 0, 7); q.fill(); q.fillStyle = '#fff'; for (let i = 0; i < 60; i++) q.fillRect(480 * r(), 380 * r(), 2, 2);
  for (const [a, b, h, k] of [[-20, 150, 190, '#2b3566'], [120, 130, 150, '#26305e'], [230, 160, 215, '#2f3a6d'], [370, 140, 165, '#28325f']]) { const t = 680 - h; q.fillStyle = k; q.fillRect(a, t, b, h); q.beginPath(); q.moveTo(a - 12, t); q.lineTo(a + b / 2, t - 70); q.lineTo(a + b + 12, t); q.fill(); q.strokeStyle = '#eef3ff'; q.lineWidth = 11; q.lineCap = 'round'; q.beginPath(); q.moveTo(a - 12, t); q.lineTo(a + b / 2, t - 70); q.lineTo(a + b + 12, t); q.stroke(); q.fillStyle = '#ffce7a'; for (let i = 0; i < 2; i++) if (r() < 0.8) q.fillRect(a + 24 + i * 62, t + 34, 26, 34); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const pane = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, fog: false })); pane.position.y = 10; g.add(pane); const gl = glow(0x9db8ff, 62, 0.28); gl.position.set(0, 12, 1); g.add(gl);
  for (const [w, h, X, Y] of [[W + 3, 1.6, 0, 10 + H / 2], [W + 5, 1.8, 0, 10 - H / 2], [1.6, H, -W / 2, 10], [1.6, H, W / 2, 10], [0.7, H, 0, 10], [W, 0.7, 0, 16], [W, 0.7, 0, 5]]) dim(at(new THREE.BoxGeometry(w, h, 1.4), X, Y, 0.6), 0xe8dcc8, 0.4);
  dim(at(new THREE.BoxGeometry(170, 90, 1), 0, 10, -1.5), 0x4a3a5a, 0.42); const shelves = [-1, 1].flatMap(s => [-14, -1, 12, 25].map(y => [s, y])); // the far shelves, and what is on them
  for (const [s, y] of shelves) { dim(at(new THREE.BoxGeometry(44, 0.9, 8), s * 39, y, 3), WOOD.oak); for (let X = 19; X < 59;) { const k = r(), h = 2 + 6 * r(), w = 2.4 + 3 * r(), col = [WOOD.red, WOOD.blue, WOOD.green, WOOD.yellow, WOOD.cream, 0xd98aa0][Math.floor(r() * 6)], p = s * (X + w / 2), t = y + 0.45;
    if (k < 0.4) dim(at(new THREE.BoxGeometry(w, h, 3.5), p, t + h / 2, 3), col); else if (k < 0.6) dim(at(new THREE.SphereGeometry(w / 2, 12, 9), p, t + w / 2, 3), col); else if (k < 0.75) { dim(at(new THREE.CylinderGeometry(w / 2, w / 2, 1.5, 14), p, t + 0.75, 3), col); dim(at(new THREE.ConeGeometry(w / 2.4, h * 0.8, 14), p, t + 1.5 + h * 0.4, 3), col); } else for (const [dx, dy, R] of [[0, 0.9, 1.35], [0, 2.75, 0.95], [-0.75, 3.5, 0.4], [0.75, 3.5, 0.4], [-1.2, 1.2, 0.5], [1.2, 1.2, 0.5]]) dim(at(new THREE.SphereGeometry(R, 10, 8), p + dx, t + dy, 3), 0xa87950); X += w + 0.7 + 1.5 * r(); } }
  dim(at(new THREE.BoxGeometry(200, 1, 90), 0, -38, 40), 0x6a4a4a, 0.4); g.add(new THREE.Mesh(merge(parts), solid({ fog: false }))); for (const [a, b] of [[-32, 27.5], [44, 14.5], [-48, 1.5], [28, 1.5]]) { const l = glow(0xffb866, 9, 0.5); l.position.set(a, b + 2, 7); g.add(l); }
  const N = 90, sn = dots(N, { color: 0xffffff, size: 0.55, opacity: 0.8 }), f = Array.from({ length: N }, () => [(r() - 0.5) * W * 0.95, r() * H, r() * 6, 1 + 1.4 * r()]); sn.position.z = 0.35; g.add(sn); L.every((dt, t) => { f.forEach(([a, b, k, v], i) => { sn.p[3 * i] = clamp(a + 0.6 * Math.sin(t * 0.6 + k), -W / 2, W / 2); sn.p[3 * i + 1] = 10 + H / 2 - ((b + t * v) % H); }); sn.touch(); });
  return g;
}
// A wooden block that shows one digit (or '') and can change it: set(d) at once, flip(L, d) with a turn. Its front faces +z, its bottom is at y = 0.
export function digitBlock({ size = 1.4, color = WOOD.red, ink = '#3a2a22' } = {}) {
  const g = new THREE.Group(), b = new THREE.Group(), box = block('', { size, color }); box.position.y = -size / 2; b.position.y = size / 2; b.add(box); g.add(b); g.d = '';
  g.set = d => { d = String(d); if (d === g.d) return g; g.d = d; if (g.face) { b.remove(g.face); g.face.geometry.dispose(); g.face.material.map.dispose(); g.face.material.dispose(); g.face = null; } if (d !== '') { g.face = sign([`*${d}*`], { size: size * (d.length > 1 ? 0.44 : 0.66), bg: null, color: ink, pad: 0.08 }); g.face.position.z = size * 0.53; b.add(g.face); } return g; };
  g.flip = (L, d) => { d = String(d); if (d === g.d) return Promise.resolve(); let half = false; return L.e.tween(0.35, x => { if (x >= 0.5 && !half) { half = true; g.set(d); } b.rotation.x = (x < 0.5 ? x : x - 1) * Math.PI; }).then(() => { b.rotation.x = 0; }); }; return g;
}
// Like bake(), but keeps the round shading of spheres and cylinders, for things that should look smooth.
export function soft(geo, color, { lo = 0.5 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.normal, c = new THREE.Color(color), out = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const d = Math.max(0, 0.35 * n.getX(i) + 0.8 * n.getY(i) + 0.45 * n.getZ(i)), k = lo + (1.08 - lo) * d; out.set([c.r * k, c.g * k, c.b * k + 0.02 * (1 - d)], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3)); g.deleteAttribute('uv'); return g;
}
// Toys. kind: 'mouse', 'robot' (two fingers on each hand, four in all), 'bear' (sitting), 'duck'. They face +z, stand on y = 0 and are about as tall as you, times size. toy() is the still geometry of one, ready for a Mesh with solid().
export function toy(kind, color) {
  const p = [], S = (r, x, y, z, c, sx = 1, sy = 1, sz = 1) => p.push(soft(new THREE.SphereGeometry(r, 20, 14).scale(sx, sy, sz).translate(x, y, z), c)), B = (w, h, d, x, y, z, c) => p.push(bake(at(new THREE.BoxGeometry(w, h, d), x, y, z), c, { lo: 0.5 })), Y = (a, b, h, x, y, z, c, rx = 0, rz = 0) => p.push(soft(new THREE.CylinderGeometry(a, b, h, 16).rotateX(rx).rotateZ(rz).translate(x, y, z), c)), ink = 0x2a2027, eye = (x, y, z, r = 0.1) => { S(r, x, y, z, ink); S(r * 0.35, x + r * 0.3, y + r * 0.45, z + r * 0.75, 0xffffff); };
  if (kind === 'mouse') { const c = color ?? 0xb9b4c6; S(0.8, 0, 0.88, -0.1, c, 0.95, 0.9, 1.3); S(0.52, 0, 1.12, 0.95, c, 1, 0.95, 1.15); for (const s of [-1, 1]) { S(0.4, s * 0.45, 1.68, 0.68, c, 1, 1, 0.3); S(0.27, s * 0.45, 1.68, 0.78, 0xf0a9b0, 1, 1, 0.3); eye(s * 0.24, 1.26, 1.42); Y(0.3, 0.3, 0.2, s * 0.68, 0.3, 0.45, WOOD.red, 0, 1.571); Y(0.3, 0.3, 0.2, s * 0.68, 0.3, -0.65, WOOD.red, 0, 1.571); } S(0.1, 0, 1.08, 1.58, 0xe0787f); for (let i = 0; i < 9; i++) S(0.1 - 0.006 * i, 0.35 * Math.sin(i * 0.55), 0.6 + 0.02 * i * i, -1.15 - 0.17 * i, 0xf0a9b0); }
  if (kind === 'robot') { const c = color ?? 0x5aa6a8, m = 0xd8d2c0; B(1.4, 1.35, 0.95, 0, 1.45, 0, c); B(0.9, 0.55, 0.06, 0, 1.55, 0.5, m); B(1.15, 0.85, 0.85, 0, 2.75, 0, c); Y(0.2, 0.2, 0.3, 0, 2.2, 0, m); Y(0.04, 0.04, 0.4, 0, 3.35, 0, m); S(0.13, 0, 3.6, 0, WOOD.red); for (const s of [-1, 1]) { S(0.19, s * 0.28, 2.85, 0.42, 0xffe08a); S(0.08, s * 0.28, 2.85, 0.58, ink); B(0.42, 0.75, 0.5, s * 0.38, 0.45, 0, m); B(0.5, 0.2, 0.8, s * 0.38, 0.1, 0.1, c); Y(0.13, 0.13, 0.95, s * 0.92, 1.55, 0.1, m); S(0.22, s * 0.92, 1.05, 0.12, c); for (const q of [-1, 1]) B(0.11, 0.42, 0.16, s * 0.92 + q * 0.14, 0.76, 0.16, WOOD.red); S(0.24, s * 0.85, 1.98, 0.05, c); } B(0.55, 0.07, 0.04, 0, 2.52, 0.44, ink); }
  if (kind === 'bear') { const c = color ?? 0xb07a4a, l = 0xe2bd8d; S(0.85, 0, 0.85, 0, c, 1, 1.05, 0.9); S(0.56, 0, 0.82, 0.38, l, 1, 1.1, 0.8); S(0.64, 0, 2.1, 0.05, c); S(0.3, 0, 1.98, 0.6, l, 1.1, 0.85, 0.8); S(0.1, 0, 2.1, 0.85, ink); for (const s of [-1, 1]) { S(0.25, s * 0.5, 2.62, 0, c, 1, 1, 0.6); S(0.15, s * 0.5, 2.62, 0.11, l, 1, 1, 0.6); eye(s * 0.24, 2.26, 0.6, 0.085); S(0.3, s * 0.82, 1.05, 0.3, c, 0.85, 1.5, 0.9); S(0.36, s * 0.62, 0.34, 0.85, c, 0.9, 0.9, 1.25); S(0.22, s * 0.62, 0.36, 1.2, l, 1, 1, 0.5); } S(0.17, -0.2, 1.52, 0.62, WOOD.red, 1.4, 0.8, 0.5); S(0.17, 0.2, 1.52, 0.62, WOOD.red, 1.4, 0.8, 0.5); }
  if (kind === 'duck') { const c = color ?? 0xf2c84b; S(0.85, 0, 0.95, -0.1, c, 0.95, 0.8, 1.25); S(0.52, 0, 1.95, 0.55, c); S(0.3, 0, 1.45, 0.45, c, 1.1, 1.4, 1); S(0.26, 0, 1.85, 1.12, 0xe8813a, 1.1, 0.42, 1.2); S(0.4, 0, 1.2, -1.15, c, 0.7, 0.5, 1); for (const s of [-1, 1]) { S(0.45, s * 0.75, 1.02, -0.15, 0xe0ad33, 0.35, 0.75, 1.3); eye(s * 0.24, 2.08, 0.98); Y(0.3, 0.3, 0.2, s * 0.6, 0.3, 0.5, WOOD.red, 0, 1.571); Y(0.3, 0.3, 0.2, s * 0.6, 0.3, -0.6, WOOD.red, 0, 1.571); } }
  return merge(p);
}
// A wind-up toy that can move: a Group with a turning key. const m = windup(L, 'mouse'); m.position.set(...); m.face(v) looks at a point, await m.go(v, seconds) rolls there, m.wind(2) spins its key,
// m.hits(x, z, this.p.pos) in your ok() keeps the player from walking into it. m.talk('text') shows a paper speech tag over its head and m.talk('') takes it away.
export function windup(L, kind, { color, size = 1 } = {}) {
  const g = L.add(new THREE.Group()), body = new THREE.Mesh(toy(kind, color), solid()), K = { mouse: [0, 1.55, -0.35, 0], robot: [0, 1.6, -0.45, 1], bear: [0, 1.1, -0.75, 1], duck: [0, 1.6, -0.45, 0] }[kind], up = { mouse: 2.7, robot: 4.2, bear: 3.3, duck: 3 }[kind], key = new THREE.Group(), sh = new THREE.Group(); g.scale.setScalar(size); g.add(body, sh); sh.position.set(K[0], K[1], K[2]); if (K[3]) sh.rotation.x = -Math.PI / 2;
  key.add(new THREE.Mesh(merge([bake(at(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), 0, 0.25, 0), WOOD.brass, { lo: 0.6 }), ...[-1, 1].map(s => soft(at(new THREE.TorusGeometry(0.2, 0.07, 8, 16), s * 0.22, 0.62, 0), WOOD.brass, { lo: 0.6 }))]), solid())); sh.add(key); g.key = key; g.body = body; let spin = 0, hop = 0, note = null;
  L.every((dt, t) => { spin = Math.max(0, spin - dt); key.rotation.y += dt * (spin > 0 ? 9 : 0.25); const a = hop ? Math.abs(Math.sin(t * 13)) * 0.13 : 0; body.position.y = a; sh.position.y = K[1] + a; body.rotation.z = hop ? 0.05 * Math.sin(t * 13) : 0; });
  g.wind = (s = 2) => { spin = Math.max(spin, s); for (let i = 0; i < 6; i++) L.s.note(82 + (i % 2) * 3, { t: i * 0.09, len: 0.08, vol: 0.05 }); }; g.face = v => { g.rotation.y = Math.atan2(v.x - g.position.x, v.z - g.position.z); return g; };
  g.go = (v, secs) => { const a = g.position.clone(), d = v.distanceTo(a); if (d < 0.05) return Promise.resolve(); secs ??= d / 7; g.face(v); spin = Math.max(spin, secs + 0.3); hop++; return L.e.tween(secs, x => g.position.lerpVectors(a, v, x)).then(() => { hop--; }); };
  g.hits = (x, z, from) => { const q = g.position, d = Math.hypot(x - q.x, z - q.z); return d < 1.55 * size && d < Math.hypot(from.x - q.x, from.z - q.z); };
  g.talk = (t, s = 0.36) => { if (note) { g.remove(note); note.material.map.dispose(); note.material.dispose(); note = null; } if (t) { note = tag(t, { size: s / size, billboard: true, maxW: 4.6 / size }); note.position.y = up + note.userData.size[1] / 2; g.add(note); } return g; }; return g;
}
// A soft shadow to put under something, so it sits on the shelf instead of floating.
let shade = null;
export function shadow(w = 2, d = w, a = 0.5) { if (!shade) { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), k = q.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, 'rgba(12,6,14,1)'); k.addColorStop(0.5, 'rgba(12,6,14,.6)'); k.addColorStop(1, 'rgba(12,6,14,0)'); q.fillStyle = k; q.fillRect(0, 0, 64, 64); shade = new THREE.CanvasTexture(c); shade.userData = { keep: true }; } const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shade, transparent: true, opacity: a, depthWrite: false })); m.position.y = 0.02; return m; }
// Three ways to choose something: a wooden block with a price tag over it. Same use as stone() in common.js; returns { it, g, sign, remove() }.
export function choice(L, pos, tokens, act, { label = 'Choose this', color = WOOD.blue, r = 3.8, size = 0.36, maxW = 5.2, lift = 0, once = true } = {}) {
  const g = L.add(new THREE.Group()); g.position.copy(pos); const b = block('', { size: 1.1, color }); b.rotation.y = 0.35; const s = tag(tokens, { size, billboard: true, maxW }); s.position.y = 1.55 + lift + s.userData.size[1] / 2; g.add(shadow(2.4), b, s);
  const o = { g, sign: s, remove() { L.drop(o.it); g.removeFromParent(); } }; o.it = L.item({ pos: pos.clone().add(new THREE.Vector3(0, 1.1, 0)), r, label, once, act: () => act(o) }); return o;
}
// A brass desk bell: "I'm done, check it." Press E to ring. label may be a function. .it is the item, .hits(x, z) says whether a spot is inside it.
export function bell(L, pos, label, act, when = () => true) {
  const g = L.add(new THREE.Group()); g.position.copy(pos); const dome = new THREE.Mesh(merge([bake(at(new THREE.SphereGeometry(0.62, 22, 10, 0, 6.2832, 0, 1.571), 0, 1.02, 0), WOOD.brass, { lo: 0.55 }), bake(at(new THREE.SphereGeometry(0.1, 10, 8), 0, 1.72, 0), 0xf3dc9c, { lo: 0.7 })]), solid()); g.add(shadow(2.8), new THREE.Mesh(merge([bake(at(new THREE.CylinderGeometry(0.62, 0.72, 0.85, 18), 0, 0.42, 0), WOOD.red, { lo: 0.5 }), bake(at(new THREE.CylinderGeometry(0.76, 0.76, 0.14, 22), 0, 0.93, 0), WOOD.dark, { lo: 0.6 })]), solid()), dome); const gl = glow(COL.gold, 3, 0.3); gl.position.y = 1.3; g.add(gl); L.every((dt, t) => { gl.material.opacity = when() ? 0.28 + 0.12 * Math.sin(t * 3) : 0.05; });
  g.ring = () => { L.s.arp([84, 91], 0.02, { len: 1.2, vol: 0.12 }); L.e.tween(0.4, x => { dome.scale.y = 1 - 0.12 * Math.sin(x * 3.14); }); }; g.it = L.item({ pos: pos.clone().add(new THREE.Vector3(0, 1.2, 0)), r: 4, label, when, once: true, act: () => { g.ring(); act(); } }); g.hits = (x, z) => Math.hypot(x - pos.x, z - pos.z) < 1; return g;
}
// Turn the player's head toward a point (0.8 s), so that they see what their choice built.
export function turnTo(L, v, secs = 0.8) { const p = L.p, d = v.clone().sub(L.e.camera.position), y0 = p.yaw, a = Math.atan2(-d.x, -d.z), dy = Math.atan2(Math.sin(a - y0), Math.cos(a - y0)), t0 = p.pitch, t1 = Math.atan2(d.y, Math.hypot(d.x, d.z)); return L.e.tween(secs, x => { p.yaw = y0 + dy * x; p.pitch = t0 + (t1 - t0) * x; }); }
// Wait until the player presses E at a place: await tap(L, { pos, r, label }). With always: true it works from anywhere.
export function tap(L, it) { return new Promise(done => { const o = L.item({ pos: new THREE.Vector3(), once: true, ...it, act: () => { L.drop(o); done(o); } }); L.lastTap = o; }); }
// The three arches that end a chapter, in warm wood. Same arguments as wordGate. Add shadow-free light so they stand out against a dark wall.
export function toyGate(L, opt) { const G = wordGate(L, opt); for (const a of G.arches) a.g.children.forEach(m => { if (m.material?.vertexColors) m.material.color.setRGB(2.6, 1.25, 0.32); }); return G; }
// Say some lines and wait until a person has had time to read them all; E says "go on" sooner: await speak(L, 'one', 'two'). Use it before anything that says something new by itself.
export async function speak(L, ...lines) {
  L.tell(...lines); const T = 0.6 + lines.reduce((s, x) => s + Math.max(3.4, [].concat(x).join(' ').split(/\s+/).length * 0.36), 0), t0 = L.e.time; let go; const skip = new Promise(r => { go = r; }), it = L.item({ pos: new THREE.Vector3(), always: true, once: true, when: () => L.e.time - t0 > 1.6, label: 'Go on', act: () => go() }); await Promise.race([L.e.wait(T), skip]); L.drop(it);
}
// True on a phone or tablet, where there is no W key: use it to word the first goal.
export const touch = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
