// Fly through the concept graph in first person. The engine is the one from the 307 game; the ideas are the map's own data.
import { Engine, THREE, bake, solid, glow, sign, tube, rng, clamp, smooth } from './engine.js';
import { Sound } from './audio.js';
import { build, KIND } from '../core.js';
import { isTouch } from './touch.js';

const $ = id => document.getElementById(id), BASE = document.body.dataset.base || '', V3 = THREE.Vector3, SEEN = 'fly-seen-1', PREF = 'fly-pref-1';
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } };
const pref = Object.assign({ sound: true, gentle: false }, get(PREF, {}));
const hands = () => document.body.classList.toggle('touch', isTouch()); hands(); addEventListener('handchange', () => { hands(); if (here && !inVR()) info(here); intro(); });
const HUE = { lab: 0xc9c2b8, calculus: 0xff8646, algebra: 0x5aa9ff, shape: 0x1fd1ab, big: 0xfff0dc };

const data = await (await fetch(new URL('../graph.json?v=' + document.body.dataset.v, import.meta.url))).json();
const { nodes, byId, courses, isBig, strandOf, edges, other, degree, reach, connect } = build(data);
const plainEdges = edges.filter(e => e.t !== 'b'), ideas = nodes.filter(n => !isBig(n)), seen = new Set(get(SEEN, []).filter(id => byId.has(id)));
const dayOf = n => courses.get(n.c).days[n.d], where = n => isBig(n) ? 'Big idea' : `${n.c}, ${dayOf(n).label}`, plain = c => c.title.replace(/ \(.*\)/, '').replace(/^MATH \d+: /, '');
for (const n of nodes) { n.pos = new V3(...n.p); n.size = isBig(n) ? 11 : (n.k === 'example' ? 3.2 : 3.6) * (0.75 + 0.17 * Math.sqrt(degree(n))); n.color = new THREE.Color(HUE[strandOf(n)]); }

// In a headset's browser the same world can be entered in VR (vr.js). Everywhere else none of that is loaded.
const goggles = await Promise.resolve(navigator.xr?.isSessionSupported?.('immersive-vr')).catch(() => false), kit = goggles ? await import('./vr.js') : null;
let vr = null, engine; const inVR = () => !!engine?.live, S = 4; // in VR four units are a meter, so ideas stand close enough to have depth
try { engine = kit ? new kit.HeadsetEngine($('view'), { size: S, sharp: 1 }) : new Engine($('view')); } catch (e) { console.warn(e); $('nogl').hidden = false; $('title').hidden = true; throw e; }
const sound = new Sound(); sound.on = pref.sound; engine.gentle = pref.gentle;
const group = new THREE.Group();

/* ---------- the world ---------- */
const GEO = { definition: new THREE.BoxGeometry(1.65, 1.65, 1.65), theorem: new THREE.OctahedronGeometry(1.3), example: new THREE.IcosahedronGeometry(1.05, 1), insight: new THREE.TetrahedronGeometry(1.55), big: new THREE.IcosahedronGeometry(1, 3) };
const kinds = {}, spot = new THREE.Object3D(), tint = new THREE.Color(), DARK = new THREE.Color(0x1a1630);
for (const k in GEO) {
  const mine = nodes.filter(n => n.k === k), m = new THREE.InstancedMesh(bake(GEO[k], 0xffffff, { lo: 0.42, tint: 0x8a70ff, amt: 0.3 }), solid(), Math.max(1, mine.length)); m.frustumCulled = false;
  mine.forEach((n, j) => { n.slot = j; spot.position.copy(n.pos); spot.rotation.set(0.3 * (n.i % 3), (n.i * 2.4) % 6.28, 0); spot.scale.setScalar(n.size); spot.updateMatrix(); m.setMatrixAt(j, spot.matrix); m.setColorAt(j, n.color); }); m.count = mine.length; kinds[k] = m; group.add(m);
}
// A soft light around every idea, bigger for the well-connected ones.
const haloMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 800 }, far: { value: 620 }, s: { value: 1 }, cap: { value: 260 } }, // s: world units per unit of view, 1 except in VR
  vertexShader: 'attribute vec3 tone; attribute float size; uniform float h, far, s, cap; varying vec3 c; varying float f; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); float d = -m.z * s; c = tone; f = exp(-pow(d / far, 2.)) * smoothstep(8., 40., d); gl_PointSize = clamp(size * h / max(d, 1.), 2., cap); gl_Position = projectionMatrix * m; }',
  fragmentShader: 'varying vec3 c; varying float f; void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = pow(max(0., 1. - r), 2.6); gl_FragColor = vec4(c, a * f * .75);\n#include <colorspace_fragment>\n}' });
const haloGeo = new THREE.BufferGeometry(), tone = new Float32Array(nodes.length * 3); haloGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nodes.flatMap(n => n.p)), 3)); haloGeo.setAttribute('tone', new THREE.BufferAttribute(tone, 3)); haloGeo.setAttribute('size', new THREE.BufferAttribute(new Float32Array(nodes.map(n => n.size * (isBig(n) ? 9 : 6.5))), 1));
const halos = new THREE.Points(haloGeo, haloMat); halos.frustumCulled = false; group.add(halos);
// Every connection is a thin line with a spark of light climbing from an idea to what rests on it.
const webMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, dim: { value: 1 }, s: haloMat.uniforms.s },
  vertexShader: 'attribute vec3 tone; attribute vec2 along; uniform float s; varying vec3 c; varying vec2 u; varying float f; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); c = tone; u = along; f = exp(-pow(length(m.xyz) * s / 300., 2.)); gl_Position = projectionMatrix * m; }',
  fragmentShader: 'uniform float t, dim; varying vec3 c; varying vec2 u; varying float f; void main(){ float s = fract(u.x - t * .09 - u.y); float p = exp(-pow((s - .5) * 26., 2.)); gl_FragColor = vec4(c * (1. + 1.6 * p), (.17 + .75 * p) * f * dim);\n#include <colorspace_fragment>\n}' });
{ const n = plainEdges.length, P = new Float32Array(n * 6), C = new Float32Array(n * 6), A = new Float32Array(n * 4), r = rng(5); plainEdges.forEach((e, k) => { e.a.pos.toArray(P, k * 6); e.b.pos.toArray(P, k * 6 + 3); e.a.color.toArray(C, k * 6); e.b.color.toArray(C, k * 6 + 3); const o = r(); A.set([0, o, 1, o], k * 4); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('tone', new THREE.BufferAttribute(C, 3)); g.setAttribute('along', new THREE.BufferAttribute(A, 2)); const l = new THREE.LineSegments(g, webMat); l.frustumCulled = false; group.add(l); }
// Lit connections are glowing tubes you can ride.
const MAX = 1400, pipeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, s: haloMat.uniforms.s },
  vertexShader: 'uniform float s; varying vec3 c; varying float u; varying float e; varying float d; void main(){ c = instanceColor; u = uv.y; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vec3 n = normalize(mat3(instanceMatrix) * vec3(position.x, 0., position.z)); vec4 m = viewMatrix * w; d = length(m.xyz) * s; e = abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * m; }',
  fragmentShader: 'uniform float t; varying vec3 c; varying float u; varying float e; varying float d; void main(){ float s = fract(u - t * .32); float p = exp(-pow((s - .5) * 9., 2.)); float a = (.3 + .7 * p) * (.35 + .65 * e) * exp(-pow(d / 1500., 2.)) * smoothstep(2., 14., d); gl_FragColor = vec4(c * (.8 + p), a);\n#include <colorspace_fragment>\n}' });
const pipes = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), pipeMat, MAX); pipes.setColorAt(0, DARK); pipes.count = 0; pipes.frustumCulled = false; group.add(pipes);
// A small lamp stays above every idea you have visited.
const lamps = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1.1).scale(0.7, 1.2, 0.7), new THREE.MeshBasicMaterial({ color: 0xffcf70, fog: false }), nodes.length); lamps.frustumCulled = false; group.add(lamps);
function drawLamps() { let i = 0; for (const id of seen) { const n = byId.get(id); spot.position.copy(n.pos).y += n.size * 1.5 + 3; spot.rotation.set(0, 0, 0); spot.scale.setScalar(1); spot.updateMatrix(); lamps.setMatrixAt(i++, spot.matrix); } lamps.count = i; lamps.instanceMatrix.needsUpdate = true; }
// Course names hang over their neighborhoods, and dust gives a sense of speed.
const signs = data.courses.filter(c => c.id !== 'big').map(c => { const mine = nodes.filter(n => n.c === c.id); if (!mine.length) return null; const at = mine.reduce((s, n) => s.add(n.pos), new V3()).divideScalar(mine.length), s = sign([`*${plain(c)}*`], { size: 15, billboard: true, bg: null, maxW: 400, color: '#' + new THREE.Color(HUE[c.strand]).lerp(new THREE.Color(0xffffff), 0.45).getHexString() }); s.position.copy(at).y = Math.max(...mine.map(n => n.pos.y)) + 24; s.userData.c = c.id; group.add(s); return Object.assign(c, { at, mine, sign: s }); }).filter(Boolean);
const speck = document.createElement('canvas'); speck.width = speck.height = 32; { const c = speck.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0.3, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }
const DUST = 700, BOX = 260, dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: new THREE.CanvasTexture(speck), color: 0xd8ccff, size: 0.62, transparent: true, opacity: 0.55, depthWrite: false, fog: false })); { const r = rng(2), p = new Float32Array(DUST * 3); for (let i = 0; i < p.length; i++) p[i] = r() * BOX; dust.geometry.setAttribute('position', new THREE.BufferAttribute(p, 3)); dust.frustumCulled = false; group.add(dust); }
const flag = glow(0xffcf70, 46, 0.9), pole = tube(new V3(), new V3(0, 1, 0), 0xffcf70, 0.5, 0.7); flag.visible = pole.visible = false; group.add(flag, pole);

/* ---------- names, made as you come near them ---------- */
const labels = new Map(), eyeAt = () => inVR() ? engine.head : engine.camera.position, eyeDir = () => inVR() ? engine.dir.clone() : new V3(0, 0, -1).applyQuaternion(engine.camera.quaternion);
function nameOf(n) { let s = labels.get(n); if (!s) { s = sign([`*${n.n}*`], { size: isBig(n) ? 6 : 3.1, billboard: true, bg: null, maxW: isBig(n) ? 110 : 62, px: 64 }); s.position.copy(n.pos).y -= n.size * 1.25 + s.userData.size[1] / 2 + 0.6; s.center.set(0.5, 0.5); labels.set(n, s); group.add(s); } s.userData.used = engine.time; return s; }
let labelWait = 0;
function drawNames(dt) {
  labelWait -= dt; if (labelWait > 0) return; labelWait = 0.12; const c = eyeAt(), f = eyeDir(), P = engine.camera.projectionMatrix.elements, wide = inVR() ? innerHeight * P[5] / P[0] : innerWidth, want = [], v = new V3();
  for (const n of nodes) { const on = !lit || lit.has(n) || n === aim; if (!on) continue; const d = v.copy(n.pos).sub(c).length(), far = n === aim || n === here ? 2000 : lit ? 520 : isBig(n) ? 420 : 175; if (d > far || v.dot(f) < d * 0.25) continue; want.push([d / (isBig(n) ? 2.5 : 1) - (n === aim || n === here ? 1e4 : 0), n, d, far]); }
  want.sort((a, b) => a[0] - b[0]); const show = new Set(), boxes = [], tall = innerHeight / (2 * Math.tan(engine.camera.fov * Math.PI / 360)); let fresh = 0;
  for (const [, n, d, far] of want.slice(0, 110)) { if (show.size > 44) break; if (!labels.has(n) && fresh++ > (inVR() ? 1 : 7)) continue; const s = nameOf(n), k = n === here ? 0.55 : lit || n === aim ? clamp(d / 150, 1, 3.2) : 1;
    v.copy(s.position).project(engine.camera); const w = s.userData.size[0] * k * tall / d / 2, h = s.userData.size[1] * k * tall / d / 2, x = v.x * wide / 2, y = v.y * innerHeight / 2; if (n !== aim && n !== here && boxes.some(b => Math.abs(b[0] - x) < b[2] + w && Math.abs(b[1] - y) < b[3] + h)) continue; boxes.push([x, y, w, h]); s.visible = true; s.scale.set(s.userData.size[0] * k, s.userData.size[1] * k, 1); s.material.opacity = clamp((far - d) / (far * 0.35), 0, 1) * clamp((d - 6) / 12, 0, 1); show.add(n); }
  for (const [n, s] of labels) if (!show.has(n)) { s.visible = false; if (labels.size > 220 && engine.time - s.userData.used > 20) { group.remove(s); s.material.map.dispose(); s.material.dispose(); labels.delete(n); } }
  for (const s of signs) { const d = c.distanceTo(s.sign.position); s.sign.material.opacity = (lit && litCourse !== s.id ? 0.18 : 0.85) * clamp((d - 70) / 120, 0, 1); }
}

/* ---------- light ---------- */
let lit = null, litCourse = null, here = null, aim = null, from = null, plan = null, trace = '', root = null;
function paint(tubes = []) {
  for (const n of nodes) { const s = lit ? lit.get(n) : 1; tint.copy(n.color); if (s === undefined) tint.lerp(DARK, 0.8); else if (lit) tint.lerp(DARK, 0.4 * (1 - s)); if (n === here) tint.lerp(new THREE.Color(0xffffff), 0.4); kinds[n.k].setColorAt(n.slot, tint); tint.multiplyScalar(s === undefined ? 0.12 : 0.55 + 0.45 * s).toArray(tone, n.i * 3); }
  for (const k in kinds) kinds[k].instanceColor.needsUpdate = true; haloGeo.attributes.tone.needsUpdate = true; webMat.uniforms.dim.value = lit ? 0.32 : 1;
  const up = new V3(0, 1, 0), d = new V3(); let i = 0; for (const [e, s] of tubes) { if (i >= MAX) break; d.subVectors(e.b.pos, e.a.pos); const L = d.length(), r = 0.75 * (0.45 + 0.55 * s); spot.position.copy(e.a.pos).addScaledVector(d, 0.5); spot.quaternion.setFromUnitVectors(up, d.divideScalar(L)); spot.scale.set(r, L, r); spot.updateMatrix(); pipes.setMatrixAt(i, spot.matrix); tint.copy(e.a.color).lerp(e.b.color, 0.5).lerp(new THREE.Color(0xffe2b8), 0.35).multiplyScalar(0.35 + 0.65 * s); pipes.setColorAt(i++, tint); }
  pipes.count = i; pipes.instanceMatrix.needsUpdate = pipes.instanceColor.needsUpdate = true;
}
const around = n => { const es = [...n.down, ...n.up, ...n.side, ...n.big]; lit = new Map([[n, 1], ...es.map(e => [other(e, n), 0.95])]); litCourse = null; trace = ''; paint(es.map(e => [e, 1])); };
function clear() { lit = null; litCourse = null; trace = ''; plan = null; paint(); hud(); }
function traceFrom(n) { // Q goes round: what it rests on, where it leads, back to its own connections
  const next = trace === n.id + 'down' ? 'up' : trace === n.id + 'up' ? '' : 'down'; root = n; if (!next) { root = null; travel(n); return; }
  const { dist, used } = reach(n, next), k = dist.size - 1; lit = new Map([...dist].map(([m, d]) => [m, Math.max(0.35, 1 - 0.1 * d)])); trace = n.id + next; litCourse = null; paint(used.map(e => [e, Math.max(0.2, 0.95 - 0.13 * Math.min(dist.get(e.a), dist.get(e.b)))])); sound.arp(next === 'down' ? [76, 72, 67, 60, 55] : [55, 60, 67, 72, 76, 79], 0.09);
  if (k) { const all = [...dist.keys()], mid = all.reduce((s, m) => s.add(m.pos), new V3()).divideScalar(all.length), R = Math.max(70, ...all.map(m => m.pos.distanceTo(mid))); here = null; info(null); flyBack(mid, Math.min(620, R * 1.5 + 30)); } // step back until the whole tree is in view
  say(k ? next === 'down' ? `<b>${n.n}</b> rests on ${k} ${k === 1 ? 'idea' : 'ideas'}. Press ${K('Q') || 'Q '}to see where it leads.` : `${k} ${k === 1 ? 'idea leans' : 'ideas lean'} on <b>${n.n}</b>. Press ${K('Q') || 'Q '}to go back to it.` : next === 'down' ? `<b>${n.n}</b> is a foundation. Nothing on this map sits under it.` : `<b>${n.n}</b> is as high as this path goes, so far.`);
}

/* ---------- words on the screen ---------- */
let math = Promise.resolve(); const typeset = el => { math = math.then(async () => { const mj = window.MathJax; if (!mj?.startup?.promise) return; await mj.startup.promise; mj.typesetClear([el]); await mj.typesetPromise([el]); }).catch(e => console.warn(e)); };
let sayUntil = 0; const reading = h => Math.max(2.6, h.replace(/<[^>]+>/g, ' ').split(/\s+/).length * 0.33);
function say(h, hold = 0) { if (inVR()) { vr.say(h, reading(h) + 1.5 + hold); return; } $('say').innerHTML = h; $('say').hidden = !h; sayUntil = engine.time + reading(h) + 1 + hold; if (/\$/.test(h)) typeset($('say')); }
const K = k => inVR() ? `<b class="g">${{ E: 'the trigger', Q: 'B', F: 'A' }[k] ?? k}</b> ` : isTouch() ? '' : `<kbd>${k}</kbd> `, dot = n => `<span class="dot" style="--c:var(--${strandOf(n)})"></span>`;
let ways = [], page = 0;
function hud() {
  $('where').textContent = `${seen.size} of ${nodes.length} ideas visited`;
  $('now').innerHTML = plan ? `${plan.title}<br><small>${plan.k + 1} of ${plan.stops.length}</small>` : from ? `Connecting from ${from.n}` : trace ? (trace.endsWith('down') ? 'What it rests on' : 'Where it leads') : litCourse ? courses.get(litCourse).title : '';
  if (inVR()) vr.slate();
}
function info(n) {
  const box = $('info'); if (!n) { box.hidden = true; ways = []; if (inVR()) vr.info(null); return; }
  ways = [...n.down.map(e => [e, 'Rests on']), ...n.up.map(e => [e, 'Leads to']), ...n.side.map(e => [e, 'Close relatives']), ...n.big.map(e => [e, isBig(n) ? 'Where it shows up' : 'Big ideas'])]; const from9 = page * 9, some = ways.slice(from9, from9 + 9); let head = ''; if (inVR()) { vr.info(n, ways); return; }
  const tour = plan && plan.stops[plan.k].n === n ? plan.stops[plan.k] : null, last = plan && plan.k === plan.stops.length - 1;
  box.innerHTML = `<p class="meta">${dot(n)}${isBig(n) ? 'Big idea' : `${KIND[n.k]}, ${where(n)}`}</p><h2>${n.n}</h2>${tour?.say ? `<p class="tour">${tour.say}</p>` : ''}${plan ? `<p><button type="button" class="go" data-do="next">${K('E')}${last ? 'Finish' : 'Next stop'}</button></p>` : ''}<p>${n.t}</p>${n.s ? `<p class="see">${n.s}</p>` : ''}${n.g ? `<img src="${BASE}/assets/img/concept-graph/${n.g[0]}" alt="${n.g[1].replace(/"/g, '&quot;')}">` : ''}
    ${some.map(([e, h], i) => { const m = other(e, n), t = h !== head ? `${head ? '</ul>' : ''}<h3>${h}</h3><ul class="ways">` : ''; head = h; return `${t}<li><button type="button" data-way="${from9 + i}">${isTouch() ? '<i></i>' : `<kbd>${i + 1}</kbd>`}<b>${m.n}</b><span>${e.why}</span></button></li>`; }).join('')}${some.length ? '</ul>' : ''}
    ${ways.length > 9 ? `<p><button type="button" data-do="more">${K('0')}More (${from9 + 1} to ${from9 + some.length} of ${ways.length})</button></p>` : ''}<p class="meta" style="margin-top:10px"><a href="${BASE}/graph/#idea/${n.id}">Open on the map</a></p>`;
  box.hidden = false; box.scrollTop = 0; box.classList.remove('in'); void box.offsetWidth; box.classList.add('in'); typeset(box);
}

/* ---------- getting around ---------- */
let going = false; const veil = on => { if (inVR()) engine.hold = on ? 1 : 0; else $('fade').classList.toggle('on', on); };
// In VR nothing may swing the player's head around. If the way ahead is somewhere else, go dark for a moment and come back facing it.
async function faceTo(yaw) { const d = yaw - engine.p.yaw; if (!inVR() || Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 0.6) return; engine.hold = 1; engine.faceYaw(yaw); await engine.wait(0.15); engine.hold = 0; }
// Fly to an idea, with the camera swinging to face it, and stop just in front.
async function travel(n, { why = '', quick = false, keep = false } = {}) {
  if (going) return; going = true; engine.frozen = true; level.lookWhileFrozen = false; info(null); $('prompt').hidden = true; const p = engine.p, a = p.pos.clone(), d = n.pos.clone().sub(a), L = d.length(), back = L > 1 ? d.clone().divideScalar(L) : new V3(0, 0, -1); back.y = clamp(back.y, -0.45, 0.45); back.normalize();
  const stand = n.pos.clone().addScaledVector(back, -(n.size * 3.2 + 17)), side = new V3(-back.z, 0, back.x).multiplyScalar(innerWidth > 760 && !inVR() ? n.size + 5 : 0), end = stand.clone().add(side), yaw0 = p.yaw, pit0 = p.pitch, aimAt = n.pos.clone().add(side), f = aimAt.clone().sub(end), yaw1 = Math.atan2(-f.x, -f.z), pit1 = Math.asin(clamp(f.y / f.length(), -1, 1)), dy = Math.atan2(Math.sin(yaw1 - yaw0), Math.cos(yaw1 - yaw0));
  if (!why && !keep) $('say').hidden = true; sound.rush(Math.min(2.6, 0.9 + L / 260), { from: 160, to: 900 + Math.min(1800, L * 3), vol: 0.22 }); if (why) say(why, 1.5); await faceTo(yaw1);
  if (engine.gentle || (inVR() && L > 420)) { veil(true); await engine.wait(0.35); p.pos.copy(end); p.yaw = yaw1; p.pitch = pit1; veil(false); await engine.wait(0.2); }
  else await engine.tween(quick ? 0.9 : inVR() ? clamp(1.4 + L / 110, 1.6, 5) : clamp(0.9 + L / 240, 1.1, 3.2), x => { const s = smooth(x), turn = smooth(Math.min(1, x * 1.7)); p.pos.lerpVectors(a, end, s); p.yaw = yaw0 + dy * turn; p.pitch = pit0 + (pit1 - pit0) * turn; if (inVR()) return; const c = engine.camera; c.fov = engine.baseFov + 24 * Math.sin(Math.PI * x) * Math.min(1, L / 200); c.updateProjectionMatrix(); }, x => x);
  engine.camera.fov = engine.baseFov; engine.camera.updateProjectionMatrix(); engine.frozen = false; going = false; arrive(n);
}
function arrive(n) {
  here = n; page = 0; root = null; if (!seen.has(n.id)) { seen.add(n.id); put(SEEN, [...seen]); drawLamps(); sound.arp(isBig(n) ? [60, 67, 72, 76, 79, 84] : [[67, 72, 76], [64, 69, 73], [62, 69, 74], [65, 69, 72]][['lab', 'calculus', 'algebra', 'shape'].indexOf(strandOf(n)) & 3], 0.08); }
  if (!plan) around(n); else paintPlan(); info(n); hud(); history.replaceState(null, '', plan?.walk ? `#walk/${plan.walk}/${plan.k + 1}` : '#idea/' + n.id); document.querySelectorAll('.tomap').forEach(a => { a.href = `${BASE}/graph/#idea/${n.id}`; });
}
function leave() { here = null; info(null); if (!plan && !trace && !litCourse) { lit = null; paint(); } hud(); }
// A plan is a list of stops: a guided walk, or the path between two ideas.
function paintPlan() { lit = new Map(plan.stops.map((s, i) => [s.n, i <= plan.k ? 1 : 0.6])); litCourse = null; trace = ''; const tubes = []; plan.stops.slice(1).forEach((s, i) => { const a = plan.stops[i].n; tubes.push([s.e ?? { a, b: s.n }, i + 1 <= plan.k + 1 ? 1 : 0.45]); }); paint(tubes); }
function start(p) { plan = Object.assign({ k: 0 }, p); from = null; flag.visible = pole.visible = false; paintPlan(); hud(); resume(); travel(plan.stops[0].n, { keep: !p.walk }); }
function next() { if (!plan || going) return; if (plan.k >= plan.stops.length - 1) { const t = plan.title; plan = null; sound.win(); say(`That was ${t}. You're free to fly.`); if (here) { around(here); info(here); } hud(); return; } plan.k++; paintPlan(); hud(); travel(plan.stops[plan.k].n, { why: plan.stops[plan.k].why }); }
const walkPlan = t => ({ title: t.title, walk: t.id, stops: t.steps.map(([id, text]) => ({ n: byId.get(id), say: text })) });
function mark(n) { // F: from here ... to there
  if (!from || from === n) { from = from === n ? null : n; flag.visible = pole.visible = !!from; if (from) { flag.position.copy(n.pos); pole.setEnds(n.pos, n.pos.clone().setY(n.pos.y + 900)); sound.note(79); say(`Flag planted at <b>${n.n}</b>. Go to any other idea and press ${K('F').trim() || 'F'} to see how they connect.`); } hud(); return; }
  const path = connect(from, n, new Map()); if (!path) { say('Nothing on the map links those two.'); return; } const stops = [{ n: from }, ...path.map(q => ({ n: q.to, e: q.e, why: q.e.why }))]; sound.win();
  say(`<b>${from.n}</b> and <b>${n.n}</b> are ${path.length} ${path.length === 1 ? 'step' : 'steps'} apart. Here we go.`); start({ title: `From ${from.n} to ${n.n}`, stops });
}
function visitCourse(id) { const c = courses.get(id); plan = null; here = null; info(null); lit = new Map(c.mine.map(n => [n, 1])); litCourse = id; trace = ''; paint(plainEdges.filter(e => lit.has(e.a) && lit.has(e.b)).map(e => [e, 0.35])); hud(); resume(); flyBack(c.at, Math.max(150, ...c.mine.map(n => n.pos.distanceTo(c.at))) * 1.15); say(`${c.title}: ${c.mine.length} ideas.`); }
async function flyBack(at, R) { going = true; engine.frozen = true; const p = engine.p, a = p.pos.clone(), out = at.clone().setY(0); if (out.length() < 20) out.set(0, 0, 1); const end = at.clone().addScaledVector(out.normalize(), R).add(new V3(0, R * 0.2, 0)), f = at.clone().sub(end), y0 = p.yaw, dy = Math.atan2(-f.x, -f.z) - y0, d2 = Math.atan2(Math.sin(dy), Math.cos(dy)), t0 = p.pitch, t1 = Math.asin(f.y / f.length()); if (inVR()) { veil(true); await engine.wait(0.3); p.pos.copy(end); engine.faceYaw(Math.atan2(-f.x, -f.z)); await engine.wait(0.1); veil(false); engine.frozen = false; going = false; return; } sound.rush(2.4, { to: 2400, vol: 0.2 }); await engine.tween(engine.gentle ? 0.05 : 2.4, x => { p.pos.lerpVectors(a, end, x); p.yaw = y0 + d2 * x; p.pitch = t0 + (t1 - t0) * x; }); engine.frozen = false; going = false; }

/* ---------- the frame loop's part ---------- */
const level = { group, items: [], flight: true, seeRides: true, keepHead: true, speed: 62, eye: 0, sky: { top: 0x0a0820, mid: 0x2a1c4e, bot: 0x150d22, fog: 0x1b1434, density: 0.0021, aurora: 0.55, stars: 1, ca: 0x5aa9ff, cb: 0xff8646 }, start: { pos: new V3(60, 150, 640), yaw: 0.05, pitch: 0.16 },
  move(pos, d) { pos.add(d); pos.y = clamp(pos.y, -40, 900); const r = Math.hypot(pos.x, pos.z); if (r > 900) { pos.x *= 900 / r; pos.z *= 900 / r; } },
  update(dt, t) {
    webMat.uniforms.t.value = pipeMat.uniforms.t.value = t; haloMat.uniforms.h.value = engine.canvas.height * 0.7 / Math.tan(engine.camera.fov * Math.PI / 360) * 0.7;
    const P = dust.geometry.attributes.position, c = engine.p.pos; for (let i = 0; i < DUST; i++) for (let j = 0; j < 3; j++) { const o = c.getComponent(j), x = P.array[3 * i + j]; P.array[3 * i + j] = x + BOX * Math.round((o - x) / BOX); } P.needsUpdate = true;
    const h = clamp(c.y / 800, 0, 1), u = engine.sky.u; u.mid.value.setHex(0x2b1b46).lerp(tint.setHex(0x7a4a5e), h); u.top.value.setHex(0x0a0820).lerp(tint.setHex(0x1c1c56), h); engine.scene.fog.color.setHex(0x1b1434).lerp(tint.setHex(0x3a2745), h); // dawn, near the big ideas
    const clear_ = lit && !here ? 1 : 0, k = 1 - Math.exp(-dt * 2); engine.scene.fog.density += ((clear_ ? 0.0007 : 0.0021) * haloMat.uniforms.s.value - engine.scene.fog.density) * k; haloMat.uniforms.far.value += ((clear_ ? 1700 : 620) - haloMat.uniforms.far.value) * k; // clearer air when a whole tree is lit
    look(); drawNames(dt); if (here && !going && c.distanceTo(here.pos) > here.size * 3.2 + 62) leave(); if (sayUntil && engine.time > sayUntil) { $('say').hidden = true; sayUntil = 0; }
  } };
function look() { // the idea nearest the middle of the view, with a little help for far and small ones
  const ray = inVR() && engine.ray(), c = ray ? ray.origin : eyeAt(), f = ray ? ray.direction : eyeDir(), v = new V3(); let best = null, score = 1; if (!going && !(inVR() && vr.busy())) for (const n of nodes) { const d = v.copy(n.pos).sub(c).length(), k = v.dot(f) / d; if (k < 0.9) continue; const a = Math.acos(Math.min(1, k)), room = Math.max(0.03, Math.min(0.5, n.size * 1.5 / d)); const s = a / room + d / 4000 + (lit && !lit.has(n) ? 0.45 : 0); if (a < room && s < score + 0 && n !== here) { score = s; best = n; } }
  if (best !== aim) { aim = best; prompt(); if (aim) { sound.tick(); if (inVR()) engine.buzz('right', 0.2, 20); } }
}
function prompt() {
  const n = aim, q = $('prompt'); if (inVR()) { vr.tag(going ? null : n, n && here && [...here.down, ...here.up, ...here.side, ...here.big].some(x => other(x, here) === n), from); return; } if (going || (!n && !here)) { q.hidden = true; return; } const out = []; if (n) { const e = here && [...here.down, ...here.up, ...here.side, ...here.big].find(x => other(x, here) === n); out.push(`${dot(n)}<b>${n.n}</b> <small>${where(n)}</small>`, `${K('E')}${isTouch() ? 'E: ' : ''}${e ? 'Ride there' : 'Go there'}`); if (from && from !== n) out.push(`${K('F')}${isTouch() ? 'F: ' : ''}Connect from ${from.n}`); q.innerHTML = out.join('<br>'); q.hidden = false; } else q.hidden = true;
}

/* ---------- menus ---------- */
const shut = () => { for (const s of ['title', 'menu']) $(s).hidden = true; }, open = h => { engine.paused = true; engine.unlock(); sound.hush(true); $('title').hidden = true; $('menu').innerHTML = h; $('menu').hidden = false; };
function resume() { shut(); if (inVR()) vr.closeMenu(); $('hud').hidden = false; engine.keys.clear(); engine.paused = false; sound.start(); if (!sound.pad) sound.ambient([38, 50, 57, 62, 66]); sound.hush(false); engine.lock(); $('view').focus(); }
function menu() {
  open(`<div class="sheet narrow"><h2>Paused</h2><div class="stack"><button class="go" data-do="resume">Keep flying</button><button data-do="places">Places to go</button><button data-do="search">Search</button><button data-do="clear">Turn off the highlights</button><a href="${BASE}/graph/${here ? '#idea/' + here.id : ''}">Back to the map</a></div>
    <h3>Controls</h3><p class="keys">${isTouch() ? 'Drag on the left side to fly and on the right side to look. E goes to the idea you\'re looking at, Q lights up what it rests on, and F connects two ideas.' : '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> fly &nbsp; <kbd>Shift</kbd> faster &nbsp; mouse or arrow keys look<br><kbd>E</kbd> or click: go to the idea you\'re looking at<br><kbd>1</kbd> to <kbd>9</kbd> ride a connection from where you are<br><kbd>Q</kbd> light up what it rests on, then where it leads<br><kbd>F</kbd> plant a flag, then connect it to another idea<br><kbd>T</kbd> search &nbsp; <kbd>P</kbd> places to go &nbsp; <kbd>R</kbd> somewhere new &nbsp; <kbd>X</kbd> lights off<br><kbd>M</kbd> sound &nbsp; <kbd>Esc</kbd> pause'}</p>
    <h3>Settings</h3><label><input type="checkbox" id="s-sound" ${pref.sound ? 'checked' : ''}> Sound</label><label><input type="checkbox" id="s-gentle" ${pref.gentle ? 'checked' : ''}> Gentle motion (fade between ideas instead of flying)</label></div>`);
  $('s-sound').onchange = e => { pref.sound = sound.toggle(e.target.checked); put(PREF, pref); }; $('s-gentle').onchange = e => { pref.gentle = engine.gentle = e.target.checked; put(PREF, pref); }; $('menu').querySelector('.go').focus();
}
function places() {
  open(`<div class="sheet"><h2>Places to go</h2><h3>Guided tours</h3><div class="cards">${data.threads.map(t => `<button data-walk="${t.id}"><b>${t.title}</b><span>${t.blurb}</span></button>`).join('')}</div><h3>Classes</h3><div class="cards">${signs.map(c => `<button data-course="${c.id}"><span class="dot" style="--c:var(--${c.strand});display:inline-block"></span><b>${c.title}</b></button>`).join('')}</div><h3>Big ideas</h3><div class="cards">${nodes.filter(isBig).map(n => `<button data-idea="${n.id}"><b>${n.n}</b></button>`).join('')}</div><div class="row"><button class="go" data-do="resume">Back</button><button data-do="surprise">Somewhere new</button></div></div>`); typeset($('menu'));
}
const flat = s => (s || '').replace(/<[^>]+>|\\[a-z]+|[$\\{}^_]/gi, ' ').toLowerCase(); for (const n of nodes) n.body = flat(`${n.t} ${n.s} ${where(n)}`);
function find(q) { const w = q.toLowerCase().split(/\s+/).filter(Boolean); if (!w.length) return []; return nodes.map(n => { let s = 0; const t = n.n.toLowerCase(); for (const x of w) { if (t.startsWith(x)) s += 6; else if (t.includes(' ' + x)) s += 5; else if (t.includes(x)) s += 3; else if (n.body.includes(x)) s += 1; else return null; } return [s + Math.min(degree(n), 20) / 25, n]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 12).map(x => x[1]); }
function search() {
  open(`<div class="sheet narrow"><h2>Where to?</h2><input type="search" id="q" placeholder="Search for an idea" aria-label="Search for an idea" autocomplete="off" spellcheck="false"><div class="hits" id="hits"></div></div>`); const q = $('q'); let hits = [], on = 0;
  const show = () => { $('hits').innerHTML = hits.map((n, i) => `<button data-idea="${n.id}" class="${i === on ? 'on' : ''}">${dot(n)}<b>${n.n}</b><span>${where(n)}</span></button>`).join('') || (q.value ? '<p>Nothing by that name. Try fewer letters.</p>' : ''); };
  q.oninput = () => { hits = find(q.value); on = 0; show(); }; q.onkeydown = e => { e.stopPropagation(); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { on = clamp(on + (e.key === 'ArrowDown' ? 1 : -1), 0, hits.length - 1); show(); e.preventDefault(); } if (e.key === 'Enter' && hits[on]) goTo(hits[on]); if (e.key === 'Escape') resume(); }; setTimeout(() => q.focus(), 30);
}
function goTo(n) { plan = null; resume(); travel(n); }
const surprise = () => { const left = ideas.filter(n => !seen.has(n.id) && degree(n) > 2), l = left.length ? left : ideas; goTo(l[Math.floor(Math.random() * l.length)]); };
const DO = { search, places, menu, resume, surprise, next, clear: () => { clear(); resume(); }, more: () => { page = (page + 1) * 9 < ways.length ? page + 1 : 0; info(here); } };
document.addEventListener('click', e => { const b = e.target.closest('[data-do],[data-walk],[data-course],[data-idea],[data-way],[data-key]'); if (!b || engine.lost) return; const s = b.dataset; if (s.do) DO[s.do]?.(); else if (s.walk) start(walkPlan(data.threads.find(t => t.id === s.walk))); else if (s.course) visitCourse(s.course); else if (s.idea) goTo(byId.get(s.idea)); else if (s.way) way(+s.way); else if (s.key) act(s.key); });
function way(i) { const w = ways[i]; if (!w || !here || going) return; plan = null; const n = other(w[0], here); travel(n, { why: w[0].why }); }
function act(k) {
  if (k === 'Escape') { if (engine.paused) { if (!$('menu').hidden) resume(); } else menu(); return; } if (engine.paused) return;
  if (k === 'm') { pref.sound = sound.toggle(); put(PREF, pref); } else if (k === 't' || k === '/') search(); else if (k === 'p' || k === 'Tab') places(); if (engine.paused || going) return;
  if (k === 'e' || k === 'click' || k === 'Enter') { if (plan && (!aim || k !== 'click') && here === plan.stops[plan.k].n) next(); else if (aim) { const e = here && [...here.down, ...here.up, ...here.side, ...here.big].find(x => other(x, here) === aim); if (plan) { plan = null; } travel(aim, { why: e?.why }); } }
  else if (k === 'q') { const n = here ?? (trace && root) ?? aim; if (n) { plan = null; traceFrom(n); hud(); } } else if (k === 'f') { const n = aim ?? here; if (n) mark(n); } else if (k === 'r') surprise(); else if (k === 'x') { clear(); if (from) { from = null; flag.visible = pole.visible = false; hud(); } } else if (k === '0') DO.more(); else if (/^[1-9]$/.test(k)) way(page * 9 + +k - 1);
}
engine.onAction = act; engine.onLockLost = () => { if (!engine.paused) menu(); }; engine.pick = () => {};

/* ---------- begin ---------- */
await document.fonts.ready; engine.setLevel(level); engine.sky.scale.setScalar(6); engine.camera.far = 4200; engine.camera.near = 0.5; engine.camera.updateProjectionMatrix(); drawLamps(); paint(); hud(); engine.paused = true;
const how = $('how').innerHTML; function intro() { $('how').innerHTML = isTouch() ? `Drag on the left side to fly and on the right side to look. Tap E to go to what you're looking at.<br><a href="${BASE}/graph/" class="tomap">Back to the map</a>` : how; } intro();
$('count').textContent = `${ideas.length} ideas. ${edges.length.toLocaleString('en-US')} connections. One sky.`; $('play').disabled = false; $('play').textContent = seen.size ? 'Keep flying' : 'Take off'; $('play').focus({ preventScroll: true });
function route() { const [k, a, b] = location.hash.slice(1).split('/').map(decodeURIComponent), n = byId.get(a), t = data.threads.find(x => x.id === a); if (k === 'idea' && n) return () => goTo(n); if (k === 'walk' && t) return () => { start(walkPlan(t)); if (+b > 1) { plan.k = Math.min(+b, plan.stops.length) - 1; } }; if (k === 'course' && courses.get(a)?.mine) return () => visitCourse(a); return null; }
$('play').onclick = () => { const go = route(); if (go) go(); else { resume(); say(isTouch() ? 'Drag on the left to fly. Look at an idea and tap E.' : 'Hold <kbd>W</kbd> to fly where you look. When a name lights up, press <kbd>E</kbd>.', 3); } };
{ let k = 0; const drift = () => { if ($('title').hidden) return; k += 0.0009; engine.p.pos.set(640 * Math.sin(k), 170 + 60 * Math.sin(k * 2), 640 * Math.cos(k)); engine.p.yaw = k; level.update(0.016, performance.now() / 1000); requestAnimationFrame(drift); }; drift(); }
if (kit) vr = kit.setup({ $, engine, sound, pref, savePref: () => put(PREF, pref), group, nodes, ideas, byId, data, courses, signs, seen, isBig, strandOf, other, where, KIND, BASE, haloMat, dust, S, act, way, next, start, walkPlan, visitCourse, goTo, surprise, clear, resume, route, info, now: () => ({ here, plan, from, aim, going, title: $('now').innerHTML }) });
window.fly = { vr, engine, nodes, byId, act, state: () => ({ here: here?.id, aim: aim?.id, from: from?.id, plan: plan && [plan.k, plan.stops.length], lit: lit?.size ?? 0, pipes: pipes.count, going, seen: seen.size, labels: [...labels.values()].filter(s => s.visible).length }), travel, start, walkPlan, data };
