// Phase 7B: answers for js/freshPics8d.js worked out again from the picture spec alone (never the template's own numbers).
// SOLVE[id](p, H) returns "" when right, or what is wrong. H: see tools/fresh/pics.test.mjs.
// Scatter plots are read in grid squares (y ÷ ys): least-squares line, correlation r, a curve fit, each point's distance
// from the line through all the others. Two-way tables are read cell by cell, totals checked.

const txt = (p, H) => H.FIG.stripFigures(p.q).replace(/\s+/g, " ").trim();
const num = (s, H) => H.numOf(String(s).replace(/%$/, ""));
const nm = (label) => { const t = label.replace(/ \(.*\)$/, ""); return /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t; };   // "Hours of TV" -> "hours of TV"
const pt = (s, H) => H.ptOf(s);

/* ---------- scatter reading ---------- */
function fit(P) {
    const n = P.length, mx = P.reduce((s, p) => s + p[0], 0) / n, my = P.reduce((s, p) => s + p[1], 0) / n;
    let sxy = 0, sxx = 0, syy = 0; for (const [x, y] of P) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
    const m = sxy / sxx, b = my - m * mx, sse = P.reduce((s, [x, y]) => s + (y - b - m * x) ** 2, 0);
    return { m, b, r: syy ? sxy / Math.sqrt(sxx * syy) : 0, sse };
}
function quadSSE(P) {   // least squares y = a + bx + cx² (normal equations, Cramer's rule)
    const S = (k) => P.reduce((s, [x]) => s + x ** k, 0), T = (k) => P.reduce((s, [x, y]) => s + y * x ** k, 0);
    const A = [[S(0), S(1), S(2)], [S(1), S(2), S(3)], [S(2), S(3), S(4)]], v = [T(0), T(1), T(2)];
    const det = (M) => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
    const D = det(A), co = [0, 1, 2].map((j) => det(A.map((row, i) => row.map((x, k) => (k === j ? v[i] : x)))) / D);
    return P.reduce((s, [x, y]) => s + (y - co[0] - co[1] * x - co[2] * x * x) ** 2, 0);
}
/** "linear", "curve" or "" (not clear either way). */
function shape(P) {
    const f = fit(P), q = quadSSE(P), per = f.sse / P.length;
    if (q < 0.3 * f.sse && per > 0.4) return "curve";
    if (runOf(P) <= 3 && Math.max(...P.map(([x, y]) => Math.abs(y - f.b - f.m * x))) <= 1.25 && (q >= 0.7 * f.sse || per <= 0.3) && Math.abs(f.r) >= 0.85) return "linear";   // even scatter around the line: no bend, no steps
    return "";
}
/** Longest run of points, left to right, on one side of the best line (a long run is a bend or a step). */
function runOf(P) { const f = fit(P), Q = P.slice().sort((a, b) => a[0] - b[0]); let best = 0, cur = 0, last = 0; for (const [x, y] of Q) { const g = Math.sign(Math.round((y - f.b - f.m * x) * 1e9)); cur = g && g === last ? cur + 1 : g ? 1 : 0; last = g; best = Math.max(best, cur); } return best; }
/** "" when the points sit evenly around a line (≤60% on one side, mean distance ≤ 0.5 squares), else why not. at: data units. */
function balance(P, ys, at) { const res = P.map(([x, y]) => y - at(x) / ys), up = res.filter((v) => v > 1e-9).length, dn = res.filter((v) => v < -1e-9).length; if (Math.max(up, dn) > 0.6 * (up + dn)) return up + " above, " + dn + " below the line: not a good fit"; if (Math.abs(res.reduce((a, v) => a + v, 0) / P.length) > 0.5) return "the points sit off to one side of the line"; return ""; }
const looFar = (P) => P.map((p, i) => { const s = fit(P.filter((_, j) => j !== i)); return Math.abs(p[1] - (s.b + s.m * p[0])); });
/** The scatter's points in grid squares, or a reason it is not readable. */
function sq(H) {
    const g = H.g; if (H.type !== "scatter") return { why: "not a scatter plot" };
    const ys = g.ys, P = g.pts.map(([x, y]) => [x, y / ys]);
    if (P.length < 8 || P.length > 14) return { why: P.length + " points" };
    if (P.some(([x, y]) => !Number.isInteger(x) || !Number.isInteger(y) || x < g.x[0] || x > g.x[1] || y < 0 || y > (g.y[1] - g.y[0]) / ys)) return { why: "a point is not on a grid crossing inside the plot" };
    if (new Set(P.map(String)).size !== P.length) return { why: "two points on top of each other" };
    return { P, ys };
}
/** The drawn line in data units, and whether both its spec points are grid crossings (so it can be read). */
function drawn(H) {
    const L = H.g.line; if (!L) return null;
    const [[x1, y1], [x2, y2]] = L, m = (y2 - y1) / (x2 - x1), b = y1 - m * x1;
    const grid = L.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y / H.g.ys) && y >= H.g.y[0] && y <= H.g.y[1]);
    return { m, b, at: (x) => b + m * x, grid };
}
const ptIn = (s, H, P, ys) => { const q = pt(s, H); return q && P.find(([x, y]) => x === q[0] && Math.abs(y * ys - q[1]) < 1e-9); };
const same = (a, b) => Math.abs(a - b) < 1e-9;

/* ---------- two-way table reading ---------- */
function tw(H) {
    const g = H.g; if (H.type !== "table") return { why: "not a table" };
    const c = g.cols, R = g.rows; if (c.length !== 4 || R.length !== 3 || c[3] !== "Total" || R[2][0] !== "Total") return { why: "not a 2×2 two-way table with totals" };
    const cell = (i, j) => R[i][j + 1];
    return { rows: [R[0][0], R[1][0]], cols: [c[1], c[2]], cell, rowT: (i) => R[i][3], colT: (j) => R[2][j + 1], n: R[2][3], R };
}
function totalsOK(T) {   // every total adds up (a "?" cell is skipped)
    for (let i = 0; i < 2; i++) { const a = T.cell(i, 0), b = T.cell(i, 1); if (a !== "?" && b !== "?" && a + b !== T.rowT(i)) return false; }
    for (let j = 0; j < 2; j++) { const a = T.cell(0, j), b = T.cell(1, j); if (a !== "?" && b !== "?" && a + b !== T.colT(j)) return false; }
    return T.rowT(0) + T.rowT(1) === T.n && T.colT(0) + T.colT(1) === T.n;
}
const pctStr = (v) => (Number.isInteger(v) ? String(v) : "x") + "%";

/* ---------- each template ---------- */
const kindOf = (P) => { const f = fit(P); if (shape(P) === "linear") return f.r > 0 ? "pos" : "neg"; if (Math.abs(f.r) <= 0.25 && quadSSE(P) >= 0.5 * f.sse) return "none"; return ""; };
const WORDS = { pos: "Positive association", neg: "Negative association", none: "No association" };

import { whenMore, tends } from "../../js/freshPics8d.js";   // the sentence shape only (verb agreement), not the answer
export const SOLVE = {
    "8.18.p01": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const k = kindOf(S.P); if (!k) return "the pattern is not clear (r " + fit(S.P).r.toFixed(2) + ")";
        if (p.a !== WORDS[k]) return "answer " + p.a + " but the plot shows " + WORDS[k];
        if (H.wrong.includes(WORDS[k])) return "dup";
        return "";
    },
    "8.18.p02": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const sh = shape(S.P); if (!sh) return "neither clearly linear nor clearly curved";
        const want = sh === "curve" ? "Non-linear association" : fit(S.P).r > 0 ? "Positive linear association" : "Negative linear association";
        if (p.a !== want) return "answer " + p.a + " but the plot is " + want;
        if (H.wrong.includes(want)) return "dup";
        return "";
    },
    "8.18.p03": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const far = looFar(S.P), i = far.indexOf(Math.max(...far)), next = Math.max(...far.filter((_, j) => j !== i));
        if (far[i] < 3.5 || next > 2) return "no single clear outlier";
        const a = ptIn(p.a, H, S.P, S.ys); if (a !== S.P[i]) return "answer " + p.a + " is not the outlier";
        if (H.wrong.some((w) => { const q = ptIn(w, H, S.P, S.ys); return !q || q === S.P[i]; })) return "a wrong choice is not a plotted point, or is the outlier";
        return "";
    },
    "8.18.p04": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const far = looFar(S.P), top = Math.max(...far), i = far.indexOf(top), next = Math.max(...far.filter((_, j) => j !== i));
        const out = top >= 3.5 && next <= 2; if (!out && top > 2) return "an unclear outlier";
        const rest = out ? S.P.filter((_, j) => j !== i) : S.P, f = fit(rest); if (Math.abs(f.r) < 0.85) return "the trend is not clear";
        const want = (f.r > 0 ? "Positive" : "Negative") + " association, " + (out ? "with an outlier" : "no outliers");
        if (p.a !== want) return "answer " + p.a + " but the plot is " + want;
        if (H.wrong.includes(want)) return "dup";
        return "";
    },
    "8.18.p05": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const f = fit(S.P); if (shape(S.P) !== "linear") return "not a clear linear trend";
        const X = nm(H.g.xl), Y = nm(H.g.yl), want = whenMore(X) + ", " + tends(Y) + " to be " + (f.r > 0 ? "higher" : "lower") + ".";
        if (p.a !== want) return "answer " + p.a + " but the data says " + want;
        if (H.wrong.some((w) => w === want || !(/ causes /.test(w) || /^Every time /.test(w) || w === whenMore(X) + ", " + tends(Y) + " to be " + (f.r > 0 ? "lower" : "higher") + "."))) return "a wrong choice is not one of the known wrong conclusions";
        return "";
    },
    "8.18.p06": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const xs = [...new Set(S.P.map((q) => q[0]))].sort((a, b) => a - b), gaps = xs.slice(1).map((x, i) => [xs[i], x, x - xs[i]]).sort((a, b) => b[2] - a[2]);
        if (gaps[0][2] < 3 || gaps[1][2] > 1) return "not two clear clusters";
        const read = (s) => { const m = /^Between x = (\d+) and x = (\d+)$/.exec(s); return m ? [+m[1], +m[2]] : null; };
        const empty = (u, v) => !S.P.some(([x]) => x > u && x < v);
        const a = read(p.a); if (!a || a[0] !== gaps[0][0] || a[1] !== gaps[0][1] || !empty(...a)) return "answer " + p.a + " is not the gap";
        if (H.wrong.some((w) => { const q = read(w); return !q || empty(...q); })) return "a wrong choice is also an empty gap";
        return "";
    },
    "8.19.p01": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const e = p.ch.map((c) => H.eqOf(c)); if (e.some((x) => !x)) return "cannot read an equation";
        const sse = e.map(([m, b]) => S.P.reduce((s, [x, y]) => s + (y - (b + m * x) / S.ys) ** 2, 0)), ai = p.ch.indexOf(p.a), best = sse[ai];
        if (sse.some((v, i) => i !== ai && v < 2 * best + 3)) return "the answer is not clearly the best fit (" + sse.map((v) => v.toFixed(1)).join(", ") + ")";
        const bal = balance(S.P, S.ys, (x) => e[ai][1] + e[ai][0] * x); if (bal) return "best choice, but " + bal;
        return "";
    },
    "8.19.p02": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const L = drawn(H), f = fit(S.P); if (!L) return "no line"; if (Math.abs(f.r) < 0.85) return "the data trend is not clear";
        const res = S.P.map(([x, y]) => y - L.at(x) / S.ys), up = res.filter((v) => v > 1e-9).length, dn = res.filter((v) => v < -1e-9).length, n = S.P.length;
        let k = "";
        if (Math.sign(L.m) !== Math.sign(f.r)) k = "flip";
        else if (up >= 0.8 * n) k = "low"; else if (dn >= 0.8 * n) k = "high";
        else if (Math.min(up, dn) >= 3 && res.every((v) => Math.abs(v) <= 2) && !balance(S.P, S.ys, L.at)) k = "good";
        if (!k) return "the line is neither clearly good nor clearly off";
        const want = { good: /^Good fit/, high: /below the line$/, low: /above the line$/, flip: /wrong way$/ }[k];
        if (!want.test(p.a)) return "answer " + p.a + " but the line is " + k;
        if (H.wrong.some((w) => want.test(w))) return "a wrong choice says the same";
        return "";
    },
    "8.19.p03": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const L = drawn(H); if (!L || !L.grid) return "the line is not on grid crossings";
        const res = S.P.map(([x, y]) => y - L.at(x) / S.ys); if (res.some((v) => Math.abs(v) < 0.5)) return "a point is on or touching the line";
        const up = res.filter((v) => v > 0).length, bal = balance(S.P, S.ys, L.at); if (bal) return bal;
        if (+p.a !== up) return "answer " + p.a + " but " + up + " points are above";
        if (H.wrong.some((w) => +w === up || !(+w >= 0))) return "a wrong choice is the count";
        return "";
    },
    "8.19.p04": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const L = drawn(H); if (!L) return "no line";
        const res = S.P.map(([x, y]) => y - L.at(x) / S.ys), on = res.filter((v) => Math.abs(v) < 1e-9).length; if (on !== 2) return "the line goes through " + on + " points, not 2";
        const up = res.filter((v) => v > 1e-9).length, dn = res.filter((v) => v < -1e-9).length, n = S.P.length - 2;
        const side = up >= 0.8 * n ? "above" : dn >= 0.8 * n ? "below" : ""; if (!side) return "the points are not mostly on one side";
        if (fit(S.P).r * L.m <= 0) return "the line does not even follow the trend";
        const want = "Disagree: almost all the points are " + side + " it";
        if (p.a !== want) return "answer " + p.a + " but the points are " + side;
        if (H.wrong.some((w) => w === want || !/^(Agree: |Disagree: it must go through every point|Disagree: almost all the points are (above|below) it)/.test(w))) return "a wrong choice is not a known mistake";
        return "";
    },
    "8.19.p05": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const L = drawn(H); if (!L || !L.grid) return "the line is not on grid crossings";
        const d = S.P.map(([x, y]) => Math.abs(y - L.at(x) / S.ys)), i = d.indexOf(Math.max(...d)), next = Math.max(...d.filter((_, j) => j !== i));
        if (d[i] - next < 1.5) return "no clearly farthest point";
        const bal = balance(S.P.filter((_, j) => j !== i), S.ys, L.at); if (bal) return "apart from the far point, " + bal;
        const a = ptIn(p.a, H, S.P, S.ys); if (a !== S.P[i]) return "answer " + p.a + " is not the farthest point";
        if (H.wrong.some((w) => { const q = ptIn(w, H, S.P, S.ys); return !q || q === S.P[i]; })) return "a wrong choice is not a plotted point, or is the farthest";
        return "";
    },
    "8.19.p06": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const base = fit(S.P).m, shift = S.P.map((_, j) => Math.abs(fit(S.P.filter((__, k) => k !== j)).m - base));
        const i = shift.indexOf(Math.max(...shift)), next = Math.max(...shift.filter((_, j) => j !== i));
        if (shift[i] < 2.5 * next) return "no point clearly moves the line most";
        const a = ptIn(p.a, H, S.P, S.ys); if (a !== S.P[i]) return "answer " + p.a + " is not the point that moves the line most";
        if (H.wrong.some((w) => { const q = ptIn(w, H, S.P, S.ys); return !q || q === S.P[i]; })) return "a wrong choice is not a plotted point, or is the answer";
        return "";
    },
    "8.20.p01": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const L = drawn(H); if (!L || !L.grid) return "the line is not on grid crossings";
        { const bal = balance(S.P, S.ys, L.at); if (bal) return "trend line: " + bal; }
        const m = /is (\d+)\.$/.exec(txt(p, H)); if (!m) return "cannot read x";
        const v = L.at(+m[1]); if (!Number.isInteger(Math.round(v * 1e9) / 1e9)) return "the prediction is not a whole number";
        if (!same(num(p.a, H), v)) return "answer " + p.a + " but the line gives " + v;
        if (H.wrong.some((w) => same(num(w, H), v) || Number.isNaN(num(w, H)))) return "a wrong choice is the prediction";
        return "";
    },
    "8.20.p02": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const L = drawn(H); if (!L || !L.grid) return "the line is not on grid crossings";
        { const bal = balance(S.P, S.ys, L.at); if (bal) return "trend line: " + bal; }
        const right = (c) => { const m = /^Goes (up|down) about (\S+) .+ for each \S+$/.exec(c); return !!m && same(num(m[2], H), Math.abs(L.m)) && (m[1] === "up") === (L.m > 0); };
        if (!right(p.a)) return "answer " + p.a + " but the slope is " + L.m;
        if (H.wrong.some(right)) return "a wrong choice is the slope";
        return "";
    },
    "8.20.p03": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const L = drawn(H); if (!L || !L.grid) return "the line is not on grid crossings";
        { const bal = balance(S.P, S.ys, L.at); if (bal) return "trend line: " + bal; }
        const X = nm(H.g.xl), Y = nm(H.g.yl);
        const right = (c) => { const m = /^When (.+) is 0, (.+) is about (\S+)$/.exec(c); return !!m && m[1] === X && m[2] === Y && same(num(m[3], H), L.b); };
        if (!right(p.a)) return "answer " + p.a + " but the y-intercept is " + L.b;
        if (H.wrong.some(right)) return "a wrong choice is the y-intercept";
        return "";
    },
    "8.20.p04": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const L = drawn(H); if (!L || !L.grid) return "the line is not on grid crossings";
        { const bal = balance(S.P, S.ys, L.at); if (bal) return "trend line: " + bal; }
        const right = (c) => { const e = H.eqOf(c); return !!e && same(e[0], L.m) && same(e[1], L.b); };
        if (!right(p.a)) return "answer " + p.a + " is not the drawn line";
        if (H.wrong.some(right)) return "a wrong choice is the drawn line";
        return "";
    },
    "8.20.p05": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const lo = Math.min(...S.P.map((q) => q[0])), hi = Math.max(...S.P.map((q) => q[0])), x = (c) => +(/is (\d+)$/.exec(c) || [])[1];
        const outside = (c) => x(c) < lo || x(c) > hi;
        if (!outside(p.a) || x(p.a) < 2 * hi) return "answer " + p.a + " is not far outside the data";
        if (H.wrong.some((w) => !(x(w) > lo && x(w) < hi))) return "a wrong choice is not inside the data";
        return "";
    },
    "8.20.p06": (p, H) => {
        const S = sq(H); if (S.why) return S.why;
        const L = drawn(H); if (!L || !L.grid) return "the line is not on grid crossings";
        { const bal = balance(S.P, S.ys, L.at); if (bal) return "trend line: " + bal; }
        const k = +(/at x = (\d+)\./.exec(txt(p, H)) || [])[1], dots = S.P.filter(([x]) => x === k); if (dots.length !== 1) return "not one point at x = " + k;
        const d = dots[0][1] * S.ys - L.at(k);
        const right = (c) => { const m = /^(\S+) .+ (above|below) the prediction$/.exec(c); return !!m && same(num(m[1], H), Math.abs(d)) && (m[2] === "above") === (d > 0); };
        if (Math.abs(d) < 1e-9) return "the point is on the line";
        if (!right(p.a)) return "answer " + p.a + " but the point is " + d + " from the line";
        if (H.wrong.some(right)) return "a wrong choice is right";
        return "";
    },
    "8.21.p01": (p, H) => {
        const T = tw(H); if (T.why) return T.why; if (!totalsOK(T)) return "totals do not add up";
        const m = /students in (.+?) chose (.+?)\?/.exec(txt(p, H)); if (!m) return "cannot read the question";
        const i = T.rows.indexOf(m[1]), j = T.cols.indexOf(m[2]); if (i < 0 || j < 0) return "labels not in the table";
        const v = T.cell(i, j); if (+p.a !== v) return "answer " + p.a + " but the cell is " + v;
        if (H.wrong.some((w) => +w === v)) return "a wrong choice is the cell";
        return "";
    },
    "8.21.p02": (p, H) => {
        const T = tw(H); if (T.why) return T.why; if (!totalsOK(T)) return "totals do not add up";
        const m = /percent of the students in (.+?) chose (.+?)\?/.exec(txt(p, H)); if (!m) return "cannot read the question";
        const i = T.rows.indexOf(m[1]), j = T.cols.indexOf(m[2]); if (i < 0 || j < 0) return "labels not in the table";
        const v = (100 * T.cell(i, j)) / T.rowT(i); if (!Number.isInteger(v)) return "not a whole-number percent";
        if (p.a !== pctStr(v)) return "answer " + p.a + " but the row percent is " + v;
        if (H.wrong.some((w) => same(num(w, H), v) || num(w, H) > 100 || num(w, H) < 0)) return "a wrong choice is the percent, or impossible";
        return "";
    },
    "8.21.p03": (p, H) => {
        const T = tw(H); if (T.why) return T.why; if (!totalsOK(T)) return "totals do not add up";
        const m = /chose (.+?), what percent are in (.+?)\?/.exec(txt(p, H)); if (!m) return "cannot read the question";
        const i = T.rows.indexOf(m[2]), j = T.cols.indexOf(m[1]); if (i < 0 || j < 0) return "labels not in the table";
        const v = (100 * T.cell(i, j)) / T.colT(j); if (!Number.isInteger(v)) return "not a whole-number percent";
        if (p.a !== pctStr(v)) return "answer " + p.a + " but the column percent is " + v;
        if (H.wrong.some((w) => same(num(w, H), v) || num(w, H) > 100 || num(w, H) < 0)) return "a wrong choice is the percent, or impossible";
        return "";
    },
    "8.21.p04": (p, H) => {
        const T = tw(H); if (T.why) return T.why; if (!totalsOK(T)) return "totals do not add up";
        const m = /choosing (.+?)\?/.exec(txt(p, H)); if (!m) return "cannot read the question"; const j = T.cols.indexOf(m[1]); if (j < 0) return "label not in the table";
        const p1 = (100 * T.cell(0, j)) / T.rowT(0), p2 = (100 * T.cell(1, j)) / T.rowT(1), d = Math.abs(p1 - p2);
        const yes = d >= 20 ? true : d <= 5 ? false : null;   // the rule: 5 points apart or less is close; 20 or more is an association if (yes === null) return "the percents are neither close nor far apart";
        const right = (c) => {
            let k = /^Association: (\d+)% of (.+) vs (\d+)% of (.+)$/.exec(c);
            if (k) return yes && k[2] === T.rows[0] && k[4] === T.rows[1] && +k[1] === p1 && +k[3] === p2;
            k = /^No association: (\d+)% and (\d+)% are close$/.exec(c);
            if (k) return !yes && +k[1] === p1 && +k[2] === p2;
            return false;   // a verdict without the row percents behind it
        };
        if (!right(p.a)) return "answer " + p.a + " but the row percents are " + p1 + "% and " + p2 + "%";
        if (H.wrong.some(right)) return "a wrong choice is right";
        if (H.wrong.filter((w) => /^No\b/.test(w)).length + (/^No\b/.test(p.a) ? 1 : 0) > 1) return "two choices start with No";
        return "";
    },
    "8.21.p05": (p, H) => {
        const T = tw(H); if (T.why) return T.why; if (!totalsOK(T)) return "totals do not add up";
        let at = null; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (T.cell(i, j) === "?") at = [i, j]; if (!at) return "no ? cell";
        const [i, j] = at, v = T.rowT(i) - T.cell(i, 1 - j); if (v !== T.colT(j) - T.cell(1 - i, j) || v < 0) return "row and column disagree";
        if (+p.a !== v) return "answer " + p.a + " but the cell is " + v;
        if (H.wrong.some((w) => +w === v)) return "a wrong choice is the cell";
        return "";
    },
    "8.21.p06": (p, H) => {
        const T = tw(H); if (T.why) return T.why; if (!totalsOK(T)) return "totals do not add up";
        const m = /Zoe says (\d+)% of the students who chose (.+?) are in (.+?)\. /.exec(txt(p, H)); if (!m) return "cannot read the question";
        const i = T.rows.indexOf(m[3]), j = T.cols.indexOf(m[2]); if (i < 0 || j < 0) return "labels not in the table";
        const rt = (100 * T.cell(i, j)) / T.colT(j), zr = (100 * T.cell(i, j)) / T.rowT(i);
        if (+m[1] === rt) return "Zoe is actually right"; if (+m[1] !== zr) return "Zoe's number is not the row percent";
        const right = (c) => { const k = /^She used the (.+) total\. It should be (\d+)%\.$/.exec(c); return !!k && k[1] === T.rows[i] && +k[2] === rt; };
        if (!right(p.a)) return "answer " + p.a + " but it should be " + rt + "% (she used the " + T.rows[i] + " total)";
        if (H.wrong.some(right)) return "a wrong choice is right";
        return "";
    },
};
