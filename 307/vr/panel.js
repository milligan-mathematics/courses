// Text panels for VR. Web page overlays don't show in a headset, so this paints the game's small HTML vocabulary onto a texture.
import { THREE } from '../out-of-the-origin/engine.js';

const FONT = '"Libre Franklin","Franklin Gothic Medium","Segoe UI",sans-serif';
const HUE = { lab: '#c9c2b8', calculus: '#ff8646', algebra: '#5aa9ff', shape: '#1fd1ab', big: '#fff0dc', u: '#ffa364', v: '#5cd5e8', w: '#5ce6ae', g: '#ffc857', good: '#6ff0b6', soft: '#c3c8dc', key: '#ffc857' };
const BLOCK = new Set(['DIV', 'P', 'LI', 'OL', 'UL', 'H2', 'H3']);
const ctx0 = document.createElement('canvas').getContext('2d');

/* ---------- formulas and pictures: fetched first with load(), then painted like words ---------- */
const store = new Map(), TEX = /\$\$?([^$]+)\$\$?/g;
let maker = null; // MathJax that draws shapes instead of web fonts, in a page of its own so it can't disturb the site's copy
const typesetter = () => maker ??= new Promise((ok, no) => { const f = document.createElement('iframe'); f.hidden = true; f.setAttribute('aria-hidden', 'true'); f.srcdoc = '<script>window.MathJax = { svg: { fontCache: "none" }, startup: { typeset: false } }<\/script><script src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js"><\/script>'; f.onload = () => { const m = f.contentWindow.MathJax; m?.startup?.promise ? m.startup.promise.then(() => ok(m), no) : no(new Error('no MathJax')); }; document.body.append(f); });
const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('no picture ' + src.slice(0, 80))); i.src = src; });
async function formula(tex, color, size) {
  const m = await typesetter(), svg = (await m.tex2svgPromise(tex, { display: false })).querySelector('svg'), ex = size * 0.5, num = s => parseFloat(s) || 0, w = num(svg.getAttribute('width')) * ex, h = num(svg.getAttribute('height')) * ex, drop = -num(svg.style.verticalAlign) * ex;
  if (svg.querySelector('[data-mml-node="merror"]')) console.error('formula: ' + tex);
  svg.setAttribute('width', Math.ceil(w * 3)); svg.setAttribute('height', Math.ceil(h * 3)); svg.setAttribute('color', color); return { img: await picture('data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(svg))), w, h, drop };
}
const keyOf = r => r.tex ? `${r.tex}|${r.color}|${Math.round(r.size * 10)}` : r.pic;

function runs(html, base) { // HTML to a flat list: words, matrices, line breaks
  const t = document.createElement('template'), out = []; t.innerHTML = html;
  const br = gap => { const l = out[out.length - 1]; if (!l) return; if (l.br) l.gap = Math.max(l.gap, gap); else out.push({ br: true, gap }); };
  const walk = (n, s) => {
    if (n.nodeType === 3) { n.data.split(TEX).forEach((q, i) => { if (i % 2) out.push({ tex: q, ...s }); else for (const x of q.replace(/\s+/g, ' ').split(/( )/)) if (x) out.push({ t: x, ...s }); }); return; }
    if (n.nodeType !== 1 && n.nodeType !== 11) return;
    if (n.nodeType === 1) {
      s = { ...s }; const c = n.classList, tag = n.tagName;
      for (const k in HUE) if (c.contains(k)) s.color = HUE[k];
      if (c.contains('mat')) { const k = +(/repeat\((\d+)/.exec(n.getAttribute('style'))?.[1] ?? 1), a = [...n.children].map(x => x.textContent), m = []; for (let i = 0; i < a.length; i += k) m.push(a.slice(i, i + k)); out.push({ m, ...s }); return; }
      if (tag === 'BR') { out.push({ br: true, gap: 0 }); return; }
      if (tag === 'IMG') { br(8); out.push({ pic: n.getAttribute('src'), ...s }); br(8); return; }
      if (tag === 'B' || tag === 'STRONG') s.w = 800; if (tag === 'I') { s.w = 700; s.color = HUE.g; }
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
    const got = (r.tex || r.pic) && store.get(keyOf(r))?.got; if (r.tex && !got) { r.t = r.tex; missed.add(r.tex); }
    if (r.pic) { if (!got) continue; const k = Math.min(maxW / got.w, 230 / got.h, 1.6); r.got = got; r.wd = got.w * k; r.h = got.h * k + 8; }
    else if (got) { r.got = got; r.wd = got.w; r.h = Math.max(r.size * 1.36, 2 * Math.max(got.h - got.drop - r.size * 0.33, got.drop + r.size * 0.33) + 4); }
    else if (r.m) { c.font = `600 ${r.size * 0.92}px ${FONT}`; r.cols = r.m[0].map((_, j) => Math.max(...r.m.map(q => c.measureText(q[j]).width))); r.wd = r.cols.reduce((a, b) => a + b, 0) + r.size * (0.9 + 0.55 * (r.cols.length - 1)); r.h = r.m.length * r.size * 1.14 + 6; }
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
    if (r.pic) { c.fillStyle = '#fffdf8'; c.beginPath(); c.roundRect(x, cy - r.h / 2, r.wd, r.h, 8); c.fill(); c.drawImage(r.got.img, x + 4, cy - r.h / 2 + 4, r.wd - 8, r.h - 8); }
    else if (r.got) c.drawImage(r.got.img, x, cy + r.size * 0.38 + r.got.drop - r.got.h, r.got.w, r.got.h); // on the same baseline as the words
    else if (r.m) {
      const s = r.size, h = r.h - 6, a = x + s * 0.12, b = x + r.wd - s * 0.12, k = s * 0.16; c.lineWidth = s * 0.08; c.beginPath();
      c.moveTo(a + k, cy - h / 2); c.lineTo(a, cy - h / 2); c.lineTo(a, cy + h / 2); c.lineTo(a + k, cy + h / 2); c.moveTo(b - k, cy - h / 2); c.lineTo(b, cy - h / 2); c.lineTo(b, cy + h / 2); c.lineTo(b - k, cy + h / 2); c.stroke();
      c.font = `600 ${s * 0.92}px ${FONT}`; c.textAlign = 'center'; r.m.forEach((q, i) => { let u = x + s * 0.45; q.forEach((v, j) => { c.fillText(v, u + r.cols[j] / 2, cy + (i - (r.m.length - 1) / 2) * s * 1.14 + s * 0.05); u += r.cols[j] + s * 0.55; }); });
    } else { c.font = `${r.w} ${r.size}px ${FONT}`; c.textAlign = 'left'; c.fillText(r.t, x, cy + r.size * 0.05); }
    x += r.wd;
  }
}

const rowOf = o => ({ ...o, size: o.size * 0.86 }); // the type inside a button with several lines
export const missed = new Set(); // formulas that were painted as raw code because nobody loaded them
const PLANE = { center: 0, bottom: 0.5, top: -0.5 }; // how far to slide the sheet so that edge sits at the origin
export class Panel extends THREE.Mesh {
  // Fetch every formula and picture in these pieces of HTML, so that set() can paint them.
  async load(html, buttons = []) { const jobs = []; for (const [h, o] of [[html, this.o], ...buttons.map(b => [b.html ?? '', rowOf(this.o)])]) for (const r of runs(h, o)) { if (!r.tex && !r.pic) continue; const k = keyOf(r); if (!store.has(k)) { const e = {}; store.set(k, e); e.job = (r.tex ? formula(r.tex, r.color, r.size) : picture(r.pic).then(i => ({ img: i, w: i.naturalWidth || 300, h: i.naturalHeight || 200 }))).then(g => { e.got = g; }, x => { console.warn(x.message); }); } jobs.push(store.get(k).job); } await Promise.all(jobs); return this; }
  // width is the widest the text may run, in units of `unit` meters. anchor says which edge stays put when the text changes.
  constructor({ width = 460, unit = 0.0021, size = 20, bg = 'rgba(10,13,28,.86)', edge = 'rgba(160,172,220,.35)', color = '#f4f1ea', head, soft, align = 'left', anchor = 'center', pad = 18, cols = 1, order = 1000 } = {}) {
    super(new THREE.PlaneGeometry(1, 1).translate(0, PLANE[anchor], 0), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false }));
    Object.assign(this, { o: { width, size, bg, edge, color, head, soft, align, pad, cols }, unit, cv: document.createElement('canvas'), html: null, buttons: [], hot: null, w: 0, h: 0 }); this.renderOrder = order; this.frustumCulled = false;
    // The highlight is a frame of its own that slides over the buttons. Repainting the whole sheet for it cost a frame each time, which showed as a flicker.
    this.frame = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { wh: { value: new THREE.Vector2(1, 1) } }, vertexShader: 'varying vec2 u; void main(){ u = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform vec2 wh; varying vec2 u; void main(){ vec2 q = abs(u * wh) - wh * .5 + 13.; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 13., w = max(fwidth(d), .001); float in_ = 1. - smoothstep(-w, 0., d + .5), rim = in_ * smoothstep(-4. - w, -4., d); gl_FragColor = vec4(1., .81, .44, max(rim, in_ * .3));\n#include <colorspace_fragment>\n}' })); this.frame.renderOrder = order + 1; this.frame.frustumCulled = false; this.frame.visible = false; this.frame.raycast = () => {}; this.off = PLANE[anchor]; this.add(this.frame); this.visible = false; this.rotation.order = 'YXZ';
  }
  set(html, buttons = []) { // buttons: [{ id, label or html, go, head }]
    this.visible = !!html || buttons.length > 0; const key = html + JSON.stringify(buttons.map(b => [b.id, b.label, b.html, b.head])); if (key === this.key) return this; this.key = key; this.html = html; this.buttons = buttons; this.hot = null; this.frame.visible = false; if (this.visible) this.draw(); return this;
  }
  draw() {
    const o = this.o, k = 2, lines = layout(this.html, o, o.width), c = this.cv.getContext('2d'); let H = o.pad * 1.6; for (const l of lines) H += l.h + l.gap;
    const W = this.buttons.length ? o.width + 2 * o.pad : Math.ceil(Math.max(40, ...lines.map(l => l.w)) + 2 * o.pad), bw = (W - 2 * o.pad - 9 * (o.cols - 1)) / o.cols; let col = 0, tall = 0;
    for (const b of this.buttons) { if (b.head) { if (col) { H += tall + 9; col = tall = 0; } b.headAt = H + 13; H += 30; } b.lines = b.html && layout(b.html, rowOf(o), bw - 26); const h = b.lines ? b.lines.reduce((s, l) => s + l.h + l.gap, 16) : 50; b.box = [o.pad + col * (bw + 9), H, bw, h]; tall = Math.max(tall, h); if (++col === o.cols) { H += tall + 9; col = tall = 0; } }
    if (col) H += tall + 9; if (this.buttons.length) H += 6; H = Math.ceil(H);
    if (this.cv.width !== W * k || this.cv.height !== H * k || !this.tex) { this.cv.width = W * k; this.cv.height = H * k; this.tex?.dispose(); this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; const first = !this.material.map; this.material.map = this.tex; if (first) this.material.needsUpdate = true; }
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); c.textBaseline = 'middle';
    c.fillStyle = o.bg; c.strokeStyle = o.edge; c.lineWidth = 2; c.beginPath(); c.roundRect(1.5, 1.5, W - 3, H - 3, 13); c.fill(); c.stroke();
    let y = o.pad * 0.8; for (const l of lines) { y += l.gap; paint(c, l, o.align === 'center' ? (W - l.w) / 2 : o.pad, y + l.h / 2); y += l.h; }
    for (const b of this.buttons) {
      const [x, t, w, h] = b.box; if (b.head) { c.fillStyle = HUE.g; c.font = `700 ${o.size * 0.86}px ${FONT}`; c.textAlign = 'left'; c.fillText(b.head, o.pad, b.headAt); }
      if (b.lines) { c.fillStyle = 'rgba(58,52,92,.55)'; c.strokeStyle = 'rgba(200,190,220,.25)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(...b.box, 10); c.fill(); c.stroke(); let q = t + 8; for (const l of b.lines) { q += l.gap; paint(c, l, x + 13, q + l.h / 2); q += l.h; } continue; }
      c.fillStyle = b.go ? '#ff8a3d' : '#262d52'; c.beginPath(); c.roundRect(...b.box, 10); c.fill(); c.fillStyle = b.go ? '#1a0d03' : '#f4f1ea'; c.font = `700 ${o.size}px ${FONT}`; const mw = c.measureText(b.label).width; if (mw > w - 16) c.font = `700 ${o.size * (w - 16) / mw}px ${FONT}`; c.textAlign = 'center'; c.fillText(b.label, x + w / 2, t + h / 2 + 1);
    }
    this.tex.needsUpdate = true; this.w = W; this.h = H; this.size();
  }
  size(k = 1) { this.scale.set(this.w * this.unit * k, this.h * this.unit * k, 1); return this; }
  aim(uv) { // which button is under the pointer
    const x = uv ? uv.x * this.w : -1, y = uv ? (1 - uv.y) * this.h : -1, inside = ({ box: q }, m) => q && x > q[0] - m && x < q[0] + q[2] + m && y > q[1] - m && y < q[1] + q[3] + m, now = this.buttons.find(b => b.id === this.hot), hit = uv && now && inside(now, 7) ? now : this.buttons.find(b => inside(b, 0)), b = hit?.id ?? null; // a little stickiness, so a shaky hand on an edge doesn't blink
    if (b === this.hot) return false; this.hot = b; this.frame.visible = !!hit; if (hit) { const [p, q, w, h] = hit.box; this.frame.position.set((p + w / 2) / this.w - 0.5, 0.5 - (q + h / 2) / this.h + this.off, 0.002); this.frame.scale.set(w / this.w, h / this.h, 1); this.frame.material.uniforms.wh.value.set(w, h); } return true;
  }
  face(head) { const d = head.clone().sub(this.position); this.rotation.set(-Math.atan2(d.y, Math.hypot(d.x, d.z)), Math.atan2(d.x, d.z), 0); return this; }
}
