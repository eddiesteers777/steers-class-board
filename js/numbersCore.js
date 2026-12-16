/* ==========================================
   Anchor Board — student numbers, the key (Dec 16, Eddie: "lets actually create the number system now bc I dont want
   to get in to trouble. I need to know their numbers and I want it to be in true alphabetical order").

   Decisions (Eddie, Dec 16):
   - Numbers run in true alphabetical order by LAST name, then first name, one list per period, from 1.
   - The number-to-name list (the key) lives only on Eddie's own devices, never in the database.
   - A student who joins later gets the next number at the end; nobody's number ever changes.
   - Data already saved under names is converted to numbers later (Phase 2), using this key's short names.

   The key: { v: 1, at, periods: { "1st": [{ n, first, last, short, gone? }] } }
     n      the student's number in that period (1, 2, 3 …), never reused
     short  the name the site uses today ("Ava R.", "Ava Ro." when two match), so Phase 2 can find their old records
     gone   set when a student is no longer on an imported list (their number stays theirs, never handed out again)

   Pure functions only: no page, no storage, no network (tested by tools/numbers/core.test.mjs).
========================================== */
import { parseCsv, splitName, shortNames, periodOf } from "./rosterImport.js?v=1";

const words = (s) => String(s || "").replace(/\s+/g, " ").trim();
const tidyCase = (s) => (s === s.toUpperCase() && /[A-Z]{2}/.test(s) ? s.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (m, a, b) => a + b.toUpperCase()) : s);
const coll = new Intl.Collator("en", { sensitivity: "base", ignorePunctuation: true, numeric: true });

/** Alphabetical: last name, then first name (case, accents and punctuation ignored: "O'Neal" sorts as "ONeal"). */
export function byName(a, b) { return coll.compare(a.last || "", b.last || "") || coll.compare(a.first || "", b.first || ""); }

/**
 * One person from what a list holds. Separate First / Last cells are used as they are, so two-word last names
 * ("De La Cruz") stay whole. A single cell: "Last, First" keeps everything before the comma as the last name;
 * "First Last" takes the last word.
 */
export function person(first, last, whole) {
    let f = tidyCase(words(first)), l = tidyCase(words(last));
    if (!f && !l) {
        const s = tidyCase(words(whole)); if (!s) return null;
        if (s.includes(",")) { const [a, b] = s.split(/,(.*)/s).map(words); f = (b || "").split(" ")[0] || ""; l = a; if (!f) { f = l; l = ""; } }
        else { const p = splitName(s); if (!p) return null; f = p.first; l = p.last; }
    } else if (!f) { f = l; l = ""; }
    else f = f.split(" ")[0];   // "Ava Maria" → "Ava" (the site never shows middle names)
    return f ? { first: f, last: l } : null;
}

/** Read a "Last, First" box (one student a line) back into people. */
export function fromLines(text) {
    return String(text || "").split(/\r?\n/).map((x) => person("", "", x)).filter(Boolean);
}
/** The same people as "Last, First" lines, in alphabetical order. */
export function toLines(people) { return people.slice().sort(byName).map((p) => (p.last ? p.last + ", " + p.first : p.first)).join("\n"); }

/**
 * Rows of a sheet (CSV or Excel) to people by period: { byPeriod: { "1st": [{first,last}] }, unplaced: [], how }.
 * Header names it understands: First / Given / Preferred, Last / Surname / Family, Name / Student, Period / Class /
 * Section / Course / Hour / Block. PowerSchool's "Last, First" in one Student column works too.
 */
export function rowsToPeople(rows, keys, fallback) {
    rows = (rows || []).filter((r) => r && r.some((c) => String(c || "").trim()));
    if (!rows.length) return { byPeriod: {}, unplaced: [], how: "empty" };
    const head = rows.findIndex((r, i) => i < 15 && r.some((c) => /first|last|surname|^(student\s*)?(full\s*)?name$|^student$/i.test(String(c).trim())));
    const H = head >= 0 ? rows[head].map((h) => String(h).toLowerCase().trim()) : [];
    const col = (re) => H.findIndex((h) => re.test(h));
    const fi = col(/first|given|preferred/), li = col(/last|surname|family/), ni = col(/^(student\s*)?(full\s*)?name$|^student$/);
    const pi = col(/period|class|section|course|hour|block|expression/);
    const body = head >= 0 ? rows.slice(head + 1) : rows;
    const byPeriod = {}, unplaced = [];
    body.forEach((r) => {
        const p = fi >= 0 || li >= 0 ? person(fi >= 0 ? r[fi] : "", li >= 0 ? r[li] : "", "") : person("", "", ni >= 0 ? r[ni] : r[0]);
        if (!p || /@/.test(p.first + p.last)) return;
        const per = pi >= 0 ? periodOf(r[pi], keys) : fallback;
        if (!per) { unplaced.push(p); return; }
        const list = byPeriod[per] = byPeriod[per] || [];
        if (!list.some((x) => byName(x, p) === 0)) list.push(p);   // the same student twice in an export counts once
    });
    Object.keys(byPeriod).forEach((k) => byPeriod[k].sort(byName));
    return { byPeriod, unplaced, how: pi >= 0 ? "periods" : "one" };
}
/** A pasted CSV/TSV or "Last, First" text with "1st period" lines above each class. */
export function textToPeople(text, keys, fallback) {
    const lines = String(text || "").split(/\r?\n/);
    const heads = lines.filter((l) => /period|^\s*(p|per)\s*\d|^\s*\d(st|nd|rd|th)\s*$/i.test(l) && periodOf(l, keys) && l.split(/[,\t]/).length < 2);
    if (!heads.length) return rowsToPeople(parseCsv(text), keys, fallback);
    const byPeriod = {}; let cur = fallback;
    lines.forEach((l) => {
        const h = /period|^\s*(p|per)\s*\d|^\s*\d(st|nd|rd|th)\s*$/i.test(l) && l.split(/[,\t]/).length < 2 ? periodOf(l, keys) : null;
        if (h) { cur = h; return; }
        const p = person("", "", l.replace(/\t/g, " ")); if (!p || !cur) return;
        const list = byPeriod[cur] = byPeriod[cur] || [];
        if (!list.some((x) => byName(x, p) === 0)) list.push(p);
    });
    Object.keys(byPeriod).forEach((k) => byPeriod[k].sort(byName));
    return { byPeriod, unplaced: [], how: "paste" };
}

/** The site's short names for a period's people, in their order ("Ava R.", or "Ava Ro." when two would match). */
const shortsOf = (people) => shortNames(people.map((p) => (p.last ? p.first + " " + p.last : p.first)));

/**
 * Number one period. With no earlier list: 1, 2, 3 … in alphabetical order. With an earlier list: everyone keeps
 * their number; a new student gets the next number after the highest ever used; a student no longer on the list
 * is marked gone (number kept, never reused); a gone student who comes back gets their old number back.
 * Returns [{ n, first, last, short, gone? }] sorted by number.
 */
export function numberPeriod(people, before) {
    const now = people.slice().sort(byName), old = (before || []).map((x) => Object.assign({}, x));
    const out = [], used = new Set();
    let next = old.reduce((m, x) => Math.max(m, +x.n || 0), 0) + 1;
    now.forEach((p) => {
        const was = old.find((x) => !used.has(x.n) && byName(x, p) === 0);
        const site = p.site || (was && was.site) || "";
        if (was) { used.add(was.n); out.push(Object.assign({ n: was.n, first: p.first, last: p.last }, site ? { site } : {})); }
        else out.push(Object.assign({ n: next++, first: p.first, last: p.last, isNew: true }, site ? { site } : {}));
    });
    old.forEach((x) => { if (!used.has(x.n)) out.push({ n: x.n, first: x.first, last: x.last, gone: true }); });
    const here = out.filter((x) => !x.gone), shorts = shortsOf(here);
    here.forEach((x, i) => { x.short = shorts[i]; });
    out.filter((x) => x.gone).forEach((x) => { const b = old.find((o) => o.n === x.n); x.short = (b && b.short) || shortsOf([x])[0]; });
    // the name the site saved them under: from the roster match, else what an earlier key already recorded
    out.forEach((x) => { const b = old.find((o) => o.n === x.n); if (x.site) x.short = x.site; else if (b && b.short && !x.gone) x.short = b.short; delete x.site; });
    return out.sort((a, b) => a.n - b.n);
}

/** A whole key from people by period, keeping an earlier key's numbers. Periods not in the import stay as they were. */
export function buildKey(byPeriod, before) {
    const periods = Object.assign({}, (before && before.periods) || {});
    Object.entries(byPeriod || {}).forEach(([per, people]) => { if (people && people.length) periods[per] = numberPeriod(people, periods[per]); });
    Object.values(periods).forEach((list) => list.forEach((x) => { delete x.isNew; }));
    return { v: 1, at: Date.now(), periods };
}
/** What changed from one key to the next, per period: { per: { added: [x], gone: [x], same: n } }. */
export function changes(before, after) {
    const out = {};
    Object.entries((after && after.periods) || {}).forEach(([per, list]) => {
        const was = ((before && before.periods) || {})[per] || [], live = (l) => l.filter((x) => !x.gone);
        const has = (l, x) => live(l).some((y) => y.n === x.n);
        out[per] = { added: live(list).filter((x) => !has(was, x)), gone: live(was).filter((x) => !has(list, x)), same: live(list).filter((x) => has(was, x)).length };
    });
    return out;
}

/** Check a key file someone loads: returns the key, tidied, or throws with a plain reason. */
export function readKeyFile(text) {
    let k; try { k = JSON.parse(text); } catch (e) { throw new Error("That file isn't a student numbers key."); }
    if (!k || k.v !== 1 || !k.periods || typeof k.periods !== "object") throw new Error("That file isn't a student numbers key.");
    const periods = {};
    Object.entries(k.periods).forEach(([per, list]) => {
        if (!/^[0-9a-z]{1,6}$/i.test(per) || !Array.isArray(list)) return;
        periods[per] = list.filter((x) => x && Number.isInteger(+x.n) && +x.n > 0 && x.first).slice(0, 80)
            .map((x) => Object.assign({ n: +x.n, first: words(x.first).slice(0, 40), last: words(x.last).slice(0, 40), short: words(x.short).slice(0, 24) }, x.gone ? { gone: true } : {}))
            .sort((a, b) => a.n - b.n);
    });
    return { v: 1, at: +k.at || Date.now(), periods };
}

/**
 * The key against the site's saved rosters (first name + last initial): which numbers match a saved name, which saved
 * names match no one (Phase 2 can't convert them until they do), which key students aren't on the site's roster yet.
 */
export function matchSite(key, rosters) {
    const out = {};
    const pers = new Set(Object.keys((key && key.periods) || {}).concat(Object.keys(rosters || {})));
    pers.forEach((per) => {
        const list = (((key && key.periods) || {})[per] || []).filter((x) => !x.gone), site = ((rosters || {})[per] || []).filter(Boolean).map(String);
        const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
        const matched = [], siteOnly = [];
        site.forEach((nm) => {
            const hit = list.find((x) => norm(x.short) === norm(nm)) || (() => {   // "Ava R." on the site, "Ava Ro." in the key
                const m = /^(\S+)\s+(\S+?)\.?$/.exec(String(nm).trim()); if (!m) return null;
                const c = list.filter((x) => norm(x.first) === norm(m[1]) && initialsOf(x.last).some((w) => w.startsWith(norm(m[2]))));
                return c.length === 1 ? c[0] : null;
            })();
            if (hit && !matched.some((y) => y.n === hit.n)) matched.push({ n: hit.n, site: nm }); else siteOnly.push(nm);
        });
        const keyOnly = list.filter((x) => !matched.some((y) => y.n === x.n));
        out[per] = { matched, siteOnly, keyOnly };
    });
    return out;
}

/** Each word of a last name, lower case: "Beaulieu Johnson" → ["beaulieu johnson", "beaulieu", "johnson"]; "Brantley-Anfield" too. */
export function initialsOf(last) { const l = String(last || "").toLowerCase().trim(); return [l].concat(l.split(/[\s-]+/).filter(Boolean)); }

/**
 * A class list with no period column (PowerSchool's Student Roster Report is one "Last, First" column for all classes):
 * place each student in the period whose saved roster has their first name and a last initial from any word of their
 * last name ("Bailey J." for "Beaulieu Johnson, Bailey"). Only a single clear match places a student.
 * Returns { byPeriod: { per: [{first,last,site}] }, unplaced: [people], how: "roster" }.
 */
export function placeByRoster(people, rosters) {
    const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
    const site = []; Object.entries(rosters || {}).forEach(([per, l]) => (l || []).filter(Boolean).forEach((nm) => {
        const m = /^(\S+)\s+(\S+?)\.?$/.exec(String(nm).trim()); site.push({ per, nm: String(nm), first: norm(m ? m[1] : nm), ini: norm(m ? m[2] : "") });
    }));
    // Most specific saved names first ("Ava Ro." before "Ava R."), each taken only by the one student it can be;
    // repeated until nothing more is placed, so "Ava R." goes to the one Ava R. still left.
    const left = people.map((p) => ({ p, words: initialsOf(p.last) })), byPeriod = {};
    const fits = (s, x) => s.first === norm(x.p.first) && (s.ini ? x.words.some((w) => w.startsWith(s.ini)) : !x.p.last);
    let todo = site.slice().sort((a, b) => b.ini.length - a.ini.length), moved = true;
    while (moved) {
        moved = false;
        todo = todo.filter((s) => {
            const c = left.filter((x) => fits(s, x)); if (c.length !== 1) return true;
            left.splice(left.indexOf(c[0]), 1); moved = true;
            (byPeriod[s.per] = byPeriod[s.per] || []).push(Object.assign({}, c[0].p, { site: s.nm }));
            return false;
        });
    }
    const unplaced = left.map((x) => x.p);
    Object.keys(byPeriod).forEach((k) => byPeriod[k].sort(byName));
    return { byPeriod, unplaced, how: "roster" };
}

export const label = (x) => (x.last ? x.last + ", " + x.first : x.first);
export const PER_ORDER = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
export const sortPeriods = (ps) => ps.slice().sort((a, b) => (PER_ORDER.indexOf(a) + 1 || 99) - (PER_ORDER.indexOf(b) + 1 || 99) || String(a).localeCompare(String(b)));
