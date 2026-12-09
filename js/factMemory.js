/* ==========================================
   Anchor Board — Fact Blitz memory (Eddie, Dec 8 2026: "ts-fsrs — spaced repetition for Fact Blitz, so each fact
   resurfaces based on that student's own memory instead of at random").

   Practice only. A Speed check stays a fair random deck, the same for everyone; this never touches it.

   Before: practice kept a "tough" list on the Chromebook (a missed fact +3, a slow one +1, a quick right one −1) and
   mixed those in at random. Now each fact a student has seen gets a memory card scheduled by FSRS (ts-fsrs, the
   scheduler Anki uses; js/vendor/ts-fsrs.js, MIT): a fact they miss comes back in about a minute, one they know cold
   comes back in days, and the gap grows each time they get it. Practice decks lead with the facts that are due.

   How a run grades each fact it showed (the worst try counts if a fact came up twice):
     missed -> Again, right but slow (over 4 s, the same "slow" as the run's score) -> Hard,
     right in 1.5 s or less every time -> Easy, otherwise -> Good.

   Kept on this Chromebook only, per student name, like the high score and the old tough list: no database reads or
   writes are added. A student on a different Chromebook starts a fresh memory (practice still works the same).
   Pure functions (no page, no storage) so tools/fluency/memory.test.mjs can test them.
========================================== */
import { fsrs, createEmptyCard, Rating, State } from "./vendor/ts-fsrs.js";
import { factsOf, rng } from "./factCore.js?v=1";

const F = fsrs({ enable_fuzz: false });
export const MAX_CARDS = 600;
export const SLOW_MS = 4000, QUICK_MS = 1500;

/* A card is kept small: { d due ms, s stability, df difficulty, sd scheduled days, ls learning step, r reps, l lapses,
   st state, lr last review ms }. */
function pack(c) {
    return { d: +c.due, s: round(c.stability), df: round(c.difficulty), sd: c.scheduled_days | 0, ls: c.learning_steps | 0,
        r: c.reps | 0, l: c.lapses | 0, st: c.state | 0, lr: c.last_review ? +c.last_review : 0 };
}
const round = (x) => Math.round((+x || 0) * 10000) / 10000;
function unpack(k, now) {
    if (!k || typeof k !== "object" || !isFinite(+k.d)) return createEmptyCard(new Date(now));
    return { due: new Date(+k.d), stability: +k.s || 0, difficulty: +k.df || 0, elapsed_days: 0, scheduled_days: +k.sd || 0,
        learning_steps: +k.ls || 0, reps: +k.r || 0, lapses: +k.l || 0, state: +k.st || 0, last_review: k.lr ? new Date(+k.lr) : undefined };
}

/** The grade a run gives each fact it showed: { <fact>: Rating }. items: parseLog(run.lg). */
export function gradesOf(items) {
    const g = {};
    (items || []).forEach((x) => {
        if (!x || !x.f) return;
        const r = !x.ok ? Rating.Again : x.ms > SLOW_MS ? Rating.Hard : x.ms <= QUICK_MS ? Rating.Easy : Rating.Good;
        g[x.f] = g[x.f] == null ? r : Math.min(g[x.f], r);
    });
    return g;
}

/** After a practice run: the student's memory with each shown fact rescheduled. mem: { <fact>: card }. */
export function review(memIn, items, now = Date.now()) {
    const mem = Object.assign({}, memIn || {}), g = gradesOf(items), at = new Date(now);
    Object.keys(g).forEach((f) => {
        try { mem[f] = pack(F.next(unpack(mem[f], now), at, g[f]).card); } catch (e) { /* a bad card: leave it */ }
    });
    return trim(mem);
}

/** Keep at most MAX_CARDS: the ones furthest from coming back go first (they are known best). */
export function trim(mem) {
    const keys = Object.keys(mem || {});
    if (keys.length <= MAX_CARDS) return mem;
    const out = {}; keys.sort((a, b) => mem[a].d - mem[b].d).slice(0, MAX_CARDS).forEach((k) => { out[k] = mem[k]; });
    return out;
}

/** Facts in this set that are due now, most overdue first. */
export function dueFacts(mem, set, top, now = Date.now()) {
    const inSet = new Set(factsOf(set, top));
    return Object.keys(mem || {}).filter((f) => inSet.has(f) && +mem[f].d <= now).sort((a, b) => mem[a].d - mem[b].d);
}

/** Facts a student is still learning (missed at least once and not yet solid), for the home screen. */
export const learning = (mem) => Object.keys(mem || {}).filter((f) => mem[f].st === State.Learning || mem[f].st === State.Relearning);

/**
 * A practice deck that leads with what is due: the first draws are the due facts (most overdue first), then one in
 * three draws keeps bringing them back while the rest of the deck stays the usual shuffle, so a run is never only the
 * hard facts. Never the same fact twice in a row.
 */
export function withMemory(dk, mem, set, top, seed, now = Date.now()) {
    const due = dueFacts(mem, set, top, now);
    if (!due.length || !dk.length) return dk;
    const out = dk.slice(), r = rng((seed ^ 0x2c1b3c6d) >>> 0), lead = Math.min(due.length, 6);
    let i = 0;
    for (; i < lead && i < out.length; i++) out[i] = due[i];
    for (let j = i + 1; j < out.length; j += 3) out[j] = due[Math.floor(r() * due.length)];
    for (let j = 1; j < out.length; j++) if (out[j] === out[j - 1]) out[j] = dk[j] !== out[j - 1] ? dk[j] : dk[(j + 1) % dk.length];
    return out;
}

/** First time on the new memory: the old tough list's facts become cards due now, so nothing a student was working on is lost. */
export function fromTough(tough, now = Date.now()) {
    const mem = {};
    Object.keys(tough || {}).forEach((f) => { const c = createEmptyCard(new Date(now)); mem[f] = pack(c); });
    return mem;
}
