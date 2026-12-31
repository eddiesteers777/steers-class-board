// First names only (Dec 16): node tools/firstnames/core.test.mjs (no browser, no network). Made-up names only.
import * as F from "../../js/firstNames.js";
import * as PC from "../../js/profileCore.js";
import assert from "node:assert/strict";
import fs from "node:fs";

assert.equal(F.firstOf("Ava R."), "Ava"); assert.equal(F.firstOf("JaMauri H."), "JaMauri"); assert.equal(F.firstOf("Ava Ro."), "Ava");
assert.equal(F.firstOf("Ava"), "Ava"); assert.equal(F.firstOf("Mary Ann"), "Mary Ann"); assert.equal(F.firstOf("Ben S"), "Ben");
assert.equal(F.kidKey("Ava R."), PC.kidKey("Ava R."), "same profile key as the site");

const rosters = { "1st": ["Ava R.", "Ben S.", "Cy L."], "5th": ["Layla N.", "Layla S.", "Tim D."], "2nd": ["Tim H.", "Cy M."] };
let plan = F.planNames(rosters, {});
assert.deepEqual(plan.repeats, { "5th": ["Layla"] }, "two Laylas in 5th");
assert.deepEqual(plan.clash, []);
plan = F.planNames(rosters, { "5th|Layla S.": "Lay" });
assert.deepEqual(plan.repeats, {}, "Tim in 2nd and 5th is fine: different periods");
assert.deepEqual(plan.pairs["5th"], [["Layla N.", "Layla"], ["Layla S.", "Lay"], ["Tim D.", "Tim"]], "order kept");
// the same old name in two periods would be ambiguous in shared keys: refused
assert.ok(F.planNames({ "1st": ["Ava R."], "2nd": ["Ava R."] }, {}).clash.length > 0);

const R = F.makeRenamer(plan);
const doc = {
    periods: { "1st": ["Ava R.", "Ben S.", "Cy L."], "5th": ["Layla N.", "Layla S.", "Tim D."] },   // a roster
    xt: { "1st|Ben S.": 1.5, "5th|Layla S.": 2 },                                                     // accommodations
    k: { "1st|ben s.": { v: 1 } },                                                                   // sameName keys
    kids: { "ava-r": { xp: 40, lvl: 2 }, "layla-s": { xp: 3 } },                                     // game profiles
    nm: "Cy L.", n: "Ava R", per: "1st", ni: 2,
    note: "Ben S. was out; Ben Sr. Day; Avary R. stays",                                            // typed text
    title: "Lay low", code: "ava-r-not-a-name", list: [{ nm: "Layla S.", s: 0.5 }, "Tim D."],
};
const out = F.renameDoc(doc, R);
assert.ok(out.changed);
assert.deepEqual(out.data.periods, { "1st": ["Ava", "Ben", "Cy"], "5th": ["Layla", "Lay", "Tim"] });
assert.deepEqual(out.data.xt, { "1st|Ben": 1.5, "5th|Lay": 2 });
assert.deepEqual(out.data.k, { "1st|ben": { v: 1 } });
assert.deepEqual(out.data.kids, { ava: { xp: 40, lvl: 2 }, lay: { xp: 3 } });
assert.equal(out.data.nm, "Cy"); assert.equal(out.data.n, "Ava", "normName shape, as typed without the dot");
assert.equal(out.data.note, "Ben was out; Ben Sr. Day; Avary R. stays", "only the whole word changes in text");
assert.equal(out.data.title, "Lay low"); assert.equal(out.data.code, "ava-r-not-a-name");
assert.deepEqual(out.data.list, [{ nm: "Lay", s: 0.5 }, "Tim"]);
assert.equal(out.data.per, "1st"); assert.equal(out.data.ni, 2);
// nothing to change: changed false, data the same
const same = F.renameDoc({ a: "Ava", b: ["Lay"], c: { "1st|Ava": 1 } }, R);
assert.equal(same.changed, false); assert.deepEqual(same.data, { a: "Ava", b: ["Lay"], c: { "1st|Ava": 1 } });
// old and new key both present: the old name's data wins (it is the real record)
assert.deepEqual(F.renameDoc({ kids: { ava: { xp: 1 }, "ava-r": { xp: 40 } } }, R).data.kids, { ava: { xp: 40 } });
// the check after: none left
assert.deepEqual(F.leftovers(out.data, plan), []);
assert.deepEqual(F.leftovers(doc, plan).sort(), ["Ava R", "Ava R.", "Ben S.", "Cy L.", "Layla N.", "Layla S.", "Tim D.", "ava-r", "ben s.", "layla-s"].sort());
console.log("firstnames core.test: all passed");

// Dec 31: help text and the type-your-name prompts still asked for a last initial. A student who typed "Ava R" no longer matched "Ava", so that game's XP had no profile to go to.
{
    const list = ["Ava", "Ben", "Lay"]; assert.equal(PC.matchRoster("ava", list), 0, "what the prompt asks for finds the roster name"); assert.equal(PC.matchRoster("Lay", list), 2, "so does the name the teacher gave");
    for (const f of ["assign.html", "codes.html", "profiles.html", "js/trackPage.js", "js/gradesPage.js", "js/liveRoom.js", "js/liveNotes.js", "js/arenaLive.js", "js/play.js", "js/follow.js", "js/do.js"]) {
        const s = fs.readFileSync(new URL("../../" + f, import.meta.url), "utf8").split("\n").filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).join("\n"); assert.doesNotMatch(s, /["(>. ][Ff]irst name and last initial/, f + " asks for a last initial");
    }
}
