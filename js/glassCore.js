/* ==========================================
   Anchor Board — Harbor Glass, the rules only (no page, no database). Dec 23 2026.
   A drawing game for any question set. Students draw a stained glass window freehand. Each right answer lets them pick one of
   three powers: a move that repeats what they drew (this window), or a new color or brush (kept all game). It also heats the
   kiln; when it is hot enough they fire the window, it lights up, and a new pane is waiting.

   The questions, streaks, missed questions, the list a save carries and the hidden answers are Wickwood's (js/wickCore.js),
   used as they are. Few saves: the Chromebook plays on its own and sends its list when a window is fired. The Remote
   (js/arenaLive.js) runs the same list through this file and works every point out again.
   Points come from answers and from firing. How a drawing looks, or how much of it there is, never changes the score.
   Nobody else sees a window until the teacher puts it up.
   Tested by tools/arena/glass.test.mjs.
========================================== */
import * as K from "./wickCore.js?v=5";
import { rnd } from "./arenaCore.js?v=7";
import * as A from "./glassArt.js?v=1";
export { hide, show, nowQ, pack, unpack, answersBy, answersIn, LOOK_S, COOL_S } from "./wickCore.js?v=5";

export const RIGHT = 10, AGAIN = 4, FIRE = 20, EXTRA = 5;   // points: a right answer, one they had missed before, a fired window, a spare pick once everything is won
export const HOT = [2, 3, 4], HOT_FIRST = 3;                // right answers to fire a window: what the teacher can pick, and where it starts
export const bonusOf = (st) => 2 * K.bonusOf(st);           // 3 in a row +2, 6 in a row +4, 10 in a row +6
export const worth = (st) => RIGHT + bonusOf(st + 1);

/** need: right answers to fire a window. ht: heat so far. of: the three powers on offer (null: none waiting). ow: picks waiting. mv: this window's moves. got: colors and brushes won. */
export function fresh(nq, seed, need) { return Object.assign(K.fresh(nq, seed), { need: HOT.includes(need) ? need : HOT_FIRST, ht: 0, of: null, ow: 0, mv: [], got: [], wn: 0 }); }
const rngOf = (s) => ({ get r() { return s.r32; }, set r(v) { s.r32 = v; } });
const rareOf = (k) => !!(A.MOVES[k] || A.KEEPS[k]).rare;
/** Three powers to pick from: always a move and always something to keep while there are any. A streak brings a rare one. */
function offer(s) {
    if (s.of || s.ow < 1) return; const o = rngOf(s), hot = s.st >= 3;
    const pull = (l) => { const w = l.map((k) => (rareOf(k) ? (hot ? 3 : 0.35) : 1)); let x = rnd(o) * w.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) { x -= w[i]; if (x <= 0) return l.splice(i, 1)[0]; } return l.pop(); };
    const mv = s.mv.length < A.MOVES_MAX ? A.MOVE_KEYS.filter((k) => !s.mv.includes(k)) : [], kp = A.KEEP_KEYS.filter((k) => !s.got.includes(k)), out = [];
    if (mv.length) out.push(pull(mv)); if (kp.length) out.push(pull(kp)); while (out.length < 3 && (mv.length || kp.length)) out.push(pull(!kp.length || (mv.length && rnd(o) < 0.6) ? mv : kp));
    if (!out.length) { s.sc += EXTRA * s.ow; s.ow = 0; } else s.of = out;   // nothing left to win: a few points instead
}
/** Can this be fired? Null when it can, else why not. a: the window read back from its text. */
export function cantFire(s, a) {
    if (s.ht < s.need) return "cold"; if (!a) return "bad"; if (A.inkOf(a) < A.INK_MIN) return "empty";
    return a.moves.every((k) => s.mv.includes(k)) && A.needs(a).every((k) => s.got.includes(k)) ? null : "bad";
}
/**
 * One thing that happened, applied to s (changed in place). Null when it can't happen, else what came of it:
 *   ["a", q, text]   an answer                              { k: "a", ok, q, add (points) }
 *   ["c", i]         a power picked from the three          { k: "c", key }
 *   ["f", window]    the window fired (js/glassArt.js text) { k: "f", art, n }
 */
export function apply(s, ev, qs) {
    if (!Array.isArray(ev)) return null; const [k, x] = ev;
    if (k === "a") {
        const r = K.apply(s, ev, qs); if (!r) return null; s.sp = 0;   // Wickwood's sparks aren't used here
        if (r.ok) { r.add = r.again ? AGAIN : RIGHT + bonusOf(s.st); s.sc += r.add; s.ht++; s.ow++; offer(s); } return r;
    }
    if (k === "c") {
        const key = s.of && Number.isInteger(x) ? s.of[x] : null; if (!key) return null;
        s.en++; s.ow--; s.of = null; if (A.MOVES[key]) s.mv.push(key); else s.got.push(key); offer(s); return { k, key };
    }
    if (k === "f") {
        if (cantFire(s, A.read(x))) return null;
        s.en++; s.ht -= s.need; s.wn++; s.sc += FIRE; s.mv = []; s.of = null; offer(s); return { k, art: x, n: s.wn };
    }
    return null;
}
/** The Remote: apply what s hasn't had yet (the same as Wickwood's, with this game's rules). */
export function catchUp(s, t, qs, each) {
    const u = K.unpack(t); if (!u || u.from > s.en || +t.n < s.en) return false;
    for (let i = s.en - u.from; i < u.list.length; i++) { const r = apply(s, u.list[i], qs); if (!r) return false; if (each) each(r); }
    return true;
}

/* ---------- the class ---------- */
/** How many windows light the whole harbor: about one for every 4 minutes a student plays. */
export const goalFor = (players, mins) => Math.max(3, Math.round((Math.max(1, players) * Math.max(3, Math.min(30, +mins || 10))) / 4));
export const LAMPS = 10;
export const litOf = (total, goal) => Math.max(0, Math.min(LAMPS, Math.floor((LAMPS * total) / Math.max(1, goal) + 1e-9)));
