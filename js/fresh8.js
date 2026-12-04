/* ==========================================
   Anchor Board — Fresh numbers templates, 8th grade (pure; checked by tools/fresh/fresh.test.mjs, which solves every
   problem a second, separate way). Dec 4, 2026, Phase 1: 8.11 (multi-step linear equations; parts a and b).
   Levels: 1 on-ramp, 2 on level, 3 stretch (ACAP: error-fix, interpret, multi-step — not bigger numbers).
========================================== */
import { F, add, sub, mul, div, neg, abs, eq, isInt, frac, decimal, num, choices, coef, lin, cash } from "./freshCore.js?v=2";

const I = (n) => F(n), S = (n) => frac(I(n)), X = (f) => "x = " + frac(f);
const NAMES = ["Jaylen", "Maya", "Luis", "Kara", "Devin", "Ana", "Theo", "Rosa", "Malik", "Ivy"];
/** x = n for a whole-number wrong answer, else null: when the answer is a whole number, a fraction choice would give it away. */
const W = (f) => (isInt(f) ? X(f) : null);
const Xq = (n, d = 1) => (d === 0 || n % d !== 0 ? null : X(F(n, d)));

export const TEMPLATES = [
    { id: "8.11.g01", std: "8.11", lvl: 1, name: "Variables on both sides",
        make(r) {
            const a = r.signed(2, 9), c = r.signed(1, 9); if (a === c || (a < 0 && c < 0)) return null;
            const x = r.signed(1, 10), b = r.signed(1, 20), d = a * x + b - c * x; if (Math.abs(d) > 80) return null; // level 1: small numbers
            const ans = X(I(x));
            return { q: "Solve: " + lin(I(a), I(b)) + " = " + lin(I(c), I(d)), a: ans,
                ch: choices(r, ans, [Xq(d + b, a - c) /* moved the number without changing its sign */, Xq(d - b, a + c) /* added the x terms */, X(I(-x))], [X(I(x + 1)), Xq(d, a - c), X(I(x - 2)), X(I(x + 3))]),
                st: ["Get the x terms on one side: " + (c > 0 ? "subtract " + coef(I(c)) : "add " + coef(I(-c))) + " on both sides. Now it's " + lin(I(a - c), I(b)) + " = " + S(d) + ".", (b > 0 ? "Subtract " + b : "Add " + -b) + " on both sides, then divide by " + S(a - c) + "."] };
        } },
    { id: "8.11.g02", std: "8.11", lvl: 2, name: "Distribute and combine like terms",
        make(r) {
            const a = r.int(2, 6), b = r.signed(1, 9), c = r.signed(1, 6); if (a + c === 0) return null;
            const x = r.signed(1, 10), d = a * (x + b) + c * x;
            const ans = X(I(x));
            return { q: "Solve: " + a + "(" + lin(I(1), I(b)) + ")" + (c < 0 ? " − " : " + ") + coef(I(Math.abs(c))) + " = " + S(d), a: ans,
                ch: choices(r, ans, [Xq(d - b, a + c) /* multiplied only the x */, Xq(d - a * b, a - c) /* sign of the x term */, X(I(-x))], [Xq(d + a * b, a + c), X(I(x - 1)), X(I(x + 2)), X(I(x - 3))]),
                st: ["Distribute the " + a + ": " + lin(I(a), I(a * b)) + (c < 0 ? " − " : " + ") + coef(I(Math.abs(c))) + " = " + S(d) + ".", "Combine like terms: " + lin(I(a + c), I(a * b)) + " = " + S(d) + ". Then undo the number and divide."] };
        } },
    { id: "8.11.g03", std: "8.11", lvl: 2, name: "Fraction or decimal coefficients",
        make(r) {
            const x = I(r.signed(1, 10));
            if (r.next() < 0.5) {   // {1/m}(mux + mv) = cx + e
                const m = r.int(2, 5), u = r.int(1, 4), c = r.signed(1, 5), v = r.signed(1, 6); if (u === c) return null;
                const e = add(mul(I(u - c), x), I(v)), ans = X(x);
                return { q: "Solve: {1/" + m + "}(" + lin(I(m * u), I(m * v)) + ") = " + lin(I(c), e), a: ans,
                    ch: choices(r, ans, [W(div(sub(e, I(m * v)), I(u - c))) /* multiplied only the first term */, W(div(add(e, I(v)), I(u - c))) /* sign */, X(neg(x))], [W(div(sub(e, I(v)), I(u + c))), X(add(x, I(2))), X(sub(x, I(1))), X(add(x, I(3)))]),
                    st: ["Multiply {1/" + m + "} by both terms inside: " + lin(I(u), I(v)) + " = " + lin(I(c), e) + ".", "Get the x terms on one side, then the numbers on the other, then divide."] };
            }
            const p = F(r.int(1, 20), 10), c = F(r.int(1, 20), 10); if (eq(p, c)) return null;
            const q = F(r.signed(1, 50), 10), e = add(mul(sub(p, c), x), q), D = { decimal: true }, ans = X(x);
            if (!decimal(e)) return null;
            return { q: "Solve: " + lin(p, q, "x", D) + " = " + lin(c, e, "x", D), a: ans,
                ch: choices(r, ans, [W(div(add(e, q), sub(p, c))) /* sign of the number */, W(div(sub(e, q), add(p, c))) /* added the x terms */, X(neg(x))], [X(mul(x, I(10))), X(add(x, I(2))), X(sub(x, I(1)))]),
                st: ["Multiply every term by 10 to clear the decimals (or work with them as they are).", "Get the x terms on one side and the numbers on the other, then divide."] };
        } },
    { id: "8.11.g04", std: "8.11", part: "a", lvl: 2, name: "One, none, or infinitely many solutions",
        make(r) {
            const kind = r.pick(["one", "none", "many"]), a = r.int(2, 6), b = r.signed(1, 8);
            let q, x = null, left = 0;
            if (kind === "one") { const c = r.int(1, 9); if (c === a) return null; x = r.signed(1, 8); const d = a * (x + b) - c * x; q = a + "(" + lin(I(1), I(b)) + ") = " + lin(I(c), I(d)); }
            else if (kind === "none") { const d = r.signed(1, 20); if (d === a * b) return null; left = d - a * b; q = a + "(" + lin(I(1), I(b)) + ") = " + lin(I(a), I(d)); }
            else { const c = r.signed(1, 5); if (a + c === 0) return null; q = a + "(" + lin(I(1), I(b)) + ")" + (c < 0 ? " − " : " + ") + coef(I(Math.abs(c))) + " = " + lin(I(a + c), I(a * b)); }
            const ONE = (n) => "One solution: x = " + S(n), ans = kind === "one" ? ONE(x) : kind === "none" ? "No solution" : "Infinitely many solutions";
            // Dec 4 blind check: wrong "one solution" choices that come from real slips, not always x = 0
            const wrongs = kind === "one" ? ["No solution", "Infinitely many solutions", ONE(-x)]
                : kind === "none" ? ["Infinitely many solutions", ONE(left) /* the leftover number taken as x */, ONE(-b)]
                : ["No solution", ONE(0) /* "0 = 0, so x = 0" */, ONE(-b)];
            return { q: "How many solutions does " + q + " have?", a: ans, ch: choices(r, ans, wrongs, [ONE(x == null ? b : x + 1), ONE(b + 1)]),
                st: ["Distribute and simplify each side as far as you can.", "Same x terms on both sides? If the numbers match too (like 5 = 5), every x works. If they don't (like 5 = 8), no x works. Otherwise solve for x."] };
        } },
    { id: "8.11.g05", std: "8.11", lvl: 3, name: "Find and fix the mistake (distributing)",
        make(r) {
            const a = r.int(2, 6), c = a - 1, b = r.signed(2, 9), x = r.signed(1, 12), e = (a - c) * x + a * b, who = r.pick(NAMES);
            const his = e - b, right = x, slip = e + a * b;   // his: a·x + b (didn't multiply b); slip: right idea, wrong sign
            if (his === right) return null;
            const why = ". The " + a + " multiplies both x and " + S(b) + ".";
            const ans = "x = " + S(right) + why;
            return { q: who + " solved " + a + "(" + lin(I(1), I(b)) + ") = " + lin(I(c), I(e)) + ". The first step was " + lin(I(a), I(b)) + " = " + lin(I(c), I(e)) + ", so x = " + S(his) + ". What is the correct solution, and what went wrong?", a: ans,
                ch: choices(r, ans, ["x = " + S(his) + ". Nothing went wrong: the work is correct.", "x = " + S(slip) + why /* sign slip */, (e - a * b) % (a + c) === 0 ? "x = " + S((e - a * b) / (a + c)) + why : null /* added the x terms instead of subtracting */], ["x = " + S(-right) + why, "x = " + S(right + 1) + why]),
                st: ["Distribute to every term in the parentheses: " + a + " × x and " + a + " × " + (b < 0 ? "(" + S(b) + ")" : S(b)) + ".", "Then subtract " + coef(I(c)) + " on both sides and undo the number."] };
        } },
    { id: "8.11.g06", std: "8.11", part: "b", lvl: 3, name: "Two plans: when do they cost the same?",
        make(r) {
            const r2 = r.int(10, 30), r1 = r2 + r.int(2, 15), m = r.int(2, 12), f1 = r.int(5, 40), f2 = f1 + (r1 - r2) * m;
            if (f2 > 300) return null;
            const cost = f1 + r1 * m, plan = r.pick([["gym", "month", "months"], ["phone plan", "month", "months"], ["streaming bundle", "month", "months"], ["dance studio", "class", "classes"]]);
            const A = (k, c) => k + " " + (k === 1 ? plan[1] : plan[2]) + ", " + cash(I(c)) + " each";
            const ans = A(m, cost);
            const m2 = (f2 + f1) % (r1 - r2) === 0 ? (f2 + f1) / (r1 - r2) : m + 1;
            return { q: "Plan A for a " + plan[0] + " costs " + cash(I(f1)) + " to join plus " + cash(I(r1)) + " a " + plan[1] + ". Plan B costs " + cash(I(f2)) + " to join plus " + cash(I(r2)) + " a " + plan[1] + ". After how many " + plan[2] + " do they cost the same, and what does each cost then?", a: ans,
                ch: choices(r, ans, [A(m, r1 * m) /* left out the join fee */, A(m2, f1 + r1 * m2) /* added the fees */, A(m, f2 + r1 * m) /* mixed the plans */], [A(m + 1, f1 + r1 * (m + 1))]),
                st: ["Write each plan's cost: " + f1 + " + " + r1 + "n and " + f2 + " + " + r2 + "n. Set them equal.", "Solve for n, then put n back into either plan to find the cost. Both plans should give the same number."] };
        } },
];
