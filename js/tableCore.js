/* ==========================================
   Anchor Board — a game at the Game Table, the state only (no page, no network). Dec 24 2026.
   The rules of each game are js/tableGames.js. This is what goes round them: a right answer earns turns, a turn is one move, and the game is two
   short texts, one for each player, that any page can play through to get the same board.

     A right answer earns PER turns, at most BANK in hand. Each move uses one (drawing a card is free).
     Three right in a row earn a Hint: the move the computer would make.
     Alone, against the computer: no clock at all. Against a classmate: answer while they think, and SECS to move once you hold a turn.
     Nothing is ever taken away for a miss.
   The questions, streaks and missed questions are Wickwood's (js/wickCore.js), used as they are.

   s: { g the game, lv (1 to 3, or 0 against a classmate), sd, gm (which game of this visit), me (my seat), a, b (my moves and theirs), tu turns, ht hints,
        ov null or { win: 1 me, 0 them, -1 nobody, why }, wn wins in a row, bw the most, ct [won, lost, drawn], pl moves I made }
   Tested by tools/arena/table.test.mjs.
========================================== */
import * as K from "./wickCore.js?v=6";
import { GAMES, dice } from "./tableGames.js?v=1";
export { hide, show, nowQ, pack, unpack, answersBy, answersIn, LOOK_S, COOL_S } from "./wickCore.js?v=6";
export { GAMES, dice };

export const PER = 2, BANK = 6, START = 2, HINTS = 3, HINT_EVERY = 3;
export const SECS = 60, THINK_SECS = 150, GONE_SECS = 260;      // against a classmate: to move, to earn a turn and move, and how long with no word means they are gone
export const TEXT = 240;                                        // the most a player's moves can take (functions-hub/core.js side)
export const LEVELS = [null, { k: "easy", t: "Easy", d: "A friendly game. It makes mistakes." }, { k: "medium", t: "Medium", d: "It looks a couple of moves ahead." }, { k: "hard", t: "Hard", d: "It plans ahead and punishes mistakes." }];
export const WIN = 100, DRAW = 50;                              // what a finished game against a classmate scores, so the room can rank it
export const bonusOf = (st) => (st > 0 && st % HINT_EVERY === 0 ? 1 : 0);

const A63 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_";
export const write = (i, w) => (w === 2 ? A63[Math.floor(i / 63)] + A63[i % 63] : A63[i]);
const read = (t) => [...t].reduce((n, c) => n * 63 + A63.indexOf(c), 0);

/** o: { g, lv, me, foe }. me: my seat, when it is already settled (a room); alone, seats change every game. */
export function fresh(nq, seed, o) { const x = o || {}; return Object.assign(K.fresh(nq, seed), { g: x.g, lv: +x.lv || 0, sd: seed >>> 0, gm: 0, me: x.me === 1 ? 1 : 0, a: "", b: "", tu: START, ht: 0, ov: null, wn: 0, bw: 0, ct: [0, 0, 0], pl: 0 }); }
/** Which seat each player has in a room: everyone's page works out the same one. */
export const seatOf = (nm, all, sd) => { const l = [...new Set(all)].sort(); return (Math.max(0, l.indexOf(nm)) + (sd % 2)) % 2; };

let kept = null;
/** The board as it stands: { pos, plies: [{ seat, i, m, pos (after) }], over, start }. Works through both texts, whoever's turn it is each time. */
export function game(s) {
    const G = GAMES[s.g], id = s.g + s.sd + "|" + s.gm + "|" + s.me; let k = kept && kept.id === id && s.a.startsWith(kept.a) && s.b.startsWith(kept.b) ? kept : null;
    if (!k) { const p = G.start(((s.sd >>> 0) + s.gm * 7919) >>> 0); k = { id, start: p, pos: p, plies: [], ia: 0, ib: 0, over: null, bad: false }; }
    k.a = s.a; k.b = s.b; const w = G.w;
    while (!k.over && !k.bad) {
        const mine = k.pos.turn === s.me, t = mine ? s.a : s.b, at = mine ? k.ia : k.ib, x = t.slice(at, at + w); if (x.length < w) break;
        const l = G.moves(k.pos), i = read(x), m = l[i]; if (!m && m !== 0) { k.bad = true; break; }
        const seat = k.pos.turn; k.pos = G.play(k.pos, m); k.plies.push({ seat, i, m, pos: k.pos }); if (mine) k.ia += w; else k.ib += w; k.over = G.over(k.pos);
    }
    kept = k; return k;
}
export const myTurn = (s) => !s.ov && game(s).pos.turn === s.me;
/** A move that uses no turn: drawing a card, or passing when nothing can be done. */
export const free = (m) => !!(m && (m.d || m.x));
const settle = (s, o) => { s.ov = { win: o.win < 0 ? -1 : o.win === s.me ? 1 : 0, why: o.why }; const n = s.ov.win; s.ct[n === 1 ? 0 : n === 0 ? 1 : 2]++; if (n === 1) { s.wn++; s.bw = Math.max(s.bw, s.wn); } else if (n === 0) s.wn = 0; return s.ov; };

/**
 * One thing that happened, applied to s (changed in place). Null when it can't happen.
 *   ["a", q, text]  an answer                                  { k: "a", ok, q, tu: turns, hint }
 *   ["t", i, auto]  my move (its place in moves). auto: time ran out, so the page picked it    { k: "t", m, over }
 *   ["c", i]        the computer's move                        { k: "c", m, over }
 *   ["o", text]     everything my classmate has moved          { k: "o", n: how many new, over }
 *   ["h"]           a hint used                                { k: "h", i: the move }
 *   ["n"]           another game against the computer          { k: "n" }
 *   ["e", what]     it ends here: "time", "left" (they went), "away" (I was gone, and the room already gave it to them)   { k: "e", over }
 */
export function apply(s, ev, qs) {
    if (!Array.isArray(ev)) return null; const [k, x, y] = ev;
    if (k === "a") { const r = K.apply(s, ev, qs); if (!r) return null; s.sp = 0; if (r.ok) { const had = s.tu; s.tu = Math.min(BANK, s.tu + (r.again ? 1 : PER)); r.tu = s.tu - had; r.hint = !r.again && bonusOf(s.st) && s.ht < HINTS ? 1 : 0; s.ht += r.hint; } return r; }
    if (k === "n") { if (!s.ov || !s.lv) return null; s.en++; s.gm++; s.me = 1 - s.me; s.a = s.b = ""; s.ov = null; s.tu = Math.max(1, s.tu); return { k }; }
    if (s.ov) return null; const G = GAMES[s.g], g = game(s);
    if (k === "t") {
        const m = g.pos.turn === s.me && Number.isInteger(x) ? G.moves(g.pos)[x] : null; if ((!m && m !== 0) || (!y && !free(m) && s.tu < 1) || s.a.length + G.w > TEXT) return null;
        s.en++; s.a += write(x, G.w); if (!y && !free(m)) s.tu--; s.pl++; const o = game(s).over; if (o) settle(s, o); return { k, m, over: s.ov };
    }
    if (k === "c") { const m = s.lv && g.pos.turn !== s.me && Number.isInteger(x) ? G.moves(g.pos)[x] : null; if (!m && m !== 0) return null; s.en++; s.b += write(x, G.w); const o = game(s).over; if (o) settle(s, o); return { k, m, over: s.ov }; }
    if (k === "o") { const t = String(x || ""); if (s.lv || t.length <= s.b.length || !t.startsWith(s.b)) return null; const n = g.plies.length; s.en++; s.b = t; const q = game(s); if (q.over) settle(s, q.over); return { k, n: q.plies.length - n, over: s.ov }; }
    if (k === "h") { if (s.ht < 1 || g.pos.turn !== s.me) return null; s.en++; s.ht--; return { k, i: G.think(g.pos, 3, dice(s.en + s.sd), 500) }; }
    if (k === "e") {
        if (x === "left") return s.en++, { k, over: settle(s, { win: s.me, why: "They left the game" }) };
        if (x === "away") return s.en++, { k, over: settle(s, { win: 1 - s.me, why: "You were away too long" }) };
        const a = G.lead(g.pos, s.me), b = G.lead(g.pos, 1 - s.me); s.en++; return { k, over: settle(s, { win: a === b ? -1 : a > b ? s.me : 1 - s.me, why: s.g === "eights" ? "Time ran out. Fewer cards wins" : s.g === "four" ? "Time ran out" : "Time ran out. More pieces on the board wins" }) };
    }
    return null;
}
/** The computer's move, by its place in moves. Different every game. */
export const answer = (s, ms) => { const p = game(s).pos; return GAMES[s.g].think(p, s.lv, dice((s.sd + s.gm * 31 + s.b.length * 7 + s.a.length * 13) >>> 0), ms); };
/** What it scores: alone, the most wins in a row. Against a classmate, how it came out. */
export const score = (s) => (s.lv ? s.bw : !s.ov ? 0 : s.ov.win === 1 ? WIN : s.ov.win < 0 ? DRAW : 0);
export const theirs = (s) => (!s.ov ? 0 : s.ov.win === 1 ? 0 : s.ov.win < 0 ? DRAW : WIN);

/* ---------- moves in words ---------- */
const PIECE = ["", "Pawn", "Knight", "Bishop", "Rook", "Queen", "King"], RW = ["ace", "2", "3", "4", "5", "6", "7", "8", "9", "10", "jack", "queen", "king"], SW = ["clubs", "diamonds", "hearts", "spades"];
export const sqName = (q) => "abcdefgh"[q & 7] + (8 - (q >> 3)), cardName = (c) => RW[c % 13] + " of " + SW[Math.floor(c / 13)], suitName = (n) => SW[n];
/** p: the board before it. */
export function words(g, p, m) {
    if (g === "chess") return m.c ? "Castles " + (m.c === 1 ? "on the king's side" : "on the queen's side") : PIECE[Math.abs(p.b[m.f])] + (p.b[m.t] || m.e ? " takes " + PIECE[m.e ? 1 : Math.abs(p.b[m.t])].toLowerCase() + " on " : " to ") + sqName(m.t) + (m.p ? ", now a " + PIECE[m.p].toLowerCase() : "");
    if (g === "checkers") return m.x.length ? "Jumps " + (m.x.length === 1 ? "a piece" : m.x.length + " pieces") : "Moves a " + (Math.abs(p.b[m.f]) === 2 ? "king" : "piece");
    if (g === "four") return "Drops in column " + (m + 1);
    return m.d ? "Draws a card" : m.x ? "Passes" : "Plays the " + cardName(m.c) + (m.s != null ? " and names " + SW[m.s] : "");
}
