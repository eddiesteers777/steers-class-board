/* Dec 11 (Eddie): sort the students on an assignment's Heatmap, Stats and Students tabs: roster order, first name,
   last name, or score (lowest or highest first). Rosters hold a first name and a last initial ("Ava R."), so
   "Last name" sorts by that initial, then the first name. Students who haven't started go last on a score sort. */
export const SORTS = [["roster", "Roster order"], ["first", "First name A–Z"], ["last", "Last name A–Z"], ["low", "Score: lowest first"], ["high", "Score: highest first"]];
export const okSort = (v) => SORTS.some(([k]) => k === v) ? v : "roster";
const parts = (nm) => { const w = String(nm || "").trim().split(/\s+/); return { first: (w[0] || "").toLowerCase(), last: (w.length > 1 ? w[w.length - 1] : "").replace(/\.$/, "").toLowerCase(), all: String(nm || "").toLowerCase() }; };
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
/** rows: any list; nameOf(row) → "Ava R."; scoreOf(row) → 0..1 or null (not started). Returns a new array (stable). */
export function sortRows(rows, how, nameOf, scoreOf) {
    const list = (rows || []).map((row, i) => ({ row, i, n: parts(nameOf(row)), s: scoreOf ? scoreOf(row) : null }));
    const byFirst = (a, b) => cmp(a.n.first, b.n.first) || cmp(a.n.last, b.n.last) || cmp(a.n.all, b.n.all) || a.i - b.i;
    const f = how === "first" ? byFirst
        : how === "last" ? (a, b) => cmp(a.n.last, b.n.last) || byFirst(a, b)
        : how === "low" || how === "high" ? (a, b) => (a.s == null) - (b.s == null) || (a.s == null ? 0 : (how === "low" ? a.s - b.s : b.s - a.s)) || byFirst(a, b)
        : (a, b) => a.i - b.i;
    return list.sort(f).map((x) => x.row);
}
