/* ==========================================
   Anchor Board — the Game Table's rules (Dec 24 2026): chess, checkers, four in a row and Crazy Eights. Rules only: no page, no network.
   Asked for: "Let's rename that room and add real board games", then "think about the most popular board games ever or even card games
   actually". These four are old games anyone may use. No company's name, board or cards are copied.

   Each game: { n (name), w (letters one move takes in a game's text), start(seed) -> pos, moves(pos) -> every move the player to move has, always in
   the same order, play(pos, mv) -> a new pos, over(pos) -> null or { win: 0, 1 or -1 (nobody), why }, lead(pos, seat) -> how far ahead they are (time ran
   out: the higher one wins), think(pos, lv, rnd, ms) -> which move the computer picks (its place in moves) }.
   pos.turn: 0 or 1, whose move it is. Seat 0 moves first (white in chess, the dark side in checkers).
   A game is kept as two short texts, one for each player, each move by its place in moves(): js/tableCore.js puts them back together.
   Rules checked against: FIDE's laws (chess), English draughts (checkers), Bicycle's and the common two-player rules (Crazy Eights, 7 cards each).
   Tested by tools/arena/table.test.mjs.
========================================== */
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/** The best move by looking ahead. val(pos) is how good it is for seat 0. Goes one move deeper at a time until time is up. */
function search(G, pos, deep, ms, val, rnd, order) {
    const end = now() + ms, WIN = 1e6; let late = false, n = 0;
    const quick = G.fast || G.play;
    function go(p, d, a, b) {
        if (!(++n & 63) && now() > end) { late = true; return 0; }
        const l = G.moves(p), s = p.turn ? -1 : 1; if (G.done) { const r = G.done(p, l); if (r != null) return r === 0 ? 0 : s * r * (WIN + d); } if (!l.length) return -(WIN + d);
        if (d <= 0 && !(G.loud && G.loud(p, l) && d > -4)) return s * val(p);
        if (order) l.sort((x, y) => order(p, y) - order(p, x)); let best = -Infinity;
        for (const m of l) { const c = quick(p, m), v = c.turn === p.turn ? go(c, d - 1, a, b) : -go(c, d - 1, -b, -a); if (late) return 0; if (v > best) best = v; if (v > a) a = v; if (a >= b) break; }
        return best;
    }
    const l = G.moves(pos), ix = l.map((_, i) => i); let pick = ix[Math.floor(rnd() * ix.length)], rank = ix.slice().sort(() => rnd() - 0.5);
    for (let d = 1; d <= deep; d++) {
        const got = []; let a = -Infinity; for (const i of rank) { const c = quick(pos, l[i]), v = c.turn === pos.turn ? go(c, d - 1, a, Infinity) : -go(c, d - 1, -Infinity, -a + 0.01); if (late) break; got.push([v, i]); if (v > a) a = v; }
        if (late) break; got.sort((x, y) => y[0] - x[0]); pick = got[0][1]; rank = got.map((x) => x[1]); if (got[0][0] > WIN / 2) break;
    }
    return pick;
}
const any = (l, rnd) => Math.floor(rnd() * l.length);

/* ==========================================  chess  ==========================================
   b: 64 squares from a8 to h1. White is 1 to 6 (pawn, knight, bishop, rook, queen, king), black the same below zero. cr: who may still castle, ep: the square a pawn just
   passed, hm: moves since a pawn moved or something was taken, ks: the positions since then, for a draw by the same position three times. */
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, WORTH = [0, 1, 3, 3, 5, 9, 0];
const at = (r, c) => (r << 3) + c, HOP = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]], DIA = [[-1, -1], [-1, 1], [1, -1], [1, 1]], ORT = [[-1, 0], [0, -1], [0, 1], [1, 0]], ALL8 = DIA.concat(ORT);
/** Is square q attacked by seat s? */
function hits(b, q, s) {
    const r = q >> 3, c = q & 7, k = s ? -1 : 1, on = (y, x) => (y >= 0 && y < 8 && x >= 0 && x < 8 ? b[at(y, x)] : 0);
    if (on(r + k, c - 1) === k * P || on(r + k, c + 1) === k * P) return true;
    for (const [y, x] of HOP) if (on(r + y, c + x) === k * N) return true;
    for (const [y, x] of ALL8) if (on(r + y, c + x) === k * K) return true;
    for (const [D, a] of [[DIA, B], [ORT, R]]) for (const [y, x] of D) for (let i = r + y, j = c + x; i >= 0 && i < 8 && j >= 0 && j < 8; i += y, j += x) { const v = b[at(i, j)]; if (v) { if (v === k * a || v === k * Q) return true; break; } }
    return false;
}
const step = (p, m) => {   // the board after a move, with nothing kept for draws
    const b = p.b.slice(), v = b[m.f], s = p.turn, k = s ? -1 : 1, took = m.e ? -k * P : b[m.t]; b[m.f] = 0; b[m.t] = m.p ? k * m.p : v; if (m.e) b[m.t + 8 * k] = 0;
    if (m.c) { const r = m.f & 56; if (m.c === 1) { b[r + 7] = 0; b[r + 5] = k * R; } else { b[r] = 0; b[r + 3] = k * R; } }
    let cr = p.cr; if (cr) { for (const [q, bit] of [[60, 3], [63, 1], [56, 2], [4, 12], [7, 4], [0, 8]]) if (m.f === q || m.t === q) cr &= ~bit; }
    return { b, turn: 1 - s, cr, ep: v === k * P && Math.abs(m.t - m.f) === 16 ? (m.f + m.t) >> 1 : -1, hm: took || v === k * P ? 0 : p.hm + 1, took };
};
export const kingAt = (b, s) => b.indexOf(s ? -K : K);
export const inCheck = (p, s = p.turn) => hits(p.b, kingAt(p.b, s), 1 - s);
const keyOf = (p) => p.b.join("") + p.turn + "." + p.cr + "." + p.ep;
export const chess = {
    n: "Chess", w: 2,
    start() { const F = [R, N, B, Q, K, B, N, R], p = { b: [...F.map((x) => -x), ...Array(8).fill(-P), ...Array(32).fill(0), ...Array(8).fill(P), ...F], turn: 0, cr: 15, ep: -1, hm: 0, took: 0 }; p.ks = [keyOf(p)]; return p; },
    moves(p) {
        const { b, turn: s } = p, k = s ? -1 : 1, out = [], mine = (v) => v * k > 0, foe = (v) => v * k < 0, add = (f, t, x) => out.push(Object.assign({ f, t }, x));
        for (let f = 0; f < 64; f++) {
            const v = b[f] * k; if (v <= 0) continue; const r = f >> 3, c = f & 7;
            if (v === P) {
                const y = r - k, up = (t, x) => { if (y === 0 || y === 7) for (const q of [Q, R, B, N]) add(f, t, { p: q }); else add(f, t, x); };
                if (!b[at(y, c)]) { up(at(y, c)); if (r === (s ? 1 : 6) && !b[at(y - k, c)]) add(f, at(y - k, c)); }
                for (const x of [c - 1, c + 1]) if (x >= 0 && x < 8) { const t = at(y, x); if (foe(b[t])) up(t); else if (t === p.ep) add(f, t, { e: 1 }); }
            } else if (v === N || v === K) {
                for (const [y, x] of v === N ? HOP : ALL8) { const i = r + y, j = c + x; if (i >= 0 && i < 8 && j >= 0 && j < 8 && !mine(b[at(i, j)])) add(f, at(i, j)); }
                if (v === K && f === (s ? 4 : 60) && p.cr & (s ? 12 : 3) && !hits(b, f, 1 - s)) {
                    if (p.cr & (s ? 4 : 1) && !b[f + 1] && !b[f + 2] && b[f + 3] === k * R && !hits(b, f + 1, 1 - s)) add(f, f + 2, { c: 1 });
                    if (p.cr & (s ? 8 : 2) && !b[f - 1] && !b[f - 2] && !b[f - 3] && b[f - 4] === k * R && !hits(b, f - 1, 1 - s)) add(f, f - 2, { c: 2 });
                }
            } else for (const [y, x] of v === B ? DIA : v === R ? ORT : ALL8) for (let i = r + y, j = c + x; i >= 0 && i < 8 && j >= 0 && j < 8; i += y, j += x) { const t = at(i, j); if (mine(b[t])) break; add(f, t); if (b[t]) break; }
        }
        const kq = kingAt(b, s); return out.filter((m) => { const c = b.slice(), v = c[m.f]; c[m.f] = 0; c[m.t] = v; if (m.e) c[m.t + 8 * k] = 0; return !hits(c, m.f === kq ? m.t : kq, 1 - s); });
    },
    fast: step,
    play(p, m) { const q = step(p, m); q.ks = q.hm ? p.ks.concat([keyOf(q)]) : [keyOf(q)]; return q; },
    over(p, l = chess.moves(p)) {
        if (!l.length) return inCheck(p) ? { win: 1 - p.turn, why: "Checkmate" } : { win: -1, why: "Stalemate: no move left, but no check" };
        if (p.hm >= 100) return { win: -1, why: "50 moves each with nothing taken" }; const k = p.ks[p.ks.length - 1]; if (p.ks.filter((x) => x === k).length >= 3) return { win: -1, why: "The same position came up three times" };
        const left = p.b.map(Math.abs).filter((v) => v && v !== K); return !left.length || (left.length === 1 && (left[0] === N || left[0] === B)) ? { win: -1, why: "Not enough pieces left to checkmate" } : null;
    },
    done: (p, l) => (l.length ? (p.hm >= 100 ? 0 : null) : inCheck(p) ? -1 * (p.turn ? -1 : 1) : 0),
    loud: () => false,
    lead: (p, s) => p.b.reduce((n, v) => n + (s ? (v < 0 ? WORTH[-v] : 0) : v > 0 ? WORTH[v] : 0), 0),
    think(p, lv, rnd, ms) {
        const l = chess.moves(p); if (lv === 1 && rnd() < 0.45) return any(l, rnd);
        const take = (q, m) => { const v = Math.abs(m.e ? P : q.b[m.t]); return (v ? 10 * WORTH[v] - WORTH[Math.abs(q.b[m.f])] + 20 : 0) + (m.p ? 9 * (m.p === Q) : 0); };
        return search(chess, p, lv === 1 ? 1 : lv === 2 ? 2 : 5, ms || (lv === 3 ? 700 : 400), CHESSVAL, rnd, take);
    },
};
/* What a place is worth: the middle for knights and bishops, forward for pawns, home for the king until few pieces are left. */
function CHESSVAL(p) {
    let n = 0, big = 0; for (let q = 0; q < 64; q++) { const a = Math.abs(p.b[q]); if (a > P && a < K) big += WORTH[a]; }
    for (let q = 0; q < 64; q++) {
        const v = p.b[q]; if (!v) continue; const a = Math.abs(v), r = v > 0 ? q >> 3 : 7 - (q >> 3), c = q & 7, mid = 3.5 - Math.max(Math.abs(r - 3.5), Math.abs(c - 3.5)); let w = [0, 100, 320, 330, 500, 900, 0][a];
        if (a === P) w += (6 - r) * 6 + (c > 1 && c < 6 ? (6 - r) * 5 : 0) + (r === 1 ? 60 : 0); else if (a === N) w += mid * 12 - 18; else if (a === B) w += mid * 7 + (r === 7 ? -12 : 0); else if (a === R) w += r === 1 ? 20 : c > 2 && c < 5 ? 6 : 0; else if (a === Q) w += mid * 3; else w += big > 26 ? (r === 7 ? (c === 6 || c === 2 ? 34 : 4) : -26 * (7 - r)) : mid * 14;
        n += v > 0 ? w : -w;
    }
    return n;
}

/* ==========================================  checkers  ==========================================
   b: the 32 dark squares, top left to bottom right. 1 a man, 2 a king of seat 0 (who starts at the bottom and moves up); below zero for seat 1. A jump has to be taken, and a jump that
   can go on goes on. A man that reaches the far row is crowned, and that ends the turn. */
export const rowOf = (i) => i >> 2, colOf = (i) => 2 * (i & 3) + ((i >> 2) & 1 ? 0 : 1);
const sq = (r, c) => (r < 0 || r > 7 || c < 0 || c > 7 || (r + c) % 2 === 0 ? -1 : (r << 2) + (c >> 1));
const NEXT = Array.from({ length: 32 }, (_, i) => DIA.map(([y, x]) => [sq(rowOf(i) + y, colOf(i) + x), sq(rowOf(i) + 2 * y, colOf(i) + 2 * x)]));   // up left, up right, down left, down right
export const checkers = {
    n: "Checkers", w: 1,
    start: () => ({ b: Array.from({ length: 32 }, (_, i) => (i < 12 ? -1 : i > 19 ? 1 : 0)), turn: 0, hm: 0, ks: [], took: [0, 0] }),
    /** { f, p: every square it lands on, x: what it jumps } */
    moves(p) {
        const { b, turn: s } = p, k = s ? -1 : 1, jumps = [], slides = [];
        for (let f = 0; f < 32; f++) {
            const v = b[f] * k; if (v <= 0) continue; const D = v === 2 ? [0, 1, 2, 3] : s ? [2, 3] : [0, 1], home = s ? 7 : 0;
            (function hop(q, path, x) { let more = false; if (!(v === 1 && path.length && rowOf(q) === home)) for (const d of D) { const [o, t] = NEXT[q][d]; if (t < 0 || b[o] * k >= 0 || x.includes(o) || (b[t] && t !== f)) continue; more = true; hop(t, path.concat(t), x.concat(o)); } if (!more && path.length) jumps.push({ f, p: path, x }); })(f, [], []);
            if (!jumps.length) for (const d of D) { const t = NEXT[f][d][0]; if (t >= 0 && !b[t]) slides.push({ f, p: [t], x: [] }); }
        }
        return jumps.length ? jumps : slides;
    },
    fast(p, m) { const b = p.b.slice(), s = p.turn, t = m.p[m.p.length - 1], v = b[m.f]; b[m.f] = 0; m.x.forEach((q) => { b[q] = 0; }); const up = Math.abs(v) === 1 && rowOf(t) === (s ? 7 : 0); b[t] = up ? 2 * v : v; const took = p.took.slice(); took[s] += m.x.length; return { b, turn: 1 - s, hm: m.x.length || Math.abs(v) === 1 ? 0 : p.hm + 1, took, up }; },
    play(p, m) { const q = checkers.fast(p, m), k = q.b.join("") + q.turn; q.ks = q.hm ? p.ks.concat([k]) : [k]; return q; },
    over(p, l = checkers.moves(p)) { if (!l.length) return { win: 1 - p.turn, why: p.b.some((v) => (p.turn ? v < 0 : v > 0)) ? "No move left" : "Every piece taken" }; if (p.hm >= 80) return { win: -1, why: "40 moves each with nothing taken" }; const k = p.ks[p.ks.length - 1]; return p.ks.filter((x) => x === k).length >= 3 ? { win: -1, why: "The same position came up three times" } : null; },
    done: (p, l) => (p.hm >= 80 ? 0 : null), loud: (p, l) => l[0].x.length > 0,
    lead: (p, s) => p.b.reduce((n, v) => n + (s ? Math.max(0, -v) : Math.max(0, v)), 0),
    think(p, lv, rnd, ms) {
        const l = checkers.moves(p); if (l.length === 1) return 0; if (lv === 1 && rnd() < 0.5) return any(l, rnd);
        return search(checkers, p, lv === 1 ? 1 : lv === 2 ? 4 : 12, ms || (lv === 3 ? 500 : 300), (q) => { let n = 0, a = 0, z = 0; for (let i = 0; i < 32; i++) { const v = q.b[i]; if (!v) continue; const r = v > 0 ? 7 - rowOf(i) : rowOf(i), c = colOf(i), w = Math.abs(v) === 2 ? 160 + (r > 1 && r < 6 ? 8 : 0) : 100 + r * 3 + (r === 0 ? 9 : 0) + (c > 1 && c < 6 ? 2 : 0); if (v > 0) { n += w; a++; } else { n -= w; z++; } } return n + ((a - z) * 60) / (a + z); }, rnd, (q, m) => m.x.length);
    },
};

/* ==========================================  four in a row  ==========================================
   b: 7 columns of 6, from the bottom up. 1 is seat 0, 2 is seat 1. A move is a column. */
const LINES = []; for (let c = 0; c < 7; c++) for (let r = 0; r < 6; r++) for (const [x, y] of [[1, 0], [0, 1], [1, 1], [1, -1]]) if (c + 3 * x < 7 && r + 3 * y < 6 && r + 3 * y >= 0) LINES.push([0, 1, 2, 3].map((i) => (c + i * x) * 6 + r + i * y));
const THRU = Array.from({ length: 42 }, (_, q) => LINES.filter((l) => l.includes(q)));
export const fourLine = (p) => (p.last < 0 ? null : THRU[p.last].find((l) => l.every((q) => p.b[q] === p.b[p.last])) || null);
export const four = {
    n: "Four in a Row", w: 1,
    start: () => ({ b: Array(42).fill(0), turn: 0, last: -1, n: 0 }),
    moves: (p) => [0, 1, 2, 3, 4, 5, 6].filter((c) => !p.b[c * 6 + 5]),
    play(p, c) { const b = p.b.slice(); let q = c * 6; while (b[q]) q++; b[q] = p.turn + 1; return { b, turn: 1 - p.turn, last: q, n: p.n + 1 }; },
    over: (p) => (fourLine(p) ? { win: 1 - p.turn, why: "Four in a row" } : p.n >= 42 ? { win: -1, why: "The rack is full" } : null),
    done: (p) => (fourLine(p) ? (p.turn ? 1 : -1) : p.n >= 42 ? 0 : null),
    lead: () => 0,
    think(p, lv, rnd, ms) {
        const l = four.moves(p); if (lv === 1 && rnd() < 0.4) return any(l, rnd);
        return search(four, p, lv === 1 ? 1 : lv === 2 ? 3 : 10, ms || (lv === 3 ? 500 : 250), (q) => { let n = 0; for (const x of LINES) { let a = 0, z = 0; for (const i of x) { if (q.b[i] === 1) a++; else if (q.b[i]) z++; } if (a && !z) n += [0, 1, 5, 24][a]; else if (z && !a) n -= [0, 1, 5, 24][z]; } return n; }, rnd, (q, c) => -Math.abs(c - 3));
    },
};

/* ==========================================  Crazy Eights  ==========================================
   A card is 0 to 51: suit * 13 + rank, rank 0 an ace, 7 an eight, 12 a king. Play one that matches the suit or the number; an eight goes on anything and names the suit. Can't play: draw until you can, and pass
   only when nothing is left to draw. First out of cards wins. If nobody can move, fewer points left in the hand wins. */
export const SUITS = ["clubs", "diamonds", "hearts", "spades"], RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
export const suitOf = (c) => Math.floor(c / 13), rankOf = (c) => c % 13, EIGHT = 7, DEAL = 7;
export const cardPts = (c) => (rankOf(c) === EIGHT ? 50 : Math.min(10, rankOf(c) + 1));
export function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const handPts = (h) => h.reduce((n, c) => n + cardPts(c), 0);
export const eights = {
    n: "Crazy Eights", w: 1,
    start(seed) {
        const r = dice(seed), d = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
        const h = [[], []]; for (let i = 0; i < DEAL * 2; i++) h[i % 2].push(d.pop()); while (rankOf(d[d.length - 1]) === EIGHT) d.splice(Math.floor(d.length / 2), 0, d.pop());   // an eight never starts: it goes back in the middle
        const top = d.pop(); return { h: h.map((x) => x.sort((a, b) => a - b)), st: d, top, suit: suitOf(top), turn: 0, pass: 0, n: 0 };
    },
    fits: (p, c) => rankOf(c) === EIGHT || suitOf(c) === p.suit || rankOf(c) === rankOf(p.top),
    /** { c: a card, s: the suit an eight names }, { d: 1 } draw, or { x: 1 } pass */
    moves(p) { const out = []; for (const c of p.h[p.turn]) if (eights.fits(p, c)) { if (rankOf(c) === EIGHT) for (let s = 0; s < 4; s++) out.push({ c, s }); else out.push({ c }); } if (p.st.length) out.push({ d: 1 }); else if (!out.length) out.push({ x: 1 }); return out; },
    play(p, m) {
        const q = { ...p, n: p.n + 1 }; if (m.x) return { ...q, turn: 1 - p.turn, pass: p.pass + 1 };
        q.h = p.h.slice(); if (m.d) { q.st = p.st.slice(0, -1); q.h[p.turn] = p.h[p.turn].concat(p.st[p.st.length - 1]).sort((a, b) => a - b); return q; }   // drawing doesn't end the turn
        q.h[p.turn] = p.h[p.turn].filter((c) => c !== m.c); q.top = m.c; q.suit = m.s != null ? m.s : suitOf(m.c); q.turn = 1 - p.turn; q.pass = 0; return q;
    },
    over(p) { const w = p.h.findIndex((x) => !x.length); if (w >= 0) return { win: w, why: "Out of cards" }; if (p.pass < 2) return null; const [a, b] = p.h.map(handPts); return { win: a === b ? -1 : a < b ? 0 : 1, why: "Nobody can play. Fewer points left wins, " + Math.min(a, b) + " to " + Math.max(a, b) }; },
    lead: (p, s) => 60 - p.h[s].length,
    /** The computer sees its own cards, the pile, and how many cards you hold. Never which ones. */
    think(p, lv, rnd) {
        const l = eights.moves(p), h = p.h[p.turn], can = l.map((m, i) => [m, i]).filter(([m]) => m.c != null); if (!can.length) return 0; if (lv === 1) return can[Math.floor(rnd() * can.length)][1];
        const many = [0, 0, 0, 0]; h.forEach((c) => { if (rankOf(c) !== EIGHT) many[suitOf(c)]++; }); const foe = p.h[1 - p.turn].length;
        return can.map(([m, i]) => { const e = rankOf(m.c) === EIGHT; let v = rnd() * 0.5; if (e) v += (h.length <= 2 || (lv === 3 && foe <= 2) ? 12 : -10) + many[m.s] * 2; else { v += many[suitOf(m.c)]; if (lv === 3) v += cardPts(m.c) * (foe <= 3 ? 0.5 : 0.12); } return [v, i]; }).sort((a, b) => b[0] - a[0])[0][1];
    },
};

export const GAMES = { chess, checkers, four, eights };
