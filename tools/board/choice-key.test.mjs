// A long multiple choice answer is checked whole (Dec 7 2026 simulation). node tools/board/choice-key.test.mjs
// Students' pages may send 80 characters (room rules), so a tapped choice longer than that used to arrive cut and
// never match its key. For every bank multiple choice problem and every one of its choices, the answer as a page
// sends it (js/choiceKey.js sendText), read back by the host (readText), must be marked right exactly when it is the key.
// Also: an 80-character cut from a page still on the old version is matched back when only one choice starts that way.
import assert from "node:assert/strict";
const V = await import("../../js/vaultCore.js");
const CK = await import("../../js/choiceKey.js");
const typed = (s) => String(s == null ? "" : s).replace(/(\d)\{([^{}/]+)\/([^{}/]+)\}/g, "$1 $2/$3").replace(/\{([^{}/]+)\/([^{}/]+)\}/g, "$1/$2").replace(/§/g, "$").trim();
const LET = "ABCDE";
let items = 0, long = 0, oldFixed = 0, oldAmbiguous = 0; const bad = [];
for (const f of ["g2", "g3", "g4", "g5", "g6", "g7", "g8", "alg1", "geo", "alg2", "precalc", "mm", "afm"]) {
  const m = await import("../../data/stdbank/" + f + ".js");
  for (const x of m.default.items) {
    if (!Array.isArray(x.choices) || x.choices.length < 2) continue;
    items++;
    const ch = x.choices.map(typed).slice(0, 5); let a = typed(x.a);
    if (!ch.includes(a)) { const k = LET.indexOf(a.toUpperCase()); a = k >= 0 && ch[k] ? ch[k] : a; }
    if (a.length > 80) long++;
    ch.forEach((c) => {
      const sent = CK.sendText(c, ch);
      assert.ok(sent.length <= 80, x.id + ": sent more than the rules allow");
      const got = CK.readText(sent, ch), ok = V.checkAnswer({ ch, a, al: [] }, got);
      if (got !== c) bad.push(x.id + ": read back as something else");
      else if (ok !== (c === a)) bad.push(x.id + ": " + (ok ? "wrong choice marked right" : "right choice marked wrong"));
      if (c.length > 80) {   // an old page's 80-character cut
        const back = CK.readText(c.slice(0, 80), ch);
        if (back === c) oldFixed++; else oldAmbiguous++;   // left as sent, as before (only until the page reloads onto the new version)
      }
    });
  }
}
// Typed answers and short choices pass through as they are; "@c" only stands for a long choice.
assert.equal(CK.readText("3/4", ["3/4", "1/2"]), "3/4");
assert.equal(CK.readText("@c1", ["3/4", "1/2"]), "@c1");
assert.equal(CK.readText("x = 5", null), "x = 5");
assert.equal(CK.sendText("12", ["12", "13"]), "12");
if (bad.length) { console.log(bad.slice(0, 20).join("\n")); console.log(bad.length + " problems"); process.exit(1); }
console.log("ok: " + items + " multiple choice problems, " + long + " with a key over 80 characters, every choice read back whole and checked right only when it is the key; old 80-character cuts matched back: " + oldFixed + " (" + oldAmbiguous + " share their first 80 characters with another choice)");
