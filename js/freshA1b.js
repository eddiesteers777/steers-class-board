/* ==========================================
   Anchor Board — Fresh numbers templates, Phase 7C (Dec 4, 2026): Algebra I for 8th Accelerated, Alg I.1, I.2, I.4–I.7
   (rational exponents, radicals, reading expressions in context, structure, equivalent forms, polynomials).
   Same shape and rules as js/fresh7a.js. Tests: tools/fresh/fresh.test.mjs with tools/fresh/solve-freshA1b.mjs.
   Notation is the question bank's (data/stdbank/alg1.js): x^{{1/3}} for a fraction exponent, x² for a whole one, √ ∛ ∜.
   No wrong choice is the same expression as the answer written another way (the answer checker would take it).
========================================== */
import { F, frac, choices, decimal, add, mul, sub } from "./freshCore.js?v=2";

const I = (n) => F(n), S = (n) => frac(I(n));
const NAMES = ["Ava", "Ben", "Mia", "Leo", "Zoe", "Kai", "Ivy", "Sam", "Noah", "Ella"];
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n) => String(n).split("").map((d) => SUP[+d]).join("");
/** base to a power: x, x², x^{{2/3}} (a fraction exponent in lowest terms) */
const pw = (b, e) => (e.d === 1 ? (e.n === 1 ? b : b + sup(e.n)) : b + "^{" + frac(e, { mixed: false }) + "}");
const ROOT = { 2: "√", 3: "∛", 4: "∜" };
const ROOTWORD = { 2: "square", 3: "cube", 4: "fourth" };
/** the nth root of v^m: √x, ∛(x²) */
const rad = (n, v, m) => ROOT[n] + (m === 1 ? v : "(" + v + sup(m) + ")");
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
/** a polynomial from its coefficients, highest power first: [3, −2, 0, 5] → 3x³ − 2x² + 5 */
function poly(cs, v = "x") {
    let out = ""; const n = cs.length - 1;
    cs.forEach((c, i) => {
        if (!c) return; const d = n - i, a = Math.abs(c);
        const body = d === 0 ? String(a) : (a === 1 ? "" : String(a)) + v + (d > 1 ? sup(d) : "");
        out += out ? (c < 0 ? " − " : " + ") + body : (c < 0 ? "−" : "") + body;
    });
    return out || "0";
}
/** (ax + p) or (ax − p) */
const bin = (a, p, v = "x") => "(" + (a === 1 ? "" : a) + v + (p < 0 ? " − " : " + ") + Math.abs(p) + ")";
/** x + p written as a term inside parentheses: x + 3, x − 3 */
const xp = (p, v = "x") => v + (p < 0 ? " − " : " + ") + Math.abs(p);
/** a leading coefficient: 1 → "", −1 → "−", else the number */
const lc = (a) => (a === 1 ? "" : a === -1 ? "−" : S(a));

export const TEMPLATES = [
    /* ===== Alg I.1: what a fraction exponent means ===== */
    { id: "AlgI.1.g01", std: "Alg I.1", lvl: 1, name: "Evaluate a power with exponent 1/n",
        make(r) {
            if (r.next() < 0.3) {   // a fraction base: ({4/9})^{{1/2}}
                const a = r.int(1, 5), b = r.int(2, 9); if (gcd(a, b) !== 1 || b * b > 100) return null;
                const ans = frac(F(a, b));
                return { q: "Evaluate: ({" + a * a + "/" + b * b + "})^{{1/2}}", a: ans,
                    ch: choices(r, ans, [frac(F(a * a, 2 * b * b)) /* multiplied by 1/2 */, frac(F(b, a)) /* flipped it, like a negative exponent */, frac(F(a, b * b)) /* took the root of the top only */], [frac(F(a * a, b))]),
                    st: ["An exponent of {1/2} means the square root.", "Take the square root of the top and of the bottom."] };
            }
            const n = r.pick([2, 2, 3, 3, 4]), k = r.int(2, { 2: 12, 3: 5, 4: 3 }[n]), b = k ** n;
            const ans = String(k);
            return { q: "Evaluate: " + b + "^{{1/" + n + "}}", a: ans,
                ch: choices(r, ans, [frac(F(b, n)) /* multiplied by 1/n */, frac(F(1, k)) /* read it as a negative exponent */, String(b - n) /* subtracted the bottom number */], [String(k + 1), String(k * n)]),
                st: ["An exponent of {1/" + n + "} means the " + ROOTWORD[n] + " root.", "Find the number that makes " + b + " when it is used as a factor " + n + " times."] };
        } },
    { id: "AlgI.1.g02", std: "Alg I.1", lvl: 2, name: "Evaluate a power with exponent m/n",
        make(r) {
            const [n, m, k] = r.pick([[2, 3, 2], [2, 3, 3], [2, 3, 4], [2, 3, 5], [2, 3, 6], [2, 3, 7], [2, 3, 8], [2, 3, 9], [2, 3, 10], [2, 5, 2], [2, 5, 3], [2, 5, 4],
                [3, 2, 2], [3, 2, 3], [3, 2, 4], [3, 2, 5], [3, 2, 6], [3, 4, 2], [3, 4, 3], [3, 4, 4], [3, 5, 2], [3, 5, 3], [4, 3, 2], [4, 3, 3], [4, 5, 2]]), b = k ** n;
            const ans = String(k ** m);
            return { q: "Evaluate: " + b + "^{{" + m + "/" + n + "}}", a: ans,
                ch: choices(r, ans, [frac(F(b * m, n)) /* multiplied by m/n */, String(k) /* took the root, forgot the power */, String(k * m) /* multiplied the root by m */], [String(k ** (m - 1)), String(k ** m + k)]),
                st: ["The bottom number is the root: find the " + ROOTWORD[n] + " root of " + b + " first.", "The top number is the power: raise that root to the power " + m + "."] };
        } },
    { id: "AlgI.1.g03", std: "Alg I.1", lvl: 1, name: "Write a radical as a power",
        make(r) {
            const v = r.pick(["x", "y", "a"]), n = r.pick([2, 3, 4]), m = r.pick({ 2: [1, 3, 5], 3: [1, 2, 4, 5], 4: [1, 3, 5] }[n]);
            const ans = pw(v, F(m, n));
            return { q: "Write " + rad(n, v, m) + " as a power of " + v + ".", a: ans,
                ch: choices(r, ans, [pw(v, F(n, m)) /* root and power swapped */, m > 1 ? pw(v, F(m * n)) : "{1/" + n + "}" + v /* multiplied instead */, m > 1 ? pw(v, F(1, n)) /* dropped the power inside */ : pw(v, F(1, n + 1))], [pw(v, F(m, n + 1)), pw(v, F(m + 1, n))]),
                st: ["A root is a fraction exponent: the root number goes on the bottom.", "The power inside the root goes on the top."] };
        } },
    { id: "AlgI.1.g04", std: "Alg I.1", lvl: 2, name: "Write a power as a radical",
        make(r) {
            const v = r.pick(["x", "y", "a"]), n = r.pick([2, 3, 4]), m = r.pick({ 2: [1, 3, 5], 3: [1, 2, 4, 5], 4: [1, 3, 5] }[n]);
            const ans = rad(n, v, m);
            return { q: "Write " + pw(v, F(m, n)) + " as a radical.", a: ans,
                ch: choices(r, ans, [ROOT[m] ? rad(m, v, n) /* root and power swapped */ : null, m > 1 ? rad(n, v, 1) /* dropped the power */ : m + 1 + rad(n, v, 1), n !== 2 ? rad(2, v, m) /* always a square root */ : rad(3, v, m)], [m + rad(n, v, 1), rad(n, v, m + 1)]),
                st: ["The bottom of the exponent is the root: " + ROOTWORD[n] + " root.", "The top of the exponent is the power inside the root."] };
        } },
    { id: "AlgI.1.g05", std: "Alg I.1", lvl: 3, name: "Why is b^(1/n) the nth root? Use exponent rules",
        make(r) {
            const n = r.pick([2, 3]), b = r.int(2, 30); if (Number.isInteger(Math.round(b ** (1 / n))) && Math.round(b ** (1 / n)) ** n === b) return null;
            const e = b + "^{{1/" + n + "}}", word = n === 2 ? "square" : "cube";
            const ans = "(" + e + ")" + sup(n) + " = " + b + "¹ = " + b + ", so " + e + " is the number whose " + word + " is " + b;
            return { q: "Why does " + e + " = " + ROOT[n] + b + "? Pick the reason that uses the rules of exponents.", a: ans,
                ch: choices(r, ans, [
                    "{1/" + n + "} × " + b + " = " + frac(F(b, n)) + ", and that is the same as " + ROOT[n] + b /* multiplied the base by the exponent */,
                    "(" + e + ")" + sup(n) + " = " + b + "^{{1/" + n * n + "}}, so it shrinks to a root" /* squared the exponent instead of multiplying by n */,
                    Array(n).fill(e).join(" + ") + " = " + b + "¹, so each part is " + ROOT[n] + b /* added the powers instead of multiplying them */]),
                st: ["Power of a power: multiply the exponents. What is {1/" + n + "} × " + n + "?", "A number whose " + word + " is " + b + " is exactly what " + ROOT[n] + b + " means."] };
        } },
    { id: "AlgI.1.g06", std: "Alg I.1", lvl: 3, name: "Find the mistake: a fraction exponent is not a fraction of the number",
        make(r) {
            const [n, k, m] = r.pick([[2, 4, 3], [2, 6, 3], [2, 8, 3], [2, 10, 3], [2, 4, 5], [3, 3, 2], [3, 3, 4], [3, 6, 2], [4, 2, 3], [4, 2, 5]]);
            const b = k ** n, wrong = (b * m) / n, right = k ** m, who = r.pick(NAMES), e = b + "^{{" + m + "/" + n + "}}";
            const ans = "It is " + right + ": (" + ROOT[n] + b + ")" + sup(m) + " = " + k + sup(m);
            return { q: who + " says " + e + " = " + wrong + " because {" + m + "/" + n + "} of " + b + " is " + wrong + ". What is the value, and why?", a: ans,
                ch: choices(r, ans, ["It is " + wrong + ": {" + m + "/" + n + "} of " + b /* the claim */, "It is " + k + ": " + ROOT[n] + b + " = " + k /* forgot the power */, "It is " + k * m + ": " + m + " × " + ROOT[n] + b /* multiplied the root by m */], ["It is " + b * m + ": " + m + " × " + b, "It is " + (right + k) + ": " + right + " + " + k]),
                st: ["A fraction exponent is a root and a power, not a fraction of the number.", "Take the " + ROOTWORD[n] + " root of " + b + ", then raise it to the power " + m + "."] };
        } },

    /* ===== Alg I.2: rewrite radicals and fraction exponents ===== */
    { id: "AlgI.2.g01", std: "Alg I.2", lvl: 1, name: "Simplify a square root",
        make(r) {
            const s = r.pick([2, 3, 5, 6, 7, 10, 11]), a = r.int(2, 9), n = a * a * s; if (n > 150 || a === s) return null;
            const ans = a + "√" + s;
            return { q: "Simplify: √" + n, a: ans,
                ch: choices(r, ans, [s + "√" + a /* swapped the numbers */, a * a + "√" + s /* left the square inside, outside */, a + 1 + "√" + s], [a - 1 > 1 ? a - 1 + "√" + s : null, a + "√" + 2 * s]),
                st: ["Find the largest perfect square that divides " + n + ".", "Take its square root out in front; what is left stays under the √."] };
        } },
    { id: "AlgI.2.g02", std: "Alg I.2", lvl: 1, name: "Square root of a monomial",
        make(r) {
            const c = r.int(2, 9), k = r.int(2, 6), ans = c + pw("x", I(k));
            return { q: "Simplify: √(" + c * c + "x" + sup(2 * k) + "). Assume x ≥ 0.", a: ans,
                ch: choices(r, ans, [c * c + pw("x", I(k)) /* took the root of x only */, c + pw("x", I(2 * k - 2)) /* subtracted 2 from the power */, c + pw("x", I(2 * k)) /* left the power */], [2 * c + pw("x", I(k)), c + pw("x", I(k * k))]),
                st: ["The square root of " + c * c + " is " + c + ".", "√(x" + sup(2 * k) + ") is (x" + sup(2 * k) + ")^{{1/2}}: multiply the power " + 2 * k + " by {1/2}."] };
        } },
    { id: "AlgI.2.g03", std: "Alg I.2", lvl: 2, name: "Multiply powers with fraction exponents",
        make(r) {
            const e1 = F(r.int(1, 5), r.pick([2, 3, 4, 6])), e2 = F(r.int(1, 5), r.pick([2, 3, 4, 6])); if (e1.d === 1 || e2.d === 1) return null;
            const s = add(e1, e2), ans = pw("x", s);
            return { q: "Simplify: " + pw("x", e1) + " · " + pw("x", e2), a: ans,
                ch: choices(r, ans, [pw("x", mul(e1, e2)) /* multiplied the exponents */, pw("x", F(e1.n + e2.n, e1.d + e2.d)) /* added tops and bottoms */, pw("x", F(e1.n + e2.n, e1.d * e2.d)) /* added only the tops */], [sub(e1, e2).n ? pw("x", sub(e1, e2).n > 0 ? sub(e1, e2) : sub(e2, e1)) : null]),
                st: ["Same base, multiplying: add the exponents.", "Add the fractions with a common denominator, then simplify."] };
        } },
    { id: "AlgI.2.g04", std: "Alg I.2", lvl: 2, name: "Power of a power with a fraction exponent",
        make(r) {
            const e = F(r.int(1, 5), r.pick([2, 3, 4, 5])), c = r.int(2, 6); if (e.d === 1) return null;
            const ans = pw("x", mul(e, I(c)));
            return { q: "Simplify: (" + pw("x", e) + ")" + sup(c), a: ans,
                ch: choices(r, ans, [pw("x", add(e, I(c))) /* added the exponents */, pw("x", F(e.n, e.d * c)) /* divided by the power */, pw("x", F(e.n + c, e.d)) /* added to the top */], [pw("x", e), pw("x", F(e.n * c, e.d * e.d))]),
                st: ["A power of a power: multiply the exponents.", "Multiply " + frac(e, { mixed: false }) + " by " + c + " and simplify."] };
        } },
    { id: "AlgI.2.g05", std: "Alg I.2", lvl: 2, name: "Take out what you can from a root",
        make(r) {
            const n = r.pick([2, 2, 3, 3, 4]), k = r.int(1, 6), rr = r.int(1, n - 1), P = n * k + rr;
            const left = rad(n, "x", rr), ans = pw("x", I(k)) + left;
            return { q: "Simplify: " + rad(n, "x", P) + ". Assume x ≥ 0.", a: ans,
                ch: choices(r, ans, [pw("x", I(P - n)) + left /* took out only one group */, pw("x", I(k)) /* dropped what was left inside */, pw("x", I(n * k)) + left /* forgot to divide the power */], [pw("x", I(k + 1)) + left, pw("x", I(P))]),
                st: ["Split x" + sup(P) + " into groups of " + n + ": " + P + " = " + n + " × " + k + " + " + rr + ".", "Each full group of " + n + " comes out as one x; the leftover stays under the root."] };
        } },
    { id: "AlgI.2.g06", std: "Alg I.2", lvl: 3, name: "Find the mistake: multiplying powers",
        make(r) {
            const e1 = F(r.int(1, 3), r.pick([2, 3, 4, 5])), e2 = F(r.int(1, 3), r.pick([2, 3, 4, 5])); if (e1.d === 1 || e2.d === 1 || e1.d === e2.d) return null;
            const [big, small] = e1.n * e2.d > e2.n * e1.d ? [e1, e2] : [e2, e1]; if (big.n * small.d === small.n * big.d) return null;
            const s = add(e1, e2), p = mul(e1, e2), tb = F(e1.n + e2.n, e1.d + e2.d), df = sub(big, small);
            const vals = [s, p, tb, df].map((x) => x.n + "/" + x.d); if (new Set(vals).size < 4) return null;
            const who = r.pick(NAMES), ans = "Add the exponents instead: " + pw("x", s);
            return { q: who + " simplified " + pw("x", e1) + " · " + pw("x", e2) + " and got " + pw("x", p) + ". What is the mistake?", a: ans,
                ch: choices(r, ans, ["No mistake: " + pw("x", p) + " is right", "Add the tops and the bottoms: " + pw("x", tb), "Subtract the exponents: " + pw("x", df)]),
                st: ["Multiplying powers of the same base adds the exponents (x² · x³ is x⁵, not x⁶).", "Add the two fractions with a common denominator."] };
        } },

    /* ===== Alg I.4: read the parts of an expression in context ===== */
    { id: "AlgI.4.g01", std: "Alg I.4", lvl: 1, name: "What does the growth or decay factor mean?", maxNum: 10000,
        make(r) {
            const [what, unit, grow] = r.pick([["A town's population", "year", 1], ["A savings account", "year", 1], ["A video's views", "day", 1], ["A car's value", "year", 0], ["A medicine dose in the body", "hour", 0], ["A phone's price", "month", 0]]);
            const P = r.pick([200, 250, 400, 500, 800, 1200, 1500, 2000, 3000, 5000]), p = grow ? r.int(2, 25) : r.int(5, 40);
            const g = decimal(F(grow ? 100 + p : 100 - p, 100)), up = (x) => "It grows " + x + " each " + unit, dn = (x) => "It shrinks " + x + " each " + unit;
            const ans = grow ? up(p + "%") : dn(p + "%");
            return { q: what + " after t " + unit + "s is " + P + "(" + g + ")^t. What does " + g + " tell you?", a: ans,
                ch: choices(r, ans, grow ? [up(100 + p + "%") /* read the factor as the percent */, dn(p + "%") /* the wrong direction */, up("by " + g) /* added, not multiplied */]
                    : [dn(100 - p + "%") /* read the factor as the percent */, up(p + "%") /* the wrong direction */, dn("by " + g)]),
                st: ["The factor is what the amount is multiplied by each " + unit + ". Compare it to 1.", "More than 1 grows, less than 1 shrinks. The difference from 1, as a percent, is the rate."] };
        } },
    { id: "AlgI.4.g02", std: "Alg I.4", lvl: 1, name: "What does each number in a cost expression mean?",
        make(r) {
            const [thing, unit, v] = r.pick([["a gym", "visit", "v"], ["a taxi ride", "mile", "m"], ["a plumber", "hour", "h"], ["a bike rental", "hour", "h"], ["a phone plan", "gigabyte", "g"]]);
            const a = r.int(10, 60), b = r.int(2, 15); if (a === b) return null;
            const fee = (x) => "A one-time fee of §" + x, per = (x) => "§" + x + " for each " + unit, askFee = r.next() < 0.5, X = askFee ? a : b;
            const ans = askFee ? fee(a) : per(b);
            return { q: "The cost of " + thing + " for " + v + " " + unit + "s is " + a + " + " + b + v + " dollars. What does " + X + " mean?", a: ans,
                ch: choices(r, ans, askFee ? [per(a) /* swapped the meanings */, "The total cost for " + v + " " + unit + "s", "The number of " + unit + "s"] : [fee(b) /* swapped the meanings */, "The total cost for " + v + " " + unit + "s", "The number of " + unit + "s"]),
                st: ["The number multiplied by " + v + " is paid once for every " + unit + ".", "The number by itself is paid once, no matter how many " + unit + "s."] };
        } },
    { id: "AlgI.4.g03", std: "Alg I.4", lvl: 2, name: "What does a number in a height formula mean?",
        make(r) {
            const v = r.pick([24, 32, 40, 48, 56, 64, 72, 80]), h0 = r.int(2, 40); if (h0 === v || h0 === 16) return null;   // never 16: the −16 would make "what does 16 mean" two-way
            const askStart = r.next() < 0.5, X = askStart ? h0 : v;
            const T = { start: "It starts " + X + " ft above the ground", up: "It is thrown upward at " + X + " ft per second", top: "Its greatest height is " + X + " ft", land: "It lands after " + X + " seconds" };
            const ans = askStart ? T.start : T.up;
            return { q: "A ball's height in feet after t seconds is h = −16t² + " + v + "t + " + h0 + ". What does " + X + " mean?", a: ans,
                ch: choices(r, ans, askStart ? [T.top, T.land, T.up] : [T.start, T.top, T.land]),
                st: ["Put t = 0: the height when it starts is the number with no t.", "The number multiplied by t is the starting upward speed, in feet per second."] };
        } },
    { id: "AlgI.4.g04", std: "Alg I.4", lvl: 2, name: "What does a multiplier like 0.85 mean for a price?",
        make(r) {
            const kind = r.pick(["off", "off", "tax", "up"]);
            const d = kind === "off" ? r.pick([5, 10, 15, 20, 25, 30, 35, 40]) : kind === "tax" ? r.int(4, 10) : r.pick([20, 25, 30, 40, 50]);
            const m = decimal(F(kind === "off" ? 100 - d : 100 + d, 100)), item = r.pick(["jacket", "game", "lamp", "bike", "backpack"]);
            const ctx = kind === "off" ? "On sale, a " + item + " that costs p dollars is " + m + "p." : kind === "tax" ? "With sales tax, a " + item + " that costs p dollars is " + m + "p." : "Next year, a " + item + " that costs p dollars now will cost " + m + "p.";
            let ans, wr;
            if (kind === "off") { ans = "You pay " + (100 - d) + "% of the price: " + d + "% off"; wr = ["You save " + (100 - d) + "% of the price" /* read the multiplier as the discount */, "The price drops by §" + m /* subtracted */, "You pay " + d + "% of the price" /* mixed up paid and saved */]; }
            else { ans = "You pay " + (100 + d) + "% of the price: " + d + "% more"; wr = ["You pay " + d + "% of the price" /* only the extra */, "The price goes up by §" + m /* added */, "You pay " + (100 + d) + "% more than the price" /* the whole multiplier as the increase */]; }
            return { q: ctx + " What does " + m + " mean?", a: ans, ch: choices(r, ans, wr),
                st: ["Write " + m + " as a percent: multiply by 100.", "Compare it to 100%: less is a discount, more is an increase."] };
        } },
    { id: "AlgI.4.g05", std: "Alg I.4", lvl: 3, name: "Compare two exponential models by their parts", maxNum: 10000,
        make(r) {
            const P1 = 500 * r.int(2, 18), P2 = 500 * r.int(2, 18); if (P1 === P2) return null;
            const r1 = r.int(2, 9), r2 = r.int(2, 9), bGrows = r.next() < 0.35;
            const g1 = decimal(F(100 + r1, 100)), g2 = decimal(F(bGrows ? 100 + r2 : 100 - r2, 100));
            const say = (big, a, b) => big + " starts larger; A " + a + " and B " + b + " a year";
            const A = "grows " + r1 + "%", B = (bGrows ? "grows " : "shrinks ") + r2 + "%", big = P1 > P2 ? "A" : "B", other = big === "A" ? "B" : "A";
            const ans = say(big, A, B);
            return { q: "Town A's population is " + P1 + "(" + g1 + ")^t and Town B's is " + P2 + "(" + g2 + ")^t, t in years. Which is true?", a: ans,
                ch: choices(r, ans, [say(other, A, B) /* compared the factors, not the starts */, say(big, A, (bGrows ? "grows " : "shrinks ") + (bGrows ? 100 + r2 : 100 - r2) + "%") /* read the factor as the percent */, say(big, "shrinks " + r1 + "%", B) /* read the direction wrong */], [say(big, A, (bGrows ? "shrinks " : "grows ") + r2 + "%")]),
                st: ["The number in front is the starting amount (t = 0).", "The factor in parentheses: more than 1 grows, less than 1 shrinks, by its difference from 1."] };
        } },
    { id: "AlgI.4.g06", std: "Alg I.4", lvl: 3, name: "Least or greatest value: see the square as one piece",
        make(r) {
            const a = r.signed(2, 5), h = r.signed(1, 9), c = r.signed(1, 20), E = S(a) + "(" + xp(h) + ")² " + (c < 0 ? "− " : "+ ") + Math.abs(c);
            const lead = [c, -h, a, a + c]; if (new Set(lead).size < 4) return null;
            const most = a > 0 ? "least" : "greatest";
            const ans = S(c) + ": " + S(a) + "(" + xp(h) + ")² is never " + (a > 0 ? "negative" : "positive");
            return { q: "What is the " + most + " value of " + E + ", and why?", a: ans,
                ch: choices(r, ans, [S(-h) + ": that x makes (" + xp(h) + ")² zero" /* gave the x, not the value */, S(a) + ": the number in front" /* read the coefficient */, S(a + c) + ": when (" + xp(h) + ")² is 1" /* used 1 for the square */]),
                st: ["Look at (" + xp(h) + ")² as one piece: a square is never negative, and it can be 0.", "When that piece is 0, what is left?"] };
        } },

    /* ===== Alg I.5: use structure to rewrite ===== */
    { id: "AlgI.5.g01", std: "Alg I.5", lvl: 1, name: "Factor a difference of squares",
        make(r) {
            const a = r.pick([1, 1, 1, 2, 3, 4, 5]), k = r.int(2, a === 1 ? 12 : 9); if (gcd(a, k) !== 1) return null;
            const A = a === 1 ? "x" : a + "x", E = (a === 1 ? "" : a * a) + "x² − " + k * k;
            const ans = bin(a, k) + bin(a, -k);
            return { q: "Factor: " + E, a: ans,
                ch: choices(r, ans, [bin(a, -k) + "²" /* a square of a difference */, bin(a, k) + "²", a === 1 ? bin(1, k * k) + bin(1, -(k * k)) /* didn't take the square root of the number */ : "(" + a * a + "x + " + k + ")(x − " + k + ")" /* didn't take the square root of the coefficient */], ["(" + A + " − " + k + ")(" + A + " − " + k * k + ")"]),
                st: ["Both terms are perfect squares with a minus between them: a difference of squares.", "a² − b² = (a + b)(a − b). What is a, and what is b?"] };
        } },
    { id: "AlgI.5.g02", std: "Alg I.5", lvl: 3, name: "Factor x⁴ − k⁴ completely",
        make(r) {
            const a = r.pick([1, 1, 2, 3, 4, 5]), k = r.int(1, 5), v = r.pick(["x", "y", "m"]); if (gcd(a, k) !== 1) return null;
            const A = (a === 1 ? "" : a) + v, A2 = (a === 1 ? "" : a * a) + v + "²", K2 = k * k, E = (a === 1 ? "" : a ** 4) + v + "⁴ − " + k ** 4;
            const ans = "(" + A2 + " + " + K2 + ")(" + A + " + " + k + ")(" + A + " − " + k + ")";
            return { q: "Factor completely: " + E, a: ans,
                ch: choices(r, ans, ["(" + A2 + " − " + K2 + ")²" /* a square, not a difference of squares */, "(" + A2 + " + " + K2 + ")(" + A + " + " + k + ")²" /* the difference written as a square of a sum */, "(" + A2 + " + " + K2 + ")(" + A + " − " + k + ")²" /* the difference written as a square of a difference */]),
                st: ["See it as a difference of squares: (" + A2 + ")² − " + K2 + "².", "One of the two factors is a difference of squares again: factor it too. A sum of squares does not factor."] };
        } },
    { id: "AlgI.5.g03", std: "Alg I.5", lvl: 1, name: "Factor out the greatest common factor",
        make(r) {
            const g = r.int(2, 6), u = r.int(1, 5), v = r.int(1, 7), e2 = r.int(1, 2), dd = r.int(1, 2), e1 = e2 + dd; if (gcd(u, v) !== 1 || u === v) return null;
            const mono = (c, e) => (c === 1 ? "" : String(c)) + "x" + (e > 1 ? sup(e) : "");
            const Q = mono(g * u, e1) + " + " + mono(g * v, e2), out = g + "x" + (e2 > 1 ? sup(e2) : ""), inner = (x, y) => "(" + x + " + " + y + ")";
            const ans = out + inner(mono(u, dd), v);
            return { q: "Factor out the greatest common factor: " + Q, a: ans,
                ch: choices(r, ans, [out + inner(mono(u, dd), g * v) /* didn't divide the last term */, out + inner(mono(u, e1), v) /* didn't subtract the powers */, out + inner(mono(u, dd), mono(v, 1)) /* x² ÷ x² written as x instead of 1 */], [out + inner(mono(u, dd + 1), v)]),
                st: ["Find the greatest number that divides " + g * u + " and " + g * v + ", and the smallest power of x in both terms.", "Divide each term by that factor and write what is left in parentheses."] };
        } },
    { id: "AlgI.5.g04", std: "Alg I.5", lvl: 2, name: "Rewrite a perfect-square trinomial as a square",
        make(r) {
            const a = r.pick([1, 1, 2, 3]), k = r.signed(1, 9); if (gcd(a, k) !== 1 || (a === 1 && Math.abs(k) < 2)) return null;
            const E = poly([a * a, 2 * a * k, k * k]), ans = bin(a, k) + "²";
            return { q: "Rewrite as a square: " + E, a: ans,
                ch: choices(r, ans, [bin(a, -k) + "²" /* the wrong sign */, bin(a, k) + bin(a, -k) /* a difference of squares */, bin(a, 2 * k) + "²" /* used the middle number */], [bin(a * a, k) + "²"]),
                st: ["Is the first term a square? Is the last term a square? What are their roots?", "Check the middle term: it should be 2 × (first root) × (last root), with the sign of the middle term."] };
        } },
    { id: "AlgI.5.g05", std: "Alg I.5", lvl: 2, name: "Use a difference of squares to work out a product", maxNum: 1000,
        make(r) {
            const c = 10 * r.int(2, 9), d = r.int(1, 5), first = r.next() < 0.5;
            if (first) {
                const ans = String(4 * c * d);
                return { q: "Use a² − b² = (a + b)(a − b) to find " + (c + d) + "² − " + (c - d) + "².", a: ans,
                    ch: choices(r, ans, [String(4 * d * d) /* subtracted first, then squared */, String(2 * c) /* only the sum */, String(2 * c + 2 * d) /* added the sum and the difference */], [String(2 * c * d)]),
                    st: ["Here a = " + (c + d) + " and b = " + (c - d) + ".", "Find a + b and a − b, then multiply them."] };
            }
            const ans = String(c * c - d * d);
            return { q: "Use (a + b)(a − b) = a² − b² to find " + (c + d) + " × " + (c - d) + ".", a: ans,
                ch: choices(r, ans, [String(c * c + d * d) /* plus instead of minus */, String(c * c - 2 * d) /* doubled instead of squared */, String(c * c - d) /* forgot to square b */]),
                st: ["Write both numbers around their middle: " + (c + d) + " = " + c + " + " + d + " and " + (c - d) + " = " + c + " − " + d + ".", "Square " + c + ", square " + d + ", and subtract."] };
        } },
    { id: "AlgI.5.g06", std: "Alg I.5", lvl: 3, name: "Find the mistake in a factoring",
        make(r) {
            const k = r.int(2, 9), who = r.pick(NAMES), kind = r.pick(["sq", "sum"]);
            if (kind === "sq") {
                const ans = "(x − " + k + ")² is " + poly([1, -2 * k, k * k]) + "; it should be (x + " + k + ")(x − " + k + ")";
                return { q: who + " factored x² − " + k * k + " as (x − " + k + ")². What is the mistake?", a: ans,
                    ch: choices(r, ans, ["No mistake: (x − " + k + ")² is right" /* didn't check by multiplying */, "It should be (x + " + k + ")²", "It should be (x − " + k * k + ")(x + 1)"]),
                    st: ["Check by multiplying (x − " + k + ")(x − " + k + ").", "x² − " + k * k + " has no middle term: what two binomials multiply to that?"] };
            }
            const ans = "(x + " + k + ")(x − " + k + ") is x² − " + k * k + "; x² + " + k * k + " does not factor";
            return { q: who + " factored x² + " + k * k + " as (x + " + k + ")(x − " + k + "). What is the mistake?", a: ans,
                ch: choices(r, ans, ["No mistake: it is a difference of squares" /* missed the plus sign */, "It should be (x + " + k + ")²", "It should be (x − " + k + ")²"]),
                st: ["Check by multiplying (x + " + k + ")(x − " + k + ").", "A difference of squares has a minus sign. A sum of two squares has no factors with whole numbers."] };
        } },

    /* ===== Alg I.6: choose a form that shows what you need ===== */
    { id: "AlgI.6.g01", std: "Alg I.6", lvl: 1, name: "Which form shows the zeros, the vertex, or the y-intercept?",
        make(r) {
            const p = r.signed(1, 8), q = r.signed(1, 8); if (p === q || (p + q) % 2 || p === -q) return null;
            const h = (p + q) / 2, k = -(((p - q) / 2) ** 2), fact = "y = " + "(" + xp(-p) + ")(" + xp(-q) + ")", vert = "y = (" + xp(-h) + ")² − " + Math.abs(k), std = "y = " + poly([1, -(p + q), p * q]);
            if (p * q === 0) return null;
            const bad = "y = (" + xp(p) + ")(" + xp(q) + ")", ask = r.pick(["zeros", "vertex", "y-intercept"]);
            const C = { zeros: "Factored: " + fact, vertex: "Vertex: " + vert, "y-intercept": "Standard: " + std };
            const ans = C[ask];
            return { q: "Which choice is a correct form of " + (ask === "y-intercept" ? vert : std) + " that shows its " + ask + " right away?", a: ans,
                ch: choices(r, ans, [...Object.keys(C).filter((x) => x !== ask).map((x) => C[x]), "Factored: " + bad /* zeros with the wrong signs */]),
                st: ["Factored form a(x − p)(x − q) shows the zeros p and q. Vertex form a(x − h)² + k shows the vertex (h, k).", "Standard form ax² + bx + c shows the y-intercept c."] };
        } },
    { id: "AlgI.6.g02", std: "Alg I.6", lvl: 2, name: "Read the zeros from factored form",
        make(r) {
            const a = r.pick([1, 1, 2, 3, -1]), p = r.signed(1, 9), q = r.signed(1, 9); if (p === q || p === -q) return null;
            const Z = (u, v) => { const [s, t] = u < v ? [u, v] : [v, u]; return "x = " + S(s) + " and x = " + S(t); };
            const ans = Z(p, q), E = "y = " + lc(a) + "(" + xp(-p) + ")(" + xp(-q) + ")";
            return { q: "What are the zeros of " + E + "?", a: ans,
                ch: choices(r, ans, [Z(-p, -q) /* read the signs as written */, Z(p, -q) /* one sign wrong */, Z(-p, q)], [Math.abs(a) !== 1 ? Z(a, p) : Z(0, p)]),
                st: ["A zero makes y = 0, so one of the factors must be 0.", "Set each factor equal to 0 and solve: x − p = 0 gives x = p."] };
        } },
    { id: "AlgI.6.g03", std: "Alg I.6", lvl: 2, name: "Read the vertex from vertex form",
        make(r) {
            const a = r.pick([1, 2, 3, -1, -2]), h = r.signed(1, 9), k = r.signed(1, 9); if (Math.abs(h) === Math.abs(k)) return null;
            const P = (x, y) => "(" + S(x) + ", " + S(y) + ")", ans = P(h, k), E = "y = " + lc(a) + "(" + xp(-h) + ")² " + (k < 0 ? "− " : "+ ") + Math.abs(k);
            return { q: "What is the vertex of " + E + "?", a: ans,
                ch: choices(r, ans, [P(-h, k) /* the sign inside the parentheses */, P(k, h) /* swapped */, P(h, -k)], [P(-h, -k)]),
                st: ["Vertex form is a(x − h)² + k, and the vertex is (h, k).", "Inside the parentheses it says x minus h: x + 3 is x − (−3)."] };
        } },
    { id: "AlgI.6.g04", std: "Alg I.6", lvl: 3, name: "Complete the square to find the vertex",
        make(r) {
            const h = r.signed(1, 7), c = r.signed(1, 15), b = -2 * h, k = c - h * h; if (k === c || Math.abs(h) === Math.abs(k)) return null;
            const P = (x, y) => "(" + S(x) + ", " + S(y) + ")", ans = P(h, k);
            return { q: "Complete the square for y = " + poly([1, b, c]) + ". What is the vertex?", a: ans,
                ch: choices(r, ans, [P(-h, k) /* the sign of h */, P(h, c) /* forgot to subtract the added square */, P(h, c + h * h) /* added the square instead */], [P(b, k)]),
                st: ["Take half of the x-coefficient (" + S(b) + ") and square it: add and subtract that number.", "Write y = (x − h)² + k; the vertex is (h, k)."] };
        } },
    { id: "AlgI.6.g05", std: "Alg I.6", lvl: 2, name: "Rewrite an exponential to find the yearly rate", maxNum: 10000,
        make(r) {
            const g = r.pick([110, 120, 130, 90, 80, 70]), grow = g > 100, G = decimal(F(g * g, 10000)), p = Math.abs(g - 100), P = r.pick([100, 200, 500, 800, 1000, 2000]);
            const two = Math.abs(g * g / 100 - 100), say = (x) => (grow ? "It grows " : "It shrinks ") + x + "% each year";
            const ans = say(p);
            return { q: "A quantity is " + P + "(" + G + ")^{t/2}, with t in years. Rewrite the power to find its rate each year.", a: ans,
                ch: choices(r, ans, [say(two) /* the rate for 2 years */, say(decimal(F(two, 2))) /* halved the 2-year rate */, say(2 * two) /* doubled it */]),
                st: ["(" + G + ")^{t/2} = ((" + G + ")^{{1/2}})^t: find the number whose square is " + G + ".", "That number is the factor each year. Compare it to 1."] };
        } },
    { id: "AlgI.6.g06", std: "Alg I.6", lvl: 3, name: "Which factored form shows the zeros, and what are they?",
        make(r) {
            const p = r.int(1, 12), q = r.int(1, 12); if (p >= q) return null;
            const c = p * q, pairs = []; for (let m = 1; m * m <= c; m++) if (c % m === 0 && !(m === p) && m !== c / m) pairs.push([m, c / m]);
            if (!pairs.length) return null; const [m, n] = r.pick(pairs); if (m + n === p + q) return null;
            const form = (u, v, s) => "y = (x " + (s < 0 ? "+ " : "− ") + u + ")(x " + (s < 0 ? "+ " : "− ") + v + ")";
            const say = (f, u, v) => f + ": zeros " + S(u) + " and " + S(v);
            const ans = say(form(p, q, 1), p, q);
            return { q: "Which form of y = " + poly([1, -(p + q), c]) + " shows its zeros, and what are they?", a: ans,
                ch: choices(r, ans, [say(form(p, q, -1), -p, -q) /* signs of the factors */, say(form(m, n, 1), m, n) /* factors of " + c + " that don't add to the middle */, say(form(p, q, 1), -p, -q) /* right form, signs read wrong */]),
                st: ["Find two numbers that multiply to " + c + " and add to " + (p + q) + ".", "Each factor (x − p) is 0 when x = p."] };
        } },

    /* ===== Alg I.7: add, subtract and multiply polynomials ===== */
    { id: "AlgI.7.g01", std: "Alg I.7", lvl: 1, name: "Add two polynomials",
        make(r) {
            const A = [r.int(1, 6), r.signed(1, 9), r.signed(1, 9)], B = [r.int(1, 6), r.signed(1, 9), r.signed(1, 9)];
            const s = A.map((x, i) => x + B[i]); if (!s[1] || !s[2]) return null;
            const ans = poly(s);
            return { q: "Add: (" + poly(A) + ") + (" + poly(B) + ")", a: ans,
                ch: choices(r, ans, [poly([s[0], 0, 0, s[1], s[2]]) /* x² + x² = x⁴: added the powers */, poly([s[0], s[1], A[2] - B[2]]) /* subtracted the numbers */, poly([s[0], A[1] - B[1], s[2]]) /* subtracted the x terms */]),
                st: ["Combine like terms: x² with x², x with x, numbers with numbers.", "Adding like terms adds the coefficients; the power stays the same."] };
        } },
    { id: "AlgI.7.g02", std: "Alg I.7", lvl: 2, name: "Subtract two polynomials",
        make(r) {
            const A = [r.int(2, 8), r.signed(1, 9), r.signed(1, 9)], B = [r.int(1, 6), r.signed(1, 9), r.signed(1, 9)];
            const d = A.map((x, i) => x - B[i]); if (!d[0] || !d[1] || !d[2]) return null;
            const ans = poly(d);
            return { q: "Subtract: (" + poly(A) + ") − (" + poly(B) + ")", a: ans,
                ch: choices(r, ans, [poly([d[0], A[1] + B[1], A[2] + B[2]]) /* subtracted only the first term */, poly(A.map((x, i) => x + B[i])) /* added instead */, poly([d[0], d[1], A[2] + B[2]]) /* forgot the last sign */]),
                st: ["Subtracting a polynomial subtracts every term: change the sign of each term in the second one.", "Then combine like terms."] };
        } },
    { id: "AlgI.7.g03", std: "Alg I.7", lvl: 1, name: "Multiply two binomials",
        make(r) {
            const p = r.signed(1, 9), q = r.signed(1, 9); if (p + q === 0) return null;
            const ans = poly([1, p + q, p * q]);
            return { q: "Multiply: " + bin(1, p) + bin(1, q), a: ans,
                ch: choices(r, ans, [poly([1, 0, p * q]) /* forgot the middle terms */, poly([1, p + q, p + q]) /* added the numbers for the last term */, poly([1, p * q, p + q]) /* swapped the last two */], [poly([1, p - q, p * q])]),
                st: ["Multiply each term of the first by each term of the second (4 products).", "Combine the two x terms."] };
        } },
    { id: "AlgI.7.g04", std: "Alg I.7", lvl: 2, name: "Multiply binomials with coefficients",
        make(r) {
            const a = r.int(2, 5), b = r.int(1, 4), p = r.signed(1, 7), q = r.signed(1, 7); if (a * q + b * p === 0 || a * p + b * q === a * q + b * p) return null;
            const ans = poly([a * b, a * q + b * p, p * q]);
            return { q: "Multiply: " + bin(a, p) + bin(b, q), a: ans,
                ch: choices(r, ans, [poly([a * b, 0, p * q]) /* forgot the middle terms */, poly([a * b, a * p + b * q, p * q]) /* paired the wrong terms */, poly([a + b, a * q + b * p, p * q]) /* added the x coefficients */]),
                st: ["Firsts, outers, inners, lasts: " + (a === 1 ? "" : a) + "x · " + (b === 1 ? "" : b) + "x, then the two cross products, then " + S(p) + " · " + S(q) + ".", "Add the two cross products for the x term."] };
        } },
    { id: "AlgI.7.g05", std: "Alg I.7", lvl: 2, name: "Square a binomial",
        make(r) {
            const a = r.pick([1, 1, 2, 3]), k = r.signed(1, 9);
            const ans = poly([a * a, 2 * a * k, k * k]);
            return { q: "Multiply: " + bin(a, k) + "²", a: ans,
                ch: choices(r, ans, [poly([a * a, 0, k * k]) /* squared each term only */, poly([a * a, a * k, k * k]) /* forgot to double the middle */, poly([a * a, 2 * a * k, -k * k]) /* the last sign */], [poly([a, 2 * a * k, k * k])]),
                st: ["Write it as " + bin(a, k) + bin(a, k) + " and multiply every pair.", "The middle term comes twice."] };
        } },
    { id: "AlgI.7.g06", std: "Alg I.7", lvl: 1, name: "Multiply a monomial by a polynomial",
        make(r) {
            const g = r.int(2, 6), e = r.int(1, 2), T = [r.int(1, 5), r.signed(1, 9), r.signed(1, 9)];
            const M = g + "x" + (e > 1 ? sup(e) : ""), shift = (cs) => cs.concat(Array(e).fill(0));
            const ans = poly(shift(T.map((c) => g * c)));
            return { q: "Multiply: " + M + "(" + poly(T) + ")", a: ans,
                ch: choices(r, ans, [poly(T.map((c) => g * c)) /* multiplied the numbers only, kept the powers */, poly(shift([g * T[0], 0, 0]).map((c, i, arr) => c + (i === arr.length - 2 ? T[1] : 0) + (i === arr.length - 1 ? T[2] : 0))) /* multiplied only the first term */, poly([g * T[0]].concat(Array(e).fill(0)).concat([0, 0]).map((c, i, arr) => c + (i === arr.length - 2 ? g * T[1] : 0) + (i === arr.length - 1 ? g * T[2] : 0))) /* x only on the first term */]),
                st: ["Multiply " + M + " by each term inside the parentheses.", "Multiply the numbers, and add the powers of x."] };
        } },
    { id: "AlgI.7.g07", std: "Alg I.7", lvl: 3, name: "Is a product of polynomials a polynomial?",
        make(r) {
            const a = r.int(1, 9), b = r.int(2, 5), c = r.signed(1, 9);
            const full = poly([b, c, a * b, a * c]), ans = "A polynomial: " + full;
            return { q: "Is (x² + " + a + ")(" + xp(c).replace("x", b + "x") + ") a polynomial? Multiply it out to decide.", a: ans,
                ch: choices(r, ans, ["A polynomial: " + poly([b, 0, 0, a * c]) /* multiplied only firsts and lasts */, "Not a polynomial: a product still has parentheses" /* closure: products of polynomials are polynomials */, "Not a polynomial: x² times x makes x³"]),
                st: ["Polynomials are closed under multiplication: multiply every pair of terms.", "x² · " + b + "x, x² · " + (c < 0 ? "(" + S(c) + ")" : S(c)) + ", " + a + " · " + b + "x, " + a + " · " + (c < 0 ? "(" + S(c) + ")" : S(c)) + "."] };
        } },
];
