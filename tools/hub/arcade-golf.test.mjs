// Slope Golf's typed slope (Dec 19 2026, Eddie: "Just 1", after students said they could win without knowing slope).
// The slope is typed (3/4, -2/5, 2); nothing shows where a shot lands until it's taken. Run: node tools/hub/arcade-golf.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import * as A from "../../js/arcadeCore.js";

// what counts as a slope
assert.deepEqual(A.parseSlope("3/4"), { rise: 3, run: 4 });
assert.deepEqual(A.parseSlope("-3/4"), { rise: -3, run: 4 });
assert.deepEqual(A.parseSlope("−6/8"), { rise: -6, run: 8 });   // the board's minus sign too
assert.deepEqual(A.parseSlope("2"), { rise: 2, run: 1 });
assert.deepEqual(A.parseSlope("-2"), { rise: -2, run: 1 });
assert.deepEqual(A.parseSlope(" 1 / 3 "), { rise: 1, run: 3 });
for (const bad of ["", "-", "3/", "/4", "3/0", "3/-4", "1.5", "a", "3//4", "123", null, undefined]) assert.equal(A.parseSlope(bad), null, "not a slope: " + bad);

// the pad
const keys = (ks) => ks.reduce((v, k) => A.typeSlope(v, k), "");
assert.equal(keys(["3", "/", "4"]), "3/4");
assert.equal(keys(["3", "/", "4", "±"]), "-3/4");
assert.equal(keys(["±", "3", "/", "4"]), "-3/4");
assert.equal(keys(["/", "3"]), "3", "a fraction bar needs a number first");
assert.equal(keys(["3", "/", "/", "4"]), "3/4", "one fraction bar");
assert.equal(keys(["1", "2", "5"]), "12", "two digits on top");
assert.equal(keys(["3", "/", "1", "0", "7"]), "3/10", "two digits underneath");
assert.equal(keys(["0", "5"]), "5", "no leading zero");
assert.equal(keys(["3", "/", "4", "del", "del"]), "3");
assert.equal(keys(["x", "3"]), "3");

// every hole can be typed, and the typed slope sinks it (lowest terms and not)
for (let seed = 1; seed <= 300; seed++) {
    const rand = A.rng(seed);
    for (let i = 0; i < A.ROUND; i++) {
        const h = A.golfHole(i, rand), a = A.golfAnswer(h);
        const lowest = keys([...String(Math.abs(a.rise))].concat(a.run === 1 ? [] : ["/", ...String(a.run)]).concat(a.rise < 0 ? ["±"] : []));
        assert.ok(A.golfIn(h, ...Object.values(A.parseSlope(lowest))), "lowest terms sinks it: " + lowest);
        const full = (a.dy < 0 ? "-" : "") + Math.abs(a.dy) + "/" + a.dx;
        assert.ok(A.golfIn(h, A.parseSlope(full).rise, A.parseSlope(full).run), "unreduced sinks it: " + full);
        const wrong = A.parseSlope((a.dy < 0 ? "" : "-") + Math.abs(a.dy) + "/" + a.dx);
        assert.ok(!A.golfIn(h, wrong.rise, wrong.run), "the wrong sign misses");
    }
}

// the pages no longer draw an aiming line or dot before the shot, and the old rise/run buttons are gone
const arc = fs.readFileSync(new URL("../../js/hubArcade.js", import.meta.url), "utf8"), brd = fs.readFileSync(new URL("../../js/hubBoards.js", import.meta.url), "utf8");
for (const [nm, src] of [["hubArcade", arc], ["hubBoards", brd]]) {
    assert.ok(!/ar-step"|bd-step"|bd-stepdot/.test(src), nm + ": no aiming dot");
    assert.ok(!/stepper\(/.test(src), nm + ": no rise/run buttons");
    assert.ok(/parseSlope/.test(src), nm + ": reads a typed slope");
}
console.log("Slope Golf typed slope: all checks pass");
