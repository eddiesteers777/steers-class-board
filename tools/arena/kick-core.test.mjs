// Harbor Kickoff's match (js/kickCore.js), played whole with nobody watching: it always ends, the same seed is the same match, nothing breaks, harder clubs are harder, and the math comes at the right pace.
// node tools/arena/kick-core.test.mjs   (about 20 seconds)
import assert from "node:assert/strict"; import { makeGame } from "../../js/kickCore.js"; import { PITCH, ACTS, BALL, inside } from "../../js/kickField.js"; import * as R from "../../js/kickRules.js"; import { skeleton } from "../../js/hoopsMoves.js"; import { makeAnim } from "../../js/kickAnim.js";
let n = 0; const ok = (t) => console.log("ok " + ++n + " - " + t), DT = 1 / 60, random = (r) => () => ((r = (Math.imul(r, 1103515245) + 12345) >>> 0) / 4294967296), teams = (mode, rival) => R.teamsFor(mode, rival, { nm: "You", lk: "" }, () => "");
const fit = (G) => { for (const p of G.players) { assert.ok(Number.isFinite(p.x + p.y + p.z + p.vx + p.vz + p.face), p.nm + " is nowhere"); if (p.act) assert.ok(ACTS[p.act.k] && p.act.t >= 0, "no such move: " + p.act.k); assert.ok(Math.abs(p.x) < G.pitch.hx + 400 && Math.abs(p.z) < G.pitch.hz + 400, p.nm + " left the ground"); } const b = G.ball; assert.ok(Number.isFinite(b.x + b.y + b.z + b.vx + b.vy + b.vz)); assert.ok(b.y > BALL - 1 && b.y < 2600, "the ball is at " + b.y); };
/** Somebody about as good as a student: sees things late, runs at goal, passes when crowded, shoots when close. */
function student(G, rnd) {
    let t = 0, act = null, dir = [1, 0]; return () => {
        t -= DT; const me = G.me, b = G.ball, P = G.pitch, I = { x: 0, z: 0 }; if (act && (act.t -= DT) <= 0) act = null; const foes = G.players.filter((p) => p.team === 1), D = (a, c) => Math.hypot(a.x - c.x, a.z - c.z), near = Math.min(...foes.filter((f) => !f.gk).map((f) => D(f, me)), 9e9), far = Math.hypot(P.hx - me.x, me.z);
        const S = G.pens; if (S) { if (S.phase === "aim" && S.turn === 0) { if (!act && Math.abs(S.aim.z) > 90 + rnd() * 60) { act = { k: "shoot", t: 0.3 + rnd() * 0.5 }; t = 1.5; } I.z = act ? 0 : dir[1]; if (act) I.shoot = true; else dir = [0, S.shots[0].length % 2 ? 1 : -1]; } else if (S.turn === 1 && S.phase !== "aim") { I.z = dir[1]; I.shoot = S.phase === "fly"; } else { t = 0; dir = [0, rnd() < 0.5 ? -1 : 1]; } return I; }
        if (b.by === me) {
            if (t <= 0) { t = 0.18 + rnd() * 0.2; if (far < P.hx * 0.55 && !act && rnd() < 0.6) act = { k: "shoot", t: 0.15 + rnd() * 0.4, z: rnd() < 0.5 ? -1 : 1 }; else if (near < 120 && rnd() < 0.55 && !act) { const m = G.players.filter((p) => p.team === 0 && p !== me && !p.gk).map((p) => [Math.min(...foes.map((f) => D(f, p))) + (p.x - me.x) * 0.3, p]).sort((a, c) => c[0] - a[0])[0]; if (m) { const l = D(m[1], me); dir = [(m[1].x - me.x) / l, (m[1].z - me.z) / l]; act = { k: rnd() < 0.25 ? "thru" : "pass", t: 0.05 + rnd() * 0.15 }; } } else { const a = Math.atan2(-me.z * 0.6, P.hx - me.x); dir = [Math.cos(a), Math.sin(a)]; } }
            I.x = dir[0]; I.z = dir[1]; if (act && act.k === "shoot") { I.z = act.z * 0.8; I.x = 0.6; } I.run = near > 90; if (act) I[act.k] = true;
        } else { const go = b.by ? b.by.team === 1 : b.to !== me; if (go) { const dx = b.x + b.vx * 0.2 - me.x, dz = b.z + b.vz * 0.2 - me.z, l = Math.hypot(dx, dz) || 1; I.x = dx / l; I.z = dz / l; I.run = l > 120; if (b.by && l < 62 && t <= 0) { t = 0.5 + rnd() * 0.4; act = { k: "shoot", t: 0.05 }; } if (b.by && l > 500 && t <= 0) { t = 0.6; act = { k: "pass", t: 0.05 }; } if (act && act.k !== "thru") I[act.k] = true; } } return I;
    };
}
function play(mode, rival, seed, { right = 0.75, rnd = random(seed * 7 + 1), secs = mode === "match" ? 180 : mode === "five" ? 120 : 60, gap } = {}) {
    const G = makeGame({ mode, seed, secs, teams: teams(mode, rival), ...(gap ? { gap } : {}) }), B = student(G, rnd), asks = [], said = {}; let i = 0; for (; i < 60 * 1200 && G.state !== "over"; i++) { G.step(DT, B()); if (i % 7 === 0) fit(G); for (const e of G.take()) said[e.k + (e.why ? ":" + e.why : "")] = (said[e.k + (e.why ? ":" + e.why : "")] || 0) + 1; if (G.ask) { asks.push([G.t, G.why]); assert.equal(G.state, "set", "a question only while play is stopped"); const good = rnd() < right; if (good) G.heat(0, 1); G.go(good ? 0 : 1); assert.equal(G.ask, false); } } assert.equal(G.state, "over", mode + " never ended"); return { G, asks, said, secs: G.t };
}

for (const mode of ["five", "match"]) { const once = (seed) => { const G = makeGame({ mode, seed, secs: 60, teams: teams(mode, 2), auto: true }); let sum = 0; for (let i = 0; i < 60 * 400 && G.state !== "over"; i++) { G.step(DT, {}); G.take(); assert.equal(G.ask, false); if (i % 5 === 0) fit(G); sum = (sum * 31 + Math.round(G.ball.x * 10) + Math.round(G.players[3].z * 10)) % 1e9; } assert.equal(G.state, "over"); return sum + ":" + G.score.join(); }; assert.equal(once(5), once(5)); assert.notEqual(once(5), once(6)); }
ok("the same seed is the same match to the last step, another seed is another match, and both ways of playing always end");
{
    let asks = 0, goals = 0, secs = 0, each = 0; const why = new Set(); for (let s = 1; s <= 8; s++) { const r = play("five", s % 4, s * 131); asks += r.asks.length; goals += r.G.score[0] + r.G.score[1]; secs += r.secs; each++; r.asks.forEach(([t, w], i) => { why.add(w); if (i && !["goal", "half"].includes(w)) assert.ok(t - r.asks[i - 1][0] > 8, "two questions " + (t - r.asks[i - 1][0]).toFixed(1) + " seconds apart"); }); }
    for (let s = 1; s <= 3; s++) { const r = play("match", 1, s * 17); r.asks.forEach(([, w]) => why.add(w)); assert.ok(r.asks.length >= 6, "11 v 11 asked only " + r.asks.length); }
    asks /= each; goals /= each; secs /= each; assert.ok(asks >= 7 && asks <= 20, asks + " questions a match"); assert.ok(goals >= 3 && goals <= 22, goals + " goals a match"); assert.ok(why.has("kickoff") && why.has("half") && why.has("goal"), [...why].join()); console.log("   5 v 5: " + asks.toFixed(1) + " questions, " + goals.toFixed(1) + " goals, " + Math.round(secs) + " seconds of play a match");
}
ok("a match has a steady run of questions, only where play has stopped, and plenty happens between them");
{
    const wins = [0, 5].map((rival) => { let w = 0, d = 0; for (let s = 1; s <= 7; s++) { const { G } = play("five", rival, s * 991); d += G.score[0] - G.score[1]; if (G.score[0] > G.score[1]) w++; } return [w, d]; }); assert.ok(wins[0][0] >= 5, "the first club is too hard: " + wins[0]); assert.ok(wins[1][0] <= 3, "the last club is too easy: " + wins[1]); assert.ok(wins[0][1] > wins[1][1] + 8);
}
ok("a student mostly beats the first club, and mostly loses to the last");
{
    for (let s = 1; s <= 6; s++) { const { G, asks } = play("pens", s % 6, s * 37); const [a, b] = G.score, K = G.pens; assert.notEqual(a, b, "a shootout has a winner"); assert.ok(asks.length >= 3, "a question a kick: " + asks.length); assert.ok(K); }
    const rate = [0, 1].map((good) => { let a = 0, k = 0; for (let s = 1; s <= 16; s++) { const l = play("pens", 2, s * 53, { right: good }).G.pens.shots[0]; a += l.filter(Boolean).length; k += l.length; } return a / k; }); assert.ok(rate[1] > rate[0] + 0.03, "right answers help in a shootout: " + rate.map((v) => v.toFixed(2))); assert.ok(rate[0] > 0.2 && rate[1] < 0.9, String(rate));
}
ok("a shootout always has a winner, and a right answer makes a goal likelier");
{
    const G = makeGame({ mode: "five", seed: 4, secs: 120, teams: teams("five", 0) }); G.step(DT, {}); assert.ok(G.ask && G.why === "kickoff"); const at = G.players.map((p) => [p.x, p.z]).join(), clock = G.clock; for (let i = 0; i < 600; i++) G.step(DT, { x: 1, z: 0, shoot: i % 2 === 0 }); assert.equal(G.state, "set"); assert.equal(G.clock, clock, "the clock waits for the answer"); void at;
    G.go(1); assert.equal(G.poss, 1); for (let i = 0; i < 60 * 6 && G.state !== "live"; i++) G.step(DT, {}); assert.equal(G.state, "live"); const H = makeGame({ mode: "five", seed: 4, secs: 120, teams: teams("five", 0) }); H.step(DT, {}); H.go(0); assert.equal(H.poss, 0); for (let i = 0; i < 60 * 6 && H.state !== "live"; i++) H.step(DT, {}); assert.ok(H.ball.by === H.me, "right: the student has the ball");
}
ok("the match waits for the answer as long as it takes; right is your ball, a miss is theirs");
{
    const G = makeGame({ mode: "walk", seed: 2, secs: 1e9, teams: teams("walk", 0) }), B = student(G, random(3)); for (let i = 0; i < 60 * 60; i++) { G.step(DT, B()); G.take(); assert.ok(!G.ask && G.state !== "over"); if (i % 7 === 0) fit(G); }
    for (const P of Object.values(PITCH)) { assert.ok(inside(P, 0, 0) && !inside(P, P.hx + 20, 0)); assert.ok(P.goal.hw > 100 && P.goal.h > 100); }
}
ok("a kickabout never stops and never asks");
{
    const G = makeGame({ mode: "five", seed: 9, secs: 60, teams: teams("five", 3), auto: true }), A = new Map(G.players.map((p) => [p.id, makeAnim()])); let low = 9, tall = 0; for (let i = 0; i < 60 * 90 && G.state !== "over"; i++) { G.step(DT, {}); G.take(); for (const p of G.players) { const P = A.get(p.id).step(p, DT, { ball: G.ball, near: true, dead: G.state === "over" || G.state === "goal" }); if (i % 4) continue; assert.ok(P.every(Number.isFinite), p.act && p.act.k); const B = skeleton(P); for (const j of B) { low = Math.min(low, j[0][1]); tall = Math.max(tall, j[0][1]); assert.ok(Math.abs(j[0][0]) < 160 && Math.abs(j[0][2]) < 160, "a joint is a long way from its player"); } } }
    assert.ok(low > -16, "somebody is " + low.toFixed(1) + " under the grass"); assert.ok(tall < 230, "somebody is " + tall.toFixed(1) + " tall");
}
ok("nobody's arms or legs fly off, and nobody sinks into the grass, in a whole half");
console.log("# all " + n + " pass");
