/* ==========================================
   Anchor Board — assignment results to Student Progress, from any teacher page.
   The Assignments page (js/assignPage.js) used to be the only place that copied students' attempts into Class Data and
   the effort records, so a check or a Work on next practice reached Readiness only while that page was open.
   Now Student Progress runs the same copy when it opens (catchUp), for open assignments whose attempts changed.

   io = { save(path, data) -> Promise, get(path) -> Promise<data | null> } (paths under teacher/{uid}).
========================================== */
import * as C from "./assignCore.js?v=41";
import { namesOnly } from "./acapAssign.js?v=20";
import { shortNames } from "./vaultCore.js?v=79";
import * as E from "./extTest.js?v=3";
import * as SC from "./stuCodes.js?v=1";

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
    const pk = E.paperKeys(d), dev = (list || []).filter((e) => !(pk.size && e.data && pk.has(e.data.per + "|" + e.data.ni)));
    return C.scoreRows(d, C.joinEntries(dev.concat(E.extEntries(d)), namesFor(rosters, d), { test: C.isTest(d.type) }));
}
/** Student codes (Dec 11): on a quiz, test or corrections with codes on, only Chromebooks whose code matched (or that the
 *  teacher said are that student) count, as on the Assignments page. null when that can't be told yet (left for later). */
async function codesOk(io, d, list, rosters) {
    if (!SC.gated(d)) return list || [];
    const codes = await io.get(SC.PATH); if (codes === undefined) return null;   // no answer from the server: try again next time
    if (!SC.isOn(codes || {}, d)) return list || [];
    const dec = await io.get(SC.decPath(d.id)); if (dec === undefined) return null;
    return SC.split(d, list || [], namesFor(rosters, d), codes, dec || {}).ok;
}
/** What changed in the attempts (the copy is skipped when this matches the last one sent). */
export const sigOf = (rows) => JSON.stringify(rows.map((r) => [r.key, r.grade, r.complete, (r.lg || []).length, Object.keys(r.ans || {}).length, r.withFix]));

/** Copy one assignment's scored rows to Class Data + effort records, and its summary onto the assignment. Returns d. */
export async function sendToProgress(io, d, rows, rosters) {
    const pers = (d.periods || []).filter((p) => rows.some((r) => r.per === p && r.started));
    const ixD = await io.get("data/index"), ixP = await io.get("progress/index");
    let imports = ((ixD && ixD.imports) || []), games = ((ixP && ixP.games) || []);
    for (const p of pers) {
        const { imp, det } = C.toProgress(d, p, rows, ((rosters || {})[p] || []).filter(Boolean));
        if (imp && imp.rows.length) { await io.save("data/i_" + imp.id, imp); imports = imports.filter((x) => x && x.id !== imp.id).concat([{ id: imp.id, title: imp.title, std: "", skill: "", date: imp.date, source: "Assignment", period: p, n: imp.rows.length, items: imp.items.length }]); }
        if (det.st.length) { await io.save("progress/g_" + det.id, det); games = games.filter((x) => x && x.id !== det.id).concat([{ id: det.id, date: det.date, period: p, title: det.title, n: det.st.length }]).slice(-2000); }
    }
    await io.save("data/index", { imports, at: Date.now() });
    await io.save("progress/index", { games, at: Date.now() });
    // A small summary on the assignment itself, for the list and the grade table.
    const started = rows.filter((r) => r.started);
    d.res = { n: rows.length, started: started.length, done: C.isTest(d.type) ? rows.filter((r) => r.done).length : started.filter((r) => r.grade >= 1).length,
        avg: started.length ? started.reduce((s, r) => s + r.grade, 0) / started.length : null, at: Date.now(), sig: sigOf(rows),
        rows: rows.map((r) => ({ key: r.key, per: r.per, ni: r.ni, nm: r.nm, g: Math.round(r.grade * 1e4) / 1e4, c: Math.round(r.complete * 1e4) / 1e4, s: r.started ? 1 : 0, after: r.after != null ? Math.round(r.after * 1e4) / 1e4 : null, b: r.before != null ? Math.round(r.before * 1e4) / 1e4 : null, fx: r.withFix != null ? Math.round(r.withFix * 1e4) / 1e4 : null })) };
    // Onto the newest copy (Dec 10 audit: a tap during the reads above, like Pause or a hand-set score, was saved over).
    // io.latest(d) gives the page's live copy; without it, read the assignment again.
    const cur = (io.latest ? io.latest(d) : await io.get("asg/a_" + d.id)) || d; if (cur !== d) cur.res = d.res;
    if (cur.removed) return d;
    await io.save("asg/a_" + d.id, JSON.parse(JSON.stringify(cur)));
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
