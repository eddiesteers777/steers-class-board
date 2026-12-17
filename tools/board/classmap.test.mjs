// The class map (js/classMapCore.js, Plane explorer Phase 4): what a Find it panel sends, the students' blank copies,
// reading answers back, right within one small tick on the number line, the slips by name, and the spots to draw.
// Every value below was worked out by hand first (see the comments), then checked here.
// Run: node tools/board/classmap.test.mjs
import assert from "node:assert/strict";
import * as CM from "../../js/classMapCore.js";
import * as PL from "../../js/planeCore.js?v=5";
import * as NZ from "../../js/nlzCore.js?v=3";
import * as P from "../../js/pushCore.js";
import * as M from "../../js/manipCore.js";

let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAIL", name); throw e; } };

t("Plane explorer and Number line zoom can be sent", () => {
    assert.ok(P.isTool("plane")); assert.ok(P.isTool("nlz"));
    assert.equal(P.TOOL_NAMES.plane, "Plane explorer"); assert.equal(P.TOOL_NAMES.nlz, "Number line zoom");
});
t("Find it with a point sends that point as a check-in, with a blank plane that never holds it", () => {
    const o = CM.sendOf("plane", { m: "find", t: [2, -5], a: [1, 1], pins: [{ id: "A", x: 3, y: 4 }], sel: ["A"], sn: 1, hit: 4, tries: 9 });
    assert.equal(o.q, "Tap (2, −5)"); assert.equal(o.a, "(2, −5)"); assert.equal(o.tool, "plane"); assert.equal(o.cm, "pt");
    const ts = JSON.parse(o.ts);
    assert.equal(ts.t, null); assert.equal(ts.a, null); assert.deepEqual(ts.pins, []); assert.equal(ts.bl, 1); assert.equal(ts.m, "find");
    assert.equal(ts.hit, 0); assert.equal(ts.tries, 0);
    const st = P.readStart("plane", o.ts);   // what a Chromebook opens
    assert.equal(st.bl, 1); assert.equal(st.t, null); assert.equal(st.a, null); assert.deepEqual(st.pins, []);
    // halves stay halves
    assert.equal(JSON.parse(CM.sendOf("plane", { m: "find", t: [2.5, -1], sn: 2, pins: [] }).ts).sn, 2);
    assert.equal(CM.sendOf("plane", { m: "find", t: [2.5, -1], sn: 2, pins: [] }).a, "(2.5, −1)");
});
t("Explore, or Find it with nothing showing, is not a point check-in", () => {
    assert.equal(CM.sendOf("plane", { m: "map", t: [2, -5], pins: [] }), null);
    assert.equal(CM.sendOf("plane", { m: "find", t: null, pins: [] }), null);
    assert.equal(CM.sendOf("nlz", { m: "map", set: "8", t: "r30" }), null);
    assert.equal(CM.sendOf("nlz", { m: "find", set: "8", t: "nope" }), null);
    assert.equal(CM.sendOf("line", {}), null);
});
t("Sent to explore, the plane is the board's map and never a point to find", () => {
    const T = { mt: { plane: { m: "find", t: [2, -5], a: [2, -5], pins: [{ id: "A", x: 3, y: 4 }], sel: ["A"], hit: 3, tries: 5, hz: Date.now() } } };
    const st = P.readStart("plane", P.toolStart("plane", T));
    assert.equal(st.m, "map"); assert.equal(st.t, null); assert.equal(st.a, null); assert.equal(st.hz, undefined); assert.equal(st.bl, undefined);
    assert.deepEqual(st.pins, [{ id: "A", x: 3, y: 4 }]);
    const N = { mt: { nlz: { m: "find", set: "8", z: 1, k: 0, t: "r30", a: 55000, pl: true, hz: Date.now() } } };
    const sn = P.readStart("nlz", P.toolStart("nlz", N));
    assert.equal(sn.m, "map"); assert.equal(sn.t, null); assert.equal(sn.a, null); assert.equal(sn.pl, undefined); assert.equal(sn.hz, undefined);
});
t("Find it on the number line sends the number, with the board's window and small tick", () => {
    const o = CM.sendOf("nlz", { m: "find", set: "8", z: 1, k: 0, t: "r30", a: 40000, pins: [{ id: "A", v: 20000 }] });
    assert.equal(o.q, "Tap √30"); assert.equal(o.a, "√30"); assert.equal(o.cm, "nz"); assert.equal(o.tool, "nlz");
    assert.deepEqual(o.nz, { t: "r30", m: 1000 });   // zoom 1: labelled every 1, small ticks every 0.1 = 1000 ten-thousandths
    assert.ok(!o.ts.includes("r30"));               // the room students read never holds it
    const st = P.readStart("nlz", o.ts);
    assert.equal(st.bl, 1); assert.equal(st.set, "off"); assert.equal(st.z, 1); assert.equal(st.k, 0); assert.equal(st.t, null); assert.equal(st.a, null); assert.deepEqual(st.pins, []);
    const z2 = CM.sendOf("nlz", { m: "find", set: "7", z: 2, k: -30, t: "f-11/4d" });
    assert.equal(z2.q, "Tap −2.75"); assert.deepEqual(z2.nz, { t: "f-11/4d", m: 100 });
});
t("A blank copy: a tap places the point and moves it, nothing is judged or counted", () => {
    const B = PL.cleanPlane(CM.blindPlane({ sn: 1 }));
    assert.equal(PL.planeTap(B, 2, -5), true); assert.deepEqual(B.a, [2, -5]);
    assert.equal(PL.planeTap(B, -5, 2), true); assert.deepEqual(B.a, [-5, 2]);
    assert.equal(B.tries, 0); assert.equal(B.hit, 0); assert.deepEqual(B.pins, []);
    const again = PL.cleanPlane(JSON.parse(JSON.stringify(B)));
    assert.equal(again.bl, 1); assert.deepEqual(again.a, [-5, 2]);
    PL.planeMode(again, "map"); assert.equal(again.bl, undefined);   // a mode change ends the blank copy
    const L = NZ.cleanNlz(CM.blindNlz({ z: 1, k: 0 }));
    assert.equal(NZ.nzTap(L, 55000), true); assert.equal(L.a, 55000); assert.equal(L.tries, 0); assert.equal(L.got, false);
    const L2 = NZ.cleanNlz(JSON.parse(JSON.stringify(L))); assert.equal(L2.bl, 1); assert.equal(L2.a, 55000); assert.equal(L2.t, null);
    NZ.nzMode(L2, "map"); assert.equal(L2.bl, undefined);
});
t("States from before the class map clean exactly as they did", () => {
    assert.equal("bl" in PL.cleanPlane(PL.planeDefault()), false);
    assert.equal("bl" in PL.cleanPlane({ m: "map", bl: 1 }), false);
    assert.deepEqual(PL.cleanPlane(PL.planeDefault()), PL.planeDefault());
    assert.equal("bl" in NZ.cleanNlz(NZ.nlzDefault()), false);
    assert.deepEqual(NZ.cleanNlz({ m: "find", set: "8", t: "r30", a: 55000 }).t, "r30");
    assert.deepEqual(M.cleanMt({ plane: PL.planeDefault() }).plane, PL.planeDefault());
});
t("Answers read back as points and as numbers", () => {
    assert.deepEqual(CM.parsePt("(2, −5)"), [2, -5]); assert.deepEqual(CM.parsePt("(2,-5)"), [2, -5]); assert.deepEqual(CM.parsePt("2, -5"), [2, -5]);
    assert.deepEqual(CM.parsePt("( −2.5 , 3 )"), [-2.5, 3]);
    assert.ok(Object.is(CM.parsePt("(−0, 0)")[0], 0));
    assert.equal(CM.parsePt("(2.25, 1)"), null); assert.equal(CM.parsePt("(11, 0)"), null); assert.equal(CM.parsePt("hello"), null); assert.equal(CM.parsePt(""), null);
    assert.equal(CM.parseQ("5.5"), 55000); assert.equal(CM.parseQ("−2.75"), -27500); assert.equal(CM.parseQ("5"), 50000); assert.equal(CM.parseQ("0.0001"), 1);
    assert.equal(CM.parseQ("100"), 1000000); assert.equal(CM.parseQ("101"), null); assert.equal(CM.parseQ("5.12345"), null); assert.equal(CM.parseQ("1e3"), null);
    assert.ok(Object.is(CM.parseQ("-0"), 0));
    // what a student's copy sends reads back as what was tapped
    assert.deepEqual(CM.parsePt(PL.ptText([-7, 0.5])), [-7, 0.5]); assert.equal(CM.parseQ(NZ.qText(-27500)), -27500);
});
t("Right on the number line: within one small tick, checked exactly", () => {
    const r30 = { t: "r30", m: 1000 };   // √30 = 5.4772255…
    assert.equal(CM.nzNear(r30, "5.5"), true);     // 0.0228 away
    assert.equal(CM.nzNear(r30, "5.4"), true);     // 0.0772 away
    assert.equal(CM.nzNear(r30, "5.6"), false);    // 0.1228 away
    assert.equal(CM.nzNear(r30, "5.3"), false);    // 0.1772 away
    assert.equal(CM.nzNear(r30, "5.5772"), true);  // 0.09997 away
    assert.equal(CM.nzNear(r30, "5.5773"), false); // 0.10007 away (5.4773² = 30.0008… > 30)
    assert.equal(CM.nzNear({ t: "r30", m: 100 }, "5.48"), true);   // zoomed in: 0.0028 away, within 0.01
    assert.equal(CM.nzNear({ t: "r30", m: 100 }, "5.5"), false);   // 0.0228 away, more than 0.01
    const pi = { t: "pi", m: 1000 };     // π = 3.14159…
    assert.equal(CM.nzNear(pi, "3.1"), true); assert.equal(CM.nzNear(pi, "3.2"), true); assert.equal(CM.nzNear(pi, "3"), false); assert.equal(CM.nzNear(pi, "3.3"), false);
    assert.equal(CM.nzNear(pi, "3.0416"), true); assert.equal(CM.nzNear(pi, "3.0415"), false);   // 0.09999 and 0.10009 away
    const f = { t: "f-11/4d", m: 1000 };  // −2.75
    assert.equal(CM.nzNear(f, "−2.7"), true); assert.equal(CM.nzNear(f, "−2.8"), true); assert.equal(CM.nzNear(f, "−2.65"), true);   // exactly 0.1 away counts
    assert.equal(CM.nzNear(f, "−2.64"), false); assert.equal(CM.nzNear(f, "2.75"), false);
    assert.equal(CM.nzNear(r30, "hello"), false); assert.equal(CM.nzNear(null, "5.5"), false); assert.equal(CM.nzNear({ t: "r30", m: 0 }, "5.5"), false);
});
t("The slips on the plane", () => {
    const T = [2, -5];
    assert.equal(CM.pointWhy(T, [2, -5]), "");
    assert.equal(CM.pointWhy(T, [-5, 2]), "x and y swapped");
    assert.equal(CM.pointWhy(T, [-2, -5]), "wrong sign on x");
    assert.equal(CM.pointWhy(T, [2, 5]), "wrong sign on y");
    assert.equal(CM.pointWhy(T, [-2, 5]), "both signs flipped");
    assert.equal(CM.pointWhy(T, [3, -5]), "");
    assert.equal(CM.pointWhy([3, 3], [3, 3]), "");
    assert.equal(CM.pointWhy([0, 4], [0, -4]), "wrong sign on y"); assert.equal(CM.pointWhy([0, 4], [4, 0]), "x and y swapped");
    assert.equal(CM.pointWhy([0, 4], [0, 4]), "");
    assert.equal(CM.pointWhy([2.5, -1], [-1, 2.5]), "x and y swapped");
    assert.equal(CM.pointWhy([5, -5], [-5, 5]), "x and y swapped, or both signs flipped");   // swapping and flipping both give (−5, 5)
    assert.equal(CM.pointWhy([3, 3], [-3, -3]), "both signs flipped");
});
t("The slips on the number line", () => {
    const r30 = { t: "r30", m: 1000 };
    assert.deepEqual(CM.nzWhy(r30, 50000), { long: "√25 (the square below)", short: "√25" });   // 5 = √25, and 25 < 30
    assert.deepEqual(CM.nzWhy(r30, 60000), { long: "√36 (the square above)", short: "√36" });   // 6 = √36, and 36 > 30
    assert.equal(CM.nzWhy(r30, 55000), null);   // right: no slip
    assert.equal(CM.nzWhy(r30, 58000), null);   // wrong, but not a named slip
    assert.deepEqual(CM.nzWhy(r30, -55000), { long: "the opposite sign", short: "opposite sign" });
    const n10 = { t: "-r10", m: 1000 };          // −√10 = −3.1623…
    assert.deepEqual(CM.nzWhy(n10, -30000), { long: "−√9 (the square below)", short: "−√9" });
    assert.deepEqual(CM.nzWhy(n10, -40000), { long: "−√16 (the square above)", short: "−√16" });
    assert.equal(CM.nzWhy({ t: "r35", m: 1000 }, 60000), null);   // √35 = 5.916…: 6 is within 0.1, so it is right
    assert.equal(CM.nzWhy({ t: "f-11/4d", m: 1000 }, 50000), null);
    assert.deepEqual(CM.nzWhy({ t: "f-11/4d", m: 1000 }, 27500).short, "opposite sign");
});
t("The plane's spots: one per point, counts, right or not, and the slips", () => {
    const res = { a: { y: "(2, −5)", ok: true }, b: { y: "(2,-5)", ok: true }, c: { y: "(−5, 2)", ok: false }, d: { y: "", none: 1 }, e: { y: "nonsense", ok: false },
        f: { y: "(−5, 2)", ok: false }, x: { y: "(9, 9)", ok: false } };
    const m = CM.planeMap(res, ["a", "b", "c", "d", "e", "f", "g"], "(2, −5)");
    assert.deepEqual(m.t, [2, -5]); assert.equal(m.total, 5); assert.equal(m.other, 1);   // x isn't one of the students; d sent nothing
    assert.equal(m.spots.length, 2);
    assert.deepEqual(m.spots[0], { key: "2,-5", p: [2, -5], n: 2, ok: true, why: "" });
    assert.deepEqual(m.spots[1], { key: "-5,2", p: [-5, 2], n: 2, ok: false, why: "x and y swapped" });
    // a spot the teacher counted (ok true from the Remote) is right too
    assert.equal(CM.planeMap({ a: { y: "(3, −5)", ok: true } }, ["a"], "(2, −5)").spots[0].ok, true);
    assert.deepEqual(CM.planeMap({}, ["a"], "(2, −5)").spots, []);
});
t("The number line's spots: stacked by value, right within one small tick", () => {
    const res = {}, ids = [];
    const add = (y, k) => { for (let i = 0; i < k; i++) { const id = y + i; res[id] = { y, ok: null }; ids.push(id); } };
    add("5.5", 3); add("5.4", 1); add("5", 2); add("6", 1); add("−5.5", 1);
    const m = CM.lineMap(res, ids, { t: "r30", m: 1000 });
    assert.equal(m.total, 8); assert.equal(m.right, 4); assert.equal(m.tv, 54772); assert.equal(m.m, 1000);
    assert.deepEqual(m.spots.slice(0, 2).map((s) => [s.v, s.n, s.ok]), [[55000, 3, true], [54000, 1, true]]);
    const five = m.spots.find((s) => s.v === 50000), six = m.spots.find((s) => s.v === 60000), neg = m.spots.find((s) => s.v === -55000);
    assert.equal(five.ok, false); assert.equal(five.why.short, "√25"); assert.equal(six.why.short, "√36"); assert.equal(neg.why.short, "opposite sign");
});
t("The dot plot's window fits every tap and the number, on the small ticks", () => {
    assert.deepEqual(CM.lineWindow([50000, 55000, 60000], 54772, 1000), { lo: 48000, hi: 62000 });   // 5 to 6, two ticks of room each side
    assert.deepEqual(CM.lineWindow([], 54772, 1000), { lo: 50000, hi: 60000 });                       // at least ten ticks, around the number
    const w = CM.lineWindow([-90000, 90000], 0, 1000);
    assert.equal(Math.abs(w.lo % 1000), 0); assert.equal(Math.abs(w.hi % 1000), 0); assert.ok(w.lo <= -90000 - 2000 && w.hi >= 90000 + 2000);
    assert.equal(CM.labelStep(48000, 62000, 1000), 10000);
    assert.equal(CM.labelStep(-110000, 110000, 1000), 20000);   // 22 labels every 1 is too many; every 2 is 11
});
t("The dot plot keeps its stacks apart: the busiest 40 small ticks, the rest counted at each end", () => {
    const sp = (pairs) => pairs.map(([v, n]) => ({ v, n }));
    // a class near √30 with one tap at 9.1: 3.0 to 7.0 holds 24 of 25, plus two ticks of room; 1 past the right end
    assert.deepEqual(CM.lineView(sp([[55000, 8], [54000, 5], [50000, 4], [60000, 3], [56000, 2], [53000, 1], [30000, 1], [91000, 1]]), 54772, 1000), { lo: 28000, hi: 72000, left: 0, right: 1 });
    // spread out: 2 to 6 holds 20 of 25 (the three 1s and the two 9s are counted at the ends)
    assert.deepEqual(CM.lineView(sp([[10000, 3], [20000, 3], [90000, 2], [55000, 5], [54000, 4], [56000, 3], [53000, 2], [60000, 2], [50000, 1]]), 54772, 1000), { lo: 18000, hi: 62000, left: 3, right: 2 });
    // a third of the class would be left out (more than a quarter): every tap, closer together
    assert.deepEqual(CM.lineView(sp([[10000, 5], [55000, 5], [90000, 5]]), 54772, 1000), { lo: 3000, hi: 97000, left: 0, right: 0 });
    // 40 ticks or fewer: the plain window
    assert.deepEqual(CM.lineView(sp([[50000, 2], [55000, 3], [60000, 1]]), 54772, 1000), { lo: 48000, hi: 62000, left: 0, right: 0 });
    // zoomed in (small tick 0.01) works the same near √19 = 4.3589: 4.05 to 4.45 holds 13 of 14, plus room; 5 is past the end
    assert.deepEqual(CM.lineView(sp([[43600, 6], [43500, 3], [40500, 4], [50000, 1]]), 43589, 100), { lo: 40300, hi: 44700, left: 0, right: 1 });
});
t("Labels never cover each other: each takes its first free place inside the box", () => {
    const b = (x, y, w, h) => ({ x, y, w, h });
    assert.deepEqual(CM.fitLabels([[b(0, 0, 2, 1)], [b(1, 0, 2, 1), b(0, 2, 2, 1)]], [], null), [0, 1]);       // the second moves down
    assert.deepEqual(CM.fitLabels([[b(9, 0, 3, 1), b(-3, 0, 3, 1)]], [], b(-5, -5, 15, 10)), [1]);              // the first runs off the edge
    assert.deepEqual(CM.fitLabels([[b(0, 0, 2, 2)]], [b(1, 1, 2, 2)], null), [0]);                                 // nowhere free: the least covered
    assert.deepEqual(CM.fitLabels([[b(0, 0, 2, 2), b(0, 0, 1, 1), b(5, 5, 1, 1)]], [b(0, 0, 3, 3)], null), [2]);   // the dots are taken
    assert.deepEqual(CM.fitLabels([], [b(0, 0, 1, 1)], null), []);
});
console.log("classmap.test: " + n + " passed");
