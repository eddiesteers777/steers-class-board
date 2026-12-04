/* ==========================================
   Anchor Board — Fresh numbers templates, Algebra I standards taught in 8th Accelerated (pure; checked by
   tools/fresh/fresh.test.mjs). Dec 4, 2026, Phase 1: Alg I.11 (equations and inequalities in one variable, extended to
   absolute value, quadratic and exponential contexts) and Alg I.13 (constraints and systems, viable or not).
   Levels: 1 on-ramp, 2 on level, 3 stretch (ACAP: interpret, viable or not, multi-step — not bigger numbers).
========================================== */
import { F, cmp, frac, choices, coef, lin, cash } from "./freshCore.js?v=2";

const I = (n) => F(n), S = (n) => frac(I(n));
const FLIP = { ">": "<", "<": ">", "≥": "≤", "≤": "≥" };
const pt = (x, y) => "(" + S(x) + ", " + S(y) + ")";
/** ax + by = c written plainly: 3x − 2y = 7 */
const two = (a, b, c, u = "x", v = "y") => coef(I(a), u) + (b < 0 ? " − " : " + ") + coef(I(Math.abs(b)), v) + " = " + S(c);

export const TEMPLATES = [
    /* ===== Alg I.11 ===== */
    { id: "AlgI.11.g01", std: "Alg I.11", lvl: 1, name: "Solve an inequality with x on both sides",
        make(r) {
            const a = r.signed(1, 9), c = r.signed(1, 9); if (a === c) return null;
            const x = r.signed(1, 10), b = r.signed(1, 15), op = r.pick([">", "<", "≥", "≤"]), d = (a - c) * x + b;
            if (Math.abs(d) > 80) return null; // level 1: keep the numbers small
            const k = a - c, res = k > 0 ? op : FLIP[op], ans = "x " + res + " " + S(x);
            return { q: "Solve: " + lin(I(a), I(b)) + " " + op + " " + lin(I(c), I(d)), a: ans,
                ch: choices(r, ans, ["x " + FLIP[res] + " " + S(x) /* flipped wrong */, "x " + res + " " + S(-x) /* sign of the number */, "x " + FLIP[res] + " " + S(-x)]),
                st: ["Get the x terms on one side and the numbers on the other: " + coef(I(k)) + " " + op + " " + S(d - b) + ".", "Divide by " + S(k) + "." + (k < 0 ? " Dividing by a negative flips the sign." : " Dividing by a positive keeps the sign.")] };
        } },
    { id: "AlgI.11.g02", std: "Alg I.11", lvl: 2, name: "Compound inequality",
        make(r) {
            const p = r.int(2, 6), q = r.signed(1, 12), lo = r.signed(0, 8) - 4, hi = lo + r.int(2, 9), A = p * lo + q, B = p * hi + q;
            const l = r.pick(["≤", "<"]), h = r.pick(["≤", "<"]), ans = S(lo) + " " + l + " x " + h + " " + S(hi);
            const w = (a, b) => frac(a) + " " + l + " x " + h + " " + frac(b);
            return { q: "Solve: " + S(A) + " " + l + " " + lin(I(p), I(q)) + " " + h + " " + S(B), a: ans,
                ch: choices(r, ans, [cmp(F(A - q, p), I(B)) < 0 ? w(F(A - q, p), I(B)) : null /* only did the left part */, w(F(A + q, p), F(B + q, p)) /* added instead of subtracting */, w(F(A, p), F(B, p)) /* divided first, forgot the number */], [w(I(lo - 1), I(hi + 1))]),
                st: ["Do the same thing to all three parts. " + (q > 0 ? "Subtract " + q : "Add " + -q) + ": " + S(A - q) + " " + l + " " + coef(I(p)) + " " + h + " " + S(B - q) + ".", "Divide all three parts by " + p + "."] };
        } },
    { id: "AlgI.11.g03", std: "Alg I.11", lvl: 2, name: "Which equation or inequality models the story?",
        make(r) {
            const pickForm = r.next();
            if (pickForm < 1 / 3) {   // Dec 4 blind check: a third story, an "at most" budget
                const j = r.pick([20, 25, 30, 40, 50]), k = r.pick([4, 5, 6, 8, 10]), B = j + k * r.int(4, 15);
                const ans = j + " + " + k + "v ≤ " + B;
                return { q: "A pool membership costs §" + j + " to join plus §" + k + " per visit. Ana can spend at most §" + B + ". Which inequality shows the number of visits v she can afford?", a: ans,
                    ch: choices(r, ans, [j + " + " + k + "v ≥ " + B /* at most is not at least */, j + "v + " + k + " ≤ " + B /* swapped */, k + "(v + " + j + ") ≤ " + B /* the fee multiplied too */]),
                    st: ["Start with the join fee, then add " + k + " for each of the v visits: " + j + " + " + k + "v.", "\"At most\" means less than or equal to: ≤."] };
            }
            if (pickForm < 2 / 3) {
                const s = r.int(20, 150), w = r.int(5, 40), t = s + w * r.int(3, 15);
                const ans = s + " + " + w + "n ≥ " + t;
                return { q: "Kai has §" + s + " saved and adds §" + w + " each week. He wants at least §" + t + ". Which inequality shows the number of weeks n that works?", a: ans,
                    ch: choices(r, ans, [s + " + " + w + "n ≤ " + t /* at least is not at most */, w + " + " + s + "n ≥ " + t /* swapped the start and the rate */, s + "n + " + w + "n ≥ " + t]),
                    st: ["Start with what he has, then add " + w + " for each of the n weeks: " + s + " + " + w + "n.", "\"At least\" means greater than or equal to: ≥."] };
            }
            const f = r.pick([5, 6, 7, 8]), rr = r.pick([2, 3, 4]), miles = r.int(3, 20), t = f + rr * miles;
            const ans = f + " + " + rr + "m = " + t;
            return { q: "A taxi charges §" + f + " to start plus §" + rr + " per mile. A ride costs §" + t + ". Which equation finds the number of miles m?", a: ans,
                ch: choices(r, ans, [f + "m + " + rr + " = " + t /* swapped */, rr + "(m + " + f + ") = " + t /* the fee multiplied too */, f + " + " + rr + " + m = " + t]),
                st: ["The start fee is paid once: " + f + ". Each mile adds " + rr + ": " + rr + "m.", "The total is the ride's cost, " + t + "."] };
        } },
    { id: "AlgI.11.g04", std: "Alg I.11", lvl: 3, name: "Absolute value equation: both answers",
        make(r) {
            const a = r.signed(1, 20), b = r.int(1, 18), lo = a - b, hi = a + b;
            const two2 = (m, n) => { const [p, q] = m < n ? [m, n] : [n, m]; return "x = " + S(p) + " or x = " + S(q); };
            const ans = two2(lo, hi);
            return { q: "Solve: |" + lin(I(1), I(-a)) + "| = " + b, a: ans,
                ch: choices(r, ans, ["x = " + S(hi) /* only the positive case */, two2(-a - b, -a + b) /* the sign of " + a + " */, two2(b - a, b + a)], ["x = " + S(lo)]),
                st: ["The inside is " + b + " away from 0, so it is " + b + " or −" + b + ".", "Solve both: " + lin(I(1), I(-a)) + " = " + b + " and " + lin(I(1), I(-a)) + " = −" + b + "."] };
        } },
    { id: "AlgI.11.g05", std: "Alg I.11", lvl: 3, name: "Area story with a quadratic (is the answer viable?)",
        make(r) {
            const w = r.int(2, 12), k = r.int(1, 8), A = w * (w + k), unit = r.pick(["m", "ft", "yd"]);
            const u = (n) => S(n) + " " + unit, ans = u(w);
            const thing = r.pick(["garden", "poster", "patio", "rug", "mural"]);
            return { q: "A rectangular " + thing + " is " + k + " " + unit + " longer than it is wide. Its area is " + A + " square " + unit + ". How wide is it?", a: ans,
                ch: choices(r, ans, [u(-(w + k)) /* the other solution: a length can't be negative */, u(w + k) /* that's the length */, u(Math.floor(Math.sqrt(A)) === w ? w + 2 : Math.floor(Math.sqrt(A)))], [u(w - 1), u(w + 3)]),
                st: ["Let w be the width. The length is w + " + k + ", so w(w + " + k + ") = " + A + ".", "Solve: w² + " + k + "w − " + A + " = 0. Factor and keep only the answer that makes sense for a width."] };
        } },
    { id: "AlgI.11.g06", std: "Alg I.11", lvl: 3, name: "Growth story: when does it first pass a number?",
        make(r) {
            const v = r.pick([50, 100, 120, 150, 200, 250, 300, 400, 500]), k = r.pick([2, 3]), n = r.int(3, k === 2 ? 9 : 6);
            const lo = v * k ** (n - 1), hi = v * k ** n, N = Math.round((lo + (hi - lo) * (0.3 + 0.4 * r.next())) / 50) * 50;
            if (N <= lo || N >= hi) return null;
            const word = k === 2 ? "doubles" : "triples", [what, unit, units] = r.pick([["A video has " + v + " views today. Each day, its number of views " + word + ".", "day", "days"], ["A science club starts with " + v + " bacteria. Each hour, the number " + word + ".", "hour", "hours"]]);
            const D = (m) => m + " " + (m === 1 ? unit : units), ans = D(n), linear = Math.ceil((N - v) / (v * (k - 1)));
            return { q: what + " After how many " + units + " will it first be more than " + N.toLocaleString("en-US") + "?", a: ans,
                ch: choices(r, ans, [D(n - 1) /* not over yet */, D(n + 1), linear <= n + 3 ? D(linear) : null /* added the same amount each time */], [D(n + 2), n > 2 ? D(n - 2) : null]),
                st: ["Make a table: start at " + v + " and multiply by " + k + " each " + unit + ".", "Find the first " + unit + " count where the number is more than " + N.toLocaleString("en-US") + ". (" + v + " · " + k + "ⁿ > " + N + ")"] };
        } },

    /* ===== Alg I.13 ===== */
    { id: "AlgI.13.g01", std: "Alg I.13", lvl: 1, name: "Which point solves the system of inequalities?",
        make(r) {
            const m1 = r.signed(1, 3), b1 = r.signed(0, 5), m2 = r.signed(1, 3), b2 = r.signed(0, 6); if (m1 === m2) return null;
            const o1 = r.pick([">", "≥"]), o2 = r.pick(["<", "≤"]);
            const ok1 = (x, y) => (o1 === ">" ? y > m1 * x + b1 : y >= m1 * x + b1), ok2 = (x, y) => (o2 === "<" ? y < m2 * x + b2 : y <= m2 * x + b2);
            const pts = []; for (let x = -5; x <= 5; x++) for (let y = -8; y <= 8; y++) pts.push([x, y]);
            const both = r.shuffle(pts.filter(([x, y]) => ok1(x, y) && ok2(x, y))), only1 = r.shuffle(pts.filter(([x, y]) => ok1(x, y) && !ok2(x, y))), only2 = r.shuffle(pts.filter(([x, y]) => !ok1(x, y) && ok2(x, y))), none = r.shuffle(pts.filter(([x, y]) => !ok1(x, y) && !ok2(x, y)));
            if (!both.length || !only1.length || !only2.length) return null;
            const ans = pt(...both[0]);
            return { q: "Which point is a solution of the system y " + o1 + " " + lin(I(m1), I(b1)) + " and y " + o2 + " " + lin(I(m2), I(b2)) + "?", a: ans,
                ch: choices(r, ans, [pt(...only1[0]) /* works in the first only */, pt(...only2[0]) /* works in the second only */, none.length ? pt(...none[0]) : pt(...only1[1])], [pt(...(only1[1] || only2[1] || [9, 9]))]),
                st: ["Put the point's x and y into the first inequality. Is it true?", "A solution of a system must make BOTH inequalities true."] };
        } },
    { id: "AlgI.13.g02", std: "Alg I.13", lvl: 2, name: "Solve a system by substitution",
        make(r) {
            const x = r.signed(0, 8), y = r.signed(0, 8), m = r.signed(1, 4), b = y - m * x, a = r.signed(1, 5), c = r.signed(1, 5), d = a * x + c * y;
            if (a + c * m === 0 || x === y) return null;
            const ans = pt(x, y);
            return { q: "Solve the system: y = " + lin(I(m), I(b)) + " and " + two(a, c, d) + ". Give the solution as (x, y).", a: ans,
                ch: choices(r, ans, [pt(y, x) /* swapped x and y */, pt(x + 1, y + m) /* works in the first only */, pt(x, -y)], [pt(-x, y), pt(-x, -y)]),
                st: ["The first equation says what y is. Put " + lin(I(m), I(b)) + " in for y in the second equation.", "Solve for x, then put x back into y = " + lin(I(m), I(b)) + "."] };
        } },
    { id: "AlgI.13.g03", std: "Alg I.13", lvl: 2, name: "Solve a system by elimination",
        make(r) {
            const x = r.signed(0, 8), y = r.signed(0, 8), a = r.signed(1, 5), b = r.int(1, 5), d = r.signed(1, 5), c = a * x + b * y, e = d * x - b * y;
            if (a + d === 0 || x === y) return null;
            const ans = pt(x, y);
            return { q: "Solve the system: " + two(a, b, c) + " and " + two(d, -b, e) + ". Give the solution as (x, y).", a: ans,
                ch: choices(r, ans, [pt(y, x) /* swapped */, pt(x, -y) /* sign slip finding y */, pt(-x, y)], [pt(x + 1, y), pt(-x, -y)]),
                st: ["Add the two equations: the y terms cancel. " + coef(I(a + d)) + " = " + S(c + e) + ".", "Solve for x, then put it into either equation to find y."] };
        } },
    { id: "AlgI.13.g04", std: "Alg I.13", lvl: 2, name: "Write the constraint",
        make(r) {
            if (r.next() < 0.5) {
                const a = r.pick([8, 10, 12, 15, 20]), b = r.pick([3, 4, 5, 6, 7]), T = r.pick([60, 80, 100, 120, 150]);
                const ans = a + "s + " + b + "h ≤ " + T;
                return { q: "You can spend at most §" + T + " on shirts (§" + a + " each) and hats (§" + b + " each). Let s be the number of shirts and h the number of hats. Which inequality shows this?", a: ans,
                    ch: choices(r, ans, [a + "s + " + b + "h ≥ " + T /* at most is ≤ */, b + "s + " + a + "h ≤ " + T /* swapped the prices */, "s + h ≤ " + T /* counted items, not dollars */]),
                    st: ["Shirts cost " + a + " each: " + a + "s. Hats cost " + b + " each: " + b + "h.", "\"At most\" means the total is less than or equal to " + T + "."] };
            }
            const a = r.pick([5, 10, 15, 20]), b = r.pick([25, 30, 40, 50]), T = r.pick([200, 250, 300, 400]);
            const ans = a + "q + " + b + "p ≥ " + T;
            return { q: "In a class, quizzes are worth " + a + " points and projects are worth " + b + " points. You need at least " + T + " points. Let q be the number of quizzes and p the number of projects. Which inequality shows this?", a: ans,
                ch: choices(r, ans, [a + "q + " + b + "p ≤ " + T /* at least is ≥ */, b + "q + " + a + "p ≥ " + T /* swapped */, "q + p ≥ " + T]),
                st: ["Each quiz adds " + a + ": " + a + "q. Each project adds " + b + ": " + b + "p.", "\"At least\" means the total is greater than or equal to " + T + "."] };
        } },
    { id: "AlgI.13.g05", std: "Alg I.13", lvl: 3, name: "Viable or not viable?",
        make(r) {
            const a = r.pick([6, 8, 10, 12, 15]), b = r.pick([3, 4, 5]), T = r.pick([60, 75, 80, 90, 100]);
            const buy = (s, h) => s + (s === 1 ? " shirt" : " shirts") + " and " + h + (h === 1 ? " hat" : " hats");
            const ok = []; for (let s = 1; s <= 12; s++) for (let h = 1; h <= 20; h++) if (a * s + b * h <= T && a * s + b * h >= T - 2 * b) ok.push([s, h]);
            const over = []; for (let s = 1; s <= 12; s++) for (let h = 1; h <= 20; h++) if (a * s + b * h > T && a * s + b * h <= T + 3 * b) over.push([s, h]);
            if (!ok.length || over.length < 2) return null;
            // no two choices with the same two numbers swapped ("3 shirts and 7 hats" / "7 shirts and 3 hats"): too easy to misread
            const pair = ([s, h]) => Math.min(s, h) + "," + Math.max(s, h), [s0, h0] = r.pick(ok), used = new Set([pair([s0, h0])]);
            const fresh = over.filter((p) => !used.has(pair(p))); if (fresh.length < 2) return null;
            const [s1, h1] = r.pick(fresh); used.add(pair([s1, h1]));
            const rest = fresh.filter((p) => !used.has(pair(p))); if (!rest.length) return null;
            const [s2, h2] = r.pick(rest);
            const half = (s0 - 1) + ".5 shirts and " + h0 + (h0 === 1 ? " hat" : " hats");   // costs less, but half a shirt can't be bought
            const ans = buy(s0, h0);
            return { q: "Shirts cost §" + a + " and hats cost §" + b + ". With a §" + T + " budget, the constraint is " + a + "s + " + b + "h ≤ " + T + ", where s is the number of shirts and h the number of hats. Which purchase is viable?", a: ans,
                ch: choices(r, ans, [half, buy(s1, h1) /* over budget */, buy(s2, h2)]),
                st: ["Put each choice into " + a + "s + " + b + "h. Is the total " + T + " or less?", "It also has to make sense: you can only buy whole shirts and hats."] };
        } },
    { id: "AlgI.13.g06", std: "Alg I.13", lvl: 3, name: "Ticket story: solve the system",
        make(r) {
            const A = r.pick([8, 10, 12, 15]), K = r.pick([4, 5, 6, 7]), ad = r.int(10, 80), kid = r.int(10, 80); if (A === K) return null;
            const N = ad + kid, T = A * ad + K * kid, ans = ad + " adult tickets";
            return { q: "A school play sold " + N + " tickets for §" + T.toLocaleString("en-US") + ". Adult tickets cost §" + A + " and student tickets cost §" + K + ". How many adult tickets were sold?", a: ans,
                ch: choices(r, ans, [kid + " adult tickets" /* that's the student count */, Math.round(N / 2) + " adult tickets" /* half */, Math.floor(T / A) + " adult tickets" /* all the money on adults */], [(ad + 1) + " adult tickets"]),
                st: ["Two equations: a + s = " + N + " (tickets) and " + A + "a + " + K + "s = " + T + " (money).", "Solve the first for s and substitute, or multiply the first by " + K + " and subtract."] };
        } },
];
