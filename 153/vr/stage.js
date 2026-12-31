// Where words appear. They come up in front of the player and then hold still, so turning toward them brings them into focus.
// They move only when the player has turned well away and stayed there, and then they fade in at the new place instead of sliding.
import { THREE, clamp } from '../toyshop-at-midnight/engine.js';

export class Stage extends THREE.Group {
  constructor(engine) { super(); this.e = engine; this.rotation.order = 'YXZ'; this.away = 0; this.age = 1; this.empty = true; }
  // Put a panel `side` degrees right of center and `up` degrees above it, facing the player, r meters away.
  set(p, side, up, r = 1.9) { const a = side * Math.PI / 180, y = r * Math.tan(up * Math.PI / 180); p.position.set(r * Math.sin(a), y, -r * Math.cos(a)); p.rotation.set(-Math.atan2(-y, r), -a, 0); this.add(p); return p; }
  put() { const e = this.e; this.position.copy(e.hp); this.rotation.set(clamp(e.headPitch, -0.1, 0.8), e.headYaw, 0); this.away = this.age = 0; }
  tick(dt, busy) {
    if (!busy) { this.empty = true; return; } if (this.empty) { this.empty = false; this.put(); }
    const e = this.e, dy = e.headYaw - this.rotation.y, side = Math.abs(Math.atan2(Math.sin(dy), Math.cos(dy))), up = e.headPitch - this.rotation.x, glance = e.headPitch < -0.38; // looking down at the left hand is not looking away
    this.away = !glance && (side > 0.95 || up > 0.6 || up < -0.45 || Math.hypot(e.hp.x - this.position.x, e.hp.z - this.position.z) > 0.6) ? this.away + dt : 0; if (this.away > 0.8) this.put();
    this.age += dt; for (const p of this.children) if (p.material && !p.own) p.material.opacity = Math.min(1, this.age / 0.35);
  }
}
