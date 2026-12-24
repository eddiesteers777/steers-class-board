// Dec 17: a student's work follows her to another Chromebook, made by the hub server (functions-hub/carryAhead.js,
// op "carry"). Case from Eddie's 1st period: corrections worked on inside Schoology (one guest sign-in), then opened
// full screen in its own tab (a second guest sign-in) showed no progress until the teacher's page was open.
// Checks that the server writes the same copy the teacher's Assignments page makes (carrySend: CY.carryFor with the
// same key), only to the Chromebook that asks, only its own name's work, keeps the teacher's notes, and writes nothing
// when nothing changed. Made-up students. Run: node tools/hub/carry-server.test.mjs
import assert from "node:assert/strict";
import * as C from "../../js/assignCore.js";
import * as E from "../../js/extTest.js";
import * as CY from "../../js/carry.js";
import { makeHub } from "../../functions-hub/hub.js";
import { fakeStore } from "./fixture.mjs";

let n = 0; const ok = (name) => { n++; console.log("ok " + n + " - " + name); };
const UID = "teacherUid123456", T0 = Date.UTC(2026, 11, 17, 15, 40, 0);
const FCODE = "108599", TCODE = "649491", PER = "1st";
const NAMES = { [PER]: ["Ava", "Ben", "Cal"] };
const EMB = "avaEmbedded01", FULL = "avaFullTab002", BEN = "benCB1xxxxxx";
const lgA = [{ k: 0, i: 0, o: 1, at: T0 - 9e5 }, { k: 1, i: 0, o: 0, at: T0 - 8e5 }, { k: 1, i: 1, o: 1, at: T0 - 7e5 }];

function world(o = {}) {
    const pubFix = { owner: UID, kind: "asg", v: 1, title: "Functions Test corrections", type: "fix", status: o.status || "open", names: NAMES, opts: {}, skills: [], fix: { auto: 1, test: "tst" } };
    const pubTest = { owner: UID, kind: "asg", v: 1, title: "Functions Test", type: "test", status: "open", names: NAMES, opts: {}, skills: [], fx: FCODE };
    const docs = {
        ["asg/" + FCODE]: pubFix, ["asg/" + TCODE]: pubTest,
        ["asg/777777"]: { owner: UID, kind: "asg", type: "practice", status: "open", names: NAMES },
        // Ava worked on the corrections inside Schoology: tries, a saved "What went wrong?" answer, board work
        ["asg/" + FCODE + "/p/" + EMB]: { per: PER, ni: 0, nm: "Ava", lg: lgA, ans: { why0: { y: "I forgot the negative", at: T0 - 8.5e5 } }, at: T0 - 7e5 },
        ["asg/" + FCODE + "/w/" + EMB]: { w: { "1|0": { o: ["s1", "s2"], at: T0 - 7.5e5 } } },
        // then opened full screen: a new guest sign-in picked her name, nothing done yet; the teacher left a note there
        ["asg/" + FCODE + "/p/" + FULL]: { per: PER, ni: 0, nm: "Ava", lg: [], ans: {}, at: T0 - 6e4 },
        ["asg/" + FCODE + "/f/" + FULL]: { m: { 0: "Check your signs" } },
        // Ben, one Chromebook
        ["asg/" + FCODE + "/p/" + BEN]: { per: PER, ni: 1, nm: "Ben", lg: [{ k: 0, i: 0, o: 1, at: T0 - 5e5 }], ans: {}, at: T0 - 5e5 },
        // the test: Ava answered on the embedded one, not turned in, then opened the full tab
        ["asg/" + TCODE + "/p/" + EMB]: { per: PER, ni: 0, nm: "Ava", lg: [], ans: { 0: { i: 0, y: "7", at: T0 - 3e5 } }, at: T0 - 3e5 },
        ["asg/" + TCODE + "/p/" + FULL]: { per: PER, ni: 0, nm: "Ava", lg: [], ans: {}, at: T0 - 1e4 },
        ...(o.extra || {}),
    };
    const store = fakeStore(docs);
    const hub = makeHub(store, { now: () => T0, approved: async () => false, scoring: async () => ({ C, E, CY }) });
    const ask = (uid, code) => hub({ op: "carry", code }, { uid, token: { firebase: { sign_in_provider: "anonymous" } } });
    return { store, ask };
}
const get = (w, p) => w.store.docs.get(p) || null;
/** What the teacher's page writes for one Chromebook (carrySend in js/assignPage.js). */
function pageWould(w, code, dev) {
    const ent = [...w.store.docs.entries()].filter(([p]) => p.startsWith("asg/" + code + "/p/")).map(([p, data]) => ({ id: p.split("/").pop(), data }));
    const r = C.joinEntries(ent, NAMES).find((x) => x.ids.includes(dev));
    const mine = ent.filter((e) => r.ids.includes(e.id)), de = mine.find((e) => e.id === dev);
    const sk = de && Number.isInteger(de.data.sni) ? de.data.per + "|#" + de.data.sni : r.key;
    return Object.assign({ key: sk }, CY.carryFor(mine, dev, (x) => get(w, "asg/" + code + "/w/" + x)));
}
const noAt = (x) => { const y = Object.assign({}, x); delete y.at; return JSON.parse(JSON.stringify(y)); };

{   // the full tab asks: it gets exactly the page's copy, the teacher's note stays
    const w = world(), out = await w.ask(FULL, FCODE), f = get(w, "asg/" + FCODE + "/f/" + FULL);
    assert.deepEqual(out, { st: "ok", n: 1, sent: 1 });
    assert.deepEqual(noAt(f.cy), noAt(pageWould(w, FCODE, FULL)));
    assert.equal(f.cy.lg.length, 3); assert.equal(f.cy.ans.why0.y, "I forgot the negative"); assert.equal(f.cy.w.length, 1); assert.equal(f.cy.at, T0);
    assert.deepEqual(f.m, { 0: "Check your signs" });
    ok("full tab gets the embedded copy's tries, saved answer and board work, same as the teacher's page; notes kept");
    // her page reads it: the key matches the one do.js checks (per|#ni), and the tries add up there
    assert.equal(f.cy.key, PER + "|#0");
    assert.equal(CY.withCarry([], f.cy).length, 3);
    ok("the copy's key is the one her page checks, and her page adds the tries");
    // asking again with nothing new writes nothing
    const before = JSON.stringify(f), out2 = await w.ask(FULL, FCODE);
    assert.deepEqual(out2, { st: "ok", n: 1, sent: 0 }); assert.equal(JSON.stringify(get(w, "asg/" + FCODE + "/f/" + FULL)), before);
    ok("a second ask with nothing new writes nothing");
    // new work on the embedded one: the next ask sends it
    await w.store.merge("asg/" + FCODE + "/p/" + EMB, { lg: lgA.concat([{ k: 2, i: 0, o: 1, at: T0 - 1e3 }]) });
    assert.equal((await w.ask(FULL, FCODE)).sent, 1); assert.equal(get(w, "asg/" + FCODE + "/f/" + FULL).cy.lg.length, 4);
    ok("new work on the other Chromebook goes across on the next ask");
    // only the asking Chromebook gets a write
    assert.equal(get(w, "asg/" + FCODE + "/f/" + EMB), null);
    ok("nothing is written to the Chromebook that did not ask");
}
{   // the embedded one asks back: it gets the full tab's (empty) work, never Ben's
    const w = world({ extra: { ["asg/" + FCODE + "/p/" + FULL]: { per: PER, ni: 0, nm: "Ava", lg: [{ k: 0, i: 2, o: 1, at: T0 - 2e4 }], ans: {}, at: T0 - 2e4 } } });
    await w.ask(EMB, FCODE); const cy = get(w, "asg/" + FCODE + "/f/" + EMB).cy;
    assert.deepEqual(noAt(cy), noAt(pageWould(w, FCODE, EMB))); assert.equal(cy.lg.length, 1);
    ok("each way round: the embedded one gets the full tab's work");
}
{
    const THIRD = "avaThirdCB003", path = "asg/" + FCODE + "/f/";
    const w = world({ extra: {
        ["asg/" + FCODE + "/p/" + THIRD]: { per: PER, ni: 0, nm: "Ava", lg: [], ans: {}, at: T0 },
        [path + EMB]: { m: { 0: { t: "Older", at: 10 }, 1: { t: "Copied", at: 20 } }, sb: { 0: { t: "Show work", at: 10 }, 1: { t: "Older", at: 10 } } },
        [path + THIRD]: { m: { 0: { t: "Newer", at: 30 } }, sb: { 0: { t: "Taken back", at: 30, off: 1 }, 1: { t: "Redo", at: 20 } } },
        [path + FULL]: { m: { 0: { t: "Local newest", at: 40 }, 2: { t: "Keep", at: 40 } }, sb: { 1: { t: "Local newest", at: 40 } }, ck: { keep: 1 } },
        [path + BEN]: { m: { 3: { t: "Another student", at: 50 } } },
    } });
    const merge = w.store.merge;
    w.store.merge = async (p, data) => {
        const old = get(w, p) || {}, patch = Object.assign({}, data);
        ["m", "sb"].forEach((k) => { if (patch[k]) patch[k] = Object.assign({}, old[k], patch[k]); });
        await merge(p, patch);
    };
    assert.equal((await w.ask(FULL, FCODE)).sent, 1);
    const f = get(w, path + FULL);
    assert.deepEqual(f.m, { 0: { t: "Local newest", at: 40 }, 1: { t: "Copied", at: 20 }, 2: { t: "Keep", at: 40 } });
    assert.deepEqual(f.sb, { 0: { t: "Taken back", at: 30, off: 1 }, 1: { t: "Local newest", at: 40 } });
    assert.deepEqual(f.ck, { keep: 1 });
    assert.equal((await w.ask(FULL, FCODE)).sent, 0);
    await w.store.merge(path + EMB, { sb: { 2: { t: "New send-back", at: 50 } } });
    assert.equal((await w.ask(FULL, FCODE)).sent, 1);
    assert.deepEqual(get(w, path + FULL).sb[2], { t: "New send-back", at: 50, off: 0 });
    ok("feedback uses newest per question, preserves local fields and other students, propagates take-backs and avoids unchanged writes");
}
{   // Ben has one Chromebook: nothing to copy, nothing written
    const w = world(), out = await w.ask(BEN, FCODE);
    assert.deepEqual(out, { st: "one" }); assert.equal(get(w, "asg/" + FCODE + "/f/" + BEN), null);
    ok("one Chromebook: nothing written");
}
{   // a quiz/test carries too (Dec 16 rule): her saved answer on the embedded one shows in the full tab
    const w = world(), out = await w.ask(FULL, TCODE), cy = get(w, "asg/" + TCODE + "/f/" + FULL).cy;
    assert.equal(out.st, "ok"); assert.deepEqual(noAt(cy), noAt(pageWould(w, TCODE, FULL))); assert.equal(cy.ans[0].y, "7"); assert.equal(cy.done, undefined);
    ok("test: saved answers carry; not turned in, so no done");
}
{   // closed, practice, no name, bad code, not signed in
    const w = world({ status: "closed" });
    assert.deepEqual(await w.ask(FULL, FCODE), { st: "closed" });
    assert.deepEqual(await w.ask(FULL, "777777"), { st: "nocode" });
    assert.deepEqual(await w.ask("strangerGuest1", TCODE), { st: "noname" });
    assert.deepEqual(await w.ask(FULL, "12"), { st: "nocode" });
    await assert.rejects(() => w.ask("", FCODE));
    ok("closed, practice, no name picked, bad code and no sign-in are refused, nothing written");
    assert.equal([...w.store.docs.keys()].filter((p) => /\/f\//.test(p)).length, 1);   // only the teacher's note from the seed
}
console.log("carry server: " + n + " checks passed");
