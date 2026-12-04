// Second, separate solvers for js/fresh8a.js (Phase 7A: 8.1–8.7). Each takes (p, H) with H = the helpers from fresh.test.mjs.
// Nothing here calls template code: each solver reads the numbers back out of the question text and works it out with its
// own exact arithmetic (BigInt fractions from H), its own reader for raised exponents, scientific notation and roots.

/* ---------- reading ---------- */
const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const supNum = (s) => { const neg = s.startsWith("⁻"); const d = [...s.replace("⁻", "")].map((c) => SUPS.indexOf(c)).join(""); return (neg ? -1 : 1) * Number(d); };
const bpow = (H, b, e) => (e >= 0 ? H.Q(b ** BigInt(e)) : H.Q(1n, b ** BigInt(-e)));
/** Exact value of an expression with raised exponents, roots of perfect powers, × ÷ + −, {top/bottom}, implicit products, letters from env. */
function ev(H, src, env = {}) {
    const t = src.replace(/\s+/g, ""); let i = 0;
    const peek = () => t[i];
    const supRun = () => { let s = ""; while (i < t.length && (SUPS.includes(t[i]) || t[i] === "⁻")) s += t[i++]; return s; };
    function powQ(v, e) { if (e === 0) return H.Q(1); let r = H.Q(1); for (let k = 0; k < Math.abs(e); k++) r = H.qm(r, v); return e < 0 ? H.qd(H.Q(1), r) : r; }
    function atom() {
        const c = peek(); let m;
        if (c === "(") { i++; const v = sum(); if (t[i++] !== ")") throw new Error("expected )"); return v; }
        if (c === "{") { i++; const top = sum(); if (t[i++] !== "/") throw new Error("expected /"); const bot = sum(); if (t[i++] !== "}") throw new Error("expected }"); return H.qd(top, bot); }
        if ((m = /^\d+(?:\.\d+)?/.exec(t.slice(i)))) { i += m[0].length; return H.readNum(m[0]); }
        if (/[a-z]/.test(c)) { i++; if (!(c in env)) throw new Error("no " + c); return env[c]; }
        throw new Error("can't read at " + t.slice(i));
    }
    function factor() {
        if (peek() === "−" || peek() === "-") { i++; const v = factor(); return H.Q(-v.n, v.d); }
        let v = atom(); const s = supRun(); if (s) v = powQ(v, supNum(s)); return v;
    }
    function prod() {
        let v = factor();
        for (;;) {
            if (peek() === "×") { i++; v = H.qm(v, factor()); }
            else if (peek() === "÷") { i++; const w = factor(); if (w.n === 0n) throw new Error("÷0"); v = H.qd(v, w); }
            else if (i < t.length && /[a-z({\d]/.test(peek())) v = H.qm(v, factor());
            else return v;
        }
    }
    function sum() { let v = prod(); while (peek() === "+" || peek() === "−") { const o = t[i++], w = prod(); v = o === "+" ? H.qa(v, w) : H.qs(v, w); } return v; }
    const v = sum(); if (i !== t.length) throw new Error("left over " + t.slice(i)); return v;
}
/** "4.5 × 10⁻³" → exact value; null if not that shape. Also says if it is proper (1 ≤ c < 10). */
function sciV(H, s) {
    const m = /^(\d+(?:\.\d+)?) × 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/.exec(String(s).trim()); if (!m) return null;
    const c = H.readNum(m[1]), e = supNum(m[2]), v = H.qm(c, bpow(H, 10n, e));
    const proper = c.n >= c.d && c.n < 10n * c.d;
    return { v, proper, c, e };
}
const stdV = (H, s) => H.readNum(String(s).replace(/,/g, ""));
const lt = (a, b) => a.n * b.d < b.n * a.d;
const isqrt = (n) => { let k = BigInt(Math.floor(Math.sqrt(Number(n)))); while (k * k > n) k--; while ((k + 1n) * (k + 1n) <= n) k++; return k; };
const sq = (n) => isqrt(n) ** 2n === n;
const others = (p) => p.ch.filter((c) => c !== p.a);
/** Is this written number rational? (√n, π, {a/b}, decimals, repeating decimals shown with …, the patterned irrational decimals) */
function rational(s) {
    s = s.replace(/^−/, "");
    if (s === "π" || s === "2π") return false;
    let m;
    if ((m = /^√(\d+)$/.exec(s))) return sq(BigInt(m[1]));
    if (/^\{\d+\/\d+\}$/.test(s) || /^\d+(\.\d+)?$/.test(s)) return true;
    if ((m = /^0\.(\d+)…$/.exec(s))) return periodic(m[1]);
    throw new Error("can't classify " + s);
}
/** Do the shown digits repeat one block of 1 to 3 digits (after at most one other digit), at least twice? */
function periodic(d) {
    for (let pre = 0; pre <= 1; pre++) for (let p = 1; p <= 3; p++) {
        const body = d.slice(pre); if (body.length < 2 * p) continue;
        if ([...body].every((c, i) => c === body[i % p])) return true;
    }
    return false;
}

export const SOLVE = {
    /* ----- 8.1 ----- */
    "8.1.g01": (p) => !rational(p.a) && others(p).every(rational),
    "8.1.g02": (p) => rational(p.a) && others(p).every((c) => !rational(c)),
    "8.1.g03": (p, H) => {
        const x = /form of (.+)\?$/.exec(p.q)[1]; let want;
        const r = /^√(\d+)$/.exec(x);
        if (r) want = sq(BigInt(r[1])) ? "ends" : "never";
        else { const v = H.readNum(x); let d = v.d; while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; want = d === 1n ? "ends" : "repeats"; }
        return { ends: /^It ends/, repeats: /^It repeats/, never: /^It never ends and never repeats/ }[want].test(p.a);
    },
    "8.1.g04": (p, H) => {
        const d = /Write 0\.(\d+)… as/.exec(p.q)[1], block = d.slice(0, 2);
        if (!periodic(d) || d !== block.repeat(d.length / 2)) return false;
        return H.qeq(H.readNum(p.a), H.Q(BigInt(block), 99n)) && p.a === p.a.replace(/\{(\d+)\/(\d+)\}/, (s) => s);
    },
    "8.1.g05": (p, H) => {
        const [, d, r] = /Write 0\.(\d+)… as .*Only the (\d) repeats/.exec(p.q), pre = d[0];
        if (d.slice(1) !== r.repeat(d.length - 1)) return false;
        const v = H.Q(BigInt(pre + r) - BigInt(pre), 90n);   // (pre·10 + r − pre) / 90
        return H.qeq(H.readNum(p.a), v);
    },
    "8.1.g06": (p) => {
        let m, isRat, truth;
        if (/0\.1010010001…/.test(p.q)) { isRat = periodic("1010010001"); truth = (c) => /no block of digits repeats/.test(c); }
        else if ((m = /shows √(\d+) =/.exec(p.q))) { isRat = sq(BigInt(m[1])); truth = (c) => new RegExp(m[1] + " isn't a perfect square").test(c) && !sq(BigInt(m[1])); }
        else if ((m = /says \{(\d+)\/(\d+)\}/.exec(p.q))) { let d = BigInt(m[2]); while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; isRat = true; truth = (c) => /repeats/.test(c) && d !== 1n; }
        else { m = /says √(\d+) is irrational/.exec(p.q); const n = BigInt(m[1]), k = isqrt(n); isRat = sq(n); truth = (c) => c.includes("√" + n + " = " + k + ",") && k * k === n; }
        const cls = (c) => /^Rational/.test(c);
        if (cls(p.a) !== isRat || !truth(p.a)) return false;
        return others(p).every((c) => cls(c) !== isRat || !truth(c));
    },
    /* ----- 8.2 ----- */
    "8.2.g01": (p) => { const n = BigInt(/√(\d+) is between/.exec(p.q)[1]), k = isqrt(n), ok = (c) => c === k + " and " + (k + 1n); return !sq(n) && ok(p.a) && others(p).every((c) => !ok(c)); },
    "8.2.g02": (p, H) => {
        const n = BigInt(/Estimate √(\d+)/.exec(p.q)[1]), v = H.readNum(p.a); if ((v.n * 10n) % v.d) return false;
        const t = v.n * 10n / v.d;   // the tenth, ×10: it is nearest when 400n sits between (2t − 1)² and (2t + 1)²
        return (2n * t - 1n) ** 2n < 400n * n && 400n * n < (2n * t + 1n) ** 2n;
    },
    "8.2.g03": (p) => {
        const val = (s) => { let m; if ((m = /^√(\d+)$/.exec(s))) return Math.sqrt(+m[1]); if (s === "π") return Math.PI; if (s === "2π") return 2 * Math.PI; if ((m = /^\{(\d+)\/(\d+)\}$/.exec(s))) return m[1] / m[2]; if (/^\d+(\.\d+)?$/.test(s)) return +s; throw new Error(s); };
        const items = p.q.replace(/^Order from least to greatest: /, "").split(", "), asc = (c) => { const v = c.split(", ").map(val); return c.split(", ").sort().join() === items.slice().sort().join() && v.every((x, i) => !i || x > v[i - 1]); };
        return asc(p.a) && others(p).every((c) => !asc(c));
    },
    "8.2.g04": (p) => { const n = BigInt(/closest to √(\d+)/.exec(p.q)[1]), ok = (c) => { const m = BigInt(c); return (2n * m - 1n) ** 2n < 4n * n && 4n * n < (2n * m + 1n) ** 2n; }; return ok(p.a) && others(p).every((c) => !ok(c)); },
    "8.2.g05": (p) => { const [, a, b] = /between √(\d+) and √(\d+)/.exec(p.q), ok = (c) => { const v = BigInt(c) ** 2n; return BigInt(a) < v && v < BigInt(b); }; return ok(p.a) && others(p).every((c) => !ok(c)); },
    "8.2.g06": (p) => {
        const n = BigInt(/area of (\d+) square feet/.exec(p.q)[1]);
        const ok = (c) => { const m = /^Between (\d+) and (\d+) ft, closer to (\d+)$/.exec(c); if (!m) return false; const [lo, hi, cl] = m.slice(1).map(BigInt); const near = (2n * cl - 1n) ** 2n < 4n * n && 4n * n < (2n * cl + 1n) ** 2n; return hi === lo + 1n && lo * lo < n && n < hi * hi && near; };
        return ok(p.a) && others(p).every((c) => !ok(c));
    },
    /* ----- 8.3 ----- */
    ...Object.fromEntries(["8.3.g01", "8.3.g02", "8.3.g03", "8.3.g04"].map((id) => [id, (p, H) => {
        const v = ev(H, p.q.replace(/^(Simplify|Evaluate): /, "")), w = (c) => ev(H, c);
        return H.qeq(w(p.a), v) && others(p).every((c) => !H.qeq(w(c), v));
    }])),
    "8.3.g05": (p, H) => {
        const src = p.q.replace(/^Simplify: /, "").replace(/\. Use only positive exponents\.$/, ""), L = /([a-z])/.exec(src)[1];
        const pts = [H.Q(2), H.Q(3), H.Q(-5, 7n)], same = (c) => pts.every((x) => H.qeq(ev(H, c, { [L]: x }), ev(H, src, { [L]: x })));
        if (/positive exponents/.test(p.q) && /⁻/.test(p.a)) return false;
        return same(p.a) && others(p).every((c) => !same(c));
    },
    "8.3.g06": (p, H) => {
        const [, expr, claim] = /says (.+) = (\S+)\. What/.exec(p.q), v = ev(H, expr), lead = (c) => ev(H, c.split(":")[0]);
        return !H.qeq(ev(H, claim), v) && H.qeq(lead(p.a), v) && others(p).every((c) => !H.qeq(lead(c), v));
    },
    "8.3.g07": (p, H) => { const v = ev(H, /equal to (.+)\?$/.exec(p.q)[1]); return H.qeq(ev(H, p.a), v) && others(p).every((c) => !H.qeq(ev(H, c), v)); },
    /* ----- 8.4 ----- */
    "8.4.g01": (p) => {
        const roots = [...p.q.matchAll(/√(\d+)/g)].map((m) => { const n = BigInt(m[1]), k = isqrt(n); if (k * k !== n) throw new Error("not a perfect square"); return k; });
        const v = roots.reduce((a, b) => a + b, 0n), ok = (c) => /^\d+$/.test(c) && BigInt(c) === v; return ok(p.a) && others(p).every((c) => !ok(c));
    },
    "8.4.g02": (p, H) => {
        const cbrt = (n) => { let k = 0n; const a = n < 0n ? -n : n; while ((k + 1n) ** 3n <= a) k++; if (k ** 3n !== a) throw new Error("not a cube"); return n < 0n ? -k : k; };
        const v = [...p.q.matchAll(/∛\(?(−?\d+)\)?/g)].map((m) => cbrt(BigInt(m[1].replace("−", "-")))).reduce((a, b) => a + b, 0n);
        const ok = (c) => /^−?\d+$/.test(c) && BigInt(c.replace("−", "-")) === v; return ok(p.a) && others(p).every((c) => !ok(c));
    },
    "8.4.g03": (p) => {
        const [, v, n] = /Solve: ([a-z])² = (\d+)$/.exec(p.q), N = BigInt(n);
        const root = sq(N) ? String(isqrt(N)) : "√" + n, want = v + " = " + root + " or " + v + " = −" + root;
        return p.a === want && others(p).every((c) => c !== want);
    },
    "8.4.g04": (p, H) => {
        const [, v, n] = /Solve: ([a-z])³ = (−?\d+)$/.exec(p.q), N = H.readNum(n);
        const ok = (c) => { const m = new RegExp("^" + v + " = (−?\\d+)$").exec(c); if (!m) return false; const x = H.readNum(m[1]); return H.qeq(H.qm(H.qm(x, x), x), N); };
        return ok(p.a) && others(p).every((c) => !ok(c));
    },
    "8.4.g05": (p) => {
        const m = /area of (\d+) square|volume of (\d+) cubic/.exec(p.q), n = BigInt(m[1] || m[2]), pow = m[1] ? 2n : 3n;
        const ok = (c) => { const k = /^(\d+) \w+$/.exec(c); return !!k && BigInt(k[1]) ** pow === n; };
        return ok(p.a) && others(p).every((c) => !ok(c));
    },
    "8.4.g06": (p) => {
        const n = BigInt(/about √(\d+) is true/.exec(p.q)[1]), k = isqrt(n);
        const ok = (c) => sq(n) ? c === "Rational: √" + n + " = " + k : c === "Irrational, and between " + k + " and " + (k + 1n);
        return ok(p.a) && others(p).every((c) => !ok(c));
    },
    /* ----- 8.5 ----- */
    "8.5.g01": (p, H) => { const vals = p.ch.map((c) => sciV(H, c).v), a = sciV(H, p.a).v; return vals.every((v) => H.qeq(v, a) || lt(v, a)) && vals.filter((v) => H.qeq(v, a)).length === 1; },
    "8.5.g02": (p, H) => { const x = stdV(H, /Write (\S+) in/.exec(p.q)[1]), s = sciV(H, p.a); return s.proper && H.qeq(s.v, x) && others(p).every((c) => !H.qeq(sciV(H, c).v, x)); },
    "8.5.g03": (p, H) => {
        const [, A, B] = /larger is (.+) than (.+)\?$/.exec(p.q), ratio = H.qd(sciV(H, A).v, sciV(H, B).v);
        return H.qeq(sciV(H, p.a).v, ratio) && others(p).every((c) => !H.qeq(sciV(H, c).v, ratio));
    },
    "8.5.g04": (p, H) => {
        const x = stdV(H, /Estimate (\S+) as/.exec(p.q)[1]);
        // right: one digit d (1–9) and a power e with x within half of 10^e of d × 10^e, and 10^e ≤ x < 10^(e+1) (or d = 10's case can't happen here)
        const ok = (c) => { const s = sciV(H, c); if (!s || s.c.d !== 1n || s.c.n > 9n) return false; const unit = bpow(H, 10n, s.e), gap = H.qabs(H.qs(x, s.v)); return !lt(x, unit) && lt(x, H.qm(unit, H.Q(10))) && !lt(H.qm(unit, H.Q(1, 2n)), gap); };
        return ok(p.a) && others(p).every((c) => !ok(c));
    },
    "8.5.g05": (p, H) => {
        const [, A, B] = /says (.+) is greater than (.+) because/.exec(p.q), a = sciV(H, A), b = sciV(H, B);
        if (!lt(a.v, b.v)) return false;
        const m = /^Wrong: (.+) is greater; 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+) is ([\d,]+) times 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/.exec(p.a);
        return !!m && m[1] === B && supNum(m[2]) === b.e && supNum(m[4]) === a.e && BigInt(m[3].replace(/,/g, "")) === 10n ** BigInt(b.e - a.e);
    },
    "8.5.g06": (p, H) => {
        const items = p.q.replace(/^Order from least to greatest: /, "").split(", ");
        const asc = (c) => { const l = c.split(", "); return l.slice().sort().join() === items.slice().sort().join() && l.every((x, i) => !i || lt(sciV(H, l[i - 1]).v, sciV(H, x).v)); };
        return asc(p.a) && others(p).every((c) => !asc(c));
    },
    /* ----- 8.6 ----- */
    ...Object.fromEntries(["8.6.g01", "8.6.g02", "8.6.g03", "8.6.g04"].map((id) => [id, (p, H) => {
        const m = /^Find: \((.+?)\)\s*(\(|÷ \(|\+ \(|− \()(.+?)\)/.exec(p.q), a = sciV(H, m[1]).v, b = sciV(H, m[3]).v, op = m[2].trim();
        const v = op === "(" ? H.qm(a, b) : op === "÷ (" ? H.qd(a, b) : op === "+ (" ? H.qa(a, b) : H.qs(a, b);
        const s = sciV(H, p.a); return s.proper && H.qeq(s.v, v) && others(p).every((c) => !H.qeq(sciV(H, c).v, v));
    }])),
    "8.6.g05": (p, H) => {
        const [, c, e] = /shows ([\d.]+)E(−?\d+)\./.exec(p.q), v = H.qm(H.readNum(c), bpow(H, 10n, Number(e.replace("−", "-"))));
        return H.qeq(stdV(H, p.a), v) && others(p).every((x) => !H.qeq(stdV(H, x), v));
    },
    "8.6.g06": (p, H) => {
        const m = /served (.+?) lunches last year to (.+?) students/.exec(p.q) || /holds (.+?) bytes\. One movie file is (.+?) bytes/.exec(p.q);
        const v = H.qd(sciV(H, m[1]).v, sciV(H, m[2]).v), s = sciV(H, p.a);
        return s.proper && H.qeq(s.v, v) && others(p).every((c) => !H.qeq(sciV(H, c).v, v));
    },
    /* ----- 8.7 ----- */
    "8.7.g01": (p, H) => {
        const [, xs, ys] = /^x: ([\d, ]+) and y: ([\d, ]+)\./.exec(p.q), X = xs.split(", ").map(BigInt), Y = ys.split(", ").map(BigInt);
        const k = H.Q(Y[0], X[0]), prop = X.every((x, i) => H.qeq(H.Q(Y[i], x), k));
        const want = prop ? "Proportional: y ÷ x is always " + k.n : "Not proportional: y ÷ x is not the same for every pair";
        return (!prop || k.d === 1n) && p.a === want && others(p).every((c) => c !== want);
    },
    "8.7.g02": (p, H) => {
        const rhs = /Is y = (.+) a proportional/.exec(p.q)[1], f = (x) => ev(H, rhs, { x: H.Q(x) });
        const prop = H.qeq(H.qd(f(1), H.Q(1)), H.qd(f(2), H.Q(2))) && H.qeq(H.qd(f(3), H.Q(3)), H.qd(f(1), H.Q(1)));
        let want;
        if (prop) want = /^Proportional: it can be written as y = kx$/;
        else if (/\/x\}/.test(rhs)) want = /x is on the bottom/;
        else { if (f(0).n === 0n) return false; want = /it adds a number, so \(0, 0\) is not on it/; }
        return want.test(p.a) && others(p).every((c) => !want.test(c));
    },
    "8.7.g03": (p) => {
        const fee = /charges §(\d+) up front plus/.exec(p.q), rt = /§(\d+) per (\w+)\./.exec(p.q);
        const want = fee ? "Not proportional: 0 " + rt[2] + "s still costs §" + fee[1] : "Proportional: the cost is always §" + rt[1] + " times the " + rt[2] + "s";
        return p.a === want && others(p).every((c) => c !== want);
    },
    "8.7.g04": (p, H) => {
        const prop = (c) => { const pts = [...c.matchAll(/\((\d+), (\d+)\)/g)].map((m) => H.Q(BigInt(m[2]), BigInt(m[1]))); return pts.length === 3 && pts.every((q) => H.qeq(q, pts[0])); };
        return prop(p.a) && others(p).every((c) => !prop(c));
    },
    "8.7.g05": (p, H) => {
        const [, xs, ys] = /^x: ([\d, ]+) and y: ([\d, ]+)\./.exec(p.q), X = xs.split(", ").map(BigInt), Y = ys.split(", ").map(BigInt);
        if (H.qeq(H.Q(Y[0], X[0]), H.Q(Y[1], X[1]))) return false;   // really not proportional
        return p.a === "Not proportional: " + Y[0] + " ÷ " + X[0] + " and " + Y[1] + " ÷ " + X[1] + " are not equal" && others(p).every((c) => !/^Not proportional: \d+ ÷/.test(c));
    },
    "8.7.g06": (p, H) => {
        const [, x1, y1, x2, y2] = /through \((\d+), (−?\d+)\) and \((\d+), (−?\d+)\)/.exec(p.q).map((v, i) => (i ? H.readNum(v) : v));
        const k = H.qd(H.qs(y2, y1), H.qs(x2, x1)), b = H.qs(y1, H.qm(k, x1));
        const want = b.n === 0n ? "Proportional: it goes through (0, 0) and y ÷ x is always " + k.n : "Not proportional: it crosses the y-axis at " + (b.n < 0n ? "−" + -b.n : b.n) + ", not 0";
        return k.d === 1n && p.a === want && others(p).every((c) => c !== want);
    },
};
