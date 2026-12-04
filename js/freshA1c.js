/* ==========================================
   Anchor Board — Fresh numbers templates, Phase 7C (Dec 4, 2026): Algebra I for 8th Accelerated, Alg I.8–I.10, I.12, I.15–I.17 (solving, creating equations, functions).
   Same shape and rules as js/fresh7a.js. Tests: tools/fresh/fresh.test.mjs with tools/fresh/solve-freshA1c.mjs.
   Levels: 1 on-ramp, 2 on level, 3 stretch (ACAP: interpret, find the mistake, viable or not — not bigger numbers).
========================================== */
import { F, frac, choices, coef, lin } from "./freshCore.js?v=2";

const I = (n) => F(n), S = (n) => frac(I(n)), SF = (n, d) => frac(F(n, d));
const pt = (x, y) => "(" + S(x) + ", " + S(y) + ")";
const xs = (a, b) => { const [p, q] = a < b ? [a, b] : [b, a]; return "x = " + S(p) + " or x = " + S(q); };
const xsF = (a, b) => { const [p, q] = a.n * b.d < b.n * a.d ? [a, b] : [b, a]; return "x = " + frac(p) + " or x = " + frac(q); };
/** ax² + bx + c written plainly: x² − 5x + 6, −x² + 3, 2x² + x. */
function poly(a, b, c) {
    const parts = []; const push = (k, v) => { if (k === 0) return; const mag = Math.abs(k), sign = k < 0 ? "−" : "+"; const body = v ? (mag === 1 ? v : mag + v) : String(mag); parts.push([sign, body]); };
    push(a, "x²"); push(b, "x"); push(c, "");
    if (!parts.length) return "0";
    return parts.map(([s, t], i) => (i === 0 ? (s === "−" ? "−" : "") + t : " " + s + " " + t)).join("");
}
/** ax + by = c written plainly: 3x − 2y = 7 */
const two = (a, b, c) => coef(I(a), "x") + (b < 0 ? " − " : " + ") + coef(I(Math.abs(b)), "y") + " = " + S(c);
const sol = (n) => (n === 1 ? "1 solution" : n === 2 ? "2 solutions" : "No solution");
const NAMES = ["Ava", "Ben", "Mia", "Lee", "Zoe", "Kai", "Ana", "Eli", "Ivy", "Sam"];

/** |a·x + b| = c·x + d: its two case answers (whole numbers only), which one checks, or null. */
function absCase(r) { for (let k = 0; k < 30; k++) { const e = absTry(r); if (e) return e; } return null; }
function absTry(r) {
    const a = r.int(1, 3), c = r.int(1, 3); if (a === c) return null;
    const b = r.signed(1, 12), d = r.signed(0, 12);
    const n1 = d - b, d1 = a - c, n2 = -(b + d), d2 = a + c;
    if (n1 % d1 || n2 % d2) return null;
    const x1 = n1 / d1, x2 = n2 / d2; if (x1 === x2 || Math.abs(x1) > 15 || Math.abs(x2) > 15) return null;
    const ok = (x) => Math.abs(a * x + b) === c * x + d;
    const o1 = ok(x1), o2 = ok(x2); if (o1 === o2) return null;
    const good = o1 ? x1 : x2, bad = o1 ? x2 : x1; if (c * bad + d === 0) return null;
    return { a, b, c, d, good, bad, eq: "|" + lin(I(a), I(b)) + "| = " + lin(I(c), I(d)), right: lin(I(c), I(d)) };
}

export const TEMPLATES = [
    /* ===== Alg I.8: absolute value equations, extraneous solutions ===== */
    { id: "AlgI.8.g01", std: "Alg I.8", lvl: 1, name: "Which value solves the absolute value equation?",
        make(r) {
            const a = r.signed(1, 9), b = r.int(1, 10), lo = -a - b, hi = -a + b, ans = r.pick([lo, hi]);
            const sols = new Set([lo, hi]), w = [a + b /* sign of a */, a - b, b /* forgot to move a */, -b, b - a === ans ? null : -(b - a)].filter((v) => v != null && !sols.has(v));
            return { q: "Which value of x is a solution of |" + lin(I(1), I(a)) + "| = " + b + "?", a: "x = " + S(ans),
                ch: choices(r, "x = " + S(ans), r.shuffle(w).map((v) => "x = " + S(v))),
                st: ["Put each choice in for x. Work out the inside first, then take its absolute value.", "A solution makes the left side equal " + b + "."] };
        } },
    { id: "AlgI.8.g02", std: "Alg I.8", lvl: 1, name: "How many solutions? Isolate the absolute value first",
        make(r) {
            const a = r.signed(1, 9), c = r.signed(1, 12), k = r.pick([r.int(1, 9), r.int(1, 9), 0, -r.int(1, 9)]), d = c + k;
            const n = k > 0 ? 2 : k === 0 ? 1 : 0, ans = sol(n);
            const pk = (v) => (v < 0 ? " − " + -v : " + " + v);
            return { q: "How many solutions does |" + lin(I(1), I(a)) + "|" + pk(c) + " = " + S(d) + " have?", a: ans,
                ch: choices(r, ans, ["Infinitely many solutions", sol(n === 2 ? 1 : 2), sol(n === 0 ? 1 : 0)]),
                st: ["Get the absolute value alone: |" + lin(I(1), I(a)) + "| = " + S(d) + (c < 0 ? " + " + -c : " − " + c) + ".", "An absolute value is a distance: it can't be negative. Positive: 2 solutions. Zero: 1. Negative: none."] };
        } },
    { id: "AlgI.8.g03", std: "Alg I.8", lvl: 2, name: "Which candidate is extraneous?",
        make(r) {
            const e = absCase(r); if (!e) return null;
            const [p, q] = r.shuffle([e.good, e.bad]), ans = "x = " + S(e.bad);
            return { q: "Solving " + e.eq + " gives x = " + S(p) + " and x = " + S(q) + ". Which one is extraneous?", a: ans,
                ch: choices(r, ans, ["x = " + S(e.good) /* checked the wrong one */, "Neither: both check" /* never checked */, "Both: neither checks"]),
                st: ["Put each candidate into the ORIGINAL equation, both sides.", "The right side, " + e.right + ", must not be negative: an absolute value can't equal a negative number."] };
        } },
    { id: "AlgI.8.g04", std: "Alg I.8", lvl: 2, name: "Solve and keep only what checks",
        make(r) {
            const e = absCase(r); if (!e) return null;
            const ans = "x = " + S(e.good);
            return { q: "Solve: " + e.eq, a: ans,
                ch: choices(r, ans, [xs(e.good, e.bad) /* kept the extraneous one */, "x = " + S(e.bad) /* kept the wrong one */, "No solution"]),
                st: ["Two cases: " + lin(I(e.a), I(e.b)) + " = " + e.right + " and " + lin(I(e.a), I(e.b)) + " = −(" + e.right + ").", "Check both answers in the original equation and keep only the ones that work."] };
        } },
    { id: "AlgI.8.g05", std: "Alg I.8", lvl: 3, name: "Find the mistake: an answer that does not check",
        make(r) {
            const e = absCase(r); if (!e) return null;
            const who = r.pick(NAMES), rv = e.c * e.bad + e.d;
            const ans = "x = " + S(e.bad) + " does not check: it makes " + e.right + " equal " + S(rv) + ".";
            return { q: who + " solved " + e.eq + " and wrote " + xs(e.good, e.bad) + ". What is the mistake?", a: ans,
                ch: choices(r, ans, ["There is no mistake: both answers work." /* never checked */, "x = " + S(e.good) + " does not check: it makes " + e.right + " equal " + S(e.c * e.good + e.d) + "." /* blamed the good one */, "There should be only one case: the inside equals " + e.right + "." /* thought one case is enough */]),
                st: ["Check each answer in the original equation. Work out both sides.", "The right side is a distance, so it can't be negative. A negative right side means that answer is extraneous."] };
        } },

    /* ===== Alg I.9: solving quadratics, choosing a method ===== */
    { id: "AlgI.9.g01", std: "Alg I.9", lvl: 1, name: "Solve by taking square roots",
        make(r) {
            const k = r.int(2, 12), c = r.signed(0, 20), a = r.pick([1, 1, 2, 3]), d = a * k * k + c;
            if (Math.abs(d) > 150) return null;
            const ans = "x = ±" + k, left = (a === 1 ? "x²" : a + "x²") + (c === 0 ? "" : c < 0 ? " − " + -c : " + " + c);
            const half = (a * k * k) % 2 === 0 && (a * k * k) / 2 !== k ? "x = ±" + (a * k * k) / 2 : null;
            return { q: "Solve: " + left + " = " + S(d), a: ans,
                ch: choices(r, ans, ["x = " + k /* forgot the negative root */, half /* divided by 2 instead of a square root */, "x = ±" + (k * k) /* stopped at x² */], ["x = ±" + (k + 1), "x = " + -k]),
                st: ["Get x² alone: " + (c !== 0 ? (c > 0 ? "subtract " + c : "add " + -c) + (a > 1 ? ", then divide by " + a : "") : "divide by " + a) + ". You get x² = " + k * k + ".", "Take the square root of both sides. Both the positive and the negative root work."] };
        } },
    { id: "AlgI.9.g02", std: "Alg I.9", lvl: 2, name: "Solve (x − h)² = k by square roots",
        make(r) {
            const h = r.signed(1, 9), k = r.int(1, 9); if (h === k || h === -k) return null;
            const ans = xs(h - k, h + k), inside = lin(I(1), I(-h));
            return { q: "Solve: (" + inside + ")² = " + k * k, a: ans,
                ch: choices(r, ans, [xs(-h - k, -h + k) /* sign of h */, "x = " + S(h + k) /* only the positive root */, xs(h - k * k, h + k * k) /* forgot the square root */], ["x = " + S(h - k)]),
                st: ["Take the square root of both sides: " + inside + " = " + k + " or " + inside + " = −" + k + ".", "Solve each one for x."] };
        } },
    { id: "AlgI.9.g03", std: "Alg I.9", lvl: 2, name: "Solve by factoring",
        make(r) {
            const p = r.signed(1, 9), q = r.signed(1, 9); if (p === q || p === -q) return null;
            const b = -(p + q), c = p * q, ans = xs(p, q);
            return { q: "Solve by factoring: " + poly(1, b, c) + " = 0", a: ans,
                ch: choices(r, ans, [xs(-p, -q) /* signs from the factors, not the zeros */, xs(p, -q), xs(-p, q)]),
                st: ["Find two numbers that multiply to " + S(c) + " and add to " + S(b) + ".", "Write the factors, then set each factor equal to 0."] };
        } },
    { id: "AlgI.9.g04", std: "Alg I.9", lvl: 2, name: "Complete the square: the (x − p)² = q form",
        make(r) {
            const h = r.signed(1, 7), c = r.signed(1, 20), b = 2 * h, q = h * h - c; if (q <= 0) return null;
            const form = (hh, qq) => "(" + lin(I(1), I(hh)) + ")² = " + S(qq), ans = form(h, q);
            return { q: "Complete the square on " + poly(1, b, c) + " = 0. Which equation do you get?", a: ans,
                ch: choices(r, ans, [form(h, h * h + c) /* moved the constant with the wrong sign */, form(b, b * b - c) /* did not halve b */, form(-h, q) /* sign inside the parentheses */], [form(h, -c)]),
                st: ["Move the constant: " + poly(1, b, 0) + " = " + S(-c) + ".", "Add (half of " + S(b) + ")² = " + h * h + " to both sides, then write the left side as a square."] };
        } },
    { id: "AlgI.9.g05", std: "Alg I.9", lvl: 2, name: "Solve with the quadratic formula (fraction answers)",
        make(r) {
            const a = r.pick([2, 3, 4, 5]), n = r.signed(1, 9), m = r.signed(1, 6); if (n % a === 0 || (a % 2 === 0 && n % 2 === 0) || (a === 3 && n % 3 === 0)) return null;
            // (a·x − n)(x − m) = a x² − (a·m + n) x + n·m
            const B = -(a * m + n), C = n * m; if (B === 0) return null;
            const r1 = F(n, a), r2 = I(m), ans = xsF(r1, r2);
            const neg = (f) => F(-f.n, f.d);
            return { q: "Solve with the quadratic formula: " + poly(a, B, C) + " = 0", a: ans,
                ch: choices(r, ans, [xsF(neg(r1), neg(r2)) /* −b with the wrong sign */, xsF(I(n), I(a * m)) /* divided by 2, not 2a */, xsF(r1, neg(r2))], [xsF(F(n * 2, a), r2)]),
                st: ["a = " + a + ", b = " + S(B) + ", c = " + S(C) + ". The discriminant b² − 4ac = " + (B * B - 4 * a * C) + ".", "x = (−b ± √(b² − 4ac)) ÷ 2a. Divide by 2a = " + 2 * a + "."] };
        } },
    { id: "AlgI.9.g06", std: "Alg I.9", lvl: 1, name: "Which equation is best solved by taking square roots?",
        make(r) {
            const k = r.int(2, 9), c = r.int(1, 30), h = r.signed(1, 6);
            const ans = r.next() < 0.5 ? "x² − " + k * k + " = 0" : "(" + lin(I(1), I(-h)) + ")² = " + c;
            const p = r.signed(1, 8), q = r.signed(1, 8); if (p === -q) return null;
            const b2 = r.signed(1, 9), c2 = r.signed(1, 20);
            return { q: "Which equation is best solved by taking square roots (no factoring or formula needed)?", a: ans,
                ch: choices(r, ans, [poly(1, -(p + q), p * q) + " = 0" /* has an x term: factor it */, poly(2, b2, c2) + " = 0" /* has an x term: use the formula */, poly(1, b2, 0) + " = 0" /* has an x term: factor out x */]),
                st: ["Taking square roots works when x shows up only inside one square: x² = number or (x − h)² = number.", "An equation with a separate x term (like 5x) needs factoring, completing the square or the formula."] };
        } },
    { id: "AlgI.9.g07", std: "Alg I.9", lvl: 2, name: "Which equation has no real solutions?",
        make(r) {
            const k = r.int(1, 9), mode = r.int(0, 1);
            const ans = mode ? "x² + " + k * k + " = 0" : poly(1, 2 * k, k * k + r.int(1, 9)) + " = 0";
            const p = r.signed(1, 8), q = r.signed(1, 8);
            return { q: "Which equation has no real solutions?", a: ans,
                ch: choices(r, ans, ["x² − " + k * k + " = 0" /* positive number: two roots */, poly(1, 2 * k, k * k) + " = 0" /* a perfect square: one root */, p + q !== 0 ? poly(1, -(p + q), p * q) + " = 0" : null], [poly(1, 0, -(k + 1)) + " = 0"]),
                st: ["Work out b² − 4ac for each one (or get x² alone).", "If b² − 4ac is negative, there is no real number whose square works: no real solutions."] };
        } },
    { id: "AlgI.9.g08", std: "Alg I.9", lvl: 3, name: "Find the mistake: zeros from the factors",
        make(r) {
            const p = r.signed(1, 9), q = r.signed(1, 9); if (p === q || p === -q) return null;
            const who = r.pick(NAMES), f = (v) => "(" + lin(I(1), I(v)) + ")";   // (x + p)(x + q): zeros −p, −q
            const ans = "The signs: the solutions are " + xs(-p, -q) + ".";
            return { q: who + " solved " + poly(1, p + q, p * q) + " = 0 as " + f(p) + f(q) + " = 0, so " + xs(p, q) + ". What went wrong?", a: ans,
                ch: choices(r, ans, ["Nothing: the answers are right." /* didn't check */, "The factoring: it should be " + f(-p) + f(-q) + " = 0." /* blamed the right factors */, "It can't be factored: use the quadratic formula."]),
                st: ["Check the factoring: multiply " + f(p) + f(q) + " out. Does it match?", "Each factor equals 0: " + lin(I(1), I(p)) + " = 0 gives x = " + S(-p) + "."] };
        } },

    /* ===== Alg I.10: systems, choosing a method ===== */
    { id: "AlgI.10.g01", std: "Alg I.10", lvl: 1, name: "Which method is most efficient for this system?",
        make(r) {
            const kind = r.int(0, 2), x = r.signed(0, 6), y = r.signed(0, 6);
            let A, B;
            if (kind === 0) { const m = r.signed(1, 5), b = y - m * x, a = r.signed(1, 5), c = r.int(2, 5); if (a + c * m === 0) return null; A = "y = " + lin(I(m), I(b)); B = two(a, c, a * x + c * y); }
            else if (kind === 1) { const a1 = r.int(1, 6), a2 = r.int(1, 6), b = r.int(2, 6); if (a1 === a2) return null; A = two(a1, b, a1 * x + b * y); B = two(a2, -b, a2 * x - b * y); }
            else { const a = r.int(2, 6), b1 = r.int(1, 6), b2 = r.signed(1, 6); if (b1 === b2 || b1 === -b2) return null; A = two(a, b1, a * x + b1 * y); B = two(a, b2, a * x + b2 * y); }
            const C = ["Substitute: one equation already gives y", "Add the equations: the y terms cancel", "Subtract the equations: the x terms cancel", "Graph it: a graph always gives the exact answer"];
            const ans = C[kind];
            return { q: "Which is the most efficient way to start solving the system " + A + " and " + B + "?", a: ans,
                ch: choices(r, ans, C.filter((c) => c !== ans)),
                st: ["Look for an equation that already says y = …: substitute it.", "Look for matching or opposite coefficients: opposites cancel when you add, matching ones cancel when you subtract."] };
        } },
    { id: "AlgI.10.g02", std: "Alg I.10", lvl: 2, name: "Solve by linear combinations (multiply first)",
        make(r) {
            const x = r.signed(0, 7), y = r.signed(0, 7), a = r.int(1, 5), b = r.signed(1, 4), k = r.signed(2, 4), d = r.signed(1, 6);
            if (x === y) return null;
            // second equation: d·x + (k·b)·y — multiply the first by k and subtract
            const a2 = d, b2 = k * b; if (a * b2 - a2 * b === 0) return null;
            const ans = pt(x, y);
            return { q: "Solve the system: " + two(a, b, a * x + b * y) + " and " + two(a2, b2, a2 * x + b2 * y) + ". Give the solution as (x, y).", a: ans,
                ch: choices(r, ans, [pt(y, x) /* swapped */, pt(x, -y) /* sign slip finding y */, pt(-x, y)], [pt(x + 1, y), pt(-x, -y)]),
                st: ["Multiply the first equation by " + S(k) + " so the y terms match: " + two(k * a, k * b, k * (a * x + b * y)) + ".", "Subtract to cancel y, solve for x, then put x back in to find y."] };
        } },
    { id: "AlgI.10.g03", std: "Alg I.10", lvl: 2, name: "Which step cancels y?",
        make(r) {
            const a = r.int(1, 6), b = r.int(2, 5), c = r.signed(1, 6), x = r.signed(0, 6), y = r.signed(0, 6);
            if (a * -1 - c * b === 0 || c === a) return null;
            // first: a·x + b·y; second: c·x − y. Multiply the second by b and add.
            const E1 = two(a, b, a * x + b * y), E2 = two(c, -1, c * x - y);
            const ans = "Multiply the second equation by " + b + ", then add";
            return { q: "To cancel y in " + E1 + " and " + E2 + ", what should you do?", a: ans,
                ch: choices(r, ans, ["Multiply the second equation by " + S(-b) + ", then add" /* doubles y instead */, "Multiply the second equation by " + b + ", then subtract" /* doubles y instead */, "Multiply the first equation by " + b + ", then add" /* wrong equation */]),
                st: ["The y terms are " + coef(I(b), "y") + " and −y. What makes −y into the opposite of " + coef(I(b), "y") + "?", "Opposite terms cancel when you ADD the equations."] };
        } },
    { id: "AlgI.10.g04", std: "Alg I.10", lvl: 3, name: "Find the mistake: added when the terms match",
        make(r) {
            const b = r.int(1, 5), a1 = r.int(2, 7), a2 = r.int(1, 6), x = r.int(1, 8), y = r.signed(1, 6); if (a1 === a2) return null;
            const c1 = a1 * x + b * y, c2 = a2 * x + b * y, who = r.pick(NAMES), wrongX = F(c1 + c2, a1 + a2);
            const d = a1 - a2, rhs = c1 - c2;
            const ans = "The y terms match, so subtract: " + coef(I(d)) + " = " + S(rhs) + ".";
            return { q: who + " added " + two(a1, b, c1) + " and " + two(a2, b, c2) + " to get " + coef(I(a1 + a2)) + " = " + S(c1 + c2) + ". What went wrong?", a: ans,
                ch: choices(r, ans, ["Nothing: x = " + frac(wrongX) + " is right." /* didn't check */, "The y terms match, so subtract: " + coef(I(d)) + " = " + S(c1 + c2) + "." /* subtracted the x terms only */, "Multiply the first equation by " + (b === 1 ? 2 : b) + " first, then add." /* doubles y, does not cancel it */]),
                st: ["Adding " + coef(I(b), "y") + " + " + coef(I(b), "y") + " does not cancel y: it doubles it.", "Matching terms cancel when you subtract one equation from the other."] };
        } },
    { id: "AlgI.10.g05", std: "Alg I.10", lvl: 2, name: "Solve with a table: where do the y-values match?",
        make(r) {
            const x0 = r.int(1, 5), y0 = r.signed(0, 12), m1 = r.signed(1, 4), m2 = r.signed(1, 4); if (m1 === m2) return null;
            const b1 = y0 - m1 * x0, b2 = y0 - m2 * x0, who = r.pick(NAMES), ans = pt(x0, y0);
            const near = x0 < 5 ? x0 + 1 : x0 - 1;
            return { q: who + " made a table for y = " + lin(I(m1), I(b1)) + " and y = " + lin(I(m2), I(b2)) + " for x = 0, 1, 2, 3, 4, 5. Which point solves the system?", a: ans,
                ch: choices(r, ans, [pt(near, m1 * near + b1) /* on the first line only */, pt(0, b1) /* a starting value */, pt(y0, x0) /* swapped */], [pt(near, m2 * near + b2), pt(0, b2)]),
                st: ["Work out both y-values for each x in the table.", "The solution is the row where the two y-values are the same."] };
        } },
    { id: "AlgI.10.g06", std: "Alg I.10", lvl: 3, name: "Algebra or graph: which answer is exact?",
        make(r) {
            // build the system from whole coefficients; keep it when x and y both come out as fractions (not halves)
            let a1, b1, a2, b2, c1, c2, X, Y, k = 0;
            for (; k < 40; k++) {
                a1 = r.int(1, 3); b1 = r.int(1, 3); a2 = r.int(1, 3); b2 = -r.int(1, 3); c1 = r.int(1, 12); c2 = r.signed(1, 12);
                const det = a1 * b2 - a2 * b1; if (det === 0) continue;
                X = F(c1 * b2 - c2 * b1, det); Y = F(a1 * c2 - a2 * c1, det);
                if (X.d > 2 && Y.d > 2 && Math.abs(X.n / X.d) < 8 && Math.abs(Y.n / Y.d) < 8) break;
            }
            if (k === 40) return null;
            const gx = Math.round(X.n / X.d * 2) / 2, gy = Math.round(Y.n / Y.d * 2) / 2, who = r.pick(NAMES), d = 1;
            const gs = (v) => (v < 0 ? "−" : "") + Math.abs(v);
            const ans = "The algebra answer is exact; a graph can only estimate it.";
            return { q: "Solving " + two(a1, b1, c1) + " and " + two(a2, b2, c2) + " by algebra gives (" + frac(X) + ", " + frac(Y) + "). " + who + "'s graph seems to cross near (" + gs(gx) + ", " + gs(gy) + "). Which is true?", a: ans,
                ch: choices(r, ans, ["The graph is exact, so the algebra must be wrong." /* trusts the picture */, "Both points are exact solutions." /* a system of lines has one crossing */, "Neither: lines with these equations never cross."]),
                st: ["Check (" + frac(X) + ", " + frac(Y) + ") in both equations: it works exactly.", "A graph is read by eye, so a crossing between grid lines can only be estimated."] };
        } },

    /* ===== Alg I.12: creating equations in two variables ===== */
    { id: "AlgI.12.g01", std: "Alg I.12", lvl: 1, name: "Write a linear cost equation",
        make(r) {
            const [thing, unit, v] = r.pick([["A gym", "month", "m"], ["A phone plan", "month", "m"], ["A bike rental", "hour", "h"], ["A bowling alley", "game", "g"], ["A music class", "lesson", "n"]]);
            const j = r.pick([10, 15, 20, 25, 30, 40, 50]), k = r.pick([3, 4, 5, 6, 8, 12, 15]); if (j === k) return null;
            const ans = "C = " + k + v + " + " + j;
            return { q: thing + " charges §" + j + " up front plus §" + k + " per " + unit + ". Which equation gives the total cost C for " + v + " " + unit + "s?", a: ans,
                ch: choices(r, ans, ["C = " + j + v + " + " + k /* swapped the fee and the rate */, "C = " + (j + k) + v /* added them first */, "C = " + k + v + " − " + j /* subtracted the fee */]),
                st: ["The §" + j + " is paid once. The §" + k + " is paid each " + unit + ": " + k + v + ".", "Total = the per-" + unit + " part + the one-time part."] };
        } },
    { id: "AlgI.12.g02", std: "Alg I.12", lvl: 2, name: "Write an exponential growth or decay equation",
        make(r) {
            const grow = r.next() < 0.5, P = r.pick([200, 300, 400, 500, 600, 800, 1000]), pc = r.pick([2, 3, 4, 5, 6, 8, 10, 12, 15]);
            const f = (100 + (grow ? pc : -pc)) / 100, fw = (100 + (grow ? -pc : pc)) / 100, dec = pc / 100;
            const E = (b) => "y = " + P + "(" + b + ")ᵗ";
            const what = grow ? r.pick(["A town has " + P + " people. Its population grows " + pc + "% each year.", "A savings account holds §" + P + ". It earns " + pc + "% interest each year."]) : r.pick(["A car is worth §" + P + ". Its value drops " + pc + "% each year.", "A lake has " + P + " fish. The number drops " + pc + "% each year."]);
            const ans = E(f);
            return { q: what + " Which equation gives the amount y after t years?", a: ans,
                ch: choices(r, ans, [E(fw) /* growth and decay mixed up */, E(dec) /* used only the percent */, "y = " + P + " + " + (pc * P / 100) + "t" /* the same amount each year: linear */]),
                st: ["Each year the amount is multiplied by the same number: 1 " + (grow ? "+" : "−") + " " + dec + ".", "Start with " + P + " and multiply by that factor t times: " + P + "(factor)ᵗ."] };
        } },
    { id: "AlgI.12.g03", std: "Alg I.12", lvl: 2, name: "Write a quadratic area equation",
        make(r) {
            const k = r.int(2, 12), thing = r.pick(["garden", "poster", "patio", "rug", "window"]), longer = r.next() < 0.5;
            const ans = longer ? "A = w(w + " + k + ")" : "A = w(2w + " + k + ")";
            const L = longer ? "w + " + k : "2w + " + k;
            return { q: "A rectangular " + thing + " has width w. Its length is " + (longer ? k + " more than its width" : k + " more than twice its width") + ". Which equation gives its area A?", a: ans,
                ch: choices(r, ans, ["A = 2w + 2(" + L + ")" /* that's the perimeter */, "A = w + " + L /* added instead of multiplied */, longer ? "A = w² + " + k : "A = 2w² + " + k /* multiplied only the w part */]),
                st: ["Area of a rectangle = width × length.", "The length is " + L + ", so multiply w by the whole length."] };
        } },
    { id: "AlgI.12.g04", std: "Alg I.12", lvl: 2, name: "Write a piecewise-style cost: first hour, then each extra hour",
        make(r) {
            const a = r.pick([5, 6, 8, 10, 12, 15]), b = r.pick([2, 3, 4, 5, 7]); if (a === b) return null;
            const [what, u] = r.pick([["A parking garage", "hour"], ["A boat rental", "hour"], ["A tutoring center", "hour"], ["A shipping company", "pound"]]);
            const L = u === "pound" ? "p" : "h", ans = "C = " + a + " + " + b + "(" + L + " − 1)";   // p for pounds, h for hours
            return { q: what + " charges §" + a + " for the first " + u + " and §" + b + " for each extra " + u + ". Which equation gives the cost C for " + L + " " + u + "s (" + L + " ≥ 1)?", a: ans,
                ch: choices(r, ans, ["C = " + a + " + " + b + L /* charged the first one twice */, "C = " + (a + b) + L /* added the prices */, "C = " + a + L + " + " + b /* swapped */]),
                st: ["The first " + u + " costs " + a + ". Only the " + u + "s after the first cost " + b + " each.", "After the first, there are " + L + " − 1 extra " + u + "s."] };
        } },
    { id: "AlgI.12.g05", std: "Alg I.12", lvl: 2, name: "Use the equation to predict",
        make(r) {
            const k = r.pick([4, 5, 6, 8, 9, 12, 15]), j = r.pick([10, 15, 20, 25, 30, 40]), h = r.int(3, 15), C = k * h + j;
            const H = (n) => (n === 1 ? "1 hour" : n + " hours"), ans = H(h), thing = r.pick(["kayak", "canoe", "pavilion", "scooter"]);
            const ign = C / k, add = (C + j) / k;
            return { q: "The cost to rent a " + thing + " is C = " + k + "h + " + j + " dollars for h hours. For how many hours can you rent it with §" + C + "?", a: ans,
                ch: choices(r, ans, [Number.isInteger(ign) ? H(ign) : (Math.round(ign * 10) / 10) + " hours" /* ignored the fee */, Number.isInteger(add) ? H(add) : (Math.round(add * 10) / 10) + " hours" /* added the fee */, H(h + 1)], [H(h - 1)]),
                st: ["Put " + C + " in for C: " + C + " = " + k + "h + " + j + ".", "Subtract " + j + ", then divide by " + k + "."] };
        } },
    { id: "AlgI.12.g06", std: "Alg I.12", lvl: 3, name: "Which equation fits all the data: linear or exponential?",
        make(r) {
            const a = r.pick([2, 3, 4, 5, 10, 20]), b = r.pick([2, 3, 4]), y1 = a * b, y2 = a * b * b, d = y1 - a;
            const [what, v] = r.pick([["bacteria count B after h hours", "h"], ["number of views V after d days", "d"], ["amount A after t weeks", "t"]]);
            const L = what.split(" ").find((w) => /^[A-Z]$/.test(w)), sup = { h: "ʰ", d: "ᵈ", t: "ᵗ" }[v];
            const ans = L + " = " + a + "(" + b + ")" + sup;
            return { q: "A table shows the " + what + ": (0, " + a + "), (1, " + y1 + "), (2, " + y2 + "). Which equation fits all three points?", a: ans,
                ch: choices(r, ans, [L + " = " + d + v + " + " + a /* fits the first two points only */, L + " = " + b + "(" + a + ")" + sup /* start and factor swapped */, L + " = " + a + v + " + " + b]),
                st: ["Test each equation at all three points, not just the first two.", "From 0 to 1 to 2, does it add the same amount or multiply by the same number?"] };
        } },

    /* ===== Alg I.15: functions, notation, domain and range ===== */
    { id: "AlgI.15.g01", std: "Alg I.15", lvl: 1, name: "Evaluate a function",
        make(r) {
            const kind = r.int(0, 2), c = r.signed(1, 6);
            if (kind === 0) {   // quadratic
                const k = r.signed(1, 9), v = c * c + k, ans = S(v);
                return { q: "If f(x) = x² " + (k < 0 ? "− " + -k : "+ " + k) + ", find f(" + S(c) + ").", a: ans,
                    ch: choices(r, ans, [c < 0 ? S(-(c * c) + k) /* −c² instead of (−c)² */ : S(2 * c + k) /* doubled instead of squared */, S(c + k), S(c * c - k)], [S(v + 1)]),
                    st: ["Put " + S(c) + " in for x: (" + S(c) + ")² " + (k < 0 ? "− " + -k : "+ " + k) + ".", "Square first, then " + (k < 0 ? "subtract" : "add") + "."] };
            }
            if (kind === 1) {   // absolute value
                const p = r.signed(1, 9), q = r.signed(1, 9); if (c - p >= 0) return null;
                const v = Math.abs(c - p) + q, ans = S(v);
                return { q: "If g(x) = |" + lin(I(1), I(-p)) + "| " + (q < 0 ? "− " + -q : "+ " + q) + ", find g(" + S(c) + ").", a: ans,
                    ch: choices(r, ans, [S(c - p + q) /* forgot the absolute value */, S(Math.abs(c + p) + q) /* sign inside */, S(Math.abs(c - p) - q)], [S(v + 2)]),
                    st: ["Put " + S(c) + " in for x and work out the inside first: " + S(c) + " − " + (p < 0 ? "(" + S(p) + ")" : p) + ".", "Take the absolute value, then " + (q < 0 ? "subtract " + -q : "add " + q) + "."] };
            }
            const a = r.signed(2, 9), b = r.signed(1, 15), v = a * c + b, ans = S(v);
            return { q: "If h(x) = " + lin(I(a), I(b)) + ", find h(" + S(c) + ").", a: ans,
                ch: choices(r, ans, [S(a + c + b) /* added instead of multiplied */, S(a * c - b), S(-a * c + b)], [S(v + 1)]),
                st: ["h(" + S(c) + ") means: put " + S(c) + " in for x.", "Multiply " + S(a) + " × " + (c < 0 ? "(" + S(c) + ")" : S(c)) + ", then " + (b < 0 ? "subtract " + -b : "add " + b) + "."] };
        } },
    { id: "AlgI.15.g02", std: "Alg I.15", lvl: 1, name: "Find the range from ordered pairs",
        make(r) {
            const xsx = r.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4).sort((a, b) => a - b), outs = [];
            const pool = r.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12]); outs.push(pool[0], pool[1], pool[2]); outs.push(r.pick(outs));
            const ys = r.shuffle(outs); const rng = [...new Set(ys)].sort((a, b) => a - b);
            if (rng.join() === xsx.join() || rng.length !== 3) return null;
            const list = (L) => L.join(", "), ans = list(rng);
            const all = [...new Set(xsx.concat(ys))].sort((a, b) => a - b), noLow = rng.slice(1);
            return { q: "The function f is {" + xsx.map((x, i) => pt(x, ys[i])).join(", ") + "}. What is its range?", a: ans,
                ch: choices(r, ans, [list(xsx) /* that's the domain */, all.length <= 8 ? list(all) : null /* every number */, list(noLow) /* left one out */], [list(ys)]),
                st: ["The range is the set of outputs: the second number in each pair.", "List each output once, from least to greatest."] };
        } },
    { id: "AlgI.15.g03", std: "Alg I.15", lvl: 2, name: "What does the function statement mean?",
        make(r) {
            const [f, thing, things, how] = r.pick([["C", "movie ticket", "movie tickets", "cost"], ["P", "pizza", "pizzas", "cost"], ["T", "shirt", "shirts", "cost"], ["B", "book", "books", "cost"]]);
            const n = r.int(2, 9), v = n * r.int(4, 15) + r.pick([0, 0, 3, 5]); if (n === v) return null;
            const ans = n + " " + things + " " + how + " §" + v + " in all.";
            return { q: f + "(n) gives the total " + how + ", in dollars, of n " + things + ". What does " + f + "(" + n + ") = " + v + " mean?", a: ans,
                ch: choices(r, ans, [v + " " + things + " " + how + " §" + n + " in all." /* input and output swapped */, "Each " + thing + " " + how + "s §" + v + "." /* read as one item */, n + " " + things + " " + how + " §" + v + " each." /* total read as each */]),
                st: ["In " + f + "(n), the number inside is the input: how many " + things + ".", "The number after the = sign is the output: the total " + how + "."] };
        } },
    { id: "AlgI.15.g04", std: "Alg I.15", lvl: 2, name: "For what input is f(x) equal to a number?",
        make(r) {
            const a = r.signed(2, 8), b = r.signed(1, 15), x = r.signed(1, 10), k = a * x + b;
            const ans = "x = " + S(x), back = a * k + b;
            const w2 = F(k + b, a);
            return { q: "If f(x) = " + lin(I(a), I(b)) + ", for what value of x is f(x) = " + S(k) + "?", a: ans,
                ch: choices(r, ans, [Math.abs(back) <= 1000 ? "x = " + S(back) /* worked out f(" + k + ") instead */ : null, "x = " + frac(w2) /* added " + b + " instead of subtracting */, "x = " + S(-x)], ["x = " + S(x + 1)]),
                st: ["f(x) = " + S(k) + " means " + lin(I(a), I(b)) + " = " + S(k) + ".", "Solve for x: undo the " + (b < 0 ? "subtraction" : "addition") + ", then divide by " + S(a) + "."] };
        } },
    { id: "AlgI.15.g05", std: "Alg I.15", lvl: 3, name: "A sensible domain in context",
        make(r) {
            if (r.next() < 0.5) {
                const T = r.int(2, 6), v = 16 * T, ans = "0 ≤ t ≤ " + T;
                return { q: "h(t) = −16t² + " + v + "t gives the height in feet of a ball t seconds after it is thrown up from the ground, until it lands. What is a sensible domain?", a: ans,
                    ch: choices(r, ans, ["All real numbers" /* forgot the context */, "0 ≤ t ≤ " + v /* used the " + v + " */, "t ≥ 0" /* forgot that it lands */]),
                    st: ["Time starts at 0, and the ball lands when h(t) = 0 again.", "Solve −16t² + " + v + "t = 0: factor out −16t."] };
            }
            const G = r.pick([10, 12, 14, 15, 16, 18, 20]), mpg = r.pick([20, 25, 30, 40]), M = G * mpg;
            const ans = "0 ≤ m ≤ " + M;
            return { q: "g(m) = " + G + " − {1/" + mpg + "}m gives the gallons of gas left in a full tank after driving m miles, until it is empty. What is a sensible domain?", a: ans,
                ch: choices(r, ans, ["0 ≤ m ≤ " + G /* the tank size, not miles */, "m ≥ 0" /* forgot that it runs out */, "All real numbers"]),
                st: ["Miles start at 0. The tank is empty when g(m) = 0.", "Solve " + G + " − {1/" + mpg + "}m = 0 for m."] };
        } },

    /* ===== Alg I.16: relations and functions ===== */
    { id: "AlgI.16.g01", std: "Alg I.16", lvl: 1, name: "Which relation is a function? Two lists of pairs",
        make(r) {
            const fn = () => { const xs0 = r.shuffle([1, 2, 3, 4, 5, 6]).slice(0, 3).sort((a, b) => a - b); return xs0.map((x) => [x, r.int(0, 9)]); };
            const notFn = () => { const [x1, x2] = r.shuffle([1, 2, 3, 4, 5, 6]).slice(0, 2), [y1, y2, y3] = r.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3); return [[x1, y1], [x1, y2], [x2, y3]].sort((a, b) => a[0] - b[0]); };
            const kind = r.int(0, 3), A = kind === 0 || kind === 2 ? fn() : notFn(), B = kind === 1 || kind === 2 ? fn() : notFn();
            const show = (L) => L.map(([x, y]) => pt(x, y)).join(", ");
            const C = ["Only A", "Only B", "Both A and B", "Neither one"], ans = C[kind];
            return { q: "Relation A: " + show(A) + ". Relation B: " + show(B) + ". Which relation is a function?", a: ans,
                ch: choices(r, ans, C.filter((c) => c !== ans)),
                st: ["In a function, each input (x) has exactly one output (y).", "Look for an x that shows up twice with different y-values."] };
        } },
    { id: "AlgI.16.g02", std: "Alg I.16", lvl: 2, name: "Which equation does NOT define y as a function of x?",
        make(r) {
            const c = r.signed(1, 6), k = r.int(1, 5), kind = r.int(0, 2);
            const ans = kind === 0 ? "x = y² " + (c < 0 ? "− " + -c : "+ " + c) : kind === 1 ? "x = |y| " + (c < 0 ? "− " + -c : "+ " + c) : "x = " + S(c);
            const m = r.signed(1, 5), b = r.signed(1, 9);
            return { q: "Which equation does NOT define y as a function of x?", a: ans,
                ch: choices(r, ans, ["y = x² " + (c < 0 ? "− " + -c : "+ " + c) /* the parabola opens up: still a function */, "y = |x| " + (k ? "+ " + k : ""), "y = " + lin(I(m), I(b)), "y = " + S(c) /* a horizontal line is a function */].map((s) => s.trim())),
                st: ["y is a function of x if each x gives exactly one y.", "Try an x-value: can you find two different y-values that work?"] };
        } },
    { id: "AlgI.16.g03", std: "Alg I.16", lvl: 2, name: "Which point is on the graph of y = f(x)?",
        make(r) {
            const kind = r.int(0, 1), c = r.signed(1, 5);
            let f, v, fn;
            if (kind === 0) { const a = r.signed(2, 6), b = r.signed(1, 9); f = lin(I(a), I(b)); fn = (x) => a * x + b; }
            else { const k = r.signed(1, 9); f = "x² " + (k < 0 ? "− " + -k : "+ " + k); fn = (x) => x * x + k; }
            v = fn(c); if (v === c) return null;
            const ans = pt(c, v), off = (P) => fn(P[0]) !== P[1];   // a wrong point must really be off the graph (x² is the same at c and −c)
            const W = [[v, c] /* input and output swapped */, [c, v + 1], [-c, -v] /* both signs flipped */, [c, -v], [0, c]].filter(off).map(([x, y]) => pt(x, y));
            return { q: "f(x) = " + f + ". Which point is on the graph of y = f(x)?", a: ans,
                ch: choices(r, ans, W.slice(0, 3), W.slice(3)),
                st: ["A point (x, y) is on the graph when y = f(x).", "Put each choice's x into f and see if you get its y."] };
        } },
    { id: "AlgI.16.g04", std: "Alg I.16", lvl: 3, name: "Is the claim about the function right?",
        make(r) {
            const who = r.pick(NAMES), same = r.next() < 0.5;
            if (same) {   // every output the same: still a function
                const y = r.int(1, 9), xs0 = r.shuffle([1, 2, 3, 4, 5, 6, 7]).slice(0, 3).sort((a, b) => a - b);
                const ans = who + " is wrong: each input has exactly one output, so it is a function.";
                return { q: who + " says {" + xs0.map((x) => pt(x, y)).join(", ") + "} is not a function because every output is " + y + ". Is " + who + " right?", a: ans,
                    ch: choices(r, ans, [who + " is right: a function cannot repeat an output." /* thinks outputs must differ */, "It is a function only because the inputs go up.", "It is not a function: it makes a horizontal line." /* a horizontal line IS a function */]),
                    st: ["A function needs each INPUT to have exactly one output.", "Outputs are allowed to repeat."] };
            }
            const x = r.int(1, 9), ys0 = r.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3).sort((a, b) => a - b);
            const ans = who + " is right: the input " + x + " has more than one output.";
            return { q: who + " says {" + ys0.map((y) => pt(x, y)).join(", ") + "} is not a function. Is " + who + " right?", a: ans,
                ch: choices(r, ans, [who + " is wrong: no output repeats, so it is a function." /* checked outputs, not inputs */, "It is a function: a vertical line of points is allowed.", "It is a function because it has three points."]),
                st: ["A function needs each INPUT to have exactly one output.", "Look at the inputs (x-values). Does any input repeat with a different output?"] };
        } },
    { id: "AlgI.16.g05", std: "Alg I.16", lvl: 2, name: "Relation from a rule: function or not?",
        make(r) {
            // the relation pairs each person with their pets (not a function when someone has two) vs each pet with its owner
            const p1 = r.pick(["Ava", "Ben", "Mia", "Lee"]), p2 = r.pick(["Zoe", "Kai", "Ana", "Eli"]);
            const pets = r.shuffle(["a cat", "a dog", "a fish", "a bird", "a rabbit", "a hamster"]).slice(0, 3);
            const byPerson = r.next() < 0.5;
            const pairs = [[p1, pets[0]], [p1, pets[1]], [p2, pets[2]]];
            const ans = byPerson ? "Not a function: " + p1 + " has two outputs" : "A function: each pet has one owner";
            const q = byPerson ? "A relation pairs each owner (input) with a pet they own (output): " + pairs.map(([o, p]) => o + " → " + p).join(", ") + ". Is it a function?"
                : "A relation pairs each pet (input) with its owner (output): " + pairs.map(([o, p]) => p + " → " + o).join(", ") + ". Is it a function?";
            return { q, a: ans,
                ch: choices(r, ans, byPerson ? ["A function: each pet has one owner" /* read the arrows backwards */, "A function: every input has an output", "A function: no pet shows up twice"]
                    : ["Not a function: " + p1 + " has two outputs" /* repeated outputs are fine */, "Not a function: an output repeats", "Not a function: it has only two owners"]),
                st: ["The input is the thing on the left of each arrow.", "It is a function if no input has two different outputs. Repeated outputs are fine."] };
        } },

    /* ===== Alg I.17: combining functions ===== */
    { id: "AlgI.17.g01", std: "Alg I.17", lvl: 1, name: "Evaluate a sum of two functions",
        make(r) {
            const a = r.signed(2, 6), b = r.signed(1, 9), k = r.signed(1, 9), c = r.signed(1, 5);
            const fv = a * c + b, gv = c * c + k, op = r.next() < 0.7 ? "+" : "−", val = op === "+" ? fv + gv : fv - gv;
            const A2 = S(val);
            return { q: "f(x) = " + lin(I(a), I(b)) + " and g(x) = x² " + (k < 0 ? "− " + -k : "+ " + k) + ". Find f(" + S(c) + ") " + op + " g(" + S(c) + ").", a: A2,
                ch: choices(r, A2, [S(fv * gv) /* multiplied */, S(op === "+" ? fv - gv : fv + gv) /* wrong operation */, c < 0 ? S(op === "+" ? fv + (-(c * c) + k) : fv - (-(c * c) + k)) /* −c² slip */ : S(op === "+" ? fv + 2 * c + k : fv - (2 * c + k)) /* doubled, not squared */], [S(val + 1)]),
                st: ["Put " + S(c) + " in for x in each function: work out f(" + S(c) + ") and g(" + S(c) + ") on their own.", "Then " + (op === "+" ? "add" : "subtract") + " the two outputs."] };
        } },
    { id: "AlgI.17.g02", std: "Alg I.17", lvl: 2, name: "Write f(x) − g(x)",
        make(r) {
            const a = r.signed(1, 6), b = r.signed(1, 9), p = r.signed(1, 6), q = r.signed(1, 9);
            // f = a x + b, g = x² + p x + q
            const ans = poly(-1, a - p, b - q);
            return { q: "f(x) = " + lin(I(a), I(b)) + " and g(x) = " + poly(1, p, q) + ". Which is f(x) − g(x)?", a: ans,
                ch: choices(r, ans, [poly(-1, a + p, b + q) /* subtracted only x² */, poly(1, p - a, q - b) /* g(x) − f(x) */, poly(1, a + p, b + q) /* added */], [poly(-1, a - p, b + q)]),
                st: ["Put g(x) in parentheses: (" + lin(I(a), I(b)) + ") − (" + poly(1, p, q) + ").", "The minus sign changes the sign of EVERY term of g, then combine like terms."] };
        } },
    { id: "AlgI.17.g03", std: "Alg I.17", lvl: 2, name: "Water in a tank: combine the rates",
        make(r) {
            const s = r.pick([20, 30, 40, 50, 60, 80, 100]), i = r.int(4, 12), o = r.int(1, i - 1), t = r.int(3, 20);
            const amt = s + (i - o) * t, G = (n) => n + " gallons", ans = G(amt);
            return { q: "A tank starts with " + s + " gallons. In(t) = " + i + "t gallons flow in and Out(t) = " + (o === 1 ? "" : o) + "t gallons leak out in t minutes. How much water is in the tank after " + t + " minutes?", a: ans,
                ch: choices(r, ans, [G(s + (i + o) * t) /* added the leak */, G((i - o) * t) /* forgot the start */, G(s + i * t) /* forgot the leak */]),
                st: ["Water W(t) = start + In(t) − Out(t) = " + s + " + " + i + "t − " + (o === 1 ? "" : o) + "t.", "Put t = " + t + " in and work it out."] };
        } },
    { id: "AlgI.17.g04", std: "Alg I.17", lvl: 2, name: "Evaluate a composition f(g(x))",
        make(r) {
            const a = r.signed(2, 5), b = r.signed(1, 6), k = r.signed(1, 9), c = r.signed(1, 4);
            // f(x) = x² + k, g(x) = a x + b
            const g = a * c + b, ans = S(g * g + k), fc = c * c + k;
            if (Math.abs(g) > 15) return null;
            return { q: "f(x) = x² " + (k < 0 ? "− " + -k : "+ " + k) + " and g(x) = " + lin(I(a), I(b)) + ". Find f(g(" + S(c) + ")).", a: ans,
                ch: choices(r, ans, [S(a * fc + b) /* g(f(c)): the wrong order */, S(fc * g) /* multiplied f(c) and g(c) */, S(fc + g) /* added them */], [S(g * g - k)]),
                st: ["Work from the inside out: first g(" + S(c) + ").", "Then put that number into f."] };
        } },
    { id: "AlgI.17.g05", std: "Alg I.17", lvl: 3, name: "What does the composition mean?",
        make(r) {
            const h = r.int(1, 8), clock = (n) => n + " p.m.";
            const [T, Tdesc, S2, Sdesc, out, wrongs] = r.pick([
                ["T", "the temperature (°F) t hours after noon", "S", "ice cream sales (in dollars) when the temperature is T °F", "the ice cream sales at " + clock(h), ["the temperature at " + clock(h), "the ice cream sales when it is " + h + " °F", h + " times the sales at noon"]],
                ["D", "the distance (miles) a car has driven after t hours", "G", "the gallons of gas used to drive D miles", "the gas used in the first " + h + (h === 1 ? " hour" : " hours"), ["the distance driven in " + h + (h === 1 ? " hour" : " hours"), "the gas used to drive " + h + (h === 1 ? " mile" : " miles"), h + " times the gas used each hour"]],
                ["N", "the number of people at a fair t hours after it opens", "R", "the ticket money (in dollars) from N people", "the ticket money " + h + (h === 1 ? " hour" : " hours") + " after it opens", ["the number of people " + h + (h === 1 ? " hour" : " hours") + " after it opens", "the ticket money from " + h + (h === 1 ? " person" : " people"), h + " times the money from one hour"]],
                ["W", "the weight (kg) of a puppy t weeks after birth", "F", "the food (grams a day) a puppy weighing W kg needs", "the food a day the puppy needs at " + h + (h === 1 ? " week" : " weeks") + " old", ["the puppy's weight at " + h + (h === 1 ? " week" : " weeks") + " old", "the food a day for a " + h + " kg puppy", h + " times the food it needs at birth"]],
            ]);
            const ans = out.charAt(0).toUpperCase() + out.slice(1), cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
            return { q: T + "(t) is " + Tdesc + ". " + S2 + "(" + T + ") is " + Sdesc + ". What does " + S2 + "(" + T + "(" + h + ")) represent?", a: ans,
                ch: choices(r, ans, wrongs.map(cap)),
                st: ["Work from the inside: " + T + "(" + h + ") uses t = " + h + ".", "Then " + S2 + " takes that output as its input. What does " + S2 + " give?"] };
        } },
    { id: "AlgI.17.g06", std: "Alg I.17", lvl: 3, name: "Coupon first, then tax: which composition?",
        make(r) {
            const c = r.pick([5, 10, 15, 20]), pc = r.pick([5, 6, 7, 8, 9]), rate = (100 + pc) / 100, item = r.pick(["jacket", "pair of shoes", "game", "backpack"]);
            const ans = "T(D(x)) = " + rate + "(x − " + c + ")";
            return { q: "A " + item + " costs x dollars. D(x) = x − " + c + " takes off a §" + c + " coupon and T(x) = " + rate + "x adds " + pc + "% tax. Which gives the price with the coupon taken off first, then tax?", a: ans,
                ch: choices(r, ans, ["D(T(x)) = " + rate + "x − " + c /* tax first, then the coupon */, "T(x) + D(x) = " + (Math.round((rate + 1) * 100) / 100) + "x − " + c /* added the functions */, "T(x) · D(x) = " + rate + "x(x − " + c + ")" /* multiplied them */]),
                st: ["The step done FIRST goes on the inside.", "Coupon first: D(x) = x − " + c + ". Then tax that amount: T(x − " + c + ")."] };
        } },
];
