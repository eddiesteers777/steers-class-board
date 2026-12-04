// Phase 7B: answers for js/freshPics7.js worked out again from the picture spec alone (never the template's own numbers).
// SOLVE[id](p, H) returns "" when right, or what is wrong. H: see tools/fresh/pics.test.mjs.
/** A number as written: 1,200 · 36% · −3 · {1/3} · 1{1/2} -> value (NaN if not one). */
const val = (t) => {
    t = String(t).trim().replace(/−/g, "-").replace(/,/g, "").replace(/%$/, "");
    let m = /^(-?)(\d+)\{(\d+)\/(\d+)\}$/.exec(t); if (m) return (m[1] ? -1 : 1) * (+m[2] + m[3] / m[4]);
    m = /^(-?)\{(\d+)\/(\d+)\}$/.exec(t); if (m) return (m[1] ? -1 : 1) * m[2] / m[3];
    return t === "" ? NaN : Number(t);
};
const first = (s) => val((String(s).match(/(?:\d+)?\{\d+\/\d+\}|[\d,]+(?:\.\d+)?/) || [""])[0]);   // the first number in a sentence
const nums = (s) => (String(s).replace(/−/g, "-").match(/(?:\d+)?\{\d+\/\d+\}|\d[\d,]*(?:\.\d+)?/g) || []).map(val);
const eqv = (a, b) => Math.abs(a - b) < 1e-9;
const med = (a) => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const mad = (a) => { const m = mean(a); return mean(a.map((x) => Math.abs(x - m))); };
const txt = (p, H) => H.FIG.stripFigures(p.q);
const grab = (re, s) => { const m = re.exec(s); return m ? m.slice(1) : null; };
/** Check the answer's number is `want` and no wrong choice's number is. */
const byNum = (p, H, want, read = first) => {
    if (!Number.isFinite(want)) return "cannot work out the answer";
    if (!eqv(read(p.a), want)) return "answer " + p.a + " but the picture gives " + want;
    if (H.wrong.some((w) => eqv(read(w), want))) return "a wrong choice is also " + want;
    return "";
};

/* ---- 7.2: the line through (0, 0) and its slope ---- */
function slope(g) {
    const [[x0, y0], [x1, y1]] = g.line; if (x0 !== 0 || y0 !== 0) return null;
    const m = y1 / x1;
    for (const [x, y] of g.pts) if (!Number.isInteger(x) || y % g.ys || !eqv(y, m * x) || x > g.x[1] || y > g.y[1]) return null;   // marked points sit on the line, where grid lines cross
    return m;
}
const rateOf = (s) => val((/The rate is (\S+) per/.exec(s) || [])[1]);
const eqForm = (s) => { const m = /^y = (.*?)x(?: \+ (\d+))?$/.exec(s); if (!m) return null; return [m[1] === "" ? 1 : val(m[1]), m[2] ? +m[2] : 0]; };

/* ---- 7.11, 7.12: rows of a box or dot plot ---- */
const rowOf = (g, name) => g.rows.find((r) => r.t === name);
const iqr = (f) => f[3] - f[1];

export const SOLVE = {
    "7.2.p01": (p, H) => { const m = slope(H.g); if (m == null) return "line or points off"; return byNum(p, H, m); },
    "7.2.p02": (p, H) => {
        const m = slope(H.g); if (m == null) return "line or points off";
        const P = H.ptOf(txt(p, H)), mk = H.g.pts[0]; if (!P || P[0] !== mk[0] || P[1] !== mk[1]) return "the marked point is not the one asked about";
        const a = nums(p.a); if (a[0] !== P[0] || a[1] !== P[1]) return "answer is not the marked point";
        if (H.wrong.some((w) => { const [x, y] = nums(w); return eqv(y, m * x); })) return "a wrong choice is a true point";
        return "";
    },
    "7.2.p03": (p, H) => {
        const P = H.g.pts, [a, b] = P, k = (b[1] - a[1]) / (b[0] - a[0]), straight = P.every(([x, y]) => eqv(y - a[1], k * (x - a[0]))), zero = eqv(a[1] - k * a[0], 0);
        const want = !straight ? "Not proportional: it is not a straight line" : zero ? "Proportional: a straight line through (0, 0)" : "Not proportional: it misses (0, 0)";
        if (H.g.line) return "a line is drawn";
        if (!P.some(([x, y]) => x === 0) ) return "no point at x = 0";
        if (p.a !== want) return "answer " + p.a + " but the picture says " + want;
        if (H.wrong.includes(want)) return "dup";
        const yes = /^Proportional/.test(want); if (H.wrong.some((w) => /^Proportional/.test(w) === yes && w !== want && !/misses|not a straight|grows/.test(w) && yes)) return "right verdict, wrong reason";
        return "";
    },
    "7.2.p04": (p, H) => {
        const m = slope(H.g); if (m == null) return "line or points off";
        const a = eqForm(p.a); if (!a || !eqv(a[0], m) || a[1]) return "answer " + p.a + " is not y = " + m + "x";
        if (H.wrong.some((w) => { const e = eqForm(w); return !e || (eqv(e[0], m) && !e[1]); })) return "a wrong choice is the line";
        return "";
    },
    "7.2.p05": (p, H) => {
        const m = slope(H.g); if (m == null) return "line or points off";
        const n = nums(txt(p, H)); if (n.length !== 1) return "not one number in the question";
        if (n[0] <= H.g.x[1]) return "the new x is on the graph";
        return byNum(p, H, m * n[0], val);
    },
    "7.2.p06": (p, H) => {
        const m = slope(H.g); if (m == null) return "line or points off";
        const s = txt(p, H), P = H.ptOf(s), claim = val((/unit rate is (\S+)/.exec(s) || [])[1]);
        if (!P || P[1] !== claim || !eqv(P[1], m * P[0]) || P[0] < 2) return "the claim is not a point's y";
        if (!p.a.startsWith("He did not divide by " + P[0] + ".")) return "answer does not name the fix";
        return byNum(p, H, m, rateOf);
    },

    "7.10.p01": (p, H) => {
        const s = txt(p, H), [n, T] = grab(/these (\d+) students had (\d+) or more/, s) || [];
        const v = H.g.rows[0].v; if (v.length !== +n) return "dot count is not " + n;
        return byNum(p, H, (v.filter((x) => x >= +T).length * 100) / v.length, val);
    },
    "7.10.p02": (p, H) => {
        const s = txt(p, H), n = +(/random sample of (\d+)/.exec(s) || [])[1], N = val((/has ([\d,]+) students/.exec(s) || [])[1]), T = +(/had (\d+) or more/.exec(s) || [])[1];
        const v = H.g.rows[0].v; if (v.length !== n) return "dot count is not " + n;
        return byNum(p, H, (v.filter((x) => x >= T).length * N) / n, val);
    },
    "7.10.p03": (p, H) => {
        const v = H.g.rows[0].v, c = med(v); if (!eqv(c, mean(v))) return "mean and median differ";
        if (v.some((x) => x % 5 || x < H.g.x[0] || x > H.g.x[1])) return "a sample percent is not a 20-student percent on the scale";
        if (!eqv(val(p.a), c)) return "answer is not the center " + c;
        if (H.wrong.some((w) => Math.abs(val(w) - c) < 5)) return "a wrong choice is near the center";
        return "";
    },
    "7.10.p04": (p, H) => {
        const s = txt(p, H), [A, B] = grab(/^(\w+) asked 15 random students; (\w+) asked 15 students (?:in|on) /, s) || [];
        const ra = rowOf(H.g, A), rb = rowOf(H.g, B); if (!ra || !rb || ra.v.length !== 15 || rb.v.length !== 15) return "rows do not match the names";
        const m = med(ra.v), want = A + "'s, median " + m;
        if (p.a !== want) return "answer " + p.a + " but want " + want;
        if (H.wrong.some((w) => w.startsWith(A + "'s") && val(w.split("median ")[1]) === m)) return "dup";
        return "";
    },
    "7.10.p05": (p, H) => {
        const s = txt(p, H), N = val((/has ([\d,]+) students/.exec(s) || [])[1]), T = +(/had (\d+) or more/.exec(s) || [])[1];
        const all = H.g.rows.flatMap((r) => r.v); if (H.g.rows.length !== 2 || H.g.rows.some((r) => r.v.length !== 20)) return "not two samples of 20";
        return byNum(p, H, (all.filter((x) => x >= T).length * N) / all.length, val);
    },

    "7.11.p01": (p, H) => { const [a, b] = H.g.rows; return byNum(p, H, Math.abs(a.f[2] - b.f[2])); },
    "7.11.p02": (p, H) => { const [a, b] = H.g.rows; if (iqr(a.f) !== iqr(b.f)) return "IQRs differ"; return byNum(p, H, Math.abs(a.f[2] - b.f[2]) / iqr(a.f), val); },
    "7.11.p03": (p, H) => {
        const M = val((/MAD of (\d+(?:\.\d+)?)/.exec(txt(p, H)) || [])[1]), [a, b] = H.g.rows;
        if (!eqv(mad(a.v), M) || !eqv(mad(b.v), M)) return "a MAD is not " + M;
        return byNum(p, H, Math.abs(mean(a.v) - mean(b.v)) / M, val);
    },
    "7.11.p04": (p, H) => {
        const [a, b] = H.g.rows; if (iqr(a.f) !== iqr(b.f)) return "IQRs differ";
        const R = Math.abs(a.f[2] - b.f[2]) / iqr(a.f); if (R > 1 && R < 3) return "in between: overlap word unclear";
        const word = R <= 1 ? "a lot of overlap" : "very little overlap";
        const read = (c) => { const m = /^About (\S+) IQRs? apart: (.+)$/.exec(c); return m ? [val(m[1]), m[2]] : null; };
        const A = read(p.a); if (!A || !eqv(A[0], R) || A[1] !== word) return "answer " + p.a + " but R = " + R;
        if (H.wrong.some((w) => { const x = read(w); return !x || (eqv(x[0], R) && x[1] === word); })) return "a wrong choice is right";
        return "";
    },
    "7.11.p05": (p, H) => { const [a, b] = H.g.rows; return byNum(p, H, Math.abs(med(a.v) - med(b.v))); },

    "7.12.p01": (p, H) => {
        const [a, b] = H.g.rows; if (iqr(a.f) === iqr(b.f)) return "IQRs tie";
        const w = iqr(a.f) > iqr(b.f) ? a : b, want = w.t + ": IQR " + iqr(w.f);
        if (p.a !== want) return "answer " + p.a + " but want " + want;
        const other = w === a ? b : a; if (other.f[4] - other.f[0] <= w.f[4] - w.f[0]) return "the range trap is missing";
        return H.wrong.includes(want) ? "dup" : "";
    },
    "7.12.p02": (p, H) => {
        const [a, b] = H.g.rows, want = a.t + " " + mean(a.v) + ", " + b.t + " " + mean(b.v);
        if (!Number.isInteger(mean(a.v)) || !Number.isInteger(mean(b.v))) return "a mean is not whole";
        if (p.a !== want) return "answer " + p.a + " but want " + want;
        return H.wrong.includes(want) ? "dup" : "";
    },
    "7.12.p03": (p, H) => {
        const [a, b] = H.g.rows; if (a.f[2] === b.f[2]) return "medians tie";
        const hi = a.f[2] > b.f[2] ? a : b, lo = hi === a ? b : a;
        if (!p.a.startsWith(hi.t + " is higher") || !/greater median$/.test(p.a)) return "answer " + p.a + " is not the higher median " + hi.t;
        if (H.wrong.some((w) => w.startsWith(hi.t + " is higher"))) return "a wrong choice also says " + hi.t;
        if (lo.f[4] <= hi.f[4]) return "the maximum trap is not real";
        if (hi.f[2] - lo.f[2] < Math.max(6, 0.6 * Math.max(iqr(a.f), iqr(b.f)))) return "medians too close: 'about the same' is defensible";
        return "";
    },
    "7.12.p04": (p, H) => {
        const [a, b] = H.g.rows; if (iqr(a.f) === iqr(b.f)) return "IQRs tie";
        const w = iqr(a.f) < iqr(b.f) ? a : b, want = w.t + ": smaller IQR (" + iqr(w.f) + ")";
        if (p.a !== want) return "answer " + p.a + " but want " + want;
        if (H.wrong.some((x) => x.startsWith(w.t + ": smaller IQR"))) return "dup";
        const o = w === a ? b : a; if (o.f[4] - o.f[0] >= w.f[4] - w.f[0]) return "the range does not point the other way";
        return "";
    },
    "7.12.p05": (p, H) => {
        const [A, B] = grab(/percent of (.+?)(?:'s|') data is greater than (.+?)(?:'s|') median/, txt(p, H)) || [], fa = (rowOf(H.g, A) || {}).f, fb = (rowOf(H.g, B) || {}).f;
        if (!fa || !fb) return "rows do not match";
        const m = fb[2]; if (fa.includes(m)) return "the other median sits on a quartile (boundary)";
        const at = fa.findIndex((x, k) => k < 4 && m > x && m < fa[k + 1]); if (at < 0) return "the other median is outside the box plot";
        const R = ["Between 75% and 100%", "Between 50% and 75%", "Between 25% and 50%", "Less than 25%"][at];
        if (p.a !== R) return "answer " + p.a + " but want " + R;
        return H.wrong.includes(R) ? "dup" : "";
    },

    "7.14.p01": (p, H) => {
        const s = txt(p, H), N = +(/spun (\d+) times/.exec(s) || [])[1], c = (/probability of (\w+)\?/.exec(s) || [])[1], rows = H.g.rows;
        if (rows.reduce((t, r) => t + r[1], 0) !== N) return "table does not add to " + N;
        const row = rows.find((r) => r[0] === c); if (!row) return "no row " + c;
        return byNum(p, H, row[1] / N, val);
    },
    "7.14.p02": (p, H) => {
        const s = txt(p, H), N = +(/spun (\d+) times/.exec(s) || [])[1], c = (/land on (\w+) in/.exec(s) || [])[1], M = val((/in ([\d,]+) spins/.exec(s) || [])[1]), rows = H.g.rows;
        if (rows.reduce((t, r) => t + r[1], 0) !== N) return "table does not add to " + N;
        const row = rows.find((r) => r[0] === c); if (!row) return "no row " + c;
        return byNum(p, H, (row[1] * M) / N, val);
    },
    "7.14.p03": (p, H) => {
        const rows = H.g.rows; if (rows.filter((r) => r[1] === "?").length !== 1) return "not one missing value";
        const known = rows.filter((r) => r[1] !== "?").reduce((t, r) => t + Math.round(+r[1] * 100), 0);
        const want = (100 - known) / 100; if (want <= 0) return "nothing left";
        return byNum(p, H, want, val);
    },
    "7.14.p04": (p, H) => {
        const s = txt(p, H), [n, N, c] = grab(/^Each of the (\d+) colors is equally likely\. In (\d+) spins, how many (\w+)/, s) || [], rows = H.g.rows;
        if (rows.length !== +n || rows.reduce((t, r) => t + r[1], 0) !== +N) return "table does not match";
        const P = N / n, k = rows.find((r) => r[0] === c)[1], off = Math.abs(k - P), read = (x) => nums(x);
        const A = read(p.a); if (A[0] !== P || A[1] !== off) return "answer " + p.a + " but predicted " + P + ", off " + off;
        if (H.wrong.some((w) => { const x = read(w); return x[0] === P && x[1] === off; })) return "a wrong choice is right";
        return "";
    },
    "7.14.p05": (p, H) => {
        const s = txt(p, H), N = +(/spun (\d+) times/.exec(s) || [])[1], rows = H.g.rows, top = Math.max(...rows.map((r) => r[1]));
        if (rows.filter((r) => r[1] === top).length !== 1) return "top ties";
        const t = rows.find((r) => r[1] === top), ok = (c) => c.startsWith(t[0] + ",") && eqv(val(c.split("about ")[1]), top / N);
        if (!ok(p.a)) return "answer " + p.a + " is not " + t[0] + " " + top + "/" + N;
        return H.wrong.some(ok) ? "a wrong choice is right" : "";
    },

    "7.15.p01": (p, H) => {
        const T = +(/After (\d+) tries/.exec(txt(p, H)) || [])[1], row = H.g.rows.find((r) => r[0] === T); if (!row) return "no row " + T;
        return byNum(p, H, row[1] / T, val);
    },
    "7.15.p02": (p, H) => {
        const s = txt(p, H), P = +(/is (\d+)%/.exec(s) || [])[1], T = +(/after (\d+) tries/.exec(s) || [])[1], row = H.g.rows.find((r) => r[0] === T); if (!row) return "no row " + T;
        return byNum(p, H, Math.abs((row[1] * 100) / T - P));
    },
    "7.15.p03": (p, H) => {
        const M = val((/in ([\d,]+) tosses/.exec(txt(p, H)) || [])[1]), row = H.g.rows.find((r) => val(r[0]) === 1000); if (!row) return "no 1,000 row";
        const rs = H.g.rows.map((r) => r[1] / val(r[0])); if (new Set(rs.map((x) => x * M)).size !== 3) return "rows give the same prediction";
        return byNum(p, H, (row[1] * M) / 1000, val);
    },
    "7.15.p04": (p, H) => {
        const rows = H.g.rows, last = rows[rows.length - 1], firstRow = rows[0];
        if (val(last[0]) !== 1000 || Math.abs(last[1] / 1000 - 0.5) > 0.03 || last[1] === 500) return "the 1,000 row is not near (but not at) half";
        if (Math.abs(firstRow[1] / 10 - 0.5) < 0.2 - 1e-9) return "the first 10 are close to half";
        if (!p.a.startsWith("It is likely fair: " + last[1] + " of 1,000")) return "answer " + p.a;
        if (H.wrong.some((w) => w.startsWith("It is likely fair: " + last[1]))) return "dup";
        return "";
    },
    "7.15.p05": (p, H) => {
        const th = val((/probability, (\{\d+\/\d+\})\?/.exec(txt(p, H)) || [])[1]), gap = H.g.rows.map(([t, k]) => Math.abs(k / t - th)), mn = Math.min(...gap);
        if (gap.filter((g) => g - mn < 0.03).length !== 1) return "no clear closest";
        return byNum(p, H, H.g.rows[gap.indexOf(mn)][0]);
    },
};
