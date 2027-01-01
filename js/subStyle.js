/* ==========================================
   Anchor Board — the sub day's self-checking worksheet (Dec 1, Eddie: "lets try all of them", from the list: a sub day picks a
   worksheet style on its own and puts it in the sub plan).
   For a class with a sub day, Week Review's paper list (js/weekPapers.js, given the question bank) adds one Worksheet Styles
   sheet and its key, built from the standards bank on that week's standards. The style turns over week to week (Anchor Quest,
   Math Maze, Secret Message, Chart the Course, Mystery Picture: all check themselves, so the guest teacher needs no key); if a
   style cannot be built from the bank on those standards, the next one is tried. Seeded by week and class, so printing again,
   the Word file and the Drive copy are the same sheet. Nothing is added to the week file.
========================================== */
import { buildStyle, STYLES } from "./worksheetStyles.js?v=10";

const TURN = ["quest", "maze", "riddle", "chart", "pixel"];
const hash = (t) => { let h = 2166136261; for (const ch of String(t)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

/** The week's standards for a class, from what its papers practise: bellringers, notes, the quiz, the sub worksheet. */
export function weekStds(c) {
    const out = [], add = (x) => { const t = String(x || "").trim(); if (t && /^[\w.]+( [\w.]+)?$/.test(t) && !out.includes(t)) out.push(t); };
    (c.days || []).forEach((d) => { (d.problems || []).forEach((p) => add(p.std)); if (d.notes) add(d.notes.std); });
    ((c.quiz && c.quiz.items) || []).forEach((q) => add(q.std));
    return out;
}

/**
 * The sub day's worksheet for one class, or null. bank: every standards-bank problem (js/stdBank.js loadStdBank), cls: the
 * class key used by the bank (inClass). Returns { style, name, sheet(), key() }: fresh page elements on every call.
 */
export function subStylePaper(week, cid, bank, inClass) {
    const c = week && week.classes && week.classes[cid];
    if (!c || !c.sub || !Array.isArray(bank) || !bank.length) return null;
    const codes = weekStds(c), items = bank.filter((x) => (!inClass || inClass(x, cid)) && codes.includes(x.std));
    if (items.length < 8) return null;
    const seed = hash((week.id || "") + "|" + cid), start = hash(week.id || "") % TURN.length;
    const opts = { seed, levels: "sub", clsLabel: c.label || cid, codes: [...new Set(items.map((x) => x.std))].slice(0, 4), topic: "" };
    for (let k = 0; k < TURN.length; k++) {
        const style = TURN[(start + k) % TURN.length], b = buildStyle(style, items, opts);
        if (b && !b.error) {
            const name = (STYLES.find((s) => s.id === style) || {}).name || "Worksheet";
            return { style, name, sheet: () => buildStyle(style, items, opts).sheet, key: () => buildStyle(style, items, opts).key };
        }
    }
    return null;
}
