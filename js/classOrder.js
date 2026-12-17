/* ==========================================
   Anchor Board — the class order (Dec 16, Eddie: "make the original order from the order that I submitted in the
   Excel document from PowerSchool").

   Saved in teacher/{uid}/rosters/order as { per: { "1st": ["Ava", "Ben", …] }, at }: each period's roster names in
   the order of the PowerSchool file. Only roster names are saved (never the file's full names or student numbers).
   This file never reorders the roster arrays in rosters/all; the order only changes what is on screen.
   Dec 17 (Eddie): "Roster order" on Grades and Assignments is the Rosters page's own order, which Eddie edits there;
   this saved order is the separate Sort choice "PowerSchool order". Moving names on the Rosters page is safe: entries
   follow their name (assignCore renumber, PR #335) and saved results go by name (gradeCore spotsOf).

   A roster name the saved order doesn't have (a student added later) goes after the ordered ones, in roster order.
   No page, no network: tested in Node (tools/grades/order.test.mjs).
========================================== */
import { matchRoster } from "./progress.js?v=6";

/** Roster spots (indexes into names) in class order. names: the period's roster names; saved: names in file order. */
export function orderOf(names, saved) {
    const list = (names || []).map((n) => String(n || "")), out = [], used = new Set();
    (Array.isArray(saved) ? saved : []).forEach((s) => {
        const want = String(s || "").trim(); if (!want) return;
        let i = list.findIndex((n, j) => !used.has(j) && n.trim().toLowerCase() === want.toLowerCase());
        if (i < 0) { const free = list.map((n, j) => (used.has(j) ? "\u0000" : n)); i = matchRoster(want, free); }
        if (i < 0) {   // "Ava R." saved, the roster now says "Ava" (first names only): only when one free spot has that first name
            const first = want.replace(/\s+\S+\.$/, "").toLowerCase(), hit = list.map((n, j) => j).filter((j) => !used.has(j) && list[j].trim().toLowerCase() === first);
            if (hit.length === 1) i = hit[0];
        }
        if (i >= 0 && !used.has(i) && list[i]) { used.add(i); out.push(i); }
    });
    list.forEach((n, i) => { if (n && !used.has(i)) out.push(i); });
    return out;
}

/** rank(ni) → place in the class order (0 first). A spot not on the roster (ni < 0) goes last. */
export function rankOf(names, saved) {
    const r = new Map(); orderOf(names, saved).forEach((i, k) => r.set(i, k));
    const big = (names || []).length + 1;
    return (ni) => (r.has(ni) ? r.get(ni) : big);
}

/** True when a period has a saved order. */
export const hasOrder = (doc, per) => !!(doc && doc.per && Array.isArray(doc.per[per]) && doc.per[per].length);

/** The roster names in a file's row order. map[k] = roster index for file row k (-1: not matched), as matchStudents. */
export function fileOrder(map, roster) {
    const seen = new Set(), out = [];
    (map || []).forEach((i) => { if (i >= 0 && i < roster.length && !seen.has(i)) { seen.add(i); out.push(roster[i]); } });
    return out;
}

/** The new rosters/order doc with one period set (or cleared with names = null). */
export function withPeriod(doc, per, names) {
    const p = Object.assign({}, (doc && doc.per) || {});
    if (names && names.length) p[per] = names.slice(0, 80); else delete p[per];
    return { per: p, at: Date.now() };
}
