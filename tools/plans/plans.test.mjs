// Plans and the games side's question sets. Run: node tools/plans/plans.test.mjs
import assert from "node:assert/strict"; import fs from "node:fs";
import * as P from "../../js/plans.js"; import * as S from "../../js/gameSets.js"; import { MODES } from "../../js/modeCore.js";
import { parseTable, readQuestions } from "../../js/importSet.js";
// who has what
assert.equal(P.planOf(null, true).k, "full"); assert.equal(P.planOf({ email: "a@b.co" }, false).k, "full", "teachers let in before plans keep everything");
assert.equal(P.planOf({ plan: "games" }, false).k, "games"); assert.equal(P.planOf({ plan: "plus" }).k, "plus"); assert.equal(P.planOf({ plan: "zzz" }).k, "games", "an unknown plan is never the full site");
assert.equal(P.planOf({ plan: "games" }, true).k, "full", "the owner is always full");
for (const m of MODES) { assert.ok(P.planCan(P.PLANS.full, "mode:" + m.k)); assert.ok(P.planCan(P.PLANS.plus, "mode:" + m.k)); assert.equal(P.planCan(P.PLANS.games, "mode:" + m.k), P.FREE_MODES.includes(m.k)); }
for (const f of ["bank", "exit", "followup", "board"]) assert.ok(!P.planCan(P.PLANS.games, f), f);
assert.ok(!P.planCan(P.PLANS.plus, "board")); assert.ok(P.planCan(P.PLANS.plus, "exit"));
assert.equal(P.previewPlan(P.PLANS.full, "games").k, "games"); assert.equal(P.previewPlan(P.PLANS.games, "plus").k, "games", "nobody moves up"); assert.equal(P.previewPlan(P.PLANS.full, "x").k, "full");
// the rules hold the same free modes and set count as the page
const db = fs.readFileSync(new URL("../../database.rules.json", import.meta.url), "utf8"), named = [...new Set([...db.matchAll(/contains\('\\"gk\\":\\"(\w+)\\"'\)/g)].map((m) => m[1]))];
assert.deepEqual(["vault", ...named].sort(), P.FREE_MODES.slice().sort());
const rules = fs.readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8"); assert.equal(+/d\.sets\.size\(\) <= (\d+)/.exec(rules)[1], P.PLANS.games.sets);
assert.ok(!P.planCan(P.PLANS.games, "results")); assert.ok(P.planCan(P.PLANS.plus, "results"));
// pages
for (const p of ["/gamehome.html", "/gamehost.html", "/play.html", "/login.html", "/site/index.html"]) assert.ok(P.gamesPageOk(p), p);
for (const p of ["/", "/index.html", "/remote.html", "/board.html", "/grades.html", "/games.html", "/access.html"]) assert.ok(!P.gamesPageOk(p), p);
// sets: there and back, nothing lost
const doc = { id: "x", title: "T", maker: 1, per: ["1st"], final: null, cats: [{ n: "7.1", clues: [{ p: 100, q: "2+2?", a: "4", al: ["four"], h: "count", st: ["add"] }, { p: 200, q: "3+3?", a: "6", ch: ["5", "6", "7"] }, { p: 300, q: "All?", a: "A, B", ch: ["1", "2", "3"], fm: "ms" }] }] };
assert.deepEqual(S.toDoc(doc, S.fromDoc(doc)), doc);
const rows = S.fromDoc(doc); rows[0].q = "2+3?"; rows[0].a = "5"; const d2 = S.toDoc(doc, rows); assert.equal(d2.cats[0].clues[0].al, undefined, "old steps and answers don't follow a new question"); assert.equal(d2.cats[0].clues[0].st, undefined);
assert.equal(S.problem({ q: "a", a: "" }), "Type the answer."); assert.equal(S.problem({ q: "a", a: "4", w: ["4"] }), "A wrong choice is the same as the answer."); assert.equal(S.problem({ q: "", a: "", w: [""] }), "");
const mc = S.toDoc({ id: "m", title: "M" }, Array.from({ length: 40 }, (_, i) => ({ q: "Q" + i, a: "R", w: ["x", "y", "z"] }))), at = [0, 0, 0, 0]; mc.cats[0].clues.forEach((k) => at[k.ch.indexOf("R")]++); assert.deepEqual(at, [10, 10, 10, 10], "right choices are spread evenly");
// the whole bank turns into sound questions
let n = 0; for (const f of ["g7", "g8", "alg1"]) { const b = (await import("../../data/stdbank/" + f + ".js")).default; for (const x of b.items.filter(S.bankOk)) { const r = S.fromBank(x); assert.equal(S.problem(r), "", x.id); const k = S.toDoc({ id: "b", title: "B" }, [r]).cats[0].clues[0]; if (x.choices) assert.ok(k.ch.includes(k.a), x.id + " key is a choice"); n++; } }
assert.ok(n > 2500, "bank problems checked: " + n);
// import with choices
const im = readQuestions(parseTable("Question Text,Option 1,Option 2,Option 3,Correct Answer\nWhat is 2+2?,3,4,5,2"), true).items.map(S.fromImport);
assert.deepEqual(im[0], { c: "", q: "What is 2+2?", a: "4", w: ["3", "5"] });
assert.deepEqual(S.resultLine({ teams: [{ n: "Ava", ok: 3, of: 4 }, { n: "Ben", ok: 1, of: 4 }], win: [0] }), { players: 2, pct: 50, top: ["Ava"] });
console.log("plans.test: ok (" + n + " bank problems)");
