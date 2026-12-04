/* ==========================================
   Anchor Board — Fresh numbers templates, 7th grade (pure; checked by tools/fresh/fresh.test.mjs, which solves every
   problem a second, separate way). Dec 4, 2026: Phase 1 is 7.4 only (operations with rational numbers, parts a–g).
   Levels as in the question bank: 1 on-ramp (one step, small numbers), 2 on level, 3 stretch (ACAP rigor: error-fix,
   compare, multi-step context, reasoning about signs — not bigger numbers).
   make(r) returns { q, a, ch, st } or null to try other numbers. The wrong choices are real mistakes, named beside each.
========================================== */
import { F, add, sub, mul, div, neg, abs, cmp, eq, frac, decimal, num, term, longDecimal, choices } from "./freshCore.js?v=1";

const MIN = "−";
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
