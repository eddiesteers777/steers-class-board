/* ==========================================
   Anchor Board — last spring's ACAP scores from the school system (pure; tools/acap/prior.test.mjs).

   The teacher loads one file of school-system scores (e.g. the SolvEd dashboard's 2026 ACAP Math levels).
   It is saved under teacher/{uid}/acap/{year} only: student data never goes in this public repo, and students
   cannot read the "acap" collection (firestore.rules).

   What it is: one overall performance level (1-4), a growth level (1-4), a scale score, the dashboard's
   quadrant and its "bubble" note (within 20 points of a level cut). There are no domains in it, so it never
   sets or changes a standard's Secure / Developing / Not Yet mark. It is shown beside them, labelled as
   school data. The foundational list is a suggestion: nobody is placed until the teacher taps.
========================================== */

import { placeRows, ownRecord, unclear } from "./fileNames.js?v=1";

export const NAME_OK = /^\p{Lu}[\p{L}\p{M}'’-]{0,30}( \p{Lu}[\p{L}\p{M}'’-]{0,30})? \p{Lu}\.$/u;   // first name (one or two words) + last initial, nothing more
const ONE_WORD = /^\p{Lu}[\p{L}\p{M}'’-]{0,30}$/u;
export const NAME_RULE = "the name must be a first name, or a first name and last initial.";
/** Dec 31: "Ava" or "Ava R.". Two whole words could be a full name, so they pass only when that is exactly how the roster has it ("Mary Ann"). */
export const nameOk = (nm, known) => NAME_OK.test(nm) || ONE_WORD.test(nm) || !!(known && known.has(nm));
/** The first name alone: "Ava R." -> "Ava". */
export const firstOnly = (nm) => String(nm || "").replace(/ \p{Lu}\.$/u, "");
export const QUAD_SHORT = { star: "star", improving: "improving", plateaued: "plateaued", needSupport: "need support" };
export const QUAD_WORD = { star: "Star performer", improving: "Improving learner", plateaued: "Plateaued achiever", needSupport: "Needs support" };
export const SCHOOL_NOTE = "School-system scores, one overall level per student. No domains, so they never change a mark on this page.";

const lvl = (v) => (Number.isInteger(v) && v >= 1 && v <= 4 ? v : null);

/**
 * Check and tidy an imported file. Accepts { doc: { test, cuts, kids: [...] } } or the doc itself.
 * Keeps only the known fields, refuses anything that is not a first name, or a first name + last initial. known: a Set of the names on the rosters.
 * Returns { doc, problems: [text] } (doc is null when nothing usable is left).
 */
export function cleanImport(raw, known) {
    const problems = [], src = raw && raw.doc ? raw.doc : raw;
    if (!src || !Array.isArray(src.kids)) return { doc: null, problems: ["This file has no list of students (kids)."] };
    const cuts = {};
    ["2", "3", "4"].forEach((k) => { const v = src.cuts && +src.cuts[k]; if (v > 0) cuts[k] = v; });
    const seen = new Set(), kids = [];
    src.kids.forEach((k, i) => {
        const nm = String((k && k.nm) || "").trim();
        if (!nameOk(nm, known)) { problems.push("Row " + (i + 1) + " left out: " + NAME_RULE); return; }
        if (seen.has(nm) && NAME_OK.test(nm)) { problems.push(nm + " is in the file twice; the first one is kept."); return; }
        const perf = lvl(k.perf); if (!perf) { problems.push(nm + " left out: no performance level 1-4."); return; }
        const scale = Number.isFinite(+k.scale) && +k.scale >= 100 && +k.scale <= 999 ? Math.round(+k.scale) : null;
        const b = k.bubble, bubble = b === "unknown" ? "unknown"
            : b && (b.dir === "below" || b.dir === "above") && +b.pts >= 0 && +b.cut > 0 ? { dir: b.dir, cut: +b.cut, pts: +b.pts, to: lvl(+b.to) } : null;
        const rec = { nm, perf, growth: lvl(k.growth), scale, quadrant: QUAD_WORD[k.quadrant] ? k.quadrant : null, bubble };
        const sec = String(k.section || "").replace(/[^\w -]/g, "").slice(0, 12); if (sec) rec.section = sec;
        // a scale score on the wrong side of a cut for its level: kept, but marked to check on the dashboard
        const at = levelOfScale(scale, cuts); if (scale != null && at && at !== perf) rec.check = true;
        seen.add(nm); kids.push(rec);
    });
    if (!kids.length) return { doc: null, problems: problems.concat(["No usable students in this file."]) };
    const flagged = kids.filter((k) => k.check).length;
    if (flagged) problems.push(flagged + (flagged === 1 ? " score sits" : " scores sit") + " on the other side of a cut from the level shown. Kept, marked “check on the dashboard”.");
    const year = String(src.year || "2026").replace(/\D/g, "").slice(0, 4) || "2026";
    return { doc: { test: String(src.test || "ACAP Math " + year).slice(0, 80), year, cuts, kids }, problems };
}

/** The level a scale score falls in, from the cuts, or null when the cuts are not known. */
export function levelOfScale(scale, cuts) {
    if (scale == null || !cuts || !cuts["2"] || !cuts["3"] || !cuts["4"]) return null;
    return scale >= cuts["4"] ? 4 : scale >= cuts["3"] ? 3 : scale >= cuts["2"] ? 2 : 1;
}

/**
 * Dec 31: every student in the file under their roster name (js/fileNames.js). picks: { row: "2nd|Tim" | "" }.
 * Returns { doc, asks: [{ k, label, could: [{ per, nm }] }], off: [first names on no roster, kept but never shown for a student] }.
 * A row in asks is not in doc until the teacher picks. Only first names go into doc.
 */
export function placeDoc(doc, rosters, picks = {}) {
    const at = placeRows(doc.kids, rosters, picks), kids = [], asks = [], off = [];
    doc.kids.forEach((k, i) => {
        const x = at[i];
        if (x.per) kids.push(Object.assign({}, k, { nm: x.nm, per: x.per }));
        else if (x.off) { const nm = firstOnly(k.nm); off.push(nm); kids.push(Object.assign({}, k, { nm, off: true })); }
        else if (x.ask) asks.push({ k: i, could: x.ask, label: k.nm + " (Level " + k.perf + (k.scale != null ? ", score " + k.scale : "") + (k.section ? ", section " + k.section : "") + ")" });
    });
    return { doc: Object.assign({}, doc, { kids }), asks, off };
}

/** One student's record by roster name and class, or null when there is none or the file can't say which student it means (ownRecord, js/fileNames.js). */
export const recOf = (doc, nm, per, rosters) => ownRecord(doc && doc.kids, nm, per, rosters);
/** True when the saved file has this first name but two students share it, so nothing is shown. */
export const isUnclear = (doc, nm, per, rosters) => unclear(doc && doc.kids, nm, per, rosters);

/** "2 below Level 2" / "4 above the Level 3 cut" / "" */
export function bubbleWord(b) {
    if (!b || b === "unknown") return "";
    return b.dir === "below" ? b.pts + " below Level " + b.to : b.pts + " above the Level " + (b.to + 1) + " cut";
}

/** The one line shown on a student's card. */
export function lineFor(doc, rec) {
    if (!rec) return "";
    const parts = ["Level " + rec.perf];
    if (rec.growth) parts.push("growth Level " + rec.growth);
    if (rec.scale != null) parts.push("score " + rec.scale + (rec.check ? " (check on the dashboard)" : ""));
    const bw = bubbleWord(rec.bubble); if (bw) parts.push(bw);
    return (doc.test || "ACAP") + ": " + parts.join(" · ");
}

/** This period's picture: who has a score, who doesn't, the bubble list, levels and quadrants. */
export function periodView(doc, roster, placed = [], per, rosters) {
    const names = (roster || []).map(String), rec = (nm) => recOf(doc, nm, per, rosters), have = names.map(rec).filter(Boolean), twins = names.filter((nm) => isUnclear(doc, nm, per, rosters));
    const levels = [1, 2, 3, 4].map((l) => have.filter((k) => k.perf === l).length);
    const quads = {}; Object.keys(QUAD_WORD).forEach((q) => { quads[q] = have.filter((k) => k.quadrant === q).length; });
    const bubbles = have.filter((k) => k.bubble && k.bubble !== "unknown")
        .sort((a, b) => (a.bubble.dir === b.bubble.dir ? 0 : a.bubble.dir === "below" ? -1 : 1) || a.bubble.pts - b.bubble.pts || a.nm.localeCompare(b.nm));
    const unknown = have.filter((k) => k.bubble === "unknown").map((k) => k.nm);
    const on = new Set(placed);
    // Level 1 with low growth (the dashboard's "need support"): worth a look for the foundational track, never placed here
    const consider = have.filter((k) => k.perf === 1 && k.quadrant === "needSupport" && !on.has(k.nm)).sort((a, b) => (a.scale || 0) - (b.scale || 0)).map((k) => k.nm);
    return { have, twins, none: names.filter((nm) => !rec(nm) && !twins.includes(nm)), levels, quads, bubbles, unknown, consider };
}

/** "a, b and c." without a doubled full stop after an initial. */
export const nameList = (xs) => { const t = xs.length > 1 ? xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1] : xs.join(""); return /\.$/.test(t) ? t : t + "."; };
