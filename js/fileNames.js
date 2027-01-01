/* ==========================================
   Anchor Board — names in a score file (pure, no page, no network; tools/grades/file-names.test.mjs).
   Used where the teacher loads or pastes a file of scores: Grades (Add scores), Class Data, a report from another app
   on Assignments, and the ACAP and Magma files on Test readiness.

   Rosters hold first names only (Dec 16), but a gradebook or app file has "Rivera, Ava". The rules:
     - a full name goes to a first name on the roster only when one student in the class could be that name;
     - when two could be (two Avas, "Layla" and "Lay", or two names in the file for one student), nobody is guessed:
       the teacher picks;
     - the file's last names are never saved. What is saved is the roster's name.
   js/progress.js matchRoster is left as it is on purpose: it also reads scores that are already saved, here and on the
   student hub's server. This file only decides whose score a new file holds.
========================================== */
import { matchRoster } from "./progress.js?v=7";
import { firstNames } from "./rosterImport.js?v=2";

const low = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/’/g, "'").replace(/\s+/g, " ").trim();
const SUFFIX = /^(jr|sr|ii|iii|iv)\.?$/;

/** A name from a file: w, the words before the last name ("Rivera, Ava Marie" and "Ava Marie Rivera" -> ["ava", "marie"]; "Ava" -> ["ava"]); last, the words that could be a last name. */
function given(name) {
    const s = low(name), c = s.indexOf(","), clean = (t) => t.split(" ").map((x) => x.replace(/\.$/, "")).filter((x, i) => x && !(i > 0 && SUFFIX.test(x)));
    if (c > 0) { const after = s.slice(c + 1).trim(); if (after && !SUFFIX.test(after)) return { w: clean(after), last: clean(s.slice(0, c)) }; }
    const w = clean(s.replace(/,/g, " "));
    return w.length > 1 ? { w: w.slice(0, -1), last: w.slice(1) } : { w, last: [] };
}
/** A roster line: its first name words, and its last initial if it has one ("Ava R." -> { w: ["ava"], ini: "r" }). */
function line(r) {
    const w = low(r).split(" ").filter(Boolean), z = w[w.length - 1] || "", ini = w.length > 1 && /^\p{L}{1,4}\.$|^\p{L}$/u.test(z);
    return { w: ini ? w.slice(0, -1) : w, ini: ini ? z.replace(/\.$/, "") : "" };
}
const starts = (long, short) => short.length > 0 && short.length <= long.length && short.every((x, i) => x === long[i]);
/** "Lay" beside "Layla", "Sam" beside "Samuel", "Mary" beside "Mary Ann": a short name the teacher may have picked for this very student. */
const shortForm = (l, g) => starts(l, g) || (Math.min(l[0].length, g[0].length) > 1 && l[0] !== g[0] && (l[0].startsWith(g[0]) || g[0].startsWith(l[0])));

/**
 * One name from a file against one class. Returns { i, why, could }: i is the roster index or -1; could, every roster index it might be; why is
 *   ""       the name matched as written (the same, a roster number, or a last initial that fits)
 *   "first"  matched on the first name alone, and only one student in the class could be that name
 *   "many"   it could be a student here, but that isn't certain
 *   "none"   nobody in the class goes by that name
 */
export function findStudent(name, roster) {
    const list = (roster || []).map((r) => String(r || "")), i = matchRoster(name, list); if (i >= 0) return { i, why: "", could: [i] };
    const g = given(name); if (!g.w.length || /^#\d+$/.test(low(name))) return { i: -1, why: "none", could: [] };
    const could = []; let sure = 0, other = 0;
    list.forEach((r, k) => {
        const l = line(r); if (!l.w.length) return;
        if (starts(g.w, l.w)) {
            if (l.ini && g.last.length && !g.last.some((x) => x.startsWith(l.ini) || l.ini.startsWith(x))) { other++; return; }   // "Ava Jones" is not "Ava R."
            could.push(k); if (!l.ini && g.last.length) sure++;
        } else if (shortForm(l.w, g.w)) could.push(k);
    });
    if (could.length === 1 && sure === 1 && !other) return { i: could[0], why: "first", could };
    return { i: -1, why: could.length ? "many" : "none", could };
}

/**
 * Every name in a file against one class. picks: { row: rosterIndex | -1 }, the teacher's choices, always win.
 * sameOk: the same name twice is one student with two rows (Class Data keeps both); otherwise that is a clash too.
 * Returns { map: [rosterIndex | -1], misses: [row], why: [text], first: [row] } (misses: rows still waiting for a pick; first: matched on the first name alone).
 */
export function matchNames(names, roster, picks = {}, { sameOk = false } = {}) {
    const picked = (k) => picks[k] != null, got = names.map((n, k) => (picked(k) ? { i: +picks[k], why: "" } : findStudent(n, roster)));
    const map = got.map((x) => x.i), why = got.map((x) => x.why);
    // two names in the file for one student: keep neither until the teacher picks
    const seen = new Map(); map.forEach((r, k) => { if (r >= 0 && !picked(k)) { if (!seen.has(r)) seen.set(r, []); seen.get(r).push(k); } });
    seen.forEach((ks) => { if (ks.length > 1 && !(sameOk && new Set(ks.map((k) => low(names[k]))).size === 1)) ks.forEach((k) => { map[k] = -1; why[k] = "two"; }); });
    // a student the teacher picked for one name is not also filled by another
    const taken = new Map(Object.entries(picks).filter(([, r]) => +r >= 0).map(([k, r]) => [+r, low(names[k])]));
    map.forEach((r, k) => { if (r >= 0 && !picked(k) && taken.has(r) && !(sameOk && taken.get(r) === low(names[k]))) { map[k] = -1; why[k] = "two"; } });
    return { map, why, misses: map.map((r, k) => (r < 0 && !picked(k) ? k : -1)).filter((k) => k >= 0), first: why.map((w, k) => (w === "first" && map[k] >= 0 ? k : -1)).filter((k) => k >= 0) };
}

/** The sentence beside a name the teacher needs to pick. */
export function whyText(name, why, per) {
    if (why === "two") return "“" + name + "” and another name in the file both look like the same student.";
    if (why === "many") return "“" + name + "” could be a student on your " + per + " period roster. Pick which one.";
    return "“" + name + "” isn't on your " + per + " period roster.";
}

/** Names to save when a class has no roster yet: first names, with a last initial only where a first name repeats. */
export const savedNames = (names) => { const u = [...new Set(names.map((n) => String(n || "").trim()))], f = firstNames(u); return names.map((n) => f[u.indexOf(String(n || "").trim())]); };

/* ---------- school files that cover every class at once (ACAP, Magma) ---------- */

/** Every student on the rosters: [{ per, nm }]. */
export const everyone = (rosters) => Object.entries(rosters || {}).flatMap(([per, l]) => (l || []).filter((n) => String(n || "").trim()).map((n) => ({ per, nm: String(n) })));

/**
 * Whose rows are these? rows: [{ nm, per? }] (per: the class the file lists the student under). picks: { row: "2nd|Tim" | "" (leave out) }.
 * Returns one answer per row: { per, nm } matched; { ask: [{ per, nm }] } more than one student could be this one; { out: true } the teacher left it out; { off: true } on no roster.
 */
export function placeRows(rows, rosters, picks = {}) {
    const pers = Object.keys(rosters || {}), at = (per, i) => ({ per, nm: String(rosters[per][i]) });
    const res = rows.map((r, k) => {
        if (picks[k] != null) { const [per, ...nm] = String(picks[k]).split("|"); return per ? { per, nm: nm.join("|") } : { out: true }; }
        const own = r.per && rosters && rosters[r.per] ? findStudent(r.nm, rosters[r.per]) : null;   // the class the file names comes first
        if (own && own.i >= 0) return at(r.per, own.i);
        if (own && own.could.length) return { ask: own.could.map((i) => at(r.per, i)) };
        const all = pers.map((p) => [p, findStudent(r.nm, rosters[p])]), could = all.flatMap(([p, f]) => f.could.map((i) => at(p, i))), hit = all.filter(([, f]) => f.i >= 0);
        if (!could.length) return { off: true };
        return hit.length === 1 && could.length === 1 ? at(hit[0][0], hit[0][1].i) : { ask: could };
    });
    // two rows for one student: ask about both, except a row the teacher already picked
    const key = (x) => x.per + "|" + x.nm, seen = new Map();
    res.forEach((x, k) => { if (x.per) { if (!seen.has(key(x))) seen.set(key(x), []); seen.get(key(x)).push(k); } });
    seen.forEach((ks) => { if (ks.length > 1) ks.forEach((k) => { if (picks[k] == null) res[k] = { ask: [{ per: res[k].per, nm: res[k].nm }] }; }); });
    return res;
}
/**
 * The saved record that belongs to this student: list is [{ nm, per? }] from a school file.
 * First names repeat across classes ("Tim" in 2nd and "Tim" in 5th), so the class has to agree. A student who changed
 * classes is still found while nobody else has that first name. When it can't be told whose record it is, the answer is
 * null: no score is better than another student's score.
 */
export function ownRecord(list, nm, per, rosters) {
    const all = (list || []).filter((k) => k.nm === nm && !k.off); if (!all.length) return null;
    const here = per ? all.filter((k) => k.per === per) : []; if (here.length === 1) return here[0];
    return all.length > 1 || everyone(rosters).filter((x) => x.nm === nm).length > 1 ? null : all[0];
}
/** True when the file has this first name but it can't say which student it means. */
export const unclear = (list, nm, per, rosters) => (list || []).some((k) => k.nm === nm && !k.off && !k.per) && !ownRecord(list, nm, per, rosters);
