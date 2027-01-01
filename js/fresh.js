/* ==========================================
   Anchor Board — Fresh numbers: every template, and building one problem from a template and a seed (pure).
   The same template and seed always give the same problem, so the student's Chromebook and the teacher's results
   page build the very same thing. Templates: js/fresh7.js (7th grade), js/fresh8.js (8th), js/freshA1.js (Algebra I, for 8th Accelerated). Tests: tools/fresh/fresh.test.mjs.
========================================== */
import { stream } from "./freshCore.js?v=2";
import { TEMPLATES as G7, T75_79 } from "./fresh7.js?v=2";
import { TEMPLATES as G8 } from "./fresh8.js?v=1";
import { TEMPLATES as A1 } from "./freshA1.js?v=1";
// Phase 7A (Dec 4): the rest of 7th and 8th that need no picture
import { TEMPLATES as G7A } from "./fresh7a.js?v=1";
import { TEMPLATES as G7C } from "./fresh7c.js?v=1";
import { TEMPLATES as G7D } from "./fresh7d.js?v=1";
import { TEMPLATES as G8A } from "./fresh8a.js?v=1";
import { TEMPLATES as G8C } from "./fresh8c.js?v=1";
import { TEMPLATES as G8D } from "./fresh8d.js?v=1";
import { TEMPLATES as A1B } from "./freshA1b.js?v=2";   // Phase 7C: Alg I.1, I.2, I.4–I.7
import { TEMPLATES as A1C } from "./freshA1c.js?v=2";   // Phase 7C: Alg I.8–I.10, I.12, I.15–I.17
import { TEMPLATES as G6A } from "./fresh6a.js?v=1";    // 6th: 6.1–6.9, 6.12–6.14
import { TEMPLATES as G6B } from "./fresh6b.js?v=1";    // 6th: 6.15–6.23, 6.26–6.28
import { TEMPLATES as A1D } from "./freshA1d.js?v=1";   // Alg I.3, I.22, I.24–I.27, I.29, I.31, I.33, I.34, I.37, I.40
import { TEMPLATES as A1E } from "./freshA1e.js?v=1";   // Alg I.21, I.23, I.28, I.30, I.32, I.35, I.36, I.38, I.39, I.41

export const TEMPLATES = [...G7, ...T75_79, ...G7A, ...G7C, ...G7D, ...G8, ...G8A, ...G8C, ...G8D, ...A1, ...A1B, ...A1C, ...G6A, ...G6B, ...A1D, ...A1E];
const BY = new Map(TEMPLATES.map((t) => [t.id, t]));
export const template = (id) => BY.get(id) || null;
/** The templates for one standard (and these levels), in order. */
export const templatesFor = (std, levels = [1, 2, 3]) => TEMPLATES.filter((t) => t.std === std && levels.includes(t.lvl));
export const hasFresh = (std) => TEMPLATES.some((t) => t.std === std);

/** One problem: { id, std, part, q, a, ch, st, lvl, t } with the bank's fields, or null for an unknown template. */
export function build(id, seed) {
    const t = BY.get(id); if (!t) return null;
    for (let k = 0; k < 60; k++) {   // a template may turn down numbers that don't work; try the next ones from the same seed
        let p = null; try { p = t.make(stream(id + "|" + seed + "|" + k)); } catch (e) { p = null; }   // numbers that divide by 0: try the next ones
        if (p && p.ch) return { id: id + "#" + seed, std: t.std, part: t.part, q: p.q, a: p.a, al: [], ch: p.ch, st: p.st || [], lvl: t.lvl, t: id };
    }
    return null;
}
