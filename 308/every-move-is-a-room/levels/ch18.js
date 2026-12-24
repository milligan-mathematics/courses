// Chapter 18. A sky of words from chapters 1 to 17.
import Sky from '../sky.js';

export default class extends Sky {
  constructor(g) { super(g, { from: 1, to: 17, rounds: 12, me: 18, hello: ['The house is behind you. Every word you learned is a star.', 'I will give you a clue. Find the star it belongs to.'], bye: 'Every move is a room, and you have been in all of them.', end: ['That is all of it, and every word leans on the others.', 'You came in to turn a triangle. Look how far that goes.'] }); this.chord = [40, 52, 59, 64, 68]; }
}
