// Dec 16: the work pad's paper in the work log (js/padWork.js). node tools/assign/paper.test.mjs
import * as W from "../../js/padWork.js";
let bad = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) bad++; };
const ops = [{ g: "graph", t: 0 }, { s: { c: "#14213D", w: 6, p: [[10, 10], [50, 50]] }, t: 900 }, { g: "dots", t: 1500 }, { u: 1, t: 2000 }, { g: "blank", t: 2500 }];
const back = W.decode(W.encode(ops).o);
ok(JSON.stringify(back) === JSON.stringify(ops), "paper entries survive saving: " + W.encode(ops).o.join(" "));
ok(W.paperAt(back) === "blank", "last paper wins");
ok(W.paperAt(back, 2) === "graph" && W.paperAt(back, 3) === "dots" && W.paperAt([], 9) === "grid", "paper at each step, grid when none");
ok(W.strokesAt(back).length === 0 && W.strokesAt(back, 3).length === 1, "paper entries don't count as lines; undo undoes the line, not the paper");
ok(W.decodeOp("g1.9") === null && W.decodeOp("g1.x") === null, "an unknown paper is skipped");
ok(W.PAPERS.join() === "grid,graph,q1,dots,lines,blank", "paper codes keep their order");
ok(W.shown(back) === false, "a paper alone is not shown work");
console.log(bad ? bad + " FAILED" : "ALL PASSED"); process.exit(bad ? 1 : 0);
