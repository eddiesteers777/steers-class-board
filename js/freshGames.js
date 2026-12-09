/* ==========================================
   Anchor Board — Fresh numbers in review games (Phase 4a, Dec 4, 2026). Pure: no page, no store.
   The Question Maker (js/maker.js) makes an ordinary question set from the fresh-number templates (js/fresh.js): one
   category per standard, each question with its answer, its four choices and the template's steps. The set is saved
   like any other set, so Vault Raid and every review game play it with no change to how they check answers.
   "Make another" draws new numbers. Tests: tools/fresh/games.test.mjs (every question through Vault Raid's checker).
   Phase 6b (Dec 4): the picture types too (js/freshPics.js, through js/freshAll.js): a graph or number line in the question,
   always with its four choices. o.pics = false leaves them out.
========================================== */
import { templatesFor, build, isPic } from "./freshAll.js?v=4";
import { STANDARDS } from "../data/standards.js?v=60";

/** Writing to what a student types: {2/3} -> 2/3, 4{2/3} -> 4 2/3, § -> $ (as js/maker.js fromBank does). */
export const typed = (s) => String(s == null ? "" : s).replace(/(\d)\{([^{}/]+)\/([^{}/]+)\}/g, "$1 $2/$3").replace(/\{([^{}/]+)\/([^{}/]+)\}/g, "$1/$2").replace(/§/g, "$").trim();
/** Writing to what the question shows: a mixed number reads 4 2/3, a fraction stays {2/3} (drawn stacked). */
export const shown = (s) => String(s == null ? "" : s).replace(/(\d)\{([^{}/]+)\/([^{}/]+)\}/g, "$1 $2/$3").replace(/§/g, "$");

export const LEVELS = { sub: [1, 2], mixed: [1, 2, 3], stretch: [2, 3] };
export const LEVEL_OPTS = [["sub", "On-ramp + on level"], ["mixed", "Mixed (all three levels)"], ["stretch", "On level + stretch"]];

/** The standards with fresh-number templates that a class follows, in order. */
export function freshStdsFor(cls) {
    const list = ((STANDARDS[cls] || {}).standards || []).map((s) => s.code);
    return list.filter((c) => templatesFor(c).length);
}

/** True when a standard has picture types (a graph or number line). */
export const freshHasPics = (std) => templatesFor(std).some((t) => isPic(t.id));

/** Phase 7B: true when a standard has text types too (7.10, 8.18 and others have picture types only). */
export const freshHasText = (std) => templatesFor(std).some((t) => !isPic(t.id));

/** One fresh problem as a game question: { std, q, a, ch, st, t, lvl }. */
export function gameQ(p) {
    const ch = (p.ch || []).map(typed);
    return { std: p.std, part: p.part || "", q: shown(p.q).slice(0, 400), a: typed(p.a).slice(0, 200), ch, st: (p.st || []).map((t) => String(t).replace(/§/g, "$").slice(0, 200)).slice(0, 4), t: p.t, lvl: p.lvl };
}

const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const shuffle = (arr, seed) => { const a = arr.slice(); let x = hash(seed) || 1; for (let i = a.length - 1; i > 0; i--) { x = (Math.imul(x, 1103515245) + 12345) >>> 0; const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const key = (t) => String(t).toLowerCase().replace(/[−–]/g, "-").replace(/\s+/g, "");

/**
 * Fresh questions for a set (o.pics: false = no picture types): n per standard, the problem types taken in turn (shuffled), easiest first, no question or
 * answer repeated within a standard. o: { codes, n, levels ("sub" | "mixed" | "stretch"), seed (any string) }.
 * Returns [{ std, q, a, ch, st, t, lvl }].
 */
export function freshQuestions(o) {
    const lv = LEVELS[o.levels] || LEVELS.sub, n = Math.max(1, Math.min(12, o.n | 0 || 4)), out = [];
    for (const std of o.codes || []) {
        const temps = shuffle(templatesFor(std, lv).filter((t) => o.pics !== false || !isPic(t.id)), o.seed + "|" + std);
        if (!temps.length) continue;
        const mine = [], seenQ = new Set(), seenA = new Set();
        for (let j = 0; mine.length < n && j < n * 3; j++) {   // each type in turn; a type tries new numbers before the next type's turn
            const t = temps[j % temps.length];
            for (let k = 0; k < 8; k++) {
                const p = build(t.id, o.seed + "|" + std + "|" + j + "|" + k);
                if (!p) continue;
                const g = gameQ(p);
                if (g.ch.length < 2 || !g.ch.includes(g.a) || new Set(g.ch.map(key)).size < g.ch.length || seenQ.has(key(g.q)) || seenA.has(key(g.a))) continue;
                seenQ.add(key(g.q)); seenA.add(key(g.a)); mine.push(g); break;
            }
        }
        out.push(...mine.sort((a, b) => a.lvl - b.lvl));
    }
    return out;
}
