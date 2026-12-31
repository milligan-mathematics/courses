// The whiteboard. B opens it over the world, next to the numbers; when you close it, it stands behind you with your work on it.
import { THREE, bake, merge, solid, at, drawText, measureText } from './engine.js';
import { isTouch } from './touch.js';

const W = 1600, H = 1000, INK = ['#1b1d2b', '#c2500a', '#0b7285'], SIZE = 38, $ = id => document.getElementById(id);

// "*x* = [0.8 0.3; 0.2 0.7]" becomes text and a matrix, in the same token form the signs use.
export function parse(s) {
  return s.split(/(\[[^\][]*\])/).filter(t => t).map(t => {
    if (!/^\[.*\]$/.test(t)) return t.replace(/-(?=[\d.])/g, '\u2212').replace(/ - /g, ' \u2212 ');
    const rows = t.slice(1, -1).split(';').map(r => r.trim().split(/[\s,]+/).filter(x => x).map(x => x.replace(/^-/, '\u2212'))), n = Math.max(...rows.map(r => r.length));
    return n ? { m: rows.map(r => [...r, ...Array(n - r.length).fill('')]) } : t;
  });
}
// The numbers panel, turned back into lines you could have typed.
export function lines(el) {
  const out = ['']; const put = s => { out[out.length - 1] += s; }, br = () => { if (out[out.length - 1].trim()) out.push(''); };
  const walk = n => { for (const c of n.childNodes) { if (c.nodeType === 3) put(c.data.replace(/\s+/g, ' ')); else if (c.classList?.contains('mat')) { const k = +(/repeat\((\d+)/.exec(c.getAttribute('style'))?.[1] ?? 1), v = [...c.children].map(x => x.textContent), rows = []; for (let i = 0; i < v.length; i += k) rows.push(v.slice(i, i + k).join(' ')); put(`[${rows.join('; ')}]`); } else if (c.tagName === 'BR') br(); else if (c.tagName === 'B') put(c.children.length ? '' : `*${c.textContent}*`), c.children.length && walk(c); else if (/^(DIV|LI|OL|P|SMALL)$/.test(c.tagName)) { br(); if (!c.classList.contains('sub')) walk(c); br(); } else walk(c); } };
  walk(el); return out.map(s => s.trim()).filter(s => s);
}

export class Board {
  constructor(game) {
    this.g = game; this.items = []; this.pages = new Map(); this.key = ''; this.tool = isTouch() ? 'pen' : 'text'; addEventListener('handchange', () => { if (!this.isOpen) this.tool = isTouch() ? 'pen' : 'text'; }); this.color = INK[0]; this.isOpen = false; this.stand = null;
    const el = this.el = $('board'); el.innerHTML = `<div class="bar" role="toolbar" aria-label="Whiteboard tools">${[['text', 'Type'], ['pen', 'Draw'], ['erase', 'Erase']].map(([k, t]) => `<button type="button" data-tool="${k}">${t}</button>`).join('')}<span class="inks">${INK.map((c, i) => `<button type="button" data-ink="${c}" style="--c:${c}" aria-label="${['Black', 'Orange', 'Blue'][i]} ink"></button>`).join('')}</span><button type="button" data-do="copy">Copy the numbers</button><button type="button" data-do="undo">Undo</button><button type="button" data-do="clear">Clear</button><button type="button" class="go" data-do="close">Done</button></div><div class="paper"><canvas aria-label="Whiteboard"></canvas><p class="tip"></p></div>`;
    this.cv = el.querySelector('canvas'); this.ctx = this.cv.getContext('2d'); this.paper = el.querySelector('.paper'); this.tip = el.querySelector('.tip');
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.tool) this.tool = d.tool; if (d.ink) { this.color = d.ink; if (this.tool === 'erase') this.tool = 'pen'; } this.finish(); if (d.do) this[d.do](); this.bar(); });
    let live = null; const spot = e => { const r = this.cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * W / r.width]; };
    this.cv.addEventListener('pointerdown', e => { e.preventDefault(); const p = spot(e); this.finish(); if (this.tool === 'text') { const hit = this.items.find(i => i.k === 'text' && this.over(i, p)); if (hit) this.type(hit.x, hit.y, hit); else this.type(p[0], p[1] - SIZE * 0.6); return; } this.cv.setPointerCapture(e.pointerId); if (this.tool === 'pen') { live = { k: 'ink', c: this.color, p: [p] }; this.items.push(live); } else { live = 'erase'; this.erase(p); } this.draw(); });
    this.cv.addEventListener('pointermove', e => { if (!live) return; for (const q of e.getCoalescedEvents?.() ?? [e]) { const p = spot(q); if (live === 'erase') this.erase(p); else { const l = live.p[live.p.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2.5) live.p.push(p); } } this.draw(); });
    for (const ev of ['pointerup', 'pointercancel']) this.cv.addEventListener(ev, () => { live = null; });
    addEventListener('resize', () => this.isOpen && this.draw());
  }
  /* ---- pages: one for each chapter, and a clean one for every practice puzzle ---- */
  page(key, fresh) { if (this.isOpen) this.close(true); if (this.key) this.pages.set(this.key, this.items); this.key = key; this.items = fresh ? [] : this.pages.get(key) ?? []; if (this.stand) { this.stand.parent?.remove(this.stand); this.stand = null; this.it.off = true; } }

  open() {
    const e = this.g.engine; if (this.isOpen || e.paused || !this.g.chapter) return; this.isOpen = true; e.paused = true; e.unlock(); e.keys.clear(); this.el.hidden = false; document.body.classList.add('writing'); this.bar(); this.draw(); this.el.querySelector(`[data-tool="${this.tool}"]`).focus({ preventScroll: true });
  }
  close(quiet) {
    if (!this.isOpen) return; this.finish(); this.isOpen = false; this.el.hidden = true; document.body.classList.remove('writing'); if (quiet === true) return; const e = this.g.engine; e.keys.clear(); e.paused = false; e.lock(); $('view').focus(); this.place();
  }
  bar() { for (const b of this.el.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === this.tool); for (const b of this.el.querySelectorAll('[data-ink]')) b.setAttribute('aria-pressed', b.dataset.ink === this.color); this.tip.textContent = this.items.length || this.input ? '' : { text: 'Click anywhere and type. [1 2; 3 4] makes a matrix. Enter starts a new line.', pen: 'Draw anywhere.', erase: 'Nothing to erase yet.' }[this.tool]; }
  undo() { this.items.pop(); this.draw(); }
  clear() { this.items = []; this.draw(); }
  copy() { // the numbers from the panel, under whatever is already there
    let y = 40; for (const i of this.items) y = Math.max(y, i.k === 'text' ? i.y + this.size(i)[1] + 14 : Math.max(...i.p.map(p => p[1])) + 20); for (const s of lines($('read'))) { const t = { k: 'text', x: 40, y, s, c: INK[0] }; const h = this.size(t)[1]; if (y + h > H) break; this.items.push(t); y += h + 12; } this.draw(); this.bar();
  }
  size(i) { return measureText(this.ctx, parse(i.s), SIZE); }
  over(i, p) { const [w, h] = this.size(i); return p[0] > i.x - 12 && p[0] < i.x + w + 12 && p[1] > i.y - 6 && p[1] < i.y + h + 6; }
  erase(p) { this.items = this.items.filter(i => i.k === 'text' ? !this.over(i, p) : !i.p.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 22)); }

  /* ---- typing ---- */
  type(x, y, old) {
    const n = this.input = document.createElement('input'), k = this.cv.getBoundingClientRect().width / W; n.type = 'text'; n.spellcheck = false; n.autocomplete = 'off'; n.setAttribute('aria-label', 'Text on the board'); n.value = old?.s ?? ''; x = Math.min(x, W - 200); n.style.cssText = `left:${x * k}px;top:${y * k}px;font-size:${Math.max(15, SIZE * k)}px;color:${old?.c ?? this.color};width:${(W - x - 20) * k}px`; if (old) { this.items = this.items.filter(i => i !== old); this.draw(); }
    this.at = { x, y, c: old?.c ?? this.color, old }; this.paper.append(n); this.tip.textContent = ''; setTimeout(() => n.focus(), 0);
    n.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const a = this.at, h = n.value.trim() ? this.size({ s: n.value })[1] + 12 : SIZE; this.finish(); if (a.y + h < H - SIZE) this.type(a.x, a.y + h); } if (e.key === 'Escape') { this.finish(); this.close(); } });
  }
  finish() { const n = this.input; if (!n) return; this.input = null; const s = n.value.trim(); n.remove(); if (s) this.items.push({ k: 'text', x: this.at.x, y: this.at.y, s, c: this.at.c }); this.draw(); this.bar(); }

  /* ---- drawing it, on the page and in the world ---- */
  paint(ctx, w) {
    const k = w / W; ctx.setTransform(k, 0, 0, k, 0, 0); ctx.fillStyle = '#fbfaf6'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#d5d9e4'; for (let x = 40; x < W; x += 40) for (let y = 40; y < H; y += 40) ctx.fillRect(x - 1, y - 1, 2.4, 2.4);
    for (const i of this.items) { if (i.k === 'text') { drawText(ctx, parse(i.s), i.x, i.y, SIZE, i.c); continue; } ctx.strokeStyle = ctx.fillStyle = i.c; ctx.lineWidth = 5; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); i.p.forEach((p, j) => { if (!j) ctx.moveTo(...p); else { const q = i.p[j - 1]; ctx.quadraticCurveTo(q[0], q[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } }); ctx.lineTo(...i.p[i.p.length - 1]); if (i.p.length < 2) { ctx.arc(...i.p[0], 3, 0, 7); ctx.fill(); } else ctx.stroke(); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  draw() { const r = this.paper.getBoundingClientRect(), w = Math.max(50, Math.min(r.width, r.height * W / H)), d = Math.min(2, devicePixelRatio || 1); this.cv.style.width = w + 'px'; this.cv.style.height = w * H / W + 'px'; this.cv.width = Math.round(w * d); this.cv.height = Math.round(w * d * H / W); this.paint(this.ctx, this.cv.width); }
  place() { // stand it a few steps behind the player, facing them
    const e = this.g.engine, L = e.level, p = e.p; if (!this.items.length || !L?.items) { if (this.stand) { this.stand.visible = false; this.it.off = true; } return; }
    if (!this.stand) { const cv = this.tcv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; const g = this.stand = new THREE.Group(), c = 0x8a6a4a; g.add(new THREE.Mesh(merge([bake(at(new THREE.BoxGeometry(3.5, 0.12, 0.12), 0, 3.02, 0), c), bake(at(new THREE.BoxGeometry(3.5, 0.12, 0.2), 0, 0.88, 0.03), c), bake(at(new THREE.BoxGeometry(0.12, 3.1, 0.12), -1.7, 1.55, 0), c), bake(at(new THREE.BoxGeometry(0.12, 3.1, 0.12), 1.7, 1.55, 0), c), bake(at(new THREE.BoxGeometry(3.3, 2.1, 0.04), 0, 1.95, -0.04), 0xb9b4a6)]), solid({ fog: false }))); const f = new THREE.Mesh(new THREE.PlaneGeometry(3.28, 2.05), new THREE.MeshBasicMaterial({ map: this.tex, fog: false })); f.position.set(0, 1.96, 0.01); g.add(f); L.group.add(g); this.it = { pos: new THREE.Vector3(), r: 4.2, once: true, label: 'Write on the board', act: () => this.open() }; L.items.push(this.it); }
    this.paint(this.tcv.getContext('2d'), 1024); this.tex.needsUpdate = true; this.stand.visible = true; this.it.off = false; const near = this.stand.userData.at && this.stand.userData.at.distanceTo(p.pos) < 7; if (near) return; const b = new THREE.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)); this.stand.position.copy(p.pos).addScaledVector(b, 3.6); this.stand.rotation.y = Math.atan2(-b.x, -b.z); this.stand.userData.at = p.pos.clone(); this.it.pos.copy(this.stand.position).y += 1.9;
  }
}
