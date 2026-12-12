/* ==========================================
   Anchor Board — This or That (Math tools, "tot"): the model only (no DOM, no Firebase).
   Eddie, 2026-12-12: "a panel for when I get to probability ... they walk into class and on the board they select
   (this or that) and then for the bell ringer we breakdown the results and they have specific questions to answer based
   on the results they see on the board", with a graph the teacher picks and a set number of questions.
   He picked all three ways to vote: tap the board, Chromebooks (the /join code), and printed cards (Card check).

   The state is S.tools.mt.tot, shared like every math tool:
     q     the question, ch [{ n: name, i: icon }] 2 to 4 choices
     how   "board" | "cb" | "card"           st  "set" | "vote" | "res"
     c     a count for each choice            log the board's taps in order (for Undo last tap), up to 80
     hide  1: the counts stay hidden while the vote is open      bell 1: the results show themselves at the bell
     g     the graph: bar, pie, tape (percent bar), pict (picture), grid (out of 100)
     nq    1 to 6 questions   lv 1 on-ramp, 2 on level, 3 stretch   ks the question kinds, in order   pop "if N students voted"
     sa    which answers are showing (a flag for each question)
     code  the Chromebook room's code (how "cb")   inn / of: Chromebooks or cards in, and out of how many
     t0    when the vote opened   per the period it is for   hist [{ d, p, q, ch, c }] each finished vote, counts only
   Saved state can come from another device, so cleanTot() keeps only what is known, in range.
   Nothing here names a school, a teacher or a state: the questions say "if N students voted" with the teacher's N.
========================================== */

export const TOT_MAX = 4;
export const LOCK_MS = 2000;                 // the board waits this long between taps
export const GRAPHS = [["bar", "Bar"], ["pie", "Circle"], ["tape", "Percent bar"], ["pict", "Picture"], ["grid", "Out of 100"]];
export const KINDS = [["frac", "Fraction"], ["pct", "Percent"], ["pred", "Predict"], ["eq", "Equal chance"], ["not", "Not"], ["or", "Either"], ["cmp", "Compare periods"]];
export const LEVELS = [[1, "On-ramp"], [2, "On level"], [3, "Stretch"]];
export const HOWS = [["board", "Tap the board"], ["cb", "Chromebooks"], ["card", "Cards"]];
export const CARD_L = ["A", "B", "C", "D"];
export const COLS = ["#F2B33D", "#5FA8F0", "#4FC18F", "#E6788A"];

/* Line icons, 24 x 24, drawn with the panel's stroke (no emoji). A choice with no icon shows its first letter. */
export const ICONS = {
    pizza: '<path d="M3.5 6.5C9 3.5 15 3.5 20.5 6.5L12 21z"/><path d="M5 9.2c4.6-2 9.4-2 14 0"/><circle cx="10" cy="11.5" r="1.2"/><circle cx="14.2" cy="13" r="1.1"/><circle cx="11.6" cy="16" r="1"/>',
    taco: '<path d="M2.5 17.5a9.5 9.5 0 0 1 19 0z"/><path d="M5.5 14.5c1.2-1.2 2.4-1.2 3.6 0s2.4 1.2 3.6 0 2.4-1.2 3.6 0 2-1 2.6-.4"/>',
    burger: '<path d="M4 11a8 6 0 0 1 16 0z"/><path d="M3.5 14h17"/><path d="M4 17h16a0 0 0 0 1 0 0 2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>',
    dog: '<path d="M7 9.5V6.8a5 5 0 0 1 10 0v2.7"/><path d="M7 7L3.5 5.5 4.5 11 7 10M17 7l3.5-1.5-1 5.5L17 10"/><path d="M7 10v3a5 5 0 0 0 10 0v-3"/><circle cx="10" cy="11" r=".6"/><circle cx="14" cy="11" r=".6"/><path d="M11 14.5h2l-1 1z"/>',
    cat: '<path d="M5 20V9l-1-5.5L8.5 6.5h7L20 3.5 19 9v11"/><path d="M5 20h14"/><circle cx="9.5" cy="12" r=".7"/><circle cx="14.5" cy="12" r=".7"/><path d="M11 15h2l-1 1z"/>',
    fish: '<path d="M3 12c4-6 10-6 14 0-4 6-10 6-14 0z"/><path d="M17 12l4-4v8z"/><circle cx="8" cy="11" r=".7"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
    snow: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6"/><path d="M9.5 4l2.5 2 2.5-2M9.5 20l2.5-2 2.5 2"/>',
    moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
    book: '<path d="M12 6.5C10 5 6.5 4.5 3.5 5v13c3-.5 6.5 0 8.5 1.5 2-1.5 5.5-2 8.5-1.5V5c-3-.5-6.5 0-8.5 1.5z"/><path d="M12 6.5v13"/>',
    game: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 10.5v4M5.5 12.5h4"/><circle cx="15.5" cy="11.5" r=".8"/><circle cx="17.5" cy="13.8" r=".8"/>',
    ball: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 3-1.5 4.5h-5L8 10.5z"/><path d="M12 3v4.5M16 10.5l4.5-1.5M14.5 15l2.5 4M9.5 15l-2.5 4M8 10.5L3.5 9"/>',
    music: '<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    beach: '<path d="M12 21V9"/><path d="M4 10a8 6 0 0 1 16 0c-2.7-1.5-5.3-1.5-8 0-2.7-1.5-5.3-1.5-8 0z"/><path d="M3 21h18"/>',
    mountain: '<path d="M2.5 20l7-12 4 6.5 2.5-3.5 5.5 9z"/><path d="M7.6 11.2l1.9 1.3 1.6-1.6"/>',
    cookie: '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="10" r="1"/><circle cx="10.5" cy="15" r="1"/><circle cx="15.5" cy="15.5" r=".8"/>',
    icecream: '<path d="M7 10a5 5 0 0 1 10 0z"/><path d="M7 10l5 11 5-11"/>',
    apple: '<path d="M12 7.5c-2-1.5-7-1.5-7 4.5 0 4 3 8.5 5 8.5 1 0 1.3-.6 2-.6s1 .6 2 .6c2 0 5-4.5 5-8.5 0-6-5-6-7-4.5z"/><path d="M12 7.5c0-2 .8-3.5 2.5-4.5"/>',
    car: '<path d="M3.5 16v-3.5l2-5h13l2 5V16z"/><path d="M3.5 12.5h17"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/>',
    plane: '<path d="M2.5 13.5l19-6-3 4.5 3 2.5-6-.5-5 5.5v-5z"/>',
    phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
    pencil: '<path d="M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="M14 6.5l3 3"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1-4.5-4.3 6.1-.8z"/>',
    heart: '<path d="M12 20s-8-4.8-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.2 12 20 12 20z"/>',
    paw: '<circle cx="12" cy="15.5" r="3.5"/><circle cx="6.5" cy="10" r="1.8"/><circle cx="10" cy="6.5" r="1.8"/><circle cx="14" cy="6.5" r="1.8"/><circle cx="17.5" cy="10" r="1.8"/>',
    cup: '<path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3.5v2M11 3.5v2"/>',
    tv: '<rect x="2.5" y="5" width="19" height="13" rx="2"/><path d="M8 21h8M9 2.5l3 2.5 3-2.5"/>',
    run: '<circle cx="14.5" cy="4.5" r="1.8"/><path d="M8 21l3-6 3 2.5V21M6 12l3.5-4h5l2.5 3.5 3 .5"/><path d="M11 15l1.5-7"/>',
};
export const ICON_KEYS = Object.keys(ICONS);

/* 40 ready this-or-thats: [name, icon, name, icon]. Plain, school-safe, nothing tied to one place. */
export const IDEAS = [
    ["Pizza", "pizza", "Tacos", "taco"], ["Dogs", "dog", "Cats", "cat"], ["Summer", "sun", "Winter", "snow"], ["Morning", "sun", "Night", "moon"],
    ["Books", "book", "Video games", "game"], ["Beach", "beach", "Mountains", "mountain"], ["Cookies", "cookie", "Ice cream", "icecream"],
    ["Burgers", "burger", "Pizza", "pizza"], ["Music", "music", "Sports", "ball"], ["Car trip", "car", "Plane trip", "plane"],
    ["Texting", "phone", "Calling", "phone"], ["Pencil", "pencil", "Pen", "pencil"], ["Apples", "apple", "Cookies", "cookie"],
    ["Hot cocoa", "cup", "Lemonade", "cup"], ["Movies", "tv", "Books", "book"], ["Running", "run", "Swimming", "beach"],
    ["Fish", "fish", "Birds", "star"], ["Ice cream", "icecream", "Cake", "star"], ["Sunrise", "sun", "Sunset", "moon"],
    ["Snow day", "snow", "Beach day", "beach"], ["Read it", "book", "Watch it", "tv"], ["Board games", "star", "Video games", "game"],
    ["Basketball", "ball", "Soccer", "ball"], ["Pets", "paw", "No pets", "heart"], ["Early bird", "sun", "Night owl", "moon"],
    ["Breakfast", "cup", "Dinner", "burger"], ["Sweet", "cookie", "Salty", "pizza"], ["City", "car", "Country", "mountain"],
    ["Superpower: fly", "plane", "Superpower: invisible", "star"], ["Draw", "pencil", "Build", "star"],
    // three and four choices
    ["Dogs", "dog", "Cats", "cat", "Fish", "fish"], ["Pizza", "pizza", "Tacos", "taco", "Burgers", "burger"],
    ["Spring", "sun", "Summer", "beach", "Winter", "snow"], ["Read", "book", "Play", "game", "Listen", "music"],
    ["Car", "car", "Plane", "plane", "Ship", "beach"], ["Cookies", "cookie", "Ice cream", "icecream", "Apples", "apple"],
    ["Morning", "sun", "Afternoon", "cup", "Night", "moon"], ["Run", "run", "Bike", "car", "Swim", "beach"],
    ["Dogs", "dog", "Cats", "cat", "Fish", "fish", "No pet", "heart"], ["Phone", "phone", "TV", "tv", "Book", "book", "Game", "game"],
];
export const ideaQ = (row) => { const n = []; for (let i = 0; i < row.length; i += 2) n.push(row[i]); return n.length === 2 ? n[0] + " or " + n[1] + "?" : n.slice(0, -1).join(", ") + " or " + n[n.length - 1] + "?"; };
export const ideaCh = (row) => { const c = []; for (let i = 0; i < row.length; i += 2) c.push({ n: row[i], i: row[i + 1] }); return c; };

const int = (v, d) => { const n = Math.round(+v); return Number.isFinite(n) ? n : d; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const cint = (v, a, b, d) => clamp(int(v, d), a, b);
const str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").slice(0, n);
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };

export function totDefault() {
    return { q: "Pizza or Tacos?", ch: [{ n: "Pizza", i: "pizza" }, { n: "Tacos", i: "taco" }], how: "board", st: "set", c: [0, 0], log: [],
        hide: 1, bell: 1, g: "bar", nq: 4, lv: 2, ks: ["frac", "pct", "pred", "eq"], pop: 100, sa: [], code: "", inn: 0, of: 0, t0: 0, per: "", hist: [] };
}
export function cleanTot(o) {
    const d = totDefault(); if (!o || typeof o !== "object") return d;
    const ch = Array.isArray(o.ch) ? o.ch.slice(0, TOT_MAX).map((x) => ({ n: str(x && x.n, 24).trim(), i: ICONS[x && x.i] ? x.i : "" })).filter((x) => x.n) : [];
    const T = { q: str(o.q, 80).trim() || d.q, ch: ch.length >= 2 ? ch : d.ch, how: HOWS.some((h) => h[0] === o.how) ? o.how : "board",
        st: ["set", "vote", "res"].includes(o.st) ? o.st : "set", hide: o.hide ? 1 : 0, bell: o.bell ? 1 : 0,
        g: GRAPHS.some((g) => g[0] === o.g) ? o.g : "bar", nq: cint(o.nq, 1, 6, 4), lv: cint(o.lv, 1, 3, 2),
        ks: Array.isArray(o.ks) ? KINDS.map((k) => k[0]).filter((k) => o.ks.includes(k)) : d.ks.slice(), pop: cint(o.pop, 10, 100000, 100),
        code: /^[1-9][0-9]{5}$/.test(o.code) ? o.code : "", inn: cint(o.inn, 0, 999, 0), of: cint(o.of, 0, 999, 0), t0: clamp(+o.t0 || 0, 0, 1e14), per: str(o.per, 24) };
    if (!T.ks.length) T.ks = ["frac"];
    const k = T.ch.length;
    T.c = Array.from({ length: k }, (_, i) => cint(Array.isArray(o.c) ? o.c[i] : 0, 0, 9999, 0));
    T.log = Array.isArray(o.log) ? o.log.slice(-80).map((v) => cint(v, 0, k - 1, 0)) : [];
    T.sa = Array.from({ length: 6 }, (_, i) => !!(Array.isArray(o.sa) && o.sa[i]));
    T.hist = Array.isArray(o.hist) ? o.hist.slice(-24).map((h) => ({ d: str(h && h.d, 10), p: str(h && h.p, 24), q: str(h && h.q, 80),
        ch: Array.isArray(h && h.ch) ? h.ch.slice(0, TOT_MAX).map((x) => str(x, 24)) : [], c: Array.isArray(h && h.c) ? h.c.slice(0, TOT_MAX).map((v) => cint(v, 0, 9999, 0)) : [] }))
        .filter((h) => h.d && h.ch.length >= 2 && h.c.length === h.ch.length) : [];
    return T;
}

export const total = (T) => T.c.reduce((a, x) => a + x, 0);
export const perLabel = (p) => (p ? (/^\d/.test(p) ? p + " period" : p) : "");

/* ---------- voting ---------- */
/** The board's tap. cap: the class size (0: no cap). Returns "" when it counted, else why not. */
export function tap(T, i, now, lastAt, cap) {
    if (T.st !== "vote" || T.how !== "board") return "closed";
    if (!(i >= 0 && i < T.ch.length)) return "bad";
    if (lastAt && now - lastAt < LOCK_MS) return "wait";
    if (cap && total(T) >= cap) return "full";
    T.c[i] = Math.min(9999, T.c[i] + 1); T.log.push(i); if (T.log.length > 80) T.log = T.log.slice(-80);
    return "";
}
/** The teacher adds one by hand (a student who can't reach the board), on any way of voting. */
export function addOne(T, i) { if (!(i >= 0 && i < T.ch.length)) return false; T.c[i] = Math.min(9999, T.c[i] + 1); T.log.push(i); if (T.log.length > 80) T.log = T.log.slice(-80); return true; }
export function undoLast(T) { if (!T.log.length) return -1; const i = T.log.pop(); if (T.c[i] > 0) T.c[i]--; return i; }
export function startVote(T, per, now) { T.st = "vote"; T.c = T.ch.map(() => 0); T.log = []; T.sa = T.sa.map(() => false); T.inn = 0; T.of = 0; T.t0 = now; T.per = per || ""; }
/** Close the vote and show the results; the counts are kept for today (counts only, no names). */
export function showResults(T, date) { T.st = "res"; T.sa = T.sa.map(() => false); keepToday(T, date); }
export function reopen(T) { T.st = "vote"; }
export function backToSetup(T) { T.st = "set"; T.c = T.ch.map(() => 0); T.log = []; T.sa = T.sa.map(() => false); T.code = ""; T.inn = 0; T.of = 0; }
function keepToday(T, date) {
    if (!date || !total(T)) return;
    const row = { d: date, p: T.per, q: T.q, ch: T.ch.map((x) => x.n), c: T.c.slice() };
    T.hist = T.hist.filter((h) => !(h.d === date && h.p === T.per && h.q === T.q)).concat([row]).slice(-24);
}
/** Change the choices (setup only): counts and answers start again. */
export function setChoices(T, ch) { T.ch = ch.slice(0, TOT_MAX); T.c = T.ch.map(() => 0); T.log = []; T.sa = T.sa.map(() => false); }

/** When the bell rings for this period today: ms, or 0 when there are no bell times. bells: { "1st": { start: "8:05" } } */
export function bellAt(bells, per, now) {
    const b = bells && per && bells[per], m = /^(\d{1,2}):(\d{2})/.exec(String((b && b.start) || ""));
    if (!m) return 0;
    const d = new Date(now); d.setHours(+m[1], +m[2], 0, 0); return d.getTime();
}

/** Another period's vote on the same question, today first, else the latest. */
export function otherPeriod(T, date) {
    const same = T.hist.filter((h) => h.q === T.q && h.p !== T.per && h.ch.join("|") === T.ch.map((x) => x.n).join("|"));
    if (!same.length) return null;
    return same.filter((h) => h.d === date).pop() || same[same.length - 1];
}

/* ---------- numbers ---------- */
export const frac = (a, b) => { if (!b || !a) return "0"; const g = gcd(a, b); return a / g + "/" + b / g; };
const simp = (a, b) => b && gcd(a, b) > 1;
export const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
const dec2 = (a, b) => (b ? (Math.round(a / b * 100) / 100).toFixed(2).replace(/^0/, "0") : "0");
const round1 = (x) => (Math.round(x * 10) / 10);
const show1 = (x) => (Number.isInteger(round1(x)) ? String(round1(x)) : round1(x).toFixed(1));
const list = (names) => (names.length === 2 ? names[0] + " and " + names[1] : names.slice(0, -1).join(", ") + " and " + names[names.length - 1]);
/** The percent of each choice, made to add to 100 (largest remainder), for the graphs' labels. */
export function pcts(c) {
    const n = c.reduce((a, x) => a + x, 0); if (!n) return c.map(() => 0);
    const raw = c.map((x) => x / n * 100), fl = raw.map(Math.floor); let left = 100 - fl.reduce((a, x) => a + x, 0);
    raw.map((x, i) => [x - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { fl[i]++; left--; } });
    return fl;
}

/* ---------- the bell ringer questions ----------
   Each comes from the live counts. A is the choice with the most votes, B the next; a second round of the same kind uses
   the next choice, so six questions don't repeat. "or" needs three or more choices; "cmp" needs another period's vote. */
export function order(T) { return T.ch.map((_, i) => i).sort((a, b) => T.c[b] - T.c[a] || a - b); }
export function kindOk(T, k, other) { if (k === "or") return T.ch.length >= 3; if (k === "cmp") return !!other; return true; }

export function questions(T, other) {
    const n = total(T); if (!n) return [];
    const ord = order(T), out = [], seen = new Set(), kinds = T.ks.filter((k) => kindOk(T, k, other));
    if (!kinds.length) kinds.push("frac");
    for (let r = 0; r < T.ch.length && out.length < T.nq; r++) {
        for (const k of kinds) {
            if (out.length >= T.nq) break;
            const a = ord[r % ord.length], b = ord[(r + 1) % ord.length], key = k + a;
            if (seen.has(key)) continue;
            const q = make(T, k, a, b, n, other, r); if (!q) continue;
            seen.add(key); out.push(q);
        }
    }
    return out;
}
function make(T, k, a, b, n, other, r) {
    const N = T.ch.map((x) => x.n), A = N[a], B = N[b], ca = T.c[a], cb = T.c[b], L = T.lv, P = T.pop;
    if (k === "frac") {
        if (L === 1) return { k, q: `How many students out of ${n} picked ${A}? Write it as a fraction.`, a: `${ca}/${n}` };
        if (L === 2) return { k, q: `What fraction of the class picked ${A}? Write it in simplest form.`, a: simp(ca, n) ? `${ca}/${n} = ${frac(ca, n)}` : `${ca}/${n}` };
        return { k, q: `What is P(${A})? Write it as a fraction in simplest form and as a decimal to the hundredths.`, a: `${frac(ca, n)} ≈ ${dec2(ca, n)}` };
    }
    if (k === "pct") {
        const X = r === 0 ? B : A, cx = r === 0 ? cb : ca;
        if (L === 1) return { k, q: `About what percent of the class picked ${X}? Use the graph.`, a: `${cx} ÷ ${n} ≈ ${pct(cx, n)}%` };
        if (L === 2) return { k, q: `What is P(${X}) as a percent? Round to the nearest whole percent.`, a: `${cx} ÷ ${n} ≈ ${pct(cx, n)}%` };
        const d = pct(ca, n) - pct(cb, n);
        return { k, q: `How many percentage points more of the class picked ${A} than ${B}?`, a: `${pct(ca, n)}% − ${pct(cb, n)}% = ${d} points` };
    }
    if (k === "pred") {
        const X = r === 0 ? A : B, cx = r === 0 ? ca : cb, e = n ? P * cx / n : 0, ex = Number.isInteger(e) ? "= " + e : "≈ " + Math.round(e);
        if (L === 1) return { k, q: `If ${P} students voted, about how many would pick ${X}? Use our fraction.`, a: `${frac(cx, n)} × ${P} ${ex}` };
        if (L === 2) return { k, q: `Predict how many of ${P} students would pick ${X}.`, a: `${frac(cx, n)} × ${P} ${ex}` };
        return { k, q: `Predict how many of ${P} students would pick ${X}. Would the real number be exactly that? Explain.`, a: `About ${Math.round(e)}. Not exactly: our class is a sample, and samples vary.` };
    }
    if (k === "eq") {
        const m = T.ch.length, e = n / m, d = ca - e, how = d === 0 ? "exactly that" : show1(Math.abs(d)) + (d > 0 ? " more" : " fewer");
        if (L === 1) return { k, q: `If every choice were equally likely, what would P(${A}) be?`, a: `1/${m}` };
        if (L === 2) return { k, q: `If ${list(N)} were equally likely, how many of our ${n} votes would you expect for ${A}? How far off were we?`, a: `Expected ${show1(e)}. We got ${ca}, ${how}.` };
        return { k, q: `Does our vote look like every choice was equally likely? Use the expected count for ${A} to explain.`, a: `Expected ${show1(e)} for ${A}; we got ${ca} (${how}).` };
    }
    if (k === "not") {
        const no = n - ca;
        if (L === 1) return { k, q: `How many students did NOT pick ${A}?`, a: `${n} − ${ca} = ${no}` };
        if (L === 2) return { k, q: `What is P(not ${A})? Write it as a fraction and a decimal.`, a: `${frac(no, n)} ≈ ${dec2(no, n)}` };
        return { k, q: `Show that P(${A}) + P(not ${A}) = 1 with our numbers.`, a: `${frac(ca, n)} + ${frac(no, n)} = 1` };
    }
    if (k === "or") {
        const s = ca + cb;
        if (L === 1) return { k, q: `How many students picked ${A} or ${B}?`, a: `${ca} + ${cb} = ${s}` };
        if (L === 2) return { k, q: `What is P(${A} or ${B})? Write it in simplest form.`, a: `${s}/${n}` + (simp(s, n) ? ` = ${frac(s, n)}` : "") };
        const rest = N.filter((_, i) => i !== a && i !== b);
        return { k, q: `What is P(${A} or ${B})? Find it two ways: add, and use P(${list(rest).replace(" and ", " or ")}).`, a: `${frac(s, n)}, and 1 − ${frac(n - s, n)} = ${frac(s, n)}` };
    }
    if (k === "cmp" && other) {
        const j = other.ch.indexOf(A), on = other.c.reduce((x, y) => x + y, 0); if (j < 0 || !on) return null;
        const oc = other.c[j], op = perLabel(other.p) || "the other class";
        if (L === 1) return { k, q: `In ${op}, ${oc} of ${on} picked ${A}. Write both classes' fractions for ${A}.`, a: `Ours ${ca}/${n}, theirs ${oc}/${on}` };
        if (L === 2) { const us = ca / (n || 1), th = oc / on; return { k, q: `In ${op}, ${oc} of ${on} picked ${A}. Which class is more likely to pick ${A}? Show how you know.`, a: `Ours ${pct(ca, n)}%, theirs ${pct(oc, on)}%: ${us > th ? "ours" : us < th ? "theirs" : "the same"}` }; }
        return { k, q: `In ${op}, ${oc} of ${on} picked ${A}. Put both classes together: what is P(${A}) for all ${n + on} students?`, a: `${ca + oc}/${n + on}` + (simp(ca + oc, n + on) ? ` = ${frac(ca + oc, n + on)}` : "") + ` ≈ ${pct(ca + oc, n + on)}%` };
    }
    return null;
}

/** What a minimized panel's chip says. */
export function totChip(T) {
    if (T.st === "vote") { const n = total(T); return { v: n + (n === 1 ? " vote" : " votes"), tone: "amber" }; }
    if (T.st === "res") return { v: T.q.slice(0, 22), tone: "green" };
    return { v: T.q.slice(0, 22) };
}
