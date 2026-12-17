// Dec 10: "Copy for Claude" question text (js/workAsk.js).
import assert from "node:assert/strict";
import { plainMath, workPrompt } from "../../js/workAsk.js";
let n = 0; const t = (name, f) => { f(); n++; console.log("ok", name); };
t("board fractions read plainly", () => {
    assert.equal(plainMath("−1{1/4} + {5/8}"), "−1 1/4 + 5/8");
    assert.equal(plainMath("{x/2} = 3"), "x/2 = 3");
    assert.equal(plainMath("§4.50 each"), "$4.50 each");
    assert.equal(plainMath("5x − 3 = 2x + 12"), "5x − 3 = 2x + 12");
});
t("question has the problem, key and answer, plain", () => {
    const p = workPrompt({ q: "Add 1{1/2} + {3/4}", key: "2{1/4}", y: "2 1/4" });
    assert.match(p, /Problem: Add 1 1\/2 \+ 3\/4/); assert.match(p, /Answer key: 2 1\/4/); assert.match(p, /typed answer: 2 1\/4/);
    assert.match(p, /Matches, Partly .*Doesn't match, or Couldn't read/); assert.match(p, /Do not grade/);
});
t("blanks say so", () => { const p = workPrompt({ q: "q" }); assert.match(p, /Answer key: \(not given\)/); assert.match(p, /\(none typed\)/); });
t("long text is clipped", () => { const p = workPrompt({ q: "x".repeat(900), y: "9".repeat(500) }); assert.ok(p.length < 1700); });
t("only what it is given: no name field is ever read", () => assert.ok(!/Ava/.test(workPrompt({ q: "1+1", key: "2", y: "2", nm: "Ava" }))));
console.log(n + " passed");
