/* The races of kart country (QUEUE 404), whole races driven in node: node --test tools/hub/kart-race.test.mjs. How the balance looks in numbers: tools/hub/kart/balance.mjs; the medal times: tools/hub/kart/medals.mjs. */
import test from "node:test";
import assert from "node:assert/strict";
import { race, world, dressed, dice, input, kart, LOOPS, ROADS, U, DT, TUNE } from "./kart/race-sim.mjs";
import { newKart, step, meet, tow } from "../../js/kartCore.js?v=1";
import { BODIES, RIVALS } from "../../js/kartGarage.js?v=1";
import { makeRace, MEDALS, medalFor, apart } from "../../js/kartRace.js?v=1";
import { makeTape, readTape } from "../../js/kartGhost.js?v=1";
import { newTrack, locate, follow, lineOf, pack, newDriver, ACE } from "../../js/kartDrivers.js?v=1";
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** A race on its marks, and one step of it with these keys. */
function grid(o = {}) {
    const me = { id: "me", name: "You", me: true, body: "launch", tint: "coral", number: 8, k: newKart({ feel: BODIES[0].feel }), input: input() }, mode = makeRace({ world, dressed, road: "harbor", laps: 3, me, rivals: o.kind === "trial" ? [] : RIVALS.slice(0, 5).map(kart), level: 1, kind: "race", rnd: dice(4), ...o }), evs = [];
    return { mode, me, k: me.k, evs, run(secs, inp = {}) { for (let i = 0; i < Math.round(secs / DT); i++) { mode.before(DT, { ...input(), ...(typeof inp === "function" ? inp(mode) : inp) }); for (const r of mode.riders) step(r.k, r.input, world, DT); meet(mode.riders.map((r) => r.k)); tow(mode.riders.map((r) => r.k), DT); mode.after(DT); evs.push(...mode.ev); mode.ev.length = 0; } return this; }, got: (t) => evs.filter((e) => e.t === t) };
}

test("the grid: the student in the middle, nobody moves before go, 3 2 1 go in 3.6 seconds", () => {
    const g = grid(), h = g.mode.hud(); assert.equal(h.phase, "grid"); assert.equal(h.place, 4); assert.equal(h.of, 6); assert.equal(g.mode.shot, "grid"); const x = g.k.x, z = g.k.z; g.run(3.5, { gas: 1, steer: 1, drift: true }); assert.ok(Math.hypot(g.k.x - x, g.k.z - z) < 1); assert.equal(g.mode.hud().phase, "count"); assert.ok(g.mode.hud().lead > 0.95);
    g.run(0.3, { gas: 1 }); assert.deepEqual(g.got("count").map((e) => e.n), [3, 2, 1, 0]); assert.equal(g.mode.hud().phase, "go"); g.run(2, { gas: 1 }); assert.ok(g.k.v > 10 * U);
});
test("a good start: gas or the drift key just before go; too early costs only the boost", () => {
    const start = (at, key) => { const g = grid({ kind: "trial" }); g.run(3.6 - at, key === "drift" ? { gas: 1 } : {}); g.run(at + 0.5, { gas: 1, drift: key === "drift" }); return g.got("start")[0].good; };
    for (const key of ["gas", "drift"]) { assert.equal(start(0.12, key), 2, key); assert.equal(start(0.4, key), 1, key); assert.equal(start(0.8, key), 0, key); assert.equal(start(-0.06, key), 1, key + " a moment late"); } const g = grid({ kind: "trial" }); g.run(6, { gas: 1 }); assert.equal(g.got("start")[0].good, 0, "held all the time"); assert.equal(g.got("start").length, 1);
});
test("whole races on every loop and level: all finish, places and results are right", () => {
    for (const road of LOOPS) for (const level of [0, 1, 2]) {
        const q = race({ road, level, who: "some", seed: 11 + level }), T = q.times.map((t) => t.t), r = q.result, what = road + " " + level; assert.ok(T.every((t) => t > 60 && t < 240), what + " " + T); assert.equal(r.place, 1 + T.slice(1).filter((t) => t < T[0]).length, what); assert.ok(Math.abs(r.laps.reduce((a, b) => a + b, 0) - r.time) < 1e-6); assert.equal(r.laps.length, 3); assert.equal(r.bestLap, Math.min(...r.laps)); assert.equal(r.record, true); assert.ok(typeof r.next === "string" && r.next.length > 8); assert.equal(r.medal, medalFor(road, 3, r.time));
        const n = (t) => q.evs.filter((e) => e.t === t).length; assert.equal(n("lap"), 2); assert.equal(n("final"), 1); assert.equal(n("finish"), 1); const o = q.mode.hud().order; assert.equal(o.length, 6); for (let i = 1; i < 6; i++) assert.ok(o[i].gap >= o[i - 1].gap - 1e-6, what); assert.equal(o.findIndex((x) => x.me) + 1, r.place); assert.ok(q.times.slice(1).every((t) => t.laps.length === 3)); assert.ok(q.walls < 14, what + ": rivals hit " + q.walls);
    }
});
test("the rivals suit the level: easy ones are slower than hard ones, and stay a field", () => {
    for (const road of LOOPS) { const mid = [0, 1, 2].map((level) => { const T = race({ road, level, who: "good", seed: 5 }).times.slice(1).map((t) => t.t).sort((a, b) => a - b); assert.ok(T[4] - T[0] < 32, road + " " + level + " spread " + (T[4] - T[0])); return T[2]; }); assert.ok(mid[0] > mid[1] * 1.04 && mid[1] > mid[2] * 1.04, road + " " + mid); }
});
test("after the student's finish the others finish too, and the student's kart rolls on along the road", () => {
    const g = grid({ laps: 1, level: 0 }), d = newDriver({ world, road: ROADS.harbor, rider: { k: g.k, input: input() }, my: ACE, rnd: () => 0.5 }); g.run(3.5); g.run(40, (m) => (m.hud().phase === "go" ? d.think(DT, m.cars[0], m.cars, true) : { gas: 1 })); assert.equal(g.mode.hud().phase, "done"); assert.equal(g.mode.shot, "finish"); assert.equal(g.mode.hud().place, 1); assert.ok(g.mode.cars.every((c) => c.done > 0)); const c = g.mode.cars[0], was = c.total; g.run(3); assert.ok(c.total > was + 1500); assert.ok(Math.abs(c.T.a) < c.T.road.half); g.mode.again(); assert.equal(g.mode.hud().phase, "grid"); assert.equal(g.mode.hud().result, null); assert.equal(g.mode.hud().lap, 1); g.run(6, { gas: 1 }); assert.equal(g.mode.hud().phase, "go");
});
test("a lap has to be driven: a small cut counts, a big one is told and set back, without losing what was driven", () => {
    const g = grid({ kind: "trial" }), r = ROADS.harbor, c = g.mode.cars[0], put = (s, a = 0) => { const p = r.place(s, a), d = r.dir(s); Object.assign(g.k, { x: p[0], y: p[1] + 5, z: p[2], yaw: Math.atan2(d[0], d[1]), dir: Math.atan2(d[0], d[1]) }); }; g.run(7, { gas: 1 }); let was = c.total, s = c.T.s; put(s + 700); g.run(0.1, { gas: 1 }); assert.ok(c.total > was + 650, "a cut of 700 counts"); assert.equal(g.got("miss").length, 0);
    was = c.total; put(c.T.s + 9000); g.run(1, { gas: 1 }); assert.equal(g.got("miss")[0].what, "road"); assert.ok(Math.abs(c.total - was) < 60); g.run(4, { gas: 1 }); assert.equal(c.missed, 0); assert.ok(c.total < was + 6000 && c.total > was - 200); assert.ok(Math.abs(r.gap(c.T.s, r.wrap(c.total))) < 80); assert.equal(g.mode.hud().lap, 1);
    put(20000, 5000); was = c.total; g.mode.put(); g.run(0.5, { gas: 1 }); assert.ok(c.total > was && c.total < was + 900, "R puts the kart back where the road was left");
});
test("off the road for a few seconds, or a while the wrong way: picked up, set back where they left it, rolling and facing on", () => {
    for (const how of ["off", "wrong"]) { const g = grid({ road: "harbor", level: 0 }); g.run(5, { gas: 1 }); const c = g.mode.cars[0], r = ROADS.harbor, s = c.s, p = r.place(s, how === "off" ? r.half + 900 : 0), d = r.dir(s), yaw = Math.atan2(d[0], d[1]) + (how === "off" ? 1.57 : Math.PI), was = c.total;
        Object.assign(c.k, { x: p[0], y: p[1] + 20, z: p[2], yaw, dir: yaw, v: how === "off" ? 0 : 900, first: true }); let t = 0, got = 0; for (; t < 9 && !got; t += 0.1) { if (how === "wrong") { const e = r.dir(c.T.s), w = Math.atan2(e[0], e[1]) + Math.PI; Object.assign(c.k, { yaw: w, dir: w, v: 900 }); } g.run(0.1, { gas: how === "off" ? 0 : 1 }); got = g.got("back").length; }
        assert.ok(got, how); assert.ok(t > 3 && t < 7.5, how + " after " + t); const q = c.k, f = r.dir(c.T.s); assert.ok(Math.abs(c.T.a) < 120 && Math.sin(q.yaw) * f[0] + Math.cos(q.yaw) * f[1] > 0.9 && q.v > 300, how); assert.ok(c.total < was + 200, how + " gains nothing"); assert.equal(g.mode.hud().wrong, false); }
});
test("the wrong way is told after a moment, and taken back", () => {
    const g = grid({ kind: "trial" }); g.run(6, { gas: 1 }); g.k.yaw = g.k.dir = wrap(g.k.yaw + Math.PI); g.run(1, { gas: 1 }); assert.equal(g.got("wrong").length, 0); g.run(0.6, { gas: 1 }); assert.equal(g.got("wrong")[0].on, true); assert.equal(g.mode.hud().wrong, true); g.k.yaw = g.k.dir = wrap(g.k.yaw + Math.PI); g.run(1, { gas: 1 }); assert.equal(g.got("wrong")[1].on, false); assert.equal(g.mode.hud().wrong, false);
});
test("short of the big leap: never stuck, never a lap lost", () => {
    const r = ROADS.kettle, [a] = r.gaps[0]; for (const v of [5, 12, 18, 23, 27]) for (const side of [-200, 0, 200]) { const g = grid({ kind: "trial", road: "kettle" }), c = g.mode.cars[0], d = newDriver({ world, road: r, rider: { k: g.k, input: input() }, my: ACE, rnd: () => 0.5 }); g.run(5); const s = a - 260, p = r.place(s, side), q = r.dir(s), yaw = Math.atan2(q[0], q[1]); Object.assign(g.k, { x: p[0], y: p[1], z: p[2], yaw, dir: yaw, v: v * U, vy: 0, first: true }); follow(locate(c.T, p[0], p[2]), p[0], p[2]); c.s = c.T.s; c.total = c.T.s; c.out = c.missed = c.fell = 0; const was = c.total; g.run(11, (m) => d.think(DT, m.cars[0], null, true)); assert.ok(c.total > was + 2600, "at " + v + " m/s, " + side + " to the side: came " + Math.round(c.total - was)); }
});
test("drivers get out of trouble: spun round, off among the trees, in the sea", () => {
    for (const road of LOOPS) for (const [name, s, a, turn] of [["backward", 9000, 0, Math.PI], ["off the road", 12000, 1300, 1.5], ["off the other side", 17000, -1200, -2], ["against a wall", 3000, 330, 1.57]]) { const g = grid({ road, level: 2 }); g.run(5); const c = g.mode.cars[2], r = ROADS[road], p = r.place(s, a), d = r.dir(s), yaw = Math.atan2(d[0], d[1]) + turn; Object.assign(c.k, { x: p[0], y: world.ground(p[0], p[2]) + 10, z: p[2], yaw, dir: yaw, v: 200, first: true }); locate(c.T, p[0], p[2]); c.s = c.T.s; c.out = 0; const was = c.total; g.run(11, { gas: 1 }); assert.ok(c.total > was + 3500, road + ", " + name + ": came " + Math.round(c.total - was)); }
});
test("the ghost: small, true to the drive, and the time against it is right", () => {
    const seen = [], q = race({ road: "kettle", kind: "trial", who: "good", seed: 2, each: (m, t) => { if (t >= 0 && m.hud().phase === "go") { const k = m.riders[0].k; seen.push([k.x, k.y, k.z, k.yaw, m.cars[0].total]); } } }), tape = q.result.ghost; assert.ok(tape && tape.v === 1); const text = JSON.stringify(tape); assert.ok(text.length < 12000, "bytes " + text.length); const g = readTape(JSON.parse(text)), o = {}; const far = [], turn = [], high = [], most = (l, share) => l.sort((a, b) => a - b)[Math.floor((l.length - 1) * share)]; assert.ok(Math.abs(g.secs - q.result.time) < 0.3);
    for (let i = 0; i < seen.length - 12; i++) { if (seen[i + 9] && Math.hypot(seen[i + 9][0] - seen[i][0], seen[i + 9][2] - seen[i][2]) > 700) { i += 24; continue; } g.at(i * DT, o); if (i > 20 && Math.hypot(seen[i][0] - seen[i - 9][0], seen[i][2] - seen[i - 9][2]) < 700) { far.push(Math.hypot(o.x - seen[i][0], o.z - seen[i][2])); high.push(Math.abs(o.y - seen[i][1])); turn.push(Math.abs(wrap(o.yaw - seen[i][3]))); } } for (const [l, name, usual, ever] of [[far, "place", 6, 120], [high, "height", 12, 80], [turn, "turn", 0.03, 0.8]]) { assert.ok(most(l, 0.97) < usual, name + " " + most(l, 0.97)); assert.ok(most(l, 1) < ever, name + " at a wall " + most(l, 1)); }
    const dry = race({ road: "harbor", kind: "trial", who: "keen", seed: 2 }).result, same = [], again = race({ road: "harbor", kind: "trial", who: "keen", seed: 2, ghost: dry.ghost, best: { trial: dry.time, lap: 1 }, each: (m, t) => { if (t > 1 && !m.cars[0].out) same.push(m.hud().delta); } }), D = same.filter((x) => x != null); assert.ok(D.length > 2000); assert.ok(most(D.map(Math.abs), 0.85) < 0.05, "the same drive is level with its ghost, but for the moments it is off the road: " + most(D.map(Math.abs), 0.85)); assert.equal(again.result.record, false); const slow = race({ road: "kettle", kind: "trial", who: "new", seed: 2, ghost: tape }); assert.ok(slow.result.time > q.result.time); assert.equal(readTape("??"), null); assert.equal(readTape(null), null); assert.equal(readTape({ v: 2 }), null); const t = makeTape(); assert.equal(t.take(), null);
});
test("medals: the best driver has gold to spare, somebody practised at the keys reaches it, and the times still fit the roads", () => {
    for (const road of LOOPS) { const [g, s, b] = MEDALS[road]; assert.ok(g < s && s < b); const t = race({ road, kind: "trial", who: "ace" }).times[0].t; assert.ok(t < g / 1.05 && t > g / 1.16, road + ": best " + t + ", gold " + g + ": run tools/hub/kart/medals.mjs again"); const T = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => race({ road, kind: "trial", who: "keen", seed }).times[0].t); assert.ok(Math.min(...T) <= g, road + " gold " + g + ", keen " + Math.min(...T)); }
});
test("the four karts go round about equally fast", () => {
    const T = BODIES.map((b) => LOOPS.reduce((sum, road) => sum + [3.5, 3.8, 4.1].reduce((a, sharp) => a + race({ road, kind: "trial", who: "ace", body: b.id, my: { sharp } }).times[0].t, 0), 0)), mid = T.reduce((a, b) => a + b, 0) / T.length; T.forEach((t, i) => assert.ok(Math.abs(t / mid - 1) < 0.012, BODIES[i].id + " " + ((t / mid - 1) * 100).toFixed(1) + "%"));
});
test("keeping the field together stays small: nothing near, nothing at the start, nothing at the end, never over 3%", () => {
    assert.equal(pack(1, 40, 0.5), 1); assert.equal(pack(9, 4, 0.05), 1); assert.equal(pack(30, 60, 1), 1); assert.ok(pack(30, 60, 0.5) >= 0.97 - 1e-9 && pack(30, 60, 0.5) < 0.975); assert.ok(pack(-30, 60, 0.5) <= 1.03 + 1e-9 && pack(-30, 60, 0.5) > 1.025); assert.ok(pack(30, 60, 0.9) > pack(30, 60, 0.5));
});
test("a race is the same every time it is given the same dice, keeps its picture's numbers in one object, and costs little", () => {
    const a = race({ road: "pine", level: 1, who: "some", seed: 9 }), b = race({ road: "pine", level: 1, who: "some", seed: 9 }); assert.deepEqual(a.times, b.times); assert.equal(a.mode.hud(), a.mode.hud()); const g = grid(); g.run(8, { gas: 1 }); const m = g.mode, t0 = performance.now(); let n = 0; for (let i = 0; i < 1500; i++) { m.before(DT, { ...input(), gas: 1 }); m.after(0); n++; } const ms = (performance.now() - t0) / n; assert.ok(ms < 0.25, "thinking for all of them: " + ms.toFixed(3) + " ms a step");
});
test("lines stay on the road and go over the pads", () => { for (const id of LOOPS) { const l = lineOf(world, ROADS[id]); assert.ok(l.A.every((a) => Math.abs(a) < ROADS[id].half - 60)); const T = locate(newTrack(ROADS[id]), ...ROADS[id].at(5000)); assert.ok(Math.abs(T.s - 5000) < 30); } assert.ok(TUNE.top > 0); });
test("a gap in the words after a race is never 0.0 s", () => { assert.deepEqual([0, 0.004, 0.04, 0.42, 0.949, 0.96, 1.44].map(apart), ["0.01", "0.01", "0.04", "0.42", "0.95", "1.0", "1.4"]); });
