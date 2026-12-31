// What single chapters of the toyshop need in a headset. The chapters themselves are the ones from the live game, unchanged.
import { carry, cap, pace, speaker } from './kit.js';

export const TITLE = 'The Toyshop at Midnight';
const TUNE = {
  1: (L, e) => carry(L, e), // beads on a thread
  2: (L, e) => carry(L, e, { spot: [1.05, -1.1, -1.75], k: 0.3 }), // a flag
  5: L => { L.seeRides = true; }, 6: L => { L.seeRides = true; }, 7: L => { L.seeRides = true; }, // the night train, the balloon, the spool
  9: (L, e) => carry(L, e), // bills
};
export function tune(n, L, e) { pace(L, e); TUNE[n]?.(L, e); return L; }
export const vrText = speaker(
  [/\*([EQW])\*/g, '$1'], [/\bHold W to walk, and turn with the mouse\./g, 'Push the left stick to walk, and turn with the right stick.'],
  [/\bE (ties|hangs|slides|shows|cuts|looks|sends|gives)\b/g, (s, v, i, all) => cap(`the right trigger ${v}`, i, all)], [/\bQ (ties|slides|shows|lets|backs|gives|sends)\b/g, (s, v, i, all) => cap(`the left trigger ${v}`, i, all)],
  [/\bor Q for\b/g, 'or the left trigger for'], [/\band Q for\b/g, 'and the left trigger for'],
);
