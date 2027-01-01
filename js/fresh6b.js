/* ==========================================
   Anchor Board — Fresh numbers templates, 6th grade: 6.15–6.23, 6.26–6.28.
   Pure; checked by tools/fresh/fresh.test.mjs with the separate solvers in tools/fresh/solve-fresh6b.mjs.
   Levels: 1 on-ramp, 2 on level, 3 stretch (ACAP: unfamiliar context, multi-step, error-fix — not bigger numbers).
========================================== */
import { F, frac, choices, lin, coef } from "./freshCore.js?v=2";

const NAMES = ["Ava", "Ben", "Mia", "Lee", "Zoe", "Kai", "Ana", "Eli", "Ivy", "Sam"];
const I = (n) => F(n), S = (n) => frac(I(n)), SF = (n, d) => frac(F(n, d));
const cu = (s) => s + (s === "1" ? " cubic unit" : " cubic units");
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sorted = (xs) => xs.slice().sort((a, b) => a - b);
const median = (xs) => { const s = sorted(xs), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const mode = (xs) => { const c = {}; xs.forEach((x) => (c[x] = (c[x] || 0) + 1)); const m = Math.max(...Object.values(c)); const ks = Object.keys(c).filter((k) => c[k] === m).map(Number); return ks.length === 1 ? ks[0] : null; };

export const TEMPLATES = [
    /* ===== 6.15: write, read, and evaluate expressions ===== */
    { id: "6.15.g01", std: "6.15", lvl: 1, name: "Evaluate an expression with one letter",
        make(r) {
            const a = r.int(2, 9), b = r.int(1, 12), x = r.int(2, 8), ans = String(a * x + b);
            return { q: "Evaluate " + lin(I(a), I(b)) + " when x = " + x + ".", a: ans,
                ch: choices(r, ans, [String(a + x + b) /* added all */, String(a * (x + b)) /* added first */, String(a * x)], [String(a * x + b + 1), String(a * x - b)]),
                st: ["Put " + x + " in for x.", "Multiply first, then add."] };
        } },
    { id: "6.15.g02", std: "6.15", lvl: 1, name: "Write an expression from words",
        make(r) {
            const a = r.int(2, 8), b = r.int(1, 9), ans = lin(I(a), I(b), "n");
            return { q: "Write an expression for " + a + " times a number n, plus " + b + ".", a: ans,
                ch: choices(r, ans, [a + " + n + " + b, lin(I(a), I(-b), "n"), coef(I(a + b), "n")]),
                st: ["\"Times a number n\" means " + a + "n.", "\"Plus " + b + "\" adds " + b + "."] };
        } },
    { id: "6.15.g03", std: "6.15", lvl: 2, name: "Evaluate a two-letter expression",
        make(r) {
            const a = r.int(2, 6), b = r.int(2, 6), x = r.int(2, 7), y = r.int(1, 6), ans = String(a * x + b * y);
            return { q: "Evaluate " + a + "x + " + b + "y when x = " + x + " and y = " + y + ".", a: ans,
                ch: choices(r, ans, [String(a + x + b + y), String(a * x + y), String((a + b) * (x + y))], [String(a * x), String(b * y)]),
                st: ["Replace x with " + x + " and y with " + y + ".", "Multiply each term, then add."] };
        } },
    { id: "6.15.g04", std: "6.15", lvl: 2, name: "Read an expression in a story",
        make(r) {
            const a = r.int(3, 8), b = r.int(2, 9), ans = lin(I(a), I(b), "t");
            return { q: "A taxi charges §" + a + " per mile plus a §" + b + " fee. Which expression gives the cost for t miles?", a: ans,
                ch: choices(r, ans, [a + " + t + " + b, lin(I(b), I(a), "t") /* swapped rate and fee */, coef(I(a), "t")]),
                st: ["The cost that changes with miles is " + a + "t.", "The fee " + b + " is added once."] };
        } },
    { id: "6.15.g05", std: "6.15", lvl: 3, name: "Find the mistake when evaluating",
        make(r) {
            const who = r.pick(NAMES), a = r.int(3, 7), b = r.int(2, 8), x = r.int(3, 6), right = a * x + b, wrong = a * (x + b);
            const ans = who + " added before multiplying. The value is " + right + ".";
            return { q: who + " evaluates " + lin(I(a), I(b)) + " at x = " + x + " and gets " + wrong + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The value is " + (a + x + b) + ".", "The value is " + a * x + "."]),
                st: ["Put " + x + " in for x: " + a + " × " + x + " + " + b + ".", "Multiply first. Do not add " + b + " to x before multiplying."] };
        } },
    { id: "6.15.g06", std: "6.15", lvl: 3, name: "Which expression matches the story?",
        make(r) {
            const a = r.int(2, 6), b = r.int(3, 9), ans = "p + " + a + " − " + b;
            return { q: "Zoe has p points. She gains " + a + " points, then loses " + b + " points. Which expression gives her score?", a: ans,
                ch: choices(r, ans, ["p + " + a + " + " + b /* added the loss */, a + "p − " + b, "p − " + a + " − " + b]),
                st: ["Start with p.", "Add the " + a + " points she gains, then subtract the " + b + " points she loses."] };
        } },

    /* ===== 6.16: equivalent expressions from properties ===== */
    { id: "6.16.g01", std: "6.16", lvl: 1, name: "Use the commutative property",
        make(r) {
            const a = r.int(2, 9), b = r.int(3, 12); if (a === b) return null;
            const ans = b + " + " + a;
            return { q: "Which expression equals " + a + " + " + b + " by the commutative property?", a: ans,
                ch: choices(r, ans, [a + " − " + b, a + " × " + b, String(a + b)]),
                st: ["The commutative property changes the order.", "Addition order can switch: the two addends trade places."] };
        } },
    { id: "6.16.g02", std: "6.16", lvl: 1, name: "Use the distributive property",
        make(r) {
            const a = r.int(2, 6), b = r.int(2, 7), c = r.int(2, 7); if (b === c) return null;
            const ans = a * b + " + " + a * c;
            return { q: "Which expression equals " + a + "(" + b + " + " + c + ")?", a: ans,
                ch: choices(r, ans, [a + " + " + b + " + " + c, a * b + " + " + c, a * b + " × " + a * c]),
                st: ["Multiply " + a + " by each addend.", "Write " + a + " × " + b + " plus " + a + " × " + c + "."] };
        } },
    { id: "6.16.g03", std: "6.16", lvl: 2, name: "Combine like terms",
        make(r) {
            const a = r.int(2, 8), b = r.int(2, 8), c = r.int(1, 9), ans = lin(I(a + b), I(c));
            return { q: "Simplify: " + a + "x + " + b + "x + " + c, a: ans,
                ch: choices(r, ans, [lin(I(a + b + c), I(0)) /* combined the constant with x */, a + "x + " + (b + c), lin(I(a), I(b + c))], [lin(I(a + b), I(0))]),
                st: ["Like terms have the same letter part.", "Add the coefficients of x, and keep the constant."] };
        } },
    { id: "6.16.g04", std: "6.16", lvl: 2, name: "Name the property used",
        make(r) {
            const a = r.int(2, 8), b = r.int(3, 9);
            const kind = r.pick(["comm", "ident", "assoc"]);
            if (kind === "comm") {
                const ans = "Commutative property";
                return { q: "Which property says " + a + " × " + b + " = " + b + " × " + a + "?", a: ans,
                    ch: choices(r, ans, ["Distributive property", "Identity property", "Inverse property"]),
                    st: ["The order of the factors changed.", "Changing order is the commutative property."] };
            }
            if (kind === "ident") {
                const ans = "Identity property";
                return { q: "Which property says " + a + " × 1 = " + a + "?", a: ans,
                    ch: choices(r, ans, ["Commutative property", "Distributive property", "Inverse property"]),
                    st: ["Multiplying by 1 leaves the number unchanged.", "That is the identity property of multiplication."] };
            }
            const c = r.int(2, 5), ans = "Associative property";
            return { q: "Which property says (" + a + " + " + b + ") + " + c + " = " + a + " + (" + b + " + " + c + ")?", a: ans,
                ch: choices(r, ans, ["Commutative property", "Distributive property", "Identity property"]),
                st: ["The grouping changed, but the order did not.", "Changing grouping is the associative property."] };
        } },
    { id: "6.16.g05", std: "6.16", lvl: 3, name: "Find the mistake in rewriting",
        make(r) {
            const who = r.pick(NAMES), a = r.int(3, 6), b = r.int(2, 5), c = r.int(3, 6);
            const ans = who + " distributed to only one term. It should be " + a * b + " + " + a * c + ".";
            return { q: who + " says " + a + "(" + b + " + " + c + ") = " + a * b + " + " + c + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "It should be " + a + " + " + b + " + " + c + ".", "It should be " + a * b * c + "."]),
                st: ["The factor outside multiplies every term inside.", "Both " + b + " and " + c + " must be multiplied by " + a + "."] };
        } },
    { id: "6.16.g06", std: "6.16", lvl: 3, name: "Which rewrite is equivalent?",
        make(r) {
            const a = r.int(2, 5), b = r.int(2, 6), c = r.int(1, 7), ans = lin(I(a), I(a * b + c));
            return { q: "Which expression is equivalent to " + a + "(x + " + b + ") + " + c + "?", a: ans,
                ch: choices(r, ans, [lin(I(a), I(b + c)) /* did not multiply b */, lin(I(a + c), I(b)), a + "(x + " + (b + c) + ")"]),
                st: ["Distribute first: " + a + "x + " + a * b + " + " + c + ".", "Then combine the constants."] };
        } },

    /* ===== 6.17: decide whether two expressions are equivalent ===== */
    { id: "6.17.g01", std: "6.17", lvl: 1, name: "Are two number expressions equal?",
        make(r) {
            const a = r.int(3, 8), b = r.int(2, 6), c = r.int(2, 5), left = a * (b + c), right = a * b + a * c;
            const same = r.next() < 0.6, shown = same ? right : right + r.pick([1, 2, a]);
            const ans = same ? "Yes. Both equal " + left + "." : "No. " + left + " ≠ " + shown + ".";
            return { q: "Is " + a + "(" + b + " + " + c + ") equal to " + (same ? a * b + " + " + a * c : shown) + "?", a: ans,
                ch: choices(r, ans, [same ? "No. " + left + " ≠ " + shown + "." : "Yes. Both equal " + left + ".", "They look alike, so they must be equal.", "Parentheses mean the expressions cannot be equal."]),
                st: ["Evaluate each expression.", "They are equivalent only when the values match."] };
        } },
    { id: "6.17.g02", std: "6.17", lvl: 1, name: "Are two linear expressions equivalent?",
        make(r) {
            const a = r.int(2, 6), b = r.int(2, 6), same = r.next() < 0.5;
            const ans = same ? "Yes. Both simplify to " + lin(I(a + b), I(0)) + "." : "No. " + a + "x + " + b + " is not " + a + "x + " + b + "x.";
            return { q: same ? "Are " + a + "x + " + b + "x and " + (a + b) + "x equivalent?" : "Are " + a + "x + " + b + " and " + a + "x + " + b + "x equivalent?", a: ans,
                ch: choices(r, ans, [same ? "No. " + a + "x + " + b + " is not " + a + "x + " + b + "x." : "Yes. Both simplify to " + lin(I(a + b), I(0)) + ".", "Both have x, so they are equivalent.", "One has two terms, so they cannot be equivalent."]),
                st: ["Simplify each expression if you can.", "Equivalent expressions match for every value of x."] };
        } },
    { id: "6.17.g03", std: "6.17", lvl: 2, name: "Test equivalence by substituting",
        make(r) {
            const a = r.int(2, 6), b = r.int(1, 8), x = r.int(2, 8), match = r.next() < 0.5, left = a * (x + b), shown = match ? a * b : a * b + a, right = a * x + shown;
            const ans = match ? "Both equal " + left + " when x = " + x + "." : "They differ: " + left + " and " + right + " when x = " + x + ".";
            return { q: "Do " + a + "(x + " + b + ") and " + a + "x + " + shown + " match when x = " + x + "?", a: ans,
                ch: choices(r, ans, [match ? "They differ: " + left + " and " + right + " when x = " + x + "." : "Both equal " + left + " when x = " + x + ".", "They match only because x = " + x + " is even.", "Parentheses mean the values cannot match."]),
                st: ["Put " + x + " in for x in both expressions.", "If both values match, that is evidence they may be equivalent."] };
        } },
    { id: "6.17.g04", std: "6.17", lvl: 2, name: "Which pair is equivalent?",
        make(r) {
            const a = r.int(2, 7), b = r.int(2, 8), ans = a + "(x + " + b + ") and " + a + "x + " + a * b;
            return { q: "Which pair of expressions is equivalent?", a: ans,
                ch: choices(r, ans, [a + "(x + " + b + ") and " + a + "x + " + b, a + "x + " + b + " and " + a + " + x + " + b, a + "x + x and " + a + "x"]),
                st: ["Distribute the first expression.", "The pair that simplifies to the same expression is equivalent."] };
        } },
    { id: "6.17.g05", std: "6.17", lvl: 3, name: "Find the mistake in an equivalence claim",
        make(r) {
            const who = r.pick(NAMES), a = r.int(2, 5), b = r.int(2, 6);
            const ans = who + " added the coefficient and the constant. " + a + "x + " + b + " is not " + (a + b) + "x.";
            return { q: who + " says " + a + "x + " + b + " is equivalent to " + (a + b) + "x. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "They are equivalent because both have x.", a + "x + " + b + " equals " + a + " + " + b + "."]),
                st: ["Try x = 2 in both expressions and compare.", "A constant term is not an x term, so they cannot combine."] };
        } },
    { id: "6.17.g06", std: "6.17", lvl: 3, name: "Justify why two expressions are not equivalent",
        make(r) {
            const a = r.int(2, 6), b = r.int(2, 8), x = 3, left = a * x + b, right = a * (x + b);
            const ans = "Not equivalent: at x = 3 they are " + left + " and " + right + ".";
            return { q: "Are " + a + "x + " + b + " and " + a + "(x + " + b + ") equivalent? Use x = 3.", a: ans,
                ch: choices(r, ans, ["Equivalent: both have " + a + " and x.", "Not equivalent: at x = 3 they are " + right + " and " + left + ".", "Equivalent: both equal " + left + " at x = 3."]),
                st: ["Put x = 3 into each expression.", "If the values differ, the expressions are not equivalent."] };
        } },

    /* ===== 6.18: test a solution by substitution ===== */
    { id: "6.18.g01", std: "6.18", lvl: 1, name: "Is a value a solution of an equation?",
        make(r) {
            const x = r.int(2, 9), p = r.int(2, 12), q = x + p, guess = r.next() < 0.5 ? x : x + r.pick([1, 2, -1]);
            const ok = guess === x, ans = ok ? "Yes. " + guess + " + " + p + " = " + q + "." : "No. " + guess + " + " + p + " ≠ " + q + ".";
            return { q: "Is x = " + guess + " a solution of x + " + p + " = " + q + "?", a: ans,
                ch: choices(r, ans, [ok ? "No. " + guess + " + " + p + " ≠ " + q + "." : "Yes. " + guess + " + " + p + " = " + q + ".", guess + " is positive, so it is a solution.", guess + " is not " + q + ", so it is not a solution."]),
                st: ["Put " + guess + " in for x.", "If both sides match, it is a solution."] };
        } },
    { id: "6.18.g02", std: "6.18", lvl: 1, name: "Is a value a solution of px = q?",
        make(r) {
            const p = r.int(2, 8), x = r.int(2, 9), q = p * x, guess = r.next() < 0.5 ? x : x + 1;
            const ok = guess === x, ans = ok ? "Yes. " + p + " × " + guess + " = " + q + "." : "No. " + p + " × " + guess + " ≠ " + q + ".";
            return { q: "Is x = " + guess + " a solution of " + p + "x = " + q + "?", a: ans,
                ch: choices(r, ans, [ok ? "No. " + p + " × " + guess + " ≠ " + q + "." : "Yes. " + p + " × " + guess + " = " + q + ".", guess + " divides " + q + ", so it is a solution.", guess + " is not " + p + ", so it is not a solution."]),
                st: ["Multiply " + p + " by " + guess + ".", "Compare with " + q + "."] };
        } },
    { id: "6.18.g03", std: "6.18", lvl: 2, name: "Is a value a solution of an inequality?",
        make(r) {
            const c = r.int(4, 12), guess = r.int(1, 16), op = r.pick([">", "<", "≥", "≤"]);
            const ok = { ">": guess > c, "<": guess < c, "≥": guess >= c, "≤": guess <= c }[op];
            const ans = ok ? "Yes. " + guess + " " + op + " " + c + " is true." : "No. " + guess + " " + op + " " + c + " is false.";
            return { q: "Is x = " + guess + " a solution of x " + op + " " + c + "?", a: ans,
                ch: choices(r, ans, [ok ? "No. " + guess + " " + op + " " + c + " is false." : "Yes. " + guess + " " + op + " " + c + " is true.", guess + " is a number, so it is a solution.", "Inequalities have no solutions."]),
                st: ["Put " + guess + " in for x.", "Check whether the inequality is true."] };
        } },
    { id: "6.18.g04", std: "6.18", lvl: 2, name: "Which value is a solution?",
        make(r) {
            const p = r.int(3, 8), x = r.int(3, 9), q = p * x, ans = "x = " + x;
            return { q: "Which value is a solution of " + p + "x = " + q + "?", a: ans,
                ch: choices(r, ans, ["x = " + (x + 1), "x = " + p, "x = " + q], ["x = " + (x - 1), "x = " + (q - p)]),
                st: ["Put each choice in for x.", "The solution makes both sides equal."] };
        } },
    { id: "6.18.g05", std: "6.18", lvl: 3, name: "Find the mistake in a substitution check",
        make(r) {
            const who = r.pick(NAMES), p = r.int(3, 9), x = r.int(2, 8), q = x + p, bad = x + 2;
            const ans = who + " checked the wrong value. x = " + bad + " makes " + (bad + p) + ", not " + q + ".";
            return { q: who + " says x = " + bad + " solves x + " + p + " = " + q + " because " + bad + " + " + p + " is close to " + q + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "x = " + bad + " works because it is greater than " + x + ".", "The equation has no solution."]),
                st: ["A solution must make the two sides equal, not just close.", "Put " + bad + " in for x and compare."] };
        } },
    { id: "6.18.g06", std: "6.18", lvl: 3, name: "Which value fails the inequality?",
        make(r) {
            const c = r.int(5, 12), good = c + r.int(1, 4), bad = c - r.int(1, 3), ans = "x = " + bad;
            return { q: "Which value is NOT a solution of x > " + c + "?", a: ans,
                ch: choices(r, ans, ["x = " + good, "x = " + (c + 5), "x = " + (c + 2)], ["x = " + (c + 3)]),
                st: ["A solution must make x > " + c + " true.", "A value equal to " + c + " or less fails a strict inequality."] };
        } },

    /* ===== 6.19: one-step equations ===== */
    { id: "6.19.g01", std: "6.19", lvl: 1, name: "Solve x + p = q",
        make(r) {
            const x = r.int(3, 15), p = r.int(2, 12), q = x + p, ans = "x = " + x;
            return { q: "Solve: x + " + p + " = " + q, a: ans,
                ch: choices(r, ans, ["x = " + q, "x = " + p, "x = " + (q + p)], ["x = " + (x + 1), "x = " + (x - 1)]),
                st: ["Undo the addition by subtracting " + p + " from both sides.", "x = " + q + " − " + p + "."] };
        } },
    { id: "6.19.g02", std: "6.19", lvl: 1, name: "Solve px = q",
        make(r) {
            const p = r.int(2, 9), x = r.int(2, 12), q = p * x, ans = "x = " + x;
            return { q: "Solve: " + p + "x = " + q, a: ans,
                ch: choices(r, ans, ["x = " + q, "x = " + p, "x = " + (q - p)], ["x = " + (x + 1), "x = " + p * q]),
                st: ["Undo the multiplication by dividing both sides by " + p + ".", "x = " + q + " ÷ " + p + "."] };
        } },
    { id: "6.19.g03", std: "6.19", lvl: 2, name: "Write and solve x + p = q from a story",
        make(r) {
            const x = r.int(5, 18), p = r.int(3, 12), q = x + p, ans = "x = " + x;
            return { q: "Mia has x stickers. She gets " + p + " more and now has " + q + ". Which equation and solution match?", a: "x + " + p + " = " + q + ", so " + ans,
                ch: choices(r, "x + " + p + " = " + q + ", so " + ans, ["x − " + p + " = " + q + ", so x = " + (q + p), p + "x = " + q + ", so x = " + q, "x + " + q + " = " + p + ", so x = " + p]),
                st: ["Getting more means add " + p + ".", "Solve x + " + p + " = " + q + " by subtracting " + p + "."] };
        } },
    { id: "6.19.g04", std: "6.19", lvl: 2, name: "Write and solve px = q from a story",
        make(r) {
            const p = r.int(3, 8), x = r.int(4, 12), q = p * x, ans = p + "x = " + q + ", so x = " + x;
            return { q: p + " identical packs hold " + q + " pencils in all. How many pencils are in one pack?", a: ans,
                ch: choices(r, ans, ["x + " + p + " = " + q + ", so x = " + (q - p), p + "x = " + q + ", so x = " + q, "x ÷ " + p + " = " + q + ", so x = " + p * q]),
                st: ["Equal packs means multiply: " + p + "x = " + q + ".", "Divide both sides by " + p + "."] };
        } },
    { id: "6.19.g05", std: "6.19", lvl: 3, name: "Find the mistake in solving",
        make(r) {
            const who = r.pick(NAMES), x = r.int(4, 12), p = r.int(3, 9), q = x + p;
            const ans = who + " added instead of subtracting. The solution is x = " + x + ".";
            return { q: who + " solves x + " + p + " = " + q + " and writes x = " + (q + p) + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The solution is x = " + q + ".", "The solution is x = " + p + "."]),
                st: ["To undo + " + p + ", subtract " + p + " from both sides.", "Adding " + p + " again moves farther from the solution."] };
        } },
    { id: "6.19.g06", std: "6.19", lvl: 3, name: "Which equation matches the story?",
        make(r) {
            const p = r.int(4, 9), x = r.int(3, 10), q = p * x, ans = p + "x = " + q;
            return { q: "Each of " + p + " bags holds x apples. There are " + q + " apples in all. Which equation matches?", a: ans,
                ch: choices(r, ans, ["x + " + p + " = " + q, "x − " + p + " = " + q, p + " + x = " + q]),
                st: ["The bags are equal groups, so this is multiplication.", p + " groups of x make " + q + "."] };
        } },

    /* ===== 6.20: one-step inequalities ===== */
    { id: "6.20.g01", std: "6.20", lvl: 1, name: "Write an inequality for a constraint",
        make(r) {
            const c = r.int(5, 20), kind = r.pick(["more", "less", "atleast", "atmost"]);
            const map = { more: ["more than " + c, "x > " + c], less: ["less than " + c, "x < " + c], atleast: ["at least " + c, "x ≥ " + c], atmost: ["at most " + c, "x ≤ " + c] };
            const [words, ans] = map[kind];
            return { q: "A number x is " + words + ". Which inequality matches?", a: ans,
                ch: choices(r, ans, [kind === "more" ? "x ≥ " + c : "x > " + c, kind === "less" ? "x ≤ " + c : "x < " + c, "x = " + c]),
                st: ["\"More than\" and \"less than\" do not include the boundary.", "\"At least\" and \"at most\" do include the boundary."] };
        } },
    { id: "6.20.g02", std: "6.20", lvl: 1, name: "Which value satisfies the inequality?",
        make(r) {
            const c = r.int(4, 12), good = c + r.int(1, 5), ans = String(good);
            return { q: "Which value is a solution of x > " + c + "?", a: ans,
                ch: choices(r, ans, [String(c), String(c - 1), String(c - 2)], [String(c + 8)]),
                st: ["x > " + c + " means greater than " + c + ", not equal to " + c + ".", "Test each choice."] };
        } },
    { id: "6.20.g03", std: "6.20", lvl: 2, name: "Write an inequality from a story",
        make(r) {
            const c = r.int(8, 40), ans = "x ≥ " + c;
            return { q: "A ride needs a height of at least " + c + " inches. Which inequality shows the heights x that may ride?", a: ans,
                ch: choices(r, ans, ["x > " + c, "x ≤ " + c, "x < " + c]),
                st: ["\"At least\" includes " + c + ".", "Heights of " + c + " inches or more may ride."] };
        } },
    { id: "6.20.g04", std: "6.20", lvl: 2, name: "Solve a one-step inequality",
        make(r) {
            const p = r.int(2, 9), x = r.int(3, 12), q = x + p, ans = "x > " + x;
            return { q: "Solve: x + " + p + " > " + q, a: ans,
                ch: choices(r, ans, ["x > " + q, "x < " + x, "x ≥ " + x], ["x > " + (x + 1), "x < " + q]),
                st: ["Subtract " + p + " from both sides.", "The inequality sign stays the same."] };
        } },
    { id: "6.20.g05", std: "6.20", lvl: 3, name: "Find the mistake in an inequality",
        make(r) {
            const who = r.pick(NAMES), c = r.int(6, 15);
            const ans = who + " included " + c + ". \"More than " + c + "\" is x > " + c + ".";
            return { q: who + " says \"more than " + c + "\" means x ≥ " + c + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "It should be x < " + c + ".", "It should be x = " + c + "."]),
                st: ["\"More than\" does not include the number itself.", "Use > , not ≥."] };
        } },
    { id: "6.20.g06", std: "6.20", lvl: 3, name: "Which story matches the inequality?",
        make(r) {
            const c = r.int(10, 40), ans = "A bag can hold at most " + c + " pounds.";
            return { q: "Which story matches x ≤ " + c + "?", a: ans,
                ch: choices(r, ans, ["A bag must hold more than " + c + " pounds.", "A bag holds exactly " + c + " pounds.", "A bag can hold at least " + c + " pounds."]),
                st: ["≤ means less than or equal to.", "\"At most\" includes " + c + " and everything below it."] };
        } },

    /* ===== 6.21: two quantities that change together ===== */
    { id: "6.21.g01", std: "6.21", lvl: 1, name: "Identify the independent quantity",
        make(r) {
            const who = r.pick(NAMES), job = r.pick([["hours worked", "Hours worked", "Money earned"], ["pages read", "Pages read", "Minutes spent"], ["laps run", "Laps run", "Distance"]]);
            const ans = job[1];
            return { q: who + " records " + job[0] + ". Which quantity is independent?", a: ans,
                ch: choices(r, ans, [job[2], "Lee's name", "The day of the week"]),
                st: ["The independent quantity is the one you choose or that changes on its own.", "Hours worked can change, and the money depends on those hours."] };
        } },
    { id: "6.21.g02", std: "6.21", lvl: 1, name: "Read a table of two quantities",
        make(r) {
            const k = r.int(2, 9), x = r.int(3, 10), ans = String(k * x) + " pages";
            return { q: "Ana reads " + k + " pages each minute. How many pages does she read in " + x + " minutes?", a: ans,
                ch: choices(r, ans, [String(k + x) + " pages", String(k) + " pages", String(x) + " pages"], [String(k * x + k) + " pages"]),
                st: ["Pages depend on minutes.", "Multiply the unit rate by the number of minutes."] };
        } },
    { id: "6.21.g03", std: "6.21", lvl: 2, name: "Describe how two quantities change",
        make(r) {
            const k = r.int(2, 28), ans = "When hours go up by 1, pay goes up by §" + k + ".";
            return { q: "Ben earns §" + k + " each hour. How do hours and pay change together?", a: ans,
                ch: choices(r, ans, ["When hours go up by 1, pay goes up by §1.", "Pay stays the same when hours change.", "When hours go up by 1, pay goes down by §" + k + "."]),
                st: ["The unit rate is §" + k + " per hour.", "Each extra hour adds that amount of pay."] };
        } },
    { id: "6.21.g04", std: "6.21", lvl: 2, name: "Find the dependent value from a rule",
        make(r) {
            const k = r.int(2, 5), b = r.int(1, 6), x = r.int(3, 8), ans = String(k * x + b);
            return { q: "A plant is " + b + " cm tall and grows " + k + " cm each week. How tall is it after " + x + " weeks?", a: ans,
                ch: choices(r, ans, [String(k * x) /* forgot the start */, String(k + x + b), String(b * x)], [String(k * x + b + k)]),
                st: ["Start with " + b + " cm.", "Add " + k + " cm for each of the " + x + " weeks."] };
        } },
    { id: "6.21.g05", std: "6.21", lvl: 3, name: "Find the mistake in naming the variables",
        make(r) {
            const who = r.pick(NAMES), pair = r.pick([["hours", "miles"], ["minutes", "songs"], ["days", "height"]]);
            const ans = who + " swapped them. " + pair[0][0].toUpperCase() + pair[0].slice(1) + " are independent.";
            return { q: who + " says " + pair[1] + " are independent and " + pair[0] + " depend on " + pair[1] + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "Neither quantity depends on the other.", pair[0][0].toUpperCase() + pair[0].slice(1) + " and " + pair[1] + " are the same quantity."]),
                st: ["You choose the first quantity, or time passes on its own.", "The second quantity depends on the first."] };
        } },
    { id: "6.21.g06", std: "6.21", lvl: 3, name: "Which table shows the two quantities?",
        make(r) {
            const k = r.int(2, 28), ans = "x: 1, 2, 3 and y: " + k + ", " + 2 * k + ", " + 3 * k;
            return { q: "y is " + k + " times x. Which table matches?", a: ans,
                ch: choices(r, ans, ["x: 1, 2, 3 and y: " + (k + 1) + ", " + (k + 2) + ", " + (k + 3), "x: 1, 2, 3 and y: 1, 2, 3", "x: " + k + ", " + 2 * k + ", " + 3 * k + " and y: 1, 2, 3"]),
                st: ["For each x, multiply by " + k + " to get y.", "Check all three pairs."] };
        } },

    /* ===== 6.22: statistical questions ===== */
    { id: "6.22.g01", std: "6.22", lvl: 1, name: "Is this a statistical question?",
        make(r) {
            const stat = r.next() < 0.5, topic = r.pick(["sleep last night", "read last week", "practice this month", "walk to school", "study after dinner", "ride the bus", "eat breakfast", "use a phone", "play outside", "do homework", "watch a show", "help at home"]);
            const q = stat ? "How many hours did students in our class " + topic + "?" : "How many hours did I " + topic + "?";
            const ans = stat ? "The answers can vary." : "There is one answer.";
            return { q: "Is this a statistical question? " + q, a: ans,
                ch: choices(r, ans, [stat ? "There is one answer." : "The answers can vary.", "It uses numbers, so it is statistical.", "It is about " + topic.split(" ")[0] + ", so it is not statistical."]),
                st: ["A statistical question expects variability in the data.", "One person's single fact is not statistical."] };
        } },
    { id: "6.22.g02", std: "6.22", lvl: 1, name: "Which question is statistical?",
        make(r) {
            const n = r.pick(["pets", "books", "siblings", "pencils", "markers", "stickers", "crayons", "folders", "erasers", "notebooks", "magnets", "cards", "coins", "plants", "games", "photos", "shells", "badges", "stamps", "ribbons", "beads", "keys", "maps", "tickets"]), ans = "How many " + n + " does each student in our class have?";
            return { q: "Which question is statistical?", a: ans,
                ch: choices(r, ans, ["How many " + n + " do I have?", "What is 6 × 7?", "How many days are in a week?"]),
                st: ["A statistical question has answers that can differ from person to person.", "A fact with one fixed answer is not statistical."] };
        } },
    { id: "6.22.g03", std: "6.22", lvl: 2, name: "Explain why a question is statistical",
        make(r) {
            const g = r.pick(["6th", "7th", "8th", "5th"]), trait = r.pick(["tall", "old in months", "far from school", "heavy", "fast", "early to arrive", "loud in the hall", "ready for lunch"]), ans = "Students can have different " + (trait === "tall" ? "heights" : trait === "old in months" ? "ages" : trait === "far from school" ? "distances" : trait === "heavy" ? "weights" : trait === "fast" ? "speeds" : trait === "early to arrive" ? "arrival times" : trait === "loud in the hall" ? "volumes" : "lunch times") + ".";
            return { q: "Why is \"How " + trait + " are the students in " + g + " grade?\" a statistical question?", a: ans,
                ch: choices(r, ans, ["Every student is the same height.", "It has one exact answer.", "Height is not a number."]),
                st: ["Look for variability.", "Different students can give different heights."] };
        } },
    { id: "6.22.g04", std: "6.22", lvl: 2, name: "Rewrite a question so it is statistical",
        make(r) {
            const act = r.pick(["reading", "sleeping", "practicing", "walking", "drawing", "cooking", "stretching", "studying", "running", "singing", "writing", "painting", "coding", "gardening", "swimming", "dancing", "baking", "cleaning", "building", "resting", "jogging", "sketching", "typing", "sewing", "sorting", "watering"]), ans = "How many minutes do students in our class spend " + act + " each night?";
            return { q: "Which rewrite turns \"How many minutes did I spend " + act + " last night?\" into a statistical question?", a: ans,
                ch: choices(r, ans, ["How many minutes are in an hour?", "Did I read last night?", "What is 20 + 15?"]),
                st: ["Ask about a group, not one person.", "The answers should be able to vary."] };
        } },
    { id: "6.22.g05", std: "6.22", lvl: 3, name: "Find the mistake in classifying a question",
        make(r) {
            const who = r.pick(NAMES), fact = r.pick(["How old is our teacher?", "How many doors are here?", "What date is picture day?", "How many windows are here?", "What is the school name?", "How many desks are here?", "What time does lunch start?", "How many boards are here?", "What is the room number?", "How many clocks are here?", "What day is the pep rally?", "How many sinks are here?"]);
            const ans = who + " treated one fact as data. \"" + fact + "\" has one answer.";
            return { q: who + " says \"" + fact + "\" is statistical because the answer is a number. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "It is statistical because teachers vary in age across the school.", "It is not a question at all."]),
                st: ["A number answer is not enough.", "A statistical question anticipates variability."] };
        } },
    { id: "6.22.g06", std: "6.22", lvl: 3, name: "Which pair shows statistical vs not?",
        make(r) {
            const item = r.pick(["shoe sizes", "heights", "backpack weights", "commute times", "pencil lengths", "lunch costs", "screen times", "book counts", "sleep hours", "step counts", "quiz scores", "plant heights", "water amounts", "bus times", "snack costs", "page counts", "jump heights", "lap times", "bag weights", "desk widths", "crayon counts", "sticker counts", "folder counts", "marker counts", "eraser counts", "notebook counts"]), ans = "Statistical: class " + item + ". Not: my " + item.replace(/s$/, "") + ".";
            return { q: "Which pair correctly labels the questions about " + item + "?", a: ans,
                ch: choices(r, ans, ["Statistical: my " + item.replace(/s$/, "") + ". Not: class " + item + ".", "Both are statistical.", "Neither is statistical."]),
                st: ["Class shoe sizes can vary.", "One person's shoe size is a single fact."] };
        } },

    /* ===== 6.23: mean, median, mode, range, IQR ===== */
    { id: "6.23.g01", std: "6.23", lvl: 1, name: "Find the mean",
        make(r) {
            const xs = [r.int(2, 8), r.int(3, 9), r.int(4, 10), r.int(2, 7)], s = xs.reduce((a, b) => a + b, 0); if (s % 4) return null;
            const ans = String(s / 4);
            return { q: "What is the mean of " + xs.join(", ") + "?", a: ans,
                ch: choices(r, ans, [String(median(xs)), String(Math.max(...xs) - Math.min(...xs)), String(s)], [String(s / 4 + 1), String(s / 4 - 1)]),
                st: ["Add the values.", "Divide by how many values there are."] };
        } },
    { id: "6.23.g02", std: "6.23", lvl: 1, name: "Find the median",
        make(r) {
            const xs = r.shuffle([r.int(1, 4), r.int(5, 7), r.int(8, 10), r.int(11, 13), r.int(14, 16)]);
            const ans = String(median(xs));
            return { q: "What is the median of " + xs.join(", ") + "?", a: ans,
                ch: choices(r, ans, [String(xs[2]) /* middle of the unsorted list */, String(mean(xs)), String(Math.max(...xs))], [String(sorted(xs)[1]), String(sorted(xs)[3])]),
                st: ["Order the values from least to greatest.", "The median is the middle value."] };
        } },
    { id: "6.23.g03", std: "6.23", lvl: 2, name: "Find the range",
        make(r) {
            const xs = [r.int(2, 6), r.int(7, 10), r.int(11, 14), r.int(15, 20)], ans = String(Math.max(...xs) - Math.min(...xs));
            return { q: "What is the range of " + xs.join(", ") + "?", a: ans,
                ch: choices(r, ans, [String(Math.max(...xs)), String(Math.min(...xs)), String(xs.reduce((a, b) => a + b, 0))], [String(+ans + 1)]),
                st: ["Find the greatest value and the least value.", "Range = greatest − least."] };
        } },
    { id: "6.23.g04", std: "6.23", lvl: 2, name: "Find the mode",
        make(r) {
            const m = r.int(3, 9), xs = r.shuffle([m, m, m, r.int(1, 2), r.int(10, 12)]);
            if (mode(xs) !== m) return null;
            const ans = String(m);
            return { q: "What is the mode of " + xs.join(", ") + "?", a: ans,
                ch: choices(r, ans, [String(median(xs)), String(Math.round(mean(xs))), String(Math.max(...xs))], [String(Math.min(...xs))]),
                st: ["The mode is the value that appears most often.", "Count how many times each value appears."] };
        } },
    { id: "6.23.g05", std: "6.23", lvl: 3, name: "Find the mistake: mean vs median",
        make(r) {
            const who = r.pick(NAMES), mid = r.int(3, 6), hi = mid + r.int(12, 18), xs = [mid - 1, mid, mid, mid + 1, hi], mu = xs.reduce((a, b) => a + b, 0) / 5;
            if (mu === mid) return null;
            const ans = who + " used the mean. The median is " + mid + ".";
            return { q: who + " says the typical value of " + xs.join(", ") + " is " + mu + ", the mean. What is a better typical value, and why?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The typical value is 18, the greatest.", "The typical value is 2, the least."]),
                st: ["The value " + hi + " is an outlier that pulls the mean up.", "The median is not pulled by that outlier."] };
        } },
    { id: "6.23.g06", std: "6.23", lvl: 3, name: "Find the IQR",
        make(r) {
            const q1 = r.int(2, 6), q3 = q1 + r.int(3, 8), ans = String(q3 - q1);
            return { q: "A data set has Q1 = " + q1 + " and Q3 = " + q3 + ". What is the IQR?", a: ans,
                ch: choices(r, ans, [String(q3) /* used Q3 */, String(q1) /* used Q1 */, String(q3 + q1) /* added */], [String(q3 - q1 + 1), String(Math.max(1, q3 - q1 - 1))]),
                st: ["IQR = Q3 − Q1.", "Subtract the lower quartile from the upper quartile."] };
        } },

    /* ===== 6.26: area of triangles and polygons ===== */
    { id: "6.26.g01", std: "6.26", lvl: 1, name: "Area of a triangle",
        make(r) {
            const b = r.int(4, 12), h = r.pick([4, 6, 8, 10]); if ((b * h) % 2) return null;
            const ans = String((b * h) / 2) + " square units";
            return { q: "A triangle has base " + b + " and height " + h + ". What is its area?", a: ans,
                ch: choices(r, ans, [String(b * h) + " square units" /* forgot half */, String(b + h) + " square units", String(2 * (b + h)) + " square units"], [String((b * h) / 2 + 2) + " square units"]),
                st: ["Area of a triangle is half of base times height.", "Multiply " + b + " × " + h + ", then take half."] };
        } },
    { id: "6.26.g02", std: "6.26", lvl: 1, name: "Area of a parallelogram",
        make(r) {
            const b = r.int(4, 12), h = r.int(3, 9), ans = String(b * h) + " square units";
            return { q: "A parallelogram has base " + b + " and height " + h + ". What is its area?", a: ans,
                ch: choices(r, ans, [String((b * h) / 2) + " square units" /* used the triangle rule */, String(2 * (b + h)) + " square units", String(b + h) + " square units"], [String(b * h + b) + " square units"]),
                st: ["Area of a parallelogram is base times height.", "Use the perpendicular height, not a slanted side."] };
        } },
    { id: "6.26.g03", std: "6.26", lvl: 2, name: "Area of a trapezoid by decomposing",
        make(r) {
            const a = r.int(4, 8), b = a + r.pick([2, 4]), h = r.pick([3, 4, 5, 6]); if (((a + b) * h) % 2) return null;
            const ans = String(((a + b) * h) / 2) + " square units";
            return { q: "A trapezoid has parallel sides " + a + " and " + b + " and height " + h + ". What is its area?", a: ans,
                ch: choices(r, ans, [String((a + b) * h) + " square units" /* forgot half */, String(a * b) + " square units", String(a + b + h) + " square units"], [String(((a + b) * h) / 2 + h) + " square units"]),
                st: ["A trapezoid can be split into a rectangle and triangles, or use half of (b1 + b2) times height.", "Add the parallel sides, multiply by the height, then take half."] };
        } },
    { id: "6.26.g04", std: "6.26", lvl: 2, name: "Area of a polygon by composing",
        make(r) {
            const w = r.int(4, 8), h = r.int(3, 6), t = r.pick([2, 4]), ans = String(w * h + (w * t) / 2) + " square units";
            if ((w * t) % 2) return null;
            return { q: "A shape is a " + w + " by " + h + " rectangle with a triangle of base " + w + " and height " + t + " on top. What is the total area?", a: ans,
                ch: choices(r, ans, [String(w * h) + " square units" /* forgot the triangle */, String(w * h + w * t) + " square units" /* forgot half */, String(w + h + t) + " square units"], [String(w * h + (w * t) / 2 + 2) + " square units"]),
                st: ["Find the rectangle area: " + w + " × " + h + ".", "Find the triangle area: half of " + w + " × " + t + ". Add them."] };
        } },
    { id: "6.26.g05", std: "6.26", lvl: 3, name: "Find the mistake in a triangle area",
        make(r) {
            const who = r.pick(NAMES), b = r.int(6, 12), h = r.pick([4, 6, 8]); if ((b * h) % 2) return null;
            const ans = who + " forgot to take half. The area is " + (b * h) / 2 + " square units.";
            return { q: who + " says a triangle with base " + b + " and height " + h + " has area " + b * h + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The area is " + (b + h) + " square units.", "The area is " + 2 * (b + h) + " square units."]),
                st: ["Base times height is the area of a parallelogram, not a triangle.", "A triangle is half of that."] };
        } },
    { id: "6.26.g06", std: "6.26", lvl: 3, name: "Which height goes with the base?",
        make(r) {
            const b = r.int(6, 10), h = r.int(4, 8), slant = h + r.int(1, 3);
            const ans = "Use height " + h + ", not the slanted side " + slant + ".";
            return { q: "A parallelogram has base " + b + ", height " + h + ", and a slanted side " + slant + ". Which measure belongs in the area formula?", a: ans,
                ch: choices(r, ans, ["Use the slanted side " + slant + ".", "Use " + b + " + " + h + ".", "Use the perimeter."]),
                st: ["Height is perpendicular to the base.", "A slanted side is longer than the height and is not the height."] };
        } },

    /* ===== 6.27: surface area from nets ===== */
    { id: "6.27.g01", std: "6.27", lvl: 1, name: "How many faces on a rectangular prism?",
        make(r) {
            const kind = r.pick(["rectangular prism", "cube", "box", "cereal box", "tissue box", "gift box", "shoe box", "crayon box", "block", "crate"]), ask = r.pick(["faces", "edges", "vertices"]);
            const ans = ask === "faces" ? "6" : ask === "edges" ? "12" : "8";
            return { q: "How many " + ask + " does a " + kind + " have?", a: ans,
                ch: choices(r, ans, ["4", "5", "8", "6", "12"].filter((x) => x !== ans).slice(0, 3), ["10", "7"]),
                st: ["A rectangular prism has a top, a bottom, and four sides.", "Count the " + ask + " on those faces."] };
        } },
    { id: "6.27.g02", std: "6.27", lvl: 1, name: "Which solid does the net form?",
        make(r) {
            const kind = r.pick(["cube", "prism", "pyramid", "rect"]), tag = r.pick(["A net", "This net", "The net", "One net", "A paper net", "A folded net", "A cardboard net", "A classroom net"]);
            const q = kind === "cube" ? tag + " has 6 identical squares." : kind === "prism" ? tag + " has 2 matching triangles and 3 rectangles." : kind === "pyramid" ? tag + " has 1 square and 4 identical triangles." : tag + " has 6 rectangles, with opposite faces matching.";
            const ans = kind === "cube" ? "Cube" : kind === "prism" ? "Triangular prism" : kind === "pyramid" ? "Square pyramid" : "Rectangular prism";
            return { q: q + " Which solid does it form?", a: ans,
                ch: choices(r, ans, ["Cube", "Triangular prism", "Square pyramid", "Rectangular prism"].filter((x) => x !== ans).slice(0, 3)),
                st: ["Count the faces and their shapes.", "Match those faces to the solid."] };
        } },
    { id: "6.27.g03", std: "6.27", lvl: 2, name: "Surface area of a cube from its net",
        make(r) {
            const s = r.int(2, 28), ans = String(6 * s * s) + " square units";
            return { q: "A cube net is made of 6 squares with side " + s + ". What is the surface area?", a: ans,
                ch: choices(r, ans, [String(s * s) + " square units" /* one face */, String(4 * s * s) + " square units", String(s * s * s) + " square units"], [String(6 * s) + " square units"]),
                st: ["Each face has area " + s + " × " + s + ".", "A cube has 6 faces, so multiply that area by 6."] };
        } },
    { id: "6.27.g04", std: "6.27", lvl: 2, name: "Surface area of a rectangular prism",
        make(r) {
            const l = r.int(3, 7), w = r.int(2, 5), h = r.int(2, 6), sa = 2 * (l * w + l * h + w * h), ans = String(sa) + " square units";
            return { q: "A rectangular prism is " + l + " by " + w + " by " + h + ". What is its surface area?", a: ans,
                ch: choices(r, ans, [String(l * w * h) + " square units" /* volume */, String(l * w + l * h + w * h) + " square units" /* forgot to double */, String(2 * (l + w + h)) + " square units"], [String(sa + l) + " square units"]),
                st: ["Find the area of each pair of matching faces.", "Add the three pair areas, then double... or add all 6 faces."] };
        } },
    { id: "6.27.g05", std: "6.27", lvl: 3, name: "Find the mistake in surface area",
        make(r) {
            const who = r.pick(NAMES), s = r.int(3, 7);
            const ans = who + " found the volume. Surface area is " + 6 * s * s + " square units.";
            return { q: who + " says a cube with side " + s + " has surface area " + s * s * s + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "Surface area is " + s * s + " square units.", "Surface area is " + 6 * s + " square units."]),
                st: ["Volume multiplies length × width × height.", "Surface area adds the areas of the faces."] };
        } },
    { id: "6.27.g06", std: "6.27", lvl: 3, name: "Surface area of a triangular prism net",
        make(r) {
            const b = r.int(4, 8), h = r.pick([3, 4, 6]), L = r.int(5, 9); if ((b * h) % 2) return null;
            const tri = (b * h) / 2, sa = 2 * tri + 3 * b * L, ans = String(sa) + " square units";
            return { q: "A triangular prism net has 2 triangles of base " + b + " and height " + h + ", and 3 rectangles " + b + " by " + L + ". What is the surface area?", a: ans,
                ch: choices(r, ans, [String(3 * b * L) + " square units" /* forgot the triangles */, String(tri + 3 * b * L) + " square units" /* used one triangle */, String(b * h * L) + " square units"], [String(sa + b) + " square units"]),
                st: ["Find one triangle's area, then double it.", "Add the three rectangle areas."] };
        } },

    /* ===== 6.28: volume of prisms with fractional edges ===== */
    { id: "6.28.g01", std: "6.28", lvl: 1, name: "Volume with one fractional edge",
        make(r) {
            const l = r.int(2, 9), w = r.int(2, 8), ans = cu(SF(l * w, 2));
            return { q: "A prism is " + l + " by " + w + " by {1/2}. What is its volume?", a: ans,
                ch: choices(r, ans, [cu(String(l * w)) /* ignored the fraction */, cu(SF(l * w, 4)), cu(String(l + w))], [cu(SF(l * w + 1, 2))]),
                st: ["Volume is length × width × height.", "Multiply " + l + " × " + w + " × {1/2}."] };
        } },
    { id: "6.28.g02", std: "6.28", lvl: 1, name: "Volume of a unit cube with a fractional edge",
        make(r) {
            const n = r.int(1, 6), d = r.pick([2, 3, 4, 5, 6, 7, 8, 9]), ans = cu(SF(n * n * n, d * d * d)); if (n >= d) return null;
            return { q: "A cube has edge {" + n + "/" + d + "}. What is its volume?", a: ans,
                ch: choices(r, ans, [cu(SF(n, d)) /* used the edge */, cu(SF(n * n, d * d)) /* squared instead of cubed */, cu(String(n))], [cu(SF(n * n * n, d))]),
                st: ["Volume of a cube is edge × edge × edge.", "Multiply the three fractional edges."] };
        } },
    { id: "6.28.g03", std: "6.28", lvl: 2, name: "Volume with two fractional edges",
        make(r) {
            const l = r.int(2, 16), d = r.pick([2, 3, 4]), ans = cu(SF(l, d * d));
            return { q: "A prism is " + l + " by {1/" + d + "} by {1/" + d + "}. What is its volume?", a: ans,
                ch: choices(r, ans, [cu(SF(l, d)) /* used one fraction only */, cu(String(l)), cu(SF(1, d * d))], [cu(SF(l, d * d * d))]),
                st: ["Multiply the two fractional edges first: {1/" + d + "} × {1/" + d + "} = {1/" + d * d + "}.", "Then multiply by " + l + "."] };
        } },
    { id: "6.28.g04", std: "6.28", lvl: 2, name: "Volume in a packing story",
        make(r) {
            const l = r.int(3, 8), w = r.int(2, 6), ans = SF(l * w * 3, 2) + " cubic feet";
            return { q: "A box is " + l + " ft by " + w + " ft by 1{1/2} ft. What is its volume?", a: ans,
                ch: choices(r, ans, [String(l * w) + " cubic feet", SF(l * w, 2) + " cubic feet", String(l * w * 2) + " cubic feet"], [SF(l * w * 3, 4) + " cubic feet"]),
                st: ["Write 1{1/2} as {3/2}.", "Multiply " + l + " × " + w + " × {3/2}."] };
        } },
    { id: "6.28.g05", std: "6.28", lvl: 3, name: "Find the mistake with a fractional volume",
        make(r) {
            const who = r.pick(NAMES), l = r.int(3, 6), w = r.int(2, 5);
            const ans = who + " multiplied as if the height were 1. The volume is " + cu(SF(l * w, 2)) + ".";
            return { q: who + " says a " + l + " by " + w + " by {1/2} prism has volume " + l * w + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The volume is " + cu(String(l + w)) + ".", "The volume is " + cu(SF(l * w, 4)) + "."]),
                st: ["The height is half a unit, not 1.", "Multiply the base area by {1/2}."] };
        } },
    { id: "6.28.g06", std: "6.28", lvl: 3, name: "Compare two prism volumes",
        make(r) {
            const a = r.int(2, 16), h = r.pick([2, 3, 4, 5]), ans = "They have the same volume.";
            return { q: "Prism A is " + a + " by " + h + " by {1/" + h + "}. Prism B is " + a + " by 1 by 1. How do the volumes compare?", a: ans,
                ch: choices(r, ans, ["Prism A has greater volume.", "Prism B has greater volume.", "Prism A has half the volume of B."]),
                st: ["Volume A = " + a + " × " + h + " × {1/" + h + "}.", "Volume B = " + a + " × 1 × 1. Compare the products."] };
        } },
];
