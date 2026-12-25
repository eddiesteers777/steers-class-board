/* ==========================================
   Anchor Board — Depth Finder, the rules (no page). Dec 22 2026 (Eddie asked for prompts with many right answers).
   Seven prompts on the class's standards, each with many right answers. The student types any answer that works; the more
   ideas it uses, the deeper it goes. A wrong answer says what it came to and doesn't sink; three tries, then examples.
   After a right answer they can try once for a deeper one and keep the better.
   Round 2 (Dec 22; Eddie: "there's only really one answer" to most problems, and "the quicker they answer the question, the
   deeper", then picked "A small quick bonus"): every other prompt is a question with one right answer, from the same fresh
   questions as The Climb. A right first try soon after reading adds up to 10% (quickLeft); js/depthDive.js stops that clock
   while they work it out on their slate. A dive can be on one standard (o.std).

   Right or wrong is worked out from what they typed, never from a list, and never from rounded decimals: every number is
   an exact fraction (with roots and π kept as they are), and an equation's solutions are counted, not searched for, so a
   parabola that only touches, a hole or a solution at x = 500 can't fool it. When something can't be worked out exactly
   it says so and costs no try. Depth is points out of 100, 50 feet a point: 15 to 30 for any right answer, and more for
   each idea (a negative in a product, an exponent, x on both sides). Parts that do nothing (+ 0, × 1, × 2/2, + 5 − 5, the
   same number added to both sides) are taken out before ideas are counted. An answer built the same way as one of their
   last 35 answers, with only this prompt's own numbers pasted in, still counts but stops at 75 points (wayOf below).
   Each prompt goes on the student's record as "Depth 8.11" with how deep it went (1 to 3) and whether the first try was
   right; js/climbCore.js climbApply counts it, the same as The Climb.

   In order: reading what they typed, exact numbers, solving, the ideas, judging, the prompts, a dive, the ocean.
========================================== */
import { stream } from "./freshCore.js?v=2";
import { readNum, sameNum, answerKind } from "./climbCore.js?v=2";
export const DEPTH = { len: 7, ft: 50, tries: 3, max: 35000, chars: 40, floor: 35876, quick: 0.1 };   // floor: the bottom of the Challenger Deep; quick: the most a fast first try adds
const EPS = 1e-9, near = (a, b) => Math.abs(a - b) <= EPS * Math.max(Math.abs(a), Math.abs(b), 1e-300);

/* ---------- reading what they typed ---------- */
const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹", PARTS = { "½": "1/2", "⅓": "1/3", "⅔": "2/3", "¼": "1/4", "¾": "3/4", "⅕": "1/5", "⅖": "2/5", "⅗": "3/5", "⅘": "4/5", "⅙": "1/6", "⅚": "5/6", "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8" };
/** One way to write each sign, however it was typed or pasted. */
export const tidy = (s) => String(s == null ? "" : s).replace(/[−–—‐‑]/g, "-").replace(/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, (c) => " " + PARTS[c]).replace(/\*\*/g, "^").replace(/[×·•⋅∙✕*]/g, "×").replace(/[∕⁄]/g, "/").replace(/<=|=</g, "≤").replace(/>=|=>/g, "≥")
    .replace(/\babs\s*\(([^()]*)\)/gi, "|$1|").replace(/\btimes\b/gi, "×").replace(/\bdivided by\b/gi, "÷").replace(/(square root of|square root|sqrt|root)\s*/gi, "√").replace(/pi/gi, "π").replace(/(\d)\s*e\s*([+-]?\d+)/gi, (_, a, n) => a + "×10^(" + n.replace("+", "") + ")").replace(/X/g, "x").replace(/[[{]/g, "(").replace(/[\]}]/g, ")").replace(/[∣ǀ]/g, "|").replace(/[$°]/g, "")
    .replace(/[⁻⁰¹²³⁴-⁹]+/g, (m) => "^" + (m.length > 1 ? "(" : "") + [...m].map((c) => (c === "⁻" ? "-" : SUPS.indexOf(c))).join("") + (m.length > 1 ? ")" : "")).replace(/([^.?!])[.?!]\s*$/, "$1").trim();
const big = (n) => BigInt(n), num = (v, lit, q) => ({ t: "n", v, lit: lit || "", q }), bin = (t, a, b) => ({ t, a, b }), minus = (a) => ({ t: "neg", a });
/* What can go wrong while reading, in words a student can use. None of these costs a try. */
const stop = (say) => { throw { say }; }, UNDEF = { zero: true }, NOROOT = { neg: true };
const TALK = {
    open: "There's a ( with no ) to close it.", shut: "There's a ) with no ( before it.", none: "There's nothing inside the parentheses.", bar: "Absolute value needs a bar on both sides, like |x|.", long: "That's too long to read. Keep it under " + DEPTH.chars + " characters.",
    pow: "A power here has to be a whole number, like 2^3 or 2^(-3).", tower: "Two powers in a row can be read two ways. Use parentheses, like (2^3)^2.", powbig: "Keep powers at 30 or less.", big: "Those numbers get too big for me to check. Try smaller ones.",
    rootx: "I can't check a root with x inside it. Try one without that.", nest: "I can't check a root like that. Use a root of a plain number.", irr: "I can't check a root or π in this one. Use whole numbers, fractions or decimals.", hard: "That one is too tangled for me to check. Try a simpler one.",
};
const named = (k) => (k == null ? "" : k === "-" ? "−" : k);
/** The tokens: { k, sp } where sp says there was a space before it (1 1/2 is a mixed number, 11/2 isn't). */
function tokens(s) {
    const T = []; let r = s;
    while (r) {
        const m = /^(\s*)(\d+\.?\d*|\.\d+|[x+×÷/^()|√π%-])/.exec(r); if (m) { T.push({ k: m[2], sp: !!m[1] && T.length > 0 }); r = r.slice(m[0].length); continue; }
        if (!r.trim()) break; const w = /^\s*([a-z]+|.)/i.exec(r)[1];
        stop(w === "," ? "Leave out the comma. Type one answer." : /^[=<>≤≥]$/.test(w) ? "Type just the expression, with no " + w + " sign." : /^[a-wyz]$/i.test(w) ? "I can't read the letter " + w + ". The only letter to use is x." : (/[\uD800-\uDFFF]/.test(w) ? "I can't read that." : "I can't read “" + w + "”.") + " Use numbers and math signs.");
    }
    return T;
}
/** An expression as a tree, or a thrown { say }. Kinds: n (a number), x, neg, abs, root, (), + × ÷ ^. 3/4 written with a slash is one number, a fraction. */
function read(text) {
    const s = tidy(text); if (/\.\.|…/.test(s)) stop("I can't read a number that goes on with dots. Write it another way."); if (s.replace(/\s/g, "").length > DEPTH.chars) stop(TALK.long); const T = tokens(s); if (!T.length) stop("Type an answer first.");
    let i = 0, bars = 0, last = false; const at = (n = 0) => (T[i + n] ? T[i + n].k : undefined), digit = (k) => k != null && /^[\d.]/.test(k), whole = (k) => k != null && /^\d+$/.test(k);
    const starts = (k) => k != null && (/^[\d.x(√π]/.test(k) || (k === "|" && !bars)), ends = () => stop(i && T[i - 1].k === "|" ? TALK.bar : i && T[i - 1].k === "(" ? TALK.open : i ? "It ends with " + named(T[i - 1].k) + ". What comes next?" : "Type an answer first.");
    const sum = () => { let a = prod(); while (at() === "+" || at() === "-") { const o = T[i++].k, b = prod(); a = bin("+", a, o === "+" ? b : { t: "neg", a: b, sub: true }); } return a; };
    const prod = () => {
        let a = sign(); while (at() === "×" || at() === "÷" || at() === "/") {
            const o = T[i++].k, from = i; last = false; const b = sign();
            // 6 ÷ 2(3), x/2x and 12 ÷ 3/4 are read two ways by different people: ask instead of guessing
            if (o !== "×" && last) stop("“" + named(o) + " " + T.slice(from, i).map((t) => named(t.k)).join("") + "” can be read two ways. Add parentheses."); a = bin(o === "×" ? "×" : "÷", a, b);
        } return a;
    };
    const sign = () => {
        if (at() === "-") { i++; return minus(sign()); } if (at() === "+" && (i === 0 || T[i - 1].k === "(" || T[i - 1].k === "|")) { i++; return sign(); }
        let a = pow(), two = last; while (starts(at())) { if (digit(at())) stop(digit(T[i - 1].k) ? "Put a sign between " + T[i - 1].k + " and " + at() + "." : "Put × or ^ before the " + at() + "."); a = bin("×", a, pow()); two = true; } last = two; return a;
    };
    const pow = () => {
        last = false; const a = atom(); if (at() !== "^") return a; last = false; i++; let v; if (at() === "(") { i++; const e = sum(); if (at() !== ")") i < T.length ? stop(TALK.pow) : stop(TALK.open); i++; if (hasX(e)) stop(TALK.pow); const r = fixed(e); if (!r || r[1] !== 1n) stop(TALK.pow); v = Number(r[0]); }
        else { let n = 1; if (at() === "-") { n = -1; i++; } if (i >= T.length) ends(); if (!whole(at())) stop(TALK.pow); v = n * +T[i++].k; }
        if (at() === "^") stop(TALK.tower); if (Math.abs(v) > 30) stop(TALK.powbig); last = false; return bin("^", a, num(v));
    };
    const atom = () => {
        if (i >= T.length) ends(); const k = T[i++].k;
        if (digit(k)) {
            if (at() === "%") { i++; return num(+k / 100, "dec", [dec(k)[0], dec(k)[1] * 100n]); }
            if (whole(k) && whole(at()) && T[i].sp && at(1) === "/" && whole(at(2)) && +at() < +at(2)) { const n = big(at()), d = big(at(2)); i += 3; return num(+k + Number(n) / Number(d), "mixed", [big(k) * d + n, d]); }
            if (whole(k) && at() === "/" && whole(at(1)) && at(2) !== "^") { const d = big(at(1)), n = big(k), was = T[i - 2] && T[i - 2].k === "-" ? T[i - 3] : T[i - 2]; i += 2; if (d === 0n) return bin("÷", num(+k), num(0)); last = !!was && /[÷/]/.test(was.k); return d === 1n ? num(+k) : num(Number(n) / Number(d), n % d ? "frac" : "div", [n, d]); }
            return num(+k, /\./.test(k) ? "dec" : "", dec(k));
        }
        if (k === "x") return { t: "x" }; if (k === "π") return num(Math.PI, "pi");
        if (k === "√") {
            if (i >= T.length) ends(); if (at() === "-") { i++; return { t: "root", a: minus(atom()) }; }
            // √196/2 is 14/2 to most people and √98 to some
            if (whole(at()) && at(1) === "/" && whole(at(2))) stop("“√" + at() + "/" + at(2) + "” can be read two ways. Use parentheses, like (√" + at() + ")/" + at(2) + "."); return { t: "root", a: atom() };
        }
        if (k === "(") { if (at() === ")") stop(TALK.none); const was = bars; bars = 0; const a = sum(); bars = was; if (at() !== ")") stop(i < T.length ? "I can't read what comes after " + named(T[i - 1].k) + "." : TALK.open); i++; last = false; return { t: "()", a }; }
        if (k === "|") { bars++; const a = sum(); if (at() !== "|") stop(TALK.bar); i++; bars--; last = false; return { t: "abs", a }; }
        return stop(k === ")" ? (i > 1 ? "Something is missing before the )." : TALK.shut) : i > 1 ? "Something is missing between " + named(T[i - 2].k) + " and " + named(k) + "." : "It can't start with " + named(k) + ".");
    };
    const a = sum(); if (i < T.length) stop(at() === ")" ? TALK.shut : at() === "|" ? TALK.bar : "I can't read it from " + named(at()) + " on."); return a;
}
const dec = (k) => { const [a, b = ""] = k.split("."); return [big(a + b || 0), 10n ** big(b.length)]; };
/** The same, or null when it can't be read. */
export function parse(text) { try { return read(text); } catch (e) { return null; } }
/** What a tree comes to, as a decimal. Good for ideas and pictures; right and wrong use exact() below. */
export function val(e, x) {
    switch (e.t) { case "n": return e.v; case "x": return x; case "()": return val(e.a, x); case "neg": return -val(e.a, x); case "abs": return Math.abs(val(e.a, x)); case "root": return Math.sqrt(val(e.a, x));
        case "+": return val(e.a, x) + val(e.b, x); case "×": return val(e.a, x) * val(e.b, x); case "÷": return val(e.a, x) / val(e.b, x); default: return val(e.a, x) ** e.b.v; }
}
const kids = (e) => [e.a, e.b].filter(Boolean), some = (e, f) => f(e) || kids(e).some((k) => some(k, f)), all = (e, f, out = []) => { if (f(e)) out.push(e); kids(e).forEach((k) => all(k, f, out)); return out; };
const bare = (e) => (e.t === "()" ? bare(e.a) : e), hasX = (e) => some(e, (k) => k.t === "x"), isNeg = (e) => !hasX(e) && val(e) < 0;
const isOp = (k) => ["+", "×", "÷", "^", "root", "abs"].includes(k.t) || k.lit === "div";

/* ---------- exact numbers: a fraction whose top and bottom are sums of (whole number) · x^i · π^j · √m ---------- */
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a < 0 ? -a : a; }, TOP = 10n ** 280n;
const put = (M, i, j, m, c) => { const k = i + "|" + j + "|" + m, o = M.get(k), s = (o ? o.c : 0n) + c; if (s > TOP || s < -TOP || m > 9e15) stop(TALK.big); if (s) M.set(k, { i, j, m, c: s }); else M.delete(k); return M; };
const mono = (c, i = 0, j = 0, m = 1) => (c ? put(new Map(), i, j, m, c) : new Map()), addS = (a, b, s = 1n) => { const o = new Map(a); b.forEach((t) => put(o, t.i, t.j, t.m, s * t.c)); return o; };
const mulS = (a, b) => { if (a.size * b.size > 2500) stop(TALK.big); const o = new Map(); a.forEach((p) => b.forEach((q) => { const g = gcd(p.m, q.m); put(o, p.i + q.i, p.j + q.j, (p.m / g) * (q.m / g), p.c * q.c * big(g)); })); return o; };
const frac = (n, d) => { let g = 0n; n.forEach((t) => { g = gcd(g, t.c); }); d.forEach((t) => { g = gcd(g, t.c); }); if (g > 1n) [n, d] = [n, d].map((M) => { const o = new Map(); M.forEach((t, k) => o.set(k, { ...t, c: t.c / g })); return o; }); return { n, d }; };
const Q = (q) => ({ n: mono(q[0]), d: mono(q[1]) }), addQ = (a, b, s = 1n) => frac(addS(mulS(a.n, b.d), mulS(b.n, a.d), s), mulS(a.d, b.d)), mulQ = (a, b) => frac(mulS(a.n, b.n), mulS(a.d, b.d));
/** As a fraction [top, bottom] when it is rational, or null when it can't be one. */
function ratio(a) {
    if (!a.n.size) return [0n, 1n]; if (a.n.size !== a.d.size) return null; let r = null;
    for (const [k, d] of a.d) { const n = a.n.get(k); if (!n) return null; if (!r) r = [n.c, d.c]; else if (n.c * r[1] !== d.c * r[0]) return null; }
    const g = gcd(r[0], r[1]) * (r[1] < 0n ? -1n : 1n); return [r[0] / g, r[1] / g];
}
const float = (a) => { const s = (M) => { let t = 0; M.forEach((k) => { t += Number(k.c) * Math.PI ** k.j * Math.sqrt(k.m); }); return t; }; return s(a.n) / s(a.d); };
const sgn = (a) => { const r = ratio(a); if (r) return r[0] > 0n ? 1 : r[0] ? -1 : 0; const v = float(a); let m = 0; a.n.forEach((k) => { m += Math.abs(Number(k.c)) * Math.PI ** k.j * Math.sqrt(k.m); }); let d = 0; a.d.forEach((k) => { d += Number(k.c) * Math.PI ** k.j * Math.sqrt(k.m); }); if (!(Math.abs(v * d) > 1e-10 * m)) stop(TALK.hard); return Math.sign(v); };
/** The exact value. c.x: what x is (a fraction), or left out to keep x as x; then c.sg says which way each absolute value opens, and c.u, c.holes collect what is inside the bars and what was divided by. */
function exact(e, c = {}) {
    const go = (k) => exact(k, c);
    switch (e.t) {
        case "n": return e.lit === "pi" ? { n: mono(1n, 0, 1), d: mono(1n) } : Q(e.q || fracOf(e.v));
        case "x": return c.x ? Q(c.x) : { n: mono(1n, 1), d: mono(1n) };
        case "()": return go(e.a); case "neg": { const a = go(e.a); return { n: addS(new Map(), a.n, -1n), d: a.d }; }
        case "+": return addQ(go(e.a), go(e.b)); case "×": return mulQ(go(e.a), go(e.b));
        case "÷": { const a = go(e.a), b = go(e.b); if (!b.n.size) throw UNDEF; if (c.holes) c.holes.push(b.d); return mulQ(a, { n: b.d, d: b.n }); }
        case "^": {
            let a = go(e.a), v = e.b.v; if (v <= 0 && !a.n.size) throw UNDEF; if (!v && c.holes) c.holes.push(a.n); if (v < 0) { if (c.holes) c.holes.push(a.d); a = { n: a.d, d: a.n }; v = -v; }
            [a.n, a.d].forEach((M) => M.forEach((t) => { if (t.i * v > 60 || String(t.c).length * v > 300) stop(TALK.big); })); let o = Q([1n, 1n]); for (let k = 0; k < v; k++) o = mulQ(o, a); return o;
        }
        case "root": {
            const a = go(e.a), r = ratio(a); if (!r) stop([...a.n.values(), ...a.d.values()].some((t) => t.i) ? TALK.rootx : TALK.nest); if (r[0] < 0n) throw NOROOT; if (!r[0]) return Q([0n, 1n]);
            let m = r[0] * r[1], s = 1; if (m > 10n ** 12n) stop(TALK.big); m = Number(m); for (let k = 2; k * k <= m; k++) while (m % (k * k) === 0) { m /= k * k; s *= k; } return frac(mono(big(s), 0, 0, m), mono(r[1]));
        }
        default: { const a = go(e.a); if (c.x || !hasX(e.a)) return sgn(a) < 0 ? { n: addS(new Map(), a.n, -1n), d: a.d } : a; c.u.push(a); return c.sg[c.u.length - 1] < 0 ? { n: addS(new Map(), a.n, -1n), d: a.d } : a; }
    }
}
const fixed = (e) => ratio(exact(e));
/** A decimal as the fraction it is written as: 0.1 is 1/10. */
const fracOf = (v) => { if (Array.isArray(v)) return v; const m = /^(-?)(\d+)\.?(\d*)(?:e([+-]?\d+))?$/.exec(String(v)), k = +(m[4] || 0) - m[3].length, n = big(m[1] + m[2] + m[3]); return k < 0 ? [n, 10n ** big(-k)] : [n * 10n ** big(k), 1n]; };
const at = (e, x) => exact(e, { x: fracOf(x) }), less = (a, b) => sgn(addQ(a, b, -1n)), same = (a, b) => !addS(mulS(a.n, b.d), mulS(b.n, a.d), -1n).size;

/* ---------- solving: every real x where two sides meet, or where either one breaks, is found and counted exactly (Sturm's theorem) ---------- */
const slim = (p) => { let k = p.length; while (k > 1 && !p[k - 1]) k--; p = p.slice(0, k); const g = p.reduce(gcd, 0n); return g > 1n ? p.map((c) => c / g) : p; };
const mulP = (a, b) => { const o = Array(a.length + b.length - 1).fill(0n); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] += x * y; })); return slim(o); };
const evP = (p, n, d) => { let r = 0n, w = 1n; for (let i = p.length - 1; i >= 0; i--) { r = r * n + p[i] * w; w *= d; } return r; };
function divP(a, b) { // the quotient and what is left, each times a positive number
    const lb = b[b.length - 1], s = lb < 0n ? -1n : 1n, quo = Array(Math.max(1, a.length - b.length + 1)).fill(0n); a = a.slice();
    while (a.length >= b.length && a.some(Boolean)) { const la = a[a.length - 1], k = a.length - b.length; quo.forEach((c, i) => { quo[i] = c * lb * s; }); quo[k] += la * s; a = a.map((c, i) => c * lb * s - (i >= k ? la * s * b[i - k] : 0n)); a.pop(); }
    return { quo: slim(quo), rem: slim(a.length ? a : [0n]) };
}
const chain = (p) => { const S = [p, slim(p.length > 1 ? p.slice(1).map((c, i) => c * big(i + 1)) : [0n])]; while (S[S.length - 1].length > 1) { const r = divP(S[S.length - 2], S[S.length - 1]).rem; if (!r.some(Boolean)) break; S.push(r.map((c) => -c)); } return S.filter((q) => q.some(Boolean)); };
const once = (p) => { if (p.length < 3) return p; const S = chain(p), g = S[S.length - 1]; return g.length > 1 ? divP(p, g).quo : p; };
/** The real roots of a polynomial with whole number coefficients: [{ v, q }], in order. q is the exact fraction, or null for an irrational one. */
function roots(p) {
    p = once(slim(p)); if (p.length < 2) return []; const S = chain(p), out = [], turns = (n, d) => { let t = 0, was = 0; S.forEach((q) => { const e = evP(q, n, d), s = e > 0n ? 1 : e ? -1 : 0; if (s && was && s !== was) t++; if (s) was = s; }); return t; };
    let B = 1n; const lc = p[p.length - 1], max = p.reduce((m, c) => { const a = (c < 0n ? -c : c) / (lc < 0n ? -lc : lc); return a > m ? a : m; }, 0n) + 2n; while (B < max) B *= 2n;
    const exactly = (n, d) => { const r = [n, d], g = gcd(n, d); return { v: Number(n) / Number(d), q: [r[0] / g, r[1] / g] }; };
    const go = (lo, hi, d, a, b) => { // (lo/d, hi/d], a − b roots in it
        if (a === b) return; const w = Number(hi - lo) / Number(d), v = Number(lo + hi) / Number(2n * d);
        if (a - b === 1) { if (!evP(p, hi, d)) { out.push(exactly(hi, d)); return; } if (w < 1e-14 * Math.max(1, Math.abs(v))) { for (let k = 1; k <= 1000; k++) { const n = big(Math.round(v * k)); if (Math.abs(Number(n) / k - v) < 1e-10 * Math.max(1, Math.abs(v)) && !evP(p, n, big(k))) { out.push(exactly(n, big(k))); return; } } out.push({ v, q: null }); return; } }
        else if (w < 1e-12) stop(TALK.hard);
        const m = lo + hi, t = turns(m, 2n * d); go(2n * lo, m, 2n * d, a, t); go(m, 2n * hi, 2n * d, t, b);
    };
    go(-B, B, 1n, turns(-B, 1n), turns(B, 1n)); return out;
}
const OPS = { "=": (s) => s === 0, "<": (s) => s < 0, ">": (s) => s > 0, "≤": (s) => s <= 0, "≥": (s) => s >= 0 };
/** Is it true at x? { ok, l, r } with both sides, or { ok: false, bad } where a side has no value. */
function truth(q, x) { try { const c = { x: fracOf(x) }, l = exact(q.l, c), r = exact(q.r, c); return { ok: OPS[q.op](q.op === "=" ? (same(l, r) ? 0 : 1) : less(l, r)), l, r }; } catch (e) { if (e !== UNDEF && e !== NOROOT) throw e; return { ok: false, bad: e === UNDEF ? "zero" : "neg" }; } }
/** Where an equation or inequality is true: at each point that matters (pts) and everywhere between them (gaps). also: points to look at too. */
function solve(q, also = []) {
    const K = all(q.l, (k) => k.t === "abs" && hasX(k.a)).length + all(q.r, (k) => k.t === "abs" && hasX(k.a)).length; if (K > 3) stop(TALK.hard); let P = [1n];
    const take = (M) => { const p = []; M.forEach((t) => { if (t.j || t.m !== 1) stop(TALK.irr); p[t.i] = t.c; }); if (p.length < 2) return; P = once(mulP(P, Array.from(p, (c) => c || 0n))); if (P.length > 41) stop(TALK.hard); };
    for (let m = 0; m < 1 << K; m++) {
        const c = { sg: Array.from({ length: K }, (_, k) => (m >> k & 1 ? -1 : 1)), u: [], holes: [] }; let l, r; try { l = exact(q.l, c); r = exact(q.r, c); } catch (e) { if (e === UNDEF && K) stop(TALK.hard); throw e; }
        take(addS(mulS(l.n, r.d), mulS(r.n, l.d), -1n)); [l.d, r.d, ...c.holes].forEach(take); c.u.forEach((u) => { take(u.n); take(u.d); });
    }
    also.forEach((x) => { const [n, d] = fracOf(x); P = once(mulP(P, [-n, d])); });
    const R = roots(P), pts = R.map((r) => { if (r.q) return { ...r, ...truth(q, r.q) }; const a = val(q.l, r.v), b = val(q.r, r.v), eq = Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(a), Math.abs(b)); return !isFinite(a - b) || Math.abs(a) + Math.abs(b) > 1e13 ? { ...r, ok: false, bad: "zero" } : { ...r, ok: OPS[q.op](eq ? 0 : a - b) }; });
    const gaps = []; for (let k = 0; k <= R.length; k++) {
        const a = R[k - 1], b = R[k]; let x; if (!a && !b) x = [0n, 1n]; else if (!a) x = [big(Math.floor(b.v)) - 1n, 1n]; else if (!b) x = [big(Math.ceil(a.v)) + 1n, 1n];
        else { const mid = (a.v + b.v) / 2, n = Math.round(mid); if (b.v - a.v < 1e-6) stop(TALK.hard); x = n > a.v + 1e-9 && n < b.v - 1e-9 ? [big(n), 1n] : fracOf(+mid.toFixed(8)); } gaps.push({ v: Number(x[0]) / Number(x[1]), q: x, ...truth(q, x) });
    }
    return { pts, gaps };
}
/** Are two expressions equal for every x? { ok }, or { ok: false, x } with a place they differ, or { hole } where one of them breaks. */
function always(l, r) { const s = solve({ l, op: "=", r }), off = s.gaps.concat(s.pts.filter((p) => !p.bad)).find((p) => !p.ok), hole = s.pts.concat(s.gaps).find((p) => p.bad); return off ? { ok: false, x: off.q || off.v } : hole ? { ok: false, hole: hole.v } : { ok: true }; }
/** The line an expression draws, { a, b } (exact) or null when it isn't one. hole: a place where it breaks. */
function lineOf(e) {
    const on = []; for (const x of [0, 1, 2, -1, 3, -2, 5, 7]) { try { const y = ratio(at(e, x)); if (!y) stop(TALK.irr); on.push([x, y]); } catch (k) { if (k !== UNDEF) throw k; } if (on.length === 2) break; } if (on.length < 2) stop(TALK.hard);
    const [[x1, p], [x2, q]] = on, a = ratio(Q([(q[0] * p[1] - p[0] * q[1]), p[1] * q[1] * big(x2 - x1)])), b = ratio(addQ(Q(p), Q([a[0] * big(x1), a[1]]), -1n)), of = (r) => num(Number(r[0]) / Number(r[1]), "", r), s = always(e, bin("+", bin("×", of(a), { t: "x" }), of(b)));
    return s.ok || s.hole != null ? { a, b, hole: s.hole } : null;
}

/* ---------- taking out the parts that do nothing ---------- */
const XS = [1.37, 2.61, -1.83, 4.19], vals = (e) => XS.map((x) => val(e, x)), flat0 = (e, v) => !hasX(e) && near(val(e), v);
const zeroSum = (l) => { const t = l.reduce((a, b) => a + b, 0); return Math.abs(t) <= EPS * l.reduce((a, b) => a + Math.abs(b), 0); };
/** The added parts of a tree, parentheses opened: 5 − (x + 2) gives 5, −x, −2. */
const terms = (e, s = 1, out = []) => { const k = bare(e); if (k.t === "+") { terms(k.a, s, out); terms(k.b, s, out); } else if (k.t === "neg" && ["+", "neg"].includes(bare(k.a).t)) terms(k.a, -s, out); else out.push({ e: k, s }); return out; };
/* How much there is to a part: when 8 can be cancelled by −8 or by −(2^3), the fancy one is the padding. */
const heft = (e) => all(e, (k) => isOp(k)).length * 2 + all(e, (k) => k.t === "^" || crumb(k)).length * 3 + all(e, (k) => k.t === "neg").length;
/* Which of these parts add to 0 (or multiply to 1) together: the group with the most in it first, then the last typed. False marks a part that does nothing. */
function idle(v, add, weight) {
    const n = Math.min(v.length, 9), found = []; for (let m = 1; m < 1 << n; m++) {
        const pick = []; for (let k = 0; k < n; k++) if (m >> k & 1) pick.push(k); if (pick.length === v.length) continue;
        if (XS.every((_, j) => (add ? zeroSum(pick.map((k) => v[k][j])) : near(pick.reduce((t, k) => t * v[k][j], 1), 1)))) found.push({ pick, m, w: pick.reduce((t, k) => t + weight[k], 0) });
    }
    const keep = v.map(() => true); found.sort((a, b) => b.w - a.w || b.pick.length - a.pick.length || b.m - a.m).forEach(({ pick }) => { if (pick.every((k) => keep[k]) && pick.length < keep.filter(Boolean).length) pick.forEach((k) => { keep[k] = false; }); }); return keep;
}
/** The tree without the parts that do nothing: terms that add to 0, factors that multiply to 1, a power that changes nothing, two minus signs that undo each other. */
export function trim(e) {
    if (e.t === "n" || e.t === "x") return e; if (e.t === "()") return trim(e.a);
    if (e.t === "neg") { const a = trim(e.a); return a.t === "neg" && !e.sub ? Object.assign({}, a.a) : Object.assign({}, e, { a }); }
    if (e.t === "^") { const a = trim(e.a), v = val(a); return e.b.v === 1 || (e.b.v !== 0 && !hasX(a) && near(v, v ** e.b.v)) ? a : e.b.v === 0 ? num(1) : bin("^", a, e.b); }
    if (e.t === "root" || e.t === "abs") { const a = trim(e.a); return !hasX(a) && near(val(a), val(Object.assign({}, e, { a }))) ? a : Object.assign({}, e, { a }); }
    if (e.t === "+") {
        let parts = []; const flat = (k) => { const b = bare(k); if (b.t === "+") { flat(b.a); flat(b.b); } else parts.push(trim(k)); }; flat(e);
        const open = parts.flatMap((p) => terms(p).map((t) => (t.s < 0 ? minus(t.e) : t.e))); if (open.length > parts.length && idle(open.map(vals), true, open.map(heft)).includes(false)) parts = open;
        const V = parts.map(vals); if (XS.every((_, j) => zeroSum(V.map((l) => l[j])))) return num(0); const keep = idle(V, true, parts.map(heft)); let out = null; parts.forEach((p, k) => { if (!keep[k]) return; if (out) out = bin("+", out, p.t === "neg" ? Object.assign({}, p, { sub: true }) : p); else out = p.t === "neg" ? trim(minus(p.a)) : p; }); return out;
    }
    const parts = []; let flip = false; const flat = (k, inv) => { const b = bare(k); if (b.t === "×" || b.t === "÷") { flat(b.a, inv); flat(b.b, b.t === "÷" ? !inv : inv); } else parts.push({ e: trim(k), inv }); }; flat(e, false);
    const v = parts.map((p) => vals(p.e).map((y) => (p.inv ? 1 / y : y))); if (parts.length > 1 && v.some((l) => l.every((y) => y === 0)) && vals(e).every((y) => y === 0)) return num(0); if (parts.length > 1 && XS.every((_, j) => near(v.reduce((t, l) => t * l[j], 1), 1))) return num(1);
    const keep = idle(v, false, parts.map((p) => heft(p.e))); parts.forEach((p, k) => { if (keep[k] && keep.filter(Boolean).length > 1 && !hasX(p.e) && near(val(p.e), -1)) { keep[k] = false; flip = !flip; } });
    let out = null; parts.forEach((p, k) => { if (!keep[k]) return; if (!out) out = p.inv ? bin("÷", num(1), p.e) : p.e; else out = bin(p.inv ? "÷" : "×", out, p.e); }); return flip ? trim(minus(out)) : out;
}
/** Both sides trimmed. Anything the same on both sides goes too: x + 5 = 2 + 5 is only x = 2. */
function trim2(l, r) {
    l = trim(l); r = trim(r); const parts = (e) => terms(e).map((t) => (t.s < 0 ? minus(t.e) : t.e)), L = parts(l), R = parts(r), cut = { l: false, r: false };
    for (let i = L.length - 1; i >= 0; i--) { const a = vals(L[i]), j = R.findIndex((t) => vals(t).every((y, k) => near(y, a[k]))); if (j >= 0 && !(L.length === 1 && R.length === 1)) { L.splice(i, 1); R.splice(j, 1); cut.l = true; } }
    const sum = (P) => (P.length ? trim(P.reduce((a, b) => bin("+", a, b.t === "neg" ? Object.assign({}, b, { sub: true }) : b))) : num(0)); return cut.l ? { l: sum(L), r: sum(R) } : { l, r };
}
/* The same for "no solution" and "every number", where 2x on both sides is the point. A number on both sides still goes, and copying a long part onto both sides counts as x on both sides. */
function trim0(l, r) {
    l = trim(l); r = trim(r); const parts = (e) => terms(e).map((t) => (t.s < 0 ? minus(t.e) : t.e)), L = parts(l), R = parts(r); let cut = false;
    for (let i = L.length - 1; i >= 0; i--) { const a = vals(L[i]), j = R.findIndex((t) => vals(t).every((y, k) => near(y, a[k]))); if (j < 0) continue; if (!hasX(L[i])) { if (L.length > 1 && R.length > 1) { L.splice(i, 1); R.splice(j, 1); cut = true; } } else if (shape(L[i]) === shape(R[j]) && some(L[i], (k) => ["+", "^", "root"].includes(k.t) || crumb(k))) { L[i] = R[j] = { t: "x" }; cut = true; } }
    const sum = (P) => trim(P.reduce((a, b) => bin("+", a, b.t === "neg" ? Object.assign({}, b, { sub: true }) : b))); return cut ? { l: sum(L), r: sum(R) } : { l, r };
}
/* Which of the two a prompt needs. When there is still an x (and its absolute value bars) left without it, x² on both sides is only padding. */
const pared = (p, l, r) => { const o = trim2(l, r); return (!p.none && !p.every) || ((p.bars ? bars(o) : hasX(o.l) || hasX(o.r)) && shape(o.l) !== shape(o.r)) ? o : trim0(l, r); };
/* The same writing in any order gives the same shape: 12 + 6x and 6·x + 12. */
const shape = (e) => { e = bare(e); if (e.t === "n") return String(e.v); if (e.t === "x") return "x"; if (e.t === "+") { const p = []; const f = (k) => { k = bare(k); if (k.t === "+") { f(k.a); f(k.b); } else p.push(shape(k)); }; f(e); return "(" + p.sort().join("+") + ")"; } if (e.t === "×") { const p = []; const f = (k) => { k = bare(k); if (k.t === "×") { f(k.a); f(k.b); } else p.push(shape(k)); }; f(e); return p.sort().join("*"); } if (e.t === "neg") return "-" + shape(e.a); return e.t + "[" + shape(e.a) + (e.b ? "," + shape(e.b) : "") + "]"; };
const written = (e) => { e = bare(e); return e.t === "n" ? String(e.v) : e.t === "x" ? "x" : e.t + "[" + written(e.a) + (e.b ? "," + written(e.b) : "") + "]"; };

/* ---------- saying numbers ---------- */
const N = (n) => String(Math.round(n * 1e6) / 1e6).replace("-", "−"), signed = (n) => (n < 0 ? " − " : " + ") + N(Math.abs(n));
const sg0 = (n) => (n ? signed(n) : ""), X = (a) => (a === 1 ? "x" : a === -1 ? "−x" : N(a) + "x"), lin = (a, b) => (a ? X(a) + sg0(b) : N(b)), ten = (k) => (k < 0 ? "10^(" + N(k) + ")" : "10^" + k), par = (n) => (n < 0 ? "(" + N(n) + ")" : N(n));
const digits = (v) => (Math.abs(v) >= 10000 ? v.toLocaleString("en-US", { maximumFractionDigits: 8 }) : String(v)).replace("-", "−");
/** 4 × 10^(−6), with "about" in front only when the number out front was rounded. */
const sciT = (a) => { const [m, k] = float(a).toExponential(4).split("e"); return (ratio(a) && same(a, Q(fracOf(+m + "e" + +k))) ? "" : "about ") + N(+m) + " × " + ten(+k); };
/** An exact value in words: 2.5, −1{1/3}, 0.00004, or "about 3.162", and never so rounded that a wrong answer looks right (than: the value it isn't). */
function show(a, than) {
    const v = float(a), r = ratio(a), size = Math.abs(v); if (size >= 1e13) return sciT(a);
    if (size && size < 1e-4) { for (let k = 5; r && size > 1e-9 && k < 13; k++) { const t = v.toFixed(k); if (same(Q(fracOf(t)), a)) return t.replace("-", "−"); } return sciT(a); }
    if (r) { const d = r[1], t = String(+v.toFixed(8)); let k = d; while (k % 2n === 0n) k /= 2n; while (k % 5n === 0n) k /= 5n; if (k === 1n && same(Q(fracOf(+t)), a)) return digits(+t); const n = r[0] < 0n ? -r[0] : r[0]; if (d <= 999n && n / d < 10000n) return (r[0] < 0n ? "−" : "") + (n / d ? n / d : "") + "{" + n % d + "/" + d + "}"; }
    for (let k = 3; k < 11; k++) { const t = +v.toFixed(k); if (than == null || Math.abs(t - than) > 1e-12 * Math.max(1, size)) return "about " + digits(t); } return "a number very close to " + digits(than);
}

/* ---------- the ideas: { k, pts, chip (1 to 3 words), t (what they used, read after "You used"), say (what to try, read after "To go deeper,"), on(what they wrote, the prompt) }. t and say can be words or a
   function of (what they wrote, the prompt). late: only judge() can tell. vs: can't go with that one. over: weaker ideas this one says already. after: not worth suggesting before that one. if(p): only for some prompts ---------- */
const idea = (k, pts, chip, t, say, on, o) => ({ k, pts, chip, t, say, on, ...o }), pay = (i, pts, o) => ({ ...i, pts, ...o });
const mults = (e) => all(e, (k) => k.t === "×" || k.t === "÷" || k.lit === "div"), isSum = (e) => bare(e).t === "+", crumb = (k) => k.t === "n" && !Number.isInteger(k.v) && k.lit !== "pi", times = (k) => k.t === "×" || k.t === "÷";
const isDiv = (k) => k.t === "÷" || k.lit === "div", opsT = (e) => { const d = some(e, isDiv); return some(e, (k) => k.t === "×") ? (d ? "multiplication and division" : "multiplication") : "division"; };
/* Where the negative is: in a product, a quotient, or under an exponent. */
const negT = (e) => { const l = all(e, (k) => (times(k) && (isNeg(k.a) || isNeg(k.b))) || (k.t === "neg" && !k.sub && (times(k.a) || k.a.lit === "div"))).map((k) => (k.t === "neg" ? k.a : k)); return l.some((k) => k.t === "×") ? "a negative in a product" : l.length ? "a negative in a quotient" : "a negative base"; };
const addT = (e) => { const l = all(e, (k) => k.t === "+"), m = l.some((k) => k.b.t === "neg" && k.b.sub); return !m ? "addition" : l.every((k) => k.b.t === "neg" && k.b.sub) ? "subtraction" : "addition and subtraction"; };
const FR = "a fraction or decimal", uFR = "use a fraction or decimal";
const I = {
    mult: idea("mult", 15, "× or ÷", opsT, "multiply or divide", (e) => mults(e).some((k) => k.t === "n" || !hasX(k))),
    pow: idea("pow", 30, "exponent", "an exponent", "use an exponent", (e) => some(e, (k) => k.t === "^" && !hasX(k))),
    negp: idea("negp", 20, "× a negative", negT, "multiply by a negative", (e) => some(e, (k) => (times(k) && (isNeg(k.a) || isNeg(k.b))) || (k.t === "^" && isNeg(k.a)) || (k.t === "neg" && !k.sub && (times(k.a) || k.a.lit === "div")))),
    subn: idea("subn", 20, "minus a negative", "subtracting a negative", "subtract a negative", (e) => some(e, (k) => k.t === "neg" && !!k.sub && isNeg(k.a))),
    frac: idea("frac", 20, "fraction", "a fraction or decimal", "use a fraction or decimal", (e) => some(e, crumb), { if: (p) => !p.dec }),
    group: idea("group", 20, "parentheses", "a group in parentheses", "multiply a group in parentheses", (e) => some(e, (k) => (times(k) && (isSum(k.a) || isSum(k.b))) || (k.t === "^" && isSum(k.a)))),
    mix: idea("mix", 10, "two operations", "more than one operation", "use two different operations", (e) => new Set(all(e, isOp).map((k) => (k.t === "n" ? "÷" : k.t))).size > 1),
};
/* −2x or −(x + 1), but not the minus in 5x − x. */
const negX = (e) => some(e, (k) => (times(k) && ((k.t === "×" && isNeg(k.a) && hasX(k.b)) || (isNeg(k.b) && hasX(k.a)))) || (k.t === "neg" && !k.sub && hasX(k.a)));
const either = (f) => (q) => f(q.l) || f(q.r);
const EQ = {
    coef: idea("coef", 15, "number times x", "a number times x", "multiply x by a number", either((e) => some(e, (k) => times(k) && hasX(k.a) !== hasX(k.b) && (k.t === "×" || hasX(k.a))))),
    cons: idea("cons", 15, "plus a number", "a number added or subtracted", "add or subtract a number", either((e) => some(e, (k) => k.t === "+" && hasX(k) && (!hasX(k.a) || !hasX(k.b))))),
    both: idea("both", 25, "x both sides", "x on both sides", "put x on both sides", (q) => hasX(q.l) && hasX(q.r)),
    group: idea("egroup", 20, "parentheses", "a group in parentheses", "use parentheses", either((e) => some(e, (k) => (times(k) && [k.a, k.b].some((s) => isSum(s) && hasX(s))) || (k.t === "^" && k.b.v > 1 && isSum(k.a) && hasX(k.a))))),
    neg: idea("eneg", 15, "negative times x", "a negative times x", "multiply x by a negative", either((e) => negX(e) || some(e, (k) => k.t === "+" && k.b.t === "neg" && !!k.b.sub && hasX(k.b) && !hasX(k.a)))),
    frac: idea("efrac", 20, "fraction", "a fraction or decimal", "use a fraction or decimal", either(I.frac.on), { if: (p) => !p.dec }),
    sq: idea("sq", 25, "power of x", "a power of x", "use x²", either((e) => some(e, (k) => k.t === "^" && hasX(k.a) && k.b.v > 1))),
};
/* x² in an equation is Algebra I. In 7th and 8th grade the equations are linear, so it isn't suggested or counted there. */
const eqIdeas = Object.values(EQ).map((i) => (i.k === "sq" ? { ...i, if: (p) => p.alg } : i));
const flatLine = [EQ.coef, EQ.cons, EQ.group, EQ.neg, EQ.frac], anyRule = [...flatLine, EQ.sq], noX = (e) => ({ l: e, r: num(0) });
/* A fraction like 1/3, whose decimal never ends. */
const REP = idea("rep", 15, "fraction like 1/3", "a fraction whose decimal never ends", "use a fraction like 1/3", (o) => o.e.some((e) => { const r = ratio(exact(e)); if (!r) return false; let d = r[1]; while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; return d > 1n; })), rep3 = (k) => pay(REP, REP.pts, { over: [k], after: k });
const PT = [idea("xz", 10, "x not 0", "an x that isn't 0", "pick an x that isn't 0", (o) => Math.abs(o.x) > 0), idea("xn", 20, "negative x", "a negative x", "use a negative x", (o) => o.x < 0, { over: ["xz"] }), idea("xf", 25, "fraction for x", "a fraction or decimal for x", "use a fraction or decimal for x", (o) => isFinite(o.x) && !Number.isInteger(o.x), { over: ["xz"] }), rep3("xf")];
const past10 = (pts) => idea("xb", pts, "x past 10", (o) => (o.x > 0 ? "an x past 10" : "an x below −10"), "go past 10 or below −10", (o) => Math.abs(o.x) > 10, { over: ["xz"] });
const mulPow = (k) => k.t === "×" && kids(k).every((j) => some(j, (i) => i.t === "^" || i.t === "x")), hasPow = (e) => some(e, (j) => j.t === "^" || j.t === "x");
const addPow = (k) => k.t === "+" && kids(k).every((j) => some(j, (i) => i.t === "^")), PW = [
    idea("wm", 20, "multiply powers", "a product of powers", "multiply two powers", (e) => some(e, mulPow)), idea("ww", 30, "power of power", "a power of a power", "raise a power to a power", (e) => some(e, (k) => k.t === "^" && some(k.a, (j) => j.t === "^"))),
    idea("wd", 25, "divide powers", (e) => (some(e, (k) => k.t === "÷" && hasPow(k.a) && hasPow(k.b)) ? "a quotient of powers" : "division with a power"), "divide powers", (e, p) => some(e, (k) => k.t === "÷" && some(p && p.b ? k : k.b, (j) => j.t === "^" || j.t === "x"))), idea("wn", 25, "negative exponent", "a negative exponent", "use a negative exponent", (e) => some(e, (k) => k.t === "^" && k.b.v < 0)),
];

/* ---------- judging, by the kind of answer asked for ---------- */
const why = (t) => ({ ok: false, why: t }), cant = (t) => ({ ok: null, why: t }), BROKEN = "That's dividing by 0, so it has no value.", NEGROOT = "A square root of a negative number isn't a real number.";
const UNITS = /(\d|\))\s*(cm|mm|km|m|ft|feet|foot|inches|inch|in|meters?|units?|degrees?|deg|gallons?|gal|minutes?|mins?|hours?|hrs?|miles?|mph|percent|dollars?)\b\.?/gi;
/* In an answer with no variable, x between two things is a times sign, and 1,000 is one number. */
const plain = (t) => { t = tidy(t).replace(UNITS, "$1").replace(/([\d)|π.%])\s*x\s*(?=[\d(√π|.-])/g, "$1×"); return t; }, noLetter = (t) => (/x/.test(t) ? stop("There's no x in this one. Use numbers only.") : /^[^a-z]*[a-z](?![a-z])/i.test(t) ? stop("There are no letters in this one. Use numbers only.") : t), thousands = (t) => t.replace(/(^|[^\d.,])(\d{1,3}(?:,\d{3})+)(?![\d,])/g, (_, a, n) => a + n.replace(/,/g, ""));
/* With x as the variable, 2 x 3 and x^2 x x^4 could be a times sign: ask. */
const timesX = (t) => (/[\dx)]\s+x\s+[\dx(√]/.test(t) ? stop("Here x is the variable. Use × or * to multiply.") : t);
/* A lone −5/2 is a division, −5 ÷ 2. */
const slash = (e) => { const b = bare(e); return b.t === "neg" ? minus(slash(b.a)) : b.t === "n" && b.lit === "frac" ? bin("÷", num(Number(b.q[0])), num(Number(b.q[1]))) : e; };
/* What they typed when it is only an expression. They often write the whole line: −3 × 4 = −12. is(tree) says a side is only the answer they were given. */
function oneSide(t, is, loose, letter) {
    if (!/=/.test(t)) return t; const p = t.split("="); if (loose) return p[0].trim() || p[1]; if (p.length === 2) { const [a, b] = p.map(parse); if (b && is(b) && p[0].trim()) return p[0]; if (a && is(a) && p[1].trim()) return p[1]; } return stop("Type just the " + (letter || "expression") + ", with no = sign.");
}
/** A list: "(2, 5)", "x = 2, y = 5", "6 cm, 8 cm, 10 cm", "20% of 90". want: how many. */
function parts(text, want, loose, pct) {
    let t = tidy(text).replace(/^\s*\(\s*x\s*,\s*y\s*\)\s*=/, ""); const turned = /^\s*\(?\s*y\s*=.*[,;]\s*x\s*=/.test(t); t = t.replace(/\s*(;|\b(?:and|of|off)\b)\s*/gi, ",").replace(/(^|[,(])\s*[xyab]\s*=/gi, "$1").replace(UNITS, "$1").trim(); let depth = 0, shut = -1; for (let k = 0; k < t.length; k++) { if (t[k] === "(") depth++; if (t[k] === ")" && --depth === 0 && shut < 0) shut = k; }
    if (t[0] === "(" && (shut === t.length - 1 || (depth === 1 && shut < 0))) t = t.slice(1, shut === t.length - 1 ? -1 : undefined); else if (depth === -1 && t.endsWith(")")) t = t.slice(0, -1);
    if (!t.includes(",")) { const w = t.split(/\s+/); if (w.length === want && w.every((x) => /^[+-]?(\d+\.?\d*|\.\d+|\d*√\d+(\.\d+)?)$/.test(x))) t = w.join(","); }
    let l = t.split(",").map((x) => x.trim()); if (turned) l.reverse(); if (!loose && l.length > want) { const j = []; l.forEach((x, k) => { if (k && /^\d{3}$/.test(x) && /^-?\d{1,3}$|,\d{3}$/.test(j[j.length - 1]) && l.length - (k - j.length) > want) j[j.length - 1] += "," + x; else j.push(x); }); l = j.map((x) => x.replace(/,/g, "")); }
    if (pct) { if (l.length === 2 && /%/.test(l[1]) && !/%/.test(l[0])) l.reverse(); l = l.map((x) => x.replace(/%\s*$/, "")); } return l;
}
/** An equation or inequality: { l, op, r } or null. */
export function relation(text) { try { return sides(text); } catch (e) { return null; } }
function sides(text, eq) {
    const t = tidy(text), m = t.match(/[=<>≤≥]/g) || [], sign = eq ? "=" : eq === false ? "<, >, ≤ or ≥" : "= or <"; if (/≠/.test(t)) stop("Use " + sign + " here, not ≠."); if (/±/.test(t)) stop("Leave out ±. Write one equation that has both answers."); if (/\bor\b|\band\b/i.test(t)) stop("Write just one " + (eq ? "equation." : "inequality."));
    if (!m.length) stop(eq ? "An equation needs an = sign." : "An inequality needs <, >, ≤ or ≥."); if (eq && m.some((c) => c !== "=")) stop("Use = here, not " + m.find((c) => c !== "=") + "."); if (eq === false && m.includes("=")) stop("Use <, >, ≤ or ≥ here, not =."); if (m.length > 1) stop(/,/.test(t) ? "Write just one " + (eq ? "equation." : "inequality.") : "Use just one " + sign + " sign.");
    const [a, b] = t.split(m[0]); if (!a.trim() || !b.trim()) stop("Something is missing " + (a.trim() ? "after" : "before") + " the " + m[0] + " sign."); return { l: read(timesX(thousands(a))), op: m[0], r: read(timesX(thousands(b))) };
}
const ruleText = (t) => tidy(t).replace(/^\s*(y|[fgh]\s*\(\s*x\s*\)|[fgh])\s*=/i, "").replace(/=\s*(y|[fgh]\s*\(\s*x\s*\))\s*$/i, "").trim();
const bothSay = (o, x) => (o.bad ? "When x is " + x + ", yours " + (o.bad === "zero" ? "is dividing by 0." : "takes the square root of a negative number.") : "When x is " + x + ", the left side is " + show(o.l) + " and the right side is " + show(o.r) + ".");
const saidX = (x) => { if (Array.isArray(x)) return show(Q(x)); const t = +x.toPrecision(4); return "about " + digits(Number.isInteger(t) ? +x.toPrecision(10) : t); };
/* Easy numbers to show a student, closest to k first. */
const easy = (k) => { const l = [k]; for (let d = 1; d <= 12; d++) l.push(k + d, k - d); l.push(k + 0.5, k - 0.5); return l; };
/* ---------- why it missed: a line about the likely slip, added only when what they typed fits it ---------- */
const remake = (e, f) => f(e, (k) => remake(k, f)) || (e.a ? { ...e, a: remake(e.a, f), ...(e.b && e.t !== "^" ? { b: remake(e.b, f) } : {}) } : e);
const factors = (e, inv = false, out = []) => { const b = bare(e); if (times(b)) { factors(b.a, inv, out); factors(b.b, b.t === "÷" ? !inv : inv, out); } else out.push({ e: b, inv }); return out; };
/* The exponent rule for what they wrote: the same base multiplied or divided, a power of a power, or powers added. */
const powRule = (e) => {
    const o = bare(e), P = factors(o).filter((p) => p.e.t === "^" || p.e.t === "x"), base = (k) => (k.t === "^" ? shape(k.a) : "x"), twin = P.some((p, i) => P.some((q, j) => j > i && base(p.e) === base(q.e)));
    if (some(o, (k) => k.t === "^" && bare(k.a).t === "^")) return " For a power of a power, multiply the exponents."; if (twin) return P.some((p) => p.inv) && P.some((p) => !p.inv) ? " To divide powers, subtract the exponents." : " To multiply powers, add the exponents.";
    return o.t === "+" && kids(o).every((k) => some(k, (j) => j.t === "^")) ? (o.b.sub ? " Subtracting powers doesn't subtract their exponents." : " Adding powers doesn't add their exponents.") : "";
};
/** The slip in a number that came out wrong. e: what they typed, s: its text, n: the target, v: what it came to. */
function slip(e, s, n, v, p) {
    const is = (k) => { try { return !!k && same(exact(k), n); } catch (z) { return false; } }, t = s.replace(/\s/g, "");
    const m = /(^|[(×÷+/-])-(\d+)\^\(?(\d+)/.exec(t); if (m && +m[3] % 2 === 0) return " −" + m[2] + "^" + m[3] + " means −(" + m[2] + "^" + m[3] + "). To raise −" + m[2] + " to a power, use parentheses.";
    if (/√/.test(t) && is(parse(t.replace(/√([\d.]+(?:[+×÷/-][\d.]+)+)/, "√($1)")))) return " The √ only covers the number right after it. Use parentheses to cover more.";
    const w = all(e, (k) => k.t === "^" && k.b.v > 1 && k.b.v < 6 && bare(k.a).t === "n")[0], b = w && par(val(w.a)); if (w && is(remake(e, (k, go) => (k.t === "^" ? bin("×", go(k.a), k.b) : null)))) return " " + b + "^" + w.b.v + " is " + Array(w.b.v).fill(b).join(" × ") + ", not " + b + " × " + w.b.v + ".";
    if (/^-?[\d.]+([+×÷-]-?[\d.]+){2,}$/.test(t)) { const l = t.match(/^-?[\d.]+|[+×÷-]-?[\d.]+/g); let k = parse(l[0]); l.slice(1).forEach((x) => { const b = parse(x.slice(1)); k = bin(x[0] === "×" || x[0] === "÷" ? x[0] : "+", k, x[0] === "-" ? minus(b) : b); }); if (is(k)) return " Multiply and divide before you add and subtract."; }
    if (p.show) return v && sgn(n) > 0 && sgn(v) < 0 && p.n < 1 ? " A negative exponent makes a number small, not negative." : powRule(e);
    if (some(e, (k) => k.t === "neg" && !!k.sub && isNeg(k.a))) return " Subtracting a negative is the same as adding.";
    if (sgn(n) && same(v, { n: addS(new Map(), n.n, -1n), d: n.d })) {
        const o = bare(e), l = factors(o), k = l.filter((f) => isNeg(f.e)).length, inv = l.some((f) => f.inv); if (l.length === 2 && k === 2) return inv ? " A negative divided by a negative is positive." : " A negative times a negative is positive."; if (l.length === 2 && k === 1) return inv ? " With one negative, the answer to a division is negative." : " A negative times a positive is negative.";
        return o.t === "+" && o.b.sub && !isNeg(o.a) && terms(o).length === 2 ? " Order matters when you subtract." : " The size is right, but the sign isn't.";
    } return "";
}
/* When theirs is true, for one that is true at only one or two numbers. */
function onlyAt(q) { try { const s = solve(q), l = s.pts.filter((r) => r.ok); return s.gaps.some((g) => g.ok) || l.length > 2 ? "" : l.length ? " Yours is true when x is " + l.map((r) => saidX(r.q || r.v)).join(" or ") + "." : " Yours is never true."; } catch (e) { return ""; } }
/* When they squared a negative x and kept the minus sign: x^2 + 2 is −7 at −3 only if (−3)^2 were −9. */
const sq = (e, x, y) => (x < 0 && some(e, (k) => k.t === "^" && k.b.v === 2 && hasX(k.a)) && near(val(remake(e, (k) => (k.t === "^" && k.b.v === 2 && hasX(k.a) ? minus(k) : null)), x), y) ? " (" + N(x) + ")^2 is " + N(x * x) + ", not −" + N(x * x) + "." : "");
/* A line written out: 6x + 72, {1/3}x − 2. */
const lineT = (L) => { const [a, b] = [L.a, L.b].map((r) => float(Q(r))), t = (r) => show(Q(r)).replace("−", ""); return (a ? (a < 0 ? "−" : "") + (Math.abs(a) === 1 ? "" : t(L.a)) + "x" : "") + (b ? (a ? (b < 0 ? " − " : " + ") : b < 0 ? "−" : "") + t(L.b) : a ? "" : "0"); };
/* What a wrong rewrite really comes to: x^5 for x^2 × x^3, or 6x + 72 for 6(x + 12). "" when it isn't one power or a line. */
function apart(e, g, name, p) {
    if (p.breaks) {
        if (some(e, (k) => k.t === "abs")) return ""; const a = exact(e), [n, d] = [a.n, a.d].map((M) => (M.size === 1 ? [...M.values()][0] : null)), k = n && d ? n.i - d.i : 0; if (!k || d.c !== 1n) return ""; const c = n.c === 1n ? "" : n.c === -1n ? "−" : String(n.c).replace("-", "−"), T = k === 1 ? "x" : k < 0 ? "x^(−" + -k + ")" : "x^" + k; return "Yours is " + c + T + ", not " + name + "." + (n.c < 0n && +/-\d+/.exec(p.given) === -k ? " A negative exponent means 1 over the power. It doesn't make it negative." : powRule(e));
    }
    const L = lineOf(e), G = lineOf(g); if (!L || !G || L.hole != null) return ""; const add = !L.b[0] && G.b[0] && same(Q(L.a), addQ(Q(G.a), Q(G.b)));
    return "Yours is the same as " + lineT(L) + ", not " + name + "." + (add ? " " + lineT({ a: G.a, b: [0n, 1n] }) + " and " + lineT({ a: [0n, 1n], b: G.b }) + " aren't like terms, so they can't be combined." : "");
}

const JUDGE = {
    value(t, p) {
        const s = noLetter(oneSide(plain(thousands(tidy(t).replace(/^\s*x\s*=/, ""))), (e) => !hasX(e) && !some(e, isOp) && same(exact(e), Q(fracOf(p.n))))), v0 = read(s), v = exact(v0), e = slash(v0), want = p.show || N(p.n);
        const n = Q(fracOf(p.n)); if (!same(v, n)) return why("That comes to " + show(v, p.n) + (p.show ? ". " + want + " is " + show(n) + "." : ", not " + want + ".") + slip(v0, s, n, v, p));
        if (!some(e, isOp)) return cant(/[÷/]\s*1(?![\d.])/.test(s) ? "Dividing by 1 changes nothing. Use a different number." : p.needSay || "That's the number itself. Make it with an operation."); const o = trim(e); if (p.need && !p.need(e, o, s)) return cant(p.needSay); return { ok: true, on: some(o, isOp) ? o : num(1) };
    },
    between(t, p) {
        t = tidy(t).replace(/^\s*x\s*=/, ""); if (/=|,\s|\b(and|or|to)\b/i.test(t)) return cant("Type just one number.");
        const e = read(noLetter(plain(thousands(t)))), v = exact(e), r = ratio(v); if (p.form) { const b = p.form(e); if (b) return cant(b); }
        if (less(v, Q(fracOf(p.lo))) <= 0 || less(v, Q(fracOf(p.hi))) >= 0) { const low = less(v, Q(fracOf(p.lo))) <= 0; return why("That is " + (p.form ? sciT(v) : show(v)) + (same(v, Q(fracOf(p.lo))) || same(v, Q(fracOf(p.hi))) ? ", which is one of the ends. It has to be in between." : ". It has to be " + (low ? "more than " + p.loT : "less than " + p.hiT) + ".")); }
        if (p.irr && r) { const w = bare(e.t === "neg" ? e.a : e), pi = Math.abs(Math.abs(float(v)) - Math.PI) < 0.003 && !some(e, (k) => k.t === "root"); return why("That's between them, but it's rational. " + (w.lit === "frac" || w.lit === "mixed" ? "It's a fraction of whole numbers." : r[1] > 9999n ? (w.t === "n" ? "Its decimal ends, so it can be written as a fraction." : "It can be written as a fraction.") : "It equals " + (r[1] === 1n ? show(v) : (r[0] < 0n ? "−" : "") + "{" + String(r[0]).replace("-", "") + "/" + r[1] + "}") + ".") + (pi ? " It's only close to π." : "")); } return { ok: true, on: { e: trim(e), raw: e, v: float(v), p } };
    },
    close(t, p) {
        const e = read(noLetter(plain(thousands(tidy(t).replace(/^\s*x\s*=/, ""))))); if (some(e, (k) => k.t === "root" || k.lit === "pi")) return cant("Leave out the root. Type a fraction or a decimal."); const a = exact(e), v = float(a), off = Math.abs(v - Math.sqrt(p.of));
        if (!(off < 0.1)) return why(v <= 0 ? "√" + p.of + " is more than 0." : show(a) + " squared is " + show(mulQ(a, a), p.of) + ", and √" + p.of + " squared is " + p.of + ". Go " + (v * v < p.of ? "higher" : "lower") + "."); return { ok: true, on: { e: trim(e), off } };
    },
    equation(t, p) {
        const q = sides(t, true); if (!hasX(q.l) && !hasX(q.r)) return cant("Your equation needs an x."); if (p.none || p.every) return count(q, p);
        const want = p.sols.map((n) => "x = " + N(n)).join(" and "); for (const x of p.sols) { const o = truth(q, x); if (!o.ok) return why(bothSay(o, N(x)) + onlyAt(q)); }
        const s = solve(q), gap = s.gaps.find((g) => g.ok), more = s.pts.find((r) => r.ok && !(r.q && p.sols.some((x) => same(Q(r.q), Q(fracOf(x)))))); if (gap && s.gaps.every((g) => g.ok) && s.pts.every((r) => r.ok || r.bad)) return why("That's true for " + (s.pts.some((r) => r.bad) ? "almost every" : "every") + " x, so " + want + (p.sols.length > 1 ? " aren't the only answers." : " isn't the only answer."));
        if (gap || more) return why("That works, but x = " + (gap ? saidX(gap.q) : saidX(more.q || more.v)).replace(/^about /, "") + (more && !gap && !more.q ? " (rounded)" : "") + " works too. The only " + (p.sols.length > 1 ? "answers" : "answer") + " should be " + want + ".");
        return p.need && !p.need(q) ? cant(p.needSay) : { ok: true, on: trim2(q.l, q.r) };
    },
    inequality(t, p) {
        const q = sides(t, false); if (!hasX(q.l) && !hasX(q.r)) return cant("Your inequality needs an x."); const says = (o) => (o.bad ? (o.bad === "zero" ? "to divide by 0" : "to take the root of a negative number") : show(o.l) + " " + q.op + " " + show(o.r) + ", which is " + (o.ok ? "true" : "false"));
        if (p.yes != null) { for (const [x, y] of [[p.yes, true], [p.no, false]]) { const o = truth(q, x); if (o.ok !== y) return why("When x is " + N(x) + ", yours says " + says(o) + ". So " + N(x) + (o.ok ? " is a solution, but it shouldn't be." : " isn't a solution, but it should be.")); } return { ok: true, on: trim2(q.l, q.r) }; }
        const w = (x) => OPS[p.op](less(Q(fracOf(x)), Q(fracOf(p.k)))), x = easy(p.k).find((n) => truth(q, n).ok !== w(n)); if (x != null) { const o = truth(q, x); return why("Try x = " + N(x) + ". Yours says " + says(o) + (w(x) ? ", but " + N(x) + " should be a solution." : ", but " + N(x) + " shouldn't be a solution.") + (easy(p.k).every((n) => n === p.k || truth({ ...q, op: FLIP[q.op] }, n).ok === w(n)) ? " Your sign points the wrong way." : "")); }
        const s = solve(q, [p.k]), off = s.pts.concat(s.gaps).find((r) => r.ok !== (r.q ? w(r.q) : OPS[p.op](r.v - p.k))); if (off) return why("It works close to " + N(p.k) + ", but try x = " + saidX(off.q || off.v) + ". That one " + (off.ok ? "works in yours and shouldn't." : "should work and doesn't in yours."));
        if ([trim(q.l), trim(q.r)].every((s) => !hasX(s) || s.t === "x")) return cant("That's the one you were given. Write one that has to be solved."); return { ok: true, on: trim2(q.l, q.r) };
    },
    same(t, p) {
        const g = read(p.given), e = read(timesX(thousands(oneSide(tidy(t), (k) => written(k) === written(g))))), name = p.show || p.given; if (!hasX(e)) return cant("Your expression needs an x.");
        const s = always(e, g); if (s.hole != null && !p.breaks) return cant("That's dividing by 0 when x is " + N(s.hole) + ". Write one that works for every x."); if (!s.ok && s.hole == null) { const miss = apart(e, g, name, p); if (miss) return why(miss); const x = [2, 1, 3, -1, 10].find((n) => { try { return !same(at(e, n), at(g, n)); } catch (z) { return false; } }), y = x == null ? s.x : x; return Array.isArray(y) || y === Math.round(y) ? why("When x is " + saidX(fracOf(y)) + ", yours is " + show(at(e, y)) + " and " + name + " is " + show(at(g, y)) + "." + powRule(e)) : why("That doesn't match " + name + " for every x."); }
        const o = trim(e); if (written(o) === written(trim(g))) return cant("That's still the one you were given. Write it a different way."); if (p.need && !p.need(e, o)) return cant(p.needSay); return { ok: true, on: shape(o) === shape(trim(g)) ? num(0) : o };
    },
    rule(t, p) {
        const s = ruleText(t); if (/y/i.test(s) && /=/.test(s)) return cant("Get y by itself first. Then type just the " + (p.word || "rule") + ", like 2x + 1."); if (/=/.test(s)) return cant("Type just the " + (p.word || "rule") + ", like 2x + 1."); const e = read(timesX(thousands(s))); if (!hasX(e)) return cant(p.line ? "That's a flat line. Write one with an x in it." : "Put an x in it."); let v = null; if (p.x != null) try { v = at(e, p.x); } catch (z) { if (z !== UNDEF && z !== NOROOT) throw z; return why("When x is " + N(p.x) + ", yours " + (z === UNDEF ? "is dividing by 0." : "takes the square root of a negative number.")); }
        if (v && !same(v, Q(fracOf(p.y)))) return why((p.miss ? p.miss(show(v, p.y), p.x === 0 ? val(e, 1) - val(e, 0) : null) : "Yours gives " + show(v, p.y) + " when x is " + N(p.x) + ", not " + N(p.y) + ".") + sq(e, p.x, p.y));
        const L = p.line || p.curve || p.notprop || p.slope != null ? lineOf(e) : null; if (L && L.hole != null) return cant("That's dividing by 0 when x is " + N(L.hole) + ". Write one that works for every x."); if (!L && (p.line || p.slope != null)) return why("That isn't a line. A line has no powers of x, no x inside bars and no dividing by x.");
        const m = L && Number(L.a[0]) / Number(L.a[1]), b = L && Number(L.b[0]) / Number(L.b[1]), still = L ? !L.a[0] : [1, 2, 3, -1, -7, 11].every((x, k, l) => { try { return same(at(e, x), at(e, l[0])); } catch (z) { return false; } }); if (still) return cant("Your x cancels out. Write one where x matters.");
        if (p.slope != null && !same(Q(L.a), Q(fracOf(p.slope)))) return why("Each time x goes up 1, yours goes " + (m > 0 ? "up " : "down ") + show(Q(L.a)).replace("−", "") + ". The slope should be " + N(p.slope) + "." + (near(m * p.slope, 1) ? " Yours is that number flipped over." : near(b, p.slope) ? " The slope is the number that multiplies x." : "")); if (p.curve && L) return why("That one is a line. Its graph has to bend.");
        if (p.notprop && L && !L.b[0]) return why("That one is proportional. It's a line through (0, 0)."); if (p.test) { const j = p.test({ m, b, L }); if (j) return j; } return { ok: true, on: Object.assign(noX(trim(e)), { m, b }) };
    },
    list(t, p) {
        const l = parts(t, p.want, false, p.pct); if (l.length !== p.want || l.some((x) => !x)) return cant(p.ask); const e = l.map((x) => read(noLetter(plain(x)))), v = e.map((k) => exact(k)), j = p.check(v, e); return j || { ok: true, on: listed(e, p) };
    },
};
/** What the ideas for a list look at: the numbers, the trees, and the first two as a point. */
const listed = (e, p) => { const T = e.map((k) => trim(k)), v = T.map((k) => val(k)); return { v, e: T, x: v[0], y: v[1], p }; };
/* An equation that should have no solution, or be true for every x. */
function count(q, p) {
    if (p.need && !p.need(q)) return cant(p.needSay); const s = solve(q);
    if (p.none && s.pts.concat(s.gaps).every((r) => r.ok)) return why("That's true for every number. With no solution, nothing works."); if (p.none) { const g = s.pts.filter((r) => r.ok).concat(s.gaps.filter((r) => r.ok))[0]; if (g) { const x = saidX(g.q || g.v), o = g.q ? truth(q, g.q) : null; return why("x = " + x.replace(/^about /, "") + (g.q ? "" : " (rounded)") + " works in yours" + (o && o.l ? ": both sides are " + show(o.l) : "") + "."); } return { ok: true, on: pared(p, q.l, q.r) }; }
    const near0 = [1, 2, 0, -1, 3].find((x) => { const o = truth(q, x); return !o.ok; }), off = near0 != null ? near0 : (s.gaps.concat(s.pts).find((r) => !r.ok) || {}).q; if (off != null) return why(bothSay(truth(q, off), saidX(fracOf(off))) + onlyAt(q)); if (s.pts.some((r) => !r.ok)) return cant(TALK.hard); return { ok: true, on: pared(p, q.l, q.r) };
}

/* ---------- the prompts: q (what it asks), how it is judged, and ex: answers that work, from a simple one down to a deep one ---------- */
const nums = "()+-×÷/^.", eqk = "x=()+-×÷/^.", exk = "x()+-×÷/.", VAL = [I.mult, I.pow, I.negp, I.subn, I.frac, I.group, I.mix], r2 = (v) => Math.round(v * 100) / 100, half = "{1/2}";
/* A rule through (x, y): one, two and three ideas, and the works. */
const rules = (x, y) => [lin(1, y - x), lin(2, y - 2 * x), "−2(x + 1)" + sg0(y + 2 * x + 2), "−" + half + "(x + 2)" + sg0(y + x / 2 + 1)], bends = (x, y) => ["x^2" + sg0(y - x * x), "−x^2 + " + half + "x" + sg0(y + x * x - x / 2)];
const pick2 = (r, l, f) => { const a = r.pick(l); return [a, r.pick(l.filter((b) => f(a, b)))]; };
const FLIP = { "<": ">", ">": "<", "≤": "≥", "≥": "≤" }, gcdN = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; }, ends2 = (p) => [p.lo, p.hi].map((v) => (Array.isArray(v) ? Number(v[0]) / Number(v[1]) : v));
/* The number out in front of a group: 6 in 6(2x + 3), −1 in −(x + 2). */
const outer = (e) => { let c = 1; const f = (k, inv) => { if (k.t === "neg" && !k.sub) { c = -c; f(k.a, inv); } else if (times(k)) { f(k.a, inv); f(k.b, k.t === "÷" ? !inv : inv); } else if (!hasX(k)) c *= inv ? 1 / val(k) : val(k); }; f(e, false); return c; };
/* 4 × 10^5 as [4, 5], or null when it isn't written that way. */
const sciOf = (e) => { e = bare(e); if (e.t !== "×") return null; let [a, b] = [bare(e.a), bare(e.b)]; if (a.t === "^") [a, b] = [b, a]; return a.t === "n" && a.lit !== "div" && a.v >= 1 && a.v < 10 && b.t === "^" && bare(b.a).t === "n" && bare(b.a).v === 10 ? [a.v, b.b.v] : null; };
/* A power of 10 or 100, with its exponent. */
const tenP = (k) => k.t === "^" && k.b.v !== 0 && !hasX(k.a) && /^10+$/.test(String(val(k.a)));
/* The highest power of x once both sides are together. */
const tops = (q) => { try { const c = { sg: [1, 1, 1], u: [], holes: [] }, l = exact(q.l, c), r = exact(q.r, c); let n = 0; addS(mulS(l.n, r.d), mulS(r.n, l.d), -1n).forEach((t) => { n = Math.max(n, t.i); }); return n; } catch (e) { return 0; } };
const bars = (q) => either((e) => some(e, (k) => k.t === "abs" && hasX(k.a)))(q), xOut = (e) => e.t === "x" || (e.t !== "abs" && kids(e).some(xOut));
/* −4/6 as −2/3, and 6/3 as 2. */
const over = (n, d) => { const g = gcdN(n, d), s = n * d < 0 ? "−" : ""; n = Math.abs(n) / g; d = Math.abs(d) / g; return s + n + (d > 1 ? "/" + d : ""); };
/* A point on y = mx + b. not: the x of a point they were given. */
const onLine = (m, b, not) => ({ ask: "Type a point like (2, 5).", check: ([x, y]) => { const w = addQ(mulQ(x, Q(fracOf(m))), Q(fracOf(b))); return !same(y, w) ? why("When x is " + show(x) + ", y is " + show(w) + ", not " + show(y, float(w)) + "." + (same(x, addQ(mulQ(y, Q(fracOf(m))), Q(fracOf(b)))) ? " Check the order: x comes first." : "")) : not != null && same(x, Q(fracOf(not))) ? cant("That's the point you were given. Type a different one.") : null; } });
const pts3 = (r) => { const a = r.int(0, 2), xs = [-r.int(2, 5), a, a + r.int(1, 3)], ys = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]); return xs.map((x, i) => [x, ys[i]]); }, ptsT = (p) => { const t = p.map(([x, y]) => "(" + N(x) + ", " + N(y) + ")"); return t[0] + ", " + t[1] + " and " + t[2]; };
/* Money, to the cent. A price that rounds to the right cent is the right price. */
const cash = (a) => { const v = float(a), t = v.toFixed(2); return (Math.abs(v - +t) < 1e-9 ? "$" : "about $") + (+t % 1 ? t : String(+t)); };
/* Three sides: null when they make a right triangle. */
const rightT = (v) => { const s = v.slice().sort(less); if (sgn(s[0]) <= 0) return why("Side lengths have to be more than 0."); const [a, b, c] = s.map((x) => mulQ(x, x)), t = addQ(a, b); return same(t, c) ? null : why(s.every(ratio) ? show(s[0]) + "² + " + show(s[1]) + "² is " + show(t, float(c)) + ", but " + show(s[2]) + "² is " + show(c) + "." + (Math.abs(float(t) / float(c) - 1) < 0.01 && !s.every((x) => ratio(x)[1] === 1n) ? " Close, but it has to be exact. A square root can be." : "") : "The two shorter sides squared add up to " + show(t, float(c)) + ", but the longest side squared is " + show(c) + "."); };
const rooted = (e) => some(e, (k) => k.t === "root") && !ratio(exact(e)), like345 = (o, want) => { if (o.v.length < want || o.v.some((v) => !(v > 0))) return true; const s = sorted(o); return near(s[0] * 4, s[1] * 3) && near(s[0] * 5, s[2] * 3); };
const divides = (e) => some(e, (k) => k.t === "÷" || k.lit === "div" || k.lit === "frac"), frac1 = (e) => some(e, (k) => k.lit === "frac" || k.lit === "mixed"), sorted = (o) => o.v.concat(o.p.side ? [o.p.side] : []).sort((a, b) => a - b);
const KINDS = [
    /* ----- numbers ----- */
    { id: "make", stds: ["7.4", "7.5"], name: "Make the number", type: "value", keys: nums, base: 15, ideas: VAL, make(r, std) { const n = r.pick([-6, -7, -8, -9, -10, -11, -12, -13, -14, -15, -16, -18, -20, -24].concat(std === "7.5" ? [-1.5, -2.5, -3.5, -4.5, -5.5, -7.5, -9.5] : [])); return { n, dec: n % 1 !== 0, q: "Write an expression that equals " + N(n) + ".", ex: ["0 − " + N(-n), N(n / 2) + " × 2", "(−2)^3" + sg0(n + 8), "−" + half + " × (" + N(-2 * n - 4) + " + 4)"] }; } },
    { id: "start", stds: ["7.4", "7.5", "7.8"], name: "From here to there", type: "value", keys: nums, base: 15, ideas: VAL, make(r) {
        const c = r.int(0, 2), [a, b] = c === 0 ? pick2(r, [-12, -15, -18, -20, -24, -30, -36, -40, -45], (x, y) => Math.abs(x - y) >= 6) : c === 1 ? pick2(r, [-9, -7, -6, -5, -4, -2, 3, 5, 6, 8, 11], (x, y) => x * y < 0) : pick2(r, [-25, -20, -18, -15, -12, 10, 14, 16, 22, 30], (x, y) => x * y < 0), d = b - a, S = N(a), t = a < 0 ? "-" + -a : String(a);
        return { n: b, q: (c === 0 ? "A diver goes from " + S + " feet to " + N(b) + " feet." : c === 1 ? "The temperature goes from " + S + "° to " + N(b) + "°." : "A bank account goes from " + S + " dollars to " + N(b) + " dollars.") + " Write an expression that starts with " + S + " and equals " + N(b) + ".",
            need: (e, o, s) => new RegExp("^\\(?" + t + "\\)?(?![\\d.])").test(s.replace(/\s/g, "")), needSay: "Start with " + S + ", then show what happens to it.", ex: [S + signed(d), S + (d < 0 ? " − 2 × " : " + 2 × ") + N(Math.abs(d) / 2), S + " − 3 × " + par(-d / 3 === r2(-d / 3) ? -d / 3 : 2) + (-d / 3 === r2(-d / 3) ? "" : sg0(d + 6)), S + " + (−2)^3" + sg0(d + 8), S + " − " + half + " × (" + N(-2 * d - 4) + " + 4)"] };
    } },
    { id: "sub", stds: ["7.4"], name: "Make it by subtracting", type: "value", keys: nums, base: 15, make(r) { const n = r.pick([-9, -8, -7, -6, -5, -4, -3, -2, 1, 2]); return { n, q: "Write a subtraction expression that equals " + N(n) + ".", need: (e) => some(e, (k) => k.t === "neg" && !!k.sub && Math.abs(val(k.a)) > EPS), needSay: "This one has to subtract, and taking away 0 doesn't count.", ex: [N(n + 5) + " − 5", N(n - 6) + " − (−6)", N(n - 2.5) + " − (−2.5)", N(n - 12) + " − 4 × (−3)"] }; },
        ideas: [pay(I.subn, 30), idea("ssn", 20, "start below 0", "a negative to start with", "start with a negative", (e) => { while (e.t === "+") e = e.a; return isNeg(e) || (times(e) && val(e) < 0); }), pay(I.frac, 25), pay(I.mult, 20)] },
    { id: "div", stds: ["7.4", "7.5"], name: "Make it by dividing", type: "value", keys: nums, base: 15, ideas: [I.pow, I.negp, I.subn, I.frac, I.group, I.mix], make(r, std) { const n = r.pick([-2, -3, -4, -5, -6, -7, -8, -9].concat(std === "7.5" ? [-0.5, -1.5, -2.5, -3.5, 0.5, 1.5] : [])); return { n, dec: n % 1 !== 0, q: "Write an expression with division that equals " + N(n) + ".", need: (e, o) => divides(o) || some(e, (k) => k.t === "÷" && near(val(k.b), -1)), needSay: "This one has to use division, by a number other than 1.", ex: [N(n * 2) + " ÷ 2", "(" + N(3 * n - 2) + " + 2) ÷ 3", "(−2)^3 ÷ 8" + sg0(n + 1), "(" + N(-n / 2 - 1) + " + 1) ÷ (−" + half + ")"] }; } },
    { id: "gap", stds: ["7.4", "7.8"], name: "A number in between", type: "between", keys: "/.-", base: 15, make(r, std) {
        const [a, b, c, d] = r.pick([[1, 3, 1, 2], [1, 4, 1, 3], [2, 5, 1, 2], [1, 2, 3, 5], [2, 3, 3, 4], [3, 4, 4, 5], [1, 5, 1, 4], [3, 5, 2, 3], [1, 3, 2, 5], [3, 8, 1, 2]]), s = r.sign(), ends = (y) => [2, 4, 5, 8, 10].includes(y), f = (x, y, as) => (as ? N(s * x / y) : (s < 0 ? "−" : "") + "{" + x + "/" + y + "}"), one = std === "7.8", A = [a, b, one && ends(b)], C = [c, d, one && ends(d) && !ends(b)], lo = s > 0 ? A : C, hi = s > 0 ? C : A, m = (a / b + c / d) / 2;
        const of = ([x, y]) => [big(s * x), big(y)], near1 = 199 * a * d + b * c, w = 200 * b * d, mid = [2, 3].map((k) => +m.toFixed(k)).find((x) => x > a / b && x < c / d);
        return { lo: of(lo), hi: of(hi), loT: f(...lo), hiT: f(...hi), q: "Type a number between " + f(...lo) + " and " + f(...hi) + ".", ex: [N(s * mid), over(s * (3 * a * d + b * c), 4 * b * d), over(s * near1, w)] };
    }, ideas: [idea("gfrac", 25, "fraction", "a fraction", "write it as a fraction", (o) => frac1(o.e)), idea("gmid", 10, "far from middle", "a number away from the middle", "pick one farther from the middle", (o) => { const [a, b] = ends2(o.p); return Math.abs(o.v - (a + b) / 2) > (b - a) * 0.15; }), idea("gend", 30, "near an end", "a number within 0.01 of one end", "get within 0.01 of one end", (o) => ends2(o.p).some((x) => Math.abs(o.v - x) < 0.01), { over: ["gmid"] }), idea("gvery", 20, "even nearer", "a number within 0.001 of one end", "get within 0.001 of one end", (o) => ends2(o.p).some((x) => Math.abs(o.v - x) < 0.001), { over: ["gmid", "gend"], after: "gend" })] },
    { id: "apart", stds: ["7.4"], name: "How far apart", type: "list", want: 2, keys: ",.-/", base: 15, make(r) { const d = r.pick([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]); return { ask: "Type two numbers with a comma between them, like 1, 4.", q: "Type two numbers that are " + N(d) + " apart on the number line. Put a comma between them.", check: ([a, b]) => { const g = addQ(a, b, -1n), f = less(a, b) < 0 ? { n: addS(new Map(), g.n, -1n), d: g.d } : g; return same(f, Q(fracOf(d))) ? null : why(show(a) + " and " + show(b) + " are " + show(f, d) + " apart, not " + N(d) + "."); }, ex: ["1, " + N(1 + d), "−1, " + N(-1 - d), "−2, " + N(d - 2), "−0.5, " + N(d - 0.5), "−1/3, " + (3 * d - 1) + "/3"] }; },
        ideas: [idea("aneg", 25, "a negative", "a negative number", "use a negative number", (o) => o.v.some((v) => v < 0)), idea("across", 25, "across zero", "numbers on both sides of 0", "put one on each side of 0", (o) => o.x * o.y < 0, { over: ["aneg"] }), idea("afr", 20, "fraction", FR, uFR, (o) => o.v.some((v) => !Number.isInteger(v))), rep3("afr")] },
    { id: "pair", stds: ["7.4"], name: "Two numbers, one product", type: "list", want: 2, keys: ",.-/", base: 15, make(r) { const n = r.pick([6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 30, 36, 40]); return { top: n, ask: "Type two numbers with a comma between them, like 2, 5.", q: "Type two numbers that multiply to " + n + ". Put a comma between them.", check: ([a, b]) => { const g = mulQ(a, b); return same(g, Q([big(n), 1n])) ? null : why(show(a) + " × " + (sgn(b) < 0 ? "(" + show(b) + ")" : show(b)) + " is " + show(g, n) + ", not " + n + "."); }, ex: ["2, " + n / 2, "−2, −" + n / 2, "−0.5, −" + 2 * n, "−1/3, −" + 3 * n] }; },
        ideas: [idea("two", 25, "two negatives", "two negatives", "use two negatives", (o) => o.x < 0 && o.y < 0), idea("pfr", 30, "fraction", "a fraction or decimal", "use a fraction or decimal", (o) => o.v.some((v) => !Number.isInteger(v))), rep3("pfr"), idea("past", 15, "past the total", (o) => (o.v.some((v) => v > o.p.top) ? "a number bigger than " + o.p.top : "a number less than −" + o.p.top), (p) => "go past " + p.top + " or below −" + p.top, (o) => o.v.some((v) => Math.abs(v) > o.p.top))] },
    { id: "pct", stds: ["7.3"], name: "Before the percent", type: "list", want: 2, pct: true, keys: ",.%", base: 15, make(r) {
        const up = r.next() < 0.5, n = r.pick(up ? [12, 18, 24, 30, 36, 42, 48, 60] : [12, 15, 18, 24, 27, 30, 36, 45, 60]), m = (p) => (up ? 1 + p / 100 : 1 - p / 100);
        return { ask: "Type the percent, a comma, then the starting price, like 10, 40.", q: up ? "After a tip, a meal costs $" + n + ". Type the percent of the tip, a comma, then the price before the tip." : "After a discount, a game costs $" + n + ". Type the percent off, a comma, then the price before the discount.",
            check: ([a, b]) => {
                if (sgn(a) <= 0 || sgn(b) <= 0) return why("Use numbers more than 0."); if (!up && less(a, Q([100n, 1n])) >= 0) return why("Taking off 100% or more leaves nothing to pay.");
                const cost = (x, y) => { const part = mulQ(mulQ(x, y), Q([1n, 100n])); return { part, g: addQ(y, part, up ? 1n : -1n) }; }, hits = (x, y) => Math.abs(float(cost(x, y).g) - n) < 0.005, { part, g } = cost(a, b);
                return hits(a, b) ? null : why(show(a) + "% of " + cash(b) + " is " + cash(part) + ", so it would cost " + cash(g) + ", not $" + n + "." + (hits(b, a) ? " Check the order: the percent comes first." : ""));
            }, ex: [up ? "20, " + N(n / m(20)) : "50, " + 2 * n, up ? "50, " + N(n / 1.5) : "25, " + N(n / 0.75), up ? "25, " + N(n / 1.25) : "4, " + N(n / 0.96), up ? "4, " + N(n / 1.04) : "37.5, " + N(n / 0.625)].filter((x) => +(+x.split(", ")[1]).toFixed(3) === +x.split(", ")[1]) };
    }, ideas: [idea("pp", 20, "not half", "a percent that isn't 50 or 100", "skip 50% and 100%", (o) => o.x !== 50 && o.x !== 100), idea("pten", 30, "unusual percent", "a percent that isn't a multiple of 10", "use a percent like 15 or 8", (o) => isFinite(o.x) && !Number.isInteger(o.x / 10), { over: ["pp"] }), idea("pdec", 35, "decimal", "a decimal", "use a decimal", (o) => o.v.some((v) => isFinite(v) && !Number.isInteger(v)))] },
    { id: "irr", stds: ["8.1", "8.2"], name: "An irrational number", type: "between", keys: "√()+-×÷/π.", base: 20, make(r) { const a = r.int(2, 9), s = r.sign(), lo = s > 0 ? a : -a - 1, m = s > 0 ? "" : "−"; return { irr: true, lo, hi: lo + 1, loT: N(lo), hiT: N(lo + 1), q: "Type an irrational number between " + N(lo) + " and " + N(lo + 1) + ".", ex: [m + "√" + (a * a + 1), m + "√2 " + (m || "+") + " " + (a - 1), m + "π × 0.5 " + (m || "+") + " " + (a - 1)] }; },
        ideas: [idea("iop", 35, "an operation", (o) => { const l = [["root", "a root"], ["pi", "π"]].filter(([k]) => some(o.e, (j) => j.t === k || j.lit === k)); return "an operation with " + l.map((x) => x[1]).join(" and "); }, "add a number to it", (o) => some(o.e, (k) => ["+", "×", "÷"].includes(k.t) && some(k, (j) => j.t === "root" || j.lit === "pi")), { over: ["ipi"] }), idea("ipi", 30, "π", "π", "use π", (o) => some(o.e, (k) => k.lit === "pi")), idea("iin", 25, "fraction", "a fraction or decimal", "use a fraction or decimal", (o) => some(o.e, crumb))] },
    { id: "close", stds: ["8.2"], name: "Close to a root", type: "close", keys: "/.", base: 15, make(r) { const of = r.pick([2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 22, 23, 24, 26, 27, 28, 29, 30, 33, 35, 38, 40, 42, 45, 47, 50, 53, 55, 60, 65, 70, 75, 80, 85, 90, 95]), v = Math.sqrt(of); let d = 2; while (Math.abs(Math.round(v * d) / d - v) >= 0.0009 || Math.round(v * d) % d === 0) d++;
        return Math.abs(+v.toFixed(1) - v) < 0.01 ? null : { of, q: "Type a fraction or decimal close to √" + of + ". Within 0.1 counts, and closer is deeper.", ex: [N(+v.toFixed(1)), N(+v.toFixed(2)), N(+v.toFixed(3)), Math.round(v * d) + "/" + d] }; },
        ideas: [idea("c2", 30, "within 0.01", (o, p) => "a number within 0.01 of √" + p.of, "get within 0.01", (o) => o.off < 0.01, { late: true }), idea("c3", 30, "within 0.001", (o, p) => "a number within 0.001 of √" + p.of, "get within 0.001", (o) => o.off < 0.001, { late: true, over: ["c2"], after: "c2" }), idea("cfr", 25, "fraction", "a fraction", "write it as a fraction", (o) => frac1(o.e))] },
    { id: "rootv", stds: ["8.4"], name: "Make it with a root", type: "value", keys: "√()+-×÷/^.", base: 15, make(r) { const n = r.int(3, 15), h = n - 0.5; return { n, q: "Write an expression with a square root that equals " + n + ".", need: (e, o) => some(o, (k) => k.t === "root"), needSay: "This one needs a square root that changes the number, like √9.", ex: ["√" + n * n, "√" + (n - 1) ** 2 + " + 1", "√" + (n - 2) ** 2 + " + √4", "√0.25 + √(" + N(h * h - 2) + " + 2)"] }; },
        ideas: [idea("rop", 20, "root plus more", "an operation with the root", "add a number to the root", (e) => some(e, (k) => ["+", "×", "÷", "neg"].includes(k.t) && some(k, (j) => j.t === "root"))), idea("rin", 20, "math under √", "an operation inside the root", "do some math inside the root", (e) => some(e, (k) => k.t === "root" && some(k.a, isOp))), idea("rtwo", 20, "two roots", "more than one square root", "use two square roots", (e) => all(e, (k) => k.t === "root").length > 1), idea("rfr", 25, "fraction", "a fraction or decimal", "use a fraction or decimal", I.frac.on)] },
    { id: "sci", stds: ["8.6"], name: "Powers of 10", type: "value", keys: "()×÷^-+.", base: 15, make(r) { const a = r.pick([4, 6, 8]), k = r.pick([4, 5, 6, 7, -4, -5, -6]), T = a + " × " + ten(k); return { n: +(a + "e" + k), up: k > 0, show: T, q: "Write an expression with powers of 10 that equals " + T + ". (Not that one.)", need: (e, o) => some(o, tenP) && shape(o) !== shape(read(T)), needSay: "Use powers of 10 with exponents, but not " + T + " itself.", ex: [a * 10 + " × " + ten(k - 1), "(2 × 10^2) × (" + a / 2 + " × " + ten(k - 2) + ")", "(" + a / 2 + " × " + ten(k + 3) + ") ÷ (5 × 10^2)", k > 0 ? "(" + a / 2 + " × " + ten(k + 4) + ") × (2 × 10^(−4))" : "(" + a / 2 + " × " + ten(k - 3) + ") × (2 × 10^3)"] }; },
        ideas: [idea("s2", 30, "two powers", "more than one power of 10", "use two powers of 10", (e) => all(e, tenP).length > 1), idea("sdiv", 25, "divide", "division", "divide", (e) => some(e, (k) => k.t === "÷")), idea("sneg", 30, "negative exponent", "a negative exponent", "use a negative exponent", (e) => some(e, (k) => k.t === "^" && k.b.v < 0), { if: (p) => p.up }), idea("sdec", 15, "decimal in front", "a decimal in front", "use a decimal in front", I.frac.on), idea("sadd", 20, "add or subtract", addT, "add or subtract", (e) => some(e, (k) => k.t === "+"))] },
    { id: "scib", stds: ["8.5"], name: "In scientific notation", type: "between", keys: "×^.()-", base: 15, make(r) { const k = r.pick([3, 4, 5, 6, 7, 8, -4, -5, -6, -7]), a = r.int(2, 8), b = r.int(2, 6), lo = +(a + "e" + k), hi = +(b + "e" + (k + 1)); return { lo, hi, k, loT: a + " × " + ten(k), hiT: b + " × " + ten(k + 1), form: (e) => (sciOf(e) ? "" : "Write it in scientific notation, like " + (k > 0 ? "3 × 10^4" : "3 × 10^(−4)") + ". The number in front is at least 1 and less than 10."), q: "Type a number in scientific notation between " + a + " × " + ten(k) + " and " + b + " × " + ten(k + 1) + ".", ex: [a + 1 + " × " + ten(k), a + ".5 × " + ten(k), "1.5 × " + ten(k + 1), N(b - 0.001) + " × " + ten(k + 1)] }; },
        ideas: [idea("sbdec", 25, "decimal in front", "a decimal in front", "use a decimal in front", (o) => { const s = sciOf(o.raw); return !!s && !Number.isInteger(s[0]); }), idea("sbpow", 20, "the bigger power", "the bigger power of 10", "use the bigger power of 10", (o) => { const s = sciOf(o.raw); return !!s && s[1] === o.p.k + 1; }), idea("sbend", 25, "near an end", "a number within 1% of one end", "get within 1% of one end", (o) => ends2(o.p).some((x) => Math.abs(o.v - x) < 0.01 * Math.abs(x))), idea("sbvery", 15, "even nearer", "a number within 0.1% of one end", "get within 0.1% of one end", (o) => ends2(o.p).some((x) => Math.abs(o.v - x) < 0.001 * Math.abs(x)), { over: ["sbend"], after: "sbend" })] },
    { id: "powx", stds: ["8.3"], name: "Exponent rules", type: "same", keys: "x()×÷^-", base: 15, ideas: PW, make(r) { const n = r.pick([4, 6, 8, 9, 10, 12, 14, -2, -3, -4]), T = n < 0 ? "x^(" + N(n) + ")" : "x^" + n, f = n % 2 ? 3 : 2; return { breaks: true, given: "x^(" + n + ")", show: T, q: "Write " + T + " a different way, with exponents.", need: (e) => some(e, (k) => k.t === "^"), needSay: "Use at least one exponent.", ex: n > 0 ? ["x^2 × x^" + (n - 2), "(x^" + n / f + ")^" + f, "(x^" + (n + 2) + ")^2 ÷ x^" + (n + 4), "(x^(−2))^3 × x^" + (n + 6)] : ["x^2 ÷ x^" + (2 - n), "(x^(−1))^" + -n, "(x^(−2))^3 × x^" + (n + 6)] }; } },
    { id: "pown", stds: ["8.3"], name: "Same number, new power", type: "value", keys: "()×÷^-+.", base: 15, make(r) { const [b, k] = r.pick([[2, 6], [3, 4], [2, 4], [2, 8], [2, 5], [3, 5], [2, 7], [3, 6], [2, 9], [5, 4], [10, 4], [10, 6]]), f = [2, 3].find((x) => k % x === 0), T = b + "^" + k; return { n: b ** k, b, q: "Write an expression with exponents that equals " + T + ".", show: T, need: (e, o) => some(e, (j) => j.t === "^") && shape(o) !== shape(read(T)), needSay: "Use exponents, but not " + T + " itself.", ex: [b + "^2 × " + b + "^" + (k - 2), f ? "(" + b + "^" + k / f + ")^" + f : b + "^" + (k + 2) + " ÷ " + b + "^2", "(" + b + "^" + k + ")^2 ÷ " + b + "^" + k, "(" + b + "^" + k + ")^2 × " + b + "^(−" + k + ")"] }; },
        ideas: [...PW, idea("wb", 20, "another base", "a different base", "use a different base", (e, p) => some(e, (k) => k.t === "^" && bare(k.a).t === "n" && ![1, p.b].includes(bare(k.a).v))), idea("wa", 25, "add powers", (e) => (some(e, (k) => addPow(k) && !k.b.sub) ? "a sum of powers" : "a difference of powers"), "add two powers", (e) => some(e, addPow)), idea("wz", 20, "negative base", "a negative base", "raise a negative to a power", (e) => some(e, (k) => k.t === "^" && isNeg(k.a)))] },
    /* ----- expressions ----- */
    { id: "equiv", stds: ["7.6", "Alg I.5"], name: "Another way to write it", type: "same", keys: exk, base: 15, make(r) { const g = r.pick([2, 3, 4, 5, 6, 2.5, 1.5, 0.5]), a = r.int(1, 4), b = g % 1 ? 2 * r.signed(1, 4) : r.signed(1, 7), A = g * a, B = g * b; return A <= 1 ? null : { dec: g % 1 !== 0, given: lin(A, B), q: "Write an expression that is equal to " + lin(A, B) + ", a different way.", ex: [lin(A - 1, 0) + " + x" + signed(B), g + "(" + lin(a, b) + ")", "−" + half + "(" + lin(-2 * A, -2 * B) + ")"] }; },
        ideas: [idea("qgr", 30, "parentheses", "a group in parentheses", "use parentheses", (e) => some(e, (k) => times(k) && (isSum(k.a) || isSum(k.b)))), idea("qsp", 15, "split x terms", "like terms to combine", "split the x term", (e) => all(e, (k) => k.t === "x").length > 1), idea("qneg", 25, "negative multiplier", "a negative multiplier", "multiply by a negative", (e) => negX(e) || I.negp.on(e)), idea("qfr", 25, "fraction", "a fraction or decimal", "use a fraction or decimal", I.frac.on, { if: I.frac.if }), idea("qtwo", 15, "two groups", "more than one group", "use two sets of parentheses", (e) => all(e, (k) => times(k) && (isSum(k.a) || isSum(k.b))).length > 1)] },
    { id: "fact", stds: ["7.6"], name: "Pull out a factor", type: "same", keys: exk, base: 15, make(r) { const g = r.pick([4, 6, 8, 9, 10, 12]), f = [2, 3].find((x) => g % x === 0); let a = r.int(1, 4), b = r.signed(1, 7); while (gcdN(a, b) > 1 || Math.abs(b) === 1) { a = r.int(1, 4); b = r.signed(2, 7); } const A = g * a, B = g * b; return { given: lin(A, B), g, q: "Write " + lin(A, B) + " as a number times a group in parentheses.", need: (e, o) => { const flip = o.t === "neg"; if (flip) o = o.a; return (flip && isSum(o)) || (times(o) && [o.a, o.b].some((k) => isSum(k) && hasX(k))); }, needSay: "Write it as a number times a group, like 2(3x + 5).", ex: [f + "(" + lin(A / f, B / f) + ")", g + "(" + lin(a, b) + ")", "−" + g + "(" + lin(-a, -b) + ")", "−" + half + "(" + lin(-2 * A, -2 * B) + ")"] }; },
        ideas: [idea("fgcf", 35, "biggest factor", "the greatest common factor", "pull out the greatest common factor", (e, p) => near(Math.abs(outer(e)), p.g), { late: true, vs: "ffr" }), idea("fneg", 35, "negative factor", "a negative factor", "pull out a negative", (e) => outer(e) < 0), idea("ffr", 35, "fraction", "a fraction or decimal", "use a fraction or decimal", I.frac.on, { vs: "fgcf" }), idea("fsp", 15, "like terms inside", "like terms in the group", "split the x term in the group", (e) => all(e, (k) => k.t === "x").length > 1)] },
    { id: "ctx", stds: ["7.7"], name: "Two ways to say it", type: "same", keys: exk, base: 15, make(r) {
        const c = r.int(0, 3), neg2 = (a, b) => "−" + half + "(" + a + b + ")"; if (c === 0) { const t = r.pick([4, 5, 6, 8, 9, 10, 15, 20]) / 100; return { one: true, given: "x + " + t + "x", q: "Shoes cost x dollars plus " + N(t * 100) + "% tax. The total is x + " + t + "x. Write the total a different way.", ex: [N(1 + t) + "x", "x(1 + " + t + ")", neg2("−2x", " − " + N(2 * t) + "x")] }; }
        if (c === 1) { const t = r.pick([10, 15, 20, 25, 30, 35, 40]) / 100; return { one: true, given: "x − " + t + "x", q: "A game costs x dollars and is " + N(t * 100) + "% off. The price is x − " + t + "x. Write the price a different way.", ex: [N(1 - t) + "x", "x(1 − " + t + ")", neg2("−2x", " + " + N(2 * t) + "x")] }; }
        if (c === 2) { const w = r.int(3, 12); return { given: "2x + " + 2 * w, q: "A rectangle is x feet long and " + w + " feet wide. Its perimeter is 2x + " + 2 * w + " feet. Write the perimeter a different way.", ex: ["x + x + " + 2 * w, "2(x + " + w + ")", neg2("−4x", " − " + 4 * w)] }; }
        const [a, b] = pick2(r, [2, 3, 4, 5, 6, 7], (x, y) => x !== y); return { one: true, given: a + "x + " + b + "x", q: "Each of x bags has " + a + " red marbles and " + b + " blue ones. That's " + a + "x + " + b + "x marbles. Write the total a different way.", ex: [a + b + "x", "x(" + a + " + " + b + ")", neg2("−" + 2 * a + "x", " − " + 2 * b + "x")] };
    }, ideas: [idea("qone", 20, "one x term", "one x term", "combine it into one x term", (e) => all(e, (k) => k.t === "x").length === 1, { if: (p) => p.one }), idea("qgr", 30, "parentheses", "a group in parentheses", "use parentheses", (e) => some(e, (k) => times(k) && (isSum(k.a) || isSum(k.b)))), idea("qsp", 15, "split x terms", "like terms to combine", "split the x term", (e) => all(e, (k) => k.t === "x").length > 1, { if: (p) => !p.one }), idea("qneg", 25, "negative multiplier", "a negative multiplier", "multiply by a negative", (e) => negX(e) || I.negp.on(e)), idea("qfrc", 25, "fraction", "a fraction", "use a fraction", frac1)] },
    { id: "when", stds: ["7.9"], name: "An expression that fits", type: "rule", keys: "x()+-×÷/^.", base: 15, ideas: anyRule, make(r) { const x = r.pick([-5, -4, -3, -2, 2, 3, 4, 5, 6]), y = r.signed(1, 12); return { word: "expression", x, y, q: "Write an expression with x that equals " + N(y) + " when x is " + N(x) + ".", ex: rules(x, y).slice(0, 3).concat(bends(x, y)) }; } },
    /* ----- equations and inequalities ----- */
    { id: "eqn", stds: ["7.9", "8.11", "Alg I.11"], name: "An equation with this solution", type: "equation", keys: eqk, base: 15, ideas: eqIdeas, make(r, std) { const k = r.signed(2, 9) / (std !== "7.9" && r.next() < 0.3 ? 2 : 1); return { alg: std === "Alg I.11", sols: [k], dec: k % 1 !== 0, q: "Write an equation whose only solution is x = " + N(k) + ".", ex: ["x + 4 = " + N(k + 4), "2x + 3 = " + N(2 * k + 3), "3(x − 1) = 2x" + sg0(k - 3), "−2(x + 1) = " + half + "x" + sg0(-2.5 * k - 2)] }; } },
    { id: "ineq", stds: ["7.9", "Alg I.11"], name: "An inequality with these solutions", type: "inequality", keys: "x<>≤≥()+-×÷/.", base: 15, ideas: [...flatLine.slice(0, 2), EQ.both, ...flatLine.slice(2)], make(r) { const k = r.signed(1, 9), op = r.pick(["<", ">", "≤", "≥"]), fl = FLIP[op]; return { k, op, q: "Write an inequality whose solution is x " + op + " " + N(k) + ". (Not that one.)", ex: ["x + 2 " + op + " " + N(k + 2), "2x + 1 " + op + " " + N(2 * k + 1), "−2(x + 1) " + fl + " " + N(-2 * k - 2), "−3(x − 1) " + fl + " −x" + sg0(-2 * k + 3)] }; } },
    { id: "split", stds: ["7.9", "Alg I.11"], name: "In or out", type: "inequality", keys: "x<>≤≥()+-×÷/.", base: 15, ideas: [...flatLine.slice(0, 2), EQ.both, ...flatLine.slice(2)], make(r) { const yes = r.int(-6, 8), no = yes + r.signed(2, 5), m = yes > no ? no + 1 : no - 1, op = yes > no ? ">" : "<", fl = FLIP[op]; return { yes, no, q: "Write an inequality where " + N(yes) + " is a solution but " + N(no) + " is not.", ex: ["x " + op + " " + N(m), "2x + 1 " + op + " " + N(2 * m + 1), "−2(x + 1) " + fl + " " + N(-2 * m - 2), "−3(x − 1) " + fl + " −x" + sg0(-2 * m + 3)] }; } },
    { id: "nosol", stds: ["8.11"], name: "None or all", type: "equation", keys: eqk, base: 15, ideas: flatLine, make(r) {
        const a = r.int(2, 6), b = r.int(2, 9), c = b + r.int(1, 6), d = b + r.int(1, 5), one = r.next() < 0.5, put = r.next() < 0.8, more = put ? { q: "Write an equation with x that " + (one ? "has no solution" : "is true for every number") + ". Put the number " + b + " in it.", need: (q) => [q.l, q.r].some((e) => some(e, (k) => k.t === "n" && near(k.v, b))), needSay: "Put the number " + b + " in it somewhere." } : { q: "Write an equation with x that " + (one ? "has no solution." : "is true for every number.") };
        return one ? { none: true, ...more, ex: ["x + " + b + " = x + " + c, a + "x + " + b + " = " + a + "x − " + c, a + "(x + " + b + ") = " + a + "x + " + (a * b + c), "−" + half + "(" + 2 * a + "x − " + 2 * d + ") = −" + a + "x + " + b] } : { every: true, ...more, ex: ["x + " + b + " = " + b + " + x", a + "x + x + " + b + " = " + (a + 1) + "x + " + b, a + "(x + " + b + ") = " + a + "x + " + a * b, "−" + half + "(" + 2 * a + "x − " + 2 * b + ") = −" + a + "x + " + b] }; } },
    { id: "roots", stds: ["8.4"], name: "Solutions from a root", type: "equation", keys: eqk, base: 20, ideas: [EQ.coef, EQ.cons, EQ.both, EQ.group, EQ.neg, EQ.frac], make(r) { const cube = r.next() < 0.35, k = cube ? r.signed(2, 5) : r.int(2, 12), s = cube ? k ** 3 : k * k, P = cube ? "x^3" : "x^2"; return { sols: cube ? [k] : [-k, k], q: cube ? "Write an equation with x³ whose only solution is x = " + N(k) + "." : "Write an equation with x² whose solutions are x = " + k + " and x = −" + k + ".", need: (q) => tops(q) >= (cube ? 3 : 2), needSay: "This one needs " + (cube ? "x³." : "x²."), ex: [P + " = " + N(s), P + " + 3 = " + N(s + 3), "2" + P + " − 5 = " + N(2 * s - 5), "3(" + P + " − 1) = 2" + P + sg0(s - 3)] }; } },
    { id: "abs", stds: ["Alg I.8"], name: "An absolute value equation", type: "equation", keys: "x=|()+-×÷/.", base: 25, make(r) { const h = r.signed(1, 6), d = r.int(2, 8), k = "x" + signed(-h); return { sols: [h - d, h + d], q: "Write an absolute value equation whose solutions are x = " + N(h - d) + " and x = " + N(h + d) + ".", need: bars, needSay: "This one needs absolute value bars around an x, like |x|.", ex: ["|" + k + "| = " + d, "|" + k + "| + 4 = " + (d + 4), "3|" + k + "| − 1 = " + (3 * d - 1), "−2|2x" + signed(-2 * h) + "| = " + N(-4 * d)] }; }, ideas: null },
    { id: "noabs", stds: ["Alg I.8"], name: "Bars with no solution", type: "equation", keys: "x=|()+-×÷/.", base: 20, make(r) { const a = r.int(1, 7), c = r.int(2, 9), b = r.int(1, c - 1), put = r.next() < 0.85; return { none: true, bars: true, q: "Write an absolute value equation that has no solution." + (put ? " Put the number " + c + " in it." : ""), need: (q) => bars(q) && (!put || [q.l, q.r].some((e) => some(e, (k) => k.t === "n" && near(k.v, c)))), needSay: "This one needs absolute value bars around an x, like |x|" + (put ? ", and the number " + c + "." : "."), ex: ["|x + " + a + "| = −" + c, "|x − " + a + "| + " + c + " = " + b, "2|3x| + " + c + " = " + b, "|x + " + c + "| = x − " + a, "−2|3x + " + a + "| + " + c + " = " + (c + 2 * a)] }; }, ideas: null },
    { id: "quad", stds: ["Alg I.9"], name: "A quadratic with these solutions", type: "equation", keys: eqk, base: 20, make(r) { const [a, b] = pick2(r, [-7, -6, -5, -4, -3, -2, 1, 2, 3, 4, 5, 6, 7], (x, y) => x !== -y && x !== y), S = a + b, M = a * b, P = "(x" + signed(-a) + ")(x" + signed(-b) + ")"; return { sols: [a, b], q: "Write a quadratic equation whose solutions are x = " + N(a) + " and x = " + N(b) + ".", need: (q) => tops(q) === 2, needSay: "A quadratic needs x², or two groups with x multiplied.", ex: [P + " = 0", "x^2 " + (S > 0 ? "− " : "+ ") + X(Math.abs(S)) + sg0(M) + " = 0", "2x^2 = " + lin(2 * S, -2 * M)] }; },
        ideas: [idea("qx", 20, "x² written out", "x² written out", "multiply it out so it has x²", EQ.sq.on), idea("qk", 20, "number times x²", "a number times x²", "multiply everything by a number", (q) => { const f = (x) => val(q.l, x) - val(q.r, x), a = (f(1) + f(-1)) / 2 - f(0); return isFinite(a) && a !== 0 && !near(Math.abs(a), 1); }), idea("qr", 15, "no 0 side", "something on both sides", "put something on both sides", (q) => !flat0(q.l, 0) && !flat0(q.r, 0)), pay(EQ.both, 20, { over: ["qr"] }), pay(EQ.frac, 15), pay(EQ.group, 10)] },
    /* ----- lines, functions and graphs ----- */
    { id: "prop", stds: ["7.2", "8.7"], name: "A proportional pair", type: "list", want: 2, keys: "(),.-/", base: 15, ideas: [...PT, past10(15)], make(r) { const m = r.pick([2, 3, 4, 5, 6, 1.5, 2.5, 0.5]), x0 = r.pick([2, 4, 6, 8]); return { ...onLine(m, 0, x0), q: "y is proportional to x, and (" + x0 + ", " + N(x0 * m) + ") fits. Type a different point (x, y) that fits.", ex: ["(1, " + N(m) + ")", "(−4, " + N(-4 * m) + ")", "(−0.5, " + N(-0.5 * m) + ")", "(−1/3, " + over(-2 * m, 6) + ")"] }; } },
    { id: "notprop", stds: ["8.7"], name: "Not proportional", type: "rule", keys: "x()+-×÷/^.", base: 15, ideas: anyRule, make(r) { const x = r.int(2, 5), m = r.int(3, 7), y = m * x; return { x, y, notprop: true, q: "Write a rule for y that is not proportional to x. When x is " + x + ", y has to be " + y + ".", ex: rules(x, y).slice(0, 3).concat(bends(x, y)) }; } },
    { id: "point", stds: ["8.9"], name: "A point on the line", type: "list", want: 2, keys: "(),.-/", base: 15, ideas: [...PT, idea("y0", 20, "y is 0", "the point where y is 0", "find where y is 0", (o) => o.y === 0), past10(10)], make(r) { const m = r.signed(2, 5), b = r.signed(1, 9); return { ...onLine(m, b), q: "Type a point on the line y = " + lin(m, b) + ".", ex: ["(0, " + N(b) + ")", "(−3, " + N(-3 * m + b) + ")", "(−0.5, " + N(-0.5 * m + b) + ")", "(" + over(-b, m) + ", 0)"] }; } },
    { id: "slope", stds: ["8.9", "8.16"], name: "A line with this slope", type: "rule", keys: exk, base: 15, make(r) { const m = r.pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]), b = r.int(1, 8), c = r.int(1, 5); return { slope: m, q: "Write a rule for a line with a slope of " + N(m) + ".", ex: [lin(m, b), lin(m, -b), N(m) + "(x" + (m > 0 ? " − " : " + ") + c + ")", N(m) + "(x" + (m > 0 ? " − " : " + ") + (c + 0.5) + ") − 1"] }; },
        ideas: [idea("lcon", 15, "plus a number", "a y-intercept that isn't 0", "don't go through (0, 0)", (o) => Math.abs(o.b) > EPS), idea("lneg", 15, "start below 0", "a negative y-intercept", "cross the y axis below 0", (o) => o.b < -EPS, { over: ["lcon"] }), idea("lgr", 30, "parentheses", "a group in parentheses", "use parentheses", (o) => EQ.group.on(o)), idea("lfr", 25, "fraction", "a fraction or decimal", "use a fraction or decimal", EQ.frac.on)] },
    { id: "inter", stds: ["8.9", "8.16"], name: "A line from this start", type: "rule", keys: exk, base: 15, make(r) { const b = r.pick([-10, -8, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 8, 10]); return { x: 0, y: b, line: true, miss: (v, m) => "Yours crosses the y axis at " + v + ", not " + N(b) + "." + (m === b ? " The number added on is where it crosses, not the number that multiplies x." : ""), q: "Write a rule for a line that crosses the y axis at " + N(b) + ".", ex: [lin(1, b), lin(3, b), "2(x" + signed(b / 2) + ")", "−" + half + "(x" + signed(-2 * b) + ")"] }; },
        ideas: [EQ.coef, idea("ldown", 20, "line goes down", "a line that goes down", "make the line go down", (o) => o.m < 0), pay(EQ.group, 25), pay(EQ.frac, 25)] },
    { id: "trend", stds: ["8.16", "8.17"], name: "Up or down", type: "rule", keys: exk, base: 15, ideas: flatLine, make(r) { const up = r.next() < 0.5, x = r.signed(1, 6), y = r.signed(1, 8), s = up ? "" : "−"; return { x, y, line: true, miss: (v) => "When x is " + N(x) + ", yours is " + v + ", not " + N(y) + ".", test: ({ m }) => (m > 0 === up ? null : why("That line goes " + (up ? "down" : "up") + " from left to right.")), q: "Write a rule for a line that goes " + (up ? "up" : "down") + " from left to right and passes through (" + N(x) + ", " + N(y) + ").", ex: [s + "x" + sg0(up ? y - x : y + x), s + "2x" + sg0(up ? y - 2 * x : y + 2 * x), s + "2(x" + signed(-x) + ")" + sg0(y), s + half + "(x" + signed(-x) + ")" + sg0(y)] }; } },
    { id: "curve", stds: ["8.17"], name: "Not a line", type: "rule", keys: "x()|+-×÷/^.", base: 15, make(r) { const x = r.signed(1, 4), y = r.signed(1, 10); return { x, y, curve: true, q: "Write a rule whose graph passes through (" + N(x) + ", " + N(y) + ") but is not a line.", ex: ["x^2" + sg0(y - x * x), "2x^2" + sg0(y - 2 * x * x), ...bends(x, y).slice(1)] }; }, ideas: [EQ.coef, pay(EQ.cons, 10), pay(EQ.group, 15), EQ.neg, EQ.frac, idea("xx", 20, "x² and x", "x² and x together", "use x² and x together", (q) => some(q.l, (k) => k.t === "+" && hasX(k.a) && hasX(k.b)))] },
    { id: "model", stds: ["8.16"], name: "A rule for a story", type: "rule", keys: exk, base: 15, make(r) {
        const x = r.pick([2, 3, 4, 5]), k = r.pick([6, 8, 10, 12, 15]), y = x * k, c = r.int(0, 2), start = (b) => (c ? (c === 1 ? "The drone would start at " : "The phone would start at ") : "The tank would start with ") + N(+b.toFixed(3)) + (c ? (c === 1 ? " feet" : "%") : " gallons"), s = r.int(2, 4);
        return { x, y, line: true, test: ({ b }) => (b < 0 ? why(start(b) + ". That can't be less than 0.") : c === 2 && b > 100 ? why(start(b) + ". That can't be more than 100%.") : null), miss: (v) => "When x is " + x + ", yours gives " + v + ", not " + y + ".", q: (c ? (c === 1 ? "A drone is " + y + " feet up after " + x + " minutes. Write a linear rule for how high it is after x minutes." : "A phone is at " + y + "% after " + x + " hours. Write a linear rule for its battery after x hours.") : "A tank has " + y + " gallons after " + x + " minutes. Write a linear rule for the gallons after x minutes."), ex: [k + "x", lin(k - s, x * s), "−2x + " + (y + 2 * x), "−1.5(x − " + x + ") + " + y] };
    }, ideas: [EQ.coef, pay(EQ.cons, 15, { chip: "starting amount", t: "a starting amount", say: "start with more than 0" }), pay(EQ.neg, 15, { chip: "going down", t: "an amount that goes down", say: "make it go down" }), pay(EQ.group, 20), pay(EQ.frac, 20)] },
    { id: "rule", stds: ["8.14", "Alg I.17"], name: "A rule that fits", type: "rule", keys: "x()+-×÷/^.", base: 15, ideas: anyRule, make(r) { const x = r.pick([-4, -3, -2, 2, 3, 4, 5]), y = r.signed(1, 12); return { x, y, q: "Write a rule for f(x) so that f(" + N(x) + ") = " + N(y) + ".", ex: rules(x, y).slice(0, 3).concat(bends(x, y)) }; } },
    { id: "cross", stds: ["8.12"], name: "Where two lines meet", type: "rule", keys: exk, base: 15, ideas: flatLine, make(r) { const m = r.signed(2, 4), b = r.signed(1, 6), x = r.signed(1, 5), y = m * x + b, s = Math.abs(m) + 1; return { x, y, line: true, test: ({ m: k }) => (near(k, m) ? cant("That's the same line, so it meets it everywhere. Write a different one.") : null), miss: (v) => "When x is " + N(x) + ", yours is " + v + ", so it misses (" + N(x) + ", " + N(y) + ").", q: "The line y = " + lin(m, b) + " goes through (" + N(x) + ", " + N(y) + "). Write a different line that crosses it there.", ex: [lin(1, y - x), lin(s, y - s * x), "−" + s + "(x" + signed(-x) + ")" + sg0(y), "−" + half + "(x" + signed(-x) + ")" + sg0(y)] }; } },
    { id: "func", stds: ["8.13"], name: "Still a function", type: "list", want: 2, keys: "(),.-/", base: 15, make(r) { const p = pts3(r); return { P: p, ask: "Type a point like (2, 5).", q: "These points make a function: " + ptsT(p) + ". Type one more point that keeps it a function.", check: ([x, y]) => { const h = p.find((t) => same(x, Q(fracOf(t[0])))); return !h ? null : same(y, Q(fracOf(h[1]))) ? cant("That point is already there. Type a new one.") : why("The input " + N(h[0]) + " already goes to " + N(h[1]) + ". It can't go to " + show(y) + " too."); }, ex: ["(" + (p[2][0] + 2) + ", 12)", "(" + (p[2][0] + 3) + ", " + N(p[0][1]) + ")", "(" + N(p[0][0] + 0.5) + ", " + N(p[0][1]) + ")"] }; },
        ideas: [idea("fy", 35, "y used before", "the same output as another point", "use an output that's already there", (o) => o.p.P.some((t) => t[1] === o.y)), idea("fn", 15, "negative x", "a negative input", "use a negative input", (o) => o.x < 0), idea("ff", 20, "fraction for x", "a fraction or decimal for x", "use a fraction or decimal for x", (o) => isFinite(o.x) && !Number.isInteger(o.x)), idea("fb", 15, "x in between", "an input between two of the others", "pick an x between two of the inputs", (o) => o.x > o.p.P[0][0] && o.x < o.p.P[2][0])] },
    { id: "nofunc", stds: ["8.13"], name: "Break the function", type: "list", want: 2, keys: "(),.-/", base: 25, make(r) { const p = pts3(r); p[1][1] = -r.int(1, 6) - 0.5; return { P: p, ask: "Type a point like (2, 5).", q: "These points make a function: " + ptsT(p) + ". Type one more point so it is not a function anymore.", check: ([x, y]) => { const h = p.find((t) => same(x, Q(fracOf(t[0])))); return !h ? why("The input " + show(x) + " is new, so every input still has one output.") : same(y, Q(fracOf(h[1]))) ? cant("That point is already there. Type a new one.") : null; }, ex: ["(" + N(p[2][0]) + ", 12)", "(" + N(p[2][0]) + ", " + N(p[0][1]) + ")", "(" + N(p[0][0]) + ", " + N(p[1][1]) + ")"] }; },
        ideas: [idea("ny", 35, "y used before", "the same output as another point", "use an output that's already there", (o) => o.p.P.some((t) => t[1] === o.y)), idea("nx", 10, "negative x", "a negative input", "use a negative input", (o) => o.x < 0), idea("nneg", 10, "negative y", "a negative output", "use a negative output", (o) => o.y < 0), idea("nfr", 20, "fraction for y", "a fraction or decimal for y", "use a fraction or decimal for y", (o) => isFinite(o.y) && !Number.isInteger(o.y))] },
    /* ----- geometry ----- */
    { id: "ang", stds: ["7.21", "8.25"], name: "An angle with x", type: "rule", keys: exk, base: 15, ideas: flatLine, make(r, std) {
        const seven = std === "7.21", rel = r.pick(seven ? ["supplementary", "vertical", "complementary"] : ["corresponding", "alternate interior", "alternate exterior", "same side interior"]), g = rel === "complementary" ? r.int(3, 14) * 5 + r.pick([0, 2]) : r.pick([35, 40, 48, 55, 62, 65, 70, 74, 105, 110, 116, 125, 130, 138, 145]), T = rel === "complementary" ? 90 - g : rel === "supplementary" || rel === "same side interior" ? 180 - g : g, x = r.pick([4, 5, 6, 8, 10, 12, 15]);
        const fact = { complementary: "Complementary angles add up to 90°.", supplementary: "Supplementary angles add up to 180°.", "same side interior": "Same side interior angles add up to 180°." }[rel] || rel[0].toUpperCase() + rel.slice(1) + " angles are equal" + (seven ? "." : " when the lines are parallel.");
        return { word: "expression", x, y: T, miss: (v) => "When x is " + x + ", yours is " + v + "°. " + fact, q: (seven ? "One angle is " + g + "°. Write an expression with x for " + (rel === "vertical" ? "its vertical angle" : "an angle " + rel + " to it") : "A line crosses two parallel lines and makes a " + g + "° angle. Write an expression with x for its " + rel + " angle") + ", so it's right when x is " + x + ".", ex: rules(x, T) };
    } },
    { id: "triang", stds: ["8.25"], name: "Finish the triangle", type: "list", want: 2, keys: ",./", base: 15, make(r) { const g = r.int(10, 35) * 2, s = 180 - g; return { side: g, ask: "Type the other two angles with a comma between them, like 60, 70.", q: "One angle of a triangle is " + g + "°. Type the other two angles, with a comma between them.", check: ([a, b]) => { if (sgn(a) <= 0 || sgn(b) <= 0) return why("Every angle has to be more than 0°."); const t = addQ(a, b); return same(t, Q([big(s), 1n])) ? null : why("The angles of a triangle add up to 180°. Yours add up to " + show(addQ(t, Q([big(g), 1n])), 180) + "°." + (same(t, Q([180n, 1n])) ? " Your two make 180° without the " + g + "°." : "")); }, ex: [s / 2 + ", " + s / 2, s / 2 - 1 + ", " + (s / 2 + 1), "95, " + (s - 95), "100.5, " + N(s - 100.5)] }; },
        ideas: [idea("tob", 25, "obtuse angle", "an obtuse angle", "use an obtuse angle", (o) => o.v.some((v) => v > 90 && v < 180)), idea("tsc", 15, "all different", "three different angles", "make all three angles different", (o) => o.v.length === 2 && new Set(sorted(o).map((v) => v.toFixed(6))).size === 3), idea("tde", 25, "decimal", "a decimal or fraction", "use a decimal or fraction", (o) => o.v.some((v) => isFinite(v) && !Number.isInteger(v))), pay(rep3("tde"), 20)] },
    { id: "tri", stds: ["8.26", "8.28"], name: "A right triangle", type: "list", want: 3, keys: ",√.()/", base: 25, make(r) {
        const ask = "Type three side lengths with commas between them, like 6, 7, 8.", c = r.next() < 0.25 ? null : r.pick([[5, "3, 4, 5", "5, 12, 13"], [6, "6, 8, 10"], [8, "6, 8, 10", "8, 15, 17"], [9, "9, 12, 15", "9, 40, 41"], [10, "6, 8, 10", "10, 24, 26"], [12, "9, 12, 15", "5, 12, 13"], [15, "9, 12, 15", "8, 15, 17"], [16, "12, 16, 20", "16, 30, 34"], [20, "12, 16, 20", "20, 21, 29"]]);
        if (!c) return { ask, q: "Type three side lengths that make a right triangle, with commas between them.", check: rightT, ex: ["3, 4, 5", "5, 12, 13", "1, 2, √5", "0.5, √2, 1.5"] }; const [n, ...ex] = c, has = Q([big(n), 1n]);
        return { ask, q: "Type three side lengths that make a right triangle, with commas between them. One side has to be " + n + ".", check: (v) => rightT(v) || (v.some((x) => same(x, has)) ? null : why("That's a right triangle, but none of its sides is " + n + ".")), ex: [...ex, n + ", " + n + ", √" + 2 * n * n, "0.5, " + n + ", √" + N(n * n + 0.25)] }; },
        ideas: [idea("t345", 25, "not 3-4-5", "sides that aren't a multiple of 3-4-5", "skip 3-4-5 and its multiples", (o) => !like345(o, 3)), idea("troot", 35, "a root side", "a side with a root", "use a square root for a side", (o) => o.e.some(rooted)), idea("tdec", 20, "decimal side", "a fraction or decimal side", "use a fraction or decimal for a side", (o) => o.e.some((e) => !rooted(e) && !Number.isInteger(+val(e).toFixed(9)))), idea("tbig", 15, "side over 20", "a side over 20", "go bigger than 20", (o) => o.v.some((v) => v > 20))] },
    { id: "legs", stds: ["8.28"], name: "Two sides to find", type: "list", want: 2, keys: ",√.()/", base: 15, make(r) {
        const hyp = r.next() < 0.5, a = hyp ? r.pick([5, 10, 15, 20, 25]) : r.pick([3, 6, 9, 12, 15]), A = Q([big(a), 1n]); return { side: a, ask: "Type the other two sides with a comma between them.", q: hyp ? "The longest side of a right triangle is " + a + ". Type the other two sides, with a comma between them." : "One leg of a right triangle is " + a + ". Type the other leg, a comma, then the longest side.",
            check: ([x, y]) => { const s = [A, x, y].sort(less), top = s[2]; if (sgn(s[0]) <= 0) return why("Side lengths have to be more than 0."); const j = rightT([A, x, y]); if (j && !hyp && same(top, A)) return why("Then " + a + " would be the longest side, but it has to be a leg."); return j || (same(top, A) === hyp ? null : why(hyp ? "Then " + a + " isn't the longest side." : "Then " + a + " would be the longest side, but it has to be a leg.")); },
            ex: hyp ? [N(a * 0.6) + ", " + N(a * 0.8), "1, √" + (a * a - 1), "0.5, √" + N(a * a - 0.25)] : [a / 3 * 4 + ", " + a / 3 * 5, "1, √" + (a * a + 1), "0.5, √" + N(a * a + 0.25)] };
    }, ideas: [idea("t345", 20, "not 3-4-5", "sides that aren't a multiple of 3-4-5", "skip 3-4-5 and its multiples", (o) => !like345(o, 2)), idea("troot", 35, "a root side", "a side with a root", "use a square root for a side", (o) => o.e.some(rooted)), idea("tdec", 30, "decimal side", "a fraction or decimal side", "use a fraction or decimal for a side", (o) => o.e.some((e) => !rooted(e) && !Number.isInteger(+val(e).toFixed(9))))] },
    { id: "dist", stds: ["8.27"], name: "This far away", type: "list", want: 2, keys: "(),√+.-/", base: 15, make(r) { const h = r.signed(1, 5), k = r.signed(1, 5), [d, u, v] = r.pick([[5, 3, 4], [10, 6, 8], [13, 5, 12]]), D = Q([big(d * d), 1n]); return { h, k, ask: "Type a point like (2, 5).", q: "Type a point that is exactly " + d + " units from (" + N(h) + ", " + N(k) + ").", check: ([x, y]) => { const a = addQ(x, Q(fracOf(h)), -1n), b = addQ(y, Q(fracOf(k)), -1n), t = addQ(mulQ(a, a), mulQ(b, b)); return same(t, D) ? null : why("Yours is " + show(a).replace("−", "") + " across and " + show(b).replace("−", "") + " up or down. The squares add up to " + show(t, d * d) + ", not " + d * d + "."); }, ex: ["(" + N(h + d) + ", " + N(k) + ")", "(" + N(h + u) + ", " + N(k + v) + ")", "(" + N(h - v) + ", " + N(k - u) + ")", "(" + N(h - 0.28 * d) + ", " + N(k - 0.96 * d) + ")", "(" + N(h - 1) + ", " + N(k) + " + √" + (d * d - 1) + ")"] }; },
        ideas: [idea("dg", 35, "not straight", "a slanted distance", "don't go straight across or up", (o) => isFinite(o.y) && !near(o.x, o.p.h) && !near(o.y, o.p.k)), idea("dn", 15, "a negative", "a negative coordinate", "use a negative coordinate", (o) => o.v.some((v) => v < 0)), idea("dr", 35, "a root", "a square root", "use a square root", (o) => o.e.some(rooted)), idea("dd", 25, "decimal", "a fraction or decimal", "use a fraction or decimal", (o) => o.e.some((e) => !rooted(e) && !Number.isInteger(+val(e).toFixed(9))))] },
];
KINDS.find((k) => k.id === "abs").ideas = [
    idea("aout", 25, "times the bars", "a number times the bars", "multiply the absolute value", either((e) => some(e, (k) => times(k) && [k.a, k.b].some((j) => { j = bare(j); return (j.t === "neg" ? bare(j.a) : j).t === "abs"; })))), idea("acon", 20, "number outside", "a number outside the bars", "add a number outside the bars", either((e) => some(e, (k) => k.t === "+" && some(k, (j) => j.t === "abs" && hasX(j)) && [k.a, k.b].some((j) => !hasX(j))))),
    idea("ain", 25, "times x inside", "a number times x inside the bars", "multiply x inside the bars", either((e) => some(e, (k) => k.t === "abs" && some(k, (j) => times(j) && hasX(j))))), idea("aneg", 20, "negative multiplier", "a negative multiplier", "multiply by a negative", either((e) => some(e, (k) => (hasX(k) && times(k) && (isNeg(k.a) || isNeg(k.b))) || (k.t === "neg" && !k.sub && hasX(k))))),
];
KINDS.find((k) => k.id === "noabs").ideas = [idea("axio", 35, "x outside too", "x inside and outside the bars", "put x outside the bars too", (q) => bars(q) && (xOut(q.l) || xOut(q.r))), ...KINDS.find((k) => k.id === "abs").ideas.map((i) => pay(i, i.k === "acon" ? 20 : 15))];
export const DEPTH_STDS = [...new Set(KINDS.flatMap((k) => k.stds))];
export const kinds = () => KINDS;
const ideasFor = (k, p) => k.ideas.filter((i) => !i.if || i.if(p));

/* How an answer is built, with this prompt's own numbers blanked and signs left out: −{1/2}(x − 5)^2 + 7 for f(5) = 7 is {1/2}(x+#)^2+#. Someone can memorize one of those and paste the numbers in without working anything
   out. Where any number can be added at the end to make it fit (or it changes nothing the prompt asks about), that number is left out too. null when there is nothing to it. */
function wayOf(on, p) {
    const type = KINDS.find((k) => k.id === p.kind).type, g = (p.q.match(/\d+(?:\.\d+)?/g) || []).map(Number), loose = ["value", "between"].includes(type) || p.none || p.every || p.slope != null || p.x === 0;
    const w = (e) => { e = bare(e); if (e.t === "neg") return w(e.a); if (e.t === "n") return g.some((n) => near(n, Math.abs(e.v))) ? "#" : String(Math.abs(e.v)); if (e.t === "x") return "x"; if (e.t === "+") return "(" + terms(e).map((t) => w(t.e)).sort().join("+") + ")"; if (e.t === "×" || e.t === "÷") return factors(e).map((f) => (f.inv ? "/" : "") + w(f.e)).sort().join("*"); return e.t + "[" + w(e.a) + (e.b ? "," + (p.show ? w(e.b) : e.b.v) : "") + "]"; };
    const top = (e) => terms(e).filter((t) => !loose || hasX(t.e) || some(t.e, (k) => isOp(k) || k.lit === "pi")).map((t) => w(t.e)).sort().join("+");
    if (type === "list") return on.v.map((v) => v.toFixed(6)).sort().join(); if (type === "close") return null; if (type === "between") return top(on.e) || null; if (type === "value" || type === "same") return top(on) || null;
    return [top(on.l), type === "rule" ? "" : top(on.r)].sort().join("=");
}
const AGAIN = 75, ways = [];

/* ---------- questions with one right answer (Dec 22, round 2) ----------
   They come from the site's own fresh questions (js/freshAll.js), the ones The Climb asks, so any standard with those can be
   dived. The level sets the depth. A number is typed, and gets a second try worth half; a pick from four gets one try. */
export const ONE = { 1: 50, 2: 75, 3: 100 };
export const given = (t) => String(t == null ? "" : t).replace(/^\s*[a-z](\([^)]*\))?\s*=\s*/i, "").replace(/[$()]/g, " ").replace(/\s*(%|°|°?\s*[a-z]([a-z .]*[a-z.])?(\^?[23]|[²³])?)\s*$/i, "").replace(/\s+/g, " ").trim();   // "x = 5", "f(2) = 5", "$5" and "5 cm³" are all 5
function judgeOne(p, text) {
    if (!String(text == null ? "" : text).trim()) return cant(p.how.typed ? "Type an answer first." : "Pick an answer first."); const n = p.how.typed ? readNum(given(text)) : null;
    if (p.how.typed && !n) return cant("Type one number, like −3, 2.5 or 3/4."); if (p.how.typed ? !sameNum(n, p.how.num) : text !== p.a) return why(p.how.typed ? "That's not it yet." : "");
    return { ok: true, pts: ONE[p.lvl], ft: ONE[p.lvl] * DEPTH.ft, tier: p.lvl, way: null, keys: [], used: [], more: [] };
}
/** A picture inside a question ([[graph {...}]], js/figures.js). Its numbers can hold ]] too, so it ends at the }]] and not before. */
export const PIC = /\s*\[\[\w+\s*\{[\s\S]*?\}\s*\]\]/g;
/** How much of the quick bonus is left after this many seconds of thinking, 1 down to 0. Time to read comes free, and a prompt they have to make something up for gets longer. */
export function quickLeft(p, secs) { const read = 5 + String(p.q).replace(PIC, "").split(/\s+/).length * 0.45 + (/\[\[/.test(p.q) ? 6 : 0), full = read + (p.solo ? 8 : 14), gone = full + (p.solo ? 45 : 70); return Math.max(0, Math.min(1, (gone - secs) / (gone - full))); }
const quickFt = (p, ft, secs) => (secs == null ? 0 : Math.round(ft * DEPTH.quick * quickLeft(p, secs) / 25) * 25);

/** Judge an answer: { ok: true, pts, ft, tier, used: [ideas], more: [ideas to try], keys: [their k], again }, { ok: false, why } or { ok: null, why } (can't be read, no try used). again: it is built like one of the last
    answers (p.before), so it stops at 75 points. */
export function judge(p, text) {
    if (p.solo) return judgeOne(p, text); const k = KINDS.find((x) => x.id === p.kind); if (!String(text == null ? "" : text).trim()) return cant("Type an answer first.");
    let j; try { j = JUDGE[k.type](String(text), p); } catch (e) { j = e === UNDEF ? why(BROKEN) : e === NOROOT ? why(NEGROOT) : cant(e && e.say ? e.say : "I can't read that yet. Check the signs and parentheses."); } if (!j.ok) return j;
    const l = ideasFor(k, p), used = l.filter((i) => i.on(j.on, p)); let pts = Math.min(100, k.base + used.reduce((t, i) => t + i.pts, 0));
    const more = l.filter((i) => !used.includes(i) && !used.some((u) => u.k === i.vs) && (!i.after || used.some((u) => u.k === i.after))).sort((a, b) => b.pts - a.pts);
    const way = wayOf(j.on, p), again = pts > AGAIN && !!way && (p.before || []).includes(way); if (again) { pts = AGAIN; more.unshift({ say: "build it a new way, not like an answer you gave before" }); }
    return { ok: true, pts, way, ...(again && { again }), ft: pts * DEPTH.ft, tier: pts >= 75 ? 3 : pts >= 45 ? 2 : 1, keys: used.map((i) => i.k), used: used.filter((i) => !used.some((u) => (u.over || []).includes(i.k))).map((i) => (typeof i.t === "function" ? i.t(j.on, p) : i.t)), more: more.slice(0, 2).map((i) => (typeof i.say === "function" ? i.say(p) : i.say)) };
}
/* Examples are written the bank's way; this is how they'd be typed. */
export const typed = (s) => s.replace(/\{(\d+)\/(\d+)\}/g, "($1/$2)");

/* ---------- while they type ---------- */
/** The start of what they typed that can be read, with open parentheses and bars closed. null when nothing can. */
function mend(text) {
    for (let s = tidy(text), n = 0; s && n < 14; n++, s = s.slice(0, -1).trimEnd()) for (const end of ["", ")", "))", ")))", "|", ")|", "|)"]) { const e = parse(s + end); if (e) return e; }
    return null;
}
const must = (e) => e || stop(""), slopeOf = (e) => { const b = val(e, 0), m = val(e, 1) - b, ok = XS.every((x) => Math.abs(val(e, x) - m * x - b) < 1e-7 * (1 + Math.abs(m) + Math.abs(b))); return ok ? { m, b } : { m: NaN, b: NaN }; };
const SO_FAR = {
    value: (t) => { const e = slash(must(mend(oneSide(plain(thousands(tidy(t))), null, true)))), o = trim(e); return some(e, isOp) && !some(o, isOp) ? num(1) : o; }, same: (t) => trim(must(mend(thousands(oneSide(tidy(t), null, true))))), close: (t) => ({ e: trim(must(mend(plain(tidy(t).replace(/^\s*x\s*=/, ""))))), off: 1 }),
    between: (t, p) => { const e = must(mend(plain(thousands(tidy(t).replace(/^\s*x\s*=/, ""))))); return { e: trim(e), raw: e, v: val(e), p }; }, rule: (t) => { const e = trim(must(mend(thousands(ruleText(t))))); return { ...noX(e), ...slopeOf(e) }; },
    equation: (t, p) => { const [l, r] = tidy(t).split(/[=<>≤≥]/).map((s) => mend(thousands(s))); must(l || r); return !l || !r ? { l: l ? trim(l) : num(0), r: r ? trim(r) : num(0) } : pared(p, l, r); },
    list: (t, p) => listed(parts(t, p.want, true, p.pct).slice(0, p.want).map((x) => mend(plain(x))).filter((e, i, l) => e && l.slice(0, i).every(Boolean)), p),
}; SO_FAR.inequality = SO_FAR.equation;
/** The ideas of a prompt, and which ones are in what they have typed so far: [{ k, t, on }]. It works on a half typed or wrong answer and says nothing about right or wrong; an idea that would (within 0.01 of the root) stays off until the answer is in, with late: true. */
export function ideasIn(p, text) {
    const k = KINDS.find((x) => x.id === p.kind); let o = null; try { if (String(text || "").trim()) o = SO_FAR[k.type](String(text), p); } catch (e) { o = null; }
    return ideasFor(k, p).map((i) => { let on = false; try { on = !!o && !i.late && !!i.on(o, p); } catch (e) { on = false; } return i.late ? { k: i.k, t: i.chip, on, late: true } : { k: i.k, t: i.chip, on }; });
}
/** Our names for how deep an answer goes, by points. */
export const RANKS = [{ n: 1, name: "Wade", from: 0 }, { n: 2, name: "Snorkel", from: 30 }, { n: 3, name: "Scuba", from: 45 }, { n: 4, name: "Submarine", from: 75 }, { n: 5, name: "Seafloor", from: 95 }];
export const rankOf = (pts) => RANKS.filter((r) => pts >= r.from).pop() || RANKS[0];

/* ---------- a dive ---------- */
/* What the last two dives asked, while this page is open, so the next one asks something else. ways (above) is how the last 35 answers were built. */
let asked = [];
/** Can this standard be dived? bank: js/freshAll.js, or null when it didn't load. */
export const canDive = (std, bank) => DEPTH_STDS.includes(std) || !!(bank && bank.templatesFor(std).length);
/** o: { now, old: standards, seed, bank, cl: their record, std: only this one }. Seven prompts, mostly on the standards they are on: every other one has one right answer (all of them do where nothing open fits), no kind twice until
    every kind is used, and kinds from the last dive after the others. null when none fit. */
export function newDive(o) {
    const stdNow = o.std ? [o.std] : o.now || [], stdOld = o.std ? [] : (o.old || []).filter((s) => !stdNow.includes(s));
    const r = stream("dive|" + o.seed), of = (l) => r.shuffle(KINDS.flatMap((k) => k.stds.filter((s) => l.includes(s)).map((std) => ({ k, std })))), now = of(stdNow), old = of(stdOld), open = now.length + old.length;
    const has = (l) => (o.bank ? r.shuffle(l.filter((s) => o.bank.templatesFor(s).length)) : []), oneNow = has(stdNow), oneOld = has(stdOld), ones = oneNow.length + oneOld.length;
    if (!open && !ones) return null; const plan = [], count = (f) => plan.filter(f).length, last = asked[0] || { kinds: [], qs: [] }, before = asked.flatMap((x) => x.qs);
    const few = open && new Set(now.concat(old).map((x) => x.k.id)).size < 2, turn = !ones ? "ooooooo" : !open ? "1111111" : few ? "o11o11o" : "o1o1o1o";
    [0, 0, 1, 0, 1, 0, 1].forEach((back, i) => {
        if (turn[i] === "1") { const p = makeOne(o, r, back && oneOld.length ? oneOld : oneNow.length ? oneNow : oneOld, plan, last, before, i); if (p) { plan.push(p); return; } } if (!open) return;
        const l = back ? old : now, cost = (x) => count((y) => y.kind === x.k.id) * 1000 + (l.includes(x) ? 0 : i === 5 ? 6 : 40) + count((y) => y.std === x.std) * 4 + (last.kinds.includes(x.k.id) ? 11 : 0), all = now.concat(old).map((x) => ({ x, c: cost(x) })), c = all.reduce((a, b) => (b.c < a.c ? b : a)).x;
        // one not asked in this dive, and not in the last two dives either while there are others
        const tries = Array.from({ length: 60 }, (_, n) => o.seed + "-" + i + (n ? "-" + n : "")); let p = null, spare = null;
        for (const seed of tries) { const q = makePrompt(c.k, c.std, seed); if (plan.some((y) => y.q === q.q)) continue; if (!before.includes(q.q)) { p = q; break; } spare = spare || q; }
        plan.push(p || spare || makePrompt(c.k, c.std, tries[0]));
    });
    if (!plan.length) return null; asked = [{ kinds: plan.map((p) => p.kind), qs: plan.map((p) => p.q) }, ...asked].slice(0, 2); plan[0] = { ...plan[0], before: ways.slice() }; return { plan, i: 0, tries: 0, best: null, log: [], ft: 0, first: 0, deeper: false, ...(o.std && { std: o.std }) };
}
/** A question with one right answer, on the standard asked about least so far, at their level there (Depth Finder's own, or The Climb's before there is one), and one they type before one they pick. */
function makeOne(o, r, stds, plan, last, before, i) {
    const n = (s) => plan.filter((p) => p.std === s).length, std = stds.reduce((a, b) => (n(b) < n(a) ? b : a)), cl = o.cl || {}, rec = cl["Depth " + std] || cl[std], lv = rec ? rec.lv : 1;
    const used = (t) => plan.filter((p) => p.kind === t.id).length * 10 + (last.kinds.includes(t.id) ? 3 : 0), list = r.shuffle(o.bank.templatesFor(std)).map((t) => ({ t, c: used(t) + Math.abs(t.lvl - lv) + (t.lvl > lv ? 0.5 : 0) })).sort((a, b) => a.c - b.c);
    for (const { t } of list) for (let k = 0; k < 4; k++) {
        const p = o.bank.build(t.id, o.seed + "-" + i + "-" + k); if (!p || !Array.isArray(p.ch) || !p.ch.includes(p.a) || !ONE[p.lvl] || before.includes(p.q) || plan.some((y) => y.q === p.q)) continue;
        return { solo: true, kind: t.id, q: p.q, a: p.a, ch: p.ch, st: p.st || [], std, lvl: p.lvl, name: t.name || "One right answer", how: p.how || answerKind(p), keys: ["-", "/", "."], ex: [p.a] };
    }
    return null;
}
export function makePrompt(k, std, seed) { for (let n = 0; n < 40; n++) { const p = k.make(stream(k.id + "|" + seed + "|" + n), std); if (p) return Object.assign(p, { ex: [...new Set(p.ex)], kind: k.id, std, name: k.name, keys: k.keys, want: k.want, pct: k.pct }); } return null; }
/** One answer. secs: how long they thought about it (none: no quick bonus). Returns { d: the dive after it, j: the verdict }. */
export function answer(d, text, secs) {
    const p = d.plan[d.i], j = judge(p, text); if (j.ok === null) return { d, j };
    if (j.ok && p.solo && d.tries) { j.pts /= 2; j.ft /= 2; j.half = true; }
    const n = Object.assign({}, d, { tries: d.tries + 1 }); if (d.best) { n.deeper = true; if (j.ok && j.pts > d.best.pts) n.best = Object.assign({ text }, j, { first: d.best.first, quick: d.best.quick }); return { d: n, j }; }
    if (j.ok) { j.quick = d.tries ? 0 : quickFt(p, j.ft, secs); n.best = Object.assign({ text, first: d.tries === 0 }, j); } return { d: n, j };
}
export const triesOf = (p) => (!p.solo ? DEPTH.tries : p.how.typed ? 2 : 1);
export const stuck = (d) => !d.best && d.tries >= triesOf(d.plan[d.i]);
/** Where they are: the prompts done, and the answer they have on this one with its quick bonus. Nothing is below the floor. */
export const depthNow = (d) => Math.min(DEPTH.floor, d.ft + (d.best ? d.best.ft + (d.best.quick || 0) : 0));
/** On to the next prompt (the better answer counts), or null after the last. */
export function next(d) {
    const p = d.plan[d.i], b = d.best, n = Object.assign({}, d, { log: d.log.concat([["Depth " + p.std, p.solo ? p.lvl : b ? b.tier : 1, b && b.first ? 1 : 0]]), done: (d.done || []).concat([{ std: p.std, name: p.name, ft: depthNow(d) - d.ft, text: b ? b.text : "" }]), ft: depthNow(d), first: d.first + (b && b.first ? 1 : 0), i: d.i + 1, tries: 0, best: null, deeper: false });
    if (b && b.way) { ways.push(b.way); if (ways.length > 35) ways.shift(); }
    n.over = n.i >= n.plan.length; if (!n.over) n.plan = n.plan.map((x, i) => (i === n.i ? { ...x, before: ways.slice() } : x)); return n;
}
export function round(d) { let st = 0, c = 0; d.log.forEach((x) => { c = x[2] ? c + 1 : 0; st = Math.max(st, c); }); return { g: "depth", n: d.log.length, r: d.first, st, hi: d.first, ft: d.ft, q: d.log, ...(d.std && { std: d.std }) }; }

/* ---------- the ocean: feet down (NOAA's ocean zones, rounded) and things found there ---------- */
export const ZONES = [["Sunlight zone", 0], ["Twilight zone", 660], ["Midnight zone", 3300], ["The abyss", 13100], ["The trenches", 19700]];
export const MARKS = [["Grand Canyon deep", 6000, "depth of the Grand Canyon"], ["Titanic wreck", 12500, "wreck of the Titanic"], ["Deepest fish filmed", 27300, "deepest fish ever filmed"]];
export const zoneOf = (ft) => ZONES.filter((z) => ft >= z[1]).pop()[0];
