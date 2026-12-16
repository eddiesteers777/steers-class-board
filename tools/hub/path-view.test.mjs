// Student hub "My path" words (js/hubPath.js) and the student-safe step list (js/pathCore.js forStudent). node tools/hub/path-view.test.mjs
import assert from "node:assert/strict";
import { stepWords, levelWords, short, pathCount, KIND_KID } from "../../js/hubPath.js";
import { forStudent } from "../../js/pathCore.js";

assert.equal(levelWords([1, 2]), "Starts easy, then on level");
assert.equal(levelWords([2]), "On level");
assert.equal(levelWords([2, 3]), "On level, then a challenge");
assert.equal(levelWords([1]), "Starts easy");
assert.equal(levelWords([]), "");

const back = stepWords({ k: "back", code: "8.3", name: "Develop and apply properties of integer exponents to generate equivalent numerical and algebraic expressions", lv: [1, 2], for: "8.5" });
assert.equal(back.label, "Warm-up");
assert.match(back.title, /^8\.3 Develop/); assert.ok(back.title.length <= 70);
assert.equal(back.why, "This is a skill underneath 8.5. It makes 8.5 easier.");
assert.equal(stepWords({ k: "floor", code: "", name: "Multiplication facts", lv: [1], for: "8.3" }).title, "Multiplication facts");
assert.equal(stepWords({ k: "recheck", code: "7.4", name: "Proportions" }).label, "Keep it fresh");
assert.equal(stepWords({ k: "first", code: "8.9", name: "Slope" }).label, "New skill");
assert.equal(short("A short one."), "A short one");
assert.equal(pathCount({ done: [] }), "Your first step is ready.");
assert.equal(pathCount({ done: [1, 2] }), "2 steps done. Keep it going.");
// a student never sees a state word, a score or the test's name
const all = ["practice", "back", "floor", "recheck", "first"].map((k) => JSON.stringify(stepWords({ k, code: "8.1", name: "Real numbers", lv: [1, 2], for: "8.2" }))).join(" ") + JSON.stringify(KIND_KID);
assert.doesNotMatch(all, /Not Yet|Developing|Secure|ACAP|%|score/i);

const p = { steps: [
    { kind: "back", code: "8.3", name: "Exponents", levels: [1, 2], why: "Missed the last two on 8.5 ...", state: "developing", latest: 1 },
    { kind: "practice", code: "8.5", name: "Sci notation", levels: [1, 2], why: "Not Yet (0% latest)", state: "notyet", latest: 0 },
    { kind: "floor", code: "F:mult", name: "Multiplication facts", levels: [1], why: "...", state: "none", latest: null },
    { kind: "practice", code: "8.2", name: "Irrationals", levels: [2, 3], why: "...", state: "developing", latest: 0.5 },
] };
const kid = forStudent(p);
assert.deepEqual(kid.steps.map((s) => s.k), ["back", "practice", "floor", "practice"]);
assert.equal(kid.steps[0].for, "8.5"); assert.equal(kid.steps[2].for, "8.2"); assert.equal(kid.steps[2].code, "");
assert.ok(kid.steps.every((s) => !("why" in s) && !("state" in s) && !("latest" in s)));
assert.deepEqual(forStudent(p, true), { paused: true, steps: [] });
console.log("hub path view: all checks pass");
