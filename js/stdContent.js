/* ==========================================
   Anchor Board — the per-standard content bank (data/stdContent/, Nov 28, 2026) as the pieces a week needs:
   learning targets, vocabulary, misconceptions, the worked example and the real-world hook, for every Alabama
   standard from 2nd grade to Finite Math. 7th, 8th and Algebra I load with this module (Build this week uses them);
   the other courses load on request with loadContent(). No page access: plain data in, plain data out.
========================================== */
import { CONTENT as G7 } from "../data/stdContent/g7.js?v=1";
import { CONTENT as G8 } from "../data/stdContent/g8.js?v=1";
import { CONTENT as ALG1 } from "../data/stdContent/alg1.js?v=1";

const ALL = Object.assign({}, G7, G8, ALG1);
export const COURSES = ["g2", "g3", "g4", "g5", "g6", "g7", "g8", "alg1", "geo", "alg2", "precalc", "mm", "afm"];
/** Load one more course's content (g2..g6, geo, alg2, precalc, mm, afm) so contentOf() can see it. */
export async function loadContent(course) {
    if (!COURSES.includes(course)) return {};
    const m = await import("../data/stdContent/" + course + ".js?v=1"); Object.assign(ALL, m.CONTENT); return m.CONTENT;
}
/** One standard's content, or null. */
export const contentOf = (code) => ALL[code] || null;

/** The bank writes fractions as a/b; the site's papers stack {a/b}. (−3/4) keeps its parentheses, (3/8) drops them. */
export function fx(t) {
    return String(t == null ? "" : t)
        .replace(/\((−?)(\d+)\/(\d+)\)/g, (m, neg, a, b) => (neg ? "(−{" + a + "/" + b + "})" : "{" + a + "/" + b + "}"))
        .replace(/(?<![\w.\/{}])(\d+)\/(\d+)(?![\w\/{}²³⁰¹⁴-⁹⁻]|\.\d)/g, "{$1/$2}");
}
/** "I can" endings (the notes print "I can…" in front). */
export const targetsOf = (code) => { const c = contentOf(code); return c ? c.student.map((t) => fx(t).replace(/^I can\s+/i, "")) : []; };
/** The first student target as a whole "I can" sentence. */
export const icanOf = (code) => { const c = contentOf(code); return c && c.student[0] ? fx(c.student[0]) : ""; };
/** Fill-in vocabulary from the definitions: up to n terms whose definition does not give the word away. */
export function vocabOf(code, n = 4) {
    const c = contentOf(code); if (!c) return null;
    const terms = c.vocab.filter((v) => v.term && v.def && !v.def.toLowerCase().includes(v.term.toLowerCase()) && !/[\[\]]/.test(v.term + v.def)).slice(0, n);
    if (!terms.length) return null;
    return { bank: terms.map((v) => v.term), items: terms.map((v) => "[" + v.term + "]: " + fx(v.def)) };
}
/** Key words for a set of standards: up to `per` from each (same rule as vocabOf), at most `max` in all, no repeats. [[term, def]] */
export function wordsOf(codes, per = 2, max = 6) {
    const out = [], seen = new Set();
    (codes || []).forEach((code) => { const c = contentOf(code); if (!c) return; let k = 0;
        c.vocab.forEach((v) => { if (k >= per || out.length >= max || !v.term || !v.def) return; const t = v.term.toLowerCase();
            if (seen.has(t) || v.def.toLowerCase().includes(t)) return; seen.add(t); out.push([v.term, fx(v.def)]); k++; }); });
    return out;
}
/** Misconceptions for a teacher key: the wrong idea, then the fix. */
export const mistakesOf = (code, n = 3) => { const c = contentOf(code); return c ? c.mistakes.slice(0, n).map((m) => fx(m.wrong) + " Fix: " + fx(m.fix)) : []; };
/** Where the math is used. */
export const hookOf = (code) => { const c = contentOf(code); return c && c.hook ? fx(c.hook) : ""; };
/**
 * The worked example as notes rows [{ m, why }]: each math line on its own row, the step's title as the why beside
 * its first line, and a last row for the check. Rows are capped so the example fits its place on page 1.
 */
export function exampleOf(code, max = 7) {
    const c = contentOf(code), e = c && c.example; if (!e || !e.q || !(e.steps || []).length) return null;
    const rows = [];
    e.steps.forEach((s) => (s.math || []).forEach((m, k) => rows.push({ m: fx(m), why: k === 0 ? s.title : "" })));
    if (rows.length > max) return null;   // too long for the page: the bank's own examples fill in
    return { q: fx(e.q), steps: rows, answer: fx(e.answer), check: fx(e.check), picture: e.picture || null };
}
