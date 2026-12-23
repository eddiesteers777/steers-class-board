// Arcade board games (js/arcadeBoards.js): Block Drop, Number Merge, Safe Grid. Run: node tools/hub/arcade-boards.test.mjs
// Expected boards below were worked out by hand. The random-play checks at the end hold the rules over thousands of moves.
import assert from "node:assert/strict";
import * as B from "../../js/arcadeBoards.js";
import { FAMILIES, namesOf } from "../../js/sameValue.js";

const freeze = (o) => { if (o && typeof o === "object" && !Object.isFrozen(o)) { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
const copy = (o) => JSON.parse(JSON.stringify(o));
let groups = 0;
const group = (name, fn) => { fn(); groups++; };

/* ---------- all three ---------- */
group("new boards, seeds and saving", () => {
    assert.throws(() => B.newBoard("chess", 1));
    for (const k of B.KINDS) {
        const a = B.newBoard(k, 42), b = B.newBoard(k, 42);
        assert.deepEqual(a, b, k + ": same seed, same board");
        assert.deepEqual(copy(a), a, k + ": a board is plain data (JSON round trip)");
        assert.equal(a.k, k);
    }
    assert.notDeepEqual(B.newBoard("drop", 1).q.concat(B.newBoard("drop", 1).bag), B.newBoard("drop", 2).q.concat(B.newBoard("drop", 2).bag));
    const m1 = B.newBoard("merge", 1).t, m2 = B.newBoard("merge", 2).t;
    assert.equal(m1.filter(Boolean).length, 2, "merge starts with 2 tiles"); assert.notDeepEqual(m1, m2);
    assert.deepEqual(B.newBoard("drop", 0), B.newBoard("drop", 1), "seed 0 is treated as 1, never stuck at 0");
});

/* ---------- Block Drop ---------- */
const drop = (rows, cur, extra = {}) => ({ ...B.newBoard("drop", 5), g: rows, cur, mv: cur ? 1 : 0, ...extra });
const empty = (n) => Array.from({ length: n }, () => "..........");

group("Block Drop: piece shapes and turning", () => {
    assert.deepEqual(B.pieceCells({ t: "T", r: 0, x: 0, y: 0 }), [[1, 0], [0, 1], [1, 1], [2, 1]]);
    assert.deepEqual(B.pieceCells({ t: "T", r: 1, x: 0, y: 0 }), [[2, 1], [1, 0], [1, 1], [1, 2]], "T turned right: points right");
    assert.deepEqual(B.pieceCells({ t: "I", r: 1, x: 0, y: 0 }), [[2, 0], [2, 1], [2, 2], [2, 3]], "I turned: standing in column 2");
    assert.deepEqual(B.pieceCells({ t: "O", r: 1, x: 4, y: 0 }).sort(), B.pieceCells({ t: "O", r: 0, x: 4, y: 0 }).sort(), "O looks the same turned");
    for (const t of "IOTSZJL") {
        assert.deepEqual(B.pieceCells({ t, r: 4, x: 2, y: 3 }), B.pieceCells({ t, r: 0, x: 2, y: 3 }), t + ": four turns come back");
        assert.deepEqual(B.pieceCells({ t, r: -1, x: 2, y: 3 }), B.pieceCells({ t, r: 3, x: 2, y: 3 }), t + ": back one = three forward");
        assert.equal(B.shapeCells(t).length, 4);
    }
});

group("Block Drop: the first 7 pieces are one of each shape, then the next 7 again", () => {
    for (const seed of [1, 7, 99, 12345]) {
        let b = B.newBoard("drop", seed); const seen = [];
        for (let k = 0; k < 14; k++) { b = B.earn(b, false); seen.push(b.cur.t); b = B.dropLand(b); }
        assert.equal(seen.slice(0, 7).sort().join(""), "IJLOSTZ", "seed " + seed);
        assert.equal(seen.slice(7).sort().join(""), "IJLOSTZ", "seed " + seed + " second set");
    }
});

group("Block Drop: a right answer brings a piece; sliding and turning are free; dropping uses the move", () => {
    let b = B.newBoard("drop", 3);
    assert.equal(b.mv, 0); assert.equal(b.cur, null);
    b = B.earn(b, false);
    assert.equal(b.mv, 1); assert.ok(b.cur); assert.equal(b.offer, null);
    assert.equal(B.earn(b, false), b, "a second answer does not stack a second piece");
    const t = b.cur.t, s = b.s;
    let c = B.dropShift(B.dropShift(B.dropTurn(b, 1), -1), 1);
    c = B.dropStep(c);
    assert.equal(c.mv, 1); assert.equal(c.cur.t, t); assert.equal(c.s, s, "moving the piece uses no random numbers");
    const landed = B.dropLand(c);
    assert.equal(landed.mv, 0); assert.equal(landed.cur, null); assert.equal(landed.pieces, 1);
    assert.equal(landed.g.join("").replace(/\./g, "").length, 4, "4 squares filled");
    assert.equal(B.dropLand(landed), landed, "nothing to drop");
});

group("Block Drop: spawn spots", () => {
    const seen = {};
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const b = B.earn(B.newBoard("drop", seed), false);
        const cells = B.pieceCells(b.cur);
        assert.equal(Math.min(...cells.map((c) => c[1])), 0, "every piece starts touching the top row");
        const xs = cells.map((c) => c[0]); assert.ok(Math.min(...xs) >= 3 && Math.max(...xs) <= 6, "in the middle");
        seen[b.cur.t] = cells;
    }
    if (seen.I) assert.deepEqual(seen.I, [[3, 0], [4, 0], [5, 0], [6, 0]], "I lies across the top row, middle");
    if (seen.O) assert.deepEqual(seen.O, [[4, 0], [5, 0], [4, 1], [5, 1]]);
});

group("Block Drop: walls stop a slide; a turn steps away from a wall", () => {
    let b = drop(empty(16), { t: "O", r: 0, x: 4, y: 0 });
    for (let k = 0; k < 9; k++) b = B.dropShift(b, -1);
    assert.equal(b.cur.x, 0);
    for (let k = 0; k < 12; k++) b = B.dropShift(b, 1);
    assert.equal(b.cur.x, 8, "O against the right wall covers columns 8 and 9");
    // T standing at the left wall (turned right, x = -1 puts its stem in column 0). Turning to point down needs columns -1..1: steps right.
    let t = drop(empty(16), { t: "T", r: 1, x: -1, y: 4 });
    assert.ok(B.pieceCells(t.cur).every(([x]) => x >= 0));
    t = B.dropTurn(t, 1);
    assert.deepEqual([t.cur.r, t.cur.x, t.cur.y], [2, 0, 4]);
    // the I at the top can stand up (it steps down one)
    const i = B.dropTurn(drop(empty(16), { t: "I", r: 0, x: 3, y: -1 }), 1);
    assert.equal(i.cur.r, 1); assert.deepEqual(B.pieceCells(i.cur), [[5, 0], [5, 1], [5, 2], [5, 3]]);
    // boxed in: no turn
    const tight = drop(["ZZZ.ZZZZZZ", "ZZZ.ZZZZZZ", "ZZZ.ZZZZZZ", "ZZZ.ZZZZZZ"].concat(empty(12)), { t: "I", r: 1, x: 1, y: 0 });
    assert.equal(B.dropTurn(tight, 1), tight, "an I standing in a 1-wide gap cannot turn");
    assert.equal(B.dropShift(tight, 1), tight); assert.equal(B.dropShift(tight, -1), tight);
});

group("Block Drop: rows clear, points 10 / 30 / 60 / 100, rows above fall", () => {
    // 1 row: I lying in the 4 empty squares at the right of the bottom row
    let b = B.dropLand(drop(empty(15).concat(["IIIIII...."]), { t: "I", r: 0, x: 6, y: 0 }));
    assert.deepEqual(b.last.cleared, [15]); assert.equal(b.last.rows, 1);
    assert.deepEqual([b.pts, b.rows, b.here, b.best], [10, 1, 1, 1]);
    assert.ok(b.g.every((r) => r === ".........."), "the grid is empty again");
    // 2 rows: an O fills the gap at the right of two rows; the T square above them falls 2
    b = B.dropLand(drop(empty(13).concat(["T.........", "OOOOOOOO..", "OOOOOOOO.."]), { t: "O", r: 0, x: 8, y: 0 }));
    assert.deepEqual([b.last.rows, b.pts], [2, 30]);
    assert.equal(b.g[15], "T.........", "the square above fell to the bottom");
    // 3 rows: a J turned right covers column 8 for 3 rows and column 9 on the top one, the exact gap left
    assert.deepEqual(B.pieceCells({ t: "J", r: 1, x: 7, y: 0 }).sort(), [[8, 0], [8, 1], [8, 2], [9, 0]].sort());
    b = B.dropLand(drop(empty(13).concat(["SSSSSSSS..", "SSSSSSSS.S", "SSSSSSSS.S"]), { t: "J", r: 1, x: 7, y: 0 }));
    assert.deepEqual([b.last.rows, b.pts], [3, 60]);
    assert.ok(b.g.every((r) => r === ".........."));
    // 4 rows: an I standing in the right column
    b = B.dropLand(drop(empty(12).concat(Array(4).fill("LLLLLLLLL.")), { t: "I", r: 1, x: 7, y: 0 }, { pts: 5, rows: 2, here: 2, best: 6 }));
    assert.deepEqual([b.last.rows, b.pts, b.rows, b.here, b.best], [4, 105, 6, 6, 6]);
});

group("Block Drop: dropping lands on the highest thing below, can slide under a ledge", () => {
    const g = empty(10).concat(["ZZZZ......", "..........", "..........", "..........", "..........", ".........."]);
    let b = drop(g, { t: "O", r: 0, x: 0, y: 0 });
    assert.deepEqual(B.dropGhost(b), { t: "O", r: 0, x: 0, y: 8 }, "lands on the ledge (row 10), so its top is row 8");
    // step it down past... it cannot pass the ledge, but a piece at x = 4 falls to the floor
    b = drop(g, { t: "O", r: 0, x: 4, y: 0 });
    assert.equal(B.dropGhost(b).y, 14);
    // slide under: an O lowered beside the ledge to row 11 can then slide left under it
    b = drop(g, { t: "O", r: 0, x: 4, y: 11 });
    b = B.dropShift(b, -1); b = B.dropShift(b, -1); b = B.dropShift(b, -1); b = B.dropShift(b, -1);
    assert.equal(b.cur.x, 0); b = B.dropLand(b);
    assert.equal(b.g[14].slice(0, 2), "OO"); assert.equal(b.g[15].slice(0, 2), "OO");
    // the view: piece in lower case, where it will land as ":"
    const v = B.dropView(drop(empty(16), { t: "O", r: 0, x: 4, y: 0 }));
    assert.equal(v[0], "....oo...."); assert.equal(v[15], "....::....");
});

group("Block Drop: a full grid starts fresh, points and rows kept", () => {
    let b = drop(Array(16).fill("ZZZZZZZZZ."), null, { pts: 40, rows: 3, here: 3, best: 3 });
    b = B.earn(b, false);
    assert.ok(b.g.every((r) => r === ".........."), "fresh grid");
    assert.deepEqual([b.tops, b.here, b.pts, b.rows, b.best], [1, 0, 40, 3, 3]);
    assert.ok(b.cur && b.mv === 1, "the piece is on the fresh grid, ready to play");
    assert.deepEqual(b.last, { top: true });
});

group("Block Drop: no pick since Dec 19, the next piece in line comes in on any right answer", () => {
    let b = B.newBoard("drop", 11);
    const q = b.q.slice();
    const one = B.earn(b, true), two = B.earn(b, false);
    assert.equal(one.offer, null, "right on the 1st try: no pick of 2");
    assert.equal(one.cur.t, q[0]); assert.equal(two.cur.t, q[0], "1st try or not, the same next piece");
    assert.deepEqual(one, two, "the 1st try changes nothing on the board");
    assert.equal(B.earn(one, true), one, "no second piece while one is out");
    // a pick kept from before Dec 19 still finishes: the other piece comes next
    const old = { ...b, offer: [q[0], q[1]], q: q.slice(2), mv: 1, cur: null };
    const pick1 = B.dropPick(old, 1);
    assert.equal(pick1.cur.t, q[1]); assert.equal(pick1.q[0], q[0]); assert.equal(pick1.offer, null);
    assert.equal(B.dropPick(one, 0), one, "nothing to pick on a new board");
});

/* ---------- Number Merge ---------- */
const merge = (t, extra = {}) => ({ ...B.newBoard("merge", 9), t, mv: 1, ...extra });

group("Number Merge: one line slides and joins once", () => {
    const L = (v) => B.slideLine(v);
    assert.deepEqual(L([2, 2, 2, 2]), { out: [4, 4, 0, 0], gain: 8, joined: [0, 1] });
    assert.deepEqual(L([2, 2, 4, 0]), { out: [4, 4, 0, 0], gain: 4, joined: [0] }, "a joined 4 does not join the next 4 in the same swipe");
    assert.deepEqual(L([4, 0, 4, 8]), { out: [8, 8, 0, 0], gain: 8, joined: [0] });
    assert.deepEqual(L([8, 8, 8, 0]), { out: [16, 8, 0, 0], gain: 16, joined: [0] }, "the pair nearest the edge joins first");
    assert.deepEqual(L([2, 4, 8, 16]), { out: [2, 4, 8, 16], gain: 0, joined: [] });
    assert.deepEqual(L([0, 0, 0, 2]), { out: [2, 0, 0, 0], gain: 0, joined: [] });
    assert.deepEqual(L([0, 0, 0, 0]), { out: [0, 0, 0, 0], gain: 0, joined: [] });
});

group("Number Merge: a swipe on the board", () => {
    const t = [2, 2, 0, 0, 0, 0, 0, 0, 4, 0, 4, 0, 0, 0, 0, 0];
    const b = B.mergeSlide(merge(t), "L");
    assert.equal(b.t[0], 4); assert.equal(b.t[8], 8);
    assert.deepEqual(b.last.joined, [0, 8]); assert.equal(b.last.gain, 12);
    assert.deepEqual([b.pts, b.mv, b.slides, b.top, b.best], [12, 0, 1, 8, 8]);
    assert.deepEqual(b.prev.t, t);
    assert.equal(b.t.filter(Boolean).length, 3, "one new tile");
    assert.ok([2, 4].includes(b.t[b.last.spawn]) && t[b.last.spawn] === 0 && ![0, 8].includes(b.last.spawn), "the new tile is in a square that was empty after the swipe");
    // the same board swiped right, up, down
    const R = B.mergeSlide(merge(t), "R"); assert.equal(R.t[3], 4); assert.equal(R.t[11], 8);
    const U = B.mergeSlide(merge(t), "U"); assert.deepEqual([U.t[0], U.t[1], U.t[2], U.t[4]], [2, 2, 4, 4]);
    assert.equal(U.last.gain, 0, "up: 2 over 4 do not join");
    const D = B.mergeSlide(merge([2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0]), "D");
    assert.equal(D.t[12], 4); assert.equal(D.t[8], 4); assert.equal(D.last.gain, 8);
});

group("Number Merge: a swipe that moves nothing, or no move earned, changes nothing", () => {
    const t = [2, 0, 0, 0, 4, 0, 0, 0, 8, 0, 0, 0, 2, 0, 0, 0];
    const b = merge(t);
    assert.equal(B.mergeSlide(b, "L"), b, "already against the left: the move is kept");
    assert.equal(B.mergeSlide(b, "U"), b, "2, 4, 8, 2 down the column: nothing moves up");
    assert.equal(B.mergeSlide(b, "X"), b);
    const none = { ...b, mv: 0 };
    assert.equal(B.mergeSlide(none, "R"), none, "no move earned");
});

group("Number Merge: Undo takes the swipe back and gives the move back; points stay", () => {
    const t = [2, 2, 0, 0, 0, 0, 0, 0, 4, 0, 4, 0, 0, 0, 0, 0];
    let b = B.mergeSlide(merge(t, { u: 1 }), "L");
    const u = B.mergeUndo(b);
    assert.deepEqual(u.t, t); assert.deepEqual([u.mv, u.u, u.pts, u.prev], [1, 0, 12, null]);
    assert.equal(B.mergeUndo(u), u, "no second Undo of the same swipe");
    const noU = B.mergeSlide(merge(t, { u: 0 }), "L");
    assert.equal(B.mergeUndo(noU), noU, "no Undo saved");
    const notYet = merge(t, { u: 2 });
    assert.equal(B.mergeUndo(notYet), notYet, "nothing to take back before a swipe");
    // earning: every right answer 3 slides (Dec 21, Eddie), 1st try also an Undo, saved up to 3
    let e = { ...B.newBoard("merge", 4) };
    e = B.earn(e, true); assert.deepEqual([e.mv, e.u], [3, 1]);
    e = B.earn(e, false); assert.deepEqual([e.mv, e.u], [6, 1]);
    for (let k = 0; k < 5; k++) e = B.earn(e, true);
    assert.equal(e.u, 3, "Undos stop at 3");
});

group("Number Merge: stuck boards and fresh boards", () => {
    const stuck = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2];
    assert.equal(B.canSlide(stuck), false);
    assert.equal(B.canSlide([2, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2, 4, 8, 16, 32]), true, "two 2s side by side");
    assert.equal(B.canSlide([2, 4, 2, 4, 2, 8, 16, 32, 64, 128, 256, 512, 4, 8, 16, 32]), true, "2 over 2 in column 0");
    assert.equal(B.canSlide([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 0]), true, "one empty square");
    for (const d of "LRUD") assert.equal(B.mergeSlide(merge(stuck), d).t, stuck);
    // swiping row 4 left fills the last gap at the right; a new 2 there leaves no pair (a 4 would sit under the 4)
    const nearly = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 0, 8, 16, 32];
    let s = null;
    for (let seed = 1; seed < 400 && !s; seed++) {
        const r = B.mergeSlide({ ...merge(nearly), s: seed }, "L");
        if (r !== null && r.t.join() !== nearly.join() && !B.canSlide(r.t)) s = r;
    }
    assert.ok(s && s.stuck === true, "stuck is set when no swipe is left");
    const f = B.mergeFresh({ ...s, u: 2, pts: 50, best: 64, mv: 1 });
    assert.equal(f.t.filter(Boolean).length, 2); assert.deepEqual([f.u, f.pts, f.best, f.mv, f.boards, f.stuck], [2, 50, 64, 1, s.boards + 1, false]);
    assert.equal(B.tilePower(2048), 11); assert.equal(B.tilePower(2), 1); assert.equal(B.tilePower(0), 0); assert.equal(B.tilePower(64), 6);
});

group("Number Merge: new tiles are 2s, about 1 in 10 a 4", () => {
    let fours = 0, all = 0;
    for (let seed = 1; seed <= 1500; seed++) { const b = B.newBoard("merge", seed); b.t.forEach((v) => { if (v) { all++; if (v === 4) fours++; else assert.equal(v, 2); } }); }
    assert.equal(all, 3000);
    assert.ok(fours / all > 0.08 && fours / all < 0.12, "share of 4s " + fours / all);
});

group("Number Merge: tiles wear names of their number and join by value (Dec 23)", () => {
    // 1/8 beside 12.5% slid left: they join into a 1/4, by any of its names, and the join is written out
    const f = Array(16).fill(""), t = Array(16).fill(0); t[0] = 2; t[2] = 2; t[3] = 4; f[0] = "1/8"; f[2] = "12.5%"; f[3] = "0.25";
    const b = B.mergeSlide({ ...merge(t), f, y: 0 }, "L");
    assert.deepEqual(b.t.slice(0, 2), [4, 4]); assert.equal(b.f[1], "0.25", "a tile that only moved keeps its name");
    assert.equal(b.last.eq.length, 1); assert.deepEqual(b.last.eq[0].slice(0, 2), ["1/8", "12.5%"]); assert.equal(b.last.eq[0][2], b.f[0]); assert.ok(namesOf(0, 4).includes(b.f[0])); assert.notEqual(b.f[0], "0.25", "the least used name comes first, so a pair looks different");
    assert.deepEqual(B.mergeUndo({ ...b, u: 1 }).f, f, "an Undo brings the names back too");
    // a board kept from before has no names: they come on, and nothing else changes
    const old = { ...merge([2, 4, 8, 16, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2]) }; delete old.f; delete old.y; delete old.up;
    const n = B.named(old); assert.deepEqual([n.t, n.pts, n.best, n.s], [old.t, old.pts, old.best, old.s]); n.t.forEach((v, i) => assert.ok(v ? namesOf(0, v).includes(n.f[i]) : n.f[i] === "")); assert.equal(B.named(n), n);
    assert.ok(B.mergeSlide({ ...old, prev: { t: old.t } }, "D").f.length === 16); assert.equal(B.mergeUndo({ ...old, u: 1, prev: { t: old.t } }).f.length, 16);
    // the next board brings the next family; colors help on level 1 only
    let y = B.newBoard("merge", 3); for (let k = 1; k <= FAMILIES.length; k++) { y = B.mergeFresh(y); assert.equal(y.y, k % FAMILIES.length); }
    assert.deepEqual([16, 32].map((top) => B.mergeColors({ top })), [true, false]);
    assert.ok(!namesOf(0, 256).some((x) => x.includes("√")) && B.newBoard("merge", 1, { up: true, y: 7 }).up === true && B.newBoard("merge", 1, { y: 7 }).y === 2);
});

/* ---------- Safe Grid ---------- */
const grid = (mines, extra = {}) => ({ ...B.newBoard("grid", 3), mines, mv: 1, ...extra });
// bottom row all mines, plus the two ends of the row above: worked counts below
const M10 = [48, 55, 56, 57, 58, 59, 60, 61, 62, 63];

group("Safe Grid: squares around a square", () => {
    const b = B.newBoard("grid", 1);
    assert.deepEqual(B.around(b, 0), [1, 8, 9]);
    assert.deepEqual(B.around(b, 9), [0, 1, 2, 8, 10, 16, 17, 18]);
    assert.deepEqual(B.around(b, 63), [54, 55, 62]);
    assert.equal(B.around(b, 7).length, 3); assert.equal(B.around(b, 15).length, 5);
});

group("Safe Grid: a number opens one square; a 0 opens everything around it; all safe squares open clears the board", () => {
    let b = grid(M10, { safe: 7, best: 9 });
    b = B.gridReveal(b, 49);
    assert.equal(b.c[49], "4", "(1,6): one mine beside it and three below"); assert.deepEqual([b.here, b.safe, b.mv, b.last.open], [1, 8, 0, 1]);
    b = B.gridReveal({ ...b, mv: 1 }, 40);
    assert.equal(b.c[40], "1"); assert.equal(b.here, 2);
    const before = b;
    b = B.gridReveal({ ...b, mv: 1 }, 0);
    // rows 0-4 are 0s, row 5 reads 1 1 0 0 0 0 1 1, row 6 reads (mine) 4 3 3 3 3 4 (mine): 54 safe squares, all open
    assert.equal(b.last.clear, true); assert.equal(b.last.open, 52);
    const rows = b.last.c.match(/.{8}/g);
    assert.deepEqual(rows, ["00000000", "00000000", "00000000", "00000000", "00000000", "11000011", ".433334.", "........"]);
    assert.deepEqual([b.clears, b.here, b.safe, b.best, b.mines, b.c], [1, 0, 8 + 1 + 52, 54, null, ".".repeat(64)], "a fresh board; totals kept");
    assert.equal(before.here + 52, 54);
});

group("Safe Grid: a mine costs that turn and stays on the board; nothing else is taken (Dec 23)", () => {
    let b = B.gridReveal(grid(M10, { safe: 30, best: 12, run: 0 }), 49);
    b = B.gridReveal({ ...b, mv: 1 }, 60);
    assert.deepEqual([b.booms, b.mv, b.here, b.safe, b.best, b.run, b.mines], [1, 0, 1, 31, 12, 0, M10]);
    assert.equal(b.c[60], "x", "the mine shows"); assert.equal(b.c[49], "4", "the open squares stay open"); assert.equal(b.last.boom, 60);
    const at = { ...b, mv: 1 }; assert.equal(B.gridReveal(at, 60), at, "a shown mine does nothing and keeps the move"); assert.equal(B.gridFlag(b, 60), b);
    b = B.gridReveal({ ...b, mv: 1 }, 40); assert.deepEqual([b.here, b.run], [2, 1], "the row of safe squares starts over; the board does not");
    b = B.gridReveal({ ...b, mv: 1 }, 0); assert.ok(b.last.clear, "a board with a mine on it can still be cleared"); assert.deepEqual([b.clears, b.best, b.run, b.here], [1, 53, 0, 0]);
    // a board kept from before Dec 23 has no run yet: no mine had been hit on it, so its open squares are the run
    const old = grid(M10, { here: 9 }); delete old.run; assert.equal(B.gridReveal(old, 49).best, 10);
});

group("Safe Grid: no board needs a guess, checked by trying every way the mines could be", () => {
    // the rules' own proof, checked the slow way: a proved square is the same in every layout that fits the open numbers
    const always = (b, i, mine) => {
        const hid = [], nums = []; for (let k = 0; k < 64; k++) if (/\d/.test(b.c[k])) nums.push(k); else if (b.c[k] !== "x") hid.push(k);
        const near = hid.filter((k) => nums.some((n) => B.around(b, n).includes(k))), at = new Map(); let ok = true, steps = 0;
        near.sort((x, y) => (x === i ? -1 : y === i ? 1 : 0)); at.set(i, !mine);   // look for a layout where the square is the other way round
        const fits = (last) => nums.every((n) => { const a = B.around(b, n), got = a.filter((k) => b.c[k] === "x" || at.get(k) === true).length, open = a.filter((k) => near.includes(k) && !at.has(k)).length; return got <= +b.c[n] && got + open >= +b.c[n]; });
        const go = (k) => { if (!ok || ++steps > 20000) return; if (k === near.length) { ok = false; return; } for (const v of [false, true]) { at.set(near[k], v); if (fits()) go(k + 1); at.delete(near[k]); if (!ok) return; } };
        if (fits()) go(1); return steps > 20000 ? null : ok;
    };
    let checked = 0, two = 0;
    for (let seed = 1; seed <= 60; seed++) for (const clears of [0, 1, 3]) {
        let b = B.gridReveal({ ...B.newBoard("grid", seed * 101), clears, mv: 1 }, (seed * 11) % 64), n = 1;
        while (!b.last.clear) {
            const p = B.proves(b), all = [...p], safe = all.filter(([, k]) => !k.mine); assert.ok(safe.length, "there is always a square the numbers prove safe (seed " + seed + ", clears " + clears + ")");
            if (clears === 0) assert.ok(B.proves(b, false).size && [...B.proves(b, false)].some(([, k]) => !k.mine), "the 1st board takes one number at a time");
            all.forEach(([i, k]) => { assert.equal(b.mines.includes(i), k.mine, "a proof is never wrong"); if (k.by.length === 2) two++; });
            if (seed <= 12 && n % 3 === 1) { const [i, k] = all[(seed + n) % all.length], r = always(b, i, k.mine); if (r !== null) { assert.equal(r, true, "every layout that fits agrees"); checked++; } }
            const s = safe[(seed + n) % safe.length]; b = B.gridReveal({ ...b, mv: 1 }, s[0]); assert.ok(b.last.boom == null); assert.deepEqual(b.last.how && b.last.how.mine, false, "the page can say what proved it"); n++;
            assert.ok(n < 60);
        }
        assert.equal(b.best, 54, "played by the numbers, no mine is ever hit");
    }
    assert.ok(checked > 60 && two > 50, checked + " proofs checked the slow way, " + two + " from two numbers");
    // the 3rd board on takes two numbers together somewhere
    for (let seed = 1; seed <= 40; seed++) { const b = B.gridReveal({ ...B.newBoard("grid", seed), clears: 2, mv: 1 }, 27); assert.ok(!B.solves(b, 27, false) && B.solves(b, 27, true)); }
    // a board kept from before that needs a guess starts fresh, totals kept; one that does not stays, flags, hit mines and all
    let guess = 0, kept = 0;
    for (let seed = 1; seed <= 80; seed++) {
        let r = seed * 7717; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, mines = new Set(); while (mines.size < 10) { const i = Math.floor(rnd() * 64); if (i !== 27 && !B.around({ w: 8, h: 8 }, 27).includes(i)) mines.add(i); }
        const old = B.gridReveal({ ...B.newBoard("grid", 1), mines: [...mines].sort((x, y) => x - y), mv: 1 }, 27); if (!old.mines) continue;
        const f = B.gridFair({ ...old, safe: 90, best: 41, clears: 2 }); if (f.mines) { kept++; const m = B.gridReveal({ ...old, mv: 1 }, old.mines[0]), w = B.gridFlag(m, [...m.c].findIndex((ch, i) => ch === "." && !m.mines.includes(i))); assert.equal(B.gridFair(w), w); } else { guess++; assert.deepEqual([f.safe, f.best, f.clears, f.here, f.c], [90, 41, 2, 0, ".".repeat(64)]); }
    }
    assert.ok(guess > 10 && kept > 20, guess + " old boards needed a guess, " + kept + " did not");
    // worked by hand: a 1 in the corner with one covered square beside it is a mine there; the same mine makes the next number's other squares safe
    const hand = { ...B.newBoard("grid", 1), mines: [1], c: "1." + ".".repeat(6) + "11" + ".".repeat(54) }, h = B.proves(hand);
    assert.deepEqual(h.get(1), { mine: true, by: [0] }); assert.deepEqual([h.get(2).mine, h.get(16).mine, h.has(3)], [false, false, false]);
});

group("Safe Grid: flags are free; a flagged square cannot be opened; a 0 opens a wrong flag", () => {
    let b = grid(M10, { mv: 0 });
    b = B.gridFlag(b, 20); assert.equal(b.c[20], "f"); assert.equal(b.mv, 0, "flags need no move");
    b = B.gridFlag(b, 63); assert.equal(b.c[63], "f");
    const f = { ...b, mv: 1 };
    assert.equal(B.gridReveal(f, 20), f, "a flagged square does nothing and keeps the move");
    assert.equal(B.gridFlag(B.gridFlag(b, 5), 5).c, b.c, "flag twice = no flag");
    const opened = B.gridReveal(f, 0);
    assert.equal(opened.last.c ? opened.last.c[20] : opened.c[20], "0", "the flood opened the wrong flag on a safe square");
    assert.equal((opened.last.c || opened.c)[63], "f", "a flag on a mine stays");
    const open = B.gridReveal(grid(M10), 49);
    assert.equal(B.gridFlag(open, 49), open, "an open square cannot be flagged");
    assert.equal(B.gridReveal({ ...open, mv: 1 }, 49).c, open.c, "an open square cannot be opened again");
    assert.equal(B.gridReveal({ ...open, mv: 1 }, 64).c, open.c); assert.equal(B.gridReveal({ ...open, mv: 1 }, -1).c, open.c);
});

group("Safe Grid: the first square is never a mine, nor the 8 around it; always 10 mines", () => {
    for (let seed = 1; seed <= 300; seed++) {
        const at = (seed * 7) % 64;
        const b = B.gridReveal({ ...B.newBoard("grid", seed), mv: 1 }, at);
        assert.ok(!b.last.boom, "seed " + seed);
        const mines = b.mines || b.last.mines;
        assert.equal(mines.length, 10); assert.deepEqual([...mines].sort((x, y) => x - y), mines); assert.equal(new Set(mines).size, 10);
        assert.ok(mines.every((m) => m !== at && !B.around(b, at).includes(m)));
        assert.equal((b.last.c || b.c)[at], "0", "so the first square always opens an area");
    }
});

group("Safe Grid: Safe Probe opens a sure-safe square, next to the open area, without using the move", () => {
    let b = { ...grid(M10), p: 2, mv: 0 };
    b = B.gridProbe(b);
    assert.equal(b.p, 1); assert.equal(b.mv, 0); assert.equal(b.last.why, "probe");
    assert.ok(!b.last.boom && !M10.includes(b.last.at));
    for (let seed = 1; seed <= 300; seed++) {
        let g = B.gridReveal({ ...B.newBoard("grid", seed), mv: 1, p: 3 }, 27);
        for (let k = 0; k < 3; k++) {
            if (!g.mines) break;
            const was = g; g = B.gridProbe(g);
            assert.ok(!g.last.boom, "a probe never hits a mine (seed " + seed + ")");
            const edge = []; for (let i = 0; i < 64; i++) if (was.c[i] === "." && !was.mines.includes(i) && B.around(was, i).some((j) => /\d/.test(was.c[j]))) edge.push(i);
            if (edge.length) assert.ok(edge.includes(g.last.at), "next to an open square");
        }
    }
    // before any square is open, a probe is a safe first square
    for (let seed = 1; seed <= 100; seed++) { const g = B.gridProbe({ ...B.newBoard("grid", seed), p: 1 }); assert.ok(!g.last.boom && g.p === 0); }
    const none = B.newBoard("grid", 1);
    assert.equal(B.gridProbe(none), none, "no probe saved");
    let e = B.newBoard("grid", 2); e = B.earn(e, true); assert.deepEqual([e.mv, e.p], [1, 1]);
    for (let k = 0; k < 5; k++) e = B.earn(e, true);
    assert.equal(e.p, 3, "probes stop at 3");
    assert.equal(B.gridReveal({ ...B.newBoard("grid", 1), mv: 0 }, 5).c, ".".repeat(64), "no move earned: nothing opens");
});

/* ---------- random play: the rules hold over thousands of moves, boards never change in place, scores only go up ---------- */
const countMines = (b, i) => B.around(b, i).filter((j) => b.mines.includes(j)).length;
group("random play", () => {
    for (const seed of [1, 2, 3, 77, 2026]) {
        let r = seed * 9301; const rand = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
        let d = freeze(B.newBoard("drop", seed)), m = freeze(B.newBoard("merge", seed)), g = freeze(B.newBoard("grid", seed));
        let dLand = 0;
        for (let step = 0; step < 1500; step++) {
            const first = rand() < 0.5;
            // Block Drop
            let d2 = B.earn(d, first);
            if (d2.offer) d2 = B.dropPick(d2, rand() < 0.5 ? 0 : 1);
            for (let k = Math.floor(rand() * 6); k > 0; k--) { const a = rand(); d2 = a < 0.3 ? B.dropShift(d2, -1) : a < 0.6 ? B.dropShift(d2, 1) : a < 0.9 ? B.dropTurn(d2, rand() < 0.5 ? 1 : -1) : B.dropStep(d2); }
            d2 = freeze(B.dropLand(d2)); dLand++;
            assert.ok(d2.pts >= d.pts && d2.rows >= d.rows && d2.best >= d.best && d2.best >= d2.here, "drop scores only go up");
            assert.equal(d2.pts - d.pts, B.DROP.pts[d2.last.rows]);
            assert.ok(d2.g.length === 16 && d2.g.every((row) => row.length === 10 && row.includes(".")), "no full row stays");
            assert.equal(d2.pieces, dLand);
            d = d2;
            // Number Merge
            let m2 = B.earn(m, first);
            if (m2.stuck) m2 = m2.u && m2.prev ? B.mergeUndo(m2) : B.mergeFresh(m2);
            const sum0 = m2.t.reduce((a, v) => a + v, 0), was = m2;
            m2 = freeze(B.mergeSlide(m2, "LRUD"[Math.floor(rand() * 4)]));
            if (m2 !== was) {
                const sum1 = m2.t.reduce((a, v) => a + v, 0);
                assert.ok(sum1 - sum0 === 2 || sum1 - sum0 === 4, "joining keeps the total; only the new tile adds");
                assert.equal(m2.pts - was.pts, m2.last.gain);
                assert.ok(m2.t.every((v) => v === 0 || (v & (v - 1)) === 0), "every tile is a power of 2");
                assert.equal(m2.stuck, !B.canSlide(m2.t));
            }
            m2.t.forEach((v, i) => assert.ok(v ? namesOf(m2.y, v).includes(m2.f[i]) : m2.f[i] === "", "every tile wears a name of its own number"));
            if (rand() < 0.1 && m2.u && m2.prev) m2 = freeze(B.mergeUndo(m2));
            assert.ok(m2.pts >= m.pts && m2.best >= m.best && m2.best >= m2.top, "merge scores only go up");
            m = { ...m2, mv: 0 }; freeze(m);
            // Safe Grid
            let g2 = B.earn(g, first);
            if (rand() < 0.2) { const i = Math.floor(rand() * 64); g2 = B.gridFlag(g2, i); }
            if (g2.p && rand() < 0.3) g2 = B.gridProbe(g2);
            const hidden = []; for (let i = 0; i < 64; i++) if (g2.c[i] === ".") hidden.push(i);
            if (hidden.length) g2 = B.gridReveal(g2, hidden[Math.floor(rand() * hidden.length)]);
            g2 = freeze(g2);
            assert.ok(g2.safe >= g.safe && g2.best >= g.best && g2.best >= g2.run && g2.run <= g2.here, "grid scores only go up");
            if (g2.mines) {
                assert.equal(g2.mines.length, 10);
                let open = 0;
                for (let i = 0; i < 64; i++) if (/\d/.test(g2.c[i])) { open++; assert.ok(!g2.mines.includes(i)); assert.equal(+g2.c[i], countMines(g2, i)); }
                assert.equal(open, g2.here);
            } else assert.equal(g2.here, 0);
            g = { ...g2, mv: 0 }; freeze(g);
        }
        assert.ok(d.pieces === 1500 && m.best >= 32 && g.safe > 100, "random play gets somewhere (seed " + seed + ": tile " + m.best + ", safe " + g.safe + ")");
        if (seed === 1) console.log("  random play, seed 1: Block Drop " + d.rows + " rows, " + d.tops + " fresh grids; Merge best tile " + m.best + "; Safe Grid " + g.safe + " safe squares, " + g.clears + " cleared, " + g.booms + " mines");
        // same seed + same moves = same game (a class race later)
        assert.deepEqual(copy(d), d);
    }
    // replaying a fixed list of moves from the same seed twice gives the same boards
    const play = () => { let b = B.newBoard("drop", 314); for (let k = 0; k < 40; k++) { b = B.earn(b, k % 3 === 0); if (b.offer) b = B.dropPick(b, k % 2); b = B.dropShift(b, (k % 5) - 2); b = B.dropTurn(b, 1); b = B.dropLand(b); } return b; };
    assert.deepEqual(play(), play());
});

group("Block Drop: the piece falls on its own and locks where it lands", () => {
    let b = B.earn(B.newBoard("drop", 9), false);
    const y0 = b.cur.y, t = b.cur.t, start = b;
    const f = B.dropFall(b);
    assert.equal(f.cur.y, y0 + 1, "one row down");
    assert.equal(f.cur.t, t); assert.equal(f.pieces, 0, "still in play"); assert.equal(f.mv, 1, "the move is not used yet");
    assert.deepEqual(b, start, "the board passed in is not changed");
    // falling until it can't: the same as dropping it straight down
    let n = 0; while (b.cur && n < 40) { b = B.dropFall(b); n++; }
    const straight = B.dropLand(B.earn(B.newBoard("drop", 9), false));
    assert.equal(b.cur, null, "it locked"); assert.deepEqual(b.g, straight.g, "it rests where Drop would put it");
    assert.equal(b.pieces, 1); assert.equal(b.mv, 0, "landing uses the move");
    assert.ok(n <= B.DROP.h + 1, "it reaches the floor in at most one tick a row");
    // a slide on the way down changes where it lands
    let s2 = B.earn(B.newBoard("drop", 9), false); s2 = B.dropFall(s2); s2 = B.dropShift(s2, -1); s2 = B.dropShift(s2, -1);
    while (s2.cur) s2 = B.dropFall(s2);
    assert.notDeepEqual(s2.g, straight.g);
    // a full row still clears when the fall locks the piece
    const rows = Array(16).fill("..........").map((r, y) => (y === 15 ? "IIII..IIII" : r));
    let c = drop(rows, { t: "O", r: 0, x: 4, y: 13 });
    c = B.dropFall(c); assert.equal(c.cur.y, 14);
    c = B.dropFall(c); assert.equal(c.cur, null); assert.equal(c.last.rows, 1); assert.equal(c.pts, 10);
    assert.equal(B.dropFall(c), c, "no piece out: nothing to do");
});

group("Number Merge: each slide has a countdown, shorter at each level; at 0 a tile drops in", () => {
    const M = (t, more) => ({ ...B.newBoard("merge", 5), t: t.concat(Array(16 - t.length).fill(0)), top: Math.max(...t), best: Math.max(...t), mv: 3, ...more });
    assert.deepEqual([2, 16, 32, 64, 128, 256, 512, 2048].map((v) => B.mergeLevel(M([v]))), [1, 1, 2, 3, 4, 5, 6, 6]);
    assert.equal(B.mergeMs(M([2])), 10000, "the first slide of a set has a little longer"); assert.equal(B.mergeMs(M([2], { mv: 2 })), 8000); assert.equal(B.mergeMs(M([512], { mv: 1 })), 3500);
    const b = M([2, 4, 8], { u: 1 }), l = B.mergeLate(b);
    assert.equal(l.mv, 2, "the slide is used up"); assert.deepEqual(l.t.slice(0, 3), [2, 4, 8], "nothing slid");
    assert.equal(l.t.filter(Boolean).length, 4, "one new tile"); assert.ok(l.last.late); assert.equal(l.pts, b.pts); assert.equal(l.slides, b.slides);
    assert.deepEqual(B.mergeUndo(l).t, b.t, "an Undo takes it back"); assert.equal(B.mergeUndo(l).mv, 3);
    const none = M([2], { mv: 0 }); assert.equal(B.mergeLate(none), none, "no slide waiting: nothing to do");
    const full = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 8, 0], s = B.mergeLate(M(full)); assert.ok(s.t[15] > 0); assert.equal(s.stuck, !B.canSlide(s.t));
});

group("Block Drop: a level every 2 rows cleared on a grid, and each level falls faster", () => {
    const at = (here) => ({ ...B.newBoard("drop", 1), here });
    assert.deepEqual([0, 1, 2, 3, 4, 17, 18, 60].map((h) => B.dropLevel(at(h))), [1, 1, 2, 2, 3, 9, 10, 10]);
    for (let i = 1; i < B.DROP.falls.length; i++) assert.ok(B.DROP.falls[i] < B.DROP.falls[i - 1], "level " + (i + 1) + " is faster");
    assert.equal(B.dropMs(at(0)), 700); assert.equal(B.dropMs(at(60)), 150, "the top speed holds");
    // clearing the 2nd row moves up a level; a grid that fills up starts over at level 1 and keeps the rows
    const rows = Array(16).fill("..........").map((r, y) => (y === 15 ? "IIII..IIII" : r));
    const c = B.dropLand({ ...drop(rows, { t: "O", r: 0, x: 4, y: 0 }), here: 1, rows: 1 });
    assert.equal(c.here, 2); assert.equal(B.dropLevel(c), 2);
    const f = B.earn({ ...c, g: Array(16).fill("I.IIIIIIII") }, true);
    assert.ok(f.last.top); assert.equal(B.dropLevel(f), 1); assert.equal(f.rows, 2);
    assert.equal(B.dropLevel({ ...c, here: undefined }), 1, "an odd kept board still plays");
});

group("summary", () => {
    assert.deepEqual(B.summary({ ...B.newBoard("drop", 1), pieces: 12, best: 3, pts: 70, rows: 4 }), { k: "drop", moves: 12, best: 3, score: 70, total: 4 });
    assert.deepEqual(B.summary({ ...B.newBoard("merge", 1), slides: 30, best: 128, pts: 600, boards: 2 }), { k: "merge", moves: 30, best: 128, score: 600, total: 2 });
    assert.deepEqual(B.summary({ ...B.newBoard("grid", 1), reveals: 9, best: 40, safe: 75, clears: 1 }), { k: "grid", moves: 9, best: 40, score: 75, total: 1 });
});

console.log("arcade boards: " + groups + " groups pass");
