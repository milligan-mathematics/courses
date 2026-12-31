// Fingers or a mouse? The browser's own answer can be wrong on a laptop with a touchscreen (Chrome keeps an old one for days),
// so it is only the first guess: from then on, whatever the player last used decides. 'handchange' fires when that switches.
let fingers = !!globalThis.matchMedia?.('(pointer: coarse)').matches;
export const isTouch = () => fingers;
const tell = () => dispatchEvent(new Event('handchange'));
const heed = e => {
  const now = e.pointerType === 'touch' ? true : e.pointerType === 'mouse' ? false : fingers; if (now === fingers) return; fingers = now;
  if (!e.buttons) { tell(); return; } // nothing pressed: switch the screen at once. Mid-press, wait for the release, or the button could slide out from under the finger.
  const up = () => { removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); setTimeout(tell, 60); }; addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
};
for (const n of ['pointerdown', 'pointermove']) globalThis.addEventListener?.(n, heed, true); // before any button hears about it
