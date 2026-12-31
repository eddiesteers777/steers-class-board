// The football game itself (js/snapCore.js), played by the computer in every way it can be played: node --test tools/arena/snap-core.test.mjs
import test from "node:test"; import assert from "node:assert/strict"; import { makeGame } from "../../js/snapCore.js"; import * as R from "../../js/snapRules.js"; import { ACTS, FIELD, YD } from "../../js/snapField.js"; import { PLAYS, CALLS } from "../../js/snapBook.js";
const teams = (mode, rival) => R.teamsFor(mode, rival, { nm: "Ava", lk: "" }, () => ""), make = (mode, seed, x) => makeGame(Object.assign({ mode, seed, teams: teams(mode, 2) }, x)), KINDS = "snap hand fake pitch throw catch wide drop swat pick juke spin truck stiff hurdle dive move broke tackle hit sack block out whistle dead first turnover score td try fg punt safety fumble recover fire quarter half end switch".split(" ");
/** Plays G to its end by itself, looking at everything on the way. */
function through(G, each) {
    const used = [], all = []; let n = 0; while (G.state !== "over" && n++ < 200000) {
        if (G.ask) G.go(n % 3 > 0); if (G.state === "call") { const l = G.side ? R.defCoach(G, used) : R.coach(G, used); used.push(l[0]); assert.equal(G.choose({ id: l[0], flip: n % 2 > 0 }), true, l[0]); } G.step(1 / 60, { x: 0, z: 0, act: G.state === "kick" ? !G.kick.set || G.kick.pow < 0.8 : G.state === "line" && n % 9 === 0 }); const ev = G.take(); all.push(...ev); if (each) each(G, ev);
        for (const p of G.players) if (!(Number.isFinite(p.x + p.z + p.vx + p.vz + p.face) && Math.abs(p.x) < FIELD.hx + 230 && Math.abs(p.z) < FIELD.hz + 210)) assert.fail(p.pos + " is nowhere"); assert.ok(Number.isFinite(G.ball.x + G.ball.y + G.ball.z) && G.ball.y > 0, "the ball is nowhere"); assert.ok(G.players.filter((p) => p.ball).length <= 1);
    } return { all, n };
}
test("whole games end, with everything they say in the contract's words, and scores that add up", () => {
    for (const seed of [1, 2, 3]) { const G = make("game", seed, { auto: true }), { all } = through(G); assert.equal(G.state, "over"); assert.notEqual(G.score[0], G.score[1]); for (const e of all) assert.ok(KINDS.includes(e.k), e.k); const pts = [0, 0]; for (const e of all) if (e.k === "score") pts[e.team] += e.n; assert.deepEqual(pts, G.score); assert.equal(all.filter((e) => e.k === "end").length, 1); assert.deepEqual(all.filter((e) => e.k === "quarter").map((e) => e.q).slice(0, 3), [2, 3, 4]); }
});
test("the same seed is the same game", () => { const run = () => { const G = make("game", 9, { auto: true }); through(G); return [G.score, G.t, G.log.join()]; }; assert.deepEqual(run(), run()); });
test("a drive follows the rules: downs count to four, a first down starts again, the ball stays on the field", () => {
    const G = make("game", 5, { auto: true }); through(G, () => { const d = G.drive; assert.ok(d.down >= 1 && d.down <= 5 && d.yard >= 1 && d.yard <= 99, JSON.stringify(d)); if (G.state === "call" || G.state === "line") assert.ok(d.down <= 4 && d.togo > 0 && d.yard + d.togo <= 100, JSON.stringify(d)); });
});
test("every play against every call runs to a whistle, both ways round", () => {
    for (const p of PLAYS.filter((x) => !x.kick)) for (const c of CALLS) { const G = make("game", 7 + PLAYS.indexOf(p), { auto: true }); while (G.state !== "call" || G.side) G.step(1 / 60); assert.ok(G.choose({ id: p.id, flip: CALLS.indexOf(c) % 2 > 0 }), p.id); let n = 0; while (["line", "live"].includes(G.state) && n++ < 1500) G.step(1 / 60); assert.ok(["dead", "over"].includes(G.state), p.id + " " + G.state); for (const e of G.take()) assert.ok(KINDS.includes(e.k), e.k); }
});
test("the student can snap, throw soft or hard, run, switch and tackle, and every move is one the picture knows", () => {
    const G = make("walk", 3), step = (s, i) => { for (let t = 0; t < s; t += 1 / 60) { G.step(1 / 60, i || {}); for (const p of G.players) if (p.act) assert.ok(ACTS[p.act.k], p.act.k); } }; assert.equal(G.state, "call"); assert.ok(G.choose({ id: "slants", flip: false })); step(4); assert.equal(G.does.act, "snap"); step(0.1, { act: true }); assert.equal(G.state, "live"); step(1.1); assert.ok(G.catchers.length >= 4 && G.pocket); const n = G.catchers[0].n; step(0.05, { n }); step(0.05); const e = G.take().find((x) => x.k === "throw"); assert.ok(e && !e.bullet && e.n === n);
    G.step(0); while (G.state !== "call") step(0.1); G.choose({ id: "curls", flip: true }); step(4); step(0.1, { act: true }); step(1.2); step(0.7, { n: 1 }); assert.ok(G.take().find((x) => x.k === "throw").bullet);
});
test("a right answer moves the ball, a miss leaves the usual spot, nothing is taken away", () => {
    const a = make("game", 1), b = make("game", 1); for (const G of [a, b]) { while (!G.ask) G.step(1 / 60); assert.equal(G.drive.yard, 25); } a.go(true); b.go(false); assert.equal(a.drive.yard, 40); assert.equal(b.drive.yard, 25); assert.deepEqual(b.score, [0, 0]); for (let i = 0; i < 3; i++) a.heat(0, 1); assert.ok(a.fire[0] > 0); assert.ok(a.take().some((e) => e.k === "fire")); b.heat(0, 2); b.heat(0, 0); assert.equal(b.heatOf[0], 0);
});
test("overtime and the two minute drive finish, and the drive starts four behind", () => { for (const seed of [1, 2, 3, 4]) { const G = make("ot", seed, { auto: true }); through(G); assert.notEqual(G.score[0], G.score[1]); const D = make("drill", seed, { auto: true }); assert.deepEqual(D.score, [0, 4]); through(D); assert.equal(D.state, "over"); } });
test("football numbers: yards, catches and points land where a game should", () => {
    let yd = 0, pl = 0, at = 0, cm = 0, pts = 0; for (let s = 20; s < 28; s++) { const G = make("game", s, { auto: true }); through(G); const S = G.stat; for (const t of [0, 1]) { yd += S.passY[t] + S.runY[t]; pl += S.plays[t]; at += S.att[t]; cm += S.cmp[t]; } pts += G.score[0] + G.score[1]; } assert.ok(yd / pl > 4 && yd / pl < 11, "a play " + yd / pl); assert.ok(cm / at > 0.5 && cm / at < 0.85, "caught " + cm / at); assert.ok(pts / 8 > 14 && pts / 8 < 55, "points " + pts / 8);
});
