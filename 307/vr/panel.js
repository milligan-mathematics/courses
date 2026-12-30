// Text panels for VR. Web page overlays don't show in a headset, so this paints the game's small HTML vocabulary onto a texture.
import { THREE } from '../out-of-the-origin/engine.js';

const FONT = '"Libre Franklin","Franklin Gothic Medium","Segoe UI",sans-serif';
const HUE = { u: '#ffa364', v: '#5cd5e8', w: '#5ce6ae', g: '#ffc857', good: '#6ff0b6', soft: '#c3c8dc', key: '#ffc857' };
const BLOCK = new Set(['DIV', 'P', 'LI', 'OL', 'UL', 'H2', 'H3']);
const ctx0 = document.createElement('canvas').getContext('2d');

function runs(html, base) { // HTML to a flat list: words, matrices, line breaks
  const t = document.createElement('template'), out = []; t.innerHTML = html;
  const br = gap => { const l = out[out.length - 1]; if (!l) return; if (l.br) l.gap = Math.max(l.gap, gap); else out.push({ br: true, gap }); };
  const walk = (n, s) => {
    if (n.nodeType === 3) { for (const x of n.data.replace(/\s+/g, ' ').split(/( )/)) if (x) out.push({ t: x, ...s }); return; }
    if (n.nodeType !== 1 && n.nodeType !== 11) return;
    if (n.nodeType === 1) {
      s = { ...s }; const c = n.classList, tag = n.tagName;
      for (const k in HUE) if (c.contains(k)) s.color = HUE[k];
      if (c.contains('mat')) { const k = +(/repeat\((\d+)/.exec(n.getAttribute('style'))?.[1] ?? 1), a = [...n.children].map(x => x.textContent), m = []; for (let i = 0; i < a.length; i += k) m.push(a.slice(i, i + k)); out.push({ m, ...s }); return; }
      if (tag === 'BR') { out.push({ br: true, gap: 0 }); return; }
      if (tag === 'B') s.w = 800; if (tag === 'I') { s.w = 700; s.color = HUE.g; }
      if (tag === 'H2') { s.w = 800; s.size *= 1.6; s.color = base.head ?? s.color; }
      if (tag === 'SMALL' || c.contains('sub') || c.contains('lead')) { s.size *= 0.84; s.color = base.soft ?? HUE.soft; }
      const gap = tag === 'LI' || tag === 'P' || tag === 'H2' ? 7 : 2;
      if (BLOCK.has(tag)) { br(gap); n.childNodes.forEach(k => walk(k, s)); br(gap); return; }
    }
    n.childNodes.forEach(k => walk(k, s));
  };
  walk(t.content, { size: base.size, w: 500, color: base.color }); while (out.length && out[out.length - 1].br) out.pop(); return out;
}

function layout(html, base, maxW) {
  const lines = [], c = ctx0; let l = null, w = 0; const fresh = gap => { l = { items: [], gap }; lines.push(l); w = 0; }; fresh(0);
  for (const r of runs(html, base)) {
    if (r.br) { fresh(r.gap); continue; }
    if (r.m) { c.font = `600 ${r.size * 0.92}px ${FONT}`; r.cols = r.m[0].map((_, j) => Math.max(...r.m.map(q => c.measureText(q[j]).width))); r.wd = r.cols.reduce((a, b) => a + b, 0) + r.size * (0.9 + 0.55 * (r.cols.length - 1)); r.h = r.m.length * r.size * 1.14 + 6; }
    else { c.font = `${r.w} ${r.size}px ${FONT}`; r.wd = c.measureText(r.t).width; r.h = r.size * 1.36; if (r.t === ' ' && !l.items.length) continue; }
    if (w + r.wd > maxW && l.items.length && r.t !== ' ') { let k = l.items.length; while (k > 0 && l.items[k - 1].t !== ' ') k--; const tail = k ? l.items.splice(k) : []; fresh(0); l.items = tail; w = tail.reduce((a, i) => a + i.wd, 0); } // break only at spaces
    l.items.push(r); w += r.wd;
  }
  for (const q of lines) { while (q.items.length && q.items[q.items.length - 1].t === ' ') q.items.pop(); q.w = q.items.reduce((a, i) => a + i.wd, 0); q.h = q.items.length ? Math.max(...q.items.map(i => i.h)) : base.size * 0.5; }
  return lines;
}

function paint(c, line, x, cy) {
  for (const r of line.items) {
    c.fillStyle = c.strokeStyle = r.color;
    if (r.m) {
      const s = r.size, h = r.h - 6, a = x + s * 0.12, b = x + r.wd - s * 0.12, k = s * 0.16; c.lineWidth = s * 0.08; c.beginPath();
      c.moveTo(a + k, cy - h / 2); c.lineTo(a, cy - h / 2); c.lineTo(a, cy + h / 2); c.lineTo(a + k, cy + h / 2); c.moveTo(b - k, cy - h / 2); c.lineTo(b, cy - h / 2); c.lineTo(b, cy + h / 2); c.lineTo(b - k, cy + h / 2); c.stroke();
      c.font = `600 ${s * 0.92}px ${FONT}`; c.textAlign = 'center'; r.m.forEach((q, i) => { let u = x + s * 0.45; q.forEach((v, j) => { c.fillText(v, u + r.cols[j] / 2, cy + (i - (r.m.length - 1) / 2) * s * 1.14 + s * 0.05); u += r.cols[j] + s * 0.55; }); });
    } else { c.font = `${r.w} ${r.size}px ${FONT}`; c.textAlign = 'left'; c.fillText(r.t, x, cy + r.size * 0.05); }
    x += r.wd;
  }
}

const PLANE = { center: 0, bottom: 0.5, top: -0.5 }; // how far to slide the sheet so that edge sits at the origin
export class Panel extends THREE.Mesh {
  // width is the widest the text may run, in units of `unit` meters. anchor says which edge stays put when the text changes.
  constructor({ width = 460, unit = 0.0021, size = 20, bg = 'rgba(10,13,28,.86)', edge = 'rgba(160,172,220,.35)', color = '#f4f1ea', head, soft, align = 'left', anchor = 'center', pad = 18, order = 1000 } = {}) {
    super(new THREE.PlaneGeometry(1, 1).translate(0, PLANE[anchor], 0), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false }));
    Object.assign(this, { o: { width, size, bg, edge, color, head, soft, align, pad }, unit, cv: document.createElement('canvas'), html: null, buttons: [], hot: null, w: 0, h: 0 }); this.renderOrder = order; this.frustumCulled = false; this.visible = false; this.rotation.order = 'YXZ';
  }
  set(html, buttons = []) { // buttons: [{ id, label, go }]
    this.visible = !!html || buttons.length > 0; const key = html + JSON.stringify(buttons.map(b => [b.id, b.label])) + this.hot; if (key === this.key) return this; this.key = key; this.html = html; this.buttons = buttons; if (this.visible) this.draw(); return this;
  }
  draw() {
    const o = this.o, k = 2, lines = layout(this.html, o, o.width), bh = 50, c = this.cv.getContext('2d'); let H = o.pad * 1.6; for (const l of lines) H += l.h + l.gap;
    const W = this.buttons.length ? o.width + 2 * o.pad : Math.ceil(Math.max(40, ...lines.map(l => l.w)) + 2 * o.pad), top = H; if (this.buttons.length) H += this.buttons.length * (bh + 9) + 4; H = Math.ceil(H);
    if (this.cv.width !== W * k || this.cv.height !== H * k || !this.tex) { this.cv.width = W * k; this.cv.height = H * k; this.tex?.dispose(); this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; const first = !this.material.map; this.material.map = this.tex; if (first) this.material.needsUpdate = true; }
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); c.textBaseline = 'middle';
    c.fillStyle = o.bg; c.strokeStyle = o.edge; c.lineWidth = 2; c.beginPath(); c.roundRect(1.5, 1.5, W - 3, H - 3, 13); c.fill(); c.stroke();
    let y = o.pad * 0.8; for (const l of lines) { y += l.gap; paint(c, l, o.align === 'center' ? (W - l.w) / 2 : o.pad, y + l.h / 2); y += l.h; }
    y = top; for (const b of this.buttons) { const hot = this.hot === b.id; b.box = [o.pad, y, W - 2 * o.pad, bh]; c.fillStyle = hot ? '#ffc857' : b.go ? '#ff8a3d' : '#262d52'; c.beginPath(); c.roundRect(...b.box, 10); c.fill(); c.fillStyle = hot || b.go ? '#1a0d03' : '#f4f1ea'; c.font = `700 ${o.size}px ${FONT}`; c.textAlign = 'center'; c.fillText(b.label, W / 2, y + bh / 2 + 1); y += bh + 9; }
    this.tex.needsUpdate = true; this.w = W; this.h = H; this.size();
  }
  size(k = 1) { this.scale.set(this.w * this.unit * k, this.h * this.unit * k, 1); return this; }
  aim(uv) { // which button is under the pointer
    const x = uv ? uv.x * this.w : -1, y = uv ? (1 - uv.y) * this.h : -1, b = this.buttons.find(({ box: q }) => q && x > q[0] && x < q[0] + q[2] && y > q[1] && y < q[1] + q[3])?.id ?? null;
    if (b !== this.hot) { this.hot = b; this.draw(); return true; } return false;
  }
  face(head) { const d = head.clone().sub(this.position); this.rotation.set(-Math.atan2(d.y, Math.hypot(d.x, d.z)), Math.atan2(d.x, d.z), 0); return this; }
}
