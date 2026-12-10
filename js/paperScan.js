/* ==========================================
   Anchor Board — paper tests that scan back in (Dec 10, 2026). The parts with no page: where everything sits on a
   printed sheet, the code strip that says whose sheet it is, the maths that lines a scan up with the sheet, and the
   rules that turn bubble darkness into an answer. Tested in Node (tools/assign/paperscan.test.mjs).

   Every printed page carries:
     - four square markers in its corners (ARUCO_MIP_25h7 ids 96-99, the same marker set as Card check, which uses
       ids 0-95 at most for a class), so a scan can be tilted, shrunk, shot on a phone or upside down;
     - a strip of 37 squares along the bottom: a black guard, 27 bits (the print run's code, the period, the student,
       the page), an 8-bit check, a black guard. A strip that fails the check is never guessed at;
     - one row of bubbles beside each question (A-E), or, for a question with no choices, two bubbles the teacher
       fills after marking it (right / missed).
   All positions are in inches from the top-left corner of the page's printed area. A print run's layout is saved
   on the test (def.ext.pr), so a scan is read against exactly the sheet that was printed.
========================================== */

export const DICT = "ARUCO_MIP_25h7";
export const MARK_IDS = [96, 97, 98, 99];        // top-left, top-right, bottom-right, bottom-left
export const M = 0.55;                            // marker side
export const PAPERS = {                           // the printed area (the page less 0.5 in margins, a little spare at the foot)
    letter: { w: 7.5, h: 9.9, label: "Letter (8.5 × 11 in)", css: "letter" },
    a4: { w: 7.27, h: 10.6, label: "A4", css: "A4" },
};
export const paperOf = (p) => PAPERS[p] || PAPERS.letter;
export const TOP = 1.05;                          // questions start under the header
export const FOOT = 0.8;                          // and stop this far above the bottom edge (the code strip lives there)
export const BUB_R = 0.13;                        // bubble radius
export const BUB_GAP = 0.36;                      // centre to centre
export const BUB_DY = 0.26;                       // bubble row centre below the top of a question's box
export const RIGHT_PAD = 0.12;                    // last bubble's edge to the printed area's right edge
export const LETTERS = "ABCDE";
export const MAX_CH = 5;
export const BLANK = 127;                         // student number on a copy with no name printed
export const MAX_PAGES = 16;

/* ---------- the code strip ---------- */
export const CELLS = 37, PITCH = 0.15, SQ = 0.115;
/** Cell centres along the strip, for a printed area w x h. */
export function stripCells(w, h) {
    const x0 = (w - CELLS * PITCH) / 2 + PITCH / 2, y = h - M / 2;
    return Array.from({ length: CELLS }, (_, i) => ({ x: x0 + i * PITCH, y }));
}
function crc8(bits) {
    let c = 0;
    for (const b of bits) { const top = ((c >> 7) & 1) ^ b; c = (c << 1) & 0xff; if (top) c ^= 0x07; }
    return c;
}
const toBits = (v, n) => Array.from({ length: n }, (_, i) => (v >> (n - 1 - i)) & 1);
const fromBits = (b) => b.reduce((v, x) => v * 2 + x, 0);
/** { run: 0-4095, per: 0-15, ni: 0-127, pg: 0-15 } -> 37 bits (1 = black). */
export function encodeId({ run, per, ni, pg }) {
    const data = [...toBits(run & 4095, 12), ...toBits(per & 15, 4), ...toBits(ni & 127, 7), ...toBits(pg & 15, 4)];
    return [1, ...data, ...toBits(crc8(data), 8), 1];
}
/** 37 bits -> { run, per, ni, pg }, or null when the guards or the check don't hold. */
export function decodeId(bits) {
    if (!bits || bits.length !== CELLS || bits[0] !== 1 || bits[CELLS - 1] !== 1) return null;
    const data = bits.slice(1, 28), ck = fromBits(bits.slice(28, 36));
    if (crc8(data) !== ck) return null;
    return { run: fromBits(data.slice(0, 12)), per: fromBits(data.slice(12, 16)), ni: fromBits(data.slice(16, 23)), pg: fromBits(data.slice(23, 27)) };
}
/** A print run's 12-bit code: the test and the exact layout, so a sheet from another test or an older print is never read as this one. */
export function runCode(testId, layoutSig) {
    let h = 2166136261;
    for (const ch of String(testId) + "|" + layoutSig) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    return (h ^ (h >>> 12) ^ (h >>> 24)) & 4095;
}

/* ---------- the layout ---------- */
/** Bubble centres for one question: n bubbles in a row at the right, y = its box top + BUB_DY. */
export function bubbleXs(w, n) {
    const last = w - RIGHT_PAD - BUB_R;
    return Array.from({ length: n }, (_, i) => +(last - (n - 1 - i) * BUB_GAP).toFixed(3));
}
/**
 * Pack questions onto pages. qs: [{ k, need }] in question order, need = the inches its text and choices take.
 * Each box gets at least minH (room to work), the page's spare room is shared out, and a question never splits.
 * Returns pages: [{ q: [{ k, top, h }] }] (inches; top from the printed area's top edge).
 */
export function pack(qs, paper, { minH = 1.5, work = 0.9 } = {}) {
    const P = paperOf(paper), room = P.h - TOP - FOOT, pages = [];
    let cur = [], used = 0;
    qs.forEach((x) => {
        const h = Math.min(room, Math.max(minH, (+x.need || 0) + work));
        if (cur.length && used + h > room + 1e-6) { pages.push(cur); cur = []; used = 0; }
        cur.push({ k: x.k, h }); used += h;
    });
    if (cur.length) pages.push(cur);
    return pages.map((list) => {
        const spare = Math.max(0, room - list.reduce((s, x) => s + x.h, 0)), add = Math.min(spare / list.length, 1.2);
        let y = TOP;
        return { q: list.map((x) => { const o = { k: x.k, top: +y.toFixed(3), h: +(x.h + add).toFixed(3) }; y += x.h + add; return o; }) };
    });
}
/** A short signature of a layout (paper + pages + bubble counts), for runCode. */
export const layoutSig = (paper, pages, kinds) => paper + ":" + pages.map((p) => p.q.map((x) => x.k + "@" + x.top + "/" + (kinds[x.k] || 0)).join(",")).join(";");

/* ---------- lining a scan up: a homography from page inches to picture pixels ---------- */
/** Where marker id's corners sit on the page (corner 0 is the marker's own top-left, clockwise). */
export function markerCorners(w, h) {
    const at = [[0, 0], [w - M, 0], [w - M, h - M], [0, h - M]];
    const out = {};
    MARK_IDS.forEach((id, i) => { const [x, y] = at[i]; out[id] = [{ x, y }, { x: x + M, y }, { x: x + M, y: y + M }, { x, y: y + M }]; });
    return out;
}
/** Least-squares homography from pairs [{ s: {x,y}, d: {x,y} }] (4 or more). Returns H (9 numbers, H[8] = 1) or null. */
export function homography(pairs) {
    if (!pairs || pairs.length < 4) return null;
    // normalise both sides (Hartley) so inches and pixels are on one scale
    const norm = (pts) => { const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
        const d = pts.reduce((s, p) => s + Math.hypot(p.x - cx, p.y - cy), 0) / pts.length || 1, k = Math.SQRT2 / d;
        return { k, cx, cy, f: (p) => ({ x: (p.x - cx) * k, y: (p.y - cy) * k }) }; };
    const ns = norm(pairs.map((p) => p.s)), nd = norm(pairs.map((p) => p.d));
    const A = Array.from({ length: 8 }, () => new Float64Array(8)), b = new Float64Array(8);
    const add = (row, v) => { for (let i = 0; i < 8; i++) { b[i] += row[i] * v; for (let j = 0; j < 8; j++) A[i][j] += row[i] * row[j]; } };
    pairs.forEach((p) => { const s = ns.f(p.s), d = nd.f(p.d);
        add([s.x, s.y, 1, 0, 0, 0, -s.x * d.x, -s.y * d.x], d.x);
        add([0, 0, 0, s.x, s.y, 1, -s.x * d.y, -s.y * d.y], d.y); });
    const h = solve(A, b); if (!h) return null;
    // undo the normalisation: H = Td^-1 * Hn * Ts
    const Hn = [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
    const Ts = [ns.k, 0, -ns.k * ns.cx, 0, ns.k, -ns.k * ns.cy, 0, 0, 1];
    const Tdi = [1 / nd.k, 0, nd.cx, 0, 1 / nd.k, nd.cy, 0, 0, 1];
    const H = mul3(Tdi, mul3(Hn, Ts));
    return H[8] ? H.map((v) => v / H[8]) : null;
}
function mul3(a, b) { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]); return o; }
function solve(A, b) {
    const n = b.length, m = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
        let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
        if (Math.abs(m[p][c]) < 1e-12) return null;
        [m[c], m[p]] = [m[p], m[c]];
        for (let r = 0; r < n; r++) if (r !== c) { const f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; }
    }
    return m.map((r, i) => r[n] / r[i]);
}
/** Page inches -> picture pixels. */
export function apply(H, x, y) { const w = H[6] * x + H[7] * y + H[8]; return { x: (H[0] * x + H[1] * y + H[2]) / w, y: (H[3] * x + H[4] * y + H[5]) / w }; }
/** How well the markers agree with the homography: the worst corner miss, in inches (a bent or misread page is large). */
export function fitError(H, pairs) {
    if (!H) return Infinity;
    // pixels per inch near the page centre, to turn a pixel miss back into inches
    const ppi = Math.hypot(apply(H, 1, 0).x - apply(H, 0, 0).x, apply(H, 1, 0).y - apply(H, 0, 0).y) || 1;
    return Math.max(...pairs.map((p) => { const q = apply(H, p.s.x, p.s.y); return Math.hypot(q.x - p.d.x, q.y - p.d.y) / ppi; }));
}

/* ---------- reading the marks ---------- */
/**
 * The darkness of one bubble: the middle of the bubble (inside the printed ring) against the paper just outside it.
 * sample(x, y) gives the picture's brightness (0-255) at page inches (x, y). Returns 0 (clean paper) to 1 (black).
 */
export function fillOf(sample, cx, cy, r = BUB_R) {
    const inner = [], ring = [];
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
        const dx = (i / 4) * r * 0.72, dy = (j / 4) * r * 0.72;
        if (dx * dx + dy * dy <= (r * 0.72) ** 2) inner.push(sample(cx + dx, cy + dy));
    }
    for (let a = 0; a < 24; a++) { const t = (a / 24) * Math.PI * 2; ring.push(sample(cx + Math.cos(t) * r * 1.55, cy + Math.sin(t) * r * 1.55)); }
    ring.sort((a, b) => a - b);
    const paper = Math.max(60, ring[Math.floor(ring.length * 0.75)]);
    const d = inner.map((v) => Math.max(0, Math.min(1, (paper - v) / paper)));
    return d.reduce((s, v) => s + v, 0) / d.length;
}
/**
 * Find one row of bubbles near where the page says it is: try small shifts and keep the one where the printed rings
 * line up best (a curled or creased page can be a little off from what the corner squares say). Returns
 * { dx, dy, score } (inches; score: how much darker the rings are than the paper around them, about 0.2+ when found).
 */
export function refineRow(sample, xs, cy, r = BUB_R, reach = 0.08) {
    const N = 20, ringAt = (cx, cy2, rr) => { let v = 0; for (let a = 0; a < N; a++) { const t = (a / N) * Math.PI * 2; v += sample(cx + Math.cos(t) * rr, cy2 + Math.sin(t) * rr); } return v / N; };
    const score = (dx, dy) => {
        let s = 0;
        xs.forEach((x) => {
            const cx = x + dx, c2 = cy + dy, out = ringAt(cx, c2, r * 1.5), paper = Math.max(60, out);
            const ring = Math.min(ringAt(cx, c2, r * 0.97), ringAt(cx, c2, r * 0.92), ringAt(cx, c2, r * 1.02));
            s += (out - ring) / paper;
        });
        return s / xs.length;
    };
    let best = { dx: 0, dy: 0, score: score(0, 0) };
    const scan = (cx, cy0, span, step) => { for (let dy = -span; dy <= span + 1e-9; dy += step) for (let dx = -span; dx <= span + 1e-9; dx += step) { const v = score(cx + dx, cy0 + dy); if (v > best.score + 1e-9) best = { dx: cx + dx, dy: cy0 + dy, score: v }; } };
    scan(0, 0, reach, 0.02);
    scan(best.dx, best.dy, 0.015, 0.005);
    // a ring where none was printed (one bubble-gap before the first or after the last) means the row was found one
    // bubble off: a page bent that far is never read as an answer
    const one = (x) => { const cx = x + best.dx, c2 = cy + best.dy, out = ringAt(cx, c2, r * 1.5), paper = Math.max(60, out);
        return (out - Math.min(ringAt(cx, c2, r * 0.97), ringAt(cx, c2, r * 0.92), ringAt(cx, c2, r * 1.02))) / paper; };
    const ghost = Math.max(one(xs[0] - BUB_GAP), one(xs[xs.length - 1] + BUB_GAP));
    return { dx: +best.dx.toFixed(3), dy: +best.dy.toFixed(3), score: Math.round(best.score * 1000) / 1000, ghost: Math.round(ghost * 1000) / 1000 };
}
export const RING_OK = 0.08;   // below this the printed rings weren't found: the row is shown to the teacher, never guessed
export const FILLED = 0.3, FAINT = 0.16, CLEAR = 0.1;
/**
 * One row of bubbles -> { pick: index or -1 (blank), sure: true/false, why: "" | "two" | "faint" | "erased" }.
 * Sure only when one bubble is plainly filled and the others plainly not, or every bubble is plainly empty.
 */
export function decide(fills) {
    const order = fills.map((f, i) => ({ f, i })).sort((x, y) => y.f - x.f), a = order[0], rest = order[1] ? order[1].f : 0;
    if (!a) return { pick: -1, sure: false, why: "faint" };
    if (a.f < FAINT) return a.f < CLEAR ? { pick: -1, sure: true, why: "" } : { pick: -1, sure: false, why: "faint" };   // nothing filled (or only a trace)
    if (rest >= FILLED) return { pick: a.i, sure: false, why: "two" };                  // two bubbles filled
    if (rest >= FAINT) return { pick: a.i, sure: false, why: "erased" };                // a second mark: an erased answer, or a light second fill
    if (a.f < FILLED) return { pick: a.i, sure: false, why: "faint" };                  // one light mark
    return { pick: a.i, sure: true, why: "" };
}
/** The code strip's cells (darkness 0-1 each) -> bits, using the two black guards and the gaps for the threshold. */
export function stripBits(darks) {
    if (!darks || darks.length !== CELLS) return null;
    const hi = (darks[0] + darks[CELLS - 1]) / 2, lo = Math.min(...darks);
    if (hi < 0.35 || hi - lo < 0.25) return null;
    const cut = (hi + lo) / 2;
    return darks.map((v) => (v >= cut ? 1 : 0));
}

/* ---------- a print run, saved on the test ---------- */
/**
 * What gets saved for one print run (def.ext.pr is a list, newest first, at most 6):
 *   { c: run code, at, pz: "letter" | "a4", pages: [{ q: [{ k, top, h, n, t }] }], per: ["1st", …], nm: { "1st": [names] } }
 * n = number of bubbles, t = "mc" (choices A…) or "tm" (teacher marks: right, missed).
 */
export function findRun(def, code) { return ((def && def.ext && def.ext.pr) || (def && def.pp && def.pp.pr) || []).find((r) => r && r.c === code) || null; }
export function keepRuns(list, run) { return [run].concat((list || []).filter((r) => r && r.c !== run.c)).slice(0, 6); }

/**
 * One read page -> what it says, or why it can't be used. read = { id: decodeId result, fills: [[..per bubble]] by question on that page }.
 * Returns { per, ni, pg, nm, qs: [{ k, t, pick, sure, why, fills }] }.
 */
export function pageAnswers(run, id, fillsByQ, lostByQ = []) {
    const page = run.pages[id.pg]; if (!page) return null;
    const per = run.per[id.per] || "", nm = id.ni === BLANK ? "" : ((run.nm && run.nm[per]) || [])[id.ni] || "";
    return { per, ni: id.ni, pg: id.pg, of: run.pages.length, nm,
        qs: page.q.map((q, j) => { const f = fillsByQ[j] || [], d = lostByQ[j] ? Object.assign(decide(f), { sure: false, why: "shift" }) : decide(f);
            return { k: q.k, t: q.t, n: q.n, pick: d.pick, sure: d.sure, why: d.why, fills: f.map((v) => Math.round(v * 100) / 100) }; }) };
}
/** Does a read code fit this test's print run (a period, a student or spare copy, and a page that exist)? */
export function idFits(run, id) {
    if (!run || !id) return false;
    const per = run.per[id.per]; if (per == null) return false;
    if (!(id.pg < run.pages.length)) return false;
    return id.ni === BLANK || id.ni < ((run.nm && run.nm[per]) || []).length;
}
/** How clearly the strip's squares split into black and white (the smallest gap to the cut, 0-0.5). */
export function stripMargin(darks) {
    if (!darks || darks.length !== CELLS) return 0;
    const hi = (darks[0] + darks[CELLS - 1]) / 2, lo = Math.min(...darks), cut = (hi + lo) / 2;
    return Math.min(...darks.map((v) => Math.abs(v - cut)));
}
/** A question's result from its pick: mc -> 1 right / 0 missed (blank is missed); tm -> bubble 0 right, 1 missed, blank not marked (null). */
export function okOf(q, keyIdx) {
    if (q.t === "tm") return q.pick === 0 ? 1 : q.pick === 1 ? 0 : null;
    if (q.pick < 0) return 0;
    return keyIdx >= 0 && q.pick === keyIdx ? 1 : 0;
}
