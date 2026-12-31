// Paint Pier's rules: the match, the computer players, two Chromebooks sharing a yard, the yards for a class and the saved score.   node tools/arena/paint.test.mjs
import assert from "node:assert/strict";
import * as C from "../../js/paintCore.js";
import * as P from "../../js/paintClass.js";
import { makeNet } from "../../js/paintNet.js";

let n = 0; const test = (name, fn) => { fn(); n++; console.log("ok " + name); };
const STEP = 1 / 60;
const run = (m, secs, inputs) => { const all = []; for (let i = 0; i < secs / STEP; i++) { C.step(m, STEP, typeof inputs === "function" ? inputs() : inputs); all.push(...m.events.splice(0)); } return all; };
/** Two players facing each other across open floor. */
function duel(dist = 8) {
    const m = C.makeMatch({ teams: true, seed: 5 }), a = C.addPlayer(m, { id: "a", team: 0 }), b = C.addPlayer(m, { id: "b", team: 1 });
    Object.assign(a, { x: 16, z: -18, yaw: -Math.PI / 2, shield: 0 }); Object.assign(b, { x: 16 + dist, z: -18, yaw: Math.PI / 2, shield: 0 }); return { m, a, b };
}
const aimAt = (a, b, h = 0.8) => { const d = Math.hypot(b.x - a.x, b.z - a.z), t = d / C.TUNE.speed; return { yaw: C.yawTo(b.x - a.x, b.z - a.z), pitch: Math.atan2(b.y + h + 0.5 * C.TUNE.drop * t * t - C.eyeOf(a), d) }; };

test("paint goes where the crosshair is: two body hits freeze", () => {
    const { m, a, b } = duel(); const ev = run(m, 0.6, { a: { ...aimAt(a, b), fire: true } });
    assert.equal(b.frozen, true); assert.equal(ev.filter((e) => e.k === "mark").length, 2); assert.equal(ev.filter((e) => e.k === "tag").length, 1);
});
test("one paint to the head freezes", () => {
    const { m, a, b } = duel(); run(m, 0.02, { a: { ...aimAt(a, b, 1.4), fire: true } }); run(m, 0.4, {}); assert.equal(b.frozen, true); assert.equal(a.shots, 1);
});
test("a runner has to be led", () => {
    const miss = (lead) => { const { m, a, b } = duel(11.5); let hits = 0;
        const t = 11.5 / C.TUNE.speed, aim = aimAt(a, { x: b.x, y: 0, z: b.z + C.TUNE.walk * (lead ? t + 0.02 : 0) });
        C.step(m, STEP, { b: { yaw: Math.PI / 2, mx: -1 } }); b.z = -18; b.vz = C.TUNE.walk; b.vx = 0;
        const ev = run(m, 0.6, () => ({ a: { ...aim, fire: a.shots === 0 }, b: { yaw: Math.PI / 2, mx: -1 } })); hits = ev.filter((e) => e.k === "mark").length; return { hits, moved: b.z + 18 }; };
    const straight = miss(false), led = miss(true); assert.ok(Math.abs(led.moved) > 1.5, "the runner moved " + led.moved); assert.equal(straight.hits, 0); assert.equal(led.hits, 1);
});
test("shooting again while the marker is still cooling keeps the aim a number", () => {
    // Dec 27: a second shot inside about a third of a second read past the recoil pattern; the view went black and every paint hit someone
    for (const gap of [0.2, 0.27, 0.29, 0.31, 0.35, 0.4]) {
        const { m, a, b } = duel(); Object.assign(b, { x: a.x, z: a.z + 3.5 }); const aim = { yaw: C.yawTo(1, 0), pitch: 0 }, ev = [];
        for (let i = 0; i < 4; i++) ev.push(...run(m, 0.02, { a: { ...aim, fire: true } }), ...run(m, gap, { a: aim }));
        assert.ok(Number.isFinite(a.kp) && Number.isFinite(a.ky), "aim after a gap of " + gap); assert.equal(ev.filter((e) => e.k === "mark").length, 0, "nobody off to the side is hit");
    }
});
test("reload: the gold part finishes at once, outside it jams, and one try each", () => {
    const { m, a } = duel(); a.mag = 2; C.startReload(m, a); run(m, C.TUNE.reloadS * 0.6, {}); C.tapReload(m, a); assert.equal(a.mag, 10); assert.equal(a.reload, null);
    a.mag = 2; C.startReload(m, a); run(m, 0.1, {}); C.tapReload(m, a); assert.equal(a.reload.extra, C.TUNE.jamS); run(m, C.TUNE.reloadS * 0.6, {}); C.tapReload(m, a); assert.equal(a.mag, 2); run(m, C.TUNE.reloadS, {}); assert.equal(a.mag, 10);
});
test("the tank runs out, and only refill() (a right answer) fills it", () => {
    const { m, a, b } = duel(); b.shield = 999; const ev = run(m, 14, { a: { yaw: 0, pitch: 0.5, fire: true } });
    assert.equal(a.shots, C.TUNE.tank); assert.equal(a.tank, 0); assert.equal(ev.filter((e) => e.k === "dry").length >= 1, true); C.refill(a); assert.equal(a.tank, C.TUNE.tank);
});
test("frozen players can't move or be hit; thaw puts them home with a shield", () => {
    const { m, a, b } = duel(); C.freeze(m, b, "a"); const x = b.x; run(m, 0.5, { b: { yaw: 0, mz: 1 } }); assert.equal(b.x, x); assert.equal(C.damage(m, b, "a", 1), false);
    C.thaw(m, b); assert.equal(b.frozen, false); assert.ok(b.shield > 1.9); assert.ok(b.x > 16, "home side"); assert.equal(C.damage(m, b, "a", 2), false); assert.equal(a.team, 0);
});
test("nothing walks through cover or leaves the yard", () => {
    const { m, a } = duel(); Object.assign(a, { x: -4, z: 0 }); run(m, 2, { a: { yaw: -Math.PI / 2, mz: 1 } }); assert.ok(a.x < -1.5 - C.TUNE.r + 0.05, "stopped at the lighthouse: " + a.x);
    run(m, 6, { a: { yaw: Math.PI / 2, mz: 1, sprint: true } }); assert.ok(a.x >= -C.W);
});
test("computer players fight, come back, and never break", () => {
    for (const teams of [true, false]) {
        const m = C.makeMatch({ teams, seed: 11 }); for (let i = 0; i < 8; i++) C.addBot(m, { id: "b" + i, team: teams ? i % 2 : i, skill: ["easy", "med", "hard"][i % 3] });
        const ev = run(m, 90, {}); assert.ok(ev.filter((e) => e.k === "tag").length > 15); assert.ok(ev.filter((e) => e.k === "thaw").length > 8);
        for (const p of m.players) assert.ok(Number.isFinite(p.x) && Math.abs(p.x) <= C.W && Math.abs(p.z) <= C.D && p.y >= 0);
    }
});
test("two Chromebooks in one yard: hits, freezes, computer players and late seats", () => {
    const seats = [{ id: "u1", nm: "A", team: 0 }, { id: "u2", nm: "B", team: 1 }, { id: "bot-1-0", nm: "Pebble", team: 0, bot: 1 }], room = {};
    const side = (meId) => { const m = C.makeMatch({ teams: true, seed: 2 }), net = makeNet({ match: m, seats, meId, skill: "easy", channel: { send: (t) => { room[meId] = t; } } }); return { m, net, id: meId }; };
    const A = side("u1"), B = side("u2");
    const tick = (secs, inA = {}, inB = {}) => { for (let i = 0; i < secs / STEP; i++) for (const [S, k] of [[A, inA], [B, inB]]) { if (i % 6 === 0) S.net.hear({ ...room }); C.step(S.m, STEP, { [S.id]: typeof k === "function" ? k(S) : k }); for (const e of S.m.events.splice(0)) S.net.note(e); S.net.tick(STEP); } };
    const me = (S) => C.byId(S.m, S.id);
    for (const S of [A, B]) { Object.assign(C.byId(S.m, "u1"), { x: 16, z: -18 }); Object.assign(C.byId(S.m, "u2"), { x: 24, z: -18 }); me(S).shield = 0; }
    tick(0.6); assert.equal(A.net.host, true); assert.equal(B.net.host, false);
    Object.assign(C.byId(A.m, "bot-1-0"), { x: -25, z: 16 }); C.byId(A.m, "bot-1-0").bot.skill = { ...C.SKILLS.easy, react: 999, turn: 0 };
    assert.ok(Math.abs(C.byId(A.m, "u2").x - 24) < 0.3, "A sees B where B is"); assert.ok(room.u1.length < 600, "a small line: " + room.u1.length);
    tick(1, (S) => ({ ...aimAt(me(S), C.byId(S.m, "u2")), fire: me(S).shots < 2 }));
    assert.equal(me(B).frozen, true, "B froze on B's own screen"); tick(0.5); assert.equal(C.byId(A.m, "u2").frozen, true); assert.equal(C.byId(A.m, "u2").by, "u1"); assert.equal(C.byId(B.m, "bot-1-0").own, false);
    assert.ok(Math.hypot(C.byId(B.m, "bot-1-0").x - C.byId(A.m, "bot-1-0").x, C.byId(B.m, "bot-1-0").z - C.byId(A.m, "bot-1-0").z) < 1.5, "B sees the computer player where the host has it");
    const more = seats.concat({ id: "u3", nm: "C", team: 1 }); A.net.seats(more); B.net.seats(more); assert.equal(A.m.players.length, 4); tick(0.3); assert.equal(A.net.host, true);
});
test("a class is split into yards of up to eight, and a thin yard is filled", () => {
    for (const teams of [true, false]) {
        const players = {}; for (let i = 0; i < 29; i++) players["s" + String(i).padStart(2, "0")] = { nm: "N" + i, tm: i % 2 };
        P.assign(players, teams); const yards = [...new Set(Object.values(players).map((p) => p.mt))]; assert.equal(yards.length, 4);
        for (const y of yards) { const l = P.mates(players, y); assert.ok(l.length <= P.YARD && l.length >= 6); const s = P.seats(players, y, teams); assert.ok(s.length >= P.LEAST); if (teams) assert.equal(s.filter((x) => x.team === 0).length, s.filter((x) => x.team === 1).length); else assert.equal(new Set(s.map((x) => x.team)).size, s.length); }
        players.z1 = { nm: "Late", tm: P.side(players, "z1") }; P.place(players, "z1", teams); assert.ok(P.mates(players, players.z1.mt).length <= P.YARD);
    }
    const one = { a: { nm: "Solo", tm: 0 } }; P.assign(one, true); const s = P.seats(one, 1, true); assert.equal(s.length, 6); assert.equal(s.filter((x) => x.bot).length, 5);
});
test("the score: answers and freezes, checked again from the list", () => {
    const qs = [{ q: "2+2", a: "4", ch: null, f: "" }, { q: "3+3", a: "6", ch: null, f: "" }], s = C.fresh(2, 9), list = [], copy = C.fresh(2, 9);
    const does = (ev) => { const r = C.apply(s, ev, qs); if (r) list.push(ev); return r; };
    assert.equal(does(["a", C.nowQ(s), "999"]).ok, false); const q = C.nowQ(s); assert.equal(does(["a", q, qs[q].a]).ok, true); assert.equal(does(["t", 1]).n, 1); does(["o", 1]); assert.equal(s.sc, 200); assert.equal(does(["t", 60]), null, "more freezes than the paint could make");
    assert.equal(C.catchUp(copy, C.pack(0, list), qs), true); assert.equal(copy.sc, 200); assert.equal(copy.tg, 1); assert.equal(copy.r, 1);
});
console.log(n + " tests passed");
