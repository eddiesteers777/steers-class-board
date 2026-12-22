// A student keeps their record when the class list changes: the page's rules (js/rosterCare.js) and the server's move
// (functions-hub/rosterMove.js) together, on a pretend database. Made-up names only.  node tools/rosters/care.test.mjs
import assert from "node:assert/strict";
import * as R from "../../js/rosterCare.js";
import * as K from "../../functions-hub/core.js";
import { kidKey } from "../../js/profileCore.js";
import { makeHub, HubError } from "../../functions-hub/hub.js";
import { T, fakeStore, UID } from "../hub/fixture.mjs";
let n = 0; const ok = (m) => console.log("ok " + ++n + " - " + m);
const teacher = { uid: UID, token: { email: "t@x.org", email_verified: true, firebase: { sign_in_provider: "google.com" } } };
const ROS = "teacher/" + UID + "/rosters/all", prof = (p) => "teacher/" + UID + "/profiles/" + p;

/** A small site: a class list, links, and students who have signed in and earned things. */
async function site(periods) {
    const store = fakeStore({ [ROS]: { periods, at: 5 } }); let t = T;
    const hub = makeHub(store, { now: () => t, approved: async () => true });
    const links = (await hub({ op: "tLinks", pers: Object.keys(periods).map((p) => [p, "8th"]) }, teacher)).links, sess = {};
    const S = { store, hub, links, sess, tick: (ms) => { t += ms; }, periods: () => store.docs.get(ROS).periods,
        async join(per, nm, code, give, xp) {
            const r = await hub({ op: "enter", k: links[per], nm, code, again: code }); assert.ok(r.s, JSON.stringify(r)); sess[per + nm] = r.s;
            await hub({ op: "work", s: r.s }); if (give) await hub({ op: "tGive", per, nms: [nm], n: give, why: "Bonus" }, teacher);
            if (xp) { const d = store.docs.get(prof(per)) || { v: 1, per, kids: {} }; d.kids[K.kidKey(nm)] = { nm, xp, g: 3, ld: "2026-12-01", t: {} }; store.docs.set(prof(per), d); }
            return r.s;
        },
        async sees(per, nm, code) { const r = await hub({ op: "enter", k: links[per], nm, code }); if (!r.s) return r; const w = await hub({ op: "work", s: r.s }); return { tk: w.tk.n, xp: w.me ? w.me.xp : 0, nm: w.nm }; },
        /** What Save rosters does. pick(question) gives the teacher's answer; name(issue) a typed name. */
        async save(after, { pick = (q) => q.pick, name } = {}) {
            const before = S.periods(), at = store.docs.get(ROS).at; let cur = JSON.parse(JSON.stringify(after));
            for (const x of R.issuesOf(before, cur)) { const v = name ? name(x) : R.suggestName(before, cur, x); assert.equal(R.tryName(before, cur, x, v), null, v); cur[x.per][x.i] = v; }
            assert.deepEqual(R.issuesOf(before, cur), []);
            const adds = R.planRoster(before, cur).added.map((r) => ({ per: r.per, nm: r.nm })), found = {};
            if (adds.length) (await hub({ op: "tRosterCheck", adds }, teacher)).found.forEach((f) => { found[f.per + "|" + f.nm] = f.c; });
            const qs = R.questionsOf(before, cur, found), picks = Object.fromEntries(qs.map((q) => [q.id, pick(q)]));
            qs.forEach((q) => assert.ok(q.opts.some((o) => o.v === picks[q.id]), "answered: " + JSON.stringify(q)));
            assert.equal(R.doublePick(qs, picks), "");
            const m = R.movesOf(before, cur, qs, picks, found); let r = null;
            if (m.moves.length || m.fresh.length) { r = await hub({ op: "tRoster", at, periods: cur, moves: m.moves, fresh: m.fresh }, teacher); assert.ok(r.ok, JSON.stringify(r)); }
            else store.docs.set(ROS, { periods: cur, at: at + 1 });
            S.tick(61e3);   // past the server's one-minute copy of the class list
            return { qs, m, r, cur, names: (p) => K.rosterNames(cur, p) };
        } };
    return S;
}
const pickIs = (re) => (q) => { const o = q.opts.find((x) => re.test(x.t)); assert.ok(o, JSON.stringify(q.opts)); return o.v; };

/* ---------- what went wrong before (the plain save), so the fix is measured against it ---------- */
{
    const S = await site({ "1st": ["Ava R.", "Ben L."] }); await S.join("1st", "Ava R.", "2580", 25, 300);
    S.store.docs.set(ROS, { periods: { "1st": ["Ava R.", "Ava R.", "Ben L."] }, at: 6 }); S.tick(61e3);
    const names = K.rosterNames(S.periods(), "1st");
    assert.deepEqual(names, ["Ava R..", "Ava R.. 2", "Ben L."]);
    assert.deepEqual(await S.sees("1st", names[0], "2580"), { tk: 35, xp: 300, nm: "Ava R.." }); ok("before: whoever is higher on the list gets the first Ava's tokens and XP");
    const F = await site({ "1st": ["Ava Reed"] }); await F.join("1st", "Ava R.", "2580", 25, 300);
    F.store.docs.set(ROS, { periods: { "1st": ["Ava Reed", "Ava Ross"] }, at: 6 }); F.tick(61e3);
    assert.equal((await F.hub({ op: "who", k: F.links["1st"], nm: "Ava Re." })).state, "new"); ok("before: with full names, the first Ava starts over at nothing");
    F.store.docs.set(ROS, { periods: { "1st": ["Ava Ross"] }, at: 7 }); F.tick(61e3);
    assert.deepEqual(await F.sees("1st", "Ava R.", "2580"), { tk: 35, xp: 300, nm: "Ava R." }); ok("before: when the first Ava leaves, the second lands on her old record");
}
/* ---------- a second student with the same name ---------- */
for (const [what, before, line, stays] of [["initials", ["Ava R.", "Ben L."], "Ava R.", "Ava R."], ["full names", ["Ava Reed", "Ben Lee"], "Ava Ross", "Ava R."], ["first names", ["Ava", "Ben"], "Ava", "Ava"]]) for (const top of [0, 1]) {
    const S = await site({ "1st": before }); const s0 = await S.join("1st", stays, "2580", 25, 300);
    const r = await S.save({ "1st": top ? [line].concat(before) : before.concat([line]) });
    const nm = r.names("1st"); assert.ok(nm.includes(stays)); assert.equal(new Set(nm.map(K.kidKey)).size, 3);
    const other = nm.find((x) => x !== stays && /^Ava/.test(x));
    assert.equal((await S.hub({ op: "work", s: s0 })).tk.n, 35); assert.equal((await S.hub({ op: "who", k: S.links["1st"], nm: other })).state, "new");
    await S.join("1st", other, "9021"); assert.equal((await S.sees("1st", other, "9021")).tk, 10); assert.deepEqual(await S.sees("1st", stays, "2580"), { tk: 35, xp: 300, nm: stays });
}
ok("a new student with the same name gets a name of their own; the first keeps everything (initials, full names, first names; above or below)");
{
    const b = { "1st": ["Ava R."] }, a = { "1st": ["Ava R.", "Ava Ro."] }, [x] = R.issuesOf(b, a);
    assert.equal(x.why, "change"); assert.equal(x.other, "Ava R."); assert.equal(R.tryName(b, a, x, "Ava r").why, "same"); assert.equal(R.tryName(b, a, x, "").why, "short"); assert.equal(R.tryName(b, a, x, "Avie"), null);
    assert.deepEqual(R.issuesOf({}, { "1st": ["Ava Reed", "Ava Ross", "Ben Lee"] }), []); assert.equal(R.issuesOf({}, { "1st": ["Ava", "Ava"] }).length, 1);
    ok("the name box refuses a name that would change a classmate's; a brand-new list with last names isn't stopped");
}
/* ---------- someone leaves ---------- */
{
    const S = await site({ "1st": ["Ava Reed", "Ava Ross", "Ben Lee"] }); await S.join("1st", "Ava Re.", "2580", 25, 300); const s2 = await S.join("1st", "Ava Ro.", "9021", 5, 50);
    const r = await S.save({ "1st": ["Ava Ross", "Ben Lee"] }); assert.equal(r.qs.length, 0); assert.equal(r.r.moved, 1);
    assert.deepEqual(await S.sees("1st", "Ava R.", "9021"), { tk: 15, xp: 50, nm: "Ava R." }); ok("a classmate leaves and the name gets shorter: the one still here keeps their own record");
    const w = await S.hub({ op: "work", s: s2 }); assert.equal(w.nm, "Ava R."); ok("and stays signed in, under the new name");
    // she comes back
    const back = await S.save({ "1st": ["Ava Reed", "Ava Ross", "Ben Lee"] }, { pick: pickIs(/^Ava Re\., back in class/) });
    const nm = back.names("1st")[0]; assert.deepEqual(await S.sees("1st", nm, "2580"), { tk: 35, xp: 300, nm }); assert.deepEqual(await S.sees("1st", "Ava R.", "9021"), { tk: 15, xp: 50, nm: "Ava R." });
    ok("she comes back later: the page finds her old record and she gets it back; nobody else changes");
}
/* ---------- leaves, then a new student with the same name ---------- */
{
    const S = await site({ "1st": ["Ava R.", "Ben L."] }); const s0 = await S.join("1st", "Ava R.", "2580", 25, 300);
    S.store.docs.set("teacher/" + UID + "/asg/index", { list: [{ id: "a", code: "111111", status: "open", type: "practice", periods: ["1st"], title: "P" }] });
    S.store.docs.set("asg/111111", { owner: UID, title: "P", type: "practice", status: "open", names: { "1st": ["Ava R.", "Ben L."] }, opts: { need: 1 }, skills: [{ need: 1, pool: [{ q: "1" }] }] });
    S.store.docs.set("asg/111111/p/g1", { per: "1st", nm: "Ava R.", ni: 0, at: T, lg: [{ k: 0, i: 0, o: 1 }] });
    await S.save({ "1st": ["Ben L."] }); assert.equal(S.store.docs.has("hubKids/" + K.kidDocId(UID, "1st", "Ava R.")), true);
    const r = await S.save({ "1st": ["Ben L.", "Ava R."] }, { pick: () => "new" }); assert.equal(r.qs.length, 1); assert.equal(r.qs[0].pick, "", "the teacher has to say"); assert.equal(r.r.kept, 1);
    assert.equal((await S.hub({ op: "who", k: S.links["1st"], nm: "Ava R." })).state, "new");
    await S.join("1st", "Ava R.", "9021"); assert.deepEqual(await S.sees("1st", "Ava R.", "9021"), { tk: 10, xp: 0, nm: "Ava R." });
    const w = await S.hub({ op: "work", s: S.sess["1stAva R."] }); assert.equal(w.items[0].st, "new");
    await assert.rejects(S.hub({ op: "work", s: s0 }), HubError);
    ok("a new student with a name that left starts clean: no old code, tokens, XP or finished work, and the old sign-in is off");
    const left = [...S.store.docs].filter(([k]) => k.startsWith("hubLeft/")); assert.equal(left.length, 1); assert.equal(left[0][1].kid.xp, 300); assert.equal(left[0][1].hub.tk.e, 35);
    const b = await S.save({ "1st": ["Ben L.", "Ava R.", "Ava Reed"] }, { pick: (q) => q.opts.find((o) => o.v.startsWith("l|")).v });
    const nm = b.names("1st")[2]; assert.deepEqual(await S.sees("1st", nm, "2580"), { tk: 35, xp: 300, nm }); assert.equal([...S.store.docs.keys()].some((k) => k.startsWith("hubLeft/")), false);
    assert.deepEqual(await S.sees("1st", "Ava R.", "9021"), { tk: 10, xp: 0, nm: "Ava R." });
    ok("the record that was put away can be given back");
}
/* ---------- a new name, a new period, a trade ---------- */
{
    const S = await site({ "1st": ["Layla S.", "Ben L."], "2nd": ["Cy D."] }); const s = await S.join("1st", "Layla S.", "2580", 25, 300);
    S.store.docs.set("teacher/" + UID + "/hubPaths/1st", { at: 1, kids: { "Layla S.": { x: 1 } } });
    S.store.docs.set("teacher/" + UID + "/asg/index", { list: [{ id: "a", code: "111111", status: "open", type: "practice", periods: ["1st"], title: "P" }] });
    S.store.docs.set("asg/111111", { owner: UID, title: "P", type: "practice", status: "open", names: { "1st": ["Lay", "Ben L."] }, opts: { need: 1 }, skills: [{ need: 1, pool: [{ q: "1" }] }] });
    S.store.docs.set("asg/111111/p/g1", { per: "1st", nm: "Layla S.", ni: 0, at: T, lg: [{ k: 0, i: 0, o: 1 }] });
    const r = await S.save({ "1st": ["Lay", "Ben L."], "2nd": ["Cy D."] }, { pick: pickIs(/^Layla S\., with a new name/) }); assert.equal(r.qs[0].pick, "");
    const w = await S.hub({ op: "work", s }); assert.equal(w.nm, "Lay"); assert.equal(w.tk.n, 35); assert.equal(w.me.xp, 300); assert.equal(w.items[0].st, "done");
    assert.deepEqual(S.store.docs.get("teacher/" + UID + "/hubPaths/1st").kids, { Lay: { x: 1 } });
    ok("a renamed student keeps code, tokens, XP and steps, stays signed in, and work done under the old name still shows as done");
    await S.save({ "1st": ["Ben L."], "2nd": ["Cy D.", "Lay"] }); assert.deepEqual(await S.sees("2nd", "Lay", "2580"), { tk: 35, xp: 300, nm: "Lay" });
    assert.equal(S.store.docs.get(prof("1st")).kids.lay, undefined); await assert.rejects(S.hub({ op: "work", s }), HubError); ok("a move to another period takes everything along (sign in on that period's link)");
    await S.save({ "1st": ["Ben L."], "2nd": ["Cy D."] }); const b = await S.save({ "1st": ["Ben L.", "Lay"], "2nd": ["Cy D."] }, { pick: pickIs(/^Lay, back in class \(was in 2nd period/) });
    assert.equal(b.r.moved, 1); assert.deepEqual(await S.sees("1st", "Lay", "2580"), { tk: 35, xp: 300, nm: "Lay" }); ok("also when the two lists are saved on different days");
}
{
    const S = await site({ "1st": ["Ana A.", "Bo B."] }); await S.join("1st", "Ana A.", "2580", 25, 300); await S.join("1st", "Bo B.", "9021", 5, 50);
    const r = await S.hub({ op: "tRoster", at: 5, periods: { "1st": ["Bo B.", "Ana A."] }, moves: [{ f: { per: "1st", nm: "Ana A." }, t: { per: "1st", nm: "Bo B." } }, { f: { per: "1st", nm: "Bo B." }, t: { per: "1st", nm: "Ana A." } }], fresh: [] }, teacher);
    assert.equal(r.kept, 0); S.tick(61e3); assert.deepEqual(await S.sees("1st", "Bo B.", "2580"), { tk: 35, xp: 300, nm: "Bo B." }); assert.deepEqual(await S.sees("1st", "Ana A.", "9021"), { tk: 15, xp: 50, nm: "Ana A." });
    ok("two students can trade names and neither record is lost");
}
{   // "Ava" and "Ava" saved long ago, then one is taken off
    const S = await site({ "1st": ["Ava", "Ava", "Ben"] }); await S.join("1st", "Ava", "2580", 25); await S.join("1st", "Ava 2", "9021", 5);
    const r = await S.save({ "1st": ["Ava", "Ben"] }, { pick: pickIs(/^Was Ava 2$/) }); assert.equal(r.qs[0].pick, ""); assert.deepEqual(await S.sees("1st", "Ava", "9021"), { tk: 15, xp: 0, nm: "Ava" }); ok("two identical names from before and one goes: the page asks which one is still here");
}
/* ---------- names in other alphabets ---------- */
{
    ["Ava R.", "Zoë B.", "D'Andre", "Ana-María O.", "Weiß", "José", "!!", "Ōta K."].forEach((x) => { assert.equal(K.kidKey(x), K.oldKidKey(x), x); assert.equal(kidKey(x), K.kidKey(x)); });
    ["Иван", "Анна", "王 芳", "محمد", "Hạnh"].forEach((x) => { assert.notEqual(K.kidKey(x), ""); assert.equal(kidKey(x), K.kidKey(x)); });
    assert.notEqual(K.kidKey("Иван"), K.kidKey("Анна"));
    const S = await site({ "1st": ["Иван", "Анна", "Ben"] }), h = K.kidDocId(UID, "1st", "Ben"), old = "hubKids/" + UID + "_1st_";
    await S.join("1st", "Ben", "2580"); S.store.docs.set(old, Object.assign({}, S.store.docs.get("hubKids/" + h), { nm: "Иван" }));   // the one record they all shared
    assert.equal((await S.hub({ op: "who", k: S.links["1st"], nm: "Анна" })).state, "new"); assert.equal((await S.sees("1st", "Иван", "2580")).tk, 10); assert.equal(S.store.docs.has(old), false);
    await S.join("1st", "Анна", "9021", 5); assert.equal((await S.sees("1st", "Анна", "9021")).tk, 15); assert.equal((await S.sees("1st", "Иван", "2580")).tk, 10);
    ok("names in other alphabets each get their own record; the old shared one goes to the student whose name is on it. Latin names keep the same key");
}
/* ---------- first names switch, bad asks, cost ---------- */
{
    const S = await site({ "1st": ["Ava", "Ben"] });
    S.store.docs.set("hubKids/" + UID + "_1st_ava-r", { uid: UID, per: "1st", nm: "Ava R.", h: "x", s: "y", gen: 3, tk: { t0: 1, e: 60, s: 0 } });
    S.store.docs.set("hubSess/a", { uid: UID, per: "1st", nm: "Ava R.", kid: UID + "_1st_ava-r", gen: 3, exp: T + 1e9 });
    await S.hub({ op: "tRename", moves: [{ f: { per: "1st", nm: "Ava R." }, t: { per: "1st", nm: "Ava" } }] }, teacher); const f = await S.hub({ op: "tForget" }, teacher);
    assert.deepEqual([f.kids, f.sess], [0, 0]); const k = S.store.docs.get("hubKids/" + UID + "_1st_ava"); assert.equal(k.tk.e, 60); assert.equal(JSON.stringify(k).includes("Ava R."), false); assert.equal(S.store.docs.get("hubSess/a").nm, "Ava");
    ok("the first-names switch carries codes and tokens over, and keeps no old name");
}
{
    const S = await site({ "1st": ["Ava R."] }), ask = (d) => S.hub(Object.assign({ op: "tRoster", at: 5, periods: { "1st": ["Ava R.", "Bo B."] }, moves: [], fresh: [] }, d), teacher), snap = JSON.stringify([...S.store.docs]);
    assert.deepEqual(await ask({ at: 4 }), { stale: 1 });
    for (const d of [{ periods: null }, { periods: { "1st": [3] } }, { moves: [{ f: { per: "1st", nm: "Ava R." }, t: { per: "1st", nm: "Nobody" } }] }, { moves: [1] }, { fresh: [{ per: "1st", nm: "Bo B." }, { per: "1st", nm: "Bo B." }] }, { moves: [{ f: { left: "a/b" }, t: { per: "1st", nm: "Bo B." } }] }]) await assert.rejects(ask(d), HubError, JSON.stringify(d));
    for (const op of ["tRoster", "tRosterCheck", "tRename"]) await assert.rejects(S.hub({ op }, null), HubError);
    assert.equal(JSON.stringify([...S.store.docs]), snap); ok("a list changed on another screen, a bad request or no teacher sign-in changes nothing");
    S.store.docs.set("hubLeft/other", { uid: "someoneElse99", per: "1st", nm: "Bo B.", at: 1, hub: { h: "x" }, kid: null });
    await ask({ moves: [{ f: { left: "other" }, t: { per: "1st", nm: "Bo B." } }] }); assert.equal(S.store.docs.has("hubLeft/other"), true); assert.equal(S.store.docs.has("hubKids/" + UID + "_1st_bo-b"), false); ok("another teacher's records can't be reached");
}
{
    const many = Array.from({ length: 28 }, (_, i) => "Kid" + String.fromCharCode(65 + i % 26) + (i > 25 ? "x" : "") + " Z."), S = await site({ "1st": many });
    for (const nm of many) await S.join("1st", nm, "2580", 3, 20);
    const r = await S.save({ "1st": many.slice().reverse().concat(["New K."]) }); assert.equal(r.r, null); ok("adding a student or changing the order is still one save");
    const x = await S.save({ "1st": S.periods()["1st"].map((l) => (l === "KidA Z." ? "Kit" : l)) }, { pick: pickIs(/KidA Z\., with a new name/) }); assert.ok(x.r.moved === 1 && S.store.writes.length <= 6, String(S.store.writes.length)); ok("one renamed student in a class of 29: " + S.store.writes.length + " saves, once");
    const y = await S.save({ "1st": Array.from({ length: 25 }, (_, i) => "Pat" + String.fromCharCode(65 + i) + " Q.") }); assert.equal(y.qs.length, 0); ok("a whole new class list asks nothing when no name is like an old one");
}
console.log("1.." + n);
