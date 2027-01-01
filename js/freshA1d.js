/* ==========================================
   Anchor Board — Fresh numbers templates, Algebra I: Alg I.3, I.22, I.24–I.27, I.29, I.31, I.33, I.34, I.37, I.40.
   Pure; checked by tools/fresh/fresh.test.mjs with tools/fresh/solve-freshA1d.mjs.
   Levels: 1 on-ramp, 2 on level, 3 stretch (ACAP: interpret, compare, error-fix — not bigger numbers).
========================================== */
import { choices } from "./freshCore.js?v=2";

const NAMES = ["Ava", "Ben", "Mia", "Lee", "Zoe", "Kai", "Ana", "Eli", "Ivy", "Sam"];
const S = (n) => (n < 0 ? "−" + Math.abs(n) : String(n));

export const TEMPLATES = [
    /* ===== Alg I.3: the imaginary number i ===== */
    { id: "AlgI.3.g01", std: "Alg I.3", lvl: 1, name: "What is i squared?",
        make(r) {
            const k = r.int(0, 11), v = ["1", "i", "−1", "−i"][k % 4], ans = v;
            const lab = k === 0 ? "⁰" : k === 1 ? "" : String(k).split("").map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]).join("");
            const ask = r.pick(["What is i", "Simplify i", "Which value equals i"]);
            return { q: ask + lab + "?", a: ans,
                ch: choices(r, ans, ["i", "−1", "−i", "1"].filter((x) => x !== ans).slice(0, 3)),
                st: ["i² is defined to be negative one.", "Higher powers of i cycle every 4: i, −1, −i, 1."] };
        } },
    { id: "AlgI.3.g02", std: "Alg I.3", lvl: 1, name: "Write a square root of a negative as a multiple of i", maxNum: 400,
        make(r) {
            const n = r.pick([4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144, 169, 196, 225, 256, 289, 324, 361, 400]), root = Math.sqrt(n), ask = r.pick(["Write", "Express", "Rewrite"]), ans = root + "i";
            return { q: ask + " √(−" + n + ") using i.", a: ans,
                ch: choices(r, ans, [String(root) /* dropped i */, "−" + root + "i", n + "i"], [root + "i²", "i√" + n]),
                st: ["√(−n) = √n × √(−1).", "√(−1) = i, so the answer is √" + n + " times i."] };
        } },
    { id: "AlgI.3.g03", std: "Alg I.3", lvl: 2, name: "Simplify a power of i",
        make(r) {
            const e = r.int(2, 40), k = e % 4, ans = ["1", "i", "−1", "−i"][k];
            return { q: "Simplify: i" + String(e).split("").map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]).join(""), a: ans,
                ch: choices(r, ans, ["1", "i", "−1", "−i"].filter((x) => x !== ans)),
                st: ["Divide the exponent by 4 and keep the remainder.", "The remainder tells which of 1, i, −1, −i you get."] };
        } },
    { id: "AlgI.3.g04", std: "Alg I.3", lvl: 2, name: "Multiply a real number by i",
        make(r) {
            const a = r.int(2, 9), b = r.int(2, 9), ans = "−" + a * b;
            return { q: "Find: (" + a + "i)(" + b + "i)", a: ans,
                ch: choices(r, ans, [String(a * b) /* dropped i² = −1 */, a * b + "i", "−" + (a + b)], [String(-(a + b)), a + "i"]),
                st: ["Multiply the numbers and the i factors: " + a * b + " i².", "i² = −1, so the product is negative."] };
        } },
    { id: "AlgI.3.g05", std: "Alg I.3", lvl: 3, name: "Find the mistake with i",
        make(r) {
            const who = r.pick(NAMES), n = r.pick([9, 16, 25]), root = Math.sqrt(n);
            const ans = who + " dropped i. √(−" + n + ") = " + root + "i.";
            return { q: who + " says √(−" + n + ") = " + root + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "√(−" + n + ") = −" + root + ".", "√(−" + n + ") = " + n + "i."]),
                st: ["A square root of a negative number is not a real number.", "Write it as a real square root times i."] };
        } },
    { id: "AlgI.3.g06", std: "Alg I.3", lvl: 3, name: "Why i is defined as it is",
        make(r) {
            const n = r.pick([1, 4, 9, 16, 25, 36, 49, 64]), who = r.pick(["we", "a student", "the class", "a textbook"]), ans = "So that i² = −1.";
            return { q: "Why does " + who + " define i when writing √(−" + n + ")?", a: ans,
                ch: choices(r, ans, ["So that i² = 1.", "So that i = −1.", "So that every square root is positive."]),
                st: ["No real number squares to −1.", "i is defined so that its square is −1."] };
        } },

    /* ===== Alg I.22: sequences as functions ===== */
    { id: "AlgI.22.g01", std: "Alg I.22", lvl: 1, name: "Find the next term of an arithmetic sequence",
        make(r) {
            const a = r.int(2, 9), d = r.int(2, 6), ans = String(a + 4 * d);
            return { q: "An arithmetic sequence starts " + a + ", " + (a + d) + ", " + (a + 2 * d) + ", " + (a + 3 * d) + ", … What is the next term?", a: ans,
                ch: choices(r, ans, [String(a + 3 * d) /* repeated last */, String(a + 5 * d), String(a * d)], [String(a + 4 * d + 1)]),
                st: ["Find the common difference.", "Add that difference to the last given term."] };
        } },
    { id: "AlgI.22.g02", std: "Alg I.22", lvl: 1, name: "Find the next term of a geometric sequence", maxNum: 2000,
        make(r) {
            const a = r.int(2, 16), q = r.int(2, 5), ans = String(a * q ** 4);
            if (a * q ** 3 > 800 || a * q ** 4 > 2000) return null;
            return { q: "A geometric sequence starts " + a + ", " + a * q + ", " + a * q * q + ", " + a * q ** 3 + ", … What is the next term?", a: ans,
                ch: choices(r, ans, [String(a * q ** 3) /* repeated last */, String(a * q ** 3 + q), String(a + q)], [String(a * q ** 5)]),
                st: ["Find the common ratio.", "Multiply the last given term by that ratio."] };
        } },
    { id: "AlgI.22.g03", std: "Alg I.22", lvl: 2, name: "Use a recursive rule",
        make(r) {
            const a = r.int(2, 8), d = r.int(2, 5), n = r.int(4, 6), ans = String(a + (n - 1) * d);
            return { q: "A sequence has a(1) = " + a + " and a(n) = a(n − 1) + " + d + ". What is a(" + n + ")?", a: ans,
                ch: choices(r, ans, [String(a + n * d) /* off by one */, String(a * d), String(a + d)], [String(a + (n - 1) * d + d)]),
                st: ["Start at a(1) = " + a + ".", "Add " + d + " a total of " + (n - 1) + " times."] };
        } },
    { id: "AlgI.22.g04", std: "Alg I.22", lvl: 2, name: "Write an explicit rule for an arithmetic sequence",
        make(r) {
            const a = r.int(2, 9), d = r.int(2, 6), ans = "a(n) = " + a + " + " + d + "(n − 1)";
            return { q: "An arithmetic sequence starts at " + a + " and adds " + d + " each time. Which explicit rule matches?", a: ans,
                ch: choices(r, ans, ["a(n) = " + a + " + " + d + "n", "a(n) = " + d + " + " + a + "(n − 1)", "a(n) = " + a + " × " + d + "ⁿ"]),
                st: ["The first term is a(1) = " + a + ".", "After n − 1 steps you have added " + d + " that many times."] };
        } },
    { id: "AlgI.22.g05", std: "Alg I.22", lvl: 3, name: "Find the mistake in a recursive rule",
        make(r) {
            const who = r.pick(NAMES), a = r.int(3, 7), d = r.int(2, 4);
            const ans = who + " used n instead of n − 1. a(4) = " + (a + 3 * d) + ".";
            return { q: who + " says a(1) = " + a + " and a(n) = a(n − 1) + " + d + " give a(4) = " + (a + 4 * d) + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "a(4) = " + a + ".", "a(4) = " + d + "."]),
                st: ["From term 1 to term 4 there are 3 steps, not 4.", "Add " + d + " three times."] };
        } },
    { id: "AlgI.22.g06", std: "Alg I.22", lvl: 3, name: "A sequence as a function",
        make(r) {
            const a = r.int(2, 6), d = r.int(2, 5), n = r.int(5, 8), ans = String(a + (n - 1) * d);
            return { q: "The function a(n) = " + a + " + " + d + "(n − 1) gives a sequence. What is a(" + n + ")?", a: ans,
                ch: choices(r, ans, [String(a + n * d), String(a + d), String(a * n)], [String(a + (n - 1) * d + 1)]),
                st: ["The input n is the term number.", "Put " + n + " in for n."] };
        } },

    /* ===== Alg I.24: linear vs exponential ===== */
    { id: "AlgI.24.g01", std: "Alg I.24", lvl: 1, name: "Does the table grow by adding or multiplying?",
        make(r) {
            const lin = r.next() < 0.5, a = r.int(2, 9), d = r.int(2, 6);
            const ys = lin ? [a, a + d, a + 2 * d, a + 3 * d] : [a, a * d, a * d * d, a * d ** 3];
            if (ys[3] > 150) return null;
            const ans = lin ? "Linear: it adds " + d + " each step." : "Exponential: it multiplies by " + d + " each step.";
            return { q: "A table shows y = " + ys.join(", ") + " for x = 0, 1, 2, 3. How does y grow?", a: ans,
                ch: choices(r, ans, [lin ? "Exponential: it multiplies by " + d + " each step." : "Linear: it adds " + d + " each step.", "Neither: the y-values are random.", "Linear: it adds " + a + " each step."]),
                st: ["Check first differences: do they stay the same?", "If not, check whether each y is the previous y times the same number."] };
        } },
    { id: "AlgI.24.g02", std: "Alg I.24", lvl: 1, name: "Which story is linear?",
        make(r) {
            const k = r.int(2, 28), ans = "A plant grows " + k + " cm each week.";
            return { q: "Which situation is linear?", a: ans,
                ch: choices(r, ans, ["A plant doubles in height each week.", "A rumor triples in listeners each day.", "A population grows by " + k + "% each year."]),
                st: ["Linear means a constant amount is added each step.", "Doubling, tripling, or growing by a percent is exponential."] };
        } },
    { id: "AlgI.24.g03", std: "Alg I.24", lvl: 2, name: "Which equation is exponential?",
        make(r) {
            const a = r.int(2, 9), b = r.int(2, 8), ans = "y = " + a + " × " + b + "ˣ";
            return { q: "Which equation is exponential?", a: ans,
                ch: choices(r, ans, ["y = " + a + "x + " + b, "y = " + a + "x", "y = " + a + " + " + b]),
                st: ["Exponential: the variable is in the exponent.", "Linear: the variable is multiplied by a constant and maybe added to."] };
        } },
    { id: "AlgI.24.g04", std: "Alg I.24", lvl: 2, name: "Match a story to a model",
        make(r) {
            const start = r.int(3, 12), rate = r.int(2, 6), ans = "Exponential: start " + start + ", multiply by " + rate;
            return { q: "A culture starts with " + start + " cells and multiplies by " + rate + " each hour. Which model fits?", a: ans,
                ch: choices(r, ans, ["Linear: start " + start + ", add " + rate, "Linear: start " + rate + ", add " + start, "Exponential: start " + rate + ", multiply by " + start]),
                st: ["Multiplying by the same number each hour is exponential.", "The starting amount is the value at hour 0."] };
        } },
    { id: "AlgI.24.g05", std: "Alg I.24", lvl: 3, name: "Find the mistake classifying growth",
        make(r) {
            const who = r.pick(NAMES), p = r.pick([5, 6, 8, 10, 12, 15]);
            const ans = who + " treated a percent as adding. " + p + "% growth is exponential.";
            return { q: who + " says a balance that grows " + p + "% each year is linear because " + p + " is constant. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "It is linear because money is involved.", "It is neither linear nor exponential."]),
                st: ["A constant percent multiplies by 1.08 each year.", "Adding 8 dollars each year would be linear; adding 8% is not."] };
        } },
    { id: "AlgI.24.g06", std: "Alg I.24", lvl: 3, name: "Compare linear and exponential growth",
        make(r) {
            const add = r.pick([10, 15, 20, 25, 30, 40]), pct = r.pick(["1.04", "1.05", "1.06", "1.08"]), ans = "The exponential amount eventually grows faster.";
            return { q: "One savings plan adds §" + add + " each month. Another multiplies by " + pct + " each month. Which grows faster in the long run?", a: ans,
                ch: choices(r, ans, ["The linear plan always grows faster.", "They grow at the same rate.", "The linear plan grows faster in the long run."]),
                st: ["Adding 20 is a constant change: linear.", "Multiplying by 1.05 is exponential, and exponential growth eventually overtakes a constant add."] };
        } },

    /* ===== Alg I.25: construct linear and exponential functions ===== */
    { id: "AlgI.25.g01", std: "Alg I.25", lvl: 1, name: "Write a linear function from slope and intercept",
        make(r) {
            const m = r.int(2, 6), b = r.int(1, 8), ans = "y = " + m + "x + " + b;
            return { q: "A line has slope " + m + " and y-intercept " + b + ". Which equation matches?", a: ans,
                ch: choices(r, ans, ["y = " + b + "x + " + m, "y = " + m + "x − " + b, "y = " + m + " + " + b]),
                st: ["Slope-intercept form is y = mx + b.", "m is the slope; b is the y-intercept."] };
        } },
    { id: "AlgI.25.g02", std: "Alg I.25", lvl: 1, name: "Write an exponential function from start and factor",
        make(r) {
            const a = r.int(2, 9), b = r.int(2, 5), ans = "y = " + a + " × " + b + "ˣ";
            return { q: "A quantity starts at " + a + " and is multiplied by " + b + " each step. Which equation matches?", a: ans,
                ch: choices(r, ans, ["y = " + a + " + " + b + "x", "y = " + b + " × " + a + "ˣ", "y = " + a + "x + " + b]),
                st: ["The start is the coefficient in front.", "The multiply-by number is the base."] };
        } },
    { id: "AlgI.25.g03", std: "Alg I.25", lvl: 2, name: "Linear function from two points",
        make(r) {
            const m = r.int(2, 6), b = r.int(1, 8), x1 = 1, x2 = 3, ans = "y = " + m + "x + " + b;
            return { q: "A line goes through (1, " + (m + b) + ") and (3, " + (3 * m + b) + "). Which equation matches?", a: ans,
                ch: choices(r, ans, ["y = " + b + "x + " + m, "y = " + m + "x − " + b, "y = " + (m + 1) + "x + " + b]),
                st: ["Slope = change in y ÷ change in x.", "Then use one point to find b."] };
        } },
    { id: "AlgI.25.g04", std: "Alg I.25", lvl: 2, name: "Exponential function from a table",
        make(r) {
            const a = r.int(2, 9), b = r.int(2, 6), ans = "y = " + a + " × " + b + "ˣ";
            return { q: "A table shows x = 0, 1, 2 and y = " + a + ", " + a * b + ", " + a * b * b + ". Which equation matches?", a: ans,
                ch: choices(r, ans, ["y = " + a + " + " + b + "x", "y = " + b + " × " + a + "ˣ", "y = " + a * b + " × " + b + "ˣ"]),
                st: ["At x = 0, y equals the starting value " + a + ".", "Each step multiplies y by " + b + "."] };
        } },
    { id: "AlgI.25.g05", std: "Alg I.25", lvl: 3, name: "Find the mistake constructing a function",
        make(r) {
            const who = r.pick(NAMES), m = r.int(2, 5), b = r.int(2, 7);
            const ans = who + " swapped slope and intercept. It should be y = " + m + "x + " + b + ".";
            return { q: who + " writes y = " + b + "x + " + m + " for slope " + m + " and y-intercept " + b + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "It should be y = " + m + " + " + b + ".", "It should be y = " + m + "x − " + b + "."]),
                st: ["The number multiplying x is the slope.", "The added number is the y-intercept."] };
        } },
    { id: "AlgI.25.g06", std: "Alg I.25", lvl: 3, name: "Arithmetic sequence as a linear function",
        make(r) {
            const a = r.int(3, 9), d = r.int(2, 6), c0 = a - d, ans = "a(n) = " + d + "n" + (c0 === 0 ? "" : c0 > 0 ? " + " + c0 : " − " + -c0);
            return { q: "An arithmetic sequence starts " + a + ", " + (a + d) + ", " + (a + 2 * d) + ", … Which function gives term n?", a: ans,
                ch: choices(r, ans, ["a(n) = " + a + "n + " + d, "a(n) = " + d + "n + " + a, "a(n) = " + a + " × " + d + "ⁿ"]),
                st: ["Term n is the first term plus (n − 1) differences.", "That simplifies to a linear rule in n."] };
        } },

    /* ===== Alg I.26: exponential eventually exceeds linear or quadratic ===== */
    { id: "AlgI.26.g01", std: "Alg I.26", lvl: 1, name: "Which grows faster in the long run?",
        make(r) {
            const k = r.pick([8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48, 50, 54, 60, 64, 72]), ans = "y = 2ˣ";
            return { q: "Which function eventually grows faster: y = 2ˣ or y = " + k + "x?", a: ans,
                ch: choices(r, ans, ["y = " + k + "x", "They grow at the same rate.", "y = " + k + "x, because " + k + " > 2."]),
                st: ["A linear function adds a constant amount.", "An exponential function multiplies, so it eventually grows faster."] };
        } },
    { id: "AlgI.26.g02", std: "Alg I.26", lvl: 1, name: "Compare values at a given x",
        make(r) {
            const x = r.int(1, 12), m = r.pick([4, 5, 6, 7]), lin = m * x, exp = 2 ** x; if (exp === lin || exp > 1000) return null; const ans = exp > lin ? "2ˣ is larger at x = " + x + "." : m + "x is larger at x = " + x + ".";
            return { q: "At x = " + x + ", which is larger: " + m + "x or 2ˣ?", a: ans,
                ch: choices(r, ans, [exp > lin ? m + "x is larger at x = " + x + "." : "2ˣ is larger at x = " + x + ".", "They are equal.", m + "x is larger because " + m + " > 2."]),
                st: ["Evaluate " + m + " × " + x + ".", "Evaluate 2 to the power " + x + ", then compare."] };
        } },
    { id: "AlgI.26.g03", std: "Alg I.26", lvl: 2, name: "When does exponential pass linear?",
        make(r) {
            const k = r.pick([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 48]), xs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], first = xs.find((x) => 2 ** x > k * x), ans = "x = " + first; if (!first) return null;
            return { q: "For x = 1 through 10, compare 2ˣ with " + k + "x. When does 2ˣ first exceed " + k + "x?", a: ans,
                ch: choices(r, ans, ["x = " + (first - 1), "x = " + (first + 1), "x = 1"], ["x = 2"]),
                st: ["Compare the two values at each x.", "Find the first x where 2ˣ is greater."] };
        } },
    { id: "AlgI.26.g04", std: "Alg I.26", lvl: 2, name: "Exponential vs quadratic",
        make(r) {
            const b = r.pick([2, 3, 4, 5, 6, 7, 8, 9]), kind = r.pick(["x²", "x² + 1", "2x²", "x² + x"]), ans = "y = " + b + "ˣ eventually exceeds y = " + kind + ".";
            return { q: "Which statement is true about y = " + b + "ˣ and y = " + kind + "?", a: ans,
                ch: choices(r, ans, ["y = " + kind + " eventually exceeds y = " + b + "ˣ.", "They stay equal.", "y = " + kind + " is always larger."]),
                st: ["A quadratic grows by a changing but polynomial amount.", "An exponential with base greater than 1 eventually grows faster."] };
        } },
    { id: "AlgI.26.g05", std: "Alg I.26", lvl: 3, name: "Find the mistake comparing growth",
        make(r) {
            const who = r.pick(NAMES), k = r.pick([12, 16, 20, 24]);
            const ans = who + " compared only small x. 2ˣ eventually exceeds " + k + "x.";
            return { q: who + " says " + k + "x stays ahead of 2ˣ because at x = 2, " + (2 * k) + " > 4. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "2ˣ is always larger.", "They are equal for every x."]),
                st: ["A comparison at one small x does not decide the long run.", "Check larger x: exponential growth eventually wins."] };
        } },
    { id: "AlgI.26.g06", std: "Alg I.26", lvl: 3, name: "Use a table to justify the claim",
        make(r) {
            const k = r.pick([4, 5, 6, 7, 8, 9, 10, 12]), x = r.pick([5, 6, 7, 8]), exp = 2 ** x, lin = k * x, ans = "At x = " + x + ", 2ˣ = " + exp + " and " + k + "x = " + lin + ", so 2ˣ is ahead."; if (exp <= lin) return null;
            if (exp <= lin) return null;
            return { q: "How can a table show that 2ˣ eventually exceeds " + k + "x?", a: ans,
                ch: choices(r, ans, ["At x = 1, 2 < " + k + ", so " + k + "x always stays ahead.", "The two functions are equal at x = " + x + ".", "A table cannot show this."]),
                st: ["Make a table of both functions.", "Look for an x where the exponential value is larger, and stays larger after that."] };
        } },

    /* ===== Alg I.27: interpret parameters ===== */
    { id: "AlgI.27.g01", std: "Alg I.27", lvl: 1, name: "Interpret slope in context",
        make(r) {
            const m = r.int(2, 28), ans = "The cost rises §" + m + " for each extra mile.";
            return { q: "A ride costs C = " + m + "x + 4, where x is miles. What does " + m + " mean?", a: ans,
                ch: choices(r, ans, ["The ride costs §" + m + " in all.", "The starting fee is §" + m + ".", "The ride lasts " + m + " miles."]),
                st: ["In C = mx + b, m is the rate of change.", "Here x is miles, so m is dollars per mile."] };
        } },
    { id: "AlgI.27.g02", std: "Alg I.27", lvl: 1, name: "Interpret the intercept in context",
        make(r) {
            const b = r.int(2, 28), ans = "The starting fee is §" + b + ".";
            return { q: "A ride costs C = 2x + " + b + ", where x is miles. What does " + b + " mean?", a: ans,
                ch: choices(r, ans, ["The cost rises §" + b + " per mile.", "The ride is " + b + " miles long.", "The total cost is §" + b + "."]),
                st: ["b is the value when x = 0.", "At 0 miles, the cost is the starting fee."] };
        } },
    { id: "AlgI.27.g03", std: "Alg I.27", lvl: 2, name: "Interpret a in y = a · b^x",
        make(r) {
            const a = r.int(2, 28), ans = "The starting amount is " + a + ".";
            return { q: "A culture follows y = " + a + " × 2ˣ, where x is hours. What does " + a + " mean?", a: ans,
                ch: choices(r, ans, ["The culture doubles every " + a + " hours.", "The culture grows by " + a + " cells each hour.", "After 1 hour there are " + a + " cells."]),
                st: ["At x = 0, 2⁰ = 1, so y = " + a + ".", "That is the starting amount."] };
        } },
    { id: "AlgI.27.g04", std: "Alg I.27", lvl: 2, name: "Interpret b in y = a · b^x",
        make(r) {
            const b = r.pick([2, 3, 4, 5, 6, 7]), start = r.pick([3, 4, 5, 6, 8, 10]), ans = "The amount is multiplied by " + b + " each hour.";
            return { q: "A culture follows y = " + start + " × " + b + "ˣ, where x is hours. What does " + b + " mean?", a: ans,
                ch: choices(r, ans, ["The starting amount is " + b + ".", "The amount grows by " + b + " cells each hour.", "The culture lasts " + b + " hours."]),
                st: ["The base is the growth factor.", "Each extra hour multiplies the amount by " + b + "."] };
        } },
    { id: "AlgI.27.g05", std: "Alg I.27", lvl: 3, name: "Find the mistake interpreting a parameter",
        make(r) {
            const who = r.pick(NAMES), m = r.int(4, 8), b = r.int(2, 6);
            const ans = who + " swapped the meanings. " + m + " is dollars per hour; " + b + " is the starting fee.";
            return { q: who + " says in C = " + m + "x + " + b + ", " + m + " is the starting fee. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", m + " is the total cost.", m + " is the number of hours."]),
                st: ["The coefficient of x is the rate.", "The constant term is the starting value."] };
        } },
    { id: "AlgI.27.g06", std: "Alg I.27", lvl: 3, name: "Interpret a decay factor",
        make(r) {
            const b = r.pick(["0.5", "0.6", "0.7", "0.75", "0.8", "0.9"]), pct = Math.round(Number(b) * 100), start = r.pick([40, 50, 60, 80, 90, 100, 120, 150, 200]);
            const ans = "The amount is multiplied by " + b + " each year, so it shrinks.";
            return { q: "A value follows y = " + start + " × " + b + "ˣ. What does " + b + " mean?", a: ans,
                ch: choices(r, ans, ["The amount grows by " + b + " each year.", "The starting amount is " + b + ".", "The amount is multiplied by " + pct + " each year."]),
                st: ["A base between 0 and 1 means decay.", "Each year, " + pct + "% of the previous amount remains."] };
        } },

    /* ===== Alg I.29: average rate of change ===== */
    { id: "AlgI.29.g01", std: "Alg I.29", lvl: 1, name: "Rate of change from two points",
        make(r) {
            const x1 = r.int(1, 4), x2 = x1 + r.int(2, 4), m = r.int(2, 6), y1 = r.int(1, 8), y2 = y1 + m * (x2 - x1), ans = String(m);
            return { q: "A function goes through (" + x1 + ", " + y1 + ") and (" + x2 + ", " + y2 + "). What is the average rate of change?", a: ans,
                ch: choices(r, ans, [String(y2 - y1) /* forgot to divide */, String(x2 - x1), String(m + 1)], [String(y2), String(m - 1)]),
                st: ["Average rate of change = change in y ÷ change in x.", "Subtract the coordinates, then divide."] };
        } },
    { id: "AlgI.29.g02", std: "Alg I.29", lvl: 1, name: "Rate of change from a table",
        make(r) {
            const m = r.int(2, 8), b = r.int(1, 8), ans = String(m);
            return { q: "A table shows x = 1, 2, 3 and y = " + (m + b) + ", " + (2 * m + b) + ", " + (3 * m + b) + ". What is the average rate of change?", a: ans,
                ch: choices(r, ans, [String(b), String(m + b), String(3 * m + b)], [String(m + 1)]),
                st: ["Find how much y changes when x increases by 1.", "That constant change is the rate of change."] };
        } },
    { id: "AlgI.29.g03", std: "Alg I.29", lvl: 2, name: "Rate of change of a quadratic",
        make(r) {
            const x1 = r.int(1, 6), x2 = x1 + r.int(2, 5), y1 = x1 * x1, y2 = x2 * x2, ans = String((y2 - y1) / (x2 - x1));
            if ((y2 - y1) % (x2 - x1)) return null;
            return { q: "For f(x) = x², what is the average rate of change from x = " + x1 + " to x = " + x2 + "?", a: ans,
                ch: choices(r, ans, [String(y2 - y1) /* change in y only */, String(x2 - x1) /* change in x */, String(y2)], [String(+ans + 1), "2"]),
                st: ["Find the two outputs first: " + y1 + " and " + y2 + ".", "Divide the change in output by the change in input."] };
        } },
    { id: "AlgI.29.g04", std: "Alg I.29", lvl: 2, name: "Interpret a rate of change",
        make(r) {
            const m = r.int(2, 28), ans = "The height grows " + m + " cm per week on average.";
            return { q: "A plant's height has average rate of change " + m + " from week 2 to week 6. What does that mean?", a: ans,
                ch: choices(r, ans, ["The plant is " + m + " cm tall.", "The plant grew " + m + " cm in all.", "The plant grew for " + m + " weeks."]),
                st: ["Rate of change is a per-unit change.", "Here the unit is one week."] };
        } },
    { id: "AlgI.29.g05", std: "Alg I.29", lvl: 3, name: "Find the mistake in a rate of change",
        make(r) {
            const who = r.pick(NAMES), x1 = 1, x2 = r.int(3, 5), y1 = r.int(2, 5), m = r.int(2, 4), y2 = y1 + m * (x2 - x1);
            const ans = who + " forgot to divide by the change in x. The rate is " + m + ".";
            return { q: who + " says the average rate of change from (" + x1 + ", " + y1 + ") to (" + x2 + ", " + y2 + ") is " + (y2 - y1) + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The rate is " + (y2 - y1) + " because " + y2 + " − " + y1 + " = " + (y2 - y1) + ".", "The rate is " + (x2 - x1) + "."]),
                st: ["Change in y is " + y2 + " − " + y1 + " = " + (y2 - y1) + ", but that is not the rate.", "Divide by the change in x: " + x2 + " − " + x1 + "."] };
        } },
    { id: "AlgI.29.g06", std: "Alg I.29", lvl: 3, name: "Compare rates on two intervals",
        make(r) {
            const a = r.int(1, 6), b = a + r.int(2, 4), c = b + r.int(2, 4), r1 = (b * b - a * a) / (b - a), r2 = (c * c - b * b) / (c - b);
            const ans = "The rate is greater on the second interval.";
            return { q: "f(x) = x². Compare the average rate of change on [" + a + ", " + b + "] and on [" + b + ", " + c + "].", a: ans,
                ch: choices(r, ans, ["The rate is greater on the first interval.", "The rates are equal.", "The rate is 0 on both intervals."]),
                st: ["On [" + a + ", " + b + "], (" + b * b + " − " + a * a + ") ÷ " + (b - a) + " = " + r1 + ".", "On [" + b + ", " + c + "], (" + c * c + " − " + b * b + ") ÷ " + (c - b) + " = " + r2 + ". Compare."] };
        } },

    /* ===== Alg I.31: modeling cycle ===== */
    { id: "AlgI.31.g01", std: "Alg I.31", lvl: 1, name: "Name the first step of the modeling cycle",
        make(r) {
            const ctx = r.pick(["a school fundraiser", "a bus schedule", "a garden plan", "a ticket sale", "a bake sale", "a field trip", "a class party", "a recycling drive", "a book fair", "a sports banquet", "a mural project", "a lunch survey", "a bike repair", "a plant sale", "a choir trip", "a science night", "a coat drive", "a yearbook sale", "a chess club", "a track meet", "a food pantry", "a library display", "a talent show", "a water drive"]), ans = "Identify the question and the quantities.";
            return { q: "For " + ctx + ", what is the first step in the mathematical modeling cycle?", a: ans,
                ch: choices(r, ans, ["Report the answer.", "Compute with a formula.", "Ignore units."]),
                st: ["Modeling starts by understanding the situation.", "Name what you need to find and what you know."] };
        } },
    { id: "AlgI.31.g02", std: "Alg I.31", lvl: 1, name: "Choose a model for a simple situation",
        make(r) {
            const m = r.int(3, 8), b = r.int(2, 8), ans = "C = " + m + "x + " + b;
            return { q: "A gym charges §" + b + " to join and §" + m + " per visit. Which model gives the cost of x visits?", a: ans,
                ch: choices(r, ans, ["C = " + b + "x + " + m, "C = " + m + "x", "C = " + (m + b) + "x"]),
                st: ["The join fee is paid once: that is b.", "Each visit adds " + m + "."] };
        } },
    { id: "AlgI.31.g03", std: "Alg I.31", lvl: 2, name: "Solve the simplified model",
        make(r) {
            const m = r.int(3, 6), b = r.int(2, 8), x = r.int(4, 9), ans = "§" + (m * x + b);
            return { q: "Cost is C = " + m + "x + " + b + ". What is the cost of " + x + " visits?", a: ans,
                ch: choices(r, ans, ["§" + m * x, "§" + (m + x + b), "§" + b], ["§" + (m * x + b + m)]),
                st: ["Put " + x + " in for x.", "Multiply, then add the fee."] };
        } },
    { id: "AlgI.31.g04", std: "Alg I.31", lvl: 2, name: "Check whether a solution is feasible",
        make(r) {
            const n = r.int(2, 16), unit = r.pick(["visits", "tickets", "laps", "boxes", "trips", "seats"]), ans = "A person cannot make a negative number of " + unit + ".";
            return { q: "A model gives x = −" + n + " " + unit + ". Is that solution feasible?", a: ans,
                ch: choices(r, ans, ["Any number the model gives is feasible.", "It is feasible if the cost is positive.", "−" + n + " is even, so it is feasible."]),
                st: ["A solution must make sense in the real situation.", "A count of visits cannot be negative."] };
        } },
    { id: "AlgI.31.g05", std: "Alg I.31", lvl: 3, name: "Find the mistake in a modeling step",
        make(r) {
            const who = r.pick(NAMES), n = r.pick(["2.5", "3.5", "4.5", "1.5", "5.5"]);
            const ans = who + " skipped checking the solution in context.";
            return { q: who + " solves a model, gets x = " + n + " buses, and reports " + n + " buses with no comment. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The model should have used a negative number.", "Buses must be measured in miles."]),
                st: ["After solving, interpret the result in the real situation.", "A count of buses must be a whole number, so round up or explain."] };
        } },
    { id: "AlgI.31.g06", std: "Alg I.31", lvl: 3, name: "Interpret a model result",
        make(r) {
            const m = r.int(4, 8), b = r.int(5, 12), visits = r.int(4, 8), budget = m * visits + b, ans = visits + " visits";
            return { q: "Cost is C = " + m + "x + " + b + ". A budget of §" + budget + " pays for how many visits?", a: ans,
                ch: choices(r, ans, [String(budget) + " visits", (visits - 1) + " visits", (visits + 1) + " visits"], [(visits + 2) + " visits"]),
                st: ["Set " + m + "x + " + b + " equal to " + budget + ".", "Solve for x and check that the cost does not go over the budget."] };
        } },

    /* ===== Alg I.33: design an investigation ===== */
    { id: "AlgI.33.g01", std: "Alg I.33", lvl: 1, name: "What makes an investigation about association?",
        make(r) {
            const pair = r.pick(["grade and club", "sport and lunch", "period and bus", "team and instrument", "grade and sport", "club and lunch", "bus and period", "instrument and grade", "homeroom and sport", "lunch and club", "grade and bus", "team and lunch", "period and club", "instrument and sport", "homeroom and lunch", "bus and club", "grade and instrument", "sport and period", "team and bus", "lunch and instrument", "club and period", "homeroom and bus", "grade and lunch", "sport and instrument"]), ans = "Collect both " + pair + " from the same people.";
            return { q: "To see if " + pair + " are associated, what should an investigation do?", a: ans,
                ch: choices(r, ans, ["Collect only one variable.", "Ask different people for each variable.", "Guess the association first and skip data."]),
                st: ["Association is about how two variables go together.", "Each person needs a value for both variables."] };
        } },
    { id: "AlgI.33.g02", std: "Alg I.33", lvl: 1, name: "Which question can an investigation answer?",
        make(r) {
            const a = r.pick(["favorite sport", "club choice", "lunch type", "bus use", "instrument", "team"]), b = r.pick(["grade level", "period", "homeroom", "team", "bus use"]), ans = "Is " + a + " associated with " + b + "?"; if (a === b) return null;
            return { q: "Which question can an investigation answer about " + a + " and " + b + "?", a: ans,
                ch: choices(r, ans, ["What is 8 × 7?", "How tall is this one door?", "How many sides does a triangle have?"]),
                st: ["The question should involve two categorical variables.", "Data from a group can show whether they are associated."] };
        } },
    { id: "AlgI.33.g03", std: "Alg I.33", lvl: 2, name: "Choose a fair sample",
        make(r) {
            const pair = r.pick(["grade and club choice", "sport and lunch", "period and bus", "team and instrument", "grade and sport", "club and lunch", "homeroom and bus", "period and lunch", "grade and bus", "sport and club", "team and lunch", "instrument and period", "homeroom and sport", "bus and lunch", "grade and instrument", "club and period", "team and bus", "sport and homeroom", "lunch and period", "instrument and lunch", "grade and period", "club and team", "bus and instrument", "homeroom and lunch"]), ans = "Pick students at random to study " + pair + ".";
            return { q: "An investigation asks whether " + pair + " are associated. Which sample is best?", a: ans,
                ch: choices(r, ans, ["Ask only the math club.", "Ask only students who like sports.", "Ask the first 5 students in one hallway."]),
                st: ["A sample should represent the population.", "Random selection from the whole school is fairer than a convenience group."] };
        } },
    { id: "AlgI.33.g04", std: "Alg I.33", lvl: 2, name: "What belongs in a persuasive argument?",
        make(r) {
            const topic = r.pick(["club choice", "lunch type", "bus use", "sport choice", "instrument", "team", "homeroom", "period", "grade level", "favorite color", "shoe brand", "after-school plan", "reading habit", "phone use", "breakfast choice", "weekend plan", "music choice", "seat choice", "project topic", "lab partner", "field trip", "club day", "spirit wear", "library visit", "bus stop", "locker row"]), ans = "The " + topic + " data, the percents, and a claim they support.";
            return { q: "After collecting two-way table data about " + topic + ", what should a persuasive argument include?", a: ans,
                ch: choices(r, ans, ["Only the claim, with no data.", "Only the largest count.", "A guess with no percents."]),
                st: ["Compare row or column percents.", "Use those percents to support a claim about association."] };
        } },
    { id: "AlgI.33.g05", std: "Alg I.33", lvl: 3, name: "Find the mistake in an investigation plan",
        make(r) {
            const who = r.pick(NAMES), g1 = r.pick(["6th", "7th"]), g2 = r.pick(["8th", "9th"]), a = r.pick(["pets", "lunch", "clubs"]), b = r.pick(["sports", "buses", "phones"]);
            const ans = who + " asked two different groups. Each person needs both answers.";
            return { q: who + " asks " + g1 + " graders about " + a + " and " + g2 + " graders about " + b + ", then claims the variables are associated. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The sample is too large.", "Categorical data cannot be studied."]),
                st: ["Association needs both variables from the same individuals.", "Two separate groups cannot fill one two-way table."] };
        } },
    { id: "AlgI.33.g06", std: "Alg I.33", lvl: 3, name: "Does the argument match the data?",
        make(r) {
            const a = r.int(30, 50), b = a + r.int(1, 3), g1 = r.pick(["6th", "7th"]), g2 = r.pick(["8th", "9th"]), ans = "The percents are close, so the data do not show an association.";
            return { q: "In a survey, " + a + "% of " + g1 + " graders and " + b + "% of " + g2 + " graders walk to school. A student claims a strong association. Is the claim supported?", a: ans,
                ch: choices(r, ans, ["Any difference shows a strong association.", a + " and " + b + " are different numbers, so the claim holds.", "Percents cannot be compared."]),
                st: ["Compare the two percents.", "A gap of a few points is small, so it does not support a strong association."] };
        } },

    /* ===== Alg I.34: quantitative vs categorical ===== */
    { id: "AlgI.34.g01", std: "Alg I.34", lvl: 1, name: "Is the variable quantitative or categorical?",
        make(r) {
            const quant = r.next() < 0.5, q = quant ? r.pick(["height in centimeters", "number of pets", "test score", "minutes of sleep", "pages read", "steps walked", "quiz score", "book length", "practice minutes", "lap time", "water ounces", "plant height", "jump height", "bag weight"]) : r.pick(["favorite color", "type of pet", "bus or walk", "club name", "lunch choice", "team name", "favorite sport", "homeroom", "instrument", "shoe brand", "bus route", "club day", "lunch table", "seat row"]), ans = quant ? "Quantitative" : "Categorical";
            return { q: "Is " + q + " quantitative or categorical?", a: ans,
                ch: choices(r, ans, [quant ? "Categorical" : "Quantitative", "Neither", "Both"]),
                st: ["Quantitative variables are numerical measurements or counts.", "Categorical variables are labels or groups."] };
        } },
    { id: "AlgI.34.g02", std: "Alg I.34", lvl: 1, name: "Which variable is categorical?",
        make(r) {
            const ans = r.pick(["Type of pet", "Favorite color", "Bus or walk", "Club name", "Lunch choice", "Team name", "Favorite sport", "Homeroom", "Instrument", "Shoe brand", "Bus route", "Club day", "Lunch table", "Jersey color", "Project topic", "Seat row", "Music choice", "Weekend plan", "Breakfast choice", "Phone brand", "Book genre", "Field trip", "Spirit shirt", "Lab station", "Bus stop", "Locker row"]);
            return { q: "Which variable is categorical?", a: ans,
                ch: choices(r, ans, ["Number of pets", "Weight of a pet", "Age of a pet in years"]),
                st: ["A categorical variable sorts into groups.", "Type of pet is a label, not a measurement."] };
        } },
    { id: "AlgI.34.g03", std: "Alg I.34", lvl: 2, name: "Which display fits the data type?",
        make(r) {
            const kind = r.pick(["favorite sport", "club choice", "lunch type", "bus use", "team name", "instrument", "grade level", "homeroom", "shoe brand", "favorite color", "bus route", "club day", "lunch table", "music choice", "project topic", "seat row", "weekend plan", "breakfast choice", "phone brand", "book genre", "field trip", "spirit shirt", "lab station", "jersey color", "bus stop", "locker row"]), ans = "A bar graph of counts in each category";
            return { q: "Which display fits categorical data such as " + kind + "?", a: ans,
                ch: choices(r, ans, ["A histogram of heights", "A scatter plot of two measurements", "A box plot of test scores"]),
                st: ["Categorical data are counts in groups.", "A bar graph shows those counts."] };
        } },
    { id: "AlgI.34.g04", std: "Alg I.34", lvl: 2, name: "Which summary fits quantitative data?",
        make(r) {
            const kind = r.pick(["heights", "test scores", "minutes of sleep", "pages read", "steps walked", "quiz points", "book lengths", "practice minutes", "lap times", "water ounces", "plant heights", "shoe sizes", "commute times", "screen times", "lunch costs", "jump heights", "bag weights", "desk widths", "quiz scores", "page counts", "step counts", "sleep hours", "bus times", "snack costs"]), ans = "Mean and standard deviation, or a five-number summary";
            return { q: "Which summary fits quantitative data such as " + kind + "?", a: ans,
                ch: choices(r, ans, ["A list of category names only", "A two-way table of labels only", "The most common color"]),
                st: ["Quantitative data are numbers.", "Means, spreads, and five-number summaries describe numbers."] };
        } },
    { id: "AlgI.34.g05", std: "Alg I.34", lvl: 3, name: "Find the mistake in classifying a variable",
        make(r) {
            const who = r.pick(NAMES), lab = r.pick(["ZIP code", "jersey number", "room number"]);
            const ans = who + " treated a label as a measurement. " + lab + " is categorical.";
            return { q: who + " says " + lab + " is quantitative because it is written with digits. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", lab + " is quantitative because it can be averaged usefully.", lab + " is neither."]),
                st: ["Digits do not make a variable quantitative.", "A ZIP code is a label for a place, so it is categorical."] };
        } },
    { id: "AlgI.34.g06", std: "Alg I.34", lvl: 3, name: "Match the analysis to the data type",
        make(r) {
            const pair = r.pick(["grade and sport", "club and lunch", "period and bus", "team and instrument", "grade and club", "lunch and bus", "sport and period", "homeroom and club", "grade and bus", "sport and lunch", "team and lunch", "instrument and period", "homeroom and sport", "bus and club", "grade and instrument", "club and period", "team and bus", "sport and homeroom", "lunch and period", "instrument and lunch", "grade and period", "club and team", "bus and instrument", "homeroom and lunch", "grade and team", "club and sport"]), ans = "Two-way table for two categorical variables";
            return { q: "Which analysis matches two categorical variables such as " + pair + "?", a: ans,
                ch: choices(r, ans, ["Two-way table for two heights", "Mean of favorite colors", "Scatter plot of two labels"]),
                st: ["Two categorical variables can be shown in a two-way table.", "Means and scatter plots are for quantitative data."] };
        } },

    /* ===== Alg I.37: events as subsets ===== */
    { id: "AlgI.37.g01", std: "Alg I.37", lvl: 1, name: "Describe an event as a subset",
        make(r) {
            const kind = r.pick(["even", "odd", "greater than 4", "less than 3", "prime", "multiple of 3", "greater than 2", "at most 2", "less than 4", "greater than 3", "at least 5", "multiple of 2", "not 6", "1 or 2", "5 or 6", "less than 5", "greater than 1", "at most 3", "at least 4", "not prime", "square numbers", "less than 6", "greater than 5", "odd and greater than 2", "even and greater than 2", "less than 2"]);
            const sets = { even: "{2, 4, 6}", odd: "{1, 3, 5}", "greater than 4": "{5, 6}", "less than 3": "{1, 2}", prime: "{2, 3, 5}", "multiple of 3": "{3, 6}", "greater than 2": "{3, 4, 5, 6}", "at most 2": "{1, 2}", "less than 4": "{1, 2, 3}", "greater than 3": "{4, 5, 6}", "at least 5": "{5, 6}", "multiple of 2": "{2, 4, 6}", "not 6": "{1, 2, 3, 4, 5}", "1 or 2": "{1, 2}", "5 or 6": "{5, 6}", "less than 5": "{1, 2, 3, 4}", "greater than 1": "{2, 3, 4, 5, 6}", "at most 3": "{1, 2, 3}", "at least 4": "{4, 5, 6}", "not prime": "{1, 4, 6}", "square numbers": "{1, 4}", "less than 6": "{1, 2, 3, 4, 5}", "greater than 5": "{6}", "odd and greater than 2": "{3, 5}", "even and greater than 2": "{4, 6}", "less than 2": "{1}" };
            const ans = sets[kind];
            return { q: "A fair die is rolled. Which set is the event \"" + kind + "\"?", a: ans,
                ch: choices(r, ans, ["{1, 3, 5}", "{1, 2, 3, 4, 5, 6}", "{2, 4}", "{5, 6}", "{2, 4, 6}"].filter((x) => x !== ans).slice(0, 3)),
                st: ["List the outcomes in the sample space that match the event.", "Write those faces as a set."] };
        } },
    { id: "AlgI.37.g02", std: "Alg I.37", lvl: 1, name: "Union of two events",
        make(r) {
            const A = r.pick([[2, 4, 6], [2, 5, 6], [1, 4, 5], [3, 4, 6], [1, 5, 6], [2, 3, 6], [4, 5, 6], [1, 2, 6], [1, 3, 5], [2, 3, 4], [1, 4, 6], [3, 5, 6], [1, 2, 5], [2, 4, 5], [3, 4, 5], [1, 3, 6], [2, 5], [4, 6], [1, 6], [2, 3, 5], [1, 4], [3, 6], [4, 5], [1, 2, 4]]), B = r.pick([[1, 2, 3], [1, 2, 4], [2, 3, 5], [1, 3, 6], [4, 5, 6]]);
            const uni = [...new Set(A.concat(B))].sort((a, b) => a - b), ans = "{" + uni.join(", ") + "}";
            return { q: "On a die, A = {" + A.join(", ") + "} and B = {" + B.join(", ") + "}. What is A or B?", a: ans,
                ch: choices(r, ans, ["{2}" /* intersection */, "{" + A.filter((x) => !B.includes(x)).concat(B.filter((x) => !A.includes(x))).sort((a, b) => a - b).join(", ") + "}", "{1, 2, 3, 4, 5, 6}"], ["{" + A.join(", ") + "}"]),
                st: ["\"Or\" means union: outcomes in A, in B, or in both.", "Do not list an outcome twice."] };
        } },
    { id: "AlgI.37.g03", std: "Alg I.37", lvl: 2, name: "Intersection of two events",
        make(r) {
            const A = r.pick([[2, 4, 6], [2, 5, 6], [1, 2, 5], [3, 4, 5], [1, 3, 6], [2, 3, 4], [1, 4, 6], [2, 3, 5], [3, 5, 6], [1, 2, 6]]), B = r.pick([[1, 2, 3], [1, 2, 5], [2, 4, 5], [3, 5, 6], [1, 3, 4], [2, 3, 6]]); if (!A.some((x) => B.includes(x))) return null;
            const inter = A.filter((x) => B.includes(x)), ans = "{" + inter.join(", ") + "}";
            return { q: "On a die, A = {" + A.join(", ") + "} and B = {" + B.join(", ") + "}. What is A and B?", a: ans,
                ch: choices(r, ans, ["{" + [...new Set(A.concat(B))].sort((a, b) => a - b).join(", ") + "}" /* union */, "{" + A.filter((x) => !B.includes(x)).join(", ") + "}", "{" + B.filter((x) => !A.includes(x)).join(", ") + "}"], ["{" + A.join(", ") + "}"]),
                st: ["\"And\" means intersection: outcomes in both events.", "Keep only the outcomes that appear in both sets."] };
        } },
    { id: "AlgI.37.g04", std: "Alg I.37", lvl: 2, name: "Complement of an event",
        make(r) {
            const A = r.pick([[2, 4, 6], [1, 3, 5], [4, 5, 6], [1, 2], [5, 6], [1, 2, 3], [3, 6], [2, 3, 5], [1, 4, 6], [2, 5], [3, 4, 5], [1, 6], [2, 3, 4], [4, 6], [1, 2, 5], [3, 5, 6], [1, 3], [2, 4], [5], [1, 2, 3, 4], [2, 3, 6], [1, 4, 5], [3, 4], [2, 6], [1, 5], [4]]);
            const C = [1, 2, 3, 4, 5, 6].filter((x) => !A.includes(x)), ans = "{" + C.join(", ") + "}";
            return { q: "On a die, A = {" + A.join(", ") + "}. What is the complement of A?", a: ans,
                ch: choices(r, ans, ["{" + A.join(", ") + "}", "{1, 2, 3, 4, 5, 6}", "{" + C.slice(0, 2).join(", ") + "}"], ["{" + C[C.length - 1] + "}"]),
                st: ["The complement is every outcome not in A.", "The sample space is 1 through 6."] };
        } },
    { id: "AlgI.37.g05", std: "Alg I.37", lvl: 3, name: "Find the mistake with or vs and",
        make(r) {
            const who = r.pick(NAMES), Aarr = r.pick([[2, 4, 6], [2, 5, 6], [1, 4, 6], [2, 3, 5], [3, 4, 6], [1, 5, 6], [2, 4, 5], [1, 2, 6]]), Barr = r.pick([[1, 2, 3], [1, 2, 4], [2, 3, 5]]);
            const A = "{" + Aarr.join(", ") + "}", B = "{" + Barr.join(", ") + "}";
            const inter = Aarr.filter((x) => Barr.includes(x)); if (!inter.length) return null;
            const uni = "{" + [...new Set(Aarr.concat(Barr))].sort((a, b) => a - b).join(", ") + "}";
            const ans = who + " found the intersection. A or B is " + uni + ".";
            return { q: who + " says A = " + A + " or B = " + B + " is {" + inter.join(", ") + "}. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "A or B is {4, 6}.", "A or B is empty."]),
                st: ["\"Or\" is union, not intersection.", "The listed set is A and B, not A or B."] };
        } },
    { id: "AlgI.37.g06", std: "Alg I.37", lvl: 3, name: "Describe an event with categories",
        make(r) {
            const sport = r.pick(["soccer", "band", "art", "choir", "track", "drama", "tennis", "chess"]), grade = r.pick(["6th", "7th", "8th", "5th"]);
            const ans = "Students who play " + sport + " and are in " + grade + " grade";
            return { q: "In a two-way table of activity and grade, what does the intersection of \"" + sport + "\" and \"" + grade + " grade\" mean?", a: ans,
                ch: choices(r, ans, ["Students who play " + sport + " or are in " + grade + " grade", "Students who play " + sport + " but are not in " + grade + " grade", "All " + grade + " graders"]),
                st: ["Intersection means both conditions.", "The student must meet both the activity and the grade."] };
        } },

    /* ===== Alg I.40: conditional probability in everyday language ===== */
    { id: "AlgI.40.g01", std: "Alg I.40", lvl: 1, name: "Read a conditional statement",
        make(r) {
            const art = (w) => (/^[aeiou]/.test(w) ? "an " : "a ") + w;
            const a = r.pick(["dog", "bike", "phone", "tablet", "scooter", "watch"]), b = r.pick(["cat", "bus pass", "locker", "instrument", "helmet", "backpack"]);
            if (a === b) return null;
            const ans = "The chance a student has " + art(a) + ", given that the student has " + art(b) + ".";
            return { q: "What does P(" + a + " | " + b + ") mean in everyday language?", a: ans,
                ch: choices(r, ans, ["The chance a student has " + art(b) + ", given that the student has " + art(a) + ".", "The chance a student has " + art(a) + " and " + art(b) + ".", "The chance a student has " + art(a) + " or " + art(b) + "."]),
                st: ["The event after the bar is the given condition.", "Here we already know the second event happened."] };
        } },
    { id: "AlgI.40.g02", std: "Alg I.40", lvl: 1, name: "Independence in everyday language",
        make(r) {
            const pair = r.pick(["two coin tosses", "two spinner spins", "two card draws with replacement", "two dice rolls", "two marble draws with replacement", "two number-cube rolls", "two fair spins", "two independent draws", "two wheel spins", "two token draws with replacement", "two chip draws with replacement", "two bead draws with replacement", "two cube rolls", "two fair coins", "two separate spins", "two replaced draws", "two independent rolls", "two spinner turns", "two dice throws", "two marble draws put back", "two card draws put back", "two number cubes", "two fair wheels", "two independent spins"]), ans = "Knowing one event happened does not change the chance of the other.";
            return { q: "What does it mean for " + pair + " to be independent?", a: ans,
                ch: choices(r, ans, ["The two events cannot both happen.", "The two events always happen together.", "One event causes the other."]),
                st: ["Independent means the given information does not change the probability.", "P(A | B) = P(A)."] };
        } },
    { id: "AlgI.40.g03", std: "Alg I.40", lvl: 2, name: "Which sentence is conditional?",
        make(r) {
            const a = r.pick(["band", "choir", "art", "drama", "chess", "robotics"]), b = r.pick(["soccer", "track", "tennis", "swim"]), ans = "If a student is in " + a + ", what is the chance the student also does " + b + "?";
            return { q: "Which question is about conditional probability?", a: ans,
                ch: choices(r, ans, ["What is the chance a student does " + b + "?", "How many students are in " + a + "?", "What is the chance a student is in " + a + " or does " + b + "?"]),
                st: ["A conditional question restricts the group first.", "The \"if\" clause is the given condition."] };
        } },
    { id: "AlgI.40.g04", std: "Alg I.40", lvl: 2, name: "Explain independence with a coin",
        make(r) {
            const obj = r.pick(["coin tosses", "spinner spins", "dice rolls", "card draws", "marble draws", "number cubes", "fair spins", "wheel spins", "token draws", "chip draws", "bead draws", "cube rolls", "fair coins", "separate spins", "replaced draws", "independent rolls", "spinner turns", "dice throws", "fair wheels", "independent spins", "coin flips", "die rolls", "marble pulls", "card picks", "tile draws", "disk draws"]), ans = "The first " + obj.split(" ")[0] + " does not change the chance of the second.";
            return { q: "Why are two " + obj + " independent?", a: ans,
                ch: choices(r, ans, ["The second result must match the first.", "The object remembers the first result.", "The same result cannot happen twice."]),
                st: ["Each trial still has the same chance as before.", "The first result does not change that."] };
        } },
    { id: "AlgI.40.g05", std: "Alg I.40", lvl: 3, name: "Find the mistake in everyday language",
        make(r) {
            const who = r.pick(NAMES), a = r.pick(["dog", "bike", "phone", "scooter"]), b = r.pick(["cat", "bus", "locker", "helmet"]);
            const ans = who + " swapped the condition. P(A | B) is the chance of A given B.";
            return { q: who + " says P(" + a + " | " + b + ") means the chance of a " + b + " given a " + a + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "P(" + a + " | " + b + ") means " + a + " and " + b + ".", "P(" + a + " | " + b + ") means " + a + " or " + b + "."]),
                st: ["The event after the bar is the condition.", "P(dog | cat) starts with students who have a cat."] };
        } },
    { id: "AlgI.40.g06", std: "Alg I.40", lvl: 3, name: "Are the events independent in context?",
        make(r) {
            const pair = r.pick([["sleeping late", "it is a weekend"], ["wearing a coat", "it is cold"], ["carrying an umbrella", "it is raining"], ["wearing shorts", "it is hot"], ["using a flashlight", "the lights are out"], ["bringing a lunch", "the cafeteria is closed"], ["riding a bike", "the weather is dry"], ["staying inside", "it is storming"], ["wearing boots", "it is snowing"], ["opening a window", "the room is warm"], ["taking a bus", "the car is gone"], ["packing a jacket", "the forecast is cool"], ["using a lamp", "it is dark"], ["wearing a hat", "the sun is bright"], ["bringing water", "practice is long"], ["staying home", "school is closed"], ["wearing gloves", "it is freezing"], ["using a fan", "the room is hot"], ["taking notes", "the teacher is talking"], ["raising a hand", "there is a question"], ["wearing sneakers", "there is gym"], ["bringing a book", "there is silent reading"], ["using headphones", "the room is loud"], ["packing a snack", "lunch is late"]]);
            const ans = "Not independent: " + pair[1] + " changes the chance.";
            return { q: "Event A: " + pair[0] + ". Event B: " + pair[1] + ". Are A and B independent?", a: ans,
                ch: choices(r, ans, ["Independent: the second event does not matter.", "Independent: the first event causes the second.", "Not independent: the two events cannot both happen."]),
                st: ["Compare the overall chance with the chance given the second event.", "If those chances differ, the events are not independent."] };
        } },
];
