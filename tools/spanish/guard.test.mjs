// Spanish on the device, the parts that run without the engine: node tools/spanish/guard.test.mjs
// The math in a problem must come back exactly as written, or the problem shows no Spanish.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { guard, unguard } from "../../js/mathGuard.js";
import { before, after } from "../../js/spanishFix.js";
const PH = /\[(\d+)\]/g, ph = (i) => "[" + i + "]";

// math runs become placeholders; words stay words
let g = guard("Solve 3x + 5 = 20 for x.", ph);
assert.deepEqual(g, { text: "Solve [0] for [1].", keep: ["3x + 5 = 20", "x"] });
g = guard("Maria walks {1/2} mile in {1/4} hour. What is §4.50 times 2?", ph);
assert.deepEqual(g.keep, ["{1/2}", "{1/4}", "§4.50", "2"]);
g = guard("A table shows (Boys) and the point (2, 3). Simplify (4a − 3)².", ph);
assert.deepEqual(g.keep, ["(2, 3)", "(4a − 3)²"]);
g = guard("The store's price is a deal. I think x² + y = 7 is true.", ph);
assert.deepEqual(g.keep, ["x² + y = 7"]);
g = guard("Find f(x) when x = −2 and |x + 7| > 3, with 1,250 people.", ph);
assert.deepEqual(g.keep, ["f(x)", "x = −2", "|x + 7| > 3", "1,250"]);

// unguard: every placeholder exactly once, or not ok
g = guard("Is 12 more than 7?", ph);
assert.deepEqual(unguard("¿Es [0] más que [1]?", g.keep, PH), { text: "¿Es 12 más que 7?", ok: true });
assert.equal(unguard("¿Es [0] más que [0]?", g.keep, PH).ok, false);    // one doubled, one lost
assert.equal(unguard("¿Es [0] más?", g.keep, PH).ok, false);            // one lost
assert.equal(unguard("¿Es [0] más que [1] o [2]?", g.keep, PH).ok, false);   // one made up
assert.equal(unguard("¿Es [1] menos que [0]?", g.keep, PH).ok, true);   // order may change with the grammar

// unit shorthand spelled out; "in" left alone when it is not inches
assert.equal(before("Sides of 3 in, 4 in and 2 ft."), "Sides of 3 inches, 4 inches and 2 feet.");
assert.equal(before("On a map, 2 in = 3 mi."), "On a map, 2 inches = 3 miles.");
assert.equal(before("Sam has §40 in his account. Put 4 in each box."), "Sam has §40 in his account. Put 4 in each box.");

// word fixes run only when the English calls for them
assert.equal(after("How many miles per hour?", "¿Cuántos kilómetros por hora?"), "¿Cuántas millas por hora?");
assert.equal(after("Convert 5 km to miles.", "Convierte 5 kilómetros a millas."), "Convierte 5 kilómetros a millas.");
assert.equal(after("Solve: 2x = 8", "Resolar: [0]"), "Resuelve: [0]");
assert.equal(after("In a two-way table of students", "En una mesa de dos vías de estudiantes"), "En una tabla de doble entrada de estudiantes");
assert.equal(after("The table shows the cost.", "La mesa muestra el costo."), "La tabla muestra el costo.");
assert.equal(after("A round patio table has a radius of 3 feet.", "Una mesa de patio redonda tiene un radio de 3 pies."), "Una mesa de patio redonda tiene un radio de 3 pies.");
assert.equal(after("A right circular cylinder", "Un cilindro circular derecho"), "Un cilindro circular recto");
assert.equal(after("Your phone bill and a tip", "Tu proyecto de ley y una sugerencia"), "Tu factura y una propina");

// every 7th and 8th grade problem: guarding and unguarding with no engine gives back the text exactly
let n = 0;
for (const f of ["g7", "g8"]) {
    const src = readFileSync(new URL("../../data/stdbank/" + f + ".js", import.meta.url), "utf8").replace(/^[\s\S]*?export default /, "");
    for (const it of JSON.parse(src.replace(/;\s*$/, "")).items) {
        const t = before(it.q), gg = guard(t, ph), back = unguard(gg.text, gg.keep, PH);
        assert.ok(back.ok, it.id); assert.equal(back.text, t, it.id); n++;
    }
}
console.log("spanish guard: ok,", n, "bank problems round-trip");
