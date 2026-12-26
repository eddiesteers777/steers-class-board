/* The item boxes in the kart races (js/kartItems.js, QUEUE 406), whole races driven in node: node --test tools/hub/kart-items.test.mjs. What they do to the places in numbers: tools/hub/kart/items-balance.mjs. In the browser: tools/hub/kart/items-e2e.mjs. */
import test from "node:test";
import assert from "node:assert/strict";
import { race, world, dressed, dice, input, kart, LOOPS, ROADS, U, DT, TUNE } from "./kart/race-sim.mjs";
import { newKart, step, meet, tow } from "../../js/kartCore.js?v=1";
import { BODIES, RIVALS } from "../../js/kartGarage.js?v=1";
import { makeRace } from "../../js/kartRace.js?v=1";
import { PADS } from "../../js/kartMap.js?v=1";
import { ITEMS, ORDER, itemFor, ROWS, OPENS, opensIn } from "../../js/kartItems.js?v=1";
import { SHAPES, COPIES, makeShow } from "../../js/kartItems3d.js?v=1";
import { ICON, wordsFor } from "../../js/kartHud.js?v=1";
import { tidy, keep } from "../../js/kartPage.js?v=1";
/** A race a little way in, driven by the good driver js/kartRace.js has, stopped wherever the race holds still. */
function grid(o = {}) {
    const me = { id: "me", name: "You", me: true, body: "launch", tint: "coral", number: 8, k: newKart({ feel: BODIES[0].feel }), input: input() }, mode = makeRace({ world, dressed, road: "harbor", laps: 3, me, rivals: o.kind === "trial" ? [] : RIVALS.slice(0, 5).map(kart), level: 1, kind: "race", rnd: dice(4), boxes: "ask", ...o }), evs = [], road = ROADS[o.road || "harbor"], wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const hands = (a = 75) => { const k = me.k, n = road.near(k.x, k.z, mode.cars[0].T.s), p = road.place(n.s + 260 + k.v * 0.42, a), st = Math.max(-1, Math.min(1, wrap(Math.atan2(p[0] - k.x, p[2] - k.z) - k.dir) * 3)); let big = 0; for (let j = 0; j < 16; j++) big = Math.max(big, Math.abs(road.curv(n.s + j * 60))); const vm = Math.sqrt(1.16 / Math.max(big, 1e-5)) * 34; return { ...input(), steer: st, gas: k.v < vm ? 1 : 0, brake: 0 }; };
    const one = (inp) => { mode.before(DT, inp); for (const r of mode.riders) step(r.k, r.input, world, DT); meet(mode.riders.map((r) => r.k)); tow(mode.riders.map((r) => r.k), DT); mode.after(DT); evs.push(...mode.ev); mode.ev.length = 0; };
    return { mode, me, k: me.k, I: mode.items, evs, one, hands, run(secs, until) { for (let i = 0; i < secs / DT; i++) { if (mode.halt || (until && until())) return this; one(hands()); } return this; }, got: (t) => evs.filter((e) => e.t === t) };
}
const spot = (g) => JSON.stringify(g.mode.riders.map((r) => [r.k.x, r.k.y, r.k.z, r.k.v, r.k.yaw]));

test("what is in a box goes by the place, never by luck: first a life ring, then bellows, a tow line, and twin sails for the last", () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6].map((p) => itemFor(p, 6)), ["ring", "puff", "puff", "line", "line", "sail"]); assert.deepEqual([1, 2].map((p) => itemFor(p, 2)), ["ring", "sail"]); assert.equal(itemFor(1, 1), "ring"); assert.deepEqual(ORDER.slice().sort(), Object.keys(ITEMS).sort());
    for (const id of ORDER) { assert.ok(ICON[id], id + " has a picture"); assert.ok(ITEMS[id].d.length < 40, id + ": few words"); const w = wordsFor({ t: "got", item: id, me: true }); assert.match(w.d, /^Press E\. /); assert.match(wordsFor({ t: "got", item: id, me: true }, {}, true).d, /^Tap it\. /); assert.equal(wordsFor({ t: "got", item: id, me: false }), null); assert.equal(wordsFor({ t: "use", item: id, me: true }).d, undefined); }
});
test("the row stands on a straight on every road: all four on the road, clear of the speed signs, with room to get going again", () => {
    for (const id of LOOPS) { const r = ROADS[id], s = ROWS[id], g = grid({ road: id }); assert.equal(g.I.row.length, 4); for (const b of g.I.row) { assert.ok(Math.abs(b.a) < r.half - 40, id); const q = world.surface(b.x, b.z, b.y + 60, {}); assert.ok(Math.abs(q.y - b.y) < 12, id + " on the road"); } for (let j = -400; j < 1200; j += 60) assert.ok(Math.abs(r.curv(r.wrap(s + j))) < 1 / 1500, id + " bends at " + j); for (const p of PADS) if (p.road === r) { const d = Math.abs(p.s - s); assert.ok(Math.min(d, r.len - d) > 250, id + ": a speed sign at the boxes"); } }
});
test("through a box: the whole race holds still, everybody and the clock, until they are back", () => {
    const g = grid().run(20); assert.ok(g.mode.halt); const [e] = g.got("box"); assert.equal(e.how, "ask"); assert.ok(ITEMS[e.item]); const time = g.mode.hud().time, was = spot(g), v = g.k.v; assert.ok(v > 10 * U, "at speed");
    g.mode.answer(true); assert.equal(g.k.item.id, e.item); assert.equal(g.got("got").length, 0); assert.ok(g.mode.halt, "still held after the answer, for 3 2 1"); assert.equal(g.mode.use(), false, "nothing is used while it holds"); assert.equal(spot(g), was); g.mode.go(); assert.ok(!g.mode.halt); assert.equal(g.mode.hud().time, time); assert.ok(Math.abs(g.k.v - v) < 1, "on at the speed they had"); g.run(0.5); assert.ok(g.mode.hud().time > time);
});
test("a miss, or leaving it, costs nothing and gives nothing; the next lap's box asks again", () => {
    for (const a of [false, null]) { const g = grid().run(20), v = g.k.v; g.mode.answer(a); g.mode.go(); assert.equal(g.k.item, null); assert.equal(g.k.v, v); g.run(1); assert.ok(!g.mode.halt); assert.equal(g.got("got").filter((e) => e.me).length, 0); g.run(60); assert.ok(g.mode.halt); assert.equal(g.mode.hud().lap, 2); }
});
test("a class with no questions: the box opens by itself and nothing stops", () => { const g = grid({ boxes: "open" }); g.run(20, () => g.k.item); assert.ok(g.k.item); assert.ok(!g.mode.halt); assert.equal(g.got("box")[0].how, "open"); });
test("the boxes can be driven round, a time trial has none, and nor does a race made without them", () => {
    assert.equal(grid({ kind: "trial" }).mode.items, null); assert.equal(grid({ boxes: "" }).mode.items, null); const g = grid(); for (let i = 0; i < 20 / DT && !g.mode.halt && g.mode.cars[0].total < ROWS.harbor + 2000; i++) g.one(g.hands(i * DT > 5 ? -330 : -200)); assert.ok(!g.mode.halt, "driving wide of the row opens nothing");
});
test("the computer's drivers: one box a race at Easy, two at Medium, three at Hard, each of them, and by the same rule of places", () => {
    assert.deepEqual(OPENS, [1, 2, 3]); for (const level of [0, 1, 2]) for (let i = 0; i < 5; i++) assert.equal([0, 1, 2].filter((lap) => opensIn(level, i, lap)).length, OPENS[level]);
    for (const [road, level] of [["harbor", 0], ["pine", 1], ["kettle", 2]]) { const q = race({ road, level, who: "some", seed: 5, boxes: "ask", right: 0 }), n = {}; for (const e of q.evs) if (e.t === "got") { assert.ok(!e.me); n[e.id] = (n[e.id] || 0) + 1; } assert.equal(Object.keys(n).length, 5); for (const k in n) assert.equal(n[k], OPENS[level], road + " " + k); assert.ok(q.evs.some((e) => e.t === "use" && !e.me)); assert.ok(q.asked2 >= 2 && q.asked2 <= 3, "one row a lap for the student, unless they drive past it"); }
});
test("nobody's kart is touched but the one that uses it", () => { for (const id of ORDER) { const g = grid().run(8), others = () => JSON.stringify(g.mode.riders.filter((r) => !r.me).map((r) => ({ ...r.k, ev: 0, road: 0 }), 0)); g.k.item = { id, n: 1 }; g.mode.cars[0].total = 1; const was = others(); assert.ok(g.mode.use(), id); assert.equal(others(), was, id); assert.equal(g.k.item, null); } });
test("nothing earned is lost: a second item uses the first on the spot, three puffs are three, and a tow line waits for somebody to hook on to", () => {
    const g = grid({ boxes: "open" }).run(8); g.k.item = { id: "puff", n: 3 }; g.I.use(g.mode.cars[0]); assert.equal(g.k.item.n, 2); assert.ok(g.k.boost > 0); g.k.item = { id: "sail", n: 1 }; g.run(20, () => g.got("box").length); assert.equal(g.k.using && g.k.using.id, "sail", "the old one is up"); assert.ok(g.k.item, "and the new one in hand");
    const h = grid().run(6), me = h.mode.cars[0]; me.total = 1e6; h.k.item = { id: "line", n: 1 }; assert.equal(h.mode.use(), false); assert.equal(h.k.item.n, 1, "still theirs");
});
test("a race with an item used keeps its own best and no medal; one without is the race it always was", () => {
    const a = race({ road: "harbor", level: 0, who: "keen", seed: 3, boxes: "ask", right: 1 }).result, b = race({ road: "harbor", level: 0, who: "keen", seed: 3, boxes: "ask", right: 0 }).result, c = race({ road: "harbor", level: 0, who: "keen", seed: 3 }).result; assert.ok(a.items > 0); assert.equal(a.kind, "box"); assert.equal(a.medal, ""); assert.equal(b.items, 0); assert.equal(b.kind, "race"); assert.ok(c.medal && b.medal, "medals as ever");
    const best = {}; keep(best, "harbor", false, { ...a, medal: "" }); assert.deepEqual(best, { harbor: { box: a.time } }); keep(best, "harbor", false, c); assert.equal(best.harbor.race, c.time); assert.equal(best.harbor.lap, c.bestLap); assert.equal(best.harbor.box, a.time); assert.equal(tidy({ best }).best.harbor.box, a.time); assert.equal(tidy({ best: { harbor: { box: "x" } } }).best.harbor.box, undefined);
});
test("a life ring: the grass doesn't slow it and a wall doesn't stop it, and it ends", () => {
    const top = (safe) => { const k = newKart({ feel: BODIES[0].feel }), W = { ...world, surface: world.surface }; const r = ROADS.harbor, p = r.place(12300, r.half + 330), d = r.dir(12300); Object.assign(k, { x: p[0], y: world.surface(p[0], p[2], 1e5, {}).y, z: p[2], yaw: Math.atan2(d[0], d[1]), v: 24 * U }); k.dir = k.yaw; for (let i = 0; i < 60; i++) { k.safe = safe ? 0.2 : 0; step(k, { ...input(), gas: 1 }, W, DT); } return k.v / U; }; assert.ok(top(true) > top(false) + 2, top(true) + " " + top(false));
    const g = grid().run(8); g.k.item = { id: "ring", n: 1 }; g.mode.use(); assert.equal(g.k.using.id, "ring"); for (let i = 0; i < 9 / DT && g.k.using; i++) { if (g.mode.halt) { g.mode.answer(null); g.mode.go(); } g.one(g.hands()); }; assert.equal(g.k.using, null); assert.ok(g.got("spent").some((e) => e.me)); assert.equal(g.mode.cars[0].k.safe, 0);
});
test("a way back for the last: a first timer who gets them right comes in nearer to the winner, and getting none right is no worse than no boxes", () => {
    const behind = (boxes, right) => { let s = 0; for (const seed of [8, 15, 22, 29, 36, 43]) { const q = race({ road: "harbor", level: 1, who: "new", seed, boxes, right }), t = q.times.map((x) => x.t || 200); s += t[0] - Math.min(...t); } return s / 6; }, plain = behind("", 0), none = behind("ask", 0), all = behind("ask", 1); assert.ok(all < plain - 1.5, [plain, none, all].join()); assert.ok(none < plain + 2.5, [plain, none, all].join());
});
test("the picture: boxes and items within their numbers, a box they took comes back, and a race without boxes has none", () => {
    const s = makeShow({ world }), g = grid().run(20), frames = new Map(g.mode.riders.map((r) => [r.id, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, r.k.x, r.k.y, r.k.z, 1]])), f = (id) => frames.get(id), on = (k) => s.recs.filter((r) => r.on && r.kind === k).length; assert.deepEqual(Object.keys(SHAPES).sort(), Object.keys(COPIES).sort());
    s.set(g.mode, 1, f); assert.equal(on("ibox"), 3, "the one they drove through is open"); for (const b of g.I.row) b.pop = 9; assert.ok(s.set(g.mode, 2, f)); assert.equal(on("ibox"), 4); assert.equal(s.spots.length, 4); for (const [id, kind] of [["ring", "iring"], ["sail", "isail"], ["line", "imast"]]) { g.k.using = { id, u: 0.8, t: 1 }; g.k.rope = { x: g.k.x + 600, y: g.k.y, z: g.k.z }; s.set(g.mode, 3, f); assert.equal(on(kind), 1, id); assert.equal(on("ilink") > 3, id === "line"); for (const r of s.recs) if (r.on) assert.ok([r.x, r.y, r.z, r.size, ...r.q].every(Number.isFinite)); }
    g.k.using = null; g.k.item = { id: "puff", n: 2 }; s.set(g.mode, 4, f); assert.equal(on("ibell"), 1); s.set(grid({ kind: "trial" }).mode, 5, f); assert.equal(s.recs.filter((r) => r.on).length, 0);
});
test("light: what the boxes and items add to a step", () => { const cost = (boxes) => { const t = performance.now(); race({ road: "harbor", level: 2, who: "ace", seed: 2, boxes, right: 1, secs: 40 }); return performance.now() - t; }; cost("ask"); cost(""); const a = Math.min(cost("ask"), cost("ask"), cost("ask")), b = Math.min(cost(""), cost(""), cost("")); console.log(`# 40 s of racing: ${b.toFixed(0)} ms without, ${a.toFixed(0)} ms with`); assert.ok(a < b * 1.6 + 60); });
