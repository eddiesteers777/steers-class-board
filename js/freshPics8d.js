/* ==========================================
   Anchor Board — Fresh numbers with pictures, Phase 7B (Dec 4, 2026): 8.18–8.21.
   Same shape and rules as js/freshPics.js (it gathers these): the same template and seed build the same problem; four
   choices whose wrong ones come from real mistakes. Tests: tools/fresh/pics.test.mjs with tools/fresh/solve-pics8d.mjs
   (every answer worked out again from the picture alone).
   Scatter plots: x runs 0–10, y runs over ten grid squares (ys a square), every point sits on a grid crossing, and a
   trend line goes through grid crossings, so its slope and y-intercept can be read. Two-way tables: two groups, two
   choices, totals, and numbers that make whole-number percents.
========================================== */
import { F, frac, choices, lin } from "./freshCore.js?v=2";

const tok = (type, spec) => "[[" + type + " " + JSON.stringify(spec) + "]]";
const S = (n) => (Number.isInteger(n) ? frac(F(n)) : String(Math.round(n * 1e6) / 1e6)).replace(/^-/, "−");
const pt = ([x, y]) => "(" + S(x) + ", " + S(y) + ")";
const nm = (label) => { const t = label.replace(/ \(.*\)$/, ""); return /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t; };   // "Hours of TV" -> "hours of TV"   // "Money earned ($)" -> "money earned"
const R2 = (v) => Math.round(v * 1e6) / 1e6;

/* ---------- scatter data, worked in grid squares (0–10 up), then scaled by ys ---------- */
//            x label,          y label,              ys, unit of x,  unit of y [one, many]
const POS = [["Hours studied", "Test score", 10, "hour", ["point", "points"]],
    ["Hours worked", "Money earned ($)", 10, "hour", ["dollar", "dollars"]],
    ["Practice hours", "Goals scored", 2, "hour", ["goal", "goals"]],
    ["Weeks saving", "Savings ($)", 10, "week", ["dollar", "dollars"]],
    ["Laps run", "Calories used", 10, "lap", ["calorie", "calories"]]];
const NEG = [["Hours of TV", "Test score", 10, "hour", ["point", "points"]],
    ["Car age (years)", "Value ($1,000s)", 2, "year", ["thousand dollars", "thousand dollars"]],
    ["Screen time (h)", "Sleep (h)", 1, "hour", ["hour", "hours"]],
    ["Days of use", "Gas left (gal)", 2, "day", ["gallon", "gallons"]],
    ["Absences", "Grade (%)", 10, "absence", ["point", "points"]]];
const NONE = [["Shoe size", "Test score", 10], ["Shirt number", "Goals scored", 2], ["Letters in name", "Test score", 10], ["Birth day of month", "Height (in.)", 10]];
// "When there are more absences" (a count) but "When screen time is higher": the verb agrees with the axis name
const MANY = /^(hours|practice hours|weeks|laps|days|absences)\b/i;
export const whenMore = (X) => (MANY.test(X) ? "When there are more " + X : "When " + X + " is higher");
export const everyMore = (X) => (MANY.test(X) ? "Every time there are more " + X : "Every time " + X + " goes up");
const MANYY = /^(goals|savings|calories)\b/i;
export const tends = (Y) => Y + (MANYY.test(Y) ? " tend" : " tends");
const goes = (Y) => Y + (MANYY.test(Y) ? " go" : " goes");
const unit = (u, n) => (Math.abs(n) <= 1 ? u[0] : u[1]);

function stats(P) {
    const n = P.length, mx = P.reduce((s, p) => s + p[0], 0) / n, my = P.reduce((s, p) => s + p[1], 0) / n;
    let sxy = 0, sxx = 0, syy = 0; for (const [x, y] of P) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
    const m = sxy / sxx; return { m, b: my - m * mx, r: syy ? sxy / Math.sqrt(sxx * syy) : 0 };
}
/** Points near y = b + m·x (grid squares), with whole-number noise. */
function cloud(r, { n, m, b, noise = 1, xs = null }) {
    const ok = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((x) => b + m * x >= noise && b + m * x <= 10 - noise);   // room for the noise
    const X = xs || r.shuffle(ok).slice(0, Math.min(n, ok.length)), out = [], seen = new Set();
    if (X.length < 8) return null;
    for (const x of X) {
        const y = Math.round(b + m * x) + r.int(-noise, noise);
        if (y < 0 || y > 10 || seen.has(x + "," + y)) return null;
        seen.add(x + "," + y); out.push([x, y]);
    }
    return out.sort((a, c) => a[0] - c[0]);
}
const scale = (P, ys) => P.map(([x, y]) => [x, y * ys]);
const plot = (P, c, extra) => tok("scatter", Object.assign({ x: [0, 10], y: [0, 10 * c[2]], xs: 1, ys: c[2], pts: scale(P, c[2]), xl: c[0], yl: c[1] }, extra || {}));
const slopeFor = (r, dir) => dir * r.pick([0.5, 0.5, 1, 1, 0.75]);
function trendPts(r, dir, n) {   // a clear linear trend inside the grid
    const m = slopeFor(r, dir), bs = []; for (let b = -2; b <= 12; b += 0.5) { const y1 = b + m, y10 = b + 10 * m; if (Math.min(y1, y10) >= 0.5 && Math.max(y1, y10) <= 9.5) bs.push(b); }
    if (!bs.length) return null; const b = r.pick(bs);
    const P = cloud(r, { n, m, b }); if (!P) return null;
    const s = stats(P); if (Math.abs(s.r) < 0.88 || !straight(P)) return null;
    return { P, m, b };
}
function quadSSE(P) {   // the best curve y = a + bx + cx², to tell a straight pattern from a bent one
    const S = (k) => P.reduce((s, [x]) => s + x ** k, 0), T = (k) => P.reduce((s, [x, y]) => s + y * x ** k, 0);
    const A = [[S(0), S(1), S(2)], [S(1), S(2), S(3)], [S(2), S(3), S(4)]], v = [T(0), T(1), T(2)];
    const det = (M) => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
    const D = det(A), co = [0, 1, 2].map((j) => det(A.map((row, i) => row.map((x, k) => (k === j ? v[i] : x)))) / D);
    return P.reduce((s, [x, y]) => s + (y - co[0] - co[1] * x - co[2] * x * x) ** 2, 0);
}
const sseOf = (P) => { const s = stats(P); return P.reduce((t, [x, y]) => t + (y - s.b - s.m * x) ** 2, 0); };
/** The longest run of points (left to right) all on the same side of the best line: a long run means a bend or a step. */
const runOf = (P) => { const s = stats(P); let best = 0, cur = 0, last = 0; for (const [x, y] of P) { const g = Math.sign(Math.round((y - s.b - s.m * x) * 1e9)); cur = g && g === last ? cur + 1 : g ? 1 : 0; last = g; best = Math.max(best, cur); } return best; };
const maxOff = (P) => { const s = stats(P); return Math.max(...P.map(([x, y]) => Math.abs(y - s.b - s.m * x))); };
const straight = (P) => runOf(P) <= 3 && maxOff(P) <= 1.25 && (quadSSE(P) >= 0.7 * sseOf(P) || sseOf(P) / P.length <= 0.3);   // no bend, no steps, every point close
/** Points spread evenly around a drawn line: at most 60% on one side, and on average close to it (grid squares). */
const balanced = (P, at) => { const res = P.map(([x, y]) => y - at(x)), up = res.filter((v) => v > 1e-9).length, dn = res.filter((v) => v < -1e-9).length; return Math.max(up, dn) <= 0.6 * (up + dn) && Math.abs(res.reduce((a, v) => a + v, 0) / P.length) <= 0.5; };
const bent = (P) => quadSSE(P) < 0.25 * sseOf(P) && sseOf(P) / P.length > 0.5;
const tight = (r, o) => { const P = cloud(r, o); return P && Math.abs(stats(P).r) >= 0.88 && straight(P) && balanced(P, (x) => o.b + o.m * x) ? P : null; };   // a clear straight trend, evenly around the line
function looFar(P) {   // each point's distance (grid squares) from the best line through all the others
    return P.map((p, i) => { const s = stats(P.filter((_, j) => j !== i)); return Math.abs(p[1] - (s.b + s.m * p[0])); });
}

/* ---------- trend lines through grid crossings, for 8.19–8.20 ---------- */
// slope in squares per 1 across; b0 the y-intercept in squares
function readable(r, dir) {   // whole-number y-intercept; slope 1/2 or 1 square per 1 across, so 8+ points fit near the line
    const m = dir * r.pick([0.5, 1]), b0 = dir > 0 ? r.int(0, Math.floor(10 - 9 * m) - 1) : r.int(Math.ceil(-9 * m) + 1, 10);
    return { m, b0 };
}
const lineSpec = (m, b0, ys) => { const x2 = m % 1 ? 2 : 1, x = [4, 6, 8, 10].find((k) => b0 + m * k >= 0 && b0 + m * k <= 10 && (m * k) % 1 === 0) || x2; return [[0, b0 * ys], [x, (b0 + m * x) * ys]]; };

/* ---------- two-way tables ---------- */
const TW = [[["7th grade", "8th grade"], ["Pizza", "Tacos"]], [["Band", "Choir"], ["Cats", "Dogs"]], [["7th grade", "8th grade"], ["Soccer", "Basketball"]],
    [["Period 1", "Period 2"], ["Summer", "Winter"]], [["Homeroom A", "Homeroom B"], ["Apples", "Bananas"]], [["Team A", "Team B"], ["Math", "Art"]]];
const pctOK = (k, t) => t > 0 && (100 * k) % t === 0;
const P100 = (k, t) => (100 * k) / t;
/** [[a, b], [c, d]] with nice totals. */
function grid2(r, need) {
    for (let k = 0; k < 300; k++) {
        const T1 = r.pick([20, 25, 40, 50]), T2 = r.pick([20, 25, 40, 50]);
        const a = r.int(2, T1 - 2), c = r.int(2, T2 - 2), cells = [[a, T1 - a], [c, T2 - c]];
        if (need(cells)) return cells;
    }
    return null;
}
function twTable(ctx, cells, hide) {
    const [[a, b], [c, d]] = cells, [rw, cl] = ctx, show = (i, j, v) => (hide && hide[0] === i && hide[1] === j ? "?" : v);
    return tok("table", { cols: ["", cl[0], cl[1], "Total"], rows: [[rw[0], show(0, 0, a), show(0, 1, b), a + b], [rw[1], show(1, 0, c), show(1, 1, d), c + d], ["Total", a + c, b + d, a + b + c + d]] });
}

export const TEMPLATES = [
    /* ===== 8.18: patterns in scatter plots ===== */
    { id: "8.18.p01", std: "8.18", lvl: 1, pic: "scatter", name: "What kind of association does the scatter plot show?",
        make(r) {
            const kind = r.pick(["pos", "neg", "none"]), n = r.int(9, 12);
            let P, c;
            if (kind === "none") {
                c = r.pick(NONE); P = cloud(r, { n, m: 0, b: 5, noise: 4 }); if (!P) return null;
                const s = stats(P); if (Math.abs(s.r) > 0.2 || !straight(P)) return null;
            } else { c = r.pick(kind === "pos" ? POS : NEG); const t = trendPts(r, kind === "pos" ? 1 : -1, n); if (!t) return null; P = t.P; }
            const T = { pos: "Positive association", neg: "Negative association", none: "No association" }, ans = T[kind];
            return { q: "Which describes the association in the scatter plot? " + plot(P, c), a: ans,
                ch: choices(r, ans, [...["pos", "neg", "none"].filter((k) => k !== kind).map((k) => T[k]) /* the other two patterns */, "Non-linear association" /* any spread called curved */]),
                st: ["Read left to right. Do the points tend to go up, go down, or neither?", "Up together is positive, one up while the other goes down is negative, no pattern is no association."] };
        } },
    { id: "8.18.p02", std: "8.18", lvl: 2, pic: "scatter", name: "Linear or non-linear association?",
        make(r) {
            const curve = r.next() < 0.6;
            let P, c;
            if (curve) {
                const shape = r.pick(["up", "hill", "down"]);
                const f = { up: (x) => 0.09 * x * x, hill: (x) => 9 - 0.36 * (x - 5.5) ** 2, down: (x) => 0.09 * (11 - x) ** 2 }[shape];
                c = { up: ["Day", "Mold (cm²)", 2], hill: ["Time (s)", "Ball height (m)", 1], down: ["Time (min)", "Water left (L)", 1] }[shape];
                const X = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, r.int(9, 10)).sort((a, b) => a - b);
                P = X.map((x) => [x, Math.round(f(x))]); if (P.some(([, y]) => y < 0 || y > 10) || !bent(P)) return null;
            } else { const dir = r.sign(); c = r.pick(dir > 0 ? POS : NEG); const t = trendPts(r, dir, r.int(9, 11)); if (!t) return null; P = t.P; }
            const s = stats(P), ans = curve ? "Non-linear association" : s.r > 0 ? "Positive linear association" : "Negative linear association";
            return { q: "Which best describes the association in the scatter plot? " + plot(P, c), a: ans,
                ch: choices(r, ans, [curve ? (s.r > 0 ? "Positive linear association" : "Negative linear association") /* saw only the overall rise or fall */ : "Non-linear association",
                    "No association" /* a curve that goes up and down looks like no pattern */, s.r > 0 ? "Negative linear association" : "Positive linear association"], ["Positive linear association", "Negative linear association"]),
                st: ["Do the points follow a straight line, or do they bend?", "A straight-line pattern is linear. A curve (getting steeper, or going up then down) is non-linear."] };
        } },
    { id: "8.18.p03", std: "8.18", lvl: 1, pic: "scatter", name: "Which point is the outlier?",
        make(r) {
            const dir = r.sign(), c = r.pick(dir > 0 ? POS : NEG), t = trendPts(r, dir, r.int(9, 11)); if (!t) return null;
            const ox = r.int(3, 8), oy = Math.round(t.b + t.m * ox) + r.pick([-5, -4, 4, 5]);
            if (oy < 0 || oy > 10) return null;
            const P = t.P.filter(([x]) => x !== ox).concat([[ox, oy]]).sort((a, b) => a[0] - b[0]);
            const far = looFar(P), i = P.findIndex(([x, y]) => x === ox && y === oy), next = Math.max(...far.filter((_, j) => j !== i));
            if (far[i] < 3.5 || next > 2 || P.length < 9) return null;
            const ans = pt([ox, oy * c[2]]), sc = (p) => pt([p[0], p[1] * c[2]]), rest = P.filter((_, j) => j !== i);
            const hi = rest.reduce((a, p) => (p[1] > a[1] ? p : a)), lo = rest.reduce((a, p) => (p[1] < a[1] ? p : a));
            return { q: "One point does not fit the pattern. Which point is the outlier? " + plot(P, c), a: ans,
                ch: choices(r, ans, [sc(hi) /* the highest point */, sc(lo) /* the lowest point */, sc(rest[rest.length - 1]) /* the point farthest right */], [sc(rest[0]), sc(rest[Math.floor(rest.length / 2)])]),
                st: ["Look at the overall trend of the points first.", "An outlier is far from the pattern, not just high or at the end. Read its x first, then its y."] };
        } },
    { id: "8.18.p04", std: "8.18", lvl: 2, pic: "scatter", name: "Describe the scatter plot: association and outliers",
        make(r) {
            const dir = r.sign(), c = r.pick(dir > 0 ? POS : NEG), t = trendPts(r, dir, r.int(9, 11)); if (!t) return null;
            let P = t.P; const out = r.next() < 0.55;
            if (out) {
                const ox = r.int(3, 8), oy = Math.round(t.b + t.m * ox) + r.pick([-5, -4, 4, 5]); if (oy < 0 || oy > 10) return null;
                P = P.filter(([x]) => x !== ox).concat([[ox, oy]]).sort((a, b) => a[0] - b[0]);
            }
            const far = looFar(P).sort((a, b) => b - a); if (out ? far[0] < 3.5 || far[1] > 1.8 : far[0] > 1.8) return null;
            const D = dir > 0 ? "Positive" : "Negative", O = dir > 0 ? "Negative" : "Positive";
            const say = (d, o) => d + " association, " + (o ? "with an outlier" : "no outliers"), ans = say(D, out);
            return { q: "Which statement best describes the scatter plot? " + plot(P, c), a: ans,
                ch: choices(r, ans, [say(D, !out) /* missed (or invented) the outlier */, say(O, out) /* read the trend backwards */, out ? "No association, with an outlier" /* the outlier hid the trend */ : say(O, true)]),
                st: ["First decide: do the points go up or down from left to right?", "Then look for one point far away from all the others."] };
        } },
    { id: "8.18.p05", std: "8.18", lvl: 3, pic: "scatter", name: "Which conclusion does the scatter plot support?",
        make(r) {
            const dir = r.sign(), c = r.pick(dir > 0 ? POS : NEG), t = trendPts(r, dir, r.int(9, 12)); if (!t) return null;
            const X = nm(c[0]), Y = nm(c[1]), hl = (d) => (d > 0 ? "higher" : "lower"), ud = (d) => (d > 0 ? "up" : "down"), cap = (t) => t[0].toUpperCase() + t.slice(1);
            const say = (d) => whenMore(X) + ", " + tends(Y) + " to be " + hl(d) + ".";
            const ans = say(dir);
            return { q: "Which conclusion does the scatter plot support? " + plot(t.P, c), a: ans,
                ch: choices(r, ans, [cap(X) + " going up causes " + Y + " to go " + ud(dir) + "." /* association is not cause */, say(-dir) /* read the trend backwards */,
                    everyMore(X) + ", " + goes(Y) + " " + (dir > 0 ? "up" : "down") + "." /* a trend is not a rule for every point */]),
                st: ["Does the data go up or down from left to right?", "A scatter plot shows what tends to happen. It cannot prove one thing causes another, and not every point follows it."] };
        } },
    { id: "8.18.p06", std: "8.18", lvl: 1, pic: "scatter", name: "Find the gap between two clusters",
        make(r) {
            const a = r.int(1, 3), cc = r.int(a + 5, 8), P = [], seen = new Set();
            const y1 = r.int(2, 8), y2 = r.int(2, 8);
            for (const [x0, yc] of [[a, y1], [cc, y2]]) for (const x of [x0, x0 + 1, x0 + 2]) for (let k = 0; k < r.int(1, 2); k++) {
                const y = yc + r.int(-2, 2), key = x + "," + y; if (y < 0 || y > 10 || seen.has(key)) continue; seen.add(key); P.push([x, y]);
            }
            if (P.length < 8) return null;
            const xs = [...new Set(P.map((p) => p[0]))]; if (xs.length !== 6) return null;
            const c = r.pick([["Price ($)", "Rating", 1], ["Age (years)", "Hours of sleep", 1], ["Distance (mi)", "Minutes", 10]]);
            const say = (u, v) => "Between x = " + u + " and x = " + v, ans = say(a + 2, cc);
            return { q: "The points form two clusters. Between which x-values is there a gap with no points? " + plot(P, c), a: ans,
                ch: choices(r, ans, [say(a, a + 2) /* named a cluster, not the gap */, say(cc, cc + 2) /* the other cluster */, say(a, cc + 2) /* the whole spread */]),
                st: ["A cluster is a group of points close together.", "Find the last x of the left group and the first x of the right group."] };
        } },

    /* ===== 8.19: lines of fit ===== */
    { id: "8.19.p01", std: "8.19", lvl: 2, pic: "scatter", name: "Which equation is the best line of fit?",
        make(r) {
            const dir = r.sign(), c = r.pick(dir > 0 ? POS : NEG), L = readable(r, dir); if (!L) return null;
            const P = tight(r, { n: r.int(9, 11), m: L.m, b: L.b0 }); if (!P) return null;
            const ys = c[2], eq = (m, b) => "y = " + lin(F(m * 4 * ys, 4), F(b * ys)), sse = (m, b) => P.reduce((s, [x, y]) => s + (y - b - m * x) ** 2, 0);
            const ans = eq(L.m, L.b0), opts = [[-L.m, L.b0] /* slope sign flipped */, [L.m, L.b0 + (L.b0 >= 4 ? -4 : 4)] /* starts in the wrong place */, [L.m * 2, L.b0] /* too steep */, [L.m / 2, L.b0]];
            const best = sse(L.m, L.b0); if (opts.some(([m, b]) => sse(m, b) < 2.5 * best + 4)) return null;
            return { q: "Which equation is the best line of fit for the data? " + plot(P, c), a: ans,
                ch: choices(r, ans, opts.slice(0, 3).map(([m, b]) => eq(m, b)), [eq(...opts[3])]),
                st: ["Where would a line through the middle of the points cross the y-axis? That is b.", "Up or down to the right? About how much does it rise or fall for each 1 across? That is m."] };
        } },
    { id: "8.19.p02", std: "8.19", lvl: 1, pic: "scatter", name: "Is the drawn line a good fit?",
        make(r) {
            const dir = r.sign(), c = r.pick(dir > 0 ? POS : NEG), L = readable(r, dir); if (!L) return null;
            const P = tight(r, { n: r.int(9, 11), m: L.m, b: L.b0 }); if (!P) return null;
            const kind = r.pick(["good", "high", "low", "flip"]), ys = c[2];
            let m = L.m, b0 = L.b0;
            if (kind === "high") b0 += 3; else if (kind === "low") b0 -= 3; else if (kind === "flip") { m = -L.m; b0 = L.b0 + 10 * L.m; }
            const res = P.map(([x, y]) => y - (b0 + m * x)), up = res.filter((v) => v > 0).length, dn = res.filter((v) => v < 0).length;
            if (kind === "good" && (Math.min(up, dn) < 3 || res.some((v) => Math.abs(v) > 2))) return null;
            if ((kind === "high" && up > 0) || (kind === "low" && dn > 0)) return null;
            const T = { good: "Good fit: the points are close, on both sides", high: "Poor fit: most points are below the line", low: "Poor fit: most points are above the line", flip: "Poor fit: the line slants the wrong way" }, ans = T[kind];
            return { q: "Is the trend line a good fit for the data? " + plot(P, c, { line: [[0, b0 * ys], [10, (b0 + 10 * m) * ys]] }), a: ans,
                ch: choices(r, ans, ["good", "high", "low", "flip"].filter((k) => k !== kind).map((k) => T[k]) /* the other three readings */),
                st: ["A good line of fit follows the direction of the points.", "It runs through the middle: about as many points above it as below it, all close to it."] };
        } },
    { id: "8.19.p03", std: "8.19", lvl: 1, pic: "scatter", name: "How many points are above the trend line?",
        make(r) { for (let t = 0; t < 6; t++) { const v = this.once(r); if (v) return v; } return null; },
        once(r) {
            const dir = r.sign(), c = r.pick(dir > 0 ? POS : NEG), L = readable(r, dir); if (!L) return null;
            const P = cloud(r, { n: r.int(9, 12), m: L.m, b: L.b0, noise: 2 }); if (!P) return null;
            const res = P.map(([x, y]) => y - (L.b0 + L.m * x)); if (res.some((v) => Math.abs(v) < 0.5) || !balanced(P, (x) => L.b0 + L.m * x)) return null;
            const up = res.filter((v) => v > 0).length, dn = P.length - up; if (up === dn || up < 2 || dn < 2) return null;
            const ys = c[2], ans = String(up);
            return { q: "How many points are above the trend line? " + plot(P, c, { line: lineSpec(L.m, L.b0, ys) }), a: ans,
                ch: choices(r, ans, [String(dn) /* counted below */, String(P.length) /* counted every point */, String(up + 1) /* counted one on the edge */], [String(up - 1), String(up + 2)]),
                st: ["Above means higher than the line straight up and down from the point.", "Count only the points over the line."] };
        } },
    { id: "8.19.p04", std: "8.19", lvl: 3, pic: "scatter", name: "Through two points: is it a good line of fit?",
        make(r) { for (let t = 0; t < 6; t++) { const v = this.once(r); if (v) return v; } return null; },
        once(r) {
            const dir = r.sign(), c = r.pick(dir > 0 ? POS : NEG), L = readable(r, dir); if (!L) return null;
            let P = tight(r, { n: r.int(9, 11), m: L.m, b: L.b0 }); if (!P) return null;
            const side = r.sign(), A = P[0], B = P[P.length - 1];   // the line through the two end points, both pushed to one side
            const ya = Math.round(L.b0 + L.m * A[0]) + 2 * side, yb = Math.round(L.b0 + L.m * B[0]) + 2 * side; if ([ya, yb].some((y) => y < 0 || y > 10)) return null;
            P = [[A[0], ya]].concat(P.slice(1, -1), [[B[0], yb]]);
            const m = (yb - ya) / (B[0] - A[0]), res = P.slice(1, -1).map(([x, y]) => y - (ya + m * (x - A[0])));
            if (side > 0 ? res.some((v) => v >= 0) : res.some((v) => v <= 0)) return null;
            const ys = c[2], where = side > 0 ? "below" : "above", other = side > 0 ? "above" : "below";
            const ans = "Disagree: almost all the points are " + where + " it";
            return { q: "Mia says the line is a good fit because it goes through 2 of the points. Do you agree? " + plot(P, c, { line: [[A[0], ya * ys], [B[0], yb * ys]] }), a: ans,
                ch: choices(r, ans, ["Agree: a line of fit goes through two points" /* thinks touching points is the goal */, "Disagree: almost all the points are " + other + " it" /* read the sides backwards */, "Disagree: it must go through every point" /* thinks a fit must be exact */]),
                st: ["A good line of fit does not have to touch any points.", "Count the points above and below the line. A good fit has about the same number on each side."] };
        } },
    { id: "8.19.p05", std: "8.19", lvl: 2, pic: "scatter", name: "Which point is farthest from the trend line?",
        make(r) {
            const dir = r.sign(), c = r.pick(dir > 0 ? POS : NEG), L = readable(r, dir); if (!L) return null;
            let P = tight(r, { n: r.int(9, 11), m: L.m, b: L.b0 }); if (!P) return null;
            const i = r.int(2, P.length - 3), fy = Math.round(L.b0 + L.m * P[i][0]) + r.pick([-4, 4]); if (fy < 0 || fy > 10) return null;
            P = P.map((p, j) => (j === i ? [p[0], fy] : p));
            const d = P.map(([x, y]) => Math.abs(y - (L.b0 + L.m * x))); if (Math.max(...d.filter((_, j) => j !== i)) > Math.min(1.5, d[i] - 2) || !balanced(P.filter((_, j) => j !== i), (x) => L.b0 + L.m * x)) return null;
            const ys = c[2], sc = (p) => pt([p[0], p[1] * ys]), rest = P.filter((_, j) => j !== i), ans = sc(P[i]);
            const hi = rest.reduce((a, p) => (p[1] > a[1] ? p : a)), lo = rest.reduce((a, p) => (p[1] < a[1] ? p : a));
            return { q: "Which point is farthest from the trend line? " + plot(P, c, { line: lineSpec(L.m, L.b0, ys) }), a: ans,
                ch: choices(r, ans, [sc(hi) /* the highest point */, sc(lo) /* the lowest point */, sc(rest[rest.length - 1]) /* the point at the end */], [sc(rest[0]), sc(rest[1])]),
                st: ["Distance from the line is measured straight up or down from each point.", "Look for the point with the biggest gap to the line, not the highest point."] };
        } },
    { id: "8.19.p06", std: "8.19", lvl: 3, pic: "scatter", name: "Which point changes the line of fit the most?",
        make(r) {
            const dir = r.sign(), c = r.pick(dir > 0 ? POS : NEG), L = readable(r, dir); if (!L) return null;
            let P = cloud(r, { n: r.int(9, 10), m: L.m, b: L.b0, xs: r.shuffle([1, 2, 3, 4, 5, 6, 7, 8]).slice(0, r.int(8, 8)) }); if (!P) return null;
            const oy = Math.round(L.b0 + L.m * 10) + (dir > 0 ? -5 : 5); if (oy < 0 || oy > 10) return null;
            P = P.concat([[10, oy]]);
            const base = stats(P).m, shift = P.map((_, j) => Math.abs(stats(P.filter((__, k) => k !== j)).m - base));
            const i = P.length - 1, rest = P.slice(0, -1), sh = shift.slice(0, -1);
            if (shift[i] < 2.5 * Math.max(...sh)) return null;
            const ys = c[2], sc = (p) => pt([p[0], p[1] * ys]), ans = sc(P[i]);
            const hi = rest.reduce((a, p) => (p[1] > a[1] ? p : a)), lo = rest.reduce((a, p) => (p[1] < a[1] ? p : a)), mid = rest[Math.floor(rest.length / 2)];
            return { q: "If one point were removed, which one would change the line of fit the most? " + plot(P, c), a: ans,
                ch: choices(r, ans, [sc(hi) /* the highest point */, sc(lo) /* the lowest point */, sc(mid) /* a point in the middle */], [sc(rest[0]), sc(rest[rest.length - 1])]),
                st: ["Points that follow the pattern barely move the line.", "A point far from the pattern pulls the line toward it, most of all near the end."] };
        } },

    /* ===== 8.20: using a trend line ===== */
    { id: "8.20.p01", std: "8.20", lvl: 1, pic: "scatter", name: "Predict with the trend line",
        make(r) {
            const dir = r.sign(), c = r.pick(dir > 0 ? POS : NEG), L = readable(r, dir); if (!L) return null;
            const P = tight(r, { n: r.int(9, 11), m: L.m, b: L.b0 }); if (!P) return null;
            const ys = c[2], at = (x) => R2((L.b0 + L.m * x) * ys), k = r.int(2, 9), v = at(k);
            if (v < 0 || v > 10 * ys || !Number.isInteger(v) || (L.m * k) % 1) return null;
            const dot = P.find(([x]) => x === k), ans = S(v);
            return { q: "Use the trend line to predict the " + nm(c[1]) + " when the " + nm(c[0]) + " is " + k + ". " + plot(P, c, { line: lineSpec(L.m, L.b0, ys) }), a: ans,
                ch: choices(r, ans, [S(at(k + 1)) /* read one square to the right */, dot && dot[1] * ys !== v ? S(dot[1] * ys) /* read a data point, not the line */ : null, S(R2(L.m * k * ys)) /* forgot where the line starts */], [S(at(k - 1)), S(at(0))]),
                st: ["Find " + k + " on the x-axis and go straight up to the line.", "Read across to the y-axis: the line's value is the prediction, not a dot's."] };
        } },
    { id: "8.20.p02", std: "8.20", lvl: 2, pic: "scatter", name: "What does the slope of the trend line mean?",
        make(r) {
            const dir = r.sign(), c = r.pick(dir > 0 ? POS : NEG), L = readable(r, dir); if (!L) return null;
            const P = tight(r, { n: r.int(9, 11), m: L.m, b: L.b0 }); if (!P) return null;
            const ys = c[2], s = F(L.m * 2 * ys, 2), B = F(L.b0 * ys), u = c[4];
            if (L.b0 === 0 || Math.abs(s.n) === s.d) return null;
            const val = (f) => Math.abs(f.n) / f.d, say = (f, d) => "Goes " + d + " about " + frac(F(Math.abs(f.n), f.d)) + " " + unit(u, val(f)) + " for each " + c[3];
            const D = dir > 0 ? "up" : "down", O = dir > 0 ? "down" : "up", ans = say(s, D);
            return { q: "What does the slope of the trend line mean? " + plot(P, c, { line: lineSpec(L.m, L.b0, ys) }), a: ans,
                ch: choices(r, ans, [say(F(s.d, s.n), D) /* run over rise */, say(B, D) /* used the y-intercept */, say(s, O) /* the wrong direction */]),
                st: ["Slope = rise ÷ run: how much y changes for each 1 across.", "Use two points where the line crosses grid corners. A line going down to the right means y goes down."] };
        } },
    { id: "8.20.p03", std: "8.20", lvl: 2, pic: "scatter", name: "What does the y-intercept mean?",
        make(r) {
            const dir = r.sign(), c = r.pick(dir > 0 ? POS : NEG), L = readable(r, dir); if (!L) return null;
            const P = tight(r, { n: r.int(9, 11), m: L.m, b: L.b0 }); if (!P) return null;
            const ys = c[2], B = L.b0 * ys, s = R2(Math.abs(L.m) * ys); if (B === 0 || B === s || !Number.isInteger(s)) return null;
            const X = nm(c[0]), Y = nm(c[1]), cap = (t) => t[0].toUpperCase() + t.slice(1), say = (a, b, v) => "When " + a + " is 0, " + b + " is about " + S(v);
            const ans = say(X, Y, B);
            return { q: "What does the y-intercept of the trend line mean? " + plot(P, c, { line: lineSpec(L.m, L.b0, ys) }), a: ans,
                ch: choices(r, ans, [say(X, Y, s) /* used the slope */, say(Y, X, B) /* switched x and y */, cap(Y) + " changes about " + S(B) + " for each " + c[3] /* called the start a rate */]),
                st: ["The y-intercept is where the line crosses the y-axis, where x is 0.", "Say it in words: when the x-quantity is 0, the y-quantity is that value."] };
        } },
    { id: "8.20.p04", std: "8.20", lvl: 1, pic: "scatter", name: "What is the equation of the trend line?",
        make(r) {
            const dir = r.sign(), c = r.pick(dir > 0 ? POS : NEG), L = readable(r, dir); if (!L) return null;
            const P = tight(r, { n: r.int(9, 11), m: L.m, b: L.b0 }); if (!P) return null;
            const ys = c[2], s = F(L.m * 2 * ys, 2), B = F(L.b0 * ys); if (B.n === 0 || Math.abs(s.n) === s.d) return null;
            const eq = (m, b) => "y = " + lin(m, b), ans = eq(s, B);
            return { q: "What is the equation of the trend line? " + plot(P, c, { line: lineSpec(L.m, L.b0, ys) }), a: ans,
                ch: choices(r, ans, [eq(F(s.d, s.n), B) /* run over rise */, eq(B, s) /* slope and intercept switched */, eq(s, F(-B.n)) /* intercept with the wrong sign */], [eq(F(-s.n, s.d), B)]),
                st: ["b is where the line crosses the y-axis.", "m is rise ÷ run between two grid corners on the line (negative if it goes down)."] };
        } },
    { id: "8.20.p05", std: "8.20", lvl: 3, pic: "scatter", name: "Which prediction is least reliable?",
        make(r) {
            const dir = r.sign(), c = r.pick(dir > 0 ? POS : NEG), L = readable(r, dir); if (!L) return null;
            const P = tight(r, { n: r.int(9, 10), m: L.m, b: L.b0 }); if (!P) return null;
            const lo = P[0][0], hi = P[P.length - 1][0], ins = r.shuffle([...new Set(P.map((p) => p[0]))].filter((x) => x > lo && x < hi)).slice(0, 4);
            if (ins.length < 4) return null;
            const far = r.pick([20, 25, 30, 40]), say = (x) => "When the " + nm(c[0]) + " is " + x, ans = say(far);
            return { q: "Which prediction from the trend line would be the least reliable? " + plot(P, c, { line: lineSpec(L.m, L.b0, c[2]) }), a: ans,
                ch: choices(r, ans, ins.map(say) /* inside the data: the line is checked there */),
                st: ["A trend line is only checked where there is data.", "Far beyond the data, the pattern may not keep going."] };
        } },
    { id: "8.20.p06", std: "8.20", lvl: 2, pic: "scatter", name: "How far is a data point from the prediction?",
        make(r) {
            const dir = r.sign(), c = r.pick(dir > 0 ? POS : NEG), L = readable(r, dir); if (!L) return null;
            const P = cloud(r, { n: r.int(9, 11), m: L.m, b: L.b0, noise: 2 }); if (!P || !balanced(P, (x) => L.b0 + L.m * x)) return null;
            const ys = c[2], k = r.int(2, 9), dot = P.find(([x]) => x === k); if (!dot) return null;
            const d = R2((dot[1] - (L.b0 + L.m * k)) * ys), u = c[4]; if (!Number.isInteger(d) || Math.abs(d) < ys) return null;
            const say = (v, w) => S(v) + " " + unit(u, v) + " " + w + " the prediction", ans = say(Math.abs(d), d > 0 ? "above" : "below");
            return { q: "Look at the data point at x = " + k + ". How does it compare with the trend line's prediction? " + plot(P, c, { line: lineSpec(L.m, L.b0, ys) }), a: ans,
                ch: choices(r, ans, [say(Math.abs(d), d > 0 ? "below" : "above") /* backwards */, say(dot[1] * ys, d > 0 ? "above" : "below") /* gave the point's own value */, say(Math.abs(d) + ys, d > 0 ? "above" : "below") /* miscounted a square */], [say(R2((L.b0 + L.m * k) * ys), "above")]),
                st: ["Find the line's value at x = " + k + " and the dot's value there.", "Subtract: dot − line. Positive means the dot is above the prediction."] };
        } },

    /* ===== 8.21: two-way tables ===== */
    { id: "8.21.p01", std: "8.21", lvl: 1, pic: "table", name: "Read a two-way table",
        make(r) {
            const ctx = r.pick(TW), cells = grid2(r, () => true); if (!cells) return null;
            const i = r.int(0, 1), j = r.int(0, 1), v = cells[i][j];
            const ans = String(v), rowT = cells[i][0] + cells[i][1], colT = cells[0][j] + cells[1][j];
            return { q: "How many students in " + ctx[0][i] + " chose " + ctx[1][j] + "? " + twTable(ctx, cells), a: ans,
                ch: choices(r, ans, [String(rowT) /* the row total */, String(colT) /* the column total */, String(cells[i][1 - j]) /* the other choice */], [String(cells[1 - i][j]), String(rowT + colT)]),
                st: ["Find the row for " + ctx[0][i] + ".", "Go across to the " + ctx[1][j] + " column. That one cell is the answer."] };
        } },
    { id: "8.21.p02", std: "8.21", lvl: 2, pic: "table", name: "What percent of a row? (relative frequency)",
        make(r) {
            const ctx = r.pick(TW), i = r.int(0, 1), j = r.int(0, 1);
            const cells = grid2(r, (C) => pctOK(C[i][j], C[i][0] + C[i][1]) && C[0][j] + C[1][j] !== C[i][0] + C[i][1]); if (!cells) return null;
            const v = cells[i][j], rowT = cells[i][0] + cells[i][1], colT = cells[0][j] + cells[1][j], n = rowT + cells[1 - i][0] + cells[1 - i][1];
            const p = (x) => S(x) + "%", ans = p(P100(v, rowT));
            return { q: "What percent of the students in " + ctx[0][i] + " chose " + ctx[1][j] + "? " + twTable(ctx, cells), a: ans,
                ch: choices(r, ans, [pctOK(v, colT) ? p(P100(v, colT)) : null /* divided by the column total */, pctOK(v, n) ? p(P100(v, n)) : null /* divided by everyone */, p(v) /* wrote the count as a percent */, p(100 - P100(v, rowT)) /* the other choice's percent */],
                    [p(P100(v, rowT) > 50 ? P100(v, rowT) - 10 : P100(v, rowT) + 10), p(P100(v, rowT) > 50 ? P100(v, rowT) - 20 : P100(v, rowT) + 20)]),
                st: ["The question is about " + ctx[0][i] + " only, so divide by that row's total.", "Percent = part ÷ row total × 100."] };
        } },
    { id: "8.21.p03", std: "8.21", lvl: 2, pic: "table", name: "What percent of a column?",
        make(r) {
            const ctx = r.pick(TW), i = r.int(0, 1), j = r.int(0, 1);
            const cells = grid2(r, (C) => pctOK(C[i][j], C[0][j] + C[1][j]) && C[0][j] + C[1][j] !== C[i][0] + C[i][1]); if (!cells) return null;
            const v = cells[i][j], rowT = cells[i][0] + cells[i][1], colT = cells[0][j] + cells[1][j];
            const p = (x) => S(x) + "%", ans = p(P100(v, colT));
            return { q: "Of the students who chose " + ctx[1][j] + ", what percent are in " + ctx[0][i] + "? " + twTable(ctx, cells), a: ans,
                ch: choices(r, ans, [pctOK(v, rowT) ? p(P100(v, rowT)) : null /* divided by the row total */, p(100 - P100(v, colT)) /* the other group */, p(v) /* the count as a percent */], [p(P100(v, colT) > 50 ? P100(v, colT) - 10 : P100(v, colT) + 10), p(P100(v, colT) > 50 ? P100(v, colT) - 20 : P100(v, colT) + 20)]),
                st: ["The question starts with everyone who chose " + ctx[1][j] + ": that column's total is the whole.", "Percent = part ÷ column total × 100."] };
        } },
    { id: "8.21.p04", std: "8.21", lvl: 3, pic: "table", name: "Is there an association? Compare row percents",
        make(r) {
            const ctx = r.pick(TW), j = r.int(0, 1), yes = r.next() < 0.5;
            const cells = grid2(r, (C) => {
                const T = [C[0][0] + C[0][1], C[1][0] + C[1][1]]; if (T[0] === T[1] || !pctOK(C[0][j], T[0]) || !pctOK(C[1][j], T[1])) return false;
                const d = Math.abs(P100(C[0][j], T[0]) - P100(C[1][j], T[1]));
                return yes ? d >= 25 : d <= 5 && C[0][j] !== C[1][j];
            }); if (!cells) return null;
            const [g1, g2] = ctx[0], col = ctx[1][j], k1 = cells[0][j], k2 = cells[1][j], p1 = P100(k1, k1 + cells[0][1 - j]), p2 = P100(k2, k2 + cells[1][1 - j]);
            const A = (a, b) => "Association: " + S(a) + "% of " + g1 + " vs " + S(b) + "% of " + g2, N = (a, b) => "No association: " + S(a) + "% and " + S(b) + "% are close";
            const ans = yes ? A(p1, p2) : N(p1, p2);
            const wrong = yes ? [N(k1, k2) /* compared counts as if they were percents */, A(p2, p1) /* percents matched to the wrong group */, pctOK(k1, k1 + k2) && pctOK(k2, k1 + k2) ? A(P100(k1, k1 + k2), P100(k2, k1 + k2)) : null /* divided by the column total */, A(k1, k2) /* counts written as percents */]
                : ["Association: more of " + (k1 > k2 ? g1 : g2) + " chose " + col /* raw counts with different group sizes */, A(p1, p2) /* any difference called an association */, A(k1, k2) /* counts written as percents */];
            return { q: "Is there an association between the group and choosing " + col + "? " + twTable(ctx, cells), a: ans,
                ch: choices(r, ans, wrong), st: ["The groups are different sizes, so compare percents, not counts.", "Find the percent of each row that chose " + col + ". 20 points or more apart means an association; 5 points or less apart means none."] };
        } },
    { id: "8.21.p05", std: "8.21", lvl: 1, pic: "table", name: "Find the missing number in a two-way table",
        make(r) {
            const ctx = r.pick(TW), cells = grid2(r, () => true); if (!cells) return null;
            const i = r.int(0, 1), j = r.int(0, 1), v = cells[i][j], rowT = cells[i][0] + cells[i][1], n = rowT + cells[1 - i][0] + cells[1 - i][1];
            const ans = String(v);
            return { q: "What number belongs in the ? cell? " + twTable(ctx, cells, [i, j]), a: ans,
                ch: choices(r, ans, [String(rowT + cells[i][1 - j]) /* added instead of subtracting */, String(n - cells[i][1 - j]) /* subtracted from the grand total */, String(cells[1 - i][j]) /* copied the cell below or above */], [String(v + 10), String(Math.abs(v - 5))]),
                st: ["Each row adds up to its Total.", "Missing cell = row total − the other cell in that row. Check it with the column total."] };
        } },
    { id: "8.21.p06", std: "8.21", lvl: 3, pic: "table", name: "Find the mistake: the wrong total for a percent",
        make(r) {
            const ctx = r.pick(TW), i = r.int(0, 1), j = r.int(0, 1);
            const cells = grid2(r, (C) => { const rt = C[i][0] + C[i][1], ct = C[0][j] + C[1][j]; return rt !== ct && pctOK(C[i][j], rt) && pctOK(C[i][j], ct); }); if (!cells) return null;
            const v = cells[i][j], rowT = cells[i][0] + cells[i][1], colT = cells[0][j] + cells[1][j], wr = P100(v, rowT), rt = P100(v, colT), g = ctx[0][i], col = ctx[1][j];
            const ans = "She used the " + g + " total. It should be " + S(rt) + "%.";
            return { q: "Zoe says " + S(wr) + "% of the students who chose " + col + " are in " + g + ". What is her mistake? " + twTable(ctx, cells), a: ans,
                ch: choices(r, ans, ["Nothing. " + S(wr) + "% is right." /* row and column percents look alike */, "She used the " + g + " total. It should be " + S(100 - wr) + "%." /* found the other cell's percent */,
                    "She used the " + col + " total. It should be " + S(100 - rt) + "%." /* the other group */], ["She used the " + g + " total. It should be " + S(rt > 50 ? rt - 10 : rt + 10) + "%."]),
                st: ["\"Of the students who chose " + col + "\" means the " + col + " column is the whole.", "Divide the cell by the column total, not the row total."] };
        } },
];
