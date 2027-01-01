/* ==========================================
   Anchor Board — full names left in older scores (pure; tools/classdata/name-check.test.mjs). The page part is js/nameCheckPage.js.

   Since Dec 31 a loaded file saves roster names only (js/fileNames.js). Scores saved before that can still hold
   "Ava Rivera". One finished game or loaded set can keep its names in up to three places, so they are checked and
   changed together as one record:
     "set"     data/i_<id>         a Class Data set: rows[].s
     "effort"  progress/g_<id>     the effort record on Progress: st[].s   (Vault Raid: the set is "vr" + this id)
     "game"    games/results       the game's line in Review games: teams[].m[], and teams[].n when a team is one student
   Only full names are looked for. "Ava", "Ava R." and "#3" are names the site itself writes and are left alone.
   Scores are never touched, and nothing here saves: the teacher approves each record on the page.
========================================== */
import { matchNames, findStudent } from "./fileNames.js?v=1";
import { shortNames, firstNames } from "./rosterImport.js?v=2";

const tidy = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim(), low = (s) => tidy(s).toLowerCase();
const SUFFIX = /^(jr|sr|ii|iii|iv)\.?$/i, WORD = /^[\p{L}\p{M}'’.-]+$/u;
export const keyOf = (per, name) => per + "|" + low(name);

/** Every roster name, in lower case: a first name of two words ("Mary Ann") is not a full name. */
export const knownNames = (rosters) => new Set(Object.values(rosters || {}).flat().map(low));

/** Does this saved name carry a last name? "Ava Rivera", "Rivera, Ava", "Ava Rivera Jr." yes; "Ava", "Ava R.", "Ava Ro.", "#3", "Team 1" no. */
export function isFullName(name, known) {
    const s = tidy(name); if (!s || (known && known.has(low(s)))) return false;
    const c = s.indexOf(","), side = (t) => t.split(/[ ,]+/).filter((x, i) => x && !(i > 0 && SUFFIX.test(x))), all = side(s);
    if (all.length < 2 || !all.every((x) => WORD.test(x))) return false;
    const before = c > 0 ? side(s.slice(0, c)) : [], after = c > 0 ? s.slice(c + 1).trim() : "", last = after && !SUFFIX.test(after) ? before[before.length - 1] : all[all.length - 1];
    return !!last && !last.endsWith(".") && last.replace(/[^\p{L}]/gu, "").length > 1;
}

/** Walk a document's names. fn(name, n) returns the name to keep there. Returns { doc, seen: [[old, new]] }; the document given is not changed. */
export function mapNames(kind, doc, id, fn) {
    const seen = [], f = (x) => { const to = fn(x, seen.length); seen.push([x, to]); return to; }, list = (a) => (Array.isArray(a) ? a : []);
    if (!doc || doc.removed) return { doc: null, seen };
    if (kind === "set") return { doc: Object.assign({}, doc, { rows: list(doc.rows).map((r) => Object.assign({}, r, { s: f(r.s) })) }), seen };
    if (kind === "effort") return { doc: Object.assign({}, doc, { st: list(doc.st).map((r) => Object.assign({}, r, { s: f(r.s) })) }), seen };
    const team = (t) => { const one = list(t.m).length === 1 && t.n === t.m[0], m = list(t.m).map(f); return Object.assign({}, t, Array.isArray(t.m) ? { m } : {}, one ? { n: m[0] } : {}); };
    return { doc: Object.assign({}, doc, { list: list(doc.list).map((r) => (r && r.id === id ? Object.assign({}, r, { teams: list(r.teams).map(team) }) : r)) }), seen };
}
const namesIn = (kind, doc, id) => mapNames(kind, doc, id, (x) => x).seen.map(([x]) => x).filter((x) => tidy(x));

/**
 * Every saved record as one line. sets: [[index line, document]], efforts: [[index line, document]], results: the games/results document.
 * Returns [{ id, title, date, per, parts: [{ kind, path, id, names }], full: [full names, once each] }], newest first, only those with a full name.
 */
export function findFull({ sets = [], efforts = [], results = null, rosters = {} }) {
    const by = new Map(), known = knownNames(rosters);
    const put = (rid, meta, part) => { if (!by.has(rid)) by.set(rid, { id: rid, title: "", date: "", per: "", parts: [] }); const g = by.get(rid); ["title", "date", "per"].forEach((k) => { if (!g[k] && meta[k]) g[k] = meta[k]; }); g.parts.push(part); };
    sets.forEach(([m, d]) => put(m.id.replace(/^vr/, ""), { title: m.title, date: m.date, per: m.period }, { kind: "set", path: "data/i_" + m.id, id: m.id, names: namesIn("set", d) }));
    efforts.forEach(([m, d]) => put(m.id, { title: m.title, date: m.date, per: m.period }, { kind: "effort", path: "progress/g_" + m.id, id: m.id, names: namesIn("effort", d) }));
    ((results && results.list) || []).forEach((r) => { if (r && r.id) put(r.id, { title: r.title, date: r.date, per: r.period }, { kind: "game", path: "games/results", id: r.id, names: namesIn("game", results, r.id) }); });
    return [...by.values()].map((g) => { const full = new Map(); g.parts.forEach((p) => p.names.forEach((n) => { if (isFullName(n, known) && !full.has(low(n))) full.set(low(n), tidy(n)); })); return Object.assign(g, { full: [...full.values()] }); })
        .filter((g) => g.full.length).sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(a.per).localeCompare(String(b.per)));
}

/** What a student who isn't in the class now is saved as: the first name, or "Ava O." when that first name is somebody else here. */
export function offNames(off, roster, others = []) {
    const u = [...new Set(off.map(tidy))], first = firstNames(u), short = shortNames(u), taken = new Set(others.map(low));
    return off.map((n) => { const i = u.indexOf(tidy(n)); return findStudent(n, roster).could.length || taken.has(low(first[i])) ? short[i] : first[i]; });
}

/**
 * What approving one record would do. picks: Map keyOf(period, name) -> { to: roster name } | { off: true } | { ask: true } (the teacher reopened it).
 * A pick holds for the same name in every record of that period. Returns { lines: [{ old, to, why }], wait }; to is "" while the teacher still has to choose.
 *   why: "" a match, "first" matched on the first name alone, "pick" the teacher chose, "off" not in this class, "many" / "two" / "none" / "ask" still to choose
 */
export function planFor(g, roster, picks = new Map()) {
    const list = (roster || []).map(String), chose = g.full.map((n) => picks.get(keyOf(g.per, n)) || null), idx = {};
    chose.forEach((c, k) => { if (c && c.off) idx[k] = -1; else if (c && c.to != null && list.includes(c.to)) idx[k] = list.indexOf(c.to); });
    const m = matchNames(g.full, list, idx), here = (n) => g.parts.filter((p) => p.names.some((x) => low(x) === low(n)));
    const lines = g.full.map((old, k) => {
        const c = chose[k]; if (c && c.ask) return { old, to: "", why: "ask" };
        if (idx[k] === -1) return { old, to: "", why: "off" };
        if (m.map[k] < 0) return { old, to: "", why: m.why[k] || "none" };
        const to = list[m.map[k]];
        // the same list already has a row for that student: "Ava" and "Ava Jones" side by side are most likely two students
        if (idx[k] == null && here(old).some((p) => p.names.some((x) => low(x) === low(to)))) return { old, to: "", why: "two" };
        return { old, to, why: idx[k] != null ? "pick" : m.why[k] };
    });
    const off = lines.filter((l) => l.why === "off"), names = offNames(off.map((l) => l.old), list, g.parts.flatMap((p) => p.names)); off.forEach((l, i) => { l.to = names[i]; });
    return { lines, wait: lines.filter((l) => !l.to).length };
}

/** The approved changes as a lookup for mapNames: a name not in the list stays as it is. */
export const changer = (lines) => { const to = new Map(lines.filter((l) => l.to).map((l) => [low(l.old), l.to])); return (x) => (to.has(low(x)) ? to.get(low(x)) : x); };
/** Put back what was there (seen: from mapNames), only where the name is still the one that was written. null when the record has changed since. */
export function putBack(kind, doc, id, seen) {
    const now = mapNames(kind, doc, id, (x) => x).seen; if (now.length !== seen.length || now.some(([x], i) => x !== seen[i][1])) return null;
    return mapNames(kind, doc, id, (x, n) => seen[n][0]).doc;
}
