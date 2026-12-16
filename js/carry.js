/* Dec 11 (Eddie: a student opens her test corrections on a second Chromebook, picks her name, and finds a fresh start).
   Each Chromebook signs in on its own, so each keeps its own entry (asg/{code}/p/{guest}) and its own saved board work
   (asg/{code}/w/{guest}). The teacher's results already add the two up. A student's page can only read its own entry, so
   the teacher's Assignments page (which can read them all) copies what her OTHER Chromebooks have done into each one's
   notes doc (asg/{code}/f/{guest}, field cy). Her page adds it to what it shows: the tries and problems done, her saved
   "What went wrong?" answers, and her board work that has not been checked yet.
   Her page never saves the copied tries into its own entry, so the teacher's results don't count anything twice.
   Dec 16 (Eddie: on day 2 of the nine weeks exam, students on a different Chromebook saw a blank test while his screen
   showed their answers): quizzes and tests carry too. Her saved answers and board work from her other Chromebooks fill
   in on this one, and done says she turned it in on another one (the time). */

export const CARRY_W = 600000;   // board work carried to one Chromebook (Firestore allows 1 MB a document; notes share it)
export const CARRY_LOG = 600;    // tries carried (the same cap as one entry's own log)

const atOf = (x) => +(x && x.at) || 0;

/** What a student's other Chromebooks have done, for one of them.
    entries: [{ id, data }] of ONE student (every Chromebook she picked her name on). id: the Chromebook it is for.
    wOf(id): that Chromebook's saved work doc (or null).
    Returns { lg, ans, w } with lg sorted by time, ans the newest of each answer, and w a list of { k, o (the saved work's strokes, as js/padWork.js writes them), at, cut }
    (newest first, the newest copy of each problem's work, kept under CARRY_W). */
export function carryFor(entries, id, wOf) {
    const lg = [], ans = {}, w = {};
    (entries || []).forEach((e) => {
        if (!e || e.id === id || !e.data) return; const d = e.data;
        (Array.isArray(d.lg) ? d.lg : []).forEach((x) => { if (x && typeof x === "object") lg.push(plain(x)); });
        Object.entries(d.ans || {}).forEach(([q, a]) => { if (a && typeof a === "object" && (!ans[q] || atOf(a) > atOf(ans[q]))) ans[q] = plain(a); });
        const wd = typeof wOf === "function" ? wOf(e.id) : null;
        Object.entries((wd && wd.w) || {}).forEach(([k, v]) => { if (v && Array.isArray(v.o) && v.o.length && (!w[k] || atOf(v) > atOf(w[k]))) w[k] = v; });
    });
    lg.sort((a, b) => atOf(a) - atOf(b));
    const out = { lg: lg.slice(-CARRY_LOG), ans, w: [] };
    // Dec 16 (Eddie, exam day 2): a test turned in on another Chromebook shows as turned in on this one too
    (entries || []).forEach((e) => { if (e && e.id !== id && e.data && e.data.done === true && +e.data.sub > 0) out.done = Math.max(out.done || 0, +e.data.sub); });
    let size = 0;
    Object.entries(w).sort((a, b) => atOf(b[1]) - atOf(a[1])).forEach(([k, v]) => {
        const n = v.o.reduce((t, x) => t + String(x).length + 4, 0) + k.length + 40; if (size + n > CARRY_W) return; size += n;
        out.w.push(Object.assign({ k, o: v.o.map(String), at: atOf(v) }, v.cut ? { cut: v.cut } : {}));
    });
    return out;
}
/** A copy with only plain values (a server time stamp on an answer is dropped: it is only for the teacher's late check). */
function plain(x) {
    const o = {}; Object.entries(x).forEach(([k, v]) => { if (v == null || ["string", "number", "boolean"].includes(typeof v)) o[k] = v; });
    return o;
}

/** Her tries on this Chromebook plus the ones carried from her others, in time order (what the teacher's results see). */
export function withCarry(lg, cy) {
    const more = cy && Array.isArray(cy.lg) ? cy.lg : [];
    if (!more.length) return lg || [];
    return (lg || []).concat(more).sort((a, b) => atOf(a) - atOf(b));
}
/** Her answers here, with any newer one from her other Chromebooks. */
export function ansCarry(ans, cy) {
    const more = cy && cy.ans && typeof cy.ans === "object" ? cy.ans : null;
    if (!more) return ans || {};
    const out = Object.assign({}, ans || {});
    Object.entries(more).forEach(([q, a]) => { if (a && (!out[q] || atOf(a) > atOf(out[q]))) out[q] = a; });
    return out;
}
/** Should carried board work replace what this Chromebook has for a problem? Only when it is longer and starts with
    exactly what is here (so work drawn here is never thrown away). have, ops: decoded work (lists of strokes). */
export function takeWork(have, ops) {
    have = have || []; ops = ops || [];
    if (ops.length <= have.length) return false;
    if (!have.length) return true;
    return JSON.stringify(ops.slice(0, have.length)) === JSON.stringify(have);
}
