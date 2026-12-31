/* ==========================================
   Anchor Board — Student hub, the rules (no database, no Firebase: tests run these with plain node).

   One link per period (hub.html#<link token>, posted on Schoology). A student taps their name and types their own
   4-digit code; the first time, they make the code (typed twice). The code is checked here on the server, kept only
   as a salted scrypt hash, and nobody can read it (not the teacher either). 5 wrong tries locks that name for 1
   minute, 10 for 5 minutes, 15 for 15 minutes, 20 until the teacher resets it (a classmate guessing gets at most 20
   tries in a day; a kid who mistypes waits a minute, not a period). The teacher's Student codes page unlocks a name
   (keeps the code) or resets a code.

   Names here must match the rest of the site exactly:
   - shortNames is js/vaultCore.js shortNames (the "Ava R." names on every assignment),
   - kidKey / perKey are js/profileCore.js kidKey / perKey,
   - practiceDone follows js/assignCore.js skillState (no answer key here: it trusts each try's right/wrong mark,
     which is what the student's own page showed them).
   tools/hub/hub.test.mjs checks each copy against the site's own file.
========================================== */

/* ---------- names and keys ---------- */
export function shortNames(list) {
    const parts = (list || []).map((full) => {
        const s = String(full || "").replace(/\s+/g, " ").trim();
        if (s.includes(",")) { const [l, f] = s.split(",").map((x) => x.trim()); return [(f || "").split(" ")[0] || l, l]; }
        const p = s.split(" "); return [p[0], p.length > 1 ? p[p.length - 1] : ""];
    });
    const make = (f, l, n) => (l && l !== f ? f + " " + l.slice(0, n).replace(/^./, (c) => c.toUpperCase()) + "." : f);
    const len = parts.map(() => 1);
    for (let round = 0; round < 6; round++) {
        const names = parts.map(([f, l], i) => make(f, l, len[i]).toLowerCase()), seen = new Map();
        names.forEach((n, i) => { if (!seen.has(n)) seen.set(n, []); seen.get(n).push(i); });
        let clash = false;
        seen.forEach((ix) => { if (ix.length > 1) ix.forEach((i) => { if (len[i] < (parts[i][1] || "").length) { len[i]++; clash = true; } }); });
        if (!clash) break;
    }
    const out = parts.map(([f, l], i) => make(f, l, len[i]).slice(0, 24)), count = new Map();
    return out.map((n) => { const k = n.toLowerCase(), c = (count.get(k) || 0) + 1; count.set(k, c); return c > 1 ? n + " " + c : n; });
}
export const normName = (s) => String(s || "").toLowerCase().replace(/[.]/g, "").replace(/\s+/g, " ").trim();
/* Dec 22: letters of every alphabet count. Before, a name in Cyrillic, Arabic, Chinese and so on had no letters left, so
   every such student in a period had the same key: one code, one set of tokens. Names in Latin letters keep the exact key
   they had. oldKidKey is the key from before, to find a record saved under it (hub.js adopt). */
export const kidKey = (nm) => normName(nm).replace(/(?:(?![\u0370-\u{10FFFF}])[^a-z0-9à-ɏ]|[^a-z0-9à-ɏ\p{L}\p{M}\p{N}])+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 40);
export const oldKidKey = (nm) => normName(nm).replace(/[^a-z0-9à-ɏ]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
/** A student's game record in a period's profiles, also when it was saved under the key from before Dec 22. */
export const kidIn = (kids, nm) => { const c = kids && typeof kids === "object" ? kids : {}, k = kidKey(nm), o = oldKidKey(nm); return c[k] || (o && o !== k && c[o] && c[o].nm === nm ? c[o] : undefined); };
/** A copy of a period's records with this student's under their own key (moved there from the old one if need be). */
export const withKid = (kids, nm) => { const c = Object.assign({}, kids), k = kidKey(nm), o = oldKidKey(nm); if (!c[k] && o && o !== k && c[o] && c[o].nm === nm) { c[k] = c[o]; delete c[o]; } return c; };
export const perKey = (per) => String(per || "").trim().replace(/[^A-Za-z0-9_-]+/g, "-").slice(0, 20) || "class";
/** The server-only document for one student's code. */
export const kidDocId = (uid, per, nm) => uid + "_" + perKey(per) + "_" + kidKey(nm);
/** A period's roster as the short names students tap (blanks dropped, the same order as the roster). */
export const rosterNames = (rosters, per) => shortNames(((rosters || {})[per] || []).filter((x) => typeof x === "string" && x.trim()));

/* ---------- checks on what the page sends ---------- */
export const okUid = (s) => typeof s === "string" && /^[A-Za-z0-9]{10,64}$/.test(s);
export const okLink = (s) => typeof s === "string" && /^[A-Za-z0-9_-]{20,48}$/.test(s);
export const okSess = (s) => typeof s === "string" && /^[A-Za-z0-9_-]{30,60}$/.test(s);
export const okPer = (s) => typeof s === "string" && s.length > 0 && s.length <= 12 && /^[\w .-]+$/.test(s);
export const okCls = (s) => typeof s === "string" && s.length > 0 && s.length <= 20 && /^[\w .-]+$/.test(s);
export const okName = (s) => typeof s === "string" && s.length > 0 && s.length <= 30;
export const okCode = (s) => typeof s === "string" && /^\d{4}$/.test(s);

/** Codes too easy to guess: one digit four times (0000) or a straight run (1234, 4321, 0123, 9876). */
export function weakCode(s) {
    if (!okCode(s)) return true;
    const d = s.split("").map(Number);
    if (d.every((x) => x === d[0])) return true;
    const up = d.every((x, i) => i === 0 || x === d[i - 1] + 1), down = d.every((x, i) => i === 0 || x === d[i - 1] - 1);
    return up || down;
}

/* ---------- wrong tries ---------- */
export const LOCK_AT = 5;
export const LOCKS = [[20, 0], [15, 15 * 60e3], [10, 5 * 60e3], [5, 60e3]];   // [fails reached, lock time]; 0 = until the teacher resets
/** After `fails` wrong tries in a row: when the name unlocks (ms since 1970), -1 for "until the teacher resets", 0 for not locked. */
export function lockAfter(fails, now) {
    if (fails < LOCK_AT || fails % LOCK_AT !== 0 && fails < LOCKS[0][0]) return 0;
    for (const [n, ms] of LOCKS) if (fails >= n) return ms ? now + ms : -1;
    return 0;
}
/** Wrong tries more than a day apart start over (a typo once a week never locks anyone), unless the name is already
    locked until the teacher resets it. */
export const FAIL_FORGET = 24 * 3600e3;
export const failsNow = (k, now) => (!k ? 0 : k.lock === -1 ? +k.fails || 0 : (+k.failAt || 0) && now - k.failAt > FAIL_FORGET ? 0 : +k.fails || 0);
/** Is this name locked right now? */
export const lockedNow = (k, now) => !!k && (k.lock === -1 || (+k.lock || 0) > now);
/** What the student is told: "Try again in 12 minutes" or "Ask your teacher to reset your code". */
export function lockWords(lock, now) {
    if (lock === -1) return "Too many wrong tries. Ask your teacher to reset your code.";
    const m = Math.max(1, Math.ceil((lock - now) / 60e3));
    return "Too many wrong tries. Try again in " + (m >= 60 ? Math.round(m / 60) + (Math.round(m / 60) === 1 ? " hour" : " hours") : m + (m === 1 ? " minute" : " minutes")) + ".";
}

/* ---------- Dec 18: teacher sign-in (Eddie: "a way for me as the teacher to join any game ... a sign in for each class at
   the bottom that say teachers sign in and I create a pin"). The teacher sets one PIN and the name students see on
   Students > Codes (op tPin). It lives only on the server, hashed: hubTeach/{uid}.tp = { h, s, nm, gen, fails, failAt,
   lock, setAt }. "Teacher sign-in" on any class page (op tEnter) and a Vault Raid or Live Arena join checked by the
   teacher's own Remote (op tCheck) use the same PIN and the same wrong-try locks as a student's code. A teacher session
   plays only: nothing it does counts toward leaderboards, XP, tokens or the class boss, and school hours never lock it. */
export const okPin = (s) => typeof s === "string" && /^\d{4,8}$/.test(s);
/** All one digit, or a straight run up or down (1234, 876543). */
export function weakPin(s) {
    if (!okPin(s)) return true;
    const d = s.split("").map(Number);
    if (d.every((x) => x === d[0])) return true;
    return d.every((x, i) => i === 0 || x === d[i - 1] + 1) || d.every((x, i) => i === 0 || x === d[i - 1] - 1);
}
/** The name students see for the teacher in games ("Mr. Rivera", "Ms. K"): letters, spaces, periods, apostrophes and
    hyphens, 2 to 20 characters. "" when it isn't one. */
export function cleanTName(s) {
    const t = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    return t.length >= 2 && t.length <= 20 && /^[\p{L}][\p{L} .'-]*$/u.test(t) ? t : "";
}
/** What the Codes page sees: is a PIN set, the name, and a lock (ms, -1 = until the PIN is set again). */
export function tpSlim(tp, now) {
    const on = !!(tp && typeof tp.h === "string" && tp.h);
    return { on, nm: on ? cleanTName(tp.nm) : "", lock: on && lockedNow(tp, now) ? tp.lock : 0, fails: on ? failsNow(tp, now) : 0 };
}
/** The teacher's session's kid-shaped id (its room is hubRooms/{this}). A student's never has "~" (kidKey). */
export const teachDocId = (uid, per) => uid + "_" + perKey(per) + "_~teacher";
/** Teacher words for a locked PIN. */
export const tpLockWords = (lock, now) => (lock === -1 ? "Too many wrong tries. Set your PIN again on Students > Codes to unlock it." : lockWords(lock, now).replace(/^Too many/, "Too many wrong PIN"));

/* ---------- one student's work ---------- */
export const TYPE_WORD = { practice: "Practice", quiz: "Quiz", test: "Test", fix: "Test corrections" };
const isTest = (t) => t === "quiz" || t === "test";
const PENALTIES = [0, 0.25, 0.5, 0.75, 1, 2, 3, 4, 5];

/** The assignments the index lists for this period that a student could open (open, with a code, on the site). */
export function openFor(index, per) {
    return (index || []).filter((m) => m && m.status === "open" && /^[1-9]\d{5}$/.test(String(m.code || "")) && !m.ext && !m.del && !m.arch
        && Array.isArray(m.periods) && m.periods.map(String).includes(per));
}
/** Is this student on the assignment's own list for the period (one-student and group assignments list only some)? */
export const onList = (pub, per, nm) => !!pub && Array.isArray((pub.names || {})[per]) && pub.names[per].includes(nm);
/** Dec 22: names this student had before in this period (hubKids.was, from a change on the Rosters page): [{ n, at }]. */
export const cleanWas = (w) => (Array.isArray(w) ? w : []).filter((x) => x && okName(x.n) && +x.at > 0).slice(-4).map((x) => ({ n: x.n, at: +x.at }));
/** Is this entry the student's own? Work under an old name counts up to the day the name changed; a new student who took
    over a name that had left (from) doesn't get the last one's work. An entry with no time counts. */
export const ownEntry = (data, until, from) => { const at = +(data && data.at) || 0; return !at || ((!until || at <= until) && (!from || at >= from)); };

/** How much of a practice is complete (0 to 1), the same rule as the teacher's Complete column (assignCore skillState):
    each skill counts up to its Required, a capped skill counts in full. */
export function practiceDone(pub, lg) {
    const o = Object.assign({ need: 4, tries: 2, cap: 0, penalty: 0 }, (pub && pub.opts) || {}), pen = PENALTIES.includes(+o.penalty) ? +o.penalty : 0;
    const skills = (pub && pub.skills) || []; let w = 0, c = 0;
    skills.forEach((sk, k) => {
        const need = (sk && sk.need) || o.need || 4, runs = [];
        (lg || []).filter((x) => x && +x.k === k).forEach((x) => {
            let r = runs[runs.length - 1];
            if (!r || r.ended || r.i !== +x.i) { r = { i: +x.i, tries: 0, ok: false, viewed: false, ended: false }; runs.push(r); }
            if (+x.o === 3) { r.viewed = true; r.ended = true; return; }
            r.tries++;
            const item = +x.i >= 0 && +x.i < 1e6 ? ((sk && sk.pool) || [])[+x.i] : null;
            const tries = item && item.ch && item.ch.length >= 2 ? 1 : Math.max(1, +o.tries || 2);
            if (+x.o === 1) { r.ok = true; r.ended = true; } else if (r.tries >= tries) r.ended = true;
        });
        let score = 0, high = 0;
        runs.forEach((r) => { if (!r.ended) return; if (r.ok) score += 1; else if (!r.viewed) score = Math.max(0, score - pen); if (score > high) high = score; });
        const cur = runs.length && !runs[runs.length - 1].ended, mastered = high >= need, capped = !mastered && o.cap > 0 && runs.length >= o.cap && !cur;
        const wt = +(sk && sk.w) || 1; w += wt; c += wt * (capped ? 1 : Math.min(high, need) / need);
    });
    return w ? c / w : 0;
}
/** Of a student's entries on one assignment (one per Chromebook), the one that counts: turned in, then most work. */
export function bestEntry(entries) {
    const work = (e) => (Array.isArray(e.lg) ? e.lg.length : 0) + Object.keys(e.ans || {}).length;
    return (entries || []).slice().sort((a, b) => (b.data.done === true) - (a.data.done === true) || work(b.data) - work(a.data) || (+b.data.at || 0) - (+a.data.at || 0))[0] || null;
}
/** Dec 17 (Eddie: finished work showing in To do): her tries from every Chromebook, oldest first, as the teacher's page
    joins them (assignCore joinEntries), so practice done half on one Chromebook and half on another counts as done. */
export function allLg(entries) {
    const out = [];
    (entries || []).forEach((e) => { const lg = e && e.data && e.data.lg; if (Array.isArray(lg)) lg.forEach((x) => { if (x && typeof x === "object") out.push(x); }); });
    return (entries || []).length > 1 ? out.sort((a, b) => (+a.at || 0) - (+b.at || 0)) : out;
}
/** Her saved answers from every Chromebook, the latest of each (as joinEntries; on paper corrections, her test numbers). */
export function allAns(entries) {
    const out = {};
    (entries || []).forEach((e) => Object.entries((e && e.data && e.data.ans) || {}).forEach(([q, a]) => {
        if (a && typeof a === "object" && (!out[q] || (+a.at || 0) >= (+out[q].at || 0))) out[q] = a;
    }));
    return out;
}
/** The entry the list reads (bestEntry), carrying her tries from all her Chromebooks. */
export function joinedEntry(entries) {
    const best = bestEntry(entries); if (!best || (entries || []).length < 2) return best;
    return { id: best.id, data: Object.assign({}, best.data, { lg: allLg(entries) }) };
}
/** A released quiz or test result (asg/{code}/r/{entry}) as a fraction, or null. */
export function resultPct(r) {
    if (!r || typeof r !== "object") return null;
    if (typeof r.fix === "number" && isFinite(r.fix)) return Math.max(0, Math.min(1, r.fix));
    if (!(+r.of > 0) || !isFinite(+r.pts)) return null;
    return Math.max(0, Math.min(1, (+r.pts + (+r.bx || 0)) / +r.of));
}
/** One line on the student's list. st: "new" (not started), "go" (started), "done" (turned in or mastered).
    fx (corrections only, workDone.js fixProgress): { n fixed, of questions, back sent back } once her list is there, or null. */
export function itemFor(m, pub, entry, res, fx) {
    const type = pub.type || m.type || "practice", d = entry ? entry.data : null;
    const out = { code: String(m.code), t: String(pub.title || m.title || "Assignment").slice(0, 80), ty: TYPE_WORD[type] || "Assignment", type, due: +(pub.due0 || pub.due) || 0, st: "new", lock: !!pub.lock && +pub.due > 0 ? +pub.due : 0 };
    // Dec 17 (Eddie: finished corrections showing in To do): corrections are never "turned in"; they are done when every
    // question is fixed (as her corrections page counts them) and nothing is sent back, or when there is nothing to correct
    if (type === "fix" && fx && Number.isInteger(fx.of) && fx.of >= 0) {
        const n = Math.max(0, Math.min(fx.of, +fx.n || 0)), back = Math.max(0, +fx.back || 0), lg = (d && d.lg) || [];
        out.n = n; out.of = fx.of; if (back) out.back = back;
        if (fx.of === 0 || (n >= fx.of && !back)) { out.st = "done"; const last = lg.reduce((s, x) => Math.max(s, +(x && x.at) || 0), 0); if (last) out.sub = last; }
        else if (d && (lg.length || Object.keys(d.ans || {}).length)) out.st = "go";
        return out;
    }
    if (!d) return out;
    if (type === "practice") {
        const p = practiceDone(pub, d.lg); out.pct = Math.round(p * 100) / 100;
        out.st = p >= 1 ? "done" : (d.lg || []).length ? "go" : "new";
        return out;
    }
    const n = Object.keys(d.ans || {}).filter((k) => /^\d+$/.test(k)).length;
    if (d.done === true) { out.st = "done"; if (+d.sub) out.sub = +d.sub; const g = isTest(type) ? resultPct(res) : null; if (g != null) out.g = Math.round(g * 1000) / 1000;
        if (isTest(type) && /^[1-9]\d{5}$/.test(String(pub.fx || ""))) out.fx = String(pub.fx);   // Dec 17: its corrections, made with the test (one tap from the hub)
        return out; }
    if (n || (d.lg || []).length) { out.st = "go"; if (isTest(type)) { out.n = n; out.of = ((pub.skills || []).filter((s) => !(s && s.bx)).length) || 0; } }
    return out;
}
/** Dec 17: a turned-in test's corrections (fx) are offered from the test's line only while they are open on her list and
    not finished; once she has finished them the test's line says so (fxd). Pure; changes the items in place. */
export function linkFixes(items) {
    const fix = new Map((items || []).filter((x) => x && x.type === "fix").map((x) => [x.code, x]));
    (items || []).forEach((x) => { if (!x || !x.fx) return; const f = fix.get(x.fx); if (!f) delete x.fx; else if (f.st === "done") x.fxd = 1; });
    return items;
}
/* ---------- one student's own stats (teacher/{uid}/profiles/{period}.kids[kidKey]) ----------
   Only their own record, and only what their page shows: XP, coins, games, badges, bests, their character, each topic's
   progress toward its lock, and Fact Blitz runs. Never anyone else's, never a class list or a rank. */
const num = (v, max = 1e7) => { const n = +v; return isFinite(n) && n > 0 ? Math.min(max, Math.round(n * 100) / 100) : 0; };
const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
export function slimKid(k) {
    if (!k || typeof k !== "object") return null;
    const out = { xp: num(k.xp), bank: num(k.bank), sp: num(k.sp), g: num(k.g, 1e5), ld: str(k.ld, 10), fx: num(k.fx), tr: num(k.tr),
        b: (Array.isArray(k.b) ? k.b : []).filter((x) => typeof x === "string").slice(0, 20).map((x) => x.slice(0, 20)),
        best: { c: num(k.best && k.best.c), acc: num(k.best && k.best.acc, 1), st: num(k.best && k.best.st, 1e4) },
        fd: k.fd && typeof k.fd === "object" && typeof k.fd.d === "string" ? { d: str(k.fd.d, 10), s: str(k.fd.s, 6), n: num(k.fd.n, 99), b: num(k.fd.b, 1000) } : null,
        av: num(k.av, 64), lk: typeof k.lk === "string" && k.lk.length <= 40 && /^([a-z][0-9a-z])*$/.test(k.lk) ? k.lk : "", t: {}, fl: {}, ar: cleanAr(k.ar), cl: cleanCl(k.cl), mp: cleanLamps(k.mp), ...(k.gw && typeof k.gw === "object" && { gw: { id: str(k.gw.id, 16), r: num(k.gw.r, 1e5), n: num(k.gw.n, 1e5), ...(Array.isArray(k.gw.was) && { was: k.gw.was.slice(0, 6).filter((y) => y && typeof y === "object").map((y) => ({ id: str(y.id, 16), r: num(y.r, 1e5), n: num(y.n, 1e5) })) }) } }) };   // gw (Dec 25): their count on the class's game work (games.js)
    Object.entries(k.t && typeof k.t === "object" ? k.t : {}).slice(0, 80).forEach(([key, t]) => {
        if (!t || typeof t !== "object") return;
        out.t[String(key).slice(0, 40)] = { l: str(t.l, 60), a: num(t.a), r: num(t.r), h: str(t.h, 20).replace(/[^01]/g, ""), d: num(t.d, 1e4), m: str(t.m, 10) };
    });
    Object.entries(k.fl && typeof k.fl === "object" ? k.fl : {}).slice(0, 20).forEach(([set, r]) => {
        if (!r || typeof r !== "object" || !/^[a-z]{2,6}$/.test(set)) return;
        out.fl[set] = { b: num(r.b), n: num(r.n, 1e5), h: (Array.isArray(r.h) ? r.h : []).filter((h) => h && typeof h === "object").slice(-24)
            .map((h) => ({ d: str(h.d, 10), p: num(h.p, 1000), a: num(h.a, 1), c: h.c ? 1 : 0 })) };
    });
    return out;
}

/* ---------- their character (js/buddy.js) ----------
   The Student hub's Character tab saves the same look string the Vault Raid waiting room does. The server checks it the
   way the Remote does (js/buddy.js cleanLook): any piece the student hasn't earned goes back to the first one.
   LOOK_PARTS is js/buddy.js PARTS without the names: [key, how many pieces, { index: need }]. tools/hub/hub-look.test.mjs
   checks that it matches, so a new piece added there fails the test until it is added here too. */
const LV3 = { 10: { lv: 3 } };
export const LOOK_PARTS = [
    ["s", 6, {}], ["h", 10, {}], ["c", 10, { 6: { xp: 150 }, 7: { xp: 150 }, 8: { xp: 150 }, 9: { xp: 150 } }], ["e", 6, {}], ["m", 5, {}],
    ["t", 6, { 3: { xp: 100 }, 4: { xp: 250 }, 5: { lv: 1 } }], ["u", 11, LV3], ["b", 5, { 4: { xp: 120 } }], ["v", 11, LV3],
    ["f", 5, { 4: { xp: 400 } }], ["w", 11, LV3],
    ["a", 8, { 5: { xp: 300 }, 6: { badge: "lock5" }, 7: { lv: 2 } }], ["k", 11, LV3],
    ["g", 6, { 3: { xp: 200 }, 4: { badge: "steady" }, 5: { xp: 500 } }], ["x", 5, { 2: { lv: 2 }, 3: { xp: 600 }, 4: { badge: "eq" } }],
];
export const okLook = (s) => typeof s === "string" && s.length > 0 && s.length <= 40 && /^([a-z][0-9a-z])*$/.test(s);
/** What this student has earned toward pieces: { xp, lv (topics locked), b (badges) }, from their game record. */
export function lookMe(k) {
    if (!k || typeof k !== "object") return { xp: 0, lv: 0, b: [] };
    return { xp: Math.max(0, +k.xp || 0), lv: Object.values(k.t && typeof k.t === "object" ? k.t : {}).filter((t) => !!(t && t.m)).length,
        b: (Array.isArray(k.b) ? k.b : []).filter((x) => typeof x === "string") };
}
const earnedLook = (need, me) => !need || (!!me && ((need.xp && me.xp >= need.xp) || (need.lv && me.lv >= need.lv) || (need.badge && me.b.includes(need.badge))));
/** The look with every unearned or unknown piece set back to the first one; the same string js/buddy.js cleanLook makes. */
export function cleanLookFor(str, me) {
    const o = {}; LOOK_PARTS.forEach(([k]) => { o[k] = 0; });
    const s = String(str || ""), n = Object.fromEntries(LOOK_PARTS.map((p) => [p[0], p]));
    for (let i = 0; i + 1 < s.length; i += 2) { const p = n[s[i]], v = parseInt(s[i + 1], 36); if (p && Number.isInteger(v) && v >= 0 && v < p[1]) o[s[i]] = v; }
    return LOOK_PARTS.map(([k, , need]) => k + (earnedLook(need[o[k]], me) ? o[k] : 0).toString(36)).join("");
}

/** The list in the order the page shows it: to do (due soonest first, no date last), then done (latest first). */
export function sortItems(items) {
    const todo = items.filter((x) => x.st !== "done").sort((a, b) => (a.due || 9e15) - (b.due || 9e15) || a.t.localeCompare(b.t));
    const done = items.filter((x) => x.st === "done").sort((a, b) => (b.sub || b.due || 0) - (a.sub || a.due || 0) || a.t.localeCompare(b.t));
    return todo.concat(done);
}

/* ---------- how a student's hub page looks (saved on their hubKids doc as st) ----------
   Only ids, a few fixed words and numbers: never the teacher's own pictures ("my-..."), never free text that could
   carry a link or a tag. Emoji / math stickers are a few plain characters; word stickers come only from KID_WORDS. */
export const KID_WORDS = ["Let's go!", "Math is my thing", "Keep going", "I've got this", "Level up", "Mistakes help me learn", "Never give up", "Work hard, be kind", "One step at a time", "Proud of my work", "Future engineer", "Game on"];
export const STYLE_MAX_BYTES = 2500, STYLE_MAX_STICKERS = 12;
const STYLE_CARDS = ["white", "glass", "night"], STYLE_ACCENTS = ["amber", "sky", "green", "pink", "purple", "coral"];
const styleId = (v) => (typeof v === "string" && /^[a-z0-9-]{1,32}$/.test(v) ? v : "");
const styleNum = (v, lo, hi, def, dp) => { const n = typeof v === "number" && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def, f = 10 ** dp; return Math.round(n * f) / f || 0; };
const plain = (o) => !!o && typeof o === "object" && !Array.isArray(o) && (Object.getPrototypeOf(o) === Object.prototype || Object.getPrototypeOf(o) === null);
function stickerText(v) {
    if (typeof v !== "string") return "";
    const n = Array.from(v).length;
    if (n < 1 || n > 24 || /[<>&"'`\\\u0000-\u001f\u007f]/.test(v) || /\p{Cs}/u.test(v)) return "";
    return v;
}
/** A saved look, cleaned: { v:1, pre, th, bg, fx, fxn, card, acc, stk:[{t,v,x,y,s,r}] }, or null if it isn't an object. */
export function cleanStyle(o) {
    if (!plain(o)) return null;
    const bg = styleId(o.bg), fxn = [1, 2, 3].includes(o.fxn) ? o.fxn : 2;
    const out = { v: 1, pre: styleId(o.pre), th: styleId(o.th) || "navy", bg: bg.startsWith("my-") ? "" : bg, fx: styleId(o.fx) || "none", fxn,
        card: STYLE_CARDS.includes(o.card) ? o.card : "white", acc: STYLE_ACCENTS.includes(o.acc) ? o.acc : "amber", stk: [] };
    for (const k of Array.isArray(o.stk) ? o.stk : []) {
        if (out.stk.length >= STYLE_MAX_STICKERS) break;
        if (!plain(k) || !["e", "m", "w"].includes(k.t)) continue;
        const v = k.t === "w" ? (KID_WORDS.includes(k.v) ? k.v : "") : stickerText(k.v);
        if (!v) continue;
        out.stk.push({ t: k.t, v, x: styleNum(k.x, 0, 100, 50, 1), y: styleNum(k.y, 0, 100, 50, 1), s: styleNum(k.s, 0.5, 2.5, 1, 1), r: styleNum(k.r, -45, 45, 0, 0) });
    }
    while (out.stk.length && new TextEncoder().encode(JSON.stringify(out)).length >= STYLE_MAX_BYTES) out.stk.pop();
    return out;
}

/* ---------- My path (Dec 16 preview) ----------
   teacher/{uid}/hubPaths/{period}.kids[their short name], written by the teacher's Student Progress page only while
   "Send steps to students" is on (js/pathSend.js forHub). Read only here, cleaned again so nothing else gets through:
   kinds, standard codes, names, levels, the standard a warm-up leads to, and the step's join code (c). No states,
   scores or notes. The step on the hub gets how far they are from their own My work line (st, pct). */
const PATH_KINDS = ["practice", "back", "floor", "recheck", "first"];
const pathStep = (s) => {
    if (!s || typeof s !== "object" || !PATH_KINDS.includes(s.k)) return null;
    const o = { k: s.k, code: String(s.code || "").slice(0, 24), name: String(s.name || "").slice(0, 160), lv: (Array.isArray(s.lv) ? s.lv : []).filter((l) => [1, 2, 3].includes(l)).slice(0, 3) };
    if (s.for) o.for = String(s.for).slice(0, 24);
    return o;
};
export function cleanPath(raw, items) {
    if (!raw || typeof raw !== "object") return null;
    if (raw.paused === true) return { paused: true, steps: [], done: [] };
    const steps = (Array.isArray(raw.steps) ? raw.steps : []).slice(0, 3).map(pathStep).filter(Boolean);
    const done = (Array.isArray(raw.done) ? raw.done : []).slice(0, 4).map(pathStep).filter(Boolean).map((s) => { delete s.lv; delete s.for; return s; });
    const c = raw.steps && raw.steps[0] && /^[1-9]\d{5}$/.test(String(raw.steps[0].c || "")) ? String(raw.steps[0].c) : "";
    const it = c ? (items || []).find((x) => x.code === c) : null;
    if (steps[0] && it) { steps[0].c = c; steps[0].st = it.st; if (typeof it.pct === "number") steps[0].pct = it.pct; }
    return { paused: false, steps, done };
}

/* ---------- the Arcade (Dec 16 2026; Eddie: "an arcade dashboard that are the math games" without "a tone of saves")
   Solo games on the student's own Chromebook (js/arcadeCore.js, js/hubArcade.js). The page keeps each round's result
   in the browser and sends them all in one call when the student leaves the Arcade (op arcade), so a student costs about
   one to three saves a day. A round is { g, n, r, st, hi }: game, holes answered, right on the first try, best in a row,
   holes finished. Right answers earn XP (never coins, so Vault Raid's shop is unchanged), at most ARCADE.dayCap a day
   (the UTC day), so XP from a faked result stays small. Each batch carries an id; the same id twice is saved once. XP only opens character pieces; the Arcade never touches topic
   locks (kid.t), so levels, badges, readiness and practice paths still come only from class. Stored on the student's
   record as ar: { d: day, dx: XP that day, g: { <game>: { b: best in a row, hi: most holes, n: rounds, r: rights } } }.
   Dec 18 (Eddie: "Yes" to Phase 3 of the board modes): Block Drop, Number Merge and Safe Grid rounds (js/hubBoards.js)
   come in the same save. A board round is { g: "drop" | "merge" | "grid", p, n, r, st, hi, bt }: p is what the questions
   practised (Slope Golf or Balance Bridge earn 5 XP a right answer, like those games; a Fact Blitz set earns 1, like
   Fact Blitz) and bt is the best on one board (Block Drop: most rows on one grid; Number Merge: the biggest tile as a
   power of 2, 2048 -> 11; Safe Grid: most safe squares on one board), capped at what the board can hold. Same daily
   rule, same one save. */
/** Dec 16 (Eddie: "Yes" to a switch so a teacher can turn the Arcade off for one period): hubTeach/{uid}.arcOff holds
    { <period>: true } for each period with the Arcade off. On unless the teacher turned it off. */
export const arcOn = (teach, per) => !(teach && teach.arcOff && typeof teach.arcOff === "object" && teach.arcOff[per] === true);
export const arcOffOf = (teach) => { const o = {}; const a = teach && teach.arcOff; if (a && typeof a === "object") Object.keys(a).forEach((p) => { if (a[p] === true && okPer(p)) o[p] = true; }); return o; };
/** Dec 22 (Eddie: "close that room off so kids don't get distracted"): hubTeach/{uid}.wardOff holds { <period>: true } for each
    period with the Wardrobe (the Store and Make it yours) closed. Open unless the teacher closed it. */
export const wardOn = (teach, per) => !(teach && teach.wardOff && typeof teach.wardOff === "object" && teach.wardOff[per] === true);
export const wardOffOf = (teach) => { const o = {}; const a = teach && teach.wardOff; if (a && typeof a === "object") Object.keys(a).forEach((p) => { if (a[p] === true && okPer(p)) o[p] = true; }); return o; };
export const ARCADE = { games: ["golf", "bridge", "drop", "merge", "grid", "climb", "signal", "slip", "depth", "path", "mast", "glass", "stead", "cove", "paint", "hoop", "field", "pace", "key", "serve", "stripe", "fast", "keeper", "bank", "bounce", "coach", "hoops", "kick", "snap", "kart", "chess", "checkers", "four", "eights"], xpRight: 5, dayCap: 60, slowCap: 1000, perRun: 12, runsMax: 20 };
/** Dec 18: the board games and the most each board's best can be (rows on one 10 × 16 grid, kept to 99; a 4 × 4 merge
    board's biggest tile is 2^17; an 8 × 8 Safe Grid has 54 safe squares). GAME_PRACTICE earns the full 5 a right answer. */
export const BOARDS = { drop: 99, merge: 17, grid: 54 };
export const GAME_PRACTICE = ["golf", "bridge", "std"];   // std (Dec 25, Game work): the standard their teacher gave the class
/** Dec 22: games that send a log of what each question was on (cleanClimbLog) and keep a record by standard (kids[key].cl). */
export const LOGGED = ["climb", "signal", "slip", "depth", "path", "mast", "glass", "stead", "cove", "paint", "hoop", "field", "pace", "key", "serve", "stripe", "fast", "keeper", "bank", "bounce", "coach", "hoops", "kick", "snap", "kart", "chess", "checkers", "four", "eights"];
/** Dec 24: the games of Harbor Park (js/soloGames.js park). The teacher can close the park for a period (lobby.js pk). */
export const PARK = ["hoop", "field", "pace", "key", "serve", "stripe", "fast", "keeper", "bounce", "coach", "hoops", "kick", "snap"];
/** Dec 25: the games of the fair's island (js/soloGames.js fair). They close with it (lobby.js fr), and it starts closed for every period. */
export const FAIR = ["bank", "kart"];
/** Dec 23 (Eddie: "I want this game to also be in the arcade as well so players can play it individually or vs"): the class games
    a student can also play on their own (js/soloGames.js has the same keys). Each needs its key in ARCADE.games and LOGGED, and a line here:
    max: the best score one visit can have; run: how long a race lasts; per, free: the most points one right answer can be worth, and
    what they start with (Crow's Nest: 9 jumps at up to 40 feet each, and the pearls and bells on the way; Harbor Glass: 16 at the most with a streak, 5 for a spare pick, and a third of a fired window; Cloudstead: 23 blocks at the most, and 16 to begin with; Countdown Cove: 16 at the most with a streak, 15 for the wave it opens, and its share of a level or a Big Question; Harbor Hoops: one right answer wins the ball, and even the best run of baskets and steals from it is under 12; Harbor Kickoff: a goal is 5 and a shot on target, a ball won or a save is 1, and the page stops at 12 between one right answer and the next; Paint Pier: a right answer is 100, and a full tank is at most 30 freezes of 100, all head hits). */
export const SOLO = { paint: { max: 40000, run: 4 * 60e3, per: 3100, free: 3000 }, mast: { max: 20000, run: 4 * 60e3, per: 450, free: 500 }, glass: { max: 20000, run: 5 * 60e3, per: 28, free: 0 }, stead: { max: 20000, run: 4 * 60e3, per: 23, free: 16 }, hoops: { max: 20000, run: 4 * 60e3, per: 12, free: 12 }, kick: { max: 20000, run: 4 * 60e3, per: 12, free: 12 }, snap: { max: 20000, run: 4 * 60e3, per: 12, free: 12 }, cove: { max: 20000, run: 5 * 60e3, per: 40, free: 0, side: 113 }, hoop: { max: 999, run: 0, per: 0, free: 0 }, field: { max: 999, run: 0, per: 0, free: 0 }, pace: { max: 999, run: 0, per: 0, free: 0 }, key: { max: 999, run: 0, per: 0, free: 0 }, serve: { max: 999, run: 0, per: 0, free: 0 }, stripe: { max: 999, run: 0, per: 0, free: 0 }, fast: { max: 999, run: 0, per: 0, free: 0 }, keeper: { max: 999, run: 0, per: 0, free: 0 }, bank: { max: 999, run: 0, per: 0, free: 0 }, bounce: { max: 999, run: 0, per: 0, free: 0 }, coach: { max: 999, run: 0, per: 0, free: 0 }, kart: { max: 0, run: 0, per: 0, free: 0 }, ...Object.fromEntries(["chess", "checkers", "four", "eights"].map((g) => [g, { max: 100, run: 20 * 60e3, per: 0, free: 100, side: 240, turns: true }])) };   // run 0: never a race (Dec 24: Harbor Park's games, and the fair's, have no clock; their best is right first tries in a row; kart: the item boxes of the kart races, which keep no score here). side: the longest short text the others in the race may see (Countdown Cove: your towers, for the classmate across from you)
/* turns (Dec 24, the Game Table: js/tableCore.js): a game of turns for two. The side text is every move that player has made, so it only ever grows; both pages play both lists through the
   same rules. A win is 100, a draw 50. The room is done as soon as both scores are in, and the first score to arrive settles both (fo: the other player's). */
export const isSolo = (g) => typeof g === "string" && Object.prototype.hasOwnProperty.call(SOLO, g);
/** The most a race score can be: what their right answers could buy. q: the log of what they answered. */
export const soloCap = (g, q) => Math.min(SOLO[g].max, SOLO[g].free + SOLO[g].per * (Array.isArray(q) ? q : []).slice(0, 200).filter((x) => x === 1).length);
/** Depth Finder (js/depthCore.js): the bottom of the ocean, and the most one prompt is worth (5,000 feet and a tenth more for a quick first try). */
export const DIVE_MAX = 35876, DIVE_ONE = 5500;
/** The dive a teacher gave a period (hubTeach/{uid}.dive): { s: the standard, at } or null. */
export const diveOf = (teach, per) => { const x = teach && teach.dive && typeof teach.dive === "object" && Object.prototype.hasOwnProperty.call(teach.dive, per) ? teach.dive[per] : null; return x && okStd(x.s) && +x.at > 0 ? { s: x.s, at: Math.floor(+x.at) } : null; };
/** Their best dive on one standard: { ft, d: the day of their last full one }. ar: their Arcade record. */
export const diveBest = (ar, std) => { const by = (((ar || {}).g || {}).depth || {}).by, x = by && typeof by === "object" && Object.prototype.hasOwnProperty.call(by, std) ? by[std] : null; return x && typeof x === "object" ? { ft: int(x.ft, DIVE_MAX), d: isDay(x.d) ? x.d : "" } : { ft: 0, d: "" }; };
export const dayUTC = (t) => new Date(t).toISOString().slice(0, 10);
const int = (v, max) => { const n = Math.floor(+v); return isFinite(n) && n > 0 ? Math.min(max, n) : 0; };
/** The week a UTC day falls in, named by its Monday ("2026-12-14"). Leaderboards count Arcade XP from Monday. */
export function weekOf(day) {
    const t = Date.parse(day + "T00:00:00Z"); if (!isFinite(t)) return "";
    const dow = (new Date(t).getUTCDay() + 6) % 7;   // Monday 0 ... Sunday 6
    return new Date(t - dow * 864e5).toISOString().slice(0, 10);
}
/* ---------- Arcade leaderboards (Dec 16; Eddie: a board "for everyone" across his classes and one "for just that
   class period"). Score = Arcade XP earned this week (Monday to Sunday, UTC), so the daily 60 at full speed (then 1 a right answer, Dec 17) keeps it fair:
   at most 420 a week, and nobody can pass a classmate by sending made-up rounds. Rows carry the name as it is on the
   roster (first names only) and, on the all-classes board, the period. Nothing else about anyone is sent. */
export const BOARD_TOP = 10;
/** One period's rows: students on the roster with Arcade XP this week. */
export function boardRows(kids, names, wk, per) {
    const on = new Set(names || []), out = [];
    Object.values(kids && typeof kids === "object" ? kids : {}).forEach((k) => {
        if (!k || typeof k !== "object" || !on.has(k.nm)) return;
        const a = cleanAr(k.ar); if (a.wk !== wk || !(a.wx > 0)) return;
        const r = { nm: String(k.nm).slice(0, 40), wx: a.wx }; if (per) r.per = per;
        out.push(r);
    });
    return out;
}
/** Fact Blitz boards (Dec 16, Eddie: show the Fact Blitz scores "we already have"): each set's best right per minute,
    the same number the student's own Fact Blitz card shows (fl[set].b, which only goes up). Rows are { nm, pm, per? }. */
export const BLITZ_SETS = ["mul", "div", "ias", "imd", "int", "mix", "sq", "sqr", "cu", "cur", "pct", "eq1", "fx", "exr", "p10"];
/** Dec 21 (games audit; Eddie's rule: reward accuracy, not speed): a run counts on a leaderboard at 80% right or better.
    rankedBest: the best such run. rec.ab keeps it once its run is older than the kept history. A record from before Dec 21
    whose best run is no longer in the history (so its accuracy isn't known) keeps its place. The student's own best (b)
    is never touched. */
export const RANK_ACC = 0.8;
const accOk = (a) => Math.round((+a || 0) * 100) >= RANK_ACC * 100;
export function rankedBest(rec) {
    if (!rec || typeof rec !== "object") return 0;
    const h = (Array.isArray(rec.h) ? rec.h : []).filter((x) => x && typeof x === "object"), b = num(rec.b, 1000);
    const seen = Math.max(0, ...h.filter((x) => accOk(x.a)).map((x) => num(x.p, 1000)));
    if (rec.ab != null) return Math.max(num(rec.ab, 1000), seen);
    return h.some((x) => num(x.p, 1000) >= b) ? seen : b;
}
/** A set a student knows cold (3 or more kept runs at 30 a minute and 90% right) earns half XP, so repeating easy facts is
    not the fastest way up. Today's Fact Blitz always earns full. Same as js/arcadeCore.js knowsCold and factXp. */
export const COLD = { runs: 3, pm: 30, acc: 0.9 };
export const knowsCold = (rec) => !!rec && Array.isArray(rec.h) && rec.h.filter((h) => h && +h.p >= COLD.pm && +h.a >= COLD.acc).length >= COLD.runs;
export const factXp = (rights, cold) => (cold ? Math.ceil((+rights || 0) / 2) : +rights || 0);
export function blitzRows(kids, names, set, per) {
    const on = new Set(names || []), out = [];
    Object.values(kids && typeof kids === "object" ? kids : {}).forEach((k) => {
        if (!k || typeof k !== "object" || !on.has(k.nm)) return;
        const r0 = k.fl && typeof k.fl === "object" ? k.fl[set] : null, pm = Math.round(rankedBest(r0) * 10) / 10;
        if (!(pm > 0)) return;
        const r = { nm: String(k.nm).slice(0, 40), pm }; if (per) r.per = per;
        out.push(r);
    });
    return out;
}
/** Ranks rows by score key (wx for the Arcade, pm for Fact Blitz; the same score shares a place), keeps the top
    BOARD_TOP, marks the student's own row, and adds their place below when they are not in the top. me = { nm, per }. */
export function rankBoard(rows, me, key = "wx") {
    const list = rows.slice().sort((a, b) => b[key] - a[key] || a.nm.localeCompare(b.nm) || String(a.per || "").localeCompare(String(b.per || "")));
    let place = 0, last = -1;
    list.forEach((r, i) => { if (r[key] !== last) { place = i + 1; last = r[key]; } r.n = place; if (me && r.nm === me.nm && (!r.per || r.per === me.per)) r.me = true; });
    const top = list.slice(0, BOARD_TOP), mine = list.find((r) => r.me);
    return { top, you: mine && !top.includes(mine) ? mine : null, count: list.length };
}
/** Whether the teacher shows the all-classes board (on unless turned off on Students > Codes). */
export const allBoardOn = (teach) => !(teach && teach.arcAllOff === true);
export const okBatch = (s) => typeof s === "string" && /^[a-z0-9]{6,24}$/.test(s);
export const BATCHES = 10;   // Dec 22: how many saved batches a student's record remembers (ls), so one sent again later, from another Chromebook, isn't counted twice
/* ---------- The Climb (Dec 22; js/climbCore.js) ----------
   Ten questions on the standards the class is on, mixed with older ones. The page sends which standard and level each
   question was and whether it was right (like the other games, it is trusted); the counts, levels and feet are worked out
   here. kids[key].cl is practice by standard: Student Progress shows it apart, and nothing else reads it. */
export const CLIMB = { len: 10, hist: 12, ft: 100, stds: 80 };
const climbInt = (v, max) => { const n = Math.floor(+v); return isFinite(n) && n > 0 ? Math.min(max, n) : 0; };
const isDay = (d) => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d);
export const okStd = (s) => typeof s === "string" && /^[A-Za-z0-9][A-Za-z0-9 .]{0,13}$/.test(s) && s !== "constructor";
const cleanRec = (x) => {
    const r = x && typeof x === "object" ? x : {}, n = climbInt(r.n, 1e5), out = { lv: Math.max(1, climbInt(r.lv, 3)), up: climbInt(r.up, 1), dn: climbInt(r.dn, 1), n, r: Math.min(n, climbInt(r.r, 1e5)),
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
    const r = cleanRec(rec), lv = Math.max(1, climbInt(lvl, 3));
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
/** The class's standards for The Climb, from the marks on the Standards page (standards/progress). now: Reteach, and the
    ones marked Teaching most lately (within 10 days of the newest); old: every other one marked. null with no marks. */
export function climbStds(marks, cls) {
    const m = marks && typeof marks === "object" && typeof cls === "string" && Object.prototype.hasOwnProperty.call(marks, cls) ? marks[cls] : null;
    if (!m || typeof m !== "object") return null;
    const all = Object.entries(m).filter(([c, x]) => okStd(c) && x && typeof x === "object" && ["teaching", "taught", "reteach"].includes(x.s)).slice(0, CLIMB.stds).map(([c, x]) => ({ c, s: x.s, d: isDay(x.d) ? x.d : "" }));
    if (!all.length) return null;
    const newest = (l) => l.reduce((t, x) => (x.d > t ? x.d : t), ""), near = (l) => { const t = newest(l); return l.filter((x) => x.d === t || (x.d && Date.parse(t) - Date.parse(x.d) <= 10 * 864e5)); };
    const teach = all.filter((x) => x.s === "teaching"), on = new Set(all.filter((x) => x.s === "reteach").concat(near(teach.length ? teach : all)).map((x) => x.c));
    return { now: all.filter((x) => on.has(x.c)).map((x) => x.c), old: all.filter((x) => !on.has(x.c)).map((x) => x.c) };
}
/* ---------- My Path (Dec 22; js/pathStop.js, functions-hub/myPath.js) ----------
   A finished stop comes with the Arcade's rounds: { g: "path", q: [[standard, level, right], ...] }. Three right at a level
   lights that lamp on the standard's island and the easier ones under it. kids[key].mp is the lamps, { "7.1": 2 }: practice,
   shown apart from class scores. Lamps never go out. js/pathStop.js has the same code (tools/hub/path-server.test.mjs). */
const PATH_CODE = /^[78]\.\d{1,2}$/;
export function cleanLamps(l) { const out = {}; Object.entries(l && typeof l === "object" && !Array.isArray(l) ? l : {}).filter(([k, v]) => PATH_CODE.test(k) && [1, 2, 3].includes(v)).slice(0, 60).forEach(([k, v]) => { out[k] = v; }); return out; }
export function lampsAfter(l0, q) {
    const l = cleanLamps(l0), n = {}; (Array.isArray(q) ? q : []).forEach((x) => { if (Array.isArray(x) && PATH_CODE.test(x[0]) && [1, 2, 3].includes(x[1]) && x[2] === 1) { const k = x[0] + "|" + x[1]; n[k] = (n[k] || 0) + 1; } });
    Object.entries(n).forEach(([k, c]) => { const [code, lvl] = k.split("|"); if (c >= 3 && (l[code] || Object.keys(l).length < 60)) l[code] = Math.max(l[code] || 0, +lvl); });
    return l;
}
/** One student's readiness line (hubReady), made safe: only what her lighthouse shows. */
export function cleanReady(x) {
    const r = x && typeof x === "object" ? x : {}, digits = (s, top) => (typeof s === "string" ? s.replace(new RegExp("[^0-" + top + "]", "g"), "").slice(0, 60) : "");
    return { s: digits(r.s, 3), f: digits(r.f, 1), w: (Array.isArray(r.w) ? r.w : []).filter((d) => typeof d === "string" && /^\d{4}-\d\d-\d\d [0-3]{1,60}$/.test(d)).slice(-8), n: (Array.isArray(r.n) ? r.n : []).filter((c) => typeof c === "string" && PATH_CODE.test(c)).slice(0, 3) };
}
/** My Path is on unless the teacher turned it off for the period (hubTeach/{uid}.mpOff, like arcOff). */
export const pathOn = (teach, per) => !(teach && teach.mpOff && typeof teach.mpOff === "object" && teach.mpOff[per] === true);
export const pathOffOf = (teach) => { const o = {}; const a = teach && teach.mpOff; if (a && typeof a === "object") Object.keys(a).forEach((p) => { if (a[p] === true && okPer(p)) o[p] = true; }); return o; };
export function cleanAr(a) {
    const out = { d: "", dx: 0, g: {} };
    if (!a || typeof a !== "object") return out;
    out.d = typeof a.d === "string" && /^\d{4}-\d\d-\d\d$/.test(a.d) ? a.d : ""; out.dx = int(a.dx, ARCADE.dayCap); out.ds = int(a.ds, ARCADE.slowCap);
    if (typeof a.wk === "string" && /^\d{4}-\d\d-\d\d$/.test(a.wk)) { out.wk = a.wk; out.wx = int(a.wx, (ARCADE.dayCap + ARCADE.slowCap) * 7); }
    if (okBatch(a.lb)) out.lb = a.lb;
    if (Array.isArray(a.ls)) { const l = a.ls.filter(okBatch).slice(-BATCHES); if (l.length) out.ls = l; }
    ARCADE.games.forEach((g) => {
        const x = a.g && a.g[g]; if (!x || typeof x !== "object") return;
        out.g[g] = { b: int(x.b, 99), hi: int(x.hi, 99), n: int(x.n, 1e6), r: int(x.r, 1e7) };
        if (BOARDS[g]) out.g[g].bt = int(x.bt, BOARDS[g]); if (isSolo(g)) out.g[g].bt = int(x.bt, SOLO[g].max);
        if (g === "climb" || g === "depth") out.g[g].ft = int(x.ft, 1e8);
        if (g === "depth" && x.by && typeof x.by === "object" && !Array.isArray(x.by)) { const by = {}; Object.keys(x.by).filter(okStd).slice(0, CLIMB.stds).forEach((s) => { const b = diveBest(a, s); if (b.ft || b.d) by[s] = b; }); if (Object.keys(by).length) out.g[g].by = by; }
    });
    return out;
}
/** What a board round practised: Slope Golf, Balance Bridge or a Fact Blitz set (Dec 18). */
export const okPractice = (p) => typeof p === "string" && (GAME_PRACTICE.includes(p) || BLITZ_SETS.includes(p));
/** A board round practising facts earns at the Fact Blitz rate (1 a right answer); every other round at the full 5. */
export const factRun = (x) => !!BOARDS[x.g] && !GAME_PRACTICE.includes(x.p);
/** The rounds a page sent, made safe: known games only, rights never more than holes, at most runsMax rounds.
    A board round also needs what it practised (p), and its board best (bt) is kept to what that board can hold. */
export function cleanRuns(runs) {
    return (Array.isArray(runs) ? runs : []).slice(0, ARCADE.runsMax).filter((x) => x && typeof x === "object" && ARCADE.games.includes(x.g) && (!BOARDS[x.g] || okPractice(x.p))).map((x) => {
        if (LOGGED.includes(x.g)) { const q = cleanClimbLog(x.q).filter((y) => x.g !== "path" || PATH_CODE.test(y[0])).slice(0, x.g === "depth" ? 7 : x.g === "path" ? 8 : CLIMB.len), r = q.filter((y) => y[2]).length; return { g: x.g, n: q.length, r, st: Math.min(r, int(x.st, CLIMB.len)), hi: r, q, ...(/^[a-z0-9]{6,16}$/.test(x.w || "") && { w: x.w }), ...(isSolo(x.g) ? { bt: int(x.bt, SOLO[x.g].max) } : {}), ...(x.g === "depth" ? { ft: int(x.ft, Math.min(DIVE_MAX, q.length * DIVE_ONE)), ...(okStd(x.std) && q.every((y) => y[0] === "Depth " + x.std) ? { std: x.std } : {}) } : {}) }; }
        /* Dec 25 (QUEUE 391): a puzzle board, Slope Golf or Balance Bridge played for game work keeps each answer on its standard, like The Climb's; the rest of its rounds are only counted. */
        if (Array.isArray(x.q) && (x.p === "std" || !BOARDS[x.g])) { const q = cleanClimbLog(x.q), r = q.filter((y) => y[2]).length; return { g: x.g, ...(BOARDS[x.g] ? { p: "std", bt: int(x.bt, BOARDS[x.g]) } : {}), n: q.length, r, st: Math.min(r, int(x.st, CLIMB.len)), hi: Math.max(r, Math.min(q.length, int(x.hi, CLIMB.len))), q, ...(/^[a-z0-9]{6,16}$/.test(x.w || "") && { w: x.w }) }; }
        if (x.p === "std") return { n: 0 };   // no answers came with it
        const n = int(x.n, ARCADE.perRun), r = Math.min(n, int(x.r, ARCADE.perRun)), st = Math.min(r, int(x.st, ARCADE.perRun)), hi = Math.min(n, int(x.hi, ARCADE.perRun));
        return BOARDS[x.g] ? { g: x.g, p: x.p, n, r, st, hi, bt: int(x.bt, BOARDS[x.g]) } : { g: x.g, n, r, st, hi };
    }).filter((x) => x.n > 0);
}
/* ---------- Fact Blitz in the Arcade (Dec 16; Eddie: merge Fact Blitz into the Arcade so it doesn't add assignments) ----------
   A one-minute run on the student's own Chromebook. The page sends the run's log ("<fact>:<typed>:<ms>", the same as the
   Fact Blitz page); the server scores it here, never trusting a score the page reports, and adds it to the same record the
   teacher's Fact Blitz page writes (kids[key].fl[set], js/factCore.js addRun), so old scores and new ones are one list.
   These rules are js/factCore.js's (answerOf, factsOf, scoreRun) for the facts a set can hold; tools/hub/hub.test.mjs
   checks that both agree on every fact of every set. */
export const BLITZ = { secs: 60, logMax: 200, runsMax: 6, xpRight: 1, hist: 24 };
const FACT_RE = /^(-?\d{1,4})([xdpmerfquvghkwt])(-?\d{1,4})(?:_(-?\d{1,3}))?$/;
const okCoef = (a) => (a >= 1 && a <= 9) || (a >= 11 && a <= 99 && a % 10 !== 0);
const gcdOf = (a, b) => (b ? gcdOf(b, a % b) : Math.abs(a));
export function factAnswer(f) {
    const m = FACT_RE.exec(String(f || "")); if (!m) return null;
    const a = +m[1], op = m[2], b = +m[3], c = m[4] == null ? null : +m[4];
    if (c != null && op !== "g") return null;
    if (op === "x") return a * b;
    if (op === "p") return a + b;
    if (op === "m") return a - b;
    if (op === "d") return b !== 0 && a % b === 0 ? a / b : null;
    if (op === "e") return (b === 2 || b === 3) && a >= 0 ? a ** b : null;
    if (op === "r") { if (!(b === 2 || b === 3) || a < 0) return null; const x = Math.round(a ** (1 / b)); return x ** b === a ? x : null; }
    if (op === "f") return b > 0 && a > 0 && a < b && (a * 100) % b === 0 ? (a * 100) / b : null;
    if (op === "q") return a !== 0 && b % a === 0 ? b / a : null;
    if (op === "u") return a !== 0 ? b - a : null;
    if (op === "v") return a > 1 ? b * a : null;
    if (op === "g") return c == null || a === 0 ? null : a * c + b;
    if (op === "h") return a && b ? a + b : null;
    if (op === "k") return a && b ? a - b : null;
    if (op === "w") return a && b ? a * b : null;
    if (op === "t") return okCoef(a) && b !== 0 ? b : null;
    return null;
}
/** Whether a fact belongs to a set (so a run can't be padded with easier facts). Facts go up to 12. */
export function factInSet(f, set) {
    const m = FACT_RE.exec(String(f || "")); if (!m || factAnswer(f) == null) return false;
    const a = +m[1], op = m[2], b = +m[3], c = m[4] == null ? null : +m[4], A = Math.abs(a), B = Math.abs(b), small = (n) => n >= 2 && n <= 12;
    const mul = op === "x" && a > 0 && b > 0 && small(a) && small(b);
    const div = op === "d" && a > 0 && b > 0 && small(b) && small(a / b);
    const ias = (op === "p" || op === "m") && a && b && A <= 12 && B <= 12 && (a < 0 || b < 0);
    const imd = (op === "x" && (a < 0 || b < 0) && small(A) && small(B)) || (op === "d" && (a < 0 || b < 0) && small(B) && small(A / B));
    if (set === "mul") return mul;
    if (set === "div") return div;
    if (set === "ias") return !!ias;
    if (set === "imd") return imd;
    if (set === "int") return !!ias || imd;
    if (set === "mix") return mul || div || !!ias || imd;
    if (set === "sq") return op === "e" && b === 2 && a >= 1 && a <= 15;
    if (set === "sqr") return op === "r" && b === 2 && factAnswer(f) >= 1 && factAnswer(f) <= 15;
    if (set === "cu") return op === "e" && b === 3 && a >= 1 && a <= 10;
    if (set === "cur") return op === "r" && b === 3 && factAnswer(f) >= 1 && factAnswer(f) <= 10;
    if (set === "pct") return op === "f" && [2, 4, 5, 10, 20, 25].includes(b) && gcdOf(a, b) === 1;
    const x = factAnswer(f), within = (n, lo, hi) => n >= lo && n <= hi;
    if (set === "eq1") return (op === "q" && within(A, 2, 10) && within(Math.abs(x), 1, 10)) || (op === "u" && within(A, 1, 12) && within(x, -10, 10))
        || (op === "v" && within(a, 2, 10) && b !== 0 && within(B, 1, 10));
    if (set === "fx") return op === "g" && within(A, 1, 6) && within(b, -9, 9) && within(c, -5, 5);
    if (set === "exr") return ((op === "h" || op === "k") && within(a, -5, 9) && within(b, -5, 9)) || (op === "w" && within(a, -4, 5) && within(b, -4, 5));
    if (set === "p10") return op === "t" && within(b, -5, 7) && (a < 10 || b !== 0);
    return false;
}
/** The runs as sent: known set, a run id, a log of facts from that set. */
export function cleanBlitz(runs) {
    return (Array.isArray(runs) ? runs : []).slice(0, BLITZ.runsMax).filter((x) => x && typeof x === "object" && BLITZ_SETS.includes(x.set) && okBatch(x.id)).map((x) => ({
        set: x.set, id: x.id, lg: (Array.isArray(x.lg) ? x.lg : []).slice(0, BLITZ.logMax).map((v) => String(v).slice(0, 24)), dy: x.dy === 1 ? 1 : 0 }));
}

/* ---------- Fact Blitz of the day (Dec 16; Eddie, on a call: pick the day's Fact Blitz while planning the week, with a goal
   and how many tries; "one good try a day"). The teacher picks it on Plan the Week, per class per day, saved in that
   week's plan (teacher/{uid}/plans/<week>, classes[cls].day[i].fb = { set, goal, tries }). The hub reads that plan (found
   by its Monday, cached) when the Arcade opens and when a run is saved: no new documents. A student's day is kept as
   kids[key].fd = { d: day, s: set, n: tries used, b: best right a minute that day }. ---------- */
export const DAILY = { goalMax: 120, triesMax: 5 };
/** A pick as saved on the plan, cleaned: { set, goal (0 = none), tries (0 = any number) } or null. */
export function cleanDaily(fb) {
    if (!fb || typeof fb !== "object" || !BLITZ_SETS.includes(fb.set)) return null;
    const whole = (v, max) => { const n = Math.floor(+v); return isFinite(n) && n > 0 ? Math.min(max, n) : 0; };
    return { set: fb.set, goal: whole(fb.goal, DAILY.goalMax), tries: whole(fb.tries, DAILY.triesMax) };
}
/** "2026-12-16" -> the Monday of its week, "2026-12-14" (how Plan the Week names a week's plan). */
export function mondayOfDay(day) { return weekOf(day); }
/** The day's pick for a class in a week's plan, or null (no plan, a day off, nothing picked). */
export function dailyFrom(plan, cls, day) {
    if (!plan || typeof plan !== "object" || !Array.isArray(plan.days) || !plan.classes || typeof plan.classes !== "object") return null;
    const i = plan.days.findIndex((d) => d && d.date === day); if (i < 0 || i > 4 || plan.days[i].school === false) return null;
    const c = plan.classes[cls]; if (!c || typeof c !== "object" || !Array.isArray(c.day)) return null;
    const d = c.day[i]; return d && typeof d === "object" ? cleanDaily(d.fb) : null;
}
/** The student's own day on the pick: tries used and today's best, read from kids[key].fd. */
export function dailyMine(kid, daily, day) {
    const f = kid && kid.fd && typeof kid.fd === "object" ? kid.fd : null;
    const same = !!(daily && f && f.d === day && f.s === daily.set);
    return { n: same ? Math.max(0, Math.floor(+f.n || 0)) : 0, b: same ? num(f.b, 1000) : 0 };
}
/** The day the student's Chromebook says it is, when it is within a day of the server's (UTC) day; else the server's. */
export function localDay(day, t) {
    const utc = dayUTC(t);
    if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return utc;
    const gap = Math.abs(Date.parse(day + "T00:00:00Z") - Date.parse(utc + "T00:00:00Z"));
    return gap <= 864e5 ? day : utc;
}
/** Today's board for the pick: who played today's set today, best right a minute that day. */
export function dailyRows(kids, names, set, day, per) {
    const on = new Set(names || []), out = [];
    Object.values(kids && typeof kids === "object" ? kids : {}).forEach((k) => {
        if (!k || typeof k !== "object" || !on.has(k.nm)) return;
        const f = k.fd && typeof k.fd === "object" ? k.fd : null; if (!f || f.d !== day || f.s !== set) return;
        const pm = Math.round(num(f.b, 1000) * 10) / 10; if (!(pm > 0)) return;
        const r = { nm: String(k.nm).slice(0, 40), pm }; if (per) r.per = per;
        out.push(r);
    });
    return out;
}
/** All-time XP (the number their level comes from): everyone with some. */
export function xpRows(kids, names, per) {
    const on = new Set(names || []), out = [];
    Object.values(kids && typeof kids === "object" ? kids : {}).forEach((k) => {
        if (!k || typeof k !== "object" || !on.has(k.nm)) return;
        const xp = Math.floor(num(k.xp, 1e7)); if (!(xp > 0)) return;
        const r = { nm: String(k.nm).slice(0, 40), xp }; if (per) r.per = per;
        out.push(r);
    });
    return out;
}
/** The teacher's own name for a class, for the student page ("Math 7"). Dec 21. */
export const cleanLb = (s) => (typeof s === "string" ? s.replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 40) : "");
/** The words to read a class's grade from: its id, or the teacher's name for it when the id is a plain c1, c2 (a new
 *  teacher's classes; before Dec 21 those read as 1st and 2nd grade on the leaderboards). */
export const gradeWords = (cls, lb) => (/^c\d+$/.test(String(cls || "")) ? cleanLb(lb).replace(NOT_GRADE, " ") : String(cls || ""));
const NOT_GRADE = /\b(?:period|per|block|hour|hr|section|sec|room|rm)\.?\s*#?\d+\b|\b(?:algebra|alg|integrated(?: math)?)\.?\s*#?[1-3]\b|\b\d+(?:st|nd|rd|th)[\s-]*(?:period|per|block|hour|hr)\b(?!\.?\s*#?\d+\b)/gi;   // Dec 22: "Period 2 Math 7" is 7th grade, not 2nd
/** A class's grade from its name ("7th" -> 7, "8th-acc" -> 8, "Math 6" -> 6), or 0 when the name has no grade in it. */
export function gradeOf(cls) {
    const m = /(?:^|\D)(\d{1,2})(?:st|nd|rd|th)?(?!\d)/i.exec(String(cls || ""));
    const g = m ? +m[1] : 0; return g >= 1 && g <= 12 ? g : 0;
}
/** Score a run from its log, as js/factCore.js scoreRun does for a one-minute run. */
export function scoreBlitz(run) {
    const items = run.lg.map((v) => {
        const p = v.split(":"); if (p.length !== 3 || !factInSet(p[0], run.set)) return null;
        const y = p[1].replace(/[−–—]/g, "-"), ms = Math.max(0, Math.min(99999, Math.round(+p[2] || 0)));
        return { ok: /^-?\d+$/.test(y) && +y === factAnswer(p[0]), ms };
    });
    if (items.some((x) => !x)) return { ok: false, n: 0, r: 0, pm: 0, acc: 0 };
    const n = items.length, r = items.filter((x) => x.ok).length, total = items.reduce((t, x) => t + x.ms, 0);
    const fits = total <= BLITZ.secs * 1000 + 3000 && items.every((x) => x.ms >= 150 || !x.ok);
    return { ok: fits && n > 0, n, r, total, pm: Math.round((r / (BLITZ.secs / 60)) * 10) / 10, acc: n ? Math.round((r / n) * 100) / 100 : 0 };
}
/** Dec 17 2026 (Eddie picked "Keep earning, slower after 60"): XP for a batch of Arcade right answers. Up to 60 XP a day
    at the full rate (5 a game right, 1 a Fact Blitz right); after that every right answer still earns 1 XP, up to a
    safety limit of 1,000 a day so a faked result stays small. full/slow: XP already earned today at each rate.
    Returns { xp, full, slow }: XP now, and how much of it is full rate and slow rate. */
export function arcadeXp(gameRights, blitzRights, full, slow) {
    let left = Math.max(0, ARCADE.dayCap - (+full || 0)), slowLeft = Math.max(0, ARCADE.slowCap - (+slow || 0)), f = 0, s = 0;
    const g = Math.max(0, Math.floor(+gameRights || 0)), b = Math.max(0, Math.floor(+blitzRights || 0));
    const g5 = Math.min(g, Math.floor(left / ARCADE.xpRight)); f += g5 * ARCADE.xpRight; left -= g5 * ARCADE.xpRight;
    let rest = g - g5; if (rest > 0 && left > 0) { f += left; left = 0; rest--; }   // one right answer fills the last few full-rate XP
    const b1 = Math.min(b, left); f += b1 * BLITZ.xpRight; left -= b1;
    s = Math.min(slowLeft, rest + (b - b1));
    return { xp: f + s, full: f, slow: s };
}
/** Add the rounds (and Fact Blitz runs) to a student's record. Returns { kid, xp: added now, ar, fb: { set: pm } }. Never takes anything away. */
export function arcadeApply(kidIn, runs, day, id, blitz, daily, today) {
    const kid = Object.assign({}, kidIn), ar = cleanAr(kid.ar);
    if (okBatch(id) && kidIn && kidIn.ar && (kidIn.ar.lb === id || (Array.isArray(kidIn.ar.ls) && kidIn.ar.ls.includes(id)))) return { kid: kidIn, xp: 0, ar: cleanAr(kidIn.ar), again: true };   // the same batch sent twice (a page that closed mid-save)
    if (ar.d !== day) { ar.d = day; ar.dx = 0; ar.ds = 0; }
    const wk = weekOf(day); if (ar.wk !== wk) { ar.wk = wk; ar.wx = 0; }
    if (okBatch(id)) { ar.ls = (ar.ls || (ar.lb ? [ar.lb] : [])).concat([id]).slice(-BATCHES); ar.lb = id; }
    const was = kid.fl && typeof kid.fl === "object" ? kid.fl : {}, cold = (set) => knowsCold(was[set]);   // as it was before this save, the same as the page counts it
    let right = 0, fbRight = 0, fbXp = 0, factRight = 0;   // factRight: board rounds that practised facts (1 XP a right answer, Dec 18)
    runs.forEach((x) => {
        const g = ar.g[x.g] || (ar.g[x.g] = BOARDS[x.g] ? { b: 0, hi: 0, n: 0, r: 0, bt: 0 } : { b: 0, hi: 0, n: 0, r: 0 });
        g.b = Math.max(g.b, x.st); g.hi = Math.max(g.hi, x.hi); g.n += 1; g.r += x.r;
        if (BOARDS[x.g] || isSolo(x.g)) g.bt = Math.max(g.bt || 0, x.bt || 0);
        if (LOGGED.includes(x.g) || x.q) { const c = climbApply(kid.cl, x.q, day); kid.cl = c.cl; if (x.g === "path") kid.mp = lampsAfter(kid.mp, x.q); if (x.g === "climb") g.ft = (g.ft || 0) + c.ft; if (x.g === "depth") { g.ft = Math.max(g.ft || 0, x.ft || 0); if (x.std && ((g.by || {})[x.std] || Object.keys(g.by || {}).length < CLIMB.stds)) { const b = diveBest(ar, x.std); g.by = Object.assign({}, g.by, { [x.std]: { ft: Math.max(b.ft, x.ft || 0), d: x.n >= 7 ? day : b.d } }); } } }
        if (factRun(x)) factRight += factXp(x.r, cold(x.p)); else right += x.r;
    });
    const fb = {};
    if (blitz && blitz.length) {
        const fl = JSON.parse(JSON.stringify(kid.fl && typeof kid.fl === "object" ? kid.fl : {}));
        blitz.forEach((x) => {
            const sc = scoreBlitz(x); if (!sc.ok) return;
            const rec = fl[x.set] && typeof fl[x.set] === "object" ? fl[x.set] : (fl[x.set] = { b: 0, n: 0, h: [] });
            rec.h = (Array.isArray(rec.h) ? rec.h : []).filter((h) => h && typeof h === "object" && !Array.isArray(h));
            const hid = "a" + x.id; if (rec.h.some((h) => h.i === hid)) return;
            const ab = Math.max(rankedBest(rec), accOk(sc.acc) ? sc.pm : 0);   // before the history is cut to its last 24
            rec.h.push({ i: hid, d: day, p: sc.pm, a: sc.acc, c: 0, s: BLITZ.secs });
            rec.h.sort((a, b) => String(a.d).localeCompare(String(b.d))); rec.h = rec.h.slice(-BLITZ.hist);
            rec.n = (+rec.n || 0) + 1; rec.b = Math.max(+rec.b || 0, sc.pm); rec.ab = ab;
            fb[x.set] = Math.max(fb[x.set] || 0, sc.pm); fbRight += sc.r;
            fbXp += factXp(sc.r, cold(x.set) && !(x.dy && daily && daily.set === x.set && today));
            // Fact Blitz of the day: a run started from today's card, on today's set, while tries are left
            if (x.dy && daily && daily.set === x.set && today) {
                const mine = dailyMine(kid, daily, today);
                if (!daily.tries || mine.n < daily.tries) kid.fd = { d: today, s: daily.set, n: mine.n + 1, b: accOk(sc.acc) ? Math.max(mine.b, sc.pm) : mine.b };
            }
        });
        kid.fl = fl;
    }
    const got = arcadeXp(right, fbXp + factRight, ar.dx, ar.ds || 0), xp = got.xp;   // the class boss still counts Fact Blitz runs only (hits)
    ar.dx += got.full; ar.ds = (ar.ds || 0) + got.slow; ar.wx = (ar.wx || 0) + xp; kid.xp = Math.max(0, Math.floor(+kid.xp || 0)) + xp; kid.ar = ar;
    return { kid, xp, ar, fb, hits: fbRight };   // hits: right Fact Blitz answers in new runs (the class boss, Dec 16)
}

/* ---------- The class boss (Dec 16; Eddie, phase 2: "one boss a week per period", the teacher sets its HP per class,
   every right Fact Blitz answer is one hit, shown live only on the teacher's board, "if not beaten by Friday it heals a
   bit and comes back Monday", "a real goal they can fall short of"). The teacher sets HP on the board's Class boss panel
   (teacher/{uid}/settings/boss: { hp: { <period>: n } }; no number = no boss for that period). The hub server keeps each
   period's boss at teacher/{uid}/boss/{period}: one small document, written in the same Arcade save that already
   happens (only when that save has right Fact Blitz answers and the period has a boss). js/bossCore.js bossNow is the
   same as bossNow here (the board shows the boss from it; tools/hub/hub.test.mjs checks they agree). ---------- */
export const BOSS = { hpMin: 50, hpMax: 100000, heal: 0.2, feed: 8, kidDay: 120, won: 8 };
const whole = (v, lo, hi) => { const n = Math.floor(+v); return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo; };
/** The HP the teacher set for a period, or 0 (no boss). */
export function bossHpFor(cfg, per) {
    const h = cfg && typeof cfg === "object" && cfg.hp && typeof cfg.hp === "object" ? Math.floor(+cfg.hp[per]) : 0;
    return isFinite(h) && h >= BOSS.hpMin ? Math.min(BOSS.hpMax, h) : 0;
}
const weeksApart = (a, b) => Math.max(1, Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / (7 * 864e5)));
const cleanFeed = (f) => (Array.isArray(f) ? f : []).filter((x) => Array.isArray(x) && typeof x[0] === "string").slice(-BOSS.feed).map((x) => [x[0].slice(0, 40), whole(x[1], 0, 9999), whole(x[2], 0, 9e15)]);
/**
 * The period's boss this week, from what was saved (b) and the HP the teacher set (hp). Pure.
 * A new week: a beaten boss gives way to the next one at full HP; one still standing keeps its damage, minus a fifth
 * of its HP for each week (it "heals a bit and comes back Monday"). healed: how much it healed this week.
 * -> { w, lv (which boss, from 1), max, dmg, down (when it was beaten, ms, or 0), feed: [[name, hits, ms]], kd, healed } or null.
 */
export function bossNow(b, hp, wk) {
    const H = Math.floor(+hp) || 0; if (!(H > 0) || typeof wk !== "string") return null;
    const was = b && typeof b === "object" && typeof b.w === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.w) ? b : null;
    if (!was) return { w: wk, lv: 1, max: H, dmg: 0, down: 0, feed: [], kd: {}, healed: 0 };
    const lv = whole(was.lv, 1, 9999), max0 = whole(was.max, 1, BOSS.hpMax), dmg0 = whole(was.dmg, 0, max0), down = whole(was.down, 0, 9e15);
    if (was.w >= wk) {   // this week (or a clock that ran ahead): as saved, with the HP the teacher has now while it still stands
        const max = down ? max0 : H, dmg = down ? max0 : Math.min(dmg0, H - 1);
        const kd = was.kd && typeof was.kd === "object" && !Array.isArray(was.kd) ? was.kd : {};
        return { w: was.w, lv, max, dmg, down, feed: cleanFeed(was.feed), kd, healed: whole(was.healed, 0, BOSS.hpMax) };
    }
    if (down) return { w: wk, lv: lv + 1, max: H, dmg: 0, down: 0, feed: [], kd: {}, healed: 0 };
    const heal = Math.min(dmg0, Math.round(max0 * BOSS.heal * weeksApart(was.w, wk)));
    return { w: wk, lv, max: H, dmg: Math.max(0, Math.min(dmg0 - heal, H - 1)), down: 0, feed: [], kd: {}, healed: heal };
}
/** The weeks this period's boss was beaten: [[week, when (ms)]], oldest first. Kept in the boss document (won). */
export function bossWins(b) {
    const w = b && typeof b === "object" && Array.isArray(b.won) ? b.won : [];
    return w.filter((x) => Array.isArray(x) && typeof x[0] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x[0]) && +x[1] > 0).slice(-BOSS.won).map((x) => [x[0], whole(x[1], 1, 9e15)]);
}
/**
 * Hits from one student's save. Each student counts up to BOSS.kidDay hits a day, so one student can't beat it alone.
 * -> { boss (to save), hit (the hits that counted) }. Pure.
 */
export function bossHit(b, hp, wk, day, nm, key, hits, t) {
    const cur = bossNow(b, hp, wk); if (!cur) return { boss: null, hit: 0 };
    const kd = {}; Object.entries(cur.kd).forEach(([k, v]) => { if (Array.isArray(v) && v[0] === day) kd[String(k).slice(0, 40)] = [day, whole(v[1], 0, BOSS.kidDay)]; });   // only today's counts are kept
    const used = kd[key] ? kd[key][1] : 0, hit = cur.down ? 0 : Math.min(whole(hits, 0, 9999), BOSS.kidDay - used, cur.max - cur.dmg);
    const out = Object.assign({}, cur, { kd, won: bossWins(b) });   // Dec 17 (tokens): the weeks it was beaten, kept past the week
    if (hit > 0) {
        kd[key] = [day, used + hit]; out.dmg = cur.dmg + hit;
        out.feed = cur.feed.concat([[String(nm).slice(0, 40), hit, whole(t, 0, 9e15)]]).slice(-BOSS.feed);
        if (out.dmg >= out.max) { out.dmg = out.max; out.down = whole(t, 1, 9e15); out.won = out.won.filter((x) => x[0] !== out.w).concat([[out.w, out.down]]).slice(-BOSS.won); }
    }
    return { boss: Object.assign(out, { at: whole(t, 0, 9e15) }), hit };
}


/* ---------- Tokens and the Store (Dec 17; Eddie, phase 3: "tokens + looks-only store", tokens from beating the class
   boss (the same for the whole period), personal bests, scores of B or above and improvement, and a teacher "give tokens"
   button; "don't discourage low kids", personal best over rank, the reward is something they pick themselves).
   Kept with the student's own code at hubKids/{kid}.tk (one small document per student, written only by this server), so
   a class claiming at the same moment never fights over one document, and the Vault Raid record is never touched.
   Earning needs no extra save of its own: boss wins and scores are picked up when the student opens the hub (work), and
   personal bests in the Arcade save that already happens. Only looks are sold, never anything that helps a score.
   js/storeCore.js ITEMS is the same list as STORE here (tools/hub/hub.test.mjs checks they match). ---------- */
export const TOKENS = { welcome: 10, boss: 10, pb: 2, pbDay: 3, good: 5, goodAt: 0.8, up: 5, upBy: 0.05, giveMax: 25, giveNames: 40, hist: 12, cr: 60, bw: 12 };
/** [id, kind, price, level?]. Kinds: ti (title under their name), au (aura behind their character), pe (pet beside it),
 *  hd (an extra above their head), hn (an extra held beside them). */
export const STORE = [
    ["ti-star", "ti", 10], ["ti-ninja", "ti", 15], ["ti-fix", "ti", 15], ["ti-ace", "ti", 20], ["ti-solve", "ti", 20],
    ["ti-back", "ti", 25], ["ti-boss", "ti", 30], ["ti-brain", "ti", 30], ["ti-legend", "ti", 50],
    ["au-glow", "au", 25], ["au-leaf", "au", 30], ["au-fire", "au", 40], ["au-storm", "au", 40], ["au-stars", "au", 45], ["au-rain", "au", 55], ["au-gold", "au", 70],
    ["pe-bot", "pe", 40], ["pe-owl", "pe", 45], ["pe-slime", "pe", 45], ["pe-cat", "pe", 50], ["pe-ghost", "pe", 55], ["pe-dragon", "pe", 75],
    ["pe-frog", "pe", 40], ["pe-pup", "pe", 45], ["pe-bunny", "pe", 50], ["pe-penguin", "pe", 55], ["pe-octo", "pe", 60], ["pe-fox", "pe", 65],
    // Dec 17 extras: only in the Store, [id, kind, price, level]. The level is locks cracked (lookMe), checked when they buy.
    ["ex-balloon", "hn", 90, 2], ["ex-trophy", "hn", 110, 3], ["ex-halo", "hd", 130, 4], ["ex-crown", "hd", 160, 5],
];
export const STORE_KINDS = ["ti", "au", "pe", "hd", "hn"];
const ITEM = new Map(STORE.map((x) => [x[0], x]));
/** The level an item needs before it can be bought (0: none). */
export const storeLv = (id) => { const it = ITEM.get(id); return (it && it[3]) || 0; };
/** Why tokens came in. give reasons are a fixed list, the same as js/storeCore.js GIVE_WHY (no typing, so no names). */
export const GIVE_WHY = ["Great effort", "Helping others", "Hard work", "Teamwork", "Great question", "Bounced back", "Bonus"];
const TK_KINDS = ["welcome", "boss", "pb", "good", "up", "give"];
const okAsg = (c) => typeof c === "string" && /^[A-Za-z0-9_-]{1,24}$/.test(c);
/** A student's tokens, cleaned. t0: when they first had tokens (scores before then don't count, so nobody starts with a pile). */
export function cleanTk(t) {
    const o = t && typeof t === "object" && !Array.isArray(t) ? t : {};
    const out = { t0: whole(o.t0, 0, 9e15), e: whole(o.e, 0, 1e6), s: whole(o.s, 0, 1e6), own: [], on: {}, h: [], cr: [], bw: [], pb: ["", 0] };
    out.own = (Array.isArray(o.own) ? o.own : []).filter((id) => ITEM.has(id)).filter((id, i, a) => a.indexOf(id) === i);
    STORE_KINDS.forEach((k) => { const id = o.on && o.on[k]; if (typeof id === "string" && out.own.includes(id) && ITEM.get(id)[1] === k) out.on[k] = id; });
    out.h = (Array.isArray(o.h) ? o.h : []).filter((x) => Array.isArray(x) && TK_KINDS.includes(x[2])).slice(-TOKENS.hist)
        .map((x) => [whole(x[0], 0, 9e15), whole(x[1], 0, 1000), x[2], typeof x[3] === "string" ? x[3].slice(0, 80) : ""]);
    out.cr = (Array.isArray(o.cr) ? o.cr : []).filter(okAsg).slice(-TOKENS.cr);
    out.bw = (Array.isArray(o.bw) ? o.bw : []).filter((w) => typeof w === "string" && /^\d{4}-\d{2}-\d{2}$/.test(w)).slice(-TOKENS.bw);
    if (Array.isArray(o.pb) && typeof o.pb[0] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.pb[0])) out.pb = [o.pb[0], whole(o.pb[1], 0, 99)];
    if (typeof o.lg === "number" && o.lg >= 0 && o.lg <= 1.5) out.lg = Math.round(o.lg * 1000) / 1000;
    return out;
}
/** What the student's page gets: the balance, what they own and wear, and the last few things that earned tokens. */
export function tkSlim(t) {
    const k = cleanTk(t);
    return { n: Math.max(0, k.e - k.s), e: k.e, own: k.own, on: k.on, h: k.h.slice(-8).reverse() };
}
const earn = (k, n, kind, label, t, got) => {
    n = whole(n, 0, 1000); if (!n) return;
    k.e += n; k.h.push([whole(t, 0, 9e15), n, kind, String(label || "").slice(0, 80)]); k.h = k.h.slice(-TOKENS.hist);
    got.push([n, kind, String(label || "").slice(0, 80)]);
};
/**
 * Tokens the student has coming when they open the hub. Pure.
 * items: their work list (core.js itemFor: quizzes and tests carry g, the score released, and sub, when turned in);
 * wins: the period's boss wins [[week, when]] (bossWins, plus this week's if it is down).
 * Welcome: once. Boss: each win from a week before they started on. Scores: each quiz or test turned in after they
 * started: B or above (g >= goodAt), and beating their last score by upBy or more. Each assignment counts once.
 * -> { tk, got: [[n, kind, label]] } (got empty: nothing new, nothing to save).
 */
export function tkClaim(tkIn, items, wins, t) {
    const k = cleanTk(tkIn), got = [];
    if (!k.t0) { k.t0 = whole(t, 1, 9e15); earn(k, TOKENS.welcome, "welcome", "", t, got); }
    (wins || []).forEach(([w, at]) => {
        if (k.bw.includes(w) || !(+at >= k.t0 - 7 * 864e5)) return;
        k.bw.push(w); k.bw = k.bw.slice(-TOKENS.bw); earn(k, TOKENS.boss, "boss", "", t, got);
    });
    const scored = (items || []).filter((x) => x && okAsg(x.code) && typeof x.g === "number" && isFinite(x.g)).slice().sort((a, b) => (+a.sub || 0) - (+b.sub || 0));
    let last = typeof k.lg === "number" ? k.lg : null;
    scored.forEach((x) => {
        const g = Math.max(0, Math.min(1.5, x.g));
        if (!k.cr.includes(x.code) && (+x.sub || 0) >= k.t0) {
            k.cr.push(x.code); k.cr = k.cr.slice(-TOKENS.cr);
            if (g >= TOKENS.goodAt) earn(k, TOKENS.good, "good", x.t, t, got);
            if (last != null && g - last >= TOKENS.upBy - 1e-9) earn(k, TOKENS.up, "up", x.t, t, got);
            k.lg = Math.round(g * 1000) / 1000;
        }
        last = g;
    });
    return { tk: k, got };
}
/** How many personal bests an Arcade save set: a game or Fact Blitz set they had played before, beaten. Pure. */
export function pbCount(was, now) {
    const a0 = cleanAr(was && was.ar), a1 = cleanAr(now && now.ar); let n = 0;
    ARCADE.games.forEach((g) => { if (g === "path") return; const x = a0.g[g], y = a1.g[g]; if (x && y && ((x.b > 0 && y.b > x.b) || (x.bt > 0 && y.bt > x.bt))) n++; });   // a board: best in a row or best board, once a save
    const f0 = was && was.fl && typeof was.fl === "object" ? was.fl : {}, f1 = now && now.fl && typeof now.fl === "object" ? now.fl : {};
    Object.keys(f1).forEach((s) => { const b0 = +(f0[s] && f0[s].b) || 0, b1 = +(f1[s] && f1[s].b) || 0; if (b0 > 0 && b1 > b0) n++; });
    return n;
}
/** Tokens for personal bests, up to pbDay a day. -> { tk, got }. Pure. */
export function tkPb(tkIn, n, day, t) {
    const k = cleanTk(tkIn), got = [];
    if (!k.t0) return { tk: k, got };   // they haven't opened the hub since tokens started: the welcome comes first, there
    const used = k.pb[0] === day ? k.pb[1] : 0, take = Math.max(0, Math.min(whole(n, 0, 99), TOKENS.pbDay - used));
    if (!take) return { tk: k, got };
    k.pb = [day, used + take]; earn(k, TOKENS.pb * take, "pb", take > 1 ? String(take) : "", t, got);
    return { tk: k, got };
}
/** The teacher gave tokens. -> { tk, got }. Pure. */
export function tkGive(tkIn, n, why, t) {
    const k = cleanTk(tkIn), got = [];
    earn(k, whole(n, 0, TOKENS.giveMax), "give", GIVE_WHY.includes(why) ? why : "Bonus", t, got);
    return { tk: k, got };
}
/** Buy one look: enough tokens, not owned yet, and the level an extra needs (me: lookMe of their game record).
 *  It goes on right away. -> { tk } or { bad: "item" | "owned" | "level" | "short" }. Pure. */
export function tkBuy(tkIn, id, me) {
    const k = cleanTk(tkIn), it = ITEM.get(id);
    if (!it) return { bad: "item" };
    if (k.own.includes(id)) return { bad: "owned" };
    if (it[3] && !(me && me.lv >= it[3])) return { bad: "level" };
    if (k.e - k.s < it[2]) return { bad: "short" };
    k.s += it[2]; k.own.push(id); k.on[it[1]] = id;
    return { tk: k };
}
/** Wear one they own (id), or take that kind off (id null). -> { tk } or { bad }. Pure. */
export function tkWear(tkIn, kind, id) {
    const k = cleanTk(tkIn);
    if (!STORE_KINDS.includes(kind)) return { bad: "item" };
    if (id == null) { delete k.on[kind]; return { tk: k }; }
    const it = ITEM.get(id); if (!it || it[1] !== kind || !k.own.includes(id)) return { bad: "item" };
    k.on[kind] = id; return { tk: k };
}

/* ---------- Start together (Dec 17, Eddie: phase 4 of the Student hub game) ----------
   The teacher opens a class game on the board's Class boss panel and picks a Fact Blitz set. Students tap Join in the
   Arcade; their names pop up on the board. The teacher taps Start: everyone who joined gets the same countdown and a
   one-minute run starts on every Chromebook at once. Each run saves as soon as it ends, so the hits land on the boss
   together. One small document: teacher/{uid}/settings/go-{period} = { o: opened ms, set, at: start ms or 0, in: [names] }.
   The teacher writes o, set and at; the hub server adds names to in, and wd (Dec 22: false while the Wardrobe is closed, see hub.js goOf). js/togetherCore.js is the board's copy of tgState. */
export const TG = { life: 20 * 60e3, max: 60, run: 60e3, tail: 30e3, lead: 10e3 };
/** Where a class game stands at time t: none | lobby | count | run | done. */
export function tgState(doc, t) {
    const d = doc && typeof doc === "object" ? doc : {}, o = +d.o || 0, at = +d.at || 0;
    const set = BLITZ_SETS.includes(d.set) ? d.set : "";
    const nms = Array.isArray(d.in) ? d.in.filter((x) => typeof x === "string").slice(0, TG.max) : [];
    if (!o || !set || t < o - 60e3 || t > o + TG.life + (at ? TG.run + TG.tail : 0)) return { st: "none", set: "", at: 0, o: 0, nms: [], tch: "" };
    const st = !at ? "lobby" : t < at ? "count" : t < at + TG.run ? "run" : t < at + TG.run + TG.tail ? "done" : "none";
    const tch = okName(d.tch) && nms.includes(d.tch) ? d.tch : "";   // Dec 18: the teacher's name, when the teacher joined
    return st === "none" ? { st, set: "", at: 0, o: 0, nms: [], tch: "" } : { st, set, at, o, nms, tch };
}
/** A student joins: their name is added while the lobby is open or counting down. -> the new doc, or null (no change). */
export function tgJoin(doc, nm, t, teach) {
    const s = tgState(doc, t);
    if (!(s.st === "lobby" || s.st === "count") || !okName(nm) || s.nms.includes(nm) || s.nms.length >= TG.max) return null;
    return Object.assign({}, doc, { in: s.nms.concat([nm]) }, teach ? { tch: nm } : {});   // teach: the teacher's session (Dec 18)
}

/* ---------- Dec 18: kid rooms (Eddie: "Is there a way for kids to start a live game their self and play with other
   students in that class period? 1v1 or group"). A student opens a room in the Arcade: 1v1 (2 players) or a group (up
   to 6), and a Fact Blitz set. Classmates in the same period join with its 4-digit code. The host presses Start, every
   Chromebook counts down to the same second, and a one-minute run starts on each. Each player's right answers post once
   when the run ends (the server scores the log itself), and the room shows who got the most.
   One server-only document per host, so a student has at most one room at a time:
   hubRooms/{host's kidDocId} = { uid, per, code, host, cap, set, o: opened ms, at: start ms or 0, in: [names], sc: { name: right } }
   A room in the lobby closes itself after 10 minutes. ---------- */
export const ROOM = { life: 10 * 60e3, run: 60e3, tail: 45e3, lead: 8e3, caps: [2, 6], scoreMax: 200 };
/** A game of turns with no move for this long has nobody at it, so its host can start another. */
export const TURN_IDLE = 5 * 60e3;
export const isTurns = (g) => isSolo(g) && !!SOLO[g].turns;
export const okCap = (n) => ROOM.caps.includes(n);
/** What a room can play: a Fact Blitz set, or (Dec 23) a game from the Arcade raced on the same clock. */
export const okRoomSet = (s) => BLITZ_SETS.includes(s) || (isSolo(s) && SOLO[s].run > 0);
export const roomRun = (set) => (isSolo(set) ? SOLO[set].run : ROOM.run);
const NO_ROOM = { st: "none", set: "", at: 0, o: 0, cap: 0, host: "", code: "", nms: [], sc: {}, lv: {}, tch: "" };
/** Letters, digits, - and _ only, so it can never be words. */
const sideText = (s, n) => (typeof s === "string" && /^[\w-]*$/.test(s) ? s.slice(0, n) : "");
/** Where a room stands at time t: none | lobby | count | run | done. */
export function roomState(doc, t) {
    const d = doc && typeof doc === "object" ? doc : {}, o = +d.o || 0, at = +d.at || 0, cap = okCap(d.cap) ? d.cap : 0;
    const set = okRoomSet(d.set) ? d.set : "", RUN = roomRun(set), host = okName(d.host) ? d.host : "", code = okCode(d.code) ? d.code : "";
    if (!o || !set || !cap || !host || !code || t < o - 60e3 || t > o + ROOM.life + (at ? RUN + ROOM.tail : 0)) return NO_ROOM;
    let st = !at ? "lobby" : t < at ? "count" : t < at + RUN ? "run" : t < at + RUN + ROOM.tail ? "done" : "none";
    if (st === "none") return NO_ROOM;
    const nms = (Array.isArray(d.in) ? d.in : []).filter(okName).slice(0, cap), sc = {};
    const raw = d.sc && typeof d.sc === "object" ? d.sc : {};
    nms.forEach((n) => { const v = Math.floor(+raw[n]); if (Object.prototype.hasOwnProperty.call(raw, n) && isFinite(v) && v >= 0) sc[n] = Math.min(isSolo(set) ? SOLO[set].max : ROOM.scoreMax, v); });
    const lv = {}, rl = isSolo(set) && d.lv && typeof d.lv === "object" ? d.lv : {}; nms.forEach((n) => { const x = Object.prototype.hasOwnProperty.call(rl, n) ? rl[n] : null; if (Array.isArray(x)) lv[n] = [int(x[0], SOLO[set].max), int(x[1], SOLO[set].max), int(x[2], 99), typeof x[3] === "string" ? x[3].slice(0, 90) : "", ...(SOLO[set].side ? [sideText(x[4], SOLO[set].side)] : [])]; });
    const tch = okName(d.tch) && nms.includes(d.tch) ? d.tch : "";   // Dec 18: the teacher's name, when the teacher is in
    if (st === "run" && isTurns(set)) { if (nms.every((n) => Object.prototype.hasOwnProperty.call(sc, n))) st = "done"; else if (t > Math.max(at, +d.mt || 0) + TURN_IDLE) return NO_ROOM; }
    return { st, set, at, o, cap, host, code, nms, sc, lv, tch };
}
/** A new room. -> the document to write */
export function roomNew(uid, per, host, code, cap, set, t, teach) {
    return Object.assign({ uid, per, code, host, cap, set, o: t, at: 0, in: [host], sc: {} }, teach ? { tch: host } : {});
}
/** A classmate joins while the room waits in the lobby. -> { doc } (null = no change) or { why }. */
export function roomJoin(doc, nm, t, teach) {
    const s = roomState(doc, t);
    if (s.st === "none") return { why: "gone" };
    if (s.nms.includes(nm)) return { doc: null };
    if (s.st !== "lobby") return { why: "started" };
    if (!okName(nm)) return { why: "gone" };
    if (s.nms.length >= s.cap) return { why: "full" };
    return { doc: Object.assign({}, doc, { in: s.nms.concat([nm]) }, teach ? { tch: nm } : {}) };
}
/** Someone leaves. In the lobby a player's name comes off, and the host leaving closes the room. Once the count has
 *  started, leaving with no score posted counts as 0, so nobody waits on them (Dec 21); a finished room is closed by its
 *  host only when every score is in (before, the host's Back to the Arcade wiped it while classmates were still
 *  posting). -> { doc } | { close } | {} */
export function roomLeave(doc, nm, t) {
    const s = roomState(doc, t);
    if (s.st === "none" || !s.nms.includes(nm)) return {};
    const has = (n) => Object.prototype.hasOwnProperty.call(s.sc, n);
    if (isTurns(s.set) && s.st !== "lobby") return has(nm) ? {} : { doc: Object.assign({}, doc, { sc: Object.assign(Object.fromEntries(s.nms.map((n) => [n, SOLO[s.set].max])), s.sc, { [nm]: 0 }) }) };   // walking away from the table: the other player wins. The room stays, because they may not have seen the last move yet
    if (s.st !== "lobby" && !has(nm)) return { doc: Object.assign({}, doc, { sc: Object.assign({}, s.sc, { [nm]: 0 }) }) };
    if (nm === s.host) return s.st === "lobby" || (s.st === "done" && s.nms.every(has)) ? { close: true } : {};
    return s.st === "lobby" ? { doc: Object.assign({}, doc, { in: s.nms.filter((x) => x !== nm) }) } : {};
}
/** The host starts: needs 2 or more players. -> the new doc or null */
export function roomStart(doc, nm, t) {
    const s = roomState(doc, t);
    if (s.st !== "lobby" || nm !== s.host || s.nms.length < 2) return null;
    return Object.assign({}, doc, { at: t + ROOM.lead });
}
/** A player's right answers, once, after the run has ended (5 seconds' slack for a slow clock). ms: the time their
 *  answers took, added up; a player who stopped early posts right away, as long as that much time has passed (Dec 21;
 *  before, their score was refused and everyone else waited). -> the new doc or null */
export function roomScore(doc, nm, right, t, ms, x) {
    const s = roomState(doc, t), RUN = roomRun(s.set); if (ms == null) ms = RUN;
    if (!(s.st === "run" || s.st === "done") || t < s.at + Math.min(RUN, Math.max(0, +ms || 0)) - 5e3 || !s.nms.includes(nm) || Object.prototype.hasOwnProperty.call(s.sc, nm)) return null;
    const r = Math.max(0, Math.min(isSolo(s.set) ? SOLO[s.set].max : ROOM.scoreMax, Math.floor(+right || 0)));
    if (isTurns(s.set)) { const m = SOLO[s.set].max, was = s.lv[nm] || [0, 0, 0, "", ""], b = sideText(x && x.b, SOLO[s.set].side); return Object.assign({}, doc, { lv: Object.assign({}, s.lv, { [nm]: [r, was[1], was[2], was[3], b.startsWith(was[4]) ? b : was[4]] }), sc: Object.assign(Object.fromEntries(s.nms.map((n) => [n, int(x && x.fo, m)])), s.sc, { [nm]: r }) }); }
    return Object.assign({}, doc, { sc: Object.assign({}, s.sc, { [nm]: r }) });
}
/** Dec 23: where a racer is now (a game from the Arcade): points, how far along, which lap, their look. Only while the race is on, and never backwards. -> the new doc or null */
export function roomLive(doc, nm, x, t) {
    const s = roomState(doc, t); if (s.st !== "run" || !isSolo(s.set) || !s.nms.includes(nm) || !x || typeof x !== "object") return null;
    const m = SOLO[s.set].max, was = s.lv[nm] || [0, 0, 0, ""], v = [int(x.v, m), int(x.h, m), int(x.l, 99), typeof x.lk === "string" ? x.lk.slice(0, 90) : was[3], ...(SOLO[s.set].side ? [x.b == null ? was[4] || "" : sideText(x.b, SOLO[s.set].side)] : [])]; if (v[0] < was[0]) return null;
    if (isTurns(s.set)) { if (!v[4].startsWith(was[4] || "")) v[4] = was[4] || ""; if (v[4] === (was[4] || "") && s.lv[nm]) return null; return Object.assign({}, doc, { mt: t, lv: Object.assign({}, s.lv, { [nm]: v }) }); }   // a move, or their look when they sit down; nothing new, nothing saved
    return Object.assign({}, doc, { lv: Object.assign({}, s.lv, { [nm]: v }) });
}
/** What a player's page sees: names in the room and, once the run ends, the right answers. */
export function roomView(s, nm, t) {
    return { st: s.st, set: s.set, at: s.at, cap: s.cap, code: s.code, host: s.host, nms: s.nms, sc: s.st === "done" || s.st === "run" ? s.sc : {}, ...(isSolo(s.set) ? { lv: s.lv } : {}), in: s.nms.includes(nm), me: s.host === nm, tch: s.tch || "", now: t };
}

/* ---------- Dec 17: hub hours (Eddie: "a lock on all those features other than completing assignments ... at specific
   times of the day"; "the same across the board ... during the school day ... aligns with my planning calendar. So if
   they're out of school that day, we would lock all those features. I wouldn't want them not to appear").
   One window for every period, set on Students > Codes, kept on hubTeach/{uid}.hrs:
     { on, s: "08:00", e: "15:30", tz: "America/Chicago", yr: { first, last, off: [[a, b], ...] }, at }
   yr is the school year the teacher's own pages use (js/schoolCal.js), sent by the Codes page; days off and teacher days
   lock all day, and so do weekends, days outside the year and a day the week's plan marks as no school.
   Outside the window the extras (Arcade, Store, Make it yours, a class game) show but are locked; assignments always work. */
export const HOURS = { s: "08:00", e: "15:30", grace: 15 * 60e3, offMax: 80 };
const okHm = (s) => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const okDay = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
export function okTz(tz) {
    if (typeof tz !== "string" || !tz || tz.length > 40) return false;
    try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch (e) { return false; }
}
const hmMin = (s) => +s.slice(0, 2) * 60 + +s.slice(3, 5);
/** The teacher's year, cleaned: first and last student day and ranges with no students (most 80). null if unusable. */
export function cleanYear(y) {
    if (!y || typeof y !== "object" || !okDay(y.first) || !okDay(y.last) || y.first > y.last) return null;
    const off = (Array.isArray(y.off) ? y.off : []).filter((r) => Array.isArray(r) && okDay(r[0]) && okDay(r[1]) && r[0] <= r[1])
        .slice(0, HOURS.offMax).map((r) => [r[0], r[1]]);
    return { first: y.first, last: y.last, off };
}
/** hubTeach.hrs cleaned, or a default that is off. Start must come before end. */
export function cleanHours(h) {
    const o = h && typeof h === "object" ? h : {};
    const s = okHm(o.s) ? o.s : HOURS.s, e = okHm(o.e) ? o.e : HOURS.e;
    const ok = hmMin(s) < hmMin(e);
    return { on: o.on === true && ok && okTz(o.tz), s: ok ? s : HOURS.s, e: ok ? e : HOURS.e, tz: okTz(o.tz) ? o.tz : "", yr: cleanYear(o.yr) };
}
/** What the teacher's page shows and saves (no year list back: it has its own). */
export const hoursSlim = (h) => { const c = cleanHours(h); return { on: c.on, s: c.s, e: c.e, tz: c.tz, yr: !!c.yr }; };
/** The date, weekday (0 Sun) and minute of the day at t in the time zone. */
export function zoned(t, tz) {
    const f = new Intl.DateTimeFormat("en-US", { timeZone: tz || "UTC", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short" });
    const p = {}; f.formatToParts(new Date(t)).forEach((x) => { p[x.type] = x.value; });
    const day = p.year + "-" + p.month + "-" + p.day, min = (+p.hour % 24) * 60 + +p.minute;
    return { day, min, wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday) };
}
/** Why there's no school that day ("weekend", "off", "plan"), or "" for a school day. plan: that week's saved plan. */
export function noSchool(day, wd, yr, plan) {
    if (wd === 0 || wd === 6) return "weekend";
    if (yr && (day < yr.first || day > yr.last || yr.off.some((r) => day >= r[0] && day <= r[1]))) return "off";
    if (plan && Array.isArray(plan.days)) { const d = plan.days.find((x) => x && x.date === day); if (d && d.school === false) return "plan"; }
    return "";
}
/**
 * Are the hub's extras open at t? -> { on, open, why, s, e, until }
 *   on false: the teacher hasn't turned hours on (everything open, as before).
 *   why: "" open | "before" | "after" | "weekend" | "off" | "plan" (no school that day).
 *   until: when this changes today (ms), or 0 when it stays as it is for the rest of the day.
 *   grace (ms): a game finished just after closing can still save (op arcade only).
 */
export function hoursNow(hrs, t, plan, grace = 0) {
    const h = cleanHours(hrs);
    if (!h.on) return { on: false, open: true, why: "", s: h.s, e: h.e, until: 0 };
    const z = zoned(t, h.tz), base = { on: true, s: h.s, e: h.e };
    const ns = noSchool(z.day, z.wd, h.yr, plan);
    if (ns) return Object.assign(base, { open: false, why: ns, until: 0 });
    const s = hmMin(h.s), e = hmMin(h.e), at = (m) => t + (m - z.min) * 60e3 - (t % 60e3);
    if (z.min < s) return Object.assign(base, { open: false, why: "before", until: at(s) });
    if (z.min >= e) return Object.assign(base, { open: grace > 0 && t < at(e) + grace, why: "after", until: 0 });
    return Object.assign(base, { open: true, why: "", until: at(e) });
}
/** The day at t in the hours' time zone (for reading that week's plan). */
export const hoursDay = (hrs, t) => zoned(t, cleanHours(hrs).tz).day;
/** "8:00 AM" from "08:00". */
export const hmWords = (hm) => { const m = hmMin(okHm(hm) ? hm : "00:00"), h = Math.floor(m / 60), h12 = h % 12 || 12; return h12 + ":" + String(m % 60).padStart(2, "0") + (h < 12 ? " AM" : " PM"); };
/** The server's one line when a locked extra is asked for anyway (the page shows its own words first). */
export const closedWords = (h) => (h.why === "before" || h.why === "after" ? "This opens during school hours, " + hmWords(h.s) + " to " + hmWords(h.e) + ". Your assignments are always open." : "No school today, so this is closed. Your assignments are always open.");
