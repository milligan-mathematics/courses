// Chapter 20. The whole sky: every word in the game.
import Sky from '../sky.js';

export default class extends Sky {
  constructor(g) { super(g, { from: 1, to: 19, rounds: 12, me: 20, hello: ['Every word you found is up here now.', 'Twelve clues. Take your time.'], bye: 'All the small pieces, all in one sky.', end: ['A volume, a length, a wave, a sum with no last term. All of it was small pieces.', 'You added them up.'] }); this.chord = [41, 53, 57, 60, 64, 69]; }
}
