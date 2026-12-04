/* ==========================================
   Anchor Board — Fresh numbers templates, 7th grade (pure; checked by tools/fresh/fresh.test.mjs, which solves every
   problem a second, separate way). Dec 4, 2026: Phase 1 is 7.4 only (operations with rational numbers, parts a–g).
   Levels as in the question bank: 1 on-ramp (one step, small numbers), 2 on level, 3 stretch (ACAP rigor: error-fix,
   compare, multi-step context, reasoning about signs — not bigger numbers).
   make(r) returns { q, a, ch, st } or null to try other numbers. The wrong choices are real mistakes, named beside each.
========================================== */
import { F, add, sub, mul, div, neg, abs, cmp, eq, isInt, frac, decimal, num, term, longDecimal, choices, coef, lin, plus, money, cash } from "./freshCore.js?v=2";

const MIN = "−";
/** "x = n" for a whole-number wrong answer, else null (a fraction choice would give a whole-number answer away). */
const WI = (f) => (isInt(f) ? "x = " + frac(f) : null);
const Xi = (n, d = 1) => (d === 0 || n % d !== 0 ? null : "x = " + frac(F(n, d)));
/** Money if it is whole cents (§17.25), else null (that wrong choice is skipped). */
const centsOr = (f) => { try { return cash(f); } catch (e) { return null; } };
const NAMES = ["Jaylen", "Maya", "Luis", "Kara", "Devin", "Ana", "Theo", "Rosa", "Malik", "Ivy"];
const I = (n) => F(n);
const showInt = (n) => frac(I(n));

// Fraction pairs that need a common denominator a 7th grader can find (2 and 4, 3 and 6, 3 and 4 …).
const DEN_PAIRS = [[2, 4], [4, 2], [3, 6], [6, 3], [4, 8], [8, 4], [2, 3], [3, 2], [3, 4], [4, 3], [2, 5], [5, 10], [10, 5], [4, 6], [6, 4], [2, 6], [5, 2], [6, 8], [8, 6], [4, 12], [3, 12]];
/** A proper fraction with this denominator, in lowest terms, with a random sign. */
function properFrac(r, d) { for (let t = 0; t < 20; t++) { const n = r.int(1, d - 1); if (F(n, d).d === d) return F(r.sign() * n, d); } return F(r.sign(), d); }

export const TEMPLATES = [
    /* ----- a: opposites and zero pairs ----- */
    { id: "7.4.g01", std: "7.4", part: "a", lvl: 1, name: "The opposite of a number",
        make(r) {
            const x = r.next() < 0.6 ? I(r.signed(2, 60)) : F(r.signed(3, 99) * 5, 10);   // whole, or a tenth like −7.5
            if (!isFinite(x.n) || x.n === 0) return null;
            const a = num(neg(x));
            return { q: "What is the opposite of " + num(x) + "?", a,
                ch: choices(r, a, [num(x) /* kept the sign */, "0" /* opposite means zero */, frac(div(I(1), x)) /* the reciprocal */], [num(abs(x)), num(neg(abs(x)))]),
                st: ["The opposite is the same distance from 0, on the other side of 0.", "Change the sign."] };
        } },
    { id: "7.4.g02", std: "7.4", part: "a", lvl: 1, name: "Opposite quantities make zero (story)",
        make(r) {
            const kind = r.int(0, 3), d = kind === 1 ? r.int(3, 15) : r.int(4, 40), [say, unit] = [
                ["A diver goes down " + d + " feet, then swims up " + d + " feet. What is her total change in depth?", "feet"],
                ["A football team loses " + d + " yards on one play and gains " + d + " yards on the next. What is the total change?", "yards"],
                ["The temperature drops " + d + "°F overnight, then rises " + d + "°F by noon. What is the total change?", "°F"],
                ["An elevator goes down " + d + " floors, then up " + d + " floors. What is its total change in floors?", "floors"],
            ][kind];   // football losses stay believable: 15 yards or less
            const u = (n) => n + (unit === "°F" ? "°F" : " " + unit), a = u("0");
            return { q: say, a, ch: choices(r, a, [u(2 * d) /* added the sizes */, u(MIN + (2 * d)) /* added, kept down */, u(d) /* only one move */]),
                st: ["Write each move with a sign: one is −" + d + " and one is +" + d + ".", "Add them. What does a number plus its opposite make?"] };
        } },

    /* ----- b: adding ----- */
    { id: "7.4.g03", std: "7.4", part: "b", lvl: 1, name: "Add integers with different signs",
        make(r) {
            const x = r.signed(2, 20), y = -Math.sign(x) * r.int(2, 20);
            if (Math.abs(x) === Math.abs(y)) return null;
            const s = x + y, big = Math.abs(x) > Math.abs(y) ? Math.sign(x) : Math.sign(y), both = Math.abs(x) + Math.abs(y);
            const a = showInt(s);
            return { q: "Find: " + showInt(x) + " + " + term(I(y)), a,
                ch: choices(r, a, [showInt(-s) /* wrong sign */, showInt(big * both) /* added the sizes */, showInt(-big * both)], [showInt(s + 2), showInt(s - 2)]),
                st: ["The signs are different, so subtract the sizes: " + Math.max(Math.abs(x), Math.abs(y)) + " − " + Math.min(Math.abs(x), Math.abs(y)) + ".", "Keep the sign of the number with the bigger size."] };
        } },
    { id: "7.4.g04", std: "7.4", part: "b", lvl: 2, name: "Add signed fractions (unlike denominators)",
        make(r) {
            const [p, q] = r.pick(DEN_PAIRS), x = properFrac(r, p), y = properFrac(r, q);
            if (x.n > 0 && y.n > 0) return null;
            const s = add(x, y); if (s.n === 0) return null;
            const a = frac(s), sizes = F(Math.abs(x.n) + Math.abs(y.n), x.d + y.d);   // tops added, bottoms added
            return { q: "Find: " + frac(x) + " + " + term(y), a,
                ch: choices(r, a, [frac(neg(s)) /* wrong sign */, frac(s.n < 0 ? neg(sizes) : sizes) /* added tops and bottoms */, frac(sub(x, y)) /* subtracted */], [frac(add(abs(x), abs(y))), frac(neg(add(abs(x), abs(y))))]),
                st: ["Find a common denominator for " + x.d + " and " + y.d + ", and rewrite both fractions.", x.n < 0 && y.n < 0 ? "Both are negative: add the sizes and keep the negative sign." : "The signs are different: subtract the sizes and keep the sign of the bigger size.", "Simplify, and write it as a mixed number if it is more than 1 whole."] };
        } },
    { id: "7.4.g05", std: "7.4", part: "b", lvl: 2, name: "Add signed decimals",
        make(r) {
            const pl = r.pick([1, 2]), lo = pl === 1 ? 11 : 101, hi = pl === 1 ? 199 : 1999, x = F(r.signed(lo, hi), 10 ** pl), y = F(-Math.sign(x.n) * r.int(lo, hi), 10 ** pl);
            if (eq(abs(x), abs(y)) || !num(x).includes(".") || !num(y).includes(".")) return null;   // keep both as real decimals
            const s = add(x, y), big = cmp(abs(x), abs(y)) > 0 ? Math.sign(x.n) : Math.sign(y.n), both = add(abs(x), abs(y));
            const a = num(s);
            return { q: "Find: " + num(x) + " + " + term(y, num), a,
                ch: choices(r, a, [num(neg(s)) /* wrong sign */, num(big > 0 ? both : neg(both)) /* added the sizes */, num(big > 0 ? neg(both) : both)]),
                st: ["The signs are different, so subtract the sizes. Line up the decimal points.", "Keep the sign of the number with the bigger size."] };
        } },

    /* ----- c: subtracting is adding the opposite ----- */
    { id: "7.4.g06", std: "7.4", part: "c", lvl: 1, name: "Subtract integers",
        make(r) {
            const form = r.int(0, 2);   // 0: a − (−b)   1: −a − b   2: −a − (−b)
            const x = form === 0 ? r.int(2, 20) : -r.int(2, 20), y = form === 1 ? r.int(2, 20) : -r.int(2, 20);
            const d = x - y; if (d === 0) return null;
            const a = showInt(d);
            return { q: "Find: " + showInt(x) + " − " + term(I(y)), a,
                ch: choices(r, a, [showInt(x + y) /* did not change the sign */, showInt(-d) /* wrong sign */, showInt(-(x + y))], [showInt(d + 2), showInt(d - 2)]),
                st: ["Subtracting a number is the same as adding its opposite: " + showInt(x) + " + " + term(I(-y)) + ".", "Now add. Same signs: add the sizes. Different signs: subtract the sizes and keep the sign of the bigger size."] };
        } },
    { id: "7.4.g07", std: "7.4", part: "c", lvl: 2, name: "Subtract signed fractions",
        make(r) {
            const [p, q] = r.pick(DEN_PAIRS), x = properFrac(r, p), y = properFrac(r, q);
            if (x.n > 0 && y.n > 0 && cmp(x, y) > 0) return null;   // keep it from being plain 6th grade subtraction
            const d = sub(x, y); if (d.n === 0) return null;
            const a = frac(d);
            return { q: "Find: " + frac(x) + " − " + term(y), a,
                ch: choices(r, a, [frac(add(x, y)) /* did not change the sign */, frac(neg(d)) /* wrong sign */, frac(neg(add(x, y)))], [frac(sub(abs(x), abs(y))), frac(add(abs(x), abs(y)))]),
                st: ["Subtracting is adding the opposite: " + frac(x) + " + " + term(neg(y)) + ".", "Find a common denominator for " + x.d + " and " + y.d + ", then add.", "Simplify, and write it as a mixed number if it is more than 1 whole."] };
        } },

    /* ----- d: distance on a number line ----- */
    { id: "7.4.g08", std: "7.4", part: "d", lvl: 2, name: "Distance between two numbers",
        make(r) {
            const x = F(-r.int(5, 99), 10), y = r.next() < 0.5 ? F(r.int(5, 99), 10) : F(-r.int(5, 99), 10);
            if (eq(x, y) || !num(x).includes(".") || !num(y).includes(".")) return null;
            const [m, n] = r.next() < 0.5 ? [x, y] : [y, x], dist = abs(sub(m, n));
            const a = num(dist);
            return { q: "What is the distance between " + num(m) + " and " + num(n) + " on a number line?", a,
                ch: choices(r, a, [num(abs(add(m, n))) /* subtracted the sizes, or added the signs */, num(neg(dist)) /* a negative distance */, num(add(abs(m), abs(n)))], [num(sub(abs(m), abs(n))), num(add(dist, F(1)))]),
                st: ["Distance is the size of the difference: |" + num(m) + " − " + term(n, num) + "|.", "Subtracting is adding the opposite. Distance is never negative."] };
        } },
    { id: "7.4.g09", std: "7.4", part: "d", lvl: 2, name: "How far apart? (above and below zero)",
        make(r) {
            const lo = r.int(12, 180), hi = r.int(8, 150); if (lo === hi) return null;
            const [say, unit] = r.pick([
                ["A submarine is at −" + lo + " m. A seagull is flying at " + hi + " m. How far apart are they?", "m"],
                ["The bottom of a cave is at −" + lo + " feet. The top of a lookout tower is at " + hi + " feet. How far apart are they?", "feet"],
                ["A fish swims at −" + lo + " feet. A drone hovers at " + hi + " feet. How far apart are they?", "feet"],
            ]);
            const u = (n) => showInt(n) + " " + unit, a = u(lo + hi);
            return { q: say, a, ch: choices(r, a, [u(Math.abs(hi - lo)) /* subtracted the sizes */, u(-(lo + hi)) /* a negative distance */, u(Math.max(lo, hi)) /* only one height */], [u(lo + hi + 10)]),
                st: ["One height is below 0 and one is above. Distance is |" + hi + " − (−" + lo + ")|.", "Subtracting a negative is adding: " + hi + " + " + lo + "."] };
        } },

    /* ----- e: multiplying ----- */
    { id: "7.4.g10", std: "7.4", part: "e", lvl: 1, name: "Multiply integers",
        make(r) {
            const x = r.signed(2, 12), y = r.signed(2, 12); if (x > 0 && y > 0) return null;
            const p = x * y, a = showInt(p), form = r.int(0, 1);
            return { q: "Find: " + (form ? "(" + showInt(x) + ")(" + showInt(y) + ")" : showInt(x) + " × " + term(I(y))), a,
                ch: choices(r, a, [showInt(-p) /* wrong sign */, showInt(x + y) /* added */, showInt(-(x + y))], [showInt(p + x), showInt(p - y)]),
                st: ["Signs first: " + (x < 0 && y < 0 ? "negative × negative gives a positive." : "negative × positive gives a negative."), "Multiply the sizes: " + Math.abs(x) + " × " + Math.abs(y) + "."] };
        } },
    { id: "7.4.g11", std: "7.4", part: "e", lvl: 2, name: "Multiply signed fractions",
        make(r) {
            const x = properFrac(r, r.pick([2, 3, 4, 5, 6, 8, 9, 10])), y = F(r.sign() * r.int(1, 11), r.pick([2, 3, 4, 5, 6, 8, 9, 10, 12]));
            if (x.n > 0 && y.n > 0 || y.d === 1 || Math.abs(y.n) >= y.d * 2) return null;
            const p = mul(x, y), a = frac(p);
            return { q: "Find: " + frac(x) + " × " + term(y), a,
                ch: choices(r, a, [frac(neg(p)) /* wrong sign */, frac(div(x, y)) /* flipped one: divided */, frac(neg(div(x, y)))], [frac(add(x, y)), frac(neg(add(x, y)))]),
                st: ["Signs first: " + (x.n < 0 && y.n < 0 ? "negative × negative gives a positive." : "negative × positive gives a negative."), "Simplify across if you can, then multiply the tops and multiply the bottoms."] };
        } },
    { id: "7.4.g12", std: "7.4", part: "e", lvl: 2, name: "Multiply several signed numbers",
        make(r) {
            const n = r.int(3, 4), f = Array.from({ length: n }, () => r.signed(2, 5)), negs = f.filter((v) => v < 0).length;
            if (negs < 2) return null;
            const p = f.reduce((s, v) => s * v, 1); if (Math.abs(p) > 400) return null;
            const a = showInt(p);
            return { q: "Find: " + f.map((v) => "(" + showInt(v) + ")").join(""), a,
                ch: choices(r, a, [showInt(-p) /* counted the negatives wrong */, showInt(f.reduce((s, v) => s + v, 0)) /* added */, showInt(-f.reduce((s, v) => s + v, 0))], [showInt(p * 2), showInt(p + 1)]),
                st: ["Count the negative signs: " + negs + ". An even number of negatives gives a positive; an odd number gives a negative.", "Multiply the sizes: " + f.map((v) => Math.abs(v)).join(" × ") + "."] };
        } },

    /* ----- f: dividing ----- */
    { id: "7.4.g13", std: "7.4", part: "f", lvl: 1, name: "Divide integers",
        make(r) {
            const qt = r.signed(2, 12), dv = r.signed(2, 12); if (qt > 0 && dv > 0) return null;
            const dd = qt * dv, a = showInt(qt);
            return { q: "Find: " + showInt(dd) + " ÷ " + term(I(dv)), a,
                ch: choices(r, a, [showInt(-qt) /* wrong sign */, frac(F(dv, dd)) /* divided the wrong way */, frac(F(-dv, dd))], [showInt(dd - dv), showInt(qt + 1)]),
                st: ["Signs first: " + (dd < 0 && dv < 0 ? "negative ÷ negative gives a positive." : "a negative and a positive give a negative."), "Divide the sizes: " + Math.abs(dd) + " ÷ " + Math.abs(dv) + "."] };
        } },
    { id: "7.4.g14", std: "7.4", part: "f", lvl: 2, name: "Divide signed fractions",
        make(r) {
            const x = properFrac(r, r.pick([2, 3, 4, 5, 6, 8, 10])), y = properFrac(r, r.pick([2, 3, 4, 5, 6, 8, 9, 12]));
            if (x.n > 0 && y.n > 0 || eq(abs(x), abs(y))) return null;
            const qt = div(x, y), a = frac(qt);
            return { q: "Find: " + frac(x) + " ÷ " + term(y), a,
                ch: choices(r, a, [frac(mul(x, y)) /* forgot to flip */, frac(neg(qt)) /* wrong sign */, frac(div(y, x)) /* flipped the first one */], [frac(neg(mul(x, y))), frac(neg(div(y, x)))]),
                st: ["Signs first: " + (x.n < 0 && y.n < 0 ? "negative ÷ negative gives a positive." : "a negative and a positive give a negative."), "Keep, change, flip: multiply " + frac(abs(x)) + " by the reciprocal of " + frac(abs(y)) + ".", "Simplify, and write it as a mixed number if it is more than 1 whole."] };
        } },

    /* ----- g: fractions as decimals ----- */
    { id: "7.4.g15", std: "7.4", part: "g", lvl: 1, name: "Write a fraction as a decimal (it ends)",
        make(r) {
            const d = r.pick([4, 5, 8, 20, 25, 40, 50, 16]), n = r.int(1, d - 1), x = F(n, d); if (x.d !== d) return null;
            const a = decimal(x), dig = "0." + n + d;   // wrote the numbers side by side
            return { q: "Write " + frac(x) + " as a decimal.", a,
                ch: choices(r, a, [dig /* the digits side by side */, decimal(F(d, n)) /* divided the wrong way */, decimal(F(n, d * 10)) /* place value */], [decimal(F(n * 10, d)), "0." + d + n]),
                st: ["A fraction means divide: " + n + " ÷ " + d + ".", "Put a decimal point after " + n + " and add zeros: " + n + ".000 ÷ " + d + "."] };
        } },
    { id: "7.4.g16", std: "7.4", part: "g", lvl: 2, name: "Does the decimal end or repeat?",
        make(r) {
            const ends = r.next() < 0.5, d = ends ? r.pick([4, 8, 16, 20, 25, 40]) : r.pick([3, 6, 7, 9, 11, 12, 15]), n = r.int(1, d - 1), x = F(n, d);
            if (x.d !== d) return null;
            const long = longDecimal(x);
            const right = ends ? "Ends: " + long : "Repeats: " + long;
            const cut = long.replace("…", "").slice(0, 4);   // stopped dividing too soon
            const same = F(n, n < 10 ? 9 : 99);   // 0.nnn… is n/9 (or n/99): skip it when it is this very number
            const wrong = ends ? ["Repeats: " + long + long.slice(2) + "…", "Ends: 0." + n + d, "Repeats: 0." + n + n + n + "…"] : ["Ends: " + cut, "Ends: 0." + n + d, eq(same, x) ? null : "Repeats: 0." + n + n + n + "…"];
            return { q: "Divide " + n + " ÷ " + d + " to write " + frac(x) + " as a decimal. Does it end or repeat?", a: right,
                ch: choices(r, right, wrong, ["Ends: " + (decimal(F(d, n)) || longDecimal(F(d, n)).replace("…", "").slice(0, 5))]),
                st: ["Divide " + n + " ÷ " + d + ": put a decimal point after " + n + " and keep adding zeros.", "If the remainder becomes 0, the decimal ends. If a remainder comes back, the digits repeat."] };
        } },

    /* ----- level 3: ACAP-style reasoning ----- */
    { id: "7.4.g17", std: "7.4", part: "c", lvl: 3, name: "Find and fix the mistake (subtracting a negative)",
        make(r) {
            const m = r.int(3, 15), n = r.int(2, 15); if (m === n) return null;
            const x = -m, y = -n, right = x - y, his = x + y, who = r.pick(NAMES);
            const why = ". Subtracting " + showInt(y) + " means adding " + n + ", not adding " + showInt(y) + ".";
            const a = showInt(right) + why;
            return { q: who + " says " + showInt(x) + " − (" + showInt(y) + ") = " + showInt(his) + ". What is the correct answer, and what went wrong?", a,
                ch: choices(r, a, [showInt(his) + ". Nothing went wrong: the answer is correct.", showInt(m + n) + ". Two negatives always make a positive.", showInt(-right) + why /* the right idea, worked wrong */]),
                st: ["Subtracting a number is the same as adding its opposite. What is the opposite of " + showInt(y) + "?", "Rewrite it as addition, then add: " + showInt(x) + " + " + n + "."] };
        } },
    { id: "7.4.g18", std: "7.4", part: "e", lvl: 3, name: "Compare expressions: greatest or least value",
        make(r) {
            const ops = r.shuffle(["×", "+", "−", "÷"]), ex = [];
            for (const op of ops) {
                let x = r.signed(2, 9), y = r.signed(2, 9);
                if (op === "÷") { const qt = r.signed(2, 6); x = qt * y; }
                const v = op === "×" ? x * y : op === "+" ? x + y : op === "−" ? x - y : x / y;
                ex.push({ t: showInt(x) + " " + op + " " + term(I(y)), v });
            }
            if (new Set(ex.map((e) => e.v)).size < 4 || ex.every((e) => e.v < 0) || ex.every((e) => e.v > 0)) return null;
            const most = r.next() < 0.6, best = ex.reduce((b, e) => ((most ? e.v > b.v : e.v < b.v) ? e : b));
            return { q: "Which expression has the " + (most ? "greatest" : "least") + " value?", a: best.t,
                ch: choices(r, best.t, ex.filter((e) => e !== best).map((e) => e.t)),
                st: ["Find the value of each expression. Watch the signs.", most ? "The greatest value is the one farthest to the right on a number line." : "The least value is the one farthest to the left on a number line."] };
        } },
    { id: "7.4.g19", std: "7.4", part: "e", lvl: 3, name: "Multi-step story: a steady drop",
        make(r) {
            const t0 = r.int(-6, 15), rate = F(r.pick([3, 4, 5, 6, 7, 8]), 2), h = r.int(2, 8), drop = mul(rate, I(h)), end = sub(I(t0), drop);
            if (!decimal(rate) || !decimal(drop)) return null;
            const deg = (f) => num(f) + "°F", a = deg(end), time = r.pick(["6 p.m.", "8 p.m.", "midnight", "4 p.m."]);
            return { q: "At " + time + " the temperature is " + num(I(t0)) + "°F. It falls " + num(rate) + "°F every hour for " + h + " hours. What is the temperature then?", a,
                ch: choices(r, a, [deg(add(I(t0), drop)) /* added the drop */, deg(neg(drop)) /* left out the start */, deg(sub(drop, I(t0))) /* subtracted backwards */], [deg(sub(I(t0), rate)), deg(neg(add(I(t0), drop)))]),
                st: ["Each hour is a change of −" + num(rate) + ". For " + h + " hours: " + h + " × (−" + num(rate) + ").", "Add that change to the starting temperature: " + num(I(t0)) + " + (change)."] };
        } },
    { id: "7.4.g20", std: "7.4", part: "e", lvl: 3, name: "Reason about signs without numbers",
        make(r) {
            const [p, q] = r.pick([["p", "q"], ["a", "b"], ["m", "n"], ["x", "y"]]), pNeg = r.next() < 0.5;   // which letter is negative
            const N = pNeg ? p : q, P = pNeg ? q : p;
            const negs = [N + " × " + P, P + " ÷ " + N, N + " ÷ " + P, N + " − " + P, "−" + P], poss = [P + " − " + N, N + " × " + N, "−" + N, N + " × " + N + " × " + P, P + " ÷ (−" + N + ")"];
            const want = r.next() < 0.5 ? "negative" : "positive", pool = want === "negative" ? negs : poss, other = want === "negative" ? poss : negs;
            const a = r.pick(pool);
            return { q: N + " is a negative number and " + P + " is a positive number. Which expression must be " + want + "?", a,
                ch: choices(r, a, r.shuffle(other)),
                st: ["Try it with numbers: let " + N + " = −2 and " + P + " = 3, and find each value.", "Check the rules: negative × positive is negative, negative × negative is positive, and subtracting a negative adds."] };
        } },
];

/* Variants that share one problem type (Dec 4: 3-6 types per standard). Each type picks one of its forms. */
const V79_PAREN = { id: "7.9.v-paren", std: "7.9", part: "a", lvl: 1, name: "Solve p(x + q) = r",
        make(r) {
            const p = r.int(2, 7), x = r.signed(1, 12), q = r.signed(1, 9), rr = p * (x + q);
            if (x + q === 0) return null;
            const ans = "x = " + showInt(x);
            return { q: "Solve: " + p + "(" + lin(I(1), I(q)) + ") = " + showInt(rr), a: ans,
                ch: choices(r, ans, ["x = " + showInt(rr / p + q) /* undid q the wrong way */, Xi(rr - q, p) /* subtracted before dividing */, Xi(rr - p * q + q, p) /* distributed to x only */], ["x = " + showInt(rr / p), "x = " + showInt(-x), "x = " + showInt(x + 2)]),
                st: ["Divide both sides by " + p + " first (or distribute). Dividing: " + lin(I(1), I(q)) + " = " + showInt(rr / p) + ".", "Undo the " + Math.abs(q) + ": " + (q > 0 ? "subtract " + q : "add " + -q) + " on both sides."] };
        } };
const V79_GROUPS = { id: "7.9.v-groups", std: "7.9", part: "a", lvl: 2, name: "Story: p(x + q) = r (groups)",
        make(r) {
            const p = r.int(3, 8), q = r.pick([2, 3, 4, 5, 6]), x = r.int(5, 20), t = p * (x + q);
            const a = "§" + x;
            return { q: p + " friends each buy a movie ticket and a §" + q + " snack. They spend §" + t + " in all. How much is one ticket?", a,
                ch: choices(r, a, ["§" + (t / p + q) /* added the snack */, centsOr(F(t - q, p)) /* took off one snack only */, "§" + (t / p) /* forgot the snack */], ["§" + (t - p * q), "§" + (x + 1)]),
                st: ["Each friend spends (ticket + " + q + "). Equation: " + p + "(t + " + q + ") = " + t + ".", "Divide both sides by " + p + ", then subtract " + q + "."] };
        } };
const V79_FLIP = { id: "7.9.v-flip", std: "7.9", part: "b", lvl: 2, name: "Solve px + q > r (negative p: flip the sign)",
        make(r) {
            const p = -r.int(2, 9), x = r.signed(1, 12), q = r.signed(1, 20), rr = p * x + q, op = r.pick([">", "<", "≥", "≤"]);
            const flip = { ">": "<", "<": ">", "≥": "≤", "≤": "≥" }[op];
            const ans = "x " + flip + " " + showInt(x);
            return { q: "Solve: " + lin(I(p), I(q)) + " " + op + " " + showInt(rr), a: ans,
                ch: choices(r, ans, ["x " + op + " " + showInt(x) /* didn't flip */, "x " + flip + " " + showInt(-x) /* sign of the number */, "x " + op + " " + showInt(-x)]),
                st: [(q > 0 ? "Subtract " + q : "Add " + -q) + " on both sides. Now it's " + coef(I(p)) + " " + op + " " + showInt(rr - q) + ".", "Divide both sides by " + showInt(p) + ". Dividing by a negative number flips the inequality sign."] };
        } };

export const T75_79 = [
    /* ===== 7.5: solving problems with rational numbers, complex fractions ===== */
    { id: "7.5.g01", std: "7.5", lvl: 1, name: "Story: a rise and a fall (decimals)",
        make(r) {
            // Dec 4 blind check: keep everyone under water the whole time (a diver at +10 m would be flying)
            const st = F(-r.int(100, 450), 10), up = F(r.int(20, -st.n - 10), 10), dn = F(r.int(15, 200), 10), end = sub(add(st, up), dn);
            if (!num(st).includes(".") && !num(up).includes(".")) return null;
            const [who, it] = r.pick([["A diver", "She"], ["A submarine", "It"], ["A scuba instructor", "He"], ["An underwater camera", "It"]]);
            const u = (f) => num(f) + " m", a = u(end);
            return { q: who + " starts at " + u(st) + " (below sea level). " + it + " rises " + u(up) + ", then sinks " + u(dn) + ". Where is " + (it === "It" ? "it" : it === "She" ? "she" : "he") + " now?", a,
                ch: choices(r, a, [u(add(add(st, up), dn)) /* added the sink */, u(sub(sub(st, up), dn)) /* went down for the rise */, u(sub(add(abs(st), up), dn)) /* lost the start's sign */], [u(neg(end))]),
                st: ["Write each move with a sign: start " + num(st) + ", rise +" + num(up) + ", sink −" + num(dn) + ".", "Add them in order: " + num(st) + " + " + num(up) + " − " + num(dn) + "."] };
        } },
    { id: "7.5.g02", std: "7.5", lvl: 1, name: "Simplify a complex fraction",
        make(r) {
            const td = r.int(2, 10), bd = r.int(2, 12), top = F(r.int(1, td - 1), td), bot = F(r.int(1, bd - 1), bd);
            if (top.d === 1 || bot.d === 1 || top.n >= top.d || bot.n >= bot.d || eq(top, bot)) return null;
            const v = div(top, bot), a = frac(v);
            return { q: "A complex fraction has " + frac(top) + " on top and " + frac(bot) + " on the bottom. Simplify it.", a,
                ch: choices(r, a, [frac(mul(top, bot)) /* multiplied */, frac(div(bot, top)) /* bottom ÷ top */, frac(add(top, bot)) /* added */], [frac(F(top.n + bot.n, top.d + bot.d)), frac(sub(top, bot))]),
                st: ["A complex fraction means top ÷ bottom: " + frac(top) + " ÷ " + frac(bot) + ".", "Keep, change, flip: " + frac(top) + " × " + frac(F(bot.d, bot.n), { mixed: false }) + ".", "Multiply, then simplify."] };
        } },
    { id: "7.5.g03", std: "7.5", lvl: 2, name: "Unit rate from a complex fraction (story)",
        make(r) {
            // Dec 4 blind check: rates a person could really do (no 12 walls an hour, no 7-mile-an-hour walk)
            const per = r.pick([F(1, 2), F(1, 3), F(1, 4), F(2, 3), F(3, 4), F(1, 6), F(5, 6)]);
            const [what, unitA, unitB, lo, hi] = r.pick([["walks", "mile", "hour", 2, 4], ["bikes", "mile", "hour", 8, 15], ["paints", "wall", "hour", 2, 3], ["fills", "gallon", "minute", 2, 12], ["mows", "acre", "hour", 2, 3]]);
            const rate = I(r.int(lo, hi)), dist = mul(rate, per);
            if (dist.d === 1 && dist.n === 0) return null;
            const u = (f) => (f.n <= 0 ? null : frac(f) + " " + unitA + (eq(f, I(1)) ? "" : "s") + " per " + unitB), a = u(rate);
            return { q: "Jo " + what + " " + frac(dist) + " " + unitA + (cmp(dist, I(1)) > 0 ? "s" : "") + " in " + frac(per) + " " + unitB + ". How many " + unitA + "s per " + unitB + " is that?", a,
                ch: choices(r, a, [u(mul(dist, per)) /* multiplied */, u(div(per, dist)) /* divided the wrong way */, u(add(dist, per))], [u(sub(dist, per)), u(add(rate, I(1))), u(sub(rate, I(1)))]),
                st: ["Unit rate means how much for 1 " + unitB + ": " + unitA + "s ÷ " + unitB + "s.", "That's the complex fraction " + frac(dist) + " over " + frac(per) + ": " + frac(dist) + " ÷ " + frac(per) + ". Keep, change, flip."] };
        } },
    { id: "7.5.g04", std: "7.5", lvl: 2, name: "Order of operations with signed numbers",
        make(r) {
            const form = r.int(0, 2); let q, v, wrong;
            if (form === 0) { const b = r.signed(2, 9), qt = r.signed(2, 9), a = b * qt, c = r.signed(2, 15); q = showInt(a) + " ÷ " + term(I(b)) + " + " + term(I(c)); v = qt + c; wrong = [a / (b + c), -qt + c, qt - c]; }
            else if (form === 1) { const a = r.signed(2, 9), b = r.signed(2, 9), c = r.signed(2, 9); q = showInt(a) + " × (" + showInt(b) + " − " + term(I(c)) + ")"; v = a * (b - c); wrong = [a * b - c, a * (b + c), -v]; }
            else { const a = r.signed(10, 30), b = r.signed(2, 6), c = r.signed(2, 6); q = showInt(a) + " − " + term(I(b)) + " × " + term(I(c)); v = a - b * c; wrong = [(a - b) * c, a + b * c, -v]; }
            if (wrong.some((w) => !Number.isInteger(w))) wrong = wrong.map((w) => (Number.isInteger(w) ? w : v + 3));
            const a = showInt(v);
            return { q: "Find: " + q, a, ch: choices(r, a, wrong.map(showInt), [showInt(v + 2), showInt(v - 2)]),
                st: ["Order of operations: parentheses first, then × and ÷, then + and −.", "Watch the signs at each step."] };
        } },
    { id: "7.5.g05", std: "7.5", lvl: 3, name: "Story: how many, and how much is left?",
        make(r) {
            const cost = F(r.pick([125, 150, 175, 225, 250, 275, 325, 350, 375, 425, 450, 475, 550, 625, 650, 725]), 100), have = I(r.pick([10, 12, 15, 18, 20, 25, 30, 40])), n = Math.floor(have.n / (cost.n / cost.d)), left = sub(have, mul(cost, I(n)));
            if (left.n === 0 || n < 2) return null;
            const [one, item] = r.pick([["notebook", "notebooks"], ["snack pack", "snack packs"], ["smoothie", "smoothies"], ["bus pass", "bus passes"], ["set of markers", "sets of markers"]]), exact = div(have, cost);
            const a = n + ", with " + money(left) + " left";
            return { q: "Each " + one + " costs " + money(cost) + ". You have " + cash(have) + ". How many can you buy, and how much money is left?", a,
                ch: choices(r, a, [(n + 1) + ", with " + money(sub(mul(cost, I(n + 1)), have)) + " left" /* rounded up */, n + ", with " + money(add(left, F(1))) + " left", num(F(Math.round(exact.n * 100 / exact.d), 100)) + ", with §0.00 left" /* kept the decimal (rounded to hundredths) */], [n + ", with " + money(cost) + " left"]),
                st: ["Divide the money by the price: " + cash(have) + " ÷ " + money(cost) + ". You can only buy whole " + item + ".", "Multiply the whole number you can buy by " + money(cost) + ", then subtract from " + cash(have) + "."] };
        } },
    { id: "7.5.g06", std: "7.5", lvl: 3, name: "Find and fix the mistake (order of operations)",
        make(r) {
            const a = r.int(8, 25), b = r.int(2, 9), c = -r.int(2, 9), right = a - b * c, his = (a - b) * c, who = r.pick(NAMES);
            if (new Set([right, his, a + b * c, -right]).size < 4) return null;   // four different numbers
            const ans = showInt(right) + ". Multiply " + b + " × (" + showInt(c) + ") before subtracting.";
            return { q: who + " says " + a + " − " + b + " × (" + showInt(c) + ") = " + showInt(his) + ". What is the correct value, and what went wrong?", a: ans,
                ch: choices(r, ans, [showInt(his) + ". Nothing went wrong: work left to right.", showInt(a + b * c) + ". Multiply first, then " + a + " − " + Math.abs(b * c) + "." /* subtracting a negative as if positive */, showInt(-right) + ". Multiply " + b + " × (" + showInt(c) + ") before subtracting."]),
                st: ["Order of operations: multiply before you subtract.", b + " × (" + showInt(c) + ") is " + showInt(b * c) + ". Then " + a + " − (" + showInt(b * c) + "): subtracting a negative adds."] };
        } },

    /* ===== 7.9: two-step equations and inequalities ===== */
    { id: "7.9.g01", std: "7.9", part: "a", lvl: 1, name: "Solve a two-step equation",
        make(r) { if (r.next() < 0.5) return V79_PAREN.make(r);
            const p = r.int(2, 9) * (r.next() < 0.25 ? -1 : 1), x = r.signed(1, 12), q = r.signed(1, 20), rr = p * x + q;
            const ans = "x = " + showInt(x);
            return { q: "Solve: " + lin(I(p), I(q)) + " = " + showInt(rr), a: ans,
                ch: choices(r, ans, [Xi(rr + q, p) /* added q instead of subtracting */, "x = " + showInt(rr - q) /* stopped before dividing */, "x = " + showInt(-x)], [Xi(rr, p), "x = " + showInt(x + 1), "x = " + showInt(x - 2)]),
                st: ["Undo the " + showInt(Math.abs(q)) + ": " + (q > 0 ? "subtract " + q : "add " + -q) + " on both sides. Now it's " + coef(I(p)) + " = " + showInt(rr - q) + ".", "Divide both sides by " + showInt(p) + "."] };
        } },
    { id: "7.9.g02", std: "7.9", part: "a", lvl: 2, name: "Solve with fraction or decimal coefficients",
        make(r) {
            const dec = r.next() < 0.5; let p, x, q;
            if (dec) { p = F(r.pick([2, 4, 5, 6, 8, 12, 15, 25]), 10) ; x = I(r.signed(2, 12)); q = F(r.signed(5, 60), 10); }
            else { p = F(r.sign() * r.int(1, 5), r.pick([2, 3, 4, 5])); x = I(r.pick([1, 2, 3]) * p.d * r.sign()); q = I(r.signed(1, 12)); }
            if (p.d === 1 || p.n === 0 || !isInt(mul(p, x))) return null;
            const rr = add(mul(p, x), q), show = dec ? num : frac, ans = "x = " + frac(x);
            return { q: "Solve: " + lin(p, q, "x", { decimal: dec }) + " = " + show(rr), a: ans,
                ch: choices(r, ans, [WI(div(add(rr, q), p)) /* added q */, WI(mul(sub(rr, q), p)) /* multiplied instead of dividing */, "x = " + frac(neg(x))], [WI(sub(rr, q)), "x = " + frac(add(x, I(1))), "x = " + frac(sub(x, I(2)))]),
                st: ["Undo the " + show(abs(q)) + ": " + (q.n > 0 ? "subtract " : "add ") + show(abs(q)) + " on both sides. Now it's " + coef(p, "x", { decimal: dec }) + " = " + show(sub(rr, q)) + ".", dec ? "Divide both sides by " + show(p) + ". (Multiplying by 10 first can make it easier.)" : "Multiply both sides by " + frac(F(p.d, p.n), { mixed: false }) + ", the flip of " + frac(p, { mixed: false }) + "."] };
        } },
    { id: "7.9.g03", std: "7.9", part: "a", lvl: 2, name: "Equation story (a fee plus a cost each, or groups)",
        make(r) { if (r.next() < 0.4) return V79_GROUPS.make(r);
            const p = r.pick([15, 18, 20, 22, 25, 30, 35, 40]), q = r.pick([10, 20, 25, 30, 40, 50, 60, 75]), m = r.int(2, 12), t = p * m + q;
            const [what, per, unit] = r.pick([["A gym charges a §" + q + " sign-up fee plus §" + p + " a month.", "Lena has paid §" + t + " in all.", "months"], ["A music lesson studio charges a §" + q + " book fee plus §" + p + " a lesson.", "Marco's family paid §" + t + ".", "lessons"], ["A bike rental shop charges a §" + q + " helmet fee plus §" + p + " a day.", "The bill was §" + t + ".", "days"]]);
            const a = m + " " + unit, u = (n) => (Number.isInteger(n) ? n : num(F(Math.round(n * 100), 100))) + " " + unit;
            return { q: what + " " + per + " How many " + unit + " is that?", a,
                ch: choices(r, a, [u((t + q) / p) /* added the fee */, u(t / p) /* forgot the fee */, u(t - q) /* forgot to divide */], [u(m + 1), u(m - 1)]),
                st: ["Write an equation: " + p + "m + " + q + " = " + t + ".", "Subtract the " + q + " fee, then divide by " + p + "."] };
        } },
    { id: "7.9.g04", std: "7.9", part: "b", lvl: 2, name: "Solve a two-step inequality (flip when dividing by a negative)",
        make(r) { if (r.next() < 0.5) return V79_FLIP.make(r);
            const p = r.int(2, 9), x = r.signed(1, 12), q = r.signed(1, 20), rr = p * x + q, op = r.pick([">", "<", "≥", "≤"]);
            const other = { ">": "<", "<": ">", "≥": "≤", "≤": "≥" }[op], strict = { ">": "≥", "<": "≤", "≥": ">", "≤": "<" }[op];
            const ans = "x " + op + " " + showInt(x);
            return { q: "Solve: " + lin(I(p), I(q)) + " " + op + " " + showInt(rr), a: ans,
                ch: choices(r, ans, ["x " + other + " " + showInt(x) /* flipped when it shouldn't */, (rr + q) % p === 0 ? "x " + op + " " + showInt((rr + q) / p) : null /* added q */, "x " + op + " " + showInt(-x)], ["x " + strict + " " + showInt(x), "x " + op + " " + showInt(rr - q)]),
                st: ["Solve it like an equation: " + (q > 0 ? "subtract " + q : "add " + -q) + " on both sides, then divide by " + p + ".", "Dividing by a positive number keeps the inequality sign the same way."] };
        } },
    { id: "7.9.g05", std: "7.9", part: "a", lvl: 3, name: "Working backward: which order of steps?",
        make(r) {
            // Dec 4 blind check: three forms, so the right steps aren't always "subtract, then divide"
            const p = r.int(2, 9), q = r.int(2, 20), x = r.int(2, 12), form = r.int(0, 2), who = r.pick(NAMES);
            let eqn, rr, a, wrong, fwd;
            if (form === 0) { rr = p * x + q; eqn = p + "x + " + q; a = "Subtract " + q + ", then divide by " + p + "."; wrong = ["Divide by " + p + ", then subtract " + q + ".", "Add " + q + ", then divide by " + p + ".", "Subtract " + q + ", then multiply by " + p + "."]; fwd = "x is multiplied by " + p + " and then " + q + " is added"; }
            else if (form === 1) { if (p * x - q <= 0) return null; rr = p * x - q; eqn = p + "x − " + q; a = "Add " + q + ", then divide by " + p + "."; wrong = ["Subtract " + q + ", then divide by " + p + ".", "Divide by " + p + ", then add " + q + ".", "Add " + q + ", then multiply by " + p + "."]; fwd = "x is multiplied by " + p + " and then " + q + " is subtracted"; }
            else { rr = p * (x + q); eqn = p + "(x + " + q + ")"; a = "Divide by " + p + ", then subtract " + q + "."; wrong = ["Subtract " + q + ", then divide by " + p + ".", "Divide by " + p + ", then add " + q + ".", "Multiply by " + p + ", then subtract " + q + "."]; fwd = q + " is added to x and then the total is multiplied by " + p; }
            return { q: "To solve " + eqn + " = " + rr + " without algebra, " + who + " works backward from " + rr + ". Which steps, in order, give x?", a,
                ch: choices(r, a, wrong),
                st: ["Going forward, " + fwd + ".", "Working backward undoes the last step first, with the opposite operations."] };
        } },
    { id: "7.9.g06", std: "7.9", part: "b", lvl: 3, name: "Story inequality: the most you can buy",
        make(r) {
            const [item, prices] = r.pick([["game tokens", [2, 3, 4, 5]], ["raffle tickets", [2, 3, 5]], ["art prints", [7, 8, 9, 12]], ["plants", [4, 6, 7, 8, 9]]]);
            const p = r.pick(prices), q = r.pick([5, 8, 10, 12, 15, 20]), t = r.pick([30, 40, 50, 60, 75, 80, 100]), exact = F(t - q, p);
            if (isInt(exact) || exact.n / exact.d < 2) return null;
            const n = Math.floor(exact.n / exact.d);
            const a = n + " " + item;
            return { q: "At a fair, " + item + " cost §" + p + " each, plus a §" + q + " entry fee. You can spend at most §" + t + ". What is the greatest number of " + item + " you can buy?", a,
                ch: choices(r, a, [(n + 1) + " " + item /* rounded up */, num(F(Math.round(exact.n * 100 / exact.d), 100)) + " " + item /* not a whole number */, Math.floor(t / p) + " " + item /* forgot the fee */], [(n - 1) + " " + item]),
                st: ["Inequality: " + p + "n + " + q + " ≤ " + t + ". Solve it: n ≤ (" + t + " − " + q + ") ÷ " + p + ".", "You can only buy whole " + item + ", and you can't go over §" + t + "."] };
        } },
];
