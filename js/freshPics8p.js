/* ==========================================
   Anchor Board — Fresh numbers with pictures: 8.26 (squares on the sides of a right triangle).
   Same shape and rules as js/freshPics.js. The triangle and its three squares sit on a coordinate grid.
   Tests: tools/fresh/pics.test.mjs with tools/fresh/solve-pics8p.mjs (areas read from the drawn squares).
========================================== */
import { choices } from "./freshCore.js?v=2";

const tok = (type, spec) => "[[" + type + " " + JSON.stringify(spec).replace(/\](?=\])/g, "] ") + "]]";
const NAMES = ["Jaylen", "Maya", "Luis", "Kara", "Devin", "Ana", "Theo", "Rosa", "Malik", "Ivy"];
const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]];

/** Right triangle with a right angle at the origin, plus the three outward squares. */
function pythFig(a, b) {
    const A = [0, 0], B = [a, 0], C = [0, b];
    const sqA = [A, B, [a, -a], [0, -a]];
    const sqB = [A, C, [-b, b], [-b, 0]];
    const sqC = [B, C, [b, a + b], [a + b, a]];
    const pad = 1, x0 = -b - pad, x1 = a + b + pad, y0 = -a - pad, y1 = a + b + pad;
    return tok("graph", {
        x: [x0, x1], y: [y0, y1], size: 12,
        poly: [
            { pts: sqA, t: String(a * a) },
            { pts: sqB, t: String(b * b) },
            { pts: sqC, t: String(a * a + b * b) },
            { pts: [A, B, C] },
        ],
    });
}

export const TEMPLATES = [
    { id: "8.26.p01", std: "8.26", lvl: 1, pic: "graph", name: "Read the square on the hypotenuse",
        make(r) {
            const [a, b, c] = r.pick(TRIPLES), A = a * a, B = b * b, C = c * c;
            const ans = C + " square units on the hypotenuse";
            return { q: "The squares on the two legs are labeled. What is the area of the square on the hypotenuse? " + pythFig(a, b), a: ans,
                ch: choices(r, ans, [(A + B + C) + " square units on the hypotenuse", Math.abs(B - A) + " square units on the hypotenuse", c + " square units on the hypotenuse"], [(C + 1) + " square units on the hypotenuse"]),
                st: ["The two squares on the legs fill the square on the hypotenuse.", "Add the two labeled areas."] };
        } },
    { id: "8.26.p02", std: "8.26", lvl: 2, pic: "graph", name: "Do the drawn squares show a right triangle?",
        make(r) {
            const right = r.next() < 0.6;
            if (right) {
                const [a, b, c] = r.pick(TRIPLES), A = a * a, B = b * b, C = c * c;
                const ans = "Right triangle: " + A + " + " + B + " = " + C + ".";
                return { q: "The squares on the sides are labeled. Do they show a right triangle? " + pythFig(a, b), a: ans,
                    ch: choices(r, ans, ["Not right: " + A + " + " + B + " is not " + C + ".", "Right triangle: the three squares match.", "Not right: a right triangle has no squares."]),
                    st: ["Add the two smaller labeled squares.", "If that sum equals the largest square, the triangle is right."] };
            }
            const [a, b, c] = r.pick(TRIPLES), A = a * a, B = b * b, C = c * c, fake = C + r.pick([3, 5, 6, 8]);
            const fig = pythFig(a, b).replace('"t":"' + C + '"', '"t":"' + fake + '"');
            const ans = "Not right: " + A + " + " + B + " = " + C + ", not " + fake + ".";
            return { q: "The squares on the sides are labeled. Do they show a right triangle? " + fig, a: ans,
                ch: choices(r, ans, ["Right triangle: " + A + " + " + B + " = " + fake + ".", "Right triangle: " + a + " + " + b + " > " + c + ".", "Not right: the squares are not the same size."]),
                st: ["Add the two smaller squares: " + A + " + " + B + " = " + C + ".", "The largest square is labeled " + fake + ", which is not " + C + ", so this is not a right triangle."] };
        } },
    { id: "8.26.p03", std: "8.26", lvl: 2, pic: "graph", name: "Find the missing square from the picture",
        make(r) {
            const [a, b, c] = r.pick(TRIPLES), hide = r.pick(["leg", "hyp"]);
            const A = a * a, B = b * b, C = c * c;
            const fig = hide === "hyp" ? pythFig(a, b).replace('"t":"' + C + '"', '"t":"?"') : pythFig(a, b).replace('"t":"' + A + '"', '"t":"?"');
            const ans = (hide === "hyp" ? C : A) + " square units, the missing square";
            const q = hide === "hyp"
                ? "One square is marked ?. What is its area? " + fig
                : "The square marked ? sits on a leg. What is its area? " + fig;
            return { q, a: ans,
                ch: choices(r, ans, [(hide === "hyp" ? A + B + C : C + A) + " square units, the missing square", (hide === "hyp" ? Math.abs(B - A) : C + B) + " square units, the missing square", (hide === "hyp" ? c : a) + " square units, the missing square"], [(hide === "hyp" ? C + 2 : A + 2) + " square units, the missing square"]),
                st: [hide === "hyp" ? "The missing square is on the hypotenuse: add the two leg squares." : "The missing square is on a leg: subtract the known leg square from the hypotenuse square.", "Read the labeled areas from the picture."] };
        } },
    { id: "8.26.p04", std: "8.26", lvl: 3, pic: "graph", name: "Find and fix a squares-on-sides mistake",
        make(r) {
            const who = r.pick(NAMES), [a, b, c] = r.pick(TRIPLES), A = a * a, B = b * b, C = c * c;
            const ans = C + " square units: add the two leg squares.";
            return { q: who + " says the hypotenuse square is " + (A + B + C) + ", adding all three labels. What is the area, and what went wrong? " + pythFig(a, b), a: ans,
                ch: choices(r, ans, [(A + B + C) + " square units: the work is correct.", Math.abs(B - A) + " square units: subtract the leg squares.", c + " square units: the side length is the area."], [(C + 1) + " square units: add the two leg squares."]),
                st: ["The hypotenuse square is the one on the longest side, across from the right angle.", "Its area equals the two leg squares added, not all three squares added."] };
        } },
];
