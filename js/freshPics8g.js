/* ==========================================
   Anchor Board — Fresh numbers with pictures, Phase 7B (Dec 4, 2026): 8.8–8.10, 8.12, 8.13, 8.15, 8.17.
   Same shape and rules as js/freshPics.js (it gathers these): the same template and seed build the same problem; four
   choices whose wrong ones come from real mistakes. Tests: tools/fresh/pics.test.mjs with tools/fresh/solve-pics8g.mjs
   (every answer worked out again from the picture alone).
   Graphs have no axis titles, so the question says what x and y are. Story graphs sit on a 0..11 grid (points at 0..10,
   so every one of them has its number on the axis); the rest on −6..6, the same grid as js/freshPics.js.
========================================== */
import { F, frac, choices, lin, cash, add, mul, sub, neg, div, eq, cmp } from "./freshCore.js?v=2";

const tok = (type, spec) => "[[" + type + " " + JSON.stringify(spec) + "]]";
const S = (a) => frac(typeof a === "number" ? F(a) : a, { mixed: false });   // slopes and rates: {3/2}, not 1{1/2}
const $ = (a) => cash(typeof a === "number" ? F(a) : a);
const pt = (x, y) => "(" + S(x) + ", " + S(y) + ")";
const fv = (a) => a.n / a.d;
const eqn = (m, b) => "y = " + lin(m, b);

/* ---------- grids ---------- */
const R = 6;
const G6 = (extra) => tok("graph", Object.assign({ x: [-R, R], y: [-R, R], size: 11 }, extra));
const Q1 = (extra) => tok("graph", Object.assign({ x: [0, 11], y: [0, 11], size: 11 }, extra));
const SLOPES = [[1, 1], [2, 1], [3, 1], [-1, 1], [-2, 1], [-3, 1], [1, 2], [-1, 2], [3, 2], [-3, 2], [2, 3], [-2, 3]];
/** Whole-number points of the line through (x0, y0) with slope p/q on the −6..6 grid. */
function lattice(x0, y0, [p, q], lim = R) { const out = []; for (let x = -lim; x <= lim; x++) { const t = (x - x0) * p; if (t % q) continue; const y = y0 + t / q; if (y >= -lim && y <= lim) out.push([x, y]); } return out; }
const ends = (pts) => [pts[0], pts[pts.length - 1]];
/** A line y = (p/q)x + b on −6..6 with b whole, |b| ≤ 5, and at least 3 grid points. */
function aLine(r, { b0 = 1 } = {}) {
    const s = r.pick(SLOPES), b = r.signed(b0, 5), L = lattice(0, b, s);
    if (L.length < 3) return null;
    return { s, m: F(s[0], s[1]), b, L };
}
/** Story line from (0, b) with slope m on the 0..11 grid: ends at the last whole-number point with x ≤ 10 and y ≤ 10. */
function storySeg(b, m, r) {   // r: end at a random whole-number point from x = 4 on (more pictures), else the last one
    const all = []; for (let x = 1; x <= 10; x++) { const y = add(F(b), mul(m, F(x))); if (y.d === 1 && y.n >= 0 && y.n <= 10) all.push([x, y.n]); }
    if (!all.length) return null;
    const far = all.filter(([x]) => x >= 4), last = r && far.length ? r.pick(far) : all[all.length - 1];
    return [[0, b], last];
}
/** The proportional points (x, kx) on the 0..11 grid, ending at a random one from the second on. */
function propPts(r, [p, q]) { const P = []; for (let x = q; x <= 10; x += q) if (x * p / q <= 10) P.push([x, x * p / q]); if (P.length < 2) return null; return P.slice(0, r.int(2, P.length)); }
const at = (m, b, x) => add(mul(m, F(x)), F(b));
const NAMES = [["Ana", "Ben"], ["Mia", "Leo"], ["Zoe", "Kai"], ["Ivy", "Max"], ["Ella", "Sam"]];

/* ---------- 8.17: piece-by-piece story graphs ---------- */
const KIND = (a, b) => (b[1] > a[1] ? "inc" : b[1] < a[1] ? "dec" : "flat");
/** Pieces on the 0..11 grid: kinds in order, each 1–3 wide, starting at y0. Returns the corner points or null. */
function pieces(r, kinds, y0 = 0, { rises = [2, 3, 4] } = {}) {
    let x = 0, y = y0; const P = [[0, y0]];
    for (const k of kinds) {
        const w = r.int(1, 3), d = k === "flat" ? 0 : (k === "inc" ? 1 : -1) * r.pick(rises);
        x += w; y += d; if (x > 10 || y < 0 || y > 10) return null; P.push([x, y]);
    }
    return P;
}
const segsOf = (P) => P.slice(1).map((p, i) => [P[i], p]);
const span = ([a, b]) => "x = " + a[0] + " to x = " + b[0];
const hrs = (n) => n + (n === 1 ? " hour" : " hours");

export const TEMPLATES = [
    /* ===== 8.8: proportional relationships on a graph ===== */
    { id: "8.8.p01", std: "8.8", lvl: 1, pic: "graph", name: "Read the constant of proportionality from a graph",
        make(r) {
            const [p, q] = r.pick([[1, 1], [2, 1], [3, 1], [1, 2], [3, 2], [5, 2], [1, 3], [2, 3], [4, 3], [3, 4]]), k = F(p, q);
            const P = propPts(r, [p, q]); if (!P) return null;
            const show = r.shuffle(P).slice(0, Math.min(3, P.length)).sort((a, b) => a[0] - b[0]), last = P[P.length - 1], one = show[show.length - 1];
            const ans = S(k);
            return { q: "The graph shows a proportional relationship. What is the constant of proportionality (the unit rate)? " + Q1({ seg: [[[0, 0], last]], pts: show }), a: ans,
                ch: choices(r, ans, [S(F(q, p)) /* x over y */, S(one[1]) /* read one y-value */, S(add(k, F(1)))], [S(one[0]), S(mul(k, F(2)))]),
                st: ["Pick a point on the line and divide: y ÷ x.", "The unit rate is the y-value when x = 1. It is the same for every point on the line."] };
        } },
    { id: "8.8.p02", std: "8.8", lvl: 1, pic: "graph", name: "Which equation y = mx matches the graph?",
        make(r) {
            const [p, q] = r.pick([[1, 1], [2, 1], [3, 1], [1, 2], [3, 2], [5, 2], [1, 3], [2, 3], [4, 3], [3, 4], [4, 1]]), k = F(p, q);
            const P = propPts(r, [p, q]); if (!P) return null;
            const ans = eqn(k, F(0));
            return { q: "Which equation represents the proportional relationship in the graph? " + Q1({ seg: [[[0, 0], P[P.length - 1]]], pts: r.shuffle(P).slice(0, 3) }), a: ans,
                ch: choices(r, ans, [eqn(F(q, p), F(0)) /* x over y */, eqn(F(1), k) /* "add k" instead of "times k" */, eqn(k, k) /* added a start value */], [eqn(mul(k, F(2)), F(0)), eqn(F(1), F(P[0][1]))]),
                st: ["A proportional graph goes through (0, 0), so its equation is y = mx.", "m is the unit rate: y ÷ x for any point on the line."] };
        } },
    { id: "8.8.p03", std: "8.8", lvl: 2, pic: "graph", name: "Compare two unit rates: one graphed, one stated",
        make(r) {
            const KS = [[1, 1], [2, 1], [3, 1], [1, 2], [3, 2], [5, 2], [3, 4], [5, 4]], [a, b] = r.pick(NAMES);
            const [p, q] = r.pick(KS), kA = F(p, q), kB = F(...r.pick(KS)); if (eq(kA, kB)) return null;
            const P = []; for (let x = q; x <= 10; x += q) if (x * p / q <= 10) P.push([x, x * p / q]); if (P.length < 2) return null;
            const d = sub(kA, kB), win = d.n > 0 ? a : b, lose = d.n > 0 ? b : a, kw = d.n > 0 ? kA : kB, kl = d.n > 0 ? kB : kA, D = d.n > 0 ? d : neg(d);
            const say = (who, v) => who + ", by " + $(v) + " per hour", ans = say(win, D);
            return { q: "The graph shows " + a + "'s pay: x = hours, y = dollars. " + b + " earns " + $(kB) + " per hour. Who earns more per hour, and by how much? " + Q1({ seg: [[[0, 0], P[P.length - 1]]], pts: P.slice(0, 3) }), a: ans,
                ch: choices(r, ans, [say(lose, D) /* compared the wrong way */, say(win, kw) /* forgot to subtract */, say(lose, kl)], [say(win, add(D, F(1))), say(lose, add(D, F(1)))]),
                st: ["Find " + a + "'s unit rate from the graph: dollars ÷ hours at any point.", "Compare it with " + b + "'s " + $(kB) + " per hour, then subtract to find how much more."] };
        } },
    { id: "8.8.p04", std: "8.8", lvl: 2, pic: "graph", name: "What does the point (1, r) mean?",
        make(r) {
            const k = r.int(2, 5), [u, us] = r.pick([["pound", "pounds"], ["foot", "feet"], ["gallon", "gallons"]]), item = r.pick({ pound: ["rice", "apples", "grapes"], foot: ["rope", "ribbon"], gallon: ["paint", "juice"] }[u]);
            const P = propPts(r, [k, 1]); if (!P) return null;
            const ans = "1 " + u + " costs " + $(k);
            return { q: "The graph shows the cost y (dollars) of x " + us + " of " + item + ". What does the point " + pt(1, k) + " mean? " + Q1({ seg: [[[0, 0], P[P.length - 1]]], pts: P }), a: ans,
                ch: choices(r, ans, [k + " " + us + " cost " + $(1) /* read x and y swapped */, "It costs " + $(k) + " to start" /* thought it was a start fee */, "1 " + u + " costs " + $(k + 1) /* misread the grid */]),
                st: ["x is the amount (" + us + "), y is the cost. Read the point as (amount, cost).", "The point with x = 1 shows the unit rate: the cost of one " + u + "."] };
        } },
    { id: "8.8.p05", std: "8.8", lvl: 3, pic: "graph", name: "Proportional or not? Check a classmate's reason",
        make(r) {
            const curved = r.next() < 0.45;
            if (!curved) {
                const b = r.int(1, 4), m = F(...r.pick([[1, 1], [2, 1], [1, 2], [3, 2]])), sg = storySeg(b, m, r); if (!sg || sg[1][0] < 4) return null;
                const ans = "It is not proportional: it does not pass through (0, 0).";
                return { q: "Kai says: \"It is a straight line, so it is proportional.\" Which is true? " + Q1({ seg: [sg], pts: [sg[0], sg[1]] }), a: ans,
                    ch: choices(r, ans, ["It is proportional: every straight line is." /* Kai's idea */, "It is proportional: y goes up by " + S(m) + " each time." /* constant rate only */, "It is proportional: it starts at " + b + "." /* a start value is not proportional */]),
                    st: ["A proportional graph is a straight line AND it goes through (0, 0).", "Where does this line cross the y-axis?"] };
            }
            const C = r.pick([[[0, 0], [2, 1], [4, 4], [6, 9]], [[0, 0], [1, 1], [2, 4], [3, 9]], [[0, 0], [3, 1], [6, 4], [9, 9]], [[0, 0], [2, 4], [4, 7], [6, 9]]]);
            const ans = "It is not proportional: it is not a straight line.";
            return { q: "Kai says: \"It goes through (0, 0), so it is proportional.\" Which is true? " + Q1({ curve: C, pts: C }), a: ans,
                ch: choices(r, ans, ["It is proportional: it passes through (0, 0)." /* Kai's idea */, "It is proportional: y goes up as x goes up." /* increasing is not enough */, "It is proportional: it starts at 0 and ends at " + C[3][1] + "."]),
                st: ["A proportional graph is a straight line AND it goes through (0, 0). It needs both.", "Is y ÷ x the same for every point? Try two of the marked points."] };
        } },
    { id: "8.8.p06", std: "8.8", lvl: 2, pic: "graph", name: "Use the graph's unit rate to predict past the grid",
        make(r) {
            const [p, q] = r.pick([[1, 1], [2, 1], [3, 1], [1, 2], [3, 2], [5, 2], [2, 3], [4, 3]]), k = F(p, q);
            const P = []; for (let x = q; x <= 10; x += q) if (x * p / q <= 10) P.push([x, x * p / q]); if (P.length < 2) return null;
            const n = q * r.int(Math.ceil(12 / q), Math.floor(30 / q)), ans = S(mul(k, F(n)));
            return { q: "The graph shows a proportional relationship. At the same rate, what is y when x = " + n + "? " + Q1({ seg: [[[0, 0], P[P.length - 1]]], pts: P.slice(0, 3) }), a: ans,
                ch: choices(r, ans, [S(div(F(n), k)) /* divided by the rate */, S(add(F(n), k)) /* added the rate */, S(mul(k, F(n - 1)))], [S(F(n)), S(add(mul(k, F(n)), F(1)))]),
                st: ["Find the unit rate first: y ÷ x at a point on the line.", "y = (unit rate) × x. Multiply the rate by " + n + "."] };
        } },

    /* ===== 8.9: slope and y-intercept ===== */
    { id: "8.9.p01", std: "8.9", lvl: 1, pic: "graph", name: "Find the slope from two points on a graph",
        make(r) {
            const g = aLine(r); if (!g) return null;
            const two = r.shuffle(g.L).slice(0, 2).sort((a, b) => a[0] - b[0]); if (two[1][0] - two[0][0] < 2) return null;
            const ans = S(g.m);
            return { q: "What is the slope of the line through the two marked points? " + G6({ line: [ends(g.L)], pts: two }), a: ans,
                ch: choices(r, ans, [S(div(F(1), g.m)) /* run over rise */, S(neg(g.m)) /* missed the sign */, S(g.b) /* the y-intercept */], [S(neg(div(F(1), g.m))), S(add(g.m, F(1)))]),
                st: ["Slope = rise ÷ run: count up or down, then right, from one point to the other.", "Line going down to the right: the slope is negative."] };
        } },
    { id: "8.9.p02", std: "8.9", lvl: 1, pic: "graph", name: "Read the y-intercept from a graph",
        make(r) {
            const g = aLine(r, { b0: 0 }); if (!g) return null;
            const xi = div(F(-g.b), g.m), ans = S(g.b);
            return { q: "What is the y-intercept of the line? " + G6({ line: [ends(g.L)] }), a: ans,
                ch: choices(r, ans, [xi.d === 1 && Math.abs(xi.n) <= R ? S(xi) : null /* the x-intercept */, S(g.m) /* the slope */, S(-g.b) /* missed the sign */], [S(g.b + 1), S(g.b - 1)]),
                st: ["The y-intercept is where the line crosses the y-axis (the up-and-down axis).", "There, x = 0. Read the y-value."] };
        } },
    { id: "8.9.p03", std: "8.9", lvl: 2, pic: "graph", name: "Which equation y = mx + b matches the line?",
        make(r) {
            const g = aLine(r); if (!g) return null;
            const ans = eqn(g.m, F(g.b));
            return { q: "Which equation matches the line on the graph? " + G6({ line: [ends(g.L)] }), a: ans,
                ch: choices(r, ans, [g.m.d === 1 ? eqn(F(g.b), g.m) : null /* m and b swapped */, eqn(neg(g.m), F(g.b)) /* slope sign */, eqn(g.m, F(-g.b)) /* intercept sign */], [eqn(div(F(1), g.m), F(g.b)), eqn(neg(g.m), F(-g.b))]),
                st: ["b is where the line crosses the y-axis.", "m is rise ÷ run between two grid points on the line (down to the right means negative)."] };
        } },
    { id: "8.9.p04", std: "8.9", lvl: 2, pic: "graph", name: "Two slope triangles on one line",
        make(r) {
            const s = r.pick(SLOPES.filter(([p, q]) => Math.abs(p) <= 2 && q <= 2)), [p, q] = s, m = F(p, q), x0 = r.signed(0, 3), y0 = r.signed(0, 3);
            const L = lattice(x0, y0, s); if (L.length < 3) return null;
            const tri = (A, k) => { const C = [A[0] + k * q, A[1]], B = [A[0] + k * q, A[1] + k * p]; return [B, C].every(([x, y]) => Math.abs(x) <= R && Math.abs(y) <= R) ? [[A, C], [C, B]] : null; };
            const cand = []; for (const A of L) for (const B of L) { const t1 = tri(A, 1), t2 = tri(B, 2); if (t1 && t2 && (A[0] + q < B[0] || B[0] + 2 * q < A[0])) cand.push([t1, t2]); }
            if (!cand.length) return null;
            const [t1, t2] = r.pick(cand), both = (v) => "Both give a slope of " + S(v), two = (a, b) => "Small: " + S(a) + "; big: " + S(b);
            const ans = both(m);
            return { q: "Two slope triangles are drawn on the line. What slopes do they give? " + G6({ line: [ends(L)], seg: [...t1, ...t2] }), a: ans,
                ch: choices(r, ans, [two(m, mul(m, F(2))) /* thought a bigger triangle is steeper */, both(div(F(1), m)) /* run over rise */, both(neg(m)) /* missed the sign */], [two(m, mul(m, F(1, 2))), both(add(m, F(1)))]),
                st: ["For each triangle: slope = rise ÷ run (the up-down side ÷ the across side).", "The big triangle has a bigger rise AND a bigger run. Do they divide to the same number?"] };
        } },
    { id: "8.9.p05", std: "8.9", lvl: 2, pic: "graph", name: "Parallel lines: same slope, new y-intercept",
        make(r) {
            const s = r.pick(SLOPES), m = F(...s), b1 = r.signed(0, 5), b2 = r.signed(0, 5); if (Math.abs(b1 - b2) < 3) return null;
            const L1 = lattice(0, b1, s), L2 = lattice(0, b2, s); if (L1.length < 3 || L2.length < 3) return null;
            const ans = eqn(m, F(b2));
            return { q: "The two lines are parallel. One is " + eqn(m, F(b1)) + ". What is the equation of the other line? " + G6({ line: [ends(L1), ends(L2)] }), a: ans,
                ch: choices(r, ans, [eqn(neg(m), F(b2)) /* thought parallel flips the slope */, eqn(m, F(-b2)) /* intercept sign */, b2 ? eqn(F(b2), m) : null /* m and b swapped */], [eqn(div(F(1), m), F(b2)), eqn(add(m, F(1)), F(b2))]),
                st: ["Parallel lines never meet, so they have the SAME slope.", "Only the y-intercept changes: read where the other line crosses the y-axis."] };
        } },
    { id: "8.9.p06", std: "8.9", lvl: 3, pic: "graph", name: "Find the mistake: slope written as run over rise",
        make(r) {
            const g = aLine(r, { b0: 0 }); if (!g || Math.abs(g.s[0]) === g.s[1]) return null;
            const two = r.shuffle(g.L).slice(0, 2).sort((a, b) => a[0] - b[0]); if (two[1][0] - two[0][0] < 2) return null;
            const wrongM = div(F(1), g.m), tell = (why, v) => why + " The slope is " + S(v) + ".";
            const ans = tell("He divided run by rise.", g.m);
            return { q: "Max found the slope between the marked points as " + S(wrongM) + ". What went wrong? " + G6({ line: [ends(g.L)], pts: two }), a: ans,
                ch: choices(r, ans, [tell("Nothing.", wrongM) /* trusted the work */, tell("He mixed up the sign.", neg(wrongM)) /* fixed the wrong thing */, tell("He mixed up the sign.", neg(g.m)) /* sign slip on the fix */]),
                st: ["Slope = rise ÷ run: the change in y over the change in x.", "Count it yourself between the two marked points and compare with Max's number."] };
        } },

    /* ===== 8.10: proportional vs non-proportional, in context ===== */
    { id: "8.10.p01", std: "8.10", lvl: 1, pic: "graph", name: "Is the graphed plan proportional?",
        make(r) {
            const prop = r.next() < 0.4, b = prop ? 0 : r.int(1, 5), m = F(...r.pick([[1, 1], [2, 1], [1, 2], [3, 2], [3, 1], [5, 2]])), sg = storySeg(b, m, r); if (!sg || sg[1][0] < 4) return null;
            const ans = prop ? "It is proportional: it is a line through (0, 0)." : "It is not proportional: it starts at " + $(b) + ".";
            const w = prop ? ["It is not proportional: it costs " + $(m) + " a month." /* a rate is not a start fee */, "It is not proportional: it starts at " + $(m) + "." /* read the rate as the start */, "It is not proportional: the line goes up."]
                : ["It is proportional: it is a straight line." /* forgot the (0, 0) test */, "It is proportional: it costs " + $(m) + " a month." /* a constant rate only */, "It is proportional: it starts at " + $(b) + "."];
            return { q: "The graph shows a plan's total cost y (dollars) after x months. Which is true? " + Q1({ seg: [sg], pts: [sg[0], sg[1]] }), a: ans,
                ch: choices(r, ans, w),
                st: ["Proportional: a straight line that goes through (0, 0), so 0 months costs §0.", "Where does the line start on the y-axis?"] };
        } },
    { id: "8.10.p02", std: "8.10", lvl: 2, pic: "graph", name: "Graph or rule: which costs less?",
        make(r) {
            const b = r.int(2, 6), mA = F(...r.pick([[1, 1], [1, 2], [3, 2], [2, 1]])), k = r.int(1, 3), sg = storySeg(b, mA, r); if (!sg || sg[1][0] < 4) return null;
            const n = r.int(2, sg[1][0]), A = at(mA, b, n), B = F(k * n), d = sub(A, B); if (d.n === 0) return null;
            const D = d.n > 0 ? d : neg(d), win = d.n > 0 ? "Gym B" : "Gym A", lose = d.n > 0 ? "Gym A" : "Gym B", say = (g, v) => g + ", by " + $(v);
            const ans = say(win, D);
            return { q: "Gym A's cost is graphed (x = visits, y = dollars). Gym B charges " + $(k) + " per visit, no fee. Which costs less for " + n + " visits? " + Q1({ seg: [sg], pts: [sg[0], sg[1]] }), a: ans,
                ch: choices(r, ans, [say(lose, D) /* compared the wrong way */, say(win, abs$(sub(mul(mA, F(n)), B))) /* forgot Gym A's fee */, "They cost the same"], [say(win, add(D, F(1))), say(lose, add(D, F(1)))]),
                st: ["Gym A: read the graph at x = " + n + ". Gym B: " + $(k) + " × " + n + ".", "The one with the smaller total costs less. Subtract to find by how much."] };
        } },
    { id: "8.10.p03", std: "8.10", lvl: 2, pic: "graph", name: "What does the starting value mean?",
        make(r) {
            const b = r.int(1, 6), m = F(...r.pick([[1, 1], [2, 1], [1, 2], [3, 2], [5, 2]])), sg = storySeg(b, m, r); if (!sg || sg[1][0] < 3 || eq(m, F(b))) return null;
            const ans = "It costs " + $(b) + " to start (0 months).";
            return { q: "The graph shows a club's total cost y (dollars) after x months. What does the point where the line meets the y-axis mean? " + Q1({ seg: [sg], pts: [sg[0], sg[1]] }), a: ans,
                ch: choices(r, ans, ["It costs " + $(b) + " each month." /* start fee read as the rate */, "It costs " + $(m) + " to start (0 months)." /* rate read as the start */, "It is free for the first " + b + (b === 1 ? " month." : " months.") /* read the number as months */], ["It costs " + $(add(F(b), m)) + " to start (0 months)."]),
                st: ["The y-axis is where x = 0: zero months.", "Before any months pass, the cost is already that much: a start fee."] };
        } },
    { id: "8.10.p04", std: "8.10", lvl: 3, pic: "graph", name: "Lower rate, always cheaper? Check the claim",
        make(r) {
            const mA = F(...r.pick([[1, 1], [1, 2], [3, 2], [2, 1]])), k = r.int(1, 4); if (cmp(F(k), mA) <= 0) return null;
            const n = r.int(2, 6), b = mul(sub(F(k), mA), F(n)); if (b.d !== 1 || b.n < 1 || b.n > 6) return null;
            const sg = storySeg(b.n, mA, r); if (!sg || sg[1][0] <= n) return null;
            const ans = "B is cheaper for fewer than " + n + " months.";
            return { q: "Plan A is graphed (x = months, y = dollars). Plan B: " + $(k) + " a month, no fee. Ella says A is always cheaper since its monthly cost is less. Which is true? " + Q1({ seg: [sg], pts: [sg[0], sg[1]] }), a: ans,
                ch: choices(r, ans, ["Ella is right: A is always cheaper." /* ignored the start fee */, "B is always cheaper." /* ignored the rates */, "B is cheaper for more than " + n + " months." /* the wrong side of the crossing */]),
                st: ["Plan A starts with a fee; Plan B starts at §0 but costs more each month.", "Find when they cost the same. Which is cheaper before that? After?"] };
        } },
    { id: "8.10.p05", std: "8.10", lvl: 2, pic: "graph", name: "Graph or equation: which grows faster per month?",
        make(r) {
            const bA = r.int(1, 5), mA = F(...r.pick([[1, 1], [2, 1], [1, 2], [3, 2]])), k = F(...r.pick([[1, 1], [2, 1], [3, 1], [1, 2], [3, 2]])), c = r.int(1, 9);
            if (eq(mA, k) || c === bA) return null;
            const sg = storySeg(bA, mA); if (!sg || sg[1][0] < 3) return null;
            const say = (who, v) => "Plan " + who + ": " + $(v) + " a month", ans = cmp(mA, k) > 0 ? say("A", mA) : say("B", k);
            return { q: "Plan A's cost is graphed (x = months, y = dollars). Plan B's cost is " + eqn(k, F(c)) + ". Which plan costs more per month? " + Q1({ seg: [sg], pts: [sg[0], sg[1]] }), a: ans,
                ch: choices(r, ans, [cmp(mA, k) > 0 ? say("B", k) : say("A", mA) /* compared the wrong way */, say("B", F(c)) /* used B's start fee */, say("A", F(bA)) /* read A's start fee */]),
                st: ["Cost per month is the rate of change: the slope of the graph, m in y = mx + b.", "Plan A: rise ÷ run on the graph. Plan B: the number in front of x."] };
        } },

    /* ===== 8.12: systems by graphing, in context ===== */
    ...[1, 2, 3, 5].map((k) => sysTemplate(k)),
    { id: "8.12.p04", std: "8.12", lvl: 2, pic: "graph", name: "Will the savings ever be equal? Parallel or crossing",
        make(r) {
            const [a, b] = r.pick(NAMES);
            if (r.next() < 0.45) {
                const m = F(...r.pick([[1, 1], [1, 2], [2, 1]])), b1 = r.int(0, 3), b2 = b1 + r.int(2, 5), s1 = storySeg(b1, m), s2 = storySeg(b2, m); if (!s1 || !s2 || s2[1][0] < 3) return null;
                const ans = "Never: they save at the same rate";
                return { q: a + " and " + b + " save money (x = weeks, y = dollars saved), as graphed. When will they have the same amount? " + Q1({ seg: [s1, s2], pts: [s1[0], s2[0]] }), a: ans,
                    ch: choices(r, ans, ["After " + (b2 - b1) + " weeks" /* used the gap between starts */, "Right away: at week 0" /* both lines start on the y-axis */, "After " + b2 + " weeks" /* read a start as weeks */], ["After " + (b2 + 1) + " weeks"]),
                    st: ["Same amount means the lines meet. Do they?", "Same steepness (same rate) and different starts: the gap never closes."] };
            }
            const c = crossing(r, { flat: false }); if (!c) return null;
            const ans = "After " + c.X + " weeks";
            return { q: a + " and " + b + " save money (x = weeks, y = dollars saved), as graphed. When will they have the same amount? " + Q1({ seg: [c.s1, c.s2], pts: [[c.X, c.Y]] }), a: ans,
                ch: choices(r, ans, ["Never: they save at the same rate" /* thought the lines are parallel */, "After " + c.Y + " weeks" /* read the y-value */, "Right away: at week 0"], ["After " + (c.X + 1) + " weeks"]),
                st: ["Same amount means the lines meet.", "At the crossing, read x (weeks), not y (dollars)."] };
        } },

    /* ===== 8.13: functions ===== */
    { id: "8.13.p01", std: "8.13", lvl: 1, pic: "graph", name: "Do the graphed points show a function?",
        make(r) {
            const func = r.next() < 0.5, xs = r.shuffle([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]).slice(0, func ? 5 : 4), P = xs.map((x) => [x, r.signed(0, 5)]);
            let a;
            if (func) { const i = r.int(0, 3); P[i + 1][1] = P[i][1]; a = r.pick(xs); }   // a repeated y-value: the trap
            else { const j = r.int(0, 3); let y = r.signed(0, 5); if (y === P[j][1]) y = P[j][1] > 0 ? P[j][1] - 3 : P[j][1] + 3; P.push([P[j][0], y]); a = P[j][0]; }
            const ys = P.map((p) => p[1]), c = ys.find((y, i) => ys.indexOf(y) !== i);
            const two = (x) => "Not a function: x = " + S(x) + " has two y-values.", F1 = "Function: each x has only one y.";
            const ans = func ? F1 : two(a);
            const w = func ? [c != null ? "Not a function: y = " + S(c) + " is used twice." : null /* a repeated y is fine */, "Not a function: the points are not on a line." /* thought a function must be a line */, two(a) /* misread a point */]
                : [F1 /* missed the stacked points */, "Function: no two points are the same." /* thought only exact repeats matter */, "Function: the points are not on a line."];
            return { q: "Does the graph show y as a function of x? " + G6({ pts: P }), a: ans,
                ch: choices(r, ans, w, ["Not a function: it has negative numbers."]),
                st: ["A function gives each x exactly ONE y.", "Look for two points straight above each other (same x): that breaks it. A repeated y is fine."] };
        } },
    { id: "8.13.p02", std: "8.13", lvl: 1, pic: "map", name: "Is the mapping diagram a function?",
        make(r) {
            const n = r.int(3, 4), L = r.shuffle([-3, -2, -1, 0, 1, 2, 3, 4, 5]).slice(0, n).sort((a, b) => a - b), Rt = r.shuffle([-4, -1, 0, 2, 3, 5, 6, 7, 8, 9]).slice(0, n - 1).sort((a, b) => a - b);
            const func = r.next() < 0.5, arrows = L.map((x, i) => [x, Rt[i % Rt.length]]);   // n inputs, n−1 outputs: one output gets two arrows
            let a = r.pick(L);
            if (!func) { const i = r.int(0, n - 1), o = Rt.find((y) => y !== arrows[i][1]); arrows.push([L[i], o]); a = L[i]; }
            const outs = arrows.map((x) => x[1]), c = outs.find((y, i) => outs.indexOf(y) !== i);
            const two = (x) => "Not a function: input " + S(x) + " has two outputs.", F1 = "Function: each input has one output.";
            const ans = func ? F1 : two(a);
            const w = func ? ["Not a function: output " + S(c) + " has two inputs." /* a shared output is fine */, two(a) /* misread an arrow */, "Not a function: there are more inputs than outputs."]
                : [F1 /* missed the double arrow */, "Function: every input has an arrow." /* only checked that each input is used */, "Function: every output is used."];
            return { q: "Is the relation in the mapping diagram a function? " + tok("map", { left: L, right: Rt, arrows, lt: "Input", rt: "Output" }), a: ans,
                ch: choices(r, ans, w),
                st: ["A function sends each input to exactly ONE output.", "Count the arrows leaving each input. Two outputs can share an input's arrow; one input cannot have two."] };
        } },
    { id: "8.13.p03", std: "8.13", lvl: 2, pic: "table", name: "What value breaks the function? A table with a gap",
        make(r) {
            const xs = r.shuffle([-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6]).slice(0, 4), rows = xs.map((x) => [x, r.signed(0, 9)]);
            const y5 = r.signed(0, 9), j = r.int(0, 3); if (rows[j][1] === y5) return null;
            const ans = S(rows[j][0]), ys = rows.map((x) => x[1]).filter((y) => !xs.includes(y) && y !== y5);
            const fresh = [-5, 7, 8, 9].filter((v) => !xs.includes(v));
            return { q: "For what value of k is the relation in the table NOT a function? " + tok("table", { cols: ["x", "y"], rows: [...rows, ["k", y5]] }), a: ans,
                ch: choices(r, ans, [ys[0] != null ? S(ys[0]) : null /* repeated a y-value instead */, !xs.includes(y5) ? S(y5) : null /* used the y next to k */, S(fresh[0])], fresh.slice(1).map(S)),
                st: ["Not a function: some x would have two different y-values.", "So k must be an x already in the table, paired there with a different y."] };
        } },
    { id: "8.13.p04", std: "8.13", lvl: 2, pic: "graph", name: "Vertical line test on a line or curve",
        make(r) {
            const kind = r.pick(["line", "vline", "side", "U", "U"]), h = r.signed(0, 2), c = r.int(-5, 1), sgn = r.sign();
            let spec, func;
            if (kind === "line") { const g = aLine(r); if (!g) return null; spec = { line: [ends(g.L)] }; func = true; }
            else if (kind === "vline") { const x = r.signed(1, 4); spec = { line: [[[x, -R], [x, R]]] }; func = false; }
            else { const C = [-3, -2, -1, 0, 1, 2, 3].map((d) => [h + d, sgn * (c + d * d / 2)]); spec = { curve: kind === "U" ? C : C.map(([x, y]) => [y, x]) }; func = kind === "U"; }
            const ok = "Function: any vertical line crosses it at most once.", no = kind === "vline" ? "Not a function: x = " + S(spec.line[0][0][0]) + " has many y-values." : "Not a function: a vertical line crosses it more than once.";
            const ans = func ? ok : no;
            const w = func ? [no /* misjudged */, kind === "U" ? "Not a function: a horizontal line crosses it twice." /* used the wrong test */ : "Not a function: it goes on forever.", "Not a function: it crosses the y-axis."]
                : [ok, kind === "side" ? "Function: a horizontal line crosses it at most once." /* used the wrong test */ : "Function: it is a straight line.", "Function: it is one connected graph."];
            return { q: "Does the graph show y as a function of x? " + G6(spec), a: ans,
                ch: choices(r, ans, w),
                st: ["Vertical line test: slide a straight-up-and-down line across the graph.", "If it ever hits the graph twice, one x has two y-values: not a function."] };
        } },
    { id: "8.13.p05", std: "8.13", lvl: 3, pic: "map", name: "Find the mistake: two inputs, same output",
        make(r) {
            const n = r.int(3, 4), L = r.shuffle([-3, -2, -1, 0, 1, 2, 3, 4, 5]).slice(0, n).sort((a, b) => a - b), Rt = r.shuffle([-4, -1, 0, 2, 3, 5, 6, 7, 8]).slice(0, n - 1).sort((a, b) => a - b);
            const arrows = r.shuffle(L).map((x, i) => [x, Rt[i % Rt.length]]).sort((a, b) => a[0] - b[0]);
            const ans = "Mia is wrong: each input still has exactly one output.";
            return { q: "Mia says this is not a function because two inputs go to the same output. Which is true? " + tok("map", { left: L, right: Rt, arrows, lt: "Input", rt: "Output" }), a: ans,
                ch: choices(r, ans, ["Mia is right: each output must have one input." /* the rule backwards */, "Mia is right: a function cannot repeat a number." /* thought repeats break it */, "Mia is right: there are more inputs than outputs."]),
                st: ["A function: each INPUT has exactly one output.", "Two inputs may share an output. Only one input with two outputs breaks it."] };
        } },
    { id: "8.13.p06", std: "8.13", lvl: 3, pic: "graph", name: "Which point keeps it a function?",
        make(r) {
            const xs = r.shuffle([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]).slice(0, 4), P = xs.map((x) => [x, r.signed(0, 5)]);
            const nx = r.pick([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].filter((x) => !xs.includes(x))), ny = r.signed(0, 5);
            const bad = r.shuffle(P).slice(0, 3).map(([x, y]) => [x, y > 0 ? y - r.int(2, 4) : y + r.int(2, 4)]);
            if (bad.some(([x, y]) => Math.abs(y) > 5 || (x === nx && y === ny))) return null;
            const ans = pt(nx, ny);
            return { q: "Which point can be added so the graph still shows y as a function of x? " + G6({ pts: P }), a: ans,
                ch: choices(r, ans, bad.map(([x, y]) => pt(x, y)) /* each under or over a point that is already there */),
                st: ["A function cannot have two points with the same x.", "Check each choice: is there already a point straight above or below it?"] };
        } },

    /* ===== 8.15: linear or not; compare functions ===== */
    { id: "8.15.p01", std: "8.15", lvl: 1, pic: "table", name: "Is the table linear? Check the changes",
        make(r) {
            const h = r.pick([1, 1, 2]), x0 = r.int(-2, 2), xs = [0, 1, 2, 3].map((i) => x0 + i * h), lin_ = r.next() < 0.5;
            let ys;
            if (lin_) { const m = r.signed(1, 4), b = r.signed(1, 6); ys = xs.map((x) => m * x + b); }
            else { const c = r.signed(0, 4), t = r.pick(["sq", "dbl"]); ys = t === "sq" ? xs.map((x) => x * x + c) : xs.map((x, i) => (2 ** i) * r.pick([1]) + c); if (t === "sq" && xs.some((x) => x < 0 && x + h > 0)) return null; }
            const d = ys.slice(1).map((y, i) => y - ys[i]), dsay = (v) => S(v);
            if (!lin_ && d[0] === d[1]) return null;
            const L1 = (v) => "Linear: y changes by " + dsay(v) + " each time.", N1 = "Not linear: y changes by " + dsay(d[0]) + ", then " + dsay(d[1]) + ".";
            const ans = lin_ ? L1(d[0]) : N1;
            const w = lin_ ? ["Not linear: it does not pass through (0, 0)." /* mixed up linear and proportional */, ys[0] !== d[0] ? L1(ys[0]) : null /* read a y-value as the change */, "Not linear: y changes by " + dsay(d[0]) + ", then " + dsay(d[0] + 1) + "."]
                : [L1(d[0]) /* checked only the first change */, "Linear: y goes " + (d[0] > 0 ? "up" : "down") + " each time." /* always up is not enough */, "Linear: x goes up by " + h + " each time." /* checked x, not y */];
            return { q: "Is the function in the table linear? " + tok("table", { cols: ["x", "y"], rows: xs.map((x, i) => [x, ys[i]]) }), a: ans,
                ch: choices(r, ans, w, [L1(d[0] + 1)]),
                st: ["x goes up by the same amount each row. Find how much y changes each row.", "Linear: y changes by the SAME amount every time."] };
        } },
    { id: "8.15.p02", std: "8.15", lvl: 1, pic: "graph", name: "Linear or non-linear? Read the graph",
        make(r) {
            const curved = r.next() < 0.5;
            if (!curved) {
                const g = aLine(r); if (!g) return null;
                const ans = "Linear: its graph is a straight line.";
                return { q: "Is the function in the graph linear or non-linear? " + G6({ line: [ends(g.L)] }), a: ans,
                    ch: choices(r, ans, ["Non-linear: it does not pass through (0, 0)." /* mixed up linear and proportional */, g.m.n < 0 ? "Non-linear: it goes down." /* thought linear means going up */ : "Non-linear: it is too steep.", "Non-linear: it crosses both axes."]),
                    st: ["Linear means the graph is a straight line.", "Linear graphs do not have to go through (0, 0) or go up."] };
            }
            const h = r.signed(0, 2), c = r.int(-5, 0), sgn = r.sign(), C = [-3, -2, -1, 0, 1, 2, 3].map((d) => [h + d, sgn * (c + d * d / 2)]);
            const ans = "Non-linear: its graph is curved.";
            return { q: "Is the function in the graph linear or non-linear? " + G6({ curve: C }), a: ans,
                ch: choices(r, ans, ["Linear: it is one smooth graph." /* smooth is not straight */, "Linear: it passes the vertical line test." /* function, not linear */, "Linear: it has a lowest point." ]),
                st: ["Linear means the graph is a straight line.", "Does it bend anywhere? Then the rate of change is not constant."] };
        } },
    { id: "8.15.p03", std: "8.15", lvl: 2, pic: "graph", name: "Compare rates of change: graph vs equation",
        make(r) {
            const g = aLine(r); if (!g) return null;
            const k = F(...r.pick(SLOPES)), c = r.signed(1, 6); if (eq(k, g.m) || c === g.b) return null;
            const say = (who, v) => "Function " + who + ": rate " + S(v), ans = cmp(g.m, k) > 0 ? say("A", g.m) : say("B", k);
            return { q: "Function A is graphed. Function B is " + eqn(k, F(c)) + ". Which has the greater rate of change? " + G6({ line: [ends(g.L)] }), a: ans,
                ch: choices(r, ans, [cmp(g.m, k) > 0 ? say("B", k) : say("A", g.m) /* compared the wrong way (e.g. sizes of negatives) */, say("B", F(c)) /* B's y-intercept */, say("A", F(g.b)) /* A's y-intercept */]),
                st: ["Rate of change = slope. A: rise ÷ run on the graph. B: the number in front of x.", "Compare them as numbers: a negative rate is less than a positive one."] };
        } },
    { id: "8.15.p04", std: "8.15", lvl: 2, pic: "table", name: "Compare initial values: table vs equation",
        make(r) {
            const m = r.signed(1, 4), bA = r.signed(0, 8), k = r.signed(1, 4), c = r.signed(0, 8); if (bA === c || m === k) return null;
            const xs = [1, 2, 3, 4], rows = xs.map((x) => [x, m * x + bA]);
            const say = (who, v) => "Function " + who + ": " + S(v), ans = bA > c ? say("A", bA) : say("B", c);
            return { q: "Function A is in the table. Function B is " + eqn(F(k), F(c)) + ". Which has the greater initial value (y when x = 0)? " + tok("table", { cols: ["x", "y"], rows }), a: ans,
                ch: choices(r, ans, [bA > c ? say("B", c) : say("A", bA) /* compared the wrong way */, say("A", rows[0][1]) /* the first y in the table (x = 1) */, say("B", k) /* B's slope */], [say("A", m)]),
                st: ["The initial value is y when x = 0. The table starts at x = 1: work back one step.", "For B, the initial value is b in y = mx + b."] };
        } },
    { id: "8.15.p05", std: "8.15", lvl: 3, pic: "table", name: "Find the mistake: uneven x steps",
        make(r) {
            const m = r.signed(1, 3), b = r.signed(0, 5), x0 = r.int(-2, 1), gaps = r.shuffle([1, 2, 3]), xs = [x0, x0 + gaps[0], x0 + gaps[0] + gaps[1], x0 + gaps[0] + gaps[1] + gaps[2]];
            const ys = xs.map((x) => m * x + b), d = ys.slice(1).map((y, i) => y - ys[i]); if (d[0] === d[1]) return null;
            const [who] = r.pick(NAMES), ans = who + " is wrong: the rate is " + S(m) + " every time.";
            return { q: who + " says the table is not linear because y changes by different amounts. Which is true? " + tok("table", { cols: ["x", "y"], rows: xs.map((x, i) => [x, ys[i]]) }), a: ans,
                ch: choices(r, ans, [who + " is right: y changes by " + S(d[0]) + ", then " + S(d[1]) + "." /* ignored the x steps */, who + " is right: x does not go up by 1." /* uneven x is still fine */, who + " is right: linear tables never skip x-values."]),
                st: ["x does not go up by the same amount each row. Look at both changes.", "Rate = change in y ÷ change in x. Is it the same for every pair of rows?"] };
        } },

    /* ===== 8.17: describe a graph ===== */
    { id: "8.17.p01", std: "8.17", lvl: 1, pic: "graph", name: "Where is the graph increasing, decreasing or flat?",
        make(r) {
            const n = r.int(3, 4), base = r.shuffle(["inc", "dec", "flat"]), kinds = n === 3 ? base : r.shuffle([...base, r.pick(["inc", "dec", "flat"])]);
            const P = pieces(r, kinds, r.int(0, 6)); if (!P) return null;
            const segs = segsOf(P), once = ["inc", "dec", "flat"].filter((k) => kinds.filter((x) => x === k).length === 1), ask = r.pick(once);
            const word = { inc: "increasing", dec: "decreasing", flat: "constant (flat)" }[ask], i = kinds.indexOf(ask), ans = span(segs[i]);
            return { q: "Over which interval is the graph " + word + "? " + Q1({ seg: segs, pts: P }), a: ans,
                ch: choices(r, ans, segs.filter((_, j) => j !== i).map(span) /* another piece */, [span([P[0], P[P.length - 1]])]),
                st: ["Read left to right. Going up: increasing. Going down: decreasing. Level: constant.", "Each straight piece runs between two marked points. Read their x-values."] };
        } },
    { id: "8.17.p02", std: "8.17", lvl: 2, pic: "graph", name: "Which story matches the graph?",
        make(r) {
            const n = r.int(3, 4), kinds = ["inc"]; for (let i = 1; i < n; i++) kinds.push(r.pick(["inc", "dec", "flat"].filter((k) => k !== kinds[i - 1])));
            const P = pieces(r, kinds, 0); if (!P) return null;
            const W = { inc: "walks away", flat: "stops", dec: "walks back" }, tell = (ks) => "Sam " + ks.map((k) => W[k]).join(", then ") + ".";
            const swap = (ks) => ks.map((k) => (k === "inc" ? "dec" : k === "dec" ? "inc" : k)), [who] = r.pick(NAMES);
            const ans = tell(kinds).replace("Sam", who), T = (ks) => tell(ks).replace("Sam", who);
            const alt = kinds.slice(); const fi = alt.indexOf("flat"); if (fi >= 0) alt[fi] = alt[fi - 1] === "inc" ? "dec" : "inc";
            return { q: "The graph shows " + who + "'s distance from home (y, blocks) over time (x, minutes). Which story matches? " + Q1({ seg: segsOf(P), pts: P }), a: ans,
                ch: choices(r, ans, [T(swap(kinds)) /* read the graph as speed or as height above home */, T(kinds.slice().reverse()) /* read right to left */, T(alt) /* a flat piece read as moving */], [T(["inc", "flat", "dec"]), T(["inc", "dec", "flat"]), T(["inc", "dec", "inc"])]),
                st: ["y is distance FROM home: going up means moving away, going down means coming back.", "A flat piece: the distance is not changing, so " + who + " stopped."] };
        } },
    { id: "8.17.p03", std: "8.17", lvl: 2, pic: "graph", name: "Increasing or decreasing, linear or non-linear?",
        make(r) {
            const up = r.next() < 0.5, curved = r.next() < 0.5, sh = r.int(0, 4);
            let spec;
            if (curved) {
                const C = r.pick(up ? [[[0, 0], [2, 1], [4, 4], [6, 9]], [[0, 0], [2, 5], [4, 8], [6, 9]]] : [[[0, 9], [2, 4], [4, 1], [6, 0]], [[0, 9], [2, 8], [4, 5], [6, 0]]]).map(([x, y]) => [x + sh, y + 1]);
                spec = { curve: C, pts: C };
            } else { const y0 = up ? r.int(0, 3) : r.int(7, 10), y1 = up ? r.int(7, 10) : r.int(0, 3), x1 = sh + r.int(4, 6); spec = { seg: [[[sh, y0], [x1, y1]]], pts: [[sh, y0], [x1, y1]] }; }
            const say = (u, c) => (u ? "Increasing" : "Decreasing") + " and " + (c ? "non-linear" : "linear"), ans = say(up, curved);
            return { q: "Which describes the relationship shown in the graph? " + Q1(spec), a: ans,
                ch: choices(r, ans, [say(up, !curved) /* straight vs curved */, say(!up, curved) /* read right to left */, say(!up, !curved)]),
                st: ["Read left to right: going up means increasing, going down means decreasing.", "A straight line is linear. Any bend makes it non-linear."] };
        } },
    { id: "8.17.p04", std: "8.17", lvl: 3, pic: "graph", name: "When was the trip fastest?",
        make(r) {
            const kinds = r.shuffle(["inc", "inc", "flat", r.pick(["inc", "dec"])]);
            const P = pieces(r, kinds, 0, { rises: [1, 2, 3, 4] }); if (!P) return null;
            const segs = segsOf(P), sp = segs.map(([a, b]) => Math.abs(b[1] - a[1]) / (b[0] - a[0])), top = Math.max(...sp);
            if (sp.filter((v) => Math.abs(v - top) < 1e-9).length !== 1) return null;
            const i = sp.indexOf(top), hi = segs.findIndex(([a, b]) => Math.max(a[1], b[1]) === Math.max(...P.map((p) => p[1]))), [who] = r.pick(NAMES);
            const ans = span(segs[i]), others = segs.map((_, j) => j).filter((j) => j !== i);
            const ord = others.sort((a, b) => (b === hi) - (a === hi) || (segs[b][1][0] - segs[b][0][0]) - (segs[a][1][0] - segs[a][0][0]));   // highest piece first, then the longest
            return { q: "The graph shows " + who + "'s distance from home (y, miles) over time (x, hours). Over which interval was " + who + " moving fastest? " + Q1({ seg: segs, pts: P }), a: ans,
                ch: choices(r, ans, ord.map((j) => span(segs[j])) /* the highest or the longest piece, not the steepest */, [span([P[0], P[P.length - 1]])]),
                st: ["Speed is how much the distance changes per hour: the steepness of each piece.", "The steepest piece (up or down) is the fastest. Height alone does not tell speed."] };
        } },
    { id: "8.17.p05", std: "8.17", lvl: 2, pic: "graph", name: "How long was the stop?",
        make(r) {
            const kinds = r.shuffle(["inc", "flat", r.pick(["inc", "dec"])]); if (kinds[0] === "flat") return null;
            const P = pieces(r, kinds, 0); if (!P) return null;
            const segs = segsOf(P), i = kinds.indexOf("flat"), [a, b] = segs[i], [who] = r.pick(NAMES), ans = hrs(b[0] - a[0]);
            return { q: "The graph shows " + who + "'s distance from home (y, miles) over time (x, hours). For how long did " + who + " stop? " + Q1({ seg: segs, pts: P }), a: ans,
                ch: choices(r, ans, [hrs(a[1]) /* read the height (miles) */, hrs(b[0]) /* read where the stop ends */, hrs(a[0]) /* read where the stop starts */], [hrs(b[0] - a[0] + 1), hrs(P[P.length - 1][0])]),
                st: ["A stop is a flat piece: time passes but the distance stays the same.", "Its length is the change in x: end time − start time."] };
        } },
];

/* ---------- 8.12 helpers ---------- */
function abs$(a) { return a.n < 0 ? neg(a) : a; }
/** Two story lines from (0, b1) and (0, b2) that cross at a whole-number point (X, Y) inside the 0..11 grid. */
function crossing(r, { flat = true } = {}) {   // flat: false when every line must rise (a saver who saves §0 a week is odd)
    const M = (flat ? [F(0)] : []).concat([F(1, 2), F(1), F(3, 2), F(2), F(3)]), i = r.int(1, M.length - 1), j = r.int(0, i - 1), m1 = M[i], m2 = M[j];
    const X = r.int(2, 7), lo = Math.ceil(fv(mul(m1, F(X)))), Y = r.int(Math.max(lo, 2), 9);
    const b1 = sub(F(Y), mul(m1, F(X))), b2 = sub(F(Y), mul(m2, F(X)));
    if (b1.d !== 1 || b2.d !== 1 || b1.n < 0 || b2.n > 10 || b1.n === b2.n || X === Y) return null;
    const s1 = storySeg(b1.n, m1), s2 = storySeg(b2.n, m2); if (!s1 || !s2 || s1[1][0] <= X || s2[1][0] <= X) return null;
    return { X, Y, m1, m2, b1: b1.n, b2: b2.n, s1, s2 };
}
function sysTemplate(k) {
    const T = {
        1: { lvl: 2, name: "What does the crossing point mean in the story?",
            make(r) {
                const c = crossing(r); if (!c) return null;
                const ans = "After " + c.X + " months, both plans cost " + $(c.Y) + ".";
                return { q: "Two phone plans are graphed (x = months, y = total cost in dollars). What does the point where the lines cross mean? " + Q1({ seg: [c.s1, c.s2], pts: [[c.X, c.Y]] }), a: ans,
                    ch: choices(r, ans, ["After " + c.Y + " months, both plans cost " + $(c.X) + "." /* read the point backwards */, "Both plans start at " + $(c.Y) + "." /* thought it was a start */, "After " + c.X + " months, the plans cost " + $(2 * c.Y) + " together." /* added the plans */]),
                    st: ["The crossing point is on BOTH lines: the plans match there.", "Read it as (months, dollars)."] };
            } },
        2: { lvl: 1, name: "Read when two plans cost the same",
            make(r) {
                const c = crossing(r); if (!c) return null;
                const mo = (n) => n + (n === 1 ? " month" : " months"), ans = mo(c.X);
                return { q: "Two gym plans are graphed (x = months, y = total cost in dollars). After how many months do they cost the same? " + Q1({ seg: [c.s1, c.s2] }), a: ans,
                    ch: choices(r, ans, [mo(c.Y) /* read the y-value */, mo(c.b2) /* read a start on the y-axis */, mo(c.b1)], [mo(c.X + 1), mo(c.X - 1)]),
                    st: ["Same cost: find where the two lines cross.", "Read the x-value of that point: months."] };
            } },
        3: { lvl: 3, name: "Find the mistake: a point on only one line",
            make(r) {
                const c = crossing(r); if (!c) return null;
                const on1 = []; for (let x = 0; x <= c.s1[1][0]; x++) { const y = at(c.m1, c.b1, x); if (y.d === 1 && x !== c.X) on1.push([x, y.n]); }
                const T = r.pick(on1); if (!T) return null;
                const ans = pt(c.X, c.Y);
                return { q: "Plan A: " + eqn(c.m1, F(c.b1)) + ". Plan B: " + eqn(c.m2, F(c.b2)) + ". Ty says they cost the same at " + pt(...T) + ". What is the right point? " + Q1({ seg: [c.s1, c.s2] }), a: ans,
                    ch: choices(r, ans, [pt(...T) /* Ty's point: on Plan A only */, pt(c.Y, c.X) /* read y first */, pt(0, c.b2) /* Plan B's start */], [pt(c.X + 1, c.Y), pt(0, c.b1)]),
                    st: ["The answer must make BOTH equations true, so it is on both lines.", "Put Ty's x into Plan B's equation: do you get Ty's y?"] };
            } },
        5: { lvl: 3, name: "When are they equal, and which is cheaper after?",
            make(r) {
                const c = crossing(r); if (!c) return null;
                const say = (v, b) => $(v) + ", then the plan starting at " + $(b) + " is cheaper", ans = say(c.Y, c.b2);   // b2: the higher start has the lower rate
                return { q: "Two gym plans are graphed (x = months, y = total cost in dollars). At what cost are they equal, and which plan is cheaper after that? " + Q1({ seg: [c.s1, c.s2] }), a: ans,
                    ch: choices(r, ans, [say(c.Y, c.b1) /* thought the lower start stays cheaper */, say(c.X, c.b2) /* read months as the cost */, say(c.X, c.b1)]),
                    st: ["Where the lines cross, the costs are equal: read the y-value.", "To the right of the crossing, the LOWER line is the cheaper plan."] };
            } },
    }[k];
    return { id: "8.12.p0" + k, std: "8.12", pic: "graph", ...T };
}
