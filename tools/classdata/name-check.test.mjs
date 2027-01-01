// Full names in older scores: node tools/classdata/name-check.test.mjs (no browser, no network). Made-up names only.
import assert from "node:assert/strict";
import { isFullName, knownNames, mapNames, findFull, planFor, offNames, changer, putBack, keyOf } from "../../js/nameCheck.js";
import { matchRoster } from "../../js/progress.js";

const RS = { "1st": ["Ava", "Ben", "Cal", "Mary Ann", "Layla", "Lay"], "2nd": ["Tim"] }, known = knownNames(RS);
for (const n of ["Ava Rivera", "Rivera, Ava", "AVA RIVERA", "Ava Marie Rivera", "Ava Rivera Jr.", "Rivera Jr., Ava", "Ava Rivera, Jr.", "Jo Li", "José Núñez", "D'Andre O'Neal", "Юля Иванова", "Ava Rivera-Lopez", "Mary Ann Jones"]) assert.ok(isFullName(n, known), n);
for (const n of ["Ava", "Ava R.", "Ava R", "Ava Ro.", "Mary Ann", "Mary Ann J.", "#3", "", null, "Team 1", "Player 12", "R, Ava", "Ava Jr."]) assert.ok(!isFullName(n, known), String(n));

// the three places one game keeps its names
const set = { id: "vrA", title: "Vault Raid: Review", period: "1st", items: ["All questions"], rows: [{ s: "Ava Rivera", v: [0.9] }, { s: "Ben Tate", v: [0.5] }, { s: "Cal", v: [1] }, { s: "Zed Nobody", v: [0.2] }] };
const effort = { id: "A", period: "1st", qs: [{ q: "Ava Rivera has 3 apples", a: "3" }], st: [{ s: "Ava Rivera", r: 9, lg: ["0:1:4:0"] }, { s: "Ben Tate", r: 5, lg: [] }] };
const results = { at: 5, list: [{ id: "A", period: "1st", title: "Review", date: "2026-11-18", kind: "vault", win: [0], teams: [{ n: "Ava Rivera", s: 900, m: ["Ava Rivera"] }, { n: "Ben Tate", s: 500, m: ["Ben Tate"] }] },
    { id: "B", period: "1st", title: "Board game", date: "2026-11-20", win: [0], teams: [{ n: "Team 1", s: 3, m: ["Ava", "Cal Test"] }, { n: "Team 2", s: 1 }] }, { id: "C", period: "2nd", teams: [{ n: "Tim", m: ["Tim"] }] }] };
const frozen = JSON.stringify([set, effort, results]);
const sets = [[{ id: "vrA", title: "Vault Raid: Review", period: "1st", date: "2026-11-18" }, set], [{ id: "x1", title: "Clean", period: "1st", date: "2026-12-01" }, { rows: [{ s: "Ava", v: [1] }, { s: "#2", v: [1] }] }], [{ id: "x2", title: "Gone", period: "1st" }, { removed: true }], [{ id: "x3", title: "Missing", period: "1st" }, null]];
const found = findFull({ sets, efforts: [[{ id: "A", title: "Review", period: "1st", date: "2026-11-18" }, effort]], results, rosters: RS });
assert.deepEqual(found.map((g) => g.id), ["B", "A"], "newest first, clean and removed sets not listed");
const A = found[1]; assert.deepEqual(A.parts.map((p) => p.path), ["data/i_vrA", "progress/g_A", "games/results"]); assert.deepEqual(A.full, ["Ava Rivera", "Ben Tate", "Zed Nobody"]); assert.equal(A.title, "Vault Raid: Review");

// the plan: sure matches, and one the teacher has to settle
const picks = new Map(); let P = planFor(A, RS["1st"], picks);
assert.deepEqual(P.lines, [{ old: "Ava Rivera", to: "Ava", why: "first" }, { old: "Ben Tate", to: "Ben", why: "first" }, { old: "Zed Nobody", to: "", why: "none" }]); assert.equal(P.wait, 1);
picks.set(keyOf("1st", "zed nobody"), { off: true }); P = planFor(A, RS["1st"], picks); assert.equal(P.wait, 0); assert.equal(P.lines[2].to, "Zed");
picks.set(keyOf("1st", "Ben Tate"), { ask: true }); assert.equal(planFor(A, RS["1st"], picks).lines[1].to, "", "a match the teacher reopened"); picks.set(keyOf("1st", "Ben Tate"), { to: "Cal" }); assert.deepEqual(planFor(A, RS["1st"], picks).lines[1], { old: "Ben Tate", to: "Cal", why: "pick" }); picks.delete(keyOf("1st", "Ben Tate"));

// never guessed
const G = (names, more = []) => ({ per: "1st", full: names, parts: [{ kind: "set", names: names.concat(more) }] }), why = (names, more) => planFor(G(names, more), RS["1st"]).lines.map((l) => l.to || l.why);
assert.deepEqual(why(["Ava Rivera", "Ava Jones"]), ["two", "two"]); assert.deepEqual(why(["Layla Smith"]), ["many"]); assert.deepEqual(why(["Ava Jones"], ["Ava"]), ["two"], "Ava already has a row in this set");
assert.deepEqual(why(["Mary Ann Jones"]), ["Mary Ann"]); assert.deepEqual(planFor(G(["Ava Rivera"]), []).lines[0].why, "none", "no roster");
let two = new Map([[keyOf("1st", "Ava Rivera"), { to: "Ava" }], [keyOf("1st", "Ava Jones"), { off: true }]]); assert.deepEqual(planFor(G(["Ava Rivera", "Ava Jones"]), RS["1st"], two).lines.map((l) => l.to), ["Ava", "Ava J."], "someone else named Ava is not saved as Ava");
assert.equal(matchRoster("Ava J.", RS["1st"]), -1, "and never joins Ava's scores"); assert.deepEqual(offNames(["Zed Nobody", "Zed Other", "Kai Poe"], RS["1st"]), ["Zed N.", "Zed O.", "Kai"]); assert.deepEqual(offNames(["Zed Nobody"], RS["1st"], ["zed"]), ["Zed N."]);
assert.ok(offNames(["Zed Nobody", "Zed Other", "Ava Jones"], RS["1st"]).every((n) => !isFullName(n, known)), "never found again by the next check");

// the change: names only, every score and everything else as it was
const to = changer(P.lines), a = mapNames("set", set, "vrA", to), b = mapNames("effort", effort, "A", to), c = mapNames("game", results, "A", to);
assert.deepEqual(a.doc.rows, [{ s: "Ava", v: [0.9] }, { s: "Ben", v: [0.5] }, { s: "Cal", v: [1] }, { s: "Zed", v: [0.2] }]); assert.deepEqual(Object.assign({}, a.doc, { rows: 0 }), Object.assign({}, set, { rows: 0 }));
assert.deepEqual(b.doc.st.map((x) => [x.s, x.r]), [["Ava", 9], ["Ben", 5]]); assert.deepEqual(b.doc.qs, effort.qs, "a word problem is not a student");
assert.deepEqual(c.doc.list[0].teams, [{ n: "Ava", s: 900, m: ["Ava"] }, { n: "Ben", s: 500, m: ["Ben"] }]); assert.deepEqual(c.doc.list.slice(1), results.list.slice(1), "other games untouched"); assert.equal(c.doc.at, 5);
assert.deepEqual(mapNames("game", results, "B", (x) => (x === "Cal Test" ? "Cal" : x)).doc.list[1].teams, [{ n: "Team 1", s: 3, m: ["Ava", "Cal"] }, { n: "Team 2", s: 1 }]);
assert.equal(JSON.stringify([set, effort, results]), frozen, "the originals are not changed");
assert.equal(findFull({ sets: [[sets[0][0], a.doc]], efforts: [[{ id: "A" }, b.doc]], results: c.doc, rosters: RS }).filter((g) => g.id === "A").length, 0);

// undo
assert.deepEqual(putBack("set", a.doc, "vrA", a.seen), set); assert.deepEqual(putBack("effort", b.doc, "A", b.seen), effort); assert.deepEqual(putBack("game", c.doc, "A", c.seen), results);
assert.equal(putBack("set", Object.assign({}, a.doc, { rows: a.doc.rows.slice(1) }), "vrA", a.seen), null, "changed since: left alone"); assert.equal(mapNames("set", { removed: true }, "x", to).doc, null);
console.log("name check: all checks passed");
