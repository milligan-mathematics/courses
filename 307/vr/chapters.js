// What single chapters need in a headset. The chapters themselves are the ones from the live game, unchanged.
import { THREE, M, clamp } from '../out-of-the-origin/engine.js';

const V3 = THREE.Vector3, CEN = new V3(0, 9.5, -36); // where the Observatory's cloud hangs (levels/ch5.js)
const after = (L, fn) => { const up = L.update.bind(L); L.update = (dt, t) => { up(dt, t); fn(dt, t); }; };

// Something the PC game holds in front of the camera belongs in the right hand here.
function inHand(e, o, size) { const h = e.hands.right; if (!o || !h?.ray.visible) return; const q = new THREE.Quaternion(), s = new V3(), p = new V3(); h.ray.matrixWorld.decompose(p, q, s); o.position.copy(p).add(new V3(0, 0.13, -0.1).applyQuaternion(q)); o.quaternion.copy(e.camera.quaternion); o.scale.setScalar(size); }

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
export function tune(n, L, e) { if (!e.robot) L.speed = Math.max(4.5, (L.speed ?? 6) * 0.68); TUNE[n]?.(L, e); return L; }

/* ---------- the chapters talk about keys; say it in triggers and sticks ---------- */
const cap = (s, i, all) => (i === 0 || /[.!?:\n]\s*$/.test(all.slice(0, i)) ? s[0].toUpperCase() + s.slice(1) : s), KEYS = [
  [/Press W, A, S or D\./g, 'Push the left thumbstick.'], [/Look for the orange arrow and press E\./g, 'Point at the orange arrow with your right hand and pull the trigger.'], [/Walk forward with W\./g, 'Push the left stick forward.'], [/Then try to walk\./g, 'Then try to walk with the left stick.'],
  [/hold W\b/g, 'push the left stick forward'], [/\bW takes you\b/g, 'the left stick takes you'], [/Look where you want to go and walk that way\./g, 'Look where you want to go and push the left stick forward.'],
  [/Watch the numbers at the bottom left as you walk\./g, 'Watch the numbers over your left hand as you move.'], [/\bat the bottom (left|right)\b/g, 'over your left hand'], [/down in the lower left corner/g, 'down in the lower left corner'],
  [/\bPress Esc\b/g, 'Press Y'], [/\b([Pp])ress E\b/g, (_, p) => (p === 'P' ? 'Pull' : 'pull') + ' the trigger'], [/\b([Pp])ress Q\b/g, (_, p) => (p === 'P' ? 'Pull' : 'pull') + ' the left trigger'], [/\bpressing Q\b/g, 'pulling the left trigger'], [/\bpress(es)? of E\b/g, (_, s) => `pull${s ? 's' : ''} of the trigger`],
  [/\bUse E and Q\b/g, 'Use the two triggers'], [/\bE and Q change\b/g, (s, i, all) => cap('the two triggers change', i, all)], [/, E\.$/g, ', right trigger.'], [/\bwith E\b/g, 'with the trigger'], [/\bwith Q\b/g, 'with the left trigger'], [/: Q with empty hands/g, ': left trigger with empty hands'],
  [/\bE( again)? (raises|stretches|adds|takes|to let go)\b/g, (s, a, v, i, all) => cap(`the right trigger${a ?? ''} ${v}`, i, all)], [/\bQ (lowers|shrinks|puts|takes|scales|subtracts)\b/g, (s, v, i, all) => cap(`the left trigger ${v}`, i, all)],
];
export const vrText = t => typeof t === 'string' ? KEYS.reduce((s, [a, b]) => s.replace(a, b), t) : Array.isArray(t) ? t.map(vrText) : t;
