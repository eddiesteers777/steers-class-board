// The math manipulative panels' model (js/manipCore.js): equation balance, chance lab, line explorer,
// transformations, Pythagorean squares, integer counters, and cleaning their saved state.
// Run: node tools/board/manip.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import * as M from "../../js/manipCore.js";
import * as G from "../../js/guessCore.js";
import { toolStart, isTool } from "../../js/pushCore.js";

let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAIL", name); throw e; } };

t("equations parse", () => {
    assert.deepEqual(M.parseEq("3x + 7 = 22"), [3, 7, 0, 22]);
    assert.deepEqual(M.parseEq("2x - 3 = x + 5"), [2, -3, 1, 5]);
    assert.deepEqual(M.parseEq("−x+4=10"), [-1, 4, 0, 10]);
    assert.deepEqual(M.parseEq("5 = 2x − 1"), [0, 5, 2, -1]);
    assert.deepEqual(M.parseEq("x + x + 2 = 8"), [2, 2, 0, 8]);
    ["", "3x + 7", "3x = 2 = 1", "3y = 9", "1.5x = 3", "x = x"].forEach((s) => assert.ok(M.parseEq(s).err, s));
    assert.match(M.parseEq("2x + 1 = 2x + 3").err, /No x/);
    assert.match(M.parseEq("13x = 26").err, /Keep it/);
});
t("the balance solves 3x + 7 = 22 step by step", () => {
    const B = M.balDefault(); assert.equal(M.solveOf(B.e), 5); assert.ok(M.balanced(B)); assert.equal(M.eqText(B.s), "3x + 7 = 22");
    assert.equal(M.balAdd(B, "L", "u", -1), ""); assert.ok(!M.balanced(B)); assert.ok(M.balTilt(B) > 0, "the right pan drops when the left loses a tile");
    M.balUndo(B); assert.ok(M.balanced(B));
    assert.equal(M.balBoth(B, "-", 7, "u"), ""); assert.equal(M.eqText(B.s), "3x = 15"); assert.ok(M.balanced(B)); assert.equal(M.balSolved(B), null);
    assert.match(M.balBoth(B, "/", 2), /equal groups/);
    assert.equal(M.balBoth(B, "/", 3), ""); assert.deepEqual(M.balSolved(B), { side: "L", v: 5 }); assert.equal(B.h.length, 2); assert.equal(B.h[1].l, "÷ 3");
    assert.equal(M.balBoth(B, "+", 1, "x"), ""); assert.equal(M.eqText(B.s), "2x = x + 5");
});
t("x on both sides, negatives", () => {
    const B = M.balDefault(); M.balSet(B, M.parseEq("2x - 3 = x + 5")); assert.equal(M.solveOf(B.e), 8);
    M.balBoth(B, "-", 1, "x"); M.balBoth(B, "+", 3, "u"); assert.equal(M.eqText(B.s), "x = 8"); assert.deepEqual(M.balSolved(B), { side: "L", v: 8 });
    assert.equal(M.sideText(-1, -2), "−x − 2"); assert.equal(M.sideText(0, 0), "0"); assert.equal(M.sideText(0, -4), "−4");
});
t("the pans have a limit", () => { const B = M.balDefault(); assert.match(M.balBoth(B, "+", 30, "u"), /Too many/); assert.equal(M.eqText(B.s), "3x + 7 = 22"); });

t("chance outcomes add to 1", () => {
    const C = M.chanceDefault(); const sum = (c) => M.outcomes(c).reduce((a, o) => a + o[1], 0);
    assert.ok(Math.abs(sum(C) - 1) < 1e-12); M.chanceWeight(C, 0, 2); assert.deepEqual(M.fracOf(C, 0), [1, 2]); assert.deepEqual(M.fracOf(C, 1), [1, 6]);
    M.chanceMode(C, "dice", true); assert.equal(M.outcomes(C).length, 11); assert.ok(Math.abs(sum(C) - 1) < 1e-12); assert.deepEqual(M.fracOf(C, 5), [1, 6]); assert.deepEqual(M.fracOf(C, 0), [1, 36]);
    M.chanceMode(C, "coin"); assert.deepEqual(C.t, [0, 0]);
});
t("chance runs tally and land the spinner in its slice", () => {
    let seed = 7; const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const C = M.chanceDefault(); M.chanceRun(C, 1000, rng); assert.equal(M.trials(C), 1000); assert.ok(C.t.every((x) => x > 180 && x < 320), C.t.join());
    for (let i = 0; i < 50; i++) {
        M.chanceRun(C, 1, rng); const deg = ((360 - (C.rot % 360)) % 360), tot = C.w.reduce((a, x) => a + x, 0);
        const start = C.w.slice(0, C.last).reduce((a, x) => a + x, 0) / tot * 360; assert.ok(deg >= start && deg <= start + C.w[C.last] / tot * 360, "pointer in slice");
    }
    const D = M.chanceDefault(); M.chanceMode(D, "dice", true); M.chanceRun(D, 1, rng); assert.equal(D.dv.length, 2); assert.equal(D.last, D.dv[0] + D.dv[1] - 2);
});

t("line: slope, intercept, equation", () => {
    const L = M.lineDefault(); assert.equal(M.lineEq(L), "y = 2/3x + 1");
    M.linePoint(L, "a", 0, 0); M.linePoint(L, "b", 2, 4); assert.equal(M.lineEq(L), "y = 2x"); assert.ok(M.lineOf(L).prop);
    M.linePoint(L, "b", -3, 3); assert.equal(M.lineEq(L), "y = −x");
    M.linePoint(L, "a", 1, 2); M.linePoint(L, "b", 3, 1); assert.equal(M.lineEq(L), "y = −1/2x + 5/2");
    M.linePoint(L, "b", 1, 5); assert.equal(M.lineEq(L), "x = 1");
    M.linePoint(L, "b", 4, 2); assert.equal(M.lineEq(L), "y = 2");
    assert.equal(M.linePoint(L, "b", 1, 2), false, "the two points stay apart");
});

t("transformations", () => {
    const X = M.xfDefault(); assert.deepEqual(M.xfImage(X), [[1, 1], [4, 1], [1, 3]]); assert.equal(M.xfRule(X), "(x, y) → (x, y)");
    M.xfDo(X, "rx"); assert.deepEqual(M.xfImage(X), [[1, -1], [4, -1], [1, -3]]); assert.equal(M.xfRule(X), "(x, y) → (x, −y)");
    M.xfDo(X, "t1,0"); M.xfDo(X, "t1,0"); M.xfDo(X, "t0,2"); assert.equal(X.ops.length, 2); assert.equal(X.ops[1], "t2,2"); assert.equal(M.xfRule(X), "(x, y) → (x + 2, −y + 2)");
    const Y = M.xfDefault(); M.xfDo(Y, "r90"); assert.deepEqual(M.xfImage(Y), [[-1, 1], [-1, 4], [-3, 1]]); assert.equal(M.xfRule(Y), "(x, y) → (−y, x)");
    M.xfDo(Y, "r270"); assert.deepEqual(M.xfImage(Y), [[1, 1], [4, 1], [1, 3]]);
    const Z = M.xfDefault(); M.xfDo(Z, "dh"); assert.deepEqual(M.xfImage(Z)[1], [2, 0.5]); assert.equal(M.xfRule(Z), "(x, y) → (½x, ½y)"); assert.equal(M.ptText([2, -0.5]), "(2, −0.5)");
    M.xfDo(Z, "d2"); M.xfDo(Z, "d2"); assert.ok(!M.xfOff(Z)); M.xfDo(Z, "d2"); assert.ok(M.xfOff(Z));
    assert.equal(M.moveOf("t-3,2").n, "Translate (−3, 2)");
});

t("Pythagorean squares", () => {
    assert.deepEqual([M.pyOf({ a: 3, b: 4 }).cText, M.pyOf({ a: 3, b: 4 }).whole], ["5", true]);
    const p = M.pyOf({ a: 5, b: 5 }); assert.equal(p.cText, "√50"); assert.equal(p.simple, "5√2"); assert.equal(M.pyOf({ a: 2, b: 3 }).simple, "");
});

t("integer counters", () => {
    const K = M.ctDefault(); assert.equal(M.ctValue(K), -2);
    assert.equal(M.ctTake(K, "p"), ""); assert.equal(M.ctTake(K, "p"), ""); assert.equal(M.ctTake(K, "p"), ""); assert.match(M.ctTake(K, "p"), /zero pair/);
    M.ctPair(K); assert.equal(M.ctValue(K), -5); assert.equal(M.ctTake(K, "p"), ""); assert.equal(M.ctValue(K), -6);
    const J = { p: 4, n: 6, pr: false }; assert.equal(M.ctClear(J), 4); assert.deepEqual([J.p, J.n], [0, 2]);
    assert.match(M.ctAdd({ p: 20, n: 0 }, "p"), /holds/);
});

t("expression area model", () => {
    assert.equal(M.exFactored(3, 2, 3) + " = " + M.exExpanded(3, 2, 3), "3(2x + 3) = 6x + 9");
    assert.equal(M.exFactored(-2, 1, -3) + " = " + M.exExpanded(-2, 1, -3), "−2(x − 3) = −2x + 6");
    assert.equal(M.exLin(-1, 0), "−x"); assert.equal(M.exLin(4, -7), "4x − 7");
    assert.deepEqual(M.exParts({ a: -3, b: 1, c: -3 }), [-3, 9]);
    const E = M.exDefault();
    E.r = 2; let R = M.exRows(E); assert.equal(R.even, false); assert.equal(R.lq, 1); assert.equal(R.lx, 0);
    E.r = 3; R = M.exRows(E); assert.equal(R.even, true); assert.equal(R.best, true); assert.equal(R.inside, "2x + 3");
    Object.assign(E, { p: 12, q: 18, r: 2 }); R = M.exRows(E); assert.equal(R.even, true); assert.equal(R.best, false); assert.equal(R.gcf, 6);
    Object.assign(E, { p: 4, q: -6, r: 2 }); assert.equal(M.exRows(E).inside, "2x − 3");
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 100; i++) { M.exNewFactor(E, rnd); assert.ok(M.gcd(E.p, E.q) >= 2 && E.p >= 1 && E.p <= M.EX_P && Math.abs(E.q) <= M.EX_Q && E.r === 1, E.p + "," + E.q); }
    const c = M.cleanMt({ area: { m: "fac", a: 0, b: 99, c: "x", look: "zz", rv: [1], p: 0, q: -50, r: 9 } }).area;
    assert.deepEqual([c.m, c.a, c.b, c.c, c.look, c.rv, c.p, c.q, c.r], ["fac", 3, M.EX_B, 3, "tiles", [true, false], 6, -M.EX_Q, M.EX_R]);
    assert.equal(M.mtChip("area", { mt: { area: M.exDefault() } }).v, "3(2x + 3) = 6x + 9");
});

t("rational number line", () => {
    const N = M.nlDefault();
    assert.equal(M.nlSum(N), "−1 1/2 + 2 3/4 = 1 1/4");
    N.op = "−"; assert.equal(M.nlSum(N), "−1 1/2 − 2 3/4 = −4 1/4"); assert.equal(M.nlMove(N), -11);
    N.q = -6; assert.equal(M.nlSum(N), "−1 1/2 − (−1 1/2) = 0");
    N.op = "+"; N.q = 6; assert.equal(M.nlEnd(N), 0);
    N.f = "dec"; assert.equal(M.nlSum(N), "−1.5 + 1.5 = 0");
    assert.equal(M.nlText(-5, 3, "frac"), "−1 2/3"); assert.equal(M.nlText(1, 3, "dec"), "0.3\u0305"); assert.equal(M.nlText(10, 4, "frac"), "2 1/2"); assert.equal(M.nlText(3, 10, "dec"), "0.3");
    assert.deepEqual(M.nlDec(-7, 3), { s: "−2.", rep: "3" });
    assert.deepEqual(M.nlParts(6, 8), { neg: false, w: 0, num: 3, den: 4, zero: false });
    // limits: nothing leaves −10..10
    const L = Object.assign(M.nlDefault(), { p: 30, q: 10 });
    assert.equal(M.nlStep(L, "q", 1), false); assert.equal(M.nlStep(L, "p", -1), true); assert.equal(L.p, 29);
    assert.equal(M.nlSet(L, "q", 12), false); assert.equal(M.nlSet(L, "q", -40), true); assert.equal(M.nlStep(L, "p", 12), false);
    // changing the step size keeps the values close
    const D = M.nlDefault(); M.nlDen(D, 2); assert.deepEqual([D.d, D.p, D.q], [2, -3, 6]); M.nlDen(D, 10); assert.deepEqual([D.p, D.q], [-15, 30]);
    D.m = "dist"; D.a = -25; D.b = 13;
    assert.equal(M.nlSum(Object.assign({}, D, { f: "dec" })), "|1.3 − (−2.5)| = 3.8");
    assert.equal(M.nlSum(D, true), "|1 3/10 − (−2 1/2)| = ?");
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const R = M.nlDefault();
    for (let i = 0; i < 100; i++) { M.nlNew(R, rnd); const e = M.nlEnd(R); assert.ok(R.q !== 0 && Math.abs(e) <= M.NL_MAX * R.d && Math.abs(R.p) <= 4 * R.d, M.nlSum(R)); }
    R.m = "dist"; for (let i = 0; i < 50; i++) { M.nlNew(R, rnd); assert.ok(R.a !== R.b, M.nlSum(R)); }
    const c = M.cleanMt({ nl: { m: "zz", d: 7, f: "dec", op: "x", p: 999, q: "a", a: -999, b: 3.4, hide: 1 } }).nl;
    assert.deepEqual([c.m, c.d, c.f, c.op, c.p, c.q, c.a, c.b, c.hide], ["add", 4, "dec", "+", 40, 0, -40, 3, true]);
    assert.equal(M.mtChip("nl", { mt: { nl: M.nlDefault() } }).v, "−1 1/2 + 2 3/4 = 1 1/4");
    assert.equal(M.mtChip("nl", { mt: { nl: Object.assign(M.nlDefault(), { hide: true }) } }).v, "−1 1/2 + 2 3/4 = ?");
});

t("function machine", () => {
    const F = M.fnDefault();
    assert.equal(M.fnRule(F), "2x + 1");
    assert.equal(M.fnRule({ a: -1, b: -4, q: true }), "−x² − 4");
    assert.equal(M.fnRule({ a: 0, b: -3, q: false }), "−3");
    assert.equal(M.fnRule({ a: 1, b: 0, q: false }), "x");
    F.ins = [1, 2, -3]; assert.deepEqual(M.fnPairs(F), [[1, 3], [2, 5], [-3, -5]]);
    assert.equal(M.fnOut({ a: 2, b: 1, q: true }, -2), 9);
    assert.deepEqual(M.fnTest([[1, 2], [2, 2]]), { ok: true, shared: true });
    assert.deepEqual(M.fnTest([[3, 8], [1, 2], [3, 5]]), { ok: false, x: 3, ys: [5, 8] });
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    let yes = 0, no = 0;
    for (let i = 0; i < 200; i++) { M.fnNewSet(F, rnd); assert.ok(F.ps.length >= 4 && F.ps.length <= 6); M.fnTest(F.ps).ok ? yes++ : no++; }
    assert.ok(yes > 50 && no > 50, yes + " / " + no);
    const G = M.fnDefault(); M.fnMystery(G, rnd); assert.equal(G.hide, true); assert.deepEqual(G.ins, []); assert.ok(G.a !== 0);
    const c = M.cleanMt({ fn: { m: "test", a: 99, b: -99, ins: [1, "x", 50, 2, 3, 4, 5, 6, 7, 8, 9], v: "nope", ps: [[1, 2], [3], "x"], g: "f", sh: 1 } }).fn;
    assert.equal(c.a, M.FN_A); assert.equal(c.b, -M.FN_B); assert.deepEqual(c.ins, [2, 3, 4, 5, 6, 7, 8, 9]); assert.equal(c.v, "table"); assert.deepEqual(c.ps, [[1, 2]]); assert.equal(c.sh, true);
    assert.equal(M.mtChip("fn", { mt: { fn: M.fnDefault() } }).v, "y = 2x + 1");
});
t("function machine: any input, find my rule, the change", () => {
    const F = Object.assign(M.fnDefault(), { a: 3, b: -2, hide: true, ins: [1, 4] });
    assert.deepEqual(M.fnTry(F, (x) => 3 * x - 2), { ok: true });
    assert.deepEqual(M.fnTry(F, (x) => -2 + x * 3), { ok: true });
    assert.deepEqual(M.fnTry(F, (x) => 3 * x + 1), { ok: false, x: 4, mine: 13, real: 10 }, "an input already tried comes first");
    assert.deepEqual(M.fnTry(Object.assign({}, F, { ins: [] }), (x) => x + 2 * x * (x === 5 ? 2 : 1) - 2), { ok: false, x: 5, mine: 23, real: 13 }, "else the one nearest 0");
    assert.equal(M.fnTry(Object.assign({}, F, { ins: [] }), (x) => 1 / x).x, 0, "no value at 0 is a miss");
    assert.equal(M.fnTry(Object.assign({}, F, { ins: [] }), (x) => 1 / x).mine, null);
    const S = M.fnSteps(Object.assign({}, F, { ins: [4, 1, 2, 1, 6] }));
    assert.deepEqual(S.rows.map((r) => [r.x, r.y, r.dx, r.dy]), [[1, 1, null, null], [2, 4, 1, 3], [4, 10, 2, 6], [6, 16, 2, 6]]);
    assert.equal(S.lin, true);
    assert.equal(M.fnSteps(Object.assign({}, F, { q: true, ins: [0, 1, 2] })).lin, false);
    assert.equal(M.fnSteps(Object.assign({}, F, { ins: [0, 1] })).lin, null);
    const c = M.cleanMt({ fn: { so: 1, gs: "y = 2x + 1".repeat(9) } }).fn; assert.equal(c.so, true); assert.equal(c.gs.length, M.FN_GS);
    const G2 = Object.assign(M.fnDefault(), { gs: "y = x" }); M.fnMystery(G2); assert.equal(G2.gs, "");
    const T2 = { mt: { fn: F } }, q = G.guessFor("fn", T2.mt.fn);
    assert.match(G.checkGuess(q.ans, "y = 3x + 5").msg, /^At x = 4 your rule gives 17, but the machine gives 10\. The slope is right/);
    assert.match(G.checkGuess(q.ans, "y = x²").msg, /^At x = 4 your rule gives 16, but the machine gives 10\. Try 4 in the machine\./);
    assert.ok(G.checkGuess(q.ans, "3x − 2").ok);
    assert.equal(JSON.parse(toolStart("fn", { mt: { fn: Object.assign(M.fnDefault(), { gs: "y = x" }) } })).gs, "", "each student tests their own rule");
});

t("angle explorer", () => {
    const A = M.angDefault();
    assert.deepEqual(M.angVals(A).slice(1), [120, 60, 60, 120, 120, 60, 60, 120]);
    for (const k of M.ANG_KINDS) M.ANG_PAIRS[k].pairs.forEach(([i, j]) => assert.equal(M.angPair(A, i, j).ok, true, k + " " + i + "," + j));
    assert.equal(M.angPair(A, 3, 6).name, "Alternate interior"); assert.equal(M.angPair(A, 4, 6).name, "Same-side interior");
    const N = Object.assign(M.angDefault(), { np: true });
    assert.equal(M.angPair(N, 2, 6).ok, false); assert.equal(M.angPair(N, 2, 3).ok, true, "vertical angles match even when the lines are not parallel");
    const d = M.triAngles([[0, 0], [100, 0], [0, 100]]).deg; assert.deepEqual(d, [90, 45, 45]);
    for (let n = 0; n < 50; n++) { const t = [[20 + n, 190], [330 - n, 180], [100 + 3 * n, 30 + n]]; assert.equal(M.triAngles(t).deg.reduce((a, b) => a + b, 0), 180); }
    assert.equal(M.triOk([[20, 100], [300, 100], [160, 100]]), false, "a flat triangle is not allowed");
    const c = M.cleanMt({ angle: { m: "tri", a: 500, pk: "evil", sel: [9, 3, 3, 4, 5], rv: ["x"], t: [[0, 0], [1, 1], [2, 2]], torn: 1 } }).angle;
    assert.deepEqual([c.m, c.a, c.pk, c.sel, c.rv, c.torn], ["tri", 150, "", [3, 4], [], true]);
    assert.deepEqual(c.t, M.angDefault().t);
});

t("inequality balance", () => {
    const r = M.parseRel("3x + 7 < 22"); assert.deepEqual([r.e, r.r], [[3, 7, 0, 22], "<"]);
    assert.equal(M.parseRel("2x - 1 >= x + 4").r, "≥"); assert.equal(M.parseRel("x+1 <= 5").r, "≤"); assert.equal(M.parseRel("2x = 8").r, "=");
    assert.ok(M.parseRel("3x < 5 < 9").err); assert.ok(M.parseRel("x + 1 < x + 4").err);
    const B = M.balDefault(); M.balSet(B, r.e, r.r); assert.ok(M.isIneq(B)); assert.equal(M.eqText(B.s, B.r), "3x + 7 < 22");
    M.balTry(B, 2); assert.deepEqual(M.balTryWeights(B), { L: 13, R: 22, x: 2 }); assert.ok(M.balTrue(B)); assert.ok(M.balTilt(B) > 0, "13 < 22: the right pan is heavier");
    M.balTry(B, 7); assert.ok(!M.balTrue(B)); assert.ok(M.balTilt(B) < 0); M.balTry(B, 99); assert.equal(B.t, M.BAL_TRY); assert.deepEqual(B.tr, [2, 7, 10]);
    assert.deepEqual(M.ineqSol(B), { b: 5, r: "<" });
    assert.equal(M.balBoth(B, "-", 7, "u"), ""); assert.equal(M.balBoth(B, "/", 3, ""), ""); assert.deepEqual(M.balSolved(B), { side: "L", v: 5, r: "<" });
    const N = M.balDefault(); M.balSet(N, [-2, 3, 0, 11], "<");   // −2x + 3 < 11
    assert.deepEqual(M.ineqSol(N), { b: -4, r: ">" });
    M.balBoth(N, "-", 3, "u"); assert.equal(M.balBoth(N, "/-", 2, ""), ""); assert.equal(N.r, ">", "dividing by a negative flips the sign");
    assert.equal(M.eqText(N.s, N.r), "x > −4"); assert.deepEqual(M.balSolved(N), { side: "L", v: -4, r: ">" });
    M.balUndo(N); assert.equal(N.r, "<"); assert.equal(M.eqText(N.s, N.r), "−2x < 8");
    const R = M.balDefault(); M.balSet(R, [0, 4, 1, 1], "≤"); assert.deepEqual(M.balSolved({ ...R, s: [0, 3, 1, 0] }), { side: "R", v: 3, r: "≥" }, "3 ≤ x reads as x ≥ 3");
    const c = M.cleanMt({ balance: { e: [3, 7, 0, 22], s: [3, 7, 0, 22], r: "<", er: "<", t: "9", tr: [1, "x", 50, 2], sh: 1, h: [{ s: [3, 7, 0, 22], l: "x", r: "!!" }] } }).balance;
    assert.deepEqual([c.r, c.er, c.t, c.tr, c.sh, c.h[0].r], ["<", "<", 9, [1, 2], true, "="]);
    assert.equal(M.mtChip("balance", { mt: { balance: Object.assign(M.balDefault(), { er: "<", r: "<", s: [1, 0, 0, 5] }) } }).v, "x < 5");
});

t("systems graph: substitution steps and inequalities", () => {
    const S = M.sysDefault(), W = M.sysSteps(S);
    assert.equal(W.kind, "one"); assert.deepEqual(W.steps.at(-1), ["The solution", "(2, 5)"]);
    assert.deepEqual(W.steps[1], ["Put 2x + 1 in for y in line 2", "2x + 1 = −x + 7"]);
    S.f = "std"; const V = M.sysSteps(S); assert.deepEqual(V.steps[1], ["Put 2x + 1 in for y in line 2", "x + (2x + 1) = 7"]); assert.deepEqual(V.steps.at(-1)[1], "(2, 5)");
    const T = M.sysDefault(); M.sysSet(T, M.parseLine("y = 2x + 1"), M.parseLine("y = 2x - 3"));
    assert.deepEqual(M.sysSteps(T).steps.slice(-2).map((x) => x[1]), ["1 = −3", "No solution"]);
    M.sysSet(T, M.parseLine("y = 2x + 1"), M.parseLine("4x - 2y = -2")); assert.equal(M.sysSteps(T).steps.at(-1)[1], "Infinitely many solutions");
    M.sysSet(T, M.parseLine("x = 3"), M.parseLine("x + 2y = 7")); T.f = "std"; assert.deepEqual(M.sysSteps(T).steps.at(-1)[1], "(3, 2)");
    M.sysSet(T, M.parseLine("y = 1/2x + 3"), M.parseLine("y = -x")); T.f = "si"; assert.equal(M.sysSteps(T).steps[0][1], "y = −x", "starts from the whole-number slope");
    for (let i = 0; i < 80; i++) { const R = M.sysDefault(); M.sysNew(R, ["one", "none", "many"][i % 3]); R.f = i % 2 ? "std" : "si"; const w = M.sysSteps(R); assert.equal(w.kind, M.sysSolve(R).kind); if (w.kind === "one") assert.equal(w.steps.at(-1)[1], M.sysAns(R)); }
    // inequalities
    const Q = Object.assign(M.sysDefault(), { iq: true });
    assert.deepEqual([0, 1].map((i) => M.sysIqEq(Q, i)), ["y ≥ 2x + 1", "y < −x + 7"]);
    Q.f = "std"; assert.deepEqual([0, 1].map((i) => M.sysIqEq(Q, i)), ["2x − y ≤ −1", "x + y < 7"]); Q.f = "si";
    assert.deepEqual(M.sysIqCheck(Q, 0, [0, 5]), { on: true, text: "5 ≥ 2(0) + 1, so 5 ≥ 1" });
    assert.equal(M.sysIn(Q, 0, [2, 5]), true, "≥ includes the line"); assert.equal(M.sysIn(Q, 1, [2, 5]), false, "< leaves it out");
    assert.equal(M.sysIqKind(Q), "region"); assert.ok(M.sysRegion(Q, [0, 1]).length >= 3);
    const P = Object.assign(M.sysDefault(), { iq: true, r: [">", "<"] }); M.sysSet(P, M.parseLine("y = 2x + 1"), M.parseLine("y = 2x - 3"));
    assert.equal(M.sysIqKind(P), "none", "parallel, shaded away from each other"); P.r = ["<", ">"]; assert.equal(M.sysIqKind(P), "region", "the strip between");
    M.sysSet(P, M.parseLine("y = x"), M.parseLine("y = x")); P.r = [">=", "<="]; assert.equal(M.sysIqKind(P), "line"); P.r = [">", "<="]; assert.equal(M.sysIqKind(P), "none");
    assert.deepEqual(["y >= 2x+1", "y<-x+7", "2x - y <= -1", "-x<2", "3 > y", "y ≤ 4"].map((t) => M.sysParse(t).r), [">=", "<", ">=", ">", "<", "<="]);
    assert.equal(M.sysParse("y = 2x + 1").r, undefined); assert.ok(M.sysParse("y < 2 < 3").err);
    const C = M.cleanMt({ sys: { iq: 1, r: [">", "bad"], ss: 99 } }).sys; assert.deepEqual([C.iq, C.r, C.ss], [true, [">", "<"], 20]);
    assert.equal(M.cleanMt({ sys: { l: S.l } }).sys.iq, false, "a saved system from before stays equations");
    assert.equal(M.mtChip("sys", { mt: { sys: Q } }).v, "y ≥ 2x + 1, y < −x + 7");
    // a student's guess
    const g = G.guessFor("sys", Q); assert.match(g.q, /both inequalities/);
    assert.equal(G.checkGuess(g.ans, "(0, 5)").ok, true); assert.equal(G.checkGuess(g.ans, "(2, 5)").ok, false);
    assert.match(G.checkGuess(g.ans, "(2, 5)").msg, /line 1's inequality, but not line 2's/); assert.equal(G.checkGuess(g.ans, "no solution").ok, false);
    const gn = G.guessFor("sys", Object.assign(M.sysDefault(), P, { r: [">", "<="] })); assert.equal(G.checkGuess(gn.ans, "no solution").ok, true);
    const L = Object.assign(M.sysDefault(), { ss: 3 }); G.guessFor("sys", L).lock(L); assert.equal(L.ss, 0, "the steps close when the answer hides");
    assert.equal(toolStart("sys", { mt: { sys: Object.assign(M.sysDefault(), { ss: 4 }) } }).includes('"ss":0'), true);
});
t("systems graph", () => {
    const S = M.sysDefault();
    assert.deepEqual(M.sysSolve(S), { kind: "one", x: [2, 1], y: [5, 1] }); assert.equal(M.sysAns(S), "(2, 5)");
    assert.equal(M.sysEq(...S.l[0], "si"), "y = 2x + 1"); assert.equal(M.sysEq(...S.l[1], "si"), "y = −x + 7");
    assert.equal(M.sysEq(...S.l[0], "std"), "2x − y = −1"); assert.equal(M.sysEq(...S.l[1], "std"), "x + y = 7");
    assert.deepEqual(M.sysCheck(S, 0, [1, 3]), { on: true, text: "2(1) + 1 = 3" });
    assert.deepEqual(M.sysCheck(S, 1, [1, 3]), { on: false, text: "−(1) + 7 = 6, not 3" });
    assert.equal(M.sysCheck(Object.assign(M.sysDefault(), { f: "std" }), 1, [2, 5]).on, true);
    assert.deepEqual(M.parseLine("y = 2x + 1"), { a: 2, b: -1, c: -1 }); assert.deepEqual(M.parseLine("2x + 3y = 12"), { a: 2, b: 3, c: 12 });
    assert.deepEqual(M.parseLine("y = -1/2x + 3"), { a: 1, b: 2, c: 6 }); assert.deepEqual(M.parseLine("y = x/2 − 3"), { a: 1, b: -2, c: 6 });
    assert.deepEqual(M.parseLine("x = 4"), { a: 1, b: 0, c: 4 }); assert.deepEqual(M.parseLine("3x - y + 2 = 0"), { a: 3, b: -1, c: -2 });
    assert.ok(M.parseLine("y = 2x = 3").err); assert.ok(M.parseLine("y = 2z").err); assert.ok(M.parseLine("x - x = 4").err); assert.ok(M.parseLine("2x + 2y = 3").err, "misses every grid point");
    assert.equal(M.sysSet(S, M.parseLine("y = 2x + 1"), M.parseLine("y = 2x - 3")), ""); assert.equal(M.sysSolve(S).kind, "none");
    M.sysSet(S, M.parseLine("y = 2x + 1"), M.parseLine("4x - 2y = -2")); assert.equal(M.sysSolve(S).kind, "many");
    M.sysSet(S, M.parseLine("x = 3"), M.parseLine("y = -2")); assert.equal(M.sysAns(S), "(3, −2)");
    M.sysSet(S, M.parseLine("y = 1/2x"), M.parseLine("y = -x + 1")); assert.equal(M.sysAns(S), "(2/3, 1/3)");
    const T = M.sysDefault(); assert.equal(M.sysMove(T, 0, 1, 0, 1), false, "a line's two points can't meet"); assert.equal(M.sysMove(T, 0, 1, 11, 0), false);
    assert.equal(M.sysMove(T, 0, 1, 1, 4), true); assert.equal(M.sysEq(...T.l[0], "si"), "y = 3x + 1");
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let n = 0; n < 60; n++) for (const kind of ["one", "none", "many"]) {
        assert.ok(M.sysNew(T, kind, rnd), kind); const r = M.sysSolve(T); assert.equal(r.kind, kind);
        T.l.flat().forEach((q) => assert.ok(Math.abs(q[0]) <= M.SYS_R && Math.abs(q[1]) <= M.SYS_R));
        if (kind === "one") { assert.equal(r.x[1], 1); assert.equal(r.y[1], 1); assert.ok(!T.l.flat().some((q) => q[0] === r.x[0] && q[1] === r.y[0]), "no point sits on the answer"); }
    }
    const c = M.cleanMt({ sys: { l: [[[0, 0], [0, 0]], [[1, 2], [3, 99]]], f: "x", hide: 1, tp: [2, "y"] } }).sys;
    assert.deepEqual(c, Object.assign(M.sysDefault(), { hide: true }));
    assert.equal(M.mtChip("sys", { mt: { sys: M.sysDefault() } }).v, "(2, 5)");
    assert.equal(M.mtChip("sys", { mt: { sys: Object.assign(M.sysDefault(), { hide: true }) } }).v, "Where do they cross?");
});

t("scatter plot", () => {
    const S = M.scDefault();
    assert.equal(S.d, "study"); assert.equal(S.p.length, 17);
    assert.equal(M.scAssoc(S.p).text, "Moderate positive association");
    assert.deepEqual(M.scOutliers(S).map((i) => S.p[i]), [[1.5, 88]], "the student who barely studied and scored 88");
    M.scDel(S, M.scOutliers(S)[0]); assert.equal(M.scAssoc(S.p).text, "Strong positive association", "without it, the trend is strong");
    assert.deepEqual(M.scOutliers(S), []);
    assert.equal(M.scAssoc(M.scDefault("cocoa").p).dir, "negative"); assert.equal(M.scAssoc(M.scDefault("month").p).dir, "none");
    assert.equal(M.scAssoc([[1, 1], [2, 2]]).text, "Add more points to see a trend");
    assert.equal(M.scEq(4.38, 52.1), "y = 4.4x + 52"); assert.equal(M.scEq(-0.857, 73.4), "y = −0.86x + 73"); assert.equal(M.scEq(1, -3.25), "y = x − 3.3"); assert.equal(M.scEq(0, 62), "y = 62");
    S.ln = [[0, 52], [10, 96]];
    assert.equal(M.scEq(M.scLine(S).m, M.scLine(S).b), "y = 4.4x + 52");
    assert.equal(M.scRead(S).slope, "Slope 4.4: each extra hour studied goes with about 4.4 more points.");
    assert.match(M.scRead(S).icpt, /^y-intercept 52: about 52 points at 0 hours. That's outside the data/);
    assert.equal(M.scSay(M.SC_SETS.study, "x", 6) + " / " + M.scSay(M.SC_SETS.study, "y", M.scPredict(S, 6)), "6 hours / about 78 points");
    assert.equal(M.scSay(M.SC_SETS.study, "x", 1), "1 hour"); assert.equal(M.scSay(M.SC_SETS.cocoa, "x", 65), "65°F"); assert.equal(M.scSay(M.SC_SETS.own, "y", 12.4), "y ≈ 12");
    const sd = M.scSides(S); assert.equal(sd.above + sd.below + sd.on, S.p.length);
    assert.equal(M.scAdd(S, 3.3, 71.6), true); assert.deepEqual(S.p[S.p.length - 1], [3.5, 72], "snapped to the axes");
    assert.equal(M.scAdd(S, 3.4, 72.2), false, "already a point there");
    assert.equal(M.scMove(S, 0, 99, -5), true); assert.deepEqual(S.p[0], [10, 40], "kept on the graph");
    assert.equal(M.scHandle(S, 0, 9.8, 60), false, "the ends stay apart"); assert.equal(M.scHandle(S, 1, 9, 90), true);
    const O = M.scDefault("own"); assert.deepEqual(O.p, []); for (let i = 0; i < 50; i++) M.scAdd(O, i % 20, Math.floor(i / 20) * 3); assert.equal(O.p.length, M.SC_MAX);
    const c = M.cleanMt({ scat: { d: "cocoa", p: [[30, 20], [30, 20], [500, 3], ["x", 1], [44.4, 19.6]], ln: [[80, 1], [20, 50]], best: 1, px: 999 } }).scat;
    assert.deepEqual(c.p, [[30, 20], [44, 20]]); assert.equal(c.ln[0][0] < c.ln[1][0], true); assert.equal(c.best, true); assert.equal(c.px, null);
    assert.equal(M.cleanMt({ scat: { d: "evil" } }).scat.d, "study");
    assert.equal(M.mtChip("scat", { mt: { scat: M.scDefault("cocoa") } }).v, "Strong negative");
    assert.equal(M.mtChip("scat", { mt: { scat: Object.assign(M.scDefault(), { hide: true }) } }).v, "What's the trend?");
});

t("tape diagram", () => {
    const S = M.tpDefault();
    assert.equal(M.tpPctQ(S.p), "What is 30% of 80?"); assert.equal(M.tpPctA(S.p), "24");
    assert.deepEqual(M.tpPctSteps(S.p), ["100% is 80, cut into 10 equal parts, so each part is 80 ÷ 10 = 8.", "30% is 3 parts: 3 × 8 = 24."]);
    assert.equal(M.tpChip(S), "30% of 80 = ?");
    M.tpAsk(S, "whole"); assert.equal(M.tpPctQ(S.p), "24 is 30% of what number?"); assert.equal(M.tpPctA(S.p), "80"); assert.equal(M.tpChip(S), "30% of ? = 24");
    M.tpAsk(S, "pct"); assert.equal(M.tpPctQ(S.p), "24 is what percent of 80?"); assert.equal(M.tpPctA(S.p), "30%");
    S.s = 2; assert.equal(M.tpChip(S), "30% of 80 = 24");
    assert.equal(M.tpSet(S, "n", -1), true); assert.deepEqual([S.p.n, S.p.k, S.s], [5, 2, 0], "fifths: 30% of tenths becomes 2 of 5");
    assert.equal(M.tpSet(S, "k", 99), true); assert.equal(S.p.k, 10, "up to 200%"); assert.equal(M.tpPct(S.p).pct, 200);
    S.r = { a: 3, b: 5, u: 5, c: 0, ask: "total" }; S.m = "ratio";
    assert.equal(M.tpRatQ(S.r), "The ratio of boys to girls is 3 : 5. There are 40 students in all. How many of each?"); assert.equal(M.tpRatA(S.r), "Boys 15, girls 25");
    assert.equal(M.tpRatSteps(S.r)[0], "3 + 5 = 8 units make 40, so 1 unit is 40 ÷ 8 = 5.");
    M.tpAsk(S, "diff"); assert.equal(M.tpRatQ(S.r), "The ratio of boys to girls is 3 : 5. There are 10 more girls. How many of each?");
    M.tpAsk(S, "one"); assert.equal(M.tpRatQ(S.r), "The ratio of boys to girls is 3 : 5. There are 15 boys. How many girls?"); assert.equal(M.tpRatA(S.r), "25 girls");
    M.tpAsk(S, "diff"); M.tpSet(S, "a", 2); assert.equal(S.r.a, 5); assert.equal(S.r.ask, "total", "no difference when the tapes match");
    assert.equal(M.tpAsk(S, "diff"), false);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 80; i++) { S.m = i % 2 ? "ratio" : "pct"; M.tpNew(S, rnd); assert.equal(S.s, 0);
        if (S.m === "pct") { const v = M.tpPct(S.p); assert.ok(M.TP_PARTS.includes(S.p.n) && Number.isInteger(v.pct) && v.part > 0); }
        else { assert.equal(M.gcd(S.r.a, S.r.b), 1); if (S.r.ask === "diff") assert.notEqual(S.r.a, S.r.b); } }
    const c = M.cleanMt({ tape: { m: "ratio", p: { n: 3, k: 50, u: -2, ask: "x" }, r: { a: 4, b: 4, u: 99, c: 9, ask: "diff" }, s: 7 } }).tape;
    assert.deepEqual(c, { m: "ratio", p: { n: 10, k: 20, u: 1, ask: "part" }, r: { a: 4, b: 4, u: 25, c: 3, ask: "total" }, s: 2 });
});

t("volume shapes", () => {
    const V = M.volDefault();
    assert.equal(M.volQ(V), "A cylinder has a radius of 3 cm and a height of 5 cm. What is its volume?");
    assert.deepEqual(M.volSteps(V), ["The base is a circle: B = πr² = π × 3² = 9π.", "V = Bh = 9π × 5 = 45π."]);
    assert.equal(M.volA(V), "45π cm³ ≈ 141.3 cm³"); assert.equal(M.volChip(V), "Cylinder, V = ?");
    V.s = 2; assert.equal(M.volChip(V), "45π cm³ ≈ 141.3 cm³");
    assert.equal(M.volShape(V, "cone"), true); assert.equal(V.s, 0); assert.equal(M.volN(V), 3);
    assert.equal(M.volSteps(V)[2], "A cone holds 1/3 of that: V = 45π ÷ 3 = 15π.");
    V.r = 2; assert.equal(M.volText(V), "(20/3)π"); V.pi = "dec"; assert.equal(M.volSteps(V)[2], "A cone holds 1/3 of that: V = 62.8 ÷ 3 ≈ 20.93.");
    assert.equal(M.volAsk(V, "h"), true); assert.equal(M.volQ(V), "A cone has a radius of 2 cm and a volume of 20.93 cm³. What is its height? Use 3.14 for π.");
    assert.equal(M.volSteps(V)[2], "h = 62.79 ÷ 12.56 ≈ 5."); assert.equal(M.volA(V), "h = 5 cm");
    assert.equal(M.volAsk(V, "r"), false, "a cone works back to its height, not its radius");
    M.volShape(V, "sph"); assert.equal(V.ask, "v"); V.r = 3; V.pi = "pi";
    assert.equal(M.volText(V), "36π"); assert.equal(M.volSet(V, "h", 1), false, "a sphere has no height to set");
    M.volAsk(V, "r"); V.pi = "dec"; assert.deepEqual(M.volSteps(V), ["V = 4/3 πr³, so r³ = V × 3 ÷ 4 ÷ 3.14 = 113.04 × 3 ÷ 4 ÷ 3.14 = 27.", "r = ∛27 = 3, because 3 × 3 × 3 = 27."]);
    assert.equal(M.volSet(V, "r", 99), true); assert.equal(V.r, 12);
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 90; i++) { V.sh = ["cyl", "cone", "sph"][i % 3]; M.volNew(V, rnd); assert.equal(V.s, 0);
        assert.ok(V.r >= 1 && V.r <= 12 && V.h >= 1 && V.h <= 20); assert.ok((V.sh === "sph" ? ["v", "r"] : ["v", "h"]).includes(V.ask)); }
    const c = M.cleanMt({ vol: { sh: "sph", r: 40, h: -3, ask: "h", pi: "x", cmp: "yes", u: 9, s: 9 } }).vol;
    assert.deepEqual(c, { sh: "sph", r: 12, h: 1, ask: "v", pi: "pi", cmp: false, u: 3, s: 2 });
});

t("circle lab", () => {
    const V = M.circDefault();
    assert.equal(M.circQ(V), "A circle has a radius of 4 cm. What is its circumference?");
    assert.deepEqual(M.circSteps(V), ["The diameter is twice the radius: d = 2r = 2 × 4 = 8.", "C = πd = π × 8 = 8π."]);
    assert.equal(M.circA(V), "8π cm ≈ 25.12 cm"); assert.equal(M.circChip(V), "Circle, C = ?");
    V.s = 2; assert.equal(M.circChip(V), "8π cm ≈ 25.12 cm");
    V.gd = "d"; V.s = 0; assert.equal(M.circQ(V), "A circle has a diameter of 8 cm. What is its circumference?"); assert.equal(M.circN(V), 2);
    assert.equal(M.circAsk(V, "d"), true); V.pi = "dec";
    assert.equal(M.circQ(V), "A circle has a circumference of 25.12 cm. What is its diameter? Use 3.14 for π.");
    assert.deepEqual(M.circSteps(V), ["C = πd, so d = C ÷ π.", "d = 25.12 ÷ 3.14 = 8."]); assert.equal(M.circA(V), "d = 8 cm");
    assert.equal(M.circAsk(V, "A"), false, "the roll view finds C or d");
    assert.equal(M.circView(V, "cut"), true); assert.equal(V.ask, "A"); assert.equal(V.open, false);
    assert.deepEqual(M.circSteps(V), ["The radius is half the diameter: r = d ÷ 2 = 8 ÷ 2 = 4.", "Square the radius: r² = 4 × 4 = 16.", "A = πr² = 3.14 × 16 = 50.24."]);
    assert.equal(M.circA(V), "50.24 cm²");
    V.pi = "pi"; V.gd = "r"; assert.equal(M.circA(V), "16π cm² ≈ 50.24 cm²"); assert.equal(M.circN(V), 2);
    M.circAsk(V, "r"); V.r = 7;
    assert.equal(M.circQ(V), "A circle has an area of 49π cm². What is its radius?");
    assert.deepEqual(M.circSteps(V), ["A = πr², so r² = A ÷ π = 49π ÷ π = 49.", "r = √49 = 7, because 7 × 7 = 49."]);
    V.pi = "dec"; assert.equal(M.circSteps(V)[0], "A = πr², so r² = A ÷ π = 153.86 ÷ 3.14 = 49.");
    assert.equal(M.circSet(V, 99), true); assert.equal(V.r, 12); assert.equal(M.circSet(V, 1), false);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 60; i++) { V.v = i % 2 ? "cut" : "roll"; const r0 = V.r; M.circNew(V, rnd); assert.equal(V.s, 0); assert.notEqual(V.r, r0);
        assert.ok(V.r >= 1 && V.r <= 12); assert.ok((V.v === "cut" ? ["A", "r"] : ["C", "d"]).includes(V.ask)); }
    const c = M.cleanMt({ circ: { v: "cut", r: 40, gd: "x", ask: "C", pi: "dec", n: 7, open: "yes", u: 9, s: 9 } }).circ;
    assert.deepEqual(c, { v: "cut", r: 12, gd: "r", ask: "A", pi: "dec", n: 8, open: false, u: 3, s: 2 });
    /* a student's copy starts closed with no steps, and the guess reads 8π or 25.12 */
    const T = { mt: { circ: Object.assign(M.circDefault(), { open: true, s: 2 }) } };
    assert.deepEqual(JSON.parse(toolStart("circ", T)), Object.assign(M.circDefault(), { open: false, s: 0 }));
    assert.ok(isTool("circ"));
});

t("saved state is cleaned", () => {
    assert.deepEqual(M.cleanMt(null), {}); assert.deepEqual(M.cleanMt({ evil: { a: 1 } }), {});
    const c = M.cleanMt({ balance: { e: [2, 2, 2, 9], s: [1, 2, 3, 4] }, chance: { m: "dice", d2: true, t: [1, "x", -4], last: 99, rot: "NaN" }, line: { a: [99, -99], b: [99, -99] },
        xform: { sh: 9, ops: ["rx", "t1,1", "javascript:", "t999,1", "r90"] }, pyth: { a: 0, b: 40 }, counters: { p: -1, n: 500 } });
    assert.deepEqual(c.balance, M.balDefault(), "a = c is not a balance equation");
    assert.equal(c.chance.t.length, 11); assert.deepEqual(c.chance.t.slice(0, 3), [1, 0, 0]); assert.equal(c.chance.last, 10); assert.equal(c.chance.rot, 0);
    assert.deepEqual(c.line, M.lineDefault(), "two points in one place go back to the start");
    assert.deepEqual(c.xform, { sh: 2, ops: ["rx", "t1,1", "r90"] });
    assert.deepEqual([c.pyth.a, c.pyth.b], [1, 8]); assert.deepEqual([c.counters.p, c.counters.n], [0, 20]);
    const T = {}; assert.deepEqual(M.mtOf(T, "pyth"), M.pyDefault()); assert.ok(T.mt.pyth);
    M.MT_KEYS.forEach((k) => assert.ok(typeof M.mtChip(k, {}).v === "string", k));
});

t("the balance writes its algebra, with a check", () => {
    const B = M.balDefault();
    assert.deepEqual(M.balWork(B), [{ k: "eq", L: "3x + 7", r: "=", R: "22", cur: true }]);
    M.balBoth(B, "-", 7, "u"); M.balAdd(B, "R", "u", 1); M.balUndo(B); M.balBoth(B, "/", 3, "");
    assert.deepEqual(M.balWork(B), [{ k: "eq", L: "3x + 7", r: "=", R: "22" }, { k: "op", l: "− 7" }, { k: "eq", L: "3x", r: "=", R: "15" }, { k: "op", l: "÷ 3" }, { k: "eq", L: "x", r: "=", R: "5", cur: true }]);
    assert.deepEqual(M.balCheck(B), { x: "5", text: "3(5) + 7 = 22", out: "22 = 22", ok: true });
    M.balAdd(B, "L", "u", 2); assert.deepEqual(M.balWork(B).slice(-2), [{ k: "one", side: "left" }, { k: "eq", L: "x + 2", r: "=", R: "5", cur: true }]);
    assert.equal(M.balCheck(B), null, "no check until x is alone and balanced");
    const C = M.balDefault(); M.balSet(C, [2, -3, 1, 5], "="); M.balBoth(C, "-", 1, "x"); M.balBoth(C, "+", 3, "u");
    assert.deepEqual(M.balCheck(C), { x: "8", text: "2(8) − 3 = (8) + 5", out: "13 = 13", ok: true });
    const D = M.balDefault(); M.balSet(D, [-1, 4, 0, 10], "="); M.balBoth(D, "-", 4, "u"); M.balBoth(D, "+", 1, "x"); M.balBoth(D, "-", 6, "u");
    assert.equal(M.balCheck(D).text, "−(−6) + 4 = 10");
    for (let i = 0; i < 12; i++) M.balAdd(D, "L", "u", i % 2 ? 1 : -1);
    assert.equal(M.balWork(D)[0].k, "more", "ten moves are kept; older ones fold into one row");
    const I = M.balDefault(); M.balSet(I, [3, 7, 0, 22], "<"); assert.equal(M.balCheck(I), null);
});
t("the line explorer: table, proportional, rise and run, b", () => {
    const L = M.lineDefault();
    assert.deepEqual(M.lineTable(L).map((r) => M.fracText(r.y)), ["1", "5/3", "7/3", "3", "11/3"]);
    assert.equal(M.lineTable(L)[0].q, null); assert.deepEqual(M.lineTable(L)[3].q, [1, 1]);
    assert.equal(M.lineProp(L).ok, false); assert.match(M.lineProp(L).why, /\(0, 1\)/); assert.doesNotMatch(M.lineProp(L, true).why, /1/);
    assert.equal(M.lineShift(L, -1), true); assert.deepEqual([L.a, L.b], [[0, 0], [3, 2]]);
    assert.equal(M.lineProp(L).ok, true); assert.match(M.lineProp(L).why, /always 2\/3/);
    assert.ok(M.lineTable(L).slice(1).every((r) => r.q[0] === 2 && r.q[1] === 3));
    assert.deepEqual(M.lineRR(L), { rise: 2, run: 3 });
    assert.equal(M.lineSetRR(L, 3, 1), true); assert.deepEqual(L.b, [1, 3]); assert.equal(M.lineEq(L), "y = 3x");
    L.a = [8, 8]; assert.equal(M.lineSetRR(L, 3, 1), true); assert.deepEqual(L.b, [7, 5], "goes the other way when forward runs off the grid");
    assert.equal(M.lineSetRR(L, 0, 0), false);
    L.a = [0, 9]; L.b = [1, 9]; assert.equal(M.lineShift(L, 1), false);
    L.a = [2, 0]; L.b = [2, 4]; assert.equal(M.lineTable(L), null); assert.equal(M.lineProp(L).ok, false);
    assert.deepEqual(M.cleanMt({ line: { a: [0, 1], b: [3, 3], tb: false } }).line.tb, false);
    assert.equal(M.cleanMt({ line: { a: [0, 1], b: [3, 3] } }).line.tb, true);
});
t("the ratio lab", () => {
    const R = M.ratioDefault();
    assert.equal(M.rtQty(R, "y", R.y) + " in " + M.rtQty(R, "x", R.x), "6 miles in 2 hours");
    assert.equal(M.rtRate(R), "3 miles per hour"); assert.equal(M.rtRateBack(R), "1/3 hour per mile"); assert.equal(M.rtRate(R, true), "? miles per hour");
    assert.deepEqual(M.rtTable(R).map((c) => M.rtText(c.x) + ":" + M.rtText(c.y)), ["1:3", "2:6", "4:12", "6:18", "8:24"]);
    R.x = [1, 4]; R.y = [1, 2]; assert.equal(M.rtRate(R), "2 miles per hour", "1/2 mile in 1/4 hour"); assert.equal(M.rtRateBack(R), "1/2 hour per mile");
    R.x = [3, 2]; R.y = [9, 4]; assert.equal(M.rtQty(R, "x", R.x), "1 1/2 hours"); assert.equal(M.rtRate(R), "1 1/2 miles per hour");
    assert.equal(M.rtStep(R, "x", 1), true); assert.deepEqual(R.x, [5, 2]); assert.equal(M.rtStep(R, "x", -1), true); assert.equal(M.rtStep(R, "x", -1), true); assert.deepEqual(R.x, [1, 2]);
    assert.equal(M.rtStep(R, "x", -1), false, "never 0 or less");
    let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    let yes = 0;
    for (let i = 0; i < 200; i++) {
        M.rtNew(R, i % 2 === 1, rnd); assert.ok(M.rtv(R.x) > 0 && M.rtv(R.y) > 0 && M.RT_DENS.includes(R.x[1]) && M.RT_DENS.includes(R.y[1]));
        M.rtNewSet(R, rnd); assert.equal(R.ps.length, 4); assert.equal(R.pk, ""); assert.ok(R.ps.every(([x, y], j) => x >= 1 && y >= 1 && (!j || x > R.ps[j - 1][0])));
        if (M.rtTest(R).ok) yes++;
    }
    assert.ok(yes > 60 && yes < 140, "about half the sets are proportional: " + yes);
    R.ps = [[1, 3], [2, 6], [3, 9], [5, 15]]; assert.match(M.rtTest(R).why, /always 3/);
    R.ps = [[1, 4], [2, 6], [3, 8], [5, 12]]; assert.equal(M.rtTest(R).ok, false); assert.match(M.rtTest(R).why, /4, 3, 2 2\/3, 2 2\/5/);
    R.m = "test"; assert.equal(M.mtChip("ratio", { mt: { ratio: R } }).v, "Proportional or not?");
    const c = M.cleanMt({ ratio: { m: "x", x: [99, 7], y: [0, 2], c: 40, ps: [[1, 2]], pk: "maybe", rv: 1 } }).ratio;
    assert.deepEqual(c, { m: "rate", x: [12, 1], y: [1, 2], c: 5, hide: false, rv: true, ps: M.ratioDefault().ps, pk: "" });
    assert.ok(isTool("ratio")); const st = toolStart("ratio", { mt: { ratio: Object.assign(M.ratioDefault(), { rv: true, pk: "yes", hide: true }) } });
    assert.ok(st);
});
t("the story graph", () => {
    const S = M.storyDefault();
    assert.equal(M.sgStory(S.d0, S.ps), "Sam starts at home, walks away from home slowly for 3 seconds, then stands still for 2 seconds, and then walks back toward home slowly for 3 seconds.");
    assert.deepEqual(M.sgPoints(S.d0, S.ps), [[0, 0], [3, 3], [5, 3], [8, 0]]); assert.equal(M.sgTime(S.ps), 8); assert.equal(M.sgAt(S.d0, S.ps, 6.5), 1.5);
    assert.deepEqual([0, 1, 2].map((i) => M.sgShape(S.d0, S.ps, i).kind), ["increasing", "constant", "decreasing"]);
    assert.match(M.sgLinear(S.ps).why, /Not linear/); assert.equal(M.sgLinear([[4, 2]]).ok, true);
    assert.ok(M.sgSet(S, 0, "v", 2) === "" && S.ps[0][1] === 2); assert.equal(M.sgSet(S, 2, "v", -2), ""); assert.ok(M.sgSet(S, 2, "dt", 4) !== "", "a trip can't go past home"); assert.deepEqual(S.ps[2], [3, -2]);
    assert.equal(M.sgStart(S, 13) !== "", true, "the path stops at 12 m");
    S.ps = [[1, 0]]; assert.ok(M.sgRemove(S, 0) !== "", "keeps one piece"); for (let i = 0; i < 9; i++) M.sgAdd(S); assert.ok(S.ps.length <= M.SG_MAXP && M.sgTime(S.ps) <= M.SG_MAXT && M.sgFits(S.d0, S.ps));
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 200; i++) {
        M.sgNewMatch(S, rnd); const q = S.mq; assert.equal(S.pk, -1); assert.equal(q.opts.length, 3);
        assert.deepEqual(q.opts[q.a], q.ps); assert.equal(new Set(q.opts.map((o) => JSON.stringify(o))).size, 3, "three different graphs");
        q.opts.forEach((o) => assert.ok(M.sgFits(q.d0, o) && M.sgTime(o) <= M.SG_MAXT));
    }
    S.m = "match"; assert.equal(M.mtChip("story", { mt: { story: S } }).v, "Match a story"); S.pk = S.mq.a; assert.equal(M.mtChip("story", { mt: { story: S } }).tone, "green");
    const c = M.cleanMt({ story: { m: "x", d0: 40, ps: [[9, 5], "no"], hg: 1, mq: { d0: 0, ps: [[1, 1]], opts: [[[1, 1]]], a: 4 }, pk: 9 } }).story;
    assert.equal(c.m, "build"); assert.equal(c.mq, null); assert.equal(c.pk, -1); assert.ok(M.sgFits(c.d0, c.ps));
    assert.ok(isTool("story")); assert.equal(G.guessFor("story", S), null, "matching is already predict-then-check");
    const st = JSON.parse(toolStart("story", { mt: { story: M.storyDefault() } })); assert.equal(st.hg, true, "students sketch first"); assert.equal(st.pk, -1);
    const sm = JSON.parse(toolStart("story", { mt: { story: S } })); assert.equal(sm.pk, -1, "each student picks their own graph"); assert.deepEqual(sm.mq, S.mq);
});
t("compare two functions", () => {
    const C = M.cmpDefault();
    assert.equal(M.cfEq(3, 1), "y = 3x + 1"); assert.equal(M.cfEq(-1, 0), "y = −x"); assert.equal(M.cfEq(0, -4), "y = −4");
    assert.deepEqual(M.cfRows(C, 0), [[0, 1], [1, 4], [2, 7], [3, 10], [4, 13]]);
    assert.equal(M.cfRate(C).kind, "A"); assert.equal(M.cfStart(C).kind, "B");
    assert.equal(M.cfMeetText(C), "(4, 13)"); assert.deepEqual(M.cfHowMeet(C), ["Set them equal: 3x + 1 = 2x + 5, so x = 4 and y = 13.", "Before x = 4, B is higher. After, A is higher."]);
    const D = Object.assign(M.cmpDefault(), { m: [-4, 2], b: [3, -1], x0: 2, dx: 2 });
    assert.equal(M.cfMeetText(D), "(2/3, 1/3)", "a meeting point can be a fraction");
    assert.equal(M.cfHowRate(D, 0), "A: in the table, y goes down 8 each time x goes up 2, and −8 ÷ 2 = −4.");
    assert.equal(M.cfHowStart(D, 0), "A: the table starts at x = 2, so work back: −5 + 8 = 3.");
    assert.match(M.cfSteepNote(D), /^A's line is steeper/);
    assert.equal(M.cfMeetText(Object.assign(M.cmpDefault(), { m: [2, 2], b: [1, 4] })), "They never meet");
    assert.equal(M.cfMeet(Object.assign(M.cmpDefault(), { m: [2, 2], b: [1, 1] })).kind, "many");
    C.rv = [true, true, true]; M.cfSet(C, 0, "m", 9); assert.equal(C.m[0], M.CF_M, "rate stays in range"); assert.deepEqual(C.rv, [false, false, false], "a change hides the answers again");
    let n = 0; const r = () => ((n = (n * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 300; i++) { const E = M.cfNew(M.cmpDefault(), r); assert.notEqual(E.fm[0], E.fm[1]); assert.ok(Math.abs(E.b[1]) <= M.CF_B); const k = M.cfMeet(E); if (k.kind === "one") assert.equal(k.x[1], 1, "new pairs meet at a whole x"); }
    assert.equal(M.mtChip("cmp", { mt: { cmp: M.cmpDefault() } }).v, "Table vs graph");
    const c = M.cleanMt({ cmp: { m: [99, "x"], b: [1], fm: ["table", "pie"], x0: 9, dx: 0, ask: "no", rv: [1], og: 1 } }).cmp;
    assert.deepEqual(c.m, [5, 2]); assert.deepEqual(c.b, [1, 5]); assert.deepEqual(c.fm, ["table", "graph"]); assert.equal(c.x0, 4); assert.equal(c.dx, 1); assert.equal(c.ask, "rate"); assert.deepEqual(c.rv, [true, false, false]); assert.equal(c.og, true);
    assert.ok(isTool("cmp"));
    const g = G.guessFor("cmp", M.cmpDefault());
    assert.equal(g.q, "Which has the greater rate of change, A or B? (or: the same)");
    assert.ok(G.checkGuess(g.ans, "A").ok); assert.ok(G.checkGuess(g.ans, "function a").ok); assert.ok(G.checkGuess(g.ans, "A > B").ok); assert.ok(!G.checkGuess(g.ans, "B").ok); assert.ok(!G.checkGuess(g.ans, "the same").ok);
    assert.equal(G.checkGuess(g.ans, "(4, 13)").read, false);
    const L = M.cmpDefault(); g.lock(L); assert.equal(L.hide, true); g.open(L); assert.deepEqual(L.rv, [true, false, false]);
    const gm = G.guessFor("cmp", Object.assign(M.cmpDefault(), { ask: "meet" }));
    assert.ok(G.checkGuess(gm.ans, "(4, 13)").ok); assert.equal(G.checkGuess(gm.ans, "(13, 4)").msg, "Close: x comes first, then y.");
    assert.ok(G.checkGuess(G.guessFor("cmp", Object.assign(M.cmpDefault(), { ask: "meet", m: [2, 2] })).ans, "they never meet").ok);
    assert.ok(G.checkGuess(G.guessFor("cmp", Object.assign(M.cmpDefault(), { ask: "start" })).ans, "B").ok);
    const ts = JSON.parse(toolStart("cmp", { mt: { cmp: Object.assign(M.cmpDefault(), { rv: [true, true, true] }) } })); assert.deepEqual(ts.rv, [false, false, false], "each student finds the answers");
});
t("predict, then check: reading a student's guess", () => {
    const f = (x) => 2 * x + 1, fn = { t: "fn", f };
    ["y = 2x + 1", "1 + 2x", "f(x) = 2x+1", "2(x + 0.5)", "y=2x+1"].forEach((g) => assert.equal(G.checkGuess(fn, g).ok, true, g));
    assert.match(G.checkGuess(fn, "2x + 3").msg, /slope is right/); assert.match(G.checkGuess(fn, "3x + 1").msg, /right place/);
    assert.equal(G.checkGuess(fn, "banana").read, false); assert.equal(G.checkGuess(fn, "").read, false);
    assert.equal(G.checkGuess({ t: "xline", x: 3 }, "x = 3").ok, true);
    const v = { t: "val", v: [1.25] }; ["1 1/4", "5/4", "1.25", "x = 1 1/4", "x=5/4"].forEach((g) => assert.equal(G.checkGuess(v, g).ok, true, g));
    assert.equal(G.checkGuess({ t: "val", v: [-1.5] }, "-1 1/2").ok, true); assert.equal(G.checkGuess({ t: "val", v: [-1.5] }, "−1 1/2").ok, true);
    const pi = { t: "val", v: [36 * Math.PI, 36 * 3.14], round: true };
    ["36π", "36pi", "113.04", "113.1", "113.04 cm³", "36π ≈ 113.04"].forEach((g) => assert.equal(G.checkGuess(pi, g).ok, true, g));
    assert.equal(G.checkGuess(pi, "113").ok, false, "a whole number isn't a rounding of 113.04");
    assert.equal(G.checkGuess({ t: "val", v: [Math.sqrt(41)], round: true }, "√41").ok, true); assert.equal(G.checkGuess({ t: "val", v: [Math.sqrt(41)], round: true }, "6.4").ok, true);
    assert.equal(G.checkGuess({ t: "val", v: [5] }, "5.4").ok, false);
    assert.equal(G.checkGuess({ t: "val", v: [37.5, 0.375] }, "37.5%").ok, true); assert.equal(G.checkGuess({ t: "val", v: [37.5, 0.375] }, "37.5").ok, true);
    const pt = { t: "pt", x: 2, y: 3 };
    ["(2, 3)", "(2,3)", "x = 2, y = 3", "2, 3"].forEach((g) => assert.equal(G.checkGuess(pt, g).ok, true, g));
    assert.match(G.checkGuess(pt, "(3, 2)").msg, /x comes first/); assert.equal(G.checkGuess({ t: "pt", x: -0.5, y: 1.5 }, "(-1/2, 1 1/2)").ok, true);
    assert.equal(G.checkGuess({ t: "none" }, "no solution").ok, true); assert.equal(G.checkGuess({ t: "many" }, "infinitely many").ok, true);
    assert.equal(G.checkGuess({ t: "none" }, "infinitely many").ok, false); assert.equal(G.checkGuess(pt, "no solution").ok, false);
    assert.equal(G.checkGuess({ t: "pair", v: [15, 25] }, "boys 15, girls 25").ok, true); assert.match(G.checkGuess({ t: "pair", v: [15, 25] }, "25 and 15").msg, /wrong order/);
});
t("predict, then check: each tool's question, and hiding its answer", () => {
    const T = {}; const ask = (k) => G.guessFor(k, M.mtOf(T, k));
    ["chance", "xform", "counters", "angle", "scat", "calc", "sci", "graph"].forEach((k) => assert.equal(ask(k), null, k));
    assert.equal(G.checkGuess(ask("balance").ans, "5").ok, true); assert.equal(ask("balance").show, "x = 5");
    const L = M.mtOf(T, "line"), lq = ask("line"); assert.equal(G.checkGuess(lq.ans, "y = 2/3x + 1").ok, true); lq.lock(L); assert.equal(L.eq, false); lq.open(L); assert.equal(L.eq, true);
    const E = M.mtOf(T, "area"), aq = ask("area"); assert.match(aq.q, /3\(2x \+ 3\)/); assert.equal(G.checkGuess(aq.ans, "6x + 9").ok, true); aq.lock(E); assert.equal(E.hide, true); E.m = "fac"; assert.equal(ask("area"), null);
    const N = M.mtOf(T, "nl"), nq = ask("nl"); assert.equal(G.checkGuess(nq.ans, "1 1/4").ok, true, nq.q); nq.lock(N); assert.equal(N.hide && !N.rv, true);
    const S = M.mtOf(T, "sys"), sq = ask("sys"); assert.equal(G.checkGuess(sq.ans, "(2, 5)").ok, true, sq.show);
    const P = M.mtOf(T, "tape"), tq = ask("tape"); assert.equal(G.checkGuess(tq.ans, "24").ok, true, tq.q); P.s = 2; tq.lock(P); assert.equal(P.s, 1);
    P.m = "ratio"; assert.equal(G.checkGuess(ask("tape").ans, "15, 25").ok, true, ask("tape").q);
    const V = M.mtOf(T, "vol"), vq = ask("vol"); assert.equal(G.checkGuess(vq.ans, "45π").ok, true); assert.equal(G.checkGuess(vq.ans, "141.3").ok, true); V.s = 2; vq.lock(V); assert.equal(V.s, 1);
    const Ci = M.mtOf(T, "circ"), cq = ask("circ"); assert.equal(G.checkGuess(cq.ans, "8π").ok, true); assert.equal(G.checkGuess(cq.ans, "25.12").ok, true); assert.equal(G.checkGuess(cq.ans, "16π").ok, false);
    Ci.s = 2; cq.lock(Ci); assert.equal(Ci.s, 1); M.circView(Ci, "cut"); M.circAsk(Ci, "r"); assert.equal(G.checkGuess(ask("circ").ans, "4").ok, true);
    const F = M.mtOf(T, "fn"); assert.equal(ask("fn"), null, "a rule the class can see is not a mystery"); F.hide = true; assert.equal(G.checkGuess(ask("fn").ans, "y = 2x + 1").ok, true);
    const Y = M.mtOf(T, "pyth"), yq = ask("pyth"); assert.equal(G.checkGuess(yq.ans, "5").ok, true); yq.lock(Y); assert.equal(Y.c, false);
    const R = M.mtOf(T, "ratio"), rq = ask("ratio"); assert.equal(rq.q, "How many miles for 1 hour?"); assert.equal(G.checkGuess(rq.ans, "3").ok, true); rq.lock(R); assert.equal(R.hide && !R.rv, true); R.m = "test"; assert.equal(ask("ratio"), null);
    M.balSet(M.mtOf(T, "balance"), [3, 7, 0, 22], "<"); assert.equal(ask("balance"), null);
});

t("absolute value on the number line", () => {
    const A = (xm, xc, xb) => Object.assign(M.nlDefault(), { m: "abs", xm, xc, xb });
    assert.equal(M.nlSum(A(0, 4, 3)), "|x − 4| = 3: x = 1 or x = 7");
    assert.equal(M.nlSum(A(0, 4, -3)), "|x − 4| = −3: no solution", "both answers make the right side negative");
    assert.equal(M.nlSum(A(0, 4, 0)), "|x − 4| = 0: x = 4", "the same answer twice counts once");
    const C = M.abCases(A(-2, 4, 5));
    assert.deepEqual(C.map((c) => [c.eq, c.x, c.ok]), [["x − 4 = −2x + 5", [3, 1], false], ["x − 4 = 2x − 5", [1, 1], true]]);
    assert.deepEqual(C[0].rhs, [-1, 1], "x = 3 makes −2x + 5 equal −1, so it is extraneous");
    assert.equal(M.abCases(A(2, -3, 1))[1].x.join("/"), "-4/3", "answers stay exact fractions");
    assert.equal(M.abCases(A(1, 4, 2))[0].x, null, "x − 4 = x + 2 has no answer");
    assert.equal(M.abEq(A(-1, 0, -2)), "|x| = −x − 2"); assert.equal(M.abEq(A(2, -3, 0)), "|x + 3| = 2x");
    const N = A(0, 4, 3);
    assert.equal(M.abSlope(N, 1), true); assert.equal(M.abStep(N, "xb", -7), false, "−4 is |x − 4| = x − 4, true for every x past 4"); assert.equal(N.xb, 3);
    N.xm = 0; assert.equal(M.abStep(N, "xc", 2), false, "the center stays within 5"); assert.equal(M.abStep(N, "xc", 1), true);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 80; i++) { M.nlNew(N, rnd); assert.ok(!M.abSame(N.xm, N.xc, N.xb) && M.abSols(N).length > 0 && M.abCases(N).every((c) => !c.x || Math.abs(c.x[0] / c.x[1]) <= 9), M.nlSum(N)); }
    const c = M.cleanMt({ nl: { m: "abs", xm: 3, xc: 99, xb: -5, xs: 9 } }).nl;
    assert.deepEqual([c.m, c.xm, c.xc, c.xb, c.xs], ["abs", 0, 5, -5, 3]);
    assert.equal(M.cleanMt({ nl: { m: "abs", xm: 1, xc: 3, xb: -3 } }).nl.xb, -2, "a saved equation true for every x is nudged off");
    assert.equal(M.mtChip("nl", { mt: { nl: Object.assign(A(0, 4, 3), { hide: true }) } }).v, "|x − 4| = 3: x = ?");
    const q = G.guessFor("nl", A(-2, 4, 5));
    assert.equal(G.checkGuess(q.ans, "x = 1").ok, true, q.q); assert.match(G.checkGuess(q.ans, "x = 1 or x = 3").msg, /extraneous/);
    assert.equal(G.checkGuess(G.guessFor("nl", A(0, 4, 3)).ans, "7, 1").ok, true); assert.match(G.checkGuess(G.guessFor("nl", A(0, 4, 3)).ans, "7").msg, /another/);
    assert.equal(G.checkGuess(G.guessFor("nl", A(0, 4, -3)).ans, "no solution").ok, true);
    assert.equal(G.checkGuess(G.guessFor("nl", A(2, -3, 1)).ans, "x = 2").ok, true);
    const L = A(0, 4, 3); q.lock(L); assert.deepEqual([L.hide, L.rv, L.xs], [true, false, 0]); q.open(L); assert.deepEqual([L.rv, L.xs], [true, 3]);
    assert.equal(toolStart("nl", { mt: { nl: Object.assign(A(0, 4, 3), { hide: true, xs: 3, rv: true }) } }).includes('"xs":0'), true, "each student works the steps themselves");
});

t("x tiles on the integer counters", () => {
    const X = (e, op, s) => Object.assign(M.ctDefault(), { m: "expr", e, op, s: s || 0 });
    assert.equal(M.xtLin(-1, 0), "−x"); assert.equal(M.xtLin(1, -7), "x − 7"); assert.equal(M.xtLin(0, 0), "0"); assert.equal(M.xtLin(0, -3), "−3");
    const K = X([2, 7, 5, -1], "−");
    assert.equal(M.xtSum(K), "(2x + 7) − (5x − 1) = ?");
    const seen = []; while (M.xtNext(K)) seen.push(K.s);
    assert.deepEqual(seen, [1, 2, 3, 4]); assert.equal(M.xtSum(K), "(2x + 7) − (5x − 1) = −3x + 8");
    assert.deepEqual(M.xtWork(K).map((w) => w.t), ["(2x + 7) − (5x − 1)", "(2x + 7) + (−5x + 1)", "2x − 5x + 7 + 1", "−3x + 8"], "flip, group like terms, zero pairs go");
    const P = X([3, -2, -1, 5], "+"); M.xtNext(P); assert.equal(P.s, 2, "adding has nothing to flip"); M.xtBack(P); assert.equal(P.s, 0);
    assert.deepEqual(M.xtAns(P), [2, 3]);
    assert.equal(M.xtStep(X([1, 0, 2, 3], "+"), 0, -1), false, "the first expression can't be 0 + 0");
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 60; i++) { M.xtNew(K, rnd); assert.ok(K.s === 0 && K.e.every((v, j) => v && Math.abs(v) <= (j % 2 ? M.XT_N : M.XT_X)) && K.e.some((v) => v < 0), M.xtSum(K)); }
    const c = M.cleanMt({ counters: { m: "expr", e: [0, 0, 9, -20], op: "+", s: 7 } }).counters;
    assert.deepEqual([c.m, c.e, c.op, c.s], ["expr", [0, 1, 5, -9], "+", 4]);
    assert.equal(M.cleanMt({ counters: { p: 2, n: 1 } }).counters.m, "int", "saved counters from before stay integers");
    assert.equal(M.mtChip("counters", { mt: { counters: X([2, 7, 5, -1], "−", 4) } }).v, "(2x + 7) − (5x − 1) = −3x + 8");
    assert.equal(G.guessFor("counters", M.ctDefault()), null, "integer mode has nothing to guess");
    const q = G.guessFor("counters", X([2, 7, 5, -1], "−"));
    assert.equal(G.checkGuess(q.ans, "−3x + 8").ok, true, q.q); assert.equal(G.checkGuess(q.ans, "8 - 3x").ok, true);
    assert.match(G.checkGuess(q.ans, "2x - 5x + 8").msg, /like terms/); assert.match(G.checkGuess(q.ans, "(2x+7)-(5x-1)").msg, /parentheses/);
    assert.equal(G.checkGuess(q.ans, "−3x + 6").ok, false); assert.notEqual(q.ans.eg, "−3x + 8");
    const L = X([2, 7, 5, -1], "−", 4); q.lock(L); assert.equal(L.s, 3, "a student can't step to the answer"); q.open(L); assert.equal(L.s, 4);
    assert.equal(toolStart("counters", { mt: { counters: X([2, 7, 5, -1], "−", 4) } }).includes('"s":0'), true, "each student steps the tiles themselves");
    const H = X([2, 7, 5, -1], "−");   // hands on: tap to flip, drag onto an opposite
    assert.equal(M.xtTray(H).length, 6); assert.equal(M.xtFlip(H, 6), false);
    for (let i = 0; i < 5; i++) assert.equal(M.xtFlip(H, i), true); assert.equal(H.s, 0);
    assert.equal(M.xtFlip(H, 4), true, "a second tap flips it back"); M.xtFlip(H, 5); assert.equal(H.s, 0); assert.equal(M.xtFlip(H, 4), "all"); assert.equal(H.s, 1);
    assert.equal(M.xtFlip(X([2, 7, 5, -1], "+"), 0), false, "adding has nothing to flip");
    M.xtNext(H); assert.deepEqual(M.xtPairs(H), [2, 0]);
    assert.match(M.xtDrop(H, { x: true, neg: false }, { x: false, neg: true }).why, /like terms/);
    assert.match(M.xtDrop(H, { x: true, neg: true }, { x: true, neg: true }).why, /opposite/);
    assert.deepEqual(M.xtDrop(H, { x: true, neg: false }, { x: true, neg: true }), { why: null, done: false });
    assert.deepEqual(M.xtLeft(H), [1, 0]); M.xtNext(H); assert.equal(H.s, 3, "a pair left is still boxed on the next step"); M.xtBack(H);
    assert.equal(M.xtDrop(H, { x: true, neg: true }, { x: true, neg: false }).done, true); assert.equal(H.s, 4, "the last pair shows what's left");
    assert.equal(M.xtDrop(H, { x: true, neg: true }, { x: true, neg: false }).why, "", "nothing to drop once the step moves on");
    M.xtBack(H); M.xtBack(H); M.xtBack(H); assert.deepEqual([H.s, H.z], [1, [0, 0]]);
    const c2 = M.cleanMt({ counters: { m: "expr", fl: 95, z: [9, -2] } }).counters; assert.deepEqual([c2.fl, c2.z], [31, [5, 0]], "flips kept to the six tray tiles");
    assert.equal(M.cleanMt({ counters: { m: "expr", fl: 63 } }).counters.fl, 0, "all six flipped is the next step, not a flip state");
});

// Dec 31: the y ÷ x row was a tr named q, and the board's own .q (the white question card) painted it white and unreadable.
t("the panels' tables never use the name of the board's question card", () => {
    const board = fs.readFileSync(new URL("../../css/board.css", import.meta.url), "utf8"); assert.match(board, /^\.q\{/m, "the board still has a .q card");
    for (const f of ["manipPanels", "ratioPanel", "cmpPanel"]) { const s = fs.readFileSync(new URL("../../js/" + f + ".js", import.meta.url), "utf8"); assert.doesNotMatch(s, /\)\)?, "q"\]?\)|: "q"|h\("t[rdh]", "q"/, f + " names a table row or cell q"); }
    const css = fs.readFileSync(new URL("../../css/manip.css", import.meta.url), "utf8"); assert.doesNotMatch(css, /\bt[rdh]\.q\b/); assert.match(css, /tr\.yx td/);
});

console.log("manip: " + n + " checks passed");
