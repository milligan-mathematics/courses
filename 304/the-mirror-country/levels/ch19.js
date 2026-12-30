// Chapter 19. The whole sky: every word there is.
import Sky from '../sky.js';

export default class extends Sky {
  constructor(g) { super(g, { from: 1, to: 18, rounds: 16, me: 19, hello: ['All of it, in one sky.', 'I will give you a clue. Find the star it belongs to.'], bye: 'You have been to three worlds. You can tell them apart with a triangle.', end: ['For two thousand years people asked whether the fifth postulate had to be true.', 'You have walked through two worlds where it is not. Look at how it all hangs together.'] }); this.chord = [38, 50, 57, 62, 66, 69]; }
}
