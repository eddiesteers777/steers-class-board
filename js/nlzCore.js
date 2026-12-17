/* Number line zoom (Math tools, "nlz"): the model. The panel is js/nlzPanel.js; the state is S.tools.mt.nlz.
   Dec 15 (Eddie, from MapTap's Explore globe, the second panel of the plan after Plane explorer): one number line,
   zoomed like a map. Every tap drops a lettered pin that stays; tap pins to pick one or two, and the side says exactly
   what is there. Landmarks (7th: fractions that end or repeat; 8th: square roots, π and a repeating decimal) sit on the
   line; tap one and zoom in to squeeze it between closer and closer ticks.
     One pin     the decimal, the fraction (and mixed number), the whole numbers it is between, its distance from 0 and
                 its opposite, its square, the nearest landmark (7.4a, 7.4g)
     Two pins    which is greater, and the distance as the absolute value of the difference (7.4d)
     A landmark  √30: not a perfect square, so irrational; between 5 and 6 because 25 < 30 < 36, then between 5.4 and 5.5
                 because 29.16 < 30 < 30.25, one more line each zoom (8.1, 8.2, 8.4). 5/8 and 1/3 by long division:
                 one ends, one repeats (7.4g). 1.2̅ written as a fraction, 10x − x = 11 (8.1b).
     Find it     the board names a number (√30, −2.75); a tap within one small tick counts. Only a class count.
   Every value on the line is a whole number of ten-thousandths (Q), from −100 to 100, so every comparison is exact:
   √30 is checked against 5.47 by 5.47² = 29.9209 < 30, in whole numbers, never by a rounded decimal.
   State: { m: "map"|"find", set: "7"|"8"|"off" (the landmarks), z: zoom 0..4 (the labelled step is 10, 1, 0.1, 0.01
   or 0.001), k: the view runs from k steps to k + 10 steps, pins: [{ id: "A".."H", v }] (8 at most, one per spot),
   sel: [ids] (picked, 2 at most, in order), last: the last tap or null, lm: the landmark tapped or null, sh: the fact
   drawn on the line or null, t: the number to find or null, a: the guess or null, got: found this one, hit, tries }.
   Dec 16, Phase 3 of the plan (Eddie: "push it. next"): Plane explorer's "Zoom into the x-axis" turns the plane into this
   line in the same spot (nzFromPlane). Three more fields, each kept only when it is there: cx: { n, t, w } the distance
   the plane's side showed, √n, carried as a landmark whatever the set (t: its short name, "AB"; w: the work as the plane
   wrote it); pl: true, so "Back to the plane" shows; hz: when the hand-off happened (ms), so the line glides in once on
   every screen. Pins carry the plane's letters, A to L (8 pins at most, as before). */

export const NZ_Q = 10000;                         // values are whole numbers of ten-thousandths
export const NZ_LIM = 100 * NZ_Q;                  // the line runs from −100 to 100
export const NZ_U = [100000, 10000, 1000, 100, 10];   // the labelled step at each zoom: 10, 1, 0.1, 0.01, 0.001
export const NZ_LET = "ABCDEFGHIJKL".split("");   // the plane's letters, so A on the plane is A on the line
export const NZ_MAX = 8;
const PI8 = 314159265;                             // π × 10⁸ = 314159265.36…, so x/10⁴ < π exactly when x × 10⁴ ≤ PI8

const int = (v, d) => { const n = Math.round(+v); return Number.isFinite(n) ? n : d; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const cint = (v, a, b, d) => clamp(int(v, d), a, b);
const isInt = (v) => typeof v === "number" && Number.isInteger(v);
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const sgn = (n) => (n > 0 ? 1 : n < 0 ? -1 : 0);
const minus = (s) => s.replace(/^-/, "−");

/* ---------- numbers as text ---------- */
/** n / 10^d exactly, trailing zeros dropped, with the board's minus sign. */
export function decText(n, d) {
    const a = Math.abs(n), P = 10 ** d, w = Math.floor(a / P), r = a % P;
    let s = String(w); if (r) s += "." + String(r).padStart(d, "0").replace(/0+$/, "");
    return (n < 0 && a ? "−" : "") + s;
}
/** A value on the line (ten-thousandths) as a decimal: 37500 → "3.75". */
export const qText = (n) => decText(n, 4);
/** How many decimal places a value needs (0 to 4). */
export function places(n) { let a = Math.abs(n) % NZ_Q, d = 4; if (!a) return 0; while (a % 10 === 0) { a /= 10; d--; } return d; }
/** p/q in lowest terms, q > 0. */
export function reduce(p, q) { if (q < 0) { p = -p; q = -q; } const g = gcd(p, q); return [p / g, q / g]; }
/** "11/4", "−11/4", "3". */
export function fracText(p, q) { [p, q] = reduce(p, q); return q === 1 ? minus(String(p)) : minus(String(p)) + "/" + q; }
/** "2 3/4", "−2 3/4", "3/4", "3". */
export function mixedText(p, q) {
    [p, q] = reduce(p, q);
    const a = Math.abs(p), w = Math.floor(a / q), r = a % q, s = p < 0 ? "−" : "";
    if (!r) return s + w; if (!w) return s + r + "/" + q;
    return s + w + " " + r + "/" + q;
}
/** A value as a fraction of whole numbers: { p, q } in lowest terms. */
export const qFrac = (n) => { const [p, q] = reduce(n, NZ_Q); return { p, q }; };

/** Long division of p by q (q > 0): the whole part, the digits before the repeat, the repeating digits, and the
    remainder that keeps coming back. 5/8: pre "625", ends. 1/6: pre "1", rep "6" (remainder 4). */
export function longDiv(p, q) {
    const neg = p < 0, a = Math.abs(p), w = Math.floor(a / q), digits = [], seen = new Map();
    let r = a % q;
    while (r && !seen.has(r) && digits.length < 40) { seen.set(r, digits.length); r *= 10; digits.push(Math.floor(r / q)); r %= q; }
    if (!r) return { neg, w, pre: digits.join(""), rep: "", end: true };
    const i = seen.get(r);
    return { neg, w, pre: digits.slice(0, i).join(""), rep: digits.slice(i).join(""), rem: r, end: false };
}
/** The decimal with a bar over the repeating digits (each followed by U+0305): "0.16̅", "1.2̅", "0.625". */
export function barText(D) {
    const s = (D.neg ? "−" : "") + D.w;
    if (D.end) return D.pre ? s + "." + D.pre : s;
    return s + "." + D.pre + D.rep.split("").map((c) => c + "̅").join("");
}
/** The decimal written out with dots: "0.1666…", "0.333…", "1.222…". */
export function dotText(D) {
    if (D.end) return barText(D);
    const len = D.pre.length + Math.max(3, D.rep.length);
    let tail = D.pre; while (tail.length < len) tail += D.rep;
    return (D.neg ? "−" : "") + D.w + "." + tail.slice(0, len) + "…";
}

/* ---------- landmarks and numbers to find ---------- */
/* A number on the line: a square root (s = −1 for its opposite), π (or −π), or a fraction p/q. A fraction marked
   rep is shown as its repeating decimal (8.1b: write it as a fraction). */
const root = (n, s = 1) => ({ id: (s < 0 ? "-" : "") + "r" + n, kind: "root", n, s });
const piN = (s = 1) => ({ id: s < 0 ? "-pi" : "pi", kind: "pi", s });
const frac = (p, q, show) => ({ id: "f" + p + "/" + q + (show === "dec" ? "d" : show === "rep" ? "r" : ""), kind: "frac", p, q, show: show || "frac" });
export const NZ_SETS = {
    "8": [root(2), root(3), root(5), frac(11, 9, "rep"), piN(), root(10), root(16), root(30), root(50), root(5, -1), piN(-1)],
    "7": [frac(-11, 4), frac(-3, 2), frac(1, 6), frac(1, 3), frac(5, 8), frac(2, 3), frac(3, 2)],
};
export const NZ_FIND = {
    "8": [2, 3, 5, 6, 7, 8, 10, 11, 12, 15, 17, 20, 24, 30, 35, 40, 45, 50, 60, 70, 80, 90].map((n) => root(n)).concat([piN(), root(2, -1), root(10, -1), piN(-1)]),
    "7": [frac(-11, 4, "dec"), frac(-3, 2), frac(3, 5, "dec"), frac(13, 4, "dec"), frac(-2, 5, "dec"), frac(1, 4), frac(5, 2), frac(-16, 5, "dec"), frac(24, 5, "dec"),
        frac(-1, 2), frac(5, 8), frac(1, 3), frac(-17, 4), frac(7, 8, "dec"), frac(-9, 10, "dec"), frac(9, 4)],
};
const ALL = new Map();
[...NZ_SETS["8"], ...NZ_SETS["7"], ...NZ_FIND["8"], ...NZ_FIND["7"]].forEach((L) => ALL.set(L.id, L));
export const nzNum = (id) => ALL.get(id) || null;
export const nzLands = (set) => NZ_SETS[set] || [];
/** The distance carried from the plane as a landmark (cx), or the set's own √n when the set already has it. */
const sameRoot = (L, n) => L.kind === "root" && L.s === 1 && L.n === n;
export function carried(V) {
    if (!V.cx) return null;
    return nzLands(V.set).find((L) => sameRoot(L, V.cx.n)) || { id: "c" + V.cx.n, kind: "root", n: V.cx.n, s: 1, cx: true };
}
/** Every landmark on the line now: the set's, and the one from the plane. */
export function landsOf(V) { const c = carried(V), list = nzLands(V.set); return c && c.cx ? list.concat([c]) : list; }
/** Is L the distance that came from the plane? */
export const isCarried = (V, L) => !!V.cx && !!L && sameRoot(L, V.cx.n);
/** Its name on the line: "AB = √34" for the distance from the plane, else its own name ("√30", "5/8"). */
export const landLabel = (V, L) => (isCarried(V, L) && V.cx.t ? V.cx.t + " = " : "") + numPlain(L);
const findList = (set) => NZ_FIND[set === "7" ? "7" : "8"];
const perfect = (n) => Number.isInteger(Math.sqrt(n));

/** Its value as a decimal, for drawing and for "about" (never for a comparison). */
export function numVal(L) {
    if (L.kind === "root") return L.s * Math.sqrt(L.n);
    if (L.kind === "pi") return L.s * Math.PI;
    return L.p / L.q;
}
/** Its name on the line and in the side: "√30", "−√5", "π", "−2 3/4", "−2.75", "1.2̅". */
export function numName(L) {
    if (L.kind === "root") return (L.s < 0 ? "−" : "") + "√" + L.n;
    if (L.kind === "pi") return L.s < 0 ? "−π" : "π";
    if (L.show === "dec") return barText(longDiv(L.p, L.q));
    if (L.show === "rep") return barText(longDiv(L.p, L.q));
    return mixedText(L.p, L.q);
}
/** The same name without the bar (for the drawing and the header chip): "1.222…". */
export const numPlain = (L) => (L.kind === "frac" && L.show === "rep" ? dotText(longDiv(L.p, L.q)) : numName(L).replace(/̅/g, ""));
/** Is the number L more than (1), equal to (0) or less than (−1) the value x (ten-thousandths)? Exact. */
export function cmpNum(L, x) {
    if (L.kind === "frac") return sgn(L.p * NZ_Q - x * L.q);
    if (L.s < 0) return -cmpNum(Object.assign({}, L, { s: 1 }), -x);
    if (x <= 0) return 1;   // √n and π are more than any number ≤ 0
    if (L.kind === "pi") return x * NZ_Q <= PI8 ? 1 : -1;
    return sgn(L.n * NZ_Q * NZ_Q - x * x);
}
/** The two ticks of step S (ten-thousandths) that L sits between: { lo, hi, exact } with lo ≤ L < hi (exact: L = lo). */
export function bracket(L, S) {
    let lo = Math.floor(numVal(L) * NZ_Q / S) * S;
    while (cmpNum(L, lo) < 0) lo -= S;
    while (cmpNum(L, lo + S) >= 0) lo += S;
    return { lo, hi: lo + S, exact: cmpNum(L, lo) === 0 };
}
/** Its decimal to 4 places, rounded, with ≈ unless it is exact there. */
export function approx(L) {
    const v = numVal(L), n = Math.round(v * NZ_Q), exact = L.kind === "frac" ? cmpNum(L, n) === 0 : L.kind === "root" && perfect(L.n);
    return { n, exact, text: (exact ? "= " : "≈ ") + qText(n) };
}
export const STEP_NAME = { 10000: "Whole numbers", 1000: "Tenths", 100: "Hundredths", 10: "Thousandths", 1: "Ten-thousandths" };
export const STEP_WORD = { 10000: "whole numbers", 1000: "tenths", 100: "hundredths", 10: "thousandths", 1: "ten-thousandths" };
const sq = (n) => decText(n * n, 8);
/** One line of the squeeze: where L sits between two ticks of step S, and why. */
export function squeezeLine(L, S) {
    const B = bracket(L, S), nm = numName(L);
    if (B.exact) return nm + " = " + qText(B.lo) + " exactly: it lands on a tick";
    const head = qText(B.lo) + " < " + nm + " < " + qText(B.hi);
    if (L.kind !== "root") return head;
    const P = L.s < 0 ? bracket(Object.assign({}, L, { s: 1 }), S) : B;
    return head + ", because " + qText(P.lo) + "² = " + sq(P.lo) + " < " + L.n + " < " + sq(P.hi) + " = " + qText(P.hi) + "²";
}
/** 8.1b: a repeating decimal as a fraction. 1.2̅: x = 1.2̅, 10x = 12.2̅, 10x − x = 11, 9x = 11, x = 11/9. */
export function repSteps(L) {
    const D = longDiv(L.p, L.q); if (D.end || D.neg) return null;
    const a = D.pre.length, b = D.rep.length, bar = D.rep.split("").map((c) => c + "̅").join("");
    if ((D.w + 1) * 10 ** (a + b) > Number.MAX_SAFE_INTEGER) return null;   // a repeat too long to undo in exact whole numbers
    const N2 = D.w * 10 ** a + (a ? +D.pre : 0), N1 = D.w * 10 ** (a + b) + +(D.pre + D.rep);
    const m1 = a + b, m2 = a, den = 10 ** m1 - 10 ** m2, num = N1 - N2;
    const xs = (m) => (m ? 10 ** m + "x" : "x");
    const rows = ["x = " + barText(D)];
    if (a) rows.push(xs(m2) + " = " + N2 + "." + bar);
    rows.push(xs(m1) + " = " + N1 + "." + bar);
    rows.push(xs(m1) + " − " + xs(m2) + " = " + N1 + "." + bar + " − " + N2 + "." + bar + " = " + num);
    rows.push(den + "x = " + num);
    const [rp, rq] = reduce(num, den);
    rows.push("x = " + num + "/" + den + (rp !== num ? " = " + rp + "/" + rq : ""));
    return { rows, p: rp, q: rq };
}

/* ---------- the view ---------- */
/** The k the view can take at zoom z: it never runs past −100 or 100. */
export const kRange = (z) => { const U = NZ_U[z]; return [-NZ_LIM / U, NZ_LIM / U - 10]; };
/** The view: from A to B (ten-thousandths), labelled every U, small ticks every m (a tap snaps to m). */
export function view(V) { const U = NZ_U[V.z]; return { A: V.k * U, B: (V.k + 10) * U, U, m: U / 10 }; }
/** The view each landmark set opens on: 0 to 10 for 8th (the roots), −5 to 5 for 7th (the negatives). */
const home = (set) => ({ z: 1, k: set === "7" ? -5 : 0 });
/** A tap at value v (any decimal, in ten-thousandths): the nearest small tick inside the view. */
export function snapTap(V, v) {
    const { A, B, m } = view(V);
    return clamp(Math.round(v / m) * m, A, B) + 0;   // + 0: never −0
}

export function nlzDefault() {
    return { m: "map", set: "8", z: 1, k: 0, pins: [], sel: [], last: null, lm: null, sh: null, t: null, a: null, got: false, hit: 0, tries: 0 };
}
/** The pins picked, in the order they were picked. */
export const nzPicked = (V) => (V.m === "map" ? V.sel.map((id) => V.pins.find((q) => q.id === id)).filter(Boolean) : []);
/** The landmark tapped (only while it is on the line). */
export const nzLand = (V) => (V.m === "map" && V.lm ? landsOf(V).find((L) => L.id === V.lm) || null : null);
/** The facts that can be drawn on the line now. */
export function showKeys(V) {
    if (nzLand(V)) return [];
    const ps = nzPicked(V);
    if (ps.length === 2) return ["dist"];
    if (ps.length !== 1) return [];
    const v = ps[0].v, out = [];
    if (v % NZ_Q) out.push("btw");
    if (v % NZ_Q && qFrac(v).q <= 20) out.push("frac");
    if (v) out.push("o");
    return out;
}
const okV = (v) => isInt(v) && v >= -NZ_LIM && v <= NZ_LIM;
export function cleanNlz(o) {
    const D = nlzDefault(); if (!o || typeof o !== "object") return D;
    const set = o.set === "7" || o.set === "off" ? o.set : "8";
    const z = cint(o.z, 0, NZ_U.length - 1, D.z), [k0, k1] = kRange(z);
    const V = { m: o.m === "find" ? "find" : "map", set, z, k: cint(o.k, k0, k1, 0), pins: [], sel: [], last: null, lm: null, sh: null, t: null, a: null, got: false,
        hit: cint(o.hit, 0, 9999, 0), tries: cint(o.tries, 0, 9999, 0) };
    if (Array.isArray(o.pins)) for (const q of o.pins) {
        if (V.pins.length >= NZ_MAX || !q || typeof q !== "object") continue;
        const id = String(q.id), v = q.v;
        if (!NZ_LET.includes(id) || !okV(v) || V.pins.some((x) => x.id === id || x.v === v)) continue;
        V.pins.push({ id, v });
    }
    if (Array.isArray(o.sel)) { const ids = []; o.sel.forEach((id) => { if (V.pins.some((q) => q.id === id) && !ids.includes(id)) ids.push(id); }); V.sel = ids.slice(-2); }
    if (okV(o.last)) V.last = o.last;
    if (o.cx && typeof o.cx === "object" && isInt(o.cx.n) && o.cx.n >= 1 && o.cx.n <= 10000)
        V.cx = { n: o.cx.n, t: typeof o.cx.t === "string" && /^[A-L]{2}$/.test(o.cx.t) ? o.cx.t : "", w: typeof o.cx.w === "string" ? o.cx.w.slice(0, 160) : "" };
    if (o.pl === true) V.pl = true;
    if (Number.isFinite(+o.hz) && +o.hz > 0 && +o.hz < 1e14) V.hz = Math.round(+o.hz);
    if (V.m === "map" && landsOf(V).some((L) => L.id === o.lm)) V.lm = o.lm;
    if (V.m === "find") {
        // bl (Phase 4, the class map): a student's blank copy of a point check-in (js/classMapCore.js). Nothing to find:
        // a tap places one unlabelled point (a), which the student sends.
        if (o.bl === 1) V.bl = 1;
        else if (findList(V.set).some((L) => L.id === o.t)) V.t = o.t;
        if ((V.t || V.bl) && okV(o.a)) { V.a = o.a; V.got = !!o.got && !V.bl; }
    }
    if (showKeys(V).includes(o.sh)) V.sh = o.sh;
    return V;
}

/* ---------- changes ---------- */
const nextId = (V) => NZ_LET.find((id) => !V.pins.some((q) => q.id === id));
function pick(V, id) { V.sel = V.sel.filter((x) => x !== id); V.sel.push(id); if (V.sel.length > 2) V.sel = V.sel.slice(-2); }
/** A tap at v (already snapped). Explore: a pin there is picked or unpicked; an empty spot gets a new pin, picked (a
    third pick drops the oldest). "full" with 8 pins. Find it: a guess (false when there is nothing to find). */
export function nzTap(V, v) {
    if (V.m === "find") {
        if (V.bl) { V.a = v; return true; }   // a student's blank copy: the point moves, nothing is judged here
        if (!V.t) return false;
        V.a = v; V.tries++;
        if (findHit(V) && !V.got) { V.hit++; V.got = true; }
        return true;
    }
    V.last = v; V.lm = null; V.sh = null;
    const on = V.pins.find((q) => q.v === v);
    if (on) { const i = V.sel.indexOf(on.id); if (i >= 0) V.sel.splice(i, 1); else pick(V, on.id); return true; }
    if (V.pins.length >= NZ_MAX) return "full";
    const id = nextId(V); V.pins.push({ id, v }); pick(V, id);
    return true;
}
/** Tap a landmark (again to put it away). */
export function nzTapLand(V, id) {
    if (V.m !== "map" || !landsOf(V).some((L) => L.id === id)) return false;
    V.lm = V.lm === id ? null : id; V.sh = null; return true;
}
/** Draw a fact on the line, or take it off. */
export function nzShow(V, key) { if (!showKeys(V).includes(key)) return false; V.sh = V.sh === key ? null : key; return true; }
/** Where a zoom centres: the landmark tapped or the last tap, if it is in view; else the middle of the view. */
export function focusOf(V) {
    const { A, B } = view(V), L = nzLand(V);
    if (L) { const n = Math.round(numVal(L) * NZ_Q); if (n >= A && n <= B) return n; }
    if (V.m === "map" && V.last !== null && V.last >= A && V.last <= B) return V.last;
    if (V.m === "find" && V.a !== null && V.a >= A && V.a <= B) return V.a;
    return (A + B) / 2;
}
/** Zoom in ×10 (d = 1) around the focus, or out ×10 (d = −1) around the middle. False at either end. */
export function nzZoom(V, d) {
    const z = V.z + (d > 0 ? 1 : -1); if (z < 0 || z >= NZ_U.length) return false;
    const c = d > 0 ? focusOf(V) : (V.k + 5) * NZ_U[V.z], [k0, k1] = kRange(z);
    V.z = z; V.k = clamp(Math.round(c / NZ_U[z]) - 5, k0, k1);
    return true;
}
/** Move the view half its width left (d = −1) or right (d = 1). */
export function nzPan(V, d) { const [k0, k1] = kRange(V.z), k = clamp(V.k + 5 * Math.sign(d), k0, k1); if (k === V.k) return false; V.k = k; return true; }
export function nzHome(V) { const H = home(V.set); if (V.z === H.z && V.k === H.k) return false; V.z = H.z; V.k = H.k; return true; }
/** Choose the landmarks; the view goes home to them. */
export function nzSetLand(V, set, rnd = Math.random) {
    if (!["7", "8", "off"].includes(set) || V.set === set) return false;
    const was = V.set === "7" ? "7" : "8";
    V.set = set; V.lm = null; V.sh = null;
    if (set !== "off") { const H = home(set); V.z = H.z; V.k = H.k; }
    if (V.m === "find" && (set === "7" ? "7" : "8") !== was) nzNext(V, rnd);
    return true;
}
export function nzMode(V, m, rnd = Math.random) {
    if (V.m === m || (m !== "map" && m !== "find")) return false;
    V.m = m; V.sh = null; V.lm = null; V.a = null; V.got = false; delete V.bl;
    if (m === "find") nzNext(V, rnd);
    return true;
}
/** A new number to find (never the same one twice in a row), with the view moved so it is somewhere in sight. */
export function nzNext(V, rnd = Math.random) {
    const list = findList(V.set).filter((L) => L.id !== V.t), L = list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
    V.t = L.id; V.a = null; V.got = false;
    const { A, B, U } = view(V), n = Math.round(numVal(L) * NZ_Q);
    if (n <= A || n >= B) { const [k0, k1] = kRange(V.z); V.k = clamp(Math.floor(n / U) - (2 + Math.floor(rnd() * 6)), k0, k1); }
    return L;
}
export function nzUnpick(V) { V.sel = []; V.sh = null; V.lm = null; }
export function nzRemove(V) { V.pins = V.pins.filter((q) => !V.sel.includes(q.id)); V.sel = []; V.sh = null; }
export function nzClear(V) { V.pins = []; V.sel = []; V.last = null; V.sh = null; V.lm = null; delete V.cx; }   // the distance from the plane goes too

/* ---------- from the plane (Phase 3) ---------- */
/** Turn the line into what the plane carried (js/planeCore.js planeCarry): its pins at their x, its picks, and its
    distance as a landmark, tapped, so the side squeezes it at once. The view is whole numbers (zoom 1), placed to show
    the picked pins and the distance when they fit in its 10 units, else around the distance (or the last pick).
    The landmark set, the Find it count and everything else stay. */
export function nzFromPlane(V, C, now) {
    V.m = "map"; V.t = null; V.a = null; V.got = false; V.sh = null; V.lm = null; V.pins = []; V.sel = []; V.last = null; delete V.cx;
    for (const q of (C && Array.isArray(C.pins) ? C.pins : [])) {
        const v = Math.round(+q.x * NZ_Q);
        if (V.pins.length < NZ_MAX && NZ_LET.includes(q.id) && okV(v) && !V.pins.some((u) => u.id === q.id || u.v === v)) V.pins.push({ id: q.id, v });
    }
    V.sel = (C && Array.isArray(C.sel) ? C.sel : []).filter((id, i, all) => all.indexOf(id) === i && V.pins.some((u) => u.id === id)).slice(-2);
    const pv = (id) => V.pins.find((u) => u.id === id).v;
    if (V.sel.length) V.last = pv(V.sel[V.sel.length - 1]);
    const r = C && C.root;
    if (r && isInt(r.n) && r.n >= 1 && r.n <= 10000) V.cx = { n: r.n, t: typeof r.t === "string" && /^[A-L]{2}$/.test(r.t) ? r.t : "", w: String(r.w || "").slice(0, 160) };
    const L = carried(V); if (L) V.lm = L.id;
    const lv = L ? numVal(L) : null, want = (V.sel.length ? V.sel.map(pv) : V.pins.map((u) => u.v)).map((v) => v / NZ_Q).concat(L ? [lv] : []);
    V.z = 1;
    let k = -5;
    if (want.length) {
        const lo = Math.min(...want), hi = Math.max(...want), kLo = Math.ceil(hi) - 10, kHi = Math.floor(lo);
        k = kLo <= kHi ? clamp(Math.round((lo + hi) / 2 - 5), kLo, kHi) : Math.round(L ? lv : V.last !== null ? V.last / NZ_Q : (lo + hi) / 2) - 5;
    }
    const [k0, k1] = kRange(1); V.k = clamp(k, k0, k1);
    V.pl = true; V.hz = Math.round(+now) || 1;
}

/* ---------- Find it ---------- */
/** Within one small tick of the number: |a − t| ≤ m, checked exactly. */
export function findHit(V) {
    const L = nzNum(V.t); if (!L || V.a === null) return false;
    const { m } = view(V);
    return cmpNum(L, V.a - m) >= 0 && cmpNum(L, V.a + m) <= 0;
}
/** How far the guess is: exact when it is a fraction that ends ("0.25"), else "about 0.0772". */
export function offText(L, a) {
    if (L.kind === "root" && perfect(L.n)) return qText(Math.abs(a - L.s * Math.sqrt(L.n) * NZ_Q));   // √16 is exactly 4
    if (L.kind === "frac") {
        const num = Math.abs(a * L.q - L.p * NZ_Q);   // |a − p/q| = num / (q × 10⁴)
        if (num % L.q === 0) return qText(num / L.q);
    }
    const d = Math.round(Math.abs(a / NZ_Q - numVal(L)) * NZ_Q);
    return d ? "about " + qText(d) : "less than 0.0001";
}
/** A hint after a miss: the opposite side of 0, or the whole numbers it sits between (and why, for a root). */
export function findHint(L, a) {
    const v = numVal(L), nm = numName(L);
    if (a && Math.sign(a) !== Math.sign(v)) return "Check the sign: " + nm + (v > 0 ? " is right of 0 (positive)." : " is left of 0 (negative).");
    return squeezeLine(L, NZ_Q).replace(/ exactly: it lands on a tick$/, ", a whole number") + ".";
}

/* ---------- what the side says ---------- */
const p2 = (s) => (s.startsWith("−") ? "(" + s + ")" : s);
/** "3.75 = 375/100 = 15/4 = 3 3/4". */
export function fracLine(v) {
    const t = qText(v); if (!(v % NZ_Q)) return t + " = " + t + "/1 (a whole number is a fraction too)";
    const d = places(v), ten = 10 ** d, top = v / NZ_Q * ten, f = qFrac(v);
    const bits = [t, minus(String(Math.round(top))) + "/" + ten];
    if (f.q !== ten) bits.push(fracText(f.p, f.q));
    if (Math.abs(f.p) > f.q) bits.push(mixedText(f.p, f.q));
    return bits.join(" = ");
}
/** The fraction counted on the line: "From 3 to 4 split into 4 equal parts: 3 of them". */
export function partsLine(v) {
    const f = qFrac(v), s = Math.trunc(v / NZ_Q) * NZ_Q, e = s + (v < 0 ? -NZ_Q : NZ_Q), r = Math.abs(f.p) % f.q;
    return "From " + qText(s) + " to " + qText(e) + " split into " + f.q + " equal parts: " + r + " of them";
}
/** The nearest landmark to v: { L, text } or null. */
export function nearestLand(V, v) {
    const list = landsOf(V); if (!list.length) return null;
    const L = list.map((x) => [x, Math.abs(numVal(x) - v / NZ_Q)]).sort((a, b) => a[1] - b[1])[0][0];
    const at = cmpNum(L, v) === 0;
    return { L, text: at ? numName(L) + ": this is it" : numName(L) + " (" + approx(L).text + "), " + offText(L, v) + " away" };
}
const rich = (key, V, parts, extra) => ({ key, on: V.sh === key, parts, extra });
/** The side: { big, tone, rows: [[label, value]], rich: [null | { key, on, parts: [[text, kind]], extra }] }. */
export function nlzRows(V) {
    const rows = [], rc = [], add = (lab, v, r) => { rows.push([lab, v]); rc.push(r || null); };
    if (V.m === "find") {
        const L = nzNum(V.t), m = view(V).m;
        if (!L) return { big: "Find it", tone: "", rows: [["", "Tap Next number to get a number to find."]], rich: [null] };
        const nm = numName(L);
        if (V.a === null) { add("", "Tap the line where " + nm + " is. Within one small tick (" + qText(m) + ") counts."); return { big: "Tap " + nm, tone: "", rows, rich: rc }; }
        const hit = findHit(V);
        add("You tapped", qText(V.a));
        add("The number", L.kind !== "frac" ? nm + " " + approx(L).text : L.show === "dec" ? nm : nm + " = " + dotText(longDiv(L.p, L.q)));
        add("Off by", offText(L, V.a) + (hit ? ": within one small tick (" + qText(m) + ")" : ""));
        if (!hit) add("Hint", findHint(L, V.a));
        return { big: hit ? "Found it: " + nm : "Tap " + nm, tone: hit ? "green" : "amber", rows, rich: rc };
    }
    const L = nzLand(V);
    if (L) return landRows(V, L);
    const ps = nzPicked(V), keys = showKeys(V);
    if (ps.length === 1) {
        const v = ps[0].v, t = qText(v), id = ps[0].id;
        const lo = Math.floor(v / NZ_Q) * NZ_Q, whole = !(v % NZ_Q);
        add("As a fraction", fracLine(v), keys.includes("frac") ? rich("frac", V, [[fracLine(v), "a"]], [[partsLine(v), ""]]) : null);
        add("Between", whole ? "it is the whole number " + t : qText(lo) + " and " + qText(lo + NZ_Q), keys.includes("btw") ? rich("btw", V, [[qText(lo) + " < " + t + " < " + qText(lo + NZ_Q), "a"]]) : null);
        const ab = "|" + t + "| = " + qText(Math.abs(v));
        if (v) add("From 0", ab, rich("o", V, [[ab, "d"]], [["Its opposite " + qText(-v) + " is the same distance on the other side: " + p2(t) + " + " + p2(qText(-v)) + " = 0", ""]]));
        else add("From 0", "0 is its own opposite");
        add("Squared", p2(t) + "² = " + sq(v));
        const near = nearestLand(V, v); if (near) add("Landmark", near.text);
        return { big: id + " = " + t, tone: "", rows, rich: rc };
    }
    if (ps.length === 2) {
        const [A, B] = ps, a = qText(A.v), b = qText(B.v), d = B.v - A.v;
        add("Greater", (d > 0 ? b + " > " + a + ": " + B.id : a + " > " + b + ": " + A.id) + " is farther right");
        const w = "|" + b + " − " + p2(a) + "| = |" + qText(d) + "| = " + qText(Math.abs(d));
        add("Distance", qText(Math.abs(d)), rich("dist", V, [[w, "d"]], [["The same either way: |" + a + " − " + p2(b) + "| = |" + qText(-d) + "| = " + qText(Math.abs(d)), ""]]));
        return { big: A.id + " = " + a + " to " + B.id + " = " + b, tone: "", rows, rich: rc };
    }
    if (V.pins.length) { add("", "Tap a pin to pick it, tap two to compare them, or tap a landmark's name."); return { big: V.pins.length + (V.pins.length === 1 ? " pin" : " pins") + " on the line", tone: "", rows, rich: rc }; }
    add("", "Each tap drops a lettered pin and says exactly what number is there. Zoom in to see between the ticks.");
    return { big: "Tap the line", tone: "", rows, rich: rc };
}
/** A landmark: is it rational, how it is written, and the squeeze down to the small ticks in view. */
function landRows(V, L) {
    const rows = [], rc = [], add = (lab, v) => { rows.push([lab, v]); rc.push(null); };
    const nm = numName(L), m = view(V).m, ap = approx(L);
    let big = nm + " " + ap.text;
    if (isCarried(V, L) && V.cx.w) add("From the plane", V.cx.w);   // where this number came from
    if (L.kind === "root") {
        const r = Math.sqrt(L.n);
        if (perfect(L.n)) {
            big = nm + " = " + qText(L.s * r * NZ_Q);
            add("Rational?", "Yes: " + L.n + " is a perfect square, " + r + "² = " + L.n + ", so √" + L.n + " = " + r + " exactly.");
        } else add("Rational?", "No: " + L.n + " is not a perfect square, so " + (L.s < 0 ? "√" + L.n + " and its opposite " + nm + " are" : nm + " is") + " irrational. Its decimal never ends or repeats.");
    } else if (L.kind === "pi") {
        add("Rational?", "No: π is irrational. Its decimal 3.14159265… never ends or repeats.");
        add("Circles", "π is the distance around any circle divided by the distance across it.");
    } else {
        const D = longDiv(L.p, L.q), ap2 = Math.abs(L.p);
        if (L.show === "rep") {
            big = nm + " = " + fracText(L.p, L.q);
            const R = repSteps(L);
            add("As a fraction", R.rows.join("; "));
            add("Rational?", "Yes: a decimal that repeats is a fraction of whole numbers.");
        } else {
            big = nm + " = " + barText(D);
            const how = ap2 + " ÷ " + L.q + " = " + (D.end ? barText(Object.assign({}, D, { neg: false })) : dotText(Object.assign({}, D, { neg: false })));
            add("Long division", D.end ? how + ": the division ends, so the decimal ends." + (L.p < 0 ? " So " + nm + " = " + barText(D) + "." : "")
                : how + ": the remainder " + D.rem + " keeps coming back, so " + (D.rep.length > 1 ? "the digits " + D.rep + " repeat" : "the " + D.rep + " repeats") + " forever: " + barText(Object.assign({}, D, { neg: false })) + ".");
            const op = nzLands(V.set).find((x) => x.kind === "frac" && x.p === -L.p && x.q === L.q);
            if (op) add("Opposite", nm + " and " + numName(op) + " are opposites: " + p2(nm) + " + " + p2(numName(op)) + " = 0");
        }
    }
    if (!(L.kind === "root" && perfect(L.n))) {
        for (let S = NZ_Q; S >= m; S /= 10) { add(STEP_NAME[S], squeezeLine(L, S)); if (bracket(L, S).exact) break; }
        if (m > 1 && !bracket(L, m).exact) add("", "Zoom in ×10 to squeeze it between " + STEP_WORD[m / 10] + ".");
    }
    return { big, tone: "", rows, rich: rc, land: true };
}

/** What the minimized panel's chip says. */
export function nlzChip(V) {
    if (V.m === "find") { const L = nzNum(V.t); return L ? "Find " + numPlain(L) + (V.tries ? " · found " + V.hit : "") : "Find it"; }
    const L = nzLand(V); if (L) return numPlain(L) + " " + approx(L).text;
    const ps = nzPicked(V);
    if (ps.length === 2) return ps[0].id + " to " + ps[1].id + ": " + qText(Math.abs(ps[1].v - ps[0].v));
    if (ps.length === 1) return ps[0].id + " = " + qText(ps[0].v);
    return V.pins.length ? V.pins.length + (V.pins.length === 1 ? " pin" : " pins") : "Number line zoom";
}
