// Chapter 9. The first sky: every word of act one.
import Sky from '../sky.js';

export default class extends Sky {
  constructor(g) { super(g, { from: 1, to: 8, rounds: 10, me: 9, hello: ['The fireflies went up. Every one of them is a word now.', 'I will give you a clue. Find the star it belongs to.'], bye: 'Next: chances, streets, and sheets that fold.', end: ['A model, a loss, and a search. That is most of it.', 'Next, the swarm will have more than one shape in it.'] }); this.chord = [43, 50, 55, 59, 62]; }
}
