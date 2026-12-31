// What single chapters need in a headset. The chapters themselves are the ones from the live game, unchanged.
import { THREE, M, clamp } from '../out-of-the-origin/engine.js';
import { after, inHand, pace, vrText } from './kit.js';
export { vrText };
export const TITLE = 'Out of the Origin';

const V3 = THREE.Vector3, CEN = new V3(0, 9.5, -36); // where the Observatory's cloud hangs (levels/ch5.js)
const TUNE = {
  2: L => { L.seeRides = true; },
  // Carry an arrow by pointing at the ground, not by turning your whole body.
  3(L, e) { const up = L.update.bind(L); L.update = (dt, t) => { const r = L.held >= 0 && !e.robot && e.ray(); if (!r || r.direction.y > -0.03) { up(dt, t); return; } const k = -r.origin.y / r.direction.y, to = r.origin.clone().addScaledVector(r.direction, k), p = e.p, pos = p.pos.clone(), yaw = p.yaw, d = to.clone().sub(pos).setY(0), far = clamp(d.length(), 1, 14); d.setLength(far); p.yaw = Math.atan2(-d.x, -d.z); p.pos.addScaledVector(d, (far - 4.2) / far); up(dt, t); p.pos.copy(pos); p.yaw = yaw; }; },
  4(L, e) { after(L, () => inHand(e, L.hand, 0.085)); },
  // The lens. On a screen the camera backs away while it zooms in, until everything along your line of sight lands on one spot. A headset can't zoom,
  // so here the cloud itself comes to the middle of your view and is pressed flat along that line. It is the same picture, and the same projection.
  5(L, e) {
    const D = 30, m = new THREE.Matrix4(), back = new THREE.Matrix4().makeTranslation(-CEN.x, -CEN.y, -CEN.z), g = new V3(), at = new V3(), size = [0.95, 0.42]; for (const o of [L.pts, L.core]) { o.matrixAutoUpdate = false; o.userData.own = true; }
    after(L, () => {
      const z = L.z, s = z * z * (3 - 2 * z), k = 1 - 0.97 * s; L.env.visible = z < 0.45; g.copy(M(...e.gaze())); at.copy(CEN).lerp(new V3().copy(e.head).addScaledVector(g, D), s); const { x, y, z: w } = g, c = 1 - k;
      m.set(1 - c * x * x, -c * x * y, -c * x * w, at.x, -c * x * y, 1 - c * y * y, -c * y * w, at.y, -c * x * w, -c * y * w, 1 - c * w * w, at.z, 0, 0, 0, 1).multiply(back);
      [L.pts, L.core].forEach((o, i) => { o.matrix.copy(m); o.matrixWorldNeedsUpdate = true; o.material.size = size[i] * (e.pointScale ?? 1); });
    });
  },
  7: L => { L.seeRides = true; }, // the storm has to be seen: which way it carries you is the whole idea
  9(L, e) { after(L, () => inHand(e, L.hand, 0.42)); },
  13: L => { L.seeRides = true; }, 15: L => { L.seeRides = true; }, 18: L => { L.seeRides = true; },
};
export function tune(n, L, e) { pace(L, e); TUNE[n]?.(L, e); return L; }
