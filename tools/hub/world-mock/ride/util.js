/* Mock-up only. two(g): a thin surface seen from both sides (the outside world's solid material draws front faces only). */
export function two(g) {
    const V = g.p.length / 3, cat = (a, b) => { const o = new a.constructor(a.length * 2); o.set(a); o.set(b, a.length); return o; };
    const n2 = g.n.map((x) => -x), i2 = new Uint32Array(g.i.length); for (let k = 0; k < g.i.length; k += 3) { i2[k] = g.i[k] + V; i2[k + 1] = g.i[k + 2] + V; i2[k + 2] = g.i[k + 1] + V; }
    const r = { p: cat(g.p, g.p), n: cat(g.n, n2), c: cat(g.c, g.c), t: cat(g.t, g.t), i: cat(g.i, i2) }; if (g.q) r.q = cat(g.q, g.q); r.round = g.round; if (g.k) r.k = cat(g.k, g.k); if (g.b) r.b = cat(g.b, g.b); return r;
}
