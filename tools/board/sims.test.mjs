// Math sims (Dec 9, preview): the list, the saved state and PhET's credit. Run: node tools/board/sims.test.mjs
import assert from "node:assert/strict";
import { SIMS, SIM_GROUPS, simUrl, simOf, cleanSim, simShown, SIM_CREDIT } from "../../js/simCore.js";
import { MATH_LIST, PANEL_LIST, defaultTools, mergeTools } from "../../js/boardTools.js";
let n = 0; const t = (name, fn) => { fn(); n++; };

t("Math sims is one panel, in Math tools", () => {
    assert.equal(MATH_LIST.filter(([k]) => k === "sim").length, 1);
    assert.equal(PANEL_LIST.filter(([k]) => k === "sim").length, 1);
});
t("every sim has a group, a name and a description, and ids are unique", () => {
    const groups = new Set(SIM_GROUPS.map(([g]) => g));
    SIMS.forEach((s) => { assert.ok(groups.has(s.g), s.id); assert.ok(s.n && s.d, s.id); assert.match(s.id, /^[a-z0-9-]+$/); });
    assert.equal(new Set(SIMS.map((s) => s.id)).size, SIMS.length);
});
t("a sim loads from PhET's own site, English, latest", () => {
    assert.equal(simUrl("equality-explorer"), "https://phet.colorado.edu/sims/html/equality-explorer/latest/equality-explorer_en.html");
    SIMS.forEach((s) => assert.ok(simUrl(s.id).startsWith("https://phet.colorado.edu/sims/html/" + s.id + "/latest/")));
});
t("PhET's credit is word for word", () => {
    assert.equal(SIM_CREDIT, "Simulation by PhET Interactive Simulations, University of Colorado Boulder, licensed under CC BY-NC 4.0 (https://phet.colorado.edu).");
});
t("only a sim on the list is kept", () => {
    assert.deepEqual(cleanSim({ id: "unit-rates" }), { id: "unit-rates" });
    assert.deepEqual(cleanSim({ id: "https://evil.example/x" }), { id: "" });
    assert.deepEqual(cleanSim({ id: "../../x" }), { id: "" });
    assert.deepEqual(cleanSim(null), { id: "" });
    assert.deepEqual(cleanSim("unit-rates"), { id: "" });
});
t("the board keeps the sim, and it shows only while the panel is on", () => {
    assert.deepEqual(defaultTools().sim, { id: "" });
    const T = mergeTools({ on: { sim: true }, sim: { id: "plinko-probability" } });
    assert.deepEqual(T.sim, { id: "plinko-probability" });
    assert.equal(simShown(T).n, "Plinko Probability");
    assert.equal(simShown(mergeTools({ on: {}, sim: { id: "plinko-probability" } })), null);
    assert.equal(simShown(mergeTools({ on: { sim: true }, sim: { id: "nope" } })), null);
    assert.equal(simOf("nope"), null);
});
console.log("sims: " + n + " passed");
