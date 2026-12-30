// Chapter 18. The whole sky: every word there is.
import Sky from '../sky.js';

export default class extends Sky {
  constructor(g) { super(g, { from: 1, to: 17, rounds: 16, me: 18, hello: ['Every word in the cloud, all at once.', 'I will give you a clue. Find the star it belongs to.'], bye: 'Now go look at some real data. You know what to ask it.', end: ['Choose a model. Choose a loss. Search. And keep some data locked away to tell you the truth.', 'Everything you met here is a piece of that.'] }); this.chord = [41, 48, 57, 60, 64, 67]; }
}
