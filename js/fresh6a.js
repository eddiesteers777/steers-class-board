/* ==========================================
   Anchor Board — Fresh numbers templates, 6th grade: 6.1–6.9, 6.12–6.14.
   Pure; checked by tools/fresh/fresh.test.mjs with the separate solvers in tools/fresh/solve-fresh6a.mjs.
   Levels: 1 on-ramp, 2 on level, 3 stretch (ACAP: unfamiliar context, multi-step, error-fix — not bigger numbers).
   make(r) returns { q, a, ch, st } or null to try other numbers. Each wrong choice is a real mistake, named beside it.
========================================== */
import { F, frac, choices, gcd } from "./freshCore.js?v=2";

const NAMES = ["Ava", "Ben", "Mia", "Lee", "Zoe", "Kai", "Ana", "Eli", "Ivy", "Sam"];
const S = (n) => (n < 0 ? "−" + Math.abs(n) : String(n));
const SF = (n, d) => frac(F(n, d));
const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);
const simp = (a, b) => { const g = gcd(a, b); return [a / g, b / g]; };
const rat = (a, b, how) => (how === "colon" ? a + ":" + b : how === "to" ? a + " to " + b : a + "/" + b);
const dec = (n, p) => { const s = Math.abs(n), w = Math.floor(s / 10 ** p), f = String(s % 10 ** p).padStart(p, "0"); return (n < 0 ? "−" : "") + w + "." + f; };
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const pow = (b, e) => b + String(e).split("").map((d) => SUP[+d]).join("");

export const TEMPLATES = [
    /* ===== 6.1: ratio notation and ratio language ===== */
    { id: "6.1.g01", std: "6.1", lvl: 1, name: "Write a part-to-part ratio",
        make(r) {
            const a = r.int(2, 9), b = r.int(2, 9); if (a === b) return null;
            const how = r.pick(["colon", "to", "slash"]), ans = rat(a, b, how);
            return { q: "A bag has " + a + " red marbles and " + b + " blue marbles. What is the ratio of red to blue, written " + (how === "colon" ? "with a colon" : how === "to" ? "with the word to" : "as a fraction") + "?", a: ans,
                ch: choices(r, ans, [rat(b, a, how) /* swapped */, rat(a, a + b, how) /* part to whole */, rat(b, a + b, how)]),
                st: ["Red is named first, so red is the first number.", "Blue is named second, so blue is the second number."] };
        } },
    { id: "6.1.g02", std: "6.1", lvl: 1, name: "Read a part-to-whole ratio",
        make(r) {
            const a = r.int(3, 12), b = r.int(3, 12); if (a === b) return null;
            const ans = a + " to " + (a + b);
            return { q: "A class has " + a + " boys and " + b + " girls. Which ratio is boys to all students?", a: ans,
                ch: choices(r, ans, [a + " to " + b /* part to part */, b + " to " + a, b + " to " + (a + b)]),
                st: ["All students means boys plus girls.", "Boys come first, then the total."] };
        } },
    { id: "6.1.g03", std: "6.1", lvl: 2, name: "Write an equivalent ratio",
        make(r) {
            const a = r.int(2, 6), b = r.int(2, 7), k = r.int(2, 5); if (a === b) return null;
            const ans = a * k + ":" + b * k;
            return { q: "Which ratio is equivalent to " + a + ":" + b + "?", a: ans,
                ch: choices(r, ans, [a + k + ":" + (b + k) /* added instead of multiplied */, a * k + ":" + b /* only one part scaled */, a + ":" + b * k]),
                st: ["An equivalent ratio multiplies both parts by the same number.", "Multiply " + a + " and " + b + " by " + k + "."] };
        } },
    { id: "6.1.g04", std: "6.1", lvl: 2, name: "Describe a ratio in words",
        make(r) {
            const a = r.int(2, 8), b = r.int(2, 8); if (a === b) return null;
            const ans = "For every " + a + " cups of flour there are " + b + " cups of milk.";
            return { q: "A recipe uses flour and milk in the ratio " + a + ":" + b + ". What does that mean?", a: ans,
                ch: choices(r, ans, ["For every " + b + " cups of flour there are " + a + " cups of milk." /* swapped */, "There are " + a + " cups of flour and " + b + " cups of milk in all, and no more." /* treated as amounts, not a ratio */, "The recipe uses " + (a + b) + " cups in all."]),
                st: ["The first number goes with the first thing named: flour.", "The second number goes with milk. The ratio can be scaled up."] };
        } },
    { id: "6.1.g05", std: "6.1", lvl: 3, name: "Find the mistake in a ratio",
        make(r) {
            const who = r.pick(NAMES), a = r.int(3, 9), b = r.int(3, 9); if (a === b) return null;
            const ans = who + " wrote blue to red. Red to blue is " + a + ":" + b + ".";
            return { q: who + " says a bag with " + a + " red and " + b + " blue marbles has red to blue ratio " + b + ":" + a + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right." /* did not check the order */, "The ratio should be " + a + ":" + (a + b) + "." /* part to whole */, "The ratio should be " + (a + b) + ":" + b + "."]),
                st: ["The order of the words tells the order of the numbers.", "Red is named first, so red's count comes first."] };
        } },
    { id: "6.1.g06", std: "6.1", lvl: 3, name: "Which statement matches the ratio?",
        make(r) {
            const a = r.int(2, 8), b = r.int(3, 9); if (a === b) return null;
            const ans = "The number of dogs is " + a + "/" + b + " of the number of cats.";
            return { q: "The ratio of dogs to cats is " + a + ":" + b + ". Which statement is true?", a: ans,
                ch: choices(r, ans, ["The number of cats is " + a + "/" + b + " of the number of dogs." /* swapped */, "There are " + a + " dogs and " + b + " cats, and that is all." /* treated as exact counts */, "Dogs and cats are equal in number."]),
                st: ["Dogs to cats " + a + ":" + b + " means dogs ÷ cats = " + a + "/" + b + ".", "The counts can be " + a + " and " + b + ", or any multiple of those."] };
        } },

    /* ===== 6.2: unit rates ===== */
    { id: "6.2.g01", std: "6.2", lvl: 1, name: "Find a unit rate",
        make(r) {
            const k = r.int(3, 12), n = r.int(2, 8), tot = k * n;
            const ans = k + " miles in 1 hour";
            return { q: "A bike travels " + tot + " miles in " + n + " hours at a steady pace. What is the unit rate?", a: ans,
                ch: choices(r, ans, [tot + " miles in 1 hour" /* used the total */, n + " miles in 1 hour" /* used the hours */, k + " hours in 1 mile" /* flipped the units */], [ (k + 1) + " miles in 1 hour"]),
                st: ["A unit rate is the amount for 1 unit of the second quantity.", "Divide miles by hours: " + tot + " ÷ " + n + "."] };
        } },
    { id: "6.2.g02", std: "6.2", lvl: 1, name: "Price per item",
        make(r) {
            const k = r.int(2, 9), n = r.int(3, 8), tot = k * n;
            const ans = "§" + k + " for 1 notebook";
            return { q: n + " notebooks cost §" + tot + ". What is the unit price?", a: ans,
                ch: choices(r, ans, ["§" + tot + " for 1 notebook", "§" + n + " for 1 notebook", "§" + k + " for " + n + " notebooks"], ["§" + (k + 1) + " for 1 notebook"]),
                st: ["Unit price is the cost of 1 notebook.", "Divide the total cost by the number of notebooks."] };
        } },
    { id: "6.2.g03", std: "6.2", lvl: 2, name: "Compare two unit rates",
        make(r) {
            const a = r.int(3, 8), b = r.int(3, 8); if (a === b) return null;
            const n1 = r.int(2, 5), n2 = r.int(2, 6); if (n1 === n2) return null;
            const better = a < b ? "Store A" : "Store B", worse = a < b ? "Store B" : "Store A";
            const ans = better + " is the better buy.";
            return { q: "Store A sells " + n1 + " pens for §" + a * n1 + ". Store B sells " + n2 + " pens for §" + b * n2 + ". Which is the better buy?", a: ans,
                ch: choices(r, ans, [worse + " is the better buy." /* picked the higher unit price */, "They cost the same per pen.", "Store A, because it sells fewer pens."]),
                st: ["Find the price of 1 pen at each store.", "The better buy is the lower unit price."] };
        } },
    { id: "6.2.g04", std: "6.2", lvl: 2, name: "Use a unit rate to find a total",
        make(r) {
            const k = r.int(4, 12), n = r.int(3, 9), ans = String(k * n) + " miles";
            return { q: "A car goes " + k + " miles on 1 gallon. How far does it go on " + n + " gallons?", a: ans,
                ch: choices(r, ans, [String(k + n) + " miles" /* added */, String(k) + " miles", String(n) + " miles"], [String(k * n + k) + " miles"]),
                st: ["The unit rate is " + k + " miles per gallon.", "Multiply the unit rate by " + n + " gallons."] };
        } },
    { id: "6.2.g05", std: "6.2", lvl: 3, name: "Find the mistake in a unit rate",
        make(r) {
            const who = r.pick(NAMES), k = r.int(4, 10), n = r.int(3, 7), tot = k * n;
            const ans = who + " divided hours by miles. The unit rate is " + k + " miles in 1 hour.";
            return { q: who + " says " + tot + " miles in " + n + " hours is a unit rate of " + n + " hours in 1 mile. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The unit rate is " + tot + " miles in 1 hour.", "The unit rate is " + n + " miles in 1 hour."]),
                st: ["A unit rate of speed is miles for 1 hour, not hours for 1 mile.", "Divide miles by hours."] };
        } },
    { id: "6.2.g06", std: "6.2", lvl: 3, name: "Which plan has the lower unit rate?",
        make(r) {
            const a = r.int(3, 7), b = a + r.int(1, 3), n1 = r.int(4, 8), n2 = r.int(3, 7);
            const ans = "Plan A: §" + a + " per visit";
            return { q: "Plan A costs §" + a * n1 + " for " + n1 + " visits. Plan B costs §" + b * n2 + " for " + n2 + " visits. Which unit rate is lower?", a: ans,
                ch: choices(r, ans, ["Plan B: §" + b + " per visit", "They are equal: both plans cost the same.", "Plan A: §" + a * n1 + " per visit"]),
                st: ["Find the cost of 1 visit for each plan.", "Compare those unit rates. The lower one is the better rate."] };
        } },

    /* ===== 6.3: ratio and rate reasoning ===== */
    { id: "6.3.g01", std: "6.3", lvl: 1, name: "Find a missing value in a ratio table",
        make(r) {
            const a = r.int(2, 6), b = r.int(3, 8), k = r.int(2, 5); if (a === b) return null;
            const ans = String(b * k);
            return { q: "The ratio of red to blue is " + a + ":" + b + ". A table shows " + a * k + " red. How many blue?", a: ans,
                ch: choices(r, ans, [String(a * k) /* copied red */, String(b) /* used the first row */, String(a * k + b)], [String(b * k + b), String(b * (k + 1))]),
                st: ["The table multiplies both parts by " + k + ".", "Multiply the blue part, " + b + ", by " + k + "."] };
        } },
    { id: "6.3.g02", std: "6.3", lvl: 1, name: "Find a percent of a number",
        make(r) {
            const p = r.pick([10, 20, 25, 40, 50, 75]), n = r.pick([20, 40, 60, 80, 100, 120]), ans = String((p * n) / 100);
            if ((p * n) % 100) return null;
            return { q: "What is " + p + "% of " + n + "?", a: ans,
                ch: choices(r, ans, [String(p) /* wrote the percent */, String(n - (p * n) / 100) /* found the rest */, String(p * n)], [String((p * n) / 100 + 5), String(Math.max(1, (p * n) / 100 - 5))]),
                st: [p + "% means " + p + " out of 100.", "Multiply " + n + " by " + p + "/100."] };
        } },
    { id: "6.3.g03", std: "6.3", lvl: 2, name: "Convert a measurement with a ratio",
        make(r) {
            const ft = r.int(2, 15), unit = r.pick(["feet", "yards"]), ans = unit === "feet" ? String(ft * 12) + " inches" : String(ft * 3) + " feet";
            return { q: unit === "feet" ? "How many inches are in " + ft + " feet?" : "How many feet are in " + ft + " yards?", a: ans,
                ch: choices(r, ans, [String(ft) + " inches", String(ft * 10) + " inches" /* used 10 */, String(ft + 12) + " inches"], [String(ft * 12 + 12) + " inches"]),
                st: ["1 foot is 12 inches.", "Multiply " + ft + " by 12."] };
        } },
    { id: "6.3.g04", std: "6.3", lvl: 2, name: "Solve a percent problem in context",
        make(r) {
            const p = r.pick([10, 20, 25, 40, 50]), n = r.pick([20, 40, 60, 80, 100, 120]), part = (p * n) / 100; if (part % 1) return null;
            const ans = String(part) + " students";
            return { q: p + "% of " + n + " students walk to school. How many students walk?", a: ans,
                ch: choices(r, ans, [String(p) + " students", String(n - part) + " students" /* found who do not walk */, String(n) + " students"], [String(part + 5) + " students"]),
                st: ["Find " + p + "% of " + n + ".", "Percent of a number is the number times the percent over 100."] };
        } },
    { id: "6.3.g05", std: "6.3", lvl: 3, name: "Find the mistake in a ratio table",
        make(r) {
            const who = r.pick(NAMES), a = r.int(2, 5), b = r.int(3, 7), k = r.int(2, 4); if (a === b) return null;
            const ans = who + " added " + k + ". Both parts must be multiplied by " + k + ".";
            return { q: who + " says the ratio " + a + ":" + b + " becomes " + (a + k) + ":" + (b + k) + " in the next row of the table. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "Only the first part should change.", "The next row should be " + a + ":" + (b * k) + "."]),
                st: ["Equivalent ratios scale by multiplying, not by adding the same number.", "Multiply " + a + " and " + b + " by the same factor."] };
        } },
    { id: "6.3.g06", std: "6.3", lvl: 3, name: "Compare two rates to decide",
        make(r) {
            const a = r.int(4, 8), b = r.int(5, 10); if (a === b) return null;
            const t1 = r.int(2, 4), t2 = r.int(3, 5);
            const far = a * t1 === b * t2 ? null : a * t1 > b * t2 ? "Runner A" : "Runner B"; if (!far) return null;
            const ans = far + " goes farther.";
            return { q: "Runner A goes " + a + " meters each second for " + t1 + " seconds. Runner B goes " + b + " meters each second for " + t2 + " seconds. Who goes farther?", a: ans,
                ch: choices(r, ans, [(far === "Runner A" ? "Runner B" : "Runner A") + " goes farther." /* compared rates only, or times only */, "They go the same distance.", "Runner A, because A runs fewer seconds."]),
                st: ["Find each distance: rate times time.", "Compare the two distances, not just the rates."] };
        } },

    /* ===== 6.4: divide fractions ===== */
    { id: "6.4.g01", std: "6.4", lvl: 1, name: "Divide a whole number by a unit fraction",
        make(r) {
            const n = r.int(2, 12), d = r.int(2, 8), ans = String(n * d);
            return { q: "Find: " + n + " ÷ {1/" + d + "}", a: ans,
                ch: choices(r, ans, [SF(n, d) /* multiplied by 1/d */, String(n) /* left it */, String(d)], [String(n * d + d), String(n + d)]),
                st: ["Dividing by {1/" + d + "} asks how many " + d + "ths fit in " + n + ".", "Multiply " + n + " by " + d + "."] };
        } },
    { id: "6.4.g02", std: "6.4", lvl: 1, name: "Divide a unit fraction by a whole number",
        make(r) {
            const d = r.int(2, 8), n = r.int(2, 7), ans = SF(1, d * n);
            return { q: "Find: {1/" + d + "} ÷ " + n, a: ans,
                ch: choices(r, ans, [SF(n, d) /* multiplied instead */, SF(1, d) /* left it */, String(n)], [SF(1, d + n), SF(1, d * n + 1)]),
                st: ["Dividing by " + n + " splits {1/" + d + "} into " + n + " equal parts.", "The denominator becomes " + d + " × " + n + "."] };
        } },
    { id: "6.4.g03", std: "6.4", lvl: 2, name: "Divide two fractions",
        make(r) {
            const a = r.int(1, 4), b = r.int(2, 6), c = r.int(1, 4), d = r.int(2, 6);
            if (a >= b || c >= d) return null;
            const num = a * d, den = b * c, [sn, sd] = simp(num, den), ans = SF(sn, sd);
            const wrong1 = SF(...simp(a * c, b * d)), wrong2 = SF(...simp(a * d, b * c + 1));
            return { q: "Find: {" + a + "/" + b + "} ÷ {" + c + "/" + d + "}", a: ans,
                ch: choices(r, ans, [wrong1 /* multiplied without the reciprocal */, SF(...simp(b * c, a * d)) /* flipped the first fraction */, wrong2], [SF(a, b), SF(c, d)]),
                st: ["Keep the first fraction. Flip the second fraction.", "Multiply across, then simplify."] };
        } },
    { id: "6.4.g04", std: "6.4", lvl: 2, name: "How many servings in a fraction of a pan?",
        make(r) {
            const pans = r.int(2, 8), d = r.pick([2, 3, 4, 5]), ans = String(pans * d) + " servings";
            return { q: "A pan holds " + pans + " cups of trail mix. Each serving is {1/" + d + "} cup. How many servings are there?", a: ans,
                ch: choices(r, ans, [String(pans) + " servings", SF(pans, d) + " servings" /* divided the wrong way */, String(d) + " servings"], [String(pans * d + d) + " servings"]),
                st: ["This is " + pans + " ÷ {1/" + d + "}.", "How many " + d + "ths fit in " + pans + " cups?"] };
        } },
    { id: "6.4.g05", std: "6.4", lvl: 3, name: "Find the mistake in fraction division",
        make(r) {
            const who = r.pick(NAMES), a = 1, b = r.int(2, 5), c = 1, d = r.int(2, 6); if (b === d) return null;
            const [sn, sd] = simp(d, b), ans = who + " multiplied without flipping. The quotient is " + SF(sn, sd) + ".";
            return { q: who + " says {" + a + "/" + b + "} ÷ {" + c + "/" + d + "} = {" + a * c + "/" + b * d + "}. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", who + " should have flipped the first fraction.", "The quotient is {" + b + "/" + d + "}."]),
                st: ["To divide by a fraction, multiply by its reciprocal.", "Flip {" + c + "/" + d + "} to " + d + ", then multiply."] };
        } },
    { id: "6.4.g06", std: "6.4", lvl: 3, name: "Interpret a fraction quotient",
        make(r) {
            const n = r.int(2, 8), d = r.pick([2, 3, 4, 5]), ans = String(n * d) + " pieces";
            return { q: "A ribbon is " + n + " feet long. It is cut into pieces that are {1/" + d + "} foot long. How many pieces are there?", a: ans,
                ch: choices(r, ans, [String(n) + " pieces", SF(n, d) + " pieces", String(d) + " pieces"], [String(n + d) + " pieces"]),
                st: ["Ask how many {1/" + d + "}-foot pieces fit in " + n + " feet.", "That is " + n + " ÷ {1/" + d + "}."] };
        } },

    /* ===== 6.5: divide multi-digit whole numbers ===== */
    { id: "6.5.g01", std: "6.5", lvl: 1, name: "Divide a 3-digit number by a 1-digit number", maxNum: 400,
        make(r) {
            const d = r.int(3, 9), q = r.int(12, 40), n = d * q, ans = String(q);
            return { q: "Find: " + n + " ÷ " + d, a: ans,
                ch: choices(r, ans, [String(q + 1), String(q - 1), String(n - d)], [String(d), String(q + 10)]),
                st: ["Use the standard division algorithm.", "Check: " + d + " times the quotient should rebuild " + n + "."] };
        } },
    { id: "6.5.g02", std: "6.5", lvl: 1, name: "Divide with a remainder", maxNum: 300,
        make(r) {
            const d = r.int(4, 9), q = r.int(11, 30), rem = r.int(1, d - 1), n = d * q + rem, ans = q + " R" + rem;
            return { q: "Find: " + n + " ÷ " + d, a: ans,
                ch: choices(r, ans, [q + " R0" /* dropped the remainder */, q + " R" + (d - rem), (q + 1) + " R" + rem], [q + " R1", (q - 1) + " R" + rem]),
                st: ["Divide until the leftover is less than " + d + ".", "The leftover is the remainder."] };
        } },
    { id: "6.5.g03", std: "6.5", lvl: 2, name: "Divide a 4-digit number by a 2-digit number", maxNum: 2400,
        make(r) {
            const d = r.pick([12, 15, 16, 20, 24, 25]), q = r.int(40, 80), n = d * q; if (n < 1000 || n > 2400) return null;
            const ans = String(q);
            return { q: "Find: " + n + " ÷ " + d, a: ans,
                ch: choices(r, ans, [String(q + 1), String(q - 1), String(Math.round(n / (d + 1)))], [String(q + 2), String(d)]),
                st: ["Estimate first: " + n + " ÷ " + d + " is near " + q + ".", "Then divide with the standard algorithm and check by multiplying."] };
        } },
    { id: "6.5.g04", std: "6.5", lvl: 2, name: "Share items equally in a story",
        make(r) {
            const d = r.int(6, 12), q = r.int(14, 28), n = d * q, ans = String(q) + " each";
            return { q: n + " pencils are packed equally into " + d + " boxes. How many pencils are in each box?", a: ans,
                ch: choices(r, ans, [String(d) + " each", String(n - d) + " each", String(q + 1) + " each"], [String(q - 1) + " each"]),
                st: ["Equal groups means divide.", "Divide " + n + " by " + d + "."] };
        } },
    { id: "6.5.g05", std: "6.5", lvl: 3, name: "Find the mistake in long division",
        make(r) {
            const who = r.pick(NAMES), d = r.int(4, 8), q = r.int(15, 28), n = d * q;
            const ans = who + " stopped too soon. " + n + " ÷ " + d + " = " + q + ".";
            return { q: who + " says " + n + " ÷ " + d + " = " + (q - 2) + " because " + d + " × " + (q - 2) + " is close to " + n + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The quotient should be " + d + ".", "The quotient should be " + n + "."]),
                st: ["A quotient is right only when divisor times quotient equals the dividend, with no leftover here.", "Check by multiplying " + d + " by the claimed quotient."] };
        } },
    { id: "6.5.g06", std: "6.5", lvl: 3, name: "Interpret a remainder in context",
        make(r) {
            const d = r.int(5, 9), q = r.int(8, 16), rem = r.int(1, d - 1), n = d * q + rem;
            const ans = String(q + 1) + " vans";
            return { q: n + " students need vans that hold " + d + " students each. How many vans are needed so every student has a seat?", a: ans,
                ch: choices(r, ans, [String(q) + " vans" /* dropped the remainder */, String(q) + " R" + rem + " vans" /* left a remainder in the answer */, String(d) + " vans"], [String(q + 2) + " vans"]),
                st: ["Divide " + n + " by " + d + ". There is a remainder of " + rem + ".", "Those leftover students still need a van, so round the number of vans up."] };
        } },

    /* ===== 6.6: decimal operations ===== */
    { id: "6.6.g01", std: "6.6", lvl: 1, name: "Add two decimals",
        make(r) {
            const a = r.int(12, 85), b = r.int(11, 79), ans = dec(a + b, 1);
            return { q: "Find: " + dec(a, 1) + " + " + dec(b, 1), a: ans,
                ch: choices(r, ans, [dec(a + b, 2) /* lined up the wrong place */, dec(Math.abs(a - b), 1), dec(a + b + 10, 1)], [dec(a + b + 1, 1)]),
                st: ["Line up the decimal points.", "Add as whole numbers, then put the decimal point back."] };
        } },
    { id: "6.6.g02", std: "6.6", lvl: 1, name: "Subtract two decimals",
        make(r) {
            const a = r.int(40, 95), b = r.int(12, 39), ans = dec(a - b, 1);
            return { q: "Find: " + dec(a, 1) + " − " + dec(b, 1), a: ans,
                ch: choices(r, ans, [dec(a + b, 1) /* added */, dec(a - b, 2), dec(b, 1)], [dec(a - b + 10, 1)]),
                st: ["Line up the decimal points.", "Subtract as whole numbers, then put the decimal point back."] };
        } },
    { id: "6.6.g03", std: "6.6", lvl: 2, name: "Multiply decimals",
        make(r) {
            const a = r.int(12, 35), b = r.int(2, 8), ans = dec(a * b, 1);
            return { q: "Find: " + dec(a, 1) + " × " + b, a: ans,
                ch: choices(r, ans, [dec(a * b, 2) /* too many decimal places */, String(a * b) /* dropped the decimal */, dec(a + b, 1)], [dec(a * b + 10, 1)]),
                st: ["Multiply as whole numbers: " + a + " × " + b + ".", "The factor " + dec(a, 1) + " has 1 decimal place, so the product has 1 decimal place."] };
        } },
    { id: "6.6.g04", std: "6.6", lvl: 2, name: "Divide decimals",
        make(r) {
            const q = r.int(3, 12), d = r.pick([2, 4, 5]), n = q * d, ans = String(q);
            return { q: "Find: " + dec(n, 1) + " ÷ " + dec(d, 1), a: ans,
                ch: choices(r, ans, [dec(q, 1) /* left a decimal */, String(q * 10), String(n)], [String(q + 1), String(q - 1)]),
                st: ["Move both decimal points the same number of places so the divisor is a whole number.", "Then divide as whole numbers."] };
        } },
    { id: "6.6.g05", std: "6.6", lvl: 3, name: "Find the mistake in a decimal product",
        make(r) {
            const who = r.pick(NAMES), a = r.int(15, 28), b = r.int(3, 7), prod = a * b;
            const ans = who + " put the decimal in the wrong place. The product is " + dec(prod, 1) + ".";
            return { q: who + " says " + dec(a, 1) + " × " + b + " = " + dec(prod, 2) + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The product is " + prod + ".", "The product is " + dec(a + b, 1) + "."]),
                st: ["Count the decimal places in the factors. There is 1.", "The product must have 1 decimal place."] };
        } },
    { id: "6.6.g06", std: "6.6", lvl: 3, name: "Use decimal operations in a story",
        make(r) {
            const who = r.pick(NAMES), item = r.pick(["notebooks", "folders", "markers", "erasers"]), price = r.int(15, 45), n = r.int(3, 6), paid = r.int(price * n + 10, price * n + 80);
            if ((paid - price * n) % 1) return null;
            const ans = "§" + dec(paid - price * n, 1);
            return { q: who + " buys " + n + " " + item + " at §" + dec(price, 1) + " each and pays with §" + dec(paid, 1) + ". How much change does " + who + " get?", a: ans,
                ch: choices(r, ans, ["§" + dec(price * n, 1) /* gave the cost */, "§" + dec(paid - price, 1) /* paid for only one */, "§" + dec(paid, 1)], ["§" + dec(paid - price * n + 10, 1)]),
                st: ["First find the cost: " + n + " × §" + dec(price, 1) + ".", "Then subtract that cost from the amount paid."] };
        } },

    /* ===== 6.7: distributive property ===== */
    { id: "6.7.g01", std: "6.7", lvl: 1, name: "Rewrite a sum with a common factor",
        make(r) {
            const g = r.int(2, 6), a = r.int(2, 7), b = r.int(2, 7); if (a === b || gcd(a, b) !== 1) return null;
            const ans = g + "(" + a + " + " + b + ")";
            return { q: "Rewrite " + g * a + " + " + g * b + " using the distributive property.", a: ans,
                ch: choices(r, ans, [g + "(" + a + " + " + g * b + ")" /* factored only one term */, (g * a) + "(" + 1 + " + " + b + ")", g + " + (" + a + " + " + b + ")"], [g + "(" + a + " × " + b + ")"]),
                st: ["Find the greatest common factor of the two addends.", "Write that factor outside parentheses around the leftover sum."] };
        } },
    { id: "6.7.g02", std: "6.7", lvl: 1, name: "Evaluate a factored sum",
        make(r) {
            const g = r.int(3, 8), a = r.int(2, 6), b = r.int(2, 6), ans = String(g * (a + b));
            return { q: "Find: " + g + "(" + a + " + " + b + ")", a: ans,
                ch: choices(r, ans, [String(g + a + b) /* added all three */, String(g * a + b) /* multiplied only the first */, String(g * a * b)], [String(g * (a + b) + g)]),
                st: ["Add inside the parentheses first.", "Then multiply by " + g + "."] };
        } },
    { id: "6.7.g03", std: "6.7", lvl: 2, name: "Which expression is equivalent?",
        make(r) {
            const g = r.int(2, 5), a = r.int(3, 8), b = r.int(2, 7); if (a === b) return null;
            const ans = g * a + " + " + g * b;
            return { q: "Which expression equals " + g + "(" + a + " + " + b + ")?", a: ans,
                ch: choices(r, ans, [g + " + " + a + " + " + b, g * a + " + " + b /* distributed to only one term */, g * a + " × " + g * b]),
                st: ["The distributive property multiplies " + g + " by each addend.", "Write " + g + " × " + a + " plus " + g + " × " + b + "."] };
        } },
    { id: "6.7.g04", std: "6.7", lvl: 2, name: "Factor a sum in a story",
        make(r) {
            const g = r.int(3, 6), a = r.int(2, 5), b = r.int(3, 6);
            const ans = g + "(" + a + " + " + b + ")";
            return { q: "Each of " + g + " teams gets " + a + " red flags and " + b + " blue flags. Which expression shows the total number of flags?", a: ans,
                ch: choices(r, ans, [g + " + " + a + " + " + b, g * a + " + " + b, g + "(" + a + " × " + b + ")"]),
                st: ["Each team gets " + a + " + " + b + " flags.", "There are " + g + " teams, so multiply that sum by " + g + "."] };
        } },
    { id: "6.7.g05", std: "6.7", lvl: 3, name: "Find the mistake in factoring",
        make(r) {
            const who = r.pick(NAMES), g = r.int(3, 6), a = r.int(2, 5), b = r.int(3, 6);
            const ans = who + " left a common factor inside. It should be " + g + "(" + a + " + " + b + ").";
            return { q: who + " rewrites " + g * a + " + " + g * b + " as " + g + "(" + a + " + " + g * b + "). What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The expression should stay " + g * a + " + " + g * b + ".", "It should be " + (g * a) + "(" + 1 + " + " + b + ")."]),
                st: ["Both addends must be divided by the common factor.", "Check by distributing: the factored form must rebuild the original sum."] };
        } },
    { id: "6.7.g06", std: "6.7", lvl: 3, name: "Show two ways to find the same total",
        make(r) {
            const g = r.int(4, 7), a = r.int(2, 5), b = r.int(3, 6), tot = g * (a + b);
            const ans = "Both equal " + tot + ".";
            return { q: "Does " + g + "(" + a + " + " + b + ") equal " + g * a + " + " + g * b + "?", a: ans,
                ch: choices(r, ans, ["Only the first one equals " + tot + ".", "Only the second one equals " + tot + ".", "They equal different numbers."]),
                st: ["Work out the parentheses form: add, then multiply.", "Work out the expanded form: multiply each part, then add. Compare."] };
        } },

    /* ===== 6.8: GCF and LCM ===== */
    { id: "6.8.g01", std: "6.8", lvl: 1, name: "Find the GCF of two numbers",
        make(r) {
            const g = r.int(2, 8), a = g * r.int(2, 6), b = g * r.int(2, 7); if (a === b || gcd(a, b) !== g) return null;
            const ans = String(g);
            return { q: "What is the GCF of " + a + " and " + b + "?", a: ans,
                ch: choices(r, ans, [String(a) /* used a number itself */, String(b), String(lcm(a, b))], [String(g + 1), "1"]),
                st: ["List the factors of each number.", "The GCF is the greatest factor they share."] };
        } },
    { id: "6.8.g02", std: "6.8", lvl: 1, name: "Find the LCM of two numbers",
        make(r) {
            const a = r.int(3, 12), b = r.int(4, 12); if (a === b) return null;
            const m = lcm(a, b), ans = String(m);
            return { q: "What is the LCM of " + a + " and " + b + "?", a: ans,
                ch: choices(r, ans, [String(a * b) /* multiplied even when they share a factor */, String(gcd(a, b)), String(a + b)], [String(m + a), String(Math.max(a, b))]),
                st: ["List multiples of each number.", "The LCM is the least multiple they share."] };
        } },
    { id: "6.8.g03", std: "6.8", lvl: 2, name: "GCF in a sharing story",
        make(r) {
            const g = r.int(3, 8), a = g * r.int(2, 5), b = g * r.int(3, 6); if (gcd(a, b) !== g) return null;
            const ans = String(g) + " bags";
            return { q: "Ava has " + a + " apples and " + b + " oranges. She wants identical bags with no fruit left over. What is the greatest number of bags she can make?", a: ans,
                ch: choices(r, ans, [String(a) + " bags", String(b) + " bags", String(a + b) + " bags"], [String(g + 1) + " bags"]),
                st: ["The number of bags must divide both fruit counts.", "The greatest such number is the GCF."] };
        } },
    { id: "6.8.g04", std: "6.8", lvl: 2, name: "LCM in a repeating-event story",
        make(r) {
            const a = r.int(3, 9), b = r.int(4, 12); if (a === b) return null;
            const m = lcm(a, b), ans = String(m) + " minutes";
            return { q: "A light blinks every " + a + " minutes. Another blinks every " + b + " minutes. They blink together now. In how many minutes will they blink together again?", a: ans,
                ch: choices(r, ans, [String(a + b) + " minutes" /* added */, String(a * b) + " minutes", String(gcd(a, b)) + " minutes"], [String(m + a) + " minutes"]),
                st: ["Find a time that is a multiple of both " + a + " and " + b + ".", "The first time they meet again is the LCM."] };
        } },
    { id: "6.8.g05", std: "6.8", lvl: 3, name: "Find the mistake: GCF or LCM mixed up",
        make(r) {
            const who = r.pick(NAMES), a = r.int(4, 8), b = r.int(6, 10); if (a === b) return null;
            const g = gcd(a, b), m = lcm(a, b); if (g === m) return null;
            const ans = who + " found the LCM. The GCF is " + g + ".";
            return { q: who + " says the GCF of " + a + " and " + b + " is " + m + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The GCF is " + a + ".", "The GCF is " + (a + b) + "."]),
                st: ["GCF is a common factor, so it cannot be larger than either number.", "LCM is a common multiple, so it is at least as large as both numbers."] };
        } },
    { id: "6.8.g06", std: "6.8", lvl: 3, name: "Use GCF and LCM together",
        make(r) {
            const g = r.int(2, 6), x = r.int(2, 5), y = r.int(3, 7); if (x === y || gcd(x, y) !== 1) return null;
            const a = g * x, b = g * y, ans = "GCF " + g + ", LCM " + a * y;
            return { q: "What are the GCF and LCM of " + a + " and " + b + "?", a: ans,
                ch: choices(r, ans, ["GCF " + a * y + ", LCM " + g /* swapped */, "GCF " + g + ", LCM " + a * b, "GCF 1, LCM " + a * y]),
                st: ["The GCF is the greatest shared factor.", "The LCM is the least shared multiple. For two numbers, GCF × LCM equals the product of the numbers."] };
        } },

    /* ===== 6.9: signed numbers in context ===== */
    { id: "6.9.g01", std: "6.9", lvl: 1, name: "Write a signed number for a context",
        make(r) {
            const n = r.int(3, 18), kind = r.pick(["below", "loss", "owed"]);
            const ans = "−" + n;
            const q = kind === "below" ? "The temperature is " + n + " degrees below 0. What signed number shows this?"
                : kind === "loss" ? "A team loses " + n + " yards. What signed number shows the change?"
                    : "Lee owes §" + n + ". What signed number shows Lee's money?";
            return { q, a: ans,
                ch: choices(r, ans, [String(n) /* dropped the sign */, "0", "−1"], ["−" + (n + 1), String(n + 1)]),
                st: ["Below zero, a loss, or money owed is negative.", "The size is " + n + ", and the sign is negative."] };
        } },
    { id: "6.9.g02", std: "6.9", lvl: 1, name: "Read a signed number in context",
        make(r) {
            const n = r.int(4, 24), place = r.pick(["sea level", "the dock", "the surface"]), ans = n + " feet below " + place;
            return { q: "A diver is at −" + n + " feet from " + place + ". What does that mean?", a: ans,
                ch: choices(r, ans, [n + " feet above sea level" /* ignored the sign */, n + " feet from the boat", "At sea level"]),
                st: ["0 feet is sea level.", "A negative height is below sea level."] };
        } },
    { id: "6.9.g03", std: "6.9", lvl: 2, name: "Compare signed numbers in context",
        make(r) {
            const a = r.int(2, 12), b = r.int(3, 15); if (a === b) return null;
            const colder = a > b ? "−" + a : "−" + b, ans = colder + "° is colder.";
            return { q: "Town A is at −" + a + "° and Town B is at −" + b + "°. Which temperature is colder?", a: ans,
                ch: choices(r, ans, [(a > b ? "−" + b : "−" + a) + "° is colder." /* picked the number closer to 0 */, "They are equally cold.", "0° is colder."]),
                st: ["On a number line, colder temperatures are farther left.", "The more negative number is colder."] };
        } },
    { id: "6.9.g04", std: "6.9", lvl: 2, name: "Find the opposite of a signed quantity",
        make(r) {
            const n = r.int(5, 20), up = r.next() < 0.5, ans = up ? "−" + n + " floors" : n + " floors";
            return { q: "An elevator goes " + (up ? n + " floors up" : n + " floors down") + ". What opposite change brings it back?", a: ans,
                ch: choices(r, ans, [up ? n + " floors" : "−" + n + " floors" /* same direction */, "0 floors", "1 floor"], [up ? "−1 floor" : "1 floor"]),
                st: ["The opposite of up is down, and the opposite of down is up.", "The size stays " + n + "."] };
        } },
    { id: "6.9.g05", std: "6.9", lvl: 3, name: "Find the mistake with a signed number",
        make(r) {
            const who = r.pick(NAMES), n = r.int(6, 14);
            const ans = who + " dropped the sign. A loss of " + n + " points is −" + n + ".";
            return { q: who + " says a loss of " + n + " points is +" + n + " because " + n + " is the size of the change. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "A loss of " + n + " points is 0.", "A loss of " + n + " points is −1."]),
                st: ["The size of the change is " + n + ", but the direction matters.", "A loss is a negative change."] };
        } },
    { id: "6.9.g06", std: "6.9", lvl: 3, name: "Which statement matches the signed number?",
        make(r) {
            const n = r.int(8, 40), ans = "The account is §" + n + " below zero.";
            return { q: "A bank balance is −" + n + ". Which statement is true?", a: ans,
                ch: choices(r, ans, ["The account has §" + n + "." /* ignored the sign */, "The account is at zero.", "The account gained §" + n + "."]),
                st: ["A negative balance means the account is overdrawn.", "The size of the overdraft is " + n + "."] };
        } },

    /* ===== 6.12: absolute value ===== */
    { id: "6.12.g01", std: "6.12", lvl: 1, name: "Find the absolute value of an integer",
        make(r) {
            const n = r.int(2, 20), neg = r.next() < 0.5, v = neg ? -n : n, ans = String(n);
            return { q: "What is |" + S(v) + "|?", a: ans,
                ch: choices(r, ans, [S(v) /* kept the sign */, "0", String(n + 1)], [String(Math.max(1, n - 1)), "−" + n]),
                st: ["Absolute value is distance from 0.", "Distance is never negative."] };
        } },
    { id: "6.12.g02", std: "6.12", lvl: 1, name: "Absolute value as distance",
        make(r) {
            const n = r.int(3, 28), ans = String(n) + " units";
            return { q: "How far is −" + n + " from 0 on a number line?", a: ans,
                ch: choices(r, ans, ["−" + n + " units" /* used the signed number */, "0 units", String(n + 1) + " units"], [String(n - 1) + " units"]),
                st: ["Distance from 0 is the absolute value.", "|−" + n + "| = " + n + "."] };
        } },
    { id: "6.12.g03", std: "6.12", lvl: 2, name: "Absolute value of a rational number",
        make(r) {
            const n = r.int(1, 7), d = r.int(n + 1, 12), ans = SF(n, d);
            return { q: "What is |−{" + n + "/" + d + "}|?", a: ans,
                ch: choices(r, ans, ["−" + SF(n, d), SF(d, n), "0"], [SF(n, d + 1), "1"]),
                st: ["The absolute value drops the negative sign.", "The distance from 0 to −{" + n + "/" + d + "} is {" + n + "/" + d + "}."] };
        } },
    { id: "6.12.g04", std: "6.12", lvl: 2, name: "Absolute value in a real-world context",
        make(r) {
            const n = r.int(4, 28), ans = String(n) + " degrees";
            return { q: "The temperature is −" + n + "°. How many degrees is that from 0°?", a: ans,
                ch: choices(r, ans, ["−" + n + " degrees", "0 degrees", String(n + 1) + " degrees"], [String(n - 1) + " degrees"]),
                st: ["The question asks for a distance, not a signed temperature.", "Use absolute value: |−" + n + "|."] };
        } },
    { id: "6.12.g05", std: "6.12", lvl: 3, name: "Find the mistake with absolute value",
        make(r) {
            const who = r.pick(NAMES), n = r.int(5, 16);
            const ans = who + " kept the negative sign. |−" + n + "| = " + n + ".";
            return { q: who + " says |−" + n + "| = −" + n + " because the number inside is negative. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "|−" + n + "| = 0.", "|−" + n + "| = 1."]),
                st: ["Absolute value is a distance from 0.", "A distance cannot be negative."] };
        } },
    { id: "6.12.g06", std: "6.12", lvl: 3, name: "Compare a number and its absolute value",
        make(r) {
            const n = r.int(2, 32), ask = r.pick(["Which statement", "Which comparison", "Which claim"]), ans = "−" + n + " is less than |" + "−" + n + "|.";
            return { q: ask + " about −" + n + " and |−" + n + "| is true?", a: ans,
                ch: choices(r, ans, ["−" + n + " is greater than |−" + n + "|." /* compared as if both positive */, "They are equal.", "|−" + n + "| is negative."]),
                st: ["|−" + n + "| = " + n + ", which is positive.", "A negative number is less than a positive number."] };
        } },

    /* ===== 6.13: compare and order rational numbers ===== */
    { id: "6.13.g01", std: "6.13", lvl: 1, name: "Compare two integers",
        make(r) {
            const a = r.signed(2, 12), b = r.signed(2, 12); if (a === b) return null;
            const ans = a < b ? S(a) + " < " + S(b) : S(a) + " > " + S(b);
            return { q: "Which comparison of " + S(a) + " and " + S(b) + " is true?", a: ans,
                ch: choices(r, ans, [a < b ? S(a) + " > " + S(b) : S(a) + " < " + S(b), S(a) + " = " + S(b), S(-a) + " < " + S(b)]),
                st: ["On a number line, the number farther left is smaller.", "Negatives are less than positives."] };
        } },
    { id: "6.13.g02", std: "6.13", lvl: 1, name: "Order three integers",
        make(r) {
            const xs = r.shuffle([-r.int(2, 9), r.int(1, 8), -r.int(1, 6), r.int(2, 7)]).slice(0, 3);
            if (new Set(xs).size < 3) return null;
            const ord = xs.slice().sort((a, b) => a - b), ans = ord.map(S).join(", ");
            return { q: "Order from least to greatest: " + xs.map(S).join(", ") + ".", a: ans,
                ch: choices(r, ans, [ord.map((n) => S(Math.abs(n))).join(", ") /* dropped the signs */, ord.map((n) => S(-n)).join(", "), ord.map((n) => S(n + 1)).join(", ")]),
                st: ["Least to greatest goes from left to right on a number line.", "Negatives come before positives."] };
        } },
    { id: "6.13.g03", std: "6.13", lvl: 2, name: "Compare a fraction and a decimal",
        make(r) {
            const pairs = [[[1, 2], 0.4], [[3, 4], 0.8], [[1, 4], 0.3], [[2, 5], 0.5], [[3, 5], 0.5], [[1, 5], 0.3], [[2, 3], 0.5], [[3, 8], 0.4], [[5, 6], 0.8], [[1, 8], 0.2], [[4, 5], 0.7], [[5, 8], 0.6], [[2, 9], 0.3], [[7, 10], 0.6], [[1, 3], 0.4], [[5, 9], 0.5], [[3, 10], 0.4], [[7, 8], 0.9], [[2, 7], 0.3], [[4, 9], 0.5], [[1, 6], 0.2], [[5, 12], 0.4], [[7, 12], 0.5], [[8, 9], 0.8], [[3, 7], 0.5], [[4, 7], 0.6], [[5, 7], 0.7], [[6, 11], 0.5], [[7, 9], 0.8], [[8, 11], 0.7]];
            const [[n, d], decv] = r.pick(pairs), left = n / d, ans = left < decv ? SF(n, d) + " < " + decv : SF(n, d) + " > " + decv;
            if (left === decv) return null;
            return { q: "Which comparison of " + SF(n, d) + " and " + decv + " is true?", a: ans,
                ch: choices(r, ans, [left < decv ? SF(n, d) + " > " + decv : SF(n, d) + " < " + decv, SF(n, d) + " = " + decv, SF(d, n) + " < " + decv]),
                st: ["Write both numbers as decimals, or both as fractions.", "Then compare."] };
        } },
    { id: "6.13.g04", std: "6.13", lvl: 2, name: "Compare absolute values",
        make(r) {
            const a = r.int(3, 12), b = r.int(4, 14); if (a === b) return null;
            const ans = a > b ? "|−" + a + "| > |−" + b + "|" : "|−" + a + "| < |−" + b + "|";
            return { q: "Which comparison of |−" + a + "| and |−" + b + "| is true?", a: ans,
                ch: choices(r, ans, [a > b ? "|−" + a + "| < |−" + b + "|" : "|−" + a + "| > |−" + b + "|", "|−" + a + "| = |−" + b + "|", "−" + a + " > −" + b]),
                st: ["|−" + a + "| = " + a + " and |−" + b + "| = " + b + ".", "Compare those distances."] };
        } },
    { id: "6.13.g05", std: "6.13", lvl: 3, name: "Find the mistake in an ordering",
        make(r) {
            const who = r.pick(NAMES), a = r.int(2, 6), b = r.int(7, 12);
            const ans = who + " ordered by size without the signs. Least to greatest is −" + b + ", −" + a + ", " + a + ".";
            return { q: who + " orders −" + a + ", " + a + ", −" + b + " as −" + a + ", " + a + ", −" + b + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "Least to greatest is " + a + ", −" + a + ", −" + b + ".", "The numbers are already in order."]),
                st: ["Negative numbers are less than positive numbers.", "Among negatives, the one farther from 0 is smaller."] };
        } },
    { id: "6.13.g06", std: "6.13", lvl: 3, name: "Which temperature is coldest?",
        make(r) {
            const a = r.int(2, 8), b = r.int(9, 15), c = r.int(1, 6);
            const ans = "−" + b + "°";
            return { q: "Three freezers are at −" + a + "°, −" + b + "°, and " + c + "°. Which is coldest?", a: ans,
                ch: choices(r, ans, ["−" + a + "°" /* closer to 0 */, c + "°", "0°"]),
                st: ["Colder means farther left on a number line.", "The most negative temperature is coldest."] };
        } },

    /* ===== 6.14: whole-number exponents ===== */
    { id: "6.14.g01", std: "6.14", lvl: 1, name: "Evaluate a power", maxNum: 400,
        make(r) {
            const b = r.int(2, 16), e = r.int(2, 5), v = b ** e; if (v > 400) return null;
            const ans = String(v);
            return { q: "Find: " + pow(b, e), a: ans,
                ch: choices(r, ans, [String(b * e) /* multiplied base by exponent */, String(b + e), String(b ** (e - 1))], [String(v + b), String(e ** b)]),
                st: [pow(b, e) + " means " + b + " multiplied by itself " + e + " times.", "Work from left to right."] };
        } },
    { id: "6.14.g02", std: "6.14", lvl: 1, name: "Write a repeated product as a power",
        make(r) {
            const b = r.int(2, 9), e = r.int(3, 6), prod = Array(e).fill(b).join(" × "), ans = pow(b, e);
            return { q: "Write " + prod + " as a power.", a: ans,
                ch: choices(r, ans, [pow(e, b) /* swapped */, pow(b, e - 1), b + " × " + e]),
                st: ["The base is the repeated factor, " + b + ".", "The exponent is how many times it appears, " + e + "."] };
        } },
    { id: "6.14.g03", std: "6.14", lvl: 2, name: "Compare two powers",
        make(r) {
            const a = r.int(2, 6), b = r.int(2, 4), c = r.int(2, 7), d = r.int(2, 4);
            const va = a ** b, vc = c ** d; if (va === vc || va > 150 || vc > 150) return null;
            const ans = va > vc ? pow(a, b) + " is greater." : pow(c, d) + " is greater.";
            return { q: "Which is greater: " + pow(a, b) + " or " + pow(c, d) + "?", a: ans,
                ch: choices(r, ans, [va > vc ? pow(c, d) + " is greater." : pow(a, b) + " is greater.", "They are equal.", pow(a, b) + " is greater because " + a + " is the base."]),
                st: ["Evaluate each power.", "Then compare the two values."] };
        } },
    { id: "6.14.g04", std: "6.14", lvl: 2, name: "Evaluate an expression with a power",
        make(r) {
            const b = r.int(2, 5), e = r.int(2, 3), k = r.int(2, 9), v = b ** e + k; if (b ** e > 125) return null;
            const ans = String(v);
            return { q: "Find: " + pow(b, e) + " + " + k, a: ans,
                ch: choices(r, ans, [String((b + k) ** e) /* added first */, String(b ** e * k), String(b * e + k)], [String(v + 1), String(b ** e)]),
                st: ["Evaluate the power first.", "Then add " + k + "."] };
        } },
    { id: "6.14.g05", std: "6.14", lvl: 3, name: "Find the mistake with an exponent",
        make(r) {
            const who = r.pick(NAMES), b = r.int(3, 6), e = r.int(2, 3), v = b ** e; if (v > 150) return null;
            const ans = who + " multiplied base by exponent. " + pow(b, e) + " = " + v + ".";
            return { q: who + " says " + pow(b, e) + " = " + b * e + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", pow(b, e) + " = " + (b + e) + ".", pow(b, e) + " = " + b + "."]),
                st: ["An exponent tells how many times to use the base as a factor.", "It does not mean multiply the base by the exponent."] };
        } },
    { id: "6.14.g06", std: "6.14", lvl: 3, name: "Which expression matches the power?",
        make(r) {
            const b = r.int(2, 9), e = r.int(2, 5), ans = Array(e).fill(b).join(" × ");
            return { q: "Which product equals " + pow(b, e) + "?", a: ans,
                ch: choices(r, ans, [b + " × " + e, Array(e).fill(e).join(" × "), Array(b).fill(e).join(" × ")]),
                st: ["The base " + b + " is the factor.", "It is used " + e + " times."] };
        } },
];
