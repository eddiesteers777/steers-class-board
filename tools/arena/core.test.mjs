// Live Arena rules (js/arenaCore.js): Block Drop, Number Merge, Safe Grid, moves as text, pairs and teams.
// Run: node tools/arena/core.test.mjs
import assert from "node:assert/strict";
import * as AC from "../../js/arenaCore.js";

let n = 0; const t = (name, fn) => { fn(); n++; };
const o = () => ({ r: 12345 });

/* ---------- random numbers ---------- */
t("the random stream can be saved and picked up again", () => {
    const a = { r: 99 }, b = { r: 99 };
    const x = [AC.rnd(a), AC.rnd(a)]; assert.deepEqual(x, [AC.rnd(b), AC.rnd(b)]);
    const c = JSON.parse(JSON.stringify(a)); assert.equal(AC.rnd(c), AC.rnd(a));
    for (let i = 0; i < 500; i++) { const v = AC.rnd(a); assert.ok(v >= 0 && v < 1); }
});

/* ---------- Block Drop ---------- */
t("every piece has 4 cells in every turn, inside its box", () => {
    for (const p of AC.PIECES) for (let r = 0; r < 4; r++) { const c = AC.cellsOf(p, r); assert.equal(c.length, 4); c.forEach(([x, y]) => assert.ok(x >= 0 && x < 4 && y >= 0 && y < 4)); assert.equal(new Set(c.map(String)).size, 4); }
    assert.deepEqual(AC.cellsOf("T", 5), AC.cellsOf("T", 1)); assert.equal(AC.cellsOf("Q", 0), null);
});
t("a piece drops to the floor and stays inside the board", () => {
    const b = AC.emptyDrop(), r = AC.place(b, "O", 0, 2);
    assert.equal(r.top, false); assert.equal(r.lines, 0);
    const rows = (s) => Array.from({ length: AC.DH }, (_, y) => s.slice(y * AC.DW, (y + 1) * AC.DW));
    assert.equal(rows(r.b)[AC.DH - 1], "...22...".replace(/2/g, AC.colorOf("O")));
    assert.equal(rows(r.b)[AC.DH - 2], "...22...".replace(/2/g, AC.colorOf("O")));
    assert.equal(AC.height(r.b), 2);
});
t("x off the board is not a place a piece can go", () => {
    const b = AC.emptyDrop();
    for (const p of AC.PIECES) for (let r = 0; r < 4; r++) {
        const g = AC.xRange(p, r);
        assert.ok(AC.place(b, p, r, g.min)); assert.ok(AC.place(b, p, r, g.max));
        assert.equal(AC.place(b, p, r, g.min - 1), null); assert.equal(AC.place(b, p, r, g.max + 1), null);
        const s = AC.spawnX(p, r); assert.ok(s >= g.min && s <= g.max);
    }
    assert.equal(AC.place(b, "I", 0, 1.5), null);
});
t("a full row clears and counts", () => {
    // Two flat I pieces fill a row of 8.
    let b = AC.emptyDrop();
    let r = AC.place(b, "I", 0, 0); assert.equal(r.lines, 0); b = r.b;
    r = AC.place(b, "I", 0, 4); assert.equal(r.lines, 1); assert.equal(r.b, AC.emptyDrop());
});
t("four rows at once", () => {
    // Columns 0-6 filled 4 high with garbage-like blocks, then a standing I in column 7.
    const row = "1111111.", full = ".".repeat(AC.DW * (AC.DH - 4)) + row.repeat(4);
    const r = AC.place(full, "I", 1, 5);   // turn 1: the I stands in column 2 of its box -> x 5 + 2 = 7
    assert.equal(r.lines, 4); assert.equal(r.b, AC.emptyDrop());
});
t("a stack too tall to take the piece tops out and leaves the board as it was", () => {
    const tall = "1".repeat(AC.DW * AC.DH).split(""); for (let y = 0; y < AC.DH; y++) tall[y * AC.DW + 7] = "."; // column 7 open all the way
    const b = tall.join("");
    const r = AC.place(b, "O", 0, 0); assert.equal(r.top, true); assert.equal(r.b, b);
});
t("the ghost shows where the piece lands", () => {
    const cells = AC.landing(AC.emptyDrop(), "T", 0, 0);
    assert.equal(cells.length, 4); assert.ok(cells.every(([, y]) => y >= AC.DH - 2));
});
t("garbage pushes up from the bottom with one gap, and tops out when it pushes blocks off", () => {
    const r = AC.addGarbage(AC.emptyDrop(), 2, 3);
    assert.equal(r.top, false);
    assert.equal(r.b.slice(-AC.DW), "888.8888"); assert.equal(r.b.slice(-2 * AC.DW, -AC.DW), "888.8888");
    const nearTop = "1" + ".".repeat(AC.DW * AC.DH - 1);
    assert.equal(AC.addGarbage(nearTop, 1, 0).top, true);
    assert.deepEqual(AC.addGarbage(AC.emptyDrop(), 0, 2), { b: AC.emptyDrop(), top: false });
    // a garbage row with its gap filled clears
    const g = AC.addGarbage(AC.emptyDrop(), 1, 0).b, r2 = AC.place(g, "I", 1, -2);   // standing I in column 0
    assert.equal(r2.lines, 1);
});
t("a bag has each piece once", () => { const b = AC.bag(o()); assert.equal(b.length, 7); assert.equal([...b].sort().join(""), [...AC.PIECES].sort().join("")); });

/* ---------- Number Merge ---------- */
const mb = (rows) => rows.join("");
t("swipes merge pairs once and score the new tile", () => {
    const b = mb(["1100", "0000", "0000", "0000"]);   // 2 2 . .
    const l = AC.slide(b, "l"); assert.equal(l.b, mb(["2000", "0000", "0000", "0000"])); assert.equal(l.gain, 4); assert.equal(l.moved, true);
    const r = AC.slide(mb(["1111", "0000", "0000", "0000"]), "r"); assert.equal(r.b, mb(["0022", "0000", "0000", "0000"])); assert.equal(r.gain, 8);
    const u = AC.slide(mb(["1000", "1000", "2000", "2000"]), "u"); assert.equal(u.b, mb(["2000", "3000", "0000", "0000"])); assert.equal(u.gain, 12);
    const d = AC.slide(mb(["1000", "0000", "0000", "1000"]), "d"); assert.equal(d.b, mb(["0000", "0000", "0000", "2000"]));
    const x = AC.slide(mb(["2110", "0000", "0000", "0000"]), "l"); assert.equal(x.b, mb(["2200", "0000", "0000", "0000"]), "a merged tile doesn't merge again in the same swipe");
});
t("a swipe that changes nothing is not a move", () => {
    const s = AC.slide(mb(["1200", "0000", "0000", "0000"]), "l"); assert.equal(s.moved, false); assert.equal(s.gain, 0);
    assert.equal(AC.slide("0000", "l"), null); assert.equal(AC.slide(AC.emptyMerge(), "x"), null);
});
t("new tiles go in empty cells; a fresh board has two", () => {
    const b = AC.newMerge(o()); assert.equal(b.replace(/0/g, "").length, 2); assert.ok(/^[0-2]+$/.test(b));
    const full = mb(["1212", "2121", "1212", "2121"]); assert.equal(AC.spawn(full, o()), full); assert.equal(AC.stuck(full), true);
    assert.equal(AC.stuck(mb(["1112", "2121", "1212", "2121"])), false);
    assert.equal(AC.bestTile(mb(["b000", "0000", "0000", "0003"])), 11); assert.equal(AC.tileOf(11), 2048);
});

/* ---------- Safe Grid ---------- */
t("the first dig is safe and so are the cells around it", () => {
    for (let k = 0; k < 30; k++) {
        const st = { r: k * 7919 }, i = k % AC.GN, m = AC.layMines(st, i);
        assert.equal((m.match(/1/g) || []).length, AC.MINES);
        assert.equal(m[i], "0"); AC.nbrs(i).forEach((j) => assert.equal(m[j], "0"));
        const d = AC.dig(AC.emptyGrid(), "", i, { r: k * 7919 });
        assert.equal(d.boom, false); assert.ok(d.got >= 1); assert.equal(d.pub[i], "0");   // no mines around it, so it opens an area
    }
});
t("digging a mine marks it and uses the dig; digging an open or flagged cell is no move", () => {
    const mines = "1" + "0".repeat(AC.GN - 1);
    const d = AC.dig(AC.emptyGrid(), mines, 0, o()); assert.equal(d.boom, true); assert.equal(d.pub[0], "x"); assert.equal(d.got, 0);
    assert.equal(AC.dig(d.pub, mines, 0, o()), null);
    const f = AC.flag(AC.emptyGrid(), 5); assert.equal(f[5], "f"); assert.equal(AC.dig(f, mines, 5, o()), null);
    assert.equal(AC.flag(f, 5)[5], ".", "a second tap takes the flag off");
    assert.equal(AC.dig(AC.emptyGrid(), mines, 64, o()), null);
});
t("opening an empty area keeps flags, counts what it opened, and knows when the grid is clear", () => {
    const mines = "1" + "0".repeat(AC.GN - 1);   // one mine in the corner
    let pub = AC.flag(AC.emptyGrid(), 63);
    const d = AC.dig(pub, mines, 63 - 9, o());
    assert.equal(d.pub[63], "f"); assert.equal(d.pub[0], "."); assert.equal(d.pub[1], "1"); assert.equal(d.pub[AC.GW], "1"); assert.equal(d.pub[AC.GW + 1], "1");
    assert.equal(d.got, AC.GN - 2); assert.equal(d.clear, false);   // the flagged cell is still covered
    pub = AC.flag(d.pub, 63); const e = AC.dig(pub, mines, 63, o()); assert.equal(e.clear, true); assert.equal(e.got, 1);
    assert.equal(AC.safeOpen(e.pub), AC.GN - 1);
});
t("flags stop at the number of mines", () => {
    let pub = AC.emptyGrid(); for (let i = 0; i < AC.MINES; i++) pub = AC.flag(pub, i);
    assert.equal(AC.flag(pub, 20), null); assert.equal(AC.flag(pub, 0)[0], ".");
});

/* ---------- moves as text ---------- */
t("moves go out as text and come back numbered", () => {
    const drops = [{ p: "T", r: 1, x: -1 }, { p: "I", r: 0, x: 4 }, { p: "O", r: 0, x: 6 }];
    const d = drops.map((m) => AC.encMove("drop", m)).join("");
    assert.match(d, /^[0-9A-Za-z_-]*$/);
    assert.deepEqual(AC.decMoves("drop", d, 9), drops.map((m, j) => Object.assign({ n: 7 + j }, m)));
    assert.deepEqual(AC.decMoves("merge", "lrud", 4).map((m) => m.n + m.d), ["1l", "2r", "3u", "4d"]);
    const g = AC.encMove("grid", { a: "d", i: 63 }) + AC.encMove("grid", { a: "f", i: 0 });
    assert.deepEqual(AC.decMoves("grid", g, 2), [{ n: 1, a: "d", i: 63 }, { n: 2, a: "f", i: 0 }]);
    assert.deepEqual(AC.decMoves("drop", "T1", 3), [], "a cut-off move is ignored");
    assert.deepEqual(AC.decMoves("merge", "q", 1), []);
    assert.equal(AC.encMove("grid", { a: "d", i: 64 }), "");
    // the longest a student sends fits the database rule (48 characters)
    assert.ok(AC.KEEP_MOVES * Math.max(...Object.values(AC.MOVE_W)) <= 48);
});

/* ---------- pairs and teams ---------- */
t("pairs: everyone in exactly one match, closest levels together, an odd one joins a pair", () => {
    const ids = ["a", "b", "c", "d", "e"], lv = { a: 5, b: 1, c: 4, d: 0, e: 3 };
    const m = AC.pairUp(ids, (id) => lv[id], o());
    assert.deepEqual(m.flat().sort(), ids.slice().sort()); assert.equal(m.length, 2); assert.deepEqual(m.map((x) => x.length).sort(), [2, 3]);
    assert.deepEqual(m[0].slice().sort(), ["a", "c"]);
    assert.deepEqual(AC.pairUp(["solo"], () => 0, o()), [["solo"]]); assert.deepEqual(AC.pairUp([], () => 0, o()), []);
});
t("re-pair avoids the old pairs when it can", () => {
    const ids = ["a", "b", "c", "d", "e", "f"], old = [["a", "b"], ["c", "d"], ["e", "f"]];
    const m = AC.rePair(ids, old, o());
    assert.deepEqual(m.flat().sort(), ids); m.forEach((x) => assert.ok(!old.some((y) => y.every((z) => x.includes(z)))));
});
t("late students fill a lone match first; leaving and swapping keep everyone placed once", () => {
    let m = [["a", "b"]]; m = AC.joinMatch(m, "c"); assert.deepEqual(m, [["a", "b"], ["c"]]);
    m = AC.joinMatch(m, "d"); assert.deepEqual(m, [["a", "b"], ["c", "d"]]);
    m = AC.leaveMatch(m, "b"); assert.deepEqual(m, [["a"], ["c", "d"]]);
    m = AC.joinMatch(m, "e"); assert.deepEqual(m, [["a", "e"], ["c", "d"]]);
    m = AC.swapIn(m, "e", "d"); assert.deepEqual(m, [["a", "d"], ["c", "e"]]);
    assert.deepEqual(AC.matchOf(m, "c"), ["c", "e"]); assert.equal(AC.matchOf(m, "z"), null);
});
t("teams: 2 or more once there are 2 players, at most 4 a team, mixed by level", () => {
    const ids = Array.from({ length: 10 }, (_, i) => "s" + i), r = AC.mixTeams(ids, (id) => +id.slice(1), o());
    assert.equal(r.tn, 3); const sizes = [0, 0, 0]; ids.forEach((id) => sizes[r.tm[id]]++); assert.ok(Math.max(...sizes) <= 4 && Math.min(...sizes) >= 3);
    assert.notEqual(r.tm.s9, r.tm.s8); assert.equal(AC.mixTeams(["a", "b"], () => 0, o()).tn, 2); assert.equal(AC.mixTeams(["a"], () => 0, o()).tn, 1);
    assert.deepEqual(AC.joinTeam({ a: 0 }, 1), { tn: 2, t: 1 }, "a second student starts a second team");
    assert.deepEqual(AC.joinTeam({ a: 0, b: 1, c: 0 }, 2), { tn: 2, t: 1 });
    assert.deepEqual(AC.joinTeam({ a: 0, b: 0, c: 0, d: 0, e: 1, f: 1, g: 1, h: 1 }, 2), { tn: 3, t: 2 });
});
t("garbage goes to the board that has had the least", () => {
    const got = { a: 3, b: 1, c: 1 };
    assert.equal(AC.pickTarget(["a", "b", "c"], (id) => got[id]), "b"); assert.equal(AC.pickTarget([], () => 0), null);
});
t("ranking: score, then right answers, then name", () => {
    const r = AC.ranked([{ nm: "B", sc: 5, r: 1 }, { nm: "A", sc: 5, r: 1 }, { nm: "C", sc: 9, r: 0 }, { nm: "D", sc: 5, r: 4 }]);
    assert.deepEqual(r.map((x) => x.nm), ["C", "D", "A", "B"]);
});
t("game names match the Student Hub Arcade (Dec 18: 2048 Merge is now Number Merge)", () => {
    assert.deepEqual(AC.GAMES.map((g) => g[1]), ["Block Drop", "Number Merge", "Safe Grid", "Wickwood", "Crow's Nest", "Harbor Glass", "Cloudstead", "Lighthouse Defense", "Paint Pier"]);   // Dec 21: Wickwood is only in Live Arena
    assert.equal(AC.gameName("merge"), "Number Merge");
});
t("shared boards only in Teams for Number Merge and Safe Grid", () => {
    assert.equal(AC.shared("merge", "teams"), true); assert.equal(AC.shared("grid", "teams"), true);
    assert.equal(AC.shared("drop", "teams"), false); assert.equal(AC.shared("merge", "duel"), false);
});

console.log("arena core: " + n + " checks passed");
