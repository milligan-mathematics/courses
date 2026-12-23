// The game shell: screens, HUD, saving, and moving between chapters.
import { Engine, toHTML, THREE } from './engine.js';
import { Sound } from './audio.js';
import { WORDS, CHAPTERS } from './words.js';

const $ = id => document.getElementById(id), KEY = 'out-of-the-origin-1', BASE = document.body.dataset.base ?? '';
const save = Object.assign({ done: [], words: [], sound: true, sens: 1, invert: false, gentle: false, all: false }, read());
function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window: play without saving */ } }
const total = Object.keys(WORDS).length, touch = matchMedia('(pointer: coarse)').matches;

const ui = {
  html: t => typeof t === 'string' && t.startsWith('<') ? t : toHTML(t),
  goal(t, hints = []) { $('goal').innerHTML = this.html(t); this.hints = hints; this.hintAt = 0; $('hintbtn').hidden = !hints.length; $('hint').hidden = true; },
  hint() { if (!this.hints?.length) return; const h = this.hints[Math.min(this.hintAt, this.hints.length - 1)]; $('hint').innerHTML = `<b>Hint ${Math.min(this.hintAt + 1, this.hints.length)} of ${this.hints.length}.</b> ` + this.html(h); $('hint').hidden = false; if (this.hintAt < this.hints.length) this.hintAt++; },
  read(h = '') { if (h !== this.lastRead) { $('read').innerHTML = this.lastRead = h; $('read').hidden = !h; } },
  // Subtitles: one line at a time, held long enough to read.
  queue: [], until: 0,
  say(t, { hold = 0, now = true } = {}) { if (now) { this.queue = []; this.until = 0; } for (const x of Array.isArray(t) && t.every(y => typeof y === 'string' || Array.isArray(y)) && t.some(Array.isArray) ? t : [t]) this.queue.push([x, hold]); },
  tick(dt) {
    this.until -= dt; if (this.until > 0) return;
    if (this.queue.length) { const [x, hold] = this.queue.shift(), h = this.html(x); $('say').innerHTML = h; $('say').hidden = false; this.until = hold + Math.max(3.4, h.replace(/<[^>]+>/g, ' ').split(/\s+/).length * 0.36); }
    else $('say').hidden = true;
  },
  prompt(t) { if (t !== this.lastPrompt) { this.lastPrompt = t; $('prompt').innerHTML = t; $('prompt').hidden = !t; } },
  cards: [], shownFor: 0,
  card(id) { this.cards.push(id); if (this.cards.length === 1) this.flip(); },
  flip() { const id = this.cards[0], w = WORDS[id], c = $('card'); this.shownFor = 0; if (!id) { c.hidden = true; return; } c.innerHTML = `<p class="felt">${toHTML(w.felt)}</p><p class="lead">The word for that:</p><h2>${id}</h2><p class="def">${toHTML(w.def)}</p><button type="button" id="cardok">${touch ? 'Got it' : 'Enter: got it'}</button>`; c.hidden = false; c.classList.remove('in'); void c.offsetWidth; c.classList.add('in'); $('cardok').onclick = () => this.nextCard(); },
  nextCard() { this.cards.shift(); this.flip(); },
  map(on) { $('map').hidden = !on; return $('map'); },
  clear() { this.queue = []; this.until = 0; $('say').hidden = true; this.read(''); this.map(false); this.prompt(''); this.goal(''); $('hint').hidden = true; $('extra').hidden = true; },
  extra(h) { $('extra').innerHTML = h || ''; $('extra').hidden = !h; },
};

let engine;
try { engine = new Engine($('view')); } catch (e) { console.warn(e); $('nogl').hidden = false; $('title').hidden = true; }
const sound = new Sound(); sound.on = save.sound;
const game = window.game = {
  engine, ui, sound, save, WORDS, THREE, chapter: 0, busy: false,
  learn(id) { if (!WORDS[id]) throw new Error('no such word: ' + id); if (save.words.includes(id)) { if (this.seen.has(id)) return; } else save.words.push(id); this.seen.add(id); store(); sound.word(); ui.card(id); count(); },
  seen: new Set(),
  async go(n) {
    if (this.busy) return; this.busy = true; const ch = CHAPTERS[n - 1]; $('fade').classList.add('on'); await sleep(500);
    show(null); ui.clear(); ui.cards = []; ui.flip(); this.seen.clear(); $('hud').hidden = false;
    const { default: L } = await import(ch.cls); await document.fonts.ready; const level = new L(this); this.chapter = n; engine.setLevel(level); sound.start(); sound.ambient(level.chord);
    $('chap').textContent = `${n}. ${ch.name}`; $('plate').innerHTML = `<span>Chapter ${n}</span>${ch.name}<small>${ch.tag}</small>`; $('plate').classList.remove('run'); void $('plate').offsetWidth; $('plate').classList.add('run');
    engine.keys.clear(); engine.paused = false; engine.render(); level.begin(); $('fade').classList.remove('on'); this.busy = false;
  },
  complete(n) { if (!save.done.includes(n)) save.done.push(n); store(); },
  finish(n) { // called by a chapter when its last gate opens
    this.complete(n); sound.win(); if (n < CHAPTERS.length) this.go(n + 1); else this.menu('chapters');
  },
  menu(tab = 'pause') { engine.paused = true; engine.unlock(); sound.hush(true); ({ pause: pauseMenu, chapters: chapterMenu, words: wordMenu }[tab])(); },
  resume() { show(null); if (!this.chapter) { show('title'); return; } engine.paused = false; engine.keys.clear(); sound.hush(false); engine.lock(); $('view').focus(); },
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
function show(id) { for (const s of ['title', 'menu']) $(s).hidden = s !== id; if (id) { const f = $(id).querySelector('button.go, button'); f?.focus({ preventScroll: true }); } }
function count() { $('wordbtn').innerHTML = `Field guide <b>${save.words.length}</b>`; }
const open = n => save.all || n === 1 || save.done.includes(n - 1) || save.done.includes(n);

function pauseMenu() {
  $('menu').innerHTML = `<div class="sheet narrow"><h2>Paused</h2><div class="stack"><button class="go" data-a="resume">Keep going</button><button data-a="restart">Restart this chapter</button><button data-a="chapters">Chapters</button><button data-a="words">Field guide</button></div>
    <h3>Controls</h3><p class="keys">${touch ? 'Drag on the left side to move and on the right side to look. Tap the round buttons to use things.' : '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move &nbsp; <kbd>Shift</kbd> faster &nbsp; mouse or arrow keys look<br><kbd>E</kbd> or click: use &nbsp; <kbd>Q</kbd> undo or take away<br><kbd>H</kbd> hint &nbsp; <kbd>L</kbd> field guide &nbsp; <kbd>M</kbd> sound &nbsp; <kbd>Esc</kbd> pause'}</p>
    <h3>Settings</h3><label><input type="checkbox" id="s-sound" ${save.sound ? 'checked' : ''}> Sound</label><label><input type="checkbox" id="s-gentle" ${save.gentle ? 'checked' : ''}> Gentle motion (fewer camera effects)</label><label><input type="checkbox" id="s-inv" ${save.invert ? 'checked' : ''}> Flip up and down when looking</label><label>Look speed <input type="range" id="s-sens" min="0.4" max="2.2" step="0.1" value="${save.sens}"></label></div>`;
  $('s-sound').onchange = e => { save.sound = sound.toggle(e.target.checked); store(); }; $('s-gentle').onchange = e => { save.gentle = engine.gentle = e.target.checked; store(); }; $('s-inv').onchange = e => { save.invert = engine.invert = e.target.checked; store(); }; $('s-sens').oninput = e => { save.sens = engine.sens = +e.target.value; store(); };
  show('menu');
}
function chapterMenu() {
  $('menu').innerHTML = `<div class="sheet"><h2>Chapters</h2><div class="chaps">${CHAPTERS.map(c => `<button data-ch="${c.id}" ${open(c.id) ? '' : 'disabled'} class="${save.done.includes(c.id) ? 'done' : ''}"><span>${c.id}</span><b>${c.name}</b><small>${open(c.id) ? c.tag : 'Finish the chapter before this one'}</small></button>`).join('')}</div>
    <label><input type="checkbox" id="s-all" ${save.all ? 'checked' : ''}> Open every chapter (for teachers, or if you're coming back on another computer)</label><div class="row"><button data-a="back">Back</button><button data-a="reset" class="quiet">Erase my progress</button></div></div>`;
  $('s-all').onchange = e => { save.all = e.target.checked; store(); chapterMenu(); }; show('menu');
}
function wordMenu() {
  const by = CHAPTERS.slice(0, 7).map(c => { const ws = Object.entries(WORDS).filter(([, w]) => w.ch === c.id); return `<section><h3>${c.id}. ${c.name}</h3>${ws.map(([id, w]) => save.words.includes(id) || save.all ? `<details><summary>${id}</summary><p>${toHTML(w.def)}</p><p class="felt">${toHTML(w.felt)}</p><p class="more">Section ${w.sec} &nbsp;·&nbsp; <a href="${BASE}/graph/#idea/${w.idea}" target="_blank" rel="noopener">See it in the concept graph</a></p></details>` : '<p class="blank">Not found yet</p>').join('')}</section>`; }).join('');
  $('menu').innerHTML = `<div class="sheet wide"><h2>Field guide</h2><p>${save.words.length} of ${total} words found. Each one is something you did first and named second.</p><div class="guide">${by}</div><div class="row"><button class="go" data-a="back">Back</button></div></div>`; show('menu');
}
$('menu').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; if (b.dataset.ch) { engine.lock(); game.go(+b.dataset.ch); return; }
  const a = b.dataset.a; if (a === 'resume' || a === 'back') game.resume(); if (a === 'restart') { engine.lock(); game.go(game.chapter); } if (a === 'chapters') chapterMenu(); if (a === 'words') wordMenu();
  if (a === 'reset') { if (b.dataset.sure) { save.done = []; save.words = []; save.all = false; store(); count(); chapterMenu(); } else { b.dataset.sure = 1; b.textContent = 'Click again to erase everything'; } }
});
const next = () => CHAPTERS.find(c => !save.done.includes(c.id))?.id ?? 8;
if (engine) {
  Object.assign(engine, { sens: save.sens, invert: save.invert, gentle: save.gentle });
  $('play').textContent = save.done.length ? `Continue: chapter ${next()}` : 'Wake up';
  $('play').onclick = () => { sound.start(); engine.lock(); game.go(next()); }; $('titlechaps').onclick = () => game.menu('chapters');
  $('wordbtn').onclick = () => game.menu('words'); $('menubtn').onclick = () => game.menu('pause'); $('hintbtn').onclick = () => ui.hint();
  engine.onLockLost = () => { if (!engine.paused && !game.busy) game.menu('pause'); };
  const use = q => { const t = engine.target; if (!t || engine.paused) return; const f = q ? t.actQ : t.act; if (f) f.call(t); };
  engine.onAction = (k) => {
    if (k === 'Escape' || k === 'p') { if (game.busy) return; if (!engine.paused) game.menu('pause'); else if (game.chapter && !$('menu').hidden) game.resume(); return; }
    if (k === 'm') { save.sound = sound.toggle(); store(); return; }
    if (engine.paused) return;
    if (k === 'e' || k === 'click') use(false); else if (k === 'q') use(true); else if (k === 'h') ui.hint(); else if (k === 'l' || k === 'Tab') game.menu('words'); else if (k === 'Enter') ui.nextCard();
  };
  $('btnE').onclick = () => use(false); $('btnQ').onclick = () => use(true); if (touch) document.body.classList.add('touch');
  let last = performance.now(); setInterval(() => { // HUD at 10 frames a second; the picture has its own loop
    const now = performance.now(), dt = Math.min(0.3, (now - last) / 1000); last = now; if (engine.paused) return; ui.tick(dt);
    if (ui.cards.length) { ui.shownFor += dt; if (ui.shownFor > (ui.cards.length > 1 ? 14 : 32)) ui.nextCard(); }
    const t = engine.target, lab = x => typeof x === 'function' ? x() : x; let h = '';
    if (t) { const a = lab(t.label), q = t.actQ && lab(t.labelQ); h = [a && `${touch ? '' : '<kbd>E</kbd> '}${ui.html(a)}`, q && `${touch ? '' : '<kbd>Q</kbd> '}${ui.html(q)}`].filter(Boolean).join('<br>'); }
    ui.prompt(h); $('btnE').classList.toggle('lit', !!t?.act); $('btnQ').hidden = !t?.actQ;
  }, 100);
  count(); $('title').hidden = false; $('play').focus({ preventScroll: true });
  // A quiet sky behind the title.
  const L = { group: new THREE.Group(), items: [], sky: { top: 0x05060f, mid: 0x1b1c46, bot: 0x05060f, aurora: 0.9 }, start: { pos: new THREE.Vector3(), pitch: 0.28 }, move() {}, update() {} }; engine.setLevel(L); engine.paused = true;
  const drift = () => { if (!game.chapter) { engine.p.yaw += 0.0006; requestAnimationFrame(drift); } }; drift(); game.ready = true;
}
