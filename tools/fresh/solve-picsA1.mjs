// Phase 7C: answers for js/freshPicsA1.js worked out again from the picture spec alone (never the template's own numbers).
// SOLVE[id](p, H) returns "" when right, or what is wrong. H: see tools/fresh/pics.test.mjs.
const near = (a, b) => Math.abs(a - b) < 1e-6;
const R = 6;
const val = (t) => {
    t = String(t).trim().replace(/−/g, "-");
    const m = /^(-?)\{(\d+)\/(\d+)\}$/.exec(t); if (m) return (m[1] ? -1 : 1) * m[2] / m[3];
    return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
};
const ptsOf = (t) => [...String(t).matchAll(/\((−?\d+), (−?\d+)\)/g)].map((m) => [val(m[1]), val(m[2])]);
const ptOf = (t) => ptsOf(t)[0] || null;
const xsOf = (t) => [...String(t).matchAll(/x = (−?\d+)/g)].map((m) => val(m[1]));
/** "y = −{1/2}x + 3" -> [m, b]; "y = 3" -> [0, 3] */
function eqMB(t) {
    const s = t.trim().replace(/−/g, "-"), m = /^y = (.*?)x(?: ([+-]) (.+))?$/.exec(s);
    if (!m) { const v = val(s.replace(/^y = /, "")); return Number.isNaN(v) ? null : [0, v]; }
    const c = m[1] === "" ? 1 : m[1] === "-" ? -1 : val(m[1]), b = m[2] ? (m[2] === "-" ? -1 : 1) * val(m[3]) : 0;
    return Number.isNaN(c) || Number.isNaN(b) ? null : [c, b];
}
/** "y = −(x − 2)² + 3" -> { A, B, C } of Ax² + Bx + C */
function parseP(t) {
    const m = /^y = (−?)(?:x|\(x ([+−]) (\d+)\))²(?: ([+−]) (\d+))?$/.exec(t.trim()); if (!m) return null;
    const a = m[1] ? -1 : 1, h = m[2] ? (m[2] === "−" ? 1 : -1) * +m[3] : 0, k = m[4] ? (m[4] === "−" ? -1 : 1) * +m[5] : 0;
    return { A: a, B: -2 * a * h, C: a * h * h + k };
}
const mb = ([[x1, y1], [x2, y2]]) => { const m = (y2 - y1) / (x2 - x1); return [m, y1 - m * x1]; };
/** The parabola through the curve's points (every point must fit it). */
function quad(C) {
    if (!C || C.length < 3) return null;
    const [[x1, y1], [x2, y2], [x3, y3]] = C, d = (x1 - x2) * (x1 - x3) * (x2 - x3);
    const A = (x3 * (y2 - y1) + x2 * (y1 - y3) + x1 * (y3 - y2)) / d, B = (x3 * x3 * (y1 - y2) + x2 * x2 * (y3 - y1) + x1 * x1 * (y2 - y3)) / d;
    const Cc = (x2 * x3 * (x2 - x3) * y1 + x3 * x1 * (x3 - x1) * y2 + x1 * x2 * (x1 - x2) * y3) / d;
    if (!C.every(([x, y]) => near(A * x * x + B * x + Cc, y))) return null;
    return { A, B, C: Cc, f: (x) => A * x * x + B * x + Cc };
}
const sameQ = (a, b) => a && b && near(a.A, b.A) && near(a.B, b.B) && near(a.C, b.C);
/** The one function drawn: a parabola (curve) or a line. */
function fnOf(g) {
    if (g.curve) { const q = quad(g.curve); return q ? q.f : null; }
    if (g.line && g.line.length === 1) { const [m, b] = mb(g.line[0]); return (x) => m * x + b; }
    return null;
}
/** Real roots of Ax² + Bx + C = 0 (A may be 0). */
function roots(A, B, C) {
    if (near(A, 0)) return near(B, 0) ? [] : [-C / B];
    const D = B * B - 4 * A * C; if (D < -1e-9) return []; if (near(D, 0)) return [-B / (2 * A)];
    const s = Math.sqrt(D); return [(-B - s) / (2 * A), (-B + s) / (2 * A)].sort((a, b) => a - b);
}
const onEdge = ([x, y]) => Math.abs(Math.abs(x) - R) < 1e-6 || Math.abs(Math.abs(y) - R) < 1e-6;
const sameSide = (a, b) => (near(a[0], b[0]) && near(Math.abs(a[0]), R)) || (near(a[1], b[1]) && near(Math.abs(a[1]), R));
/** A shaded half-plane: { m, b, side (1 above / −1 below), strict } read from the polygon alone. */
function half(pg) {
    const P = pg.pts, E = [];
    for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; if (!(onEdge(a) && onEdge(c) && sameSide(a, c))) E.push([a, c]); }
    if (E.length !== 1) return null;
    const [[x1, y1], [x2, y2]] = E[0]; if (near(x1, x2)) return null;
    // the polygon's corners are rounded to 0.001, so snap a near-exact slope (halves) and intercept (wholes)
    const snap = (v, d) => (Math.abs(v * d - Math.round(v * d)) < 0.02 ? Math.round(v * d) / d : v);
    const m = snap((y2 - y1) / (x2 - x1), 2), b = snap(y1 - m * x1, 1);
    const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cy = P.reduce((s, p) => s + p[1], 0) / P.length;
    return { m, b, side: cy > m * cx + b ? 1 : -1, strict: !!pg.dash };
}
const holds = (h, x, y) => { const d = y - (h.m * x + h.b); if (near(d, 0)) return !h.strict; return Math.sign(d) === h.side; };
const opOf = (h) => (h.side > 0 ? (h.strict ? ">" : "≥") : (h.strict ? "<" : "≤"));
/** "y ≥ 2x − 1" -> { op, m, b } */
function ineq(t) { const m = /^y ([<>≤≥]) (.+)$/.exec(t.trim()); if (!m) return null; const e = eqMB("y = " + m[2]); return e && { op: m[1], m: e[0], b: e[1] }; }
const matches = (h, q) => h && q && near(h.m, q.m) && near(h.b, q.b) && opOf(h) === q.op;
const distL = (m, b, x, y) => Math.abs(y - m * x - b) / Math.hypot(m, 1);
const lineOK = (L) => L.every(([x, y]) => Math.abs(x) <= R && Math.abs(y) <= R);
const pS = (x, y) => "(" + (x < 0 ? "−" + -x : x) + ", " + (y < 0 ? "−" + -y : y) + ")";
const xsAns = (xs) => xs.map((x) => "x = " + (x < 0 ? "−" + -x : x));
/** A line-and-parabola picture: the parabola, the line, and their crossings. */
function lp(g) {
    const q = quad(g.curve); if (!q || !g.line || g.line.length !== 1) return null;
    const [m, b] = mb(g.line[0]), xs = roots(q.A, q.B - m, q.C - b);
    return { q, m, b, X: xs.map((x) => [x, m * x + b]) };
}

export const SOLVE = {
    /* ---- Alg I.14 ---- */
    "AlgI.14.p01": (p, H) => {
        const e = eqMB(/solution of (y = .+?)\. Which/.exec(p.q)?.[1] || ""); if (!e) return "cannot read the equation";
        const [m, b] = mb(H.g.line[0]); if (!near(m, e[0]) || !near(b, e[1])) return "the drawn line is not the equation";
        const on = (t) => { const P = ptOf(t); return P && near(m * P[0] + b, P[1]); };
        if (!on(p.a)) return "answer " + p.a + " is not on the line";
        return H.wrong.some(on) ? "a wrong choice is on the line" : "";
    },
    "AlgI.14.p02": (p, H) => {
        const e = parseP(/solution of (y = .+?)\. Which/.exec(p.q)?.[1] || ""), q = quad(H.g.curve); if (!e || !sameQ(e, q)) return "the drawn curve is not the equation";
        const on = (t) => { const P = ptOf(t); return P && near(q.f(P[0]), P[1]); };
        if (!on(p.a)) return "answer " + p.a + " is not on the curve";
        return H.wrong.some(on) ? "a wrong choice is on the curve" : "";
    },
    "AlgI.14.p03": (p, H) => {
        const x = val(/The point \((−?\d+), \?\)/.exec(p.q)?.[1] ?? "x"), f = fnOf(H.g); if (!f || Number.isNaN(x)) return "cannot read";
        const y = f(x); if (!Number.isInteger(Math.round(y * 1e6) / 1e6) || Math.abs(y) > 5) return "the y-value is not a readable grid number";
        if (!near(val(p.a), y)) return "answer " + p.a + " but the graph gives " + y;
        return H.wrong.some((w) => near(val(w), y)) ? "a wrong choice is the y-value" : "";
    },
    "AlgI.14.p04": (p, H) => {
        const q = quad(H.g.curve); if (!q) return "the curve is not a parabola";
        const v = H.g.pts[0], vx = -q.B / (2 * q.A); if (!near(v[0], vx) || !near(v[1], q.f(vx))) return "the marked point is not the vertex";
        if (!sameQ(parseP(p.a), q)) return "answer " + p.a + " is not the drawn parabola";
        return H.wrong.some((w) => { const e = parseP(w); return !e || sameQ(e, q); }) ? "a wrong choice is the parabola (or unreadable)" : "";
    },
    "AlgI.14.p05": (p, H) => {
        const q = quad(H.g.curve), e = parseP(/graph of (y = .+?) have/.exec(p.q)?.[1] || ""), c = val(/have y = (−?\d+)\?/.exec(p.q)?.[1] ?? "x");
        if (!sameQ(e, q) || Number.isNaN(c)) return "cannot read the curve or the y-value";
        const xs = roots(q.A, q.B, q.C - c);
        if (xs.some((x) => !near(x, Math.round(x)))) return "a crossing is not a whole-number x";
        const want = xs.map((x) => [Math.round(x), c]);
        const word = ["None", "One", "Two"][want.length];
        const right = (t) => t.startsWith(word + ":") && (want.length ? JSON.stringify(ptsOf(t)) === JSON.stringify(want) : true);
        if (!right(p.a)) return "answer " + p.a + " but the points are " + JSON.stringify(want);
        return H.wrong.some(right) ? "a wrong choice is also right" : "";
    },

    /* ---- Alg I.16 ---- */
    "AlgI.16.p01": (p, H) => {
        const rows = H.g.rows, byX = new Map(), yc = new Map(); rows.forEach(([x, y]) => { byX.set(x, (byX.get(x) || new Set()).add(y)); yc.set(y, (yc.get(y) || 0) + 1); });
        const func = [...byX.values()].every((s) => s.size === 1), yDistinct = [...yc.values()].every((n) => n === 1);
        const truth = (t) => {
            if (t === "Function: each x-value has exactly one y-value") return func;
            if (t === "Function: every y-value is different" || t === "Function: no y-value repeats") return func && yDistinct;
            let m = /^Not a function: x = (−?\d+) has two y-values$/.exec(t); if (m) return (byX.get(val(m[1])) || new Set()).size >= 2;
            m = /^Not a function: the y-value (−?\d+) repeats$/.exec(t); if (m) return false;   // a repeated y never stops a function
            return null;
        };
        if (truth(p.a) !== true) return "answer " + p.a + " is not true of the table";
        return H.wrong.some((w) => truth(w) !== false) ? "a wrong choice is true (or unknown)" : "";
    },
    "AlgI.16.p02": (p, H) => {
        const g = H.g, pts = [];
        if (g.curve) pts.push(...g.curve);
        (g.seg || []).forEach(([a, b]) => { const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); for (let i = 0; i <= n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); });
        const byX = new Map(), byY = new Map(); pts.forEach(([x, y]) => { byX.set(x, (byX.get(x) || new Set()).add(y)); byY.set(y, (byY.get(y) || new Set()).add(x)); });
        const func = [...byX.values()].every((s) => s.size === 1);
        const truth = (t) => {
            if (t === "Function: each x has one y") return func;
            if (t === "Function: each y has one x") return func && [...byY.values()].every((s) => s.size === 1);
            if (t === "Not a function: it is not a straight line") return false;
            let m = /^Not a function: x = (−?\d+) has two y-values$/.exec(t); if (m) return (byX.get(val(m[1])) || new Set()).size >= 2;
            m = /^Not a function: y = (−?\d+) has two x-values$/.exec(t); if (m) return false;   // the horizontal test says nothing
            return null;
        };
        if (truth(p.a) !== true) return "answer " + p.a + " is not true of the graph (function: " + func + ")";
        return H.wrong.some((w) => truth(w) !== false) ? "a wrong choice is true (or unknown)" : "";
    },
    "AlgI.16.p03": (p, H) => {
        const a = val(/What is f\((−?\d+)\)\?/.exec(p.q)?.[1] ?? "x"), f = fnOf(H.g); if (!f) return "cannot read";
        const y = f(a); if (!near(y, Math.round(y)) || Math.abs(y) > 5) return "f(a) is not a readable grid number";
        if (!near(val(p.a), y)) return "answer " + p.a + " but f(" + a + ") = " + y;
        return H.wrong.some((w) => near(val(w), y)) ? "a wrong choice is f(a)" : "";
    },
    "AlgI.16.p04": (p, H) => {
        const c = val(/f\(x\) = (−?\d+)\?/.exec(p.q)?.[1] ?? "x"), [m, b] = mb(H.g.line[0]); if (near(m, 0)) return "a flat line";
        const x = (c - b) / m; if (!near(x, Math.round(x))) return "not a whole-number x";
        const got = (t) => { const v = xsOf(t); return v.length === 1 && near(v[0], x); };
        if (!got(p.a)) return "answer " + p.a + " but x = " + x;
        return H.wrong.some(got) ? "a wrong choice is the x-value" : "";
    },
    "AlgI.16.p05": (p, H) => {
        const rows = H.g.rows, byX = new Map(), yc = new Map(); rows.forEach(([x, y]) => { byX.set(x, (byX.get(x) || new Set()).add(y)); yc.set(y, (yc.get(y) || 0) + 1); });
        const m0 = /^(\w+) says the table does not show a function because the y-value (−?\d+) appears twice/.exec(p.q); if (!m0) return "cannot read the claim";
        const [, n, ds] = m0, d = val(ds);
        if ((yc.get(d) || 0) !== 2) return "the y-value does not appear exactly twice";
        if (![...byX.values()].every((s) => s.size === 1)) return "the table is not a function, so the claim is right";
        const truth = (t) => {
            if (t === n + " is wrong: each x-value still has only one y-value") return true;
            if (t === n + " is right: a function cannot repeat a y-value") return false;
            let m = new RegExp("^" + n + " is right: x = (−?\\d+) has two y-values$").exec(t); if (m) return (byX.get(val(m[1])) || new Set()).size >= 2;
            m = new RegExp("^" + n + " is wrong: the y-value (−?\\d+) appears only once$").exec(t); if (m) return (yc.get(val(m[1])) || 0) === 1;
            return null;
        };
        if (truth(p.a) !== true) return "answer " + p.a + " is not right";
        return H.wrong.some((w) => truth(w) !== false) ? "a wrong choice is right (or unknown)" : "";
    },

    /* ---- Alg I.18 ---- */
    "AlgI.18.p01": (p, H) => {
        const s = lp(H.g); if (!s) return "cannot read the picture";
        if (s.X.length !== 2 || s.X.some(([x, y]) => !near(x, Math.round(x)) || !near(y, Math.round(y)) || Math.abs(x) > 5 || Math.abs(y) > 5)) return "the crossings are not two whole-number points inside the grid";
        const want = JSON.stringify(s.X.map(([x, y]) => [Math.round(x), Math.round(y)]));
        const right = (t) => !/only/.test(t) && JSON.stringify(ptsOf(t)) === want;
        if (!right(p.a)) return "answer " + p.a + " but the crossings are " + want;
        return H.wrong.some(right) ? "a wrong choice names both crossings" : "";
    },
    "AlgI.18.p02": (p, H) => {
        const s = lp(H.g); if (!s) return "cannot read the picture";
        const { q, m, b } = s, A = q.A, B = q.B - m, C = q.C - b, D = B * B - 4 * A * C;
        let want;
        if (near(D, 0)) want = "One solution";
        else if (D > 0) { want = "Two solutions"; if (s.X.some(([x, y]) => !near(x, Math.round(x)) || Math.abs(x) > 5 || Math.abs(y) > 5)) return "a crossing is not a readable point"; }
        else { want = "No solution"; if (Math.abs(D / (4 * A)) < 1.5) return "the line passes too close to the parabola"; }
        if (p.a !== want) return "answer " + p.a + " but " + want;
        return H.wrong.includes(want) ? "dup" : "";
    },
    "AlgI.18.p03": (p, H) => {
        const s = lp(H.g); if (!s) return "cannot read the picture";
        const v = H.g.pts[0], vx = -s.q.B / (2 * s.q.A); if (!near(v[0], vx) || !near(v[1], s.q.f(vx))) return "the marked point is not the vertex";
        const right = (t) => { const [pe, le] = t.split(" and "), e = eqMB(le || ""); return sameQ(parseP(pe || ""), s.q) && e && near(e[0], s.m) && near(e[1], s.b); };
        if (!right(p.a)) return "answer " + p.a + " is not the drawn system";
        return H.wrong.some(right) ? "a wrong choice is the drawn system" : "";
    },
    "AlgI.18.p04": (p, H) => {
        const s = lp(H.g); if (!s || s.X.length !== 2) return "cannot read the picture";
        const m = /^(\w+) says the solutions of the system are x = (−?\d+) and x = (−?\d+)\. (\w+) says they are (.+?)\. Who/.exec(p.q); if (!m) return "cannot read the claims";
        const want = s.X.map(([x, y]) => [Math.round(x), Math.round(y)]);
        if (JSON.stringify(ptsOf(m[5])) !== JSON.stringify(want)) return "the second person's points are not the crossings";
        if (val(m[2]) !== want[0][0] || val(m[3]) !== want[1][0]) return "the first person's x-values are not the crossings' x-values";
        if (p.a !== m[4] + ": a solution is an ordered pair on both graphs") return "answer " + p.a;
        return H.wrong.some((w) => w.startsWith(m[4] + ":")) ? "a wrong choice backs the right person" : "";
    },
    "AlgI.18.p05": (p, H) => {
        const s = lp(H.g); if (!s) return "cannot read the picture";
        const Q = ptOf(p.q), mk = H.g.pts[0]; if (!Q || Q[0] !== mk[0] || Q[1] !== mk[1]) return "the marked point is not the one asked about";
        const onL = near(s.m * Q[0] + s.b, Q[1]), onP = near(s.q.f(Q[0]), Q[1]);
        if (!onL && distL(s.m, s.b, Q[0], Q[1]) < 0.9) return "an off-line point sits too close to the line";
        if (!onP && Math.abs(s.q.f(Q[0]) - Q[1]) < 1) return "an off-curve point sits too close to the curve";
        const T = { both: "A solution: it is on both graphs", curve: "Not a solution: it is on the parabola only", line: "Not a solution: it is on the line only", none: "Not a solution: it is on neither graph" };
        const want = onL && onP ? T.both : onP ? T.curve : onL ? T.line : T.none;
        if (p.a !== want) return "answer " + p.a + " but " + want;
        return H.wrong.includes(want) ? "dup" : "";
    },

    /* ---- Alg I.19 ---- */
    "AlgI.19.p01": (p, H) => {
        const g = H.g, c = val(/solve f\(x\) = (−?\d+)\./.exec(p.q)?.[1] ?? "x"), L = g.line[0];
        if (!near(L[0][1], c) || !near(L[1][1], c)) return "the flat line is not y = c";
        let xs;
        if (g.curve) { const q = quad(g.curve); if (!q) return "the curve is not a parabola"; xs = roots(q.A, q.B, q.C - c); }
        else {   // a V: two segments from the vertex
            const [[V, B1], [V2, B2]] = g.seg; if (V[0] !== V2[0] || V[1] !== V2[1]) return "the V's sides do not meet";
            xs = [B1, B2].map((B) => { const t = (c - V[1]) / (B[1] - V[1]); return t >= 0 && t <= 1 ? V[0] + t * (B[0] - V[0]) : null; }).filter((x) => x != null).sort((a, b) => a - b);
        }
        if (xs.length !== 2 || xs.some((x) => !near(x, Math.round(x)))) return "not two whole-number solutions";
        const got = (t) => !/only/.test(t) && JSON.stringify(xsOf(t)) === JSON.stringify(xs.map(Math.round));
        if (!got(p.a)) return "answer " + p.a + " but x = " + xs.join(", ");
        return H.wrong.some(got) ? "a wrong choice is both solutions" : "";
    },
    "AlgI.19.p02": (p, H) => {
        const [A, B] = H.g.line; if (!lineOK(A) || !lineOK(B)) return "a line point off the grid";
        const [m1, b1] = mb(A), [m2, b2] = mb(B); if (near(m1, m2)) return "parallel";
        const x = (b2 - b1) / (m1 - m2); if (!near(x, Math.round(x))) return "the crossing is not a whole-number x";
        const got = (t) => { const v = xsOf(t); return v.length === 1 && near(v[0], x); };
        if (!got(p.a)) return "answer " + p.a + " but x = " + x;
        return H.wrong.some(got) ? "a wrong choice is the crossing's x" : "";
    },
    "AlgI.19.p03": (p, H) => {
        const eqRows = H.g.rows.filter(([, f, g]) => f === g); if (eqRows.length !== 1) return "not exactly one row with f(x) = g(x)";
        const x = eqRows[0][0], got = (t) => { const v = xsOf(t); return v.length === 1 && v[0] === x; };
        if (!got(p.a)) return "answer " + p.a + " but x = " + x;
        return H.wrong.some(got) ? "a wrong choice is the solution" : "";
    },
    "AlgI.19.p04": (p, H) => {
        const rows = H.g.rows; if (rows.some(([, f, g]) => f === g)) return "a row has f(x) = g(x)";
        const ch = []; for (let i = 0; i + 1 < rows.length; i++) if ((rows[i][1] - rows[i][2]) * (rows[i + 1][1] - rows[i + 1][2]) < 0) ch.push([rows[i][0], rows[i + 1][0]]);
        if (ch.length !== 1) return "not exactly one switch in the table";
        const want = "Between x = " + ch[0][0] + " and x = " + ch[0][1];
        if (p.a !== want) return "answer " + p.a + " but " + want;
        return H.wrong.includes(want) ? "dup" : "";
    },
    "AlgI.19.p05": (p, H) => {
        const s = lp(H.g); if (!s) return "cannot read the picture";
        const x0 = val(/Why is x = (−?\d+) a solution/.exec(p.q)?.[1] ?? "x"), X = s.X.find(([x]) => near(x, x0)); if (!X) return "x is not a crossing";
        const y0 = Math.round(X[1]), S = (n) => (n < 0 ? "−" + -n : String(n));
        if (y0 === 0 || x0 === y0) return "y = 0 or x = y makes a wrong choice true";
        if (near(2 * s.q.A * x0 + s.q.B, s.m)) return "the line is tangent: same slope there";
        const want = "At x = " + S(x0) + ", both graphs have y = " + S(y0) + ", so f(" + S(x0) + ") = g(" + S(x0) + ")";
        if (p.a !== want) return "answer " + p.a + " but " + want;
        return H.wrong.includes(want) ? "dup" : "";
    },

    /* ---- Alg I.20 ---- */
    "AlgI.20.p01": (p, H) => {
        const h = half(H.g.poly[0]); if (!h) return "cannot read the half-plane";
        if (!near(h.b, Math.round(h.b))) return "the boundary's y-intercept is not whole";
        if (!matches(h, ineq(p.a))) return "answer " + p.a + " is not the shaded half-plane (" + opOf(h) + ")";
        return H.wrong.some((w) => matches(h, ineq(w))) ? "a wrong choice is the half-plane" : "";
    },
    "AlgI.20.p02": (p, H) => {
        const h = half(H.g.poly[0]), q = ineq(/ a solution of (y .+?)\? /.exec(p.q)?.[1] || ""); if (!matches(h, q)) return "the picture is not the inequality";
        const Q = ptOf(p.q), mk = H.g.pts[0]; if (!Q || Q[0] !== mk[0] || Q[1] !== mk[1]) return "the marked point is not the one asked about";
        const on = near(Q[1], h.m * Q[0] + h.b); if (!on && distL(h.m, h.b, ...Q) < 0.9) return "a point too close to the line";
        const T = { in: "A solution: it is in the shaded region", out: "Not a solution: it is outside the shaded region", onS: "A solution: it is on a solid boundary line", onD: "Not a solution: it is on a dashed boundary line" };
        const want = on ? (h.strict ? T.onD : T.onS) : holds(h, ...Q) ? T.in : T.out;
        if (p.a !== want) return "answer " + p.a + " but " + want;
        return H.wrong.includes(want) ? "dup" : "";
    },
    "AlgI.20.p03": (p, H) => {
        const h = half(H.g.poly[0]), q = ineq(/ a solution of (y .+?)\? /.exec(p.q)?.[1] || ""); if (!matches(h, q)) return "the picture is not the inequality";
        const ok = (t) => { const P = ptOf(t); return P && holds(h, ...P); };
        const A = ptOf(p.a); if (!ok(p.a) || distL(h.m, h.b, ...A) < 0.9) return "answer " + p.a + " is not clearly in the shaded region";
        return H.wrong.some(ok) ? "a wrong choice is a solution" : "";
    },
    "AlgI.20.p04": (p, H) => {
        const m = /the system (y .+?) and (y .+?)\. Which/.exec(p.q); if (!m) return "cannot read the system";
        const q1 = ineq(m[1]), q2 = ineq(m[2]), h1 = half(H.g.poly[0]), h2 = half(H.g.poly[1]);
        if (!matches(h1, q1) || !matches(h2, q2)) return "the shading is not the two inequalities";
        const ok = (t) => { const P = ptOf(t); return P && holds(h1, ...P) && holds(h2, ...P); };
        const A = ptOf(p.a); if (!ok(p.a) || distL(h1.m, h1.b, ...A) < 0.9 || distL(h2.m, h2.b, ...A) < 0.9) return "answer " + p.a + " is not clearly in both regions";
        return H.wrong.some(ok) ? "a wrong choice is in both regions" : "";
    },
    "AlgI.20.p05": (p, H) => {
        const m0 = /graphed (y .+?)\. What did/.exec(p.q), q = m0 && ineq(m0[1]), h = half(H.g.poly[0]); if (!q || !h) return "cannot read";
        if (!near(h.m, q.m) || !near(h.b, q.b)) return "the drawn line is not the inequality's line";
        const wantStrict = q.op === ">" || q.op === "<", wantSide = q.op === ">" || q.op === "≥" ? 1 : -1;
        const dashWrong = h.strict !== wantStrict, sideWrong = h.side !== wantSide; if (dashWrong && sideWrong) return "two mistakes in one picture";
        const truth = (t) => {
            if (t === "Nothing: the graph is right") return !dashWrong && !sideWrong;
            if (t === "The shading should be on the other side of the line") return sideWrong;
            if (/^The line should be dashed: /.test(t)) return dashWrong && wantStrict;
            if (/^The line should be solid: /.test(t)) return dashWrong && !wantStrict;
            const s = /^The slope should be (.+)$/.exec(t); if (s) return !near(val(s[1]), h.m) ? false : null;   // the slope is right, so changing it is wrong
            return null;
        };
        if (truth(p.a) !== true) return "answer " + p.a + " is not the mistake";
        return H.wrong.some((w) => truth(w) !== false) ? "a wrong choice is right (or unknown)" : "";
    },
};
void pS; void xsAns;
