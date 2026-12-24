/* The Game Table's rules and its games (js/tableGames.js, js/tableCore.js). node tools/arena/table.test.mjs */
import assert from "node:assert/strict"; import { test } from "node:test";
import * as G from "../../js/tableGames.js";
const perft = (p, d) => { const l = G.chess.moves(p); return d === 1 ? l.length : l.reduce((n, m) => n + perft(G.chess.play(p, m), d - 1), 0); };
const fen = (s) => { const [a, t, c, e] = s.split(" "), L = "pnbrqk", b = []; for (const x of a.replace(/\//g, "")) if (/\d/.test(x)) b.push(...Array(+x).fill(0)); else { const i = L.indexOf(x.toLowerCase()) + 1; b.push(x === x.toLowerCase() ? -i : i); } const p = { b, turn: t === "w" ? 0 : 1, cr: [..."KQkq"].reduce((n, x, i) => n + (c.includes(x) ? 1 << i : 0), 0), ep: e === "-" ? -1 : (8 - +e[1]) * 8 + "abcdefgh".indexOf(e[0]), hm: 0, ks: [] }; return p; };
test("chess: the number of positions matches the published counts", () => {
    assert.equal(perft(G.chess.start(), 1), 20); assert.equal(perft(G.chess.start(), 3), 8902);
    const kiwi = fen("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -"); assert.equal(perft(kiwi, 1), 48); assert.equal(perft(kiwi, 2), 2039); assert.equal(perft(kiwi, 3), 97862);
    assert.equal(perft(fen("8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -"), 4), 43238); assert.equal(perft(fen("r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -"), 3), 9467); assert.equal(perft(fen("rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -"), 3), 62379);
});
test("chess: mate, stalemate, three times the same, too few pieces", () => {
    const go = (p, f, t) => { const s = (x) => (8 - +x[1]) * 8 + "abcdefgh".indexOf(x[0]), m = G.chess.moves(p).find((q) => q.f === s(f) && q.t === s(t)); assert.ok(m, f + t); return G.chess.play(p, m); };
    let p = G.chess.start(); for (const [f, t] of [["f2", "f3"], ["e7", "e5"], ["g2", "g4"], ["d8", "h4"]]) p = go(p, f, t); assert.deepEqual(G.chess.over(p), { win: 1, why: "Checkmate" });
    assert.equal(G.chess.over(fen("7k/5Q2/6K1/8/8/8/8/8 b - -")).win, -1); assert.match(G.chess.over({ ...fen("7k/8/6K1/8/8/8/8/6N1 b - -"), ks: ["a"] }).why, /Not enough/);
    p = G.chess.start(); for (let i = 0; i < 2; i++) for (const [f, t] of [["g1", "f3"], ["g8", "f6"], ["f3", "g1"], ["f6", "g8"]]) p = go(p, f, t); assert.match(G.chess.over(p).why, /three times/);
    const one = fen("6k1/5ppp/8/8/8/8/8/K2R4 w - -"); one.ks = []; for (const lv of [2, 3]) { const m = G.chess.moves(one)[G.chess.think(one, lv, G.dice(5))]; assert.equal(m.t, 3, "level " + lv + " finds mate in one"); }
});
test("checkers: the number of positions matches the published counts", () => { const n = (p, d) => { const l = G.checkers.moves(p); return d === 1 ? l.length : l.reduce((s, m) => s + n(G.checkers.play(p, m), d - 1), 0); }, p = G.checkers.start(); assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map((d) => n(p, d)), [7, 49, 302, 1469, 7361, 36768, 179740]); });
test("checkers: a jump must be taken, goes on, and a crown ends the turn", () => {
    const b = Array(32).fill(0), set = (r, c, v) => { b[r * 4 + (c >> 1)] = v; }; set(4, 3, 1); set(3, 4, -1); set(1, 4, -1); set(1, 2, -1); set(7, 0, 1); const p = { b, turn: 0, hm: 0, ks: [], took: [0, 0] }, l = G.checkers.moves(p);
    assert.ok(l.every((m) => m.x.length === 2), "only full jumps"); const q = G.checkers.play(p, l[0]); assert.equal(q.b[l[0].p[1]], 2, "crowned"); assert.equal(q.took[0], 2); assert.equal(q.turn, 1);
});
test("four in a row: every line, and the computer blocks and wins", () => {
    let p = G.four.start(); for (const c of [0, 6, 1, 6, 2]) p = G.four.play(p, c); assert.equal(G.four.moves(p)[G.four.think(p, 2, G.dice(1))], 3, "blocks"); p = G.four.play(G.four.play(p, 5), 3); assert.equal(G.four.over(p).win, 0); assert.equal(G.fourLine(p).length, 4);
});
test("Crazy Eights: 52 cards, an eight never starts, matching, eights name a suit, and it always ends", () => {
    for (let s = 1; s < 300; s++) {
        let p = G.eights.start(s); assert.equal(new Set([...p.h[0], ...p.h[1], ...p.st, p.top]).size, 52); assert.notEqual(G.rankOf(p.top), G.EIGHT); assert.equal(p.h[0].length, 7); const r = G.dice(s); let n = 0;
        while (!G.eights.over(p)) { const l = G.eights.moves(p); assert.ok(l.length); for (const m of l) if (m.c != null) assert.ok(G.rankOf(m.c) === 7 || G.suitOf(m.c) === p.suit || G.rankOf(m.c) === G.rankOf(p.top)); p = G.eights.play(p, l[G.eights.think(p, 1 + (n % 3), r)]); assert.ok(++n < 400); }
        assert.equal([...p.h[0], ...p.h[1]].length + p.st.length <= 51, true);
    }
});
test("a stronger level wins more", () => {
    for (const [g, games] of [["checkers", 14], ["four", 20], ["chess", 6]]) { const Z = G.GAMES[g]; let w = 0; for (let i = 0; i < games; i++) { const r = G.dice(i + 3); let p = Z.start(i), n = 0, o; while (!(o = Z.over(p)) && n++ < 160) { const l = Z.moves(p), lv = p.turn === i % 2 ? 2 : 1; p = Z.play(p, l[Z.think(p, lv, r, 25)]); } w += !o ? (Z.lead(p, i % 2) > Z.lead(p, 1 - (i % 2)) ? 1 : 0) : o.win < 0 ? 0.5 : o.win === i % 2 ? 1 : 0; } assert.ok(w > games * 0.75, g + " " + w + " of " + games); }
});
/* ---------- a game at the table ---------- */
const C = await import("../../js/tableCore.js"); const QS = Array.from({ length: 6 }, (_, i) => C.show(C.hide({ q: "" + i, a: "" + i, ch: null, f: "" }, i, ""), i)), right = (s) => C.apply(s, ["a", C.nowQ(s), QS[C.nowQ(s)] && String(C.nowQ(s))], QS);
test("a right answer earns two turns, three in a row a hint, and a move uses one", () => {
    const s = C.fresh(6, 77, { g: "chess", lv: 1 }); assert.equal(s.tu, 2); const r = right(s); assert.equal(r.ok, true); assert.equal(s.tu, 4); right(s); const h = right(s); assert.equal(h.hint, 1); assert.equal(s.tu, 6); right(s); assert.equal(s.tu, 6, "no more than the bank holds");
    const m = C.apply(s, ["t", 5]); assert.ok(m); assert.equal(s.tu, 5); assert.equal(C.myTurn(s), false); assert.equal(C.apply(s, ["t", 5]), null, "not my turn"); assert.ok(C.apply(s, ["c", C.answer(s, 50)])); assert.ok(C.myTurn(s)); s.tu = 0; assert.equal(C.apply(s, ["t", 1]), null, "no turn in hand"); assert.ok(C.apply(s, ["t", 1, 1]), "time ran out"); const w = C.apply(s, ["a", C.nowQ(s), "nope"], QS); assert.equal(w.ok, false); assert.equal(s.tu, 0);
});
test("two classmates' pages always show the same board, and agree on who won", () => {
    for (const g of ["chess", "checkers", "four", "eights"]) for (let n = 1; n < 12; n++) {
        const sd = 1000 + n * 17, nms = ["Ben L.", "Ava R."], [x, y] = nms.map((nm) => C.fresh(6, sd, { g, me: C.seatOf(nm, nms, sd) })); assert.notEqual(x.me, y.me); const r = C.dice(sd); let k = 0;
        while (!x.ov && !y.ov && k++ < 500) { const a = C.myTurn(x) ? x : y, b = a === x ? y : x; assert.equal(C.myTurn(b), false); if (a.a.length + 2 > C.TEXT) break; const p = C.game(a).pos, l = C.GAMES[g].moves(p); assert.ok(C.apply(a, ["t", C.GAMES[g].think(p, 1, r, 5), 1]), g); if (k % 3 || a.ov) C.apply(b, ["o", a.a]); else { C.apply(b, ["o", a.a.slice(0, -1)]); C.apply(b, ["o", a.a]); } assert.deepEqual(C.game(x).pos, C.game(y).pos); }
        if (!x.ov) { C.apply(x, ["e", "time"]); C.apply(y, ["e", "time"]); } assert.ok(x.ov && y.ov); assert.equal(C.score(x), C.theirs(y)); assert.equal(C.score(y), C.theirs(x)); assert.match(x.a + x.b, /^[\w-]*$/);
    }
});
test("alone: seats change every game, wins in a row are kept, and a saved game comes back the same", () => { const s = C.fresh(6, 5, { g: "four", lv: 1 }); let t = 0; while (s.ct[0] + s.ct[1] < 6 && t++ < 900) { if (s.ov) { const me = s.me; assert.ok(C.apply(s, ["n"])); assert.equal(s.me, 1 - me); continue; } if (C.myTurn(s)) C.apply(s, ["t", C.GAMES.four.think(C.game(s).pos, 3, C.dice(t), 20), 1]); else C.apply(s, ["c", C.answer(s, 5)]); } assert.ok(s.bw >= 2, "wins " + s.ct); const z = JSON.parse(JSON.stringify(s)); C.game(C.fresh(6, 9, { g: "four", lv: 1 })); assert.deepEqual(C.game(z).pos, C.game(s).pos); });
