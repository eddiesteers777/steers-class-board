// Second, separate solvers for js/freshA1c.js (Phase 7C: Alg I.8, I.9, I.10, I.12, I.15, I.16, I.17).
// Each takes (p, H) with H = the helpers from fresh.test.mjs. They read the numbers back out of the question text and
// work the answer out again here (never by calling the template code). For reasoning questions they also check that
// every other choice is wrong.

/** x² read by the shared algebra reader as x×x (any letter). */
const pow = (s) => s.replace(/([a-z])²/g, "($1×$1)");
const others = (p) => p.ch.filter((c) => c !== p.a);
const num = (H, s) => H.readNum(String(s));
/** "(3, −2)" or "({3/2}, 4)" → [Q, Q] */
const P = (H, s) => { const m = /^\((−?[\d{}\/]+), (−?[\d{}\/]+)\)$/.exec(String(s).trim()); return m && [num(H, m[1]), num(H, m[2])]; };
const pairs = (H, s) => [...s.matchAll(/\((−?\d+), (−?\d+)\)/g)].map((m) => [num(H, m[1]), num(H, m[2])]);
/** "x = 3", "x = −2 or x = 5", "x = ±4" → sorted list of Q (as strings for comparing) */
function roots(H, s) {
    let m;
    if ((m = /^x = ±(\S+)$/.exec(s))) { const v = num(H, m[1]); return key([H.Q(-v.n, v.d), v]); }
    if ((m = /^x = (\S+) or x = (\S+)$/.exec(s))) return key([num(H, m[1]), num(H, m[2])]);
    if ((m = /^x = (\S+)$/.exec(s))) return key([num(H, m[1])]);
    return null;
}
const key = (L) => (L.some((v) => !v) ? null : L.map((v) => [v.n, v.d]).sort((a, b) => (a[0] * b[1] < b[0] * a[1] ? -1 : 1)).map(([n, d]) => n + "/" + d).join(","));
const at = (H, expr, letter, v) => H.algebra(pow(expr), { [letter]: v });
/** a, b, c of a quadratic expression in x, read by evaluating at 0, 1, −1. */
function abc(H, expr) {
    const f = (v) => at(H, expr, "x", H.Q(v)), f0 = f(0), f1 = f(1), fm = f(-1);
    const a = H.qd(H.qs(H.qa(f1, fm), H.qm(H.Q(2), f0)), H.Q(2)), b = H.qd(H.qs(f1, fm), H.Q(2));
    return { a, b, c: f0 };
}
/** Exact square root of a non-negative Q, or null. */
function qsqrt(H, v) {
    if (v.n < 0n) return null; const r = (x) => { if (x < 2n) return x; let y = BigInt(Math.floor(Math.sqrt(Number(x)))); while (y * y > x) y--; while ((y + 1n) * (y + 1n) <= x) y++; return y * y === x ? y : null; };
    const n = r(v.n), d = r(v.d); return n == null || d == null ? null : H.Q(n, d);
}
/** Real roots of a x² + b x + c (rational only), as a key; "none" when the discriminant is negative. */
function quadRoots(H, { a, b, c }) {
    const D = H.qs(H.qm(b, b), H.qm(H.Q(4), H.qm(a, c))); if (D.n < 0n) return "none";
    const s = qsqrt(H, D); if (!s) return null;
    const two = H.qm(H.Q(2), a), nb = H.Q(-b.n, b.d);
    return key(D.n === 0n ? [H.qd(nb, two)] : [H.qd(H.qa(nb, s), two), H.qd(H.qs(nb, s), two)]);
}
const disc = (H, { a, b, c }) => H.qs(H.qm(b, b), H.qm(H.Q(4), H.qm(a, c)));
/** Coefficients of an equation "ax + by = c" (either side) as [a, b, c] with a x + b y − c = gap. */
function lin2(H, text) {
    const e = H.relation(text), g = (x, y) => H.gap(e, { x: H.Q(x), y: H.Q(y) }), z = g(0, 0);
    return [H.qs(g(1, 0), z), H.qs(g(0, 1), z), H.Q(-z.n, z.d)];
}
/** Is a finite relation a function (no input with two different outputs)? */
const isFn = (L) => L.every(([x, y]) => L.every(([u, v]) => String(u) !== String(x) || String(v) === String(y)));

/** |inside| = right: the two case answers, which check, and the right side's values. */
function absParts(H, eq) {
    const [, ins, right] = /^\|(.+)\| = (.+)$/.exec(eq), f = (t, v) => H.algebra(t, { x: v });
    const B = f(ins, H.Q(0)), A = H.qs(f(ins, H.Q(1)), B), D = f(right, H.Q(0)), C = H.qs(f(right, H.Q(1)), D);
    const x1 = H.qd(H.qs(D, B), H.qs(A, C)), x2 = H.qd(H.Q(-(H.qa(B, D)).n, H.qa(B, D).d), H.qa(A, C));
    const ok = (x) => H.qeq(H.qabs(f(ins, x)), f(right, x));
    return { ins, right, x1, x2, ok, R: (x) => f(right, x) };
}
const S = (v) => (v.d === 1n ? (v.n < 0n ? "−" + -v.n : String(v.n)) : null);

export const SOLVE = {
    /* ---- Alg I.8 ---- */
    "AlgI.8.g01": (p, H) => {
        const [, ins, b] = /solution of \|(.+)\| = (\d+)\?$/.exec(p.q), ok = (c) => { const m = /^x = (\S+)$/.exec(c); return !!m && H.qeq(H.qabs(H.algebra(ins, { x: num(H, m[1]) })), H.Q(b)); };
        return ok(p.a) && others(p).every((c) => !ok(c));
    },
    "AlgI.8.g02": (p, H) => {
        const [, ins, rest, d] = /does \|(.+)\|(.*) = (\S+) have\?$/.exec(p.q), k = H.qs(num(H, d), H.algebra("0" + rest, {}));
        const want = k.n > 0n ? "2 solutions" : k.n === 0n ? "1 solution" : "No solution";
        return ins.length > 0 && p.a === want;
    },
    "AlgI.8.g03": (p, H) => {
        const [, eq, u, v] = /^Solving (.+) gives x = (\S+) and x = (\S+)\. Which/.exec(p.q), e = absParts(H, eq);
        const cands = [num(H, u), num(H, v)]; if (key(cands) !== key([e.x1, e.x2])) return false;   // the candidates really come from the two cases
        const bad = cands.filter((x) => !e.ok(x)); if (bad.length !== 1) return false;               // so "Neither" and "Both" are wrong
        return p.a === "x = " + S(bad[0]);
    },
    "AlgI.8.g04": (p, H) => {
        const e = absParts(H, /^Solve: (.+)$/.exec(p.q)[1]), good = [e.x1, e.x2].filter((x) => e.ok(x));
        // brute force too: every whole number from −60 to 60 that works must be the answer
        for (let x = -60; x <= 60; x++) if (e.ok(H.Q(x)) && !good.some((g) => H.qeq(g, H.Q(x)))) return false;
        return good.length === 1 && roots(H, p.a) === key(good);
    },
    "AlgI.8.g05": (p, H) => {
        const [, eq, said] = /solved (.+) and wrote (.+)\. What is the mistake\?$/.exec(p.q), e = absParts(H, eq), w = /^x = (\S+) or x = (\S+)$/.exec(said);
        const cand = [num(H, w[1]), num(H, w[2])], bad = cand.filter((x) => !e.ok(x)); if (bad.length !== 1 || key(cand) !== key([e.x1, e.x2])) return false;
        const m = /^x = (\S+) does not check: it makes (.+) equal (\S+)\.$/.exec(p.a);
        return !!m && H.qeq(num(H, m[1]), bad[0]) && m[2] === e.right && H.qeq(num(H, m[3]), e.R(bad[0])) && e.R(bad[0]).n < 0n;
    },
    /* ---- Alg I.9 ---- */
    "AlgI.9.g01": (p, H) => { const [, L, d] = /^Solve: (.+) = (\S+)$/.exec(p.q), { a, b, c } = abc(H, L + " - " + d.replace("−", "-")); return b.n === 0n && roots(H, p.a) === quadRoots(H, { a, b, c }); },
    "AlgI.9.g02": (p, H) => { const [, ins, k] = /^Solve: \((.+)\)² = (\d+)$/.exec(p.q); return roots(H, p.a) === quadRoots(H, abc(H, "(" + ins + ")(" + ins + ") - " + k)); },
    "AlgI.9.g03": (p, H) => roots(H, p.a) === quadRoots(H, abc(H, /factoring: (.+) = 0$/.exec(p.q)[1])),
    "AlgI.9.g04": (p, H) => {
        const base = abc(H, /square on (.+) = 0\. Which/.exec(p.q)[1]);
        const same = (c) => { const m = /^\((.+)\)² = (\S+)$/.exec(c); if (!m) return false; const t = abc(H, "(" + m[1] + ")(" + m[1] + ") - " + m[2].replace("−", "-")); return H.qeq(t.a, base.a) && H.qeq(t.b, base.b) && H.qeq(t.c, base.c); };
        return same(p.a) && others(p).every((c) => !same(c)) && quadRoots(H, base) !== "none";
    },
    "AlgI.9.g05": (p, H) => roots(H, p.a) === quadRoots(H, abc(H, /formula: (.+) = 0$/.exec(p.q)[1])),
    "AlgI.9.g06": (p) => {
        const easy = (c) => /^x² − \d+ = 0$/.test(c) || /^\(x [+−] \d+\)² = \d+$/.test(c);
        return easy(p.a) && others(p).every((c) => !easy(c) && /x(?!²)/.test(c.replace(/x²/g, "")));
    },
    "AlgI.9.g07": (p, H) => {
        const d = (c) => disc(H, abc(H, /^(.+) = 0$/.exec(c)[1]));
        return d(p.a).n < 0n && others(p).every((c) => d(c).n >= 0n);
    },
    "AlgI.9.g08": (p, H) => {
        const [, eq, fac, said] = /solved (.+) = 0 as (.+) = 0, so (.+)\. What went wrong\?$/.exec(p.q), base = abc(H, eq), f = abc(H, fac);
        const truth = quadRoots(H, base); if (!(H.qeq(f.a, base.a) && H.qeq(f.b, base.b) && H.qeq(f.c, base.c))) return false;   // the factoring was right
        if (roots(H, said) === truth) return false;                                                                              // the answers were wrong
        const m = /^The signs: the solutions are (.+)\.$/.exec(p.a); return !!m && roots(H, m[1]) === truth && truth !== "none";
    },
    /* ---- Alg I.10 ---- */
    "AlgI.10.g01": (p, H) => {
        const [, A, B] = /start solving the system (.+) and (.+)\?$/.exec(p.q);
        let want;
        if (/^y = /.test(A)) want = "Substitute";
        else { const [a1, b1] = lin2(H, A), [a2, b2] = lin2(H, B); if (H.qeq(b1, H.Q(-b2.n, b2.d))) want = "Add"; else if (H.qeq(a1, a2)) want = "Subtract"; else return false; }
        return p.a.startsWith(want) && !p.a.startsWith("Graph");
    },
    "AlgI.10.g02": (p, H) => H.systemSolved(p),
    "AlgI.10.g03": (p, H) => {
        const [, A, B] = /To cancel y in (.+) and (.+), what should you do\?$/.exec(p.q), E = [lin2(H, A), lin2(H, B)];
        const works = (c) => {
            const m = /^Multiply the (first|second) equation by (\S+), then (add|subtract)$/.exec(c); if (!m) return false;
            const i = m[1] === "first" ? 0 : 1, k = num(H, m[2]), sc = E[i].map((v) => H.qm(v, k)), other = E[1 - i];
            const comb = sc.map((v, j) => (m[3] === "add" ? H.qa(v, other[j]) : H.qs(v, other[j])));
            return comb[1].n === 0n && comb[0].n !== 0n;
        };
        return works(p.a) && others(p).every((c) => !works(c));
    },
    "AlgI.10.g04": (p, H) => {
        const [, A, B] = /added (.+) and (.+) to get/.exec(p.q), [a1, b1, c1] = lin2(H, A), [a2, b2, c2] = lin2(H, B);
        if (!H.qeq(b1, b2)) return false;
        const xTrue = H.qd(H.qs(c1, c2), H.qs(a1, a2));
        const right = (c) => { const m = /^The y terms match, so subtract: (.+) = (\S+)\.$/.exec(c); return !!m && H.qeq(H.algebra(m[1], { x: H.Q(1) }), H.qs(a1, a2)) && H.qeq(num(H, m[2]), H.qs(c1, c2)); };
        const fine = (c) => { const m = /^Nothing: x = (\S+) is right\.$/.exec(c); return !!m && H.qeq(num(H, m[1]), xTrue); };
        const mult = (c) => { const m = /^Multiply the first equation by (\S+) first, then add\.$/.exec(c); return !!m && H.qa(H.qm(b1, num(H, m[1])), b2).n === 0n; };
        const ok = (c) => right(c) || fine(c) || mult(c);
        return right(p.a) && others(p).every((c) => !ok(c));
    },
    "AlgI.10.g05": (p, H) => {
        const [, f, g] = /table for y = (.+) and y = (.+) for x = 0/.exec(p.q);
        const ok = (c) => { const v = P(H, c); if (!v || v[0].d !== 1n || v[0].n < 0n || v[0].n > 5n) return false; return H.qeq(H.algebra(f, { x: v[0] }), v[1]) && H.qeq(H.algebra(g, { x: v[0] }), v[1]); };
        return ok(p.a) && others(p).every((c) => !ok(c));
    },
    "AlgI.10.g06": (p, H) => {
        const [, A, B, X, Y, gx, gy] = /^Solving (.+) and (.+) by algebra gives \((.+), (.+)\)\. \w+'s graph seems to cross near \((\S+), (\S+)\)\. Which/.exec(p.q);
        const ea = H.relation(A), eb = H.relation(B), on = (x, y) => H.holds(ea, { x, y }) && H.holds(eb, { x, y });
        const [a1, b1] = lin2(H, A), [a2, b2] = lin2(H, B), det = H.qs(H.qm(a1, b2), H.qm(a2, b1));
        return det.n !== 0n && on(num(H, X), num(H, Y)) && !on(num(H, gx), num(H, gy)) && p.a === "The algebra answer is exact; a graph can only estimate it.";
    },
    /* ---- Alg I.12 ---- */
    "AlgI.12.g01": (p, H) => {
        const [, j, k, v] = /charges §(\d+) up front plus §(\d+) per \w+\. Which equation gives the total cost C for (\w) /.exec(p.q);
        const fits = (c) => { const m = /^C = (.+)$/.exec(c); return !!m && [0, 1, 2, 5].every((h) => H.qeq(H.algebra(m[1], { [v]: H.Q(h) }), H.Q(+j + +k * h))); };
        return fits(p.a) && others(p).every((c) => !fits(c));
    },
    "AlgI.12.g02": (p, H) => {
        const m = /(\d+) people\. Its population grows (\d+)%|§(\d+)\. It earns (\d+)%|§(\d+)\. Its value drops (\d+)%|(\d+) fish\. The number drops (\d+)%/.exec(p.q);
        const g = m.slice(1).map(Number), grow = !!(m[1] || m[3]), P0 = g.find((v, i) => i % 2 === 0 && v), pc = g.find((v, i) => i % 2 === 1 && v);
        const fits = (c) => { const e = /^y = (\d+)\(([\d.]+)\)ᵗ$/.exec(c); return !!e && +e[1] === P0 && Math.abs(+e[2] - (1 + (grow ? 1 : -1) * pc / 100)) < 1e-9; };
        return fits(p.a) && others(p).every((c) => !fits(c));
    },
    "AlgI.12.g03": (p, H) => {
        const m = /Its length is (\d+) more than (its width|twice its width)\./.exec(p.q), k = +m[1], two = m[2] !== "its width";
        const fits = (c) => { const e = /^A = (.+)$/.exec(c); return !!e && [1, 2, 3, 7].every((w) => H.qeq(at(H, e[1], "w", H.Q(w)), H.Q(w * ((two ? 2 : 1) * w + k)))); };
        return fits(p.a) && others(p).every((c) => !fits(c));
    },
    "AlgI.12.g04": (p, H) => {
        const [, a, b] = /charges §(\d+) for the first \w+ and §(\d+) for each extra/.exec(p.q);
        const L = /cost C for (\w) /.exec(p.q)[1];   // h for hours, p for pounds
        const fits = (c) => { const e = /^C = (.+)$/.exec(c); return !!e && [1, 2, 3, 6].every((h) => H.qeq(H.algebra(e[1], { [L]: H.Q(h) }), H.Q(+a + +b * (h - 1)))); };
        return fits(p.a) && others(p).every((c) => !fits(c));
    },
    "AlgI.12.g05": (p, H) => {
        const [, k, j, C] = /C = (\d+)h \+ (\d+) dollars for h hours\. For how many hours can you rent it with §(\d+)\?$/.exec(p.q), h = (C - j) / k;
        return Number.isInteger(h) && p.a === (h === 1 ? "1 hour" : h + " hours");
    },
    "AlgI.12.g06": (p, H) => {
        const pts = pairs(H, p.q), sup = { "ʰ": "h", "ᵈ": "d", "ᵗ": "t" };
        const val = (rhs, v) => { const m = /^(\d+)\((\d+)\)([ʰᵈᵗ])$/.exec(rhs); if (m) return H.Q(BigInt(m[1]) * BigInt(m[2]) ** BigInt(v)); const letter = (/[a-z]/.exec(rhs) || ["t"])[0]; return H.algebra(rhs, { [letter]: H.Q(v) }); };
        const fits = (c) => { const m = /^[A-Z] = (.+)$/.exec(c); return !!m && pts.every(([x, y]) => H.qeq(val(m[1], Number(x.n)), y)); };
        return pts.length === 3 && fits(p.a) && others(p).every((c) => !fits(c)) && Object.keys(sup).some((s) => p.a.endsWith(s));
    },
    /* ---- Alg I.15 ---- */
    "AlgI.15.g01": (p, H) => { const [, f, c] = /If \w\(x\) = (.+), find \w\((\S+)\)\.$/.exec(p.q); return H.eqNum(p.a, at(H, f, "x", num(H, c))) && p.a === p.a.trim(); },
    "AlgI.15.g02": (p, H) => {
        const L = pairs(H, p.q), ys = [...new Set(L.map(([, y]) => Number(y.n)))].sort((a, b) => a - b);
        return isFn(L.map(([x, y]) => [Number(x.n), Number(y.n)])) && p.a === ys.join(", ");
    },
    "AlgI.15.g03": (p) => {
        const [, n, v] = /What does \w\((\d+)\) = (\d+) mean\?$/.exec(p.q), right = (c) => { const m = /^(\d+) .+ cost §(\d+) in all\.$/.exec(c); return !!m && m[1] === n && m[2] === v; };
        return right(p.a) && others(p).every((c) => !right(c));
    },
    "AlgI.15.g04": (p, H) => {
        const [, f, k] = /If f\(x\) = (.+), for what value of x is f\(x\) = (\S+)\?$/.exec(p.q), ok = (c) => { const m = /^x = (\S+)$/.exec(c); return !!m && H.qeq(H.algebra(f, { x: num(H, m[1]) }), num(H, k)); };
        return ok(p.a) && others(p).every((c) => !ok(c));
    },
    "AlgI.15.g05": (p, H) => {
        let m;
        if ((m = /h\(t\) = −16t² \+ (\d+)t gives/.exec(p.q))) { const T = +m[1] / 16; return Number.isInteger(T) && p.a === "0 ≤ t ≤ " + T; }
        m = /g\(m\) = (\d+) − \{1\/(\d+)\}m gives/.exec(p.q); return p.a === "0 ≤ m ≤ " + +m[1] * +m[2];
    },
    /* ---- Alg I.16 ---- */
    "AlgI.16.g01": (p, H) => {
        const [, A, B] = /^Relation A: (.+)\. Relation B: (.+)\. Which/.exec(p.q), fa = isFn(pairs(H, A).map(([x, y]) => [x.n, y.n])), fb = isFn(pairs(H, B).map(([x, y]) => [x.n, y.n]));
        return p.a === (fa && fb ? "Both A and B" : fa ? "Only A" : fb ? "Only B" : "Neither one");
    },
    "AlgI.16.g02": (p, H) => {
        // brute force: an equation is NOT a function of x if some whole x has two whole y that work
        const notFn = (c) => { const e = H.relation(pow(c)); for (let x = -12; x <= 12; x++) { let n = 0; for (let y = -30; y <= 30; y++) if (H.holds(e, { x: H.Q(x), y: H.Q(y) })) n++; if (n > 1) return true; } return false; };
        return notFn(p.a) && others(p).every((c) => !notFn(c));
    },
    "AlgI.16.g03": (p, H) => {
        const f = /^f\(x\) = (.+)\. Which point/.exec(p.q)[1], on = (c) => { const v = P(H, c); return !!v && H.qeq(at(H, f, "x", v[0]), v[1]); };
        return on(p.a) && others(p).every((c) => !on(c));
    },
    "AlgI.16.g04": (p, H) => {
        const [, who, set] = /^(\w+) says \{(.+)\} is not a function/.exec(p.q), L = pairs(H, set).map(([x, y]) => [x.n, y.n]), fn = isFn(L);
        if (fn) return p.a === who + " is wrong: each input has exactly one output, so it is a function." && others(p).every((c) => !c.startsWith(who + " is wrong") && !c.startsWith("It is a function because a"));
        const x = L[0][0]; return L.every(([u]) => u === x) && p.a === who + " is right: the input " + x + " has more than one output." && others(p).every((c) => /is wrong|It is a function/.test(c));
    },
    "AlgI.16.g05": (p) => {
        const L = [...p.q.matchAll(/([A-Za-z ]+?) → ([A-Za-z ]+?)(?=,|\.)/g)].map((m) => [m[1].trim(), m[2].trim()]);
        if (L.length !== 3) return false;
        const fn = isFn(L), verdict = (c) => (c.startsWith("A function") ? true : c.startsWith("Not a function") ? false : null);
        return verdict(p.a) === fn && others(p).every((c) => verdict(c) === !fn);
    },
    /* ---- Alg I.17 ---- */
    "AlgI.17.g01": (p, H) => {
        const [, f, g, c, op] = /^f\(x\) = (.+) and g\(x\) = (.+)\. Find f\((\S+)\) ([+−]) g/.exec(p.q), x = num(H, c), F = at(H, f, "x", x), G = at(H, g, "x", x);
        return H.eqNum(p.a, op === "+" ? H.qa(F, G) : H.qs(F, G));
    },
    "AlgI.17.g02": (p, H) => {
        const [, f, g] = /^f\(x\) = (.+) and g\(x\) = (.+)\. Which is f\(x\) − g\(x\)\?$/.exec(p.q);
        const same = (c) => [-2, 0, 1, 3].every((v) => H.qeq(at(H, c, "x", H.Q(v)), H.qs(at(H, f, "x", H.Q(v)), at(H, g, "x", H.Q(v)))));
        return same(p.a) && others(p).every((c) => !same(c));
    },
    "AlgI.17.g03": (p) => {
        const [, s, i, o, t] = /starts with (\d+) gallons\. In\(t\) = (\d+)t gallons flow in and Out\(t\) = (\d*)t gallons leak out in t minutes\. How much water is in the tank after (\d+) minutes/.exec(p.q).map((v) => (v === "" ? 1 : Number(v)));
        return p.a === s + (i - o) * t + " gallons";
    },
    "AlgI.17.g04": (p, H) => {
        const [, f, g, c] = /^f\(x\) = (.+) and g\(x\) = (.+)\. Find f\(g\((\S+)\)\)\.$/.exec(p.q);
        return H.eqNum(p.a, at(H, f, "x", at(H, g, "x", num(H, c))));
    },
    "AlgI.17.g05": (p) => {
        const h = /\w\(\w\((\d+)\)\) represent\?$/.exec(p.q)[1], a = p.a;
        const want = /ice cream/.test(p.q) ? "The ice cream sales at " + h + " p.m." : /car has driven/.test(p.q) ? "The gas used in the first " + h + (h === "1" ? " hour" : " hours")
            : /fair/.test(p.q) ? "The ticket money " + h + (h === "1" ? " hour" : " hours") + " after it opens" : "The food a day the puppy needs at " + h + (h === "1" ? " week" : " weeks") + " old";
        return a === want && others(p).every((c) => c !== want);
    },
    "AlgI.17.g06": (p, H) => {
        const [, c, rate] = /D\(x\) = x − (\d+) takes off a §\d+ coupon and T\(x\) = ([\d.]+)x adds/.exec(p.q), price = (x) => H.qm(num(H, rate), H.Q(x - +c));
        const right = (ch) => { const m = /^T\(D\(x\)\) = (.+)$/.exec(ch); return !!m && [30, 50, 99].every((x) => H.qeq(H.algebra(m[1], { x: H.Q(x) }), price(x))); };
        const sameFn = (ch) => { const m = /^[^=]+ = (.+)$/.exec(ch); return !!m && [30, 50, 99].every((x) => H.qeq(H.algebra(m[1].replace(/·/g, "×"), { x: H.Q(x) }), price(x))); };
        return right(p.a) && others(p).every((ch) => !sameFn(ch));
    },
};
