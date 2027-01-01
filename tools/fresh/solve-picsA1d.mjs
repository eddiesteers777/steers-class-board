// Answers for js/freshPicsA1d.js worked out again from the picture spec.
const txt = (p, H) => H.FIG.stripFigures(p.q);
const S = (n) => (n < 0 ? "−" + Math.abs(n) : String(n));
const pt = (x, y) => "(" + S(x) + ", " + S(y) + ")";
const ok = (p, want) => (p.a === want ? "" : "answer " + p.a + " but picture gives " + want);
const mb = (L) => { const [[x1, y1], [x2, y2]] = L; const m = (y2 - y1) / (x2 - x1); return [m, y1 - m * x1]; };
const eq = (m, b) => "y = " + (m === 1 ? "" : m === -1 ? "−" : S(m)) + "x" + (b === 0 ? "" : b > 0 ? " + " + b : " − " + -b);
const vertex = (C) => { let best = C[0]; for (const q of C) if (q[1] < best[1] || (C[0][1] > C[Math.floor(C.length / 2)][1] && q[1] > best[1])) best = q; const mid = C.reduce((a, b) => (Math.abs(b[0]) < Math.abs(a[0]) && C.some((z) => z[0] === -b[0]) ? b : a), C[0]); void mid; const ys = C.map((q) => q[1]); const up = Math.min(...ys) === C.find((q) => q[1] === Math.min(...ys))[1] && C.filter((q) => q[1] === Math.min(...ys)).length <= 2; const yv = up ? Math.min(...ys) : Math.max(...ys); return C.find((q) => q[1] === yv); };
const tableRows = (g) => g.rows;

export const SOLVE = {
    "AlgI.21.p01": (p, H) => { const x = +/x = (\d+)/.exec(txt(p, H))[1]; const row = H.g.rows.find((r) => r[0] === x); return ok(p, String(row[1])); },
    "AlgI.21.p02": (p, H) => ok(p, String(H.g.rows[1][1] - H.g.rows[0][1])),
    "AlgI.21.p03": (p, H) => { const [m, b] = mb(H.g.line[0]); return ok(p, eq(m, b)); },
    "AlgI.21.p04": (p, H) => { const m = /y = (\d+)x \+ (\d+)/.exec(txt(p, H)); const same = H.g.rows.every(([x, y]) => +m[1] * x + +m[2] === y); return same ? (/^Yes/.test(p.a) ? "" : "table matches") : (/^No/.test(p.a) ? "" : "table does not match"); },
    "AlgI.21.p05": (p, H) => { const [m, b] = mb(H.g.line[0]); return p.a.includes(eq(m, b)) ? "" : "equation not read from the line"; },
    "AlgI.21.p06": (p, H) => { const r = H.g.rows; const a = r[1][1] - r[0][1], b = r[1][2] - r[0][2]; return ok(p, b > a ? "Function B has the greater rate." : "Function A has the greater rate."); },

    "AlgI.23.p01": (p, H) => { const v = H.g.pts[0]; return ok(p, "Up " + v[1]); },
    "AlgI.23.p02": (p, H) => { const v = H.g.pts[0]; return ok(p, "Right " + v[0]); },
    "AlgI.23.p03": (p, H) => { const [h, k] = H.g.pts[0]; return ok(p, "y = (x − " + h + ")² + " + k); },
    "AlgI.23.p04": (p, H) => ok(p, "Reflected over the x-axis"),
    "AlgI.23.p05": (p, H) => { const h = H.g.pts[0][0]; return p.a.includes("right " + h) ? "" : "shift direction wrong"; },
    "AlgI.23.p06": (p, H) => { const [h, k] = H.g.pts[0]; return ok(p, "Right " + h + " and up " + k); },

    "AlgI.28.p01": (p, H) => { const [, b] = mb(H.g.line[0]); return ok(p, S(b)); },
    "AlgI.28.p02": (p, H) => { const [h, k] = H.g.pts[0]; return ok(p, pt(h, k)); },
    "AlgI.28.p03": (p, H) => { const [m, b] = mb(H.g.line[0]); return ok(p, S(-b / m)); },
    "AlgI.28.p04": (p, H) => { const [h, k] = H.g.pts[0]; const up = H.g.curve[0].some((q) => q[1] > k); return ok(p, (up ? "Minimum " : "Maximum ") + S(k)); },
    "AlgI.28.p05": (p, H) => { const [h, k] = H.g.pts[0]; return p.a.includes(pt(h, k)) ? "" : "vertex wrong"; },
    "AlgI.28.p06": (p, H) => ok(p, "The greatest height is " + H.g.pts[0][1] + "."),

    "AlgI.30.p01": (p, H) => { const [m, b] = mb(H.g.line[0]), [x, y] = H.g.pts[0]; const on = Math.abs(m * x + b - y) < 1e-9; return ok(p, on ? "On the line: the point matches the graph." : "Not on the line: the point misses the graph."); },
    "AlgI.30.p02": (p, H) => { const [m, b] = mb(H.g.line[0]); const xi = -b / m; return ok(p, "y-intercept " + S(b) + ", x-intercept " + S(xi)); },
    "AlgI.30.p03": (p, H) => { const [h, k] = H.g.pts[0]; const inner = h === 0 ? "x" : h > 0 ? "(x − " + h + ")" : "(x + " + -h + ")"; return ok(p, "y = " + inner + "²" + (k === 0 ? "" : k > 0 ? " + " + k : " − " + -k)); },
    "AlgI.30.p04": (p, H) => { const [m] = mb(H.g.line[0]); return ok(p, m > 0 ? "As x increases, y increases." : "As x increases, y decreases."); },
    "AlgI.30.p05": (p, H) => { const [, b] = mb(H.g.line[0]); return p.a.includes("y-intercept is " + S(b)) ? "" : "intercept wrong"; },
    "AlgI.30.p06": (p, H) => { const [h, k] = H.g.pts[0]; return ok(p, "A lowest point at " + pt(h, k)); },

    "AlgI.36.p01": (p, H) => ok(p, String(H.g.rows[0][1])),
    "AlgI.36.p02": (p, H) => ok(p, String(H.g.rows[0][3])),
    "AlgI.36.p03": (p, H) => { const a = H.g.rows[0][1], tot = H.g.rows[2][3]; return ok(p, (100 * a / tot) + "%"); },
    "AlgI.36.p04": (p, H) => { const a = H.g.rows[0][1], row = H.g.rows[0][3]; return ok(p, (100 * a / row) + "%"); },
    "AlgI.36.p05": (p, H) => { const a = H.g.rows[0][1], row = H.g.rows[0][3]; return p.a.includes((100 * a / row) + "%") ? "" : "row percent wrong"; },
    "AlgI.36.p06": (p, H) => { const a = H.g.rows[0][1], row = H.g.rows[0][3]; return ok(p, "Marginal: " + row + ". Joint: " + a + "."); },
};
void tableRows;
void vertex;
