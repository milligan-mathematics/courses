// The graph itself: ideas, connections, and how to walk them. Shared by the map (app.js) and the flying view (fly/).
export const KIND = {
  definition: 'Definition', theorem: 'Theorem or method', example: 'Example', insight: 'Insight', big: 'Big idea',
};

export function build(data) {
  const nodes = data.nodes, byId = new Map(nodes.map((n, i) => [n.id, Object.assign(n, { i })]));
  const courses = new Map(data.courses.map(c => [c.id, c]));
  const isBig = n => n.k === 'big';
  const strandOf = n => courses.get(n.c).strand;

  // ---- the graph itself -------------------------------------------------------------------------------------------
  // Each edge is [lower, upper, type, reason]; type n = needs, x = example of, g = generalizes, r = related, b = big idea.
  const edges = data.edges.map(([a, b, t, why]) => ({ a: byId.get(a), b: byId.get(b), t, why }));
  for (const n of nodes) { n.down = []; n.up = []; n.side = []; n.big = []; }
  for (const e of edges) {
    if (e.t === 'b') { e.a.big.push(e); e.b.big.push(e); }
    else if (e.t === 'r') { e.a.side.push(e); e.b.side.push(e); }
    else { e.a.up.push(e); e.b.down.push(e); }
  }
  const other = (e, n) => (e.a === n ? e.b : e.a);
  const degree = n => n.down.length + n.up.length + n.side.length;

  /** Everything underneath (or above) an idea, with how many steps away it is. Only real prerequisites count. */
  function reach(start, dir) {
    const dist = new Map([[start, 0]]), used = [], queue = [start];
    for (const n of queue) {
      for (const e of n[dir]) {
        if (e.t === 'g') continue;                       // a wider version of an idea isn't a prerequisite for it
        const m = other(e, n);
        used.push(e);
        if (!dist.has(m)) { dist.set(m, dist.get(n) + 1); queue.push(m); }
      }
    }
    return { dist, used };
  }

  /** Shortest chain of connections between two ideas. `tired` makes used edges expensive, to find another way. */
  function connect(from, to, tired) {
    const cost = { n: 1, x: 1.05, g: 1, r: 1.1, b: 1.9 };
    const best = new Map([[from, 0]]), via = new Map(), open = new Set([from]);
    while (open.size) {
      let n = null;
      for (const m of open) if (!n || best.get(m) < best.get(n)) n = m;
      if (n === to) break;
      open.delete(n);
      for (const e of [...n.down, ...n.up, ...n.side, ...n.big]) {
        const m = other(e, n), d = best.get(n) + cost[e.t] * (1 + 2.5 * (tired.get(e) || 0));
        if (d < (best.get(m) ?? Infinity)) { best.set(m, d); via.set(m, e); open.add(m); }
      }
    }
    if (!via.has(to)) return null;
    const path = [];
    for (let n = to; n !== from;) { const e = via.get(n); path.unshift({ e, to: n }); n = other(e, n); }
    return path;
  }

  return { nodes, byId, courses, isBig, strandOf, edges, other, degree, reach, connect };
}
