// Chapter 9. A sky of words from chapters 1 to 8.
import Sky from '../sky.js';

export default class extends Sky {
  constructor(g) { super(g, { from: 1, to: 8, rounds: 8, me: 9, hello: ['The house is behind you. Every word you learned is a star.', 'I will give you a clue. Find the star it belongs to.'], bye: 'That is a whole house of groups.', end: ['That is the first act. Every one of these words leans on the others.', 'Next, the houses start talking to each other.'] }); this.chord = [43, 55, 58, 62, 65]; }
}
