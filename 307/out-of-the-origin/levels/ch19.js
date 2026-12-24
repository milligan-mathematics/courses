// Chapter 19. The constellation again, with every word from both acts.
import Sky8 from '../sky.js';

export default class extends Sky8 {
  constructor(g) { super(g, { from: 1, to: 18, rounds: 12, me: 19, end: ['That is all of it. Sixty-one words, and every one of them leans on the others.', 'You woke up at the zero vector with nowhere to go. Look at how far you can go now.'] }); this.chord = [38, 50, 57, 62, 66, 69]; }
}
