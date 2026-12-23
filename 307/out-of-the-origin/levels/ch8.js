// Chapter 8. Every word is a star. Hear a clue, choose the star, and the sky fills in.
import { Level, THREE, COL, css } from '../common.js';
import { glow, sign, rng } from '../engine.js';
import { WORDS, LINKS, CHAPTERS } from '../words.js';

const HUES = [0xff8a3d, 0xffc857, 0xffa3a3, 0x39c6dc, 0x3ddc97, 0xb79cff, 0x8fb4ff], ROUNDS = 8;
export default class extends Level {
  constructor(g) {
    super(g); this.speed = 13; this.eye = 0; this.flight = true; this.chord = [41, 53, 57, 60, 64]; this.sky = { top: 0x03040d, mid: 0x15173a, bot: 0x03040d, fog: 0x0a0c20, density: 0.0015, aurora: 0.4, stars: 0.8 }; this.start = { pos: new THREE.Vector3(), yaw: 0, pitch: 0.05 };
    this.star = {}; const r = rng(31), by = CHAPTERS.slice(0, 7).map(c => Object.keys(WORDS).filter(w => WORDS[w].ch === c.id));
    by.forEach((ws, k) => ws.forEach((w, i) => { // each chapter is a cluster on a ring around you
      const a = k / 7 * 6.2832, cols = 3, row = Math.floor(i / cols), n = Math.min(cols, ws.length - row * cols), b = a + ((i % cols) - (n - 1) / 2) * 0.27 + (r() - 0.5) * 0.04, h = (row - (Math.ceil(ws.length / cols) - 1) / 2) * -8.5 + (r() - 0.5) * 3 + (i % cols === 1 ? 2.6 : 0), R = 34 + 6 * r();
      const p = new THREE.Vector3(Math.sin(b) * R, h, -Math.cos(b) * R), gl = this.add(glow(HUES[k], 3.4, 0.85)), s = this.add(sign([`*${w}*`], { size: 1.15, billboard: true, bg: null, color: '#f4f1ea' })); gl.position.copy(p); s.position.copy(p).y -= 1.9; this.star[w] = { p, gl, s, hue: HUES[k] };
      this.item({ pos: p, aim: 0.075, when: () => !this.busy, label: () => this.free ? `Read *${w}*` : `Choose *${w}*`, act: () => this.free ? this.read(w) : this.choose(w) });
    }));
    const pos = new Float32Array(LINKS.length * 6), c = new Float32Array(LINKS.length * 6), k = new THREE.Color(); LINKS.forEach(([a, b], i) => { this.star[a].p.toArray(pos, 6 * i); this.star[b].p.toArray(pos, 6 * i + 3); k.set(this.star[a].hue).toArray(c, 6 * i); k.set(this.star[b].hue).toArray(c, 6 * i + 3); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.web = this.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))); this.web.frustumCulled = false; this.lit = [];
    const names = Object.keys(WORDS), pick = []; const byCh = by.map(x => x.slice()); let j = 0; while (pick.length < ROUNDS) { const l = byCh[j++ % 7]; if (l.length) pick.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); } void names; this.list = pick.sort(() => Math.random() - 0.5); this.n = 0; this.misses = 0;
  }
  begin() { this.goal('Every word is here. Look around.'); this.tell('Back in the dark, where you started. But look: every word you learned is a star.', 'I will give you a clue. Find the star it belongs to.'); this.e.wait(1).then(() => this.askNext()); }
  askNext() { const w = this.list[this.n]; this.ui.extra(`<small>Clue ${this.n + 1} of ${ROUNDS}</small>${this.ui.html(WORDS[w].ask)}`); this.goal('Look at the right star and choose it.', ['Turn all the way around: there are seven clusters, one for each chapter.', `It was in chapter ${WORDS[w].ch}, ${CHAPTERS[WORDS[w].ch - 1].name}.`, `The star is *${w}*.`]); }
  choose(w) {
    const want = this.list[this.n]; if (w !== want) { this.misses++; this.s.no(); this.say([`That star is *${w}*. `, ...WORDS[w].def]); return; }
    this.busy = true; this.s.win(); const st = this.star[w]; st.gl.scale.setScalar(7); st.gl.material.opacity = 1; this.lit.push(w); this.ui.extra(''); this.say(WORDS[w].def); const mine = LINKS.filter(l => l.includes(w));
    mine.forEach(([a, b]) => { const p = this.star[w].p, q = this.star[a === w ? b : a].p, g = new THREE.BufferGeometry().setFromPoints([p, p.clone()]), l = this.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: st.hue, transparent: true, opacity: 0.9, depthWrite: false, fog: false }))); l.frustumCulled = false; const e = new THREE.Vector3(); this.e.tween(1.6, x => { e.lerpVectors(p, q, x).toArray(g.attributes.position.array, 3); g.attributes.position.needsUpdate = true; }); });
    this.e.wait(2.6).then(() => { this.busy = false; this.n++; if (this.n < ROUNDS) this.askNext(); else this.bloom(); });
  }
  bloom() {
    this.busy = true; this.g.complete(8); this.s.rush(5, { to: 3000 }); this.s.arp([48, 55, 60, 64, 67, 72, 76, 79, 84, 88], 0.16, { len: 3 }); const u = this.e.sky.u, f = ['top', 'mid', 'bot'].map(k => u[k].value.clone()), t = [0x17306f, 0xf2a273, 0x33305f].map(c => new THREE.Color(c));
    this.e.tween(6, x => { ['top', 'mid', 'bot'].forEach((k, i) => u[k].value.lerpColors(f[i], t[i], x)); u.sun.value = x; u.aur.value = 0.4 + 0.5 * x; this.web.material.opacity = 0.9 * x; for (const w in this.star) this.star[w].gl.scale.setScalar(3.4 + 2.6 * x); }).then(() => { this.busy = false; this.free = true; });
    this.tell('That is all of it. Every one of these words leans on the others.', 'You woke up at the zero vector with nowhere to go. Look at how far you can go now.'); this.goal('Fly anywhere. Choose any star to read it.', []); this.ui.extra('You made it out of the origin.<small>Press Esc for the field guide and the other chapters.</small>'); this.e.wait(14).then(() => this.ui.extra(''));
  }
  read(w) { this.s.word(); this.ui.cards = []; this.ui.card(w); }
  move(pos, d) { pos.add(d); if (pos.length() > 60) pos.setLength(60); }
}
