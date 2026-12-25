/* ==========================================
   Anchor Board — the questions an Arcade game asks a student playing alone (Dec 23 2026). Rules only, no page.
   Fresh numbers on the class's standards, now and before, from the same problem templates as The Climb (js/freshAll.js), at the student's
   own level on each (js/climbCore.js: two right in a row moves up, two misses eases down). Shaped like Live Arena's: { q, a, al, ch, f, c }.
   A set the teacher typed or picked can be handed in instead (sets): those questions are asked as they are.
========================================== */
import { climbStep, cleanCl, answerKind, okStd } from "./climbCore.js?v=3";

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const money = (t) => String(t == null ? "" : t).replace(/§/g, "$");
const numText = (n) => (n.d === 1 ? String(n.n) : n.n + "/" + n.d), dec = (n) => { const v = n.n / n.d, s = String(Math.round(v * 1e6) / 1e6); return Math.abs(+s - v) < 1e-9 ? s : ""; };
/** One built problem as a Live Arena question. A plain number is typed; anything else keeps its choices. "x = ?" goes on its own line: after a space, "= −2x − 27 x = ?" reads as 27x. */
export function asLive(p) {
    const how = p.how || answerKind(p), q = { q: money(p.q), c: p.std, a: money(p.a), al: (p.al || []).map(money), ch: null, f: "" };
    if (!how.typed) { q.ch = p.ch.map(money); q.f = "mc"; return q; }
    const u = how.unit.trim(), a = numText(how.num), d = dec(how.num); q.al = [a, ...(d && d !== a ? [d] : []), ...q.al, ...(u ? [a + " " + u, a + u] : [])];   // a stays the way the problem writes it, for "The answer"
    if (how.num.d !== 1 && (!d || /\{/.test(q.a))) q.f = "frac"; const tell = (how.pre && how.pre !== "$" ? how.pre + "?" : "") + (u ? " (in " + (u === "%" ? "percent" : u) + ")" : ""); if (tell && !(u && q.q.includes(u) && !how.pre)) q.q += "\n" + tell.trim(); return q;
}
/**
 * o: { now, old (standards), cl (their record), bank (js/freshAll.js), seed, n (24), sets (a teacher's own questions, instead) }. Null when there is nothing to ask.
 * -> { qs, std(i), item(i) -> the problem itself, with how it is answered (js/hubBoards.js), next(i) -> a new question in place i (the same standard, new numbers) or null, mark(i, ok, day) -> [standard, level, 1 or 0] for the save, or null }
 */
export function makeQs(o) {
    if (Array.isArray(o.sets) && o.sets.length) return { qs: o.sets.slice(), std: () => "", next: () => null, mark: () => null };
    const rand = rng(o.seed), n = o.n || 24, has = (l) => [...new Set(l || [])].filter((s) => okStd(s) && o.bank.templatesFor(s).length), now = has(o.now), old = has(o.old).filter((s) => !now.includes(s)), cl = cleanCl(o.cl), used = {};
    const A = now.length ? now : old, B = now.length ? old : []; if (!A.length) return null; const at = [], items = []; let turn = 0;
    function make(std) {
        const lv = (cl[std] || {}).lv || 1, far = (t) => Math.abs(t.lvl - lv) + (t.lvl > lv ? 0.5 : 0), all = o.bank.templatesFor(std).map((t) => [t, (used[t.id] || 0) * (t.same ? 10 : 1.5) + far(t) + rand() * 0.4]).sort((x, y) => x[1] - y[1]);
        for (const [t] of all) for (let k = 0; k < 4; k++) { const p = o.bank.build(t.id, o.seed + "-" + turn++ + "-" + k); if (p && Array.isArray(p.ch) && p.ch.includes(p.a)) { used[t.id] = (used[t.id] || 0) + 1; return p; } }
        return null;
    }
    const off = [Math.floor(rand() * A.length), Math.floor(rand() * Math.max(1, B.length))];
    for (let i = 0, a = 0, b = 0; i < n; i++) { const std = B.length && i % 5 >= 3 ? B[(off[1] + b++) % B.length] : A[(off[0] + a++) % A.length], p = make(std); if (p) { items.push(p); at.push(std); } }   // 3 on what they're learning, then 2 from before
    if (!items.length) return null;
    return {
        qs: items.map(asLive), std: (i) => at[i] || "", item: (i) => (items[i] ? Object.assign({}, items[i], { how: items[i].how || answerKind(items[i]) }) : null),
        next(i) { const p = make(at[i]); if (!p) return null; items[i] = p; return asLive(p); },
        mark(i, ok, day) { const p = items[i]; if (!p) return null; cl[p.std] = climbStep(cl[p.std], p.lvl, ok ? 1 : 0, day); return [p.std, p.lvl, ok ? 1 : 0]; },
    };
}
