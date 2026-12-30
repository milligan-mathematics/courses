// Chapter 10. A sky of words from chapters 1 to 9.
import Sky from '../sky.js';

export default class extends Sky {
  constructor(g) { super(g, { from: 1, to: 9, rounds: 8, me: 10, hello: ['The road is behind you. Every word you learned is a star.', 'I will give you a clue. Find the star it belongs to.'], bye: 'That is act one: slice it, name one piece, add them all up.', end: ['Every one of these was the same idea. Cut it small, and add.', 'Next, the pieces learn to turn, and then the sums stop ending.'] }); this.chord = [43, 55, 59, 62, 67]; }
}
