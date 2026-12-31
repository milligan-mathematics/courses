// Shared by every game's chapters.js: small helpers, and the words for sticks and triggers.
import { THREE } from '../toyshop-at-midnight/engine.js';

const V3 = THREE.Vector3;
export const pace = (L, e) => { if (!e.robot) L.speed = Math.max(4.5, (L.speed ?? 6) * 0.68); }; // a comfortable walk; the test robot keeps the PC game's speed
export const after = (L, fn) => { const up = L.update.bind(L); L.update = (dt, t) => { up(dt, t); fn(dt, t); }; };

// Something the PC game holds in front of the camera belongs in the right hand here.
export function inHand(e, o, size) { const h = e.hands.right; if (!o || !h?.ray.visible) return; const q = new THREE.Quaternion(), s = new V3(), p = new V3(); h.ray.matrixWorld.decompose(p, q, s); o.position.copy(p).add(new V3(0, 0.13, -0.1).applyQuaternion(q)); o.quaternion.copy(e.camera.quaternion); o.scale.setScalar(size); }

// Chapters that draw what you carry from the camera's point of view (level.camera) get a stand-in for the camera: a small one, placed so that the thing at
// `spot` in front of it lands over the right hand. `pool` and `held` are the chapter's own names for loose beads or bills.
export function carry(L, e, { spot = [0, -0.7, -2], k = 0.17 } = {}) {
  const hook = L.camera.bind(L), o = new THREE.Object3D(), p = new V3(); o.aspect = 9; o.scale.setScalar(k); L.camera = c => { if (!e.live) hook(c); };
  after(L, () => {
    const h = e.hands.right; if (!e.live || !h?.ray.visible) return; p.setFromMatrixPosition(h.ray.matrixWorld); o.rotation.set(0, e.p.yaw, 0); o.position.set(...spot).multiplyScalar(-k).applyEuler(o.rotation).add(p); o.position.y += 0.12; o.updateMatrixWorld(true);
    const g = L.held, P = g && (g.P ?? L.pool), put = P?.put; if (P) P.put = (i, v, s) => { const t = Math.abs(g.s - 1) > 1e-6 ? (s - 1) / (g.s - 1) : 1; return put.call(P, i, v, 1 + (g.s * k - 1) * t); }; // pieces shrink to fit the hand
    try { hook(o); } finally { if (P) delete P.put; }
  });
}

/* ---------- the chapters talk about keys; say it in triggers and sticks ---------- */
export const cap = (s, i, all) => (i === 0 || /[.!?:\n]\s*$/.test(all.slice(0, i)) ? s[0].toUpperCase() + s.slice(1) : s), KEYS = [
  [/Press W, A, S or D\./g, 'Push the left thumbstick.'], [/Look for the orange arrow and press E\./g, 'Point at the orange arrow with your right hand and pull the trigger.'], [/Walk forward with W\./g, 'Push the left stick forward.'], [/Then try to walk\./g, 'Then try to walk with the left stick.'],
  [/hold W\b/g, 'push the left stick forward'], [/\bW takes you\b/g, 'the left stick takes you'], [/Look where you want to go and walk that way\./g, 'Look where you want to go and push the left stick forward.'],
  [/Watch the numbers at the bottom left as you walk\./g, 'Watch the numbers over your left hand as you move.'], [/\bat the bottom (left|right)\b/g, 'over your left hand'], [/down in the lower left corner/g, 'down in the lower left corner'],
  [/\bPress Esc\b/g, 'Press Y'], [/\b([Pp])ress E\b/g, (_, p) => (p === 'P' ? 'Pull' : 'pull') + ' the trigger'], [/\b([Pp])ress Q\b/g, (_, p) => (p === 'P' ? 'Pull' : 'pull') + ' the left trigger'], [/\bpressing Q\b/g, 'pulling the left trigger'], [/\bpress(es)? of E\b/g, (_, s) => `pull${s ? 's' : ''} of the trigger`],
  [/\bUse E and Q\b/g, 'Use the two triggers'], [/\bE and Q change\b/g, (s, i, all) => cap('the two triggers change', i, all)], [/, E\.$/g, ', right trigger.'], [/\bwith E\b/g, 'with the trigger'], [/\bwith Q\b/g, 'with the left trigger'], [/: Q with empty hands/g, ': left trigger with empty hands'],
  [/\bE( again)? (raises|stretches|adds|takes|to let go)\b/g, (s, a, v, i, all) => cap(`the right trigger${a ?? ''} ${v}`, i, all)], [/\bQ (lowers|shrinks|puts|takes|scales|subtracts)\b/g, (s, v, i, all) => cap(`the left trigger ${v}`, i, all)],
];
export const speaker = (...own) => { const all = [...own, ...KEYS], say = t => typeof t === 'string' ? all.reduce((s, [a, b]) => s.replace(a, b), t) : Array.isArray(t) ? t.map(say) : t; return say; }; // own rules go first
export const vrText = speaker();
