/* ==========================================
   Anchor Board — Fresh numbers with pictures, Phase 7C (Dec 4, 2026): Algebra I for 8th Accelerated, Alg I.14, I.16,
   I.18–I.20 (graphs and tables). Same shape and rules as js/freshPics7.js; js/freshPics.js gathers these.
   Tests: tools/fresh/pics.test.mjs with tools/fresh/solve-picsA1.mjs (every answer worked out again from the picture).
   Every graph sits on the −6..6 grid. Parabolas are y = ±(x − h)² + k, drawn as a smooth curve through their whole-number
   points; lines and parabolas only ever meet at those points, so a crossing is always a point you can read.
   Alg I.20 half-planes: the graph's "poly" shades the solution region (its outline dashed for < and >).
========================================== */
import { F, choices, lin } from "./freshCore.js?v=2";

const tok = (type, spec) => "[[" + type + " " + JSON.stringify(spec) + "]]";
const R = 6;
const G6 = (extra) => tok("graph", Object.assign({ x: [-R, R], y: [-R, R], size: 11 }, extra));
const sn = (n) => (n < 0 ? "−" + Math.abs(n) : String(n));
const pt = (x, y) => "(" + sn(x) + ", " + sn(y) + ")";
const SL = [[1, 1], [2, 1], [3, 1], [-1, 1], [-2, 1], [-3, 1], [1, 2], [-1, 2]];
const FLIP = { ">": "<", "<": ">", "≥": "≤", "≤": "≥" };
const LOOSE = { ">": "≥", "≥": ">", "<": "≤", "≤": "<" };
const NAMES = [["Ana", "Ben"], ["Mia", "Leo"], ["Zoe", "Kai"], ["Ivy", "Max"], ["Ella", "Sam"]];
const rd = (v) => Math.round(v * 1000) / 1000;

/** Whole-number points of the line through (x0, y0) with slope p/q on the grid. */
function lattice(x0, y0, [p, q]) { const out = []; for (let x = -R; x <= R; x++) { const t = (x - x0) * p; if (t % q) continue; const y = y0 + t / q; if (y >= -R && y <= R) out.push([x, y]); } return out; }
const ends = (P) => [P[0], P[P.length - 1]];
/** A line y = (p/q)x + b, b whole, with at least 4 grid points. */
function aLine(r, b0 = 0) {
    const s = r.pick(SL), b = r.signed(b0, 4), L = lattice(0, b, s); if (L.length < 4) return null;
    return { s, m: s[0] / s[1], b, L, f: (x) => b + (x * s[0]) / s[1], eq: "y = " + lin(F(s[0], s[1]), F(b)) };
}
const lineText = (m, b) => "y = " + lin(F(m), F(b));
/** y = a(x − h)² + k with a = ±1, and its whole-number points on the grid (at least 5). */
function para(r, hMax = 3) {
    const a = r.sign(), h = r.signed(0, hMax), k = a > 0 ? r.int(-5, 1) : r.int(-1, 5);
    const f = (x) => a * (x - h) ** 2 + k, C = [];
    for (let x = -R; x <= R; x++) if (Math.abs(f(x)) <= R) C.push([x, f(x)]);
    if (C.length < 5) return null;
    return { a, h, k, f, C, eq: pEq(a, h, k) };
}
function pEq(a, h, k) { return "y = " + (a < 0 ? "−" : "") + (h === 0 ? "x²" : "(x " + (h > 0 ? "− " : "+ ") + Math.abs(h) + ")²") + (k ? (k > 0 ? " + " : " − ") + Math.abs(k) : ""); }
const inner = (P, lim = 5) => P.filter(([x, y]) => Math.abs(x) <= lim && Math.abs(y) <= lim);

/** The part of the grid on one side of y = mx + b (s = 1 above, −1 below), as a polygon. */
function halfPoly(m, b, s) {
    const box = [[-R, -R], [R, -R], [R, R], [-R, R]], v = ([x, y]) => s * (y - (m * x + b)), out = [];
    for (let i = 0; i < 4; i++) {
        const P = box[i], Q = box[(i + 1) % 4], vp = v(P), vq = v(Q);
        if (vp >= 0) out.push(P);
        if ((vp > 0 && vq < 0) || (vp < 0 && vq > 0)) { const t = vp / (vp - vq); out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]); }
    }
    return out.map(([x, y]) => [rd(x), rd(y)]).filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
}
const sideOf = (op) => (op === ">" || op === "≥" ? 1 : -1);
const strict = (op) => op === ">" || op === "<";
const ineqText = (op, s, b) => "y " + op + " " + lin(F(s[0], s[1]), F(b));
const holds = (op, m, b, x, y) => ({ ">": y > m * x + b, "≥": y >= m * x + b, "<": y < m * x + b, "≤": y <= m * x + b })[op];
const dist = (m, b, x, y) => Math.abs(y - m * x - b) / Math.hypot(m, 1);
const gridPts = () => { const out = []; for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) out.push([x, y]); return out; };

export const TEMPLATES = [
    /* ===== Alg I.14: a graph is the set of all solutions ===== */
    { id: "AlgI.14.p01", std: "Alg I.14", lvl: 1, pic: "graph", name: "Which ordered pair is a solution? (a line)",
        make(r) {
            const L = aLine(r); if (!L) return null;
            const P = r.pick(inner(L.L).filter(([x]) => x !== 0)); if (!P) return null;
            const [x, y] = P, off = ([u, v]) => Math.abs(u) <= R && Math.abs(v) <= R && L.f(u) !== v;
            const W = [[y, x] /* x and y swapped */, [x, y + 1] /* read one square off */, [x, -y] /* lost the sign */, [-x, y] /* lost the sign of x */, [x + 1, y]].filter(off).map((p) => pt(...p));
            const ans = pt(x, y);
            return { q: "The graph shows every solution of " + L.eq + ". Which ordered pair is a solution? " + G6({ line: [ends(L.L)] }), a: ans,
                ch: choices(r, ans, W.slice(0, 3), W.slice(3)),
                st: ["Every point on the line is a solution, and every solution is on the line.", "Find each point on the grid, or put its x and y into the equation and check."] };
        } },
    { id: "AlgI.14.p02", std: "Alg I.14", lvl: 1, pic: "graph", name: "Which ordered pair is a solution? (a parabola)",
        make(r) {
            const P = para(r); if (!P) return null;
            const N = r.pick(inner(P.C).filter(([x]) => x !== P.h)); if (!N) return null;
            const [x, y] = N, off = ([u, v]) => Math.abs(u) <= R && Math.abs(v) <= R && P.f(u) !== v;
            const W = [[y, x] /* swapped */, [x, y + 1] /* one square off */, [x, -y] /* lost the sign */, [x + 1, y], [x, y - 1]].filter(off).map((p) => pt(...p));
            const ans = pt(x, y);
            return { q: "The graph shows every solution of " + P.eq + ". Which ordered pair is a solution? " + G6({ curve: P.C }), a: ans,
                ch: choices(r, ans, W.slice(0, 3), W.slice(3)),
                st: ["A point is a solution exactly when it is on the curve.", "Check: put the x-value into the equation. Do you get the y-value?"] };
        } },
    { id: "AlgI.14.p03", std: "Alg I.14", lvl: 2, pic: "graph", name: "Read the missing coordinate of a point on the graph",
        make(r) {
            const useP = r.next() < 0.5, G = useP ? para(r) : aLine(r); if (!G) return null;
            const pts = useP ? G.C : G.L, f = G.f;
            const N = r.pick(inner(pts).filter(([x, y]) => x !== y && y !== -x)); if (!N) return null;
            const [x, y] = N, spec = useP ? { curve: G.C } : { line: [ends(G.L)] };
            const ans = sn(y), next = Number.isInteger(f(x + 1)) && Math.abs(f(x + 1)) <= R ? sn(f(x + 1)) : null;
            return { q: "The point (" + sn(x) + ", ?) is on the graph. What is the missing y-value? " + G6(spec), a: ans,
                ch: choices(r, ans, [sn(x) /* copied the x-value */, sn(-y) /* lost the sign */, next /* read the next grid line */], [sn(y + 1), sn(y - 1)]),
                st: ["Find x = " + sn(x) + " on the x-axis.", "Go straight up or down to the graph, then across to the y-axis."] };
        } },
    { id: "AlgI.14.p04", std: "Alg I.14", lvl: 2, pic: "graph", name: "Which equation has this graph? (a parabola)",
        make(r) {
            const P = para(r); if (!P || !P.h || !P.k) return null;
            const ans = P.eq;
            return { q: "Which equation has this graph? " + G6({ curve: P.C, pts: [[P.h, P.k]] }), a: ans,
                ch: choices(r, ans, [pEq(P.a, -P.h, P.k) /* the sign inside the brackets */, pEq(P.a, P.h, -P.k) /* the sign of k */, pEq(-P.a, P.h, P.k) /* opens the other way */], [pEq(-P.a, -P.h, P.k)]),
                st: ["The marked point is the vertex (h, k): it goes into y = (x − h)² + k.", "Opens up: the x² part is positive. Opens down: it is negative."] };
        } },
    { id: "AlgI.14.p05", std: "Alg I.14", lvl: 3, pic: "graph", name: "How many points on the graph have this y-value?",
        make(r) {
            const P = para(r, 2); if (!P) return null;
            const kind = r.pick(["two", "two", "one", "none"]);
            let c, ans, W;
            if (kind === "two") {
                const d = r.int(1, 3); c = P.k + P.a * d * d; const x1 = P.h - d, x2 = P.h + d;
                if (Math.abs(c) > 5 || Math.abs(x1) > R || Math.abs(x2) > R) return null;
                ans = "Two: " + pt(x1, c) + " and " + pt(x2, c);
                W = ["One: " + pt(x2, c) /* forgot the other side */, c !== x1 || c !== x2 ? "Two: " + pt(c, x1) + " and " + pt(c, x2) : null /* swapped */, "None: the graph never reaches y = " + sn(c), "One: " + pt(P.h, P.k)];
            } else if (kind === "one") {
                c = P.k; if (Math.abs(c) > 5) return null;
                ans = "One: " + pt(P.h, P.k);
                W = ["Two: " + pt(P.h - 1, c) + " and " + pt(P.h + 1, c) /* guessed two, one each side */, "None: the graph never reaches y = " + sn(c), P.h !== P.k ? "One: " + pt(P.k, P.h) : null /* swapped */, "Two: " + pt(P.h - 2, c) + " and " + pt(P.h + 2, c)];
            } else {
                c = P.k - P.a * r.int(2, 3); if (Math.abs(c) > 5) return null;
                ans = "None: the graph never reaches y = " + sn(c);
                W = ["One: " + pt(P.h, P.k) /* named the vertex */, "Two: " + pt(P.h - 1, c) + " and " + pt(P.h + 1, c), "One: " + pt(P.h, c) /* straight above or below the vertex */];
            }
            return { q: "How many points on the graph of " + P.eq + " have y = " + sn(c) + "? Name them. " + G6({ curve: P.C }), a: ans,
                ch: choices(r, ans, W.slice(0, 3), W.slice(3)),
                st: ["Picture the flat line y = " + sn(c) + ". Where does it meet the curve?", "A parabola is symmetric: a point on one side of the vertex has a partner on the other side."] };
        } },

    /* ===== Alg I.16: relations and functions from pictures ===== */
    { id: "AlgI.16.p01", std: "Alg I.16", lvl: 1, pic: "table", name: "Is the relation in the table a function?",
        make(r) {
            const func = r.next() < 0.55, xs = r.shuffle([-3, -2, -1, 0, 1, 2, 3, 4]).slice(0, func ? 5 : 4);
            const rows = xs.map((x) => [x, r.signed(0, 9)]);
            if (func) { const i = r.int(0, 4), j = (i + r.int(1, 4)) % 5; rows[j][1] = rows[i][1]; }   // a repeated y (the trap)
            else { const i = r.int(0, 3); let y = r.signed(0, 9); if (y === rows[i][1]) y += 2; rows.splice(r.int(0, 4), 0, [rows[i][0], y]); }
            const yCount = new Map(); rows.forEach(([, y]) => yCount.set(y, (yCount.get(y) || 0) + 1));
            const repY = [...yCount].find(([, n]) => n > 1);
            const byX = new Map(); rows.forEach(([x, y]) => byX.set(x, (byX.get(x) || new Set()).add(y)));
            const twoX = [...byX].find(([, s]) => s.size > 1), oneX = [...byX].filter(([, s]) => s.size === 1).map(([x]) => x);
            const YES = "Function: each x-value has exactly one y-value", NOY = (y) => "Not a function: the y-value " + sn(y) + " repeats", NOX = (x) => "Not a function: x = " + sn(x) + " has two y-values";
            let ans, W;
            if (func) { if (!repY) return null; ans = YES; W = [NOY(repY[0]) /* a repeated y is fine */, NOX(r.pick(oneX)) /* misread a row */, "Function: every y-value is different" /* false: one repeats */]; }
            else { if (repY) return null; ans = NOX(twoX[0]); W = [YES, NOX(r.pick(oneX)), "Function: no y-value repeats" /* looked at y, not x */]; }
            return { q: "Is the relation in the table a function? " + tok("table", { cols: ["x", "y"], rows }), a: ans,
                ch: choices(r, ans, W),
                st: ["A function gives each input (x) exactly one output (y).", "Look for an x-value that appears twice with different y-values. A y-value can repeat."] };
        } },
    { id: "AlgI.16.p02", std: "Alg I.16", lvl: 2, pic: "graph", name: "Is the graphed relation a function?",
        make(r) {
            const kind = r.pick(["up", "side", "v", "sidev"]), h = r.signed(0, 2), k = r.signed(0, 2), s = r.sign();
            let spec, pts = [];
            if (kind === "up" || kind === "side") {
                for (let d = -3; d <= 3; d++) { const u = h + d, w = k + s * d * d; if (Math.abs(w) <= R) pts.push(kind === "up" ? [u, w] : [w, u]); }
                pts = pts.filter(([x, y]) => Math.abs(x) <= R && Math.abs(y) <= R); if (pts.length < 5) return null;
                if (kind === "side") pts.sort((p, q) => p[1] - q[1]);
                spec = { curve: pts };
            } else {
                const m = 4, A = [h, k], B = [h - m, k + s * m], C = [h + m, k + s * m];
                const f = kind === "v" ? (p) => p : ([x, y]) => [y, x];
                const seg = [[f(A), f(B)], [f(A), f(C)]]; if (seg.flat().some(([x, y]) => Math.abs(x) > R || Math.abs(y) > R)) return null;
                spec = { seg }; for (let d = -m; d <= m; d++) pts.push(f([h + d, k + s * Math.abs(d)]));
            }
            const byX = new Map(); pts.forEach(([x, y]) => byX.set(x, (byX.get(x) || new Set()).add(y)));
            const two = [...byX].filter(([, S]) => S.size > 1).map(([x]) => x), one = [...byX].filter(([, S]) => S.size === 1).map(([x]) => x);
            const func = !two.length, byY = new Map(); pts.forEach(([x, y]) => byY.set(y, (byY.get(y) || new Set()).add(x)));
            const twoY = [...byY].filter(([, S]) => S.size > 1).map(([y]) => y);
            const YES = "Function: each x has one y", NOX = (x) => "Not a function: x = " + sn(x) + " has two y-values";
            let ans, W;
            if (func) { if (!twoY.length) return null; ans = YES; W = ["Not a function: y = " + sn(r.pick(twoY)) + " has two x-values" /* horizontal, not vertical */, NOX(r.pick(one)) /* misread */, "Not a function: it is not a straight line"]; }
            else { if (!one.length) return null; ans = NOX(r.pick(two)); W = [YES, "Function: each y has one x" /* the horizontal test */, NOX(r.pick(one)) /* an x with only one point */]; }
            return { q: "Is the graphed relation a function? " + G6(spec), a: ans,
                ch: choices(r, ans, W),
                st: ["Run a vertical line across the graph (one x-value).", "If some vertical line meets the graph twice, that x has two y-values: not a function."] };
        } },
    { id: "AlgI.16.p03", std: "Alg I.16", lvl: 2, pic: "graph", name: "Read f(a) from the graph of y = f(x)",
        make(r) {
            const useP = r.next() < 0.5, G = useP ? para(r) : aLine(r); if (!G) return null;
            const pts = useP ? G.C : G.L, f = G.f, N = r.pick(inner(pts).filter(([x, y]) => x !== y && y !== -x)); if (!N) return null;
            const [a, y] = N, spec = useP ? { curve: G.C } : { line: [ends(G.L)] };
            const inv = pts.filter(([, v]) => v === a).map(([u]) => u).filter((u) => u !== y);   // x-values where f(x) = a: read backwards
            const ans = sn(y);
            return { q: "The graph shows y = f(x). What is f(" + sn(a) + ")? " + G6(spec), a: ans,
                ch: choices(r, ans, [inv.length ? sn(inv[0]) : null /* found where f(x) = a instead */, sn(a) /* copied the input */, sn(-y) /* lost the sign */], [sn(y + 1), sn(y - 1)]),
                st: ["f(" + sn(a) + ") means the y-value when x = " + sn(a) + ".", "Find x = " + sn(a) + ", go to the graph, then read across to the y-axis."] };
        } },
    { id: "AlgI.16.p04", std: "Alg I.16", lvl: 2, pic: "graph", name: "For which x is f(x) = c? Use the graph",
        make(r) {
            const L = aLine(r); if (!L) return null;
            const N = r.pick(inner(L.L).filter(([x, y]) => x !== y && x !== -y && x !== 0)); if (!N) return null;
            const [x0, c] = N, fc = L.f(c);
            const ans = "x = " + sn(x0);
            return { q: "The graph shows y = f(x). For what value of x is f(x) = " + sn(c) + "? " + G6({ line: [ends(L.L)] }), a: ans,
                ch: choices(r, ans, ["x = " + sn(c) /* used the output as the input */, Number.isInteger(fc) && Math.abs(fc) <= R && fc !== x0 ? "x = " + sn(fc) : null /* worked out f(c) instead */, "x = " + sn(-x0) /* lost the sign */], ["x = " + sn(x0 + 1), "x = " + sn(L.b)]),
                st: ["f(x) = " + sn(c) + " means the y-value is " + sn(c) + ".", "Find y = " + sn(c) + " on the y-axis, go across to the line, then down or up to the x-axis."] };
        } },
    { id: "AlgI.16.p05", std: "Alg I.16", lvl: 3, pic: "table", name: "Find the mistake: a repeated y-value",
        make(r) {
            const [n] = r.pick(NAMES), xs = r.shuffle([-3, -2, -1, 0, 1, 2, 3, 4]).slice(0, 5).sort((a, b) => a - b);
            const rows = xs.map((x) => [x, r.signed(0, 9)]), i = r.int(0, 4), j = (i + r.int(1, 4)) % 5; rows[j][1] = rows[i][1];
            const d = rows[i][1], cnt = rows.filter(([, y]) => y === d).length; if (cnt !== 2) return null;
            const ans = n + " is wrong: each x-value still has only one y-value";
            return { q: n + " says the table does not show a function because the y-value " + sn(d) + " appears twice. Who is right? " + tok("table", { cols: ["x", "y"], rows }), a: ans,
                ch: choices(r, ans, [n + " is right: a function cannot repeat a y-value" /* the mix-up */, n + " is right: x = " + sn(rows[i][0]) + " has two y-values" /* misread a row */, n + " is wrong: the y-value " + sn(d) + " appears only once" /* misread the table */]),
                st: ["A function: each input (x) has exactly one output (y).", "Two different inputs may share an output. Does any x-value repeat?"] };
        } },

    /* ===== Alg I.18: systems with a line and a parabola, solved on the graph ===== */
    { id: "AlgI.18.p01", std: "Alg I.18", lvl: 1, pic: "graph", name: "Read both solutions of a line-and-parabola system",
        make(r) {
            const g = cross2(r); if (!g) return null;
            const { P, A, B, m, b } = g, two = (u, v) => pt(...u) + " and " + pt(...v);
            const ans = two(A, B), roots = P.C.filter(([, y]) => y === 0);
            return { q: "What are the solutions of the system shown on the graph? " + G6({ curve: P.C, line: [[A, B]] }), a: ans,
                ch: choices(r, ans, [A[0] !== A[1] || B[0] !== B[1] ? two([A[1], A[0]], [B[1], B[0]]) : null /* x and y swapped */, pt(...A) + " only" /* stopped at one crossing */, roots.length === 2 && !(roots[0][0] === A[0] && roots[1][0] === B[0]) ? two(roots[0], roots[1]) /* where the parabola crosses the x-axis */ : null],
                    [two([A[0], 0], [B[0], 0]) /* dropped the y-values */, pt(...B) + " only", two([0, b], B)]),
                st: ["A solution of the system is on BOTH graphs: where the line and the parabola cross.", "Read each crossing as (x, y): across first, then up or down."] };
        } },
    { id: "AlgI.18.p02", std: "Alg I.18", lvl: 2, pic: "graph", name: "How many solutions? A line and a parabola",
        make(r) {
            const kind = r.pick(["two", "one", "none"]), P = para(r, 2); if (!P) return null;
            let L;
            if (kind === "two") { const g = cross2(r, P); if (!g) return null; L = [g.A, g.B]; }
            else if (kind === "one") {
                const x0 = P.h + r.pick([0, 0, -1, 1]), m = 2 * P.a * (x0 - P.h), y0 = P.f(x0); if (Math.abs(y0) > 5 || Math.abs(x0) > 5) return null;
                L = [[x0, y0], [x0 + 1, y0 + m]];
            } else {
                const m = r.pick([0, 0, 1, -1]), gap = r.int(2, 3), x0 = P.h, y0 = P.k - P.a * gap;   // the vertex side away from the curve
                if (m === 0) { if (Math.abs(y0) > 5) return null; L = [[x0, y0], [x0 + 1, y0]]; }
                else { if (Math.abs(y0) > 5) return null; L = [[x0, y0], [x0 + 1, y0 + m]]; }   // u² − mu + gap never reaches 0 (gap ≥ 2)
            }
            const T = { two: "Two solutions", one: "One solution", none: "No solution" }, ans = T[kind];
            return { q: "How many solutions does the system shown on the graph have? " + G6({ curve: P.C, line: [L] }), a: ans,
                ch: choices(r, ans, [...Object.values(T).filter((t) => t !== ans), "Infinitely many solutions" /* thought every point counts */]),
                st: ["Each point where the line meets the parabola is one solution.", "Crosses twice: two. Just touches: one. Never meets: none."] };
        } },
    { id: "AlgI.18.p03", std: "Alg I.18", lvl: 2, pic: "graph", name: "Which system does the graph show?",
        make(r) {
            const g = cross2(r); if (!g) return null;
            const { P, A, B, m, b } = g; if (!P.h || !P.k || !b) return null;
            const sys = (pe, le) => pe + " and " + le, ans = sys(P.eq, lineText(m, b));
            return { q: "Which system of equations does the graph show? " + G6({ curve: P.C, line: [[A, B]], pts: [[P.h, P.k]] }), a: ans,
                ch: choices(r, ans, [sys(pEq(P.a, -P.h, P.k), lineText(m, b)) /* the sign inside the brackets */, sys(P.eq, lineText(m, -b)) /* the line's y-intercept sign */, sys(pEq(P.a, P.h, -P.k), lineText(m, b)) /* the sign of k */],
                    [m ? sys(P.eq, lineText(-m, b)) : null, sys(pEq(-P.a, P.h, P.k), lineText(m, b))]),
                st: ["The marked vertex (h, k) gives the parabola y = (x − h)² + k (with a minus in front if it opens down).", "The line: where does it cross the y-axis (b), and what is its rise over run (m)?"] };
        } },
    { id: "AlgI.18.p04", std: "Alg I.18", lvl: 3, pic: "graph", name: "Find the mistake: solutions are ordered pairs",
        make(r) {
            const g = cross2(r); if (!g) return null;
            const { P, A, B } = g, [n1, n2] = r.shuffle(r.pick(NAMES));
            const ans = n2 + ": a solution is an ordered pair on both graphs";
            return { q: n1 + " says the solutions of the system are x = " + sn(A[0]) + " and x = " + sn(B[0]) + ". " + n2 + " says they are " + pt(...A) + " and " + pt(...B) + ". Who is right? " + G6({ curve: P.C, line: [[A, B]] }), a: ans,
                ch: choices(r, ans, [n1 + ": only the x-values are needed" /* an x alone is not a point */, "Both: they say the same thing", "Neither: the solutions are where the parabola crosses the x-axis"]),
                st: ["A system's solution makes BOTH equations true, so it needs an x AND a y.", "Check each crossing on the graph: it is a point (x, y)."] };
        } },
    { id: "AlgI.18.p05", std: "Alg I.18", lvl: 3, pic: "graph", name: "Is the marked point a solution of the system?",
        make(r) {
            const g = cross2(r); if (!g) return null;
            const { P, A, B, m, b } = g, onL = ([x, y]) => m * x + b === y, onP = ([x, y]) => P.f(x) === y;
            const kind = r.pick(["both", "curve", "line", "none"]);
            let Q = null;
            if (kind === "both") Q = r.pick([A, B]);
            else if (kind === "curve") Q = r.pick(inner(P.C).filter(([x, y]) => dist(m, b, x, y) >= 0.9));
            else if (kind === "line") Q = r.pick(inner(lattice(0, b, [m, 1])).filter(([x, y]) => Math.abs(P.f(x) - y) >= 1));
            else Q = r.pick(gridPts().filter(([x, y]) => dist(m, b, x, y) >= 0.9 && Math.abs(P.f(x) - y) >= 2));
            if (!Q) return null;
            const T = { both: "A solution: it is on both graphs", curve: "Not a solution: it is on the parabola only", line: "Not a solution: it is on the line only", none: "Not a solution: it is on neither graph", trap: "A solution: it is on one of the graphs" };
            const ans = T[kind], W = ["curve", "line", "none", "both"].filter((k) => k !== kind).map((k) => T[k]);
            return { q: "Is the marked point " + pt(...Q) + " a solution of the system graphed? " + G6({ curve: P.C, line: [[A, B]], pts: [Q] }), a: ans,
                ch: choices(r, ans, kind === "both" ? W : [T.trap, ...r.shuffle(W).slice(0, 2)]),
                st: ["A solution of a system must be on BOTH graphs.", "Is the point on the parabola? On the line? It needs both."] };
        } },

    /* ===== Alg I.19: f(x) = g(x) where the graphs cross ===== */
    { id: "AlgI.19.p01", std: "Alg I.19", lvl: 1, pic: "graph", name: "Solve f(x) = c where the graph meets a flat line",
        make(r) {
            const useV = r.next() < 0.45, h = r.signed(0, 2), k = r.signed(0, 3), a = r.sign(), d = r.int(1, 3);
            let spec, c;
            if (useV) {
                c = k + a * d; const m = 5, B = [h - m, k + a * m], C = [h + m, k + a * m];
                if ([B, C].some(([x, y]) => Math.abs(x) > R || Math.abs(y) > R) || Math.abs(c) > 5) return null;
                spec = { seg: [[[h, k], B], [[h, k], C]], line: [[[-R, c], [R, c]]] };
            } else {
                c = k + a * d * d; const f = (x) => a * (x - h) ** 2 + k, C = []; for (let x = -R; x <= R; x++) if (Math.abs(f(x)) <= R) C.push([x, f(x)]);
                if (C.length < 5 || Math.abs(c) > 5) return null; spec = { curve: C, line: [[[-R, c], [R, c]]] };
            }
            const x1 = h - d, x2 = h + d; if (Math.abs(x1) > 5 || Math.abs(x2) > 5) return null;
            const ans = "x = " + sn(x1) + " or x = " + sn(x2);
            return { q: "The graph shows y = f(x) and the line y = " + sn(c) + ". Use it to solve f(x) = " + sn(c) + ". " + G6(spec), a: ans,
                ch: choices(r, ans, ["x = " + sn(x2) + " only" /* stopped at one crossing */, "x = " + sn(c) /* gave the y-value */, "x = " + sn(h) /* the vertex */], ["x = " + sn(c) + " or x = " + sn(-c), "x = " + sn(x1) + " only"]),
                st: ["f(x) = " + sn(c) + " is true where the graph of f meets the line y = " + sn(c) + ".", "The solutions are the x-values of those crossing points."] };
        } },
    { id: "AlgI.19.p02", std: "Alg I.19", lvl: 2, pic: "graph", name: "Solve f(x) = g(x) from two lines",
        make(r) {
            const x0 = r.signed(0, 4), y0 = r.signed(0, 4), s1 = r.pick(SL), s2 = r.pick(SL); if (x0 === y0 || x0 === -y0) return null;
            if (Math.abs(Math.atan2(s1[0], s1[1]) - Math.atan2(s2[0], s2[1])) < Math.PI / 6) return null;
            const L1 = lattice(x0, y0, s1), L2 = lattice(x0, y0, s2); if (L1.length < 3 || L2.length < 3) return null;
            const b1 = y0 - (x0 * s1[0]) / s1[1];
            const ans = "x = " + sn(x0);
            return { q: "The lines are y = f(x) and y = g(x). What is the solution of f(x) = g(x)? " + G6({ line: [ends(L1), ends(L2)] }), a: ans,
                ch: choices(r, ans, ["x = " + sn(y0) /* gave the y-value of the crossing */, x0 ? "x = " + sn(-x0) : null /* lost the sign */, Number.isInteger(b1) && b1 !== x0 ? "x = " + sn(b1) /* a y-intercept */ : null], ["x = " + sn(x0 + 1), "x = " + sn(x0 - 1)]),
                st: ["f(x) = g(x) where the two graphs have the same y for the same x: where they cross.", "The solution is the x-coordinate of the crossing point."] };
        } },
    { id: "AlgI.19.p03", std: "Alg I.19", lvl: 2, pic: "table", name: "Solve f(x) = g(x) from a table",
        make(r) {
            const m1 = r.signed(1, 3), m2 = r.signed(1, 3); if (m1 === m2) return null;
            const x0 = r.int(-1, 4), v = r.signed(0, 6), b1 = v - m1 * x0, b2 = v - m2 * x0, start = x0 - r.int(1, 3);
            const xs = [0, 1, 2, 3, 4].map((i) => start + i); if (!xs.includes(x0)) return null;
            const rows = xs.map((x) => [x, m1 * x + b1, m2 * x + b2]); if (rows.flat().some((n) => Math.abs(n) > 20)) return null;
            if (v === x0) return null;
            const ans = "x = " + sn(x0), diag = rows.find(([x, f]) => x !== x0 && rows.some(([u, , g]) => u !== x && g === f));
            return { q: "The table shows values of f(x) and g(x). What is the solution of f(x) = g(x)? " + tok("table", { cols: ["x", "f(x)", "g(x)"], rows }), a: ans,
                ch: choices(r, ans, ["x = " + sn(v) /* gave the shared value, not x */, diag ? "x = " + sn(diag[0]) /* matched values from different rows */ : null, xs.indexOf(x0) < 4 ? "x = " + sn(x0 + 1) : "x = " + sn(x0 - 1)], ["x = " + sn(xs[0]), "x = " + sn(xs[4])]),
                st: ["Look for the row where f(x) and g(x) are the same number.", "The solution is that row's x-value."] };
        } },
    { id: "AlgI.19.p04", std: "Alg I.19", lvl: 3, pic: "table", name: "Between which x-values is the solution? (an exponential and a line)",
        make(r) {
            const base = r.pick([2, 2, 3]), m = r.int(1, 4), b = r.int(2, 12), f = (x) => base ** x, g = (x) => m * x + b;
            const xs = [0, 1, 2, 3, 4, 5], rows = xs.map((x) => [x, f(x), g(x)]);
            if (rows.some(([, u, w]) => u === w) || f(0) >= g(0) || rows.some(([, u]) => u > 250)) return null;
            const ch = []; for (let i = 0; i < 5; i++) if ((f(i) - g(i)) * (f(i + 1) - g(i + 1)) < 0) ch.push(i);
            if (ch.length !== 1) return null; const a = ch[0];
            const say = (u) => "Between x = " + u + " and x = " + (u + 1), ans = say(a);
            return { q: "The table shows f(x) and g(x). Between which two x-values is the solution of f(x) = g(x)? " + tok("table", { cols: ["x", "f(x)", "g(x)"], rows }), a: ans,
                ch: choices(r, ans, ["There is no solution: no row has f(x) = g(x)" /* only looked for an exact match */, a > 0 ? say(a - 1) : say(a + 2), a < 4 ? say(a + 1) : say(a - 2)]),
                st: ["Compare f(x) and g(x) in each row: which one is bigger?", "Where the bigger one switches, the graphs cross: the solution is between those x-values."] };
        } },
    { id: "AlgI.19.p05", std: "Alg I.19", lvl: 3, pic: "graph", name: "Why is the crossing's x-value a solution of f(x) = g(x)?",
        make(r) {
            const g = cross2(r); if (!g) return null;
            const { P, A, B } = g, Q = r.pick([A, B]), [x0, y0] = Q; if (y0 === 0 || x0 === y0) return null;
            const ans = "At x = " + sn(x0) + ", both graphs have y = " + sn(y0) + ", so f(" + sn(x0) + ") = g(" + sn(x0) + ")";
            return { q: "The parabola is y = f(x) and the line is y = g(x). Why is x = " + sn(x0) + " a solution of f(x) = g(x)? " + G6({ curve: P.C, line: [[A, B]] }), a: ans,
                ch: choices(r, ans, ["At x = " + sn(x0) + ", both graphs cross the x-axis, so f(" + sn(x0) + ") = 0" /* mixed up with f(x) = 0 */, "At x = " + sn(x0) + ", the two graphs have the same slope" /* crossing is not same steepness */, "At x = " + sn(y0) + ", both graphs have y = " + sn(x0) /* swapped */]),
                st: ["f(x) = g(x) asks: for which x do the two functions give the same output?", "Where the graphs cross, one point is on both: same x, same y."] };
        } },

    /* ===== Alg I.20: inequalities in two variables as half-planes ===== */
    { id: "AlgI.20.p01", std: "Alg I.20", lvl: 1, pic: "graph", name: "Which inequality does the graph show?",
        make(r) {
            const L = aLine(r); if (!L) return null;
            const op = r.pick([">", "≥", "<", "≤"]), say = (o) => ineqText(o, L.s, L.b), ans = say(op);
            return { q: "Which inequality does the graph show? " + G6({ poly: [{ pts: halfPoly(L.m, L.b, sideOf(op)), dash: strict(op) ? 1 : 0 }] }), a: ans,
                ch: choices(r, ans, [say(FLIP[op]) /* shading read the wrong way */, say(LOOSE[op]) /* dashed and solid mixed up */, say(LOOSE[FLIP[op]])]),
                st: ["Shaded above the line: y > or y ≥. Shaded below: y < or y ≤.", "A dashed line is not included (< or >). A solid line is included (≤ or ≥)."] };
        } },
    { id: "AlgI.20.p02", std: "Alg I.20", lvl: 1, pic: "graph", name: "Is the marked point a solution of the inequality?",
        make(r) {
            const L = aLine(r); if (!L) return null;
            const op = r.pick([">", "≥", "<", "≤"]), kind = r.pick(["in", "out", "on"]);
            let Q;
            if (kind === "on") Q = r.pick(inner(L.L));
            else Q = r.pick(gridPts().filter(([x, y]) => dist(L.m, L.b, x, y) >= 0.9 && holds(op, L.m, L.b, x, y) === (kind === "in")));
            if (!Q) return null;
            const T = { in: "A solution: it is in the shaded region", out: "Not a solution: it is outside the shaded region", onS: "A solution: it is on a solid boundary line", onD: "Not a solution: it is on a dashed boundary line" };
            const key = kind === "on" ? (strict(op) ? "onD" : "onS") : kind, ans = T[key];
            return { q: "Is the marked point " + pt(...Q) + " a solution of " + ineqText(op, L.s, L.b) + "? " + G6({ poly: [{ pts: halfPoly(L.m, L.b, sideOf(op)), dash: strict(op) ? 1 : 0 }], pts: [Q] }), a: ans,
                ch: choices(r, ans, Object.keys(T).filter((k) => k !== key).map((k) => T[k])),
                st: ["Points in the shaded region are solutions.", "A point on the line counts only when the line is solid (≤ or ≥)."] };
        } },
    { id: "AlgI.20.p03", std: "Alg I.20", lvl: 2, pic: "graph", name: "Which point is a solution of the inequality?",
        make(r) {
            const L = aLine(r); if (!L) return null;
            const op = r.pick([">", "≥", "<", "≤"]), far = gridPts().filter(([x, y]) => dist(L.m, L.b, x, y) >= 0.9);
            const In = far.filter(([x, y]) => holds(op, L.m, L.b, x, y)), Out = far.filter(([x, y]) => !holds(op, L.m, L.b, x, y));
            const A = r.pick(In); if (!A) return null;
            const sw = [A[1], A[0]], swOut = dist(L.m, L.b, ...sw) >= 0.9 && !holds(op, L.m, L.b, ...sw);
            const W = [];
            if (strict(op)) { const B = r.pick(inner(L.L)); if (B) W.push(pt(...B) /* on the dashed line: not included */); }
            if (swOut) W.push(pt(...sw) /* x and y swapped */);
            r.shuffle(Out).slice(0, 3).forEach((p) => W.push(pt(...p)));
            const ans = pt(...A);
            return { q: "Which point is a solution of " + ineqText(op, L.s, L.b) + "? " + G6({ poly: [{ pts: halfPoly(L.m, L.b, sideOf(op)), dash: strict(op) ? 1 : 0 }] }), a: ans,
                ch: choices(r, ans, W.slice(0, 3), W.slice(3)),
                st: ["Find each point. Is it in the shaded region?", "Check by putting x and y into the inequality. A point on a dashed line does not count."] };
        } },
    { id: "AlgI.20.p04", std: "Alg I.20", lvl: 2, pic: "graph", name: "Which point is a solution of the system of inequalities?",
        make(r) {
            const A = aLine(r), B = aLine(r); if (!A || !B) return null;
            if (Math.abs(Math.atan(A.m) - Math.atan(B.m)) < Math.PI / 6 || A.m === B.m) return null;
            const xm = (B.b - A.b) / (A.m - B.m), ym = A.m * xm + A.b; if (Math.abs(xm) > 3 || Math.abs(ym) > 3) return null;   // they cross near the middle
            const o1 = r.pick([">", "≥", "<", "≤"]), o2 = r.pick([">", "≥", "<", "≤"]);
            const far = gridPts().filter(([x, y]) => dist(A.m, A.b, x, y) >= 0.9 && dist(B.m, B.b, x, y) >= 0.9);
            const h1 = (p) => holds(o1, A.m, A.b, ...p), h2 = (p) => holds(o2, B.m, B.b, ...p);
            const both = r.pick(far.filter((p) => h1(p) && h2(p))), only1 = r.pick(far.filter((p) => h1(p) && !h2(p))), only2 = r.pick(far.filter((p) => !h1(p) && h2(p))), none = r.pick(far.filter((p) => !h1(p) && !h2(p)));
            if (!both || !only1 || !only2 || !none) return null;
            const ans = pt(...both);
            return { q: "The graph shows the system " + ineqText(o1, A.s, A.b) + " and " + ineqText(o2, B.s, B.b) + ". Which point is a solution? " + G6({ poly: [{ pts: halfPoly(A.m, A.b, sideOf(o1)), dash: strict(o1) ? 1 : 0 }, { pts: halfPoly(B.m, B.b, sideOf(o2)), dash: strict(o2) ? 1 : 0 }] }), a: ans,
                ch: choices(r, ans, [pt(...only1) /* works for the first only */, pt(...only2) /* works for the second only */, pt(...none)]),
                st: ["A solution of the system is in BOTH shaded regions: where the shading overlaps.", "Check the point in each inequality. It must make both true."] };
        } },
    { id: "AlgI.20.p05", std: "Alg I.20", lvl: 3, pic: "graph", name: "Find the mistake in a graphed inequality",
        make(r) {
            const L = aLine(r); if (!L) return null;
            const [n] = r.pick(NAMES), op = r.pick([">", "≥", "<", "≤"]), kind = r.pick(["dash", "dash", "side", "side", "none"]);
            const drawnStrict = kind === "dash" ? !strict(op) : strict(op), drawnSide = kind === "side" ? -sideOf(op) : sideOf(op);
            const TD = "The line should be dashed: " + op + " does not include the line", TS = "The line should be solid: " + op + " includes the line";
            const TO = "The shading should be on the other side of the line", TN = "Nothing: the graph is right";
            const dashFix = strict(op) ? TD : TS;   // the right fix for this sign, when the line is drawn the wrong way
            const ans = kind === "dash" ? dashFix : kind === "side" ? TO : TN;
            const slope = "The slope should be " + slopeText(-L.s[0], L.s[1]);   /* the slope is right: a wrong fix */
            const W = kind === "dash" ? [TO, TN, slope] : kind === "side" ? [dashFix, TN, slope] : [dashFix, TO, slope];
            return { q: n + " graphed " + ineqText(op, L.s, L.b) + ". What did " + n + " do wrong? " + G6({ poly: [{ pts: halfPoly(L.m, L.b, drawnSide), dash: drawnStrict ? 1 : 0 }] }), a: ans,
                ch: choices(r, ans, W),
                st: ["Check the line: dashed for < and >, solid for ≤ and ≥.", "Check the shading: test a point such as (0, 0) (if it is not on the line) in the inequality."] };
        } },
];

function slopeText(p, q) { const g = (a, b) => (b ? g(b, a % b) : Math.abs(a)), d = g(p, q) || 1; p /= d; q /= d; if (q < 0) { p = -p; q = -q; } return q === 1 ? sn(p) : (p < 0 ? "−" : "") + "{" + Math.abs(p) + "/" + q + "}"; }

/** A parabola and a line through two of its whole-number points (|x|, |y| ≤ 5), the line's slope a whole number ≤ 3. */
function cross2(r, P0) {
    const P = P0 || para(r, 2); if (!P) return null;
    const N = r.shuffle(inner(P.C)).slice(0, 2).sort((u, v) => u[0] - v[0]); if (N.length < 2) return null;
    const [A, B] = N, m = (B[1] - A[1]) / (B[0] - A[0]); if (Math.abs(m) > 3) return null;
    const b = A[1] - m * A[0]; if (Math.abs(b) > 8) return null;
    return { P, A, B, m, b };
}
