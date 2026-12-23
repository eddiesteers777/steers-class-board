// Bellringer scores from Live notes (Dec 22, 2026): session -> Class Data set, two sessions in a day, a save that fails,
// and what Student Progress, readiness, Class Data and the Gradebook make of the set. Made-up names; no browser, no network.
// Run: node tools/notes/bell-scores.test.mjs
import assert from "node:assert/strict";
import * as B from "../../js/bellScores.js";
import { shortNames } from "../../js/vaultCore.js";
import { buildProgress, studentSummary } from "../../js/progress.js";
import * as R from "../../js/readiness.js";
import * as G from "../../js/gradeCore.js";
import * as CD from "../../js/classData.js";
import * as E from "../../js/evidenceCore.js";
import { STANDARDS } from "../../data/standards.js";
import WEEK5 from "../../data/week5.js";

/* ---------- which check-ins are bellringers, and their standard ---------- */
assert.equal(B.stdOf({ std: "8.5" }), "8.5"); assert.equal(B.stdOf({ std: "AL 8.5b" }), "8.5"); assert.equal(B.stdOf({ std: "Alg I.11" }), "Alg I.11");
assert.equal(B.stdOf({ std: "8.5, 8.6" }), "8.5", "a column holds one standard: the first");
assert.equal(B.stdOf({ bankId: "7.9-12" }), "7.9", "from the bank id"); assert.equal(B.stdOf({ bankId: "AlgI.1-01" }), "Alg I.1");
assert.equal(B.stdOf({ q: "2 + 2" }), ""); assert.equal(B.stdOf({ std: "review" }), ""); assert.equal(B.stdOf(null), "");
{ // every bellringer in the real week files that names a standard keeps exactly that one
    let n = 0;
    for (const c of Object.values(WEEK5.classes)) for (const d of c.days || []) for (const p of (d && d.problems) || []) { if (p.std) { assert.equal(B.stdOf(p), p.std); n++; } }
    assert.ok(n > 10, "week 5 has bellringers with standards");
}
const day = { problems: [{ q: "Solve:  3x + 7 = 22", a: "x = 5", std: "7.9" }, { q: "Write 52,000 in scientific notation. [[graph]]", a: "5.2 × 10⁴", std: "8.5", bankId: "8.5-3" }, { q: "What is a prime number?", a: "" }, { q: "Find |−7| + |3|", a: "10", std: "8.1" }] };
assert.deepEqual(B.bellOf(day, "Solve: 3x + 7 = 22", ""), { k: "Solve: 3x + 7 = 22", n: 1, std: "7.9" });
assert.deepEqual(B.bellOf(day, "asked another way", "8.5-3"), { k: "8.5-3", n: 2, std: "8.5" }, "by bank id");
assert.equal(B.bellOf(day, "Write 52,000 in scientific notation.", "").k, "8.5-3", "by its words, picture left off");
assert.equal(B.bellOf(day, "What is a prime number?", "").std, "", "no standard is said, not guessed");
assert.equal(B.bellOf(day, "Find |7| + |−3|", ""), null, "a different problem with the same digits is not it");
assert.equal(B.bellOf(day, "Solve: 5x = 20", ""), null); assert.equal(B.bellOf(null, "x", ""), null); assert.equal(B.bellOf(day, "", ""), null);

/* ---------- one student, one check-in ---------- */
const V = (r) => B.valueOf(r);
assert.equal(V({ y: "5", ok: true, set: 0, help: 0 }), 1); assert.equal(V({ y: "6", ok: false, set: 0, help: 0 }), 0);
assert.equal(V(undefined), null, "never answered"); assert.equal(V({ y: "6", ok: null, set: 0 }), null, "not marked");
assert.equal(V({ y: "", ok: null, none: 1, help: 1 }), null, "stuck, nothing sent"); assert.equal(V({ y: "6", ok: false, set: 0, help: 123 }), null, "still stuck");
assert.equal(V({ y: "", ok: null, none: 1, uf: 1, uy: "6" }), null, "not finished"); assert.equal(V({ y: "6", ok: false, set: 1, help: 123 }), 0, "the teacher marked it");
assert.equal(V({ y: "5", ok: true, set: 0, help: 0, f: 0 }), 0, "saw not yet, then changed it: the first result"); assert.equal(V({ y: "7", ok: false, set: 0, help: 0, f: 1 }), 1);
assert.equal(V({ y: "5", ok: true, set: 1, f: 0 }), 1, "what the teacher marked wins");

/* ---------- a session -> a set ---------- */
const at = new Date(2026, 11, 21, 8, 5).getTime(), roster = ["Ava", "Ben", "Cal", "Dee", "Eli", "Fay"], short = shortNames(roster);
const ok = (y = "5") => ({ y, ok: true, set: 0, help: 0 }), no = (y = "6") => ({ y, ok: false, set: 0, help: 0 });
const bl = (i) => B.bellOf(day, day.problems[i].q, day.problems[i].bankId || "");
const players = { a: { nm: "Ava", ni: 0 }, b: { nm: "Ben", ni: 1 }, c: { nm: "Cal", ni: 2 }, d: { nm: "Dee", ni: 3 }, e: { nm: "Eli", ni: 4 } };
const H = { per: "1st", mode: "roster", at, players, past: [
    { n: 1, q: "…", t0: at, bl: bl(0), res: { a: ok(), b: no(), c: { y: "", ok: null, none: 1, help: 99 }, d: { y: "", ok: null, none: 1, uf: 1, uy: "4" }, gone: ok() } },
    { n: 2, q: "…", t0: at + 6e4, bl: bl(0), again: 1, to: ["b", "c", "d"], res: { b: ok(), c: ok() } },   // tried again: only those who missed it
    { n: 3, q: "…", t0: at + 9e4, bl: bl(2), res: { a: { y: "a number with two factors", ok: true, set: 1 } } },   // no standard
    { n: 4, q: "Warm-up", t0: at + 12e4, res: { a: no(), b: no() } },   // guided notes, not a bellringer
    { n: 6, q: "…", t0: at + 15e4, bl: bl(3), res: { e: { y: "9", ok: null, set: 0 } } },   // nobody marked
], ci: { n: 5, q: "…", t0: at + 14e4, open: true, bl: bl(1), res: { a: no(), b: ok(), e: ok() } } };   // still open at the end
const one = B.bellSets(H, roster, short, at + 3e6);
assert.equal(one.lost, 0); assert.equal(one.sets.length, 1);
const S1 = one.sets[0];
assert.deepEqual(S1, { id: "bell20261221_1st", title: "Bellringer, Dec 21", std: "", skill: "", date: "2026-12-21", source: "Bellringer", kind: "bell", period: "1st",
    items: ["Problem 1 (7.9)", "Problem 2 (8.5)"], istd: ["7.9", "8.5"], pk: ["Solve: 3x + 7 = 22", "8.5-3"],
    rows: [{ s: "Ava", v: [1, 0] }, { s: "Ben", v: [0, 1] }, { s: "Cal", v: [1, null] }, { s: "Eli", v: [null, 1] }], at: at + 3e6 });
// Ben missed it, then got the second try: 0 stays. Cal never answered the first: the second is his first marked answer. Dee: not finished, no row.
assert.ok(!/factors|"y"|help|stuck|uf/.test(JSON.stringify(S1)), "no answers, no stuck, nothing but the name and 1 or 0");
// the way Firestore hands it back (no undefined, no list inside a list)
assert.deepEqual(JSON.parse(JSON.stringify(S1)), S1); assert.ok(S1.rows.every((r) => r.v.every((v) => v === null || v === 0 || v === 1)));
// nothing to save
assert.deepEqual(B.bellSets({ per: "1st", at, players, past: H.past.slice(3), ci: null }, roster, short).sets, [], "no marked bellringer: no set");
assert.deepEqual(B.bellSets({ per: "1st", at, players, past: [], ci: null }, roster, short).sets, []);
assert.deepEqual(B.bellSets(null, roster, short).sets, []);
// a session left open overnight: each day its own set
{ const next = at + 24 * 3600e3, two = B.bellSets({ per: "1st", at, players, past: [{ n: 1, t0: at, bl: bl(0), res: { a: ok() } }, { n: 2, t0: next, bl: bl(1), res: { a: ok() } }], ci: null }, roster, short);
  assert.deepEqual(two.sets.map((s) => [s.id, s.istd]), [["bell20261221_1st", ["7.9"]], ["bell20261222_1st", ["8.5"]]]); }

/* ---------- names ---------- */
const L = (nm, list) => B.lineFor(nm, list, shortNames(list));
assert.equal(L("Ava", roster), "Ava"); assert.equal(L("Ava R.", ["Ava Rodriguez", "Ben T."]), "Ava Rodriguez", "a longer roster line, as the class list has it");
assert.equal(L("ava r", ["Ava R.", "Ava M."]), "Ava R."); assert.equal(L("ava", ["Ava R.", "Ava M."]), "", "two could be her: don't guess");
assert.equal(L("Ava R", ["Ava", "Ben"]), "Ava", "typed with an initial, first names on the roster"); assert.equal(L("Ava R", ["Ava M."]), ""); assert.equal(L("Zoe", roster), ""); assert.equal(L("", roster), "");
{ const typed = { x: { nm: "ava r", ni: -1 }, y: { nm: "Zoe Q", ni: -1 }, z1: { nm: "Ben", ni: -1 }, z2: { nm: "Ben 2", ni: -1 } }, r = { x: ok(), y: ok(), z1: ok(), z2: no() };
  const t = B.bellSets({ per: "1st", at, players: typed, past: [{ n: 1, t0: at, bl: bl(0), res: r }], ci: null }, roster, short);
  assert.deepEqual(t.sets[0].rows, [{ s: "Ava", v: [1] }], "a name off the list, or two on one line, is left out"); assert.equal(t.lost, 3); }
assert.deepEqual(B.bellSets({ per: "1st", at, players: { a: { nm: "Ava", ni: 0 } }, past: [{ n: 1, t0: at, bl: bl(0), res: { a: ok() } }], ci: null }, [], []).sets[0].rows, [{ s: "Ava", v: [1] }], "class list not loaded: a tapped name stands");

/* ---------- closed and opened again the same day ---------- */
const H2 = { per: "1st", at: at + 4e6, players: { q: { nm: "Ben", ni: 1 }, w: { nm: "Fay", ni: 5 }, a2: { nm: "Ava", ni: 0 } }, past: [
    { n: 1, t0: at + 4e6, bl: bl(0), res: { q: ok(), w: no(), a2: no() } }, { n: 2, t0: at + 5e6, bl: bl(3), res: { a2: ok(), w: ok() } }], ci: null };
const S2 = B.bellSets(H2, roster, short, at + 6e6).sets[0]; assert.equal(S2.id, S1.id, "same period and day, same id");
const M = B.mergeBell(S1, S2);
assert.deepEqual(M.istd, ["7.9", "8.5", "8.1"]); assert.deepEqual(M.items, ["Problem 1 (7.9)", "Problem 2 (8.5)", "Problem 4 (8.1)"]);
assert.deepEqual(M.rows, [{ s: "Ava", v: [1, 0, 1] }, { s: "Ben", v: [0, 1, null] }, { s: "Cal", v: [1, null, null] }, { s: "Eli", v: [null, 1, null] }, { s: "Fay", v: [0, null, 1] }], "both sessions' students and problems; the first mark stays");
assert.deepEqual(B.mergeBell(M, S2).rows, M.rows, "saving twice changes nothing"); assert.deepEqual(B.mergeBell(M, S1).rows, M.rows);
assert.equal(B.mergeBell(null, S1), S1); assert.equal(B.mergeBell({ removed: true, at: 1 }, S1), S1, "removed on Class Data: starts again");
assert.equal(B.mergeBell(Object.assign({}, S1, { std: "8.5" }), S2).std, "8.5", "a standard the teacher set stays");
assert.notEqual(B.setId("2026-12-21", "2nd"), S1.id); assert.notEqual(B.setId("2026-12-22", "1st"), S1.id);
assert.deepEqual(B.addKept([S1], [S2]).map((s) => s.rows.length), [5], "two waiting copies of one day are one"); assert.equal(B.addKept([S1], [Object.assign({}, S2, { id: "other" })]).length, 2);

/* ---------- saving, with a pretend store ---------- */
const store = (docs = {}, bad = () => false) => { const log = []; return { docs, log, tx: async (p, fn) => { if (bad(p)) throw Object.assign(new Error("no"), { code: "unavailable" }); const next = fn(docs[p] ? JSON.parse(JSON.stringify(docs[p])) : null); docs[p] = JSON.parse(JSON.stringify(next)); log.push(p); return next; } }; };
const other = { id: "vr1", title: "Vault Raid: Unit Review", source: "Vault Raid", period: "1st", date: "2026-12-10", n: 3, items: 1 };
{ const st = store({ "data/index": { imports: [other], at: 1 } });
  await B.putSets(st.tx, []); assert.deepEqual(st.log, [], "nothing to save: no writes");
  await B.putSets(st.tx, [S1]); assert.deepEqual(st.log, ["data/i_" + S1.id, "data/index"], "one set and one list write");
  assert.deepEqual(st.docs["data/index"].imports, [other, { id: S1.id, title: "Bellringer, Dec 21", std: "", skill: "", date: "2026-12-21", source: "Bellringer", kind: "bell", period: "1st", n: 4, items: 2 }]);
  await B.putSets(st.tx, [S2]); assert.deepEqual(st.docs["data/i_" + S1.id].rows, M.rows); assert.equal(st.docs["data/index"].imports.length, 2, "still one line for the day"); assert.equal(st.docs["data/index"].imports[1].n, 5); }
{ let down = true; const st = store({ "data/index": { imports: [other] } }, (p) => down && p === "data/index");   // the set saves, the list doesn't
  await assert.rejects(B.putSets(st.tx, [S1])); assert.deepEqual(st.docs["data/index"].imports, [other]);
  down = false; await B.putSets(st.tx, [S1]); assert.equal(st.docs["data/index"].imports.length, 2); assert.deepEqual(st.docs["data/i_" + S1.id].rows, S1.rows, "tried again: whole, and not doubled"); }

/* ---------- Student Progress: it counts, as one question a column, and never as a score of its own ---------- */
const codes = new Set(STANDARDS["8th"].standards.map((s) => s.code));
const quiz = (id, date, v) => ({ id, title: id, date, source: "Assignment", kind: "quiz", asg: id, period: "1st", items: ["Grade", "q1"], istd: ["", "8.5"], rows: [{ s: "Ava", v: [v, v] }, { s: "Ben", v: [v, v] }] });
const whole = { id: "w", title: "Exit ticket", date: "2026-12-01", source: "DeltaMath", period: "1st", items: ["8.5"], istd: ["8.5"], rows: [{ s: "Ava", v: [1] }, { s: "Ben", v: [1] }] };
const P = (imports) => buildProgress({ roster, codes, imports, period: "1st" }).students, std = (rs, nm, c) => rs.find((r) => r.s === nm).stds.find((x) => x.code === c);
const none = P([]), just = P([S1]);
assert.equal(none[0].stds.length, 0); assert.deepEqual(just[0].stds.map((x) => [x.code, x.latest, x.n]), [["8.5", 0, 1], ["7.9", 1, 1]]);
assert.equal(just[3].stds.length, 0, "Dee: not finished is not a zero"); assert.equal(std(just, "Cal", "8.5"), undefined, "Cal: blank is not a zero");
{ // the same answer on a quiz and on a bellringer moves the standard by the same amount
  const viaBell = P([whole, S1]), viaQuiz = P([whole, quiz("z", "2026-12-21", 0)]);
  assert.equal(std(viaBell, "Ava", "8.5").latest, std(viaQuiz, "Ava", "8.5").latest, "no more than a quiz question"); assert.equal(std(viaBell, "Ava", "8.5").latest, 0.75, "1 of 4 questions' worth, not half");
  assert.deepEqual(std(viaBell, "Ava", "8.5").list.map((x) => x.w), [3, 1]); }
{ // scores, growth, targets and the average are the ones they had without it
  const base = [whole, quiz("q1", "2026-12-02", 0.5), quiz("q2", "2026-12-03", 0.9)], a = P(base), b = P(base.concat(S1));
  a.forEach((r, i) => ["sets", "baseline", "current", "avg", "target"].forEach((k) => assert.deepEqual(b[i][k], r[k], r.s + " " + k)));
  assert.equal(b[2].lastSeen, "2026-12-21", "Cal was here"); assert.equal(b[2].lastSolve, "2026-12-21"); }
assert.deepEqual(studentSummary(just[0], 0.7).got.map((x) => x.code), ["7.9"]);
{ // readiness: a standard with nothing on it before now has a state; the lock still needs Vault Raid or assignments
  const rd = (rs, nm) => R.readinessOf("8th", STANDARDS["8th"].standards, rs.find((r) => r.s === nm), null, null).rows.find((x) => x.code === "8.5");
  assert.equal(rd(none, "Ben").state, "none"); assert.equal(rd(just, "Ben").state, "developing", "right on one bellringer: Developing, never Secure by itself"); assert.equal(rd(just, "Ava").state, "notyet"); assert.equal(rd(just, "Dee").state, "none"); }

/* ---------- the Gradebook doesn't change ---------- */
{ const terms = [{ n: 2, start: "2026-10-14", end: "2026-12-31" }], setup = G.cleanSetup(null);
  const imports = new Map([["w", whole]]), withBell = new Map([...imports, [S1.id, S1]]);
  const items = [G.makeItem({ title: "Exit ticket", date: "2026-12-01", cat: "cw", periods: ["1st"], src: { k: "data", ids: { "1st": "w" } } }, "d1")];
  const T = (im) => G.gradeTable(items, "1st", roster, { asg: new Map(), imports: im, hand: new Map() }, setup, 2, terms);
  assert.ok(T(imports).rows[0].grade.v != null); assert.deepEqual(T(withBell), T(imports), "every grade and average the same");
  assert.equal(G.tableCsv(T(withBell), setup), G.tableCsv(T(imports), setup));
  const ix = [other], C = (list) => G.candidates([], list, [], [], setup);
  assert.equal(C(ix).length, 1); assert.deepEqual(C(ix.concat(B.indexLine(S1))), C(ix), "never offered as a grade, so never one tap from being one");
  assert.equal(C([Object.assign({}, other, { id: "hand", title: "Bellringer, typed in", source: "Bellringer" })]).length, 1, "a sheet the teacher brings in and calls Bellringer is still offered"); }

/* ---------- Class Data and STEM Evidence read it like any set ---------- */
{ const { skills } = CD.summarise([S1], 0.7), by = CD.byStandard([S1], 0.7);
  assert.deepEqual(skills.map((k) => [k.label, k.n]), [["Bellringer, Dec 21: Problem 1 (7.9)", 3], ["Bellringer, Dec 21: Problem 2 (8.5)", 3]]);
  assert.deepEqual(by.list.map((x) => x.code).sort(), ["7.9", "8.5"]); assert.equal(by.untagged, 0);
  assert.equal(E.scoresOf(S1, roster).size, 4); assert.deepEqual(E.codesOf(S1, [...codes]), ["8.5"]); }
console.log("bell scores: all checks passed");
