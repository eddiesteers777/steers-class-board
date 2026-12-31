// Phase 7B: answers for js/freshPics8t.js worked out again from the picture spec alone (never the template's own numbers).
// SOLVE[id](p, H) returns "" when right, or what is wrong. H: see tools/fresh/pics.test.mjs.
// Angles: the equation comes from how the arcs sit (a straight line, a square corner, crossing lines, parallel lines), then the
// drawn sizes must agree with it. Shapes: every motion named in the question or a choice is read from its words and applied.

const num = (t) => { t = String(t).trim().replace(/−/g, "-"); let m = /^(-?)(\d+)\{(\d+)\/(\d+)\}$/.exec(t); if (m) return (m[1] ? -1 : 1) * (+m[2] + m[3] / m[4]); m = /^(-?)\{(\d+)\/(\d+)\}$/.exec(t); if (m) return (m[1] ? -1 : 1) * m[2] / m[3]; return t === "" ? NaN : Number(t); };
const near = (a, b) => Math.abs(a - b) < 1e-9;
const xOf = (s) => { const m = /^x = (.+)$/.exec(s); return m ? num(m[1]) : NaN; };
const degOf = (s) => { const m = /^(\d+)°$/.exec(s); return m ? +m[1] : NaN; };

/* ---------- angle labels ---------- */
/** "x°" -> [1, 0], "52°" -> [0, 52], "(2x − 10)°" -> [2, −10], "3x°" -> [3, 0] */
function lab(t) {
    t = String(t).replace(/−/g, "-").replace(/°$/, "");
    let m = /^\(?(\d*)x(?: ([+-]) (\d+))?\)?$/.exec(t); if (m) return [m[1] === "" ? 1 : +m[1], m[2] ? (m[2] === "-" ? -1 : 1) * +m[3] : 0];
    m = /^(\d+)$/.exec(t); return m ? [0, +m[1]] : null;
}
const span = (a) => (((a.b - a.a) % 360) + 360) % 360;
/** Solve sum of labels = T (or two labels equal, T = null) for x. */
function solve(labels, T) {
    if (T == null) { const [[m1, c1], [m2, c2]] = labels; return m1 === m2 ? NaN : (c2 - c1) / (m1 - m2); }
    const m = labels.reduce((s, l) => s + l[0], 0), c = labels.reduce((s, l) => s + l[1], 0); return m ? (T - c) / m : NaN;
}
/** Arcs that fill from..to exactly, end to end. */
function fills(arcs, from, to) {
    const s = arcs.slice().sort((p, q) => p.a - q.a); if (s[0].a !== from) return false;
    for (let i = 1; i < s.length; i++) if (s[i].a !== s[i - 1].b) return false;
    return s[s.length - 1].b === to;
}
/** Every arc's drawn size matches its label at this x. */
const honest = (arcs, x) => arcs.every((a) => { const l = lab(a.t); return l && near(l[0] * x + l[1], span(a)); });
const angleCheck = (g) => { for (const a of g.arcs || []) { const s = span(a); if (!a.sq && s < 25) return "an angle drawn too small to label"; } return ""; };

/* straight-line or right-angle pictures: rays from one point, the arcs fill 0..T */
function lineOrCorner(p, H, T) {
    const g = H.g; if (H.type !== "angle" || g.lines) return "not an angle-from-rays picture";
    const arcs = (g.arcs || []).filter((a) => !a.sq), sq = (g.arcs || []).filter((a) => a.sq);
    if (T === 90 && !(sq.length === 1 && sq[0].b - sq[0].a === 90 && g.rays.includes(sq[0].a) && g.rays.includes(sq[0].b))) return "the right angle is not marked";
    const o = T === 90 ? sq[0].a : 0; if (o < 0 || o + T > 180) return "a ray points below the picture";
    if (T === 180 && !(g.rays.includes(0) && g.rays.includes(180))) return "no straight line drawn";
    if (!fills(arcs, o, o + T)) return "the arcs do not fill the " + T + "° angle";
    for (const a of arcs) if (!g.rays.includes(a.a) || !g.rays.includes(a.b)) return "an arc does not sit between two rays";
    const labels = arcs.map((a) => lab(a.t)); if (labels.some((l) => !l)) return "cannot read a label";
    const x = solve(labels, T); if (!Number.isInteger(x) || x <= 0) return "x is not a positive whole number";
    if (!honest(arcs, x)) return "the picture is not drawn to size";
    return angleCheck(g) || { x, arcs, labels };
}
function crossing(p, H) {
    const g = H.g; if (H.type !== "angle" || !g.lines || g.lines.length !== 2) return "not two crossing lines";
    const arcs = g.arcs; if (arcs.length !== 2) return "not two arcs";
    const dirs = g.lines.flatMap((d) => [d, d + 180]).map((d) => ((d % 360) + 360) % 360), on = (d) => dirs.includes(((d % 360) + 360) % 360);
    if (!arcs.every((a) => on(a.a) && on(a.b))) return "an arc is not between two of the lines";
    const [A, B] = arcs, md = (d) => ((d % 360) + 360) % 360;
    const vert = md(B.a - A.a) === 180 && md(B.b - A.b) === 180, adj = (md(A.b) === md(B.a) || md(B.b) === md(A.a)) && near(span(A) + span(B), 180);
    if (!vert && !adj) return "the arcs are neither vertical nor side by side";
    const labels = arcs.map((a) => lab(a.t)), x = vert ? solve(labels, null) : solve(labels, 180);
    if (!Number.isInteger(x) || x <= 0) return "x is not a positive whole number";
    if (!honest(arcs, x)) return "the picture is not drawn to size";
    return angleCheck(g) || { x };
}
const xAnswer = (p, H, x) => {
    if (xOf(p.a) !== x) return "answer " + p.a + " but x = " + x;
    if (H.wrong.some((w) => !/^x = /.test(w) || near(xOf(w), x) || !(xOf(w) > -1e9))) return "a wrong choice is x (or not a number)";
    return "";
};

/* ---------- parallel lines ---------- */
const measAt = (tilt, q) => (q === "tr" || q === "bl" ? tilt : 180 - tilt);
function relation(A, B) {
    const inside = (s) => (s.p === 1 ? s.q[0] === "b" : s.q[0] === "t"), left = (s) => s.q[1] === "l";
    if (A.p === B.p) return (A.q[0] !== B.q[0] && A.q[1] !== B.q[1]) ? "vertical angles" : "a linear pair";
    if (A.q === B.q) return "corresponding angles";
    if (inside(A) && inside(B)) return left(A) !== left(B) ? "alternate interior angles" : "same-side interior angles";
    if (!inside(A) && !inside(B)) return left(A) !== left(B) ? "alternate exterior angles" : "same-side exterior angles";
    return "none";
}
const supp = (rel) => rel === "same-side interior angles" || rel === "a linear pair" || rel === "same-side exterior angles";
const atOf = (g, t) => (g.at || []).find((a) => a.t === t);
function parCheck(H) { const g = H.g; if (H.type !== "angle" || g.par == null) return "not a parallel-lines picture"; if (Math.abs(g.par - 90) < 10 || g.par < 35 || g.par > 145) return "the transversal is too close to square or too flat"; const k = (g.at || []).map((a) => a.p + a.q); if (new Set(k).size !== k.length) return "two labels in one spot"; return ""; }

/* ---------- shapes and motions ---------- */
const polyT = (g, t) => (g.poly || []).find((pg) => pg.t === t);
const at = (pg, v) => pg.pts[pg.v.indexOf(v)];
const same = (P, Q) => P.length === Q.length && P.every((p, i) => p[0] === Q[i][0] && p[1] === Q[i][1]);
const setSame = (P, Q) => P.length === Q.length && P.every((p) => Q.some((q) => q[0] === p[0] && q[1] === p[1]));
const D2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
/** A motion from its words: one step, or several joined by ", then ". null if the words are not one we know. */
function motion(s) {
    const steps = String(s).split(/, then /), fs = steps.map(step);
    if (fs.some((f) => !f)) return null;
    return (p) => fs.reduce((q, f) => f(q), p);
}
function step(s) {
    s = s.replace(/−/g, "-");
    let m;
    if ((m = /[Dd]ilate(?:d)? by (?:a scale factor of )?(\{1\/\d+\}|\d+)/.exec(s))) { const k = num(m[1]); return ([x, y]) => [x * k, y * k]; }
    if (/across the x-axis/.test(s)) return ([x, y]) => [x, -y];
    if (/across the y-axis/.test(s)) return ([x, y]) => [-x, y];
    if (/90° counterclockwise/.test(s)) return ([x, y]) => [-y, x];
    if (/90° clockwise/.test(s)) return ([x, y]) => [y, -x];
    if (/180°/.test(s)) return ([x, y]) => [-x, -y];
    if ((m = /(\d+) (?:units? )?(left|right)(?:,| and) (\d+) (?:units? )?(up|down)/.exec(s))) { const a = (m[2] === "left" ? -1 : 1) * +m[1], b = (m[4] === "down" ? -1 : 1) * +m[3]; return ([x, y]) => [x + a, y + b]; }
    if ((m = /(\d+) units? (left|right)/.exec(s))) { const a = (m[2] === "left" ? -1 : 1) * +m[1]; return ([x, y]) => [x + a, y]; }
    if ((m = /(\d+) units? (up|down)/.exec(s))) { const b = (m[2] === "down" ? -1 : 1) * +m[1]; return ([x, y]) => [x, y + b]; }
    return null;
}
/** "(x, y) → (x + 3, −y)" as a function */
function rule(s) {
    const m = /^\(x, y\) → \((.+), (.+)\)$/.exec(s); if (!m) return null;
    const e = (t) => t.replace(/−/g, "-"); if (!/^[-xy+\d ]+$/.test(e(m[1]) + e(m[2]))) return null;
    return new Function("[x, y]", "return [" + e(m[1]) + ", " + e(m[2]) + "];");   // test-only: our own rule strings
}
const maps = (f, A, B) => !!f && same(A.map(f), B);
const mapsSet = (f, A, B) => !!f && setSame(A.map(f), B);
function gridCheck(g) {
    for (const pg of g.poly || []) for (const [x, y] of pg.pts) if (!Number.isInteger(x) || !Number.isInteger(y) || Math.abs(x) > 5 || Math.abs(y) > 5) return "a corner off the grid";
    const ps = (g.poly || []).map((pg) => pg.pts); if (ps.length === 2) {
        const bb = (P) => [Math.min(...P.map((p) => p[0])), Math.max(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[1]))], a = bb(ps[0]), b = bb(ps[1]);
        if (!(a[1] < b[0] || b[1] < a[0] || a[3] < b[2] || b[3] < a[2])) return "the two shapes overlap";
    }
    return "";
}
/** A and B as corner lists in letter order (P, Q, R… and P′, Q′, R′…). */
function AB(g) { const A = polyT(g, "A"), B = polyT(g, "B"); if (!A || !B) return null; return [A.pts, B.pv ? null : B.v.map((v, i) => B.pts[B.v.indexOf(A.v[i] + "′")] || null)]; }
function pairOf(H) { const e = gridCheck(H.g); if (e) return e; const ab = AB(H.g); if (!ab || ab[1].some((p) => !p)) return "cannot match the corners"; return ab; }
/** Each choice names a motion: the answer's must map A onto B corner by corner; no wrong one may map it, even ignoring letters. */
function oneMotion(p, H, read = motion) {
    const ab = pairOf(H); if (typeof ab === "string") return ab; const [A, B] = ab;
    if (!maps(read(p.a), A, B)) return "the answer's motion does not map A onto B";
    for (const w of H.wrong) { const f = read(w); if (!f) return "cannot read the choice " + w; if (mapsSet(f, A, B)) return "a wrong choice also maps A onto B: " + w; }
    return "";
}
const ptOf = (s) => { const m = /^\(([^,]+), ([^)]+)\)$/.exec(s); return m ? [num(m[1]), num(m[2])] : null; };
function pointAnswer(p, H, want) {
    const a = ptOf(p.a); if (!a || !near(a[0], want[0]) || !near(a[1], want[1])) return "answer " + p.a + " but the point is (" + want + ")";
    if (H.wrong.some((w) => { const q = ptOf(w); return !q || (near(q[0], want[0]) && near(q[1], want[1])); })) return "a wrong choice is the point";
    return "";
}
/** The pre-image corner a question asks about ("coordinates of Q′?"). */
const asked = (p, A) => { const m = /coordinates of ([PQR])[′″]\?/.exec(p.q); return m ? at(A, m[1]) : null; };
const sides = (P) => P.map((p, i) => Math.sqrt(D2(p, P[(i + 1) % P.length])));
const ratios = (A, B) => { const a = sides(A), b = sides(B); return b.map((v, i) => v / a[i]); };

export const SOLVE = {
    /* ===== 7.21 ===== */
    "7.21.p01": (p, H) => { const r = lineOrCorner(p, H, 180); return typeof r === "string" ? r : r.arcs.length !== 2 ? "not two angles" : xAnswer(p, H, r.x); },
    "7.21.p02": (p, H) => { const r = lineOrCorner(p, H, 90); return typeof r === "string" ? r : r.arcs.length !== 2 ? "not two angles" : xAnswer(p, H, r.x); },
    "7.21.p03": (p, H) => { const r = crossing(p, H); return typeof r === "string" ? r : xAnswer(p, H, r.x); },
    "7.21.p04": (p, H) => { const r = crossing(p, H); return typeof r === "string" ? r : xAnswer(p, H, r.x); },
    "7.21.p05": (p, H) => { const r = lineOrCorner(p, H, 180); if (typeof r === "string") return r; if (r.labels.filter((l) => l[0]).length !== 2) return "not two expressions"; return xAnswer(p, H, r.x); },
    "7.21.p06": (p, H) => {
        const r = lineOrCorner(p, H, 180); if (typeof r === "string") return r; if (r.arcs.length !== 3) return "not three angles";
        const m = /angle labeled (.+?)\? /.exec(p.q), arc = m && r.arcs.find((a) => a.t === m[1]); if (!arc) return "the asked angle is not in the picture";
        const l = lab(arc.t), v = l[0] * r.x + l[1];
        if (degOf(p.a) !== v) return "answer " + p.a + " but the angle is " + v + "°";
        if (H.wrong.some((w) => !(degOf(w) > 0) || degOf(w) === v)) return "a wrong choice is the angle";
        return "";
    },
    "7.21.p07": (p, H) => {
        const T = /right angle/.test(p.q) ? 90 : 180, r = lineOrCorner(p, H, T); if (typeof r === "string") return r;
        const solveEq = (s) => { const [L, R] = s.split(" = "); if (R == null) return NaN; const f = (t) => { const e = t.replace(/−/g, "-").replace(/(\d)x/g, "$1*x"); if (!/^[-+*x\d ()]+$/.test(e)) return NaN; return new Function("x", "return " + e + ";"); }; const l = f(L), rr = f(R); if (typeof l !== "function" || typeof rr !== "function") return NaN; const a = l(1) - rr(1) - (l(0) - rr(0)); return a ? -(l(0) - rr(0)) / a : NaN; };
        if (!near(solveEq(p.a), r.x)) return "the answer's equation does not give x = " + r.x;
        const exprs = r.arcs.map((a) => a.t.replace(/°$/, ""));
        if (!exprs.every((e) => p.a.includes(e.replace(/^\d+$/, (n) => n)))) return "the answer's equation does not use the labels";
        if (H.wrong.some((w) => near(solveEq(w), r.x))) return "a wrong equation also gives x";
        return "";
    },

    /* ===== 8.25 ===== */
    "8.25.p01": (p, H) => {
        const e = parCheck(H); if (e) return e; const A = atOf(H.g, "a"), B = atOf(H.g, "b"), rel = relation(A, B);
        if (p.a.toLowerCase() !== rel) return "answer " + p.a + " but the angles are " + rel;
        if (H.wrong.some((w) => w.toLowerCase() === rel)) return "a wrong choice is the relation";
        return "";
    },
    "8.25.p02": (p, H) => {
        const e = parCheck(H); if (e) return e; const g = H.g, A = atOf(g, "a"), B = atOf(g, "b"), rel = relation(A, B);
        const v = +/measures (\d+)°/.exec(p.q)[1]; if (v !== measAt(g.par, A.q)) return "the given angle does not match the picture";
        if (rel === "none") return "not a named pair";
        const b = supp(rel) ? 180 - v : v; if (b !== measAt(g.par, B.q)) return "the angle fact disagrees with the picture";
        if (degOf(p.a) !== b) return "answer " + p.a + " but b = " + b;
        if (H.wrong.some((w) => degOf(w) === b || !(degOf(w) > 0))) return "a wrong choice is b";
        return "";
    },
    "8.25.p03": (p, H) => {
        const e = parCheck(H); if (e) return e; const g = H.g, A = atOf(g, "a"), v = +/measures (\d+)°/.exec(p.q)[1];
        if (v !== measAt(g.par, A.q)) return "the given angle does not match the picture";
        const eqs = (g.at || []).filter((s) => s.t !== "a" && measAt(g.par, s.q) === v).map((s) => "Angle " + s.t);
        if (eqs.length !== 1) return eqs.length + " other angles measure " + v + "°";
        if (p.a !== eqs[0]) return "answer " + p.a + " but it is " + eqs[0];
        if (H.wrong.some((w) => { const s = atOf(g, w.replace("Angle ", "")); return !s || measAt(g.par, s.q) === v; })) return "a wrong choice is a matching angle";
        return "";
    },
    "8.25.p04": (p, H) => {
        const e = parCheck(H); if (e) return e; const g = H.g, [A, B] = g.at; if (g.at.length !== 2) return "not two labels";
        const rel = relation(A, B); if (rel === "none" || rel === "same-side exterior angles") return "not a taught pair";
        const L = [lab(A.t), lab(B.t)]; if (L.some((l) => !l || !l[0])) return "cannot read the expressions";
        const x = supp(rel) ? solve(L, 180) : solve(L, null); if (!Number.isInteger(x) || x <= 0) return "x is not a positive whole number";
        if (!near(L[0][0] * x + L[0][1], measAt(g.par, A.q)) || !near(L[1][0] * x + L[1][1], measAt(g.par, B.q))) return "the picture is not drawn to size";
        return xAnswer(p, H, x);
    },
    "8.25.p05": (p, H) => {
        const g = H.g; if (H.type !== "graph" || !g.poly || !g.poly[0]) return "not a triangle picture";
        const T = g.poly[0];
        // Corners may sit off the integer grid so the drawn angles can match the labeled whole numbers.
        for (const [x, y] of T.pts) if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 5 || Math.abs(y) > 5) return "a corner off the grid";
        const P = at(T, "P"), Q = at(T, "Q"), R = at(T, "R");
        const ang = (o, a, b) => { const u = [a[0] - o[0], a[1] - o[1]], w = [b[0] - o[0], b[1] - o[1]]; return Math.acos((u[0] * w[0] + u[1] * w[1]) / Math.hypot(...u) / Math.hypot(...w)) * 180 / Math.PI; };
        const tp = ang(P, Q, R), tq = ang(Q, R, P), tr = ang(R, P, Q), m = /∠P = (\d+)° and ∠Q = (\d+)°/.exec(p.q); if (!m) return "cannot read the angles";
        const a = +m[1], b = +m[2]; if (Math.abs(a - tp) > 0.05 || Math.abs(b - tq) > 0.05) return "the given angles do not match the picture";
        const c = 180 - a - b; if (Math.abs(c - tr) > 0.05) return "the answer does not match the picture's angle R";
        if (degOf(p.a) !== c) return "answer " + p.a + " but ∠R = " + c;
        if (H.wrong.some((w) => degOf(w) === c || !(degOf(w) > 0))) return "a wrong choice is ∠R";
        return "";
    },
    "8.25.p06": (p, H) => {
        const e = parCheck(H); if (e) return e; const g = H.g, A = atOf(g, "a"), B = atOf(g, "b"), rel = relation(A, B);
        const v = +/angle a = (\d+)°/.exec(p.q)[1]; if (v !== measAt(g.par, A.q)) return "the given angle does not match the picture";
        const b = supp(rel) ? 180 - v : v; if (b !== measAt(g.par, B.q)) return "the angle fact disagrees with the picture";
        const read = (s) => { const m = /^(\d+)°: they are (.+)$/.exec(s); return m ? [+m[1], m[2]] : null; };
        const ra = read(p.a); if (!ra || ra[0] !== b || ra[1] !== rel) return "answer " + p.a + " but b = " + b + ", " + rel;
        if (H.wrong.some((w) => { const q = read(w); return !q || (q[0] === b && q[1] === rel); })) return "a wrong choice is right";
        return "";
    },

    /* ===== 8.22 ===== */
    "8.22.p01": (p, H) => oneMotion(p, H),
    "8.22.p02": (p, H) => {
        const ab = pairOf(H); if (typeof ab === "string") return ab; const [A, B] = ab;
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (D2(A[i], A[j]) !== D2(B[i], B[j])) return "B is not a rigid image of A";
        const d = Math.sqrt(D2(B[0], B[1])), n = (s) => { const m = /^(\d+) units?$/.exec(s); return m ? +m[1] : NaN; };
        if (n(p.a) !== d) return "answer " + p.a + " but P′Q′ = " + d;
        if (H.wrong.some((w) => !(n(w) > 0) || n(w) === d)) return "a wrong choice is the length";
        return "";
    },
    "8.22.p03": (p, H) => oneMotion(p, H),
    "8.22.p04": (p, H) => {
        const g = H.g, e = gridCheck(g); if (e) return e; const A = polyT(g, "A"), B = polyT(g, "B");
        const m = /is (.+?) to make figure B\. Which point is the image of ([PQRS])\?/.exec(p.q); if (!m) return "cannot read the question";
        const f = motion(m[1]); if (!mapsSet(f, A.pts, B.pts)) return "the named motion does not map A onto B";
        const img = f(at(A, m[2])), i = B.pts.findIndex((q) => q[0] === img[0] && q[1] === img[1]), want = "Point " + B.v[i];
        if (p.a !== want) return "answer " + p.a + " but the image is " + want;
        if (H.wrong.some((w) => w === want || !B.v.includes(w.replace("Point ", "")))) return "a wrong choice is the image";
        return "";
    },
    "8.22.p05": (p, H) => {
        const ab = pairOf(H); if (typeof ab === "string") return ab; const [A, B] = ab;
        const cong = A.every((_, i) => A.every((__, j) => D2(A[i], A[j]) === D2(B[i], B[j])));
        const C = (s) => /^Congruent: (.+) maps A onto B$/.exec(s);
        if (cong) {
            const m = C(p.a); if (!m || !maps(motion(m[1]), A, B)) return "congruent, but the answer's motion does not map A onto B";
            for (const w of H.wrong) { const k = C(w); if (k && mapsSet(motion(k[1]), A, B)) return "a wrong motion also maps"; if (!k && !/^Not congruent/.test(w)) return "a wrong choice is not a verdict"; }
        } else {
            if (p.a !== "Not congruent: the sides are different lengths") return "not congruent, but answer " + p.a;
            for (const w of H.wrong) { if (!/^Congruent/.test(w)) return "a wrong choice says not congruent"; const k = C(w); if (k && !motion(k[1])) return "cannot read " + w; }
        }
        return "";
    },

    /* ===== 8.23 ===== */
    "8.23.p01": (p, H) => { const A = H.g.poly[0], m = /^Triangle A is (.+)\. What/.exec(p.q), f = m && step(m[1]), P = asked(p, A); if (!f || !P) return "cannot read the question"; return gridCheck(H.g) || pointAnswer(p, H, f(P)); },
    "8.23.p02": (p, H) => { const A = H.g.poly[0], m = /^Triangle A is (.+)\. What/.exec(p.q), f = m && step(m[1]), P = asked(p, A); if (!f || !P) return "cannot read the question"; return gridCheck(H.g) || pointAnswer(p, H, f(P)); },
    "8.23.p03": (p, H) => oneMotion(p, H, rule),
    "8.23.p04": (p, H) => { const A = H.g.poly[0], m = /dilated by a scale factor of (\S+) with the origin/.exec(p.q), P = asked(p, A); if (!m || !P) return "cannot read the question"; const k = num(m[1]); return gridCheck(H.g) || pointAnswer(p, H, [P[0] * k, P[1] * k]); },
    "8.23.p05": (p, H) => {
        const ab = pairOf(H); if (typeof ab === "string") return ab; const [A, B] = ab;
        const m = /was asked to (.+?)\. She drew/.exec(p.q), f = m && step(m[1]); if (!f) return "cannot read what she was asked";
        if (mapsSet(f, A, B)) return "B is right after all";
        if (!maps(motion(p.a), A, B)) return "the answer is not what she did";
        for (const w of H.wrong) { if (/^Nothing is wrong/.test(w)) continue; const g = motion(w); if (!g) return "cannot read " + w; if (mapsSet(g, A, B)) return "a wrong choice also maps A onto B"; }
        return "";
    },
    "8.23.p06": (p, H) => { const A = H.g.poly[0], m = /^Triangle A is (.+)\. What/.exec(p.q), f = m && motion(m[1]); const P = m && (() => { const k = /coordinates of ([PQR])″\?/.exec(p.q); return k ? at(A, k[1]) : null; })(); if (!f || !P) return "cannot read the question"; return gridCheck(H.g) || pointAnswer(p, H, f(P)); },

    /* ===== 8.24 ===== */
    "8.24.p01": (p, H) => {
        const ab = pairOf(H); if (typeof ab === "string") return ab; const r = ratios(...ab);
        if (!r.every((v) => near(v, r[0]))) return "not similar"; if (near(r[0], 1)) return "congruent, not a dilation";
        if (!near(num(p.a), r[0])) return "answer " + p.a + " but the scale factor is " + r[0];
        if (H.wrong.some((w) => !(num(w) > 0) || near(num(w), r[0]))) return "a wrong choice is the scale factor";
        return "";
    },
    "8.24.p02": (p, H) => oneMotion(p, H),
    "8.24.p03": (p, H) => {
        const ab = pairOf(H); if (typeof ab === "string") return ab; const r = ratios(...ab), sim = r.every((v) => near(v, r[0]));
        const want = sim ? (near(r[0], 1) ? "Congruent and similar" : "Similar, not congruent") : "Neither similar nor congruent";
        if (p.a !== want) return "answer " + p.a + " but they are " + want;
        if (H.wrong.includes(want)) return "dup";
        return "";
    },
    "8.24.p04": (p, H) => {
        const g = H.g, e = gridCheck(g); if (e) return e; const A = polyT(g, "A").pts, B = polyT(g, "B").pts;
        const wh = (P) => [Math.max(...P.map((q) => q[0])) - Math.min(...P.map((q) => q[0])), Math.max(...P.map((q) => q[1])) - Math.min(...P.map((q) => q[1]))];
        const [w, h] = wh(A), [W, Hh] = wh(B); if (w === h) return "A is a square";
        const sim = near(W / w, Hh / h) || near(W / h, Hh / w), k = near(W / w, Hh / h) ? W / w : W / h;
        const claimSim = /says B is similar/.test(p.q) ? true : /says B is not similar/.test(p.q) ? false : null; if (claimSim == null) return "cannot read Kai's claim";
        const verdict = claimSim === sim ? "right" : "wrong";
        const TRUE = (s) => s === "the sides were not multiplied by one number" ? !sim : /^every side was multiplied by (\d+)$/.test(s) ? sim && near(+/(\d+)$/.exec(s)[1], k) : false;
        const read = (s) => { const m = /^Kai is (right|wrong): (.+)$/.exec(s); return m ? [m[1], m[2]] : null; };
        const a = read(p.a); if (!a || a[0] !== verdict || !TRUE(a[1])) return "answer " + p.a + " but Kai is " + verdict + " (similar: " + sim + ")";
        if (H.wrong.some((x) => { const q = read(x); return !q || (q[0] === verdict && TRUE(q[1])); })) return "a wrong choice is right";
        return "";
    },
};
