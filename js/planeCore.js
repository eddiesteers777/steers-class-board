/* ==========================================
   Anchor Board — Plane explorer (Math tools, "plane"): the model only (no DOM, no Firebase).
   Dec 15 (Eddie, from MapTap's Explore globe: "you click and it tells you exactly where that is"): tap anywhere on a
   −10..10 coordinate plane and the panel says exactly what is there.

     Explore      one point: where it is (quadrant or axis), its exact distance from the origin, its reflections
     Two points   the distance between them (the Pythagorean theorem as a right triangle), the slope, the midpoint
     Find it      the board names a point; a tap shows how far off and names a sign flip or a swap. Nothing is
                  scored per student and nothing about a student is saved.
     Line layer   y = mx + b typed by the teacher; a tapped point is on, above or below it, with the check written out

   Points snap to whole numbers or to halves. Every value is exact: coordinates are kept as numbers that are whole or
   halves, and all the arithmetic is done in fractions [num, den], so a root is shown simplified (√50 = 5√2) and only
   the decimal next to it is rounded. The state is S.tools.mt.plane:
     { m: "pt"|"two"|"find", a: [x, y] | null, b: [x, y] | null, sn: 1|2, ln: bool, lm: [n, d], lb: [n, d],
       rf: bool, t: [x, y] | null, hit: n, tries: n, sh: null | a fact drawn on the grid (PL_SHOW) }

   Dec 15, Phase 1 (Eddie: "start building phase 1"): the words and the picture are one thing. Sideways is blue ("x")
   and up-down is pink ("y"), in the drawing and in the numbers (planeRows(...).rich gives each fact in coloured parts).
   A fact can be tapped to draw it on the grid (sh): the squares on the sides, the slope staircase, the midpoint, a
   flip, or where the point is. The fact stays drawn on the board until it is tapped again or the mode changes.
========================================== */

export const PL_R = 10;          // the grid runs −10..10 both ways
export const PL_FIND_R = 8;      // Find it targets stay inside −8..8, clear of the edge labels

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };

/* ---------- fractions ---------- */
export function fr(n, d = 1) { if (!d) return null; if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return [n / g, d / g]; }
const fq = (v) => fr(Math.round(v * 4), 4);                 // a whole, half or quarter number as a fraction
const add = (a, b) => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const sub = (a, b) => fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
const mul = (a, b) => fr(a[0] * b[0], a[1] * b[1]);
const cmp = (a, b) => Math.sign(a[0] * b[1] - b[0] * a[1]);
const MINUS = "−";
/** A number as text with a true minus sign: −3, 2.5, −0.25. */
export function num(v) { const r = Math.round(v * 1e6) / 1e6; return (r < 0 ? MINUS : "") + String(Math.abs(r)); }
/** A fraction as text: "3", "−1/2", "7/4". */
export function frText(f) { if (!f) return ""; const s = f[0] < 0 ? MINUS : ""; return f[1] === 1 ? s + Math.abs(f[0]) : s + Math.abs(f[0]) + "/" + f[1]; }
/** A point as text: (−3, 4). */
export const ptText = (p) => "(" + num(p[0]) + ", " + num(p[1]) + ")";

/* ---------- roots ---------- */
/** √(n/d) exact and as a decimal. text: "5", "5√2", "√13", "√2/2", "3/2". */
export function rootOf(f) {
    const [n, d] = f; if (n <= 0) return { text: "0", dec: 0, whole: true };
    // √(n/d) = √(n·d) / d, then pull out the biggest square
    let inside = n * d, out = 1;
    for (let k = Math.floor(Math.sqrt(inside)); k >= 2; k--) if (inside % (k * k) === 0) { out = k; inside /= k * k; break; }
    const c = fr(out, d), dec = Math.sqrt(n / d);
    if (inside === 1) return { text: num(c[0] / c[1]), dec, whole: true };   // 5, or 2.5 (a half-step point)
    const r = "√" + inside;
    const text = c[1] === 1 ? (c[0] === 1 ? r : c[0] + r) : (c[0] === 1 ? r : c[0] + r) + "/" + c[1];
    return { text, dec, whole: false };
}
const dec2 = (v) => (Math.round(v * 100) / 100).toFixed(2);
/** "√25 = 5", "√50 = 5√2 ≈ 7.07", "√13 ≈ 3.61", "√0.5 = √2/2 ≈ 0.71". */
export function rootLine(f) {
    const r = rootOf(f), inner = "√" + frDec(f);
    if (r.whole) return f[0] === 0 ? "0" : inner + " = " + r.text;
    return inner + (r.text !== inner ? " = " + r.text : "") + " ≈ " + dec2(r.dec);
}
/** A fraction whose denominator is 1, 2 or 4 as an exact decimal: 50, 12.5, 0.25. */
function frDec(f) { return num(f[0] / f[1]); }

/* ---------- where a point is ---------- */
export function where(p) {
    const [x, y] = p;
    if (!x && !y) return "the origin";
    if (!x) return "on the y-axis";
    if (!y) return "on the x-axis";
    return x > 0 ? (y > 0 ? "Quadrant I" : "Quadrant IV") : (y > 0 ? "Quadrant II" : "Quadrant III");
}
const sq = (v) => (v < 0 ? "(" + num(v) + ")²" : num(v) + "²");
/** Distance from a to b: the legs, the squares, the root. */
export function dist(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const d2 = add(mul(fq(dx), fq(dx)), mul(fq(dy), fq(dy)));
    return { dx, dy, d2, root: rootOf(d2), line: rootLine(d2) };
}
/** "√(3² + 4²) = √25 = 5" for the distance from the origin to p. */
export function fromOrigin(p) {
    const d = dist([0, 0], p);
    if (!p[0] && !p[1]) return "0";
    return "√(" + sq(p[0]) + " + " + sq(p[1]) + ") = " + d.line;
}
/** "√(4² + 3²) = √25 = 5" between two points, with the legs as positive lengths. */
export function between(a, b) {
    const d = dist(a, b);
    if (!d.dx && !d.dy) return "0 (the same point)";
    return "√(" + num(Math.abs(d.dx)) + "² + " + num(Math.abs(d.dy)) + "²) = " + d.line;
}
/** Slope from a to b as a fraction, or null for a vertical line. */
export function slopeOf(a, b) {
    const dx = fq(b[0] - a[0]), dy = fq(b[1] - a[1]);
    if (!dx[0]) return null;
    return fr(dy[0] * dx[1], dy[1] * dx[0]);
}
/** "rise 3 / run 4 = 3/4", "rise −2 / run 4 = −1/2", "undefined (a vertical line)". */
export function slopeLine(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    if (!dx && !dy) return "none (the same point)";
    if (!dx) return "undefined (a vertical line)";
    if (!dy) return "0 (a horizontal line)";
    return "rise " + num(dy) + " / run " + num(dx) + " = " + frText(slopeOf(a, b));
}
export function midpoint(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
/** "((−2 + 4) ÷ 2, (1 + 5) ÷ 2) = (1, 3)". */
export function midLine(a, b) {
    const m = midpoint(a, b), pr = (u, v) => "(" + num(u) + " + " + (v < 0 ? "(" + num(v) + ")" : num(v)) + ") ÷ 2";
    return "(" + pr(a[0], b[0]) + ", " + pr(a[1], b[1]) + ") = " + ptText(m);
}
export const reflectX = (p) => [p[0], -p[1] || 0];
export const reflectY = (p) => [-p[0] || 0, p[1]];

/* ---------- the line layer ---------- */
/** y = mx + b as text: "y = 2x − 1", "y = −x", "y = (1/2)x + 3", "y = 4". */
export function lineText(m, b) {
    let s = "y = ";
    if (m[0]) {
        if (m[1] !== 1) s += (m[0] < 0 ? MINUS : "") + "(" + Math.abs(m[0]) + "/" + m[1] + ")x";
        else s += (m[0] === -1 ? MINUS : m[0] === 1 ? "" : num(m[0])) + "x";
        if (b[0]) s += (b[0] < 0 ? " " + MINUS + " " : " + ") + frText([Math.abs(b[0]), b[1]]);
    } else s += frText(b);
    return s;
}
/** Is p on, above or below y = mx + b? With the check written out. */
export function lineSide(p, m, b) {
    const [x, y] = p, yl = add(mul(m, fq(x)), b), c = cmp(fq(y), yl);
    const xs = x < 0 ? "(" + num(x) + ")" : num(x);
    const mx = m[0] === 0 ? "" : m[1] !== 1 ? "(" + frText(m) + ")(" + num(x) + ")" : m[0] === 1 ? xs : m[0] === -1 ? MINUS + "(" + num(x) + ")" : num(m[0]) + "(" + num(x) + ")";
    const bt = !b[0] ? "" : (mx ? (b[0] < 0 ? " " + MINUS + " " : " + ") + frText([Math.abs(b[0]), b[1]]) : frText(b));
    const work = (mx || bt ? (mx + bt) : "0") + " = " + frText(yl);
    return { side: c === 0 ? "on" : c > 0 ? "above" : "below", y: yl, work,
        text: c === 0 ? "on the line: " + work : (c > 0 ? "above" : "below") + " the line (the line is at y = " + frText(yl) + " here)" };
}
/** "y = 2x − 1", "y=-x+4", "y = 1/2x - 3", "y = (2/3)x + 1", "y = -0.5x", "y = 3", "2x + 1" → { m, b } or { err }. */
export function parseLine(str) {
    let t = String(str || "").toLowerCase().replace(/[−–—]/g, "-").replace(/\s+/g, "").replace(/^y=/, "");
    if (!t) return { err: "Type a line like y = 2x − 1." };
    if (t.length > 30) return { err: "That's too long. Try y = mx + b." };
    const numF = (s) => {
        if (s === "" || s === "+") return [1, 1];
        if (s === "-") return [-1, 1];
        s = s.replace(/^\((.*)\)$/, "$1").replace(/^([+-]?)\((.*)\)$/, "$1$2");
        let m = s.match(/^([+-]?)(\d+)\/(\d+)$/);
        if (m) { const d = +m[3]; if (!d) return null; return fr((m[1] === "-" ? -1 : 1) * +m[2], d); }
        m = s.match(/^([+-]?)(\d*)\.?(\d*)$/);
        if (m && (m[2] || m[3])) { const dp = m[3].length; if (dp > 2) return null; const n = +(m[2] || "0") * 10 ** dp + +(m[3] || "0"); return fr((m[1] === "-" ? -1 : 1) * n, 10 ** dp); }
        return null;
    };
    const terms = t.match(/[+-]?[^+-]+/g); if (!terms) return { err: "Type a line like y = 2x − 1." };
    let m = [0, 1], b = [0, 1], seenX = false, seenB = false;
    for (const raw of terms) {
        if (raw.includes("x")) {
            if (seenX || !/x$/.test(raw) || (raw.match(/x/g) || []).length > 1) return { err: "Use one x term, like 3x or −(1/2)x." };
            const c = numF(raw.slice(0, -1).replace(/\*$/, "")); if (!c) return { err: "I couldn't read the slope. Try 2x, −x or (1/2)x." };
            m = c; seenX = true;
        } else {
            if (seenB) return { err: "Use one number for b, like + 3." };
            const c = numF(raw); if (!c) return { err: "I couldn't read b. Try + 3 or − 1/2." };
            b = c; seenB = true;
        }
    }
    if (Math.abs(m[0] / m[1]) > 20 || Math.abs(b[0] / b[1]) > 50) return { err: "Keep the slope and b small enough to fit the grid." };
    return { m, b };
}

/* ---------- Find it ---------- */
/** A target point: whole numbers (or halves) inside −8..8, never the origin. */
export function findTarget(sn, rnd = Math.random, not) {
    const step = sn === 2 ? 0.5 : 1, n = Math.round(PL_FIND_R / step);
    for (let i = 0; i < 50; i++) {
        const x = (Math.floor(rnd() * (2 * n + 1)) - n) * step, y = (Math.floor(rnd() * (2 * n + 1)) - n) * step;
        if (!x && !y) continue;
        if (not && not[0] === x && not[1] === y) continue;
        return [x || 0, y || 0];
    }
    return [3, -4];
}
/** How a tap compares with the target: exact, how far off, and the common slip if it is one. */
export function judge(t, a) {
    const exact = t[0] === a[0] && t[1] === a[1], d = dist(a, t);
    let slip = "";
    if (!exact) {
        if (a[0] === t[1] && a[1] === t[0]) slip = "x and y are swapped: x comes first.";
        else if (t[0] && t[1] && a[0] === -t[0] && a[1] === -t[1]) slip = "Both signs are flipped.";
        else if (t[0] && a[0] === -t[0] && a[1] === t[1]) slip = "Check the sign of x: " + (t[0] < 0 ? "negative x goes left." : "positive x goes right.");
        else if (t[1] && a[1] === -t[1] && a[0] === t[0]) slip = "Check the sign of y: " + (t[1] < 0 ? "negative y goes down." : "positive y goes up.");
    }
    return { exact, d, slip, off: exact ? "" : "Off by " + between(a, t) + " units" };
}

/* ---------- state ---------- */
export function planeDefault() { return { m: "pt", a: [3, 4], b: null, sn: 1, ln: false, lm: [2, 1], lb: [-1, 1], rf: false, t: null, hit: 0, tries: 0, sh: null }; }
/** The facts that can be drawn on the grid, in each mode. */
export const PL_SHOW = { pt: ["where", "o", "fx", "fy"], two: ["dist", "slope", "mid"], find: [] };
/** Snap a tapped spot to the grid: whole numbers, or halves when sn is 2. */
export function snap(v, sn) { const s = sn === 2 ? 2 : 1; return (Math.round(clamp(+v || 0, -PL_R, PL_R) * s) / s) || 0; }
const okPt = (p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(+v) && Math.abs(+v) <= PL_R && Number.isInteger(+v * 2));
const okFr = (f, lim) => Array.isArray(f) && f.length === 2 && Number.isInteger(f[0]) && Number.isInteger(f[1]) && f[1] > 0 && f[1] <= 100 && Math.abs(f[0] / f[1]) <= lim;
export function cleanPlane(o) {
    const d = planeDefault(); if (!o || typeof o !== "object") return d;
    const n = (v, hi) => { const x = Math.round(+v); return Number.isFinite(x) && x >= 0 && x <= hi ? x : 0; };
    return {
        m: ["pt", "two", "find"].includes(o.m) ? o.m : d.m,
        a: o.a === null ? null : okPt(o.a) ? o.a.map(Number) : d.a,
        b: okPt(o.b) ? o.b.map(Number) : null,
        sn: o.sn === 2 ? 2 : 1,
        ln: !!o.ln,
        lm: okFr(o.lm, 20) ? fr(o.lm[0], o.lm[1]) : d.lm,
        lb: okFr(o.lb, 50) ? fr(o.lb[0], o.lb[1]) : d.lb,
        rf: !!o.rf,
        t: okPt(o.t) ? o.t.map(Number) : null,
        hit: n(o.hit, 9999), tries: n(o.tries, 9999),
        sh: (PL_SHOW[o.m] || []).includes(o.sh) ? o.sh : null,
    };
}
/** Tap a fact: draw it on the grid, or tap it again to take it off. */
export function planeShow(P, key) {
    if (!(PL_SHOW[P.m] || []).includes(key)) return false;
    P.sh = P.sh === key ? null : key;
    return true;
}
/** A tap at (x, y), already snapped: what it does in each mode. */
export function planeTap(P, x, y) {
    const q = [x, y];
    if (P.m === "pt") { P.a = q; P.b = null; return true; }
    if (P.m === "two") { if (!P.a || P.b) { P.a = q; P.b = null; P.sh = null; } else P.b = q; return true; }
    if (!P.t) return false;
    P.a = q; P.tries++; if (q[0] === P.t[0] && q[1] === P.t[1]) P.hit++;
    return true;
}
export function planeMode(P, m, rnd = Math.random) {
    if (P.m === m) return false;
    P.m = m; P.b = null; P.sh = null;
    if (m === "find") { P.t = findTarget(P.sn, rnd); P.a = null; }
    else if (!P.a) P.a = [3, 4];
    return true;
}
export function planeNext(P, rnd = Math.random) { P.t = findTarget(P.sn, rnd, P.t); P.a = null; }

/* ---------- the words in colour (Phase 1) ----------
   A fact as parts: [text] or [text, "x"] (sideways, blue) or [text, "y"] (up-down, pink). Joined, the parts are
   exactly the plain text the rows give. */
const PX_ = (t) => [t, "x"], PY_ = (t) => [t, "y"];
const sqDec = (v) => frDec(mul(fq(v), fq(v)));   // 1.5 → "2.25", exactly
export function fromOriginParts(p) {
    if (!p[0] && !p[1]) return [["0"]];
    return [["√("], PX_(sq(p[0])), [" + "], PY_(sq(p[1])), [") = " + dist([0, 0], p).line]];
}
export function betweenParts(a, b) {
    const d = dist(a, b);
    if (!d.dx && !d.dy) return [["0 (the same point)"]];
    return [["√("], PX_(num(Math.abs(d.dx)) + "²"), [" + "], PY_(num(Math.abs(d.dy)) + "²"), [") = " + d.line]];
}
export function slopeParts(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    if (!dx || !dy) return [[slopeLine(a, b)]];
    return [PY_("rise " + num(dy)), [" / "], PX_("run " + num(dx)), [" = " + frText(slopeOf(a, b))]];
}
/** The slope staircase from a to b: each step is the slope in lowest terms (run, rise), n steps. A step that would
    overshoot (a half-step point) is one step of the whole run and rise. Null for a flat or vertical line. */
export function stepsOf(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    if (!dx || !dy) return null;
    const m = slopeOf(a, b), run = Math.sign(dx) * m[1], rise = Math.sign(dx) * m[0], n = dx / run;
    return Number.isInteger(n) && n >= 1 ? { run, rise, n } : { run: dx, rise: dy, n: 1 };
}
/** The line under a fact that is drawn on the grid: what the drawing shows, in words. */
export function showExtra(P, key) {
    const a = P.a, b = P.b;
    if (key === "where") {
        const [x, y] = a;
        return [PX_(x ? "x is " + (x > 0 ? "positive, so right" : "negative, so left") : "x is 0"), [", "], PY_(y ? "y is " + (y > 0 ? "positive, so up" : "negative, so down") : "y is 0")];
    }
    if (key === "o") return a[0] && a[1] ? [["Squares: "], PX_(sqDec(a[0])), [" + "], PY_(sqDec(a[1])), [" = " + frDec(dist([0, 0], a).d2)]] : [["On an axis, the distance is just the other number."]];
    if (key === "fx") return [["Same x, opposite y: (x, y) → (x, −y)"]];
    if (key === "fy") return [["Opposite x, same y: (x, y) → (−x, y)"]];
    if (key === "dist") {
        const d = dist(a, b);
        return d.dx && d.dy ? [["Squares: "], PX_(sqDec(d.dx)), [" + "], PY_(sqDec(d.dy)), [" = " + frDec(d.d2)]] : [["A flat or straight-up segment: the distance is the one difference."]];
    }
    if (key === "slope") {
        const st = stepsOf(a, b);
        return st ? [["Each step: "], PX_("run " + num(st.run)), [", "], PY_("rise " + num(st.rise)), ["; " + st.n + (st.n === 1 ? " step" : " steps") + " from A to B"]] : [["No staircase: the line is flat or straight up."]];
    }
    if (key === "mid") return [["Halfway along: the average of the x's and the average of the y's"]];
    return null;
}

/* ---------- what the panel says ---------- */
/** The big line and the rows under it: { big, rows: [[label, text]], tone }. */
export function planeRows(P) {
    if (P.m === "find") {
        if (!P.t) return { big: "Find it", rows: [["", "Tap Next point."]], tone: "" };
        if (!P.a) return { big: "Find " + ptText(P.t), rows: [["", "Tap that point on the grid."]], tone: "" };
        const j = judge(P.t, P.a), rows = [["You tapped", ptText(P.a)]];
        if (!j.exact) { rows.push(["Off by", between(P.a, P.t) + " units"]); if (j.slip) rows.push(["Look again", j.slip]); }
        return { big: j.exact ? "Spot on! " + ptText(P.t) : "Find " + ptText(P.t), rows, tone: j.exact ? "green" : "amber" };
    }
    if (!P.a) return { big: "Tap a point", rows: [], tone: "" };
    if (P.m === "two") {
        if (!P.b) return { big: "A " + ptText(P.a), rows: [["", "Tap a second point, B."]], tone: "" };
        const rows = [["Distance", between(P.a, P.b)], ["Slope", slopeLine(P.a, P.b)], ["Midpoint", midLine(P.a, P.b)]];
        const rich = [rich1(P, "dist", betweenParts(P.a, P.b)), rich1(P, "slope", slopeParts(P.a, P.b)), rich1(P, "mid", [[rows[2][1]]])];
        return { big: "A " + ptText(P.a) + " to B " + ptText(P.b), rows, rich, tone: "" };
    }
    const rows = [["Where", where(P.a)], ["From (0, 0)", fromOrigin(P.a)]], rich = [rich1(P, "where", [[rows[0][1]]]), rich1(P, "o", fromOriginParts(P.a))];
    if (P.rf) {
        rows.push(["Flip over x-axis", ptText(reflectX(P.a))]); rows.push(["Flip over y-axis", ptText(reflectY(P.a))]);
        rich.push(rich1(P, "fx", [[rows[2][1]]]), rich1(P, "fy", [[rows[3][1]]]));
    }
    if (P.ln) { rows.push([lineText(P.lm, P.lb), lineSide(P.a, P.lm, P.lb).text]); rich.push(null); }
    return { big: ptText(P.a), rows, rich, tone: "" };
}
/** One fact that can be tapped: its key, its coloured parts, and (when it is drawn) the line under it. */
function rich1(P, key, parts) { return { key, parts, on: P.sh === key, extra: P.sh === key ? showExtra(P, key) : null }; }
/** What the panel's chip says when it is minimized. */
export function planeChip(P) {
    if (P.m === "find") return P.t ? "Find " + ptText(P.t) : "Find it";
    if (P.m === "two" && P.a && P.b) return ptText(P.a) + " to " + ptText(P.b);
    return P.a ? ptText(P.a) : "Plane explorer";
}
