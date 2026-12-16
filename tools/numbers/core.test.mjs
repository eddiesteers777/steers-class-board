// Student numbers key (Dec 16): node tools/numbers/core.test.mjs (no browser, no network). Made-up names only.
import * as N from "../../js/numbersCore.js";
import assert from "node:assert/strict";
const K = ["1st", "2nd", "4th", "5th", "6th"];

// people from cells
assert.deepEqual(N.person("Ava Maria", "De La Cruz", ""), { first: "Ava", last: "De La Cruz" });
assert.deepEqual(N.person("", "", "De La Cruz, Ava Maria"), { first: "Ava", last: "De La Cruz" });
assert.deepEqual(N.person("", "", "AVA RIVERA"), { first: "Ava", last: "Rivera" });
assert.deepEqual(N.person("", "", "O'NEAL, MAC"), { first: "Mac", last: "O'Neal" });
assert.equal(N.person("", "", "  "), null);

// true alphabetical: last name, then first; case and punctuation ignored
const ppl = [{ first: "Zoe", last: "Adams" }, { first: "Ava", last: "Young" }, { first: "Ben", last: "O'Neal" }, { first: "Amy", last: "Oneal" }, { first: "Cal", last: "de la Cruz" }, { first: "Abe", last: "Adams" }];
assert.deepEqual(ppl.slice().sort(N.byName).map(N.label), ["Adams, Abe", "Adams, Zoe", "de la Cruz, Cal", "Oneal, Amy", "O'Neal, Ben", "Young, Ava"]);

// a PowerSchool-style export: Student "Last, First" + Period, with a title row above the header
const rows = [["Section roster export"], ["Student", "Grade", "Period"], ["Young, Ava", "8", "1"], ["Adams, Zoe", "8", "P1"], ["Adams, Abe", "8", "Period 2"], ["Adams, Zoe", "8", "1"], ["Lee, Kim", "7", "9"]];
const r = N.rowsToPeople(rows, K, "1st");
assert.deepEqual(r.byPeriod["1st"].map(N.label), ["Adams, Zoe", "Young, Ava"], "sorted, duplicate counted once");
assert.deepEqual(r.byPeriod["2nd"].map(N.label), ["Adams, Abe"]);
assert.deepEqual(r.unplaced.map(N.label), ["Lee, Kim"], "a period this teacher doesn't have");
// separate First / Last columns
const r2 = N.rowsToPeople([["Last Name", "First Name", "Course-Section"], ["Diaz", "Cora", "Math 8 - 4th"], ["Brown", "Ali", "Math 8 - 4th"]], K, "1st");
assert.deepEqual(r2.byPeriod["4th"].map(N.label), ["Brown, Ali", "Diaz, Cora"]);
// pasted with period lines
const r3 = N.textToPeople("1st period\nYoung, Ava\nAdams, Zoe\n\n5th period\nKim, Fay", K, "1st");
assert.deepEqual(r3.byPeriod["1st"].map(N.label), ["Adams, Zoe", "Young, Ava"]);
assert.deepEqual(r3.byPeriod["5th"].map(N.label), ["Kim, Fay"]);

// numbering: 1..n alphabetical, short names as the site uses them
const p1 = [{ first: "Ava", last: "Rivera" }, { first: "Ava", last: "Rowe" }, { first: "Ben", last: "Shaw" }, { first: "Abe", last: "Adams" }];
const k1 = N.buildKey({ "1st": p1 });
assert.deepEqual(k1.periods["1st"].map((x) => [x.n, N.label(x), x.short]), [[1, "Adams, Abe", "Abe A."], [2, "Rivera, Ava", "Ava Ri."], [3, "Rowe, Ava", "Ava Ro."], [4, "Shaw, Ben", "Ben S."]]);
// a new student joins: next number at the end, nobody else moves; a student leaves: number kept, never reused
const p2 = p1.filter((x) => x.last !== "Shaw").concat([{ first: "Cal", last: "Baker" }]);
const k2 = N.buildKey({ "1st": p2 }, k1);
assert.deepEqual(k2.periods["1st"].map((x) => [x.n, N.label(x), !!x.gone]), [[1, "Adams, Abe", false], [2, "Rivera, Ava", false], [3, "Rowe, Ava", false], [4, "Shaw, Ben", true], [5, "Baker, Cal", false]]);
const ch = N.changes(k1, k2)["1st"];
assert.deepEqual([ch.added.map(N.label), ch.gone.map(N.label), ch.same], [["Baker, Cal"], ["Shaw, Ben"], 3]);
// he comes back: old number back; another newcomer gets 6, not 4
const k3 = N.buildKey({ "1st": p2.concat([{ first: "Ben", last: "Shaw" }, { first: "Dee", last: "Cole" }]) }, k2);
assert.deepEqual(k3.periods["1st"].map((x) => [x.n, x.first, !!x.gone]), [[1, "Abe", false], [2, "Ava", false], [3, "Ava", false], [4, "Ben", false], [5, "Cal", false], [6, "Dee", false]]);
// periods not in an import stay as they were
const k4 = N.buildKey({ "2nd": [{ first: "Zed", last: "Ames" }] }, k3);
assert.equal(k4.periods["1st"].length, 6); assert.equal(k4.periods["2nd"][0].n, 1);

// key file round trip, and junk refused
assert.deepEqual(N.readKeyFile(JSON.stringify(k4)).periods["1st"].map((x) => x.n), [1, 2, 3, 4, 5, 6]);
assert.throws(() => N.readKeyFile("{}"), /isn't a student numbers key/);
assert.throws(() => N.readKeyFile("not json"), /isn't a student numbers key/);

// against the site's saved rosters (first name + last initial)
const m = N.matchSite(k1, { "1st": ["Abe A.", "Ava Ri.", "Ava Ro.", "Ben S.", "Gus L."], "2nd": ["Zed A."] })
assert.deepEqual(m["1st"].matched.map((x) => x.n), [1, 2, 3, 4]);
assert.deepEqual(m["1st"].siteOnly, ["Gus L."]);
assert.deepEqual(m["2nd"].siteOnly, ["Zed A."]);
// the site may say "Ava R." where the key needed "Ava Ri." — matched only when it is unambiguous
const m2 = N.matchSite(N.buildKey({ "1st": [{ first: "Abe", last: "Adams" }, { first: "Ben", last: "Shaw" }] }), { "1st": ["Abe A", "Ben Sh."] });
assert.deepEqual(m2["1st"].matched.map((x) => x.n), [1, 2]);
const m3 = N.matchSite(k1, { "1st": ["Ava R."] });
assert.deepEqual(m3["1st"].siteOnly, ["Ava R."], "two Avas R: not guessed");
console.log("numbers core.test: all passed");

// a report with no period column: placed by the saved rosters, two-word and hyphenated last names included
const rep = [{ first: "Bailey", last: "Beaulieu Johnson" }, { first: "Kolin", last: "Brantley-Anfield" }, { first: "Ava", last: "Rivera" }, { first: "Ava", last: "Rowe" }, { first: "Max", last: "Nobody" }];
const pl = N.placeByRoster(rep, { "2nd": ["Bailey J.", "Kolin B."], "1st": ["Ava R.", "Ava Ro."] });
assert.deepEqual(pl.byPeriod["2nd"].map((x) => [N.label(x), x.site]), [["Beaulieu Johnson, Bailey", "Bailey J."], ["Brantley-Anfield, Kolin", "Kolin B."]]);
assert.deepEqual(pl.byPeriod["1st"].map((x) => [N.label(x), x.site]), [["Rivera, Ava", "Ava R."], ["Rowe, Ava", "Ava Ro."]], "Ava Ro. first, then the one Ava R. left");
assert.deepEqual(pl.unplaced.map(N.label), ["Nobody, Max"]);
assert.deepEqual(N.placeByRoster([{ first: "Ava", last: "Rivera" }, { first: "Ava", last: "Rowe" }], { "1st": ["Ava R."] }).unplaced.length, 2, "one Ava R. on the site, two Avas: not guessed");
const kp = N.buildKey(pl.byPeriod);
assert.deepEqual(kp.periods["2nd"].map((x) => [x.n, x.short]), [[1, "Bailey J."], [2, "Kolin B."]], "B before Br; short = the site's name");
assert.deepEqual(N.matchSite(kp, { "2nd": ["Bailey J.", "Kolin B."] })["2nd"].matched.map((x) => x.n), [1, 2]);
// re-import later without site names keeps the recorded short
assert.equal(N.buildKey({ "2nd": rep.slice(0, 2) }, kp).periods["2nd"][0].short, "Bailey J.");
console.log("numbers placeByRoster: all passed");
