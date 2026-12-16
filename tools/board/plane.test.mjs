// Plane explorer (js/planeCore.js): every value the panel can show, checked against answers worked by hand.
// Run: node tools/board/plane.test.mjs
import assert from "node:assert/strict";
import * as P from "../../js/planeCore.js";
import * as M from "../../js/manipCore.js";

let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAIL", name); throw e; } };

t("where a point is", () => {
    assert.equal(P.where([3, 4]), "Quadrant I"); assert.equal(P.where([-2, 6]), "Quadrant II");
    assert.equal(P.where([-5, -3]), "Quadrant III"); assert.equal(P.where([4, -1]), "Quadrant IV");
    assert.equal(P.where([0, 5]), "on the y-axis"); assert.equal(P.where([-7, 0]), "on the x-axis"); assert.equal(P.where([0, 0]), "the origin");
    assert.equal(P.where([-0.5, 0.5]), "Quadrant II");
});
t("distance from the origin, exact and rounded", () => {
    assert.equal(P.fromOrigin([3, 4]), "√(3² + 4²) = √25 = 5");
    assert.equal(P.fromOrigin([-5, -3]), "√((−5)² + (−3)²) = √34 ≈ 5.83");     // √34 = 5.8309…
    assert.equal(P.fromOrigin([5, 5]), "√(5² + 5²) = √50 = 5√2 ≈ 7.07");       // 5√2 = 7.0710…
    assert.equal(P.fromOrigin([0, -6]), "√(0² + (−6)²) = √36 = 6");
    assert.equal(P.fromOrigin([-8, 6]), "√((−8)² + 6²) = √100 = 10");
    assert.equal(P.fromOrigin([2, 3]), "√(2² + 3²) = √13 ≈ 3.61");             // √13 = 3.6055…
    assert.equal(P.fromOrigin([6, 6]), "√(6² + 6²) = √72 = 6√2 ≈ 8.49");       // 6√2 = 8.4852…
    assert.equal(P.fromOrigin([0, 0]), "0");
});
t("half-step points keep exact roots", () => {
    assert.equal(P.fromOrigin([0.5, 0.5]), "√(0.5² + 0.5²) = √0.5 = √2/2 ≈ 0.71");   // √0.5 = 0.7071…
    assert.equal(P.fromOrigin([1.5, 2]), "√(1.5² + 2²) = √6.25 = 2.5");
    assert.equal(P.fromOrigin([1, 0.5]), "√(1² + 0.5²) = √1.25 = √5/2 ≈ 1.12");     // √1.25 = 1.1180…
    assert.equal(P.fromOrigin([3, -1.5]), "√(3² + (−1.5)²) = √11.25 = 3√5/2 ≈ 3.35"); // √11.25 = 3.3541…
    assert.equal(P.fromOrigin([-2.5, 0]), "√((−2.5)² + 0²) = √6.25 = 2.5");
});
t("roots simplify by the biggest square", () => {
    assert.equal(P.rootOf([98, 1]).text, "7√2"); assert.equal(P.rootOf([200, 1]).text, "10√2"); assert.equal(P.rootOf([45, 1]).text, "3√5");
    assert.equal(P.rootOf([17, 1]).text, "√17"); assert.equal(P.rootOf([144, 1]).text, "12"); assert.equal(P.rootOf([0, 1]).text, "0");
    for (let k = 1; k <= 400; k++) { const r = P.rootOf([k, 4]); assert.ok(Math.abs(r.dec - Math.sqrt(k / 4)) < 1e-12, "dec " + k); }
});
t("two points: distance, slope, midpoint", () => {
    assert.equal(P.between([-2, 1], [2, 4]), "√(4² + 3²) = √25 = 5");
    assert.equal(P.between([1, 5], [3, 1]), "√(2² + 4²) = √20 = 2√5 ≈ 4.47");   // 2√5 = 4.4721…
    assert.equal(P.between([2, 2], [2, 2]), "0 (the same point)");
    assert.equal(P.slopeLine([-2, 1], [2, 4]), "rise 3 / run 4 = 3/4");
    assert.equal(P.slopeLine([1, 5], [3, 1]), "rise −4 / run 2 = −2");
    assert.equal(P.slopeLine([-3, 2], [3, -2]), "rise −4 / run 6 = −2/3");
    assert.equal(P.slopeLine([2, 1], [2, 5]), "undefined (a vertical line)");
    assert.equal(P.slopeLine([-1, 3], [4, 3]), "0 (a horizontal line)");
    assert.equal(P.slopeLine([0, 0], [0.5, 1.5]), "rise 1.5 / run 0.5 = 3");
    assert.equal(P.slopeLine([4, -1], [-2, -4]), "rise −3 / run −6 = 1/2");
    assert.equal(P.midLine([-2, 1], [4, 5]), "((−2 + 4) ÷ 2, (1 + 5) ÷ 2) = (1, 3)");
    assert.equal(P.midLine([3, -1], [-4, 2]), "((3 + (−4)) ÷ 2, (−1 + 2) ÷ 2) = (−0.5, 0.5)");
    assert.deepEqual(P.midpoint([1.5, 0], [2, 1]), [1.75, 0.5]);
});
t("reflections, with no −0", () => {
    assert.deepEqual(P.reflectX([3, -4]), [3, 4]); assert.deepEqual(P.reflectY([3, -4]), [-3, -4]);
    assert.equal(P.ptText(P.reflectY([0, 2])), "(0, 2)"); assert.equal(P.ptText(P.reflectX([5, 0])), "(5, 0)");
});
t("line text", () => {
    assert.equal(P.lineText([2, 1], [-1, 1]), "y = 2x − 1"); assert.equal(P.lineText([-1, 1], [4, 1]), "y = −x + 4");
    assert.equal(P.lineText([1, 2], [3, 1]), "y = (1/2)x + 3"); assert.equal(P.lineText([0, 1], [4, 1]), "y = 4");
    assert.equal(P.lineText([-2, 3], [0, 1]), "y = −(2/3)x"); assert.equal(P.lineText([1, 1], [0, 1]), "y = x");
    assert.equal(P.lineText([3, 1], [-5, 2]), "y = 3x − 5/2"); assert.equal(P.lineText([0, 1], [0, 1]), "y = 0");
});
t("on, above or below the line, with the check written out", () => {
    const L = [[2, 1], [-1, 1]];
    assert.equal(P.lineSide([3, 5], ...L).text, "on the line: 2(3) − 1 = 5");
    assert.equal(P.lineSide([3, 7], ...L).text, "above the line (the line is at y = 5 here)");
    assert.equal(P.lineSide([-2, -6], ...L).text, "below the line (the line is at y = −5 here)");
    assert.equal(P.lineSide([-4, 1], [1, 2], [3, 1]).text, "on the line: (1/2)(−4) + 3 = 1");
    assert.equal(P.lineSide([-3, 7], [-1, 1], [4, 1]).text, "on the line: −(−3) + 4 = 7");
    assert.equal(P.lineSide([-3, -3], [1, 1], [0, 1]).text, "on the line: (−3) = −3");
    assert.equal(P.lineSide([5, 4], [0, 1], [4, 1]).text, "on the line: 4 = 4");
    assert.equal(P.lineSide([1.5, 2], ...L).side, "on");            // 2(1.5) − 1 = 2
    assert.equal(P.lineSide([1, 3], [1, 2], [3, 1]).text, "below the line (the line is at y = 7/2 here)");   // (1/2)(1) + 3 = 3.5 > 3
});
t("typing a line", () => {
    const ok = (s, m, b) => { const r = P.parseLine(s); assert.ok(!r.err, s + ": " + r.err); assert.deepEqual([r.m, r.b], [m, b], s); };
    ok("y = 2x - 1", [2, 1], [-1, 1]); ok("y=-x+4", [-1, 1], [4, 1]); ok("y = 1/2x - 3", [1, 2], [-3, 1]); ok("y = (2/3)x + 1", [2, 3], [1, 1]);
    ok("y = -0.5x", [-1, 2], [0, 1]); ok("y = 3", [0, 1], [3, 1]); ok("2x + 1", [2, 1], [1, 1]); ok("y = x", [1, 1], [0, 1]);
    ok("y = −x − 1/2", [-1, 1], [-1, 2]); ok("y = -(1/2)x+2", [-1, 2], [2, 1]); ok("Y = 4X", [4, 1], [0, 1]); ok("y = 2*x + 0.25", [2, 1], [1, 4]);
    ["", "y = x + x", "y = 2y", "y = 3x + 2 + 1", "y = 1/0x", "y = 50x", "y = 2x^2"].forEach((s) => assert.ok(P.parseLine(s).err, "should refuse: " + s));
});
t("Find it: the common slips are named", () => {
    const tg = [-3, 4];
    assert.equal(P.judge(tg, [-3, 4]).exact, true);
    assert.equal(P.judge(tg, [4, -3]).slip, "x and y are swapped: x comes first.");
    assert.equal(P.judge(tg, [3, 4]).slip, "Check the sign of x: negative x goes left.");
    assert.equal(P.judge(tg, [-3, -4]).slip, "Check the sign of y: positive y goes up.");
    assert.equal(P.judge(tg, [3, -4]).slip, "Both signs are flipped.");
    assert.equal(P.judge(tg, [-2, 4]).slip, "");
    assert.equal(P.judge(tg, [-2, 4]).off, "Off by √(1² + 0²) = √1 = 1 units");
    assert.equal(P.judge([0, 5], [0, -5]).slip, "Check the sign of y: positive y goes up.");
    assert.equal(P.judge([2, 2], [-2, -2]).slip, "Both signs are flipped.");
});
t("Find it targets stay in range, never the origin, never the same twice in a row", () => {
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    let prev = null;
    for (let i = 0; i < 2000; i++) {
        const sn = i % 2 ? 2 : 1, q = P.findTarget(sn, rnd, prev);
        assert.ok(Math.abs(q[0]) <= 8 && Math.abs(q[1]) <= 8, "range"); assert.ok(q[0] || q[1], "origin");
        assert.ok(Number.isInteger(q[0] * sn) && Number.isInteger(q[1] * sn), "snap"); if (prev) assert.ok(q[0] !== prev[0] || q[1] !== prev[1], "repeat");
        assert.ok(!Object.is(q[0], -0) && !Object.is(q[1], -0)); prev = q;
    }
});
t("snap to whole numbers or halves, in range", () => {
    assert.equal(P.snap(3.4, 1), 3); assert.equal(P.snap(3.4, 2), 3.5); assert.equal(P.snap(-3.74, 2), -3.5); assert.equal(P.snap(-3.76, 2), -4);
    assert.ok(Object.is(P.snap(-0.2, 1), 0)); assert.equal(P.snap(14, 1), 10); assert.equal(P.snap(-99, 2), -10); assert.equal(P.snap("x", 1), 0);
});
/* ---------- Phase 2: one map ---------- */
const S = (pins, sel, more) => P.cleanPlane(Object.assign({ m: "map", pins: pins.map(([id, x, y]) => ({ id, x, y })), sel, last: null }, more || {}));
const ids = (s) => s.pins.map((q) => q.id + "(" + q.x + "," + q.y + ")").join(" ");
t("the map: a tap drops a lettered pin, picked; three picks roll; a tap on a pin picks or unpicks it", () => {
    const s = P.planeDefault();
    assert.deepEqual([ids(s), s.sel, s.last], ["A(3,4)", ["A"], [3, 4]]);
    assert.equal(P.planeTap(s, 1, 2), true); assert.deepEqual([ids(s), s.sel], ["A(3,4) B(1,2)", ["A", "B"]]);
    P.planeTap(s, -3, -1); assert.deepEqual(s.sel, ["A", "B", "C"]);
    P.planeShow(s, "right"); assert.equal(s.sh, "right");
    P.planeTap(s, 5, 5); assert.deepEqual(s.sel, ["B", "C", "D"]); assert.equal(s.sh, null);   // the oldest pick drops off; a new pick starts clean
    P.planeTap(s, 1, 2); assert.deepEqual(s.sel, ["C", "D"]); assert.equal(s.pins.length, 4);  // B unpicked, still on the map
    P.planeTap(s, 3, 4); assert.deepEqual(s.sel, ["C", "D", "A"]); assert.deepEqual(s.last, [3, 4]);
    P.planeRemove(s); assert.deepEqual([ids(s), s.sel], ["B(1,2)", []]);
    P.planeTap(s, 0, 0); assert.deepEqual([ids(s), s.sel], ["B(1,2) A(0,0)", ["A"]]);          // the first free letter
    P.planeUnpick(s); assert.deepEqual([s.sel, s.pins.length], [[], 2]);
    P.planeClear(s); assert.deepEqual([s.pins, s.sel, s.last, s.mv], [[], [], null, null]);
});
t("the map holds 12 pins, A to L", () => {
    const s = P.planeDefault(); P.planeClear(s);
    for (let i = 0; i < 12; i++) assert.equal(P.planeTap(s, i - 6, 2), true);
    assert.equal(s.pins.map((q) => q.id).join(""), "ABCDEFGHIJKL");
    assert.equal(P.planeTap(s, 7, 7), "full"); assert.equal(s.pins.length, 12); assert.deepEqual(s.last, [7, 7]);
    assert.equal(P.planeTap(s, -6, 2), true); assert.equal(s.pins.length, 12);   // a tap on a pin still picks it
});
t("Find it keeps the map and counts the class's finds", () => {
    const s = P.planeDefault(); P.planeTap(s, 1, 1);
    P.planeMode(s, "find", () => 0.9); const tg = s.t.slice(); assert.equal(s.a, null);
    assert.deepEqual(P.picked(s), []); assert.deepEqual(P.showKeys(s), []); assert.equal(P.planeMoves(s), null); assert.equal(P.planeWhere(s), null);
    P.planeTap(s, tg[0] === 1 ? 2 : 1, 0); assert.deepEqual([s.hit, s.tries], [0, 1]); assert.equal(P.planeRows(s).tone, "amber");
    P.planeTap(s, tg[0], tg[1]); assert.deepEqual([s.hit, s.tries], [1, 2]); assert.equal(P.planeRows(s).tone, "green");
    assert.equal(s.pins.length, 2);                                                   // the pins wait for Explore
    P.planeNext(s, () => 0.9); assert.ok(s.t[0] !== tg[0] || s.t[1] !== tg[1]); assert.equal(s.a, null);
    s.t = null; assert.equal(P.planeTap(s, 1, 1), false);
    P.planeMode(s, "map"); assert.deepEqual([s.a, s.sel], [null, ["A", "B"]]); assert.equal(P.planeMode(s, "map"), false); assert.equal(P.planeMode(s, "zap"), false);
});
t("where the last tap was, and the nearest pin", () => {
    const join = (p) => p.map((q) => q[0]).join("");
    assert.equal(join(P.planeWhere(P.planeDefault())), "(3, 4) · Quadrant I · 3 right of the y-axis, 4 above the x-axis");
    const s = S([["A", 3, 4]], [], { last: [0, -2] });
    assert.equal(join(P.planeWhere(s)), "(0, −2) · on the y-axis, 2 below the x-axis · nearest pin: A, 3√5 ≈ 6.71");   // √(9 + 36) = √45 = 3√5 = 6.708…
    assert.deepEqual(P.planeWhere(s)[1], ["on the y-axis", "x"]); assert.deepEqual(P.planeWhere(s)[3], ["2 below the x-axis", "y"]);
    s.last = [0, 0]; assert.equal(join(P.planeWhere(s)), "(0, 0) · the origin · nearest pin: A, 5");
    s.last = [-1.5, 0.5]; assert.equal(join(P.planeWhere(s)).split(" · nearest")[0], "(−1.5, 0.5) · Quadrant II · 1.5 left of the y-axis, 0.5 above the x-axis");
    const u = S([["B", 1, 0], ["C", 0, 1], ["D", 3, 4]], ["D"], { last: [3, 4] });
    assert.equal(join(P.planeWhere(u)), "(3, 4) · Quadrant I · 3 right of the y-axis, 4 above the x-axis · nearest other pin: C, 3√2 ≈ 4.24");   // C: 9 + 9 = 18; B: 4 + 16 = 20
    u.last = [0, 0]; assert.ok(join(P.planeWhere(u)).endsWith("nearest pin: B, 1"));                            // a tie goes to the first pin
    u.last = [8, -7]; assert.ok(join(P.planeWhere(u)).includes("Quadrant IV · 8 right of the y-axis, 7 below the x-axis"));
});
t("the line through two pins, exact", () => {
    assert.equal(P.lineThrough([1, 1], [3, 5]).text, "y = 2x − 1");             // m = 4/2 = 2, b = 1 − 2 = −1
    assert.equal(P.lineThrough([-2, 1], [2, 4]).text, "y = (3/4)x + 5/2");      // m = 3/4, b = 1 + 3/2 = 5/2
    assert.equal(P.lineThrough([2, 3], [2, -1]).text, "x = 2");
    assert.equal(P.lineThrough([-1, 4], [5, 4]).text, "y = 4");
    assert.equal(P.lineThrough([0, 0], [3, -3]).text, "y = −x");
    assert.equal(P.lineThrough([0.5, 1], [1.5, 2]).text, "y = x + 1/2");        // m = 1, b = 1 − 0.5
    assert.equal(P.lineThrough([1, 0.5], [3, 1.5]).text, "y = (1/2)x");         // m = 1/2, b = 0.5 − 0.5
    assert.equal(P.lineThrough([3, 4], [-2, -3]).text, "y = (7/5)x − 1/5");     // m = 7/5, b = 4 − 21/5 = −1/5
    const vals = [-9, -4.5, -1, 0, 0.5, 3, 7.5];
    for (const a0 of vals) for (const a1 of vals) for (const b0 of vals) for (const b1 of vals) {
        if (a0 === b0) continue;
        const L = P.lineThrough([a0, a1], [b0, b1]);
        for (const [x, y] of [[a0, a1], [b0, b1]]) assert.ok(Math.abs(L.m[0] / L.m[1] * x + L.b[0] / L.b[1] - y) < 1e-9, "both pins on the line");
    }
});
t("three pins: the sides and the converse of the Pythagorean theorem", () => {
    const pick = (...q) => q.map(([x, y], i) => ({ id: "ABC"[i], x, y }));
    const T1 = P.triangle(pick([-1, -2], [1, 2], [3, 1]));                       // AB² = 4 + 16 = 20, BC² = 4 + 1 = 5, CA² = 16 + 9 = 25
    assert.deepEqual(T1.sides.map((sd) => sd.name + " " + P.frText(sd.d.d2)), ["AB 20", "BC 5", "CA 25"]);
    assert.equal(T1.right, true); assert.equal(T1.s[2].opp, "B");                // 5 + 20 = 25: the right angle is at B, opposite CA
    assert.equal(P.rightParts(T1).map((q) => q[0]).join(""), "Yes: 5 + 20 = 25");
    assert.deepEqual(P.rightParts(T1).filter((q) => q[1]).map((q) => q[1]), ["s", "s", "a"]);
    const T2 = P.triangle(pick([3, 4], [-2, -3], [5, -3]));                      // 74, 49, 53
    assert.equal(T2.right, false); assert.equal(P.rightParts(T2).map((q) => q[0]).join(""), "No: 49 + 53 = 102, not 74");
    const T3 = P.triangle(pick([0, 0], [1.5, 0], [0, 2]));                       // halves: 2.25 + 4 = 6.25
    assert.equal(P.rightParts(T3).map((q) => q[0]).join(""), "Yes: 2.25 + 4 = 6.25"); assert.equal(T3.s[2].opp, "A");
    const T4 = P.triangle(pick([0, 0], [2, 2], [4, 0]));                         // 8 + 8 = 16, right angle at B
    assert.equal(T4.right, true); assert.equal(T4.s[2].opp, "B");
    assert.equal(P.triangle(pick([0, 0], [1, 1], [2, 2])).line, true); assert.equal(P.triangle(pick([0, 0], [0.5, 1], [1, 2])).line, true);
    assert.equal(P.triangle(pick([0, 0], [1, 1], [2, 2.5])).line, false);
    // the converse agrees with a right angle found by the dot product, for every triangle on a small grid
    const v = [-2, -1, 0, 1, 2]; let n = 0, r = 0;
    for (const a of v) for (const b of v) for (const c of v) for (const d of v) {
        const q = pick([0, 0], [a, b], [c, d]), T = P.triangle(q);
        if (T.line) continue; n++;
        const dot = (o, u, w) => (u.x - o.x) * (w.x - o.x) + (u.y - o.y) * (w.y - o.y);
        const truth = dot(q[0], q[1], q[2]) === 0 || dot(q[1], q[0], q[2]) === 0 || dot(q[2], q[0], q[1]) === 0;
        assert.equal(T.right, truth, JSON.stringify(q)); if (truth) r++;
    }
    assert.ok(n > 400 && r > 50);
});
t("three pins: what the panel says", () => {
    const s = S([["A", -1, -2], ["B", 1, 2], ["C", 3, 1], ["D", -6, 6]], ["A", "B", "C"]);
    const r = P.planeRows(s);
    assert.equal(r.big, "Triangle ABC");
    assert.deepEqual(r.rows, [["Side AB", "√20 = 2√5 ≈ 4.47"], ["Side BC", "√5 ≈ 2.24"], ["Side CA", "√25 = 5"], ["Right triangle?", "Yes: 5 + 20 = 25"], ["Perimeter", "≈ 11.71"]]);   // 4.4721 + 2.2361 + 5 = 11.708
    assert.equal(r.rich[4], null);
    assert.equal(P.planeChip(s), "Triangle ABC");
    s.sh = "s0"; assert.equal(P.showExtra(s, "s0").map((q) => q[0]).join(""), "√(2² + 4²): squares 4 + 16 = 20");
    assert.equal(P.showExtra(s, "right")[0][0], "The squares on the two shorter sides add up to the square on the longest side, so the angle at B is a right angle.");
    const e = S([["A", 0, 0], ["B", 4, 0], ["C", 0, 3]], ["A", "B", "C"]);
    assert.deepEqual(P.planeRows(e).rows.slice(3), [["Right triangle?", "Yes: 9 + 16 = 25"], ["Perimeter", "12"]]);   // 4 + 5 + 3, exact
    assert.equal(P.showExtra(e, "s0").map((q) => q[0]).join(""), "A flat or straight-up side: the length is the one difference.");
    const l = S([["A", -2, -2], ["B", 0, 0], ["C", 3, 3]], ["A", "B", "C"]);
    assert.equal(P.planeRows(l).big, "A, B, C: on one line"); assert.equal(P.planeChip(l), "ABC"); assert.equal(P.showExtra(l, "right"), null);
});
t("moves: flip, turn, slide, with no −0", () => {
    const im = (mv, p, sl = [3, -2]) => P.imageOf(mv, sl, p);
    assert.deepEqual(im("fx", [3, -4]), [3, 4]); assert.deepEqual(im("fy", [3, -4]), [-3, -4]);
    assert.deepEqual(im("turn", [3, -4]), [4, 3]); assert.deepEqual(im("turn", [1, 0]), [0, 1]); assert.deepEqual(im("turn", [0, 1]), [-1, 0]);   // counterclockwise
    assert.deepEqual(im("slide", [3, -4]), [6, -6]); assert.deepEqual(im("turn", [0.5, -1.5]), [1.5, 0.5]);
    for (const p of [im("turn", [5, 0]), im("fx", [2, 0]), im("fy", [0, 3]), im("slide", [-3, 2])]) assert.ok(!p.some((v) => Object.is(v, -0)), "−0");
    assert.deepEqual(P.moveRule("fx", [0, 0]), { name: "Reflection over the x-axis", rule: "(x, y) → (x, −y)" });
    assert.deepEqual(P.moveRule("turn", [0, 0]).rule, "(x, y) → (−y, x)");
    assert.deepEqual(P.moveRule("slide", [3, -2]), { name: "Translation 3 right and 2 down", rule: "(x, y) → (x + 3, y − 2)" });
    assert.deepEqual(P.moveRule("slide", [-4, 0]), { name: "Translation 4 left", rule: "(x, y) → (x − 4, y)" });
    assert.deepEqual(P.moveRule("slide", [0, 6]), { name: "Translation 6 up", rule: "(x, y) → (x, y + 6)" });
    assert.deepEqual(P.moveRule("slide", [0, 0]), { name: "Translation of 0: nothing moves", rule: "(x, y) → (x, y)" });
});
t("moves: the table, and every length stays the same", () => {
    const s = S([["A", -1, -2], ["B", 1, 2], ["C", 3, 1]], ["A", "B", "C"], { mv: "turn" });
    const m = P.planeMoves(s);
    assert.deepEqual(m.rows.map((r) => r.id + P.ptText(r.to)), ["A(2, −1)", "B(−2, 1)", "C(−1, 3)"]);   // (x, y) → (−y, x)
    assert.equal(m.same, "A′B′ = AB = 2√5, B′C′ = BC = √5, C′A′ = CA = 5"); assert.equal(m.off, false);
    s.sel = ["A"]; assert.equal(P.planeMoves(s).same, null);
    s.mv = null; assert.equal(P.planeMoves(s), null);
    // rigid motions keep every length, exactly
    let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, h = () => Math.round(rnd() * 40 - 20) / 2;
    for (let i = 0; i < 400; i++) {
        const q = [[h(), h()], [h(), h()]], sl = [Math.round(rnd() * 20 - 10), Math.round(rnd() * 20 - 10)];
        for (const mv of P.PL_MV) {
            const a = P.imageOf(mv, sl, q[0]), b = P.imageOf(mv, sl, q[1]);
            assert.deepEqual(P.dist(a, b).d2, P.dist(q[0], q[1]).d2, mv);
        }
    }
    const o = S([["A", 3, 4], ["B", -2, -3]], ["A", "B"], { mv: "slide", sl: [8, 0] });
    assert.deepEqual(P.planeMoves(o).rows.map((r) => r.off), [true, false]); assert.equal(P.planeMoves(o).off, true);   // 3 + 8 = 11 is off the grid
    assert.equal(P.planeMove(o, "slide"), true); assert.equal(o.mv, null); assert.equal(P.planeMove(o, "zap"), false);
    P.planeMove(o, "fx"); P.planeShow(o, "dist"); assert.equal(o.sh, "dist"); P.planeMove(o, "fy"); assert.deepEqual([o.mv, o.sh], ["fy", null]);
    P.planeSlide(o, 0, 14); P.planeSlide(o, 1, -3.4); assert.deepEqual(o.sl, [10, -3]);
});
t("moves: keep the images as new pins", () => {
    const s = S([["A", -1, -2], ["B", 1, 2], ["C", 3, 1]], ["A", "B", "C"], { mv: "turn" });
    assert.deepEqual(P.planeKeep(s), { n: 3, full: false, off: false });
    assert.equal(ids(s), "A(-1,-2) B(1,2) C(3,1) D(2,-1) E(-2,1) F(-1,3)");
    assert.deepEqual([s.sel, s.mv, s.sh, s.last], [["D", "E", "F"], null, null, [-1, 3]]);
    const r = S([["A", 3, 4], ["B", 3, -4]], ["A"], { mv: "fx" });               // A's image is already a pin: B is picked, no new pin
    assert.deepEqual(P.planeKeep(r), { n: 1, full: false, off: false }); assert.deepEqual([r.pins.length, r.sel], [2, ["B"]]);
    const o = S([["A", 3, 4], ["B", -2, -3]], ["A", "B"], { mv: "slide", sl: [8, 0] });
    assert.deepEqual(P.planeKeep(o), { n: 1, full: false, off: true }); assert.equal(ids(o), "A(3,4) B(-2,-3) C(6,-3)"); assert.deepEqual(o.sel, ["C"]);
    const f = P.planeDefault(); P.planeClear(f); for (let i = 0; i < 12; i++) P.planeTap(f, i - 6, 2);
    f.sel = ["A", "B"]; f.mv = "fx";
    assert.deepEqual(P.planeKeep(f), { n: 0, full: true, off: false }); assert.equal(f.mv, "fx");   // nothing kept: the move stays up
    const g = S([["A", 9, 9]], ["A"], { mv: "slide", sl: [5, 5] }); assert.deepEqual(P.planeKeep(g), { n: 0, full: false, off: true });
    assert.deepEqual(P.planeKeep(S([["A", 1, 1]], ["A"])), { n: 0, full: false, off: false });
});
t("saved state is cleaned, and cleaning it again changes nothing", () => {
    const c = P.cleanPlane({ m: "zap", pins: [{ id: "A", x: 3, y: 4 }, { id: "A", x: 1, y: 1 }, { id: "Q", x: 0, y: 0 }, { id: "B", x: 3, y: 4 }, { id: "C", x: 2.5, y: -11 }, { id: "D", x: 1.3, y: 0 }, { id: "E", x: "2", y: -0 }, null, "F"],
        sel: ["E", "E", "Q", "A", 7], last: [1, 1.25], sn: 5, ln: 1, lm: [4, 0], lb: [6, 4], rf: "yes", t: [2.5, -1], a: [1, 1], hit: -4, tries: 1e9, sh: "dist", mv: "spin", sl: [3.5, 1] });
    assert.deepEqual(c, { m: "map", pins: [{ id: "A", x: 3, y: 4 }, { id: "E", x: 2, y: 0 }], sel: ["E", "A"], last: null, sn: 1, ln: true, lm: [2, 1], lb: [3, 2], t: [2.5, -1], a: null, hit: 0, tries: 0, sh: "dist", mv: null, sl: [3, -2] });
    assert.ok(!Object.is(c.pins[1].y, -0));
    assert.deepEqual(P.cleanPlane(null), P.planeDefault()); assert.deepEqual(P.cleanPlane({}), P.planeDefault());
    const many = P.cleanPlane({ pins: "ABCDEFGHIJKLM".split("").map((id, i) => ({ id, x: i - 6, y: 0 })), sel: ["A", "B", "C", "D"] });
    assert.equal(many.pins.length, 12); assert.deepEqual(many.sel, ["B", "C", "D"]);
    assert.equal(P.cleanPlane({ pins: [{ id: "A", x: 1, y: 1 }], sel: ["A"], sh: "slope" }).sh, null);   // a two-pin fact with one pin picked
    assert.equal(P.cleanPlane({ m: "find", pins: [{ id: "A", x: 1, y: 1 }], sel: ["A"], sh: "o", a: [2, 2] }).sh, null);
    assert.deepEqual(P.cleanPlane({ m: "find", pins: [], sel: [], a: [2, 2] }).a, [2, 2]);
    let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, any = (list) => list[Math.floor(rnd() * list.length)];
    for (let i = 0; i < 500; i++) {
        const o = { m: any(["map", "find", "pt", "two", "x"]), pins: rnd() < 0.2 ? undefined : Array.from({ length: Math.floor(rnd() * 15) }, () => ({ id: any(["A", "B", "C", "D", "E", "M", 3]), x: any([0, 1.5, -3, 11, "2"]), y: any([0, -2, 4.25, 9]) })),
            sel: [any(["A", "B", "C"]), any(["B", "D", "E"])], a: any([[1, 2], null, [9, 9], undefined]), b: any([[1, 2], [3, -3], null]), last: any([[1, 1], null, [1, 30]]),
            sh: any(["o", "dist", "s1", "right", "line", "zz", null]), mv: any(["fx", "turn", null, "x"]), sl: any([[1, 2], [11, 0], null]), t: any([[1, 1], null]) };
        const once = P.cleanPlane(o);
        assert.deepEqual(P.cleanPlane(JSON.parse(JSON.stringify(once))), once, JSON.stringify(o));
        assert.ok(P.showKeys(once).includes(once.sh) || once.sh === null);
    }
});
t("a state saved before Phase 2 opens as pins", () => {
    assert.deepEqual(P.cleanPlane({ m: "pt", a: [-2, 5], b: null, sn: 1, ln: false, lm: [2, 1], lb: [-1, 1], rf: true, t: null, hit: 3, tries: 4, sh: "o" }),
        { m: "map", pins: [{ id: "A", x: -2, y: 5 }], sel: ["A"], last: [-2, 5], sn: 1, ln: false, lm: [2, 1], lb: [-1, 1], t: null, a: null, hit: 3, tries: 4, sh: "o", mv: null, sl: [3, -2] });
    const two = P.cleanPlane({ m: "two", a: [-2, 1], b: [2, 4], sh: "slope" });
    assert.deepEqual([ids(two), two.sel, two.last, two.sh], ["A(-2,1) B(2,4)", ["A", "B"], [2, 4], "slope"]);
    assert.equal(ids(P.cleanPlane({ m: "two", a: [1, 1], b: [1, 1] })), "A(1,1)");
    assert.deepEqual(P.cleanPlane({ m: "pt", a: null }).pins, []);
    const f = P.cleanPlane({ m: "find", a: [1, 2], t: [3, 3], hit: 2, tries: 5 });
    assert.deepEqual([f.m, ids(f), f.a, f.t, f.hit], ["find", "A(3,4)", [1, 2], [3, 3], 2]);
    assert.equal("rf" in two, false); assert.equal("b" in two, false);
});
t("what the panel says, by how many pins are picked", () => {
    const s = P.planeDefault(); s.ln = true;
    const r = P.planeRows(s);
    assert.equal(r.big, "A (3, 4)");
    assert.deepEqual(r.rows, [["Where", "Quadrant I"], ["From (0, 0)", "√(3² + 4²) = √25 = 5"], ["Flip over x-axis", "(3, −4)"], ["Flip over y-axis", "(−3, 4)"], ["y = 2x − 1", "below the line (the line is at y = 5 here)"]]);
    const two = S([["A", -2, 1], ["B", 2, 4]], ["A", "B"]);
    assert.equal(P.planeRows(two).big, "A (−2, 1) to B (2, 4)");
    assert.deepEqual(P.planeRows(two).rows, [["Distance", "√(4² + 3²) = √25 = 5"], ["Slope", "rise 3 / run 4 = 3/4"], ["Midpoint", "((−2 + 2) ÷ 2, (1 + 4) ÷ 2) = (0, 2.5)"], ["Line AB", "y = (3/4)x + 5/2"]]);
    assert.equal(P.planeChip(two), "AB: (−2, 1) to (2, 4)");
    two.sel = ["B", "A"]; assert.equal(P.planeRows(two).rows[3][0], "Line BA"); assert.equal(P.planeRows(two).rows[1][1], "rise −3 / run −4 = 3/4");
    two.sel = []; assert.deepEqual([P.planeRows(two).big, P.planeChip(two)], ["2 pins on the map", "2 pins"]);
    P.planeClear(two); assert.deepEqual([P.planeRows(two).big, P.planeChip(two)], ["Tap the grid", "Plane explorer"]);
    assert.equal(P.planeChip(P.planeDefault()), "A (3, 4)");
});
/* ---------- Phase 1: the words and the picture are one thing ---------- */
const join = (parts) => parts.map((q) => q[0]).join("");
t("Phase 1: the coloured parts say exactly what the plain text says, for one, two and three pins", () => {
    let checked = 0;
    const vals = [-10, -7.5, -3, -0.5, 0, 0.5, 2, 4.5, 10];
    for (const x of vals) for (const y of vals) {
        const s = S([["A", x, y]], ["A"], { ln: true });
        const r = P.planeRows(s);
        r.rows.forEach((row, i) => { if (r.rich[i]) { assert.equal(join(r.rich[i].parts), row[1]); checked++; } });
        assert.equal(r.rich.length, r.rows.length); assert.equal(r.rich[4], null);   // the line row is not a drawn fact
        for (const b of [[1, -2], [x, 6], [-4, y]]) {
            if (b[0] === x && b[1] === y) continue;
            const t2 = S([["A", x, y], ["B", b[0], b[1]]], ["A", "B"]), r2 = P.planeRows(t2);
            r2.rows.forEach((row, i) => { assert.equal(join(r2.rich[i].parts), row[1]); checked++; });
            if ((b[0] === 7 && b[1] === 7) || (x === 7 && y === 7)) continue;
            const t3 = S([["A", x, y], ["B", b[0], b[1]], ["C", 7, 7]], ["A", "B", "C"]), r3 = P.planeRows(t3);
            r3.rows.forEach((row, i) => { if (r3.rich[i]) { assert.equal(join(r3.rich[i].parts), row[1]); checked++; } });
        }
    }
    assert.ok(checked > 1500);
    // the colours: sideways numbers are "x" (blue), up-down numbers are "y" (pink)
    assert.deepEqual(P.fromOriginParts([-5, -3]), [["√("], ["(−5)²", "x"], [" + "], ["(−3)²", "y"], [") = √34 ≈ 5.83"]]);
    assert.deepEqual(P.betweenParts([-2, -6], [2, 4]), [["√("], ["4²", "x"], [" + "], ["10²", "y"], [") = √116 = 2√29 ≈ 10.77"]]);   // 2√29 = 10.770…
    assert.deepEqual(P.slopeParts([3, 4], [-1, 1]), [["rise −3", "y"], [" / "], ["run −4", "x"], [" = 3/4"]]);
    assert.deepEqual(P.slopeParts([1, 1], [1, 5]), [["undefined (a vertical line)"]]);
});
t("Phase 1: the slope staircase, in lowest-terms steps that land on B", () => {
    assert.deepEqual(P.stepsOf([-2, -6], [2, 4]), { run: 2, rise: 5, n: 2 });      // 10/4 = 5/2, two steps
    assert.deepEqual(P.stepsOf([3, 4], [-1, 1]), { run: -4, rise: -3, n: 1 });     // 3/4, one step left and down
    assert.deepEqual(P.stepsOf([1, 1], [-1, 7]), { run: -1, rise: 3, n: 2 });      // −3: left 1, up 3, twice
    assert.deepEqual(P.stepsOf([0, 0], [10, 10]), { run: 1, rise: 1, n: 10 });
    assert.deepEqual(P.stepsOf([0, 0], [1.5, 2]), { run: 1.5, rise: 2, n: 1 });    // 4/3 would overshoot a 1.5 run
    assert.deepEqual(P.stepsOf([0, 0], [-3, 1.5]), { run: -3, rise: 1.5, n: 1 });  // −1/2 as run −2 would be 1.5 steps
    assert.equal(P.stepsOf([2, 3], [7, 3]), null); assert.equal(P.stepsOf([2, 3], [2, -1]), null);
    const vals = [-9, -4.5, -1, 0, 0.5, 3, 6.5, 10];
    for (const a0 of vals) for (const a1 of vals) for (const b0 of vals) for (const b1 of vals) {
        const st = P.stepsOf([a0, a1], [b0, b1]); if (!st) continue;
        assert.ok(Math.abs(a0 + st.n * st.run - b0) < 1e-9 && Math.abs(a1 + st.n * st.rise - b1) < 1e-9, "lands on B");
        assert.ok(Math.abs(st.rise / st.run - (b1 - a1) / (b0 - a0)) < 1e-9, "same slope");
    }
});
t("Phase 1: the line under a drawn fact", () => {
    const one = (x, y) => S([["A", x, y]], ["A"]);
    assert.equal(join(P.showExtra(one(3, 4), "o")), "Squares: 9 + 16 = 25");
    assert.equal(join(P.showExtra(one(1.5, 2), "o")), "Squares: 2.25 + 4 = 6.25");
    assert.equal(join(P.showExtra(one(-5, 3), "where")), "x is negative, so left, y is positive, so up");
    assert.deepEqual(P.showExtra(one(-5, 3), "where")[0], ["x is negative, so left", "x"]);
    assert.equal(join(P.showExtra(one(0, -4), "where")), "x is 0, y is negative, so down");
    assert.equal(join(P.showExtra(one(0, -4), "o")), "On an axis, the distance is just the other number.");
    assert.equal(join(P.showExtra(one(2, 2), "fx")), "Same x, opposite y: (x, y) → (x, −y)");
    const s = S([["A", -2, -6], ["B", 2, 4]], ["A", "B"]);
    assert.equal(join(P.showExtra(s, "dist")), "Squares: 16 + 100 = 116");
    assert.equal(join(P.showExtra(s, "slope")), "Each step: run 2, rise 5; 2 steps from A to B");
    assert.equal(join(P.showExtra(s, "line")), "Slope m = 5/2; it crosses the y-axis at (0, −1), so b = −1");   // −6 = (5/2)(−2) + b, b = −1
    const c = S([["C", 3, 4], ["A", -1, 1]], ["C", "A"]);
    assert.equal(join(P.showExtra(c, "slope")), "Each step: run −4, rise −3; 1 step from C to A");          // the real letters
    assert.equal(join(P.showExtra(S([["A", 2, 3], ["B", 2, -1]], ["A", "B"]), "line")), "Straight up and down: every point on it has x = 2.");
    assert.equal(join(P.showExtra(S([["A", -1, 4], ["B", 5, 4]], ["A", "B"]), "line")), "Flat: every point on it has y = 4.");
});
t("Phase 1: tapping a fact, and what takes it off", () => {
    const s = P.planeDefault();
    assert.equal(P.planeShow(s, "o"), true); assert.equal(s.sh, "o");
    assert.equal(P.planeRows(s).rich[1].on, true); assert.ok(P.planeRows(s).rich[1].extra); assert.equal(P.planeRows(s).rich[0].extra, null);
    assert.equal(P.planeShow(s, "o"), true); assert.equal(s.sh, null);           // tap again: off
    assert.equal(P.planeShow(s, "slope"), false); assert.equal(s.sh, null);      // not a fact for one pin
    P.planeShow(s, "where"); P.planeTap(s, -2, 5); assert.equal(s.sh, null);     // a new pick starts clean
    P.planeShow(s, "line"); assert.equal(s.sh, "line");
    P.planeMode(s, "find"); assert.equal(s.sh, null); assert.equal(P.planeShow(s, "o"), false);
});
t("registered with the other math tools", () => {
    assert.ok(M.MT_KEYS.includes("plane"));
    const T = {}; const st = M.mtOf(T, "plane"); assert.deepEqual(st, P.planeDefault());
    assert.equal(M.mtChip("plane", T).v, "A (3, 4)");
    assert.deepEqual(M.cleanMt({ plane: { m: "two", a: [1, 1], b: [2, 2] } }).plane.pins, [{ id: "A", x: 1, y: 1 }, { id: "B", x: 2, y: 2 }]);
});
/* ---------- Phase 3: hand-offs (Dec 16) ---------- */
t("the hand-off limits are the other panels' own", () => {
    assert.equal(P.HAND_LINE_R, M.LINE_R); assert.equal(P.HAND_PY_MAX, M.PY_MAX);
});
t("zoom into the x-axis: what one or two picked pins carry", () => {
    const one = P.planeCarry(S([["A", 2, 5], ["B", -4, 1]], ["A"]));   // 2² + 5² = 4 + 25 = 29
    assert.deepEqual(one, { pins: [{ id: "A", x: 2 }], sel: ["A"], root: { n: 29, t: "", w: "(0, 0) to A (2, 5): √(2² + 5²) = √29" }, same: [] });
    assert.equal(P.planeCarry(S([["A", 0, 0]], ["A"])).root, null);   // the origin is 0 from itself
    assert.equal(P.planeCarry(S([["A", 4, 3]], ["A"])).root.n, 25);   // √25 = 5 comes along too
    const two = P.planeCarry(S([["A", 0, 0], ["B", 3, 5]], ["A", "B"]));   // 3² + 5² = 9 + 25 = 34
    assert.deepEqual(two, { pins: [{ id: "A", x: 0 }, { id: "B", x: 3 }], sel: ["A", "B"], root: { n: 34, t: "AB", w: "A (0, 0) to B (3, 5): √(3² + 5²) = √34" }, same: [] });
    assert.deepEqual(P.planeCarry(S([["A", 0, 0], ["B", 3, 5]], ["B", "A"])).root.t, "BA");   // in the order they were picked
    const half = P.planeCarry(S([["A", 0.5, 0], ["B", 2, 1.5]], ["A", "B"], { sn: 2 }));   // 1.5² + 1.5² = 4.5: not a whole number
    assert.deepEqual(half.pins, [{ id: "A", x: 0.5 }, { id: "B", x: 2 }]); assert.equal(half.root, null);
    const up = P.planeCarry(S([["A", 3, 4], ["B", 3, -1]], ["A", "B"]));   // one x: one spot on the line
    assert.deepEqual(up.pins, [{ id: "A", x: 3 }]); assert.deepEqual(up.same, [["B", "A"]]); assert.deepEqual(up.sel, ["A"]); assert.equal(up.root.n, 25);
});
t("zoom into the x-axis: three picked pins, or none", () => {
    const tri = S([["A", 0, 0], ["B", 4, 0], ["C", 0, 3]], ["A", "B", "C"]);   // sides AB = 4, BC = 5, CA = 3
    let c = P.planeCarry(tri);
    assert.deepEqual(c.pins, [{ id: "A", x: 0 }, { id: "B", x: 4 }]); assert.deepEqual(c.same, [["C", "A"]]); assert.deepEqual(c.sel, []); assert.equal(c.root, null);
    tri.sh = "s1"; c = P.planeCarry(tri);   // the side BC is drawn: 4² + 3² = 25
    assert.deepEqual(c.root, { n: 25, t: "BC", w: "Side BC: √(4² + 3²) = √25 = 5" });
    const many = P.planeDefault(); P.planeClear(many); for (let i = 0; i < 12; i++) P.planeTap(many, i - 6, 2); P.planeUnpick(many);
    c = P.planeCarry(many);
    assert.equal(c.pins.length, 8); assert.deepEqual(c.pins.map((q) => q.id).join(""), "ABCDEFGH"); assert.deepEqual(c.sel, []); assert.equal(c.root, null);
});
t("open in Line explorer: two whole-number pins inside −9..9", () => {
    assert.deepEqual(P.planeLineHand(S([["A", -2, 1], ["B", 4, 4]], ["A", "B"])), { a: [-2, 1], b: [4, 4], ids: ["A", "B"] });
    assert.deepEqual(P.planeLineHand(S([["A", -2, 1], ["B", 4, 4]], ["B", "A"])), { a: [4, 4], b: [-2, 1], ids: ["B", "A"] });
    assert.match(P.planeLineHand(S([["A", 10, 1], ["B", 4, 4]], ["A", "B"])).why, /−9 to 9/);
    assert.match(P.planeLineHand(S([["A", 0.5, 1], ["B", 4, 4]], ["A", "B"], { sn: 2 })).why, /whole numbers/);
    assert.equal(P.planeLineHand(S([["A", 1, 1]], ["A"])), null);
    assert.equal(P.planeLineHand(S([["A", 1, 1], ["B", 2, 2], ["C", 0, 5]], ["A", "B", "C"])), null);
});
t("open in Pythagorean squares: the legs", () => {
    assert.deepEqual(P.planePythHand(S([["A", 0, 0], ["B", 3, 5]], ["A", "B"])), { a: 3, b: 5 });
    assert.deepEqual(P.planePythHand(S([["A", 2, 6], ["B", -1, 2]], ["A", "B"])), { a: 3, b: 4 });   // |−1 − 2| = 3, |2 − 6| = 4
    assert.match(P.planePythHand(S([["A", 0, 0], ["B", 3, 0]], ["A", "B"])).why, /flat or straight-up/);
    assert.equal(P.planePythHand(S([["A", 0, 0], ["B", 9, 1]], ["A", "B"])).why, "Pythagorean squares builds legs up to 8; these legs are 9 and 1.");
    assert.equal(P.planePythHand(S([["A", 0, 0], ["B", 1.5, 2]], ["A", "B"], { sn: 2 })).why, "Pythagorean squares builds whole-number legs; these legs are 1.5 and 2.");
    assert.deepEqual(P.planePythHand(S([["A", 0, 0], ["B", 4, 0], ["C", 0, 3]], ["A", "B", "C"])), { a: 3, b: 4 });   // 9 + 16 = 25
    assert.deepEqual(P.planePythHand(S([["A", 0, 0], ["B", 3, 4], ["C", -4, 3]], ["A", "B", "C"])), { a: 5, b: 5 });   // 25 + 25 = 50: slanted legs of 5
    assert.equal(P.planePythHand(S([["A", 0, 0], ["B", 1, 2], ["C", -2, 1]], ["A", "B", "C"])).why, "Pythagorean squares builds whole-number legs; these legs are √5 and √5.");   // 5 + 5 = 10
    assert.equal(P.planePythHand(S([["A", 0, 0], ["B", 4, 0], ["C", 1, 3]], ["A", "B", "C"])), null);   // 10 + 16 = 26, not 18: no right angle
    assert.equal(P.planePythHand(S([["A", 1, 1]], ["A"])), null);
});
t("hz: kept when it is there, never added", () => {
    assert.equal("hz" in P.planeDefault(), false); assert.equal("hz" in P.cleanPlane({}), false);
    assert.equal(P.cleanPlane({ hz: 1765900000123 }).hz, 1765900000123);
    [-5, 0, "x", 1e15, null].forEach((v) => assert.equal("hz" in P.cleanPlane({ hz: v }), false, String(v)));
    const once = P.cleanPlane({ pins: [{ id: "A", x: 1, y: 1 }], sel: ["A"], hz: 1765900000123.4 });
    assert.equal(once.hz, 1765900000123); assert.deepEqual(P.cleanPlane(JSON.parse(JSON.stringify(once))), once);
});
console.log("plane explorer: " + n + " checks passed");
