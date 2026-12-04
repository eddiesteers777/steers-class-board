/* ==========================================
   Anchor Board — Fresh numbers templates, 8th grade numbers (pure; checked by tools/fresh/fresh.test.mjs with the
   second, separate solvers in tools/fresh/solve-fresh8a.mjs). Dec 4, 2026, Phase 7A: 8.1–8.7
   (real numbers, estimating roots, integer exponents, roots, scientific notation, proportional or not).
   Levels: 1 on-ramp, 2 on level, 3 stretch (ACAP: error-fix, interpret, compare, multi-step — not bigger numbers).
   Notation is the bank's: 3⁶ and x⁻² with raised digits, √50, ∛64, 4.5 × 10⁶, {3/4}, − for minus.
========================================== */
import { F, add, sub, mul, div, cmp, eq, isInt, frac, decimal, choices } from "./freshCore.js?v=2";

const I = (n) => F(n), MIN = "−";
const NAMES = ["Jaylen", "Maya", "Luis", "Kara", "Devin", "Ana", "Theo", "Rosa", "Malik", "Ivy"];
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** A raised exponent: sup(−3) = ⁻³. */
const sup = (n) => (n < 0 ? "⁻" : "") + String(Math.abs(n)).split("").map((d) => SUP[+d]).join("");
/** b raised to e, as written: 3⁶, (−2)⁴. */
const pw = (b, e) => (b < 0 ? "(" + MIN + Math.abs(b) + ")" : String(b)) + sup(e);
/** The exact value of b^e as a fraction (small numbers only). */
const pv = (b, e) => (e >= 0 ? F(b ** e) : F(1, b ** -e));
/** A whole number with commas: 45,000,000. */
const commas = (s) => { const [w, f] = String(s).split("."); return w.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (f ? "." + f : ""); };
/** Standard form of an exact decimal, with commas: 0.00035, 42,000,000. */
const std = (f) => { const d = decimal(f); return d == null ? null : (d.startsWith(MIN) ? MIN + commas(d.slice(1)) : commas(d)); };
/** c × 10^e (c a fraction that ends as a decimal), moved into proper form 1 ≤ c < 10. Returns [c, e]. */
function norm10(c, e) { if (c.n <= 0) return null; while (cmp(c, I(10)) >= 0) { c = div(c, I(10)); e++; } while (cmp(c, I(1)) < 0) { c = mul(c, I(10)); e--; } return [c, e]; }
/** Scientific notation in proper form: 4.5 × 10⁶ (null if it can't be written exactly). */
const sci = (c, e) => { const n = norm10(c, e); if (!n) return null; const d = decimal(n[0]); return d == null ? null : d + " × 10" + sup(n[1]); };
/** The exact value of c × 10^e. */
const sv = (c, e) => mul(c, e >= 0 ? I(10 ** e) : F(1, 10 ** -e));
/** A coefficient with one or two decimal places, 1 ≤ c < 10, not ending in 0: 3.2, 4.75, 6. */
function coefOf(r, places) { for (let t = 0; t < 30; t++) { const n = r.int(10 ** places, 10 ** (places + 1) - 1); if (places && n % 10 === 0) continue; return F(n, 10 ** places); } return F(r.int(1, 9)); }
/** A division whose first numbers come out even: [top, bottom], bottom 2, 4, 5 or 8; the quotient is under 1 about half the time (2.4 ÷ 8 = 0.3). */
function divPair(r) {
    const b = r.pick([2, 4, 5, 8]);
    const top = r.next() < 0.5 ? F(r.int(10, Math.floor(99 / b)) * b, 10) : F(r.int(10, 10 * b - 1), 10);
    if (top.d === 1 && top.n % 10 === 0) return null;
    const q = div(top, I(b)), d = decimal(q); return d && d.replace(/^0\.0*/, "").replace(".", "").length <= 4 ? [top, I(b), q] : null;
}
/** Wrong answers whose values match the answer or each other are dropped (two ways of writing one number). */
function byValue(ans, wrong) { const seen = [ans.v], out = []; for (const w of wrong) { if (!w || !w.s || seen.some((v) => eq(v, w.v))) continue; seen.push(w.v); out.push(w.s); } return out; }
const isSquare = (n) => n >= 0 && Math.round(Math.sqrt(n)) ** 2 === n;
const isqrt = (n) => { let k = Math.floor(Math.sqrt(n)); while (k * k > n) k--; while ((k + 1) * (k + 1) <= n) k++; return k; };
const nonSquare = (r, lo, hi) => { for (let t = 0; t < 40; t++) { const n = r.int(lo, hi); if (!isSquare(n)) return n; } return null; };
/** A repeating decimal with its block shown twice (three times for one digit): 0.272727…, 0.1666… */
const rep = (pre, block) => "0." + pre + block.repeat(block.length === 1 ? 3 : block.length === 2 ? 3 : 2) + "…";

export const TEMPLATES = [
    /* ===== 8.1 the real number system ===== */
    { id: "8.1.g01", std: "8.1", lvl: 1, name: "Which number is irrational?",
        make(r) {
            const n = nonSquare(r, 2, 99), k = r.int(2, 12), [a, b] = [r.int(1, 8), r.pick([3, 7, 9, 13])];   // not 11: {3/11} would equal a repeating choice
            if (F(a, b).d !== b) return null;
            const irr = r.pick(["√" + n, "π", "0.1010010001…"]);
            const d1 = r.int(1, 9), d2 = r.int(0, 9); if (d1 === d2) return null;
            const rat = r.shuffle(["√" + k * k /* a square root sign, but a perfect square */, "{" + a + "/" + b + "}" /* a fraction whose decimal repeats */, rep("", "" + d1 + d2) /* repeats, so rational */, MIN + r.int(2, 30) + "." + r.int(1, 9) /* negative decimal that ends */]);
            return { q: "Which number is irrational?", a: irr, ch: choices(r, irr, rat),
                st: ["A rational number can be written as a fraction of two integers. Its decimal ends or repeats.", "Check each one: is it a perfect square under the √? Does the decimal repeat the same block of digits?"] };
        } },
    { id: "8.1.g02", std: "8.1", lvl: 1, name: "Which number is rational?",
        make(r) {
            const k = r.int(2, 15), d1 = r.int(1, 9), d2 = r.int(0, 9); if (d1 === d2) return null;
            const rat = r.pick(["√" + k * k, rep("", "" + d1 + d2), MIN + "{" + r.int(1, 9) + "/" + r.pick([4, 7, 13]) + "}"]);
            const n1 = nonSquare(r, 2, 60), n2 = nonSquare(r, 61, 200); if (!n1 || !n2) return null;
            if (/\{/.test(rat)) { const fa = +/(\d+)\//.exec(rat)[1], fb = +/\/(\d+)\}/.exec(rat)[1]; if (fa >= fb || F(fa, fb).d !== fb) return null; }
            const irr = ["√" + n1 /* not a perfect square */, "√" + n2, r.pick(["π", "0.1010010001…", "0.1211211121…"]) /* a pattern, but no block repeats */];
            return { q: "Which number is rational?", a: rat, ch: choices(r, rat, irr),
                st: ["Rational means it can be written as a fraction of two integers.", "A √ of a perfect square is a whole number. A decimal that repeats one block forever is rational."] };
        } },
    { id: "8.1.g03", std: "8.1", part: "a", lvl: 1, name: "Does the decimal end, repeat, or neither?",
        make(r) {
            const kind = r.pick(["frac", "frac", "root"]);
            let x, ans;
            const END = "It ends (terminates)", REP = "It repeats a block of digits forever", NEI = "It never ends and never repeats", NONE = "It has no decimal form";
            if (kind === "root") { const n = nonSquare(r, 2, 150); if (!n) return null; x = "√" + n; ans = NEI; }
            else { const d = r.pick([2, 4, 5, 8, 10, 20, 25, 3, 6, 7, 9, 11, 12, 15]), n = r.int(1, 3 * d); if (F(n, d).d !== d) return null; x = "{" + n + "/" + d + "}"; let dd = d; while (dd % 2 === 0) dd /= 2; while (dd % 5 === 0) dd /= 5; ans = dd === 1 ? END : REP; }
            return { q: "Which describes the decimal form of " + x + "?", a: ans, ch: choices(r, ans, [END, REP, NEI, NONE /* "only some numbers have decimals" */]),
                st: kind === "root" ? ["Is the number under the √ a perfect square?", "The square root of a whole number that isn't a perfect square is irrational."] : ["Divide the top by the bottom, or look at the bottom number in lowest terms.", "If its only prime factors are 2 and 5, the decimal ends. Any other prime factor makes it repeat."] };
        } },
    { id: "8.1.g04", std: "8.1", part: "b", lvl: 2, name: "Two-digit repeating decimal to a fraction",
        make(r) {
            const a = r.int(0, 9), b = r.int(0, 9); if (a === b) return null;
            const n = 10 * a + b, v = F(n, 99), ans = frac(v);
            return { q: "Write " + rep("", "" + a + b) + " as a fraction in simplest form.", a: ans,
                ch: choices(r, ans, [frac(F(n, 100)) /* as if it ended after two digits */, frac(F(n, 90)) /* used 90 */, a ? frac(F(a, 9)) : null /* only the first digit repeating */], [frac(F(n, 999)), frac(F(n, 10))]),
                st: ["Let x = " + rep("", "" + a + b) + ". Two digits repeat, so multiply by 100: 100x = " + n + "." + a + b + a + b + "…", "Subtract x from 100x: 99x = " + n + ". Divide, then simplify."] };
        } },
    { id: "8.1.g05", std: "8.1", part: "b", lvl: 2, name: "Repeating after one digit to a fraction",
        make(r) {
            const b = r.int(1, 9), d = r.int(1, 8); if (d === b) return null;   // not 9: 0.6999… is 0.7, a lesson of its own
            const v = F(9 * b + d, 90), ans = frac(v);
            return { q: "Write " + rep("" + b, "" + d) + " as a fraction in simplest form. (Only the " + d + " repeats.)", a: ans,
                ch: choices(r, ans, [frac(F(10 * b + d, 99)) /* as if both digits repeated */, frac(F(10 * b + d, 100)) /* as if it ended */, frac(F(d, 9)) /* only the repeating digit */], [frac(F(10 * b + d, 90))]),
                st: ["Let x = " + rep("" + b, "" + d) + ". Then 10x = " + b + "." + d + d + d + "… and 100x = " + b + d + "." + d + d + "…", "Subtract: 100x − 10x = 90x. Find what 90x equals, divide, then simplify."] };
        } },
    { id: "8.1.g06", std: "8.1", lvl: 3, name: "Rational or irrational: who is right?",
        make(r) {
            const who = r.pick(NAMES), kind = r.int(0, 3);
            let q, ans, wrong;
            if (kind === 0) {
                q = who + " says 0.1010010001… is rational because its digits follow a pattern. Is that right?";
                ans = "Irrational: no block of digits repeats, so it isn't a fraction";
                wrong = ["Rational: any decimal with a pattern is a fraction", "Rational: it can be written as {1/10}", "Rational: it is between 0 and 1" /* size has nothing to do with it */];
            } else if (kind === 1) {
                const n = nonSquare(r, 2, 99), k = isqrt(n), shown = Math.sqrt(n).toFixed(8);
                q = who + "'s calculator shows √" + n + " = " + shown + ". " + who + " says √" + n + " is rational because the decimal stops. Is that right?";
                ans = "Irrational: " + n + " isn't a perfect square; the screen cuts the digits off";
                wrong = ["Rational: the decimal ends after 8 places", "Rational: " + n + " is a whole number", "Irrational: its decimal has exactly 8 places"];
            } else if (kind === 2) {
                const b = r.pick([3, 7, 9, 11]), a = r.int(1, b - 1); if (F(a, b).d !== b) return null;
                q = who + " says {" + a + "/" + b + "} is irrational because its decimal never ends. Is that right?";
                ans = "Rational: it is a fraction of integers; its decimal repeats";
                wrong = ["Irrational: its decimal never ends", "Irrational: it can't be written exactly as a decimal", "Rational: its decimal ends"];
            } else {
                const k = r.int(4, 15);
                q = who + " says √" + k * k + " is irrational because it has a square root sign. Is that right?";
                ans = "Rational: √" + k * k + " = " + k + ", a whole number";
                wrong = ["Irrational: every square root is irrational", "Irrational: " + k * k + " is not a perfect square", "Rational: √" + k * k + " = " + k * k / 2];
                if ((k * k) % 2) wrong[2] = "Rational: √" + k * k + " = " + (k + 1);
            }
            return { q, a: ans, ch: choices(r, ans, wrong), st: ["Rational: a fraction of integers, so its decimal ends or repeats a block forever.", "Irrational: the decimal never ends and never repeats a block (like √2 or π)."] };
        } },

    /* ===== 8.2 estimating irrational numbers ===== */
    { id: "8.2.g01", std: "8.2", lvl: 1, name: "√n is between which two whole numbers?",
        make(r) {
            const n = nonSquare(r, 3, 150); if (!n) return null; const k = isqrt(n), P = (a, b) => a + " and " + b, ans = P(k, k + 1);
            return { q: "√" + n + " is between which two whole numbers?", a: ans,
                ch: choices(r, ans, [n % 2 === 0 && n / 2 !== k ? P(n / 2 - 1, n / 2) : P(Math.floor(n / 2), Math.floor(n / 2) + 1) /* halved instead of square root */, P(k - 1, k), P(k + 1, k + 2)], [P(k + 2, k + 3)]),
                st: ["List perfect squares near " + n + ": " + k * k + " and " + (k + 1) * (k + 1) + ".", "√" + n + " is between the square roots of those two."] };
        } },
    { id: "8.2.g02", std: "8.2", lvl: 2, name: "Estimate √n to the nearest tenth",
        make(r) {
            const n = nonSquare(r, 2, 150); if (!n) return null;
            let t = isqrt(100 * n); if ((2 * t + 1) ** 2 <= 400 * n) t++;   // nearest tenth, exactly: (t + ½)² ≤ 100n means round up
            if (t % 10 === 0) return null;
            const k = isqrt(n), T = (x) => decimal(F(x, 10)), ans = T(t);
            const rem = k * 10 + (n - k * k);   // "√40 ≈ 6.4 because 40 − 36 = 4"
            return { q: "Estimate √" + n + " to the nearest tenth.", a: ans,
                ch: choices(r, ans, [n - k * k < 10 ? T(rem) : null /* the leftover after the perfect square as tenths */, T(t + 1), T(t - 1)], [T(t + 2), T(t - 2)]),
                st: ["√" + n + " is between " + k + " and " + (k + 1) + ".", "Square some tenths in between (like " + T(t - 1) + "² and " + T(t + 1) + "²) and see which comes closest to " + n + "."] };
        } },
    { id: "8.2.g03", std: "8.2", lvl: 2, name: "Order numbers with a square root",
        make(r) {
            const n = nonSquare(r, 5, 120); if (!n) return null; const s = Math.sqrt(n);
            const dec = Math.round((s + r.pick([-1, 1]) * r.int(2, 8) / 10) * 10) / 10, fn = r.int(1, 5), fd = r.pick([2, 3, 4]);
            const items = [["√" + n, s], [String(dec).replace("-", MIN), dec], [r.next() < 0.5 ? "π" : "2π", 0], [fd * Math.ceil(s) + fn + "/" + fd, 0]];
            items[2][1] = items[2][0] === "π" ? Math.PI : 2 * Math.PI;
            const fv = F(fd * Math.ceil(s) - fn, fd); if (fv.d === 1) return null; items[3] = ["{" + fv.n + "/" + fv.d + "}", fv.n / fv.d];
            const vals = items.map((x) => x[1]).sort((a, b) => a - b); if (vals.some((v, i) => i && v - vals[i - 1] < 0.05) || dec <= 0) return null;
            const asc = items.slice().sort((a, b) => a[1] - b[1]).map((x) => x[0]), L = (l) => l.join(", "), ans = L(asc);
            const half = items.slice().sort((a, b) => (a[0] === "√" + n ? n / 2 : a[1]) - (b[0] === "√" + n ? n / 2 : b[1])).map((x) => x[0]);   // read √n as n ÷ 2
            const swap = asc.slice(); [swap[1], swap[2]] = [swap[2], swap[1]];
            return { q: "Order from least to greatest: " + r.shuffle(items.map((x) => x[0])).join(", "), a: ans,
                ch: choices(r, ans, [L(half) /* read √ as half */, L(asc.slice().reverse()) /* greatest to least */, L(swap) /* two middle ones swapped */], [L([asc[1], asc[0], asc[2], asc[3]]), L([asc[0], asc[1], asc[3], asc[2]])]),
                st: ["Write each as a decimal: √" + n + " is between " + isqrt(n) + " and " + (isqrt(n) + 1) + ", π ≈ 3.14.", "Compare the decimals, then list them from least to greatest."] };
        } },
    { id: "8.2.g04", std: "8.2", lvl: 1, name: "Closest whole number to √n",
        make(r) {
            const n = nonSquare(r, 3, 150); if (!n) return null; const k = isqrt(n), near = n <= k * k + k ? k : k + 1, far = near === k ? k + 1 : k, ans = String(near);
            return { q: "Which whole number is closest to √" + n + "?", a: ans,
                ch: choices(r, ans, [String(far) /* the other neighbour */, n % 2 === 0 ? String(n / 2) : String((n - 1) / 2) /* halved */, String(near + (near === k ? -1 : 1))], [String(near + 2), String(far + 2)]),
                st: ["Find the perfect squares on each side of " + n + ": " + k * k + " and " + (k + 1) * (k + 1) + ".", "Which one is " + n + " closer to?"] };
        } },
    { id: "8.2.g05", std: "8.2", lvl: 2, name: "Which number is between two square roots?",
        make(r) {
            const k = r.int(3, 11), a = k * k - r.int(1, 2 * k - 2), b = k * k + r.int(1, 2 * k); if (isSquare(a) || isSquare(b)) return null;
            const ans = String(k), lo = isqrt(a), hi = isqrt(b) + 1;
            const avg = (a + b) / 2;
            if (!Number.isInteger(avg)) return null;
            return { q: "Which number is between √" + a + " and √" + b + "?", a: ans,
                ch: choices(r, ans, [String(avg) /* between the numbers under the roots, not the roots */, String(lo - 1), String(hi + 1)], [String(lo - 2), String(hi + 2)]),
                st: ["Estimate each root: √" + a + " is between " + lo + " and " + (lo + 1) + "; √" + b + " is between " + (hi - 1) + " and " + hi + ".", "Which choice, squared, lands between " + a + " and " + b + "?"] };
        } },
    { id: "8.2.g06", std: "8.2", lvl: 3, name: "Square garden: side length from area",
        make(r) {
            const n = nonSquare(r, 20, 200); if (!n) return null; const k = isqrt(n), near = n <= k * k + k ? k : k + 1;
            const A = (lo, c) => "Between " + lo + " and " + (lo + 1) + " ft, closer to " + c, ans = A(k, near);
            const q4 = Math.floor(n / 4);
            return { q: "A square garden has an area of " + n + " square feet. Between which two whole numbers of feet is its side length, and which is it closer to?", a: ans,
                ch: choices(r, ans, [A(k, near === k ? k + 1 : k) /* right whole numbers, wrong closer one */, A(q4, q4) /* area ÷ 4, like a perimeter */, A(k + 1, k + 1)], [A(k - 1, k)]),
                st: ["The side length is √" + n + ". Find the perfect squares on each side of " + n + ".", "Halfway between " + k * k + " and " + (k + 1) * (k + 1) + " is " + (k * k + k) + ".5. Is " + n + " below or above that?"] };
        } },

    /* ===== 8.3 integer exponents ===== */
    { id: "8.3.g01", std: "8.3", lvl: 1, name: "Multiply powers with the same base",
        make(r) {
            const b = r.int(2, 9), m = r.int(2, 6), n = r.int(2, 6), A = { s: pw(b, m + n), v: pv(b, m + n) };
            return { q: "Simplify: " + pw(b, m) + " × " + pw(b, n), a: A.s,
                ch: choices(r, A.s, byValue(A, [{ s: pw(b, m * n), v: pv(b, m * n) } /* multiplied the exponents */, b * b <= 99 ? { s: pw(b * b, m + n), v: pv(b * b, m + n) } : null /* multiplied the bases too */, m !== n ? { s: pw(b, Math.abs(m - n)), v: pv(b, Math.abs(m - n)) } : null /* subtracted */, { s: pw(b, m + n + 1), v: pv(b, m + n + 1) }, { s: pw(b, m + n - 1), v: pv(b, m + n - 1) }])),
                st: ["Same base, multiplying: keep the base " + b + ".", "Add the exponents: " + m + " + " + n + "."] };
        } },
    { id: "8.3.g02", std: "8.3", lvl: 1, name: "Divide powers with the same base",
        make(r) {
            const b = r.int(2, 9), n = r.int(2, 6), m = n + r.int(1, 6), A = { s: pw(b, m - n), v: pv(b, m - n) };
            return { q: "Simplify: " + pw(b, m) + " ÷ " + pw(b, n), a: A.s,
                ch: choices(r, A.s, byValue(A, [{ s: pw(b, m + n), v: pv(b, m + n) } /* added the exponents */, m % n === 0 ? { s: pw(b, m / n), v: pv(b, m / n) } : null /* divided the exponents */, { s: pw(1, m - n), v: F(1) } /* divided the bases too */, { s: pw(b, m - n + 1), v: pv(b, m - n + 1) }, { s: pw(b, n - m), v: pv(b, n - m) }])),
                st: ["Same base, dividing: keep the base " + b + ".", "Subtract the exponents: " + m + " − " + n + "."] };
        } },
    { id: "8.3.g03", std: "8.3", lvl: 1, name: "Power of a power",
        make(r) {
            const b = r.int(2, 9), m = r.int(2, 5), n = r.int(2, 4), A = { s: pw(b, m * n), v: pv(b, m * n) };
            return { q: "Simplify: (" + pw(b, m) + ")" + sup(n), a: A.s,
                ch: choices(r, A.s, byValue(A, [{ s: pw(b, m + n), v: pv(b, m + n) } /* added the exponents */, b * n <= 99 ? { s: pw(b * n, m), v: pv(b * n, m) } : null /* multiplied the base by the outside exponent */, { s: pw(b, m * n + 1), v: pv(b, m * n + 1) }, { s: pw(b, m * n - 1), v: pv(b, m * n - 1) }])),
                st: ["(" + pw(b, m) + ")" + sup(n) + " means " + pw(b, m) + " multiplied by itself " + n + " times.", "Multiply the exponents: " + m + " × " + n + "."] };
        } },
    { id: "8.3.g04", std: "8.3", lvl: 2, name: "Negative and zero exponents",
        make(r) {
            if (r.next() < 0.7) {
                const b = r.int(2, 5), n = r.int(1, b === 2 ? 5 : 3), big = b ** n, ans = frac(F(1, big));
                return { q: "Evaluate: " + pw(b, -n), a: ans,
                    ch: choices(r, ans, [MIN + big /* a negative exponent makes it negative */, frac(F(-b * n)) /* multiplied base × exponent */, MIN + frac(F(1, big)) /* flipped and made negative */], [String(big), frac(F(1, b * n))]),
                    st: ["A negative exponent means one over the positive power: " + pw(b, -n) + " = {1/" + pw(b, n) + "}.", "Work out " + pw(b, n) + " and put it on the bottom."] };
            }
            const k = r.int(2, 9), b = r.int(2, 12), ans = String(k);
            return { q: "Evaluate: " + k + " × " + pw(b, 0), a: ans,
                ch: choices(r, ans, ["0" /* anything to the 0 is 0 */, String(k * b) /* the 0 exponent ignored */, "1" /* the whole thing is 1 */], [String(k + 1)]),
                st: ["Any nonzero number to the 0 power is 1.", "So multiply " + k + " × 1."] };
        } },
    { id: "8.3.g05", std: "8.3", lvl: 2, name: "Exponent rules with a variable",
        make(r) {
            const v = r.pick(["x", "y", "m", "n", "a"]);
            if (r.next() < 0.5) {   // (c·v^a)^n
                const c = r.int(2, 5), a = r.int(2, 5), n = r.int(2, 3), E = (k, e) => k + v + sup(e), ans = E(c ** n, a * n);
                return { q: "Simplify: (" + E(c, a) + ")" + sup(n), a: ans,
                    ch: choices(r, ans, [E(c, a * n) /* didn't raise the number */, E(c * n, a * n) /* multiplied the number by the exponent */, E(c ** n, a + n) /* added the exponents */], [E(c ** n, a * n + 1)]),
                    st: ["Raise each factor to the " + n + ": (" + c + ")" + sup(n) + " and (" + v + sup(a) + ")" + sup(n) + ".", "For the variable, multiply the exponents."] };
            }
            const a = r.int(2, 6), b = r.int(1, 5), c = a + b + r.int(2, 5), k = c - a - b, ans = "{1/" + v + sup(k) + "}";   // k ≥ 2: never 1/x¹ (Dec 4 blind check)
            return { q: "Simplify: " + v + sup(a) + " × " + v + sup(b) + " ÷ " + v + sup(c) + ". Use only positive exponents.", a: ans,
                ch: choices(r, ans, [v + sup(k) /* sign of the exponent lost */, MIN + v + sup(k) /* a negative exponent made it negative */, "{1/" + v + sup(a * b - c > 0 ? a * b - c : c + 1) + "}" /* multiplied a × b */], ["{1/" + v + sup(k + 1) + "}"]),
                st: ["Multiply first: add the exponents " + a + " + " + b + ". Then divide: subtract " + c + ".", "A negative exponent means one over the positive power."] };
        } },
    { id: "8.3.g06", std: "8.3", lvl: 3, name: "Find and fix the exponent mistake",
        make(r) {
            const who = r.pick(NAMES), kind = r.int(0, 2), b = r.int(2, 5);
            let q, A, claim, others;
            if (kind === 0) { const m = r.int(2, 5), n = r.int(2, 5); q = pw(b, m) + " × " + pw(b, n); claim = { s: pw(b * b, m + n), v: pv(b * b, m + n) }; A = { s: pw(b, m + n), v: pv(b, m + n), why: "keep the base and add the exponents" }; others = [{ s: pw(b, m * n), v: pv(b, m * n), why: "multiply the exponents" }, { s: pw(b * b, m * n), v: pv(b * b, m * n), why: "multiply the bases and the exponents" }]; }
            else if (kind === 1) { const m = r.int(2, 4), n = r.int(2, 4); if (m + n === m * n) return null; q = "(" + pw(b, m) + ")" + sup(n); claim = { s: pw(b, m + n), v: pv(b, m + n) }; A = { s: pw(b, m * n), v: pv(b, m * n), why: "a power of a power multiplies the exponents" }; others = [{ s: pw(b * n, m), v: pv(b * n, m), why: "multiply the base by " + n }, { s: pw(b, m ** n), v: pv(b, m ** n), why: "raise the exponent to the " + n }]; if (m ** n > 99) return null; }
            else { const n = r.int(2, 3); q = pw(b, -n); claim = { s: MIN + b ** n, v: F(-(b ** n)) }; A = { s: frac(F(1, b ** n)), v: F(1, b ** n), why: "a negative exponent means one over the power" }; others = [{ s: MIN + frac(F(1, b ** n)), v: F(-1, b ** n), why: "flip it and make it negative" }, { s: frac(F(-b * n)), v: F(-b * n), why: "multiply " + b + " × (" + MIN + n + ")" }]; }
            if (eq(claim.v, A.v)) return null;
            const C = (x) => x.s + ": " + x.why, ans = C(A);
            const wr = byValue(A, [{ s: claim.s + ": the work is already correct", v: claim.v }, ...others.map((o) => ({ s: C(o), v: o.v }))]);
            if (!wr[0] || !wr[0].includes("already")) return null;
            return { q: who + " says " + q + " = " + claim.s + ". What is the correct value, and what rule fixes it?", a: ans,
                ch: choices(r, ans, wr),
                st: ["Write out what the expression means, or use the exponent rule that matches it.", "Same base multiplying: add exponents. Power of a power: multiply. Negative exponent: one over the power."] };
        } },
    { id: "8.3.g07", std: "8.3", lvl: 3, name: "Which expression is equal to this power?",
        make(r) {
            const b = r.pick([2, 3]), e = r.int(4, 8), T = { v: pv(b, e) };
            const eqs = [];
            for (let m = 2; m < e; m++) if (e % m === 0) eqs.push(["(" + pw(b, m) + ")" + sup(e / m), pv(b, e)]);
            const s = r.int(1, 4); eqs.push([pw(b, e + s) + " ÷ " + pw(b, s), pv(b, e)], [pw(b, e + s) + " × " + pw(b, -s), pv(b, e)]);
            if (e % 2 === 0 && b * b <= 9) eqs.push([pw(b * b, e / 2), pv(b, e)]);
            const [ansS] = r.pick(eqs);
            const m = r.int(2, e - 2), n = e - m;
            const wrong = [[pw(b, m) + " × " + pw(b, n * 2), pv(b, m + 2 * n)], ["(" + pw(b, m) + ")" + sup(n), pv(b, m * n)] /* added inside, multiplies */, [pw(b, e * 2) + " ÷ " + pw(b, 2), pv(b, e * 2 - 2)] /* divided the exponents */, [pw(b, e + s) + " × " + pw(b, s), pv(b, e + 2 * s)], [pw(b * 2, e / 2 | 0 || 1), pv(b * 2, e / 2 | 0 || 1)]];
            return { q: "Which expression is equal to " + pw(b, e) + "?", a: ansS, ch: choices(r, ansS, byValue({ v: T.v }, wrong.map(([s2, v]) => ({ s: s2, v })))),
                st: ["Simplify each choice to one power of " + b + ".", "Multiplying: add exponents. Dividing: subtract. Power of a power: multiply."] };
        } },

    /* ===== 8.4 square roots and cube roots ===== */
    { id: "8.4.g01", std: "8.4", part: "a", lvl: 1, name: "Square root of a perfect square", maxNum: 225,   // the standard: perfect squares up to 225
        make(r) {
            const k = r.int(2, 15), n = k * k;
            if (r.next() < 0.5) { const ans = String(k);
                return { q: "Evaluate: √" + n, a: ans, ch: choices(r, ans, [n % 2 === 0 ? String(n / 2) : decimal(F(n, 2)) /* halved */, String(k + 1), String(k - 1)], [String(k + 2)]),
                    st: ["What number times itself makes " + n + "?", "Try " + (k - 1) + " × " + (k - 1) + " and " + (k + 1) + " × " + (k + 1) + " to get close."] }; }
            const j = r.int(1, 12), m = j * j; if (j === k) return null;
            const ans = String(k + j);
            return { q: "Evaluate: √" + n + " + √" + m, a: ans,
                ch: choices(r, ans, [isSquare(n + m) ? null : String(n + m) /* added under the roots and stopped */, (n + m) % 2 === 0 ? String((n + m) / 2) : null /* halved */, String(k + j + 1), String(Math.abs(k - j)) /* subtracted */], [String(k + j - 1), String(k + j + 2)]),
                st: ["Find each square root on its own: what times itself makes " + n + "? What times itself makes " + m + "?", "Then add the two roots."] };
        } },
    { id: "8.4.g02", std: "8.4", part: "a", lvl: 1, name: "Cube root of a perfect cube", maxNum: 1000,   // the standard: perfect cubes up to 1000
        make(r) {
            const k = r.int(2, 10), n = k ** 3, kind = r.int(0, 2);
            if (kind === 2) { const j = r.int(1, 10), m = j ** 3; if (j === k) return null; const ans = String(k + j);
                return { q: "Evaluate: ∛" + n + " + ∛" + m, a: ans,
                    ch: choices(r, ans, [(n + m) % 3 === 0 ? String((n + m) / 3) : null /* divided by 3 */, String(Math.abs(k - j)) /* subtracted */, String(k + j + 1), String(k + j - 1)], [String(k + j + 2)]),
                    st: ["Find each cube root on its own: what number used three times makes " + n + "? Makes " + m + "?", "Then add the two cube roots."] }; }
            if (kind === 1) { const ans = MIN + k;
                return { q: "Evaluate: ∛(" + MIN + n + ")", a: ans,
                    ch: choices(r, ans, [String(k) /* dropped the sign */, n % 3 === 0 ? MIN + n / 3 : MIN + (k + 1) /* divided by 3 */, MIN + (k - 1)], [MIN + (k + 2)]),
                    st: ["A negative times a negative times a negative is negative, so the cube root of a negative number is negative.", "What number used three times makes " + n + "?"] }; }
            const ans = String(k);
            return { q: "Evaluate: ∛" + n, a: ans, ch: choices(r, ans, [n % 3 === 0 ? String(n / 3) : null /* divided by 3 */, isSquare(n) ? String(Math.sqrt(n)) : null /* took the square root */, String(k + 1), String(k - 1)], [String(k + 2)]),
                st: ["What number used as a factor three times makes " + n + "?", "Try a few: 3 × 3 × 3 is 27, 4 × 4 × 4 is 64 …"] };
        } },
    { id: "8.4.g03", std: "8.4", part: "a", lvl: 2, name: "Solve x² = n",
        make(r) {
            const v = r.pick(["x", "p", "k", "m"]), sq = r.next() < 0.7;
            const k = r.int(2, 15), n = sq ? k * k : nonSquare(r, 2, 99); if (!n) return null;
            const val = sq ? String(k) : "√" + n, O = (s) => v + " = " + s + " or " + v + " = " + MIN + s, ans = O(val);
            const half = n % 2 === 0 ? String(n / 2) : null;
            return { q: "Solve: " + v + "² = " + n, a: ans,
                ch: choices(r, ans, [v + " = " + val + " only" /* forgot the negative root */, half ? O(half) : O(String(n)) /* halved, or forgot to take the root */, sq ? O(String(k + 1)) : O(String(isqrt(n)))], [O(String(n * 2))]),
                st: ["Undo squaring by taking the square root of both sides.", "A positive number has two square roots: one positive and one negative."] };
        } },
    { id: "8.4.g04", std: "8.4", part: "a", lvl: 2, name: "Solve x³ = n",
        make(r) {
            const v = r.pick(["x", "p", "k", "m"]), k = r.signed(2, 10), n = k ** 3, ans = v + " = " + frac(I(k));
            return { q: "Solve: " + v + "³ = " + frac(I(n)), a: ans,
                ch: choices(r, ans, [v + " = " + Math.abs(k) + " or " + v + " = " + MIN + Math.abs(k) /* two roots, like a square */, v + " = " + frac(I(-k)) /* wrong sign */, n % 3 === 0 ? v + " = " + frac(I(n / 3)) : v + " = " + frac(I(k * 3)) /* divided by 3 */]),
                st: ["Undo cubing by taking the cube root of both sides.", "A cube root has only one answer, and it keeps the sign: a negative × negative × negative is negative."] };
        } },
    { id: "8.4.g05", std: "8.4", part: "a", lvl: 2, name: "Side length from area or volume",
        make(r) {
            if (r.next() < 0.5) {
                const k = r.int(3, 15), n = k * k, u = r.pick(["in", "ft", "cm", "m"]), U = (x) => x + " " + u, ans = U(k);
                return { q: "A square tile has an area of " + n + " square " + { in: "inches", ft: "feet", cm: "centimeters", m: "meters" }[u] + ". How long is each side?", a: ans,
                    ch: choices(r, ans, [n % 4 === 0 ? U(n / 4) : null /* area ÷ 4, like perimeter */, n % 2 === 0 ? U(n / 2) : null /* halved */, U(k + 1), U(k - 1)], [U(k + 2)]),
                    st: ["The area of a square is side × side.", "Find the number that times itself makes " + n + "."] };
            }
            const k = r.int(2, 10), n = k ** 3, u = r.pick(["in", "ft", "cm"]), U = (x) => x + " " + u, ans = U(k);
            return { q: "A cube-shaped box has a volume of " + n + " cubic " + { in: "inches", ft: "feet", cm: "centimeters" }[u] + ". How long is each edge?", a: ans,
                ch: choices(r, ans, [n % 3 === 0 ? U(n / 3) : null /* volume ÷ 3 */, n % 6 === 0 ? U(n / 6) : null /* ÷ 6 faces */, isSquare(n) ? U(Math.sqrt(n)) : null /* square root */, U(k + 1), U(k - 1)], [U(k + 2)]),
                st: ["The volume of a cube is edge × edge × edge.", "Find the number that used three times makes " + n + "."] };
        } },
    { id: "8.4.g06", std: "8.4", part: "b", lvl: 3, name: "Which statement about √n is true?",
        make(r) {
            const per = r.next() < 0.35, k0 = r.int(3, 14), n = per ? k0 * k0 : nonSquare(r, 5, 200); if (!n) return null;
            const k = isqrt(n);
            let ans, wrong;
            if (per) { ans = "Rational: √" + n + " = " + k; wrong = ["Irrational: every square root is irrational", "Irrational: it is between " + (k - 1) + " and " + (k + 1), "Rational: √" + n + " = " + (n % 2 === 0 ? n / 2 : k + 1)]; }
            else { ans = "Irrational, and between " + k + " and " + (k + 1); wrong = ["Rational, and between " + k + " and " + (k + 1) /* "a whole number inside, so rational" */, "Irrational, and between " + (k + 1) + " and " + (k + 2), "Rational: " + n + " is a whole number"]; }
            return { q: "Which statement about √" + n + " is true?", a: ans, ch: choices(r, ans, wrong),
                st: ["Is " + n + " a perfect square? Check " + k + "² = " + k * k + " and " + (k + 1) + "² = " + (k + 1) * (k + 1) + ".", "The square root of a whole number that isn't a perfect square is irrational."] };
        } },

    /* ===== 8.5 estimating and comparing in scientific notation ===== */
    { id: "8.5.g01", std: "8.5", lvl: 1, name: "Which number is greatest?",
        make(r) {
            const e = r.int(-6, 9), big = [coefOf(r, 1), e + 1], trap = [F(r.int(70, 99), 10), e] /* biggest first number, smaller power */;
            const others = [[coefOf(r, 1), e - 1], [coefOf(r, 1), e - 2]];
            if (cmp(trap[0], big[0]) <= 0 || [e + 1, e, e - 1, e - 2].includes(0)) return null;
            const all = [big, trap, ...others].map(([c, x]) => ({ s: sci(c, x), v: sv(c, x) }));
            if (new Set(all.map((a) => a.s)).size < 4) return null;
            const ans = all[0].s;
            return { q: "Which number is the greatest?", a: ans, ch: choices(r, ans, all.slice(1).map((a) => a.s)),
                st: ["Compare the powers of 10 first: the bigger exponent means the bigger number.", "Only when the powers match do you compare the first numbers."] };
        } },
    { id: "8.5.g02", std: "8.5", lvl: 1, name: "Write a number in scientific notation", maxNum: 1e10,   // the standard is about very large numbers, written in full
        make(r) {
            const c = coefOf(r, r.int(1, 2)), small = r.next() < 0.5, e = small ? -r.int(3, 7) : r.int(4, 9), ans = sci(c, e), x = std(sv(c, e));
            if (!x) return null;
            return { q: "Write " + x + " in scientific notation.", a: ans,
                ch: choices(r, ans, [sci(c, -e) /* sign of the exponent */, sci(c, e + 1) /* counted one place too many */, sci(c, e - 1)], [sci(c, e + 2)]),
                st: ["Move the decimal point so there is one nonzero digit in front of it.", small ? "A number less than 1 gets a negative power of 10: count the places you moved." : "Count the places you moved the decimal point: that is the power of 10."] };
        } },
    { id: "8.5.g03", std: "8.5", lvl: 2, name: "How many times larger?",
        make(r) {
            const b = r.int(1, 4), k = r.int(2, Math.floor(9 / b)), a = b * k, n = r.int(-8, 6), m = n + r.int(2, 6); if (!m || !n) return null;
            const ans = k + " × 10" + sup(m - n), S = (c, e) => c + " × 10" + sup(e);
            return { q: "How many times larger is " + S(a, m) + " than " + S(b, n) + "?", a: ans,
                ch: choices(r, ans, ["1 × 10" + sup(m - n) /* ignored the first numbers */, S(a - b, m - n) /* subtracted the first numbers */, S(k, m + n) /* added the exponents */, S(k, m - n - 1)], [S(k, m - n + 1)]),
                st: ["Divide: " + a + " ÷ " + b + " for the first numbers.", "Then 10" + sup(m) + " ÷ 10" + sup(n) + ": subtract the exponents."] };
        } },
    { id: "8.5.g04", std: "8.5", lvl: 2, name: "Estimate as a single digit times a power of 10", maxNum: 1e10,   // the standard is about very large numbers, written in full
        make(r) {
            const lead = r.int(1, 8), next = r.pick([0, 1, 2, 3, 4, 6, 7, 8, 9]), rest = r.int(0, 99), small = r.next() < 0.4;
            const e = small ? -r.int(3, 7) : r.int(5, 9), c = F(lead * 1000 + next * 100 + rest, 1000), x = std(sv(c, e)); if (!x) return null;
            const up = next >= 5, d = lead + (up ? 1 : 0), ans = d + " × 10" + sup(e), S = (k, p) => k + " × 10" + sup(p);
            return { q: "Estimate " + x + " as a single digit times a power of 10.", a: ans,
                ch: choices(r, ans, [S(up ? lead : lead + 1, e) /* rounded the wrong way */, S(d, e + 1) /* counted one place too many */, S(d, -e) /* sign of the exponent */], [S(d, e - 1)]),
                st: ["Round to the first digit: " + x + " is about " + std(sv(I(d), e)) + ".", "Count how many places the decimal point moves to get one digit in front of it."] };
        } },
    { id: "8.5.g05", std: "8.5", lvl: 3, name: "Fix the comparison",
        make(r) {
            const who = r.pick(NAMES), big = r.int(6, 9), sm = r.int(1, big - 2), e1 = r.int(-9, 6), gapE = r.int(2, 4), e2 = e1 + gapE; if (!e1 || !e2) return null;
            const A = big + " × 10" + sup(e1), B = sm + " × 10" + sup(e2), f = 10 ** gapE;
            const ans = "Wrong: " + B + " is greater; 10" + sup(e2) + " is " + commas(f) + " times 10" + sup(e1);
            return { q: who + " says " + A + " is greater than " + B + " because " + big + " > " + sm + ". Is that right?", a: ans,
                ch: choices(r, ans, ["Right: " + big + " is greater than " + sm /* compared only the first numbers */, "Wrong: " + B + " is greater; 10" + sup(e2) + " is " + gapE + " times 10" + sup(e1) /* the exponent gap, not the power */, "Wrong: they are equal"]),
                st: ["Compare the powers of 10 first.", "10" + sup(e2) + " ÷ 10" + sup(e1) + " = 10" + sup(gapE) + ". That beats the difference between " + big + " and " + sm + "."] };
        } },
    { id: "8.5.g06", std: "8.5", lvl: 3, name: "Order numbers in scientific notation",
        make(r) {
            const es = r.shuffle([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]).slice(0, 3); es.push(es[0]);
            const items = es.map((e) => [coefOf(r, 1), e]); const vals = items.map(([c, e]) => sv(c, e));
            if (eq(items[0][0], items[3][0])) return null;
            const S = items.map(([c, e]) => sci(c, e)); if (new Set(S).size < 4) return null;
            const idx = [0, 1, 2, 3], by = (f) => idx.slice().sort(f).map((i) => S[i]), L = (l) => l.join(", ");
            const asc = by((i, j) => cmp(vals[i], vals[j]));
            const byCoef = by((i, j) => cmp(items[i][0], items[j][0]) || items[i][1] - items[j][1]);   // looked only at the first numbers
            const byAbsE = by((i, j) => Math.abs(items[i][1]) - Math.abs(items[j][1]) || cmp(items[i][0], items[j][0]));   // ignored the minus on the exponent
            const ans = L(asc);
            return { q: "Order from least to greatest: " + r.shuffle(S).join(", "), a: ans,
                ch: choices(r, ans, [L(byCoef), L(byAbsE), L(asc.slice().reverse())], [L([asc[1], asc[0], asc[2], asc[3]]), L([asc[0], asc[2], asc[1], asc[3]])]),
                st: ["Sort by the power of 10 first: 10⁻⁵ is less than 10⁻² because it is a smaller fraction.", "When two have the same power, compare the first numbers."] };
        } },

    /* ===== 8.6 operations in scientific notation ===== */
    { id: "8.6.g01", std: "8.6", lvl: 1, name: "Multiply in scientific notation",
        make(r) {
            const a = r.int(1, 4), b = r.int(1, Math.floor(9 / a)), m = r.int(2, 7), n = r.int(1, 7), S = (c, e) => c + " × 10" + sup(e), ans = S(a * b, m + n);
            return { q: "Find: (" + S(a, m) + ")(" + S(b, n) + ")", a: ans,
                ch: choices(r, ans, [S(a * b, m * n) /* multiplied the exponents */, a + b < 10 ? S(a + b, m + n) : null /* added the first numbers */, S(a * b, Math.abs(m - n)) /* subtracted */, S(a * b, m + n + 1)], [S(a * b, m + n - 1)]),
                st: ["Multiply the first numbers: " + a + " × " + b + ".", "Multiply the powers of 10: add the exponents."] };
        } },
    { id: "8.6.g02", std: "8.6", lvl: 2, name: "Multiply, then fix the form",
        make(r) {
            const a = coefOf(r, 1), b = coefOf(r, 1), p = mul(a, b); if (cmp(p, I(10)) < 0 || !decimal(p) || decimal(p).length > 5) return null;
            const m = r.int(-6, 7), n = r.int(-6, 7); if (!m || !n) return null;
            const ans = sci(p, m + n), S = (c, e) => decimal(c) + " × 10" + sup(e);
            const shown = norm10(p, 0)[0];
            return { q: "Find: (" + S(a, m) + ")(" + S(b, n) + "). Write the answer in scientific notation.", a: ans,
                ch: choices(r, ans, [S(shown, m + n) /* moved the decimal but kept the exponent */, S(shown, m + n - 1) /* changed the exponent the wrong way */, sci(add(a, b), m + n) /* added the first numbers */], [S(shown, m * n === m + n ? m + n + 2 : m * n)]),
                st: ["Multiply: " + decimal(a) + " × " + decimal(b) + ". Add the exponents: " + frac(I(m)) + " + " + (n < 0 ? "(" + frac(I(n)) + ")" : n) + ".", "If the first number is 10 or more, move its decimal one place left and add 1 to the exponent."] };
        } },
    { id: "8.6.g03", std: "8.6", lvl: 2, name: "Divide in scientific notation",
        make(r) {
            const dp = divPair(r); if (!dp) return null; const [top, bot, qv] = dp;
            const m = r.int(-5, 9), n = r.int(-5, 9); if (!m || !n) return null;
            const ans = sci(qv, m - n), S = (c, e) => decimal(c) + " × 10" + sup(e);
            const nq = norm10(qv, 0)[0];
            return { q: "Find: (" + S(top, m) + ") ÷ (" + S(bot, n) + "). Write the answer in scientific notation.", a: ans,
                ch: choices(r, ans, [sci(qv, m + n) /* added the exponents */, cmp(qv, I(1)) < 0 ? S(nq, m - n) /* forgot to fix the exponent */ : S(nq, n - m) /* subtracted the wrong way */, sci(div(bot, top), m - n) /* divided the first numbers the wrong way */], [S(nq, m - n + 1)]),
                st: ["Divide the first numbers, then subtract the exponents: " + frac(I(m)) + " − " + (n < 0 ? "(" + frac(I(n)) + ")" : n) + ".", "If the first number is less than 1, move its decimal one place right and subtract 1 from the exponent."] };
        } },
    { id: "8.6.g04", std: "8.6", lvl: 2, name: "Add or subtract with different powers",
        make(r) {
            const plus = r.next() < 0.5, a = coefOf(r, 1), b = coefOf(r, 1), m = r.int(-6, 8), n = m - 1; if (m === 0 || m === 1) return null;
            const v = plus ? add(sv(a, m), sv(b, n)) : sub(sv(a, m), sv(b, n)); if (v.n <= 0) return null;
            const ans = sci(v, 0), op = plus ? " + " : " − ", S = (c, e) => decimal(c) + " × 10" + sup(e);
            const naive = plus ? add(a, b) : sub(a, b); if (naive.n <= 0 || cmp(naive, I(10)) >= 0) return null;
            const nv = norm10(v, 0); if (!nv || !decimal(nv[0])) return null;
            return { q: "Find: (" + S(a, m) + ")" + op + "(" + S(b, n) + "). Write the answer in scientific notation.", a: ans,
                ch: choices(r, ans, [S(naive, m) /* combined the first numbers without matching powers */, S(naive, m + n) /* and added the exponents */, S(nv[0], nv[1] - 1) /* right digits, wrong power */], [S(nv[0], nv[1] + 1)]),
                st: ["Make the powers match: " + S(b, n) + " = " + decimal(div(b, I(10))) + " × 10" + sup(m) + ".", (plus ? "Add" : "Subtract") + " the first numbers and keep 10" + sup(m) + ". Check the form."] };
        } },
    { id: "8.6.g05", std: "8.6", part: "b", lvl: 1, name: "Read a calculator's E notation",
        make(r) {
            const c = coefOf(r, r.int(1, 2)), small = r.next() < 0.5, e = small ? -r.int(2, 6) : r.int(4, 8), x = std(sv(c, e)); if (!x) return null;
            const ans = x;
            return { q: "A calculator shows " + decimal(c) + "E" + (e < 0 ? MIN : "") + Math.abs(e) + ". What number is that in standard form?", a: ans,
                ch: choices(r, ans, [std(sv(c, e + 1)) /* one place too far */, std(sv(c, e - 1)), std(sv(c, -e)) /* sign of the power */], [std(sv(c, e + 2))]),
                st: ["E" + (e < 0 ? MIN : "") + Math.abs(e) + " means × 10" + sup(e) + ".", e < 0 ? "Move the decimal point " + -e + " places left (the number gets smaller)." : "Move the decimal point " + e + " places right (the number gets bigger)."] };
        } },
    { id: "8.6.g06", std: "8.6", part: "a", lvl: 3, name: "Scientific notation in a story",
        make(r) {
            const kind = r.int(0, 1);
            const dp = divPair(r); if (!dp) return null; const [top, bot, qv] = dp;
            const m = kind ? r.int(8, 9) : r.int(11, 13), n = kind ? r.int(5, 6) : r.int(8, 10), S = (c, e) => decimal(c) + " × 10" + sup(e), ans = sci(qv, m - n);
            const q = kind ? "A state's schools served " + S(top, m) + " lunches last year to " + S(bot, n) + " students. On average, how many lunches is that per student? Write it in scientific notation."
                : "A hard drive holds " + S(top, m) + " bytes. One movie file is " + S(bot, n) + " bytes. How many movie files fit on the drive? Write it in scientific notation.";
            const nq = norm10(qv, 0)[0];
            // Dec 4 blind check: whole movie files only (61.25 files makes no sense); an average number of lunches can be a decimal
            if (!kind) { const ds = decimal(qv) || ""; const places = ds.includes(".") ? ds.split(".")[1].length : 0; if (m - n < places) return null; }
            return { q, a: ans,
                ch: choices(r, ans, [cmp(qv, I(1)) < 0 ? S(nq, m - n) /* forgot to fix the exponent */ : S(nq, m - n - 1), sci(div(bot, top), m - n) /* divided the wrong way */, sci(mul(top, bot), m + n) /* multiplied */], [S(nq, m - n + 1)]),
                st: ["How many times does one fit into the other? That is a division: " + S(top, m) + " ÷ " + S(bot, n) + ".", "Divide the first numbers, subtract the exponents, then put it in proper form."] };
        } },

    /* ===== 8.7 proportional or not ===== */
    { id: "8.7.g01", std: "8.7", lvl: 1, name: "Proportional from a table",
        make(r) {
            const k = r.int(2, 9), c = r.next() < 0.5 ? 0 : r.int(1, 9), x0 = r.int(1, 4), dx = r.int(1, 3), xs = [x0, x0 + dx, x0 + 2 * dx, x0 + 3 * dx], ys = xs.map((x) => k * x + c);
            const P = "Proportional: y ÷ x is always " + k, N = "Not proportional: y ÷ x is not the same for every pair";
            const ans = c ? N : P;
            return { q: "x: " + xs.join(", ") + " and y: " + ys.join(", ") + ". Is the relationship proportional?", a: ans,
                ch: choices(r, ans, c ? ["Proportional: y goes up by " + k * dx + " each time" /* a constant difference isn't enough */, "Proportional: y ÷ x is always " + k, "Proportional: every y is bigger than its x" /* a size pattern, not a constant ratio */] : [N, (dx > 1 ? "Not proportional: y goes up by " + k * dx + ", not by " + k /* expected y to grow by k each step */ : "Not proportional: every y is bigger than its x" /* a size pattern taken as the test */), "Not proportional: the table doesn't include (0, 0)"]),
                st: ["Divide each y by its x.", "Proportional means that quotient is the same for every pair."] };
        } },
    { id: "8.7.g02", std: "8.7", lvl: 1, name: "Proportional from an equation",
        make(r) {
            const kind = r.pick(["kx", "frac", "plus", "inv"]), k = r.int(2, 9), b = r.int(1, 12), d = r.int(2, 6);
            const eqn = { kx: "y = " + k + "x", frac: "y = {1/" + d + "}x", plus: "y = " + k + "x " + r.pick(["+", "−"]) + " " + b, inv: "y = {" + k * d + "/x}" }[kind];
            const A = "Proportional: it can be written as y = kx", B = "Not proportional: it adds a number, so (0, 0) is not on it", C = "Not proportional: x is on the bottom, so y ÷ x changes", D = "Not proportional: it has a fraction in it";
            const ans = kind === "plus" ? B : kind === "inv" ? C : A;
            return { q: "Is " + eqn + " a proportional relationship?", a: ans, ch: choices(r, ans, [A, B, C, D]),
                st: ["A proportional relationship can be written y = kx: y is always the same number times x.", "Try x = 1 and x = 2. Is y ÷ x the same both times?"] };
        } },
    { id: "8.7.g03", std: "8.7", lvl: 2, name: "Proportional from a story",
        make(r) {
            const kind = r.pick(["rate", "fee"]), rt = r.int(2, 12), fee = r.int(2, 15), thing = r.pick([["A taxi", "mile"], ["A bike rental", "hour"], ["A climbing gym", "visit"], ["A print shop", "poster"]]);
            const q = thing[0] + " charges " + (kind === "fee" ? "§" + fee + " up front plus " : "") + "§" + rt + " per " + thing[1] + ". Is the total cost proportional to the number of " + thing[1] + "s?";
            const P = "Proportional: the cost is always §" + rt + " times the " + thing[1] + "s", N = "Not proportional: 0 " + thing[1] + "s still costs §" + fee;
            const ans = kind === "fee" ? N : P;
            const wrong = kind === "fee" ? ["Proportional: the cost goes up §" + rt + " for each " + thing[1] /* constant rate isn't enough */, "Proportional: the cost is always §" + (rt + fee) + " times the " + thing[1] + "s" /* added the fee into the rate */, "Not proportional: the cost changes when the " + thing[1] + "s change"]
                : ["Not proportional: 0 " + thing[1] + "s still costs §" + rt, "Not proportional: the cost changes when the " + thing[1] + "s change", "Proportional: the cost is always §" + (rt + 1) + " times the " + thing[1] + "s"];
            return { q, a: ans, ch: choices(r, ans, wrong),
                st: ["Find the cost for 1, 2 and 3 " + thing[1] + "s.", "Divide each cost by the number. Proportional means you get the same number every time, and 0 " + thing[1] + "s cost §0."] };
        } },
    { id: "8.7.g04", std: "8.7", lvl: 2, name: "Which table is proportional?",
        make(r) {
            const k = r.int(2, 6), xs = [1, 2, r.int(3, 5)], T = (f) => xs.map((x) => "(" + x + ", " + f(x) + ")").join(", ");
            const c = r.int(1, 5), j = r.int(2, 6);
            const ans = T((x) => k * x);
            return { q: "Which list of (x, y) pairs shows a proportional relationship?", a: ans,
                ch: choices(r, ans, [T((x) => x + c + k - 1) /* adds the same amount */, T((x) => j * x + c) /* constant rate, but a start value */, T((x) => (x === xs[2] ? k * x + 1 : k * x)) /* one pair off */]),
                st: ["For each list, divide y by x for every pair.", "Proportional means the same quotient for every pair."] };
        } },
    { id: "8.7.g05", std: "8.7", lvl: 3, name: "Fix the reasoning about a table",
        make(r) {
            const who = r.pick(NAMES), k = r.int(2, 6), c = r.int(1, 9), x0 = r.int(1, 4), dx = r.int(2, 4), xs = [x0, x0 + dx, x0 + 2 * dx], ys = xs.map((x) => k * x + c);
            const R = (i) => ys[i] + " ÷ " + xs[i];
            const ans = "Not proportional: " + R(0) + " and " + R(1) + " are not equal";
            return { q: "x: " + xs.join(", ") + " and y: " + ys.join(", ") + ". " + who + " says the relationship is proportional because y goes up by " + k * dx + " every time x goes up by " + dx + ". What is the best response?", a: ans,
                ch: choices(r, ans, [who + " is right: the rate of change is the same", "Not proportional: y should go up by " + dx + ", not " + k * dx, "Proportional, and the constant is " + k * dx /* used the change in y */]),
                st: ["A steady rate of change makes a line, but not always a proportional one.", "Check y ÷ x for two pairs: " + R(0) + " and " + R(1) + "."] };
        } },
    { id: "8.7.g06", std: "8.7", lvl: 2, name: "A line through two points: proportional?",
        make(r) {
            const k = r.int(2, 8), b = r.next() < 0.5 ? 0 : r.signed(1, 9), x1 = r.int(2, 6), x2 = x1 + r.int(1, 4), P = (x) => "(" + x + ", " + frac(I(k * x + b)) + ")";
            const A = "Proportional: it goes through (0, 0) and y ÷ x is always " + k, B = "Not proportional: it crosses the y-axis at " + frac(I(b)) + ", not 0";
            const ans = b ? B : A;
            const wrong = b ? ["Proportional: it is a straight line", "Proportional: y ÷ x is always " + k, "Not proportional: the slope is not 1"]
                : ["Not proportional: the slope is not 1", "Not proportional: it crosses the y-axis at " + k, "Proportional: y ÷ x is always " + (k + 1)];
            return { q: "A straight line goes through " + P(x1) + " and " + P(x2) + ". Is the relationship proportional?", a: ans, ch: choices(r, ans, wrong),
                st: ["Find the slope: change in y ÷ change in x.", "Follow the line back to x = 0. Proportional lines go through (0, 0)."] };
        } },
];
