// Vault Raid answer checking against the standards bank (Dec 1, 2026 audit). node tools/board/vault-answers.test.mjs
//  - every multiple choice question: exactly one choice counts, and it is the key (7 marked the right choice wrong,
//    19 took a wrong one: "8" for "8i", "y = 5" for "x = 5", values swapped)
//  - every typed answer matches itself, and the bank's other right answers ("also") count
//  - keys with an equals sign or a ± sign
import assert from "node:assert/strict";
const V = await import("../../js/vaultCore.js");
const typed = (s) => String(s == null ? "" : s).replace(/(\d)\{([^{}/]+)\/([^{}/]+)\}/g, "$1 $2/$3").replace(/\{([^{}/]+)\/([^{}/]+)\}/g, "$1/$2").replace(/§/g, "$").trim();
const LET = "ABCDE"; let mc = 0, ty = 0; const bad = [];
for (const f of ["g7", "g8", "alg1"]) {
  const m = await import("../../data/stdbank/" + f + ".js");
  for (const x of m.default.items) {
    if (Array.isArray(x.choices) && x.choices.length >= 2) {   // the same way the exit ticket and the Question Maker make it
      mc++; const ch = x.choices.map(typed).slice(0, 5); let a = typed(x.a); if (!ch.includes(a)) { const k = LET.indexOf(a.toUpperCase()); a = k >= 0 && ch[k] ? ch[k] : a; }
      const right = ch.filter((c) => V.checkAnswer({ ch, a, al: [] }, c));
      if (right.length !== 1 || right[0] !== a) bad.push(x.id + " multiple choice: " + right.join(" / "));
    } else {
      ty++; const a = typed(x.a), al = (x.also || []).map(typed);
      if (a.length <= 24 && !V.checkAnswer({ a, al }, a)) bad.push(x.id + " key doesn't match itself: " + a);
      al.forEach((v) => { if (!V.checkAnswer({ a, al }, v)) bad.push(x.id + " also not taken: " + v); });
    }
  }
}
assert.deepEqual(bad, [], bad.slice(0, 10).join("\n"));
const same = (t, a) => V.sameAnswer(t, a, []);
[["1 cm = 40 m", "1 cm = 40 m"], ["5t² = 80", "5t² = 80"], ["14/3", "14/3 = 4 2/3"], ["4 2/3", "14/3 = 4 2/3"], ["x = 4 or x = -4", "x = ±4"], ["-4, 4", "x = ±4"], ["±4", "x = ±4"], ["6 or 7", "6 and 7"]]
  .forEach(([t, a]) => assert.ok(same(t, a), t + " should match " + a));
[["1 cm", "1 cm = 40 m"], ["40 m", "1 cm = 40 m"], ["4", "x = ±4"]].forEach(([t, a]) => assert.ok(!same(t, a), t + " should not match " + a));
console.log("vault answers: " + mc + " multiple choice and " + ty + " typed bank answers checked, all passed");
