// Card checks on Student Progress (Dec 9): cardCore.classCards.
import * as C from "../../js/cardCore.js";
let ok = 0, bad = 0; const t = (name, c) => { if (c) ok++; else { bad++; console.log("FAIL", name); } };
const q = (p, at, key, a, x) => ({ p, at, key, of: 4, a: a.map(([n, c]) => ({ n, c })), x: x ? 1 : 0 });
const docs = [
    { day: "2026-12-07", q: { a: q("1st", 1, "B", [["Ana Ruiz", "B"], ["Ben Ode", "C"], ["Cy Lee", "B"]]), b: q("2nd", 2, "A", [["Ana Ruiz", "D"]]) } },
    { day: "2026-12-08", q: { c: q("1st", 3, "A", [["Ana Ruiz", "A"], ["Ben Ode", "D"]]), d: q("1st", 4, "", [["Ben Ode", "C"]]), e: q("1st", 5, "C", [["Ben Ode", "B"]], true) } },
];
const K = C.classCards(docs, "1st", ["Ana Ruiz", "Ben Ode", "Cy Lee", "Dee Fox"]);
t("counts only this period, skips taken-back", K.count === 3);
t("keyed checks", K.keyed === 2);
t("class percent right", K.pct === 60);   // 3 right of 5 read on keyed checks
t("newest first", K.list[0].at === 4);
t("Ben missed 2 of 2", K.missers.length === 1 && K.missers[0].s === "Ben Ode" && K.missers[0].right === 0 && K.missers[0].of === 2);
t("loose name match", C.classCards(docs, "1st", ["ben  ode"]).missers.length === 1);
const many = { day: "d", q: {} }; for (let i = 0; i < 8; i++) many.q["k" + i] = q("1st", 10 + i, "A", [["Ana Ruiz", i < 3 ? "B" : "A"]]);
t("only the last 5 keyed count", C.classCards([many], "1st", ["Ana Ruiz"]).missers.length === 0);
t("empty is safe", C.classCards(null, "1st", null).count === 0 && C.classCards([], "1st", []).pct === null);
console.log(ok + " passed, " + bad + " failed"); if (bad) process.exit(1);
