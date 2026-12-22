/* ==========================================
   Anchor Board — Spot the Slip, the problems (no page). Dec 22 2026 (Eddie: "Next", phase 3 of the games audit).

   A worked problem, line by line, with one mistake a real student makes. Everything after the slip follows from it, so
   the wrong answer looks reasonable. The student finds the first line that goes wrong, then picks the line that fixes it.
   One in five has no slip at all, so "every line is right" is a real answer.

   A kind: { id, stds, lvl, name, make(r) } and make returns
     { q, base: the problem as math, good: [right lines], slips: [{ at, bad: [the lines from there on], why }],
       alt: { <line>: [other wrong lines for that spot] }, pos: true when the unknown is a length }.
   Every problem is checked as it is built (meaning below): the right lines all agree with the problem, the slip does not,
   the lines after it agree with the slip, and no wrong choice is really right. Numbers that fail are thrown out.
   Notation is the question bank's: − × ÷ ² and {3/4}. The game's rounds, levels and record are js/climbCore.js.
========================================== */
import { stream, gcd } from "./freshCore.js?v=2";

/* ---------- what a line of math means ---------- */
const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹", sup = (n) => String(n).replace(/-/g, "⁻").replace(/\d/g, (d) => SUPS[d]);
const TOK = /\s*(\d[\d,]*(?:\.\d+)?|[a-z]|[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+|[−+×÷/(){}|])/y;
/** An expression as a function of its one unknown, or null when it can't be read. */
function expr(text) {
    const t = []; TOK.lastIndex = 0; const s = text.trim();
    while (TOK.lastIndex < s.length) { const m = TOK.exec(s); if (!m) return null; t.push(m[1]); if (/^\s*$/.test(s.slice(TOK.lastIndex))) break; }
    let i = 0, bars = 0; const bad = () => { throw new Error("math"); };
    const sum = () => { let a = prod(); while (t[i] === "+" || t[i] === "−") { const o = t[i++], l = a, r = prod(); a = o === "+" ? (x) => l(x) + r(x) : (x) => l(x) - r(x); } return a; };
    const starts = (k) => k != null && (/^[\da-z({]/.test(k) || (k === "|" && !bars));
    const prod = () => { let a = neg(); for (;;) { const o = t[i], l = a; if (o === "×" || o === "÷" || o === "/") { i++; const r = neg(); a = o === "×" ? (x) => l(x) * r(x) : (x) => l(x) / r(x); } else if (starts(o)) { const r = pow(); a = (x) => l(x) * r(x); } else return a; } };
    const neg = () => { if (t[i] === "−") { i++; const a = neg(); return (x) => -a(x); } let a = pow(); while (starts(t[i])) { const l = a, r = pow(); a = (x) => l(x) * r(x); } return a; };   // 2(3) and 5x hold together before ÷
    const pow = () => { let a = atom(); while (t[i] && /^[⁻⁰-⁹¹²³]/.test(t[i])) { const n = +t[i++].replace(/⁻/g, "-").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => SUPS.indexOf(c)), l = a; a = (x) => l(x) ** n; } return a; };
    const atom = () => {
        const k = t[i++]; if (k == null) bad();
        if (/^\d/.test(k)) { const n = +k.replace(/,/g, ""); return () => n; }
        if (/^[a-z]$/.test(k)) return (x) => x;
        if (k === "(" || k === "{") { const was = bars; bars = 0; const a = sum(); bars = was; if (t[i++] !== (k === "(" ? ")" : "}")) bad(); return a; }
        if (k === "|") { bars++; const a = sum(); if (t[i++] !== "|") bad(); bars--; return (x) => Math.abs(a(x)); }
        return bad();
    };
    try { const a = sum(); return i === t.length ? a : null; } catch (e) { return null; }
}
const close = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
function roots(f, pos) {
    const out = [], add = (x) => { if ((!pos || x > 0) && !out.some((y) => Math.abs(x - y) < 1e-4)) out.push(x); };
    for (let x = -150.25; x < 150; x += 0.5) {
        let a = x, b = x + 0.5, fa = f(a), fb = f(b); if (Math.abs(fa) < 1e-9) { add(a); continue; }
        if (fa * fb >= 0) continue; for (let k = 0; k < 50; k++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) { b = m; } else { a = m; fa = fm; } } add((a + b) / 2);
    }
    return out.sort((a, b) => a - b);
}
/** What a line says: the solutions of an equation, the numbers an inequality allows, or an expression's values. null: can't be read. */
export function meaning(line, pos) {
    const parts = String(line).split(" or "), cmpAt = /[=≈<>≤≥]/;
    if (!cmpAt.test(line)) { const f = expr(line); return f ? { k: "value", v: [1.7, 2.3, 3.1].map(f) } : null; }
    let sols = [], near = false, allow = null;
    for (const p of parts) {
        const m = /^([^=≈<>≤≥]+)([=≈<>≤≥])([^=≈<>≤≥]+)$/.exec(p); if (!m) return null;
        const a = expr(m[1]), b = expr(m[3]); if (!a || !b) return null;
        if (m[2] === "=" || m[2] === "≈") { near = near || m[2] === "≈"; sols = sols.concat(roots((x) => a(x) - b(x), pos)); }
        else { allow = ""; for (let x = -100.25; x <= 100; x += 0.5) { const d = a(x) - b(x); allow += (/[<≤]/.test(m[2]) ? d < 0 : d > 0) ? "1" : "0"; } allow += /[≤≥]/.test(m[2]) ? "e" : "o"; }
    }
    return allow != null ? { k: "allow", v: allow } : { k: "sols", v: [...new Set(sols.map((x) => Math.round(x * 1e6) / 1e6))].sort((a, b) => a - b), near };
}
export function same(a, b) {
    if (!a || !b || a.k !== b.k) return false;
    if (a.k === "allow") return a.v === b.v;
    return a.v.length === b.v.length && a.v.every((x, i) => (a.near || b.near ? Math.abs(x - b.v[i]) < 0.06 : close(x, b.v[i])));
}
/** Is this problem sound? The rules at the top of the file. */
export function sound(p) {
    const M = (l) => meaning(l, p.pos), base = M(p.base), live = (m) => m && (m.k !== "sols" || m.v.length > 0) && (m.k !== "allow" || /1/.test(m.v)) && (m.k !== "value" || m.v.every(isFinite));
    if (!live(base) || !p.good.every((l) => same(M(l), base))) return false;
    return p.slips.every((s) => { const b = M(s.bad[0]); return s.at + s.bad.length <= p.good.length && live(b) && !same(b, base) && s.bad.every((l) => same(M(l), b)); });
}

/* ---------- writing math ---------- */
const N = (n) => String(n).replace("-", "−"), P = (n) => (n < 0 ? "(" + N(n) + ")" : N(n));
const X = (a, v = "x") => (a === 1 ? v : a === -1 ? "−" + v : N(a) + v);
const plus = (n) => (n < 0 ? " − " + -n : " + " + n), plusX = (a, v = "x") => (a < 0 ? " − " : " + ") + X(Math.abs(a), v);
const Fr = (a, b) => { const neg = a * b < 0 ? "−" : "", g = gcd(a, b); a = Math.abs(a) / g; b = Math.abs(b) / g; return neg + (b === 1 ? a : "{" + a + "/" + b + "}"); };
const near = (x) => { const r = Math.round(x * 10) / 10; return Number.isInteger(x) ? "= " + x : "≈ " + r; };
const whole = (...a) => a.every((x) => Number.isInteger(x) && x !== 0 && Math.abs(x) <= 200);

const KINDS = [
    /* ---- 7th grade ---- */
    { id: "neg", stds: ["7.4"], lvl: 1, name: "Subtracting a negative", make(r) {
        const a = -r.int(3, 12), b = r.int(2, 9), c = r.int(2, 9), s = a + b, w = a - b; if (!s || s === c || s === -c) return null;
        return { q: "Simplify: " + N(a) + " − (−" + b + ") − " + c, base: N(a) + " − (−" + b + ") − " + c, good: [N(a) + " + " + b + " − " + c, N(s) + " − " + c, N(s - c)],
            slips: [{ at: 0, bad: [N(a) + " − " + b + " − " + c, N(w) + " − " + c, N(w - c)], why: "Subtracting a negative is the same as adding. − (−" + b + ") becomes + " + b + "." },
                { at: 1, bad: [N(w) + " − " + c, N(w - c)], why: N(a) + " + " + b + " goes up " + b + " from " + N(a) + ", so it is " + N(s) + ". The signs are different, so the sizes don't add." },
                { at: 2, bad: [N(s + c)], why: "Subtracting " + c + " goes down " + c + " from " + N(s) + ", to " + N(s - c) + "." }],
            alt: { 0: [N(-a) + " + " + b + " − " + c, N(a) + " + " + b + " + " + c], 1: [N(-s) + " − " + c, N(s) + " + " + c], 2: [N(-(s - c)), N(s - c - 1)] } }; } },
    { id: "order", stds: ["7.4", "7.5"], lvl: 2, name: "Order of operations with integers", make(r) {
        const a = r.int(5, 14), b = r.int(2, 4), c = r.int(1, 5), d = c + r.int(2, 6), e = c - d; if (a === b) return null;
        return { q: "Simplify: " + a + " − " + b + "(" + c + " − " + d + ")", base: a + " − " + b + "(" + c + " − " + d + ")", good: [a + " − " + b + "(" + N(e) + ")", a + " + " + -b * e, N(a - b * e)],
            slips: [{ at: 0, bad: ["(" + a + " − " + b + ")(" + N(e) + ")", N(a - b) + "(" + N(e) + ")", N((a - b) * e)], why: "The " + b + " multiplies the parentheses first. " + a + " − " + b + " can't be done before that." },
                { at: 1, bad: [a + " − " + -b * e, N(a + b * e)], why: "−" + b + " times " + N(e) + " is positive " + -b * e + ", because a negative times a negative is positive." },
                { at: 0, bad: [a + " − " + b + "(" + -e + ")", a + " − " + -b * e, N(a + b * e)], why: c + " − " + d + " is below zero. It is " + N(e) + ", not " + -e + "." }],
            alt: { 0: [a + " + " + b + "(" + N(e) + ")"], 1: [a + " + " + (-b * e + b), (a - b) + " + " + -e], 2: [N(a + b * e)] } }; } },
    { id: "fdiv", stds: ["7.5", "7.4"], lvl: 2, name: "Dividing fractions", make(r) {
        const b = r.int(3, 9), a = r.int(1, b - 1), d = r.int(3, 9), c = r.int(2, d - 1), n = a * d, m = b * c; if (gcd(a, b) > 1 || gcd(c, d) > 1 || gcd(n, m) === 1 || n === m || a === c || b === d) return null;
        const f = (x, y) => "{" + x + "/" + y + "}", g = gcd(a * c, b * d);
        return { q: "Divide: −" + f(a, b) + " ÷ " + f(c, d), base: "−" + f(a, b) + " ÷ " + f(c, d), good: ["−" + f(a, b) + " × " + f(d, c), "−" + f(n, m), Fr(-n, m)],
            slips: [{ at: 0, bad: ["−" + f(a, b) + " × " + f(c, d), "−" + f(a * c, b * d), Fr(-a * c, b * d)], why: "To divide, multiply by the flip of the second fraction. " + f(c, d) + " has to become " + f(d, c) + "." },
                { at: 0, bad: ["−" + f(b, a) + " × " + f(c, d), "−" + f(b * c, a * d), Fr(-b * c, a * d)], why: "The second fraction flips, not the first one." },
                { at: 1, bad: [f(n, m), Fr(n, m)], why: "A negative times a positive is negative, so the minus sign stays." }],
            alt: { 0: [f(a, b) + " × " + f(d, c), "−" + f(b, a) + " × " + f(d, c)], 1: ["−" + f(a + d, b + c), "−" + f(m, n)], 2: [Fr(-m, n)] }, g }; } },
    { id: "dist", stds: ["7.6"], lvl: 1, name: "Distribute, then combine", make(r) {
        const a = r.int(2, 7), b = r.int(2, 9), c = r.int(2, 9);
        return { q: "Simplify: " + a + "(x + " + b + ") + " + c + "x", base: a + "(x + " + b + ") + " + c + "x", good: [a + "x + " + a * b + " + " + c + "x", (a + c) + "x + " + a * b],
            slips: [{ at: 0, bad: [a + "x + " + b + " + " + c + "x", (a + c) + "x + " + b], why: "The " + a + " multiplies both terms inside, so " + a + " × " + b + " is " + a * b + "." },
                { at: 1, bad: [(a + c + a * b) + "x"], why: "Only the x terms combine. " + a * b + " has no x, so it stays by itself." }],
            alt: { 0: [a + "x + " + (a + b) + " + " + c + "x", "x + " + a * b + " + " + c + "x"], 1: [a * c + "x + " + a * b, (a + c) + "x² + " + a * b] } }; } },
    { id: "ndist", stds: ["7.6"], lvl: 2, name: "Distributing a negative", make(r) {
        const a = r.int(2, 6), b = r.int(2, 9), c = r.int(a + 1, 12), k = c - a;
        const t = X(k) + " + " + a * b, u = X(k) + " − " + a * b;
        return { q: "Simplify: " + c + "x − " + a + "(x − " + b + ")", base: c + "x − " + a + "(x − " + b + ")", good: [c + "x − " + a + "x + " + a * b, t],
            slips: [{ at: 0, bad: [c + "x − " + a + "x − " + a * b, u], why: "The number in front is −" + a + ". −" + a + " times −" + b + " is +" + a * b + "." },
                { at: 0, bad: [c + "x − " + a + "x − " + b, X(k) + " − " + b], why: "The −" + a + " multiplies both terms, and a negative times a negative is positive." },
                { at: 1, bad: [(c + a) + "x + " + a * b], why: c + "x − " + a + "x is " + X(k) + ". The " + a + "x is being taken away." }],
            alt: { 0: [c + "x + " + a + "x + " + a * b, c + "x − " + a + "x + " + b], 1: [u, (k + a * b) + "x"] } }; } },
    { id: "frac3", stds: ["7.6"], lvl: 3, name: "Expanding with a fraction", make(r) {
        const m = r.int(2, 5), u = r.int(1, 5), v = r.int(1, 6), c = r.int(1, 6), d = r.int(1, 9), k = u - c; if (!k || m * v === v || u * m === 1) return null;
        const f = "{1/" + m + "}";
        return { q: "Simplify: " + f + "(" + m * u + "x − " + m * v + ") − (" + X(c) + " − " + d + ")", base: f + "(" + m * u + "x − " + m * v + ") − (" + X(c) + " − " + d + ")", good: [X(u) + " − " + v + " − (" + X(c) + " − " + d + ")", X(u) + " − " + v + " − " + X(c) + " + " + d, X(k) + (d - v ? plus(d - v) : "")],
            slips: [{ at: 0, bad: [X(u) + " − " + m * v + " − (" + X(c) + " − " + d + ")", X(u) + " − " + m * v + " − " + X(c) + " + " + d, X(k) + (d - m * v ? plus(d - m * v) : "")], why: "The " + f + " multiplies both terms, so " + m * v + " becomes " + v + "." },
                { at: 1, bad: [X(u) + " − " + v + " − " + X(c) + " − " + d, X(k) + plus(-d - v)], why: "The minus sign in front changes both signs inside: − (" + X(c) + " − " + d + ") is − " + X(c) + " + " + d + "." }],
            alt: { 0: [X(m * u) + " − " + v + " − (" + X(c) + " − " + d + ")", X(u) + " + " + v + " − (" + X(c) + " − " + d + ")"], 1: [X(u) + " − " + v + " + " + X(c) + " − " + d, X(u) + " − " + v + " + " + X(c) + " + " + d] } }; } },
    { id: "temp", stds: ["7.8", "7.5"], lvl: 2, name: "A story with integers", make(r) {
        const a = r.int(6, 15), b = r.int(2, 5), h = r.int(2, 5), d = r.int(2, 9), s = -a + b * h; if (!whole(s, s - d, h - a, b - a) || b === h) return null;
        return { q: "It is −" + a + "°F. The temperature goes up " + b + "° an hour for " + h + " hours, then drops " + d + "°. What is it now?", base: "−" + a + " + " + b + " × " + h + " − " + d, good: ["−" + a + " + " + b + " × " + h + " − " + d, "−" + a + " + " + b * h + " − " + d, N(s) + " − " + d, N(s - d)],
            slips: [{ at: 0, bad: ["−" + a + " + " + b + " + " + h + " − " + d, "−" + a + " + " + (b + h) + " − " + d, N(b + h - a) + " − " + d, N(b + h - a - d)], why: "It goes up " + b + "° every hour, so " + h + " hours is " + b + " × " + h + ", not " + b + " + " + h + "." },
                { at: 1, bad: [N(b - a) + " × " + h + " − " + d, N((b - a) * h) + " − " + d, N((b - a) * h - d)], why: "Multiply before adding. " + b + " × " + h + " comes first." },
                { at: 2, bad: [N(-a - b * h) + " − " + d, N(-a - b * h - d)], why: "−" + a + " + " + b * h + " goes up from −" + a + ", so it is " + N(s) + "." }],
            alt: { 0: [a + " + " + b + " × " + h + " − " + d, "−" + a + " + " + b + " × " + h + " + " + d], 1: ["−" + a + " + " + (b + h) + " − " + d, a + " + " + b * h + " − " + d], 2: [N(-s) + " − " + d, N(s) + " + " + d] } }; } },
    { id: "off", stds: ["7.3"], lvl: 2, name: "Percent off", make(r) {
        const p = r.pick([10, 20, 25, 40]), c = r.int(2, 12) * 20, o = c * p / 100, D = "0." + (p % 10 ? p : p / 10); if (o === p || c - p <= 0) return null;
        return { q: "A §" + c + " pair of cleats is " + p + "% off. What is the sale price?", base: c + " − " + D + " × " + c, good: [c + " − " + D + " × " + c, c + " − " + o, N(c - o)],
            slips: [{ at: 0, bad: [D + " × " + c, N(o)], why: D + " × " + c + " is only the discount. The sale price is what is left after taking it off." },
                { at: 1, bad: [c + " − " + p, N(c - p)], why: p + "% is not §" + p + ". " + p + "% of " + c + " is " + o + "." }],
            alt: { 0: [c + " + " + D + " × " + c, c + " − " + p], 1: [c + " + " + o, N(o)] } }; } },
    { id: "two", stds: ["7.9"], lvl: 1, name: "Two-step equations", make(r) {
        const p = r.int(2, 9), x = r.signed(2, 9), q = r.int(2, 12), c = p * x + q; if (!whole(c, (c + q) / p) || c === q) return null;
        return { q: "Solve: " + p + "x + " + q + " = " + N(c), base: p + "x + " + q + " = " + N(c), good: [p + "x = " + N(c - q), "x = " + N(x)],
            slips: [{ at: 0, bad: [p + "x = " + N(c + q), "x = " + N((c + q) / p)], why: "To undo + " + q + ", subtract " + q + " from both sides." },
                { at: 1, bad: ["x = " + N(c - q - p)], why: p + "x means " + p + " times x, so divide by " + p + ". Subtracting " + p + " doesn't undo it." }],
            alt: { 0: [p + "x = " + N(q - c), (p + q) + "x = " + N(c)], 1: ["x = " + N(-x), "x = " + N((c - q) * p)] } }; } },
    { id: "par", stds: ["7.9"], lvl: 2, name: "Equations with parentheses", make(r) {
        const p = r.int(2, 6), x = r.signed(1, 9), q = r.int(2, 9), c = p * (x - q); if (!whole(c, (c + q) / p, (c - p * q) / p) || c + p * q === 0) return null;
        return { q: "Solve: " + p + "(x − " + q + ") = " + N(c), base: p + "(x − " + q + ") = " + N(c), good: [p + "x − " + p * q + " = " + N(c), p + "x = " + N(c + p * q), "x = " + N(x)],
            slips: [{ at: 0, bad: [p + "x − " + q + " = " + N(c), p + "x = " + N(c + q), "x = " + N((c + q) / p)], why: "The " + p + " multiplies both terms inside, so " + q + " becomes " + p * q + "." },
                { at: 1, bad: [p + "x = " + N(c - p * q), "x = " + N((c - p * q) / p)], why: "To undo − " + p * q + ", add " + p * q + " to both sides." }],
            alt: { 0: [p + "x + " + p * q + " = " + N(c), "x − " + p * q + " = " + N(c)], 1: [p + "x = " + N(-c - p * q), N(p - p * q) + "x = " + N(c)], 2: ["x = " + N(-x), "x = " + N(p * x - p)] } }; } },
    { id: "ineq", stds: ["7.9", "Alg I.11"], lvl: 3, name: "Inequalities with a negative", make(r) {
        const p = r.int(2, 6), x = r.signed(1, 8), q = r.int(2, 12), c = q - p * x, up = r.next() < 0.5, s = up ? ">" : "≤", f = up ? "<" : "≥"; if (!whole(c, c - q, (c + q) / p)) return null;
        return { q: "Solve: " + q + " − " + p + "x " + s + " " + N(c), base: q + " − " + p + "x " + s + " " + N(c), good: ["−" + p + "x " + s + " " + N(c - q), "x " + f + " " + N(x)],
            slips: [{ at: 1, bad: ["x " + s + " " + N(x)], why: "Dividing both sides by a negative turns the sign around, so " + s + " becomes " + f + "." },
                { at: 0, bad: ["−" + p + "x " + s + " " + N(c + q), "x " + f + " " + N(-(c + q) / p)], why: "To undo the " + q + ", subtract " + q + " from both sides." },
                { at: 1, bad: ["x " + f + " " + N(-x)], why: N(c - q) + " ÷ (−" + p + ") is " + N(x) + ". Check the signs when you divide." }],
            alt: { 0: [p + "x " + s + " " + N(c - q), "−" + p + "x " + f + " " + N(c - q)], 1: ["x " + s + " " + N(-x)] } }; } },
    /* ---- 8th grade ---- */
    { id: "xmul", stds: ["8.3"], lvl: 1, name: "Multiplying powers", make(r) {
        const a = r.int(2, 6), b = r.int(2, 6), m = r.int(2, 6), n = r.int(2, 6); if (m === n || a + b === a * b || m * n === m + n) return null;
        return { q: "Simplify: " + a + "x" + sup(m) + " × " + b + "x" + sup(n), base: a + "x" + sup(m) + " × " + b + "x" + sup(n), good: [a * b + " × x" + sup(m) + " × x" + sup(n), a * b + "x" + sup(m + n)],
            slips: [{ at: 0, bad: [(a + b) + " × x" + sup(m) + " × x" + sup(n), (a + b) + "x" + sup(m + n)], why: "The numbers in front multiply: " + a + " × " + b + " is " + a * b + "." },
                { at: 1, bad: [a * b + "x" + sup(m * n)], why: "When you multiply powers with the same base, the exponents add: " + m + " + " + n + " is " + (m + n) + "." }],
            alt: { 0: [a * b + " × x" + sup(m) + " + x" + sup(n), a * b + " × x" + sup(m * n)], 1: [a * b + "x" + sup(Math.abs(m - n)), (a + b) + "x" + sup(m + n)] } }; } },
    { id: "xpow", stds: ["8.3"], lvl: 2, name: "A power of a product", make(r) {
        const a = r.int(2, 5), m = r.int(2, 5), n = r.pick([2, 3]), k = r.int(2, 6), A = a ** n; if (m * n === m + n || A > 64) return null;
        return { q: "Simplify: (" + a + "x" + sup(m) + ")" + sup(n) + " × x" + sup(k), base: "(" + a + "x" + sup(m) + ")" + sup(n) + " × x" + sup(k), good: [a + sup(n) + " × (x" + sup(m) + ")" + sup(n) + " × x" + sup(k), A + " × x" + sup(m * n) + " × x" + sup(k), A + "x" + sup(m * n + k)],
            slips: [{ at: 0, bad: [a + " × (x" + sup(m) + ")" + sup(n) + " × x" + sup(k), a + " × x" + sup(m * n) + " × x" + sup(k), a + "x" + sup(m * n + k)], why: "The outside exponent goes on the " + a + " too, not just the x." },
                { at: 1, bad: [A + " × x" + sup(m + n) + " × x" + sup(k), A + "x" + sup(m + n + k)], why: "A power of a power multiplies the exponents: " + m + " × " + n + " is " + m * n + "." },
                { at: 2, bad: [A + "x" + sup(m * n * k)], why: "x" + sup(m * n) + " × x" + sup(k) + " adds the exponents: " + m * n + " + " + k + " is " + (m * n + k) + "." }],
            alt: { 0: [a * n + " × (x" + sup(m) + ")" + sup(n) + " × x" + sup(k)], 1: [a * n + " × x" + sup(m * n) + " × x" + sup(k), A + " × x" + sup(m ** n) + " × x" + sup(k)], 2: [a + "x" + sup(m * n + k), A + "x" + sup(m + n + k)] } }; } },
    { id: "xneg", stds: ["8.3"], lvl: 3, name: "Negative exponents", make(r) {
        const b = r.pick([2, 3, 5]), m = r.int(2, 5), k = r.int(2, b === 2 ? 5 : b === 3 ? 3 : 2), n = m + k, v = b ** k; if (n === m) return null;
        return { q: "Simplify: " + b + sup(m) + " ÷ " + b + sup(n), base: b + sup(m) + " ÷ " + b + sup(n), good: [b + sup(-k), "{1/" + b + sup(k) + "}", "{1/" + v + "}"],
            slips: [{ at: 0, bad: [b + sup(k), String(v)], why: "Top exponent minus bottom exponent: " + m + " − " + n + " is −" + k + "." },
                { at: 1, bad: ["−" + b + sup(k), "−" + v], why: "A negative exponent means 1 over the power. It doesn't make the number negative." },
                { at: 2, bad: ["{1/" + b * k + "}"], why: b + sup(k) + " is " + b + " multiplied " + k + " times, which is " + v + ", not " + b + " × " + k + "." }],
            alt: { 0: [b + sup(m + n), "1" + sup(-k)], 1: [b + sup(k), "{1/" + b + "}"], 2: ["{" + v + "/1}", "−" + v] } }; } },
    { id: "root", stds: ["8.4"], lvl: 1, name: "Solving with a square root", make(r) {
        const x = r.int(3, 12), b = r.int(2, 20), c = x * x + b, s = Math.sqrt(c + b); if (x * x === 2 * x) return null;
        return { q: "Solve: x² + " + b + " = " + c, base: "x² + " + b + " = " + c, good: ["x² = " + x * x, "x = " + x + " or x = −" + x],
            slips: [{ at: 1, bad: ["x = " + x], why: "−" + x + " times −" + x + " is also " + x * x + ", so there are two answers." },
                { at: 0, bad: ["x² = " + (c + b), "x " + near(s) + " or x " + near(s).replace(/ (?=\d)/, " −")], why: "To undo + " + b + ", subtract " + b + " from both sides." },
                { at: 1, bad: ["x = " + Fr(x * x, 2) + " or x = " + Fr(-x * x, 2)], why: "The opposite of squaring is the square root, not half. " + x + " × " + x + " is " + x * x + "." }],
            alt: { 0: ["x² = " + (b - c < 0 ? "−" + (c - b) : c), "x = " + (c - b)], 1: ["x = " + x * x + " or x = −" + x * x] } }; } },
    { id: "times", stds: ["8.5"], lvl: 1, name: "How many times as great", make(r) {
        const b = r.int(2, 4), t = r.int(2, 4), a = b * t, m = r.int(6, 9), n = r.int(2, 4), k = m - n; if (a > 9 || a - b === t) return null;
        return { q: "How many times as great is " + a + " × 10" + sup(m) + " as " + b + " × 10" + sup(n) + "?", base: "(" + a + " × 10" + sup(m) + ") ÷ (" + b + " × 10" + sup(n) + ")", good: ["(" + a + " ÷ " + b + ") × (10" + sup(m) + " ÷ 10" + sup(n) + ")", t + " × 10" + sup(k), comma(t * 10 ** k)],
            slips: [{ at: 1, bad: [t + " × 10" + sup(m + n), comma(t * 10 ** (m + n))], why: "Dividing powers of 10 subtracts the exponents: " + m + " − " + n + " is " + k + "." },
                { at: 1, bad: [(a - b) + " × 10" + sup(k), comma((a - b) * 10 ** k)], why: "The numbers in front divide too: " + a + " ÷ " + b + " is " + t + "." },
                { at: 2, bad: [comma(t * 10 ** (k - 1))], why: "10" + sup(k) + " has " + k + " zeros." }],
            alt: { 0: ["(" + a + " − " + b + ") × (10" + sup(m) + " ÷ 10" + sup(n) + ")"], 1: [t + " × 10" + sup(k + 1)], 2: [comma(t * 10 ** (k + 1)), comma(t * 10 * k)] } }; } },
    { id: "sci", stds: ["8.6"], lvl: 2, name: "Multiplying in scientific notation", make(r) {
        const a = r.int(3, 9), b = r.int(3, 9), m = r.int(3, 8), n = r.int(2, 7), t = a * b, s = m + n, D = t % 10 ? String(t / 10) : String(t / 10); if (t < 12 || m === n || m * n === s) return null;
        const h = "(" + a + " × " + b + ") × (10" + sup(m) + " × 10" + sup(n) + ")";
        return { q: "Multiply, and write the answer in scientific notation: (" + a + " × 10" + sup(m) + ")(" + b + " × 10" + sup(n) + ")", base: "(" + a + " × 10" + sup(m) + ")(" + b + " × 10" + sup(n) + ")", good: [h, t + " × 10" + sup(s), D + " × 10" + sup(s + 1)],
            slips: [{ at: 1, bad: [t + " × 10" + sup(m * n), D + " × 10" + sup(m * n + 1)], why: "Multiplying powers of 10 adds the exponents: " + m + " + " + n + " is " + s + "." },
                { at: 2, bad: [D + " × 10" + sup(s - 1)], why: t + " became " + D + ", which is 10 times smaller. The power of 10 has to go up by 1 to keep the number the same." },
                { at: 1, bad: [(a + b) + " × 10" + sup(s), (a + b >= 10 ? (a + b) / 10 + " × 10" + sup(s + 1) : (a + b) + " × 10" + sup(s))], why: "The numbers in front multiply: " + a + " × " + b + " is " + t + "." }],
            alt: { 1: [t + " × 10" + sup(Math.abs(m - n)), t + " × 100" + sup(s)], 2: [D + " × 10" + sup(s), D + " × 10" + sup(s + 2)] } }; } },
    { id: "both", stds: ["8.11"], lvl: 1, name: "Variables on both sides", make(r) {
        const c = r.int(2, 6), a = c + r.int(2, 6), x = r.signed(1, 9), b = r.int(2, 12), d = (a - c) * x + b, k = a - c; if (!whole(d, d - b, (d + b) / k)) return null;
        return { q: "Solve: " + a + "x + " + b + " = " + c + "x" + plus(d), base: a + "x + " + b + " = " + c + "x" + plus(d), good: [k + "x + " + b + " = " + N(d), k + "x = " + N(d - b), "x = " + N(x)],
            slips: [{ at: 0, bad: [(a + c) + "x + " + b + " = " + N(d), (a + c) + "x = " + N(d - b), "x = " + Fr(d - b, a + c)], why: "Subtract " + c + "x from both sides. " + a + "x − " + c + "x is " + k + "x." },
                { at: 1, bad: [k + "x = " + N(d + b), "x = " + N((d + b) / k)], why: "To undo + " + b + ", subtract " + b + " from both sides." }],
            alt: { 0: [k + "x = " + N(d + b), k + "x − " + b + " = " + N(d)], 1: [k + "x = " + N(b - d), (k + b) + "x = " + N(d)], 2: ["x = " + N(-x), "x = " + N(d - b - k)] } }; } },
    { id: "bothp", stds: ["8.11"], lvl: 2, name: "Parentheses and like terms", make(r) {
        const a = r.int(2, 6), b = r.int(2, 8), c = r.int(2, 6), x = r.signed(1, 9), d = a * (x + b) + c * x, k = a + c; if (!whole(d, d - a * b, (d - b) / k)) return null;
        return { q: "Solve: " + a + "(x + " + b + ") + " + c + "x = " + N(d), base: a + "(x + " + b + ") + " + c + "x = " + N(d), good: [a + "x + " + a * b + " + " + c + "x = " + N(d), k + "x + " + a * b + " = " + N(d), k + "x = " + N(d - a * b), "x = " + N(x)],
            slips: [{ at: 0, bad: [a + "x + " + b + " + " + c + "x = " + N(d), k + "x + " + b + " = " + N(d), k + "x = " + N(d - b), "x = " + N((d - b) / k)], why: "The " + a + " multiplies both terms inside, so " + b + " becomes " + a * b + "." },
                { at: 2, bad: [k + "x = " + N(d + a * b), "x = " + Fr(d + a * b, k)], why: "To undo + " + a * b + ", subtract " + a * b + " from both sides." },
                { at: 1, bad: [(a * c) + "x + " + a * b + " = " + N(d), (a * c) + "x = " + N(d - a * b), "x = " + Fr(d - a * b, a * c)], why: a + "x + " + c + "x adds to " + k + "x. The numbers in front don't multiply." }],
            alt: { 0: ["x + " + a * b + " + " + c + "x = " + N(d), a + "x + " + (a + b) + " + " + c + "x = " + N(d)], 1: [(k + a * b) + "x = " + N(d), k + "x − " + a * b + " = " + N(d)], 2: [k + "x = " + N(a * b - d)] } }; } },
    { id: "bothn", stds: ["8.11"], lvl: 3, name: "Subtracting a group", make(r) {
        const a = r.int(5, 20), b = r.int(2, 6), c = r.int(2, 6), x = r.signed(1, 9), d = a - b * (x - c), T = a + b * c, U = a - b * c; if (!whole(d, d - T, U, (d - U) / b) || a === b) return null;
        return { q: "Solve: " + a + " − " + b + "(x − " + c + ") = " + N(d), base: a + " − " + b + "(x − " + c + ") = " + N(d), good: [a + " − " + b + "x + " + b * c + " = " + N(d), T + " − " + b + "x = " + N(d), "−" + b + "x = " + N(d - T), "x = " + N(x)],
            slips: [{ at: 0, bad: [a + " − " + b + "x − " + b * c + " = " + N(d), N(U) + " − " + b + "x = " + N(d), "−" + b + "x = " + N(d - U), "x = " + N(-(d - U) / b)], why: "−" + b + " times −" + c + " is +" + b * c + ". The minus sign goes with the " + b + "." },
                { at: 3, bad: ["x = " + N(-x)], why: N(d - T) + " ÷ (−" + b + ") is " + N(x) + ". Divide by −" + b + ", not " + b + "." }],
            alt: { 0: [a + " − " + b + "x + " + c + " = " + N(d), N(a - b) + "(x − " + c + ") = " + N(d)], 3: ["x = " + N(d - T + b), "x = " + N((d - T) * b)] } }; } },
    { id: "flin", stds: ["8.14"], lvl: 1, name: "Evaluating a function", make(r) {
        const a = r.int(2, 9), x = -r.int(2, 8), b = r.int(2, 12), v = a * x;
        return { q: "f(x) = " + a + "x − " + b + ". Find f(" + N(x) + ").", base: a + "(" + N(x) + ") − " + b, good: [a + "(" + N(x) + ") − " + b, N(v) + " − " + b, N(v - b)],
            slips: [{ at: 1, bad: [-v + " − " + b, N(-v - b)], why: a + " times " + N(x) + " is negative: " + N(v) + "." },
                { at: 0, bad: [a + " − " + -x + " − " + b, N(a + x) + " − " + b, N(a + x - b)], why: a + "x means " + a + " times x, so " + N(x) + " goes in parentheses." },
                { at: 2, bad: [N(v + b)], why: "Subtracting " + b + " goes down from " + N(v) + ", to " + N(v - b) + "." }],
            alt: { 0: [a + "(" + -x + ") − " + b], 1: [N(v) + " + " + b, N(a + x) + " − " + b], 2: [N(b - v), N(-v - b)] } }; } },
    { id: "fsq", stds: ["8.14"], lvl: 2, name: "Evaluating with a square", make(r) {
        const a = r.int(2, 5), x = -r.int(2, 6), b = r.int(2, 12), s = x * x;
        return { q: "f(x) = " + a + "x² − " + b + ". Find f(" + N(x) + ").", base: a + "(" + N(x) + ")² − " + b, good: [a + "(" + N(x) + ")² − " + b, a + "(" + s + ") − " + b, a * s + " − " + b, N(a * s - b)],
            slips: [{ at: 1, bad: [a + "(−" + s + ") − " + b, "−" + a * s + " − " + b, N(-a * s - b)], why: N(x) + " times " + N(x) + " is positive " + s + "." },
                { at: 1, bad: ["(" + N(a * x) + ")² − " + b, a * a * s + " − " + b, N(a * a * s - b)], why: "The exponent goes with the " + N(x) + " only. Square first, then multiply by " + a + "." },
                { at: 1, bad: [a + "(" + N(2 * x) + ") − " + b, N(2 * a * x) + " − " + b, N(2 * a * x - b)], why: "Squaring is " + N(x) + " times itself, not times 2." }],
            alt: { 0: [a + "(" + N(x) + ") − " + b], 2: [(a + s) + " − " + b] } }; } },
    { id: "slope", stds: ["8.16", "8.9"], lvl: 1, name: "Slope from two points", make(r) {
        const x1 = r.int(1, 4), run = r.int(2, 5), m = r.signed(2, 5), y1 = r.int(1, 12), x2 = x1 + run, y2 = y1 + m * run; if (y2 < 0 || run === Math.abs(m * run)) return null;
        const g = "m = (" + y2 + " − " + y1 + ") ÷ (" + x2 + " − " + x1 + ")";
        return { q: "Find the slope of the line through (" + x1 + ", " + y1 + ") and (" + x2 + ", " + y2 + ").", base: g, good: [g, "m = " + N(y2 - y1) + " ÷ " + run, "m = " + N(m)],
            slips: [{ at: 0, bad: ["m = (" + x2 + " − " + x1 + ") ÷ (" + y2 + " − " + y1 + ")", "m = " + run + " ÷ " + P(y2 - y1), "m = " + Fr(run, y2 - y1)], why: "Slope is the change in y over the change in x. The y numbers go first." },
                { at: 0, bad: ["m = (" + y2 + " − " + y1 + ") ÷ (" + x1 + " − " + x2 + ")", "m = " + N(y2 - y1) + " ÷ (−" + run + ")", "m = " + N(-m)], why: "Subtract in the same order on top and bottom. Start both with the second point." }],
            alt: { 0: ["m = (" + y2 + " + " + y1 + ") ÷ (" + x2 + " + " + x1 + ")"], 1: ["m = " + N(y2 - y1) + " ÷ " + (x1 + x2)], 2: [] } }; } },
    { id: "slopen", stds: ["8.16", "8.9"], lvl: 2, name: "Slope with negative coordinates", make(r) {
        const x1 = -r.int(1, 5), run = r.int(2, 8), m = r.signed(1, 4), y1 = -r.int(1, 8), x2 = x1 + run, y2 = y1 + m * run; if (x2 <= 0 || x2 + x1 === 0 || Math.abs(run) === Math.abs(m * run) || y2 === 0) return null;
        const g = "m = (" + N(y2) + " − (" + N(y1) + ")) ÷ (" + x2 + " − (" + N(x1) + "))", up = y2 - y1;
        return { q: "Find the slope of the line through (" + N(x1) + ", " + N(y1) + ") and (" + x2 + ", " + N(y2) + ").", base: g, good: [g, "m = " + N(up) + " ÷ " + run, "m = " + N(m)],
            slips: [{ at: 1, bad: ["m = " + N(y2 + y1) + " ÷ " + run, "m = " + Fr(y2 + y1, run)], why: N(y2) + " − (" + N(y1) + ") means " + N(y2) + " + " + -y1 + ", which is " + N(up) + "." },
                { at: 1, bad: ["m = " + N(up) + " ÷ " + P(x2 + x1), "m = " + Fr(up, x2 + x1)], why: x2 + " − (" + N(x1) + ") means " + x2 + " + " + -x1 + ", which is " + run + "." },
                { at: 0, bad: ["m = (" + x2 + " − (" + N(x1) + ")) ÷ (" + N(y2) + " − (" + N(y1) + "))", "m = " + run + " ÷ " + P(up), "m = " + Fr(run, up)], why: "Slope is the change in y over the change in x. The y numbers go on top." }],
            alt: { 0: ["m = (" + N(y2) + " − " + -y1 + ") ÷ (" + x2 + " − " + -x1 + ")"], 2: ["m = " + N(-m), "m = " + N(up - run)] } }; } },
    { id: "bint", stds: ["8.16", "8.9"], lvl: 3, name: "Finding the y-intercept", make(r) {
        const m = r.signed(2, 6), x = r.int(2, 6), b = r.signed(1, 12), y = m * x + b; if (!whole(y, y + m * x, y - m - x, y - x) || m === x) return null;
        return { q: "A line has slope " + N(m) + " and goes through (" + x + ", " + N(y) + "). Find b in y = mx + b.", base: N(y) + " = " + N(m) + "(" + x + ") + b", good: [N(y) + " = " + N(m) + "(" + x + ") + b", N(y) + " = " + N(m * x) + " + b", N(b) + " = b"],
            slips: [{ at: 0, bad: [x + " = " + N(m) + "(" + P(y).replace(/[()]/g, "") + ") + b", x + " = " + N(m * y) + " + b", N(x - m * y) + " = b"], why: "In (" + x + ", " + N(y) + "), x is " + x + " and y is " + N(y) + ". They went in the wrong places." },
                { at: 2, bad: [N(y + m * x) + " = b"], why: "To undo " + (m > 0 ? "+ " : "") + N(m * x) + ", " + (m > 0 ? "subtract " + m * x + " from" : "add " + -m * x + " to") + " both sides." }],
            alt: { 0: [N(y) + " = " + x + "b" + plus(m)], 1: [N(y) + " = " + N(m + x) + " + b", N(y) + " = " + N(-m * x) + " + b"], 2: [N(-b) + " = b"] } }; } },
    { id: "para", stds: ["8.25"], lvl: 2, name: "Angles with parallel lines", make(r) {
        const a = r.int(2, 5), c = r.int(1, 4), x = r.int(12, 30), b = r.int(1, 8) * 5, d = 180 - (a + c) * x - b, k = a + c; if (d <= 0 || d > 60 || a === c || d === b) return null;
        return { q: "Two parallel lines are cut by a transversal. Two same-side interior angles are " + a + "x + " + b + " degrees and " + X(c) + " + " + d + " degrees. Find x.", base: a + "x + " + b + " + " + X(c) + " + " + d + " = 180", good: [a + "x + " + b + " + " + X(c) + " + " + d + " = 180", k + "x + " + (b + d) + " = 180", k + "x = " + (180 - b - d), "x = " + x],
            slips: [{ at: 0, bad: [a + "x + " + b + " = " + X(c) + " + " + d, X(a - c) + " + " + b + " = " + d, X(a - c) + " = " + N(d - b), "x = " + Fr(d - b, a - c)], why: "Same-side interior angles add to 180. They are not equal." },
                { at: 2, bad: [k + "x = " + (180 + b + d), "x = " + Fr(180 + b + d, k)], why: "To undo + " + (b + d) + ", subtract " + (b + d) + " from both sides." },
                { at: 0, bad: [a + "x + " + b + " + " + X(c) + " + " + d + " = 90", k + "x + " + (b + d) + " = 90", k + "x = " + N(90 - b - d), "x = " + Fr(90 - b - d, k)], why: "Same-side interior angles add to 180, not 90." }],
            alt: { 0: [a + "x + " + b + " + " + X(c) + " + " + d + " = 360"], 1: [a * c + "x + " + (b + d) + " = 180", (k + b + d) + "x = 180"], 2: [k + "x = " + (b + d)] } }; } },
    { id: "hyp", stds: ["8.28"], lvl: 1, name: "Finding the hypotenuse", make(r) {
        const [i, j, c] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]]), [a, b] = r.next() < 0.5 ? [i, j] : [j, i], k = a * a + b * b, w = 2 * a + 2 * b;
        return { pos: true, q: "The legs of a right triangle are " + a + " and " + b + ". Find the hypotenuse, c.", base: a + "² + " + b + "² = c²", good: [a + "² + " + b + "² = c²", a * a + " + " + b * b + " = c²", k + " = c²", "c = " + c],
            slips: [{ at: 1, bad: [2 * a + " + " + 2 * b + " = c²", w + " = c²", "c " + near(Math.sqrt(w))], why: a + "² is " + a + " times " + a + ", not " + a + " times 2." },
                { at: 3, bad: ["c = " + Fr(k, 2)], why: "c² = " + k + " means c times itself is " + k + ". Take the square root, not half." }],
            alt: { 0: [a + "² + c² = " + b + "²", "(" + a + " + " + b + ")² = c²"], 1: ["(" + (a + b) + ")² = c²", a * a + " + " + b * b + " = c"], 3: ["c = " + (a + b), "c = " + k] } }; } },
    { id: "leg", stds: ["8.28"], lvl: 2, name: "Finding a leg", make(r) {
        const [a, b, c] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25]]), w = a * a + c * c;
        return { pos: true, q: "A right triangle has a leg of " + a + " and a hypotenuse of " + c + ". Find the other leg, b.", base: a + "² + b² = " + c + "²", good: [a + "² + b² = " + c + "²", a * a + " + b² = " + c * c, "b² = " + b * b, "b = " + b],
            slips: [{ at: 0, bad: [a + "² + " + c + "² = b²", a * a + " + " + c * c + " = b²", w + " = b²", "b " + near(Math.sqrt(w))], why: c + " is the hypotenuse, so it goes by itself: leg² + leg² = hypotenuse²." },
                { at: 2, bad: ["b² = " + w, "b " + near(Math.sqrt(w))], why: "To undo + " + a * a + ", subtract " + a * a + " from both sides." }],
            alt: { 0: [a + " + b = " + c, "(" + a + " + b)² = " + c + "²"], 1: [2 * a + " + b² = " + 2 * c], 2: ["b² = " + (c - a) ** 2], 3: ["b = " + Fr(b * b, 2)] } }; } },
    /* ---- Algebra I ---- */
    { id: "abs", stds: ["Alg I.8"], lvl: 1, name: "Absolute value equations", make(r) {
        const x = r.int(2, 9), y = -r.int(1, 8), a = 2, b = -(a * (x + y)) / 2, c = a * x + b; if (!whole(b) || c <= 0) return null;
        const e = a + "x" + plus(b);
        return { q: "Solve: |" + e + "| = " + c, base: "|" + e + "| = " + c, good: [e + " = " + c + " or " + e + " = −" + c, a + "x = " + N(c - b) + " or " + a + "x = " + N(-c - b), "x = " + x + " or x = " + N(y)],
            slips: [{ at: 0, bad: [e + " = " + c, a + "x = " + N(c - b), "x = " + x], why: "The inside can be " + c + " or −" + c + ". Both have an absolute value of " + c + "." },
                { at: 0, bad: [e + " = " + c + " or " + a + "x" + plus(-b) + " = " + c, a + "x = " + N(c - b) + " or " + a + "x = " + N(c + b), "x = " + x + " or x = " + N((c + b) / a)], why: "The second equation keeps the inside the same and makes the other side −" + c + "." }],
            alt: { 0: [e + " = −" + c], 1: [a + "x = " + N(c + b) + " or " + a + "x = " + N(-c + b)], 2: ["x = " + N(-x) + " or x = " + N(-y)] } }; } },
    { id: "absiso", stds: ["Alg I.8"], lvl: 2, name: "Isolate the absolute value first", make(r) {
        const a = r.int(2, 5), h = r.int(1, 8), d = r.int(2, 9), k = r.int(1, 9), c = a * d + k; if ((c - k * 0) % a === 0 || d === h) return null;
        const v = "|x − " + h + "|";
        return { q: "Solve: " + a + v + " + " + k + " = " + c, base: a + v + " + " + k + " = " + c, good: [a + v + " = " + a * d, v + " = " + d, "x − " + h + " = " + d + " or x − " + h + " = −" + d, "x = " + (h + d) + " or x = " + N(h - d)],
            slips: [{ at: 2, bad: ["x − " + h + " = " + d, "x = " + (h + d)], why: "The inside can be " + d + " or −" + d + ", so there are two equations." },
                { at: 1, bad: [v + " = " + (a * d - a), "x − " + h + " = " + (a * d - a) + " or x − " + h + " = −" + (a * d - a), "x = " + (h + a * d - a) + " or x = " + N(h - a * d + a)], why: "The " + a + " multiplies the absolute value, so divide both sides by " + a + "." },
                { at: 3, bad: ["x = " + (h + d) + " or x = " + N(-(h + d))], why: "Solve each equation: −" + d + " + " + h + " is " + N(h - d) + "." }],
            alt: { 0: [a + v + " = " + (c + k), (a + k) + v + " = " + c], 1: [v + " = " + a * a * d], 2: ["x − " + h + " = " + d + " or x + " + h + " = " + d], 3: ["x = " + N(d - h) + " or x = " + N(-d - h)] } }; } },
];
function comma(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ","); }

/* ---------- the bank The Climb's rules read (templatesFor, template, build) ---------- */
export const TEMPLATES = KINDS.flatMap((k) => k.stds.map((std) => ({ id: "slip." + k.id + "@" + std, std, lvl: k.lvl, name: k.name, make: k.make })));
const BY = new Map(TEMPLATES.map((t) => [t.id, t]));
export const template = (id) => BY.get(id) || null;
export const templatesFor = (std) => TEMPLATES.filter((t) => t.std === std);
export const NONE = 0.2;   // how often every line is right
/** One problem: { q, lines, at (the slip's line, or -1), good, fix: [choices], why, ... }, or null. */
export function build(id, seed) {
    const t = BY.get(id); if (!t) return null;
    for (let n = 0; n < 80; n++) {
        const r = stream(id + "|" + seed + "|" + n), p = t.make(r); if (!p || !sound(p)) continue;
        const out = { id: id + "#" + seed, t: id, std: t.std, lvl: t.lvl, q: p.q, good: p.good, a: "ok", ch: ["ok"], how: { typed: false }, st: [] };
        if (r.next() < NONE) return Object.assign(out, { lines: p.good, at: -1, fix: [], why: "" });
        const s = r.pick(p.slips), right = p.good[s.at], M = meaning(right, p.pos), seen = new Set([right, s.bad[0]]);
        const wrong = r.shuffle(p.slips.filter((x) => x.at === s.at && x !== s).map((x) => x.bad[0]).concat((p.alt && p.alt[s.at]) || [])).filter((x) => {
            const m = meaning(x, p.pos); if (seen.has(x) || (m && same(m, M))) return false; seen.add(x); return true; }).slice(0, 3);
        if (wrong.length < 1) continue;
        return Object.assign(out, { lines: p.good.slice(0, s.at).concat(s.bad.filter((x, i) => x !== s.bad[i - 1])), at: s.at, fix: r.shuffle([right].concat(wrong)), why: s.why });
    }
    return null;
}
