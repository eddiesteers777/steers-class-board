// One place at a time (Dec 26, QUEUE 400): a student whose class has one area starts there and can't get anywhere else, and is taken along when their teacher changes it mid-class.
// The student's own page with the real server code, in plain node (page-node.mjs says what it needs). node tools/hub/areas.test.mjs, or one part of it: page, pk, fr, arc, change, keep, sign, bell, town or doors. With 3D there (nothing drawn): WALK=1 node tools/hub/areas.test.mjs walk
import assert from "node:assert/strict";
import { open, $, $$, txt, until, btn, tap, check, area, tell, wait, errs, store, hub, teach, sign, link, page, walks, sent, T, week, bell, out } from "./page-node.mjs";
const part = process.argv[2] || (process.env.WALK ? "walk" : ""), on = (p) => (!part && p !== "walk") || part === p;
let n = 0; const ok = (t) => { n++; console.log("ok " + n + " - " + t); };
/** Where they are. */
const label = () => ($(".fw") ? $(".fw").getAttribute("aria-label") : "");
const AT = { front: () => $(".hf"), park: () => label() === "Harbor Park", fair: () => label() && label() !== "Harbor Park", arcade: () => $(".ar-lobby") && !$(".fw"), work: () => $(".hb-lobbyback") && !$(".hf") && !$(".ar-lobby") && !$(".fw") };
const at = (k) => until(AT[k], "being at " + k), words = (l) => l.map((b) => (b.getAttribute("aria-label") || b.textContent).trim());
/** Every way out of where they are, by its words. */
const ways = () => words($(".fw") ? $$(".fw-tools button") : $$(".hb-backs button"));
const OUT = /town|zip line|lobby|ferry|My Path|Wardrobe|Harbor Park|^Places|page of places|The fair\b/i;

if (on("page")) { await open(); await at("front"); assert.equal((store.docs.get("hubTeach/" + teach.uid) || {}).area, undefined); await until(() => btn(/The Climb/), "the games");
assert.ok(btn(/^My work/)); assert.ok(!btn(/Walk around|^Harbor Park/)); ok("with nothing set the class has the hub's own page: work, the week and games to click");
await tap(/Set the Play/); await until(() => !$(".hf") && btn(/Back to the hub/), "the game"); await tap(/Back to the hub/); await at("front"); ok("a game opens from the front page and goes back to it"); }

/* ---------- one area ---------- */
for (const [k, where, other] of [["pk", "park", /Slope Golf|Putt-putt/i], ["fr", "fair", /Set the Play|Slope Golf/], ["arc", "arcade", /Set the Play/]]) {
    if (!on(k)) continue; await area(k); await open(); await at(where); ok(where + ": a refresh lands there");
    await until(() => (where === "arcade" ? /Slope Golf/ : /Open to play/).test(txt()), "its games");
    assert.deepEqual(ways().filter((x) => OUT.test(x)), [], "nothing on the page leads anywhere else"); assert.doesNotMatch(txt(), other, "and no other place's games are in it"); assert.ok(ways().some((x) => /My work/.test(x)));
    await tap(/^My work/, where === "arcade" ? ".hb-backs" : ".fw-tools"); await at("work"); const back = words($$(".hb-backs button")); assert.equal(back.length, 1); assert.match(back[0], /^Back to the (park|fair|Arcade)$/); assert.ok(!btn(/^Wardrobe|^My Path/));
    await tap(back[0]); await at(where); ok(where + ": the only way out is My work, and the only way on from there is back in");
    page().history.pushState({}, "", "#x"); page().history.back(); await wait(300); await at(where); await open("?view=lobby"); await at(where); await open("?area=town&view=path"); await at(where); ok(where + ": the back button and an old link land them there too");
    const no = async (d) => { try { const r = await hub(Object.assign({ s: sign.s }, d)); return !!(r && r.off); } catch (e) { return /closed|off/i.test(e.message); } };
    assert.equal(await no({ op: "mypath" }), true); const r = await hub({ op: "lobby", k: link }); assert.deepEqual([r.d.arc, r.d.pk, r.d.fr, r.d.wd, r.d.mp], [k === "arc", k === "pk", k === "fr", false, false]); ok(where + ": the server says no to the others as well");
}

/* ---------- changed while they are in it ---------- */
if (on("change")) {
await area("pk"); await open(); await at("park");
await area("fr"); await check(); await at("fair"); ok("park to fair: they are taken to the fair");
await area("arc"); await check(); await at("arcade"); ok("fair to Arcade");
await area(""); await check(); await until(() => (AT.front() || AT.arcade()) && !ways().some((x) => /My work/.test(x)), "the hub's page or the Arcade's page"); if (AT.arcade()) await tap("Home"); await at("front"); ok("back to just the hub: they can finish on the Arcade's page, and Home is the front page");
await area("pk"); await check(); await at("park"); ok("the front page to the park");
await area("go"); await tell({ fr: true }); await check(); await at("front"); await until(() => btn(/Harbor Park/), "the places"); ok("quick travel: out of the park to the page of places");
for (const [t, where] of [[/Harbor Park/, "park"], [/The fair/, "fair"]]) { await tap(t, ".hf"); await at(where); assert.ok(!ways().some((x) => /town|zip/i.test(x))); await tap(/Places|page of places/, ".fw-tools"); await at("front"); } ok("quick travel: a place opens by itself, and out of it is the page of places");
await tell({ pk: false }); await check(); const pk = $$(".hf button").find((b) => /Harbor Park/.test(b.textContent)); assert.ok(!pk || pk.disabled || pk.getAttribute("aria-disabled") === "true" || /closed/i.test(pk.textContent)); await tell({ pk: true }); ok("a place with its door closed says so");
}

/* ---------- what must not be cut off ---------- */
if (on("keep")) {
await area("arc"); await open(); await at("arcade"); await until(() => /Balance Bridge/.test(txt()), "games"); $$(".ar-cab").find((c) => /Balance Bridge/.test(c.textContent)).querySelector(".ar-play").click(); await until(() => btn(/Back to the Arcade/), "the game");
await area("pk"); await check(); await wait(500); assert.ok(AT.park() || btn(/Back to the Arcade/), "the round or the park"); if (!AT.park()) await tap(/Back to the Arcade/); await at("park"); ok("a round that is going when it changes: they go along, with what they had kept");
await tell({ all: false }); await open(); await at("front"); assert.ok(!btn(/The Climb/)); assert.ok(btn(/^My work/)); await tell({ all: true }); await check(); await at("park"); ok("everyone called in: only My work, and the same area again after");
await hub({ op: "tGame", pers: ["1st"], std: "8.16", gs: ["pace"], n: 10, lk: true }, teach); await open(); await at("front"); await until(() => /0 of 10 right/.test(txt()), "their game work"); await wait(600); assert.ok(!AT.park()); ok("game work that comes first is on the front page, and the area waits for it");
await hub({ op: "tGame", pers: ["1st"], std: null }, teach); await open(); await at("park"); ok("taken back: straight in again");
}
if (on("walk")) {
const hall = () => $(".hl"), opened = async (w) => { await until(() => walks.length, w + " to open"); assert.deepEqual(walks.splice(0), [w]); }, tools = (q) => words($$(q + " button")), TOWN = /town|zip|lobby|ferry|square/i;
await open(); await at("front"); await wait(900); assert.deepEqual(walks, []); ok("3D: the hub's own page opens none of it");
await area("arc"); await open(); await opened("hall alone"); await until(hall, "the hall"); await until(() => btn(/^My work/, ".hl"), "its way out"); assert.deepEqual(tools(".hl-tools, .hl-top").filter((x) => TOWN.test(x)), []); ok("3D: a class with the Arcade starts in the hall, with no town behind it");
await tap("Game list", ".hl"); assert.doesNotMatch($(".hl").textContent, /Town square|Harbor Park|ferry|Main lobby/i); ok("3D: the hall's list has nothing outside it");
await tap(/^My work/, ".hl"); await until(() => !hall() && $(".hb-lobbyback"), "their work"); assert.deepEqual(words($$(".hb-backs button")), ["Back to the Arcade"]); await tap("Back to the Arcade"); await opened("hall alone"); await until(hall, "the hall"); ok("3D: out to My work, and back in the hall");
await area("pk"); await check(); await opened("walk"); await at("park"); assert.ok(!hall()); ok("3D: Arcade to park while they walk: the hall goes and the park opens");
await area("fr"); await check(); await opened("walk"); await at("fair"); ok("3D: park to fair");
await area("arc"); await check(); await opened("hall alone"); await until(hall, "the hall"); assert.ok(!$(".fw")); ok("3D: fair to Arcade");
await area("go"); await tell({ fr: true }); await check(); await at("front"); assert.ok(!hall()); assert.deepEqual(walks, []); for (const [t, w, q, there] of [[/^Go to Arcade|^Arcade/, "hall alone", ".hl", hall], [/Harbor Park/, "walk", ".fw", AT.park], [/The fair/, "walk", ".fw", AT.fair]]) { await tap(t, ".hf-places"); await opened(w); await until(there, "the place"); assert.deepEqual(tools(q).filter((x) => TOWN.test(x)), []); await tap(/Places|page of places/, q); await at("front"); } ok("3D: quick travel opens one place at a time, each by itself, and comes back to the page of places");
await area(""); await check(); await at("front"); await wait(600); assert.deepEqual(walks, []); ok("3D: put away again: the hub's page, and nothing opens");
}
if (on("sign")) {
week(); await open(); await at("front"); out(); await open(); await tap("Ben L."); const keys = async () => { for (const k of "1357") { await tap(k); } }; await until(() => $(".hb-slots"), "the code"); await keys(); await until(() => /Type your code again/.test(txt()), "the code again"); await keys(); await at("front"); await until(() => /Hi, Ben/.test(txt()), "Ben"); ok("signing in with a new code lands on the hub's page");
await until(() => $(".hf-picks"), "the question"); const c0 = sent().length; await tap(/^Tue/, ".hf-picks"); await wait(200); assert.ok(!sent().slice(c0).some((c) => c.op === "seen")); assert.ok($(".hf-picks")); await tap(/^Thu/, ".hf-picks"); await until(() => sent().slice(c0).some((c) => c.op === "seen"), "it to be counted"); await wait(2200); assert.ok(!$(".hf-picks")); ok("the week's question: a wrong day isn't counted, the right one is, and it goes");
await area("pk"); out(); await open(); await tap("Ava R."); await until(() => $(".hb-slots"), "the code"); for (const k of "2580") await tap(k); await at("front"); await wait(500); assert.ok(!AT.park(), "the question comes first"); await tap(/^Thu/, ".hf-picks"); await at("park"); ok("a class with one area: the question first, then straight in");
}
if (on("bell")) {
await area(""); week(); await bell({ on: true }); await hub({ op: "seen", s: sign.s, h: (await hub({ op: "work", s: sign.s, date: new Date(T).toISOString().slice(0, 10) })).ag.h }); await open(); await at("front"); await tap(/bell ringer/i, ".hf"); await until(() => $(".bl"), "the bell ringer"); const inp = await until(() => $(".bl .ptext"), "its answer box"); inp.value = "7"; inp.dispatchEvent(new (page().Event)("input", { bubbles: true })); await wait(50); $(".bl-check").click(); await until(() => $(".bl-msg.good"), "right"); $(".bl-main").click(); await until(() => $(".bl.end"), "the end"); $(".bl-main").click(); await at("front"); await until(() => /Bell ringer done/.test(txt()), "done"); ok("the bell ringer from the hub's page, and back to it");
await area("pk"); store.docs.delete("teacher/" + teach.uid + "/hubBell/1st"); await check(); await open(); await at("park"); await until(() => $(".hf-pill"), "the bell over the park"); await tap(/Start|Finish it/, ".hf-pill"); await until(() => $(".bl"), "the bell ringer"); assert.ok(!$(".fw")); await bell({ x: true }); await check(); await until(() => !$(".bl"), "time's up"); await at("park"); ok("from the park one tap starts it, and time's up takes them back to the park");
}
if (on("town")) {
await area("all"); await open(); await until(() => $(".lb"), "the lobby"); assert.ok(!$(".hf")); await until(() => btn(/^Arcade/, ".lb"), "its doors"); ok("the whole town opens into the main lobby, as before");
await tap(/^Arcade/, ".lb"); await at("arcade"); assert.deepEqual(words($$(".hb-backs button")).slice(0, 1), ["Main lobby"]); await tell({ arc: false }); await check(); await until(() => $(".lb"), "the lobby"); assert.match(txt(), /Your teacher closed the Arcade/); await tell({ arc: true }); await check(); ok("the Arcade closes on them: back in the lobby with the reason");
await tap(/^Arcade/, ".lb"); await at("arcade"); await tell({ all: false }); await check(); await until(() => $(".lb"), "the lobby"); assert.ok(!$(".hf")); const r = await hub({ op: "lobby", k: link }); assert.deepEqual([r.ar, r.d.arc, r.d.mp, r.d.wd], ["all", false, false, false]); await tell({ all: true }); await check(); assert.equal((await hub({ op: "lobby", k: link })).d.arc, true); assert.ok($(".lb")); ok("everyone to the lobby: a class in the whole town stays in the lobby with its doors shut, and they open again");
}
if (on("doors")) {
await area(""); await open(); await at("front"); for (const [t, seen, back] of [[/^Wardrobe/, () => btn(/Make it yours/), "Home"], [/^My stats/, () => /Level 1/.test(txt()) && !$(".hf"), "Home"], [/^My work/, () => $(".hb-item"), "Home"]]) { await tap(t, ".hf"); await until(seen, "what is behind " + t); assert.deepEqual(words($$(".hb-backs button")), [back]); await tap(back); await at("front"); } await tap(/^All games/, ".hf"); await at("arcade"); assert.ok(!btn(/Walk around/)); await tap("Home"); await at("front"); ok("each door on the hub's page opens its page, and Home comes back");
const notes = "teacher/" + teach.uid + "/games/notes"; store.docs.set(notes, { status: "open", code: "654321", per: "1st", hb: T + 9e7, names: ["Ava R.", "Ben L.", "Cara D."] }); await check(); await check(); await until(() => btn(/Join live notes/, ".hf"), "Join"); await tap(/Join live notes/, ".hf"); await until(() => page().localStorage.getItem("focal-follow-name-654321"), "going as them"); assert.deepEqual(JSON.parse(page().localStorage.getItem("focal-follow-name-654321")), { ni: 0, nm: "Ava R." }); ok("live notes: one Join button on the hub's page, and it goes already as them");
await area("pk"); await open(); await at("park"); await check(); await until(() => btn("Join", ".hf-pill"), "Join over the park"); store.docs.delete(notes); await check(); await check(); await until(() => !$(".hf-pill"), "it to go"); ok("over a class's one area it is a small bar, and it goes when the notes close");
await hub({ op: "tPin", pin: "4071", nm: "Teacher" }, teach); out(); await open(); await until(() => $(".hb-teachin"), "teacher sign-in"); $(".hb-teachin").click(); await until(() => btn("4"), "the keys"); for (const k of "4071") await tap(k); $(".hb-gokey").click(); await until(() => $(".hb-teachhome .ar-lobby"), "the teacher's Arcade"); assert.ok(!$(".hf") && !$(".fw")); ok("teacher sign-in still opens the Arcade, whatever the class has");
}
assert.deepEqual(errs, []); ok("no page errors"); console.log("1.." + n); process.exit(0);
