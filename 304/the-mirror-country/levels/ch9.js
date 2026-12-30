// Chapter 9. The first sky: every word of act one.
import Sky from '../sky.js';

export default class extends Sky {
  constructor(g) { super(g, { from: 1, to: 8, rounds: 10, me: 9, hello: ['Look up. Every word you have earned so far is hanging there.', 'I will give you a clue. Find the star it belongs to.'], bye: 'Next: maps that can send any three points anywhere, and worlds with no edge.', end: ['Mirrors, all the way down. Turns, slides and round mirrors are all made of them.', 'Now let the mirrors build whole worlds.'] }); this.chord = [40, 52, 56, 59, 63]; }
}
