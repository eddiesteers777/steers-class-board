/* ==========================================
   Anchor Board — bellringer scores from Live notes (pure: no page, no database; tools/notes/bell-scores.test.mjs).
   Dec 22, 2026. Ending Live notes deletes the room, so bellringers never reached Student Progress or readiness.
   Eddie said yes to keeping the scores now, so My Path has some history to show.

   One Class Data set per period and day (teacher/{uid}/data/i_bell<yyyymmdd>_<period>), one column per bellringer
   problem, each with its own standard (istd): 1 right, 0 not yet, null anything else (no answer, not marked, not
   finished, still stuck). First marked answer only: a second try the teacher sent never replaces it.
   A problem with no standard is left out: it could not count toward any standard, and the set has no score of its own.
   kind "bell" is what tells the others how to read it: js/progress.js counts a column as one question on its standard
   and nothing else, and js/gradeCore.js never offers the set to the Gradebook.
   Kept about a student: the roster line and 1 or 0 per problem. No answers, no work, no "I'm stuck".
========================================== */

/** A problem's words without pictures or spacing, to tell whether two problems are the same one. */
const plain = (q) => String(q || "").replace(/\[\[[\s\S]*?\]\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);
/** The one standard a plan problem carries ("8.5", "AL 8.5b", "Alg I.11"), or the one in its bank id ("8.5-12"), or "". */
export function stdOf(p) {
    const s = String((p && p.std) || "").trim() || (/^(.+)-\d+$/.exec(String((p && p.bankId) || "")) || [])[1] || "";
    const m = /^(?:AL\s+)?(Alg\s*I+|Geo|Precalc|MM|AFM|\d{1,2})\.(\d{1,2})[a-z]?(?=$|[\s,;])/i.exec(s);
    return m ? m[1].replace(/^alg\s*(i+)$/i, (x, i) => "Alg " + i.toUpperCase()) + "." + m[2] : "";
}
/** Is this check-in one of the day's bellringer problems? d: the day's plan, q and id: the check-in's words and bank id.
    Matched by the problem, not by the button used: Next, Today's problems, a slide and "Use the board's problem" all count. */
export function bellOf(d, q, id) {
    const t = plain(q), ps = (d && d.problems) || []; if (!t) return null;
    const i = ps.findIndex((p) => p && ((id && p.bankId === id) || plain(p.q) === t)); if (i < 0) return null;
    return { k: String(ps[i].bankId || t), n: i + 1, std: stdOf(ps[i]) };
}

const norm = (s) => String(s || "").toLowerCase().replace(/\./g, "").replace(/\s+/g, " ").trim();
/** The roster line for a name in the room, or "". short: the same list as students saw it (vaultCore shortNames).
    A typed name counts only when one line fits: the first name, and the last initial when both have one. */
export function lineFor(nm, roster, short) {
    const n = norm(nm), i = n ? short.findIndex((x) => norm(x) === n) : -1; if (i >= 0) return String(roster[i]);
    const [f, l = ""] = n.split(" "), fit = f ? short.map((x, j) => [norm(x).split(" "), j]).filter(([w]) => w[0] === f && (!w[1] || !l || w[1][0] === l[0])) : [];
    return fit.length === 1 ? String(roster[fit[0][1]]) : "";
}

/** One student's result on one check-in: 1, 0 or null. What the teacher marked wins. f is the first result, kept when
    students see right or wrong at once and change their answer (js/liveNotes.js handle). */
export function valueOf(r) {
    if (!r || r.none || r.uf || r.ok == null) return null;
    if (r.set) return r.ok ? 1 : 0;
    if (r.help) return null;
    return (r.f != null ? r.f : r.ok) ? 1 : 0;
}

const isoOf = (ms) => { const d = new Date(+ms); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
/** The same id for the same period and day, so a second session that day joins the first. */
export const setId = (day, per) => "bell" + day.replace(/-/g, "") + "_" + String(per).replace(/[^A-Za-z0-9]/g, "");

/**
 * A Live notes session (H in js/liveNotes.js) as Class Data sets, one per day (nearly always one: a session left open
 * overnight holds two days). roster: the period's class list; short: the same list as students saw it.
 * Returns { sets, lost }: lost is how many students who joined could not be matched to one roster line.
 */
export function bellSets(H, roster, short, now = Date.now()) {
    const past = (H && H.past) || [], open = H && H.ci && !past.some((x) => x.n === H.ci.n) ? [H.ci] : [];
    const cis = past.concat(open).filter((c) => c && c.bl && c.bl.std).sort((a, b) => a.n - b.n);
    if (!cis.length) return { sets: [], lost: 0 };
    // Names: a tapped name came from the class list, so it stands even if that list has changed since.
    const line = new Map(), held = new Map(), P = H.players || {};
    Object.keys(P).forEach((id) => { const s = lineFor(P[id].nm, roster, short) || (P[id].ni >= 0 ? P[id].nm : ""); line.set(id, s); if (s) held.set(s, (held.get(s) || 0) + 1); });
    const lineOf = (id) => { const s = line.get(id); return s && held.get(s) === 1 ? s : ""; };   // two typed names on one line: don't guess whose
    const lost = new Set(), days = new Map();
    cis.forEach((c) => {
        const day = isoOf(c.t0 || H.at || now); if (!days.has(day)) days.set(day, { cols: new Map(), rows: new Map() });
        const D = days.get(day);
        Object.keys(c.res || {}).forEach((id) => {
            const v = valueOf(c.res[id]); if (v == null || !P[id]) return;   // a name the teacher freed: nobody to give it to
            const s = lineOf(id); if (!s) { lost.add(id); return; }
            if (!D.cols.has(c.bl.k)) D.cols.set(c.bl.k, c.bl);
            if (!D.rows.has(s)) D.rows.set(s, {});
            const row = D.rows.get(s); if (row[c.bl.k] == null) row[c.bl.k] = v;
        });
    });
    const sets = [...days].filter(([, D]) => D.cols.size).map(([day, D]) => {
        const cols = [...D.cols.values()].sort((a, b) => a.n - b.n);
        return { id: setId(day, H.per), title: "Bellringer, " + new Date(day + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }), std: "", skill: "", date: day,
            source: "Bellringer", kind: "bell", period: H.per, items: cols.map((c) => "Problem " + c.n + " (" + c.std + ")"), istd: cols.map((c) => c.std), pk: cols.map((c) => c.k),
            rows: [...D.rows].sort((a, b) => a[0].localeCompare(b[0])).map(([s, row]) => ({ s, v: cols.map((c) => (row[c.k] == null ? null : row[c.k])) })), at: now };
    });
    return { sets, lost: lost.size };
}

/** Two sets for the same period and day as one: every student and problem from both, and where both have a mark, a's
    (the earlier one). a may be missing or removed on the Class Data page: then it is just b. */
export function mergeBell(a, b) {
    if (!a || a.removed || !Array.isArray(a.rows) || !Array.isArray(a.pk)) return b;
    const pk = a.pk.slice(), items = a.items.slice(), istd = a.istd.slice(), rows = new Map();
    b.pk.forEach((k, i) => { if (!pk.includes(k)) { pk.push(k); items.push(b.items[i]); istd.push(b.istd[i]); } });
    [a, b].forEach((x) => x.rows.forEach((r) => {
        if (!rows.has(r.s)) rows.set(r.s, pk.map(() => null));
        const v = rows.get(r.s); x.pk.forEach((k, i) => { const j = pk.indexOf(k); if (v[j] == null && r.v[i] != null) v[j] = r.v[i]; });
    }));
    return Object.assign({}, b, a, { items, istd, pk, rows: [...rows].sort((x, y) => x[0].localeCompare(y[0])).map(([s, v]) => ({ s, v })), at: b.at });
}
/** Sets waiting on this device plus new ones, one per id. */
export function addKept(kept, sets) {
    const out = (kept || []).slice();
    sets.forEach((s) => { const i = out.findIndex((x) => x.id === s.id); if (i >= 0) out[i] = mergeBell(out[i], s); else out.push(s); });
    return out;
}
/** The set's line in the Class Data list (data/index). */
export const indexLine = (s) => ({ id: s.id, title: s.title, std: s.std || "", skill: "", date: s.date, source: s.source, kind: "bell", period: s.period, n: s.rows.length, items: s.items.length });

/** Save sets: each joins what that day already has, then one write to the list for all of them.
    tx(path, fn): read a document, write what fn returns, in one go (boardStore rooms.tx), so a list another page
    changed a moment ago is never written over. Throws when a save fails; saving the same sets again is safe. */
export async function putSets(tx, sets) {
    if (!sets.length) return;
    const lines = [];
    for (const s of sets) lines.push(indexLine(await tx("data/i_" + s.id, (old) => mergeBell(old, s))));
    await tx("data/index", (ix) => Object.assign({}, ix, { imports: ((ix && ix.imports) || []).filter((m) => m && !lines.some((x) => x.id === m.id)).concat(lines), at: Date.now() }));
}
