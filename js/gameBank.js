/* ==========================================
   Anchor Board — the questions the Arcade's games ask, for any standard (Dec 25 2026, QUEUE 391, Game work step 3).

   Fresh numbers (js/freshAll.js) come first. Standards with no fresh templates (js/diveStds.js BANK_STDS: 7.18, 7.19, 8.26, 8.29, Alg I.3 and
   Alg I.21 to 41) use the problems already in the question bank (data/stdbank), as My Path does (js/pathStop.js fromBank). No second problem store:
   nothing is copied, and a bank file is only fetched when a game needs one of those standards.

   Each bank problem acts as its own template, "b:" + its id, so the games' own rule for kinds (one not asked yet comes first) also keeps a problem
   from repeating. It is asked the way the bank wrote it: always with its choices, in a new order each time. same: true tells a game that when it
   comes back it is the same problem, not new numbers. Problems too long to read inside a game stay in the bank.

   bankFor(now, old)       loads what those standards need -> { templatesFor, build, template, isPic }, the shape of js/freshAll.js
   withBank(fresh, items)  the same, from what is already loaded (pure: tools/hub/game-bank.test.mjs)
========================================== */
import { fromBank } from "./pathStop.js?v=1";

export const ROOM = { q: 300, ch: 120 };   // the most letters in a question, and in one choice
const FILES = [["7.", () => import("../data/stdbank/g7.js?v=6")], ["8.", () => import("../data/stdbank/g8.js?v=6")], ["Alg I.", () => import("../data/stdbank/alg1.js?v=6")]];
const fileOf = (std) => FILES.findIndex((f) => String(std).startsWith(f[0]));
const got = {};   // file number -> its problems, once loaded

function rng(text) { let a = 2166136261; for (const c of String(text)) a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mix = (list, rand) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* Dec 25: all 853 of these were solved again without the key, and every answer matched. These ten have one best answer but wording a careful student could argue with, so games leave them out. */
const SKIP = new Set(["7.19-04", "AlgI.21-10", "AlgI.22-19", "AlgI.26-14", "AlgI.26-18", "AlgI.26-40", "AlgI.31-14", "AlgI.32-26", "AlgI.36-14", "AlgI.40-35"].map((x) => "b:" + x));
const fits = (p) => !SKIP.has(p.t) && p.q.length <= ROOM.q && p.ch.every((c) => String(c).length <= ROOM.ch);

export function withBank(fresh, items) {
    const by = {}, ids = {};
    const of = (std) => by[std] || (by[std] = [1, 2, 3].flatMap((l) => fromBank(items, std, l)).filter(fits).map((p) => { const t = { id: p.t, std, lvl: p.lvl, same: true, p }; ids[p.t] = t; return t; }));
    const find = (id) => { if (!ids[id]) { const x = (items || []).find((y) => "b:" + y.id === id); if (x) of(x.std); } return ids[id] || null; }, mine = (id) => String(id).startsWith("b:");
    return {
        templatesFor(std, levels = [1, 2, 3]) { const l = fresh.templatesFor(std); return l.length ? fresh.templatesFor(std, levels) : of(std).filter((t) => levels.includes(t.lvl)); },
        template: (id) => (mine(id) ? find(id) : fresh.template(id)),
        build(id, seed) { if (!mine(id)) return fresh.build(id, seed); const t = find(id); return t ? Object.assign({}, t.p, { ch: mix(t.p.ch, rng(id + "|" + seed)), st: t.p.st.slice(), al: [], how: { typed: false }, same: true }) : null; },
        isPic: (id) => !mine(id) && fresh.isPic(id),
    };
}
/** now, old: standards. The bank file for what they are on now always loads; one for earlier work only when nothing else could be asked. A file that doesn't load is left out when something else they are on now can still be asked; otherwise this fails, and the game says so. */
export async function bankFor(now, old) {
    const fresh = await import("./freshAll.js?v=4"), bare = (l) => (l || []).filter((s) => fileOf(s) >= 0 && !fresh.templatesFor(s).length);
    const any = (now || []).concat(old || []).some((s) => fresh.templatesFor(s).length), want = bare(now).concat(any || (now || []).length ? [] : bare(old));
    try { await Promise.all([...new Set(want.map(fileOf))].filter((i) => !got[i]).map(async (i) => { got[i] = (await FILES[i][1]()).default.items; })); }
    catch (e) { if (!(now || []).some((s) => fresh.templatesFor(s).length)) throw e; }
    return withBank(fresh, Object.values(got).flat());
}
