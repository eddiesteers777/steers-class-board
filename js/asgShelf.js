/* ==========================================
   Anchor Board — the Assignments list by nine weeks, Archive and Assign again (Dec 6, Schoology audit item 3).
   Pure helpers, so Node can test them (tools/board/asgshelf.test.mjs).
   - An assignment's nine weeks is the day it opened (else the day it was made), the same rule the Gradebook uses
     (js/gradeCore.js candidates + termOf), so the list and the gradebook agree.
   - Archived (arch: time) is a flag only. Nothing is deleted, the Gradebook and Class Data still see it, and one tap
     restores it. Only closed work can be archived.
   - Assign again copies the questions and settings into a new draft with no code, no dates and no results.
     The original never changes.
========================================== */
const day = (ms) => { const d = new Date(ms); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };

/** Which nine weeks (1-4) an index entry belongs to; 0 when there are no terms. */
export function termOfAsg(m, terms) {
    if (!terms || !terms.length) return 0;
    const t = m && (m.opened || m.at); if (!t) return 0;
    const d = day(t); let n = terms[0].n;
    for (const x of terms) if (d >= x.start) n = x.n;
    return n;
}

/** The nine weeks a date falls in (today by default). */
export const termNow = (terms, now = Date.now()) => termOfAsg({ at: now }, terms);

/** Words a search box matches: title, type, class, periods, standards. */
const hay = (m) => [m.title, m.type, m.cls, (m.periods || []).join(" "), (m.stds || []).join(" ")].join(" ").toLowerCase();

/**
 * The cards the list shows. view: a nine weeks number, "all" or "arch". q: search words (any view).
 * In the current nine weeks, open work and drafts from earlier nine weeks still show (marked old), so nothing open
 * hides. Archived work shows only in "arch".
 */
export function shelf(index, view, terms, q = "", now = Date.now()) {
    const cur = termNow(terms, now), words = String(q || "").toLowerCase().split(/\s+/).filter(Boolean);
    const out = [];
    (index || []).forEach((m) => {
        if (!m || !m.id) return;
        if (words.length && !words.every((w) => hay(m).includes(w))) return;
        const arch = !!m.arch;
        if (view === "arch") { if (arch) out.push({ m, old: false }); return; }
        if (arch) return;
        if (view === "all" || !terms || !terms.length) { out.push({ m, old: false }); return; }
        const n = termOfAsg(m, terms);
        if (n === +view) out.push({ m, old: false });
        else if (+view === cur && n < cur && m.status !== "closed") out.push({ m, old: true });
    });
    return out.sort((a, b) => (b.m.at || 0) - (a.m.at || 0));
}

/** How many archived. */
export const archCount = (index) => (index || []).filter((m) => m && m.arch).length;

/** Work for chosen students (follow-ups, one student, corrections, building blocks) can't be assigned again as is. */
export const canAgain = (d) => !!d && d.status !== "draft" && !d.grp && !d.only && !d.fix && !d.fixOf && !d.fnd && d.type !== "fix";

/** A new draft from an old assignment: questions and settings only. Dates, code, results and student data stay behind. */
export function againCopy(d) {
    const c = JSON.parse(JSON.stringify({ type: d.type, title: d.title, cls: d.cls, periods: d.periods || [], skills: d.skills || [], opts: d.opts || {} }));
    if (d.paper) c.paper = JSON.parse(JSON.stringify(d.paper));
    if (d.xc) c.xc = true;
    if (d.cat) c.cat = d.cat;
    c.opts.lock = false;
    return Object.assign(c, { id: "", due: 0, late: [], status: "draft", again: d.id });
}
