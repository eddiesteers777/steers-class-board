/* ==========================================
   Anchor Board — assignment Stats (Dec 5, spec 3.6: Magma's Stats tab, students × standards).
   No page, no network: tested in Node (tools/assign/stats.test.mjs).

   Built from the heatmap (js/assignCore.js heatmap()): each student's cells are grouped by the standard of their skill
   or question. A standard's share for a student is good / tried, where good is a green or orange cell (right the first
   time, or right after misses) and tried is any cell that is not grey (not tried) or not theirs (corrections).
   This is the same "% right of what was tried" the heatmap columns use; it is not a readiness score or a prediction.
   Practice passes count() instead: the share of the answers they checked that were right.
========================================== */
const GOOD = new Set(["g", "o"]), SKIP = new Set(["e", "x"]);

/** { stds: [{ std, ks: [skill index…], pct, tried }], rows: [{ nm, per, ni, r, cells: [{ pct, good, tried } | null] }] }
    count(r, k), when given, counts a student's answers on skill k instead of the heatmap cell: { good, tried }
    (practice: every answer they checked, so a standard shows "7 of 10 answers right" rather than mastered or not). */
export function byStandard(H, count) {
    const stds = [];
    (H && H.cols || []).forEach((c, j) => { const code = c.std || "Other"; let s = stds.find((x) => x.std === code); if (!s) stds.push((s = { std: code, js: [], good: 0, tried: 0 })); s.js.push(j); });
    const rows = (H && H.rows || []).map((row) => ({ nm: row.nm, per: row.per, ni: row.ni, r: row.r,
        cells: stds.map((s) => { let good = 0, tried = 0;
            s.js.forEach((j) => { if (count) { if (!row.r || !row.r.started) return; const n = count(row.r, H.cols[j].k) || {}; good += +n.good || 0; tried += +n.tried || 0; return; }
                const x = row.cells[j]; if (!x) return;
                if (x.pts != null) { tried += 1; good += x.w ? x.pts / x.w : 0; return; }   // teacher points: part credit
                if (SKIP.has(x.c)) return; tried++; if (GOOD.has(x.c)) good++; });
            s.good += good; s.tried += tried;
            return tried ? { pct: good / tried, good, tried } : null; }) }));
    return { stds: stds.map((s) => ({ std: s.std, ks: s.js.map((j) => H.cols[j].k), pct: s.tried ? s.good / s.tried : null, tried: s.tried })), rows };
}
/** Dec 12 (Eddie picked option B for the top of Stats): one entry per heatmap column (question or skill), counted the
    way byStandard counts a cell (teacher points as part credit), so a standard's total from these is the same percent
    as its column in the Stats table. [{ j, k, std, bx, good, tried, pct }] */
export function byQuestion(H) {
    return (H && H.cols || []).map((c, j) => { let good = 0, tried = 0;
        (H.rows || []).forEach((row) => { const x = row.cells && row.cells[j]; if (!x) return;
            if (x.pts != null) { tried++; good += x.w ? x.pts / x.w : 0; return; }
            if (SKIP.has(x.c)) return; tried++; if (GOOD.has(x.c)) good++; });
        return { j, k: c.k, std: c.std || "", bx: !!c.bx, good, tried, pct: tried ? good / tried : null }; });
}
/** Questions grouped under their standard, in the order the standards first appear (no standard: "Other", as in
    byStandard), with the overall totals and the lowest question that has answers (the first one on a tie; null when
    nothing has answers). { groups: [{ std, qs, good, tried, pct }], good, tried, pct, low } */
export function questionGroups(qs) {
    const groups = []; let good = 0, tried = 0, low = null;
    (qs || []).forEach((q) => { const code = q.std || "Other"; let g = groups.find((x) => x.std === code);
        if (!g) groups.push((g = { std: code, qs: [], good: 0, tried: 0 }));
        g.qs.push(q); g.good += q.good; g.tried += q.tried; good += q.good; tried += q.tried;
        if (q.tried && (!low || q.good / q.tried < low.good / low.tried)) low = q; });
    groups.forEach((g) => { g.pct = g.tried ? g.good / g.tried : null; });
    return { groups, good, tried, pct: tried ? good / tried : null, low };
}
/** "Lowest first": lowest percent up, ties in question order, questions with no answers last. */
export const lowestFirst = (qs) => (qs || []).slice().sort((a, b) => (a.pct == null) - (b.pct == null) || (a.pct == null ? 0 : a.pct - b.pct) || a.j - b.j);
/** The same three bands as follow-ups and ACAP readiness, for colouring a bar. */
export const band = (p) => (p == null ? "" : p >= 0.8 ? "top" : p >= 0.5 ? "mid" : "low");

/** Launch tab examples: up to one problem per level (1 Mild, 2 Medium, 3 Spicy) from a skill's pool, skipping
    `skip` (indexes already shown) so "New one" gives a different problem when there is one. */
export const LEVEL_NAMES = { 1: "Mild", 2: "Medium", 3: "Spicy" };
export function exampleAt(pool, lvl, skip = [], seed = 0) {
    const all = (pool || []).map((it, i) => ({ it, i })).filter((x) => x.it && +x.it.lvl === lvl);
    if (!all.length) return -1;
    const fresh = all.filter((x) => !skip.includes(x.i)), from = fresh.length ? fresh : all;
    return from[Math.abs(Math.floor(seed)) % from.length].i;
}
