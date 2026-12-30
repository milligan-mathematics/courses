// Chapter 12. The ceiling of stars: every word in the shop.
import Sky from '../sky.js';

export default class extends Sky {
  constructor(g) { super(g, { from: 1, to: 11, rounds: 12, me: 12, hello: ['The shop has a glass ceiling. Every word you found is up there now.', 'I will give you a clue. Find the star it belongs to.'], bye: 'The shop opens at nine. You know how everything in it works.', end: ['Bundles, pieces, rows and shares. All of arithmetic is made of them.', 'Now you can show somebody else.'] }); this.chord = [45, 52, 57, 61, 64, 69]; }
}
