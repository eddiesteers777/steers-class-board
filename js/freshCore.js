/* ==========================================
   Anchor Board — Fresh numbers: the tools every problem template uses (pure, no page code; tests: tools/fresh/).
   Dec 4, 2026. Eddie: problems "like magma math or delta math": new numbers every time, so practice never runs out
   and two students side by side don't have the same problem.

   A template picks its numbers from a seeded random stream (the same seed always builds the same problem, so the
   teacher's page can rebuild exactly what a student saw), works the answer out with exact fractions (never rounded
   decimals), and gives four choices whose wrong ones come from real mistakes.
   Notation is the question bank's: − for minus, × and ÷, {3/4} for a fraction, −1{1/4} for a mixed number.
========================================== */

/* ---------- a repeatable random stream ---------- */
function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function stream(seed) {
    let a = hash(seed);
    const next = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
    return {
        next, int,
        pick: (list) => list[Math.floor(next() * list.length)],
        sign: () => (next() < 0.5 ? -1 : 1),
        /** a whole number lo..hi with a random sign */
        signed: (lo, hi) => (next() < 0.5 ? -1 : 1) * int(lo, hi),
        shuffle: (list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    };
}

/* ---------- exact fractions (small numbers only: templates keep everything well inside safe integers) ---------- */
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export function F(n, d = 1) {
    if (!Number.isInteger(n) || !Number.isInteger(d) || d === 0) throw new Error("bad fraction " + n + "/" + d);
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d); return { n: n / g || 0, d: d / g };
}
export const add = (a, b) => F(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a, b) => F(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a, b) => F(a.n * b.n, a.d * b.d);
export const div = (a, b) => F(a.n * b.d, a.d * b.n);
export const neg = (a) => F(-a.n, a.d);
export const abs = (a) => F(Math.abs(a.n), a.d);
export const eq = (a, b) => a.n === b.n && a.d === b.d;
export const cmp = (a, b) => a.n * b.d - b.n * a.d;
export const isInt = (a) => a.d === 1;
/** A decimal like 2.25 as an exact fraction: dec(225, 2) = 225/100. */
export const cents = (n, places = 2) => F(n, 10 ** places);

const MINUS = "−";
/** −3, −{3/4}, or −1{1/4} (mixed: false keeps −{5/4}). */
export function frac(a, { mixed = true } = {}) {
    const s = a.n < 0 ? MINUS : "", n = Math.abs(a.n);
    if (a.d === 1) return s + n;
    if (!mixed || n < a.d) return s + "{" + n + "/" + a.d + "}";
    return s + Math.floor(n / a.d) + "{" + (n % a.d) + "/" + a.d + "}";
}
/** The exact decimal (−2.25), or null when it would repeat. */
export function decimal(a) {
    let d = a.d, k2 = 0, k5 = 0; while (d % 2 === 0) { d /= 2; k2++; } while (d % 5 === 0) { d /= 5; k5++; }
    if (d !== 1) return null;
    const places = Math.max(k2, k5), scaled = Math.abs(a.n) * (10 ** places / a.d);
    if (!Number.isSafeInteger(scaled)) return null;
    let t = String(scaled); if (places) { t = t.padStart(places + 1, "0"); t = t.slice(0, -places) + "." + t.slice(-places); }
    return (a.n < 0 ? MINUS : "") + t;
}
/** As a decimal when it ends, else as a fraction. */
export const num = (a) => decimal(a) ?? frac(a);
/** A number inside an expression: a negative after an operation sign goes in parentheses, 8 + (−3). */
export const term = (a, show = frac) => (a.n < 0 ? "(" + show(a) + ")" : show(a));
/** Long division: the digits after the point, split into the part before the repeat and the repeating part. */
export function digits(a) {
    let r = Math.abs(a.n) % a.d; const seen = new Map(), out = [];
    while (r && !seen.has(r)) { seen.set(r, out.length); r *= 10; out.push(Math.floor(r / a.d)); r %= a.d; }
    const whole = Math.floor(Math.abs(a.n) / a.d);
    if (!r) return { whole, pre: out.join(""), rep: "" };
    const at = seen.get(r); return { whole, pre: out.slice(0, at).join(""), rep: out.slice(at).join("") };
}
/** 0.4545… for a repeating decimal (a short repeat shown at least twice, 4 digits or more), 0.375 for one that ends. */
export function longDecimal(a) {
    const g = digits(a), s = a.n < 0 ? MINUS : "";
    if (!g.rep) return s + g.whole + (g.pre ? "." + g.pre : "");
    // a one-digit repeat shows three times (0.41666…, so it can't be read as "4166" repeating), a short one twice
    let t = g.pre + g.rep.repeat(g.rep.length === 1 ? 3 : g.rep.length < 3 ? 2 : 1); while (t.length < 4) t += g.rep;
    return s + g.whole + "." + t + "…";
}

/* ---------- choices ---------- */
/** A plain key for comparing two answers that read differently but are the same number ("−{5/4}" and "−1{1/4}"). */
export function sameKey(s) {
    const t = String(s).replace(/−/g, "-").replace(/\s+/g, "");
    let m = /^(-?)(\d+)\{(\d+)\/(\d+)\}(.*)$/.exec(t);
    if (m) { const v = F((+m[2] * +m[4] + +m[3]) * (m[1] ? -1 : 1), +m[4]); return v.n + "/" + v.d + m[5]; }
    m = /^(-?)\{(\d+)\/(\d+)\}(.*)$/.exec(t); if (m) { const v = F(+m[2] * (m[1] ? -1 : 1), +m[3]); return v.n + "/" + v.d + m[4]; }
    m = /^(-?\d+(?:\.\d+)?)(.*)$/.exec(t);
    if (m && !/^[\d./{}]/.test(m[2])) { const [w, f = ""] = m[1].replace("-", "").split("."), v = F((+(w + f)) * (m[1][0] === "-" ? -1 : 1), 10 ** f.length); return v.n + "/" + v.d + m[2]; }
    return t.toLowerCase();
}
/**
 * Four choices: the answer and three wrong ones from `wrong` (in order of how common the mistake is), then `spare`
 * if some were the same as the answer or each other. The answer's place comes from the stream, so over many
 * problems it lands on A, B, C and D evenly. Returns null if there aren't three different wrong answers.
 */
export function choices(r, answer, wrong, spare = []) {
    // Dec 4: also no two choices that read the same with the braces taken out ({15/56} and 1{5/56}): the answer checker can't tell them apart
    const loose = (s) => "~" + String(s).replace(/[{}\/\s]/g, "");
    const keys = new Set([sameKey(answer), loose(answer)]), out = [];
    for (const w of wrong.concat(spare)) { if (w == null || w === "") continue; const k = sameKey(w), l = loose(w); if (keys.has(k) || keys.has(l)) continue; keys.add(k); keys.add(l); out.push(String(w)); if (out.length === 3) break; }
    if (out.length < 3) return null;
    const mixed = r.shuffle(out), at = r.int(0, 3); mixed.splice(at, 0, String(answer)); return mixed;
}

/* ---------- algebra (Dec 4, Phase 2) ---------- */
/** The coefficient in front of a letter: x, −x, 3x, −{2/3}x, 0.5x (decimal: true writes 0.5x). */
export function coef(a, v = "x", { decimal: asDec = false } = {}) {
    if (a.n === 0) return "0";
    if (a.d === 1 && Math.abs(a.n) === 1) return (a.n < 0 ? MINUS : "") + v;
    return (asDec ? (decimal(a) ?? frac(a)) : frac(a, { mixed: false })) + v;
}
/** a·x + b written plainly: 3x − 7, −x + {1/2}, 4 (a = 0), 2x (b = 0). */
export function lin(a, b, v = "x", o = {}) {
    const show = (f) => (o.decimal ? (decimal(f) ?? frac(f)) : frac(f));
    if (a.n === 0) return show(b);
    const head = coef(a, v, o); if (b.n === 0) return head;
    return head + (b.n < 0 ? " − " : " + ") + show(abs(b));
}
/** "+ 5" or "− 5" after something (for building expressions by hand). */
export const plus = (b, show = frac) => (b.n < 0 ? " − " : " + ") + show(abs(b));
/** Money the bank's way: §12.50, −§4.25 (two places, § becomes $ on the student's page). */
export function money(a) {
    const c = mul(a, F(100)); if (c.d !== 1) throw new Error("not whole cents");
    const n = Math.abs(c.n); return (c.n < 0 ? MINUS : "") + "§" + Math.floor(n / 100) + "." + String(n % 100).padStart(2, "0");
}
/** Money with no cents shown when it is whole dollars: §12, §12.50. */
export const cash = (a) => (isInt(a) ? (a.n < 0 ? MINUS : "") + "§" + Math.abs(a.n) : money(a));
