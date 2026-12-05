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
