// Posts you can stand at and turn, one step at a time. Used by chapters 16 and 18.
import { THREE, sign, dispose } from './engine.js';
import { pedestal, stone } from './common.js';

// text() gives the tokens on the post's sign and is read again after every press. up is E, down is Q. Call refresh() if the value changes elsewhere.
export function dial(L, { pos, text, label, labelQ, up, down, when, color = 0x8a6a4a, size = 0.22, parent, r = 3.2 }) {
  const g = new THREE.Group(); (parent ?? L.room ?? L.group).add(g); g.position.copy(pos); const ped = pedestal(color); ped.scale.setScalar(0.72); g.add(ped); let s = null, shown = '';
  const d = { g, refresh() { const t = text(), key = JSON.stringify(t); if (key === shown) return; shown = key; if (s) { g.remove(s); dispose(s); } s = sign(t, { size, billboard: true, maxW: 4 }); s.position.y = 0.92 + s.userData.size[1] / 2; g.add(s); } }; d.refresh();
  const turn = f => f && (() => { f(); L.dials.forEach(x => x.refresh()); });
  d.it = L.item({ pos: pos.clone().add(new THREE.Vector3(0, 1.05, 0)), r, label, labelQ, act: turn(up), actQ: turn(down), when }); L.dials.push(d); return d;
}
export function clearDials(L) { for (const d of L.dials) { L.drop(d.it); d.g.parent?.remove(d.g); dispose(d.g); } L.dials = []; }
export const hitDial = (L, x, z, r = 0.7) => L.dials.some(d => Math.hypot(x - d.g.position.x, z - d.g.position.z) < r);
// A small stone among the posts, for saying "that's it".
export function say(L, pos, tokens, act, { label, size = 0.22, color, r = 3.2 } = {}) { const k = 0.55, o = stone(L, pos, tokens, act, { label, size: size / k, color, r }); o.g.scale.setScalar(k); o.it.pos = pos.clone().add(new THREE.Vector3(0, 0.95, 0)); return o; }
// Posts side by side on an arc around the origin, on the south side, all the same distance away.
export function arc(n, i, R = 5.6, gap = 2.5) { const a = (i - (n - 1) / 2) * gap / R; return new THREE.Vector3(Math.sin(a) * R, 0, Math.cos(a) * R); }
// 1.5 reads "3/2".
export const fr = x => { for (const d of [1, 2, 3, 4, 5, 6, 7]) if (Math.abs(x * d - Math.round(x * d)) < 1e-6) { const n = Math.round(x * d) || 0; return (n < 0 ? '\u2212' : '') + Math.abs(n) + (d > 1 ? '/' + d : ''); } return String(Math.round(x * 100) / 100).replace('-', '\u2212'); };
