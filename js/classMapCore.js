/* ==========================================
   Anchor Board — the class map (Plane explorer Phase 4, Dec 16; Eddie: "yes, build 4a and 4b").
   Plane explorer or Number line zoom in Find it sends its point as a Live notes check-in ("Tap (2, −5)", "Tap √30").
   Each Chromebook opens a blank copy of the grid or the line that never says where the student's own tap is (no
   coordinates until the check-in closes, so nobody nudges a point until a label reads right). The student taps, then
   Send my point: one save, an ordinary check-in answer. The board's Answers view (js/classMap.js) draws every tap on one
   plane, or stacked on one number line, with no names: a count per spot, and, once the teacher shows which is right,
   a green ring and the common slips by name.
   This file is the plain logic both sides share, with no page or database: what a panel sends, the blank copy, reading
   answers back, right or not on the number line, the slips, and the spots to draw.
========================================== */
import * as PL from "./planeCore.js?v=5";
import * as NZ from "./nlzCore.js?v=3";

/** What panel k sends from its board state when it is in Find it with a point or a number showing: the check-in (the
    question, its key, the blank copy, and cm, the kind of class map). null otherwise (the panel is sent to explore). */
export function sendOf(k, raw) {
    if (k === "plane") {
        const P = PL.cleanPlane(raw);
        if (P.m !== "find" || !P.t) return null;
        const t = PL.ptText(P.t);
        return { q: "Tap " + t, a: t, al: [], tool: "plane", ts: JSON.stringify(blindPlane(P)), cm: "pt" };
    }
    if (k === "nlz") {
        const V = NZ.cleanNlz(raw), L = V.m === "find" && V.t ? NZ.nzNum(V.t) : null;
        if (!L) return null;
        const nm = NZ.numName(L);
        // nz stays in the teacher's session (the room the students read never holds it): the number and the board's small tick
        return { q: "Tap " + nm, a: nm, al: [], tool: "nlz", ts: JSON.stringify(blindNlz(V)), cm: "nz", nz: { t: L.id, m: NZ.view(V).m } };
    }
    return null;
}
/** A student's blank plane: Find it with nothing to find, on the same snap (wholes or halves). bl: one unlabelled point. */
export function blindPlane(P) { return { m: "find", pins: [], sel: [], last: null, sn: P && P.sn === 2 ? 2 : 1, t: null, a: null, hit: 0, tries: 0, bl: 1 }; }
/** A student's blank number line: the board's own window (same zoom, same place), with no landmarks. */
export function blindNlz(V) { return { m: "find", set: "off", z: V.z, k: V.k, pins: [], sel: [], t: null, a: null, hit: 0, tries: 0, bl: 1 }; }

/* ---------- reading answers ---------- */
const plain = (t) => String(t == null ? "" : t).replace(/[−–]/g, "-").replace(/\s+/g, "");
/** "(2, −5)" → [2, −5]: a point on the grid (wholes or halves), or null. */
export function parsePt(t) {
    const m = plain(t).match(/^\(?(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\)?$/);
    if (!m) return null;
    const p = [+m[1] || 0, +m[2] || 0];
    return p.every((v) => Math.abs(v) <= PL.PL_R && Number.isInteger(v * 2)) ? p : null;
}
/** "5.5" or "−2.75" → ten-thousandths (55000, −27500), worked out from the digits (no rounding), or null. */
export function parseQ(t) {
    const s = plain(t);
    if (!/^-?\d{1,3}(\.\d{1,4})?$/.test(s)) return null;
    const neg = s[0] === "-", [w, f = ""] = s.replace("-", "").split(".");
    const v = (Number(w) * NZ.NZ_Q + Number(f.padEnd(4, "0"))) * (neg ? -1 : 1) + 0;   // + 0: never −0
    return Math.abs(v) <= NZ.NZ_LIM ? v : null;
}
/** Is the value v (ten-thousandths) within one small tick m of the number L? Exact, the rule Find it uses. */
const near = (L, v, m) => NZ.cmpNum(L, v - m) >= 0 && NZ.cmpNum(L, v + m) <= 0;
/** Right on the number line: the answer text is within one small tick of the number sent. */
export function nzNear(nz, y) {
    const L = nz && NZ.nzNum(nz.t), v = parseQ(y), m = nz ? Math.round(+nz.m) : 0;
    return !!L && v !== null && m > 0 && near(L, v, m);
}

/* ---------- the slips, by name (shown on the board only after "Show which is right") ---------- */
/** A wrong point next to the point asked for: the four common slips, or "" for anything else. */
export function pointWhy(t, p) {
    const [a, b] = t, [x, y] = p;
    if (x === a && y === b) return "";
    if (x === b && y === a && a !== b) return x === -a && y === -b ? "x and y swapped, or both signs flipped" : "x and y swapped";   // (5, −5) → (−5, 5) is both
    if (x === -a && y === b && a) return "wrong sign on x";
    if (x === a && y === -b && b) return "wrong sign on y";
    if (x === -a && y === -b && a && b) return "both signs flipped";
    return "";
}
/** The whole number whose square is just below n: isqrt(30) = 5. */
function isqrt(n) { let r = Math.floor(Math.sqrt(n)); while (r * r > n) r--; while ((r + 1) * (r + 1) <= n) r++; return r; }
/** A wrong tap on the number line: the opposite side of 0, or (for a square root that isn't whole) right on the whole
    number just below or just above it, the square root of the perfect square below or above: { long, short } or null. */
export function nzWhy(nz, v) {
    const L = nz && NZ.nzNum(nz.t), m = nz ? Math.round(+nz.m) : 0;
    if (!L || v === null || !(m > 0) || near(L, v, m)) return null;
    if (v && near(L, -v, m)) return { long: "the opposite sign", short: "opposite sign" };
    if (L.kind === "root") {
        const r = isqrt(L.n), sg = L.s < 0 ? "−" : "";
        if (r * r !== L.n) {
            if (v === L.s * r * NZ.NZ_Q) return { long: sg + "√" + r * r + " (the square below)", short: sg + "√" + r * r };
            if (v === L.s * (r + 1) * NZ.NZ_Q) return { long: sg + "√" + (r + 1) * (r + 1) + " (the square above)", short: sg + "√" + (r + 1) * (r + 1) };
        }
    }
    return null;
}

/* ---------- the spots to draw ---------- */
const answered = (res, ids) => ids.map((id) => res && res[id]).filter((r) => r && !r.none && String(r.y || "").trim());
/** Right first, then the most taps, then left to right. */
const rank = (a, b) => (b.ok === true) - (a.ok === true) || b.n - a.n || a.key.localeCompare(b.key);
/** Right when it matches the key or the teacher counted it (the Remote's ok); with a key, anything else is not right. */
const okOf = (oks, right, keyed) => (right || oks.some((x) => x === true) ? true : keyed || (oks.length && oks.every((x) => x === false)) ? false : null);
/** The plane: every answer that is a point, as a spot with how many tapped it, right or not, and its slip.
    res = { id: { y, ok, none } } (the Remote's check-in results); ids: the students it was for; a: the key, "(2, −5)".
    → { t, spots: [{ key, p, n, ok, why }], total, other } (other: answers that aren't a point, left off the map). */
export function planeMap(res, ids, a) {
    const t = parsePt(a), by = new Map(), list = answered(res, ids);
    let other = 0;
    list.forEach((r) => {
        const p = parsePt(r.y); if (!p) { other++; return; }
        const key = p.join(","); let s = by.get(key);
        if (!s) { s = { key, p, n: 0, oks: [], why: t ? pointWhy(t, p) : "" }; by.set(key, s); }
        s.n++; s.oks.push(r.ok);
    });
    const spots = [...by.values()].map((s) => ({ key: s.key, p: s.p, n: s.n, ok: okOf(s.oks, !!t && s.p[0] === t[0] && s.p[1] === t[1], !!t), why: s.why })).sort(rank);
    return { t, spots, total: list.length, other };
}
/** The number line: every answer that is a number, stacked by value, right (within one small tick) or not, and its slip.
    → { L, tv, m, spots: [{ key, v, n, ok, why }], total, other, right } (tv: the number in ten-thousandths, rounded,
    for drawing only; right: how many taps were right). */
export function lineMap(res, ids, nz) {
    const L = nz && NZ.nzNum(nz.t), m = nz ? Math.round(+nz.m) : 0, by = new Map(), list = answered(res, ids);
    let other = 0;
    list.forEach((r) => {
        const v = parseQ(r.y); if (v === null) { other++; return; }
        const key = String(v); let s = by.get(key);
        if (!s) { s = { key, v, n: 0, oks: [], why: L ? nzWhy(nz, v) : null }; by.set(key, s); }
        s.n++; s.oks.push(r.ok);
    });
    const spots = [...by.values()].map((s) => ({ key: s.key, v: s.v, n: s.n, ok: okOf(s.oks, !!L && m > 0 && near(L, s.v, m), !!L && m > 0), why: s.why }))
        .sort((a, b) => rank(a, b) || a.v - b.v);
    const right = spots.filter((s) => s.ok === true).reduce((t, s) => t + s.n, 0);
    return { L, tv: L ? Math.round(NZ.numVal(L) * NZ.NZ_Q) : null, m, spots, total: list.length, other, right };
}
/** The dot plot's window: every tap and the number, with room either side, on the send's small ticks (at least ten of
    them). lo and hi are whole numbers of ticks (ten-thousandths). */
export function lineWindow(vals, tv, m) {
    const all = vals.concat(tv === null || tv === undefined ? [] : [tv]);
    if (!all.length || !(m > 0)) return { lo: 0, hi: 10 * (m > 0 ? m : 1000) };
    let lo = Math.min(...all), hi = Math.max(...all);
    const pad = Math.max(2 * m, Math.ceil(((hi - lo) * 0.08) / m) * m);
    lo = Math.floor((lo - pad) / m) * m; hi = Math.ceil((hi + pad) / m) * m;
    if (hi - lo < 10 * m) { const c = Math.round((lo + hi) / 2 / m) * m; lo = c - 5 * m; hi = c + 5 * m; }
    return { lo: lo + 0, hi: hi + 0 };
}
/** The most small ticks the dot plot shows when it can, so neighbouring stacks stay apart on the board. */
export const MAXT = 40;
/** The dot plot's window with the taps it leaves out. Every tap and the number fit when that is at most MAXT small ticks;
    otherwise the busiest stretch of MAXT ticks that keeps the number at least 5 ticks from either end (with two more
    ticks of room at each end), the taps left out counted at each end, unless that would leave out more than a quarter of the taps (then every tap, closer
    together). spots: [{ v, n }] → { lo, hi, left, right }. */
export function lineView(spots, tv, m) {
    const w = lineWindow(spots.map((s) => s.v), tv, m), all = { lo: w.lo, hi: w.hi, left: 0, right: 0 };
    if (!(m > 0) || tv === null || tv === undefined || (w.hi - w.lo) / m <= MAXT) return all;
    const total = spots.reduce((t, s) => t + s.n, 0), c = Math.round(tv / m);
    let best = null;
    for (let k = c - (MAXT - 5); k <= c - 5; k++) {
        const lo = k * m, hi = (k + MAXT) * m, inn = spots.reduce((t, s) => t + (s.v >= lo && s.v <= hi ? s.n : 0), 0), off = Math.abs((lo + hi) / 2 - tv);
        if (!best || inn > best.inn || (inn === best.inn && off < best.off)) best = { lo, hi, inn, off };
    }
    if ((total - best.inn) * 4 > total) return all;
    // two ticks of room at each end, so a stack is never drawn on top of the count past that end
    const lo = best.lo - 2 * m, hi = best.hi + 2 * m, out = (f) => spots.reduce((t, s) => t + (f(s.v) ? s.n : 0), 0);
    return { lo: lo + 0, hi: hi + 0, left: out((v) => v < lo), right: out((v) => v > hi) };
}
/** Labels that don't cover each other or the dots. items: for each label, the places it could go, best first, as boxes
    { x, y, w, h } (left, top, width, height); fixed: boxes already taken (dots, the ring, the answer's label); bounds:
    the box every label must stay inside. Each label takes the first place that overlaps nothing taken and stays inside,
    or else the place that overlaps least, and that place is then taken. → the chosen place's index for each label. */
export function fitLabels(items, fixed, bounds) {
    const taken = fixed.slice();
    const over = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    const inside = (a) => !bounds || (a.x >= bounds.x - 1e-9 && a.y >= bounds.y - 1e-9 && a.x + a.w <= bounds.x + bounds.w + 1e-9 && a.y + a.h <= bounds.y + bounds.h + 1e-9);
    return items.map((places) => {
        let pick = -1, best = Infinity;
        for (let i = 0; i < places.length && best > 0; i++) {
            const cost = taken.reduce((t, o) => t + over(places[i], o), 0) + (inside(places[i]) ? 0 : 1e6);
            if (cost < best) { best = cost; pick = i; }
        }
        if (pick >= 0) taken.push(places[pick]);
        return pick;
    });
}
/** The label step for the window: the labelled step (ten small ticks), or a wider one so there are at most 12 labels. */
export function labelStep(lo, hi, m) {
    const U = 10 * m;
    for (const s of [U, 2 * U, 5 * U, 10 * U, 20 * U, 50 * U]) if ((hi - lo) / s <= 12) return s;
    return 100 * U;
}
