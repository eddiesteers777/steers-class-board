/* ==========================================
   Anchor Board — one stop on My Path: the questions that light a lamp (Dec 22 2026). Pure (tools/hub/path-stop.test.mjs).

   An island has three lamps: Warm-up, On level and Stretch (the bank's levels 1, 2 and 3). A lamp takes three right answers,
   and one stop is at most eight questions. Nothing is ever taken away: a miss shows how, step by step, and the next question
   is the same kind with new numbers. If the lamp isn't lit after eight, the page says what to look at first, and it can be
   tried again right away. No clock. A plain number is typed, so there is nothing to click through; the rest keep their choices.
   Lighting a harder lamp lights the easier ones too, so a student who already knows it can start there.

   Fresh numbers come from js/freshAll.js. A few standards have none there; those use the problems in data/stdbank.
   A finished stop goes in the Arcade's waiting list as one round { g: "path", q: [[standard, level, 1 or 0], ...] } and is
   saved with everything else in one save. The server (functions-hub/core.js lampsAfter) works out the lamps from that list.
========================================== */
import { answerKind, climbRight } from "./climbCore.js?v=3";

export const NEED = 3, MOST = 8;
export const LEVEL = { 1: "Warm-up", 2: "On level", 3: "Stretch" };
/** Which lamp to try first: the next one; someone already doing well in class starts at On level. */
export const startAt = (st, lamps) => (lamps >= 3 ? 3 : lamps > 0 ? lamps + 1 : st === "developing" || st === "secure" ? 2 : 1);

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mix = (list, rand) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** The bank's problems for one standard and level, the way the fresh ones look: with choices, the ones with worked steps first. */
export function fromBank(list, code, lvl) {
    const l = (list || []).filter((x) => x && x.std === code && x.lvl === lvl && Array.isArray(x.choices) && x.choices.length > 2 && x.choices.includes(x.a) && new Set(x.choices).size === x.choices.length);
    return l.sort((a, b) => (b.steps && b.steps.length ? 1 : 0) - (a.steps && a.steps.length ? 1 : 0)).map((x) => ({ t: "b:" + x.id, std: code, lvl, q: x.q, a: x.a, ch: x.choices, st: (x.steps || []).slice() }));
}
/** Does this lamp have questions? bank: js/freshAll.js. list: data/stdbank problems, when they are loaded. */
export const freshOn = (bank, code, lvl) => bank.templatesFor(code).filter((t) => t.lvl === lvl);

/** Start a stop. o: { code, lvl, seed, bank, list }. null when there is nothing to ask. */
export function newStop(o) {
    const s = { code: o.code, lvl: o.lvl, seed: o.seed >>> 0, i: 0, sparks: 0, log: [], used: [], again: "", item: null, last: null, over: "" };
    s.item = ask(s, o.bank, o.list); return s.item ? s : null;
}
function ask(s, bank, list) {
    const rand = rng(s.seed + 7919 * (s.i + 1)), fresh = freshOn(bank, s.code, s.lvl), times = (id) => s.used.filter((x) => x === id).length;
    const wrap = (p) => Object.assign({}, p, { how: p.how || answerKind(p), back: !!s.again, ch: p.ch });
    if (fresh.length) {
        const order = s.again ? [s.again].concat(mix(fresh, rand).map((t) => t.id)) : mix(fresh, rand).sort((a, b) => times(a.id) - times(b.id)).map((t) => t.id);
        for (const id of order) for (let k = 0; k < 6; k++) { const p = bank.build(id, s.seed + "-" + s.i + "-" + k); if (p && Array.isArray(p.ch) && p.ch.includes(p.a) && !(s.asked || []).includes(p.q)) { s.asked = (s.asked || []).concat([p.q]); return wrap(p); } }
        return null;
    }
    const l = fromBank(list, s.code, s.lvl), best = l.filter((x) => x.st.length && !s.used.includes(x.t)), rest = l.filter((x) => !s.used.includes(x.t)), p = (best.length ? mix(best, rand) : mix(rest, rand))[0];
    return p ? Object.assign(wrap(p), { ch: mix(p.ch, rand), back: false }) : null;
}
export const right = (s, given) => climbRight(s.item, given);
/** Answer the question on screen: the stop after it. over: "lit" when that lights the lamp, "rest" after the last question. */
export function answerStop(s, given) {
    const ok = right(s, given), log = s.log.concat([[s.code, s.lvl, ok ? 1 : 0]]), sparks = s.sparks + (ok ? 1 : 0);
    return Object.assign({}, s, { log, sparks, used: s.used.concat([s.item.t]), again: ok ? "" : s.item.t, last: { ok, given }, over: sparks >= NEED ? "lit" : log.length >= MOST ? "rest" : "" });
}
/** The next question, or null when there are no more to ask. */
export function nextAsk(s, bank, list) { const n = Object.assign({}, s, { i: s.i + 1, last: null }); n.item = ask(n, bank, list); return n.item ? n : null; }
/** What is kept and sent, once. */
export function stopRound(s) {
    let st = 0, cur = 0; s.log.forEach((x) => { cur = x[2] ? cur + 1 : 0; st = Math.max(st, cur); }); const r = s.log.filter((x) => x[2]).length;
    return { g: "path", n: s.log.length, r, st, hi: r, q: s.log.map((x) => x.slice()) };
}
/* ---------- the lamps, from finished rounds (the same code as functions-hub/core.js; the test checks that they agree) ---------- */
const CODE = /^[78]\.\d{1,2}$/;
export function cleanLamps(l) { const out = {}; Object.entries(l && typeof l === "object" && !Array.isArray(l) ? l : {}).filter(([k, v]) => CODE.test(k) && [1, 2, 3].includes(v)).slice(0, 60).forEach(([k, v]) => { out[k] = v; }); return out; }
/** The lamps after one round's list: three right at a level lights that lamp and the ones under it. */
export function lampsAfter(l0, q) {
    const l = cleanLamps(l0), n = {}; (Array.isArray(q) ? q : []).forEach((x) => { if (Array.isArray(x) && CODE.test(x[0]) && [1, 2, 3].includes(x[1]) && x[2] === 1) { const k = x[0] + "|" + x[1]; n[k] = (n[k] || 0) + 1; } });
    Object.entries(n).forEach(([k, c]) => { const [code, lvl] = k.split("|"); if (c >= 3 && (l[code] || Object.keys(l).length < 60)) l[code] = Math.max(l[code] || 0, +lvl); });
    return l;
}
