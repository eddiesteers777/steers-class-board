import assert from "node:assert/strict";
import { bankLookup } from "../../js/assignPage.js";
import { loadStdBank, inClass } from "../../js/stdBank.js";
import { STANDARDS } from "../../data/standards.js";

const bank = await loadStdBank(), lookup = bankLookup(bank);
for (const cls of ["7th", "8th", "8th-acc"]) {
    for (const { code } of STANDARDS[cls].standards) {
        for (const levels of [undefined, [1, 2, 3], [1], [2, 3], []]) {
            const expected = bank.filter((x) => x.std === code && inClass(x, cls) && (!levels || levels.includes(x.lvl)));
            assert.deepEqual(lookup(code, cls, levels), expected, cls + " " + code + " " + levels);
        }
    }
}
assert.deepEqual(lookup("missing", "7th", [1, 2, 3]), []);
const sample = [{ std: "x", cls: "a", lvl: 1 }, { std: "x", cls: "b", for: ["a"], lvl: 2 }, { std: "y", cls: "a", lvl: 1 }];
assert.deepEqual(bankLookup(sample)("x", "a"), sample.slice(0, 2));
assert.deepEqual(bankLookup(sample)("x", "b", [2]), [sample[1]]);
console.log("assignment bank lookup tests passed");
