// Game work (Dec 25 2026, QUEUE 391): which games fit which standards, checked against the games' own question makers, and the real server code with a pretend
// database: give, change, take back, count, and who is done. Run: node tools/hub/share-scoring.mjs && node tools/hub/game-work.test.mjs
import assert from "node:assert/strict";
import * as G from "../../js/gameWork.js"; import * as Fresh from "../../js/freshAll.js"; import { withBank } from "../../js/gameBank.js"; import * as Arc from "../../js/arcadeCore.js"; import { SOLO } from "../../js/soloGames.js"; import { makeQs } from "../../js/soloQs.js"; import { newClimb } from "../../js/climbCore.js";
import * as Slip from "../../js/slipCore.js"; import { DIVE_STDS } from "../../js/diveStds.js"; import * as Park from "../../js/parkMath.js"; import { STANDARDS } from "../../data/standards.js";
import { makeHub } from "../../functions-hub/hub.js"; import * as K from "../../functions-hub/core.js"; import { fakeStore, UID, T, seed } from "./fixture.mjs";
const Bank = withBank(Fresh, (await Promise.all(["g7", "g8", "alg1"].map((f) => import("../../data/stdbank/" + f + ".js")))).flatMap((m) => m.default.items));   // what the games are handed (js/gameBank.js)
let n = 0; const ok = async (name, fn) => { await fn(); n++; console.log("ok " + n + " - " + name); };
const ALL = [...new Set(["7th", "8th", "8th-acc"].flatMap((c) => STANDARDS[c].standards.map((s) => s.code)))], FREE = ["mast", "cove", "stead", "glass", "four", "chess", "checkers", "eights"];

await ok("the list has every game the server counts rounds for, and every class game played alone, by the name on its machine", () => {
    assert.deepEqual([...G.IDS].sort(), [...K.ARCADE.games.filter((g) => g !== "path"), "blitz"].sort()); for (const g in SOLO) assert.equal(G.GAMES[g].t, SOLO[g].t, g);
    for (const g of G.IDS) { assert.ok(!!G.GAMES[g].on !== !!G.GAMES[g].none, g); if (G.GAMES[g].on) { const more = ["golf", "bridge", "drop", "merge", "grid"].includes(g); assert.ok(K.LOGGED.includes(g) || (more && K.cleanRuns([{ g, p: "std", n: 1, r: 1, q: [["8.9", 1, 1]] }])[0].q.length === 1), g + " says which standard each answer was on"); assert.equal(G.GAMES[g].any === true, ["climb", "depth", "drop", "merge", "grid"].includes(g) || FREE.includes(g), g); } }
});
await ok("thirteen games ask any standard there is: each is asked for a whole game on that one standard, and every question is on it", () => {
    for (const c of ALL) {
        const has = Bank.templatesFor(c).length > 0, Q = makeQs({ now: [c], old: [], cl: {}, bank: Bank, seed: 7, n: 24 }), C = newClimb({ now: [c], old: [], cl: {}, bank: Bank, seed: 7, len: 10 }); assert.equal(!!Q, has, c); assert.equal(!!C, has, c + " climb");
        assert.ok(has, c); for (const g of ["climb", ...FREE, "drop", "merge", "grid"]) assert.equal(G.fits(g, c), has, g + " " + c); if (!Q) continue; assert.equal(Q.qs.length, 24, c); for (let i = 0; i < 24; i++) { assert.equal(Q.mark(i, true, "2026-12-25")[0], c); assert.ok(Q.next(i), c); }
    }
});
await ok("Depth Finder, Spot the Slip, the park's games and Bank Shot each fit just the standards they have problems for", () => {
    for (const c of ALL) {
        assert.equal(G.fits("depth", c), DIVE_STDS.includes(c), "depth " + c); assert.equal(G.fits("slip", c), Slip.templatesFor(c).length > 0, "slip " + c);
        for (const g in SOLO) { if (!SOLO[g].only) continue; const b = SOLO[g].built(Park, { now: [c], old: [] }); assert.equal(G.fits(g, c), !!b, g + " " + c); if (b) assert.deepEqual([...new Set(b.std)], [c], g + " asks only " + c); }
    }
    for (const g of G.IDS) if (G.GAMES[g].on) for (const c of G.GAMES[g].on) assert.ok(ALL.includes(c), g + " " + c + " is on the state's list");
});
await ok("every standard in all three classes has the thirteen games that take any (step 1 had 20 of 22, 28 of 30 and 47 of 71)", () => {
    const many = (c) => STANDARDS[c].standards.filter((s) => G.gamesFor(s.code).any.length === 13).length; assert.deepEqual([many("7th"), many("8th"), many("8th-acc")], [22, 30, 71]);
    const x = G.gamesFor("8.16"); assert.deepEqual(x.made, ["slip", "pace"]); assert.equal(x.any.length, 13); assert.equal(x.no.length, 14); assert.deepEqual(G.gamesFor("8.9").made, ["slip", "golf"]); assert.deepEqual(G.gamesFor("8.11").made, ["slip", "bridge"]); assert.deepEqual(G.gamesFor("7.9").made, ["slip", "bridge"]); assert.equal(G.whyNot("golf"), "only 8.9"); assert.equal(G.whyNot("hoop"), "only 8.27, 8.28"); assert.equal(G.whyNot("blitz"), "facts, not a standard");
});
await ok("Slope Golf and Balance Bridge on one standard: 7.9 has px + q = r and p(x + q) = r and never x on both sides; 8.11 has parentheses, then x on both sides; every answer solves its equation", () => {
    assert.deepEqual(Arc.GOLF_STDS, G.GAMES.golf.on); assert.deepEqual(Arc.BRIDGE_STDS, G.GAMES.bridge.on);
    for (let seed = 1; seed <= 300; seed++) for (const s of Arc.BRIDGE_STDS) { const rand = Arc.rng(seed), seen = { p: 0, both: 0, two: 0 }; for (let i = 0; i < Arc.ROUND; i++) { const { eq, lvl } = Arc.bridgeFor(s, i, rand); assert.equal(Arc.sideValue(eq.L, eq.x), Arc.sideValue(eq.R, eq.x)); assert.ok([1, 2].includes(lvl)); const other = [-7, 13].map((x) => Arc.sideValue(eq.L, x) - Arc.sideValue(eq.R, x)); assert.notEqual(other[0], other[1], "one answer only"); seen[eq.L.p ? "p" : eq.R.a ? "both" : "two"]++; if (!eq.L.p && !eq.R.a) assert.ok(Math.abs(eq.L.a) > 1 && eq.L.b, "two steps"); } assert.deepEqual(seen, s === "7.9" ? { p: 3, both: 0, two: 6 } : { p: 3, both: 6, two: 0 }); }
    const r = Arc.roundResult("golf", [{ ok: true, tries: 1, lvl: 1 }, { ok: true, tries: 2, lvl: 1 }, { ok: false, tries: 3, lvl: 2 }], "8.9"); assert.deepEqual(r.q, [["8.9", 1, 1], ["8.9", 1, 0], ["8.9", 2, 0]]); assert.equal(r.hi, 2); assert.equal(Arc.roundResult("golf", [], "").q, undefined);
});
await ok("the server takes those rounds by standard, keeps XP and bests as they were, and drops a board round that says it was on a standard but has no answers", () => {
    const q = [["Alg I.25", 1, 1], ["Alg I.25", 2, 0], ["Alg I.25", 2, 1]], run = K.cleanRuns([{ g: "drop", p: "std", w: "work01", n: 99, r: 99, st: 9, hi: 99, bt: 4, q }, { g: "merge", p: "std", n: 5, r: 5, st: 5, hi: 5, bt: 3 }, { g: "grid", p: "golf", n: 5, r: 4, st: 3, hi: 5, bt: 6, q }, { g: "golf", w: "work01", n: 3, r: 3, st: 3, hi: 3, q: [["8.9", 1, 1], ["8.9", 1, 0], ["8.9", 2, 0]] }, { g: "golf", n: 9, r: 9, st: 9, hi: 9 }]);
    assert.deepEqual(run, [{ g: "drop", p: "std", bt: 4, n: 3, r: 2, st: 2, hi: 3, q, w: "work01" }, { g: "grid", p: "golf", n: 5, r: 4, st: 3, hi: 5, bt: 6 }, { g: "golf", n: 3, r: 1, st: 1, hi: 3, q: [["8.9", 1, 1], ["8.9", 1, 0], ["8.9", 2, 0]], w: "work01" }, { g: "golf", n: 9, r: 9, st: 9, hi: 9 }]);
    const x = K.arcadeApply({ nm: "Avery" }, run.slice(0, 1), "2026-12-25", "batch12345", [], null, "2026-12-25"); assert.equal(x.xp, 10, "5 a right answer, as for the other questions"); assert.equal(x.kid.cl["Alg I.25"].n, 3); assert.equal(x.ar.g.drop.bt, 4);
    assert.deepEqual(G.tally({ id: "work01", s: "Alg I.25", gs: ["drop"], n: 10 }, run), { r: 2, n: 3, g: "drop" }); assert.deepEqual(G.tally({ id: "work01", s: "8.9", gs: ["golf"], n: 10 }, run), { r: 1, n: 3, g: "golf" });
});
await ok("a student's count: only marked rounds, only that standard (Depth Finder and Spot the Slip say theirs with a word in front), and it only goes up", () => {
    const w = G.cleanWork({ id: "work01", s: "8.16", gs: ["pace", "hoop", "chess", "junk"], n: 12, lk: "yes", at: 5 }); assert.deepEqual(w, { id: "work01", s: "8.16", gs: ["chess", "pace"], n: 15, lk: false, at: 5 }); assert.equal(G.cleanWork({ id: "work01", s: "9.1", gs: G.IDS, n: 10 }), null); assert.equal(G.cleanWork(null), null);
    const r = (g, q, id = "work01") => ({ g, w: id, q }); assert.deepEqual(G.tally(w, [r("chess", [["8.16", 1, 1], ["8.14", 1, 1], ["8.16", 2, 0]]), r("depth", [["Depth 8.16", 1, 1]]), r("slip", [["Slip 8.16", 1, 1]]), r("chess", [["8.16", 1, 1]], "other1"), { g: "chess", q: [["8.16", 1, 1]] }, r("blitz", [["8.16", 1, 1]])]), { r: 3, n: 4, g: "slip" });
    let x = G.addDone(null, w, [r("chess", [["8.16", 1, 1], ["8.16", 1, 0]])], 9); assert.deepEqual(x, { id: "work01", r: 1, n: 2, g: "chess", at: 9 }); assert.equal(G.addDone(x, w, [r("chess", [["8.14", 1, 1]])], 10), null); x = G.addDone(x, w, [r("pace", [["8.16", 1, 1]])], 11); assert.deepEqual(x, { id: "work01", r: 2, n: 3, g: "pace", at: 11 });
    assert.deepEqual(G.cleanDone(x, { ...w, id: "work02" }), { id: "work02", r: 0, n: 0, g: "", at: 0 }); assert.equal(G.needsHelp(w, { r: 3, n: 8 }), true); assert.equal(G.needsHelp(w, { r: 4, n: 8 }), false); assert.equal(G.needsHelp(w, { r: 1, n: 7 }), false); assert.equal(G.needsHelp(w, { r: 15, n: 40 }), false);
});

/* ---------- with the server ---------- */
let clock = T; const store = fakeStore(JSON.parse(JSON.stringify(seed))), hub = makeHub(store, { now: () => clock, approved: async () => true }), auth = { uid: UID, token: { email: "teacher@x.org", email_verified: true } }, fails = async (p, code, re) => { try { await p; } catch (e) { assert.equal(e.code, code); if (re) assert.match(e.message, re); return; } assert.fail("should have been refused"); };
const links = (await hub({ op: "tLinks", pers: [["1st", "8th", ""], ["5th", "8th", ""]] }, auth)).links, enter = async (k, nm, code) => (await hub({ op: "enter", k, nm, code, again: code })).s, A = await enter(links["1st"], "Ava R.", "2580"), B = await enter(links["1st"], "Ben L.", "1357"), E = await enter(links["5th"], "Eve H.", "4826");
const give = (o) => hub({ op: "tGame", pers: ["1st"], std: "8.16", gs: ["chess", "pace", "bank", "depth", "hoop"], n: 10, lk: true, ...o }, auth), work = async (s) => hub({ op: "work", s }), kid = () => store.docs.get("teacher/" + UID + "/profiles/1st").kids["ava-r"];
let bid = 0; const save = (s, runs) => hub({ op: "arcade", s, id: "batch" + String(++bid).padStart(3, "0"), runs }), round = (g, id, rights, wrongs, std = "8.16") => ({ g, w: id, n: rights + wrongs, r: rights, st: rights, hi: rights, bt: 1, q: [...Array(rights).fill([std, 1, 1]), ...Array(wrongs).fill([std, 1, 0])] });

let id = "";
await ok("only the teacher gives it; a game that can't ask the standard is left out; a class is given, students are told, another class is not", async () => {
    await fails(hub({ op: "tGame", pers: ["1st"], std: "8.16", gs: ["chess"], n: 10, lk: true }), "permission-denied"); await fails(give({ gs: ["hoop"] }), "invalid-argument", /works with it/); await fails(give({ n: 7 }), "invalid-argument"); await fails(give({ lk: undefined }), "invalid-argument"); await fails(give({ pers: [] }), "invalid-argument"); await fails(give({ std: "9.1" }), "invalid-argument");
    assert.equal((await work(A)).gw, null); const r = await give(); id = r.per["1st"].w.id; assert.deepEqual(r.per["1st"], { w: { id, s: "8.16", gs: ["depth", "chess", "pace"], n: 10, lk: true, at: T }, kids: ["Ava R.", "Ben L.", "Cara D."].map((nm) => ({ nm, r: 0, n: 0, g: "", at: 0 })) });
    assert.deepEqual((await work(A)).gw, { id, s: "8.16", gs: ["depth", "chess", "pace"], n: 10, lk: true }); assert.equal((await work(E)).gw, null); assert.equal((await hub({ op: "lobby", k: links["1st"] })).gw.id, id); assert.equal((await hub({ op: "lobby", k: links["5th"] })).gw, null);
});
await ok("rounds count in the Arcade's one save, once each, and the page hears the new count; XP is what it always was", async () => {
    clock += 60e3; const xp = kid().xp, r = await save(A, [round("chess", id, 3, 1), round("depth", id, 2, 0, "Depth 8.16"), round("chess", id, 2, 0, "8.14"), round("golf", id, 4, 0)]); assert.deepEqual(r.me.gw, { id, r: 5, n: 6 }); assert.equal(r.xp, 55); assert.equal(kid().xp, xp + 55); assert.deepEqual(kid().gw, { id, r: 5, n: 6, g: "depth", at: clock }); assert.ok(kid().cl["8.16"].n >= 4);
    bid--; assert.equal((await save(A, [round("chess", id, 3, 1)])).xp, 0); assert.equal(kid().gw.r, 5); await save(A, [round("chess", "someother", 4, 0), { ...round("chess", id, 4, 0), w: undefined }]); assert.equal(kid().gw.r, 5);
    const l = await hub({ op: "tGames", pers: ["1st", "5th"] }, auth); assert.deepEqual(l.per["1st"].kids[0], { nm: "Ava R.", r: 5, n: 6, g: "depth", at: T + 60e3 }); assert.equal(l.per["5th"].w, null); assert.equal(l.per["5th"].kids.length, 2);
});
await ok("changing the games, the number or the switch keeps everyone's count; another standard starts a new one; taking it back clears it and leaves everything they earned", async () => {
    let r = await give({ gs: ["chess"], n: 20, lk: false }); assert.equal(r.per["1st"].w.id, id); assert.equal(r.per["1st"].w.at, T); assert.equal(r.per["1st"].kids[0].r, 5); await save(A, [round("pace", id, 1, 0)]); assert.equal(kid().gw.r, 6, "a round from before the change still counts");
    r = await give({ std: "8.14", gs: ["serve"], pers: ["1st", "5th"] }); const id2 = r.per["1st"].w.id; assert.notEqual(id2, id); assert.equal(r.per["5th"].w.id, id2); assert.equal(r.per["1st"].kids[0].r, 0); await save(A, [round("chess", id, 2, 0)]); assert.equal(kid().gw.id, id, "a round for the last one adds nothing to this one"); assert.equal((await hub({ op: "tGames", pers: ["1st"] }, auth)).per["1st"].kids[0].r, 0);
    const xp = kid().xp; r = await give({ std: null }); assert.equal(r.per["1st"].w, null); assert.equal((await work(A)).gw, null); assert.equal(kid().xp, xp); assert.equal((await work(E)).gw.id, id2); await give({ std: null, pers: ["5th"] });
});
await ok("the same standard again, for a class that finished it: a new count for that class, and the others keep theirs", async () => {
    const a = (await give({ pers: ["1st", "5th"] })).per; await save(A, [round("chess", a["1st"].w.id, 2, 0)]); const b = (await give({ pers: ["1st", "5th"], again: ["1st", "nope"] })).per; assert.notEqual(b["1st"].w.id, a["1st"].w.id); assert.equal(b["1st"].kids[0].r, 0); assert.equal(b["5th"].w.id, a["5th"].w.id); assert.equal((await give({ pers: ["5th"], again: "5th" })).per["5th"].w.id, a["5th"].w.id); await give({ std: null, pers: ["1st", "5th"] });
});
await ok("a game they were given counts with its door closed; any other game there doesn't, and neither does one with a made-up mark", async () => {
    await hub({ op: "tDoors", per: "1st", arc: false, fr: false, pk: false }, auth); clock += 30 * 60e3; id = (await give({ std: "8.22", gs: ["bank", "chess"] })).per["1st"].w.id;
    const r = await save(B, [round("bank", id, 2, 0, "8.22"), round("field", id, 1, 0, "8.22"), round("chess", "madeup1", 5, 0, "8.22"), round("mast", undefined, 5, 0, "8.22")]); assert.deepEqual(r.me.gw, { id, r: 3, n: 3 }); assert.equal(r.xp, 15); assert.equal((await save(B, [round("mast", undefined, 5, 0)])).off, true); assert.equal((await hub({ op: "board", s: B })).off, true);
    await hub({ op: "tDoors", per: "1st", arc: true }, auth);
});
await ok("a copy of the server that hasn't heard about new work looks again before it counts; school hours still hold", async () => {
    clock += 60e3; const other = makeHub(store, { now: () => clock, approved: async () => true }); await other({ op: "work", s: A }); id = (await give({ std: "8.16", gs: ["chess"] })).per["1st"].w.id; clock += 4e3; assert.equal((await other({ op: "arcade", s: A, id: "freshbatch1", runs: [round("chess", id, 1, 0)] })).me.gw.r, 1);
    await hub({ op: "tHours", on: true, s: "00:00", e: "00:01", tz: "UTC", yr: false }, auth); clock += 3600e3; const l = await hub({ op: "tGames", pers: ["1st"] }, auth); assert.equal(l.hrs.on, true); assert.equal(l.hrs.open, false); await fails(save(A, [round("chess", id, 1, 0)]), "failed-precondition"); await hub({ op: "tHours", on: false, s: "08:00", e: "15:30", tz: "UTC", yr: false }, auth);
});
await ok("the Remote gets this class in a few numbers: none given, given, and how it is going", async () => {
    await hub({ op: "tHours", on: false, s: "07:30", e: "15:30", tz: "America/Chicago", yr: false }, auth); clock += 3600e3; await give({ std: null, pers: ["1st"] }); const card = async () => (await hub({ op: "tHub", per: "1st", cls: "8th" }, auth)).gw; assert.equal(await card(), null); const w = (await give({ std: "8.16", gs: ["chess", "pace"], n: 10, lk: true })).per["1st"], id = w.w.id; assert.deepEqual(await card(), { s: "8.16", n: 10, lk: true, g: 2, of: w.kids.length, done: 0, not: w.kids.map((k) => k.nm), help: [] });
    await save(A, [round("chess", id, 5, 0)]); await save(A, [round("chess", id, 5, 0)]); await save(B, [round("pace", id, 2, 6)]); const c = await card(), l = (await hub({ op: "tGames", pers: ["1st"] }, auth)).per["1st"].kids, had = l.filter((k) => k.n).map((k) => k.nm); assert.equal(c.done, 1); assert.equal(c.help.length, 1); assert.deepEqual(c.not, l.filter((k) => !k.n).map((k) => k.nm)); assert.ok(had.includes(c.help[0])); await fails(hub({ op: "tHub", per: "1st" }), "permission-denied");
});
await ok("the Remote's card is still there when how the class is doing can't be read", async () => {
    const bad = Object.assign({}, store, { get: async (p) => { if (/\/profiles\//.test(p)) throw new Error("unavailable"); return store.get(p); } }), was = console.error; console.error = () => {}; let c; try { c = await makeHub(bad, { now: () => clock, approved: async () => true })({ op: "tHub", per: "1st", cls: "8th" }, auth); } finally { console.error = was; } assert.equal(c.gw, undefined); assert.equal(typeof c.d.arc, "boolean"); assert.ok(c.n > 0);
});
await ok("nothing about one student reaches another: the class's part has no names in it, and their own record says only their count", async () => {
    const t = JSON.stringify([(await hub({ op: "lobby", k: links["1st"] })), (await work(B)).gw, (await work(B)).me.gw]); assert.ok(!/Ava|Cara/.test(t)); const s = await hub({ op: "tPin", pin: "4826", nm: "Coach" }, auth); assert.ok(s); const te = await hub({ op: "tEnter", k: links["1st"], pin: "4826" }); assert.equal((await work(te.s)).gw, undefined);
});
console.log("1.." + n);
