// The names a Number Merge tile can wear (js/sameValue.js): every one is worked out again here, as a whole-number fraction. Run: node tools/hub/same-value.test.mjs
import assert from "node:assert/strict"; import test from "node:test";
import { FAMILIES, namesOf, sayName, worth } from "../../js/sameValue.js";

/** A name read back as [top, bottom], with whole numbers only. */
function read(t) {
    let m;
    if ((m = /^(\d+) (\d+)\/(\d+)$/.exec(t))) { assert.ok(+m[2] < +m[3], "a mixed number's fraction is less than 1: " + t); return [m[1] * m[3] + +m[2], +m[3]]; }
    if ((m = /^(\d+)\/(\d+)$/.exec(t))) return [+m[1], +m[2]];
    if ((m = /^(\d+)\^(\d+)$/.exec(t))) return [m[1] ** m[2], 1];
    if ((m = /^√(\d+)$/.exec(t))) { const r = Math.round(Math.sqrt(m[1])); assert.equal(r * r, +m[1]); return [r, 1]; }
    if ((m = /^(\d+)(?:\.(\d+))?(%?)$/.exec(t))) { const k = 10 ** (m[2] || "").length; assert.ok(!m[2] || !m[2].endsWith("0"), "no extra 0: " + t); return [+(m[1] + (m[2] || "")), k * (m[3] ? 100 : 1)]; }
    throw new Error("cannot read " + t);
}
const same = ([a, b], [c, d]) => a * d === c * b;

test("every name is worth the same as its tile, and no two tiles share a name", () => {
    let n = 0;
    FAMILIES.forEach(([p, q], y) => {
        const seen = new Map();
        for (let k = 1; k <= 12; k++) for (const up of [false, true]) {
            const v = 2 ** k, all = namesOf(y, v, up); assert.ok(all.length >= (v > 2048 ? 1 : 2), "at least two names, so a pair can look different: " + y + " " + v); assert.equal(new Set(all).size, all.length);
            for (const t of all) { assert.ok(same(read(t), [p * 2 ** (k - 1), q]), t + " in family " + y + " for " + v); assert.ok((seen.get(t) || v) === v); seen.set(t, v); n++; assert.ok(t.length <= 9, t); }
        }
    });
    assert.ok(n > 400, n + " names checked");
});
test("one join doubles the number", () => { FAMILIES.forEach((f, y) => { for (let v = 2; v <= 2048; v *= 2) { const [a, b] = worth(y, v); assert.ok(same([2 * a, b], worth(y, v * 2))); } }); });
test("the smallest tiles, the ones they meet most, can be a fraction, a decimal and a percent", () => {
    FAMILIES.forEach((f, y) => { for (const v of [2, 4, 8]) { const all = namesOf(y, v); assert.ok(all.some((t) => t.includes("/")) && all.some((t) => t.includes(".")) && all.some((t) => t.includes("%")), y + " " + v + ": " + all); } });
    assert.deepEqual(namesOf(0, 8), ["1/2", "2/4", "3/6", "0.5", "50%"]);
});
test("square roots are for 8th grade", () => { assert.ok(!namesOf(0, 64).includes("√16")); assert.ok(namesOf(0, 64, true).includes("√16")); });
test("names in words", () => { assert.deepEqual(["1 3/5", "2^4", "√16", "12.5%", "3/8", "4"].map(sayName), ["1 and 3 over 5", "2 to the power of 4", "the square root of 16", "12.5 percent", "3 over 8", "4"]); });
