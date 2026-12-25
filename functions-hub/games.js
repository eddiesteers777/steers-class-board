/* ==========================================
   Anchor Board — Game work, the server's part (Dec 25 2026, QUEUE 391): the standard a teacher gives a class and the games that count for it.
   The rules and the list of games are the site's own (js/gameWork.js, copied to ./shared by tools/hub/share-scoring.mjs).

   Kept: hubTeach/{uid}.gw { <period>: work } (what is given now, one a period), and each student's count with the rest of their game record
   (teacher/{uid}/profiles/{period} kids[key].gw { id, r, n, g, at }), added to in the Arcade's own save (hub.js op arcade), so there is no extra write.
   workOf(teach, per)          what a period has, or null.        shown(work)   the same for a student's page: no more than it needs.
   given(teach, d, id, t)      a teacher's change made safe: { data } the new hubTeach document, or { bad: why }.
   classList(work, names, doc, K) one line for each student on the list.
   brief(work, kids)           the same class in a few numbers, for the Remote (hub.js op tHub): { s, n, lk, g (how many games), of, done, not: [no try yet], help: [names to check on] }.
========================================== */
import * as G from "./shared/gameWork.js";
export { counts, addDone, okId } from "./shared/gameWork.js";

const mapOf = (teach) => { const m = teach && teach.gw; return m && typeof m === "object" && !Array.isArray(m) ? m : {}; };
export const workOf = (teach, per) => (Object.prototype.hasOwnProperty.call(mapOf(teach), per) ? G.cleanWork(mapOf(teach)[per]) : null);
export const shown = (w) => (w ? { id: w.id, s: w.s, gs: w.gs, n: w.n, lk: w.lk } : null);
/** d: { pers, std (null: take it back), gs, n, lk, again }. The same standard keeps its id, so changing the games, the number or the switch never sets anyone back. again: the periods that finished it and get it once more, from 0. */
export function given(teach, d, id, t) {
    const all = Object.assign({}, mapOf(teach));
    if (d.std === null) d.pers.forEach((p) => { delete all[p]; });
    else {
        for (const p of d.pers) {
            const had = workOf(teach, p), same = !!had && had.s === d.std && !(d.again || []).includes(p), w = G.cleanWork({ id: same ? had.id : id, s: d.std, gs: d.gs, n: d.n, lk: d.lk, at: same ? had.at : t });
            if (!w || !G.GOALS.includes(d.n) || typeof d.lk !== "boolean") return { bad: "Pick a standard and at least one game that works with it." };
            all[p] = w;
        }
    }
    return { data: Object.assign({}, teach || {}, { gw: all }) };
}
export const classList = (w, names, doc, K) => names.map((nm) => { const x = G.cleanDone((K.kidIn(doc && doc.kids, nm) || {}).gw, w); return { nm, r: x.r, n: x.n, g: x.g, at: x.at }; });
export const brief = (w, kids) => (w ? { s: w.s, n: w.n, lk: w.lk, g: w.gs.length, of: kids.length, done: kids.filter((k) => G.isDone(w, k.r)).length, not: kids.filter((k) => !k.n).map((k) => k.nm), help: kids.filter((k) => G.needsHelp(w, k)).map((k) => k.nm) } : null);
