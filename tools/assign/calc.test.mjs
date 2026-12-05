// Student calculator check: node tools/assign/calc.test.mjs (no browser, no network).
import { work } from "../../js/stuCalc.js";
import assert from "node:assert/strict";
assert.equal(work("2+3×4").v, 14);
assert.equal(work("(2+3)×4").v, 20);
assert.equal(work("3÷4").text, "0.75  =  3/4");
assert.equal(work("7÷2").text, "3.5  =  3 1/2");
assert.equal(work("−5+2").v, -3);
assert.equal(work("√(49").v, 7);                  // bracket closed for you
assert.equal(work("3²").v, 9); assert.equal(work("2^5").v, 32);
assert.equal(work("sin(30)").v, 0.5);             // degrees
assert.equal(work("Ans×2", 21).v, 42);
assert.equal(work("50%").v, 0.5);
assert.ok(work("5÷0").err); assert.ok(work("2x+1").err);
assert.equal(work("").text, "");
console.log("student calculator checks passed");
