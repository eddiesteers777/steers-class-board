/* ==========================================
   Anchor Board — Plane explorer (Math tools, "plane"): the model only (no DOM, no Firebase).
   Dec 15 (Eddie, from MapTap's Explore globe: "you click and it tells you exactly where that is"): tap anywhere on a
   −10..10 coordinate plane and the panel says exactly what is there.

     Explore      one map: every tap drops a lettered pin (A to L) that stays. Tap pins to pick one, two or three and
                  the side describes what is picked. One pin: where it is, its exact distance from the origin, its flips.
                  Two pins: the distance (the Pythagorean theorem as a right triangle), the slope, the midpoint and the line
                  through them. Three pins: the sides and whether it is a right triangle (the converse).
     Moves        the picked pins flipped, turned 90° or slid, with the rule, a table, and every length kept the same
     Find it      the board names a point; a tap shows how far off and names a sign flip or a swap. Nothing is
                  scored per student and nothing about a student is saved.
     Line layer   y = mx + b typed by the teacher; a picked pin is on, above or below it, with the check written out

   Points snap to whole numbers or to halves. Every value is exact: coordinates are kept as numbers that are whole or
   halves, and all the arithmetic is done in fractions [num, den], so a root is shown simplified (√50 = 5√2) and only
   the decimal next to it is rounded. The state is S.tools.mt.plane:
     { m: "map"|"find", pins: [{ id: "A".."L", x, y }] (12 at most, one per spot), sel: [ids] (picked, 3 at most, in
       order), last: [x, y] | null (the last spot tapped), sn: 1|2, ln: bool, lm: [n, d], lb: [n, d],
       t: [x, y] | null (the point to find), a: [x, y] | null (the Find it tap), hit: n, tries: n,
       sh: null | a fact drawn on the grid (PL_SHOW), mv: null | "fx"|"fy"|"turn"|"slide", sl: [right, up] }
   A state saved before Phase 2 ({ m: "pt"|"two", a, b, rf }) is read as pins A and B, picked (cleanPlane).

   Dec 15, Phase 1 (Eddie: "start building phase 1"): the words and the picture are one thing. Sideways is blue ("x")
   and up-down is pink ("y"), in the drawing and in the numbers (planeRows(...).rich gives each fact in coloured parts).
   A fact can be tapped to draw it on the grid (sh): the squares on the sides, the slope staircase, the midpoint, a
   flip, or where the point is. The fact stays drawn on the board until it is tapped again or the picks change.
   Dec 15, Phase 2 (Eddie: "start building phase 2"): one map where every pin stays and connects to the others.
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
export const PL_LET = "ABCDEFGHIJKL".split("");
export const PL_MAX = PL_LET.length;          // 12 pins at most
export const PL_MV = ["fx", "fy", "turn", "slide"];
export function planeDefault() {
    return { m: "map", pins: [{ id: "A", x: 3, y: 4 }], sel: ["A"], last: [3, 4], sn: 1, ln: false, lm: [2, 1], lb: [-1, 1], t: null, a: null, hit: 0, tries: 0, sh: null, mv: null, sl: [3, -2] };
}
/** The facts that can be drawn on the grid, by how many pins are picked. */
export const PL_SHOW = { 1: ["where", "o", "fx", "fy"], 2: ["dist", "slope", "mid", "line"], 3: ["s0", "s1", "s2", "right"] };
const xy = (q) => [q.x, q.y];
export const pinAt = (P, x, y) => P.pins.find((q) => q.x === x && q.y === y) || null;
/** The picked pins, in the order they were picked. */
export const picked = (P) => (P.m === "map" ? P.sel.map((id) => P.pins.find((q) => q.id === id)).filter(Boolean) : []);
export const showKeys = (P) => PL_SHOW[picked(P).length] || [];
const nextId = (P) => PL_LET.find((l) => !P.pins.some((q) => q.id === l));
const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
/** Snap a tapped spot to the grid: whole numbers, or halves when sn is 2. */
export function snap(v, sn) { const s = sn === 2 ? 2 : 1; return (Math.round(clamp(+v || 0, -PL_R, PL_R) * s) / s) || 0; }
const okPt = (p) => Array.isArray(p) && p.length === 2 && p.every((v) => v !== null && v !== "" && Number.isFinite(+v) && Math.abs(+v) <= PL_R && Number.isInteger(+v * 2));
const okFr = (f, lim) => Array.isArray(f) && f.length === 2 && Number.isInteger(f[0]) && Number.isInteger(f[1]) && f[1] > 0 && f[1] <= 100 && Math.abs(f[0] / f[1]) <= lim;
const pt = (p) => p.map((v) => +v || 0);
const inGrid = (p) => Math.abs(p[0]) <= PL_R && Math.abs(p[1]) <= PL_R;
/** A saved state made safe to draw. Running it twice gives the same state. A state from before Phase 2 becomes pins. */
export function cleanPlane(o) {
    const d = planeDefault(); if (!o || typeof o !== "object") return d;
    const n = (v, hi) => { const x = Math.round(+v); return Number.isFinite(x) && x >= 0 && x <= hi ? x : 0; };
    const m = o.m === "find" ? "find" : "map";
    let pins = [], sel = [], last = null;
    if (Array.isArray(o.pins)) {
        for (const q of o.pins) {
            if (pins.length >= PL_MAX) break;
            if (!q || typeof q !== "object" || !PL_LET.includes(q.id) || !okPt([q.x, q.y])) continue;
            const [x, y] = pt([q.x, q.y]);
            if (pins.some((u) => u.id === q.id || (u.x === x && u.y === y))) continue;
            pins.push({ id: q.id, x, y });
        }
        sel = (Array.isArray(o.sel) ? o.sel : []).filter((id, i, all) => all.indexOf(id) === i && pins.some((u) => u.id === id)).slice(-3);
        last = okPt(o.last) ? pt(o.last) : null;
    } else if (o.m === "find") ({ pins, sel, last } = d);   // before Phase 2, Find it kept only the tap
    else {   // before Phase 2: the point, and the second point, become pins A and B, picked
        const a = o.a === null ? null : okPt(o.a) ? pt(o.a) : [3, 4], b = a && okPt(o.b) ? pt(o.b) : null;
        if (a) { pins.push({ id: "A", x: a[0], y: a[1] }); sel.push("A"); last = a; }
        if (b && (b[0] !== a[0] || b[1] !== a[1])) { pins.push({ id: "B", x: b[0], y: b[1] }); sel.push("B"); last = b; }
    }
    const keys = m === "map" ? PL_SHOW[sel.length] || [] : [];
    const okSl = Array.isArray(o.sl) && o.sl.length === 2 && o.sl.every((v) => Number.isInteger(v) && Math.abs(v) <= PL_R);
    return {
        m, pins, sel, last,
        sn: o.sn === 2 ? 2 : 1,
        ln: !!o.ln,
        lm: okFr(o.lm, 20) ? fr(o.lm[0], o.lm[1]) : d.lm,
        lb: okFr(o.lb, 50) ? fr(o.lb[0], o.lb[1]) : d.lb,
        t: okPt(o.t) ? pt(o.t) : null,
        a: m === "find" && okPt(o.a) ? pt(o.a) : null,
        hit: n(o.hit, 9999), tries: n(o.tries, 9999),
        sh: keys.includes(o.sh) ? o.sh : null,
        mv: PL_MV.includes(o.mv) ? o.mv : null,
        sl: okSl ? pt(o.sl) : d.sl.slice(),
        ...(okHz(o.hz) ? { hz: Math.round(o.hz) } : {}),
        ...(m === "find" && o.bl === 1 ? { bl: 1 } : {}),
    };
}
/** hz (Phase 3): when Number line zoom last turned back into this panel (ms), so the pins rise from the x-axis once on
    every screen. Kept only when it is there, so a state from before Phase 3 cleans exactly as it did.
    bl (Phase 4, the class map): a student's blank copy of a point check-in (js/classMapCore.js). Find it with nothing to
    find: a tap places one unlabelled point (a), which the student sends. Only in Find it, and only when it is there. */
const okHz = (v) => Number.isFinite(+v) && +v > 0 && +v < 1e14;
/** Tap a fact: draw it on the grid, or tap it again to take it off. */
export function planeShow(P, key) {
    if (!showKeys(P).includes(key)) return false;
    P.sh = P.sh === key ? null : key;
    return true;
}
const pick = (P, id) => { P.sel.push(id); if (P.sel.length > 3) P.sel.shift(); };
/** A tap at (x, y), already snapped. On the map: a pin there is picked or unpicked; an empty spot gets a new pin,
    picked (the oldest pick drops off after three). "full" when the map already has 12 pins. In Find it: a guess. */
export function planeTap(P, x, y) {
    const q = [x, y];
    if (P.m === "find") {
        if (P.bl) { P.a = q; return true; }   // a student's blank copy: the point moves, nothing is judged here
        if (!P.t) return false;
        P.a = q; P.tries++; if (q[0] === P.t[0] && q[1] === P.t[1]) P.hit++;
        return true;
    }
    P.last = q;
    const on = pinAt(P, x, y);
    if (on) { const i = P.sel.indexOf(on.id); if (i >= 0) P.sel.splice(i, 1); else pick(P, on.id); P.sh = null; return true; }
    if (P.pins.length >= PL_MAX) return "full";
    const id = nextId(P); P.pins.push({ id, x, y }); pick(P, id); P.sh = null;
    return true;
}
export function planeMode(P, m, rnd = Math.random) {
    if (P.m === m || (m !== "map" && m !== "find")) return false;
    P.m = m; P.sh = null; P.a = null; delete P.bl;
    if (m === "find") P.t = findTarget(P.sn, rnd);
    return true;
}
export function planeNext(P, rnd = Math.random) { P.t = findTarget(P.sn, rnd, P.t); P.a = null; }
export function planeUnpick(P) { P.sel = []; P.sh = null; }
export function planeRemove(P) { P.pins = P.pins.filter((q) => !P.sel.includes(q.id)); P.sel = []; P.sh = null; }
export function planeClear(P) { P.pins = []; P.sel = []; P.last = null; P.sh = null; P.mv = null; }
/** Choose a move, or tap it again to put it away. */
export function planeMove(P, mv) { if (!PL_MV.includes(mv)) return false; P.mv = P.mv === mv ? null : mv; P.sh = null; return true; }
export function planeSlide(P, i, v) { P.sl[i] = clamp(Math.round(+v) || 0, -PL_R, PL_R); }

/* ---------- moves (Phase 2) ---------- */
/** Where a move sends p: flip over the x-axis, flip over the y-axis, turn 90° counterclockwise about (0, 0), slide. */
export function imageOf(mv, sl, p) {
    const [x, y] = p;
    const r = mv === "fx" ? [x, -y] : mv === "fy" ? [-x, y] : mv === "turn" ? [-y, x] : mv === "slide" ? [x + sl[0], y + sl[1]] : [x, y];
    return [r[0] || 0, r[1] || 0];
}
const plus = (v) => (v ? (v > 0 ? " + " : " " + MINUS + " ") + Math.abs(v) : "");
/** The move's name, as the standards say it, and its rule. */
export function moveRule(mv, sl) {
    if (mv === "fx") return { name: "Reflection over the x-axis", rule: "(x, y) → (x, −y)" };
    if (mv === "fy") return { name: "Reflection over the y-axis", rule: "(x, y) → (−x, y)" };
    if (mv === "turn") return { name: "Rotation 90° counterclockwise about (0, 0)", rule: "(x, y) → (−y, x)" };
    const w = [sl[0] ? Math.abs(sl[0]) + (sl[0] > 0 ? " right" : " left") : "", sl[1] ? Math.abs(sl[1]) + (sl[1] > 0 ? " up" : " down") : ""].filter(Boolean);
    return { name: w.length ? "Translation " + w.join(" and ") : "Translation of 0: nothing moves", rule: "(x, y) → (x" + plus(sl[0]) + ", y" + plus(sl[1]) + ")" };
}
/** The picked pins and their images under the chosen move: { name, rule, rows: [{ id, from, to, off }], same, off }.
    same: each length before and after ("A′B′ = AB = 2√5"): a flip, turn or slide never changes a length. */
export function planeMoves(P) {
    const ps = picked(P); if (!P.mv || !ps.length) return null;
    const rows = ps.map((q) => { const to = imageOf(P.mv, P.sl, xy(q)); return { id: q.id, from: xy(q), to, off: !inGrid(to) }; });
    let same = null;
    if (ps.length > 1) {
        const pairs = ps.length === 2 ? [[0, 1]] : [[0, 1], [1, 2], [2, 0]];
        same = pairs.map(([i, j]) => ps[i].id + "′" + ps[j].id + "′ = " + ps[i].id + ps[j].id + " = " + rootOf(dist(xy(ps[i]), xy(ps[j])).d2).text).join(", ");
    }
    return Object.assign(moveRule(P.mv, P.sl), { rows, same, off: rows.some((r) => r.off) });
}
/** Keep the images as new pins (an image on a pin that is already there uses that pin), picked; the move is put away.
    { n: pins now picked, full: ran out of letters, off: some images were off the grid and were not kept }. */
export function planeKeep(P) {
    const mv = planeMoves(P); if (!mv) return { n: 0, full: false, off: false };
    const ids = []; let full = false, at = null;
    for (const r of mv.rows) {
        if (r.off) continue;
        const on = pinAt(P, r.to[0], r.to[1]);
        if (on) { ids.push(on.id); at = r.to; continue; }
        if (P.pins.length >= PL_MAX) { full = true; break; }
        const id = nextId(P); P.pins.push({ id, x: r.to[0], y: r.to[1] }); ids.push(id); at = r.to;
    }
    if (ids.length) { P.sel = ids.slice(-3); P.mv = null; P.sh = null; P.last = at.slice(); }
    return { n: ids.length, full, off: mv.off };
}

/* ---------- three pins (Phase 2) ---------- */
/** The triangle the three picked pins make: its sides (AB, BC, CA) and the converse of the Pythagorean theorem on the
    exact squared lengths. { line: true } when the three pins are on one straight line. */
export function triangle(ps) {
    const [a, b, c] = ps.map(xy);
    if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) === 0) return { line: true };   // halves: exact in floating point
    const sides = [[0, 1, 2], [1, 2, 0], [2, 0, 1]].map(([i, j, k]) => ({ name: ps[i].id + ps[j].id, u: xy(ps[i]), v: xy(ps[j]), opp: ps[k].id, o: xy(ps[k]), d: dist(xy(ps[i]), xy(ps[j])) }));
    const s = sides.slice().sort((p, q) => cmp(p.d.d2, q.d.d2)), sum = add(s[0].d.d2, s[1].d.d2);
    return { line: false, sides, s, sum, right: cmp(sum, s[2].d.d2) === 0 };
}
/** "Yes: 5 + 20 = 25" or "No: 5 + 8 = 13, not 25", the two shorter sides' squares green ("s") and the longest amber ("a"). */
export function rightParts(T) {
    const S_ = (f) => [frDec(f), "s"], A_ = (f) => [frDec(f), "a"], [p, q, r] = T.s.map((sd) => sd.d.d2);
    return T.right ? [["Yes: "], S_(p), [" + "], S_(q), [" = "], A_(r)] : [["No: "], S_(p), [" + "], S_(q), [" = " + frDec(T.sum) + ", not "], A_(r)];
}
function perimeter(T) {
    const sum = T.sides.reduce((t, sd) => t + sd.d.root.dec, 0);
    return T.sides.every((sd) => sd.d.root.whole) ? num(sum) : "≈ " + dec2(sum);
}
/** The line through two points: "x = 3" for a straight-up line, else y = mx + b with b worked out exactly. */
export function lineThrough(a, b) {
    if (a[0] === b[0]) return { text: "x = " + num(a[0]), m: null, b: null };
    const m = slopeOf(a, b), c = sub(fq(a[1]), mul(m, fq(a[0])));
    return { text: lineText(m, c), m, b: c };
}

/* ---------- hand-offs (Phase 3) ----------
   Dec 16 (Eddie: "push it. next", the Dec 15 plan's Phase 3): Plane explorer joins the panels around it.
     Zoom into the x-axis   the plane turns into Number line zoom in the same spot: the picked pins (every pin when none
                            is picked) drop onto the x-axis at their x, and the distance the side shows comes along as a
                            landmark when it is the square root of a whole number (√34 from A (0, 0) to B (3, 5)).
     Line explorer          two picked pins on whole-number spots inside −9..9 open as Line explorer's A and B.
     Pythagorean squares    two picked pins (their legs) or a right triangle (its two shorter sides) open as the legs a
                            and b, when both are whole numbers from 1 to 8.
   The limits are those panels' own (js/manipCore.js LINE_R and PY_MAX; tools/board/plane.test.mjs checks they match). */
export const HAND_LINE_R = 9, HAND_PY_MAX = 8, HAND_NZ_MAX = 8;
/** What zooming into the x-axis carries: { pins: [{ id, x }], sel: [ids], root: { n, t, w } | null, same: [[id, id]] }.
    pins: one per x (a pin whose x is already taken is listed in same with the pin it shares the spot with), 8 at most.
    sel: the picks, when one or two are picked. root: the distance under the root sign n (a whole number), its short
    name t ("AB", or "" from (0, 0)) and the work w as the side writes it. */
export function planeCarry(P) {
    const ps = picked(P), list = ps.length ? ps : P.pins, pins = [], same = [];
    for (const q of list) {
        const on = pins.find((u) => u.x === q.x);
        if (on) { same.push([q.id, on.id]); continue; }
        if (pins.length < HAND_NZ_MAX) pins.push({ id: q.id, x: q.x });
    }
    const sel = ps.length <= 2 ? ps.map((q) => q.id).filter((id) => pins.some((u) => u.id === id)) : [];
    const whole = (d) => d.d2[1] === 1 && d.d2[0] > 0, cut = (w) => w.replace(/ ≈ [\d.]+$/, "");   // the line's side gives the decimal itself
    let root = null;
    if (ps.length === 1) {
        const a = xy(ps[0]), d = dist([0, 0], a);
        if (whole(d)) root = { n: d.d2[0], t: "", w: "(0, 0) to " + ps[0].id + " " + ptText(a) + ": " + cut(fromOrigin(a)) };
    } else if (ps.length === 2) {
        const [a, b] = ps.map(xy), d = dist(a, b);
        if (whole(d)) root = { n: d.d2[0], t: ps[0].id + ps[1].id, w: ps[0].id + " " + ptText(a) + " to " + ps[1].id + " " + ptText(b) + ": " + cut(between(a, b)) };
    } else if (ps.length === 3) {
        const T = triangle(ps), i = ["s0", "s1", "s2"].indexOf(P.sh);   // a side of the triangle, when its fact is drawn
        if (!T.line && i >= 0) { const sd = T.sides[i]; if (whole(sd.d)) root = { n: sd.d.d2[0], t: sd.name, w: "Side " + sd.name + ": " + cut(between(sd.u, sd.v)) }; }
    }
    return { pins, sel, root, same };
}
const fitWhole = (vals, lim) => vals.every((v) => Number.isInteger(v) && Math.abs(v) <= lim);
/** Two picked pins as Line explorer's A and B: { a, b } or { why } (null unless two pins are picked). */
export function planeLineHand(P) {
    const ps = picked(P); if (ps.length !== 2) return null;
    const [a, b] = ps.map(xy);
    if (!fitWhole([...a, ...b], Infinity)) return { why: "Line explorer uses whole numbers: pick two pins on whole-number spots." };
    if (!fitWhole([...a, ...b], HAND_LINE_R)) return { why: "Line explorer's grid runs from −9 to 9: pick two pins inside it." };
    return { a, b, ids: ps.map((q) => q.id) };
}
/** The legs for Pythagorean squares: { a, b } or { why }. Two picked pins: the sideways and up-down legs. Three: a right
    triangle's two shorter sides. Null when there is no right triangle to send (one pin, or three that make none). */
export function planePythHand(P) {
    const ps = picked(P);
    let a, b;
    if (ps.length === 2) {
        const d = dist(xy(ps[0]), xy(ps[1]));
        if (!d.dx || !d.dy) return { why: "A flat or straight-up segment has no right triangle to build." };
        a = Math.abs(d.dx); b = Math.abs(d.dy);
    } else if (ps.length === 3) {
        const T = triangle(ps); if (T.line || !T.right) return null;
        [a, b] = [T.s[0].d.root, T.s[1].d.root].map((r) => (r.whole ? r.dec : NaN));
        if (!Number.isInteger(a) || !Number.isInteger(b)) return { why: "Pythagorean squares builds whole-number legs; these legs are " + T.s[0].d.root.text + " and " + T.s[1].d.root.text + "." };
    } else return null;
    if (!fitWhole([a, b], Infinity)) return { why: "Pythagorean squares builds whole-number legs; these legs are " + num(a) + " and " + num(b) + "." };
    if (a > HAND_PY_MAX || b > HAND_PY_MAX) return { why: "Pythagorean squares builds legs up to " + HAND_PY_MAX + "; these legs are " + num(a) + " and " + num(b) + "." };
    return { a, b };
}

/* ---------- the words in colour (Phase 1) ----------
   A fact as parts: [text] or [text, "x"] (sideways, blue) or [text, "y"] (up-down, pink); in a triangle, [text, "s"]
   (the two shorter sides, green) and [text, "a"] (the longest side, amber). Joined, the parts are exactly the plain
   text the rows give. */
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
const squaresLine = (a, b) => { const d = dist(a, b); return d.dx && d.dy ? [["Squares: "], PX_(sqDec(d.dx)), [" + "], PY_(sqDec(d.dy)), [" = " + frDec(d.d2)]] : [["A flat or straight-up segment: the distance is the one difference."]]; };
/** The line under a fact that is drawn on the grid: what the drawing shows, in words. */
export function showExtra(P, key) {
    const ps = picked(P), q = ps.map(xy);
    if (ps.length === 1) {
        const a = q[0], [x, y] = a;
        if (key === "where") return [PX_(x ? "x is " + (x > 0 ? "positive, so right" : "negative, so left") : "x is 0"), [", "], PY_(y ? "y is " + (y > 0 ? "positive, so up" : "negative, so down") : "y is 0")];
        if (key === "o") return x && y ? squaresLine([0, 0], a) : [["On an axis, the distance is just the other number."]];
        if (key === "fx") return [["Same x, opposite y: (x, y) → (x, −y)"]];
        if (key === "fy") return [["Opposite x, same y: (x, y) → (−x, y)"]];
    }
    if (ps.length === 2) {
        const [a, b] = q, [na, nb] = ps.map((p) => p.id);
        if (key === "dist") return squaresLine(a, b);
        if (key === "slope") {
            const st = stepsOf(a, b);
            return st ? [["Each step: "], PX_("run " + num(st.run)), [", "], PY_("rise " + num(st.rise)), ["; " + plural(st.n, "step") + " from " + na + " to " + nb]] : [["No staircase: the line is flat or straight up."]];
        }
        if (key === "mid") return [["Halfway along: the average of the x's and the average of the y's"]];
        if (key === "line") {
            const L = lineThrough(a, b);
            if (!L.m) return [["Straight up and down: every point on it has x = " + num(a[0]) + "."]];
            if (!L.m[0]) return [["Flat: every point on it has y = " + num(a[1]) + "."]];
            return [["Slope m = " + frText(L.m) + "; it crosses the y-axis at (0, " + frText(L.b) + "), so b = " + frText(L.b)]];
        }
    }
    if (ps.length === 3) {
        const T = triangle(ps); if (T.line) return null;
        const i = ["s0", "s1", "s2"].indexOf(key);
        if (i >= 0) {   // the work behind the side's length: its legs, then their squares
            const d = T.sides[i].d;
            if (!d.dx || !d.dy) return [["A flat or straight-up side: the length is the one difference."]];
            return [["√("], PX_(num(Math.abs(d.dx)) + "²"), [" + "], PY_(num(Math.abs(d.dy)) + "²"), ["): squares "], PX_(sqDec(d.dx)), [" + "], PY_(sqDec(d.dy)), [" = " + frDec(d.d2)]];
        }
        if (key === "right") return [[T.right ? "The squares on the two shorter sides add up to the square on the longest side, so the angle at " + T.s[2].opp + " is a right angle."
            : "The squares on the two shorter sides don't add up to the square on the longest side, so no angle is a right angle."]];
    }
    return null;
}

/* ---------- what the panel says ---------- */
/** Where the last tap was: "(3, 1) · Quadrant I · 3 right of the y-axis, 1 above the x-axis · nearest other pin: B,
    √5 ≈ 2.24", in coloured parts. Null in Find it or before any tap. */
export function planeWhere(P) {
    if (P.m !== "map" || !P.last) return null;
    const L = P.last, [x, y] = L, on = pinAt(P, x, y);
    const out = !x && !y ? [["(0, 0) · the origin"]] : [[ptText(L) + " · " + (x && y ? where(L) + " · " : "")],
        PX_(x ? num(Math.abs(x)) + (x > 0 ? " right of" : " left of") + " the y-axis" : "on the y-axis"), [", "],
        PY_(y ? num(Math.abs(y)) + (y > 0 ? " above" : " below") + " the x-axis" : "on the x-axis")];
    let near = null;
    for (const q of P.pins) { if (q === on) continue; const d = dist(L, xy(q)); if (!near || cmp(d.d2, near.d.d2) < 0) near = { q, d }; }
    if (near) { const r = near.d.root; out.push([" · nearest " + (on ? "other " : "") + "pin: " + near.q.id + ", " + (r.whole ? r.text : r.text + " ≈ " + dec2(r.dec))]); }
    return out;
}
/** The big line and the rows under it: { big, rows: [[label, text]], rich: [fact | null], tone }. */
export function planeRows(P) {
    if (P.m === "find") {
        if (!P.t) return { big: "Find it", rows: [["", "Tap Next point."]], tone: "" };
        if (!P.a) return { big: "Find " + ptText(P.t), rows: [["", "Tap that point on the grid."]], tone: "" };
        const j = judge(P.t, P.a), rows = [["You tapped", ptText(P.a)]];
        if (!j.exact) { rows.push(["Off by", between(P.a, P.t) + " units"]); if (j.slip) rows.push(["Look again", j.slip]); }
        return { big: j.exact ? "Spot on! " + ptText(P.t) : "Find " + ptText(P.t), rows, tone: j.exact ? "green" : "amber" };
    }
    const ps = picked(P), q = ps.map(xy), ids = ps.map((p) => p.id);
    if (!ps.length) {
        const k = P.pins.length;
        return { big: k ? plural(k, "pin") + " on the map" : "Tap the grid", rows: [["", k ? "Tap a pin to pick it, or tap an empty spot for a new pin." : "Each tap drops a lettered pin and says exactly where it is."]], rich: [null], tone: "" };
    }
    if (ps.length === 1) {
        const a = q[0], rows = [["Where", where(a)], ["From (0, 0)", fromOrigin(a)], ["Flip over x-axis", ptText(reflectX(a))], ["Flip over y-axis", ptText(reflectY(a))]];
        const rich = [rich1(P, "where", [[rows[0][1]]]), rich1(P, "o", fromOriginParts(a)), rich1(P, "fx", [[rows[2][1]]]), rich1(P, "fy", [[rows[3][1]]])];
        if (P.ln) { rows.push([lineText(P.lm, P.lb), lineSide(a, P.lm, P.lb).text]); rich.push(null); }
        return { big: ids[0] + " " + ptText(a), rows, rich, tone: "" };
    }
    if (ps.length === 2) {
        const [a, b] = q, rows = [["Distance", between(a, b)], ["Slope", slopeLine(a, b)], ["Midpoint", midLine(a, b)], ["Line " + ids.join(""), lineThrough(a, b).text]];
        const rich = [rich1(P, "dist", betweenParts(a, b)), rich1(P, "slope", slopeParts(a, b)), rich1(P, "mid", [[rows[2][1]]]), rich1(P, "line", [[rows[3][1]]])];
        return { big: ids[0] + " " + ptText(a) + " to " + ids[1] + " " + ptText(b), rows, rich, tone: "" };
    }
    const T = triangle(ps);
    if (T.line) return { big: ids.join(", ") + ": on one line", rows: [["", "These three pins lie on one straight line, so they don't make a triangle. Pick a different pin."]], rich: [null], tone: "" };
    const rows = T.sides.map((sd) => ["Side " + sd.name, sd.d.line]), rich = T.sides.map((sd, i) => rich1(P, "s" + i, [[sd.d.line]]));
    const rp = rightParts(T);
    rows.push(["Right triangle?", rp.map((x) => x[0]).join("")]); rich.push(rich1(P, "right", rp));
    rows.push(["Perimeter", perimeter(T)]); rich.push(null);
    return { big: "Triangle " + ids.join(""), rows, rich, tone: "" };
}
/** One fact that can be tapped: its key, its coloured parts, and (when it is drawn) the line under it. */
function rich1(P, key, parts) { return { key, parts, on: P.sh === key, extra: P.sh === key ? showExtra(P, key) : null }; }
/** What the panel's chip says when it is minimized. */
export function planeChip(P) {
    if (P.m === "find") return P.t ? "Find " + ptText(P.t) : "Find it";
    const ps = picked(P);
    if (ps.length === 3) return (triangle(ps).line ? "" : "Triangle ") + ps.map((p) => p.id).join("");
    if (ps.length === 2) return ps[0].id + ps[1].id + ": " + ptText(xy(ps[0])) + " to " + ptText(xy(ps[1]));
    if (ps.length === 1) return ps[0].id + " " + ptText(xy(ps[0]));
    return P.pins.length ? plural(P.pins.length, "pin") : "Plane explorer";
}
