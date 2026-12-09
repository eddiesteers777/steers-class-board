// Phase 7C: a second, separate solver for js/freshA1b.js. SOLVE[id](p, H) -> true when the key is right (and every
// other choice wrong). H: the helpers from tools/fresh/fresh.test.mjs.
// Nothing here calls template code: each solver reads the numbers back out of the question text and works the problem
// with its own exact arithmetic (BigInt fractions from H), its own reader for powers, roots and polynomials.

/* ---------- reading ---------- */
const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const supNum = (s) => Number([...s].map((c) => SUPS.indexOf(c)).join(""));
const SUPRE = "[⁰¹²³⁴⁵⁶⁷⁸⁹]+";
const RIDX = { "√": 2, "∛": 3, "∜": 4 };
const N = (H, s) => H.readNum(String(s).trim());
const same = (H, a, b) => !!a && !!b && H.qeq(a, b);
const others = (p) => p.ch.filter((c) => c !== p.a);
const Qi = (H, n) => H.Q(BigInt(n));

/** Exact value of an expression with raised exponents, {top/bottom}, × · ÷ + −, implicit products, letters from env. */
function ev(H, src, env = {}) {
    const t = src.replace(/\s+/g, ""); let i = 0;
    const peek = () => t[i];
    const supRun = () => { let s = ""; while (i < t.length && SUPS.includes(t[i])) s += t[i++]; return s; };
    const powQ = (v, e) => { let r = H.Q(1n); for (let k = 0; k < e; k++) r = H.qm(r, v); return r; };
    function atom() {
        const c = peek(); let m;
        if (c === "(") { i++; const v = sum(); if (t[i++] !== ")") throw new Error("expected )"); return v; }
        if (c === "{") { i++; const top = sum(); if (t[i++] !== "/") throw new Error("expected /"); const bot = sum(); if (t[i++] !== "}") throw new Error("expected }"); return H.qd(top, bot); }
        if ((m = /^\d+(?:\.\d+)?/.exec(t.slice(i)))) { i += m[0].length; return H.readNum(m[0]); }
        if (/[a-z]/.test(c)) { i++; if (!(c in env)) throw new Error("no " + c); return env[c]; }
        throw new Error("can't read at " + t.slice(i) + " in " + src);
    }
    function factor() {
        if (peek() === "−" || peek() === "-") { i++; const v = factor(); return H.Q(-v.n, v.d); }
        let v = atom(); const s = supRun(); if (s) v = powQ(v, supNum(s)); return v;
    }
    function prod() {
        let v = factor();
        for (;;) {
            if (peek() === "×" || peek() === "·") { i++; v = H.qm(v, factor()); }
            else if (peek() === "÷") { i++; v = H.qd(v, factor()); }
            else if (i < t.length && /[a-z({\d]/.test(peek())) v = H.qm(v, factor());
            else return v;
        }
    }
    function sum() { let v = prod(); while (peek() === "+" || peek() === "−") { const o = t[i++], w = prod(); v = o === "+" ? H.qa(v, w) : H.qs(v, w); } return v; }
    const v = sum(); if (i !== t.length) throw new Error("left over " + t.slice(i)); return v;
}
const PTS = [-3, -1, 2, 3, 5, 7];
/** Same polynomial in one letter? (checked at 6 points; two different polynomials of degree ≤ 5 can't agree at all of them) */
function eqPoly(H, a, b, v = "x") {
    try { return PTS.every((x) => H.qeq(ev(H, a, { [v]: Qi(H, x) }), ev(H, b, { [v]: Qi(H, x) }))); } catch { return false; }
}
/** the exponent of v in "v", "v⁵", "v^{{3/4}}" (a Q), or null */
function expOf(H, s, v) {
    s = s.trim(); let m;
    if (s === v) return H.Q(1n);
    if ((m = new RegExp("^" + v + "(" + SUPRE + ")$").exec(s))) return Qi(H, supNum(m[1]));
    if ((m = new RegExp("^" + v + "\\^\\{\\{(\\d+)/(\\d+)\\}\\}$").exec(s))) return H.Q(BigInt(m[1]), BigInt(m[2]));
    return null;
}
/** "∜(x⁵)" / "∛x" → {n, m} */
function radOf(s, v) {
    const m = new RegExp("^([√∛∜])(?:" + v + "|\\(" + v + "(" + SUPRE + ")\\))$").exec(s.trim());
    return m ? { n: RIDX[m[1]], m: m[2] ? supNum(m[2]) : 1 } : null;
}
/** "x⁵∜(x²)", "x∛x", "x⁵" → the total exponent of x as a Q (and whether a root part remains) */
function xRootTotal(H, s) {
    const m = new RegExp("^(x(?:" + SUPRE + ")?)?((?:[√∛∜])(?:x|\\(x" + SUPRE + "\\)))?$").exec(s.trim()); if (!m || (!m[1] && !m[2])) return null;
    let e = m[1] ? expOf(H, m[1], "x") : H.Q(0n);
    if (m[2]) { const r = radOf(m[2], "x"); if (r.m >= r.n) return null; e = H.qa(e, H.Q(BigInt(r.m), BigInt(r.n))); }
    return { e, root: !!m[2], whole: m[1] ? expOf(H, m[1], "x") : H.Q(0n), r: m[2] ? radOf(m[2], "x") : null };
}
/** integer k ≥ 0 with kⁿ = b, or null */
function iroot(b, n) { for (let k = 0n; k ** BigInt(n) <= b; k++) if (k ** BigInt(n) === b) return k; return null; }
/** Q root of a fraction base, or null */
function qroot(H, q, n) { const a = iroot(q.n, n), b = iroot(q.d, n); return a === null || b === null ? null : H.Q(a, b); }
const qpow = (H, q, e) => { let r = H.Q(1n); for (let k = 0; k < e; k++) r = H.qm(r, q); return r; };
/** key right, every other choice wrong, by a test on a choice */
const only = (p, ok) => ok(p.a) && others(p).every((c) => { try { return !ok(c); } catch { return true; } });
/** the leading number of a choice "N: …" */
const lead = (H, c) => N(H, c.split(":")[0]);
const signed = (sgn, n) => (sgn === "−" ? -Number(n) : Number(n));

export const SOLVE = {
    /* ----- Alg I.1 ----- */
    "AlgI.1.g01": (p, H) => {
        let m, v;
        if ((m = /^Evaluate: \(\{(\d+)\/(\d+)\}\)\^\{\{1\/2\}\}$/.exec(p.q))) v = qroot(H, H.Q(BigInt(m[1]), BigInt(m[2])), 2);
        else { m = /^Evaluate: (\d+)\^\{\{1\/(\d)\}\}$/.exec(p.q); const k = iroot(BigInt(m[1]), +m[2]); v = k === null ? null : H.Q(k); }
        return !!v && only(p, (c) => same(H, N(H, c), v));
    },
    "AlgI.1.g02": (p, H) => {
        const m = /^Evaluate: (\d+)\^\{\{(\d+)\/(\d)\}\}$/.exec(p.q), k = iroot(BigInt(m[1]), +m[3]);
        const v = H.Q(k ** BigInt(m[2]));
        return only(p, (c) => same(H, N(H, c), v));
    },
    "AlgI.1.g03": (p, H) => {
        const m = /^Write (.+) as a power of ([a-z])\.$/.exec(p.q), r = radOf(m[1], m[2]), want = H.Q(BigInt(r.m), BigInt(r.n));
        return only(p, (c) => same(H, expOf(H, c, m[2]), want));
    },
    "AlgI.1.g04": (p, H) => {
        const m = /^Write ([a-z])(.+) as a radical\.$/.exec(p.q), e = expOf(H, m[1] + m[2], m[1]);
        return only(p, (c) => { const r = radOf(c, m[1]); return !!r && same(H, H.Q(BigInt(r.m), BigInt(r.n)), e) && BigInt(r.n) === e.d; });
    },
    "AlgI.1.g05": (p, H) => {
        // the reason: raising b^(1/n) to the nth power multiplies the exponents to 1, so it gives b: the definition of the nth root
        const m = /^Why does (\d+)\^\{\{1\/(\d)\}\} = ([√∛])(\d+)\?/.exec(p.q), b = m[1], n = +m[2];
        if (RIDX[m[3]] !== n || m[4] !== b) return false;
        const prodExp = H.qm(H.Q(1n, BigInt(n)), Qi(H, n)); if (!H.qeq(prodExp, H.Q(1n))) return false;
        const word = n === 2 ? "square" : "cube";
        const ok = (c) => c.startsWith("(" + b + "^{{1/" + n + "}})" + SUPS[n] + " = " + b + "¹ = " + b + ", so") && c.endsWith("whose " + word + " is " + b);
        return only(p, ok);
    },
    "AlgI.1.g06": (p, H) => {
        const m = /(\d+)\^\{\{(\d+)\/(\d)\}\} = (\d+) because/.exec(p.q), k = iroot(BigInt(m[1]), +m[3]), v = k ** BigInt(m[2]);
        if (BigInt(m[4]) === v) return false;   // the claim must really be wrong
        return only(p, (c) => { const x = /^It is (\d+):/.exec(c); return !!x && BigInt(x[1]) === v; });
    },

    /* ----- Alg I.2 ----- */
    "AlgI.2.g01": (p, H) => {
        const n = BigInt(/^Simplify: √(\d+)$/.exec(p.q)[1]);
        let a = 1n; for (let k = 2n; k * k <= n; k++) if (n % (k * k) === 0n) a = k;
        const val = (c) => { const x = /^(\d+)√(\d+)$/.exec(c); return x ? BigInt(x[1]) ** 2n * BigInt(x[2]) : null; };
        // the key is a√s with the largest square taken out; every wrong choice has a different value
        const k = /^(\d+)√(\d+)$/.exec(p.a);
        return !!k && BigInt(k[1]) === a && BigInt(k[2]) === n / (a * a) && val(p.a) === n && others(p).every((c) => val(c) !== n);
    },
    "AlgI.2.g02": (p, H) => {
        const m = new RegExp("^Simplify: √\\((\\d+)x(" + SUPRE + ")\\)").exec(p.q), c = iroot(BigInt(m[1]), 2), e = supNum(m[2]) / 2;
        const read = (s) => { const x = new RegExp("^(\\d+)(x.*)$").exec(s); return x ? { c: BigInt(x[1]), e: expOf(H, x[2], "x") } : null; };
        return only(p, (s) => { const v = read(s); return !!v && v.c === c && same(H, v.e, Qi(H, e)); });
    },
    "AlgI.2.g03": (p, H) => {
        const [A, B] = /^Simplify: (.+) · (.+)$/.exec(p.q).slice(1).map((s) => expOf(H, s, "x")), want = H.qa(A, B);
        return only(p, (c) => same(H, expOf(H, c, "x"), want));
    },
    "AlgI.2.g04": (p, H) => {
        const m = new RegExp("^Simplify: \\((.+)\\)(" + SUPRE + ")$").exec(p.q), want = H.qm(expOf(H, m[1], "x"), Qi(H, supNum(m[2])));
        return only(p, (c) => same(H, expOf(H, c, "x"), want));
    },
    "AlgI.2.g05": (p, H) => {
        const m = /^Simplify: (\S+)\. Assume/.exec(p.q), r = radOf(m[1], "x"), want = H.Q(BigInt(r.m), BigInt(r.n));
        // the key: the same total power, the most x's taken out (what is left under the root is less than the index)
        return only(p, (c) => { const v = xRootTotal(H, c); return !!v && same(H, v.e, want) && (!v.root || v.r.n === r.n) && (r.m % r.n === 0 || v.root); });
    },
    "AlgI.2.g06": (p, H) => {
        const m = /simplified (\S+) · (\S+) and got (\S+)\./.exec(p.q), [A, B, C] = m.slice(1).map((s) => expOf(H, s, "x")), want = H.qa(A, B);
        if (same(H, C, want)) return false;
        const ok = (c) => c.startsWith("Add the exponents instead: ") && same(H, expOf(H, c.split(": ")[1], "x"), want);
        return ok(p.a) && others(p).every((c) => !c.startsWith("No mistake") ? !same(H, expOf(H, c.split(": ")[1], "x"), want) : true);
    },

    /* ----- Alg I.4 ----- */
    "AlgI.4.g01": (p, H) => {
        const m = /after t (\w+)s is \d+\(([\d.]+)\)\^t\./.exec(p.q), g = N(H, m[2]), one = H.Q(1n);
        const grows = g.n > g.d, rate = H.qm(H.qabs(H.qs(g, one)), Qi(H, 100)), r = Number(rate.n) / Number(rate.d);
        return only(p, (c) => c === "It " + (grows ? "grows " : "shrinks ") + r + "% each " + m[1]);
    },
    "AlgI.4.g02": (p, H) => {
        const m = /for ([a-z]) (\w+)s is (\d+) \+ (\d+)[a-z] dollars\. What does (\d+) mean\?/.exec(p.q), [, v, unit, a, b, X] = m;
        const want = X === a ? "A one-time fee of §" + a : X === b ? "§" + b + " for each " + unit : null;
        return !!want && only(p, (c) => c === want);
    },
    "AlgI.4.g03": (p, H) => {
        const m = /h = −16t² \+ (\d+)t \+ (\d+)\. What does (\d+) mean\?/.exec(p.q), [, v, h0, X] = m;
        const want = X === h0 ? "It starts " + X + " ft above the ground" : X === v ? "It is thrown upward at " + X + " ft per second" : null;
        return !!want && only(p, (c) => c === want);
    },
    "AlgI.4.g04": (p, H) => {
        const m = / ([\d.]+)p\. What does/.exec(p.q), M = H.qm(N(H, m[1]), Qi(H, 100)), pc = Number(M.n) / Number(M.d);
        const want = pc < 100 ? "You pay " + pc + "% of the price: " + (100 - pc) + "% off" : "You pay " + pc + "% of the price: " + (pc - 100) + "% more";
        return only(p, (c) => c === want);
    },
    "AlgI.4.g05": (p, H) => {
        const m = /is (\d+)\(([\d.]+)\)\^t and Town B's is (\d+)\(([\d.]+)\)\^t/.exec(p.q);
        const say = (g) => { const x = H.qm(H.qs(N(H, g), H.Q(1n)), Qi(H, 100)), r = Number(x.n) / Number(x.d); return (r > 0 ? "grows " : "shrinks ") + Math.abs(r) + "%"; };
        const want = (+m[1] > +m[3] ? "A" : "B") + " starts larger; A " + say(m[2]) + " and B " + say(m[4]) + " a year";
        return only(p, (c) => c === want);
    },
    "AlgI.4.g06": (p, H) => {
        const m = /the (least|greatest) value of (−?\d+)\(x ([+−]) (\d+)\)² ([+−]) (\d+), and why\?/.exec(p.q);
        const a = signed(m[2][0] === "−" ? "−" : "+", m[2].replace("−", "")), c = signed(m[5], m[6]);
        if ((a > 0) !== (m[1] === "least")) return false;
        // the square part is ≥ 0, and 0 at x = −h: so with a > 0 the least value is c, with a < 0 the greatest is c
        return only(p, (s) => same(H, lead(H, s), Qi(H, c)) && s.includes("never " + (a > 0 ? "negative" : "positive")));
    },

    /* ----- Alg I.5 ----- */
    "AlgI.5.g01": (p, H) => only(p, (c) => /^\(.+\)\(.+\)$/.test(c) && eqPoly(H, c, /^Factor: (.+)$/.exec(p.q)[1])),
    "AlgI.5.g02": (p, H) => {
        const E = /^Factor completely: (.+)$/.exec(p.q)[1], v = /[a-z]/.exec(E)[0];
        // completely: three factors, and the only quadratic one is a sum (no real zeros), the linear ones can't split
        const ok = (c) => eqPoly(H, c, E, v) && (c.match(/\(/g) || []).length === 3 && !/\)²/.test(c);
        return only(p, ok);
    },
    "AlgI.5.g03": (p, H) => {
        const E = /: (.+)$/.exec(p.q)[1];
        const terms = [...E.matchAll(new RegExp("(\\d+)x(" + SUPRE + ")?", "g"))].map((t) => ({ c: +t[1], e: t[2] ? supNum(t[2]) : 1 }));
        const g = terms.reduce((a, t) => { let [x, y] = [a, t.c]; while (y) [x, y] = [y, x % y]; return x; }, 0), e = Math.min(...terms.map((t) => t.e));
        const out = g + "x" + (e > 1 ? SUPS[e] : "");
        return only(p, (c) => c.startsWith(out + "(") && eqPoly(H, c, E));
    },
    "AlgI.5.g04": (p, H) => only(p, (c) => /^\(.+\)²$/.test(c) && eqPoly(H, c, /^Rewrite as a square: (.+)$/.exec(p.q)[1])),
    "AlgI.5.g05": (p, H) => {
        let m, v;
        if ((m = /find (\d+)² − (\d+)²\./.exec(p.q))) v = BigInt(m[1]) ** 2n - BigInt(m[2]) ** 2n;
        else { m = /find (\d+) × (\d+)\./.exec(p.q); v = BigInt(m[1]) * BigInt(m[2]); }
        return only(p, (c) => /^\d+$/.test(c) && BigInt(c) === v);
    },
    "AlgI.5.g06": (p, H) => {
        const m = /factored (x² [+−] \d+) as (.+)\. What is the mistake\?/.exec(p.q), E = m[1], claim = m[2];
        if (eqPoly(H, claim, E)) return false;   // the claim really is wrong
        const sum = E.includes("+");
        const ok = (c) => {
            if (c.startsWith("No mistake")) return false;
            if (c.startsWith("It should be ")) return eqPoly(H, c.slice(13), E);
            // the key: shows what the claim multiplies out to, then the fix
            const k = /^(.+) is (.+); (.+)$/.exec(c); if (!k || k[1] !== claim || !eqPoly(H, k[1], k[2])) return false;
            if (sum) return k[3] === E + " does not factor";            // x² + k² is never 0, so no (x − r) factor
            return eqPoly(H, k[3].replace(/^it should be /, ""), E);
        };
        return only(p, ok);
    },

    /* ----- Alg I.6 ----- */
    "AlgI.6.g01": (p, H) => {
        const m = /correct form of y = (.+) that shows its (zeros|vertex|y-intercept) right away\?/.exec(p.q);
        const label = { zeros: "Factored", vertex: "Vertex", "y-intercept": "Standard" }[m[2]];
        return only(p, (c) => { const x = /^(\w+): y = (.+)$/.exec(c); return !!x && x[1] === label && eqPoly(H, x[2], m[1]); });
    },
    "AlgI.6.g02": (p, H) => {
        const E = /zeros of y = (.+)\?$/.exec(p.q)[1];
        const ok = (c) => { const x = /^x = (−?\d+) and x = (−?\d+)$/.exec(c); if (!x || x[1] === x[2]) return false; return [x[1], x[2]].every((z) => ev(H, E, { x: N(H, z) }).n === 0n); };
        return only(p, ok);
    },
    "AlgI.6.g03": (p, H) => vertexOK(p, H, /vertex of y = (.+)\?$/.exec(p.q)[1]),
    "AlgI.6.g04": (p, H) => vertexOK(p, H, /square for y = (.+)\. What/.exec(p.q)[1]),
    "AlgI.6.g05": (p, H) => {
        const m = /is \d+\(([\d.]+)\)\^\{t\/2\}/.exec(p.q), f = qroot(H, N(H, m[1]), 2);   // the factor each year
        const x = H.qm(H.qs(f, H.Q(1n)), Qi(H, 100)), r = Number(x.n) / Number(x.d);
        return only(p, (c) => c === (r > 0 ? "It grows " : "It shrinks ") + Math.abs(r) + "% each year");
    },
    "AlgI.6.g06": (p, H) => {
        const E = /form of y = (.+) shows its zeros/.exec(p.q)[1];
        const ok = (c) => {
            const x = /^y = (.+): zeros (−?\d+) and (−?\d+)$/.exec(c); if (!x || !eqPoly(H, x[1], E)) return false;
            return [x[2], x[3]].every((z) => ev(H, E, { x: N(H, z) }).n === 0n);
        };
        return only(p, ok);
    },

    /* ----- Alg I.7 ----- */
    "AlgI.7.g01": (p, H) => only(p, (c) => eqPoly(H, c, /^Add: (.+)$/.exec(p.q)[1])),
    "AlgI.7.g02": (p, H) => only(p, (c) => eqPoly(H, c, /^Subtract: (.+)$/.exec(p.q)[1])),
    "AlgI.7.g03": (p, H) => only(p, (c) => eqPoly(H, c, /^Multiply: (.+)$/.exec(p.q)[1])),
    "AlgI.7.g04": (p, H) => only(p, (c) => eqPoly(H, c, /^Multiply: (.+)$/.exec(p.q)[1])),
    "AlgI.7.g05": (p, H) => only(p, (c) => eqPoly(H, c, /^Multiply: (.+)$/.exec(p.q)[1])),
    "AlgI.7.g06": (p, H) => only(p, (c) => eqPoly(H, c, /^Multiply: (.+)$/.exec(p.q)[1])),
    "AlgI.7.g07": (p, H) => {
        const E = /^Is (.+) a polynomial\?/.exec(p.q)[1];
        // a product of polynomials is always a polynomial; the key also multiplies it out right
        return only(p, (c) => c.startsWith("A polynomial: ") && eqPoly(H, c.slice(14), E));
    },
};
/** a vertex (h, k): f(h) = k and the graph is symmetric about x = h */
function vertexOK(p, H, E) {
    const f = (x) => ev(H, E, { x });
    const ok = (c) => {
        const x = /^\((−?\d+), (−?\d+)\)$/.exec(c); if (!x) return false;
        const h = N(H, x[1]), k = N(H, x[2]), one = H.Q(1n);
        return H.qeq(f(h), k) && H.qeq(f(H.qa(h, one)), f(H.qs(h, one))) && H.qeq(f(H.qa(h, Qi(H, 2))), f(H.qs(h, Qi(H, 2))));
    };
    return only(p, ok);
}
