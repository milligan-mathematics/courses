// Concept graph: a 3D picture and a set of lists, both driven by the address after the "#".
//   #idea/<id>   #back/<id>   #ahead/<id>   #link/<id>/<id>   #walk/<id>/<step>   #day/<course>/<label>   #course/<id>
import * as THREE from './three.module.min.js';
import { OrbitControls } from './OrbitControls.js';

const $ = id => document.getElementById(id);
const root = $('cg'), panel = $('cg-panel'), canvas = $('cg-canvas'), search = $('cg-q');
const BASE = root.dataset.base || '';
const css = getComputedStyle(root);
const tone = name => css.getPropertyValue('--' + name).trim();

const data = await (await fetch(new URL('./graph.json' + new URL(import.meta.url).search, import.meta.url))).json();
const nodes = data.nodes, byId = new Map(nodes.map((n, i) => [n.id, Object.assign(n, { i })]));
const courses = new Map(data.courses.map(c => [c.id, c]));
const isBig = n => n.k === 'big';
const strandOf = n => courses.get(n.c).strand;
const KIND = {
  definition: 'Definition', theorem: 'Theorem or method', example: 'Example', insight: 'Insight', big: 'Big idea',
};

// ---- the graph itself -------------------------------------------------------------------------------------------
// Each edge is [lower, upper, type, reason]; type n = needs, x = example of, g = generalizes, r = related, b = big idea.
const edges = data.edges.map(([a, b, t, why]) => ({ a: byId.get(a), b: byId.get(b), t, why }));
for (const n of nodes) { n.down = []; n.up = []; n.side = []; n.big = []; }
for (const e of edges) {
  if (e.t === 'b') { e.a.big.push(e); e.b.big.push(e); }
  else if (e.t === 'r') { e.a.side.push(e); e.b.side.push(e); }
  else { e.a.up.push(e); e.b.down.push(e); }
}
const other = (e, n) => (e.a === n ? e.b : e.a);
const degree = n => n.down.length + n.up.length + n.side.length;

/** Everything underneath (or above) an idea, with how many steps away it is. Only real prerequisites count. */
function reach(start, dir) {
  const dist = new Map([[start, 0]]), used = [], queue = [start];
  for (const n of queue) {
    for (const e of n[dir]) {
      if (e.t === 'g') continue;                       // a wider version of an idea isn't a prerequisite for it
      const m = other(e, n);
      used.push(e);
      if (!dist.has(m)) { dist.set(m, dist.get(n) + 1); queue.push(m); }
    }
  }
  return { dist, used };
}

/** Shortest chain of connections between two ideas. `tired` makes used edges expensive, to find another way. */
function connect(from, to, tired) {
  const cost = { n: 1, x: 1.05, g: 1, r: 1.1, b: 1.9 };
  const best = new Map([[from, 0]]), via = new Map(), open = new Set([from]);
  while (open.size) {
    let n = null;
    for (const m of open) if (!n || best.get(m) < best.get(n)) n = m;
    if (n === to) break;
    open.delete(n);
    for (const e of [...n.down, ...n.up, ...n.side, ...n.big]) {
      const m = other(e, n), d = best.get(n) + cost[e.t] * (1 + 2.5 * (tired.get(e) || 0));
      if (d < (best.get(m) ?? Infinity)) { best.set(m, d); via.set(m, e); open.add(m); }
    }
  }
  if (!via.has(to)) return null;
  const path = [];
  for (let n = to; n !== from;) { const e = via.get(n); path.unshift({ e, to: n }); n = other(e, n); }
  return path;
}

// ---- small pieces of HTML ---------------------------------------------------------------------------------------
const SHAPE = {
  definition: '<rect x="1.5" y="1.5" width="10" height="10"/>',
  theorem: '<path d="M6.5 0 13 6.5 6.5 13 0 6.5Z"/>',
  example: '<circle cx="6.5" cy="6.5" r="5"/>',
  insight: '<path d="M6.5 .8 13 12H0Z"/>',
  big: '<circle cx="6.5" cy="6.5" r="3.4"/><circle cx="6.5" cy="6.5" r="5.8" fill="none" stroke="var(--c, currentColor)"/>',
};
const icon = (kind, strand) =>
  `<svg class="cg-icon" viewBox="0 0 13 13" aria-hidden="true" style="--c:var(--${strand})">${SHAPE[kind]}</svg>`;
const enc = encodeURIComponent;
const dayOf = n => courses.get(n.c).days[n.d];
const where = n => (isBig(n) ? '' : `${n.c}, ${dayOf(n).label}`);
const dayLink = (c, label) => `#day/${c}/${enc(label)}`;
const row = (n, note = '') =>
  `<li><a class="cg-row" href="#idea/${n.id}">${icon(n.k, strandOf(n))}<b>${n.n}</b>${note ? `<span>${note}</span>` : ''}</a></li>`;
const rows = items => `<ul class="cg-list">${items.join('')}</ul>`;
const home = '<div class="cg-meta"><a href="#">All ideas</a></div>';

const picture = n => `<img class="cg-pic" src="${BASE}/assets/img/concept-graph/${n.g[0]}" alt="${n.g[1].replace(/"/g, '&quot;')}">`;

// ---- views ------------------------------------------------------------------------------------------------------
// A view returns { html, lit: Map(node -> strength), tubes: [[a, b, type, strength]], main, fit: [nodes] }.
const neighborTubes = (list, s) => list.map(e => [e.a, e.b, e.t, s]);

function viewHome() {
  const ideas = nodes.filter(n => !isBig(n)).length;
  const walks = data.threads.map(t =>
    `<li><a class="cg-row" href="#walk/${t.id}/1">${icon('big', 'big')}<b>${t.title}</b><span>${t.blurb}</span></a></li>`);
  const bigs = nodes.filter(isBig).map(n => row(n));
  const byCourse = data.courses.filter(c => c.id !== 'big').map(c => {
    const days = c.days.map((d, k) => (nodes.some(n => n.c === c.id && n.d === k)
      ? `<li><a href="${dayLink(c.id, d.label)}">${d.label}${d.title ? `: ${d.title}` : ''}</a></li>` : '')).join('');
    return `<details><summary><span class="cg-dot" style="--c:var(--${c.strand})"></span>${c.title}</summary>
      <ul class="cg-days"><li><a href="#course/${c.id}">Show the whole course</a></li>${days}</ul></details>`;
  }).join('');
  return {
    html: `<h1>How the ideas connect</h1>
      <p>Every shape is an idea from a Milligan math class: ${ideas} of them so far. Look down from an idea to see what it
      rests on. Look up to see where it leads.</p>
      <p class="soft">Drag to turn, scroll to zoom, and click any idea.</p>
      <div class="cg-acts"><button type="button" class="cg-act main" data-do="surprise">Surprise me</button></div>
      <h3>Take a walk</h3>${rows(walks)}
      <h3>Big ideas</h3>${rows(bigs)}
      <h3>Browse by class</h3>${byCourse}`,
  };
}

/** What to keep in frame: what the idea rests on and leads to, plus the nearer relatives. On a phone, only the nearer ones. */
function closeBy(n) {
  const list = [...n.down, ...n.up, ...n.side].map(e => other(e, n)), direct = new Set([...n.down, ...n.up].map(e => other(e, n)));
  const far = m => Math.hypot(...m.p.map((x, i) => x - n.p[i])), sorted = list.map(far).sort((x, y) => x - y);
  const limit = Math.max(90, 1.4 * (sorted[Math.floor(sorted.length / 2)] || 0));
  return [n, ...list.filter(m => far(m) <= limit || (innerWidth > 820 && direct.has(m)))];
}

function viewIdea(n) {
  const c = courses.get(n.c), lit = new Map([[n, 1]]);
  if (isBig(n)) {
    const members = n.big.map(e => ({ e, m: e.a }));
    members.forEach(({ m }) => lit.set(m, .9));
    const groups = data.courses.filter(k => members.some(({ m }) => m.c === k.id)).map(k =>
      `<h3>${k.title}</h3>${rows(members.filter(({ m }) => m.c === k.id).map(({ e, m }) => row(m, e.why)))}`).join('');
    return {
      html: `${home}<div class="cg-meta">${icon('big', 'big')} Big idea</div><h2>${n.n}</h2><p class="say">${n.t}</p>${groups}`,
      lit, tubes: neighborTubes(n.big, .5), main: n, fit: [...lit.keys()],
    };
  }
  for (const e of [...n.down, ...n.up, ...n.side, ...n.big]) lit.set(other(e, n), .9);
  const label = { x: { down: 'An example of this.', up: 'An example.' }, g: { down: 'A narrower case.', up: 'A wider version.' } };
  const list = (es, dir) => rows(es.map(e => row(other(e, n), `${(label[e.t] || {})[dir] || ''} ${e.why}`)));
  const day = dayOf(n), page = day.url ? ` <a href="${BASE}${day.url}">Class page</a>` : '';
  const also = (n.a || []).map(([cc, l, k]) => (k >= 0 ? `<a href="${dayLink(cc, l)}">${cc}, ${l}</a>` : `${cc}, ${l}`));
  const links = [
    ...(n.look || []).map(([t, u]) => [t, u.startsWith('/') ? BASE + u : u, '']),
    ...(n.study || []).map(([kind, t, u, src]) => [`${kind}: ${t}`, u, src]),
  ].map(([t, u, src]) => `<li><a class="cg-row" href="${u}" target="_blank" rel="noopener">
      <svg class="cg-icon" viewBox="0 0 13 13" aria-hidden="true"><path d="M3 1.5 11.5 6.5 3 11.5Z"/></svg><b>${t}</b>${src ? `<span>${src}</span>` : ''}</a></li>`);
  const under = reach(n, 'down').dist.size - 1, over = reach(n, 'up').dist.size - 1;
  return {
    html: `${home}
      <div class="cg-meta">${icon(n.k, c.strand)} ${KIND[n.k]} <a href="${dayLink(n.c, day.label)}">${where(n)}</a>${page}</div>
      <h2>${n.n}</h2><p class="say">${n.t}</p>${n.s ? `<p class="see">${n.s}</p>` : ''}
      ${n.g ? picture(n) : ''}
      ${also.length ? `<p class="soft">Also comes up in ${also.join('; ')}.</p>` : ''}
      <div class="cg-acts">
        ${under ? `<a class="cg-act main" href="#back/${n.id}">I'm lost, trace back</a>` : ''}
        ${over ? `<a class="cg-act" href="#ahead/${n.id}">Where it leads</a>` : ''}
        <a class="cg-act" href="#link/${n.id}">Connect to another idea</a>
      </div>
      ${n.down.length ? `<h3>Rests on</h3>${list(n.down, 'down')}` : ''}
      ${n.up.length ? `<h3>Leads to</h3>${list(n.up, 'up')}` : ''}
      ${n.side.length ? `<h3>Close relatives</h3>${list(n.side)}` : ''}
      ${n.big.length ? `<h3>Big ideas</h3>${list(n.big)}` : ''}
      ${links.length ? `<h3>See it and practice it</h3>${rows(links)}` : ''}`,
    lit, tubes: neighborTubes([...n.down, ...n.up, ...n.side, ...n.big], 1), main: n,
    fit: closeBy(n),
  };
}

function viewReach(n, dir) {
  const { dist, used } = reach(n, dir), back = dir === 'down';
  const at = k => [...dist].filter(([, d]) => (k < 3 ? d === k : d >= 3)).map(([m]) => m);
  const far = at(3), lit = new Map();
  for (const [m, d] of dist) lit.set(m, d === 0 ? 1 : Math.max(.35, .95 - .14 * d));
  const why = m => (n[dir].find(e => other(e, n) === m) || {}).why || where(m);
  const farBy = data.courses.filter(c => far.some(m => m.c === c.id)).map(c => {
    const mine = far.filter(m => m.c === c.id).sort((p, q) => p.d - q.d);
    return `<details><summary><span class="cg-dot" style="--c:var(--${c.strand})"></span>${c.title} (${mine.length})</summary>${rows(mine.map(m => row(m, where(m))))}</details>`;
  }).join('');
  const total = dist.size - 1;
  return {
    html: `${home}<div class="cg-meta">${back ? 'Tracing back from' : 'Looking ahead from'} <a href="#idea/${n.id}">${n.n}</a></div>
      <h2>${back ? 'What it rests on' : 'Where it leads'}</h2>
      <p>${back
        ? 'If this idea feels opaque, the trouble is often one step below it. Start with the first list. Stop at the first idea that feels solid, and work back up from there.'
        : `${total} idea${total === 1 ? '' : 's'} on this graph ${total === 1 ? 'depends' : 'depend'} on this one.`}</p>
      <h3>${back ? 'Check these first' : 'Right away'}</h3>${rows(at(1).map(m => row(m, why(m))))}
      ${at(2).length ? `<h3>${back ? 'Then these' : 'Soon after'}</h3>${rows(at(2).map(m => row(m, where(m))))}` : ''}
      ${far.length ? `<h3>${back ? 'Further down' : 'Further on'}</h3>${farBy}` : ''}`,
    lit, tubes: used.map(e => [e.a, e.b, e.t, Math.max(.25, .9 - .16 * Math.min(dist.get(e.a), dist.get(e.b)))]), main: n, fit: [...dist.keys()],
  };
}

const tired = new Map();
let tiredKey = '';
function viewLink(a, b) {
  if (!b) {
    linkFrom = a;
    return {
      html: `${home}<h2>Connect two ideas</h2><p>Starting from <a href="#idea/${a.id}">${a.n}</a>. Search above for the other idea, click one in the picture, or try a random one.</p>
        <div class="cg-acts"><button type="button" class="cg-act main" data-do="random-link">Pick one for me</button></div>`,
      lit: new Map([[a, 1]]), main: a, fit: null, keepAll: true,
    };
  }
  const key = a.id + '/' + b.id;
  if (tiredKey !== key) { tired.clear(); tiredKey = key; }
  const path = connect(a, b, tired);
  if (!path) return { html: `${home}<h2>No connection yet</h2><p>Nothing on the graph links these two ideas.</p>` };
  const lit = new Map([[a, 1], ...path.map(p => [p.to, .95])]);
  const word = { n: '', x: 'Example. ', g: 'Wider version. ', r: 'Related. ', b: 'Big idea. ' };
  return {
    html: `${home}<h2>From ${a.n} to ${b.n}</h2>
      <ul class="cg-list">${row(a, where(a))}${path.map(p => `<li><p class="cg-chain">${word[p.e.t]}${p.e.why}</p></li>${row(p.to, where(p.to))}`).join('')}</ul>
      <div class="cg-acts"><button type="button" class="cg-act main" data-do="another">Find another way</button>
      <a class="cg-act" href="#link/${b.id}">Go on from here</a></div>`,
    lit, tubes: path.map(p => [p.e.a, p.e.b, p.e.t, 1]), main: b, fit: [...lit.keys()], path,
  };
}

function viewWalk(id, step) {
  const t = data.threads.find(x => x.id === id);
  if (!t) return viewHome();
  const k = Math.min(Math.max(+step || 1, 1), t.steps.length), [nid, say] = t.steps[k - 1], n = byId.get(nid);
  const stops = t.steps.map(s => byId.get(s[0])), lit = new Map(stops.map((m, i) => [m, i < k ? .8 : .45]));
  lit.set(n, 1);
  const go = (j, text, main) => `<a class="cg-act ${main ? 'main' : ''}" ${j < 1 || j > stops.length ? 'aria-disabled="true"' : `href="#walk/${id}/${j}"`}>${text}</a>`;
  return {
    html: `${home}<div class="cg-meta">${t.title} <span class="cg-count">${k} of ${stops.length}</span></div>
      <h2>${n.n}</h2><p class="cg-walk-say">${say}</p>
      <div class="cg-acts">${go(k - 1, 'Back')}${k < stops.length ? go(k + 1, `Next: ${stops[k].n}`, true) : '<a class="cg-act main" href="#">Finish</a>'}</div>
      <h3>${KIND[n.k]}, ${where(n)}</h3><p class="say">${n.t}</p>${n.s ? `<p class="see">${n.s}</p>` : ''}${n.g ? picture(n) : ''}
      <p><a href="#idea/${n.id}">See everything connected to this idea</a></p>`,
    lit, tubes: stops.slice(1).map((m, i) => [stops[i], m, 'w', i + 1 < k ? 1 : .35]), main: n,
    fit: [n, stops[k - 2], stops[k]].filter(Boolean),
  };
}

function viewDay(cid, label) {
  const c = courses.get(cid), k = c ? c.days.findIndex(d => d.label === label) : -1;
  if (k < 0) return viewHome();
  const day = c.days[k], home_ = nodes.filter(n => n.c === cid && n.d === k);
  const visits = nodes.filter(n => (n.a || []).some(([cc, l]) => cc === cid && l === label));
  const lit = new Map([...home_, ...visits].map(n => [n, 1])), tubes = [];
  for (const e of edges) if (lit.has(e.a) && lit.has(e.b)) tubes.push([e.a, e.b, e.t, 1]);
  const near = j => c.days[j] && `<a class="cg-act" href="${dayLink(cid, c.days[j].label)}">${c.days[j].label}</a>`;
  return {
    html: `${home}<div class="cg-meta"><span class="cg-dot" style="--c:var(--${c.strand})"></span><a href="#course/${cid}">${c.title}</a></div>
      <h2>${day.label}${day.title ? `: ${day.title}` : ''}</h2>${day.url ? `<p><a href="${BASE}${day.url}">Open the class page</a></p>` : ''}
      ${rows(home_.map(n => row(n, n.t)))}
      ${visits.length ? `<h3>Ideas shared with other days</h3>${rows(visits.map(n => row(n, `Also in ${where(n)}`)))}` : ''}
      <div class="cg-acts">${near(k - 1) || ''}${near(k + 1) || ''}</div>`,
    lit, tubes, fit: [...lit.keys()],
  };
}

function viewCourse(cid) {
  const c = courses.get(cid);
  if (!c) return viewHome();
  const mine = nodes.filter(n => n.c === cid), lit = new Map(mine.map(n => [n, .95]));
  const tubes = edges.filter(e => e.t !== 'b' && lit.has(e.a) && lit.has(e.b)).map(e => [e.a, e.b, e.t, .3]);
  return {
    html: `${home}<h2>${c.title}</h2>${c.days.map((d, k) => {
      const here = mine.filter(n => n.d === k);
      return here.length ? `<h3><a href="${dayLink(cid, d.label)}">${d.label}${d.title ? `: ${d.title}` : ''}</a></h3>${rows(here.map(n => row(n)))}` : '';
    }).join('')}`,
    lit, tubes, fit: mine, course: cid,
  };
}

const plain = s => s.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt);/g, ' ').replace(/\\[a-z]+|[$\\{}^_]/gi, ' ').toLowerCase();
for (const n of nodes) { n.find = n.n.toLowerCase(); n.body = plain(`${n.t || ''} ${n.s || ''} ${where(n)}`); }
function viewSearch(q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = nodes.map(n => {
    let s = 0;
    for (const w of words) {
      if (n.find.startsWith(w)) s += 6;
      else if (n.find.includes(' ' + w)) s += 5;
      else if (n.find.includes(w)) s += 3;
      else if (n.body.includes(w)) s += 1;
      else return null;
    }
    return { n, s: s + Math.min(degree(n), 20) / 25 };
  }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 30).map(h => h.n);
  const to = n => (linkFrom ? `<li><a class="cg-row" href="#link/${linkFrom.id}/${n.id}">${icon(n.k, strandOf(n))}<b>${n.n}</b><span>${where(n) || 'Big idea'}</span></a></li>` : row(n, where(n) || 'Big idea'));
  return {
    html: hits.length ? `${home}<h3>${hits.length === 30 ? 'Best matches' : `${hits.length} match${hits.length === 1 ? '' : 'es'}`}</h3>${rows(hits.map(to))}`
      : `${home}<p>No idea here matches that. Try fewer letters, or a different name for it.</p>`,
    lit: hits.length ? new Map(hits.map(n => [n, .95])) : null, fit: null,
  };
}

// ---- the 3D picture ---------------------------------------------------------------------------------------------
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
let stage = null;

function buildStage() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const bg = new THREE.Color(tone('bg')), scene = new THREE.Scene();
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 100, 1000);
  const camera = new THREE.PerspectiveCamera(42, 1, 2, 9000);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: true, dampingFactor: .09, minDistance: 25, maxDistance: 3200, autoRotateSpeed: .55, zoomToCursor: true });
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a5f55, 2.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  camera.add(sun); sun.position.set(.6, 1, .8); scene.add(camera);

  // Where everything is, and how big.
  for (const n of nodes) {
    n.pos = new THREE.Vector3(...n.p);
    n.size = isBig(n) ? 6 : (n.k === 'example' ? 2.3 : 2.6) * (.75 + .17 * Math.sqrt(degree(n)));
    n.color = new THREE.Color(tone(strandOf(n)));
  }
  const geo = {
    definition: new THREE.BoxGeometry(1.65, 1.65, 1.65), theorem: new THREE.OctahedronGeometry(1.3),
    example: new THREE.SphereGeometry(1, 20, 14), insight: new THREE.TetrahedronGeometry(1.55), big: new THREE.SphereGeometry(1, 28, 20),
  };
  const kinds = {}, spot = new THREE.Object3D(), mix = new THREE.Color();
  for (const k in geo) {
    const mine = nodes.filter(n => n.k === k);
    const mesh = new THREE.InstancedMesh(geo[k], new THREE.MeshLambertMaterial(), Math.max(mine.length, 1));
    mesh.frustumCulled = false;
    mine.forEach((n, j) => {
      n.slot = j;
      spot.position.copy(n.pos); spot.rotation.set(0, (n.i * 2.4) % 6.28, 0); spot.scale.setScalar(n.size); spot.updateMatrix();
      mesh.setMatrixAt(j, spot.matrix); mesh.setColorAt(j, n.color);
    });
    mesh.count = mine.length;
    kinds[k] = mesh; scene.add(mesh);
  }

  // A soft glow behind each big idea.
  const disc = document.createElement('canvas'); disc.width = disc.height = 64;
  const pen = disc.getContext('2d'), g = pen.createRadialGradient(32, 32, 4, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,240,220,.55)'); g.addColorStop(1, 'rgba(255,240,220,0)');
  pen.fillStyle = g; pen.fillRect(0, 0, 64, 64);
  const glow = new THREE.CanvasTexture(disc);
  const halos = nodes.filter(isBig).map(n => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, fog: false }));
    s.position.copy(n.pos); s.scale.setScalar(26); scene.add(s);
    return [n, s];
  });

  // Every ordinary edge, faint. Big-idea edges appear only when asked for.
  const plainEdges = edges.filter(e => e.t !== 'b'), P = new Float32Array(plainEdges.length * 6), C = new Float32Array(plainEdges.length * 8);
  plainEdges.forEach((e, k) => { e.a.pos.toArray(P, k * 6); e.b.pos.toArray(P, k * 6 + 3); });
  const web = new THREE.BufferGeometry();
  web.setAttribute('position', new THREE.BufferAttribute(P, 3)); web.setAttribute('color', new THREE.BufferAttribute(C, 4));
  const webLines = new THREE.LineSegments(web, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  webLines.frustumCulled = false;
  scene.add(webLines);
  function paintWeb(alpha) {
    plainEdges.forEach((e, k) => {
      for (const [j, n] of [[0, e.a], [1, e.b]]) {
        const o = k * 8 + j * 4;
        C[o] = n.color.r; C[o + 1] = n.color.g; C[o + 2] = n.color.b; C[o + 3] = alpha * (e.t === 'r' ? .6 : 1);
      }
    });
    web.attributes.color.needsUpdate = true;
  }

  // Highlighted connections are solid tubes; "related" ones are a string of beads. Pulses climb from an idea to what it supports.
  const MAX = 900, cream = new THREE.Color(tone('big'));
  const tubeGeo = new THREE.CylinderGeometry(1, 1, 1, 7, 1, true);
  const tubes = new THREE.InstancedMesh(tubeGeo, new THREE.MeshBasicMaterial(), MAX);
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial(), 4000);
  const pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAX);
  for (const m of [tubes, beads, pulses]) { m.count = 0; m.frustumCulled = false; scene.add(m); }
  const UP = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  let running = [], pulseUntil = 0;
  function drawTubes(list) {
    let nt = 0, nb = 0;
    running = [];
    for (const [a, b, t, s] of list) {
      dir.subVectors(b.pos, a.pos);
      const len = dir.length();
      mix.copy(bg).lerp(cream, .15 + .7 * s);
      if (t === 'r' || t === 'b') {
        const gap = t === 'r' ? 3.2 : 5, many = Math.floor(len / gap);
        for (let k = 1; k < many && nb < 4000; k++) {
          spot.position.copy(a.pos).addScaledVector(dir, k / many); spot.quaternion.identity(); spot.scale.setScalar(t === 'r' ? .36 : .24); spot.updateMatrix();
          beads.setMatrixAt(nb, spot.matrix); beads.setColorAt(nb++, mix);
        }
      } else if (nt < MAX) {
        spot.position.copy(a.pos).addScaledVector(dir, .5); spot.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
        const r = (t === 'w' ? .5 : .26) * (.6 + .4 * s); spot.scale.set(r, len, r); spot.updateMatrix();
        tubes.setMatrixAt(nt, spot.matrix); tubes.setColorAt(nt++, mix);
        running.push([a.pos, dir.clone(), (nt * .37) % 1, r]);
      }
    }
    tubes.count = nt; beads.count = nb;
    for (const m of [tubes, beads]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    pulseUntil = running.length ? performance.now() + 14000 : 0;
  }
  function drawPulses(now) {
    if (now > pulseUntil) { pulses.count = 0; return false; }
    running.forEach(([from, d, off, r], k) => {
      const u = (now / 2600 + off) % 1;
      spot.position.copy(from).addScaledVector(d, u); spot.quaternion.identity(); spot.scale.setScalar(r * 2.4 * Math.sin(Math.PI * u) + .01); spot.updateMatrix();
      pulses.setMatrixAt(k, spot.matrix);
    });
    pulses.count = running.length; pulses.instanceMatrix.needsUpdate = true;
    return true;
  }

  // Labels: the ones that matter most get their space first, and nothing overlaps.
  const layer = $('cg-labels'), pool = [], measure = document.createElement('canvas').getContext('2d'), v = new THREE.Vector3();
  const face = getComputedStyle(root).fontFamily;
  const signs = data.courses.filter(c => c.id !== 'big').map(c => {
    const mine = nodes.filter(n => n.c === c.id);
    if (!mine.length) return null;
    const at = mine.reduce((s, n) => s.add(n.pos), new THREE.Vector3()).divideScalar(mine.length);
    at.y = Math.max(...mine.map(n => n.pos.y)) + 11;
    return { course: c.id, pos: at, n: c.title.replace(/ \(.*\)/, '').replace(/^MATH \d+: /, ''), w: 0 };
  }).filter(Boolean);
  let W = 1, H = 1, placed = [];
  function drawLabels() {
    const phone = W < 560, limit = view.lit && !view.keepAll ? 70 : phone ? 16 : 42, want = [];
    for (const n of nodes) {
      const lit = view.lit && !view.keepAll ? view.lit.get(n) : undefined;
      if (view.lit && !view.keepAll && lit === undefined && n !== hover) continue;
      v.copy(n.pos).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02) { n.sx = -1e4; continue; }
      n.sx = (v.x + 1) * W / 2; n.sy = (1 - v.y) * H / 2; n.away = camera.position.distanceTo(n.pos);
      const rank = n === hover ? 0 : n === view.main ? 1 : lit !== undefined ? 3 - lit + n.away / 1e4 : isBig(n) ? 4 : 5 + n.away / (1 + .06 * degree(n)) / 1e3;
      want.push([rank, n]);
    }
    if (!view.lit || view.keepAll) for (const s of signs) {
      v.copy(s.pos).project(camera);
      if (v.z < 1) { s.sx = (v.x + 1) * W / 2; s.sy = (1 - v.y) * H / 2; s.away = camera.position.distanceTo(s.pos); want.push([3.5, s]); }
    }
    want.sort((p, q) => p[0] - q[0]);
    placed = [];
    const far = camera.position.distanceTo(controls.target);
    for (const [, n] of want) {
      if (placed.length >= limit) break;
      const on = n === view.main || n === hover, cls = n.course ? 'course' : on ? 'on' : isBig(n) ? 'big' : '';
      if (!n.w || n.wc !== cls) { measure.font = `${cls === 'on' ? '700 15' : cls === 'course' ? '19' : cls === 'big' ? '14' : '13'}px ${face}`; n.w = measure.measureText(n.n).width + 4; n.wc = cls; }
      const lift = n.course ? 0 : (n.size * H) / (n.away * .77) * .5 + 5;
      const mid = n.sx - n.w / 2, spots = n.course ? [[mid, n.sy - 9]]
        : isBig(n) ? [[mid, n.sy - lift - 19], [mid, n.sy + lift + 1], [n.sx + lift, n.sy - 9], [n.sx - lift - n.w, n.sy - 9]]
          : [[n.sx + lift, n.sy - 9], [n.sx - lift - n.w, n.sy - 9]];
      const clear = ([x, y]) => x > 2 && x + n.w < W - 2 && !placed.some(b => x < b[2] + 6 && x + n.w > b[0] - 6 && y < b[3] + 1 && y + 18 > b[1] - 1);
      const at = spots.find(clear) || (on ? [Math.min(Math.max(mid, 4), Math.max(W - n.w - 4, 4)), n.sy + lift + 2] : null);
      if (!at) continue;
      const box = [at[0], at[1], at[0] + n.w, at[1] + 18, n];
      box.cls = cls;
      box.fade = on ? 1 : view.lit && !view.keepAll ? .55 + .45 * (view.lit.get(n) ?? 1) : n.course ? .95 : isBig(n) ? .9 : Math.min(.92, Math.max(.3, 1.35 - n.away / far * .62));
      placed.push(box);
    }
    while (pool.length < placed.length) pool.push(layer.appendChild(document.createElement('span')));
    pool.forEach((el, k) => {
      const b = placed[k];
      if (!b) { el.style.display = 'none'; return; }
      el.style.display = ''; el.className = b.cls; if (el.textContent !== b[4].n) el.textContent = b[4].n;
      el.style.transform = `translate(${b[0].toFixed(1)}px,${b[1].toFixed(1)}px)`; el.style.opacity = b.fade.toFixed(2);
    });
  }

  // Moving the camera
  let flight = null;
  function fit(list, quick) {
    if (!list || !list.length) return;
    const look = camera.position.clone().sub(controls.target);
    look.y = 0; if (look.lengthSq() < 1) look.set(.35, 0, 1);
    look.normalize().multiplyScalar(Math.cos(.2)); look.y = Math.sin(.2);
    // Center the list as seen from this side, then back up just far enough for all of it (and its labels) to show.
    const right = new THREE.Vector3(look.z, 0, -look.x).normalize(), over = new THREE.Vector3().crossVectors(look, right);
    const axes = [right, over, look], to = new THREE.Vector3();
    for (const a of axes) { const s = list.map(n => n.pos.dot(a)); to.addScaledVector(a, (Math.min(...s) + Math.max(...s)) / 2); }
    if (view.main && list.length > 1 && list.length < 40) to.lerp(view.main.pos, .3);
    const tall = Math.tan(THREE.MathUtils.degToRad(21)) * .8, wide = Math.tan(THREE.MathUtils.degToRad(21)) * camera.aspect * .8;
    let dist = 95;
    for (const n of list) {
      v.subVectors(n.pos, to);
      dist = Math.max(dist, v.dot(look) + Math.max((Math.abs(v.dot(right)) + 6) / wide, (Math.abs(v.dot(over)) + 6) / tall));
    }
    const end = to.clone().addScaledVector(look, Math.min(dist, 3000));
    if (quick) { camera.position.copy(end); controls.target.copy(to); controls.update(); flight = null; } else {
      flight = { t0: performance.now(), ms: 850, p0: camera.position.clone(), q0: controls.target.clone(), p1: end, q1: to };
    }
    wake();
  }

  function paint() {
    const lit = view.keepAll ? null : view.lit;
    for (const n of nodes) {
      const s = lit ? lit.get(n) : 1;
      mix.copy(n.color);
      if (s === undefined) mix.lerp(bg, .91); else if (lit) mix.lerp(bg, .5 * (1 - s));
      if (n === view.main) mix.lerp(cream, .35);
      kinds[n.k].setColorAt(n.slot, mix);
    }
    for (const k in kinds) if (kinds[k].instanceColor) kinds[k].instanceColor.needsUpdate = true;
    for (const [n, s] of halos) s.material.opacity = !lit ? 1 : lit.has(n) ? 1 : .1;
    const thin = Math.min(1, 24 / Math.sqrt(plainEdges.length));     // more edges, fainter edges
    paintWeb((lit ? .035 : .34) * thin);
    drawTubes(view.tubes || []);
    wake();
  }

  // Draw only while something is moving. At most one frame may ever be waiting: moving the camera calls wake() from inside
  // tick(), and scheduling a second frame there doubles the work on every frame until the graphics chip gives up.
  let busyUntil = 0, frame = 0, draws = 0, asleep = false;
  const wake = (ms = 700) => { busyUntil = Math.max(busyUntil, performance.now() + ms); if (!frame && !asleep) frame = requestAnimationFrame(tick); };
  function tick(now) {
    frame = 0;
    if (asleep) return;
    draws++;
    if (flight) {
      const u = Math.min((now - flight.t0) / flight.ms, 1), s = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
      camera.position.lerpVectors(flight.p0, flight.p1, Math.max(s, 0)); controls.target.lerpVectors(flight.q0, flight.q1, Math.max(s, 0));
      if (u >= 1) flight = null;
    }
    controls.update();
    const d = camera.position.distanceTo(controls.target);
    scene.fog.near = d * .85; scene.fog.far = d * 2.6 + 260;
    const pulsing = drawPulses(now);
    renderer.render(scene, camera);
    drawLabels();
    if (!frame && (flight || pulsing || controls.autoRotate || now < busyUntil)) frame = requestAnimationFrame(tick);
  }
  // If the browser takes the graphics chip away, say so, and pick up again when it comes back.
  canvas.addEventListener('webglcontextlost', () => { asleep = true; canvas.style.visibility = layer.style.visibility = 'hidden'; $('cg-lost').hidden = false; });
  canvas.addEventListener('webglcontextrestored', () => {
    asleep = false; canvas.style.visibility = layer.style.visibility = ''; $('cg-lost').hidden = true; paint();
  });
  controls.addEventListener('change', () => wake());
  controls.addEventListener('start', () => { flight = null; spin(false); canvas.classList.add('drag'); });
  controls.addEventListener('end', () => canvas.classList.remove('drag'));

  function size() {
    const r = canvas.parentElement.getBoundingClientRect();
    W = Math.max(r.width, 1); H = Math.max(r.height, 1);
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); wake();
  }
  new ResizeObserver(size).observe(canvas.parentElement);
  size();

  // Pointing at things: the nearest idea within reach of the pointer, or the one whose label is under it.
  let hover = null, down = null;
  function pick(ev) {
    const r = canvas.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
    const label = placed.find(b => x > b[0] && x < b[2] && y > b[1] && y < b[3] && !b[4].course);
    if (label) return label[4];
    let best = null, score = ev.pointerType === 'touch' ? 26 : 17;
    for (const n of nodes) {
      if (view.lit && !view.keepAll && !view.lit.has(n)) { v.copy(n.pos).project(camera); n.sx = (v.x + 1) * W / 2; n.sy = (1 - v.y) * H / 2; n.away = camera.position.distanceTo(n.pos); }
      const d = Math.hypot(n.sx - x, n.sy - y) + (view.lit && !view.keepAll && !view.lit.has(n) ? 9 : 0);
      if (d < score) { score = d; best = n; }
    }
    return best;
  }
  canvas.addEventListener('pointermove', ev => {
    if (ev.buttons) return;
    const n = pick(ev);
    if (n !== hover) { hover = n; canvas.classList.toggle('over', !!n); wake(60); }
  });
  canvas.addEventListener('pointerleave', () => { hover = null; wake(60); });
  canvas.addEventListener('pointerdown', ev => { down = [ev.clientX, ev.clientY]; });
  canvas.addEventListener('pointerup', ev => {
    if (!down || Math.hypot(ev.clientX - down[0], ev.clientY - down[1]) > 6) return;
    const n = pick(ev);
    if (n) location.hash = linkFrom && linkFrom !== n ? `link/${linkFrom.id}/${n.id}` : `idea/${n.id}`;
  });

  function spin(on) {
    controls.autoRotate = on; $('cg-spin').setAttribute('aria-pressed', on); if (on) wake();
  }
  camera.position.set(0, 0, 100); controls.target.set(0, 0, 0);
  return { fit, paint, spin, spinning: () => controls.autoRotate, state: () => ({ draws, placed: placed.length, tubes: tubes.count, beads: beads.count }) };
}

// ---- putting it together ----------------------------------------------------------------------------------------
let view = {}, linkFrom = null, math = Promise.resolve();

function typeset() {
  math = math.then(async () => {
    const mj = window.MathJax;
    if (!mj || !mj.startup || !mj.startup.promise) return;
    await mj.startup.promise;
    mj.typesetClear([panel]);
    await mj.typesetPromise([panel]);
  }).catch(e => console.warn('MathJax:', e));
}

function show(next, { still = false, quick = false } = {}) {
  view = next;
  panel.innerHTML = next.html; panel.scrollTop = 0;
  typeset();
  document.querySelectorAll('.cg-chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.course === next.course));
  if (stage) { stage.paint(); if (!still && next.fit !== null) stage.fit(next.fit || nodes, quick); }
}

function route(first) {
  const [kind, ...rest] = location.hash.slice(1).split('/').map(decodeURIComponent), n = byId.get(rest[0]);
  if (kind !== 'link') linkFrom = null;
  if (search.value) search.value = '';
  const next = kind === 'idea' && n ? viewIdea(n) : kind === 'back' && n ? viewReach(n, 'down') : kind === 'ahead' && n ? viewReach(n, 'up')
    : kind === 'link' && n ? viewLink(n, byId.get(rest[1])) : kind === 'walk' ? viewWalk(rest[0], rest[1])
      : kind === 'day' ? viewDay(rest[0], rest[1]) : kind === 'course' ? viewCourse(rest[0]) : viewHome();
  if (kind === 'link' && rest[1]) linkFrom = null;
  if (kind && stage) stage.spin(false);
  show(next, { quick: first === true });
}

panel.addEventListener('click', ev => {
  const what = ev.target.closest('[data-do]')?.dataset.do;
  const any = nodes.filter(n => !isBig(n)), pickOne = list => list[Math.floor(Math.random() * list.length)];
  if (what === 'surprise') location.hash = `idea/${pickOne(any.filter(n => degree(n) > 2)).id}`;
  if (what === 'random-link' && linkFrom) location.hash = `link/${linkFrom.id}/${pickOne(any.filter(n => n.c !== linkFrom.c)).id}`;
  if (what === 'another') { for (const p of view.path) tired.set(p.e, (tired.get(p.e) || 0) + 1); route(); }
});

let typing = 0;
search.addEventListener('input', () => {
  clearTimeout(typing);
  typing = setTimeout(() => { const q = search.value.trim(); if (q) show(viewSearch(q), { still: true }); else route(); }, 120);
});
search.addEventListener('keydown', ev => {
  if (ev.key === 'Enter') { clearTimeout(typing); if (search.value.trim()) { show(viewSearch(search.value.trim()), { still: true }); panel.querySelector('.cg-row')?.click(); } }
});
document.addEventListener('keydown', ev => {
  if (ev.key === '/' && document.activeElement !== search) { ev.preventDefault(); search.focus(); }
  if (ev.key === 'Escape') { search.value = ''; if (location.hash.length > 1) location.hash = ''; else route(); }
});

$('cg-courses').innerHTML = data.courses.filter(c => c.id !== 'big').map(c =>
  `<button type="button" class="cg-chip" data-course="${c.id}" aria-pressed="false" title="${c.title}"><span class="cg-dot" style="--c:var(--${c.strand})"></span>${c.id}</button>`).join('');
$('cg-courses').addEventListener('click', ev => {
  const c = ev.target.closest('.cg-chip')?.dataset.course;
  if (c) location.hash = view.course === c ? '' : `course/${c}`;
});
const STRAND = { lab: 'Math lab', calculus: 'Calculus and analysis', algebra: 'Algebra', shape: 'Geometry and teaching' };
const inUse = new Set(data.courses.map(c => c.strand));
$('cg-key-body').innerHTML = `<ul>${Object.keys(KIND).map(k => `<li>${icon(k, k === 'big' ? 'big' : 'ink-2')}${KIND[k]}</li>`).join('')}</ul>
  <ul>${Object.keys(STRAND).filter(s => inUse.has(s)).map(s => `<li><span class="cg-dot" style="--c:var(--${s})"></span>${STRAND[s]}</li>`).join('')}</ul>
  <p>Higher ideas rest on the ones below them. The big ideas float on top.</p>`;
if (innerWidth <= 820) $('cg-key').open = false;
$('cg-home').addEventListener('click', () => { if (location.hash.length > 1) location.hash = ''; else { route(); } });
$('cg-spin').addEventListener('click', () => stage && stage.spin(!stage.spinning()));

const top = () => root.style.setProperty('--cg-top', `${Math.round(root.getBoundingClientRect().top + scrollY)}px`);
top(); addEventListener('resize', top);
try { stage = buildStage(); } catch (e) { console.warn(e); $('cg-nogl').hidden = false; document.querySelector('.cg-tools').hidden = true; }
addEventListener('hashchange', route);
route(true);
if (stage && !REDUCED && location.hash.length < 2) stage.spin(true);
window.conceptGraph = { nodes, edges, connect, reach, byId, stage };
