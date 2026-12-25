/* ==========================================
   Anchor Board — Game work, the server's part (Dec 25 2026, QUEUE 391): the standard a teacher gives a class and the games that count for it.
   The rules and the list of games are the site's own (js/gameWork.js, copied to ./shared by tools/hub/share-scoring.mjs).

   Kept: hubTeach/{uid}.gw { <period>: work } (what is given now, one a period), and each student's count with the rest of their game record
   (teacher/{uid}/profiles/{period} kids[key].gw { id, r, n, g, at }), added to in the Arcade's own save (hub.js op arcade), so there is no extra write.
   Step 3, the same day: a few students can have work of their own instead of the class's. hubTeach/{uid}.gwx { <period>: [work + who: [their names]] }, at most
   FEW a period, a student in one of them at most; .gws { <period>: a random word } changes with every change. No name and no other student's work is ever sent to a
   student: the lobby's check (one answer for the whole class, no student known) sends only that word for a class that has some, and each page then asks for its own (op myGw).
   workOf(teach, per)          what a period has, or null.        shown(work)   the same for a student's page: no more than it needs.
   groupsOf(teach, per)        the few with their own.            workFor(teach, per, nm)   what this student has: their own, or the class's.
   lobbyPart(teach, per)       for the lobby's check: { gw }, or { gv: the word } when some have their own.    stamp(teach, per)   the word, "" when nobody has.
   given(teach, d, id, t, word) a teacher's change made safe: { data } the new hubTeach document, or { bad: why }.
   regroup(teach, d, on, word) the class list changed: { moves, fresh } as in rosterMove.js, on(per, nm) is that name on the list now -> the new document, or null when nothing changes.
   classOf(teach, per, names, doc, K) the teacher's page: { w, nms: the class list, kids, xs: [{ w (with who), kids }] }. kids leaves out the ones who have their own.
   classList(work, names, doc, K) one line for each student on the list.
   brief(work, kids)           the same class in a few numbers, for the Remote (hub.js op tHub): { s, n, lk, g (how many games), of, done, not: [no try yet], help: [names to check on] }.
========================================== */
import * as G from "./shared/gameWork.js";
export { counts, addDone, okId } from "./shared/gameWork.js";

const mapOf = (teach, k = "gw") => { const m = teach && teach[k]; return m && typeof m === "object" && !Array.isArray(m) ? m : {}; }, own = (o, k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null);
export const workOf = (teach, per) => G.cleanWork(own(mapOf(teach), per));
export const groupsOf = (teach, per) => G.cleanGroups(own(mapOf(teach, "gwx"), per));
export const workFor = (teach, per, nm) => G.workFor(workOf(teach, per), groupsOf(teach, per), nm);
export const stamp = (teach, per) => (groupsOf(teach, per).length ? String(own(mapOf(teach, "gws"), per) || "x").slice(0, 16) : "");
export const lobbyPart = (teach, per) => { const gv = stamp(teach, per); return gv ? { gv } : { gw: shown(workOf(teach, per)) }; };
export const shown = (w) => (w ? { id: w.id, s: w.s, gs: w.gs, n: w.n, lk: w.lk } : null);
const BAD = "Pick a standard and at least one game that works with it.", LOOK = "That was changed on another screen. Look again.";
/** The id a count is kept under: the one this class already has for that standard, on the class's work or a group's, or a new one. */
const idFor = (teach, per, std, id) => { const x = [workOf(teach, per)].concat(groupsOf(teach, per)).find((w) => w && w.s === std); return x ? x.id : id; };
/** A few students of one class: d.who: their names (hub.js has checked they are on the list), d.x: the group this changes (its k), d.sig: how the page last saw it (G.mark). std null: take that group's back. Everyone else keeps what they have. */
function few(teach, d, id, t, word) {
    const per = d.pers[0], all = Object.assign({}, mapOf(teach, "gwx")), had = groupsOf(teach, per), at = had.findIndex((g) => g.k === d.x), old = at < 0 ? null : had[at];
    if (d.x && (!old || (d.sig && d.sig !== G.mark(old)))) return { bad: LOOK };
    let next = had.filter((g) => g !== old);
    if (d.std !== null) {
        const same = !!old && old.s === d.std && d.again !== true, w = G.cleanWork({ id: same ? old.id : d.again === true ? id : idFor(teach, per, d.std, id), s: d.std, gs: d.gs, n: d.n, lk: d.lk, at: same ? old.at : t });
        if (!w || !G.GOALS.includes(d.n) || typeof d.lk !== "boolean") return { bad: BAD }; if (!d.who.length) return { bad: "Pick at least one student." };
        next = next.map((g) => ({ ...g, who: g.who.filter((nm) => !d.who.includes(nm)) })).filter((g) => g.who.length); if (next.length >= G.FEW) return { bad: "A class can have " + G.FEW + " groups with their own work. Take one back first." };
        next.splice(at < 0 ? next.length : Math.min(at, next.length), 0, { ...w, k: old ? old.k : id, who: d.who });
    }
    if (next.length) all[per] = next; else delete all[per];
    return { data: Object.assign({}, teach || {}, { gwx: all, gws: Object.assign({}, mapOf(teach, "gws"), { [per]: word }) }) };
}
/** d: { pers, std (null: take it back), gs, n, lk, again }. The same standard keeps its id, so changing the games, the number or the switch never sets anyone back. again: the periods that finished it and get it once more, from 0. */
export function given(teach, d, id, t, word) {
    if (d.who || d.x) return few(teach, d, id, t, word);
    const all = Object.assign({}, mapOf(teach));
    if (d.std === null) d.pers.forEach((p) => { delete all[p]; });
    else {
        for (const p of d.pers) {
            const had = workOf(teach, p), same = !!had && had.s === d.std && !(d.again || []).includes(p), w = G.cleanWork({ id: same ? had.id : (d.again || []).includes(p) ? id : idFor(teach, p, d.std, id), s: d.std, gs: d.gs, n: d.n, lk: d.lk, at: same ? had.at : t });
            if (!w || !G.GOALS.includes(d.n) || typeof d.lk !== "boolean") return { bad: BAD };
            all[p] = w;
        }
    }
    return { data: Object.assign({}, teach || {}, { gw: all, gws: Object.assign({}, mapOf(teach, "gws"), Object.fromEntries(d.pers.map((p) => [p, word]))) }) };
}
export function regroup(teach, d, on, word) {
    const all = {}, gws = Object.assign({}, mapOf(teach, "gws")); let ch = false;
    Object.keys(mapOf(teach, "gwx")).forEach((per) => {
        const had = groupsOf(teach, per), came = new Set((d.moves || []).concat((d.fresh || []).map((x) => ({ f: {}, t: x }))).filter((m) => m.t.per === per).map((m) => m.t.nm));
        const now = had.map((g) => ({ ...g, who: g.who.flatMap((nm) => { const m = (d.moves || []).find((x) => x.f.per === per && x.f.nm === nm); return m ? (m.t.per === per && on(per, m.t.nm) ? [m.t.nm] : []) : came.has(nm) || !on(per, nm) ? [] : [nm]; }) })).filter((g) => g.who.length);
        if (now.length) all[per] = now; if (JSON.stringify(now) !== JSON.stringify(had)) { ch = true; gws[per] = word; }
    });
    return ch ? Object.assign({}, teach, { gwx: all, gws }) : null;
}
export const classList = (w, names, doc, K) => names.map((nm) => { const x = G.cleanDone((K.kidIn(doc && doc.kids, nm) || {}).gw, w); return { nm, r: x.r, n: x.n, g: x.g, at: x.at }; });
export function classOf(teach, per, names, doc, K) {
    const w = workOf(teach, per), gr = groupsOf(teach, per), mine = (nm) => gr.some((g) => g.who.includes(nm));
    return { w, nms: names, kids: classList(w, names.filter((nm) => !mine(nm)), doc, K), xs: gr.map((g) => ({ w: g, kids: classList(g, names.filter((nm) => g.who.includes(nm)), doc, K) })).filter((x) => x.kids.length) };
}
export const brief = (w, kids) => (w ? { s: w.s, n: w.n, lk: w.lk, g: w.gs.length, of: kids.length, done: kids.filter((k) => G.isDone(w, k.r)).length, not: kids.filter((k) => !k.n).map((k) => k.nm), help: kids.filter((k) => G.needsHelp(w, k)).map((k) => k.nm) } : null);
