/* ==========================================
   Anchor Board — The Climb, the rules only (no page). Dec 22 2026 (Eddie: "Next", phase 2 of the games audit).

   Ten fresh-number questions (js/freshAll.js) on the standards the class is working on, mixed with ones taught before
   (6 and 4). Each standard keeps its own level, 1 to 3: two right in a row moves up, two misses in a row eases down one.
   A miss shows how, and the same kind of problem comes back two questions later with new numbers (once a climb); one
   that is still missed at the end comes back in the next climb. No clock and one answer a question, so a guess is not worth much.
   Each right answer climbs one camp and 100 feet a level. Height only goes up.

   A student's record is cl: { <standard>: { lv, up, dn, n, r, h, d, top } }: level, right in a row, misses in a row,
   questions, rights, the last 12 ("1011"), the last day, and the day they got two in a row at level 3. It is practice:
   Student Progress shows it by itself, and it never touches a grade, a readiness square or a topic lock.
   Signal Finder and Spot the Slip (js/signalCore.js, js/slipCore.js, Dec 22) play by the same rules with their own problems,
   a shorter or longer round (len) and their own records in cl: "Signal Finder", and "Slip 8.11" for a standard (pre).
   climbStep, cleanCl, cleanClimbLog and climbApply are copied in functions-hub/core.js (the server counts them itself);
   tools/hub/climb.test.mjs checks that the copies agree.
========================================== */
export const CLIMB = { len: 10, hist: 12, ft: 100, stds: 80 };
const PLAN = "nnonononno";   // n: a standard they are on now, o: one from before (6 and 4)

/* ---------- the record (same code in functions-hub/core.js) ---------- */
const whole = (v, max) => { const n = Math.floor(+v); return isFinite(n) && n > 0 ? Math.min(max, n) : 0; };
const isDay = (d) => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d);
export const okStd = (s) => typeof s === "string" && /^[A-Za-z0-9][A-Za-z0-9 .]{0,13}$/.test(s) && s !== "constructor";
const cleanRec = (x) => {
    const r = x && typeof x === "object" ? x : {}, n = whole(r.n, 1e5), out = { lv: Math.max(1, whole(r.lv, 3)), up: whole(r.up, 1), dn: whole(r.dn, 1), n, r: Math.min(n, whole(r.r, 1e5)),
        h: typeof r.h === "string" ? r.h.replace(/[^01]/g, "").slice(-CLIMB.hist) : "", d: isDay(r.d) ? r.d : "" };
    if (isDay(r.top)) out.top = r.top;
    return out;
};
export function cleanCl(cl) {
    const out = {};
    Object.entries(cl && typeof cl === "object" && !Array.isArray(cl) ? cl : {}).filter(([k]) => okStd(k)).slice(0, CLIMB.stds).forEach(([k, v]) => { out[k] = cleanRec(v); });
    return out;
}
/** One answer at a level: the standard's record after it. */
export function climbStep(rec, lvl, ok, day) {
    const r = cleanRec(rec), lv = Math.max(1, whole(lvl, 3));
    r.n++; r.h = (r.h + (ok ? "1" : "0")).slice(-CLIMB.hist); r.d = day;
    if (ok) {
        r.r++; r.dn = 0;
        if (lv >= r.lv) { if (++r.up >= 2) { r.up = 0; if (r.lv < 3) r.lv++; else if (!r.top) r.top = day; } }
    } else { r.up = 0; if (++r.dn >= 2) { r.dn = 0; if (r.lv > 1) r.lv--; } }
    return r;
}
/** A climb's log, made safe: [[standard, level, 1 or 0], ...]. */
export const cleanClimbLog = (q) => (Array.isArray(q) ? q : []).slice(0, CLIMB.len).filter((x) => Array.isArray(x) && okStd(x[0]) && [1, 2, 3].includes(x[1])).map((x) => [x[0], x[1], x[2] === 1 ? 1 : 0]);
/** Add one climb's log to a record: { cl, ft }. */
export function climbApply(cl0, log, day) {
    const cl = cleanCl(cl0); let ft = 0;
    log.forEach(([std, lvl, ok]) => {
        if (!Object.prototype.hasOwnProperty.call(cl, std) && Object.keys(cl).length >= CLIMB.stds) return;
        cl[std] = climbStep(cl[std], lvl, ok, day); if (ok) ft += lvl * CLIMB.ft;
    });
    return { cl, ft };
}

/* ---------- what they type ---------- */
/** A number typed or written the bank's way (3/4, 1 2/3, −4.5, 1{2/3}, §12.50, 25%) as an exact fraction, or null. */
export function readNum(text) {
    const s = String(text == null ? "" : text).replace(/[−–—]/g, "-").replace(/(\d)\{/g, "$1 {").replace(/[{}§$%,]/g, "").trim().replace(/^-\s+/, "-");
    let m;
    const make = (neg, n, d) => { if (!d || !Number.isSafeInteger(n) || !Number.isSafeInteger(d)) return null; let a = n, b = d; while (b) [a, b] = [b, a % b]; a = a || 1; return { n: (neg && n ? -n : n) / a, d: d / a }; };
    if ((m = /^(-?)(\d{1,9})$/.exec(s))) return make(m[1], +m[2], 1);
    if ((m = /^(-?)(\d{0,9})\.(\d{1,6})$/.exec(s))) return make(m[1], +(m[2] + m[3]), 10 ** m[3].length);
    if ((m = /^(-?)(\d{1,6})\/(\d{1,6})$/.exec(s))) return make(m[1], +m[2], +m[3]);
    if ((m = /^(-?)(\d{1,6}) (\d{1,6})\/(\d{1,6})$/.exec(s))) return make(m[1], +m[2] * +m[4] + +m[3], +m[4]);
    return null;
}
const NUM = /^([xykn] = )?((?:−?§?|§−)(?:\d[\d,]*(?:\.\d+)?|\d*\{\d+\/\d+\}))(%|°[FC]?| [a-zA-Z][a-zA-Z .²³]{0,28})?$/;
/**
 * How a question is answered. A plain number is typed (the choices would only be something to click):
 * { typed: true, pre: "x = ", unit: " feet", num }. Anything else keeps its four choices: { typed: false }.
 * A question about its choices ("Which ..."), or about how a number is written, keeps them too.
 */
export function answerKind(p) {
    const m = NUM.exec(String(p.a || "")), q = String(p.q || "").replace(/\[\[.*?\]\]/g, "");
    if (!m || /\bwhich\b|\bwrite\b|\bexpress\b|\bconvert\b|simplif|simplest|lowest terms|estimate|\bas a (fraction|decimal|percent|mixed)|round/i.test(q)) return { typed: false };
    if (/below|above|for each|solution/i.test(m[3] || "")) return { typed: false };   // the words after the number are part of the answer
    const num = readNum(m[2]); if (!num) return { typed: false };
    return { typed: true, pre: (m[1] || "") + (m[2].includes("§") ? "$" : ""), unit: m[3] || "", num };
}
export const sameNum = (a, b) => !!a && !!b && a.n === b.n && a.d === b.d;

/* ---------- one climb ---------- */
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const shuffled = (list, rand) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Shaky ones first: missed lately, then never tried, then the longest since; a set order for the same record. */
const need = (r) => (!r || !r.n ? 1 : [...r.h.slice(-4)].filter((x) => x === "0").length >= 2 ? 0 : r.top ? 3 : 2);

/**
 * A new climb. o: { now, old: standards; cl: their record; miss: templates missed at the end of the last climb;
 * seed; len: questions (10); pre: put before a standard in the record; bank: { templatesFor, build, template } (js/freshAll.js) }. null when no standard has problems.
 */
export function newClimb(o) {
    const has = (s) => o.bank.templatesFor(s).length > 0, uniq = (l) => [...new Set(l || [])].filter(okStd).filter(has);
    const pre = o.pre || "", rand = rng(o.seed), cl = cleanCl(o.cl), by = (l) => shuffled(l, rand).sort((a, b) => need(cl[pre + a]) - need(cl[pre + b])), len = Math.min(CLIMB.len, o.len || CLIMB.len);
    let now = by(uniq(o.now)), old = by(uniq(o.old).filter((s) => !now.includes(s)));
    if (!now.length) { now = old; old = []; }
    if (!now.length) return null;
    let i = 0, j = 0;
    const plan = [...PLAN.slice(0, len)].map((k) => (k === "o" && old.length ? { std: old[j++ % old.length] } : { std: now[i++ % now.length] }));
    // what they still missed last time comes back early, in place of a planned question
    const allowed = new Set(now.concat(old));
    (o.miss || []).map((id) => o.bank.template(id)).filter((t) => t && allowed.has(t.std)).slice(0, 2).forEach((t, k) => { plan[1 + k * 2] = { std: t.std, t: t.id, back: true }; });
    return next({ seed: o.seed, len, pre, plan, i: 0, cl, log: [], used: [], miss: {}, ft: 0, camps: 0, item: null, now });
    function next(c) { return Object.assign(c, { item: makeItem(c, o.bank) }); }
}
function makeItem(c, bank) {
    const s = c.plan[c.i], rand = rng(c.seed + 7919 * (c.i + 1)), rec = c.cl[c.pre + s.std], lv = rec ? rec.lv : 1;
    // a kind not seen yet at their level; then one seen once that they got right (new numbers; not a bank problem, which would be the same one); then the nearest level; then any
    const all = shuffled(bank.templatesFor(s.std), rand), times = (t) => c.used.filter((x) => x === t.id).length, far = (t) => Math.abs(t.lvl - lv) + (t.lvl > lv ? 0.5 : 0);
    const rank = (t) => (times(t) === 0 ? far(t) : t.lvl === lv && times(t) === 1 && !t.same && !c.miss[t.id] ? 0.2 : 10 + times(t));
    const order = s.t ? [bank.template(s.t)] : all.sort((a, b) => rank(a) - rank(b));
    for (const t of order) for (let k = 0; k < 4; k++) {
        const p = t && bank.build(t.id, c.seed + "-" + c.i + "-" + k);
        if (p && Array.isArray(p.ch) && p.ch.includes(p.a)) return Object.assign({}, p, { back: !!s.back, how: p.how || answerKind(p) });
    }
    return null;
}
/** Is this answer right? Typed: any way of writing the same number. Otherwise: the choice itself. */
export const climbRight = (item, given) => (item.how.typed ? sameNum(readNum(given), item.how.num) : given === item.a);
/** Answer the question on screen. Returns the climb after it (the same object is never changed): last tells what happened. */
export function climbAnswer(c, given, day) {
    const it = c.item, key = c.pre + it.std, ok = climbRight(it, given), was = c.cl[key] ? c.cl[key].lv : 1, hadTop = !!(c.cl[key] || {}).top;
    const rec = climbStep(c.cl[key], it.lvl, ok ? 1 : 0, day), miss = Object.assign({}, c.miss), plan = c.plan.slice();
    if (ok) delete miss[it.t];
    else if (it.back) miss[it.t] = it.std;   // missed again: next climb, not over and over in this one
    else { miss[it.t] = it.std; if (c.i + 2 < c.len) plan[c.i + 2] = { std: it.std, t: it.t, back: true }; else if (c.i + 1 < c.len && !plan[c.i + 1].back) plan[c.i + 1] = { std: it.std, t: it.t, back: true }; }
    const ft = ok ? it.lvl * CLIMB.ft : 0;
    return Object.assign({}, c, { cl: Object.assign({}, c.cl, { [key]: rec }), plan, miss, used: c.used.concat([it.t]), log: c.log.concat([[key, it.lvl, ok ? 1 : 0]]), ft: c.ft + ft, camps: c.camps + (ok ? 1 : 0),
        last: { ok, ft, up: rec.lv > was ? rec.lv : 0, top: !!rec.top && !hadTop, given } });
}
/** The next question, or null when the climb is done. */
export function climbNext(c, bank) {
    if (c.i + 1 >= c.len) return null;
    const n = Object.assign({}, c, { i: c.i + 1, last: null }); n.item = makeItem(n, bank);
    return n.item ? n : null;
}
/** The round the Arcade keeps and sends. */
export function climbRound(c, g = "climb") {
    let st = 0, cur = 0; c.log.forEach((x) => { cur = x[2] ? cur + 1 : 0; st = Math.max(st, cur); });
    const r = c.log.filter((x) => x[2]).length;
    return { g, n: c.log.length, r, st, hi: r, q: c.log.map((x) => x.slice()) };
}

/* ---------- how high ---------- */
/** Real mountains, rounded to the nearest hundred feet. */
export const PEAKS = [["Cheaha Mountain, the highest point in Alabama", 2400], ["Mount Mitchell in North Carolina", 6700], ["Mount Whitney in California", 14500], ["Denali in Alaska", 20300], ["Mount Everest", 29000]];
/** The last mountain their total has passed, and the next one: { done, next: [name, ft] or null, left }. */
export function peakOf(ft) {
    const done = PEAKS.filter((p) => ft >= p[1]).pop() || null, next = PEAKS.find((p) => ft < p[1]) || null;
    return { done, next, left: next ? next[1] - ft : 0 };
}
export const feet = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ",") + " ft";
