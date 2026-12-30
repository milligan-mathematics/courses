// A row of small pedestals, each holding one number. Stand in front of the row and look at one: E raises it, Q lowers it.
// An optional last pedestal with a gold gem says "go". Used by chapters 13 and 15.
import { THREE, COL, css, sign, glow, bake, merge, solid, at, num } from './engine.js';

export class Dials {
  // list: [{ name, v, min, max, color, locked }]; pos: middle of the row (three.js); yaw: which way the player faces; change(i): after a turn; go: { label, act, name }
  constructor(L, { list, pos, yaw = 0, gap = 1.25, change = () => {}, go = null, when = () => true }) {
    this.L = L; this.g = L.add(new THREE.Group()); this.d = []; this.pos = pos.clone(); this.yaw = yaw; this.change = change; this.off = false;
    const n = list.length + (go ? 1 : 0), side = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), ped = c => new THREE.Mesh(merge([bake(at(new THREE.CylinderGeometry(0.34, 0.42, 0.14, 8), 0, 0.07, 0), 0x59607c), bake(at(new THREE.CylinderGeometry(0.17, 0.22, 0.55, 8), 0, 0.4, 0), 0x59607c), bake(at(new THREE.CylinderGeometry(0.34, 0.2, 0.13, 8), 0, 0.72, 0), c)]), solid());
    const spot = i => pos.clone().addScaledVector(side, (i - (n - 1) / 2) * gap);
    list.forEach((o, i) => {
      const p = spot(i), d = { name: o.name, v: o.v ?? 0, min: o.min ?? -9, max: o.max ?? 9, color: o.color ?? COL.white, locked: !!o.locked, p, g: new THREE.Group() }; d.g.position.copy(p); d.g.add(ped(d.color)); this.g.add(d.g); this.d.push(d);
      d.it = L.item({ pos: p.clone().add(new THREE.Vector3(0, 1.1, 0)), r: 3.6, when: () => !this.off && when() && !d.locked,
        label: () => d.v < d.max ? `Raise ${d.name} to ${num(d.v + 1)}` : `${d.name} can't go any higher`, labelQ: () => d.v > d.min ? `Lower ${d.name} to ${num(d.v - 1)}` : `${d.name} can't go any lower`, act: () => this.turn(i, 1), actQ: () => this.turn(i, -1) }); this.show(d);
    });
    if (go) { const p = spot(n - 1), g = new THREE.Group(); g.position.copy(p); g.add(ped(COL.gold)); const gem = new THREE.Mesh(bake(new THREE.OctahedronGeometry(0.26), COL.gold), solid()); gem.position.y = 1.15; g.add(gem); const l = glow(COL.gold, 1.6, 0.5); l.position.y = 1.15; g.add(l); this.g.add(g); L.every((dt, t) => { gem.rotation.y = t; });
      this.go = L.item({ pos: p.clone().add(new THREE.Vector3(0, 1.1, 0)), r: 3.6, when: () => !this.off && when(), label: go.label, act: () => go.act(this.vals()) }); this.go.p = p; }
  }
  vals() { return this.d.map(d => d.v); }
  set(vs) { vs.forEach((v, i) => { if (this.d[i].v !== v) { this.d[i].v = v; this.show(this.d[i]); } }); }
  turn(i, s) { const d = this.d[i], v = d.v + s; if (v < d.min || v > d.max) { this.L.s.no(); return; } d.v = v; this.L.s.note(60 + v + 4 * i, { len: 0.35, vol: 0.14 }); this.show(d); this.change(i); }
  lock(i, on = true) { this.d[i].locked = on; this.show(this.d[i]); }
  show(d) {
    if (d.sign) { d.g.remove(d.sign); d.sign.material.map.dispose(); d.sign.material.dispose(); }
    d.sign = sign(`${d.name} = *${num(d.v)}*`, { size: 0.25, billboard: true, color: d.locked ? '#9aa0b8' : css(d.color) }); d.sign.position.y = 1.12; d.g.add(d.sign);
  }
  // Don't walk through a pedestal, but never hold on to somebody who is already in one.
  hits(x, z, from) { return this.g.parent && [...this.d.map(d => d.p), ...(this.go ? [this.go.p] : [])].some(p => { const r = Math.hypot(x - p.x, z - p.z); return r < 0.6 && r < Math.hypot(from.x - p.x, from.z - p.z); }); }
  remove() { this.off = true; for (const d of this.d) this.L.drop(d.it); if (this.go) this.L.drop(this.go); this.g.removeFromParent(); }
}
