/* ==========================================
   Anchor Board — Fresh numbers templates, 7th grade, Phase 7A part 2 (pure; checked by tools/fresh/fresh.test.mjs with
   the separate solvers in tools/fresh/solve-fresh7c.mjs). Dec 4, 2026.
   7.13 (probability from 0 to 1), 7.16 (simple and compound events, sample spaces), 7.17 (scale drawings),
   7.20 (circles: "Use 3.14 for π", or answers in terms of π), 7.22 (area, volume, surface area).
   Levels: 1 on-ramp, 2 on level, 3 stretch (ACAP: unfamiliar context, multi-step, error-fix — not bigger numbers).
   make(r) returns { q, a, ch, st } or null to try other numbers. Each wrong choice is a real mistake, named beside it.
========================================== */
import { F, add, sub, mul, div, eq, cmp, isInt, frac, decimal, num, choices } from "./freshCore.js?v=2";

const I = (n) => F(n);
const PI = F(314, 100);
const NAMES = ["Jaylen", "Maya", "Luis", "Kara", "Devin", "Ana", "Theo", "Rosa", "Malik", "Ivy"];
/** A number with its unit: "47.1 in". null when the number would not end as a decimal (that wrong choice is skipped). */
const U = (f, unit) => (decimal(f) == null ? null : decimal(f) + " " + unit);
/** A probability as a fraction in lowest terms; null when it isn't between 0 and 1 (that wrong choice is skipped). */
const P = (f) => (f.n < 0 || f.n > f.d ? null : frac(f));
const word = (f) => (f.n === 0 ? "impossible" : f.n === f.d ? "certain" : 2 * f.n === f.d ? "equally likely" : 2 * f.n < f.d ? "unlikely" : "likely");
const LIKELY_STEPS = ["Probabilities go from 0 (impossible) to 1 (certain).", "{1/2} is equally likely. Closer to 0 is unlikely; closer to 1 is likely."];

/* ----- number cube events (7.13, 7.16) ----- */
const CUBE_EVENTS = [
    ...[2, 3, 4, 5, 6, 7].map((k) => ["a number less than " + k, (v) => v < k]),
    ...[1, 2, 3, 4, 5].map((k) => ["a number greater than " + k, (v) => v > k]),
    ["an even number", (v) => v % 2 === 0], ["an odd number", (v) => v % 2 === 1], ["a multiple of 3", (v) => v % 3 === 0],
    ["a factor of 6", (v) => 6 % v === 0], ["a prime number", (v) => [2, 3, 5].includes(v)],
];

export const TEMPLATES = [
    /* =================== 7.13 =================== */
    { id: "7.13.g01", std: "7.13", lvl: 1, name: "Match a word to a probability",
        make(r) {
            const vals = { impossible: "0", unlikely: r.pick(["0.05", "0.1", "0.15", "0.2"]), "equally likely": "0.5", likely: r.pick(["0.8", "0.85", "0.9", "0.95"]), certain: "1" };
            const w = r.pick(Object.keys(vals)), a = vals[w];
            // the wrong ones: the other four words' numbers (mixing up which end of 0 to 1 means likely)
            const others = r.shuffle(Object.keys(vals).filter((k) => k !== w).map((k) => vals[k]));
            return { q: "Which probability best describes an event that is " + (w === "equally likely" ? "equally likely to happen or not happen" : w) + "?", a, ch: choices(r, a, others), st: LIKELY_STEPS };
        } },
    { id: "7.13.g02", std: "7.13", lvl: 1, name: "Describe a probability in words",
        make(r) {
            const kind = r.pick(["impossible", "unlikely", "equally likely", "likely", "certain"]);
            let v;
            if (kind === "impossible") v = I(0); else if (kind === "certain") v = I(1); else if (kind === "equally likely") v = F(1, 2);
            else { const d = r.pick([4, 5, 8, 10, 20, 25]), n = kind === "unlikely" ? r.int(1, Math.floor(d / 4)) : r.int(Math.ceil(3 * d / 4), d - 1); v = F(n, d); if (v.n === 0 || v.n === v.d) return null; }
            const pct = mul(v, I(100)), form = r.pick(["frac", "dec", "pct"]);
            const shown = form === "pct" && isInt(pct) ? frac(pct) + "%" : form === "dec" ? decimal(v) : frac(v);
            const W = { impossible: "Impossible", unlikely: "Unlikely", "equally likely": "Equally likely", likely: "Likely", certain: "Certain" }, a = W[kind];
            return { q: "The probability of an event is " + shown + ". Which word best describes how likely the event is?", a,
                ch: choices(r, a, r.shuffle(Object.keys(W).filter((k) => k !== kind).map((k) => W[k]))), st: LIKELY_STEPS };
        } },
    { id: "7.13.g03", std: "7.13", lvl: 2, name: "Probability of one color from a bag",
        make(r) {
            const cols = r.shuffle(["red", "blue", "green", "yellow", "purple"]).slice(0, 3), n = cols.map(() => r.int(1, 12)), t = r.int(0, 2);
            const total = n[0] + n[1] + n[2], c = n[t], who = r.pick(NAMES), a = frac(F(c, total));
            return { q: "A bag has " + n[0] + " " + cols[0] + ", " + n[1] + " " + cols[1] + ", and " + n[2] + " " + cols[2] + " marbles. " + who + " picks one without looking. What is the probability it is " + cols[t] + "?", a,
                ch: choices(r, a, [P(F(c, total - c)) /* compared to the other marbles, not to all of them */, P(F(total - c, total)) /* the chance it is NOT that color */, "{1/3}" /* one of three colors */], [P(F(1, total)), P(F(c, total + 1))]),
                st: ["Count all the marbles: that's the bottom of the fraction.", "The " + cols[t] + " marbles go on top. Simplify."] };
        } },
    { id: "7.13.g04", std: "7.13", lvl: 2, name: "Most or least likely (fractions, decimals, percents)",
        make(r) {
            const ps = new Set(); while (ps.size < 4) ps.add(5 * r.int(1, 19));
            const list = [...ps], most = r.next() < 0.5, best = most ? Math.max(...list) : Math.min(...list);
            const show = (p) => { const f = F(p, 100), k = r.int(0, 2); return k === 0 ? frac(f) : k === 1 ? decimal(f) : p + "%"; };
            const shown = list.map(show), a = shown[list.indexOf(best)];
            // the wrong ones: the other three (reading a percent as bigger than a fraction, or 0.4 as smaller than {1/4} …)
            return { q: "Four events have the probabilities below. Which probability belongs to the event that is " + (most ? "MOST" : "LEAST") + " likely to happen?", a,
                ch: choices(r, a, shown.filter((s) => s !== a)),
                st: ["Write every probability the same way, for example as a percent.", most ? "The biggest number is the most likely event." : "The smallest number is the least likely event."] };
        } },
    { id: "7.13.g05", std: "7.13", lvl: 3, name: "How many to add to reach a probability",
        make(r) {
            const [p, q] = r.pick([[1, 2], [2, 3], [3, 4], [3, 5], [2, 5], [1, 3]]), B = r.int(2, 12);
            if ((p * B) % (q - p)) return null;
            const T = (p * B) / (q - p); if (T < 2) return null;
            const R = r.int(1, T - 1), k = T - R, naive = (p * (R + B)) % q === 0 ? (p * (R + B)) / q - R : null;
            const a = String(k);
            return { q: "A bag has " + R + " red and " + B + " blue marbles. How many red marbles must be added so that the probability of picking red is {" + p + "/" + q + "}?", a,
                ch: choices(r, a, [String(T) /* forgot the red ones already in the bag */, naive > 0 ? String(naive) : null /* used the old total, forgetting it grows */, String(k + 1)], [String(k + 2), k > 1 ? String(k - 1) : null, String(B)]),
                st: ["After adding some red marbles, the blue ones stay at " + B + ". Blue must be the other part of the fraction.", "Find the number of red marbles that makes red : total equal to {" + p + "/" + q + "}, then subtract the " + R + " already there."] };
        } },
    { id: "7.13.g06", std: "7.13", lvl: 3, name: "Fix the mistake: probability can't be more than 1",
        make(r) {
            const [ev, test] = r.pick(CUBE_EVENTS), n = [1, 2, 3, 4, 5, 6].filter(test).length; if (n === 0) return null;
            const who = r.pick(NAMES), say = (f) => frac(f) + ", so it is " + word(f), a = say(F(n, 6));
            return { q: who + " rolls a number cube (1 to 6). " + who + " says the probability of rolling " + ev + " is " + n + ", because " + n + (n === 1 ? " number works" : " numbers work") + ". What is the correct probability, and how likely is the event?", a,
                ch: choices(r, a, [n + ", so it is " + (n === 1 ? "certain" : "very likely") /* the count, not a fraction of 6 */, say(F(6 - n, 6)) /* counted the numbers that don't work */, n > 1 ? say(F(1, n)) : say(F(1, 2)) /* flipped the count */], [say(F(n, 12)), say(F(1, 6))]),
                st: ["List 1, 2, 3, 4, 5, 6 and circle the numbers that are " + ev + ".", "Probability is the count that works out of all 6. It can never be more than 1."] };
        } },

    /* =================== 7.16 =================== */
    { id: "7.16.g01", std: "7.16", part: "a", lvl: 1, name: "Count the outcomes (two choices)",
        make(r) {
            const [thing, x, y] = r.pick([["lunch special", "sandwiches", "drinks"], ["outfit", "shirts", "pairs of shorts"], ["sundae", "ice cream flavors", "toppings"], ["pizza", "crusts", "toppings"], ["phone case", "colors", "designs"]]);
            const a1 = r.int(2, 8), b1 = r.int(2, 6), a = String(a1 * b1);
            return { q: (thing === "outfit" ? "An " : "A ") + thing + " lets you pick 1 of " + a1 + " " + x + " and 1 of " + b1 + " " + y + ". How many different choices of " + thing + " are possible?", a,
                ch: choices(r, a, [String(a1 + b1) /* added instead of multiplied */, String(a1) /* counted only the first pick */, String(b1)], [String(a1 * b1 + a1), String(2 * a1 * b1)]),
                st: ["Each of the " + a1 + " " + x + " can go with each of the " + b1 + " " + y + ". A tree diagram or table shows this.", "Multiply the number of choices for each pick."] };
        } },
    { id: "7.16.g02", std: "7.16", part: "a", lvl: 2, name: "Two spinners: probability of a compound event",
        make(r) {
            const m = r.int(3, 8), n = r.int(3, 6), k = r.int(1, n - 1), t = r.int(2, m - 1);
            const [ev, test] = r.pick([["an even number", (v) => v % 2 === 0], ["an odd number", (v) => v % 2 === 1], ["a number greater than " + t, (v) => v > t], ["a number less than " + t, (v) => v < t]]);
            const f1 = Array.from({ length: m }, (_, i) => i + 1).filter(test).length, red = r.next() < 0.5, f2 = red ? k : n - k;
            if (f1 === 0 || f1 === m) return null;
            const a = frac(F(f1 * f2, m * n));
            return { q: "Spinner A has " + m + " equal sections numbered 1 to " + m + ". Spinner B has " + n + " equal sections: " + k + " red and " + (n - k) + " blue. Both are spun. What is the probability of " + ev + " on A and " + (red ? "red" : "blue") + " on B?", a,
                ch: choices(r, a, [P(add(F(f1, m), F(f2, n))) /* added the two probabilities */, P(F(f1 + f2, m * n)) /* added the counts that work */, P(F(f1 * f2, m + n)) /* added the section counts */], [P(F(f1, m)), P(F(f2, n)), P(F(m * n - f1 * f2, m * n))]),
                st: ["There are " + m + " × " + n + " equally likely outcomes in the sample space (make a table).", "Count the outcomes where both things happen, and put that over the total."] };
        } },
    { id: "7.16.g03", std: "7.16", part: "c", lvl: 1, name: "Simple event from numbered tiles",
        make(r) {
            const N = r.int(10, 30), k = r.int(2, 6), c = Math.floor(N / k); if (c < 2) return null;
            const who = r.pick(NAMES), a = frac(F(c, N));
            return { q: "Tiles numbered 1 to " + N + " are in a bag. " + who + " picks one without looking. What is the probability the number is a multiple of " + k + "?", a,
                ch: choices(r, a, ["{1/" + k + "}" /* "one in every " + k, without counting */, String(c) /* the count, not a probability */, frac(F(N - c, N)) /* the numbers that are not multiples */], [P(F(c, N - c)), frac(F(1, N)), frac(F(c + 1, N))]),
                st: ["List the multiples of " + k + " up to " + N + ": " + k + ", " + 2 * k + ", " + 3 * k + ", …", "Put the count over " + N + " and simplify."] };
        } },
    { id: "7.16.g04", std: "7.16", part: "a", lvl: 2, name: "Two number cubes: the sample space",
        make(r) {
            const kind = r.int(0, 3), S = kind === 0 ? r.int(3, 11) : r.int(4, 10);
            const [ev, test, sumTest] = [
                ["the sum is " + S, (x, y) => x + y === S, (s) => s === S],
                ["the sum is greater than " + S, (x, y) => x + y > S, (s) => s > S],
                ["the sum is less than " + S, (x, y) => x + y < S, (s) => s < S],
                ["both cubes show the same number", (x, y) => x === y, null],
            ][kind];
            let c = 0; for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) if (test(x, y)) c++;
            let sums = 0; if (sumTest) for (let s = 2; s <= 12; s++) if (sumTest(s)) sums++;
            const a = frac(F(c, 36));
            return { q: "Two number cubes are rolled. What is the probability that " + ev + "?", a,
                ch: choices(r, a, [sumTest ? P(F(sums, 11)) : "{1/36}" /* treated the 11 sums as equally likely / one double */, P(F(c, 12)) /* thought there were 6 + 6 outcomes */, frac(F(36 - c, 36)) /* the chance it does NOT happen */], [frac(F(c + 1, 36)), "{1/36}", "{1/2}"]),
                st: ["Make a 6 × 6 table: there are 36 equally likely outcomes.", "Count the boxes where " + ev + ", and put that count over 36."] };
        } },
    { id: "7.16.g05", std: "7.16", part: "b", lvl: 2, name: "Simulation: experimental vs theoretical",
        make(r) {
            const ctx = r.pick([
                ["tossed two coins", "both landed heads", "both heads", F(1, 4), F(1, 3) /* HH, HT, TT as three outcomes */],
                ["tossed two coins", "they landed one head and one tail", "one head and one tail", F(1, 2), F(1, 3)],
                ["tossed a coin and rolled a number cube", "the result was heads and a 6", "heads and a 6", F(1, 12), F(1, 8) /* 2 + 6 outcomes */],
                ["tossed a coin and rolled a number cube", "the result was tails and an even number", "tails and an even number", F(1, 4), F(3, 8)],
                ["tossed a coin and rolled a number cube", "the result was heads and a number less than 3", "heads and a number less than 3", F(1, 6), F(1, 4)],
            ]);
            const T = r.pick([20, 24, 30, 36, 40, 48, 50, 60]), exp0 = Math.round(T * ctx[3].n / ctx[3].d), k = exp0 + r.int(-4, 4);
            if (k < 2 || 2 * k >= T || eq(F(k, T), ctx[3])) return null;   // k < T/2 keeps the part-to-part mistake below 1
            const who = r.pick(NAMES), say = (e, t) => "Experimental " + frac(e) + ", theoretical " + frac(t), a = say(F(k, T), ctx[3]);
            return { q: who + " " + ctx[0] + " " + T + " times. " + k + " times, " + ctx[1] + ". What is the experimental probability of " + ctx[2] + ", and what is the theoretical probability?", a,
                ch: choices(r, a, [say(ctx[3], F(k, T)) /* swapped the two */, say(F(k, T), ctx[4]) /* listed the outcomes wrong */, say(F(k, T - k), ctx[3]) /* compared to the other results, not all trials */], [say(F(k, T - k), ctx[4]), say(F(k + 1, T), ctx[3])]),
                st: ["Experimental: how many times it happened out of " + T + " trials.", "Theoretical: list the sample space (or make a table) and count the outcomes that fit."] };
        } },
    { id: "7.16.g06", std: "7.16", part: "a", lvl: 3, name: "Fix the mistake: tossing several coins",
        make(r) {
            const n = r.int(2, 4), atLeast = r.next() < 0.4, k = atLeast ? r.int(1, n - 1) : r.int(0, n), tot = 2 ** n;
            const C = (nn, kk) => { let v = 1; for (let i = 0; i < kk; i++) v = (v * (nn - i)) / (i + 1); return v; };
            let c = 0; for (let j = atLeast ? k : k; j <= (atLeast ? n : k); j++) c += C(n, j);
            const ev = (atLeast ? "at least " : "exactly ") + k + (k === 1 ? " head" : " heads"), mia = F(1, n + 1), ans = F(c, tot);
            if (eq(mia, ans)) return null;
            const who = r.pick(NAMES), a = frac(ans);
            return { q: who + " tosses " + n + " coins. " + who + " says the probability of getting " + ev + " is " + frac(mia) + ", because there are " + (n + 1) + " possible numbers of heads (0 to " + n + "). What is the correct probability?", a,
                ch: choices(r, a, [frac(mia) /* the numbers of heads are not equally likely */, frac(F(tot - c, tot)) /* the chance it does NOT happen */, P(F(c, 2 * n)) /* counted coin faces (2 per coin), not outcomes */], [frac(F(1, tot)), P(F(c + 1, tot))]),
                st: ["List every way the coins can land (HH, HT, TH, TT, …). Each coin doubles the list: there are " + tot + " outcomes.", "Count the outcomes with " + ev + " and put that over " + tot + "."] };
        } },

    /* =================== 7.17 =================== */
    { id: "7.17.g01", std: "7.17", lvl: 1, name: "Map scale: actual distance",
        make(r) {
            const M = r.pick([5, 10, 15, 20, 25, 30, 40, 50]), D = F(r.int(2, 12), 2), a = U(mul(D, I(M)), "miles");
            return { q: "On a map, 1 inch represents " + M + " miles. Two towns are " + num(D) + " inches apart on the map. What is the actual distance between them?", a,
                ch: choices(r, a, [U(div(I(M), D), "miles") /* divided instead of multiplied */, U(add(D, I(M)), "miles") /* added */, M + " miles" /* one inch only */], [U(mul(D, I(2 * M)), "miles"), U(div(mul(D, I(M)), I(2)), "miles")]),
                st: ["Each inch on the map is " + M + " miles.", "Multiply the map distance by " + M + "."] };
        } },
    { id: "7.17.g02", std: "7.17", lvl: 1, name: "Scale: length on the drawing",
        make(r) {
            const k = r.pick([2, 3, 4, 5, 10]), d = r.int(2, 15), L = k * d, a = d + " cm";
            return { q: "A floor plan uses the scale 1 cm : " + k + " m. A room is " + L + " m long. How long is the room on the floor plan?", a,
                ch: choices(r, a, [L * k + " cm" /* multiplied by the scale instead of dividing */, L + " cm" /* used the actual length */, (L - k) + " cm" /* subtracted the scale */], [(d + 1) + " cm", 2 * d + " cm"]),
                st: ["Every " + k + " m of real room is 1 cm on the plan.", "How many groups of " + k + " m are in " + L + " m? Divide."] };
        } },
    { id: "7.17.g03", std: "7.17", lvl: 2, name: "Fraction scale on a blueprint",
        make(r) {
            const u = r.pick([F(1, 4), F(1, 2), F(3, 4), F(1, 8)]), f = r.int(2, 10), m = r.int(2, 12), len = mul(u, I(m));
            if (cmp(len, I(1)) <= 0) return null;   // Dec 4 blind check: no "1 inches" (and no 1-inch wall at level 2)
            const Ft = (v) => (cmp(v, I(1)) <= 0 ? null : U(v, "feet"));   // a wrong choice of 1 foot or less is left out ("1 feet")
            const a = U(I(m * f), "feet");
            return { q: "On a blueprint, " + frac(u) + " inch represents " + f + " feet. A wall is " + frac(len) + " inches long on the blueprint. How long is the actual wall?", a,
                ch: choices(r, a, [Ft(mul(len, I(f))) /* ignored the fraction in the scale */, Ft(mul(mul(len, u), I(f))) /* multiplied by the fraction instead of dividing */, U(I(m), "feet") /* counted the pieces, forgot × " + f + " */], [U(I(m * f + f), "feet"), U(div(I(m * f), I(2)), "feet")]),
                st: ["How many " + frac(u) + "-inch pieces fit in " + frac(len) + " inches? Divide " + frac(len) + " ÷ " + frac(u) + ".", "Each piece is " + f + " feet: multiply."] };
        } },
    { id: "7.17.g04", std: "7.17", lvl: 2, name: "Actual area from a scale drawing",
        make(r) {
            const s = r.int(2, 10), w = r.int(2, 9), h = r.int(2, 9); if (w === h) return null;
            const a = w * s * (h * s) + " ft²";
            return { q: "A scale drawing of a patio uses 1 inch : " + s + " feet. On the drawing, the patio is a rectangle " + w + " inches by " + h + " inches. What is the actual area of the patio?", a,
                ch: choices(r, a, [w * h * s + " ft²" /* multiplied the drawing's area by the scale once */, w * h + " ft²" /* the drawing's area */, 2 * (w + h) * s + " ft²" /* the perimeter */], [w * h * s * 2 + " ft²"]),
                st: ["Change each side to feet first: " + w + " × " + s + " and " + h + " × " + s + ".", "Multiply the actual length by the actual width."] };
        } },
    { id: "7.17.g05", std: "7.17", lvl: 2, name: "Redraw at a different scale",
        make(r) {
            const s1 = r.pick([2, 4, 5, 6, 8, 10, 12]), s2 = r.pick([2, 3, 4, 5, 6, 8, 10, 12, 16, 20]), L = r.int(2, 9); if (s1 === s2) return null;
            const act = s1 * L, nw = F(act, s2); if (decimal(nw) == null) return null;
            const who = r.pick(NAMES), a = U(nw, "inches");
            return { q: "A drawing uses the scale 1 inch : " + s1 + " feet. A wall is " + L + " inches long on it. " + who + " redraws it at 1 inch : " + s2 + " feet. How long is the wall on the new drawing?", a,
                ch: choices(r, a, [U(F(L * s2, s1), "inches") /* flipped the scales */, L + " inches" /* kept the old length */, act + " inches" /* the actual length in feet */], [U(F(L * s1 * s2, 1), "inches"), U(add(nw, I(1)), "inches")]),
                st: ["Find the actual length first: " + L + " inches × " + s1 + " feet.", "Then find how many inches that is at 1 inch : " + s2 + " feet: divide by " + s2 + "."] };
        } },
    { id: "7.17.g06", std: "7.17", lvl: 3, name: "Fix the mistake: area on a scale drawing",
        make(r) {
            const k = r.int(2, 10), s = r.int(2, 9), who = r.pick(NAMES), wrong = s * s * k;
            const a = s * s * k * k + " m²: each side is ×" + k + ", so the area is ×" + k * k;
            return { q: "A scale drawing uses 1 cm : " + k + " m. A square garden is " + s + " cm on each side in the drawing. " + who + " says the actual area is " + s + "² × " + k + ", which is " + wrong + " m². What is the actual area, and what went wrong?", a,
                // a wrong choice with the same number as the answer would be marked right: skip it
                ch: choices(r, a, [wrong + " m²: the work is right" /* believes the scale multiplies area once */, s * k + " m²: only the side needs the scale" /* gave the side, not the area */, 4 * s * k === s * s * k * k ? null : 4 * s * k + " m²: add the four actual sides" /* perimeter */], [s * s * k * 2 === s * s * k * k ? null : s * s * k * 2 + " m²: double it for two sides", s * k * 2 + " m²: double the actual side"]),
                st: ["Change the side to meters first: " + s + " × " + k + ".", "Area of a square is side × side, using the actual side."] };
        } },

    /* =================== 7.20 =================== */
    { id: "7.20.g01", std: "7.20", part: "b", lvl: 1, name: "Circumference from the diameter",
        make(r) {
            const d = r.int(2, 30), thing = r.pick(["plate", "clock", "bike wheel", "round table", "drum"]), a = U(mul(PI, I(d)), "in");
            return { q: "A " + thing + " has a diameter of " + d + " inches. What is its circumference? Use 3.14 for π.", a,
                ch: choices(r, a, [U(mul(PI, I(2 * d)), "in") /* used the diameter as the radius in 2πr */, U(mul(PI, F(d * d, 4)), "in") /* the area */, U(mul(PI, I(d * d)), "in") /* πd² */], [U(add(PI, I(d)), "in")]),
                st: ["Circumference is π × diameter.", "Multiply 3.14 × " + d + "."] };
        } },
    { id: "7.20.g02", std: "7.20", part: "b", lvl: 1, name: "Area from the radius",
        make(r) {
            const rad = r.int(2, 15), [what, u] = r.pick([["A circle", "cm"], ["A round coaster", "cm"], ["A circular mirror", "in"], ["A round tabletop", "in"], ["A circular patio", "ft"], ["A round sandbox", "ft"], ["A circular pond", "m"]]), sq = u + "²";
            const a = U(mul(PI, I(rad * rad)), sq);
            return { q: what + " has a radius of " + rad + " " + u + ". What is its area? Use 3.14 for π.", a,
                ch: choices(r, a, [U(mul(PI, I(2 * rad)), sq) /* used 2πr, the circumference */, U(mul(PI, I(rad)), sq) /* forgot to square */, U(mul(PI, I(4 * rad * rad)), sq) /* squared the diameter */], [U(mul(I(rad * rad), I(3)), sq)]),
                st: ["Area is π × radius × radius.", "Square " + rad + " first, then multiply by 3.14."] };
        } },
    { id: "7.20.g03", std: "7.20", part: "b", lvl: 2, name: "Area from the diameter (story)",
        make(r) {
            const d = r.int(3, 24), [what, unit] = r.pick([["A round garden", "feet"], ["A circular rug", "feet"], ["A round pool cover", "feet"], ["A circular stage", "meters"]]);
            const sq = unit === "feet" ? "ft²" : "m²", a = U(mul(PI, F(d * d, 4)), sq);
            return { q: what + " has a diameter of " + d + " " + unit + ". What is its area? Use 3.14 for π.", a,
                ch: choices(r, a, [U(mul(PI, I(d * d)), sq) /* used the diameter as the radius */, U(mul(PI, I(d)), sq) /* πd, the circumference */, U(mul(PI, I(2 * d)), sq) /* 2 × π × diameter */], [U(mul(PI, F(d, 2)), sq)]),
                st: ["Halve the diameter to get the radius.", "Area is π × radius × radius."] };
        } },
    { id: "7.20.g04", std: "7.20", part: "b", lvl: 2, name: "Radius from the circumference",
        make(r) {
            const d = r.int(2, 40), C = mul(PI, I(d)), what = r.pick(["circular track", "round fountain", "circular flower bed", "round trampoline"]), a = U(F(d, 2), "m");
            return { q: "A " + what + " has a circumference of " + num(C) + " meters. What is its radius? Use 3.14 for π.", a,
                ch: choices(r, a, [U(I(d), "m") /* found the diameter and stopped */, U(div(C, I(2)), "m") /* halved without dividing by π */, U(I(2 * d), "m") /* doubled instead of halving */], [U(sub(C, PI), "m")]),
                st: ["Circumference is π × diameter, so divide " + num(C) + " by 3.14 to get the diameter.", "The radius is half the diameter."] };
        } },
    { id: "7.20.g05", std: "7.20", part: "b", lvl: 3, name: "In terms of π: area ↔ circumference",
        make(r) {
            const rad = r.int(2, 15), toC = r.next() < 0.5, pi = (n) => num(n) + "π", [U1, W1] = r.pick([["cm", "centimeters"], ["in", "inches"], ["ft", "feet"], ["m", "meters"]]);
            if (toC) {
                const a = pi(I(2 * rad)) + " " + U1;
                return { q: "A circle has an area of " + rad * rad + "π square " + W1 + ". What is its circumference, in terms of π?", a,
                    ch: choices(r, a, [pi(F(rad * rad, 2)) + " " + U1 /* halved the area */, pi(I(rad)) + " " + U1 /* used πr */, pi(I(2 * rad * rad)) + " " + U1 /* doubled the area */], [pi(I(4 * rad)) + " " + U1, pi(I(rad * rad)) + " " + U1]),
                    st: ["Area is πr², so r² is " + rad * rad + ". Find r.", "Circumference is 2πr."] };
            }
            const S2 = U1 + "²", a = pi(I(rad * rad)) + " " + S2;
            return { q: "A circle has a circumference of " + 2 * rad + "π " + W1 + ". What is its area, in terms of π?", a,
                ch: choices(r, a, [pi(I(4 * rad * rad)) + " " + S2 /* used the diameter as the radius */, pi(I(rad)) + " " + S2 /* forgot to square */, pi(I(2 * rad)) + " " + S2 /* same number as the circumference */], [pi(I(2 * rad * rad)) + " " + S2]),
                st: ["Circumference is 2πr, so 2r is " + 2 * rad + ". Find r.", "Area is πr²."] };
        } },
    { id: "7.20.g06", std: "7.20", part: "b", lvl: 3, name: "Window: rectangle with a half circle",
        make(r) {
            const W = 2 * r.int(1, 6), H = r.int(2, 12), obj = r.pick(["window", "doorway", "stage backdrop", "garden gate"]); if (H < W / 2 + 1) return null;   // Dec 4 blind check: not a window 8 ft wide and 2 ft tall
            const rect = I(W * H), half = div(mul(PI, F(W * W, 4)), I(2)), a = U(add(rect, half), "ft²");
            return { q: "A " + obj + " is a rectangle " + W + " feet wide and " + H + " feet tall, with a half circle on top. The half circle's diameter is the width of the " + obj + ". What is the total area of the " + obj + "? Use 3.14 for π.", a,
                ch: choices(r, a, [U(add(rect, mul(PI, F(W * W, 4))), "ft²") /* a whole circle, not half */, U(add(rect, div(mul(PI, I(W * W)), I(2))), "ft²") /* used the width as the radius */, U(add(rect, div(mul(PI, I(W)), I(2))), "ft²") /* half the circumference */], [U(rect, "ft²")]),
                st: ["Rectangle: width × height. Half circle: radius is half of " + W + ".", "Find the half circle's area (π × radius × radius ÷ 2) and add the two areas."] };
        } },

    /* =================== 7.22 =================== */
    { id: "7.22.g01", std: "7.22", lvl: 1, name: "Volume of a rectangular prism",
        make(r) {
            const l = r.int(2, 12), w = r.int(2, 10), h = r.int(2, 9); if (l === w || w === h || l === h) return null;
            const a = l * w * h + " cm³";
            return { q: "A box shaped like a rectangular prism is " + l + " cm long, " + w + " cm wide, and " + h + " cm tall. What is its volume?", a,
                ch: choices(r, a, [l + w + h + " cm³" /* added the edges */, 2 * (l * w + l * h + w * h) + " cm³" /* the surface area */, l * w + " cm³" /* the base only */], [l * w * h * 2 + " cm³"]),
                st: ["Volume of a rectangular prism is length × width × height.", "Multiply the three edges."] };
        } },
    { id: "7.22.g02", std: "7.22", lvl: 1, name: "Area of a triangle",
        make(r) {
            const b = r.int(2, 20), h = r.int(2, 20); if (b === h) return null;
            const a = U(F(b * h, 2), "in²");
            return { q: "A triangle has a base of " + b + " inches and a height of " + h + " inches. What is its area?", a,
                ch: choices(r, a, [b * h + " in²" /* forgot the ½ */, b + h + " in²" /* added */, U(F(b + h, 2), "in²") /* half of the sum */], [2 * b * h + " in²"]),
                st: ["Area of a triangle is {1/2} × base × height.", "Multiply " + b + " × " + h + ", then take half."] };
        } },
    { id: "7.22.g03", std: "7.22", lvl: 2, name: "Surface area of a box",
        make(r) {
            const l = r.int(3, 12), w = r.int(2, 10), h = r.int(2, 10); if (l === w || w === h || l === h) return null;
            const who = r.pick(NAMES), a = 2 * (l * w + l * h + w * h) + " in²";
            return { q: who + " wraps a gift box that is " + l + " in long, " + w + " in wide, and " + h + " in tall. How much wrapping paper covers the box exactly (its surface area)?", a,
                ch: choices(r, a, [l * w * h + " in²" /* the volume */, l * w + l * h + w * h + " in²" /* counted each face once, not twice */, 6 * l * w + " in²" /* six faces like the top */], [2 * (l * w + l * h) + " in²"]),
                st: ["A box has 6 faces in 3 matching pairs: top and bottom, front and back, two sides.", "Find each pair's area (" + l + " × " + w + ", " + l + " × " + h + ", " + w + " × " + h + "), add, and double."] };
        } },
    { id: "7.22.g04", std: "7.22", lvl: 2, name: "Area of an L-shaped room",
        make(r) {
            const A = r.int(8, 20), B = r.int(6, 16), C = r.int(2, Math.floor(A / 2)), D = r.int(2, Math.floor(B / 2));   // a closet, not half the room
            const a = A * B - C * D + " ft²";
            return { q: "A rectangular room is " + A + " ft by " + B + " ft. A closet " + C + " ft by " + D + " ft is taken out of one corner, so the floor is L-shaped. What is the area of the L-shaped floor?", a,
                ch: choices(r, a, [A * B + " ft²" /* forgot to take out the closet */, A * B + C * D + " ft²" /* added the closet */, 2 * (A + B) + " ft²" /* the perimeter */], [A * B - (C + D) + " ft²"]),
                st: ["Find the area of the whole rectangle: " + A + " × " + B + ".", "Subtract the closet's area: " + C + " × " + D + "."] };
        } },
    { id: "7.22.g05", std: "7.22", lvl: 2, name: "Volume of a two-step shape",
        make(r) {
            const l = 2 * r.int(2, 6), w = r.int(2, 10), h1 = r.int(2, 8), h2 = r.int(2, 8), top = (l / 2) * w * h2;
            const a = l * w * h1 + top + " in³";
            return { q: "A step stool is made of two rectangular prisms. The bottom one is " + l + " in long, " + w + " in wide, and " + h1 + " in tall. The top one sits on it and is " + l / 2 + " in long, " + w + " in wide, and " + h2 + " in tall. What is the total volume?", a,
                ch: choices(r, a, [l * w * (h1 + h2) + " in³" /* made the top as long as the bottom */, l * w * h1 + " in³" /* only the bottom */, (l + l / 2) * w * (h1 + h2) + " in³" /* added lengths and heights first */], [top + " in³", l * w * h1 + top * 2 + " in³"]),
                st: ["Find each prism's volume: length × width × height.", "Add the two volumes."] };
        } },
    { id: "7.22.g06", std: "7.22", lvl: 3, name: "A box with no lid",
        make(r) {
            const l = r.int(3, 12), w = r.int(2, 10), h = r.int(2, 10); if (l === w || w === h || l === h) return null;
            const a = l * w + 2 * l * h + 2 * w * h + " in²";
            return { q: "A storage box with NO lid is " + l + " in long, " + w + " in wide, and " + h + " in tall. How many square inches of cardboard make the box (bottom and four sides)?", a,
                ch: choices(r, a, [2 * (l * w + l * h + w * h) + " in²" /* counted the missing lid */, l * w * h + " in²" /* the volume */, l * w + l * h + w * h + " in²" /* one of each pair */], [l * w + 2 * l * h + " in²"]),
                st: ["List the faces: one bottom (" + l + " × " + w + "), two long sides (" + l + " × " + h + "), two short sides (" + w + " × " + h + ").", "Find each area and add all five faces."] };
        } },
];
