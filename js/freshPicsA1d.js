/* ==========================================
   Anchor Board — Fresh numbers with pictures, Algebra I: Alg I.21, I.23, I.28, I.30, I.36.
   Same shape and rules as js/freshPics.js. Tests: tools/fresh/pics.test.mjs with tools/fresh/solve-picsA1d.mjs.
========================================== */
import { choices } from "./freshCore.js?v=2";

const tok = (type, spec) => "[[" + type + " " + JSON.stringify(spec) + "]]";
const S = (n) => (n < 0 ? "−" + Math.abs(n) : String(n));
const pt = (x, y) => "(" + S(x) + ", " + S(y) + ")";
const NAMES = ["Ava", "Ben", "Mia", "Lee", "Zoe", "Kai"];
const G = (extra) => tok("graph", Object.assign({ x: [-6, 6], y: [-6, 6], size: 11 }, extra));
const TW = [[["7th grade", "8th grade"], ["Walk", "Bus"]], [["Band", "Choir"], ["Cats", "Dogs"]], [["Period 1", "Period 2"], ["Art", "PE"]]];

function linePts(m, b) {
    const P = [];
    for (let x = -6; x <= 6; x++) { const y = m * x + b; if (y >= -6 && y <= 6) P.push([x, y]); }
    return P.length >= 2 ? [P[0], P[P.length - 1]] : null;
}
function para(h, k, a = 1) {
    const C = [];
    for (let x = -6; x <= 6; x++) { const y = a * (x - h) ** 2 + k; if (y >= -6 && y <= 6) C.push([x, y]); }
    return C.length >= 5 ? C : null;
}
function table(ctx, a, b, c, d) {
    const [rw, cl] = ctx;
    return tok("table", { cols: ["", cl[0], cl[1], "Total"], rows: [[rw[0], a, b, a + b], [rw[1], c, d, c + d], ["Total", a + c, b + d, a + b + c + d]] });
}

export const TEMPLATES = [
    /* ===== Alg I.21: compare functions from a table or graph ===== */
    { id: "AlgI.21.p01", std: "Alg I.21", lvl: 1, pic: "table", name: "Read y from a table",
        make(r) {
            const m = r.int(2, 5), b = r.int(1, 4), x = r.int(1, 3), ans = String(m * x + b);
            return { q: "The table shows a function. What is y when x = " + x + "? " + tok("table", { cols: ["x", "y"], rows: [[0, b], [1, m + b], [2, 2 * m + b], [3, 3 * m + b]] }), a: ans,
                ch: choices(r, ans, [String(m + b), String(b), String(m * x)], [String(m * x + b + 1)]),
                st: ["Find the row where x is " + x + ".", "Read the y-value in that row."] };
        } },
    { id: "AlgI.21.p02", std: "Alg I.21", lvl: 1, pic: "table", name: "Rate of change from a table",
        make(r) {
            const m = r.int(2, 6), b = r.int(0, 4), ans = String(m);
            return { q: "What is the rate of change in the table? " + tok("table", { cols: ["x", "y"], rows: [[0, b], [1, m + b], [2, 2 * m + b]] }), a: ans,
                ch: choices(r, ans, [String(b), String(m + b), String(2 * m + b)], [String(m + 1)]),
                st: ["See how much y changes when x increases by 1.", "That constant change is the rate."] };
        } },
    { id: "AlgI.21.p03", std: "Alg I.21", lvl: 2, pic: "graph", name: "Which equation matches the line?",
        make(r) {
            const m = r.pick([1, -1, 2, -2]), b = r.int(-2, 2), L = linePts(m, b); if (!L) return null;
            const term = (c, v) => (c === 1 ? v : c === -1 ? "−" + v : S(c) + v);
            const eq = (mm, bb) => "y = " + term(mm, "x") + (bb === 0 ? "" : bb > 0 ? " + " + bb : " − " + -bb);
            const ans = eq(m, b);
            return { q: "Which equation matches the graphed line? " + G({ line: [L] }), a: ans,
                ch: choices(r, ans, [eq(b === 0 ? 1 : b, m), eq(m, 0), "y = " + S(b)]),
                st: ["Read the y-intercept where the line crosses the y-axis.", "Count rise over run for the slope."] };
        } },
    { id: "AlgI.21.p04", std: "Alg I.21", lvl: 2, pic: "table", name: "Do the table and equation match?",
        make(r) {
            const m = r.int(2, 4), b = r.int(1, 4), same = r.next() < 0.5, y2 = same ? 2 * m + b : 2 * m + b + 1;
            const ans = same ? "Yes. Every row matches the equation." : "No. At x = 2 the table has " + y2 + ".";
            return { q: "Does the table match y = " + m + "x + " + b + "? " + tok("table", { cols: ["x", "y"], rows: [[0, b], [1, m + b], [2, y2]] }), a: ans,
                ch: choices(r, ans, [same ? "No. At x = 2 the table has " + y2 + "." : "Yes. Every row matches the equation.", "The rows match only because both use x.", "Tables cannot show functions."]),
                st: ["Put each x from the table into the equation.", "One mismatch means they are not the same function."] };
        } },
    { id: "AlgI.21.p05", std: "Alg I.21", lvl: 3, pic: "graph", name: "Find the mistake reading a graph",
        make(r) {
            const who = r.pick(NAMES), m = r.pick([1, 2]), b = r.int(1, 3); if (m === b) return null;
            const L = linePts(m, b); if (!L) return null;
            const eq = (mm, bb) => "y = " + (mm === 1 ? "" : mm) + "x + " + bb;
            const ans = who + " swapped slope and intercept. The equation is " + eq(m, b) + ".";
            return { q: who + " says the graphed line is " + eq(b, m) + ". What is the mistake? " + G({ line: [L] }), a: ans,
                ch: choices(r, ans, [who + " is right.", "The equation is y = " + (m === 1 ? "" : m) + "x.", "The equation is y = " + b + "."]),
                st: ["The y-intercept is where the line crosses the y-axis.", "The slope is rise over run, not the intercept."] };
        } },
    { id: "AlgI.21.p06", std: "Alg I.21", lvl: 3, pic: "table", name: "Compare two functions from a table",
        make(r) {
            const a = r.int(2, 4), b = a + r.int(1, 2), ans = "Function B has the greater rate.";
            return { q: "Which function has the greater rate of change? " + tok("table", { cols: ["x", "A", "B"], rows: [[0, 1, 1], [1, 1 + a, 1 + b], [2, 1 + 2 * a, 1 + 2 * b]] }), a: ans,
                ch: choices(r, ans, ["Function A has the greater rate.", "They have the same rate.", "Function A, because it is listed first."]),
                st: ["Find how much each function changes when x increases by 1.", "Compare those two rates."] };
        } },

    /* ===== Alg I.23: transformations on a graph ===== */
    { id: "AlgI.23.p01", std: "Alg I.23", lvl: 1, pic: "graph", name: "Read a vertical shift",
        make(r) {
            const k = r.int(1, 3), C = para(0, k); if (!C) return null;
            const ans = "Up " + k;
            return { q: "The graph shows y = x² + " + k + ". How did y = x² move? " + G({ curve: [C], pts: [[0, k]] }), a: ans,
                ch: choices(r, ans, ["Down " + k, "Right " + k, "Left " + k]),
                st: ["The vertex of y = x² is (0, 0).", "The new vertex is (0, " + k + "), so the graph moved up."] };
        } },
    { id: "AlgI.23.p02", std: "Alg I.23", lvl: 1, pic: "graph", name: "Read a horizontal shift",
        make(r) {
            const h = r.int(1, 3), C = para(h, 0); if (!C) return null;
            const ans = "Right " + h;
            return { q: "The graph shows y = (x − " + h + ")². How did y = x² move? " + G({ curve: [C], pts: [[h, 0]] }), a: ans,
                ch: choices(r, ans, ["Left " + h, "Up " + h, "Down " + h]),
                st: ["The vertex moved from (0, 0) to (" + h + ", 0).", "That is a shift right " + h + "."] };
        } },
    { id: "AlgI.23.p03", std: "Alg I.23", lvl: 2, pic: "graph", name: "Which equation matches the shifted graph?",
        make(r) {
            const h = r.int(1, 2), k = r.int(1, 2), C = para(h, k); if (!C) return null;
            const ans = "y = (x − " + h + ")² + " + k;
            return { q: "Which equation matches the graphed parabola? " + G({ curve: [C], pts: [[h, k]] }), a: ans,
                ch: choices(r, ans, ["y = (x + " + h + ")² + " + k, "y = (x − " + h + ")² − " + k, "y = x² + " + k]),
                st: ["Read the vertex.", "h is the right shift; k is the up shift."] };
        } },
    { id: "AlgI.23.p04", std: "Alg I.23", lvl: 2, pic: "graph", name: "Read a reflection",
        make(r) {
            const C = para(0, 0, -1); if (!C) return null;
            const ans = "Reflected over the x-axis";
            return { q: "The graph shows y = −x². How is this related to y = x²? " + G({ curve: [C], pts: [[0, 0]] }), a: ans,
                ch: choices(r, ans, ["Shifted up 1", "Shifted right 1", "Stretched by 2"]),
                st: ["The vertex stays at (0, 0).", "The graph opens down, so it is a reflection over the x-axis."] };
        } },
    { id: "AlgI.23.p05", std: "Alg I.23", lvl: 3, pic: "graph", name: "Find the mistake naming a shift",
        make(r) {
            const who = r.pick(NAMES), h = r.int(1, 3), C = para(h, 0); if (!C) return null;
            const ans = who + " named the wrong direction. The graph moved right " + h + ".";
            return { q: who + " says the graph of y = (x − " + h + ")² moved left " + h + ". What is the mistake? " + G({ curve: [C], pts: [[h, 0]] }), a: ans,
                ch: choices(r, ans, [who + " is right.", "The graph moved up " + h + ".", "The graph did not move."]),
                st: ["Look at the vertex.", "A vertex at (" + h + ", 0) is a shift right, not left."] };
        } },
    { id: "AlgI.23.p06", std: "Alg I.23", lvl: 3, pic: "graph", name: "Name two shifts from the vertex",
        make(r) {
            const h = r.int(1, 2), k = r.int(1, 2), C = para(h, k); if (!C) return null;
            const ans = "Right " + h + " and up " + k;
            return { q: "How did y = x² move to make this graph? " + G({ curve: [C], pts: [[h, k]] }), a: ans,
                ch: choices(r, ans, ["Left " + h + " and up " + k, "Right " + h + " and down " + k, "Right " + k + " and up " + h]),
                st: ["Read the vertex (" + h + ", " + k + ").", "The x-move is the horizontal shift; the y-move is the vertical shift."] };
        } },

    /* ===== Alg I.28: key features from a graph ===== */
    { id: "AlgI.28.p01", std: "Alg I.28", lvl: 1, pic: "graph", name: "Read the y-intercept",
        make(r) {
            const m = r.pick([1, -1]), b = r.int(-3, 3); if (b === 0) return null;
            const L = linePts(m, b); if (!L) return null;
            const ans = String(b);
            return { q: "What is the y-intercept of the graphed line? " + G({ line: [L] }), a: S(b),
                ch: choices(r, S(b), [S(m), "0", S(b + (b > 0 ? 1 : -1))], [S(-b)]),
                st: ["Find where the line crosses the y-axis.", "Read that y-value."] };
            void ans;
        } },
    { id: "AlgI.28.p02", std: "Alg I.28", lvl: 1, pic: "graph", name: "Read the vertex",
        make(r) {
            const h = r.int(-2, 2), k = r.int(-2, 2), C = para(h, k); if (!C) return null;
            const ans = pt(h, k);
            return { q: "What is the vertex of the graphed parabola? " + G({ curve: [C], pts: [[h, k]] }), a: ans,
                ch: choices(r, ans, [pt(k, h), pt(-h, k), pt(h, -k)], [pt(0, k)]),
                st: ["The vertex is the turning point.", "Read its x-coordinate, then its y-coordinate."] };
        } },
    { id: "AlgI.28.p03", std: "Alg I.28", lvl: 2, pic: "graph", name: "Read a zero of a line",
        make(r) {
            const z = r.int(-3, 3); if (z === 0) return null;
            const L = linePts(1, -z); if (!L) return null;
            const ans = String(z);
            return { q: "What is the zero of the graphed line? " + G({ line: [L] }), a: S(z),
                ch: choices(r, S(z), [S(-z), "0", S(z + 1)], [S(z - 1)]),
                st: ["A zero is where the graph crosses the x-axis.", "Read that x-value."] };
            void ans;
        } },
    { id: "AlgI.28.p04", std: "Alg I.28", lvl: 2, pic: "graph", name: "Maximum or minimum from a graph",
        make(r) {
            const up = r.next() < 0.5, k = up ? r.int(-2, 1) : r.int(-1, 2), C = para(0, k, up ? 1 : -1); if (!C) return null;
            const ans = up ? "Minimum " + S(k) : "Maximum " + S(k);
            return { q: "Does the graphed parabola have a maximum or a minimum, and what is that value? " + G({ curve: [C], pts: [[0, k]] }), a: ans,
                ch: choices(r, ans, [up ? "Maximum " + S(k) : "Minimum " + S(k), "Minimum 0", "Maximum 0"]),
                st: ["Look at whether the graph opens up or down.", "The vertex y-value is the minimum or maximum."] };
        } },
    { id: "AlgI.28.p05", std: "Alg I.28", lvl: 3, pic: "graph", name: "Find the mistake reading a vertex",
        make(r) {
            const who = r.pick(NAMES), h = r.int(1, 2), k = r.int(1, 2); if (h === k) return null;
            const C = para(h, k); if (!C) return null;
            const ans = who + " swapped the coordinates. The vertex is " + pt(h, k) + ".";
            return { q: who + " says the vertex is " + pt(k, h) + ". What is the mistake? " + G({ curve: [C], pts: [[h, k]] }), a: ans,
                ch: choices(r, ans, [who + " is right.", "The vertex is " + pt(0, k) + ".", "The vertex is " + pt(h, 0) + "."]),
                st: ["Read x first, then y.", "The marked turning point is the vertex."] };
        } },
    { id: "AlgI.28.p06", std: "Alg I.28", lvl: 3, pic: "graph", name: "Interpret a maximum in context",
        make(r) {
            const h = r.int(1, 2), k = r.int(3, 5), C = para(h, k, -1); if (!C) return null;
            const ans = "The greatest height is " + k + ".";
            return { q: "The graph shows a ball's height. What does the vertex tell you? " + G({ curve: [C], pts: [[h, k]] }), a: ans,
                ch: choices(r, ans, ["The ball starts at height " + k + ".", "The ball lands at time " + k + ".", "The greatest height is " + h + "."]),
                st: ["The vertex of a downward parabola is the highest point.", "The y-coordinate is the greatest height."] };
        } },

    /* ===== Alg I.30: graph functions ===== */
    { id: "AlgI.30.p01", std: "Alg I.30", lvl: 1, pic: "graph", name: "Is the marked point on the line?",
        make(r) {
            const m = r.pick([1, -1]), b = r.int(-2, 2), L = linePts(m, b); if (!L) return null;
            const x = r.int(-3, 3), on = r.next() < 0.5, y = m * x + b + (on ? 0 : r.pick([-2, 2]));
            if (y < -6 || y > 6) return null;
            const ans = on ? "On the line: the point matches the graph." : "Not on the line: the point misses the graph.";
            return { q: "Is the marked point " + pt(x, y) + " on the graphed line? " + G({ line: [L], pts: [[x, y]] }), a: ans,
                ch: choices(r, ans, [on ? "Not on the line: the point misses the graph." : "On the line: the point matches the graph.", "On the line: every point is on every line.", "Not on the line: lines have no points."]),
                st: ["Find the marked point.", "A point is on the line only if it sits on the drawn line."] };
        } },
    { id: "AlgI.30.p02", std: "Alg I.30", lvl: 1, pic: "graph", name: "Read both intercepts",
        make(r) {
            const b = r.int(1, 3), L = linePts(-1, b); if (!L) return null;
            const ans = "y-intercept " + b + ", x-intercept " + b;
            return { q: "What are the intercepts of the graphed line? " + G({ line: [L] }), a: ans,
                ch: choices(r, ans, ["y-intercept " + b + ", x-intercept " + S(-b), "y-intercept 0, x-intercept " + b, "y-intercept " + S(-b) + ", x-intercept " + b]),
                st: ["The y-intercept is where the line crosses the y-axis.", "The x-intercept is where it crosses the x-axis."] };
        } },
    { id: "AlgI.30.p03", std: "Alg I.30", lvl: 2, pic: "graph", name: "Which equation matches the parabola?",
        make(r) {
            const h = r.int(-1, 1), k = r.int(-1, 1), C = para(h, k); if (!C) return null;
            const inner = h === 0 ? "x" : h > 0 ? "(x − " + h + ")" : "(x + " + -h + ")";
            const ans = "y = " + inner + "²" + (k === 0 ? "" : k > 0 ? " + " + k : " − " + -k);
            return { q: "Which equation matches the graphed parabola? " + G({ curve: [C], pts: [[h, k]] }), a: ans,
                ch: choices(r, ans, ["y = x²", "y = " + inner + "²", "y = x²" + (k === 0 ? " + 1" : k > 0 ? " + " + k : " − " + -k)]),
                st: ["Read the vertex.", "Write y = (x − h)² + k from that vertex."] };
        } },
    { id: "AlgI.30.p04", std: "Alg I.30", lvl: 2, pic: "graph", name: "End behavior of a graphed line",
        make(r) {
            const m = r.pick([1, -1]), b = r.int(-2, 2), L = linePts(m, b); if (!L) return null;
            const ans = m > 0 ? "As x increases, y increases." : "As x increases, y decreases.";
            return { q: "What is the end behavior of the graphed line as x goes to the right? " + G({ line: [L] }), a: ans,
                ch: choices(r, ans, [m > 0 ? "As x increases, y decreases." : "As x increases, y increases.", "y stays constant.", "The graph stops at the edge."]),
                st: ["Follow the line to the right.", "Rising means y increases; falling means y decreases."] };
        } },
    { id: "AlgI.30.p05", std: "Alg I.30", lvl: 3, pic: "graph", name: "Find the mistake graphing intercepts",
        make(r) {
            const who = r.pick(NAMES), b = r.int(1, 3), L = linePts(1, b); if (!L) return null;
            const ans = who + " swapped the intercepts. The y-intercept is " + b + ".";
            return { q: who + " says the y-intercept of the graphed line is 0. What is the mistake? " + G({ line: [L] }), a: ans,
                ch: choices(r, ans, [who + " is right.", "The y-intercept is 1.", "The line has no y-intercept."]),
                st: ["The y-intercept is on the y-axis.", "Read where the line crosses x = 0."] };
        } },
    { id: "AlgI.30.p06", std: "Alg I.30", lvl: 3, pic: "graph", name: "Which feature must the graph show?",
        make(r) {
            const h = r.int(1, 2), k = r.int(1, 2), C = para(h, k); if (!C) return null;
            const ans = "A lowest point at " + pt(h, k);
            return { q: "Which key feature does the graphed parabola show? " + G({ curve: [C], pts: [[h, k]] }), a: ans,
                ch: choices(r, ans, ["A highest point at " + pt(h, k), "A y-intercept at " + pt(0, h), "A straight line"]),
                st: ["The graph opens upward.", "The vertex is the lowest point."] };
        } },

    /* ===== Alg I.36: two-way tables ===== */
    { id: "AlgI.36.p01", std: "Alg I.36", lvl: 1, pic: "table", name: "Read a joint count",
        make(r) {
            const ctx = r.pick(TW), a = r.int(4, 10), b = r.int(3, 9), c = r.int(3, 8), d = r.int(4, 9), ans = String(a);
            return { q: "How many are in the top-left cell? " + table(ctx, a, b, c, d), a: ans,
                ch: choices(r, ans, [String(b), String(a + b), String(a + c)], [String(d)]),
                st: ["Find the first data row and the first data column.", "Read the count where they meet."] };
        } },
    { id: "AlgI.36.p02", std: "Alg I.36", lvl: 1, pic: "table", name: "Read a row total",
        make(r) {
            const ctx = r.pick(TW), a = r.int(4, 10), b = r.int(3, 9), c = r.int(3, 8), d = r.int(4, 9), ans = String(a + b);
            return { q: "What is the total for the first data row? " + table(ctx, a, b, c, d), a: ans,
                ch: choices(r, ans, [String(a), String(b), String(a + b + c + d)], [String(c + d)]),
                st: ["A row total is in the Total column.", "Or add the two cells in that row."] };
        } },
    { id: "AlgI.36.p03", std: "Alg I.36", lvl: 2, pic: "table", name: "Joint relative frequency",
        make(r) {
            const ctx = r.pick(TW), tot = 20, a = r.pick([4, 5, 8, 10]), b = r.int(2, 6), c = r.int(2, 6), d = tot - a - b - c; if (d < 1) return null;
            const ans = (100 * a / tot) + "%";
            return { q: "What joint relative frequency is the top-left cell? " + table(ctx, a, b, c, d), a: ans,
                ch: choices(r, ans, [a + "%", tot + "%", (100 * (tot - a) / tot) + "%"], [((100 * a / tot) + 5) + "%"]),
                st: ["A joint relative frequency uses the grand total.", "Divide the cell by " + tot + "."] };
        } },
    { id: "AlgI.36.p04", std: "Alg I.36", lvl: 2, pic: "table", name: "Conditional relative frequency",
        make(r) {
            const ctx = r.pick(TW), a = r.pick([4, 6, 8]), b = 10 - a, c = r.int(3, 7), d = r.int(3, 7), ans = (10 * a) + "%";
            return { q: "What percent of the first data row is in the first data column? " + table(ctx, a, b, c, d), a: ans,
                ch: choices(r, ans, [a + "%", "30%", (10 * b) + "%"], ["50%"]),
                st: ["Use the row total, not the grand total.", "Divide the cell by the row total."] };
        } },
    { id: "AlgI.36.p05", std: "Alg I.36", lvl: 3, pic: "table", name: "Find the mistake with a row percent",
        make(r) {
            const who = r.pick(NAMES), ctx = r.pick(TW), a = 6, b = 4, c = 5, d = 5;
            const ans = who + " used the grand total. The row percent is 60%.";
            return { q: who + " says the first cell is 30% of its row because 6/20 = 30%. What is the mistake? " + table(ctx, a, b, c, d), a: ans,
                ch: choices(r, ans, [who + " is right.", "The row percent is 6%.", "The row percent is 20%."]),
                st: ["The first row total is 10, not 20.", "6 ÷ 10 = 60%."] };
        } },
    { id: "AlgI.36.p06", std: "Alg I.36", lvl: 3, pic: "table", name: "Marginal vs joint from the table",
        make(r) {
            const ctx = r.pick(TW), a = r.int(4, 8), b = r.int(3, 7), c = r.int(3, 7), d = r.int(4, 8);
            const ans = "Marginal: " + (a + b) + ". Joint: " + a + ".";
            return { q: "For the first data row, which numbers are the marginal total and the top-left joint count? " + table(ctx, a, b, c, d), a: ans,
                ch: choices(r, ans, ["Marginal: " + a + ". Joint: " + (a + b) + ".", "Marginal: " + (c + d) + ". Joint: " + a + ".", "Both are " + (a + b + c + d) + "."]),
                st: ["A marginal total is a row or column total.", "A joint count is one inside cell."] };
        } },
];
