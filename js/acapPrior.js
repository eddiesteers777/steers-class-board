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

export const NAME_OK = /^[A-Z][A-Za-z'’-]{0,30}( [A-Z][A-Za-z'’-]{0,30})? [A-Z]\.$/;   // first name (one or two words) + last initial, nothing more
export const QUAD_SHORT = { star: "star", improving: "improving", plateaued: "plateaued", needSupport: "need support" };
export const QUAD_WORD = { star: "Star performer", improving: "Improving learner", plateaued: "Plateaued achiever", needSupport: "Needs support" };
export const SCHOOL_NOTE = "School-system scores, one overall level per student. No domains, so they never change a mark on this page.";

const lvl = (v) => (Number.isInteger(v) && v >= 1 && v <= 4 ? v : null);

/**
 * Check and tidy an imported file. Accepts { doc: { test, cuts, kids: [...] } } or the doc itself.
 * Keeps only the known fields, refuses anything that is not first name + last initial.
 * Returns { doc, problems: [text] } (doc is null when nothing usable is left).
 */
export function cleanImport(raw) {
    const problems = [], src = raw && raw.doc ? raw.doc : raw;
    if (!src || !Array.isArray(src.kids)) return { doc: null, problems: ["This file has no list of students (kids)."] };
    const cuts = {};
    ["2", "3", "4"].forEach((k) => { const v = src.cuts && +src.cuts[k]; if (v > 0) cuts[k] = v; });
    const seen = new Set(), kids = [];
    src.kids.forEach((k, i) => {
        const nm = String((k && k.nm) || "").trim();
        if (!NAME_OK.test(nm)) { problems.push("Row " + (i + 1) + " left out: the name must be a first name and last initial only."); return; }
        if (seen.has(nm)) { problems.push(nm + " is in the file twice; the first one is kept."); return; }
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

/** One student's record by roster name (students change periods, so the name is the key), or null. */
export function recOf(doc, nm) { return ((doc && doc.kids) || []).find((k) => k.nm === nm) || null; }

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
export function periodView(doc, roster, placed = []) {
    const names = (roster || []).map(String), have = names.map((nm) => recOf(doc, nm)).filter(Boolean);
    const levels = [1, 2, 3, 4].map((l) => have.filter((k) => k.perf === l).length);
    const quads = {}; Object.keys(QUAD_WORD).forEach((q) => { quads[q] = have.filter((k) => k.quadrant === q).length; });
    const bubbles = have.filter((k) => k.bubble && k.bubble !== "unknown")
        .sort((a, b) => (a.bubble.dir === b.bubble.dir ? 0 : a.bubble.dir === "below" ? -1 : 1) || a.bubble.pts - b.bubble.pts || a.nm.localeCompare(b.nm));
    const unknown = have.filter((k) => k.bubble === "unknown").map((k) => k.nm);
    const on = new Set(placed);
    // Level 1 with low growth (the dashboard's "need support"): worth a look for the foundational track, never placed here
    const consider = have.filter((k) => k.perf === 1 && k.quadrant === "needSupport" && !on.has(k.nm)).sort((a, b) => (a.scale || 0) - (b.scale || 0)).map((k) => k.nm);
    return { have, none: names.filter((nm) => !recOf(doc, nm)), levels, quads, bubbles, unknown, consider };
}

/** "a, b and c." without a doubled full stop after an initial. */
export const nameList = (xs) => { const t = xs.length > 1 ? xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1] : xs.join(""); return /\.$/.test(t) ? t : t + "."; };

/** Names in the file that are on none of the rosters (to show before saving). */
export function offRoster(doc, rosters) {
    const all = new Set(Object.values(rosters || {}).flat().map(String));
    return ((doc && doc.kids) || []).map((k) => k.nm).filter((nm) => !all.has(nm));
}
