// Out of the Origin, chapter 1, in a headset. The chapter, sounds and words come from the live game; this file supplies the VR screens.
import { toHTML, THREE } from '../out-of-the-origin/engine.js';
import { Sound } from '../out-of-the-origin/audio.js';
import { WORDS } from '../out-of-the-origin/words.js';
import { HeadsetEngine } from './rig.js';
import { Panel } from './panel.js';

const $ = id => document.getElementById(id), KEY = 'origin-vr-1', params = new URLSearchParams(location.search);
const save = Object.assign({ snap: true, shade: true, sound: true }, (() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } })());
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window */ } };

// The chapter talks about keys. Say it in thumbsticks and triggers instead.
const SAY = [[/Press W, A, S or D\./, 'Push the left thumbstick.'], [/Look for the orange arrow and press E\./, 'Point at the orange arrow with your right hand and pull the trigger.'], [/Walk forward with W\./, 'Push the left stick forward.'], [/Then try to walk\./, 'Then try to walk with the left stick.'],
  [/Watch the numbers at the bottom left as you walk\./, 'Watch the numbers over your left hand as you move.'], [/hold W\b/, 'push the left stick forward'], [/Look where you want to go and walk that way\./, 'Look where you want to go and push the left stick forward.']];
const vr = t => typeof t === 'string' ? SAY.reduce((s, [a, b]) => s.replace(a, b), t) : Array.isArray(t) ? t.map(vr) : t;

let engine; try { engine = new HeadsetEngine($('view')); } catch (e) { console.warn(e); $('nogl').hidden = false; }
const sound = new Sound(); sound.on = save.sound;

/* ---------- panels ---------- */
const hud = new THREE.Group(); hud.rotation.order = 'YXZ'; hud.visible = false; // drifts along with the player's gaze, a moment behind
const R = 2, place = (p, side, up) => { const a = side * Math.PI / 180, y = R * Math.tan(up * Math.PI / 180); p.position.set(R * Math.sin(a), y, -R * Math.cos(a)); p.rotation.set(-Math.atan2(-y, R), -a, 0); hud.add(p); return p; };
const goalP = place(new Panel({ width: 500, size: 21, unit: 0.0024, anchor: 'bottom', align: 'center', edge: '#ffc857' }), 0, 17), sayP = place(new Panel({ width: 520, size: 23, unit: 0.0024, anchor: 'top', align: 'center', bg: 'rgba(5,6,15,.72)', edge: 'rgba(0,0,0,0)' }), 0, -23);
const cardP = place(new Panel({ width: 320, size: 19, bg: '#f7f3ea', edge: '#ffc857', color: '#1b1d2b', head: '#a8480f', soft: '#5b5e70' }), 31, 0), plate = place(new Panel({ width: 600, size: 30, align: 'center', bg: 'rgba(0,0,0,0)', edge: 'rgba(0,0,0,0)' }), 0, 3);
const hand = new THREE.Group(); hand.rotation.order = 'YXZ'; const readP = new Panel({ width: 430, size: 19, unit: 0.00062, anchor: 'bottom' }), taskP = new Panel({ width: 430, size: 18, unit: 0.00062, anchor: 'bottom' }); hand.add(readP, taskP);
const tagP = new Panel({ width: 520, size: 24, anchor: 'top', align: 'center', edge: '#ffc857', order: 1020 }), menuP = new Panel({ width: 520, size: 20, unit: 0.0019, order: 1050 });

const ui = {
  html: t => typeof t === 'string' && t.startsWith('<') ? t : toHTML(vr(t)),
  goalText: '', hints: [], hintAt: 0, goalFor: 0,
  goal(t, hints = []) { this.hints = hints; this.hintAt = 0; $('goal').innerHTML = this.goalText = this.html(t); this.seenGoal = $('goal').textContent; this.hintText = ''; this.flash(); },
  flash(s = 9) { goalP.set(this.goalText + (this.hintText ? `<div class="sub">${this.hintText}</div>` : '')); this.goalFor = this.goalText ? s : 0; this.task(); },
  task() { taskP.set(this.goalText ? `<b>${this.goalText}</b>${this.hintText ? `<div class="sub">${this.hintText}</div>` : this.hints.length ? '<div class="sub">B: hint</div>' : ''}` : ''); },
  hint() { const n = this.hints.length; if (!n) { this.flash(); return; } const i = Math.min(this.hintAt, n - 1); this.hintText = `<b>Hint ${i + 1} of ${n}.</b> ${this.html(this.hints[i])}`; this.hintAt = Math.min(n, this.hintAt + 1); this.flash(16); },
  readHTML: '', read(h = '') { this.readHTML = h.includes('class="opts"') ? '' : h; }, // the arches carry their own signs
  queue: [], until: 0,
  say(t, { hold = 0, now = true } = {}) { if (now) { this.queue = []; this.until = 0; } this.queue.push([t, hold]); },
  cards: [], shownFor: 0,
  card(id) { this.cards.push(id); if (this.cards.length === 1) this.flip(); },
  flip(small = false) { const id = this.cards[0], w = WORDS[id]; if (!small) this.shownFor = 0; cardP.small = small; cardP.set(!id ? '' : small ? `<h2>${id}</h2>` : `<p>${toHTML(w.felt)}</p><p class="lead">The word for that:</p><h2>${id}</h2><p>${toHTML(w.def)}</p><p class="lead">X, or point and pull the trigger: got it</p>`); },
  nextCard() { this.cards.shift(); this.flip(); },
  prompt() {}, map() { return $('map'); }, extra() {},
  clear() { this.queue = []; this.until = 0; sayP.set(''); this.read(''); this.cards = []; this.flip(); this.goal(''); },
  tick(dt) {
    if ($('goal').textContent !== this.seenGoal) { this.seenGoal = $('goal').textContent; this.goalText = this.html(this.seenGoal); this.flash(); } // chapter 1 writes one goal straight onto the page
    this.goalFor -= dt; goalP.visible = this.goalFor > 0 && !engine.target; // out of the way of whatever you are reaching for; the goal is always over the left hand too
    if ((this.until -= dt) <= 0) { if (this.queue.length) { const [x, hold] = this.queue.shift(), h = this.html(x); sayP.set(h); this.until = hold + Math.max(3.6, h.replace(/<[^>]+>/g, ' ').split(/\s+/).length * 0.38); } else sayP.set(''); }
    if (this.cards.length) { this.shownFor += dt; if (this.shownFor > 16 && !cardP.small) this.flip(true); if (this.shownFor > (this.cards.length > 1 ? 16 : 40)) this.nextCard(); }
    if ((this.wait = (this.wait ?? 0) - dt) <= 0) { this.wait = 0.1; readP.set(this.readHTML); }
  },
};

const game = window.game = { engine, ui, sound, save, WORDS, THREE, chapter: 0, tier: 0, seen: new Set(), hand, hud, panels: { goalP, sayP, cardP, readP, taskP, tagP, menuP },
  learn(id) { if (this.seen.has(id)) return; this.seen.add(id); sound.word(); ui.card(id); },
  async start() {
    closeMenu(); ui.clear(); this.seen.clear(); this.done = false; const { default: Chapter } = await import('../out-of-the-origin/levels/ch1.js'), L = new Chapter(this); L.speed = 5; this.chapter = 1; engine.setLevel(L); sound.ambient(L.chord); engine.paused = false; L.begin();
    plate.set('<div class="soft">Chapter 1</div><h2>The Origin</h2>'); this.plateFor = 4.5; if (params.has('at') && typeof L[params.get('at')] === 'function') L[params.get('at')]();
  },
  finish() { this.done = true; sound.win(); ui.clear(); engine.setLevel(quiet()); openMenu('end', this.seen.size); },
};

// A quiet sky, for the welcome and the end.
const quiet = () => ({ group: new THREE.Group(), items: [], sky: { top: 0x05060f, mid: 0x1b1c46, bot: 0x05060f, aurora: 0.9 }, start: { pos: new THREE.Vector3(), pitch: 0.28 }, move() {}, update() {} });

/* ---------- menus ---------- */
const HOW = '<p><b class="g">Left stick</b> move &nbsp; <b class="g">Right stick</b> turn</p><p><b class="g">Right trigger</b> take what you point at</p><p><b class="g">B</b> hint &nbsp; <b class="g">X</b> put a word card away</p><p><b class="g">Y</b> menu &nbsp; <b class="g">Grip</b> go faster</p>';
const MENUS = {
  hello: () => ['<h2>Out of the Origin</h2><p class="soft">Chapter 1, in VR. A test.</p>' + HOW + '<p class="soft">Sitting or standing both work. Point at the button and pull the trigger.</p>', [{ id: 'start', label: 'Wake up', go: true }]],
  pause: () => ['<h2>Paused</h2>' + HOW + `<p class="soft">${engine.rate()} frames a second</p>`, [{ id: 'resume', label: 'Keep going', go: true }, ...toggles(), { id: 'center', label: 'Reset my height and position' }, { id: 'start', label: 'Restart the chapter' }, { id: 'leave', label: 'Leave VR' }]],
  end: n => [`<h2>You are out of the origin.</h2><p>You found ${n} words in chapter 1, and that is the end of the VR test.</p><p class="soft">It ran at ${engine.rate()} frames a second.</p>`, [{ id: 'start', label: 'Play it again', go: true }, { id: 'leave', label: 'Leave VR' }]],
};
const toggles = () => [{ id: 'snap', label: `Turning: ${save.snap ? 'in steps' : 'smooth'}` }, { id: 'shade', label: `Darken the edges when moving: ${save.shade ? 'on' : 'off'}` }, { id: 'sound', label: `Sound: ${save.sound ? 'on' : 'off'}` }];
let menu = null;
function openMenu(kind, arg) { menu = kind; engine.paused = true; sound.hush(true); hud.visible = hand.visible = tagP.visible = false; menuP.arg = arg; menuP.hot = null; menuP.set(...MENUS[kind](arg)); const y = engine.headYaw, d = 1.5; menuP.position.copy(engine.hp).add(new THREE.Vector3(-Math.sin(y) * d, -0.08, -Math.cos(y) * d)); menuP.rotation.set(0, y, 0); }
function closeMenu() { menu = null; menuP.set(''); menuP.visible = false; hud.visible = hand.visible = true; hud.rotation.set(0, engine.headYaw, 0); sound.hush(false); }
function choose(id) {
  engine.buzz('right', 0.5, 40); sound.note(74, { len: 0.3, vol: 0.12 });
  if (id === 'start') game.start(); if (id === 'resume') { closeMenu(); engine.paused = false; } if (id === 'leave') engine.session()?.end(); if (id === 'center') engine.recenter(true);
  if (id === 'snap' || id === 'shade') { save[id] = engine.set[id] = !save[id]; store(); } if (id === 'sound') { save.sound = sound.toggle(); if (save.sound) sound.hush(true); store(); }
  if (menu && ['snap', 'shade', 'sound'].includes(id)) menuP.set(...MENUS[menu](menuP.arg));
}

/* ---------- every frame in the headset ---------- */
const caster = new THREE.Raycaster(), v = new THREE.Vector3();
function hits(p) { const r = engine.ray(); if (!r || !p.visible) return null; p.updateWorldMatrix(true, false); caster.ray.copy(r); return caster.intersectObject(p, false)[0] ?? null; }
function frame(dt) {
  const e = engine, m = menu && hits(menuP); e.beam.visible = !!e.hands.right; e.beam.scale.z = m ? m.distance : e.target ? 2.6 : 1.4; e.beam.material.color.set(m || e.target ? 0xffc857 : 0xf4f1ea); e.beam.material.opacity = m || e.target ? 0.9 : 0.4;
  if (menu) { if (menuP.aim(m?.uv) && menuP.hot) e.buzz('right', 0.2, 20); return; }
  if (e.paused) return; ui.tick(dt);
  // The floating words follow the gaze once it has wandered off, and stop when they are back in front.
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), dy = wrap(e.headYaw - hud.rotation.y), up = THREE.MathUtils.clamp(e.headPitch, -0.35, 0.9), dp = up - hud.rotation.x;
  if (Math.abs(dy) > 0.42) game.chase = true; if (Math.abs(dy) < 0.05) game.chase = false; if (Math.abs(dp) > 0.36) game.chaseUp = true; if (Math.abs(dp) < 0.05) game.chaseUp = false;
  const k = 1 - Math.exp(-dt * 4); if (game.chase) hud.rotation.y += dy * k; if (game.chaseUp) hud.rotation.x += dp * k; hud.position.copy(e.hp);
  const g = e.level.gate; // at the arches: fold the word card so it hides none of them, and keep the light of the last step from filling both eyes with white
  if (g) { if (ui.cards.length && !cardP.small && e.p.pos.distanceTo(g.G.position) < 17) ui.flip(true); for (const a of g.arches) if (a.l.scale.x > 9) a.l.material.opacity = Math.min(1, (9 / a.l.scale.x) ** 1.5); }
  if (game.plateFor > 0) { game.plateFor -= dt; plate.material.opacity = Math.min(1, game.plateFor); if (game.plateFor <= 0) plate.set(''); }
  // The slate over the left hand: goal on top, your coordinates below.
  const l = e.hands.left; hand.visible = !!l?.grip.visible; if (hand.visible) { hand.position.copy(l.grip.position); hand.position.y += 0.075; v.copy(e.hp).sub(hand.position); hand.rotation.set(-Math.atan2(v.y, Math.hypot(v.x, v.z)), Math.atan2(v.x, v.z), 0); taskP.position.y = readP.visible ? readP.h * readP.unit + 0.006 : 0; }
  // What the trigger would do, written under the thing itself.
  const t = e.target, lab = t && (typeof t.label === 'function' ? t.label() : t.label); tagP.set(lab ? `<b class="g">Trigger:</b> ${ui.html(lab)}` : '');
  if (lab) { tagP.position.copy(typeof t.pos === 'function' ? t.pos() : t.pos); tagP.position.y -= 0.34; tagP.size(tagP.position.distanceTo(e.head) / 2.4).face(e.head); }
  if (!Object.keys(e.hands).length) { game.lonely = (game.lonely ?? 0) + dt; if (game.lonely > 4) { game.lonely = -20; ui.say('This test needs the two controllers. Pick them up to go on.'); } } else game.lonely = 0;
}

if (engine) {
  engine.set.snap = save.snap; engine.set.shade = save.shade; engine.rig.add(hud, hand, menuP); engine.scene.add(tagP); engine.onFrame = frame; engine.busyPointer = () => !menu && cardP.visible && hits(cardP);
  engine.onPress = (b, h) => {
    if (menu) { if (b === 'trigger' || b === 'A') { if (menuP.hot) choose(menuP.hot); } else if (b === 'Y' && menu === 'pause') choose('resume'); return; }
    if (engine.paused) return; if (b === 'Y') { openMenu('pause'); return; } if (b === 'B') { ui.hint(); return; } if (b === 'X') { ui.nextCard(); return; }
    if (h === 'right' && engine.busyPointer()) { ui.nextCard(); engine.buzz('right', 0.4, 30); return; } const t = engine.target; if (t?.act) { engine.buzz('right', 0.7, 60); t.act(); }
  };
  const no = sound.no.bind(sound); sound.no = (...a) => { no(...a); engine.buzz('right', 0.8, 220); engine.buzz('left', 0.8, 220); };
  engine.setLevel(quiet()); engine.paused = true;
  engine.onReady = () => { if (game.chapter && !game.done) openMenu('pause'); else openMenu('hello'); };
  engine.renderer.xr.addEventListener('sessionend', () => { engine.paused = true; menuP.visible = hud.visible = hand.visible = tagP.visible = false; menu = null; sound.hush(true); $('title').hidden = false; $('enter').textContent = game.chapter && !game.done ? 'Go back in' : 'Enter VR'; });

  const ok = await navigator.xr?.isSessionSupported?.('immersive-vr').catch(() => false);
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
