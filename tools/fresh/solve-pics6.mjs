// Answers for js/freshPics6.js worked out again from the picture spec.
const txt = (p, H) => H.FIG.stripFigures(p.q);
const S = (n) => (n < 0 ? "−" + Math.abs(n) : String(n));
const pt = (x, y) => "(" + S(x) + ", " + S(y) + ")";
const ok = (p, want) => (p.a === want ? "" : "answer " + p.a + " but picture gives " + want);

export const SOLVE = {
    "6.10.p01": (p, H) => ok(p, S(H.g.dots[0].at)),
    "6.10.p02": (p, H) => ok(p, S(-H.g.dots[0].at)),
    "6.10.p03": (p, H) => { const [a, b] = H.g.dots.map((d) => d.at); return ok(p, Math.abs(b) > Math.abs(a) ? "B is farther from 0." : "A is farther from 0."); },
    "6.10.p04": (p, H) => { const [a, b] = H.g.dots.map((d) => d.at); return ok(p, Math.abs(a - b) + " units"); },
    "6.10.p05": (p, H) => (p.a.includes(S(H.g.dots[0].at)) ? "" : "mistake answer does not name the marked point"),
    "6.10.p06": (p, H) => { const c = H.g.ray.at, op = H.g.ray.dir > 0 ? (H.g.dots[0].open ? ">" : "≥") : (H.g.dots[0].open ? "<" : "≤"); return ok(p, "x " + op + " " + S(c)); },

    "6.11.p01": (p, H) => { const [x, y] = H.g.pts[0]; return ok(p, pt(x, y)); },
    "6.11.p02": (p, H) => { const [x, y] = H.g.pts[0]; const q = x > 0 && y > 0 ? 1 : x < 0 && y > 0 ? 2 : x < 0 && y < 0 ? 3 : 4; return ok(p, "Quadrant " + q); },
    "6.11.p03": (p, H) => { const [x, y] = H.g.pts[0]; return ok(p, /x-axis/.test(txt(p, H)) ? pt(x, -y) : pt(-x, y)); },
    "6.11.p04": (p, H) => { const [[x1], [x2]] = H.g.pts; return ok(p, Math.abs(x2 - x1) + " units"); },
    "6.11.p05": (p, H) => { const [x, y] = H.g.pts[0]; return p.a.includes(pt(x, y)) ? "" : "does not name the marked point"; },
    "6.11.p06": (p, H) => { const [x, y] = H.g.pts[0]; return ok(p, pt(-x, y)); },

    "6.24.p01": (p, H) => { const ask = +/dots are at (\d+)/.exec(txt(p, H))[1]; return ok(p, String(H.g.rows[0].v.filter((x) => x === ask).length)); },
    "6.24.p02": (p, H) => ok(p, String(H.g.rows[0].f[2])),
    "6.24.p03": (p, H) => { const v = H.g.rows[0].v, c = {}; v.forEach((x) => (c[x] = (c[x] || 0) + 1)); const m = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return ok(p, String(m)); },
    "6.24.p04": (p, H) => { const f = H.g.rows[0].f; return ok(p, String(f[3] - f[1])); },
    "6.24.p05": (p, H) => { const v = H.g.rows[0].v; return ok(p, String(Math.max(...v))); },
    "6.24.p06": (p, H) => (p.a.includes("median is " + H.g.rows[0].f[2]) ? "" : "median not read from the box"),

    "6.25.p01": (p, H) => { const pts = H.g.poly[0].pts; return ok(p, Math.abs(pts[1][0] - pts[0][0]) + " units"); },
    "6.25.p02": (p, H) => { const P = H.g.pts, xs = [...new Set(P.map((q) => q[0]))], ys = [...new Set(P.map((q) => q[1]))]; const miss = xs.flatMap((x) => ys.map((y) => [x, y])).find(([x, y]) => !P.some((q) => q[0] === x && q[1] === y)); return ok(p, pt(miss[0], miss[1])); },
    "6.25.p03": (p, H) => { const pts = H.g.poly[0].pts, w = Math.abs(pts[1][0] - pts[0][0]), h = Math.abs(pts[2][1] - pts[1][1]); return ok(p, 2 * (w + h) + " units"); },
    "6.25.p04": (p, H) => { const pts = H.g.poly[0].pts, w = Math.abs(pts[1][0] - pts[0][0]), h = Math.abs(pts[2][1] - pts[1][1]); return ok(p, w * h + " square units"); },
    "6.25.p05": (p, H) => { const pts = H.g.poly[0].pts; return p.a.includes(Math.abs(pts[1][0] - pts[0][0]) + " units") ? "" : "side length wrong"; },
    "6.25.p06": (p, H) => { const P = H.g.pts, s = Math.max(...P.map((q) => q[0])) - 1; return ok(p, pt(1 + s, 1 + s)); },
};
