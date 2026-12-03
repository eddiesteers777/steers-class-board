// Checks js/nextStep.js over the standards bank (7th, 8th, Alg I): how many problems can stop for "what's the next line?",
// and that every right line has the same answers as the line before it and every wrong one doesn't. Run: node tools/notes/next-step-check.mjs [std]
import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const { walkFor } = await import(path.join(ROOT, "js/walk.js"));
const { nextStops } = await import(path.join(ROOT, "js/nextStep.js"));
const setups = (await import(path.join(ROOT, "data/stdbank/walk.js"))).default;
const only = process.argv[2] || "";
let n = 0, withStop = 0, stops = 0; const byStd = {}, show = [];
for (const f of ["g7", "g8", "alg1"]) {
  const m = (await import(path.join(ROOT, "data/stdbank", f + ".js"))).default;
  for (const it of m.items) {
    if (only && it.std !== only) continue;
    n++;
    const w = walkFor(Object.assign({}, it, setups[it.id] ? { walk: setups[it.id] } : {}));
    const st = nextStops(w); if (!st.length) continue;
    withStop++; stops += st.length; byStd[it.std] = (byStd[it.std] || 0) + 1;
    if (show.length < 14) show.push(it.id + "  " + it.q.slice(0, 70) + "\n    " + st.map((s) => s.work.join("  |  ") + "\n      -> " + s.move + ": [" + s.a + "]  wrong: " + s.wrong.join(" ; ")).join("\n    "));
  }
}
console.log({ problems: n, withStop, stops });
console.log(Object.entries(byStd).sort().map((x) => x.join(":")).join("  "));
console.log(show.join("\n"));
