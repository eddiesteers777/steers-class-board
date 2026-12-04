// Second, separate solvers for js/fresh8c.js (Phase 7A: 8.12, 8.14, 8.16, 8.27, 8.28, 8.30).
// Each takes (p, H) with H = the helpers from fresh.test.mjs. They read the numbers back out of the question text and
// work the answer out again here (never by calling the template code). For reasoning questions they also check that
// every other choice is wrong.

/** x² and x³ read by the shared algebra reader as x×x and x×x×x. */
const pow = (s) => s.replace(/([a-z])²/g, "($1×$1)").replace(/([a-z])³/g, "($1×$1×$1)").replace(/\)²/g, ")^2");
const others = (p) => p.ch.filter((c) => c !== p.a);
const P = (s) => { const m = /^\((−?\d+), (−?\d+)\)$/.exec(s.trim()); return m && [m[1], m[2]].map((v) => Number(v.replace("−", "-"))); };
const points = (q) => [...q.matchAll(/\((−?\d+), (−?\d+)\)/g)].map((m) => [m[1], m[2]].map((v) => Number(v.replace("−", "-"))));
const n = (s) => Number(String(s).replace(/−/g, "-"));
const lead = (s) => n(/^(−?[\d.]+)/.exec(s)[1]);
/** Rounds to one decimal the way the key should, from the true value. */
const hyp = (a, b) => Math.sqrt(a * a + b * b);
const t1 = (v) => (Math.round(v * 10) / 10).toFixed(1);

/** Both equations hold at the point, the system has exactly one solution, and no other choice holds in both. */
function sysCheck(p, H, re) {
    const [, a, b] = re.exec(p.q), ea = H.relation(a), eb = H.relation(b);
    const ok = (c) => { const v = P(c); return !!v && H.holds(ea, { x: H.Q(v[0]), y: H.Q(v[1]) }) && H.holds(eb, { x: H.Q(v[0]), y: H.Q(v[1]) }); };
    const co = (e) => { const z = H.gap(e, { x: H.Q(0), y: H.Q(0) }); return [H.qs(H.gap(e, { x: H.Q(1), y: H.Q(0) }), z), H.qs(H.gap(e, { x: H.Q(0), y: H.Q(1) }), z)]; };
    const [[a1, b1], [a2, b2]] = [co(ea), co(eb)];
    return ok(p.a) && H.qs(H.qm(a1, b2), H.qm(a2, b1)).n !== 0n && others(p).every((c) => !ok(c));
}
/** For a system in x and y: "one" (with its point), "none" or "many". */
function kindOf(H, a, b) {
    const ea = H.relation(a), eb = H.relation(b);
    const co = (e) => { const z = H.gap(e, { x: H.Q(0), y: H.Q(0) }); return [H.qs(H.gap(e, { x: H.Q(1), y: H.Q(0) }), z), H.qs(H.gap(e, { x: H.Q(0), y: H.Q(1) }), z), z]; };
    const [[a1, b1, c1], [a2, b2, c2]] = [co(ea), co(eb)], det = H.qs(H.qm(a1, b2), H.qm(a2, b1));
    if (det.n !== 0n) {   // Cramer's rule on a1 x + b1 y = −c1
        const x = H.qd(H.qs(H.qm(H.Q(-c1.n, c1.d), b2), H.qm(H.Q(-c2.n, c2.d), b1)), det), y = H.qd(H.qs(H.qm(a1, H.Q(-c2.n, c2.d)), H.qm(a2, H.Q(-c1.n, c1.d))), det);
        return { k: "one", x, y };
    }
    // parallel: the same line if one row is a multiple of the other, constant included
    const k = a1.n !== 0n ? H.qd(a2, a1) : H.qd(b2, b1);
    return { k: H.qeq(H.qm(c1, k), c2) ? "many" : "none" };
}
const evalAt = (H, expr, v) => H.algebra(pow(expr), { x: v });

export const SOLVE = {
    /* ---- 8.12 ---- */
    "8.12.g01": (p, H) => sysCheck(p, H, /substitution: (.+) and (.+)\. Give/),
    "8.12.g02": (p, H) => sysCheck(p, H, /substitution: (.+) and (.+)\. Give/),
    "8.12.g03": (p, H) => sysCheck(p, H, /substitution: (.+) and (.+)\. Give/),
    "8.12.g04": (p, H) => {
        const [, a, b] = /the system (.+) and (.+) have\?$/.exec(p.q), s = kindOf(H, a, b);
        const right = (c) => {
            if (s.k === "none") return c === "No solution";
            if (s.k === "many") return c === "Infinitely many solutions";
            const m = /^One solution: (\(.+\))$/.exec(c), v = m && P(m[1]); return !!v && H.qeq(H.Q(v[0]), s.x) && H.qeq(H.Q(v[1]), s.y);
        };
        return right(p.a) && others(p).every((c) => !right(c));
    },
    "8.12.g05": (p, H) => {
        let m, t, v;
        if ((m = /Candle A is (\d+) cm tall and burns (\d+) cm each hour\. Candle B is (\d+) cm tall and burns (\d+) cm/.exec(p.q))) {
            const [ha, ra, hb, rb] = m.slice(1).map(Number); t = (ha - hb) / (ra - rb); v = ha - ra * t;
            const mm = /^(\d+) hours, (\d+) cm$/.exec(p.a); return Number.isInteger(t) && t > 0 && v > 0 && !!mm && +mm[1] === t && +mm[2] === v && hb - rb * t === v;
        }
        m = /Tank A has (\d+) gallons and fills at (\d+) gallons each minute\. Tank B has (\d+) gallons and fills at (\d+) gallons/.exec(p.q);
        const [ga, ra, gb, rb] = m.slice(1).map(Number); t = (gb - ga) / (ra - rb); v = ga + ra * t;
        const mm = /^(\d+) minutes, (\d+) gallons$/.exec(p.a); return Number.isInteger(t) && t > 0 && !!mm && +mm[1] === t && +mm[2] === v && gb + rb * t === v;
    },
    "8.12.g06": (p, H) => {
        const [, a, b] = /Gym A costs (y = .+) dollars for x months\. Gym B costs (.+)\. \w+ solves/.exec(p.q), s = kindOf(H, a, b);
        const cost = (e, x) => { const r = H.relation(e); /* solve for y: r is linear in y */ const g0 = H.gap(r, { x, y: H.Q(0) }), g1 = H.gap(r, { x, y: H.Q(1) }); return H.qd(H.Q(-g0.n, g0.d), H.qs(g1, g0)); };
        const right = (c) => {
            let m;
            if (s.k === "many") return c === "Infinitely many solutions: they always cost the same";
            if (s.k === "none") {
                if (!(m = /^No solution: Gym (A|B) always costs §(\d+) more$/.exec(c))) return false;
                const dA = H.qs(cost(a, H.Q(0)), cost(b, H.Q(0))), more = dA.n > 0n ? "A" : "B";
                return m[1] === more && H.qeq(H.qabs(dA), H.Q(m[2]));
            }
            if (!(m = /^One solution: both cost §(\d+) after (\d+) months$/.exec(c))) return false;
            return H.qeq(s.x, H.Q(m[2])) && H.qeq(s.y, H.Q(m[1]));
        };
        return right(p.a) && others(p).every((c) => !right(c));
    },
    /* ---- 8.14 ---- */
    "8.14.g01": (p, H) => { const [, e, k] = /^If \w\(x\) = (.+), what is \w\((.+)\)\?$/.exec(p.q); return H.eqNum(p.a, evalAt(H, e, H.readNum(k))); },
    "8.14.g02": (p, H) => { const [, e, k] = /^If \w\(x\) = (.+), what is \w\((.+)\)\?$/.exec(p.q); return H.eqNum(p.a, evalAt(H, e, H.readNum(k))); },
    "8.14.g03": (p, H) => { const [, e, k] = /^If \w\(x\) = (.+), what is \w\((.+)\)\?$/.exec(p.q); return H.eqNum(p.a, evalAt(H, e, H.readNum(k))); },
    "8.14.g04": (p, H) => {
        const [, e, xs] = /^The rule is y = (.+)\. What are the outputs for x = (.+), in order\?$/.exec(p.q);
        const ins = xs.replace(/,? and /, ", ").split(", ").map(H.readNum), outs = p.a.split(", ").map(H.readNum);
        return ins.length === 3 && outs.length === 3 && ins.every((v, i) => H.qeq(evalAt(H, e, v), outs[i]));
    },
    "8.14.g05": (p, H) => { const [, e, T] = /^If \w\(x\) = (.+), for what value of x does \w\(x\) = (.+)\?$/.exec(p.q); return H.linSolved(e + " = " + T, H.num(p.a.replace("x = ", ""))); },
    "8.14.g06": (p, H) => {
        const m = /found h\((−\d+)\) for h\(x\) = (.+)\. The work: .* = (−?\d+)\. What/.exec(p.q), v = evalAt(H, m[2], H.readNum(m[1]));
        const first = (c) => H.readNum(/^(−?\d+):/.exec(c)[1]);
        return H.qeq(first(p.a), v) && !H.qeq(H.readNum(m[3]), v) && others(p).every((c) => !H.qeq(first(c), v)) && /²/.test(p.a);
    },
    /* ---- 8.16 ---- */
    "8.16.g01": (p, H) => {
        let m, b, rate;
        if ((m = /charges §(\d+) plus §(\d+) per mile/.exec(p.q))) { b = +m[1]; rate = +m[2]; }
        else if ((m = /is (\d+) cm tall and grows (\d+) cm each week/.exec(p.q))) { b = +m[1]; rate = +m[2]; }
        else { m = /holds (\d+) gallons and drains (\d+) gallons each minute/.exec(p.q); b = +m[1]; rate = -m[2]; }
        const fits = (c) => { const e = c.replace(/^y = /, ""); return H.qeq(H.algebra(e, { x: H.Q(0) }), H.Q(b)) && H.qeq(H.algebra(e, { x: H.Q(5) }), H.Q(b + 5 * rate)); };
        return fits(p.a) && others(p).every((c) => !fits(c));
    },
    "8.16.g02": (p, H) => {
        const pts = points(p.q), fits = (c) => pts.every(([x, y]) => H.qeq(H.algebra(c.replace(/^y = /, ""), { x: H.Q(x) }), H.Q(y)));
        return pts.length === 2 && fits(p.a) && others(p).every((c) => !fits(c));
    },
    "8.16.g03": (p, H) => {
        const [, xs, ys] = /x = (.+) and y = (.+) \(in order\)/.exec(p.q), X = xs.split(", ").map(H.readNum), Y = ys.split(", ").map(H.readNum);
        const fits = (c) => X.every((x, i) => H.qeq(H.algebra(c.replace(/^y = /, ""), { x }), Y[i]));
        return X.length === 4 && fits(p.a) && others(p).every((c) => !fits(c));
    },
    "8.16.g04": (p, H) => {
        const [, e, asked] = /^y = (.+) gives .* What does the (\d+) mean\?$/.exec(p.q);
        const b = H.algebra(e, { x: H.Q(0) }), m = H.qs(H.algebra(e, { x: H.Q(1) }), b), isRate = H.qeq(H.qabs(m), H.Q(asked));
        if (!isRate && !H.qeq(b, H.Q(asked))) return false;
        const right = (c) => new RegExp("\\b" + asked + "\\b").test(c) && (/each/.test(c) === isRate);
        return right(p.a) && others(p).every((c) => !right(c));
    },
    "8.16.g05": (p, H) => {
        let pts, letter, out;
        let m = /It is (\d+) cm tall after (\d+) hours? and (\d+) cm tall after (\d+) hours/.exec(p.q);
        if (m) { pts = [[+m[2], +m[1]], [+m[4], +m[3]]]; letter = "t"; out = "h"; }
        else { m = /After (\d+) weeks, \w+ has §(\d+) saved\. After (\d+) weeks, \w+ has §(\d+)\./.exec(p.q); pts = [[+m[1], +m[2]], [+m[3], +m[4]]]; letter = "w"; out = "a"; }
        const fits = (c) => { const [l, r] = c.split(" = "); return l === out && pts.every(([u, v]) => H.qeq(H.algebra(r, { [letter]: H.Q(u) }), H.Q(v))); };
        return fits(p.a) && others(p).every((c) => !fits(c));
    },
    "8.16.g06": (p, H) => {
        const pts = points(p.q).slice(0, 2), eqOf = (c) => c.split(". ")[0].replace(/^y = /, "");
        const fits = (c) => pts.every(([x, y]) => H.qeq(H.algebra(eqOf(c), { x: H.Q(x) }), H.Q(y)));
        return fits(p.a) && /not at x = 0/.test(p.a) && others(p).every((c) => !fits(c));
    },
    /* ---- 8.27 ---- */
    "8.27.g01": (p) => { const [[a, b], [c, d]] = points(p.q), D = hyp(c - a, d - b); return Number.isInteger(D) && lead(p.a) === D && / units?$/.test(p.a); },
    "8.27.g02": (p) => { const [[a, b], [c, d]] = points(p.q), D = hyp(c - a, d - b); return Number.isInteger(D) && lead(p.a) === D && / miles$/.test(p.a); },
    "8.27.g03": (p) => { const [[a, b], [c, d]] = points(p.q), D = hyp(c - a, d - b); return /nearest tenth/.test(p.q) && p.a === t1(D) + " units" && !Number.isInteger(D); },
    "8.27.g04": (p) => {
        const [[a, b], [c, d]] = points(p.q), s = (c - a) ** 2 + (d - b) ** 2, m = /^√(\d+)$/.exec(p.a);
        let free = true; for (let k = 2; k * k <= s; k++) if (s % (k * k) === 0) free = false;   // can't be simplified
        return !!m && +m[1] === s && free;
    },
    "8.27.g05": (p) => {
        const [[a, b], [c, d]] = points(p.q), D = hyp(c - a, d - b), first = (s) => lead(s);
        return Number.isInteger(D) && first(p.a) === D && /hypotenuse/.test(p.a) && others(p).every((c2) => first(c2) !== D);
    },
    "8.27.g06": (p) => {
        const [, D] = /exactly (\d+) units from/.exec(p.q), [[x0, y0]] = points(p.q), ok = (c) => { const v = P(c); return !!v && (v[0] - x0) ** 2 + (v[1] - y0) ** 2 === D * D; };
        return ok(p.a) && others(p).every((c) => !ok(c));
    },
    /* ---- 8.28 ---- */
    "8.28.g01": (p) => { const [, a, b] = /legs of (\d+) \w+ and (\d+) \w+\./.exec(p.q), c = hyp(+a, +b); return Number.isInteger(c) && lead(p.a) === c; },
    "8.28.g02": (p) => { const [, c, a] = /hypotenuse of (\d+) \w+ and one leg of (\d+)/.exec(p.q), b = Math.sqrt(c * c - a * a); return Number.isInteger(b) && lead(p.a) === b; },
    "8.28.g03": (p) => { const [, L, d] = /An? (\d+)-foot ladder .* base is (\d+) feet/.exec(p.q); return p.a === t1(Math.sqrt(L * L - d * d)) + " feet"; },
    "8.28.g04": (p) => {
        const m = /(\d+) inches wide and (\d+) inches tall|(\d+) feet long and (\d+) feet wide|(\d+) meters long and (\d+) meters wide/.exec(p.q);
        const [w, h] = m.slice(1).filter(Boolean).map(Number), u = / inches/.test(m[0]) ? "inches" : / feet/.test(m[0]) ? "feet" : "meters";
        return p.a === t1(hyp(w, h)) + " " + u;
    },
    "8.28.g05": (p) => { const [, a, b] = /(\d+) meters long and (\d+) meters wide/.exec(p.q), c = hyp(+a, +b); return Number.isInteger(c) && p.a === (+a + +b - c) + " meters"; },
    "8.28.g06": (p) => {
        const [, c, k] = /hypotenuse of (\d+) and a leg of (\d+)\./.exec(p.q), o = Math.sqrt(c * c - k * k), first = (s) => lead(s);
        return Number.isInteger(o) && first(p.a) === o && others(p).every((s) => first(s) !== o);
    },
    /* ---- 8.30 ---- */
    "8.30.g01": (p, H) => { const m = /radius of (\d+) (\w+) and a height of (\d+)/.exec(p.q); return H.eqNum(p.a, H.qm(H.Q(314, 100), H.Q(m[1] * m[1] * m[3]))) && p.a.endsWith(" " + m[2] + "³"); },
    "8.30.g02": (p) => { const m = /diameter of (\d+) (\w+) and a height of (\d+)/.exec(p.q), r = m[1] / 2; const k = r * r * +m[3]; return p.a === (k === 1 ? "" : k) + "π " + m[2] + "³"; },
    "8.30.g03": (p, H) => {
        const m = /(radius|diameter) of (\d+) (\w+) and a height of (\d+)/.exec(p.q), r = m[1] === "radius" ? H.Q(m[2]) : H.Q(m[2], 2n);
        return H.eqNum(p.a, H.qd(H.qm(H.Q(314, 100), H.qm(H.qm(r, r), H.Q(m[4]))), H.Q(3))) && p.a.endsWith(m[3] + "³");
    },
    "8.30.g04": (p, H) => {
        const m = /(radius|diameter) of (\d+) (\w+)\. What/.exec(p.q), r = m[1] === "radius" ? H.Q(m[2]) : H.Q(m[2], 2n), r3 = H.qm(r, H.qm(r, r)), v = H.qm(H.Q(4, 3), r3);
        if (/terms of π/.test(p.q)) { const k = /^(.*)π (\w+)³$/.exec(p.a); return !!k && (k[1] === "" ? H.qeq(v, H.Q(1)) : H.qeq(H.readNum(k[1]), v)) && k[2] === m[3]; }
        return H.eqNum(p.a, H.qm(v, H.Q(314, 100))) && p.a.endsWith(m[3] + "³");
    },
    "8.30.g05": (p, H) => {
        const [, R, Hh, rb, hb] = /radius of (\d+) cm and a height of (\d+) cm\. .* radius of (\d+) cm and a height of (\d+) cm/.exec(p.q).map(Number);
        const tank = R * R * Hh, bucket = (rb * rb * hb) / 3, need = Math.ceil(tank / bucket - 1e-9);
        return lead(p.a) === need && (need - 1) * bucket < tank && need * bucket >= tank;
    },
    "8.30.g06": (p, H) => {
        let m = /volume of ([\d.]+) (\w+)³ and a radius of (\d+) \w+\. What is its height\? Use 3\.14/.exec(p.q), h;
        if (m) h = H.qd(H.readNum(m[1]), H.qm(H.Q(314, 100), H.Q(m[3] * m[3])));
        else { m = /volume of (\d+)π (\w+)³ and a radius of (\d+)/.exec(p.q); h = H.Q(m[1], BigInt(m[3] * m[3])); }
        return H.eqNum(p.a, h) && p.a.endsWith(" " + m[2]);
    },
};
