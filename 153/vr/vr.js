// A game in a headset. The chapters, sounds and words come from the live game next door; this file supplies the VR screens. The same file serves every game (see 153/vr/sync.py).
import { toHTML, THREE } from '../toyshop-at-midnight/engine.js';
import { Sound } from '../toyshop-at-midnight/audio.js';
import { WORDS, CHAPTERS, GAME } from '../toyshop-at-midnight/words.js';
import { HeadsetEngine } from './rig.js';
import { Panel } from './panel.js';
import { Stage } from './stage.js';
import { tune, vrText, TITLE } from './chapters.js';

const $ = id => document.getElementById(id), read = (k, d) => { try { return Object.assign(d, JSON.parse(localStorage.getItem(k))); } catch { return d; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } };
const save = read(GAME.key, { done: [], words: [], sound: true, stars: {} }), pref = read('origin-vr-1', { snap: true, shade: true, sound: true }), store = () => { write(GAME.key, save); write('origin-vr-1', pref); }, params = new URLSearchParams(location.search);
const TIER = ['', 'easy', 'medium', 'hard'], stars = s => '★'.repeat(s) + '☆'.repeat(3 - s), plural = (n, a, b = a + 's') => `${n || 'No'} ${n === 1 ? a : b}`, sleep = ms => new Promise(r => setTimeout(r, ms)), LAST = CHAPTERS.length;
save.words = [...new Set(save.words.map(w => GAME.renamed?.[w] ?? w))];

let engine; try { engine = new HeadsetEngine($('view')); } catch (e) { console.warn(e); $('nogl').hidden = false; }
const sound = new Sound(); sound.on = pref.sound;

/* ---------- panels ---------- */
const hud = new Stage(engine), CLEAR = 'rgba(0,0,0,0)'; hud.visible = false;
const goalP = hud.set(new Panel({ width: 470, size: 21, unit: 0.0029, anchor: 'bottom', align: 'center', edge: '#ffc857' }), 0, 16), extraP = hud.set(new Panel({ width: 520, size: 24, unit: 0.0029, anchor: 'bottom', align: 'center', edge: '#ffc857' }), 0, 14), sayP = hud.set(new Panel({ width: 480, size: 22, unit: 0.0029, anchor: 'top', align: 'center', bg: 'rgba(5,6,15,.72)', edge: CLEAR }), 0, -19);
const cardP = hud.set(new Panel({ width: 320, size: 20, unit: 0.0028, bg: '#f7f3ea', edge: '#ffc857', color: '#1b1d2b', head: '#a8480f', soft: '#5b5e70' }), 26, -1), plate = hud.set(new Panel({ width: 600, size: 30, align: 'center', bg: CLEAR, edge: CLEAR }), 0, 2); plate.own = true;
// The slate over the left hand, from the bottom up: the map, the numbers, the goal.
const hand = new THREE.Group(), UNIT = 0.00066; hand.rotation.order = 'YXZ'; const readP = new Panel({ width: 430, size: 19, unit: UNIT, anchor: 'bottom' }), taskP = new Panel({ width: 430, size: 18, unit: UNIT, anchor: 'bottom' });
const mapTex = new THREE.CanvasTexture($('map')), mapP = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17).translate(0, 0.085, 0), new THREE.MeshBasicMaterial({ map: mapTex, transparent: true, depthTest: false, depthWrite: false, fog: false })), mapB = new THREE.Mesh(mapP.geometry, new THREE.MeshBasicMaterial({ color: 0x0a0d1c, transparent: true, opacity: 0.86, depthTest: false, depthWrite: false, fog: false })); mapTex.colorSpace = THREE.SRGBColorSpace; mapP.renderOrder = 1001; mapB.renderOrder = 1000; mapP.visible = mapB.visible = false; hand.add(readP, taskP, mapB, mapP);
const tagP = new Panel({ width: 520, size: 24, anchor: 'top', align: 'center', edge: '#ffc857', order: 1020 }), nearP = new Panel({ width: 420, size: 22, unit: 0.0006, anchor: 'bottom', align: 'center', edge: '#ffc857', order: 1020 }), menuP = new Panel({ width: 600, size: 20, unit: 0.0019, order: 1050 }); // tagP names the thing you point at; nearP, over the right hand, says what the trigger does anywhere

const lab = x => typeof x === 'function' ? x() : x;
const ui = {
  html: t => typeof t === 'string' && t.startsWith('<') ? vrText(t) : toHTML(vrText(t)),
  goalText: '', hints: [], hintAt: 0, goalFor: 0, hintText: '', clue: '',
  goal(t, hints = []) { this.hints = hints; this.hintAt = 0; $('goal').innerHTML = this.goalText = this.html(t); this.seenGoal = $('goal').textContent; this.hintText = ''; this.flash(); },
  flash(s = 9) { goalP.set(this.goalText + (this.hintText ? `<div class="sub">${this.hintText}</div>` : '')); this.goalFor = this.goalText ? s : 0; this.task(); },
  task() { taskP.set(this.goalText ? `<div class="sub">${game.title}</div>${this.clue ? `<p class="g">${this.clue}</p>` : ''}<b>${this.goalText}</b>${this.hintText ? `<div class="sub">${this.hintText}</div>` : this.hints.length ? '<div class="sub">B: hint</div>' : ''}${this.word && !this.hintText && !this.clue ? `<div class="sub"><b class="g">${this.word}:</b> ${toHTML(WORDS[this.word].def)}</div>` : ''}` : ''); }, // the newest word stays here to reread
  hint() { const n = this.hints.length; if (!n) { this.flash(); return; } if (engine.level?.T && this.hintAt < n) engine.level.T.hints++; const i = Math.min(this.hintAt, n - 1); this.hintText = `<b>Hint ${i + 1} of ${n}.</b> ${this.html(this.hints[i])}`; this.hintAt = Math.min(n, this.hintAt + 1); this.flash(16); },
  readHTML: '', lastRead: '', read(h = '') { this.lastRead = h; this.readHTML = h.includes('class="opts"') ? '' : vrText(h); }, // the arches carry their own signs
  queue: [], until: 0,
  say(t, { hold = 0, now = true } = {}) { if (now) { this.queue = []; this.until = 0; } for (const x of Array.isArray(t) && t.every(y => typeof y === 'string' || Array.isArray(y)) && t.some(Array.isArray) ? t : [t]) this.queue.push([x, hold]); },
  cards: [], shownFor: 0,
  card(id) { this.cards.push(id); if (this.cards.length === 1) this.flip(); },
  flip(small = false) { const id = this.cards[0], w = WORDS[id]; if (!small) this.shownFor = 0; cardP.small = small; cardP.set(!id ? '' : small ? `<h2>${id}</h2>` : `<p>${toHTML(w.felt)}</p><p class="lead">The word for that:</p><h2>${id}</h2><p>${toHTML(w.def)}</p><p class="lead">X, or point and pull the trigger: got it</p>`); },
  nextCard() { this.word = this.cards.shift() ?? this.word; this.flip(); this.task(); },
  map(on) { this.mapOn = !!on; return $('map'); },
  extra(h) { extraP.set(vrText(h || '')); this.clue = h && game.level?.n !== undefined ? vrText(h).replace(/<small>.*?<\/small>/g, '') : ''; this.task(); }, prompt() {},
  clear() { this.queue = []; this.until = 0; sayP.set(''); this.read(''); this.map(false); this.cards = []; this.word = null; this.flip(); this.extra(''); this.goal(''); },
  tick(dt) {
    if ($('goal').textContent !== this.seenGoal) { this.seenGoal = $('goal').textContent; this.goalText = this.html(this.seenGoal); this.flash(); } // chapter 1 writes one goal straight onto the page
    this.goalFor -= dt; goalP.visible = this.goalFor > 0 && !extraP.visible && (!engine.target || !!engine.target.always); // out of the way of whatever you are reaching for; the goal is always over the left hand too
    if ((this.until -= dt) <= 0) { if (this.queue.length) { const [x, hold] = this.queue.shift(), h = this.html(x); sayP.set(h); this.until = hold + Math.max(3.6, h.replace(/<[^>]+>/g, ' ').split(/\s+/).length * 0.38); } else sayP.set(''); }
    if (this.cards.length) { this.shownFor += dt; if (this.shownFor > 16 && !cardP.small) this.flip(true); if (this.shownFor > (this.cards.length > 1 ? 16 : 40)) this.nextCard(); }
    if ((this.wait = (this.wait ?? 0) - dt) <= 0) { this.wait = 0.1; readP.set(this.readHTML); if (this.mapOn) mapTex.needsUpdate = true; }
  },
};

const game = window.game = { engine, ui, sound, save, WORDS, THREE, chapter: 0, tier: 0, busy: false, seen: new Set(), title: '', hand, hud, panels: { goalP, extraP, sayP, cardP, readP, taskP, tagP, nearP, menuP, mapP },
  learn(id) { if (!WORDS[id]) throw new Error('no such word: ' + id); if (save.words.includes(id)) { if (this.seen.has(id)) return; } else save.words.push(id); this.seen.add(id); store(); sound.word(); ui.card(id); },
  async go(n, tier = 0) {
    if (this.busy) return; this.busy = true; const ch = CHAPTERS[n - 1]; engine.hold = 1; if (!this.fast) await sleep(350); closeMenu(); ui.clear(); this.seen.clear(); this.done = false; this.result = null;
    const { default: L } = await import(new URL('../toyshop-at-midnight/' + ch.cls.replace('./', ''), import.meta.url)); this.tier = tier; this.title = `${n}. ${ch.name}${tier ? `, practice (${TIER[tier]})` : ''}`; const level = this.level = tune(n, new L(this), engine); this.chapter = n; engine.shake = 0; engine.setLevel(level); sound.start(); sound.ambient(level.chord);
    plate.set(`<div class="soft">${tier ? `Practice: ${TIER[tier]}` : `Chapter ${n}`}</div><h2>${ch.name}</h2><div class="sub">${tier ? 'Five puzzles' : ch.tag}</div>`); this.plateFor = 4.5; engine.paused = false; level.begin(); if (!tier && this.at && typeof level[this.at] === 'function') { level[this.at](); this.at = null; } engine.hold = 0; this.busy = false;
  },
  complete(n) { if (!save.done.includes(n)) save.done.push(n); store(); },
  finish(n) { this.complete(n); sound.win(); if (n < LAST) this.go(n + 1); else openMenu('chapters'); },
  progress(L) { this.title = `${CHAPTERS[this.chapter - 1]?.id ?? ''}. ${CHAPTERS[this.chapter - 1]?.name ?? ''}, practice (${TIER[L.tier]}): ${L.T.k} of ${L.T.of}`; ui.task(); },
  async blink(fn) { engine.hold = 1; await sleep(this.fast ? 5 : 260); engine.newScene(); fn(); engine.hold = 0; },
  practiced(L) { const n = this.chapter, t = L.tier, off = L.T.slips + L.T.hints, s = off === 0 ? 3 : off <= 3 ? 2 : 1, key = `${n}-${t}`; save.stars[key] = Math.max(save.stars[key] ?? 0, s); store(); sound.win(); this.result = { n, t, s, slips: L.T.slips, hints: L.T.hints }; openMenu('result'); },
  menu(k) { openMenu(k === 'words' ? 'words' : k === 'chapters' ? 'chapters' : 'pause'); },
};

/* ---------- menus ---------- */
const HOW = '<p><b class="g">Left stick</b> move &nbsp; <b class="g">Right stick</b> turn</p><p><b class="g">Right trigger</b> use or raise what you point at</p><p><b class="g">Left trigger</b> lower it, or take it back (hold either one to keep going)</p><p><b class="g">B</b> hint &nbsp; <b class="g">X</b> put a word card away</p><p><b class="g">Y</b> menu &nbsp; <b class="g">Grip</b> go faster</p>';
const upto = () => CHAPTERS.find(c => !save.done.includes(c.id))?.id ?? 1, BACK = { id: 'pause', label: 'Back' }, foundWords = () => Object.keys(WORDS).filter(w => save.words.includes(w)), PAGE = 16; let wpage = 0;
const MENUS = {
  hello: () => [`<h2>${TITLE}</h2>` + HOW + '<p class="soft">Sitting or standing both work. Point at a button and pull the trigger.</p>', [{ id: `go:${upto()}`, label: save.done.length ? `Continue: chapter ${upto()}` : GAME.begin ?? 'Wake up', go: true }, { id: 'chapters', label: 'Chapters' }]],
  pause: () => ['<h2>Paused</h2>' + HOW + `<p class="soft">${engine.rate()} frames a second</p>`, [{ id: 'resume', label: 'Keep going', go: true }, { id: `go:${game.chapter}:${game.tier}`, label: 'Restart' }, { id: 'chapters', label: 'Chapters' }, { id: 'words', label: `Field guide (${foundWords().length})` }, { id: 'center', label: 'Reset my height and place' }, { id: 'snap', label: `Turning: ${pref.snap ? 'in steps' : 'smooth'}` }, { id: 'shade', label: `Edges darken: ${pref.shade ? 'on' : 'off'}` }, { id: 'sound', label: `Sound: ${pref.sound ? 'on' : 'off'}` }, { id: 'leave', label: 'Leave VR' }]],
  chapters: () => ['<h2>Chapters</h2><p class="soft">All of them are open in VR.</p>', [...CHAPTERS.map(c => ({ id: `ch:${c.id}`, label: `${save.done.includes(c.id) ? '✓ ' : ''}${c.id}. ${c.name}` })), BACK]],
  ch: a => { const c = CHAPTERS[a - 1]; return [`<h2>${c.id}. ${c.name}</h2><p class="soft">${c.tag}</p>`, [{ id: `go:${a}`, label: 'Play the chapter', go: true }, ...(c.solo ? [] : [1, 2, 3].map(t => ({ id: `go:${a}:${t}`, label: `Practice, ${TIER[t]} ${stars(save.stars[`${a}-${t}`] ?? 0)}` }))), { id: 'chapters', label: 'Back' }]]; },
  words: () => { const w = foundWords(), n = Math.max(1, Math.ceil(w.length / PAGE)); wpage %= n; return [`<h2>Field guide</h2><p class="soft">${w.length} of ${Object.keys(WORDS).length} words found.</p>`, [...w.slice(wpage * PAGE, wpage * PAGE + PAGE).map(x => ({ id: `word:${x}`, label: x })), ...(n > 1 ? [{ id: 'more', label: `More (page ${wpage + 1} of ${n})` }] : []), BACK]]; },
  word: x => [`<h2>${x}</h2><p>${toHTML(WORDS[x].def)}</p><p class="soft">${toHTML(WORDS[x].felt)}</p><p class="soft">${GAME.sec} ${WORDS[x].sec}, chapter ${WORDS[x].ch}</p>`, [{ id: 'words', label: 'Back' }]],
  result: () => { const { n, t, s, slips, hints } = game.result; return [`<h2>${CHAPTERS[n - 1].name}</h2><h2 class="g">${stars(s)}</h2><p>${s === 3 ? 'Five for five, with no wrong tries and no hints.' : `${plural(slips, 'wrong try', 'wrong tries')} and ${plural(hints, 'hint')}. ${s === 2 ? 'None at all earns three stars.' : 'Try again for more stars. The puzzles will be new.'}`}</p>`, [...(t < 3 ? [{ id: `go:${n}:${t + 1}`, label: `Practice: ${TIER[t + 1]}`, go: true }] : []), { id: `go:${n}:${t}`, label: 'Five more at this level' }, { id: 'chapters', label: 'Chapters' }]]; },
};
let menu = null, arg = null;
function openMenu(kind, a = null) { const was = menu; menu = kind; arg = a; engine.paused = true; sound.hush(true); hud.visible = hand.visible = tagP.visible = nearP.visible = false; menuP.o.cols = ['hello', 'ch', 'word', 'result'].includes(kind) ? 1 : 2; const [h, b] = MENUS[kind](a), stuck = !game.chapter || game.result; menuP.set(h, b.map(x => x.id === 'pause' && stuck ? { ...x, id: game.result ? 'result' : 'hello' } : x)); if (!was) { const y = engine.headYaw; menuP.position.copy(engine.hp).add(new THREE.Vector3(-Math.sin(y) * 1.5, -0.06, -Math.cos(y) * 1.5)); menuP.rotation.set(0, y, 0); } }
function closeMenu() { menu = null; menuP.set(''); hud.visible = hand.visible = true; hud.empty = true; sound.hush(false); }
function choose(id) {
  engine.buzz('right', 0.5, 40); sound.note(74, { len: 0.3, vol: 0.12 }); const [k, a, b] = id.split(':');
  if (k === 'go') { game.go(+a, +(b ?? 0)); return; } if (k === 'more') { wpage++; openMenu('words'); return; } if (MENUS[k]) { openMenu(k, k === 'ch' ? +a : a); return; }
  if (k === 'resume') { closeMenu(); engine.paused = false; } if (k === 'leave') engine.session()?.end(); if (k === 'center') engine.recenter(true);
  if (k === 'snap' || k === 'shade') { pref[k] = engine.set[k] = !pref[k]; store(); openMenu('pause'); } if (k === 'sound') { pref.sound = sound.toggle(); if (pref.sound) sound.hush(true); store(); openMenu('pause'); }
}

/* ---------- every frame in the headset ---------- */
const caster = new THREE.Raycaster(), v = new THREE.Vector3(), held = { it: null, k: null, t: 0 };
function hits(p) { const r = engine.ray(); if (!r || !p.visible) return null; p.updateWorldMatrix(true, false); caster.ray.copy(r); return caster.intersectObject(p, false)[0] ?? null; }
function use(q) { const t = engine.target, f = q ? t?.actQ : t?.act; if (!f || engine.paused) return; engine.buzz(q ? 'left' : 'right', 0.6, 45); f.call(t); }
const stack = (p, y, gap = 0.006) => { p.position.y = y; return p.visible ? y + p.h * p.unit + gap : y; };
function frame(dt) {
  const e = engine, m = menu && hits(menuP), t0 = e.target, lit = m || (t0 && !t0.always); e.beam.visible = !!e.hands.right; e.beam.scale.z = m ? m.distance : lit ? 2.6 : 1.4; e.beam.material.color.set(lit ? 0xffc857 : 0xf4f1ea); e.beam.material.opacity = lit ? 0.9 : 0.4;
  if (menu) { if (menuP.aim(m?.uv) && menuP.hot) e.buzz('right', 0.2, 20); return; }
  if (e.paused) return; ui.tick(dt);
  // Holding a trigger keeps turning a dial: anything that goes both ways, as long as you stay on it.
  const k = e.pressed; if (!k || !t0?.act || !t0.actQ || t0.once || t0 !== held.it || k !== held.k) Object.assign(held, { it: t0, k, t: 0 }); else if ((held.t += dt) > 0.55) { held.t -= 0.11; use(k === 'left'); }
  hud.tick(dt, sayP.visible || goalP.visible || cardP.visible || extraP.visible || game.plateFor > 0);
  const g = e.level.gateObj ?? e.level.gate; // at the arches: the word card moves to the left hand so it hides none of them, and the light of the last step must not fill both eyes with white
  if (g?.arches) { if (ui.cards.length && e.p.pos.distanceTo(g.G.position) < 17) { cardP.visible = false; if (ui.word !== ui.cards[0]) { ui.word = ui.cards[0]; ui.task(); } } for (const a of g.arches) if (a.l.scale.x > 9) a.l.material.opacity = Math.min(1, (9 / a.l.scale.x) ** 1.5); }
  if (game.plateFor > 0) { game.plateFor -= dt; plate.material.opacity = Math.min(1, game.plateFor); if (game.plateFor <= 0) plate.set(''); }
  const l = e.hands.left; hand.visible = !!l?.grip.visible; if (hand.visible) { hand.position.copy(l.grip.position); hand.position.y += 0.075; v.copy(e.hp).sub(hand.position); hand.rotation.set(-Math.atan2(v.y, Math.hypot(v.x, v.z)), Math.atan2(v.x, v.z), 0); mapP.visible = mapB.visible = !!ui.mapOn; let y = ui.mapOn ? 0.176 : 0; y = stack(readP, y); stack(taskP, y); }
  // What the triggers would do: under the thing itself, or over the right hand when it works anywhere.
  const t = e.target, a = t && lab(t.label), q = t?.actQ && lab(t.labelQ), both = a && q, says = [a && `<b class="g">${both ? 'Right trigger' : 'Trigger'}:</b> ${ui.html(a)}`, q && `<b class="g">Left trigger:</b> ${ui.html(q)}`].filter(Boolean).join('<br>'); const spot = t && !t.always && (typeof t.pos === 'function' ? t.pos() : t.pos), here = t && (t.always || spot.distanceTo(e.head) < 1.2); tagP.set(t && !here ? says : ''); nearP.set(here ? says : '');
  if (tagP.visible) { tagP.position.copy(spot); const far = tagP.position.distanceTo(e.head); tagP.position.y -= t.aim ? far * 0.07 : 0.34; tagP.size(tagP.position.distanceTo(e.head) / 2.4).face(e.head); }
  const r = e.hands.right; if (nearP.visible && r?.grip.visible) { nearP.position.copy(r.grip.position); nearP.position.y += 0.09; nearP.face(e.hp); } else nearP.visible = false;
  if (!Object.keys(e.hands).length) { game.lonely = (game.lonely ?? 0) + dt; if (game.lonely > 4) { game.lonely = -20; ui.say('Pick up the two controllers to go on.'); } } else game.lonely = 0;
}

if (engine) {
  engine.set.snap = pref.snap; engine.set.shade = pref.shade; engine.rig.add(hud, hand, menuP, nearP); engine.scene.add(tagP); engine.onFrame = frame; engine.busyPointer = () => !menu && cardP.visible && hits(cardP);
  engine.onPress = (b, h) => {
    if (menu) { if (b === 'trigger' || b === 'A') { if (menuP.hot) choose(menuP.hot); } else if (b === 'Y' && menu !== 'hello' && game.chapter && !game.result) choose('resume'); return; }
    if (engine.paused || game.busy) return; if (b === 'Y') { openMenu('pause'); return; } if (b === 'B') { ui.hint(); return; } if (b === 'X') { ui.nextCard(); return; }
    if (h === 'right' && engine.busyPointer()) { ui.nextCard(); engine.buzz('right', 0.4, 30); return; } const t = engine.target; use(h === 'left' && !!t?.actQ);
  };
  engine.onAction = k => { if (engine.paused || !engine.live) return; if (k === 'e') use(false); else if (k === 'q') use(true); else if (k === 'h') ui.hint(); else if (k === 'Enter') ui.nextCard(); }; // a keyboard works too
  const no = sound.no.bind(sound); sound.no = (...a) => { no(...a); engine.buzz('right', 0.8, 220); engine.buzz('left', 0.8, 220); };
  // A quiet sky for the welcome.
  engine.setLevel({ group: new THREE.Group(), items: [], sky: { top: 0x05060f, mid: 0x1b1c46, bot: 0x05060f, aurora: 0.9 }, start: { pos: new THREE.Vector3(), pitch: 0.28 }, move() {}, update() {} }); engine.paused = true;
  game.at = params.get('at');
  engine.onReady = () => { const n = +params.get('ch'); if (!game.chapter && n && CHAPTERS[n - 1]) openMenu('ch', n); else openMenu(game.result ? 'result' : game.chapter ? 'pause' : 'hello'); };
  engine.renderer.xr.addEventListener('sessionend', () => { engine.paused = true; menuP.set(''); menuP.visible = hud.visible = hand.visible = tagP.visible = nearP.visible = false; menu = null; sound.hush(true); $('title').hidden = false; $('enter').textContent = game.chapter ? 'Go back in' : 'Enter VR'; });

  const ok = await Promise.resolve(navigator.xr?.isSessionSupported?.('immersive-vr')).catch(() => false);
  $('enter').hidden = !ok; $('nope').hidden = !!ok; $('wait').hidden = true;
  $('enter').onclick = async () => {
    $('enter').disabled = true; $('oops').hidden = true; sound.start();
    try { await Promise.all([500, 600, 700, 800].map(w => document.fonts.load(`${w} 20px "Libre Franklin"`))); } catch { /* the backup font is fine */ }
    try { const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] }); $('title').hidden = true; await engine.renderer.xr.setSession(s); }
    catch (e) { console.warn(e); $('oops').hidden = false; $('oops').textContent = 'The headset did not start VR (' + (e.message || e.name) + '). Try the button again, or reload the page.'; $('title').hidden = false; }
    $('enter').disabled = false;
  };
  game.ready = true;
}
