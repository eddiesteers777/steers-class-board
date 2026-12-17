// #15 Phase 3 (Dec 10): the pure parts of functions/index.js checkWork (functions/workCheck.js).
import assert from "node:assert/strict";
import { WORK_TOOL, workInput, workContent, workResult, LIMITS } from "../../functions/workCheck.js";
let n = 0; const t = (name, f) => { f(); n++; console.log("ok", name); };
const img = "data:image/jpeg;base64," + "A".repeat(400);
t("input needs a problem", () => assert.ok(workInput({ img }).error));
t("input needs a jpeg", () => { assert.ok(workInput({ q: "2+2", img: "data:image/png;base64,AAAA" }).error); assert.ok(workInput({ q: "2+2" }).error); });
t("input rejects a huge picture", () => assert.ok(workInput({ q: "x", img: "data:image/jpeg;base64," + "A".repeat(LIMITS.img + 1) }).error));
t("input clips text and strips the data prefix", () => {
    const r = workInput({ q: "  Solve   x+3=7 ".padEnd(900, "x"), key: "4", y: 12345, img, nm: "Ava" });
    assert.equal(r.q.length, LIMITS.q); assert.equal(r.y, "12345"); assert.equal(r.data, "A".repeat(400)); assert.ok(!("nm" in r));
});
t("content: picture first, then problem, key and answer, never a name", () => {
    const c = workContent(workInput({ q: "Solve x+3=7", key: "4", y: "10", img, nm: "Ava" }));
    assert.equal(c[0].type, "image"); assert.equal(c[0].source.media_type, "image/jpeg");
    assert.match(c[1].text, /Problem: Solve x\+3=7/); assert.match(c[1].text, /Answer key: 4/); assert.match(c[1].text, /typed answer: 10/);
    assert.match(c[1].text, /Do not grade/); assert.ok(!/Ava/.test(JSON.stringify(c)));
});
t("content shows blanks plainly", () => { const c = workContent(workInput({ q: "q", img })); assert.match(c[1].text, /\(not given\)/); assert.match(c[1].text, /\(none typed\)/); });
t("result keeps known values only", () => {
    assert.deepEqual(workResult({ matches: "yes", summary: "Clear steps.", first_error: "", sure: "high" }), { matches: "yes", summary: "Clear steps.", first_error: "", sure: "high" });
    const r = workResult({ matches: "score 90", summary: "x".repeat(500), first_error: 7, sure: "very" });
    assert.equal(r.matches, "unreadable"); assert.equal(r.sure, "low"); assert.equal(r.summary.length, 240); assert.equal(r.first_error, "7");
    assert.deepEqual(workResult(null), { matches: "unreadable", summary: "", first_error: "", sure: "low" });
});
t("tool schema is strict and has no score field", () => {
    assert.equal(WORK_TOOL.strict, true); assert.equal(WORK_TOOL.input_schema.additionalProperties, false);
    assert.deepEqual(WORK_TOOL.input_schema.required.sort(), ["first_error", "matches", "summary", "sure"]);
    assert.ok(!/score|grade|points/i.test(Object.keys(WORK_TOOL.input_schema.properties).join(" ")));
});
console.log(n + " passed");
