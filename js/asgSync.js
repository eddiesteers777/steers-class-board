/* ==========================================
   Anchor Board — assignment results to Student Progress, from any teacher page.
   The Assignments page (js/assignPage.js) used to be the only place that copied students' attempts into Class Data and
   the effort records, so a check or a Work on next practice reached Readiness only while that page was open.
   Now Student Progress runs the same copy when it opens (catchUp), for open assignments whose attempts changed.

   io = { save(path, data) -> Promise, get(path) -> Promise<data | null> } (paths under teacher/{uid}).
========================================== */
import * as C from "./assignCore.js?v=51";
import { namesOnly } from "./acapAssign.js?v=28";
import { shortNames } from "./vaultCore.js?v=79";
import * as E from "./extTest.js?v=5";
import * as SN from "./sameName.js?v=2";
import * as SK from "./sentKeep.js?v=1";

const shortOf = (rosters, p) => shortNames(((rosters || {})[p] || []).filter(Boolean));
/** The names an assignment is for: the same rules as the Assignments page (picked students, one "Work on next" student,
 *  a follow-up group, else the whole class list of each period). */
export const namesFor = (rosters, d) => (d && C.isPick(d) ? C.pickNames(d, Object.fromEntries((d.periods || []).map((p) => [p, shortOf(rosters, p)])))
    : d && d.only ? namesOnly((rosters || {})[d.only.per] || [], d.only)
    : d && d.grp ? C.followNames(d, Object.fromEntries(Object.keys(d.grp.who || {}).map((p) => [p, shortOf(rosters, p)])))
    : Object.fromEntries((d.periods || []).map((p) => [p, shortOf(rosters, p)])));
/** Score the attempts as the Assignments page does: results brought in from another app or scanned from paper count,
 *  and a student's saved paper copy stands in for anything they answered on a device. */
export function scoreDef(d, list, rosters) {
    // Dec 17 (as the Assignments page): paper and imported results follow the student's name after a roster move (renumber)
    const nmz = namesFor(rosters, d), ext = C.renumber(E.extEntries(d), nmz), pk = E.paperKeysAt(d, ext);
    const dev = (list || []).filter((e) => !(pk.size && e.data && pk.has(e.data.per + "|" + e.data.ni)));
    return C.scoreRows(d, C.joinEntries(dev.concat(ext), nmz, { test: C.isTest(d.type) }));
}
/** Same name, two Chromebooks (Dec 11): on a quiz, test or corrections, a name picked on two Chromebooks counts only
 *  the one the teacher tapped, as on the Assignments page. null when the teacher's decisions can't be read yet. */
async function codesOk(io, d, list, rosters) {
    // Dec 16 (as the Assignments page): an entry follows the name the student picked when a name above it came off the roster
    const names = namesFor(rosters, d), raw = C.renumber(list || [], names);
    if (!SN.gated(d)) return raw;
    const dec = await io.get(SN.decPath(d.id)); if (dec === undefined) return null;   // no answer from the server: try again next time
    return SN.split(d, raw, names, dec || {}).ok;
}
/** What changed in the attempts (the copy is skipped when this matches the last one sent). */
export const sigOf = (rows) => JSON.stringify(rows.map((r) => [r.key, r.grade, r.complete, (r.lg || []).length, Object.keys(r.ans || {}).length, r.withFix]));

/** Copy one assignment's scored rows to Class Data + effort records, and its summary onto the assignment. Returns d.
 *  Dec 14 (the free database's daily save limit): each copy is saved only when it changed. io.sent (a Map) holds what
 *  was already saved, as the Assignments page keeps it between visits; without it, each copy is saved once. */
export async function sendToProgress(io, d, rows, rosters) {
    const dsent = io.sent instanceof Map ? io.sent : new Map();
    const resWas = d.res ? SK.docHash(d.res) : "";
    const pers = (d.periods || []).filter((p) => rows.some((r) => r.per === p && r.started));
    const ixD = await io.get("data/index"), ixP = await io.get("progress/index");
    let imports = ((ixD && ixD.imports) || []), games = ((ixP && ixP.games) || []);
    const ix0 = imports, gx0 = games;
    // each period's copy is saved only when it changed (or its line is missing from the list)
    const keep = async (k, doc, list, id2) => { const h = SK.docHash(doc); if (dsent.get(k) === h && list.some((x) => x && x.id === id2)) return; await io.save(k, doc); dsent.set(k, h); };
    for (const p of pers) {
        const { imp, det } = C.toProgress(d, p, rows, ((rosters || {})[p] || []).filter(Boolean));
        if (imp && imp.rows.length) { await keep("data/i_" + imp.id, imp, imports, imp.id); imports = imports.filter((x) => x && x.id !== imp.id).concat([{ id: imp.id, title: imp.title, std: "", skill: "", date: imp.date, source: "Assignment", period: p, n: imp.rows.length, items: imp.items.length }]); }
        if (det.st.length) { await keep("progress/g_" + det.id, det, games, det.id); games = games.filter((x) => x && x.id !== det.id).concat([{ id: det.id, date: det.date, period: p, title: det.title, n: det.st.length }]).slice(-2000); }
    }
    if (!SK.sameList(imports, ix0)) await io.save("data/index", { imports, at: Date.now() });
    if (!SK.sameList(games, gx0)) await io.save("progress/index", { games, at: Date.now() });
    // A small summary on the assignment itself, for the list and the grade table.
    const started = rows.filter((r) => r.started);
    d.res = { n: rows.length, started: started.length, done: C.isTest(d.type) ? rows.filter((r) => r.done).length : started.filter((r) => r.grade >= 1).length,
        avg: started.length ? started.reduce((s, r) => s + r.grade, 0) / started.length : null, at: Date.now(), sig: sigOf(rows),
        rows: rows.map((r) => ({ key: r.key, per: r.per, ni: r.ni, nm: r.nm, g: Math.round(r.grade * 1e4) / 1e4, c: Math.round(r.complete * 1e4) / 1e4, s: r.started ? 1 : 0, after: r.after != null ? Math.round(r.after * 1e4) / 1e4 : null, b: r.before != null ? Math.round(r.before * 1e4) / 1e4 : null, fx: r.withFix != null ? Math.round(r.withFix * 1e4) / 1e4 : null, ...(C.isTest(d.type) && r.bonus ? { bx: Math.round(r.bonus * 100) / 100 } : {}) })) };   // Dec 11: bx = bonus points (the Gradebook shows them)
    // Onto the newest copy (Dec 10 audit: a tap during the reads above, like Pause or a hand-set score, was saved over).
    // io.latest(d) gives the page's live copy; without it, read the assignment again.
    const cur = (io.latest ? io.latest(d) : await io.get("asg/a_" + d.id)) || d, curWas = cur !== d ? (cur.res ? SK.docHash(cur.res) : "") : resWas;
    if (cur !== d) cur.res = d.res;
    if (cur.removed) return d;
    { const h = SK.docHash(d.res); if (h !== curWas || dsent.get("res") !== h) { await io.save("asg/a_" + d.id, JSON.parse(JSON.stringify(cur))); dsent.set("res", h); } }   // only when the summary changed
    return d;
}

/**
 * Student Progress opening: bring every open assignment (opened in the last `days` days, not corrections) up to date.
 * index: the asg/index list; entriesOf(code) -> Promise<[attempts]> (asg/{code}/p). Returns how many were copied.
 * A correction itself, or a test once anyone has started its corrections, is left to the Assignments page (it joins the two).
 */
export async function catchUp(io, index, rosters, entriesOf, { days = 21, now = Date.now() } = {}) {
    const open = (index || []).filter((m) => m && m.code && m.status === "open" && m.type !== "fix" && now - (m.opened || m.at || 0) < days * 864e5);
    let n = 0;
    for (const m of open) {
        try {
            const d = await io.get("asg/a_" + m.id); if (!d || d.removed || !d.skills) continue;
            // Corrections made ahead (Dec 9) give a test its fixId at assign time: copy it while nobody has started them.
            if (d.fixId) { if (!d.fixCode) continue; const fl = await entriesOf(d.fixCode); if (fl && fl.length) continue; }
            const list = await entriesOf(m.code); if ((!list || !list.length) && !E.extEntries(d).length) continue;
            const ok = await codesOk(io, d, list, rosters); if (!ok) continue;
            const rows = scoreDef(d, ok, rosters);
            if (d.res && d.res.sig === sigOf(rows)) continue;
            await sendToProgress(io, d, rows, rosters); n++;
        } catch (e) { /* tried again next time the page opens */ }
    }
    return n;
}
