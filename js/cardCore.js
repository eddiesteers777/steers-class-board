/* ==========================================
   Anchor Board — Card check, the parts with no screen (Dec 9, 2026).
   Every student holds up a printed card. The square marker in the middle says which card it is (card 1 is the first
   name on the class list, card 2 the second…), and which edge points up says the answer: A on the top edge, B on the
   right, C on the bottom, D on the left. The teacher's phone reads the room (js/cardsPage.js, js/vendor/aruco.js).
   Nothing here is saved: the answers live on the phone until the next question.
========================================== */

export const CHOICES = ["A", "B", "C", "D"];
export const MAX_CARDS = 100;        // the ARUCO_MIP_25h7 marker set has 100 markers
export const DICT = "ARUCO_MIP_25h7";
export const MAX_ERR = 2;            // marker bits allowed wrong (the set's codes differ by 7 or more, so 2 can't be another card)

/** Which letter is on top, from a marker's corners (corner 0 is the marker's own top-left, clockwise).
    Returns { a: "A".."D", off } where off is how far (degrees) the card is from straight; null when it's held
    near a diagonal (more than 30° off), where top and side can't be told apart. */
export function answerOf(corners) {
    if (!Array.isArray(corners) || corners.length !== 4) return null;
    const [p0, p1, p2, p3] = corners;
    const ux = (p0.x + p1.x - p2.x - p3.x) / 2, uy = (p0.y + p1.y - p2.y - p3.y) / 2;   // the marker's "up", in the picture
    if (!ux && !uy) return null;
    let deg = Math.atan2(ux, -uy) * 180 / Math.PI;   // 0 = up is up, 90 = turned a quarter clockwise
    deg = ((deg % 360) + 360) % 360;
    const k = Math.round(deg / 90) % 4, off = Math.abs(deg - Math.round(deg / 90) * 90);
    if (off > 30) return null;
    // turned a quarter clockwise, the left edge (D) is on top; half, the bottom (C); three quarters, the right (B)
    return { a: ["A", "D", "C", "B"][k], off: Math.round(off) };
}

/** The card's centre and size in the picture (for the green ring drawn over it). */
export function boxOf(corners) {
    const xs = corners.map((p) => p.x), ys = corners.map((p) => p.y);
    const cx = xs.reduce((a, b) => a + b, 0) / 4, cy = ys.reduce((a, b) => a + b, 0) / 4;
    return { cx, cy, r: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 };
}

/* ---------- one question's answers ----------
   A card counts once two looks agree (two frames, or one photo plus a tap to keep it), so a card turning mid-scan
   never counts the letter it passed through. The newest steady answer wins: a student can change their mind. */
export function newRound() { return { got: {}, seen: {} }; }

/** A look at one card. Returns true when its counted answer changed. */
export function see(R, id, a, at, { steady = 2, photo = false } = {}) {
    if (!(id >= 0 && id < MAX_CARDS) || CHOICES.indexOf(a) < 0) return false;
    const s = R.seen[id] && R.seen[id].a === a && at - R.seen[id].at < 2500 ? { a, n: R.seen[id].n + 1, at } : { a, n: 1, at };
    R.seen[id] = s;
    if (!photo && s.n < steady) return false;
    if (R.got[id] && R.got[id].a === a) { R.got[id].at = at; return false; }
    R.got[id] = { a, at };
    return true;
}

/** The tally for a class of n names: counts per letter, who's in, who's missing, and right/wrong when a key is set. */
export function tally(R, names, key) {
    const n = CHOICES.map(() => 0), who = [], missing = [];
    names.forEach((name, i) => {
        const g = R.got[i];
        if (g) { n[CHOICES.indexOf(g.a)]++; who.push({ i, name, a: g.a, ok: key ? g.a === key : null }); }
        else missing.push({ i, name });
    });
    const inn = who.length, right = key ? who.filter((w) => w.ok).length : 0;
    return { n, in: inn, of: names.length, who, missing, right, pct: key && inn ? Math.round(100 * right / inn) : null,
        stray: Object.keys(R.got).map(Number).filter((i) => i >= names.length) };   // a card past the end of the class list
}

/** Which cards to print: every name, or a few by number. Card i is the i-th name (0-based), printed as i + 1. */
export function cardsFor(names, only) {
    const all = names.slice(0, MAX_CARDS).map((name, i) => ({ id: i, num: i + 1, name }));
    return Array.isArray(only) && only.length ? all.filter((c) => only.includes(c.id)) : all;
}

/* ---------- saved checks: Class Tracker (Dec 9) ----------
   "Save to Class Tracker" on Card check keeps one question's answers, by name, so Class Tracker can show them:
     teacher/{uid}/cards/{YYYY-MM-DD} = { day, v: 1, q: { <id>: CHECK } }   (teacher only, never read by a screen)
     CHECK = { p: "1st", at: ms, key: "" or "A".."D", of: class size, a: [{ n: name, c: "B" }, ...] }  (only cards that were read; Firestore takes no arrays inside arrays)
   Written one question at a time (merge), so two saves never wipe each other. Taking a save back sets x: 1. */
export const sameKid = (a, b) => String(a || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "") === String(b || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** The saved shape for one question, from tally() (names only for the cards that were read). */
export function checkOf(t, period, key, at) {
    return { p: String(period || "").slice(0, 24), at: +at || Date.now(), key: CHOICES.includes(key) ? key : "", of: t.of, a: t.who.map((w) => ({ n: w.name, c: w.a })), x: 0 };
}

/** One day's saved checks, oldest first, optionally for one period. Anything odd is dropped. */
export function checks(doc, period) {
    const q = (doc && doc.q) || {};
    return Object.keys(q).map((id) => {
        const c = q[id];
        if (!c || c.x || typeof c.p !== "string" || !Array.isArray(c.a)) return null;
        const a = c.a.filter((r) => r && typeof r.n === "string" && CHOICES.includes(r.c)).map((r) => [r.n.slice(0, 60), r.c]);   // [name, letter] from here on
        const key = CHOICES.includes(c.key) ? c.key : "", n = CHOICES.map((L) => a.filter((r) => r[1] === L).length);
        const right = key ? n[CHOICES.indexOf(key)] : 0;
        return { id, day: doc.day || "", p: c.p, at: +c.at || 0, key, of: Math.max(a.length, +c.of || 0), a, n, in: a.length, right, pct: key && a.length ? Math.round(100 * right / a.length) : null };
    }).filter((c) => c && (!period || c.p === period)).sort((x, y) => x.at - y.at);
}

/** One student's card checks across day documents ([{ day, q }]), newest first.
    Returns { asked, answered, keyed, right, list: [{ day, at, a, key, ok }] } (a = "" when their card wasn't read). */
export function kidChecks(docs, period, name) {
    const out = { asked: 0, answered: 0, keyed: 0, right: 0, list: [] };
    (docs || []).forEach((d) => checks(d, period).forEach((c) => {
        const r = c.a.find((x) => sameKid(x[0], name)), a = r ? r[1] : "";
        out.asked++;
        if (a) { out.answered++; if (c.key) { out.keyed++; if (a === c.key) out.right++; } }
        out.list.push({ day: c.day, at: c.at, a, key: c.key, ok: a && c.key ? a === c.key : null });
    }));
    out.list.sort((x, y) => y.at - x.at);
    return out;
}

/** The class's card checks across day documents, for Student Progress (Dec 9). Newest first.
    missers: roster students wrong on at least `miss` of the last `last` checks with an answer key that read their card,
    worst first. Kept apart from scores: nothing here changes a score, group or target. */
export function classCards(docs, period, roster, last = 5, miss = 2) {
    const list = [];
    (docs || []).forEach((d) => checks(d, period).forEach((c) => list.push(c)));
    list.sort((x, y) => y.at - x.at);
    const keyed = list.filter((c) => c.key && c.in), inAll = keyed.reduce((s, c) => s + c.in, 0), rightAll = keyed.reduce((s, c) => s + c.right, 0);
    const missers = [];
    (roster || []).forEach((name) => {
        const mine = []; keyed.forEach((c) => { if (mine.length >= last) return; const r = c.a.find((x) => sameKid(x[0], name)); if (r) mine.push(r[1] === c.key); });
        const wrong = mine.filter((ok) => !ok).length;
        if (wrong >= miss) missers.push({ s: name, right: mine.length - wrong, of: mine.length, wrong });
    });
    missers.sort((a, b) => b.wrong - a.wrong || a.right - b.right || a.s.localeCompare(b.s));
    return { list, count: list.length, keyed: keyed.length, pct: inAll ? Math.round(100 * rightAll / inAll) : null, missers };
}
