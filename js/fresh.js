/* ==========================================
   Anchor Board — Fresh numbers: every template, and building one problem from a template and a seed (pure).
   The same template and seed always give the same problem, so the student's Chromebook and the teacher's results
   page build the very same thing. Templates: js/fresh7.js (7th grade). Tests: tools/fresh/fresh.test.mjs.
========================================== */
import { stream } from "./freshCore.js?v=1";
import { TEMPLATES as G7 } from "./fresh7.js?v=1";

export const TEMPLATES = [...G7];
const BY = new Map(TEMPLATES.map((t) => [t.id, t]));
export const template = (id) => BY.get(id) || null;
/** The templates for one standard (and these levels), in order. */
export const templatesFor = (std, levels = [1, 2, 3]) => TEMPLATES.filter((t) => t.std === std && levels.includes(t.lvl));
export const hasFresh = (std) => TEMPLATES.some((t) => t.std === std);

/** One problem: { id, std, part, q, a, ch, st, lvl, t } with the bank's fields, or null for an unknown template. */
export function build(id, seed) {
    const t = BY.get(id); if (!t) return null;
    for (let k = 0; k < 60; k++) {   // a template may turn down numbers that don't work; try the next ones from the same seed
        const p = t.make(stream(id + "|" + seed + "|" + k));
        if (p && p.ch) return { id: id + "#" + seed, std: t.std, part: t.part, q: p.q, a: p.a, al: [], ch: p.ch, st: p.st || [], lvl: t.lvl, t: id };
    }
    return null;
}
