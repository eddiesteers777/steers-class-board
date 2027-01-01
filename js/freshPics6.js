/* ==========================================
   Anchor Board — Fresh numbers with pictures, 6th grade: 6.10, 6.11, 6.24, 6.25.
   Same shape and rules as js/freshPics.js. Tests: tools/fresh/pics.test.mjs with tools/fresh/solve-pics6.mjs.
========================================== */
import { choices } from "./freshCore.js?v=2";

const tok = (type, spec) => "[[" + type + " " + JSON.stringify(spec) + "]]";
const S = (n) => (n < 0 ? "−" + Math.abs(n) : String(n));
const pt = (x, y) => "(" + S(x) + ", " + S(y) + ")";
const NAMES = ["Ava", "Ben", "Mia", "Lee", "Zoe", "Kai"];

export const TEMPLATES = [
    /* ===== 6.10: rational numbers on a number line ===== */
    { id: "6.10.p01", std: "6.10", lvl: 1, pic: "nline", name: "Read a marked integer",
        make(r) {
            const v = r.signed(2, 8), ans = S(v);
            return { q: "What number is marked on the number line? " + tok("nline", { x: [-10, 10], dots: [{ at: v }] }), a: ans,
                ch: choices(r, ans, [S(-v) /* opposite */, "0", S(v + (v > 0 ? 1 : -1))], [S(v - 1), S(v + 2)]),
                st: ["Find 0, then count to the marked point.", "Left of 0 is negative; right of 0 is positive."] };
        } },
    { id: "6.10.p02", std: "6.10", lvl: 1, pic: "nline", name: "Where is the opposite?",
        make(r) {
            const v = r.int(2, 8), ans = S(-v);
            return { q: "Point A is marked. Where is the opposite of A? " + tok("nline", { x: [-10, 10], dots: [{ at: v }], marks: [{ at: v, t: "A" }] }), a: ans,
                ch: choices(r, ans, [S(v) /* same point */, "0", S(-v - 1)], [S(-v + 1), S(v + 1)]),
                st: ["The opposite is the same distance from 0 on the other side.", "A is at " + v + ", so the opposite is on the left."] };
        } },
    { id: "6.10.p03", std: "6.10", lvl: 2, pic: "nline", name: "Which point is farther from 0?",
        make(r) {
            const a = r.int(2, 5), b = r.int(6, 9), ans = "B is farther from 0.";
            return { q: "Which marked point is farther from 0? " + tok("nline", { x: [-10, 10], dots: [{ at: -a }, { at: -b }], marks: [{ at: -a, t: "A" }, { at: -b, t: "B" }] }), a: ans,
                ch: choices(r, ans, ["A is farther from 0." /* closer to 0 */, "They are the same distance from 0.", "0 is farther."]),
                st: ["Distance from 0 ignores the sign.", "Count the units from 0 to each point."] };
        } },
    { id: "6.10.p04", std: "6.10", lvl: 2, pic: "nline", name: "Distance between two marked points",
        make(r) {
            const a = r.signed(1, 6), b = r.signed(1, 8); if (a === b) return null;
            const d = Math.abs(a - b), ans = String(d) + " units";
            return { q: "How far apart are A and B? " + tok("nline", { x: [-10, 10], dots: [{ at: a }, { at: b }], marks: [{ at: a, t: "A" }, { at: b, t: "B" }] }), a: ans,
                ch: choices(r, ans, [String(Math.abs(a) + Math.abs(b)) + " units" /* added distances from 0 */, String(Math.abs(a - b) + 1) + " units", "1 unit"], [String(Math.abs(a)) + " units", String(Math.abs(b)) + " units"]),
                st: ["Count the units from A to B.", "Distance is positive."] };
        } },
    { id: "6.10.p05", std: "6.10", lvl: 3, pic: "nline", name: "Find the mistake reading the line",
        make(r) {
            const who = r.pick(NAMES), v = -r.int(3, 8);
            const ans = who + " dropped the sign. The point is at " + S(v) + ".";
            return { q: who + " says the marked point is " + Math.abs(v) + ". What is the mistake? " + tok("nline", { x: [-10, 10], dots: [{ at: v }] }), a: ans,
                ch: choices(r, ans, [who + " is right.", "The point is at 0.", "The point is at " + S(v - 1) + "."]),
                st: ["The point is left of 0, so it is negative.", "Count the units from 0."] };
        } },
    { id: "6.10.p06", std: "6.10", lvl: 3, pic: "nline", name: "Which inequality matches the ray?",
        make(r) {
            const c = r.int(1, 5), left = r.next() < 0.5, ans = left ? "x ≤ −" + c : "x ≥ " + c;
            return { q: "Which inequality does the ray show? " + tok("nline", { x: [-10, 10], ray: { at: left ? -c : c, dir: left ? -1 : 1 }, dots: [{ at: left ? -c : c, open: 0 }] }), a: ans,
                ch: choices(r, ans, [left ? "x ≥ −" + c : "x ≤ " + c, left ? "x < −" + c : "x > " + c, "x = " + S(left ? -c : c)]),
                st: ["A closed dot includes the endpoint.", "The arrow shows which direction the solutions go."] };
        } },

    /* ===== 6.11: rational numbers on the coordinate plane ===== */
    { id: "6.11.p01", std: "6.11", lvl: 1, pic: "graph", name: "Read a plotted point",
        make(r) {
            const x = r.signed(1, 5), y = r.signed(1, 5); if (x === y) return null;
            const ans = pt(x, y);
            return { q: "What are the coordinates of the marked point? " + tok("graph", { x: [-6, 6], y: [-6, 6], pts: [[x, y]], size: 11 }), a: ans,
                ch: choices(r, ans, [pt(y, x) /* swapped */, pt(-x, y), pt(x, -y)], [pt(-x, -y), pt(x, 0)]),
                st: ["Read left or right from 0 first: that is x.", "Then read up or down: that is y."] };
        } },
    { id: "6.11.p02", std: "6.11", lvl: 1, pic: "graph", name: "Which quadrant is the point in?",
        make(r) {
            const qn = r.int(1, 4), x = (qn === 1 || qn === 4 ? 1 : -1) * r.int(1, 5), y = (qn === 1 || qn === 2 ? 1 : -1) * r.int(1, 5);
            const ans = "Quadrant " + qn;
            return { q: "In which quadrant is the marked point? " + tok("graph", { x: [-6, 6], y: [-6, 6], pts: [[x, y]], size: 11 }), a: ans,
                ch: choices(r, ans, ["Quadrant " + (qn % 4 + 1), "Quadrant " + ((qn + 1) % 4 + 1), "On an axis"]),
                st: ["Quadrant I is right and up. Then go counterclockwise.", "Look at the signs of x and y."] };
        } },
    { id: "6.11.p03", std: "6.11", lvl: 2, pic: "graph", name: "Reflect a point over an axis",
        make(r) {
            const x = r.int(1, 5), y = r.signed(1, 5); if (y === 0) return null;
            const overX = r.next() < 0.5, ans = overX ? pt(x, -y) : pt(-x, y);
            return { q: "The marked point is reflected over the " + (overX ? "x" : "y") + "-axis. Where does it land? " + tok("graph", { x: [-6, 6], y: [-6, 6], pts: [[x, y]], size: 11 }), a: ans,
                ch: choices(r, ans, [overX ? pt(-x, y) : pt(x, -y), pt(-x, -y), pt(x, y)], [pt(y, x)]),
                st: [overX ? "Over the x-axis, x stays and y changes sign." : "Over the y-axis, y stays and x changes sign.", "The distance to the axis stays the same."] };
        } },
    { id: "6.11.p04", std: "6.11", lvl: 2, pic: "graph", name: "Distance between two points on a grid line",
        make(r) {
            const y = r.signed(0, 4), x1 = r.int(-5, 0), x2 = r.int(1, 5), d = x2 - x1, ans = String(d) + " units";
            return { q: "How far apart are the two marked points? " + tok("graph", { x: [-6, 6], y: [-6, 6], pts: [[x1, y], [x2, y]], size: 11 }), a: ans,
                ch: choices(r, ans, [String(d + 1) + " units", String(Math.abs(x1) + Math.abs(x2) + 1) + " units", "1 unit"], [String(Math.abs(y) || 2) + " units"]),
                st: ["The points share a y-coordinate, so count the horizontal units.", "Distance is the difference of the x-coordinates."] };
        } },
    { id: "6.11.p05", std: "6.11", lvl: 3, pic: "graph", name: "Find the mistake reading a point",
        make(r) {
            const who = r.pick(NAMES), x = r.int(1, 5), y = r.int(1, 5); if (x === y) return null;
            const ans = who + " swapped the coordinates. The point is " + pt(x, y) + ".";
            return { q: who + " says the marked point is " + pt(y, x) + ". What is the mistake? " + tok("graph", { x: [-6, 6], y: [-6, 6], pts: [[x, y]], size: 11 }), a: ans,
                ch: choices(r, ans, [who + " is right.", "The point is " + pt(-x, y) + ".", "The point is " + pt(x, -y) + "."]),
                st: ["x is the horizontal move, and it is written first.", "y is the vertical move, and it is written second."] };
        } },
    { id: "6.11.p06", std: "6.11", lvl: 3, pic: "graph", name: "Which point is a reflection?",
        make(r) {
            const x = r.int(1, 4), y = r.int(1, 4), ans = pt(-x, y);
            return { q: "Which point is the reflection of " + pt(x, y) + " over the y-axis? " + tok("graph", { x: [-6, 6], y: [-6, 6], pts: [[x, y]], size: 11 }), a: ans,
                ch: choices(r, ans, [pt(x, -y) /* reflected over x */, pt(-x, -y), pt(x, y)]),
                st: ["A reflection over the y-axis keeps y the same.", "x changes sign."] };
        } },

    /* ===== 6.24: data displays ===== */
    { id: "6.24.p01", std: "6.24", lvl: 1, pic: "dots", name: "Read a value from a dot plot",
        make(r) {
            const ask = r.int(2, 6), n = r.int(2, 5), v = []; for (let i = 0; i < n; i++) v.push(ask); for (let i = 0; i < r.int(3, 6); i++) { let x = r.int(1, 8); if (x === ask) x = ask === 8 ? 1 : ask + 1; v.push(x); } const ans = String(n);
            return { q: "How many dots are at " + ask + "? " + tok("dots", { x: [0, 8], rows: [{ t: "Class", v }], xl: "Books read" }), a: ans,
                ch: choices(r, ans, [String(n + 1), String(Math.max(1, n - 1)), String(v.length)], [String(ask)]),
                st: ["Find " + ask + " on the number line.", "Count the dots stacked there."] };
        } },
    { id: "6.24.p02", std: "6.24", lvl: 1, pic: "box", name: "Read the median from a box plot",
        make(r) {
            const f = [r.int(1, 3), r.int(4, 6), r.int(7, 10), r.int(11, 14), r.int(15, 18)], ans = String(f[2]);
            return { q: "What is the median on the box plot? " + tok("box", { x: [0, 20], step: 2, rows: [{ t: "Scores", f }], xl: "Score" }), a: ans,
                ch: choices(r, ans, [String(f[0]), String(f[4]), String(f[1])], [String(f[3])]),
                st: ["The median is the line inside the box.", "Read that line on the scale."] };
        } },
    { id: "6.24.p03", std: "6.24", lvl: 2, pic: "dots", name: "Find the mode of a dot plot",
        make(r) {
            const m = r.int(2, 6), extra = r.int(1, 8); if (extra === m) return null;
            const v = [m, m, m, m - 1, m + 1, extra].filter((x) => x >= 1 && x <= 8), ans = String(m); if (v.filter((x) => x === m).length !== 3) return null;
            return { q: "What is the mode of the dot plot? " + tok("dots", { x: [0, 8], rows: [{ t: "Quiz", v }], xl: "Score" }), a: ans,
                ch: choices(r, ans, [String(m - 1), String(m + 1), String(v[v.length - 1])], [String(Math.min(...v))]),
                st: ["The mode is the value with the most dots.", "Look for the tallest stack."] };
        } },
    { id: "6.24.p04", std: "6.24", lvl: 2, pic: "box", name: "Find the IQR from a box plot",
        make(r) {
            const f = [r.int(1, 3), r.int(5, 8), r.int(9, 12), r.int(14, 18), r.int(20, 24)], ans = String(f[3] - f[1]);
            return { q: "What is the IQR of the box plot? " + tok("box", { x: [0, 25], step: 1, rows: [{ t: "Times", f }], xl: "Minutes" }), a: ans,
                ch: choices(r, ans, [String(f[4] - f[0]) /* range */, String(f[2]) /* median */, String(f[3])], [String(f[1])]),
                st: ["IQR is Q3 − Q1.", "Q1 is the left edge of the box; Q3 is the right edge."] };
        } },
    { id: "6.24.p05", std: "6.24", lvl: 3, pic: "dots", name: "Find the outlier on a dot plot",
        make(r) {
            const hi = r.int(16, 20), v = [4, 5, 5, 6, 6, 6, 7, hi], ans = String(hi);
            return { q: "Which value is an outlier on the dot plot? " + tok("dots", { x: [0, 20], rows: [{ t: "Class", v }], xl: "Minutes" }), a: ans,
                ch: choices(r, ans, ["6", "4", "7"], ["5"]),
                st: ["Most of the dots sit close together.", "An outlier sits far from that cluster."] };
        } },
    { id: "6.24.p06", std: "6.24", lvl: 3, pic: "box", name: "Find the mistake reading a box plot",
        make(r) {
            const who = r.pick(NAMES), f = [r.int(1, 3), r.int(5, 7), r.int(9, 11), r.int(13, 15), r.int(17, 20)];
            const ans = who + " used the maximum. The median is " + f[2] + ".";
            return { q: who + " says the median is " + f[4] + ". What is the mistake? " + tok("box", { x: [0, 20], step: 1, rows: [{ t: "Scores", f }], xl: "Score" }), a: ans,
                ch: choices(r, ans, [who + " is right.", "The median is " + f[0] + ".", "The median is " + f[1] + "."]),
                st: ["The maximum is the right-hand whisker.", "The median is the line inside the box."] };
        } },

    /* ===== 6.25: graph polygons from vertex coordinates ===== */
    { id: "6.25.p01", std: "6.25", lvl: 1, pic: "graph", name: "Length of a horizontal side",
        make(r) {
            const y = r.int(1, 4), x1 = r.int(0, 2), x2 = x1 + r.int(3, 5), ans = String(x2 - x1) + " units";
            return { q: "What is the length of side AB? " + tok("graph", { x: [-1, 8], y: [-1, 6], poly: [{ pts: [[x1, y], [x2, y], [x2, y + 2], [x1, y + 2]], v: ["A", "B", "C", "D"] }], size: 11 }), a: ans,
                ch: choices(r, ans, [String(x2 - x1 + 1) + " units", "2 units", String(x2) + " units"], [String(x1 + x2) + " units"]),
                st: ["A and B share a y-coordinate.", "Subtract the x-coordinates."] };
        } },
    { id: "6.25.p02", std: "6.25", lvl: 1, pic: "graph", name: "Find the missing vertex of a rectangle",
        make(r) {
            const x1 = r.int(0, 2), y1 = r.int(0, 2), x2 = x1 + r.int(3, 5), y2 = y1 + r.int(2, 3), ans = pt(x2, y1);
            return { q: "Three vertices of a rectangle are shown. What is the fourth? " + tok("graph", { x: [-1, 8], y: [-1, 6], pts: [[x1, y1], [x1, y2], [x2, y2]], size: 11 }), a: ans,
                ch: choices(r, ans, [pt(x2, y2), pt(x1, y1), pt(y1, x2)], [pt(x2, y2 + 1), pt(x1, y2)]),
                st: ["A rectangle's sides are horizontal and vertical.", "The missing vertex shares x with one given point and y with another."] };
        } },
    { id: "6.25.p03", std: "6.25", lvl: 2, pic: "graph", name: "Perimeter of a rectangle on the grid",
        make(r) {
            const w = r.int(3, 5), h = r.int(2, 4), ans = String(2 * (w + h)) + " units";
            return { q: "What is the perimeter of the rectangle? " + tok("graph", { x: [-1, 8], y: [-1, 6], poly: [{ pts: [[1, 1], [1 + w, 1], [1 + w, 1 + h], [1, 1 + h]] }], size: 11 }), a: ans,
                ch: choices(r, ans, [String(w * h) + " units" /* area */, String(w + h) + " units" /* forgot to double */, String(2 * w + h) + " units"], [String(2 * (w + h) + 2) + " units"]),
                st: ["Read the length and the width from the grid.", "Perimeter = 2 × (length + width)."] };
        } },
    { id: "6.25.p04", std: "6.25", lvl: 2, pic: "graph", name: "Area of a rectangle on the grid",
        make(r) {
            const w = r.int(3, 5), h = r.int(2, 4), ans = String(w * h) + " square units";
            return { q: "What is the area of the rectangle? " + tok("graph", { x: [-1, 8], y: [-1, 6], poly: [{ pts: [[1, 1], [1 + w, 1], [1 + w, 1 + h], [1, 1 + h]] }], size: 11 }), a: ans,
                ch: choices(r, ans, [String(2 * (w + h)) + " square units" /* perimeter */, String(w + h) + " square units", String(w * h + w) + " square units"], [String(w) + " square units"]),
                st: ["Count the width and the height on the grid.", "Area = length × width."] };
        } },
    { id: "6.25.p05", std: "6.25", lvl: 3, pic: "graph", name: "Find the mistake with a side length",
        make(r) {
            const who = r.pick(NAMES), w = r.int(3, 5), h = r.int(2, 4);
            const ans = who + " used a diagonal count. Side AB is " + w + " units.";
            return { q: who + " says side AB is " + (w + h) + " units. What is the mistake? " + tok("graph", { x: [-1, 8], y: [-1, 6], poly: [{ pts: [[1, 1], [1 + w, 1], [1 + w, 1 + h], [1, 1 + h]], v: ["A", "B", "C", "D"] }], size: 11 }), a: ans,
                ch: choices(r, ans, [who + " is right.", "Side AB is " + h + " units.", "Side AB is 1 unit."]),
                st: ["AB is horizontal, so only the x-coordinates change.", "Length is the difference of those x-coordinates."] };
        } },
    { id: "6.25.p06", std: "6.25", lvl: 3, pic: "graph", name: "Which coordinates make a square?",
        make(r) {
            const s = r.int(2, 4), ans = pt(1 + s, 1 + s);
            return { q: "A square has vertices (1, 1), (" + (1 + s) + ", 1), and (1, " + (1 + s) + "). What is the fourth vertex? " + tok("graph", { x: [-1, 8], y: [-1, 6], pts: [[1, 1], [1 + s, 1], [1, 1 + s]], size: 11 }), a: ans,
                ch: choices(r, ans, [pt(1 + s, 1), pt(1, 1 + s), pt(1 + s, 1 + s + 1)], [pt(s, s)]),
                st: ["A square has equal sides and right angles.", "The fourth vertex is " + s + " units right and " + s + " units up from (1, 1)."] };
        } },
];
