/* ==========================================
   Anchor Board — Depth Finder, the rules (no page). Dec 22 2026 (Eddie asked for prompts with many right answers).
   Seven prompts on the class's standards, each with many right answers. The student types any answer that works; the more
   ideas it uses, the deeper it goes. No clock. A wrong answer says what it came to and doesn't sink; three tries, then
   examples. After a right answer they can try once for a deeper one and keep the better.

   Right or wrong is worked out from what they typed (parse below), never from a list. Depth is points out of 100, 50 feet
   a point: 15 or more for any right answer, and more for each idea (a negative in a product, an exponent, x on both
   sides). Parts that do nothing (+ 0, × 1, + 5 − 5) are taken out before ideas are counted.
   Each prompt goes on the student's record as "Depth 8.11" with how deep it went (1 to 3) and whether the first try was
   right; js/climbCore.js climbApply counts it, the same as The Climb.
========================================== */
import { stream } from "./freshCore.js?v=2";
export const DEPTH = { len: 7, ft: 50, tries: 3, max: 35000, chars: 40 };
const EPS = 1e-7, near = (a, b) => Math.abs(a - b) <= EPS * Math.max(1, Math.abs(a), Math.abs(b));

/* ---------- reading what they typed ---------- */
export const tidy = (s) => String(s == null ? "" : s).replace(/[−–—]/g, "-").replace(/[×·*]/g, "×").replace(/÷/g, "÷").replace(/<=/g, "≤").replace(/>=/g, "≥").replace(/sqrt/gi, "√").replace(/\bpi\b/gi, "π").replace(/X/g, "x")
    .replace(/[⁻⁰¹²³⁴-⁹]+/g, (m) => "^" + (m.length > 1 ? "(" : "") + [...m].map((c) => (c === "⁻" ? "-" : "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c))).join("") + (m.length > 1 ? ")" : "")).trim();
const num = (v, lit) => ({ t: "n", v, lit: lit || "" }), bin = (t, a, b) => ({ t, a, b });
/** An expression as a tree, or null. n, x, neg, abs, root, + × ÷ ^. 3/4 written with a slash is one number, a fraction. */
export function parse(text) {
    const s = tidy(text).replace(/\s+/g, ""); if (!s || s.length > DEPTH.chars) return null;
    const T = s.match(/\d+\.\d+|\.\d+|\d+|[x+×÷/^()|√π-]/g); if (!T || T.join("") !== s) return null;
    let i = 0, bars = 0; const bad = () => { throw new Error("read"); };
    const starts = (k) => k != null && (/^[\d.x(√π]/.test(k) || (k === "|" && !bars));
    const sum = () => { let a = prod(); while (T[i] === "+" || T[i] === "-") { const o = T[i++], b = prod(); a = bin("+", a, o === "+" ? b : { t: "neg", a: b, sub: true }); } return a; };
    const prod = () => { let a = sign(); while (T[i] === "×" || T[i] === "÷" || T[i] === "/") { const o = T[i++]; a = bin(o === "×" ? "×" : "÷", a, sign()); } return a; };
    const sign = () => { if (T[i] === "-") { i++; return { t: "neg", a: sign() }; } let a = pow(); while (starts(T[i])) a = bin("×", a, pow()); return a; };
    const pow = () => { const a = atom(); if (T[i] !== "^") return a; i++; let n = 1, v; const p = T[i] === "("; if (p) i++; if (T[i] === "-") { n = -1; i++; } if (!/^\d+$/.test(T[i] || "")) bad(); v = n * +T[i++]; if (p && T[i++] !== ")") bad(); if (Math.abs(v) > 20 || T[i] === "^") bad(); return bin("^", a, num(v)); };
    const atom = () => {
        const k = T[i++]; if (k == null) bad();
        if (/^[\d.]/.test(k)) { if (/^\d+$/.test(k) && T[i] === "/" && /^\d+$/.test(T[i + 1] || "") && T[i + 2] !== "^") { const d = +T[i + 1]; if (!d) bad(); i += 2; return num(+k / d, (+k) % d ? "frac" : "div"); } return num(+k, /\./.test(k) ? "dec" : ""); }
        if (k === "x") return { t: "x" }; if (k === "π") return num(Math.PI, "pi");
        if (k === "√") { const a = atom(); return { t: "root", a }; }
        if (k === "(") { const was = bars; bars = 0; const a = sum(); bars = was; if (T[i++] !== ")") bad(); return { t: "()", a }; }
        if (k === "|") { bars++; const a = sum(); if (T[i++] !== "|") bad(); bars--; return { t: "abs", a }; }
        return bad();
    };
    try { const a = sum(); return i === T.length ? a : null; } catch (e) { return null; }
}
export function val(e, x) {
    switch (e.t) { case "n": return e.v; case "x": return x; case "()": return val(e.a, x); case "neg": return -val(e.a, x); case "abs": return Math.abs(val(e.a, x)); case "root": return Math.sqrt(val(e.a, x));
        case "+": return val(e.a, x) + val(e.b, x); case "×": return val(e.a, x) * val(e.b, x); case "÷": return val(e.a, x) / val(e.b, x); default: return val(e.a, x) ** e.b.v; }
}
const XS = [1.37, 2.61, -1.83, 4.19], vals = (e) => XS.map((x) => val(e, x));
const kids = (e) => [e.a, e.b].filter(Boolean), some = (e, f) => f(e) || kids(e).some((k) => some(k, f)), all = (e, f, out = []) => { if (f(e)) out.push(e); kids(e).forEach((k) => all(k, f, out)); return out; };
const bare = (e) => (e.t === "()" ? bare(e.a) : e), hasX = (e) => some(e, (k) => k.t === "x"), isNeg = (e) => { const b = bare(e); return b.t === "neg" && !hasX(b) ? true : b.t === "n" && b.v < 0; };
/** The tree without the parts that do nothing: terms that add to 0, factors that multiply to 1, ^1. */
export function trim(e) {
    if (e.t === "n" || e.t === "x") return e;
    if (e.t === "^") { const a = trim(e.a); return e.b.v === 1 || vals(a).every((v) => near(v, 1)) ? a : bin("^", a, e.b); }
    if (e.t === "+" || e.t === "×" || e.t === "÷") {
        const add = e.t === "+", parts = []; const flat = (k, inv) => { if (add ? k.t === "+" : k.t === "×" || k.t === "÷") { flat(k.a, inv); flat(k.b, k.t === "÷" ? !inv : inv); } else parts.push({ e: trim(k), inv }); }; flat(e, false);
        const v = parts.map((p) => vals(p.e).map((y) => (p.inv ? 1 / y : y))), n = Math.min(parts.length, 9), id = add ? 0 : 1; let keep = parts.map(() => true);
        for (let size = 1; size < parts.length; size++) for (let m = 1; m < 1 << n; m++) {
            const pick = []; for (let k = 0; k < n; k++) if (m >> k & 1) pick.push(k);
            if (pick.length !== size || pick.some((k) => !keep[k]) || pick.length >= keep.filter(Boolean).length) continue;
            if (XS.every((_, j) => near(pick.reduce((t, k) => (add ? t + v[k][j] : t * v[k][j]), id), id))) pick.forEach((k) => { keep[k] = false; });
        }
        let out = null; parts.forEach((p, k) => { if (!keep[k]) return; if (!out) out = p.inv ? bin("÷", num(1), p.e) : p.e; else out = bin(add ? "+" : p.inv ? "÷" : "×", out, p.e); }); return out;
    }
    return Object.assign({}, e, { a: trim(e.a) });
}
/** An equation or inequality: { l, op, r } or null. */
export function relation(text) { const m = /^([^=<>≤≥]+)([=<>≤≥])([^=<>≤≥]+)$/.exec(tidy(text)); if (!m) return null; const l = parse(m[1]), r = parse(m[3]); return l && r ? { l, op: m[2], r } : null; }
const list = (text) => { const p = tidy(text).replace(/^\((.*)\)$/, "$1").split(",").map(parse); return p.length && p.every((e) => e && !hasX(e)) ? p : null; };
function solve(q) {
    const f = (x) => val(q.l, x) - val(q.r, x), out = [], put = (x) => { if (!out.some((y) => Math.abs(x - y) < 1e-4)) out.push(x); };
    if (XS.every((x) => near(val(q.l, x), val(q.r, x)))) return "all";
    for (let x = -60; x < 60; x += 0.25) { let a = x, b = x + 0.25, fa = f(a); const fb = f(b); if (Math.abs(fa) < 1e-9) { put(a); continue; } if (!(fa * fb < 0)) continue; for (let k = 0; k < 50; k++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } } if (Math.abs(f((a + b) / 2)) < 1e-3) put((a + b) / 2); }
    return out.sort((a, b) => a - b);
}

/* ---------- the ideas ---------- */
const N = (n) => String(Math.round(n * 1000) / 1000).replace("-", "−"), P = (n) => (n < 0 ? "(" + N(n) + ")" : N(n)), signed = (n) => (n < 0 ? " − " : " + ") + N(Math.abs(n));
const sg0 = (n) => (n ? signed(n) : ""), X = (a) => (a === 1 ? "x" : a === -1 ? "−x" : N(a) + "x"), lin = (a, b) => X(a) + (b ? signed(b) : "");
const idea = (k, pts, t, say, on) => ({ k, pts, t, say, on });
const mults = (e) => all(e, (k) => k.t === "×" || k.t === "÷" || (k.t === "n" && k.lit === "div")), isSum = (e) => bare(e).t === "+";
const I = {
    mult: idea("mult", 20, "multiplying or dividing", "multiply or divide", (e) => mults(e).some((k) => k.t === "n" || !hasX(k))),
    pow: idea("pow", 25, "an exponent", "use an exponent", (e) => some(e, (k) => k.t === "^" && !hasX(k))),
    negp: idea("negp", 20, "a negative in a product or power", "multiply with a negative", (e) => some(e, (k) => ((k.t === "×" || k.t === "÷") && (isNeg(k.a) || isNeg(k.b))) || (k.t === "^" && isNeg(k.a)) || (k.t === "neg" && !k.sub && (["×", "÷"].includes(k.a.t) || k.a.lit === "div")))),
    subn: idea("subn", 20, "subtracting a negative", "subtract a negative", (e) => some(e, (k) => k.t === "neg" && k.sub && isNeg(k.a))),
    frac: idea("frac", 20, "a fraction or decimal", "use a fraction or decimal", (e) => some(e, (k) => k.t === "n" && !Number.isInteger(k.v) && k.lit !== "pi")),
    group: idea("group", 20, "a group in parentheses", "multiply a group in parentheses", (e) => some(e, (k) => ((k.t === "×" || k.t === "÷") && (isSum(k.a) || isSum(k.b))) || (k.t === "^" && isSum(k.a)))),
    mix: idea("mix", 20, "more than one operation", "use two different operations", (e) => new Set(all(e, (k) => ["+", "×", "÷", "^", "root", "abs"].includes(k.t) || k.lit === "div").map((k) => (k.t === "n" ? "÷" : k.t))).size > 1),
};
/** Slope and constant of a side, or null when it isn't a line. */
const line = (e) => { const b = val(e, 0), a = val(e, 1) - b; return isFinite(a + b) && XS.every((x) => near(val(e, x), a * x + b)) ? { a, b } : null; };
const either = (f) => (q) => f(q.l) || f(q.r);
const EQ = {
    coef: idea("coef", 15, "a number times x", "multiply x by a number", either((e) => some(e, (k) => (k.t === "×" || k.t === "÷") && hasX(k)))),
    cons: idea("cons", 15, "a number added or subtracted", "add or subtract a number", either((e) => some(e, (k) => k.t === "+" && hasX(k) && (!hasX(k.a) || !hasX(k.b))))),
    both: idea("both", 25, "x on both sides", "put x on both sides", (q) => hasX(q.l) && hasX(q.r)),
    group: idea("egroup", 20, "parentheses to distribute", "use parentheses", either((e) => some(e, (k) => (k.t === "×" || k.t === "÷") && [k.a, k.b].some((s) => isSum(s) && hasX(s))))),
    neg: idea("eneg", 15, "a negative times x", "multiply x by a negative", either((e) => some(e, (k) => ((k.t === "×" || k.t === "÷") && ((isNeg(k.a) && hasX(k.b)) || (isNeg(k.b) && hasX(k.a)))) || (k.t === "neg" && hasX(k.a))))),
    frac: idea("efrac", 20, "a fraction or decimal", "use a fraction or decimal", either(I.frac.on)),
    sq: idea("sq", 25, "a power of x", "use x²", either((e) => some(e, (k) => k.t === "^" && hasX(k.a) && k.b.v > 1))),
};
const pt = (k, pts, t, say, on) => idea(k, pts, t, say, on);
const why = (t) => ({ ok: false, why: t });
const cant = (t) => ({ ok: null, why: t });
/** Nothing irrational in it: no π, and every root comes out to a fraction. */
const plainNum = (e) => !some(e, (k) => k.lit === "pi" || (k.t === "root" && !isRat(val(k))));
const isRat = (v) => { for (let d = 1; d <= 400; d++) if (Math.abs(v * d - Math.round(v * d)) < 1e-9 * d) return true; return false; };

/* ---------- judging, by the kind of answer asked for. Each: (text, p) -> { ok, why } or { ok: true, on: what the ideas read } ---------- */
const JUDGE = {
    value(text, p) {
        const e = parse(text); if (!e || hasX(e)) return cant(hasX(e || num(0)) ? "Use numbers only, no x." : "I can't read that yet. Check the parentheses and signs.");
        const v = val(e); if (!isFinite(v)) return why("That can't be worked out. Look for dividing by 0."); if (!near(v, p.n)) return why("That comes to " + N(v) + ", not " + (p.show || N(p.n)) + ".");
        const t = trim(e), op = some(e, (k) => ["+", "×", "÷", "^", "root", "abs"].includes(k.t) || k.lit === "div"); if (!op) return cant("That's the number itself. Make it with an operation.");
        if (p.need && !p.need(e)) return cant(p.needSay); return { ok: true, on: t };
    },
    between(text, p) {
        const e = parse(text); if (!e || hasX(e)) return cant("Type one number."); const v = val(e); if (!isFinite(v)) return why("That can't be worked out.");
        if (!(v > p.lo + 1e-12 && v < p.hi - 1e-12)) return why("That is about " + N(v) + ". It has to be more than " + p.loT + " and less than " + p.hiT + ".");
        if (p.irr && (isRat(v) || plainNum(e))) return why("That's between them, but it can be written as a fraction, so it's rational."); return { ok: true, on: { e, v, p } };
    },
    equation(text, p) {
        const q = relation(text); if (!q || q.op !== "=") return cant("Type an equation, with one = sign."); if (!hasX(q.l) && !hasX(q.r)) return cant("Your equation needs an x.");
        const s = solve(q), want = p.sols.map((n) => "x = " + N(n)).join(" or "); if (s === "all") return why("That's true for every x, so " + want + " isn't the only answer.");
        const off = p.sols.find((x) => !near(val(q.l, x), val(q.r, x))); if (off != null) return why("When x is " + N(off) + ", the left side is " + N(val(q.l, off)) + " and the right side is " + N(val(q.r, off)) + ".");
        if (s.length !== p.sols.length) return why("That works, but x = " + N(s.find((x) => !p.sols.some((y) => Math.abs(x - y) < 1e-3))) + " works too. The only " + (p.sols.length > 1 ? "answers" : "answer") + " should be " + want + ".");
        const t = { l: trim(q.l), r: trim(q.r) }; return p.need && !p.need(q) ? cant(p.needSay) : { ok: true, on: t };
    },
    inequality(text, p) {
        const q = relation(text); if (!q || q.op === "=") return cant("Type an inequality, with < > ≤ or ≥."); if (!hasX(q.l) && !hasX(q.r)) return cant("Your inequality needs an x.");
        const t = (x) => { const a = val(q.l, x), b = val(q.r, x); return near(a, b) ? /[≤≥]/.test(q.op) : /[<≤]/.test(q.op) ? a < b : a > b; }, w = (x) => (near(x, p.k) ? /[≤≥]/.test(p.op) : /[<≤]/.test(p.op) ? x < p.k : x > p.k);
        const xs = [p.k]; for (let d = 0.5; d < 40; d += 0.5) xs.push(p.k + d, p.k - d); const off = xs.find((x) => t(x) !== w(x));
        if (off != null) return why(off === p.k ? "Check x = " + N(off) + ". It should " + (w(off) ? "" : "not ") + "be a solution." : "Try x = " + N(off) + ". It " + (t(off) ? "works in yours but shouldn't." : "should work but doesn't in yours."));
        return { ok: true, on: { l: trim(q.l), r: trim(q.r) } };
    },
    same(text, p) {
        const e = parse(text); if (!e) return cant("I can't read that yet. Check the parentheses and signs."); if (!hasX(e)) return cant("Your expression needs an x."); const g = parse(p.given);
        const plain = (x) => tidy(x).replace(/[\s()×]/g, ""), xs = p.pos ? [1.3, 1.9, 2.4] : XS.concat([2]), bad = xs.find((x) => !near(val(e, x), val(g, x)));
        if (bad != null) { const x = 2; return why(near(val(e, x), val(g, x)) ? "That matches when x is 2, but not for every x." : "When x is 2, yours is " + N(val(e, x)) + " and " + (p.show || p.given) + " is " + N(val(g, x)) + "."); }
        const t = trim(e); if (plain(text) === plain(p.given)) return cant("That's the one you were given. Write it a different way."); return p.need && !p.need(e) ? cant(p.needSay) : { ok: true, on: t };
    },
    point(text, p) {
        const l = list(text); if (!l || l.length !== 2) return cant("Type a point like (2, 5)."); const [x, y] = l.map((e) => val(e)), w = p.m * x + p.b; if (!isFinite(x + y)) return why("That can't be worked out."); if (p.not != null && near(x, p.not) && near(y, w)) return cant("That's the point you were given. Type a different one.");
        return near(y, w) ? { ok: true, on: { x, y } } : why("When x is " + N(x) + ", y is " + N(w) + ", not " + N(y) + ".");
    },
    rule(text, p) {
        const t0 = tidy(text).replace(/^(f\(x\)|y)=/, "").replace(/^(f\(x\)|y)\s*=\s*/, ""), e = parse(t0); if (!e) return cant("Type a rule like 2x + 1."); const t = trim(e); if (!hasX(t) || vals(t).every((v) => near(v, vals(t)[0]))) return cant("Your rule needs an x that matters.");
        const v = val(e, p.x); return near(v, p.y) ? { ok: true, on: { l: t, r: num(0) } } : why("Your rule gives " + N(v) + " when x is " + N(p.x) + ", not " + N(p.y) + ".");
    },
    triangle(text) {
        const l = list(text); if (!l || l.length !== 3) return cant("Type three side lengths with commas between them, like 6, 7, 8."); const s = l.map((e) => val(e)).sort((a, b) => a - b); if (!(s[0] > 0) || !isFinite(s[2])) return why("Side lengths have to be more than 0.");
        const a = s[0] ** 2 + s[1] ** 2, c = s[2] ** 2; return near(a, c) ? { ok: true, on: { s, l } } : why(N(s[0]) + "² + " + N(s[1]) + "² is " + N(a) + ", but " + N(s[2]) + "² is " + N(c) + ".");
    },
    percent(text, p) {
        const l = list(text.replace(/%/g, "")); if (!l || l.length !== 2) return cant("Type the percent, a comma, then the number."); const [a, b] = l.map((e) => val(e)), v = a * b / 100; if (!(a > 0 && b > 0)) return why("Use numbers more than 0.");
        return near(v, p.n) ? { ok: true, on: { a, b } } : why(N(a) + "% of " + N(b) + " is " + N(v) + ", not " + N(p.n) + ".");
    },
};

/* ---------- the prompts ---------- */
const VAL = [I.mult, I.pow, I.negp, I.subn, I.frac, I.group, I.mix], num0 = "()+-×÷/^.", eqk = "x=()+-×÷/^.";
const KINDS = [
    { id: "make", stds: ["7.4", "7.5", "7.8"], name: "Make the number", type: "value", keys: num0, base: 15, ideas: VAL, make(r) { const n = r.pick([-6, -8, -10, -12, -14, -15, -18, -20, -24]); return { n, q: "Write an expression that equals " + N(n) + ".", ex: ["0 − " + -n, N(n / 2) + " × 2", "(−2)^3" + sg0(n + 8)] }; } },
    { id: "div", stds: ["7.4", "7.5"], name: "Make it by dividing", type: "value", keys: num0, base: 15, ideas: [I.pow, I.negp, I.subn, I.frac, I.group, I.mix], make(r) { const n = r.pick([-2, -3, -4, -5, -6]); return { n, q: "Write an expression with division that equals " + N(n) + ".", need: (e) => some(e, (k) => k.t === "÷" || k.lit === "div"), needSay: "This one has to use division.", ex: [N(n * 2) + " ÷ 2", "(" + N(3 * n - 2) + " + 2) ÷ 3", "(−2)^3 ÷ 8" + sg0(n + 1)] }; } },
    { id: "gap", stds: ["7.4", "7.5"], name: "A number in between", type: "between", keys: "/.-", base: 15, make(r) { const [a, b, c, d] = r.pick([[1, 3, 1, 2], [1, 4, 1, 3], [2, 5, 1, 2], [1, 2, 3, 5], [2, 3, 3, 4], [3, 4, 4, 5]]), s = r.next() < 0.5 ? -1 : 1, f = (x, y) => (s < 0 ? "−" : "") + "{" + x + "/" + y + "}", lo = s > 0 ? [a, b] : [c, d], hi = s > 0 ? [c, d] : [a, b], e = (3 * a * d + b * c) , g = 4 * b * d;
            const z = (99 * a * d + b * c), w = 100 * b * d;
            return { lo: s * lo[0] / lo[1], hi: s * hi[0] / hi[1], loT: f(...lo), hiT: f(...hi), q: "Type a number between " + f(...lo) + " and " + f(...hi) + ".", ex: [N(s * Math.round((a / b + c / d) * 50) / 100), (s < 0 ? "−" : "") + e + "/" + g, (s < 0 ? "−" : "") + z + "/" + w] }; },
        ideas: [pt("gfrac", 25, "a fraction", "write it as a fraction", (o) => some(o.e, (k) => k.lit === "frac")), pt("gmid", 20, "a number away from the middle", "pick one that isn't halfway", (o) => Math.abs(o.v - (o.p.lo + o.p.hi) / 2) > (o.p.hi - o.p.lo) * 0.15), pt("gend", 40, "a number very close to one end", "get within 0.01 of one end", (o) => Math.min(o.v - o.p.lo, o.p.hi - o.v) < 0.01)] },
    { id: "irr", stds: ["8.1", "8.2"], name: "An irrational number", type: "between", keys: "√()+-×÷/π.", base: 20, make(r) { const a = r.int(2, 9); return { irr: true, lo: a, hi: a + 1, loT: String(a), hiT: String(a + 1), q: "Type an irrational number between " + a + " and " + (a + 1) + ".", ex: ["√" + (a * a + 1), "√2 + " + (a - 1), "π × 0.5 + " + (a - 1)] }; },
        ideas: [pt("iop", 35, "an operation with it", "add to a root, or multiply it", (o) => { const t = trim(o.e); return some(t, (k) => ["+", "×", "÷"].includes(k.t) && some(k, (j) => j.t === "root" || j.lit === "pi")); }), pt("ipi", 30, "π", "use π", (o) => some(o.e, (k) => k.lit === "pi")), pt("iin", 25, "a fraction or decimal", "use a fraction or decimal", (o) => some(o.e, (k) => k.t === "n" && !Number.isInteger(k.v) && k.lit !== "pi"))] },
    { id: "pct", stds: ["7.3"], name: "Percent of a number", type: "percent", keys: ",.%", base: 15, make(r) { const n = r.pick([12, 15, 18, 24, 30, 36]); return { n, q: "What percent of what number is " + n + "? Type the percent, a comma, then the number.", ex: ["50, " + 2 * n, "20, " + 5 * n, "120, " + N(n / 1.2), "2.5, " + 40 * n] }; },
        ideas: [pt("pp", 20, "a percent that isn't 10, 50 or 100", "skip 10, 50 and 100%", (o) => ![10, 50, 100].some((x) => near(x, o.a))), pt("pover", 35, "more than 100%", "go over 100%", (o) => o.a > 100 + EPS), pt("plow", 30, "less than 5%", "go under 5%", (o) => o.a < 5 - EPS), pt("pdec", 30, "a decimal", "use a decimal", (o) => !Number.isInteger(o.a) || !Number.isInteger(o.b))] },
    { id: "prop", stds: ["7.2", "8.7"], name: "A proportional pair", type: "point", keys: "(),.-/", base: 15, make(r) { const m = r.pick([2, 3, 4, 5, 1.5, 2.5]), x0 = r.pick([2, 4, 6]); return { m, b: 0, not: x0, q: "y is proportional to x, and (" + x0 + ", " + N(x0 * m) + ") fits. Type a different point (x, y) that fits.", ex: ["(1, " + N(m) + ")", "(−4, " + N(-4 * m) + ")", "(−0.5, " + N(-0.5 * m) + ")"] }; }, ideas: null },
    { id: "point", stds: ["8.9"], name: "A point on the line", type: "point", keys: "(),.-/", base: 15, make(r) { const m = r.signed(2, 5), b = r.signed(1, 9); return { m, b, q: "Type a point on the line y = " + lin(m, b) + ".", ex: ["(0, " + N(b) + ")", "(−3, " + N(-3 * m + b) + ")", "(−0.5, " + N(-0.5 * m + b) + ")"] }; }, ideas: null },
    { id: "equiv", stds: ["7.6", "7.7", "Alg I.5"], name: "Another way to write it", type: "same", keys: "x()+-×÷/.", base: 15, make(r) { const g = r.int(2, 5), a = r.int(1, 4), b = r.signed(1, 6), A = g * a, B = g * b; return { given: lin(A, B), q: "Write an expression that is equal to " + lin(A, B) + ", a different way.", ex: [lin(A - 1, 0) + " + x" + signed(B), g + "(" + lin(a, b) + ")", "−{1/2}(" + lin(-2 * A, -2 * B) + ")"] }; },
        ideas: [pt("qgr", 30, "parentheses to distribute", "factor, or use parentheses", (e) => some(e, (k) => (k.t === "×" || k.t === "÷") && (isSum(k.a) || isSum(k.b)))), pt("qsp", 15, "like terms to combine", "split the x terms", (e) => all(e, (k) => k.t === "x").length > 1), pt("qneg", 25, "a negative multiplier", "multiply by a negative", (e) => EQ.neg.on({ l: e, r: num(0) }) || I.negp.on(e)), pt("qfr", 25, "a fraction or decimal", "use a fraction or decimal", I.frac.on), pt("qtwo", 15, "two groups", "use two sets of parentheses", (e) => all(e, (k) => (k.t === "×" || k.t === "÷") && (isSum(k.a) || isSum(k.b))).length > 1)] },
    { id: "eqn", stds: ["7.9", "8.11", "Alg I.11"], name: "An equation with this solution", type: "equation", keys: eqk, base: 15, ideas: [EQ.coef, EQ.cons, EQ.both, EQ.group, EQ.neg, EQ.frac, EQ.sq], make(r) { const k = r.signed(2, 9); return { sols: [k], q: "Write an equation whose only solution is x = " + N(k) + ".", ex: ["x + 4 = " + N(k + 4), "2x + 3 = " + N(2 * k + 3), "3(x − 1) = 2x" + signed(k - 3), "−2(x + 1) = {1/2}x" + signed(-2.5 * k - 2)] }; } },
    { id: "ineq", stds: ["7.9", "Alg I.11"], name: "An inequality with these solutions", type: "inequality", keys: "x<>≤≥()+-×÷/.", base: 15, ideas: [EQ.coef, EQ.cons, EQ.both, EQ.group, EQ.neg, EQ.frac], make(r) { const k = r.signed(1, 7), op = r.pick(["<", ">", "≤", "≥"]), fl = { "<": ">", ">": "<", "≤": "≥", "≥": "≤" }[op]; return { k, op, q: "Write an inequality whose solution is x " + op + " " + N(k) + ". (Not that one.)", ex: ["x + 2 " + op + " " + N(k + 2), "2x + 1 " + op + " " + N(2 * k + 1), "−2(x + 1) " + fl + " " + N(-2 * k - 2), "−3(x − 1) " + fl + " −x" + signed(-2 * k + 3)] }; } },
    { id: "powx", stds: ["8.3"], name: "Exponent rules", type: "same", keys: "x()×÷^-", base: 15, make(r) { const n = r.pick([4, 6, 8, 10, 12]); return { pos: true, given: "x^" + n, show: "x^" + n, q: "Write x^" + n + " a different way, with exponents.", need: (e) => some(e, (k) => k.t === "^"), needSay: "Use at least one exponent.", ex: ["x^2 × x^" + (n - 2), "(x^" + n / 2 + ")^2", "(x^" + (n + 2) + ")^2 ÷ x^" + (n + 4), "(x^(-2))^3 × x^" + (n + 6)] }; }, ideas: null },
    { id: "pown", stds: ["8.3"], name: "Same number, new power", type: "value", keys: "()×÷^-+.", base: 15, make(r) { const [n, b, k] = r.pick([[64, 2, 6], [81, 3, 4], [16, 2, 4], [256, 2, 8]]); return { n, q: "Write an expression with exponents that equals " + b + "^" + k + ".", show: b + "^" + k, need: (e) => some(e, (j) => j.t === "^") && !(bare(e).t === "^" && bare(bare(e).a).t === "n" && bare(bare(e).a).v === b), needSay: "Use exponents, but not " + b + "^" + k + " itself.", ex: [b + "^2 × " + b + "^" + (k - 2), "(" + b + "^" + k / 2 + ")^2", "(" + b + "^3)^2 ÷ " + b + "^" + (6 - k || 1) + (k === 6 ? " × " + b : ""), "(" + b + "^" + k + ")^2 × " + b + "^(-" + k + ")"].filter((_, i) => i !== 2) }; }, ideas: null },
    { id: "roots", stds: ["8.4"], name: "Two solutions", type: "equation", keys: eqk, base: 20, ideas: [EQ.coef, EQ.cons, EQ.both, EQ.group, EQ.neg, EQ.frac], make(r) { const k = r.int(2, 9), s = k * k; return { sols: [-k, k], q: "Write an equation with x² whose solutions are x = " + k + " and x = −" + k + ".", need: (q) => EQ.sq.on(q), needSay: "This one needs x².", ex: ["x^2 = " + s, "x^2 + 3 = " + (s + 3), "2x^2 − 5 = " + (2 * s - 5), "3(x^2 − 1) = 2x^2" + signed(s - 3)] }; } },
    { id: "sci", stds: ["8.5", "8.6"], name: "Powers of 10", type: "value", keys: "()×÷^-+.", base: 15, make(r) { const a = r.pick([4, 6, 8]), k = r.int(4, 7), T = a + " × 10^" + k; return { n: a * 10 ** k, show: T, q: "Write an expression with powers of 10 that equals " + T + ". (Not that one.)", need: (e) => some(e, (j) => j.t === "^" && bare(j.a).v === 10) && !(e.t === "×" && bare(e.a).v === a && bare(e.b).t === "^"), needSay: "Use powers of 10, but not " + T + " itself.", ex: [a * 10 + " × 10^" + (k - 1), "(2 × 10^3) × (" + a / 2 + " × 10^" + (k - 3) + ")", "(" + a / 2 + " × 10^" + (k + 3) + ") ÷ (5 × 10^2)", "(" + a / 2 + " × 10^" + (k + 4) + ") × (2 × 10^(-4))"] }; },
        ideas: [pt("s2", 30, "two powers of 10", "use two powers of 10", (e) => all(e, (k) => k.t === "^").length > 1), pt("sdiv", 25, "dividing", "divide", (e) => some(e, (k) => k.t === "÷")), pt("sneg", 30, "a negative exponent", "use a negative exponent", (e) => some(e, (k) => k.t === "^" && k.b.v < 0)), pt("sdec", 15, "a decimal in front", "use a decimal in front", I.frac.on), pt("sadd", 20, "adding or subtracting", "add or subtract", (e) => some(e, (k) => k.t === "+"))] },
    { id: "rule", stds: ["8.14", "8.16", "Alg I.17"], name: "A rule that fits", type: "rule", keys: "x()+-×÷/^.", base: 15, ideas: [EQ.coef, EQ.cons, EQ.group, EQ.neg, EQ.frac, EQ.sq], make(r) { const x = r.pick([-3, -2, 2, 3, 4]), y = r.signed(1, 12); return { x, y, q: "Write a rule for f(x) so that f(" + N(x) + ") = " + N(y) + ".", ex: [lin(1, y - x), lin(2, y - 2 * x), "x^2" + sg0(y - x * x || 0), "−2(x + 1)" + sg0(y + 2 * x + 2), "−x^2 + {1/2}x" + sg0(y + x * x - x / 2)] }; } },
    { id: "tri", stds: ["8.28", "8.26"], name: "A right triangle", type: "triangle", keys: ",√.()", base: 25, make() { return { q: "Type three side lengths that make a right triangle, with commas between them.", ex: ["3, 4, 5", "5, 12, 13", "1, 2, √5", "1.5, √4, 2.5"] }; },
        ideas: [pt("t345", 25, "sides that aren't 3-4-5", "skip 3-4-5 and its multiples", (o) => !near(o.s[0] / o.s[1], 0.75)), pt("troot", 35, "a side with a root", "use a square root side", (o) => o.l.some((e) => some(e, (k) => k.t === "root") && !Number.isInteger(Math.round(val(e) * 1e9) / 1e9))), pt("tdec", 20, "a fraction or decimal side", "use a fraction or decimal side", (o) => o.l.some((e) => some(e, (k) => k.t === "n" && !Number.isInteger(k.v)))), pt("tbig", 15, "a side over 20", "go bigger than 20", (o) => o.s[2] > 20)] },
    { id: "abs", stds: ["Alg I.8"], name: "An absolute value equation", type: "equation", keys: "x=|()+-×÷/.", base: 30, make(r) { const h = r.int(1, 6), d = r.int(2, 8); return { sols: [h - d, h + d], q: "Write an absolute value equation whose solutions are x = " + N(h - d) + " and x = " + (h + d) + ".", need: (q) => some(q.l, (k) => k.t === "abs") || some(q.r, (k) => k.t === "abs"), needSay: "This one needs absolute value bars, | |.", ex: ["|x − " + h + "| = " + d, "|x − " + h + "| + 4 = " + (d + 4), "3|x − " + h + "| − 1 = " + (3 * d - 1), "−2|2x − " + 2 * h + "| = " + N(-4 * d)] }; },
        ideas: [pt("aout", 25, "a number times the bars", "multiply the absolute value", either((e) => some(e, (k) => (k.t === "×" || k.t === "÷") && [k.a, k.b].some((j) => bare(j).t === "abs" || (bare(j).t === "neg" && bare(bare(j).a).t === "abs"))))), pt("acon", 20, "a number outside the bars", "add a number outside the bars", either((e) => some(e, (k) => k.t === "+" && some(k, (j) => j.t === "abs")))), pt("ain", 25, "a number times x", "multiply x inside the bars", either((e) => some(e, (k) => k.t === "abs" && some(k, (j) => (j.t === "×" || j.t === "÷") && hasX(j))))), pt("aneg", 20, "a negative multiplier", "multiply by a negative", either((e) => some(e, (k) => (k.t === "neg" && !k.sub && some(k, (j) => j.t === "abs")) || I.negp.on(k) || (k.t === "×" && isNeg(k.a)))))] },
];
const PT = [pt("xz", 15, "an x that isn't 0", "pick an x that isn't 0", (o) => !near(o.x, 0)), pt("xn", 25, "a negative x", "use a negative x", (o) => o.x < -EPS), pt("xf", 35, "a fraction or decimal x", "use a fraction or decimal for x", (o) => !Number.isInteger(o.x)), pt("xb", 20, "an x past 10", "go past 10 or below −10", (o) => Math.abs(o.x) > 10)];
const PW = [pt("wm", 20, "multiplying powers", "multiply two powers", (e) => some(e, (k) => k.t === "×" && kids(k).every((j) => some(j, (i) => i.t === "^" || i.t === "x")))), pt("ww", 30, "a power of a power", "raise a power to a power", (e) => some(e, (k) => k.t === "^" && some(k.a, (j) => j.t === "^"))), pt("wd", 25, "dividing powers", "divide powers", (e) => some(e, (k) => k.t === "÷")), pt("wn", 25, "a negative exponent", "use a negative exponent", (e) => some(e, (k) => k.t === "^" && k.b.v < 0))];
KINDS.forEach((k) => { if (k.type === "point") k.ideas = PT; if (k.id === "powx" || k.id === "pown") k.ideas = PW; });
export const DEPTH_STDS = [...new Set(KINDS.flatMap((k) => k.stds))];
export const kinds = () => KINDS;

/** Judge an answer: { ok: true, pts, ft, tier, used: [ideas], more: [ideas to try] }, { ok: false, why } or { ok: null, why } (can't be read, no try used). */
export function judge(p, text) {
    const k = KINDS.find((x) => x.id === p.kind); if (!String(text || "").trim()) return cant("Type an answer first.");
    let j; try { j = JUDGE[k.type](String(text), p); } catch (e) { j = cant("I can't read that yet."); } if (!j.ok) return j;
    if (k.id === "ineq" && ![j.on.l, j.on.r].some((s) => hasX(s) && bare(s).t !== "x")) return cant("That's the one you were given. Write one that has to be solved.");
    const used = k.ideas.filter((i) => i.on(j.on)), pts = Math.min(100, k.base + used.reduce((t, i) => t + i.pts, 0));
    return { ok: true, pts, ft: pts * DEPTH.ft, tier: pts >= 75 ? 3 : pts >= 45 ? 2 : 1, used: used.map((i) => i.t), more: k.ideas.filter((i) => !used.includes(i)).sort((a, b) => b.pts - a.pts).slice(0, 2).map((i) => i.say) };
}
/* Examples are written the bank's way; this is how they'd be typed. */
export const typed = (s) => s.replace(/\{(\d+)\/(\d+)\}/g, "($1/$2)");

/* ---------- a dive ---------- */
/** o: { now, old: standards, seed }. Seven prompts: the standards they are on first, no kind twice until every kind is used. null when none fit. */
export function newDive(o) {
    const r = stream("dive|" + o.seed), of = (l) => r.shuffle(KINDS.flatMap((k) => k.stds.filter((s) => (l || []).includes(s)).map((std) => ({ k, std })))), now = of(o.now), old = of((o.old || []).filter((s) => !(o.now || []).includes(s)));
    if (!now.length && !old.length) return null; const plan = [], used = {}, from = [now, now, old, now, old, now, old];
    from.forEach((l, i) => { const pool = (l.length ? l : now.length ? now : old), best = Math.min(...now.concat(old).map((x) => used[x.k.id] || 0)), fit = pool.filter((x) => (used[x.k.id] || 0) === best), pick = (fit.length ? fit : now.concat(old).filter((x) => (used[x.k.id] || 0) === best)); const seen = (x) => plan.filter((y) => y.std === x.std).length, c = pick.slice().sort((a, b) => seen(a) - seen(b))[0];
        used[c.k.id] = (used[c.k.id] || 0) + 1; plan.push(makePrompt(c.k, c.std, o.seed + "-" + i)); });
    return { plan, i: 0, tries: 0, best: null, log: [], ft: 0, first: 0, deeper: false };
}
export function makePrompt(k, std, seed) { for (let n = 0; n < 40; n++) { const p = k.make(stream(k.id + "|" + seed + "|" + n)); if (p) return Object.assign(p, { kind: k.id, std, name: k.name, keys: k.keys }); } return null; }
/** One answer. Returns { d: the dive after it, j: the verdict }. */
export function answer(d, text) {
    const j = judge(d.plan[d.i], text); if (j.ok === null) return { d, j };
    const n = Object.assign({}, d, { tries: d.tries + 1 }); if (d.best) { n.deeper = true; if (j.ok && j.pts > d.best.pts) n.best = Object.assign({ text }, j, { first: d.best.first }); return { d: n, j }; }
    if (j.ok) n.best = Object.assign({ text, first: d.tries === 0 }, j); return { d: n, j };
}
export const stuck = (d) => !d.best && d.tries >= DEPTH.tries;
/** On to the next prompt (the better answer counts), or null after the last. */
export function next(d) {
    const p = d.plan[d.i], b = d.best, n = Object.assign({}, d, { log: d.log.concat([["Depth " + p.std, b ? b.tier : 1, b && b.first ? 1 : 0]]), done: (d.done || []).concat([{ std: p.std, name: p.name, ft: b ? b.ft : 0, text: b ? b.text : "" }]), ft: d.ft + (b ? b.ft : 0), first: d.first + (b && b.first ? 1 : 0), i: d.i + 1, tries: 0, best: null, deeper: false });
    n.over = n.i >= n.plan.length; return n;
}
export function round(d) { let st = 0, c = 0; d.log.forEach((x) => { c = x[2] ? c + 1 : 0; st = Math.max(st, c); }); return { g: "depth", n: d.log.length, r: d.first, st, hi: d.first, ft: d.ft, q: d.log }; }

/* ---------- the ocean: feet down (NOAA's ocean zones, rounded) and things found there ---------- */
export const ZONES = [["Sunlight zone", 0], ["Twilight zone", 660], ["Midnight zone", 3300], ["The abyss", 13100], ["The trenches", 19700]];
export const MARKS = [["Grand Canyon deep", 6000, "depth of the Grand Canyon"], ["Titanic wreck", 12500, "wreck of the Titanic"], ["Deepest fish filmed", 27300, "deepest fish ever filmed"]];
export const zoneOf = (ft) => ZONES.filter((z) => ft >= z[1]).pop()[0];
