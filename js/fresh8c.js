/* ==========================================
   Anchor Board — Fresh numbers templates, 8th grade Phase 7A part 2 (pure; checked by tools/fresh/fresh.test.mjs with
   the second solvers in tools/fresh/solve-fresh8c.mjs). Dec 4, 2026: 8.12 (systems by substitution; graphing waits for
   Phase 7B), 8.14 (evaluate functions), 8.16 (build a linear function), 8.27 (distance between points), 8.28 (unknown
   side of a right triangle), 8.30 (volume of cylinders, cones, spheres).
   Levels: 1 on-ramp, 2 on level, 3 stretch (ACAP: interpret, error-fix, multi-step — not bigger numbers).
   make(r) returns { q, a, ch, st } or null to try other numbers. The wrong choices are real mistakes, named beside each.
========================================== */
import { F, add, sub, mul, div, neg, abs, isInt, frac, decimal, num, term, choices, coef, lin } from "./freshCore.js?v=2";

const I = (n) => F(n), S = (n) => frac(I(n));
const NAMES = ["Jaylen", "Maya", "Luis", "Kara", "Devin", "Ana", "Theo", "Rosa", "Malik", "Ivy"];
const pt = (x, y) => "(" + S(x) + ", " + S(y) + ")";
/** ax + by = c written plainly: 3x − 2y = 7 */
const two = (a, b, c, u = "x", v = "y") => coef(I(a), u) + (b < 0 ? " − " : " + ") + coef(I(Math.abs(b)), v) + " = " + S(c);
/** A whole number from a fraction, or null (that wrong choice is skipped). */
const whole = (f) => (isInt(f) ? f.n : null);
const ptOr = (x, y) => (x == null || y == null ? null : pt(x, y));
/** One decimal place, rounded (√ of a whole number that isn't a perfect square never sits exactly on a 5). */
const tenth = (v) => (Math.round(v * 10) / 10).toFixed(1);
const isSquare = (n) => n >= 0 && Number.isInteger(Math.sqrt(n));
/** No square factor bigger than 1 (√n can't be simplified, so "√n" is the only exact way to write it in 8th grade). */
const squareFree = (n) => { for (let k = 2; k * k <= n; k++) if (n % (k * k) === 0) return false; return n > 1; };
const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20], [7, 24, 25], [15, 20, 25]];
const PI = F(314, 100);
/** A decimal for the answer, or null when it repeats (the template tries other numbers). */
const dec = (f) => decimal(f);
/** A wrong decimal: exact if it ends, else rounded to the hundredth like a calculator answer copied down. */
const decW = (f) => decimal(f) ?? (Math.round((f.n / f.d) * 100) / 100).toString();

export const TEMPLATES = [
    /* ===== 8.12: systems by substitution ===== */
    { id: "8.12.g01", std: "8.12", lvl: 1, name: "Substitute y = kx",
        make(r) {
            const x = r.int(1, 10), m = r.int(2, 6), y = m * x, a = r.int(1, 5), d = a * x + y; if (d > 100) return null;   // Dec 4 blind check: more variety (a repeat turned up in 3 draws)
            const ans = pt(x, y), xm = (d - m) % a === 0 ? (d - m) / a : null;   // put in k for y instead of kx
            return { q: "Solve by substitution: y = " + coef(I(m)) + " and " + two(a, 1, d) + ". Give the solution as (x, y).", a: ans,
                ch: choices(r, ans, [pt(y, x) /* swapped x and y */, ptOr(xm, xm == null ? null : m * xm) /* put in k for y, not kx */, pt(x, d) /* stopped at the total */], [pt(x + 1, m * (x + 1)), pt(-x, -y), pt(x, x + m)]),
                st: ["The first equation says y is " + coef(I(m)) + ". Put " + coef(I(m)) + " in for y in the second equation.", "Combine the x terms and solve for x. Then find y from y = " + coef(I(m)) + "."] };
        } },
    { id: "8.12.g02", std: "8.12", lvl: 1, name: "Two equations solved for y",
        make(r) {
            const x = r.signed(0, 6), m1 = r.signed(1, 5), m2 = r.signed(1, 5); if (m1 === m2) return null;
            const b1 = r.signed(0, 9), y = m1 * x + b1, b2 = y - m2 * x; if (Math.abs(b2) > 20 || b1 === b2) return null;
            const ans = pt(x, y), xs = (b2 + b1) % (m1 - m2) === 0 ? (b2 + b1) / (m1 - m2) : null;   // moved b1 without changing its sign
            return { q: "Solve by substitution: y = " + lin(I(m1), I(b1)) + " and y = " + lin(I(m2), I(b2)) + ". Give the solution as (x, y).", a: ans,
                ch: choices(r, ans, [pt(y, x) /* swapped x and y */, ptOr(xs, xs == null ? null : m1 * xs + b1) /* sign of the number when moving it */, pt(-x, y)], [pt(x, -y), pt(x + 1, y + m1), pt(-x, -y)]),
                st: ["Both equations say what y is, so set them equal: " + lin(I(m1), I(b1)) + " = " + lin(I(m2), I(b2)) + ".", "Solve for x, then put x into either equation to find y."] };
        } },
    { id: "8.12.g03", std: "8.12", lvl: 2, name: "Substitute an expression for x",
        make(r) {
            const y = r.signed(0, 7), p = r.signed(1, 4), q = r.signed(1, 9), x = p * y + q, a = r.signed(1, 5), c = r.signed(1, 5);
            if (a * p + c === 0 || x === y || Math.abs(x) > 30) return null;
            const d = a * x + c * y, ans = pt(x, y);
            const yb = (d - q) % (a * p + c) === 0 ? (d - q) / (a * p + c) : null;   // multiplied only p·y by a
            return { q: "Solve by substitution: x = " + lin(I(p), I(q), "y") + " and " + two(a, c, d) + ". Give the solution as (x, y).", a: ans,
                ch: choices(r, ans, [pt(y, x) /* swapped x and y */, ptOr(yb == null ? null : p * yb + q, yb) /* a times only the y term */, pt(-x, -y)], [pt(x, -y), pt(-x, y), pt(x + p, y + 1)]),
                st: ["Put " + lin(I(p), I(q), "y") + " in for x: " + S(a) + "(" + lin(I(p), I(q), "y") + ")" + (c < 0 ? " − " : " + ") + coef(I(Math.abs(c)), "y") + " = " + S(d) + ".", "Distribute, combine the y terms and solve for y. Then find x from the first equation."] };
        } },
    { id: "8.12.g04", std: "8.12", part: "a", lvl: 2, name: "One, none, or infinitely many solutions",
        make(r) {
            const kind = r.pick(["one", "none", "many"]), m = r.signed(1, 5), b = r.signed(1, 9);
            let second, x = null, y = null;
            if (kind === "one") { const m2 = r.signed(1, 5); if (m2 === m) return null; x = r.signed(0, 5); y = m * x + b; const b2 = y - m2 * x; second = "y = " + lin(I(m2), I(b2)); }
            else if (kind === "none") { const b2 = r.signed(1, 9); if (b2 === b) return null; second = "y = " + lin(I(m), I(b2)); }
            else { const k = r.pick([2, 3, -2, -3]); second = two(-m * k, k, k * b); }
            const ONE = (u, v) => "One solution: " + pt(u, v), ans = kind === "one" ? ONE(x, y) : kind === "none" ? "No solution" : "Infinitely many solutions";
            const wrongs = kind === "one" ? ["No solution", "Infinitely many solutions", ONE(y, x) /* swapped */]
                : kind === "none" ? ["Infinitely many solutions" /* same slope, so "the same line" */, ONE(0, b) /* the first y-intercept */, "One solution: (0, 0)"]
                : ["No solution" /* "they look different" */, ONE(0, b) /* the y-intercept */, "One solution: (0, 0)"];
            return { q: "How many solutions does the system y = " + lin(I(m), I(b)) + " and " + second + " have?", a: ans, ch: choices(r, ans, wrongs, [ONE(1, m + b), ONE(-1, b - m)]),
                st: ["Put " + lin(I(m), I(b)) + " in for y in the second equation and simplify.", "If the x's cancel and you get something true (like 6 = 6), every point on the line works. Something false (like 6 = 2) means none do. Otherwise solve for x."] };
        } },
    { id: "8.12.g05", std: "8.12", part: "b", lvl: 3, name: "When are they equal? (candles or tanks)",
        make(r) {
            const kind = r.pick(["candle", "tank"]), t = r.int(2, 9);
            if (kind === "candle") {
                const rb = r.int(1, 3), ra = rb + r.int(1, 3), hb = r.int(8, 20), ha = hb + (ra - rb) * t, H = ha - ra * t;
                if (H < 2 || ha > 60) return null;
                const A = (k, h) => (h > 0 && k > 1 ? k + " hours, " + h + " cm" : null), ta = (ha - hb) % (ra + rb) === 0 ? (ha - hb) / (ra + rb) : null;
                const ans = A(t, H);
                return { q: "Candle A is " + ha + " cm tall and burns " + ra + " cm each hour. Candle B is " + hb + " cm tall and burns " + rb + " cm each hour. They are lit at the same time. After how many hours are they the same height, and how tall are they then?", a: ans,
                    ch: choices(r, ans, [A(t, ha + ra * t) /* added the burning instead of subtracting */, ta && ta !== t ? A(ta, ha - ra * ta) : null /* added the rates */, A(t, ha - rb * t) /* mixed the candles */], [A(t + 1, ha - ra * (t + 1)), A(t, hb)]),
                    st: ["Write each height after h hours: " + ha + " − " + ra + "h and " + hb + " − " + rb + "h. Set them equal.", "Solve for h, then put h back into either expression. Both should give the same height."] };
            }
            const rb = r.int(2, 6), ra = rb + r.int(1, 5), gb = r.int(20, 80), ga = gb - (ra - rb) * t, G = ga + ra * t;
            if (ga < 5) return null;
            const A = (k, g) => (g > 0 && k > 1 ? k + " minutes, " + g + " gallons" : null), ta = (gb - ga) % (ra + rb) === 0 ? (gb - ga) / (ra + rb) : null;
            const ans = A(t, G);
            return { q: "Tank A has " + ga + " gallons and fills at " + ra + " gallons each minute. Tank B has " + gb + " gallons and fills at " + rb + " gallons each minute. They start filling at the same time. After how many minutes do they hold the same amount, and how much is in each?", a: ans,
                ch: choices(r, ans, [A(t, ga - ra * t) /* subtracted instead of adding */, ta && ta !== t ? A(ta, ga + ra * ta) : null /* added the rates */, A(t, ga + rb * t) /* mixed the tanks */], [A(t + 1, ga + ra * (t + 1)), A(t, gb)]),
                st: ["Write each amount after m minutes: " + ga + " + " + ra + "m and " + gb + " + " + rb + "m. Set them equal.", "Solve for m, then put m back into either expression. Both should give the same amount."] };
        } },
    { id: "8.12.g06", std: "8.12", part: "b", lvl: 3, name: "What does the solution mean? (two gyms)",
        make(r) {
            const kind = r.pick(["none", "many", "one"]), m = r.int(10, 40), b1 = r.int(1, 12) * 5;
            let q2, ans, wrongs;
            if (kind === "none") {
                const b2 = b1 + r.signed(1, 6) * 5; if (b2 <= 0) return null;
                const d = Math.abs(b2 - b1), more = b2 > b1 ? "B" : "A", less = more === "A" ? "B" : "A";
                q2 = "y = " + lin(I(m), I(b2));
                ans = "No solution: Gym " + more + " always costs §" + d + " more";
                wrongs = ["No solution: Gym " + less + " always costs §" + d + " more" /* backwards */, "Infinitely many solutions: they always cost the same" /* same rate */, "One solution: they cost the same after " + d + " months" /* the gap taken as x */];
            } else if (kind === "many") {
                const k = r.pick([2, 3]); q2 = k + "y = " + lin(I(k * m), I(k * b1));
                ans = "Infinitely many solutions: they always cost the same";
                wrongs = ["No solution: they never cost the same" /* the equations look different */, "No solution: Gym B costs " + k + " times as much" /* read the " + k + "y" as the cost */, "One solution: they cost the same after " + k + " months"];
            } else {
                const m2 = m + r.signed(1, 5) * 2, t = r.int(2, 12), b2 = b1 + (m - m2) * t; if (b2 <= 0 || m2 <= 0) return null;
                const C = b1 + m * t; q2 = "y = " + lin(I(m2), I(b2));
                ans = "One solution: both cost §" + C + " after " + t + " months";
                wrongs = ["One solution: both cost §" + t + " after " + C + " months" /* swapped what x and y mean */, "No solution: they never cost the same", "One solution: both cost §" + (b1 + m2 * t) + " after " + t + " months" /* wrong plan's rate */];
            }
            const who = r.pick(NAMES);
            return { q: "Gym A costs y = " + lin(I(m), I(b1)) + " dollars for x months. Gym B costs " + q2 + ". " + who + " solves the system by substitution. What does the result mean?", a: ans, ch: choices(r, ans, wrongs),
                st: ["Get y alone in Gym B's equation if it isn't already, then put one cost in for y in the other.", "Same rate and same start: always equal. Same rate, different start: never equal. Different rates: solve for x (the months) and find y (the cost)."] };
        } },

    /* ===== 8.14: evaluate functions ===== */
    { id: "8.14.g01", std: "8.14", lvl: 1, name: "Evaluate a linear function",
        make(r) {
            const f = r.pick(["f", "g", "h"]), a = r.signed(2, 9), b = r.signed(1, 12), k = r.signed(1, 8), v = a * k + b, ans = S(v);
            return { q: "If " + f + "(x) = " + lin(I(a), I(b)) + ", what is " + f + "(" + S(k) + ")?", a: ans,
                ch: choices(r, ans, [S(-a * k + b) /* sign of the input */, S(a + k + b) /* added a instead of multiplying */, S(a * k - b) /* sign of the number */], [S(v + 1), S(-v), S(v - 2)]),
                st: ["Replace x with " + term(I(k)) + ": " + S(a) + " × " + term(I(k)) + (b < 0 ? " − " : " + ") + Math.abs(b) + ".", "Multiply first, then add or subtract."] };
        } },
    { id: "8.14.g02", std: "8.14", lvl: 1, name: "Evaluate a function with x²",
        make(r) {
            const f = r.pick(["f", "g", "h"]), a = r.pick([1, 1, 2, 3]), c = r.signed(1, 12), k = -r.int(2, 7), v = a * k * k + c, ans = S(v);
            return { q: "If " + f + "(x) = " + coef(I(a)) + "²" + (c < 0 ? " − " : " + ") + Math.abs(c) + ", what is " + f + "(" + S(k) + ")?", a: ans,
                ch: choices(r, ans, [S(-a * k * k + c) /* (−k)² taken as negative */, S(a * 2 * k + c) /* doubled instead of squared */, S(a * k * k - c) /* sign of the number */], [S(v + 2), S(-v)]),
                st: ["Replace x with (" + S(k) + "). Square first: (" + S(k) + ")² is positive.", (a === 1 ? "" : "Multiply by " + a + ", then ") + (c < 0 ? "subtract " + Math.abs(c) : "add " + c) + "."] };
        } },
    { id: "8.14.g03", std: "8.14", lvl: 2, name: "Evaluate with a fraction coefficient",
        make(r) {
            const f = r.pick(["f", "g", "h"]), qd = r.pick([2, 3, 4, 5]), pn = r.signed(1, qd * 2), c = I(r.signed(1, 10)); if (F(pn, qd).d !== qd) return null;
            const m = F(pn, qd), k = r.next() < 0.75 ? I(r.signed(1, 4) * qd) : I(r.signed(1, 9)), v = add(mul(m, k), c), ans = frac(v);
            return { q: "If " + f + "(x) = " + lin(m, c) + ", what is " + f + "(" + frac(k) + ")?", a: ans,
                ch: choices(r, ans, [frac(sub(mul(m, k), c)) /* sign of the number */, frac(add(mul(I(pn), k), c)) /* forgot to divide by " + qd + " */, frac(add(mul(div(I(1), m), k), c)) /* flipped the fraction */], [frac(add(mul(neg(m), k), c)), frac(add(v, I(1)))]),
                st: ["Replace x with " + term(k) + " and multiply: " + frac(m) + " × " + term(k) + ".", "Then " + (c.n < 0 ? "subtract " + frac(abs(c)) : "add " + frac(c)) + ". Simplify."] };
        } },
    { id: "8.14.g04", std: "8.14", lvl: 2, name: "Outputs for a list of inputs",
        make(r) {
            const a = r.signed(2, 6), b = r.signed(1, 9), xs = r.shuffle([-3, -2, -1, 0, 1, 2, 3, 4]).slice(0, 3).sort((u, w) => u - w);
            const L = (fn) => xs.map((x) => S(fn(x))).join(", "), ans = L((x) => a * x + b);
            return { q: "The rule is y = " + lin(I(a), I(b)) + ". What are the outputs for x = " + S(xs[0]) + ", " + S(xs[1]) + ", and " + S(xs[2]) + ", in order?", a: ans,
                ch: choices(r, ans, [L((x) => a * x - b) /* sign of the number */, L((x) => a * Math.abs(x) + b) /* dropped the negative signs */, L((x) => a + x + b) /* added instead of multiplying */], [L((x) => -a * x + b), L((x) => a * x + b + 1)]),
                st: ["Put each x into the rule one at a time.", "Multiply by " + S(a) + " first, then " + (b < 0 ? "subtract " + Math.abs(b) : "add " + b) + ". Keep them in the same order as the inputs."] };
        } },
    { id: "8.14.g05", std: "8.14", lvl: 3, name: "Which input gives this output?",
        make(r) {
            const f = r.pick(["f", "g", "h"]), a = r.signed(2, 8), b = r.signed(1, 15), x = r.signed(1, 10), T = a * x + b, ans = "x = " + S(x);
            const xs = (T + b) % a === 0 ? (T + b) / a : null;
            return { q: "If " + f + "(x) = " + lin(I(a), I(b)) + ", for what value of x does " + f + "(x) = " + S(T) + "?", a: ans,
                ch: choices(r, ans, ["x = " + S(a * T + b) /* put the output in as the input */, xs == null ? null : "x = " + S(xs) /* moved the number without changing its sign */, "x = " + S(-x)], ["x = " + S(x + 1), "x = " + S(x - 2), "x = " + S(T)]),
                st: ["The output is " + S(T) + ", so write " + lin(I(a), I(b)) + " = " + S(T) + ".", "Undo the number on both sides, then divide by " + S(a) + "."] };
        } },
    { id: "8.14.g06", std: "8.14", lvl: 3, name: "Find and fix the mistake (squaring a negative)",
        make(r) {
            const who = r.pick(NAMES), a = r.int(2, 4), c = r.signed(1, 12), k = r.int(3, 6), right = -a * k * k + c, his = a * k * k + c;
            const fx = "−" + a + "x²" + (c < 0 ? " − " : " + ") + Math.abs(c), cs = (c < 0 ? " − " : " + ") + Math.abs(c);
            const ans = S(right) + ": (−" + k + ")² is " + k * k + ", not −" + k * k + ".";
            return { q: who + " found h(−" + k + ") for h(x) = " + fx + ". The work: −" + a + "(−" + k + "²)" + cs + " = −" + a + "(−" + k * k + ")" + cs + " = " + S(his) + ". What is h(−" + k + "), and what went wrong?", a: ans,
                ch: choices(r, ans, [S(his) + ": the work is correct." /* missed the mistake */, S((a * k) ** 2 + c) + ": multiply −" + a + " by −" + k + " first, then square." /* order of operations */, S(-a * 2 * k + c) + ": (−" + k + ")² means −" + k + " × 2." /* doubled */], [S(-right) + ": square first, then multiply."]),
                st: ["Put (−" + k + ") in for x with its parentheses: −" + a + "(−" + k + ")²" + cs + ".", "Square first: (−" + k + ") × (−" + k + ") is positive. Then multiply by −" + a + " and " + (c < 0 ? "subtract " + Math.abs(c) : "add " + c) + "."] };
        } },

    /* ===== 8.16: build a linear function ===== */
    { id: "8.16.g01", std: "8.16", lvl: 1, name: "Write the function from a story",
        make(r) {
            const kind = r.pick(["taxi", "plant", "pool"]); let q, m, b;
            if (kind === "taxi") { b = r.int(2, 9); m = r.int(2, 5); if (m === b) return null; q = "A taxi charges §" + b + " plus §" + m + " per mile. Which function gives the cost y, in dollars, for a ride of x miles?"; }
            else if (kind === "plant") { b = r.int(3, 20); m = r.int(2, 6); q = "A plant is " + b + " cm tall and grows " + m + " cm each week. Which function gives its height y, in cm, after x weeks?"; }
            else { b = r.int(4, 14) * 10; m = -r.int(2, 9); q = "A fish tank holds " + b + " gallons and drains " + -m + " gallons each minute. Which function gives the gallons y left after x minutes?"; }
            const E = (u, w) => "y = " + lin(I(u), I(w)), ans = E(m, b);
            return { q, a: ans, ch: choices(r, ans, [E(b, m) /* swapped the start and the rate */, kind === "pool" ? E(-m, b) /* draining written as + */ : E(m, -b) /* sign of the start */, E(m + b, 0) /* added them into one rate */], [E(-m, -b), E(m, 0)]),
                st: ["The amount that changes each " + (kind === "taxi" ? "mile" : kind === "plant" ? "week" : "minute") + " is the rate: it goes with x.", "The amount at the start (x = 0) is the number added on." + (kind === "pool" ? " Draining makes the rate negative." : "")] };
        } },
    { id: "8.16.g02", std: "8.16", part: "a", lvl: 2, name: "Line through two points",
        make(r) {
            const m = r.signed(1, 5), b = r.signed(1, 9), x1 = r.signed(1, 6), x2 = x1 + r.int(1, 4), y1 = m * x1 + b, y2 = m * x2 + b;
            const E = (u, w) => "y = " + lin(u, w), ans = E(I(m), I(b)), inv = F(x2 - x1, y2 - y1);
            return { q: "A linear function passes through " + pt(x1, y1) + " and " + pt(x2, y2) + ". Which equation is it?", a: ans,
                ch: choices(r, ans, [E(I(m), I(y1)) /* used the first y as the starting value */, E(I(m), I(y1 + m * x1)) /* subtracted m·x1 the wrong way */, E(inv, sub(I(y1), mul(inv, I(x1)))) /* run over rise */], [E(I(-m), I(b)), E(I(m), I(-b))]),
                st: ["Slope: (" + S(y2) + " − " + term(I(y1)) + ") ÷ (" + S(x2) + " − " + term(I(x1)) + ").", "Put the slope and one point into y = mx + b and solve for b."] };
        } },
    { id: "8.16.g03", std: "8.16", part: "a", lvl: 2, name: "Function from a table",
        make(r) {
            const m = r.signed(1, 6), b = r.signed(0, 12), s = r.int(2, 3), x0 = r.int(0, 3) * (r.next() < 0.5 ? 1 : 2) + 1, xs = [0, 1, 2, 3].map((i) => x0 + i * s), ys = xs.map((x) => m * x + b);
            const E = (u, w) => "y = " + lin(I(u), I(w)), ans = E(m, b);
            return { q: "Which function matches the table? x = " + xs.join(", ") + " and y = " + ys.map(S).join(", ") + " (in order).", a: ans,
                ch: choices(r, ans, [E(m * s, ys[0] - m * s * x0) /* the change in y taken as the slope */, E(m, ys[0]) /* the first y taken as the start */, E(m, -b)], [E(-m, b), E(m * s, b)]),
                st: ["Slope: how much y changes ÷ how much x changes. x goes up by " + s + " each time.", "Use one pair and the slope in y = mx + b to find b (the y when x = 0)."] };
        } },
    { id: "8.16.g04", std: "8.16", part: "a", lvl: 2, name: "What do the slope and starting value mean?",
        make(r) {
            const who = r.pick(NAMES), kind = r.pick(["save", "tank", "plan"]), M = r.int(2, 40), B = r.int(5, 60) * 5, askM = r.next() < 0.5;
            if (M === B) return null;
            let eq, rate, init;
            if (kind === "save") { eq = "y = " + lin(I(M), I(B)) + " gives the dollars in " + who + "'s account after x weeks."; rate = (n) => who + " adds §" + n + " each week"; init = (n) => who + " started with §" + n; }
            else if (kind === "tank") { eq = "y = " + lin(I(-M), I(B)) + " gives the gallons of water in a tank after x minutes."; rate = (n) => "The tank loses " + n + " gallons each minute"; init = (n) => "The tank started with " + n + " gallons"; }
            else { eq = "y = " + lin(I(M), I(B)) + " gives the total cost of a phone plan after x months."; rate = (n) => "The plan costs §" + n + " each month"; init = (n) => "There is a §" + n + " start-up fee"; }
            const n = askM ? M : B, ans = askM ? rate(M) : init(B);
            return { q: eq + " What does the " + n + " mean?", a: ans,
                ch: choices(r, ans, askM ? [init(M) /* rate read as the start */, rate(B) /* the other number */, init(B)] : [rate(B) /* start read as the rate */, init(M) /* the other number */, rate(M)]),
                st: ["In y = mx + b, the number with x is the rate: how much y changes each time x goes up 1.", "The number on its own is the value when x = 0: the start."] };
        } },
    { id: "8.16.g05", std: "8.16", part: "a", lvl: 3, name: "Function from two readings in a story",
        make(r) {
            if (r.next() < 0.5) {   // candle burning down
                const rate = r.int(1, 4), H0 = r.int(12, 30), t1 = r.int(1, 3), t2 = t1 + r.int(2, 4), h1 = H0 - rate * t1, h2 = H0 - rate * t2; if (h2 < 2) return null;
                const E = (u, w) => "h = " + lin(I(u), I(w), "t"), ans = E(-rate, H0);
                return { q: "A candle burns down at a steady rate. It is " + h1 + " cm tall after " + t1 + (t1 === 1 ? " hour" : " hours") + " and " + h2 + " cm tall after " + t2 + " hours. Which function gives its height h after t hours?", a: ans,
                    ch: choices(r, ans, [E(rate, h1 - rate * t1) /* forgot the slope is negative */, E(-rate, h1) /* the first reading taken as the start */, E(-(h1 - h2), H0) /* the whole drop taken as the rate */], [E(-rate, h2), E(rate, H0)]),
                    st: ["Rate: (" + h2 + " − " + h1 + ") ÷ (" + t2 + " − " + t1 + "). It burns down, so the rate is negative.", "Work back to t = 0 to find the starting height: add the rate back " + t1 + " times."] };
            }
            const who = r.pick(NAMES), s = r.int(3, 12) * 5, A0 = r.int(2, 20) * 5, w1 = r.int(2, 4), w2 = w1 + r.int(2, 5), a1 = A0 + s * w1, a2 = A0 + s * w2;
            const E = (u, w) => "a = " + lin(I(u), I(w), "w"), ans = E(s, A0);
            return { q: "After " + w1 + " weeks, " + who + " has §" + a1 + " saved. After " + w2 + " weeks, " + who + " has §" + a2 + ". " + who + " saves the same amount each week. Which function gives the amount a after w weeks?", a: ans,
                ch: choices(r, ans, [E(s, a1) /* the first reading taken as the start */, E(a2 - a1, A0) /* the whole change taken as the rate */, a1 % w1 === 0 ? E(a1 / w1, 0) : null /* divided one reading by its weeks */], [E(s, -A0), E(A0, s)]),
                st: ["Rate: (" + a2 + " − " + a1 + ") ÷ (" + w2 + " − " + w1 + ") dollars each week.", "Work back to week 0: take the rate away " + w1 + " times from §" + a1 + "."] };
        } },
    { id: "8.16.g06", std: "8.16", part: "a", lvl: 3, name: "Find and fix the mistake (starting value)",
        make(r) {
            const who = r.pick(NAMES), m = r.signed(1, 5), b = r.signed(1, 9), x1 = r.int(1, 5), x2 = x1 + r.int(1, 4), y1 = m * x1 + b, y2 = m * x2 + b;
            if (y1 === b || y1 === m) return null;
            const E = (u, w) => "y = " + lin(I(u), I(w)), why = ". " + S(y1) + " is the y at x = " + x1 + ", not at x = 0.";
            const ans = E(m, b) + why;
            return { q: who + " says the line through " + pt(x1, y1) + " and " + pt(x2, y2) + " is " + E(m, y1) + ", because the slope is " + S(m) + " and it starts at " + S(y1) + ". What is the correct function, and what went wrong?", a: ans,
                ch: choices(r, ans, [E(m, y1) + ". Nothing went wrong: the work is correct.", E(y1, m) + why /* swapped slope and start */, E(m, -b) + why /* sign slip finding b */], [E(-m, b) + why]),
                st: ["The slope " + S(m) + " is right. The starting value is the y when x = 0.", "Go back from x = " + x1 + " to x = 0: take away the slope " + x1 + " time" + (x1 === 1 ? "" : "s") + " from " + S(y1) + "."] };
        } },

    /* ===== 8.27: distance between two points ===== */
    { id: "8.27.g01", std: "8.27", lvl: 1, name: "Distance between two points (whole number)",
        make(r) {
            const [a, b, c] = r.pick(TRIPLES.slice(0, 3)), flip = r.next() < 0.5, dx = (flip ? b : a) * r.sign(), dy = (flip ? a : b) * r.sign();
            const x1 = r.signed(0, 5), y1 = r.signed(0, 5), U = (n) => n + (n === 1 || n === "1" ? " unit" : " units"), ans = U(c);
            return { q: "What is the distance between " + pt(x1, y1) + " and " + pt(x1 + dx, y1 + dy) + "?", a: ans,
                ch: choices(r, ans, [U(a + b) /* added the legs */, U(c * c) /* forgot the square root */, U(Math.abs(b - a)) /* subtracted the legs */], [U(c + 1), U(a * b)]),
                st: ["Find how far apart the x's are and how far apart the y's are. Those are the legs of a right triangle.", "a² + b² = c². Find c by taking the square root."] };
        } },
    { id: "8.27.g02", std: "8.27", lvl: 2, name: "Straight-line distance on a map grid",
        make(r) {
            const [a, b, c] = r.pick(TRIPLES), flip = r.next() < 0.5, dx = (flip ? b : a) * r.sign(), dy = (flip ? a : b) * r.sign();
            const x1 = r.signed(1, 9), y1 = r.signed(1, 9), [p1, p2] = r.pick([["school", "park"], ["library", "pool"], ["fire station", "museum"], ["bus stop", "stadium"]]);
            const U = (n) => n + " miles", ans = U(c);
            return { q: "On a town map, each grid unit is 1 mile. The " + p1 + " is at " + pt(x1, y1) + " and the " + p2 + " is at " + pt(x1 + dx, y1 + dy) + ". How far apart are they in a straight line?", a: ans,
                ch: choices(r, ans, [U(a + b) /* walked along the grid */, U(c * c) /* forgot the square root */, U(Math.max(a, b)) /* used only the longer leg */], [U(c + 2), U(Math.abs(b - a))]),
                st: ["Horizontal leg: the difference of the x's. Vertical leg: the difference of the y's. Watch the negatives.", "Square both legs, add, and take the square root."] };
        } },
    { id: "8.27.g03", std: "8.27", lvl: 2, name: "Distance to the nearest tenth",
        make(r) {
            const a = r.int(1, 9), b = r.int(1, 9), s = a * a + b * b; if (isSquare(s)) return null;
            const dx = a * r.sign(), dy = b * r.sign(), x1 = r.signed(0, 6), y1 = r.signed(0, 6), U = (n) => n + (n === 1 || n === "1" ? " unit" : " units"), ans = U(tenth(Math.sqrt(s)));
            return { q: "What is the distance between " + pt(x1, y1) + " and " + pt(x1 + dx, y1 + dy) + ", to the nearest tenth?", a: ans,
                ch: choices(r, ans, [U(a + b) /* added the legs */, U(s) /* forgot the square root */, a !== b ? U(tenth(Math.sqrt(Math.abs(a * a - b * b)))) : null /* subtracted the squares */], [U(tenth(Math.sqrt(s) + 1)), U(tenth(Math.sqrt(s) - 1)), U(tenth((a + b) / 2))]),
                st: ["The legs are " + a + " and " + b + " (the differences of the x's and the y's).", "Add " + a + "² and " + b + "², take the square root, and round to one decimal place."] };
        } },
    { id: "8.27.g04", std: "8.27", lvl: 3, name: "Exact distance as a square root",
        make(r) {
            const a = r.int(1, 8), b = r.int(1, 8), s = a * a + b * b; if (!squareFree(s)) return null;
            const dx = a * r.sign(), dy = b * r.sign(), x1 = r.signed(0, 6), y1 = r.signed(0, 6), ans = "√" + s;
            const diff = Math.abs(a * a - b * b);
            return { q: "Find the exact distance between " + pt(x1, y1) + " and " + pt(x1 + dx, y1 + dy) + ". Write it as a square root.", a: ans,
                ch: choices(r, ans, ["√" + (a + b) /* added the legs before squaring */, diff > 1 && !isSquare(diff) ? "√" + diff : null /* subtracted the squares */, String(s) /* forgot the square root sign */], ["√" + (s + 2), "√" + (2 * s), "√" + (a * a + b)]),
                st: ["Legs: the difference of the x's and the difference of the y's.", "Square each leg and add. That sum goes under the square root sign."] };
        } },
    { id: "8.27.g05", std: "8.27", lvl: 3, name: "Walking the grid vs. a straight line (error-fix)",
        make(r) {
            const who = r.pick(NAMES), [a, b, c] = r.pick(TRIPLES), flip = r.next() < 0.5, dx = (flip ? b : a) * r.sign(), dy = (flip ? a : b) * r.sign();
            const x1 = r.signed(0, 6), y1 = r.signed(0, 6), U = (n) => n + (n === 1 || n === "1" ? " unit" : " units");
            const ans = U(c) + ": the straight line is the hypotenuse.";
            return { q: who + " says the distance from " + pt(x1, y1) + " to " + pt(x1 + dx, y1 + dy) + " is " + (a + b) + " units: " + Math.abs(dx) + " across plus " + Math.abs(dy) + " up or down. What is the straight-line distance, and why?", a: ans,
                ch: choices(r, ans, [U(a + b) + ": " + who + " is right, the moves add up." /* missed the mistake */, U(c * c) + ": " + a + "² + " + b + "² is the distance." /* no square root */, U(Math.abs(b - a)) + ": subtract the shorter move." /* subtracted */]),
                st: ["Walking across then up makes the two legs of a right triangle. The straight line is the third side.", "Use a² + b² = c² with the legs " + a + " and " + b + "."] };
        } },
    { id: "8.27.g06", std: "8.27", lvl: 2, name: "Which point is this far away?",
        make(r) {
            const [a, b, c] = r.pick(TRIPLES.slice(0, 5)), x0 = r.signed(0, 6), y0 = r.signed(0, 6), sx = r.sign(), sy = r.sign();
            const ans = pt(x0 + sx * a, y0 + sy * b);
            return { q: "Which point is exactly " + c + " units from " + pt(x0, y0) + "?", a: ans,
                ch: choices(r, ans, [pt(x0 + sx * c, y0 + sy * c) /* moved " + c + " both ways */, pt(x0 + sx * a, y0 + sy * c) /* used the distance as a leg */, pt(x0 + sx * (a + b), y0) /* the legs added on one line */], [pt(x0 + sx * a, y0 + sy * a), pt(x0 + sx * b, y0 + sy * c)]),
                st: ["For each point, find how far across and how far up or down it is from " + pt(x0, y0) + ".", "Check a² + b² against " + c + "² = " + c * c + "."] };
        } },

    /* ===== 8.28: unknown side of a right triangle ===== */
    { id: "8.28.g01", std: "8.28", lvl: 1, name: "Find the hypotenuse",
        make(r) {
            const [a0, b0, c0] = r.pick(TRIPLES.slice(0, 5)), k = r.int(1, 3), [a, b] = r.shuffle([a0 * k, b0 * k]), c = c0 * k, u = r.pick(["cm", "in", "ft", "m"]), U = (n) => n + " " + u, ans = U(c);
            return { q: "A right triangle has legs of " + a + " " + u + " and " + b + " " + u + ". How long is the hypotenuse?", a: ans,
                ch: choices(r, ans, [U(a + b) /* added the legs */, U(c * c) /* forgot the square root */, U(Math.abs(b - a)) /* subtracted */], [U(c + 1), U(a * b)]),
                st: ["a² + b² = c², where c is the hypotenuse: " + a + "² + " + b + "².", "Take the square root of the sum."] };
        } },
    { id: "8.28.g02", std: "8.28", lvl: 1, name: "Find a missing leg",
        make(r) {
            const [a, b, c] = r.pick(TRIPLES.slice(0, 6)), [k, o] = r.next() < 0.5 ? [a, b] : [b, a], u = r.pick(["cm", "in", "ft", "m"]), U = (n) => n + " " + u, ans = U(o);
            return { q: "A right triangle has a hypotenuse of " + c + " " + u + " and one leg of " + k + " " + u + ". How long is the other leg?", a: ans,
                ch: choices(r, ans, [U(c - k) /* subtracted the sides */, U(c * c - k * k) /* forgot the square root */, U(tenth(Math.sqrt(c * c + k * k))) /* added the squares */], [U(c + k), U(o + 1)]),
                st: ["The hypotenuse is the longest side: " + k + "² + b² = " + c + "².", "Subtract: " + c + "² − " + k + "². Then take the square root."] };
        } },
    { id: "8.28.g03", std: "8.28", lvl: 2, name: "Ladder against a wall (nearest tenth)",
        make(r) {
            const L = r.int(10, 25), d = r.int(2, 8), s = L * L - d * d; if (isSquare(s)) return null;
            const U = (n) => n + " feet", ans = U(tenth(Math.sqrt(s)));
            return { q: (L === 11 || L === 18 ? "An " : "A ") + L + "-foot ladder leans against a wall. Its base is " + d + " feet from the wall. How high up the wall does it reach, to the nearest tenth of a foot?", a: ans,
                ch: choices(r, ans, [U(tenth(Math.sqrt(L * L + d * d))) /* added the squares */, U(L - d) /* subtracted the sides */, U(s) /* forgot the square root */], [U(tenth(Math.sqrt(s) - 1)), U(L)]),
                st: ["The ladder is the hypotenuse. The wall and the ground are the legs.", "Height² = " + L + "² − " + d + "². Take the square root and round to one decimal place."] };
        } },
    { id: "8.28.g04", std: "8.28", lvl: 2, name: "Diagonal of a rectangle (nearest tenth)",
        make(r) {
            const kind = r.pick(["tv", "garden", "field"]); let w, h, u, q;
            if (kind === "tv") { w = r.int(16, 60); h = Math.round(w * 9 / 16) + r.int(-1, 1); u = "inches"; q = "A TV screen is " + w + " inches wide and " + h + " inches tall. How long is its diagonal, to the nearest tenth of an inch?"; }
            else if (kind === "garden") { h = r.int(3, 15); w = h + r.int(1, 8); u = "feet"; q = "A rectangular garden is " + w + " feet long and " + h + " feet wide. A path runs corner to corner. How long is the path, to the nearest tenth of a foot?"; }
            else { w = r.int(50, 110); h = r.int(30, 70); u = "meters"; q = "A practice field is " + w + " meters long and " + h + " meters wide. How far is it from one corner to the opposite corner, to the nearest tenth of a meter?"; }
            const s = w * w + h * h; if (isSquare(s) || w === h) return null;
            const U = (n) => n + " " + u, ans = U(tenth(Math.sqrt(s)));
            return { q, a: ans, ch: choices(r, ans, [U(w + h) /* added the sides */, U(tenth(Math.sqrt(Math.abs(w * w - h * h)))) /* subtracted the squares */, U(s) /* forgot the square root */], [U(tenth(Math.sqrt(s) + 1))]),
                st: ["The diagonal cuts the rectangle into two right triangles. The length and width are the legs.", "Diagonal² = " + w + "² + " + h + "². Take the square root and round to one decimal place."] };
        } },
    { id: "8.28.g05", std: "8.28", lvl: 3, name: "How much shorter is the shortcut?",
        make(r) {
            const who = r.pick(NAMES), [a0, b0, c0] = r.pick(TRIPLES), k = r.int(1, 6), a = a0 * k, b = b0 * k, c = c0 * k; if (c > 200) return null;
            const U = (n) => n + " meters", ans = U(a + b - c);
            return { q: "A rectangular park is " + a + " meters long and " + b + " meters wide. " + who + " walks diagonally across it instead of along two sides. How many fewer meters does " + who + " walk?", a: ans,
                ch: choices(r, ans, [U(c) /* gave the diagonal, not the difference */, U(a + b) /* gave the walk around */, U(Math.abs(b - a)) /* subtracted the sides */], [U(a + b - c + k), U(2 * c - a - b)]),
                st: ["Along two sides: " + a + " + " + b + " meters. Across: the diagonal, from a² + b² = c².", "Subtract the diagonal from the walk along the sides."] };
        } },
    { id: "8.28.g06", std: "8.28", lvl: 3, name: "Find and fix the mistake (which side is the hypotenuse)",
        make(r) {
            const who = r.pick(NAMES), [a, b, c] = r.pick(TRIPLES.slice(0, 5)), [k, o] = r.next() < 0.5 ? [a, b] : [b, a], s = k * k + c * c;
            const ans = o + ": " + c + " is the hypotenuse, so subtract " + k + "² from " + c + "².";
            return { q: "A right triangle has a hypotenuse of " + c + " and a leg of " + k + ". " + who + " wrote " + k + "² + " + c + "² = " + s + ", so the other leg is √" + s + " ≈ " + tenth(Math.sqrt(s)) + ". What is the other leg, and what went wrong?", a: ans,
                ch: choices(r, ans, [tenth(Math.sqrt(s)) + ": the work is correct." /* missed the mistake */, (c - k) + ": subtract the sides, not the squares." /* subtracted sides */, (c * c - k * k) + ": subtract the squares; that's the leg." /* no square root */]),
                st: ["The hypotenuse is the longest side, across from the right angle. It goes alone on one side: a² + b² = c².", "So the leg² = " + c + "² − " + k + "². Then take the square root."] };
        } },

    /* ===== 8.30: volume of cylinders, cones, spheres ===== */
    { id: "8.30.g01", std: "8.30", lvl: 1, name: "Volume of a cylinder (3.14 for π)",
        make(r) {
            const rad = r.int(1, 6), h = r.int(2, 12), u = r.pick(["cm", "in", "m"]), U = (f) => dec(f) + " " + u + "³";
            const ans = U(mul(PI, I(rad * rad * h)));
            return { q: "A cylinder has a radius of " + rad + " " + u + " and a height of " + h + " " + u + ". What is its volume? Use 3.14 for π.", a: ans,
                ch: choices(r, ans, [U(mul(PI, I(2 * rad * h))) /* 2r instead of r² */, U(mul(PI, I(rad * h))) /* forgot to square */, U(mul(PI, I(4 * rad * rad * h))) /* doubled the radius */], [U(mul(PI, I(rad * rad))), U(mul(PI, I(rad * rad * (h + 1))))]),
                st: ["V = πr²h: the area of the circle base times the height.", "Square the radius first: " + rad + "² = " + rad * rad + ". Then multiply by 3.14 and by " + h + "."] };
        } },
    { id: "8.30.g02", std: "8.30", lvl: 1, name: "Volume in terms of π (diameter given)",
        make(r) {
            const rad = r.int(1, 7), d = 2 * rad, h = r.int(2, 12), u = r.pick(["cm", "in", "ft"]), U = (n) => (n === 1 ? "" : n) + "π " + u + "³", ans = U(rad * rad * h);
            const shape = r.pick(["can of soup", "water tank", "candle", "drum"]);
            return { q: "A " + shape + " is a cylinder with a diameter of " + d + " " + u + " and a height of " + h + " " + u + ". What is its volume? Leave your answer in terms of π.", a: ans,
                ch: choices(r, ans, [U(d * d * h) /* used the diameter as the radius */, U(d * h) /* d × h, forgot the square */, U(rad * h) /* forgot to square */], [U(rad * rad), U(2 * rad * rad * h)]),
                st: ["The radius is half the diameter: " + d + " ÷ 2 = " + rad + ".", "V = πr²h. Multiply r² by the height and keep π as π."] };
        } },
    { id: "8.30.g03", std: "8.30", lvl: 2, name: "Volume of a cone (3.14 for π)",
        make(r) {
            const rad = r.int(1, 9), h = r.int(2, 15); if ((rad * rad * h) % 3 !== 0) return null;
            const useD = r.next() < 0.4, u = r.pick(["cm", "in", "m"]), U = (f) => { const s = dec(f); return s == null ? null : s + " " + u + "³"; }, UW = (f) => decW(f) + " " + u + "³";
            const base = mul(PI, I(rad * rad * h)), ans = U(div(base, I(3)));
            return { q: "A cone has a " + (useD ? "diameter of " + 2 * rad : "radius of " + rad) + " " + u + " and a height of " + h + " " + u + ". What is its volume? Use 3.14 for π.", a: ans,
                ch: choices(r, ans, [U(base) /* forgot the {1/3} */, UW(div(base, I(2))) /* divided by 2, not 3 */, useD ? U(div(mul(PI, I(4 * rad * rad * h)), I(3))) /* used the diameter */ : UW(div(mul(PI, I(rad * h)), I(3))) /* forgot to square */], [UW(div(mul(PI, I(rad * rad * (h + 1))), I(3)))]),
                st: [(useD ? "The radius is half the diameter. " : "") + "V = {1/3}πr²h: one third of the cylinder with the same base and height.", "Square the radius, multiply by 3.14 and the height, then divide by 3."] };
        } },
    { id: "8.30.g04", std: "8.30", lvl: 2, name: "Volume of a sphere",
        make(r) {
            const thing = r.pick(["ball", "globe", "gumball", "ornament"]), u = r.pick(["cm", "in"]);
            if (r.next() < 0.5) {   // 3.14 for π, radius a multiple of 3 so the {4/3} comes out exactly
                const rad = r.pick([3, 6, 9, 12]), useD = r.next() < 0.4, U = (f) => dec(f) + " " + u + "³", UW = (f) => decW(f) + " " + u + "³";
                const ans = U(mul(F(4, 3), mul(PI, I(rad ** 3))));
                return { q: (/^[aeiou]/.test(thing) ? "An " : "A ") + thing + " is a sphere with a " + (useD ? "diameter of " + 2 * rad : "radius of " + rad) + " " + u + ". What is its volume? Use 3.14 for π.", a: ans,
                    ch: choices(r, ans, [U(mul(PI, I(4 * rad * rad))) /* 4πr², the surface area */, U(mul(PI, I(rad ** 3))) /* forgot the {4/3} */, useD ? UW(mul(F(4, 3), mul(PI, I(8 * rad ** 3)))) /* used the diameter */ : U(mul(F(4, 3), mul(PI, I(rad * rad)))) /* r² instead of r³ */], [UW(mul(F(4, 3), mul(PI, I(3 * rad))))]),
                    st: [(useD ? "The radius is half the diameter. " : "") + "V = {4/3}πr³: cube the radius (r × r × r).", "Multiply r³ by 3.14, then by {4/3} (multiply by 4, divide by 3)."] };
            }
            const rad = r.int(1, 10), P = (f) => (eq1(f) ? "" : frac(f, { mixed: false })) + "π " + u + "³", ans = P(F(4 * rad ** 3, 3));
            return { q: (/^[aeiou]/.test(thing) ? "An " : "A ") + thing + " is a sphere with a radius of " + rad + " " + u + ". What is its volume? Leave your answer in terms of π.", a: ans,
                ch: choices(r, ans, [P(I(4 * rad * rad)) /* surface area */, P(I(rad ** 3)) /* forgot the {4/3} */, P(F(4 * rad * rad, 3)) /* r² instead of r³ */], [P(F(32 * rad ** 3, 3)), P(F(rad ** 3, 3))]),
                st: ["V = {4/3}πr³. Cube the radius: " + rad + " × " + rad + " × " + rad + ".", "Multiply by 4 and divide by 3. Keep π as π."] };
        } },
    { id: "8.30.g05", std: "8.30", lvl: 3, name: "How many cone buckets fill the tank?",
        make(r) {
            const who = r.pick(NAMES), R = r.int(4, 15), H = r.int(10, 40), rb = r.int(2, 5), hb = r.int(4, 12);
            const ratio = F(3 * R * R * H, rb * rb * hb); if (isInt(ratio)) return null;
            const up = (f) => Math.ceil(f.n / f.d), n = up(ratio); if (n < 4 || n > 300) return null;
            const B = (k) => k + " buckets", ans = B(n);
            return { q: "A cylinder-shaped tank has a radius of " + R + " cm and a height of " + H + " cm. " + who + " fills it with a cone-shaped bucket that has a radius of " + rb + " cm and a height of " + hb + " cm. How many buckets does it take to fill the tank? (A last bucket that is only partly used still counts.)", a: ans,
                ch: choices(r, ans, [B(Math.floor(ratio.n / ratio.d)) /* rounded down: tank not full */, B(up(div(ratio, I(3)))) /* forgot the cone's {1/3} */, B(up(F(3 * R * H, rb * hb))) /* forgot to square the radii */], [B(n + 1), B(up(mul(ratio, I(3))))]),
                st: ["Tank: πR²H. Bucket: {1/3}πr²h. π is in both, so it cancels when you divide.", "Divide the tank's volume by one bucket's volume. If it isn't a whole number, one more bucket is needed to finish."] };
        } },
    { id: "8.30.g06", std: "8.30", lvl: 3, maxNum: 6000, name: "Find the height from the volume",
        make(r) {
            const rad = r.int(2, 9), h = r.int(2, 20), u = r.pick(["cm", "in"]), U = (s) => s + " " + u;
            if (r.next() < 0.5) {   // 3.14 for π
                const V = mul(PI, I(rad * rad * h)), ans = U(String(h));
                return { q: "A cylinder has a volume of " + dec(V) + " " + u + "³ and a radius of " + rad + " " + u + ". What is its height? Use 3.14 for π.", a: ans,
                    ch: choices(r, ans, [U(decW(div(V, mul(PI, I(rad))))) /* forgot to square the radius */, U(decW(div(V, mul(PI, I(2 * rad))))) /* 2r instead of r² */, U(decW(div(V, I(rad * rad)))) /* forgot π */], [U(String(h + 1))]),
                    st: ["V = πr²h, so h = V ÷ (πr²).", "Find 3.14 × " + rad + "² first, then divide the volume by it."] };
            }
            const ans = U(String(h)), Vk = rad * rad * h;
            return { q: "A cylinder has a volume of " + Vk + "π " + u + "³ and a radius of " + rad + " " + u + ". What is its height?", a: ans,
                ch: choices(r, ans, [U(num(F(Vk, rad))) /* forgot to square the radius */, U(num(F(Vk, 2 * rad))) /* 2r instead of r² */, U(num(F(Vk * 3, rad * rad))) /* used the cone formula */], [U(String(h + 1)), U(String(Vk))]),
                st: ["V = πr²h. The π on both sides cancels: " + Vk + " = " + rad + "² × h.", "Divide " + Vk + " by " + rad * rad + "."] };
        } },
];

function eq1(f) { return f.n === 1 && f.d === 1; }
