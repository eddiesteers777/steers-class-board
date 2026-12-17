// The 3D solids panel's model (js/solidCore.js): slicing each solid, naming the slice,
// volumes, cleaning saved state, and the student copy's "Predict, then check" answer.
// Run: node tools/board/solids.test.mjs
import assert from "node:assert/strict";
import * as C from "../../js/solidCore.js";
import * as G from "../../js/guessCore.js";
import * as M from "../../js/manipCore.js";
import { toolStart } from "../../js/pushCore.js";

let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAIL", name); throw e; } };
const at = (sh, cut, tt = 50) => Object.assign(C.solDefault(), { sh, cut, t: tt });
const nm = (sh, cut, tt) => C.solName(C.solSection(at(sh, cut, tt)).pts, sh).name;

t("cube slices", () => {
    for (const tt of [5, 50, 95]) { assert.equal(nm("cube", "base", tt), "square"); assert.equal(nm("cube", "side", tt), "square"); }
    assert.equal(nm("cube", "tilt", 50), "rectangle");
    assert.equal(nm("cube", "corner", 10), "equilateral triangle");
    assert.equal(nm("cube", "corner", 50), "regular hexagon");
});
t("prism, pyramid slices", () => {
    assert.equal(nm("box", "base", 50), "rectangle");
    assert.match(nm("tri", "base", 50), /triangle$/);
    assert.equal(nm("pyr", "base", 50), "square");
    assert.match(nm("pyr", "side", 50), /triangle$/);
    assert.equal(nm("pyr", "side", 20), "trapezoid");
});
t("round solids", () => {
    assert.equal(nm("cyl", "base", 50), "circle");
    assert.match(nm("cyl", "side", 30), /rectangle$/);
    assert.equal(nm("cyl", "tilt", 50), "ellipse");
    assert.equal(nm("cone", "base", 50), "circle");
    assert.match(nm("cone", "side", 50), /triangle$/);
    assert.equal(C.solName(C.solSection(at("cone", "side", 20)).pts, "cone").kind, "curved");
    for (const cut of ["base", "tilt"]) for (const tt of [5, 50, 95]) assert.equal(nm("sph", cut, tt), "circle");
});
t("cuts per shape", () => {
    assert.deepEqual(C.slCuts("sph"), ["base", "tilt"]);
    assert.ok(!C.slCuts("cyl").includes("corner") && C.slCuts("cube").includes("corner"));
    assert.equal(C.slCutName("sph", "base"), "Straight across");
    assert.equal(C.slCutName("cube", "base"), "Parallel to the base");
});
t("volumes", () => {
    assert.equal(C.solVolume("cube").v, "64"); assert.equal(C.solVolume("box").v, "120");
    assert.equal(C.solVolume("tri").v, "60"); assert.equal(C.solVolume("pyr").v, "60");
    assert.equal(C.solVolume("cyl").v, "54π"); assert.equal(C.solVolume("cone").v, "18π"); assert.equal(C.solVolume("sph").v, "36π");
});
t("clean saved state", () => {
    assert.deepEqual(C.cleanSol(null), C.solDefault());
    const s = C.cleanSol({ sh: "nope", cut: "corner", t: 400, yaw: 9e9, pitch: -999, lift: 1, name: "x", vol: true });
    assert.equal(s.sh, "cube"); assert.equal(s.cut, "corner"); assert.equal(s.t, 100); assert.ok(s.pitch >= -80);
    assert.equal(C.cleanSol({ sh: "sph", cut: "side" }).cut, "base");
    assert.equal(C.cleanSol({ sh: "cyl", cut: "corner" }).cut, "base");
    const S = C.solDefault(); S.name = true; assert.ok(C.solShape(S, "cone")); assert.equal(S.name, false);
    assert.ok(!C.solCut(S, "corner"));
    assert.ok(M.MT_KEYS.includes("sol"));
});
t("student copy hides the name", () => {
    const S = at("cube", "base"); S.name = true;
    assert.equal(JSON.parse(toolStart("sol", { mt: { sol: S } })).name, false);
});
t("predict, then check", () => {
    let g = G.guessFor("sol", at("cube", "base"));
    assert.ok(G.checkGuess(g.ans, "square").ok); assert.ok(G.checkGuess(g.ans, "It's a square").ok);
    assert.ok(!G.checkGuess(g.ans, "rectangle").ok); assert.ok(!G.checkGuess(g.ans, "triangle").ok);
    g = G.guessFor("sol", at("pyr", "side")); assert.ok(G.checkGuess(g.ans, "triangle").ok);
    g = G.guessFor("sol", at("cyl", "tilt")); assert.ok(G.checkGuess(g.ans, "an oval").ok);
    assert.equal(G.guessFor("sol", at("cone", "side", 20)), null);
});
console.log(n, "passed");
