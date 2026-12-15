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
t("taps in each mode", () => {
    const s = P.planeDefault();
    assert.ok(P.planeTap(s, 1, 2)); assert.deepEqual([s.a, s.b], [[1, 2], null]);
    P.planeMode(s, "two"); assert.deepEqual([s.a, s.b], [[1, 2], null]);   // the point already there is A
    P.planeTap(s, 2, 4); assert.deepEqual([s.a, s.b], [[1, 2], [2, 4]]);
    P.planeTap(s, 0, 0); assert.deepEqual([s.a, s.b], [[0, 0], null]);   // a third tap starts a new pair
    assert.equal(P.planeRows(s).big, "A (0, 0)");
    P.planeMode(s, "find", () => 0.9); const tg = s.t.slice(); assert.equal(s.a, null);
    P.planeTap(s, tg[0] === 1 ? 2 : 1, 0); assert.deepEqual([s.hit, s.tries], [0, 1]); assert.equal(P.planeRows(s).tone, "amber");
    P.planeTap(s, tg[0], tg[1]); assert.deepEqual([s.hit, s.tries], [1, 2]); assert.equal(P.planeRows(s).tone, "green");
    P.planeNext(s, () => 0.9); assert.ok(s.t[0] !== tg[0] || s.t[1] !== tg[1]); assert.equal(s.a, null);
    s.t = null; assert.equal(P.planeTap(s, 1, 1), false);
});
t("snap to whole numbers or halves, in range", () => {
    assert.equal(P.snap(3.4, 1), 3); assert.equal(P.snap(3.4, 2), 3.5); assert.equal(P.snap(-3.74, 2), -3.5); assert.equal(P.snap(-3.76, 2), -4);
    assert.ok(Object.is(P.snap(-0.2, 1), 0)); assert.equal(P.snap(14, 1), 10); assert.equal(P.snap(-99, 2), -10); assert.equal(P.snap("x", 1), 0);
});
t("saved state from another screen is cleaned", () => {
    const c = P.cleanPlane({ m: "zap", a: [3.3, 2], b: [1, 99], sn: 5, ln: 1, lm: [4, 0], lb: [6, 4], rf: "yes", t: [2.5, -1], hit: -4, tries: 1e9 });
    assert.deepEqual(c, { m: "pt", a: [3, 4], b: null, sn: 1, ln: true, lm: [2, 1], lb: [3, 2], rf: true, t: [2.5, -1], hit: 0, tries: 0, sh: null });
    assert.deepEqual(P.cleanPlane(null), P.planeDefault());
    assert.equal(P.cleanPlane({ a: null }).a, null);
});
t("what the panel says", () => {
    const s = P.planeDefault(); s.rf = true; s.ln = true;
    const r = P.planeRows(s);
    assert.equal(r.big, "(3, 4)");
    assert.deepEqual(r.rows, [["Where", "Quadrant I"], ["From (0, 0)", "√(3² + 4²) = √25 = 5"], ["Flip over x-axis", "(3, −4)"], ["Flip over y-axis", "(−3, 4)"], ["y = 2x − 1", "below the line (the line is at y = 5 here)"]]);
    s.m = "two"; s.a = [-2, 1]; s.b = [2, 4];
    assert.deepEqual(P.planeRows(s).rows, [["Distance", "√(4² + 3²) = √25 = 5"], ["Slope", "rise 3 / run 4 = 3/4"], ["Midpoint", "((−2 + 2) ÷ 2, (1 + 4) ÷ 2) = (0, 2.5)"]]);
    assert.equal(P.planeChip(s), "(−2, 1) to (2, 4)");
});
/* ---------- Phase 1: the words and the picture are one thing ---------- */
const join = (parts) => parts.map((q) => q[0]).join("");
t("Phase 1: the coloured parts say exactly what the plain text says", () => {
    let checked = 0;
    const vals = [-10, -7.5, -3, -0.5, 0, 0.5, 2, 4.5, 10];
    for (const x of vals) for (const y of vals) {
        const s = P.planeDefault(); s.a = [x, y]; s.rf = true; s.ln = true;
        const r = P.planeRows(s);
        r.rows.forEach((row, i) => { if (r.rich[i]) { assert.equal(join(r.rich[i].parts), row[1]); checked++; } });
        assert.equal(r.rich.length, r.rows.length); assert.equal(r.rich[4], null);   // the line row is not a drawn fact
        for (const b of [[1, -2], [x, 6], [-4, y], [x, y]]) {
            const t2 = P.planeDefault(); t2.m = "two"; t2.a = [x, y]; t2.b = b;
            const r2 = P.planeRows(t2);
            r2.rows.forEach((row, i) => { assert.equal(join(r2.rich[i].parts), row[1]); checked++; });
        }
    }
    assert.ok(checked > 1000);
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
    const s = P.planeDefault();
    assert.equal(join(P.showExtra(s, "o")), "Squares: 9 + 16 = 25");
    s.a = [1.5, 2]; assert.equal(join(P.showExtra(s, "o")), "Squares: 2.25 + 4 = 6.25");
    s.a = [-5, 3]; assert.equal(join(P.showExtra(s, "where")), "x is negative, so left, y is positive, so up");
    assert.deepEqual(P.showExtra(s, "where")[0], ["x is negative, so left", "x"]);
    s.a = [0, -4]; assert.equal(join(P.showExtra(s, "where")), "x is 0, y is negative, so down");
    assert.equal(join(P.showExtra(s, "fx")), "Same x, opposite y: (x, y) → (x, −y)");
    s.m = "two"; s.a = [-2, -6]; s.b = [2, 4];
    assert.equal(join(P.showExtra(s, "dist")), "Squares: 16 + 100 = 116");
    assert.equal(join(P.showExtra(s, "slope")), "Each step: run 2, rise 5; 2 steps from A to B");
    s.a = [3, 4]; s.b = [-1, 1]; assert.equal(join(P.showExtra(s, "slope")), "Each step: run −4, rise −3; 1 step from A to B");
});
t("Phase 1: tapping a fact, and what takes it off", () => {
    const s = P.planeDefault();
    assert.equal(P.planeShow(s, "o"), true); assert.equal(s.sh, "o");
    assert.equal(P.planeRows(s).rich[1].on, true); assert.ok(P.planeRows(s).rich[1].extra); assert.equal(P.planeRows(s).rich[0].extra, null);
    assert.equal(P.planeShow(s, "o"), true); assert.equal(s.sh, null);           // tap again: off
    assert.equal(P.planeShow(s, "slope"), false); assert.equal(s.sh, null);      // not a fact in Explore
    P.planeShow(s, "where"); P.planeTap(s, -2, 5); assert.equal(s.sh, "where");  // it follows the point to its new spot
    P.planeMode(s, "two"); assert.equal(s.sh, null);                              // a new mode starts clean
    P.planeTap(s, 1, 1); P.planeShow(s, "slope"); assert.equal(s.sh, "slope");  // A kept from Explore, B just tapped
    P.planeTap(s, 4, 4); assert.equal(s.sh, null);                                // a third tap starts a new pair
    assert.equal(P.cleanPlane({ m: "pt", sh: "slope" }).sh, null); assert.equal(P.cleanPlane({ m: "two", sh: "slope" }).sh, "slope");
    assert.equal(P.cleanPlane({ m: "find", sh: "o" }).sh, null); assert.equal(P.cleanPlane({ m: "pt", sh: "<b>" }).sh, null);
});
t("registered with the other math tools", () => {
    assert.ok(M.MT_KEYS.includes("plane"));
    const T = {}; const st = M.mtOf(T, "plane"); assert.deepEqual(st, P.planeDefault());
    assert.equal(M.mtChip("plane", T).v, "(3, 4)");
    assert.deepEqual(M.cleanMt({ plane: { m: "two", a: [1, 1], b: [2, 2] } }).plane.b, [2, 2]);
});
console.log("plane explorer: " + n + " checks passed");
