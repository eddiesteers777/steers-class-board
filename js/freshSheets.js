/* ==========================================
   Anchor Board — Fresh numbers on printed worksheets (Phase 3, Dec 4, 2026). Pure: no page, no store.
   A printed set has a reprint code (like "4K7-219"). Each copy in the set (Version A, B, C, D, or one student) builds its
   problems from the code and its own label, so the same code always rebuilds the very same sheets and keys.
   Every copy gets the same slots (a template and a number), in the same order: each slot's problem must fit the style and
   have an answer no other problem on that copy has, in every copy, or the slot is left out of all of them. With the same
   layout seed, the style then picks the same slots in the same places, so versions keep the problem types and their order
   and only the numbers change. Templates are code (js/fresh.js; pictures js/freshPics.js); nothing here is stored. Tests: tools/fresh/sheets.test.mjs.
========================================== */
import * as TEXT from "./fresh.js?v=2";
import * as PICS from "./freshPics.js?v=1";   // Phase 5 (Dec 4): picture templates, for Graph Gallery only (o.pics)
const kit = (pics) => (pics ? { templatesFor: PICS.templatesFor, has: PICS.hasPics, build: PICS.build } : { templatesFor: TEXT.templatesFor, has: TEXT.hasFresh, build: TEXT.build });

const LV = { sub: [1, 2], mixed: [1, 2, 3], stretch: [1, 2, 3] };   // the levels each Level choice can put on a sheet
const norm = (a) => String(a == null ? "" : a).replace(/[−–]/g, "-").replace(/\s+/g, "").replace(/\.$/, "").toLowerCase();
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

/* ---------- reprint codes ---------- */
const ABC = "ACDEFGHJKMNPQRTUVWXY34679";   // no 0/O, 1/I/L, 2/Z, 5/S, 8/B: easy to read back off paper
/** A new code like "4K7-219". rand: () => [0, 1). */
export function makeCode(rand = Math.random) {
    let s = ""; for (let i = 0; i < 3; i++) s += ABC[Math.floor(rand() * ABC.length)];
    return s + "-" + String(100 + Math.floor(rand() * 900));
}
/** A typed code in its printed form ("4k7 219" -> "4K7-219"), or "" if it is not one. */
export function cleanCode(t) {
    const s = String(t || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    return /^[A-Z0-9]{3}[0-9]{3}$/.test(s) && [...s.slice(0, 3)].every((c) => ABC.includes(c)) ? s.slice(0, 3) + "-" + s.slice(3) : "";
}
/** The layout seed for every copy in a set (the style's shuffles), from the code (and a try number, see freshBuild). */
export const layoutSeed = (code, n = 0) => hash("layout|" + code + (n ? "|" + n : "")) || 1;

/** The chosen standards that have fresh-number templates (pics: picture templates, for Graph Gallery). */
export const freshCodes = (codes, pics = false) => (codes || []).filter((c) => kit(pics).has(c));

/* ---------- names ---------- */
/** A period's roster ("Ava R.") as copies: the label that seeds the numbers is the roster entry; the name printed is the
    first name only, with the last initial only when two students in the period share a first name. */
export function nameCopies(roster) {
    const list = (roster || []).map((n) => String(n || "").trim()).filter(Boolean);
    const first = (n) => n.split(/\s+/)[0];
    const count = {}; list.forEach((n) => { const f = first(n).toLowerCase(); count[f] = (count[f] || 0) + 1; });
    return list.map((n) => {
        const f = first(n), ini = (n.split(/\s+/)[1] || "").replace(/[^A-Za-z]/g, "").slice(0, 1).toUpperCase();
        return { seed: n, show: count[f.toLowerCase()] > 1 && ini ? f + " " + ini + "." : f };
    });
}
/** Versions: 1 gives one sheet (label A, no version letter printed), 2-4 give A, B, C, D. */
export const versionCopies = (n) => ["A", "B", "C", "D"].slice(0, Math.max(1, Math.min(4, n | 0))).map((v) => ({ seed: v, show: n > 1 ? "Version " + v : "" }));

/* ---------- the problems ---------- */
const asItem = (p, tid, j) => ({ id: tid + "#" + j, std: p.std, q: p.q, a: p.a, lvl: p.lvl, choices: p.ch, steps: p.st, t: tid, fresh: true });

/**
 * Fresh problems for every copy in a set.
 * o: { codes (chosen standards), levels ("sub" | "mixed" | "stretch"), code (reprint code), copies ([{ seed }]), fit (item => bool, the style's test),
 *      need (how many problems the style needs), cross (true for a maze: see clear), pics (true: picture templates, js/freshPics.js) }
 * Returns { pools: [items for copy 0, copy 1, ...], slots: ["7.5.g03#0", ...], dropped: n, templates: n }.
 */
export function freshSet(o) {
    const lv = LV[o.levels] || LV.sub, fit = o.fit || (() => true), copies = o.copies && o.copies.length ? o.copies : [{ seed: "A" }];
    const { templatesFor, build } = kit(o.pics), temps = freshCodes(o.codes, o.pics).flatMap((c) => templatesFor(c, lv));
    const want = Math.max(40, 3 * (o.need || 0));   // about 40 slots (a maze needs more), 2 to 12 per template
    const K = Math.max(2, Math.min(12, Math.ceil(want / Math.max(1, temps.length))));
    const pools = copies.map(() => []), seen = copies.map(() => new Set()), wrong = copies.map(() => new Set()), slots = [];
    const wrongsOf = (it) => (it.choices || []).map(norm).filter((w) => w && w !== norm(it.a));
    // cross: no problem's answer is another problem's wrong choice (a maze's wrong boxes show wrong choices, so a dead-end
    // problem's answer must never be one; then a maze never has to skip a problem and every copy lines up)
    const clear = (c, it) => !o.cross || (!wrong[c].has(norm(it.a)) && !wrongsOf(it).some((w) => seen[c].has(w)));
    let dropped = 0;
    for (let j = 0; j < K; j++) {
        for (const t of temps) {
            const got = [];
            for (let c = 0; c < copies.length; c++) {
                let hit = null;
                for (let a = 0; a < 16 && !hit; a++) {
                    const p = build(t.id, o.code + "|" + copies[c].seed + "|" + j + "|" + a);
                    if (!p) continue;
                    const it = asItem(p, t.id, j), k = norm(it.a);
                    if (k && !seen[c].has(k) && fit(it) && clear(c, it)) hit = it;
                }
                if (!hit) break;
                got.push(hit);
            }
            if (got.length < copies.length) { dropped++; continue; }
            got.forEach((it, c) => { pools[c].push(it); seen[c].add(norm(it.a)); wrongsOf(it).forEach((w) => wrong[c].add(w)); });
            slots.push(t.id + "#" + j);
        }
    }
    return { pools, slots, dropped, templates: temps.length };
}

/**
 * A whole printed set: fresh problems for every copy, built by the style, lined up so every copy has the same problem
 * slots in the same places. A style can still skip a problem in one copy (say a maze's wrong box happens to show a
 * dead-end problem's answer), so on a mismatch the next try draws new numbers and a new layout. The tries are fixed,
 * so a code always rebuilds the very same set.
 * o: freshSet's o plus make(items, layoutSeed) -> a built sheet ({ used } or { error }), and extra (bank items, for Both).
 * Returns { builds, pools, tries } or { error }.
 */
export function freshBuild(o, tries = 30) {
    const sig = (b) => b.used.map((x) => x.id).join(",");
    let err = null, mismatch = false;
    for (let n = 0; n < tries; n++) {
        const code = n ? o.code + "~" + n : o.code, { pools } = freshSet(Object.assign({}, o, { code })), seed = layoutSeed(o.code, n), builds = [];
        let ok = true;
        for (const pool of pools) {
            const b = o.make((o.extra || []).concat(pool), seed);
            if (b.error) { err = err || b; ok = false; break; }
            if (builds.length && sig(b) !== sig(builds[0])) { ok = false; mismatch = true; break; }
            builds.push(b);
        }
        if (ok) return { builds, pools, tries: n + 1, numbers: code };
    }
    return mismatch || !err ? { error: "These copies could not be lined up with the same problems in the same places. Try New version, fewer copies, or Practice + Answer Bank." } : err;   // otherwise the style's own message says what is short
}
