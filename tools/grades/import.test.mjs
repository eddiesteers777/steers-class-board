// Grade file import check: node tools/grades/import.test.mjs (no browser, no network). Made-up names and scores only.
import * as I from "../../js/gradeImport.js";
import * as G from "../../js/gradeCore.js";
import { parseTable } from "../../js/classData.js";
import assert from "node:assert/strict";
const today = new Date("2026-12-12T12:00:00");
const roster = ["Ana R.", "Ben S.", "Cora D.", "Dev P.", "Eli T."];

// header pieces
assert.deepEqual(I.readHeader("Quiz 4.3: Functions (20)", today), { title: "Quiz 4.3: Functions", pts: 20, date: "" });
assert.deepEqual(I.readHeader("HW 15 - 12/03/2026 - 10 pts", today), { title: "HW 15", pts: 10, date: "2026-12-03" });
assert.deepEqual(I.readHeader("Bell work out of 5", today), { title: "Bell work", pts: 5, date: "" });
assert.equal(I.readDate("Dec 3", today), "2026-12-03"); assert.equal(I.readDate("Aug 20", today), "2026-08-20"); assert.equal(I.readDate("Feb 2", today), "2027-02-02");
assert.equal(I.readDate("12/3/26", today), "2026-12-03");
// cells
assert.deepEqual(I.readCell("18"), { p: 18, x: "" }); assert.deepEqual(I.readCell("18 *"), { p: 18, x: "" }); assert.deepEqual(I.readCell("18 (Late)"), { p: 18, x: "" });
assert.deepEqual(I.readCell("Missing"), { p: null, x: "m" }); assert.deepEqual(I.readCell("MIS"), { p: null, x: "m" }); assert.deepEqual(I.readCell("Ex"), { p: null, x: "ex" });
assert.deepEqual(I.readCell("ABS"), { p: null, x: "" }); assert.equal(I.readCell("B+"), null);
assert.deepEqual(I.readCell("8/10"), { p: 8, of: 10, x: "" }); assert.deepEqual(I.readCell("85%"), { p: 85, pct: true, x: "" });
assert.equal(I.flipName("Rivera, Ana M."), "Ana Rivera"); assert.equal(I.guessPts([7, 9, 10]), 10); assert.equal(I.guessPts([17, 19]), 20);

// 1) a scoresheet-style sheet: title lines, Last, First names, an ID column, term grade, a class average row
const sheet = [
  ["Scoresheet Report"], ["Math 8 - Section 2"], [],
  ["Student Number", "Student", "HW 15 (10)", "Quiz 4.3 (20)", "Paper quiz: Slope", "Q2", "Final Grade"],
  ["", "Points Possible", "", "", "20", "", ""],
  ["", "Due Date", "12/01/2026", "12/03/2026", "11/16/2026", "", ""],
  ["100234", "Rivera, Ana M.", "9", "18", "17", "88", "B"],
  ["100235", "Smith, Ben", "Missing", "15 *", "12", "71", "C"],
  ["100236", "Diaz, Cora", "Ex", "", "20", "94", "A"],
  ["100237", "Kim, Jordan", "7", "11", "10", "60", "D"],
  ["", "Class Average", "8", "14.7", "14.8", "", ""],
];
const f1 = I.readGradeFile(sheet, today);
assert.equal(f1.ok, true, f1.why); assert.equal(f1.layout, "sheet");
assert.deepEqual(f1.students.map((s) => s.name), ["Ana Rivera", "Ben Smith", "Cora Diaz", "Jordan Kim"]);
assert.deepEqual(f1.cols.map((c) => [c.title, c.pts, c.ptsFrom, c.date]), [["HW 15", 10, "file", "2026-12-01"], ["Quiz 4.3", 20, "file", "2026-12-03"], ["Paper quiz: Slope", 20, "file", "2026-11-16"]]);
assert.ok(f1.skipped.includes("Q2") && f1.skipped.includes("Final Grade") && f1.skipped.includes("Student Number"));
assert.deepEqual(f1.cols[0].cells, [{ p: 9, x: "" }, { p: null, x: "m" }, { p: null, x: "ex" }, { p: 7, x: "" }]);
assert.deepEqual(f1.cols[1].cells[2], { p: null, x: "" });

const m1 = I.matchStudents(f1.students, roster);
assert.deepEqual(m1.map, [0, 1, 2, -1]); assert.deepEqual(m1.misses, [3]);
const m1b = I.matchStudents(f1.students, roster, { 3: -1 }); assert.deepEqual(m1b.misses, [], "a teacher's 'leave out' is a pick");
const m1c = I.matchStudents(f1.students, roster, { 3: 3 }); assert.equal(m1c.map[3], 3);

// plan: Paper quiz: Slope already typed for 1st (two scores differ), HW 15 new, Quiz 4.3 new
const setup = G.cleanSetup(null);
const slope = G.makeItem({ title: "Paper quiz: Slope", date: "2026-11-16", cat: "qt", pts: 20, periods: ["1st"], src: { k: "hand" } }, "h1");
const asgCol = G.makeItem({ title: "Quiz 4.3", date: "2026-12-03", cat: "qt", periods: ["1st"], src: { k: "asg", id: "a9" } }, "a9");
const hand = new Map([["h1", { sc: { "1st|Ana R.": { p: 17 }, "1st|Ben S.": { p: 10, n: "retake Friday" }, "1st|Cora D.": { x: "m" }, "1st|Dev P.": { p: 15 } } }]]);
const plan = I.planImport(f1, m1c.map, roster, "1st", [slope, asgCol], hand);
assert.deepEqual(plan.map((l) => l.status), ["new", "new", "upd"]);
assert.equal(plan[1].linked && plan[1].linked.id, "a9", "same title as an Assignments column is pointed out");
assert.equal(plan[2].change, 3); assert.equal(plan[2].add, 0);   // Ben 10->12, Cora missing->20, Dev 15->10 (Jordan picked as Dev P.); Ana the same
assert.equal(plan[0].changes.length, 4); assert.equal(plan[0].changes.find((c) => c.key === "1st|Ben S.").x, "m");

// apply: HW 15 and Paper quiz chosen, Quiz 4.3 left out (it comes from Assignments)
let n = 0; const res = I.applyImport(plan, [{ use: true, cat: "hw", pts: 10 }, { use: false }, { use: true, cat: "qt", pts: 20 }], "1st", [slope, asgCol], hand, G.makeItem, () => "new" + (++n), "2026-12-12");
assert.equal(res.made, 1); assert.equal(res.updated, 1); assert.equal(res.items.length, 3);
const hw = res.items.find((x) => x.title === "HW 15"); assert.deepEqual([hw.cat, hw.pts, hw.date, hw.periods, hw.src.k], ["hw", 10, "2026-12-01", ["1st"], "hand"]);
const sDoc = res.docs.get("h1").sc; assert.equal(sDoc["1st|Ben S."].p, 12); assert.equal(sDoc["1st|Ben S."].n, "retake Friday", "a note stays"); assert.equal(sDoc["1st|Cora D."].p, 20); assert.equal(sDoc["1st|Cora D."].x, "");
assert.equal(sDoc["1st|Ana R."].p, 17); assert.equal(Object.keys(res.docs.get(hw.id).sc).length, 4);
assert.ok(!JSON.stringify([...res.docs.values()]).match(/Rivera|Smith|Diaz|Kim|1002/), "no full names or student numbers saved");
// the saved column grades like a typed one
const ctx = { asg: new Map(), imports: new Map(), hand: new Map([...hand, ...res.docs]) };
const cells = G.cellsFor(hw, "1st", roster, ctx); assert.equal(cells.get(1).x, "m"); assert.equal(cells.get(2).x, "ex"); assert.equal(cells.get(0).f, 0.9);
// loading the same file again changes nothing
const plan2 = I.planImport(f1, m1c.map, roster, "1st", res.items, ctx.hand);
assert.deepEqual(plan2.map((l) => l.status), ["same", "new", "same"]);

// 2) one assignment, PowerSchool Export Score Template style (CSV)
const one = parseTable(`Teacher Name:,Teacher A
Class:,Math 8(A)
Assignment Name:,Unit 5 Quiz
Due Date:,12/10/2026
Points Possible:,25
Extra Points:,0
Score Type:,POINTS
Student Num,Student Name,Score
5001,"Rivera, Ana",22
5002,"Smith, Ben",
5003,"Taylor, Eli",MI
`);
const f2 = I.readGradeFile(one, today);
assert.equal(f2.ok, true, f2.why); assert.equal(f2.layout, "ps-one");
assert.deepEqual(f2.cols.map((c) => [c.title, c.pts, c.date]), [["Unit 5 Quiz", 25, "2026-12-10"]]);
assert.deepEqual(f2.cols[0].cells, [{ p: 22, x: "" }, { p: null, x: "" }, { p: null, x: "m" }]);
assert.deepEqual(I.matchStudents(f2.students, roster).map, [0, 1, 4]);

// 3) any other gradebook: First / Last columns, percents, "8/10", no points given
const other = parseTable(`First Name,Last Name,Period,Exit ticket 12/4,Project,Warm-ups
Ana,Rivera,1,80%,8/10,4
Ben,Smith,1,100%,6/10,5
Dev,Patel,1,55%,,3`);
const f3 = I.readGradeFile(other, today);
assert.equal(f3.ok, true, f3.why);
assert.deepEqual(f3.cols.map((c) => [c.title, c.pts, c.ptsFrom, c.date]), [["Exit ticket", 100, "guess", "2026-12-04"], ["Project", 10, "file", ""], ["Warm-ups", 5, "guess", ""]]);
assert.deepEqual(f3.cols[0].cells.map((c) => c.p), [80, 100, 55]); assert.deepEqual(I.matchStudents(f3.students, roster).map, [0, 1, 3]);
assert.ok(f3.skipped.includes("Period"));

// 4) two file names on one roster line: neither is guessed
const twin = I.matchStudents([{ name: "Ana Rivera" }, { name: "Ana Ruiz" }], roster); assert.deepEqual(twin.map, [-1, -1]); assert.deepEqual(twin.misses, [0, 1]);
// a pick onto a line another name filled moves it: the other name waits for a pick (never two names on one line)
const clash = I.matchStudents([{ name: "Ana Rivera" }, { name: "Jo Kim" }], roster, { 1: 0 }); assert.deepEqual(clash.map, [-1, 0]); assert.deepEqual(clash.misses, [0]);
// 5) no names / no grades
assert.equal(I.readGradeFile([["a", "b"], ["1", "2"]], today).ok, false);
assert.equal(I.readGradeFile([["Name", "Notes"], ["Ana Rivera", "good"]], today).ok, false);
console.log("gradeImport: all checks pass");
