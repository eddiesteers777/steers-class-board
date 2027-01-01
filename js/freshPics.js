/* ==========================================
   Anchor Board — Fresh numbers with pictures (Phase 5, Dec 4, 2026). Pure: no page code.
   Templates whose question carries a picture token (js/figures.js): coordinate graphs for Alg I.13 (5a) and number
   lines for 7.4 and Alg I.11 (5b). Kept apart from js/fresh.js on purpose: Vault Raid, assignments and the Question
   Maker show text only, so these reach only places that draw pictures (Worksheets: Graph Gallery, js/freshSheets.js).
   Same shape and rules as js/fresh.js: the same template and seed always build the same problem; four choices whose
   wrong ones come from real mistakes. Tests: tools/fresh/pics.test.mjs (answers worked out again from the picture).
========================================== */
import { stream, F, frac, choices, lin, term } from "./freshCore.js?v=2";
// Phase 7B (Dec 4): picture templates for the 7th and 8th standards that need a picture, one file per group.
import { TEMPLATES as P7 } from "./freshPics7.js?v=1";      // 7.2, 7.10–7.12, 7.14, 7.15: graphs, dot plots, box plots
import { TEMPLATES as P8G } from "./freshPics8g.js?v=1";    // 8.8–8.10, 8.12, 8.13, 8.15, 8.17: graphs
import { TEMPLATES as P8D } from "./freshPics8d.js?v=1";    // 8.18–8.21: scatter plots, two-way tables
import { TEMPLATES as P8T } from "./freshPics8t.js?v=2";
import { TEMPLATES as PA1 } from "./freshPicsA1.js?v=2";    // Phase 7C: Alg I.14, I.18–I.20: graphs    // 7.21, 8.22–8.25: angles, shapes on a grid
import { TEMPLATES as P7S } from "./freshPics7s.js?v=1";    // 7.19: plane sections of solids
import { TEMPLATES as P8P } from "./freshPics8p.js?v=1";    // 8.26: squares on a right triangle
import { TEMPLATES as P6 } from "./freshPics6.js?v=1";      // 6.10, 6.11, 6.24, 6.25: number lines, graphs, data displays
import { TEMPLATES as PA1D } from "./freshPicsA1d.js?v=1";  // Alg I.21, I.23, I.28, I.30, I.36: graphs and tables

const I = (n) => F(n), S = (n) => frac(I(n));
const pt = (x, y) => "(" + S(x) + ", " + S(y) + ")";
const FLIP = { ">": "<", "<": ">", "≥": "≤", "≤": "≥" };
const LOOSE = { ">": "≥", "≥": ">", "<": "≤", "≤": "<" };
const tok = (type, spec) => "[[" + type + " " + JSON.stringify(spec) + "]]";

/* ---------- graphs: lines through whole-number points on a −6..6 grid ---------- */
const R = 6;   // a −6..6 grid: big squares on a Gallery card
const SLOPES = [[1, 1], [2, 1], [3, 1], [-1, 1], [-2, 1], [-3, 1], [1, 2], [-1, 2]];   // [rise, run]
/** The whole-number points of the line through (x0, y0) with slope p/q that are on the grid. */
function lattice(x0, y0, [p, q]) { const out = []; for (let x = -R; x <= R; x++) { const t = (x - x0) * p; if (t % q) continue; const y = y0 + t / q; if (y >= -R && y <= R) out.push([x, y]); } return out; }
const yInt = (x0, y0, [p, q]) => F(y0 * q - x0 * p, q);   // b in y = mx + b
/** A line for the graph token: its two farthest grid points (the picture draws it edge to edge). */
function seg(pts) { return [pts[0], pts[pts.length - 1]]; }
function twoLines(r, { cross = true } = {}) {
    const x0 = r.signed(0, 4), y0 = r.signed(0, 4), s1 = r.pick(SLOPES), s2 = r.pick(SLOPES);   // the crossing well inside the grid
    if (cross && Math.abs(Math.atan2(s1[0], s1[1]) - Math.atan2(s2[0], s2[1])) < Math.PI / 6) return null;   // at least 30° apart, so the crossing is easy to read
    const L1 = lattice(x0, y0, s1), L2 = lattice(x0, y0, s2);
    if (L1.length < 3 || L2.length < 3) return null;
    return { x0, y0, s1, s2, L1, L2 };
}
const graphOf = (lines, extra) => tok("graph", Object.assign({ x: [-R, R], y: [-R, R], line: lines, size: 11 }, extra || {}));
const eqOf = (s, b) => "y = " + lin(F(s[0], s[1]), b);
const onLine = (x, y, x0, y0, [p, q]) => (y - y0) * q === (x - x0) * p;
/** How far (x, y) is from the line, in grid squares (so a point "on neither line" is clearly off both). */
const away = (x, y, x0, y0, [p, q]) => Math.abs((y - y0) * q - (x - x0) * p) / Math.hypot(p, q);

const P5 = [
    /* ===== 5a: Alg I.13, systems on a graph ===== */
    { id: "AlgI.13.p01", std: "Alg I.13", lvl: 1, pic: "graph", name: "Read the solution of a system from its graph",
        make(r) {
            const g = twoLines(r); if (!g) return null;
            const { x0, y0, s1, s2, L1, L2 } = g; if (x0 === y0) return null;
            const ans = pt(x0, y0), other = r.shuffle(L1.filter(([x, y]) => !(x === x0 && y === y0) && !onLine(x, y, x0, y0, s2)));
            const b1 = yInt(x0, y0, s1);
            return { q: "What is the solution of the system shown on the graph? " + graphOf([seg(L1), seg(L2)]), a: ans,
                ch: choices(r, ans, [pt(y0, x0) /* read y first */, other[0] ? pt(...other[0]) /* a point on one line only */ : null, b1.d === 1 && b1.n !== y0 && Math.abs(b1.n) <= R ? pt(0, b1.n) /* a y-intercept */ : null], [pt(x0, -y0), pt(-x0, y0), other[1] ? pt(...other[1]) : null]),
                st: ["The solution is the point where the two lines cross: it is on both lines.", "Read the x-coordinate (left or right) first, then the y-coordinate (up or down)."] };
        } },
    { id: "AlgI.13.p02", std: "Alg I.13", lvl: 2, pic: "graph", name: "Which system does the graph show?",
        make(r) {
            const g = twoLines(r); if (!g) return null;
            const { x0, y0, s1, s2, L1, L2 } = g, b1 = yInt(x0, y0, s1), b2 = yInt(x0, y0, s2);
            if (b1.d !== 1 || b2.d !== 1 || Math.abs(b1.n) > 5 || Math.abs(b2.n) > 5 || b1.n === b2.n) return null;   // both y-intercepts on the grid, different
            const sys = (a, ba, b, bb) => eqOf(a, ba) + " and " + eqOf(b, bb), neg = (s) => [-s[0], s[1]];
            const ans = sys(s1, b1, s2, b2);
            return { q: "Which system of equations does the graph show? " + graphOf([seg(L1), seg(L2)]), a: ans,
                ch: choices(r, ans, [sys(s1, b2, s2, b1) /* y-intercepts swapped between the lines */, sys(neg(s1), b1, s2, b2) /* a slope with the wrong sign */, sys(s1, F(-b1.n), s2, F(-b2.n)) /* y-intercepts with the wrong sign */], [sys(neg(s1), b1, neg(s2), b2), sys(s2, b1, s1, b2)]),
                st: ["Where does each line cross the y-axis? That number is b in y = mx + b.", "Count rise over run between two points on each line: that is the slope m (going down to the right means negative)."] };
        } },
    { id: "AlgI.13.p03", std: "Alg I.13", lvl: 3, pic: "graph", name: "Is the point a solution? Use the graph",
        make(r) {
            const g = twoLines(r); if (!g) return null;
            const { x0, y0, s1, s2, L1, L2 } = g, kind = r.pick(["both", "one", "one", "none"]);
            let P = null;
            if (kind === "both") P = [x0, y0];
            else if (kind === "one") P = r.shuffle(L1.concat(L2).filter(([x, y]) => !(x === x0 && y === y0) && Math.abs(x) <= 5 && Math.abs(y) <= 5))[0];
            else { const all = []; for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) if (away(x, y, x0, y0, s1) >= 0.9 && away(x, y, x0, y0, s2) >= 0.9) all.push([x, y]); P = r.shuffle(all)[0]; }
            if (!P) return null;
            // Choices must not start with Yes or No: sameAnswer treats any answer that starts with the keyed Yes or No as right
            // (Question Maker "Try an answer" has no multiple-choice guard). Same wording pattern as AlgI.18.p05.
            const T = { both: "A solution: it is on both lines.", one: "Not a solution: it is on only one of the lines.", none: "Not a solution: it is not on either line.", trap: "A solution: it is on one of the lines, so it works." };
            const ans = T[kind];
            return { q: "Is the marked point " + pt(...P) + " a solution of the graphed system? " + graphOf([seg(L1), seg(L2)], { pts: [P] }), a: ans,
                ch: choices(r, ans, [T.trap, ...["both", "one", "none"].filter((k) => k !== kind).map((k) => T[k])]),
                st: ["A solution of a system makes BOTH equations true, so it must be on BOTH lines.", "Find the marked point. Is it on the first line? On the second line?"] };
        } },
    { id: "AlgI.13.p04", std: "Alg I.13", lvl: 2, pic: "graph", name: "How many solutions does the graphed system have?",
        make(r) {
            const par = r.next() < 0.45;
            if (!par) {
                const g = twoLines(r); if (!g) return null;
                const { x0, y0, L1, L2 } = g; if (x0 === y0) return null;
                const ans = "One solution: " + pt(x0, y0);
                return { q: "How many solutions does the graphed system have? " + graphOf([seg(L1), seg(L2)]), a: ans,
                    ch: choices(r, ans, ["No solution", "Infinitely many solutions", "One solution: " + pt(y0, x0) /* read y first */]),
                    st: ["Lines that cross meet at exactly one point: one solution.", "Parallel lines never meet (no solution). The same line drawn twice meets everywhere (infinitely many)."] };
            }
            const s = r.pick(SLOPES), b1 = r.signed(0, 5), b2 = r.signed(0, 5); if (b1 === b2 || Math.abs(b1 - b2) < 2) return null;
            const L1 = lattice(0, b1, s), L2 = lattice(0, b2, s); if (L1.length < 3 || L2.length < 3) return null;
            const ans = "No solution";
            return { q: "How many solutions does the graphed system have? " + graphOf([seg(L1), seg(L2)]), a: ans,
                ch: choices(r, ans, ["Infinitely many solutions" /* thought parallel means always together */, "One solution: " + pt(0, b1) /* read a y-intercept */, "One solution: " + pt(0, b2)]),
                st: ["Do the lines ever cross? Compare their steepness: same slope means parallel.", "Parallel lines never meet, so no point is on both lines."] };
        } },

    /* ===== 5b: 7.4, number lines ===== */
    { id: "7.4.p01", std: "7.4", lvl: 1, pic: "nline", name: "What sum does the number line show?",
        make(r) {
            const a = r.signed(2, 8), b = r.signed(2, 9), s = a + b; if (Math.abs(s) > 10 || s === 0 || Math.sign(a) === Math.sign(b) && r.next() < 0.6) return null;   // mostly one jump each way
            const say = (x, y, z) => S(x) + " + " + term(I(y)) + " = " + S(z), ans = say(a, b, s);
            return { q: "Which addition, starting at 0, does the number line show? " + tok("nline", { x: [-10, 10], jumps: [{ from: 0, to: a }, { from: a, to: s }], dots: [{ at: s }] }), a: ans,
                ch: choices(r, ans, [say(a, -b, a - b) /* wrong sign on the second jump */, say(a, b, -s) /* wrong sign on the sum */, say(a, s, a + s) /* read the end as the second number */], [say(-a, b, b - a), say(b, a, s + 1)]),
                st: ["The first jump starts at 0: where it lands is the first number.", "The second jump starts there. Right is +, left is −. Count its length, then read where it lands."] };
        } },
    { id: "7.4.p02", std: "7.4", lvl: 2, pic: "nline", name: "How far apart are two points on a number line?",
        make(r) {
            const a = -r.int(1, 9), b = r.int(1, 9), [A, B] = r.next() < 0.5 ? [a, b] : [b, a], d = Math.abs(A - B);
            const u = (n) => n + (n === 1 ? " unit" : " units"), ans = u(d);
            return { q: "Points A and B are marked on the number line. How far apart are they? " + tok("nline", { x: [-10, 10], dots: [{ at: A }, { at: B }], marks: [{ at: A, t: "A" }, { at: B, t: "B" }] }), a: ans,
                ch: choices(r, ans, [Math.abs(A) !== Math.abs(B) ? u(Math.abs(Math.abs(A) - Math.abs(B))) : null /* subtracted the sizes */, u(d + 1) /* counted the tick marks */, u(Math.max(Math.abs(A), Math.abs(B))) /* read only one point */], [u(d - 1), u(d + 2)]),
                st: ["Distance is how many units from one point to the other. It is never negative.", "Subtract the two numbers and take the absolute value: |A − B|."] };
        } },

    /* ===== 5b: Alg I.11, inequalities on a number line ===== */
    { id: "AlgI.11.p01", std: "Alg I.11", lvl: 1, pic: "nline", name: "Which inequality does the number line show?",
        make(r) {
            const c = r.signed(1, 8), dir = r.sign(), open = r.next() < 0.5, op = dir > 0 ? (open ? ">" : "≥") : (open ? "<" : "≤");
            const say = (o) => "x " + o + " " + S(c), ans = say(op);
            return { q: "Which inequality does the number line show? " + tok("nline", { x: [-10, 10], ray: { at: c, dir }, dots: [{ at: c, open: open ? 1 : 0 }] }), a: ans,
                ch: choices(r, ans, [say(FLIP[op]) /* arrow read the wrong way */, say(LOOSE[op]) /* open and closed mixed up */, say(LOOSE[FLIP[op]])]),
                st: ["Open dot: the number itself is not included (< or >). Closed dot: it is included (≤ or ≥).", "Arrow to the right: greater than. Arrow to the left: less than."] };
        } },
    { id: "AlgI.11.p02", std: "Alg I.11", lvl: 2, pic: "nline", name: "Which value is NOT a solution? Use the number line",
        make(r) {
            const c = r.signed(1, 6), dir = r.sign(), open = r.next() < 0.55;
            const inside = r.shuffle([1, 2, 3, 4, 5].map((k) => c + dir * k)).slice(0, 3);
            const out = open && r.next() < 0.6 ? c /* the dot itself */ : c - dir * r.int(1, 3);
            const wrong = open ? inside : r.shuffle([c].concat(inside)).slice(0, 3);   // a closed dot's number is a solution
            const ans = S(out);
            return { q: "The number line shows the solutions of an inequality. Which value is NOT a solution? " + tok("nline", { x: [-10, 10], ray: { at: c, dir }, dots: [{ at: c, open: open ? 1 : 0 }] }), a: ans,
                ch: choices(r, ans, wrong.map(S)),
                st: ["Every number under the thick ray is a solution.", "Look at the dot: an open dot means the number at the dot is NOT a solution; a closed dot means it is."] };
        } },
    { id: "AlgI.11.p03", std: "Alg I.11", lvl: 3, pic: "nline", name: "Find the mistake: an inequality graphed without flipping",
        make(r) {
            const c = r.signed(1, 6), k = -r.int(2, 5), b = r.signed(1, 9), op = r.pick([">", "<", "≥", "≤"]), d = k * c + b;
            const right = FLIP[op], dirOf = (o) => (o === ">" || o === "≥" ? 1 : -1), open = op === ">" || op === "<";
            const ans = "The sign was not flipped when dividing by " + S(k) + ". It should be x " + right + " " + S(c) + ".";
            return { q: "Ivy solved " + lin(I(k), I(b)) + " " + op + " " + S(d) + " and graphed the answer on the number line. What went wrong? " + tok("nline", { x: [-10, 10], ray: { at: c, dir: dirOf(op) }, dots: [{ at: c, open: open ? 1 : 0 }] }), a: ans,
                ch: choices(r, ans, ["Nothing. The graph is right." /* didn't check the flip */, "The dot is wrong. It should be x " + LOOSE[op] + " " + S(c) + "." /* blamed the dot */, "The division is wrong. It should be x " + op + " " + S(-c) + "." /* sign slip on the number */]),
                st: ["Solve it yourself: subtract " + S(b) + ", then divide by " + S(k) + ".", "Dividing both sides by a negative number flips the inequality sign. Test a number from the graphed ray in the original inequality."] };
        } },
];

export const TEMPLATES = [...P5, ...P7, ...P8G, ...P8D, ...P8T, ...PA1, ...P7S, ...P8P, ...P6, ...PA1D];
const BY = new Map(TEMPLATES.map((t) => [t.id, t]));
export const template = (id) => BY.get(id) || null;
export const templatesFor = (std, levels = [1, 2, 3]) => TEMPLATES.filter((t) => t.std === std && levels.includes(t.lvl));
export const hasPics = (std) => TEMPLATES.some((t) => t.std === std);
/** (Phase 7B: up to 300 tries, since a few picture types turn down most draws to keep the picture readable.) One problem, the shape js/fresh.js builds: { id, std, part, q, a, al, ch, st, lvl, t }, or null. */
export function build(id, seed) {
    const t = BY.get(id); if (!t) return null;
    for (let k = 0; k < 300; k++) {
        let p = null; try { p = t.make(stream(id + "|" + seed + "|" + k)); } catch (e) { p = null; }
        if (p && p.ch) return { id: id + "#" + seed, std: t.std, part: "", q: p.q, a: p.a, al: [], ch: p.ch, st: p.st || [], lvl: t.lvl, t: id, pic: t.pic };
    }
    return null;
}
