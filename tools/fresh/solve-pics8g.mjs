// Phase 7B: answers for js/freshPics8g.js worked out again from the picture spec alone (never the template's own numbers).
// SOLVE[id](p, H) returns "" when right, or what is wrong. H: see tools/fresh/pics.test.mjs.
const near = (a, b) => Math.abs(a - b) < 1e-9;
/** "−{3/2}", "§1.50", "4", "−3" -> number (NaN if not a number). */
const val = (t) => {
    t = String(t).trim().replace(/−/g, "-").replace(/§/g, "");
    let m = /^(-?)\{(\d+)\/(\d+)\}$/.exec(t); if (m) return (m[1] ? -1 : 1) * m[2] / m[3];
    m = /^(-?)(\d+)\{(\d+)\/(\d+)\}$/.exec(t); if (m) return (m[1] ? -1 : 1) * (+m[2] + m[3] / m[4]);
    return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
};
const NUM = "(−?§?[\\d.]+|−?\\{\\d+\\/\\d+\\}|−?\\d+\\{\\d+\\/\\d+\\})";
const grab = (re, s) => { const m = re.exec(s); return m ? m.slice(1) : null; };
const mb = ([[x1, y1], [x2, y2]]) => { const m = (y2 - y1) / (x2 - x1); return [m, y1 - m * x1]; };
const yAt = (L, x) => { const [m, b] = mb(L); return m * x + b; };
/** y = mx + b text -> [m, b]; "y = 3" -> [0, 3]. */
function eqMB(t) {
    const s = t.trim().replace(/−/g, "-"), m = /^y = (.*?)x(?: ([+-]) (.+))?$/.exec(s);
    if (!m) { const v = val(s.replace(/^y = /, "")); return Number.isNaN(v) ? null : [0, v]; }
    const c = m[1] === "" ? 1 : m[1] === "-" ? -1 : val(m[1]), b = m[2] ? (m[2] === "-" ? -1 : 1) * val(m[3]) : 0;
    return [c, b];
}
const same = (a, b) => a && b && near(a[0], b[0]) && near(a[1], b[1]);
const lineOf = (g) => (g.line || g.seg || [])[0];
const throughOrigin = (L) => near(mb(L)[1], 0);
/** Every listed point lies on the segment's line. */
const ptsOn = (g, L) => (g.pts || []).every(([x, y]) => near(yAt(L, x), y));
/** For story graphs: the slope of the first segment, checked to be drawn from x = 0. */
function story(g) { const L = g.seg[0]; return { L, m: mb(L)[0], b: mb(L)[1], start: L[0] }; }
const ptOf = (t) => { const m = /\(([^,]+), ([^)]+)\)/.exec(t); return m ? [val(m[1]), val(m[2])] : null; };
const meet = (A, B) => { const [m1, b1] = mb(A), [m2, b2] = mb(B); if (near(m1, m2)) return null; const x = (b2 - b1) / (m1 - m2); return [x, m1 * x + b1]; };
/** A rule check: answer must pass, every wrong must fail. */
const only = (p, ok, why = "") => (!ok(p.a) ? "answer " + p.a + " is not right " + why : p.ch.filter((c) => c !== p.a).find(ok) ? "a wrong choice is also right: " + p.ch.filter((c) => c !== p.a).find(ok) : "");
const fnPairs = (pairs) => { const m = new Map(); for (const [x, y] of pairs) { const k = String(x); if (m.has(k) && m.get(k) !== String(y)) return false; m.set(k, String(y)); } return true; };
const kindOf = ([a, b]) => (b[1] > a[1] ? "inc" : b[1] < a[1] ? "dec" : "flat");
const spanOf = (t) => { const m = /^x = (\d+) to x = (\d+)$/.exec(t); return m ? [+m[1], +m[2]] : null; };
const inGrid = (g) => { const all = [...(g.pts || []), ...(g.seg || []).flat(), ...(g.curve || [])]; return all.every(([x, y]) => x >= g.x[0] && x <= g.x[1] && y >= g.y[0] && y <= g.y[1]); };
const slopeQ = (g) => { const L = lineOf(g); if (!throughOrigin(L) || !ptsOn(g, L)) return null; return mb(L)[0]; };

export const SOLVE = {
    /* ---- 8.8 ---- */
    "8.8.p01": (p, H) => { const k = slopeQ(H.g); if (k == null) return "not a proportional line"; return only(p, (c) => near(val(c), k)); },
    "8.8.p02": (p, H) => { const k = slopeQ(H.g); if (k == null) return "not a proportional line"; return only(p, (c) => same(eqMB(c), [k, 0])); },
    "8.8.p03": (p, H) => {
        const kA = slopeQ(H.g); if (kA == null) return "not a proportional line";
        const [a] = grab(/shows (\w+)'s pay/, p.q) || [], [b, kb] = grab(/\. (\w+) earns (§[\d.]+) per hour/, p.q) || []; if (!a || !b) return "cannot read the names";
        const kB = val(kb), win = kA > kB ? a : b, d = Math.abs(kA - kB); if (near(kA, kB)) return "a tie";
        return only(p, (c) => { const m = /^(\w+), by (§[\d.]+) per hour$/.exec(c); return m && m[1] === win && near(val(m[2]), d); });
    },
    "8.8.p04": (p, H) => {
        const k = slopeQ(H.g); if (k == null) return "not a proportional line";
        const P = ptOf((/the point (\(.+?\)) mean/.exec(p.q) || [])[1] || ""); if (!P || P[0] !== 1 || !near(P[1], k) || !(H.g.pts || []).some(([x, y]) => x === 1 && near(y, k))) return "the point asked about is not (1, r) on the graph";
        return only(p, (c) => { const m = /^(\d+) (?:pound|foot|gallon|pounds|feet|gallons) costs? (§[\d.]+)$/.exec(c); return m && near(val(m[2]) / +m[1], k); });
    },
    "8.8.p05": (p, H) => {
        const g = H.g; let ok;
        if (g.seg) { const L = g.seg[0]; if (L[0][0] !== 0 || near(L[0][1], 0)) return "a straight line through (0, 0) was meant to be not proportional"; ok = "It is not proportional: it does not pass through (0, 0)."; }
        else { const C = g.curve; if (C[0][0] !== 0 || C[0][1] !== 0) return "curve does not start at (0, 0)"; const r = C.slice(1).map(([x, y]) => y / x); if (r.every((v) => near(v, r[0]))) return "the curve is a straight line"; ok = "It is not proportional: it is not a straight line."; }
        if (p.a !== ok) return "answer " + p.a;
        return p.ch.filter((c) => c !== p.a).every((c) => /^It is proportional:/.test(c)) ? "" : "a wrong choice says not proportional";
    },
    "8.8.p06": (p, H) => { const k = slopeQ(H.g); if (k == null) return "not a proportional line"; const [n] = grab(/when x = (\d+)\?/, p.q) || []; return only(p, (c) => near(val(c), k * +n)); },

    /* ---- 8.9 ---- */
    "8.9.p01": (p, H) => { const L = H.g.line[0]; if (!ptsOn(H.g, L) || H.g.pts.length !== 2) return "marked points not on the line"; return only(p, (c) => near(val(c), mb(L)[0])); },
    "8.9.p02": (p, H) => { const [, b] = mb(H.g.line[0]); if (!Number.isInteger(Math.round(b * 1e9) / 1e9) || Math.abs(b) > 5) return "y-intercept not readable"; return only(p, (c) => near(val(c), b)); },
    "8.9.p03": (p, H) => only(p, (c) => same(eqMB(c), mb(H.g.line[0]))),
    "8.9.p04": (p, H) => {
        const L = H.g.line[0], m = mb(L)[0], S = H.g.seg; if (S.length !== 4) return "not two triangles";
        const tris = [[S[0], S[1]], [S[2], S[3]]].map(([h, v]) => { if (h[0][1] !== h[1][1] || v[0][0] !== v[1][0] || h[1][0] !== v[0][0] || h[1][1] !== v[0][1]) return null; const A = h[0], B = v[1]; if (!near(yAt(L, A[0]), A[1]) || !near(yAt(L, B[0]), B[1])) return null; return (B[1] - A[1]) / (B[0] - A[0]); });
        if (tris.some((t) => t == null)) return "a triangle is not a slope triangle on the line";
        if (!tris.every((t) => near(t, m))) return "triangles disagree";
        const size = (k) => Math.abs(S[k][1][0] - S[k][0][0]); if (size(0) === size(2)) return "triangles are the same size";
        return only(p, (c) => { const x = /^Both give a slope of (.+)$/.exec(c); return x && near(val(x[1]), m); });
    },
    "8.9.p05": (p, H) => {
        const [L1, L2] = H.g.line; if (!near(mb(L1)[0], mb(L2)[0])) return "the lines are not parallel";
        const [given] = grab(/One is (y = .+?)\. What/, p.q) || []; const e = given && eqMB(given); if (!e) return "cannot read the given line";
        const other = same(e, mb(L1)) ? L2 : same(e, mb(L2)) ? L1 : null; if (!other) return "the given equation is not a drawn line";
        return only(p, (c) => same(eqMB(c), mb(other)));
    },
    "8.9.p06": (p, H) => {
        const L = H.g.line[0], m = mb(L)[0], [A, B] = H.g.pts; if (!ptsOn(H.g, L)) return "marked points off the line";
        const [said] = grab(/points as (.+?)\. What/, p.q) || []; if (!near(val(said), (B[0] - A[0]) / (B[1] - A[1]))) return "Max's number is not run over rise";
        if (near(val(said), m)) return "Max is actually right";
        const num = (c) => val((/The slope is (.+)\.$/.exec(c) || [])[1]);
        if (!/^He divided run by rise\./.test(p.a) || !near(num(p.a), m)) return "answer " + p.a;
        return p.ch.filter((c) => c !== p.a).some((c) => near(num(c), m)) ? "a wrong choice has the right slope" : "";
    },

    /* ---- 8.10 ---- */
    "8.10.p01": (p, H) => {
        const { L, b, m } = story(H.g); if (L[0][0] !== 0) return "line does not start on the y-axis";
        const prop = near(b, 0), want = prop ? "It is proportional: it is a line through (0, 0)." : "It is not proportional: it starts at §" + b + ".";
        if (p.a !== want) return "answer " + p.a + " but b = " + b;
        return p.ch.filter((c) => c !== p.a).every((c) => prop ? /^It is not proportional/.test(c) : /^It is proportional/.test(c)) ? "" : "a wrong choice has the right verdict";
    },
    "8.10.p02": (p, H) => {
        const { L } = story(H.g), [k, n] = grab(/charges (§[\d.]+) per visit, no fee\. Which costs less for (\d+) visits/, p.q) || []; if (!k) return "cannot read Gym B";
        const A = yAt(L, +n), B = val(k) * +n; if (near(A, B)) return "a tie"; if (+n > L[1][0]) return "x off the drawn line";
        const win = A < B ? "Gym A" : "Gym B", d = Math.abs(A - B);
        return only(p, (c) => { const m = /^(Gym [AB]), by (§[\d.]+)$/.exec(c); return m && m[1] === win && near(val(m[2]), d); });
    },
    "8.10.p03": (p, H) => { const { b } = story(H.g); return only(p, (c) => { const m = /^It costs (§[\d.]+) to start \(0 months\)\.$/.exec(c); return m && near(val(m[1]), b); }); },
    "8.10.p04": (p, H) => {
        const { m, b } = story(H.g), [k] = grab(/Plan B: (§[\d.]+) a month, no fee/, p.q) || []; const K = val(k); if (!(K > m) || !(b > 0)) return "set-up wrong";
        const n = b / (K - m); if (!Number.isInteger(Math.round(n * 1e9) / 1e9)) return "crossing not whole";
        if (!(K * (n - 1) < m * (n - 1) + b) || !(K * (n + 1) > m * (n + 1) + b)) return "B not cheaper before the crossing";
        return only(p, (c) => c === "B is cheaper for fewer than " + Math.round(n) + " months.");
    },
    "8.10.p05": (p, H) => {
        const { m } = story(H.g), [e] = grab(/Plan B's cost is (y = .+?)\. Which/, p.q) || [], B = e && eqMB(e); if (!B) return "cannot read B"; if (near(B[0], m)) return "same rate";
        const win = m > B[0] ? ["A", m] : ["B", B[0]];
        return only(p, (c) => { const x = /^Plan ([AB]): (§[\d.]+) a month$/.exec(c); return x && x[1] === win[0] && near(val(x[2]), win[1]); });
    },

    /* ---- 8.12 ---- */
    "8.12.p01": (p, H) => { const X = meet(...H.g.seg); if (!X || !X.every((v) => Number.isInteger(Math.round(v * 1e9) / 1e9))) return "no whole crossing"; return only(p, (c) => c === "After " + X[0] + " months, both plans cost §" + X[1] + "."); },
    "8.12.p02": (p, H) => { const X = meet(...H.g.seg); if (!X) return "no crossing"; return only(p, (c) => near(parseInt(c), X[0]) && /^\d+ months?$/.test(c)); },
    "8.12.p03": (p, H) => {
        const X = meet(...H.g.seg); if (!X) return "no crossing";
        const eqs = [...p.q.matchAll(/Plan [AB]: (y = [^.]+?)\. /g)].map((m) => eqMB(m[1])); if (eqs.length !== 2) return "cannot read equations";
        const lines = H.g.seg.map(mb); if (!((same(eqs[0], lines[0]) && same(eqs[1], lines[1])) || (same(eqs[0], lines[1]) && same(eqs[1], lines[0])))) return "equations are not the drawn lines";
        const ty = ptOf(p.q.split("same at ")[1]); const onBoth = (P) => P && eqs.every(([m, b]) => near(m * P[0] + b, P[1]));
        if (onBoth(ty)) return "Ty is right"; if (!eqs.some(([m, b]) => near(m * ty[0] + b, ty[1]))) return "Ty's point is on neither line";
        return only(p, (c) => onBoth(ptOf(c)));
    },
    "8.12.p04": (p, H) => {
        if (H.g.seg.some((L) => !(mb(L)[0] > 0))) return "a saver who saves nothing each week";
        const X = meet(...H.g.seg);
        if (!X) return only(p, (c) => /^Never:/.test(c));
        if (!Number.isInteger(Math.round(X[0] * 1e9) / 1e9) || X[0] <= 0) return "crossing not a whole week";
        return only(p, (c) => c === "After " + X[0] + " weeks");
    },
    "8.12.p05": (p, H) => {
        const [A, B] = H.g.seg, X = meet(A, B); if (!X) return "no crossing";
        const lowAfter = yAt(A, X[0] + 1) < yAt(B, X[0] + 1) ? A : B, start = lowAfter[0][1];
        return only(p, (c) => { const m = /^(§[\d.]+), then the plan starting at (§[\d.]+) is cheaper$/.exec(c); return m && near(val(m[1]), X[1]) && near(val(m[2]), start); });
    },

    /* ---- 8.13 ---- */
    "8.13.p01": (p, H) => {
        const P = H.g.pts, f = fnPairs(P), dupX = (x) => P.filter((q) => q[0] === x).length > 1;
        const truth = (c) => { if (c === "Function: each x has only one y.") return f; const m = /^Not a function: x = (\S+) has two y-values\.$/.exec(c); if (m) return !f && dupX(val(m[1])); return false; };
        return only(p, truth);
    },
    "8.13.p02": (p, H) => {
        const g = H.g, f = g.left.every((v) => g.arrows.some(([a]) => a === v)) && fnPairs(g.arrows);
        const truth = (c) => { if (c === "Function: each input has one output.") return f; const m = /^Not a function: input (\S+) has two outputs\.$/.exec(c); if (m) return g.arrows.filter(([a]) => a === val(m[1])).length > 1; return false; };
        return only(p, truth);
    },
    "8.13.p03": (p, H) => {
        const rows = H.g.rows, kr = rows.find((r) => r[0] === "k"); if (!kr) return "no k row";
        return only(p, (c) => !fnPairs(rows.map((r) => (r[0] === "k" ? [val(c), r[1]] : r))));
    },
    "8.13.p04": (p, H) => {
        const g = H.g; let f;
        if (g.line) { f = g.line[0][0][0] !== g.line[0][1][0]; if (!f) return only(p, (c) => c === "Not a function: x = " + String(g.line[0][0][0]).replace("-", "−") + " has many y-values."); }
        else { const xs = g.curve.map((q) => q[0]), d = xs.slice(1).map((x, i) => x - xs[i]); f = d.every((v) => v > 0) || d.every((v) => v < 0); }
        if (!inGrid(g)) return "curve off the grid";
        return only(p, (c) => c === (f ? "Function: any vertical line crosses it at most once." : "Not a function: a vertical line crosses it more than once."));
    },
    "8.13.p05": (p, H) => {
        const g = H.g; if (!fnPairs(g.arrows) || !g.left.every((v) => g.arrows.some(([a]) => a === v))) return "not a function";
        const outs = g.arrows.map((a) => a[1]); if (new Set(outs).size === outs.length) return "no shared output: Mia's point is missing";
        if (p.a !== "Mia is wrong: each input still has exactly one output.") return "answer " + p.a;
        return p.ch.filter((c) => c !== p.a).every((c) => /^Mia is right/.test(c)) ? "" : "a wrong choice agrees";
    },
    "8.13.p06": (p, H) => { const P = H.g.pts; if (!fnPairs(P)) return "start is not a function"; return only(p, (c) => { const q = ptOf(c); return q && Math.abs(q[1]) <= 5 && fnPairs([...P, q]); }); },

    /* ---- 8.15 ---- */
    "8.15.p01": (p, H) => {
        const rows = H.g.rows, dx = rows.slice(1).map((r, i) => r[0] - rows[i][0]); if (!dx.every((v) => v === dx[0])) return "x not evenly spaced";
        const d = rows.slice(1).map((r, i) => r[1] - rows[i][1]), lin = d.every((v) => v === d[0]);
        const truth = (c) => { let m = /^Linear: y changes by (\S+) each time\.$/.exec(c); if (m) return lin && val(m[1]) === d[0]; m = /^Not linear: y changes by (\S+), then (\S+)\.$/.exec(c); if (m) return !lin && val(m[1]) === d[0] && val(m[2]) === d[1]; return false; };
        return only(p, truth);
    },
    "8.15.p02": (p, H) => {
        const g = H.g; let lin;
        if (g.line) lin = true; else { const C = g.curve, s = C.slice(1).map((q, i) => (q[1] - C[i][1]) / (q[0] - C[i][0])); lin = s.every((v) => near(v, s[0])); if (lin) return "the curve is straight"; }
        return only(p, (c) => (lin ? /^Linear:/.test(c) : /^Non-linear:/.test(c)));
    },
    "8.15.p03": (p, H) => {
        const mA = mb(H.g.line[0])[0], [e] = grab(/Function B is (y = .+?)\. Which/, p.q) || [], B = e && eqMB(e); if (!B || near(B[0], mA)) return "cannot compare";
        const win = mA > B[0] ? ["A", mA] : ["B", B[0]];
        return only(p, (c) => { const m = /^Function ([AB]): rate (\S+)$/.exec(c); return m && m[1] === win[0] && near(val(m[2]), win[1]); });
    },
    "8.15.p04": (p, H) => {
        const rows = H.g.rows, d = rows.slice(1).map((r, i) => (r[1] - rows[i][1]) / (r[0] - rows[i][0])); if (!d.every((v) => near(v, d[0]))) return "table not linear";
        const bA = rows[0][1] - d[0] * rows[0][0], [e] = grab(/Function B is (y = .+?)\. Which/, p.q) || [], B = e && eqMB(e); if (!B || near(B[1], bA)) return "cannot compare";
        const win = bA > B[1] ? ["A", bA] : ["B", B[1]];
        return only(p, (c) => { const m = /^Function ([AB]): (\S+)$/.exec(c); return m && m[1] === win[0] && near(val(m[2]), win[1]); });
    },
    "8.15.p05": (p, H) => {
        const rows = H.g.rows, s = rows.slice(1).map((r, i) => (r[1] - rows[i][1]) / (r[0] - rows[i][0])), d = rows.slice(1).map((r, i) => r[1] - rows[i][1]);
        if (!s.every((v) => near(v, s[0]))) return "table not linear"; if (d.every((v) => v === d[0])) return "y changes evenly: the claim has no pull";
        const [who] = grab(/^(\w+) says/, p.q) || [];
        if (p.a !== who + " is wrong: the rate is " + (s[0] < 0 ? "−" : "") + Math.abs(s[0]) + " every time.") return "answer " + p.a + " rate " + s[0];
        return p.ch.filter((c) => c !== p.a).every((c) => c.startsWith(who + " is right")) ? "" : "a wrong choice disagrees with the claim";
    },

    /* ---- 8.17 ---- */
    "8.17.p01": (p, H) => {
        const S = H.g.seg, ks = S.map(kindOf), w = (/the graph (increasing|decreasing|constant)/.exec(p.q) || [])[1], want = { increasing: "inc", decreasing: "dec", constant: "flat" }[w];
        if (ks.filter((k) => k === want).length !== 1) return "asked kind is not unique";
        if (!inGrid(H.g)) return "off the grid";
        return only(p, (c) => { const sp = spanOf(c); return sp && S.some((s) => s[0][0] === sp[0] && s[1][0] === sp[1] && kindOf(s) === want); });
    },
    "8.17.p02": (p, H) => {
        const ks = H.g.seg.map(kindOf), W = { "walks away": "inc", stops: "flat", "walks back": "dec" };
        if (H.g.seg[0][0][1] !== 0) return "does not start at home";
        const read = (c) => { const m = /^\w+ (.+)\.$/.exec(c); return m ? m[1].split(", then ").map((x) => W[x]) : []; };
        return only(p, (c) => { const r = read(c); return r.length === ks.length && r.every((k, i) => k === ks[i]); });
    },
    "8.17.p03": (p, H) => {
        const g = H.g, P = g.seg ? g.seg[0] : g.curve, up = P[P.length - 1][1] > P[0][1];
        let curved = false; if (g.curve) { const s = P.slice(1).map((q, i) => (q[1] - P[i][1]) / (q[0] - P[i][0])); curved = !s.every((v) => near(v, s[0])); if (!s.every((v) => (up ? v >= 0 : v <= 0))) return "curve not monotone"; }
        return only(p, (c) => c === (up ? "Increasing" : "Decreasing") + " and " + (curved ? "non-linear" : "linear"));
    },
    "8.17.p04": (p, H) => {
        const S = H.g.seg, sp = S.map(([a, b]) => Math.abs(b[1] - a[1]) / (b[0] - a[0])), top = Math.max(...sp); if (sp.filter((v) => near(v, top)).length !== 1) return "fastest not unique";
        const best = S[sp.indexOf(top)];
        return only(p, (c) => { const s = spanOf(c); return s && s[0] === best[0][0] && s[1] === best[1][0]; });
    },
    "8.17.p05": (p, H) => {
        const fl = H.g.seg.filter((s) => kindOf(s) === "flat"); if (fl.length !== 1) return "not one stop";
        const len = fl[0][1][0] - fl[0][0][0];
        return only(p, (c) => c === len + (len === 1 ? " hour" : " hours"));
    },
};
