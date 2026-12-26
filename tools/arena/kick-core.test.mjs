// Harbor Kickoff's match (js/kickCore.js), played whole with nobody watching: it always ends, the same seed is the same match, nothing breaks, harder clubs are harder, the math comes at the right pace, keepers save what they should, and offside is called by the real rule.
// node tools/arena/kick-core.test.mjs   (about 40 seconds)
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
    asks /= each; goals /= each; secs /= each; assert.ok(asks >= 7 && asks <= 20, asks + " questions a match"); assert.ok(goals >= 3 && goals <= 14, goals + " goals a match"); assert.ok(why.has("kickoff") && why.has("half") && why.has("goal"), [...why].join()); console.log("   5 v 5: " + asks.toFixed(1) + " questions, " + goals.toFixed(1) + " goals, " + Math.round(secs) + " seconds of play a match");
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
    /* somebody knocked over dips a hand 20 into the grass for a moment (the fall in js/kickAnim.js, as it was before the keepers changed) */ assert.ok(low > -21, "somebody is " + low.toFixed(1) + " under the grass"); assert.ok(tall < 230, "somebody is " + tall.toFixed(1) + " tall");
}
ok("nobody's arms or legs fly off, and nobody sinks into the grass, in a whole half");
/* ---------- keepers ---------- */
{
    const D = [[0, 0], [0, 0], [0, 0]], wide = [[0, 0], [0, 0]]; let held = 0, saves = 0, goals = 0; const N = 24; for (let s = 1; s <= N; s++) { const G = makeGame({ mode: "five", seed: s * 77, secs: 120, teams: teams("five", 2), auto: true }); let S = null; for (let i = 0; i < 60 * 900 && G.state !== "over"; i++) { G.step(DT, {}); for (const e of G.take()) { if (e.k === "shot") { const b = G.ball, gx = G.pitch.hx * (e.p.team ? -1 : 1), z = Math.abs(b.z + (b.vz * (gx - b.x)) / (b.vx || 1)) / G.pitch.goal.hw; S = { d: e.d / 60, z }; } else if ((e.k === "save" && !e.easy) || (e.k === "goal" && !e.own)) { const g = e.k === "goal" ? 0 : 1; if (!g) goals++; else { saves++; if (e.kind === "catch") held++; } if (S) { D[S.d < 6 ? 0 : S.d < 12 ? 1 : 2][g]++; if (S.d >= 12 && S.z < 1) wide[S.z < 0.66 ? 0 : 1][g]++; S = null; } } } } }
    const in_ = (q) => q[0] / (q[0] + q[1] || 1), [close, mid, far] = D.map(in_); console.log("   5 v 5, level clubs: " + (goals / N).toFixed(1) + " goals a match, saved " + Math.round((saves / (saves + goals)) * 100) + "%, went in: under 6 m " + Math.round(close * 100) + "%, 6 to 12 m " + Math.round(mid * 100) + "%, past 12 m " + Math.round(far * 100) + "%");
    assert.ok(goals / N > 6 && goals / N < 13, goals / N + " goals"); assert.ok(close > 0.7 && mid > 0.38 && mid < 0.62 && far > 0.12 && far < 0.36, [close, mid, far].join()); assert.ok(in_(wide[1]) > in_(wide[0]) + 0.03, "a corner beats the middle: " + wide.map(in_)); assert.ok(held > 0);
}
ok("keepers stop most shots from distance, close ones mostly still score, and a corner is worth aiming for");

/* ---------- offside ---------- */
/** A match with everyone put where we say: team 0's passer has the ball, one mate is up the pitch, and the line is their last defender. */
function staged({ mateX = 1500, line = 1100, ballX = 400, auto = false } = {}) {
    const G = makeGame({ mode: "match", seed: 11, secs: 600, teams: teams("match", 2), auto }); for (let i = 0; i < 600 && !(G.state === "live" && G.ball.by); i++) { if (G.ask) G.go(0); G.step(DT, {}); } for (let i = 0; i < 12; i++) G.step(DT, {}); G.take();
    const us = G.players.filter((p) => !p.team && !p.gk), th = G.players.filter((p) => p.team && !p.gk), a = us[0], m = us[1]; if (G.ball.by) G.ball.by.ball = false; for (const p of G.players) { p.vx = p.vz = 0; p.act = null; p.run = null; p.off = 0; p.sly = false; if (p.gk) { p.x = p.team ? 2650 : -2650; p.z = 0; } }
    th.forEach((p, i) => { p.x = line - (i ? 60 + i * 25 : 0); p.z = [900, -900, 1100, -1100, 1300, -1300, 1400, -1400, 1500, -1500][i]; }); us.forEach((p, i) => { if (i > 1) { p.x = -300 - i * 90; p.z = -800 + i * 160; } }); a.x = ballX; a.z = 0; a.face = Math.PI / 2; const b = G.ball; Object.assign(b, { x: a.x, z: 0, y: BALL, vx: 0, vy: 0, vz: 0, by: null, held: false, last: a, to: null, kind: "", net: 0 }); return { G, a, m, b, mateX };
}
/** a passes to m, with the student's own button: m stands where we said until the kick. */
function passTo({ G, a, m, b, mateX }) { for (let i = 0; i < 40 && b.by !== a; i++) { b.x = a.x + 15; b.z = a.z; b.vx = b.vz = 0; a.off = 0; G.step(DT, { x: 0.01, z: 0 }); } assert.equal(b.by, a, "the passer has it"); G.take(); m.x = mateX; m.z = 60; m.vx = m.vz = 0; for (let i = 0; i < 60; i++) { G.step(DT, { x: 1, z: 0.05, pass: i < 3 }); if (G.take().some((e) => e.k === "pass")) return; } assert.fail("no pass"); }
{
    const run = (o) => { const t = staged(o), { G, m, b } = t; passTo(t); let got = null; for (let i = 0; i < 180 && !G.off && !got; i++) { G.step(DT, {}); G.take(); if (b.by === m) got = m; } return { G, off: G.off, got, ...t }; };
    const far = run({ mateX: 1500 }); assert.ok(far.off, "past the last defender: offside"); assert.equal(far.off.p, far.m); assert.equal(far.off.by, far.a); assert.equal(far.off.mine, true); assert.equal(far.off.team, 0); assert.equal(far.G.why, "free"); assert.equal(far.G.due, 1); assert.ok(Math.abs(far.off.x - 1100) < 130, "the line is the last defender's: " + far.off.x); assert.ok(Math.abs(far.off.at[0] - 1500) < 60); assert.equal(far.G.stat.off[0], 1);
    const near = run({ mateX: 950 }); assert.equal(near.off, null, "behind the last defender is fine"); assert.equal(near.got, near.m);
    const own = run({ mateX: -400, ballX: -1400, line: -900 }); assert.equal(own.off, null, "nobody is offside in their own half"); const back = run({ mateX: 1500, ballX: 1800 }); assert.equal(back.off, null, "behind the ball is fine");
    for (let i = 0; i < 60 * 8 && far.G.state !== "live"; i++) { if (far.G.ask) far.G.go(1); far.G.step(DT, {}); } assert.equal(far.G.state, "live"); assert.equal(far.G.off, null, "the call is put away when play goes on"); assert.equal(far.G.ball.by.team, 1, "their free kick");
}
ok("offside: past the second last defender, in their half and ahead of the ball is called; level, behind the ball or in your own half is not; the other side gets a free kick");
{   // throw-ins, corners and goal kicks: everyone up past the line, and nothing is called when one of them gets it
    let took = 0; const seen = new Set(); for (let s = 1; s <= 40 && !(took >= 5 && seen.size > 1); s++) { const G = makeGame({ mode: "match", seed: s * 13, secs: 180, auto: true, teams: teams("match", 2) }); let T = null; for (let i = 0; i < 60 * 900 && G.state !== "over"; i++) { G.step(DT, {}); for (const e of G.take()) { if (e.k === "go") T = ["throw", "corner", "goalkick"].includes(e.why) ? { team: e.team, why: e.why, kicked: false } : null; else if (T && !T.kicked && ["pass", "lob", "head"].includes(e.k)) T.kicked = true; else if (T && ["win", "set"].includes(e.k)) T = null; if (e.k === "offside") assert.ok(!T, "called from a " + (T && T.why)); }
        if (T && !T.kicked) { const S = T.team ? -1 : 1, L = Math.max(...G.players.filter((p) => p.team !== T.team && !p.gk).map((p) => p.x * S)); G.players.forEach((p) => { if (p.team === T.team && !p.gk && p !== G.ball.by) p.x = S * Math.min(2600, Math.max(L, 0, G.ball.x * S) + 60); }); }
        const p = G.ball.by; if (T && T.kicked && p) { if (p.team === T.team) { took++; seen.add(T.why); } T = null; } } }
    assert.ok(took >= 3 && seen.size >= 2, took + " from " + [...seen]);
}
ok("nobody is offside straight from a throw-in, a corner or a goal kick");
{   // a second referee, working only from what anyone can see, watches whole matches: every call right, none missed
    let calls = 0, five = 0, exempt = 0; const N = 18, by = [0, 0]; for (let s = 1; s <= N; s++) {
        const G = makeGame({ mode: "match", seed: s * 61 + 7, secs: 180, auto: s % 3 !== 0, teams: teams("match", s % 6) }), rnd = random(s), B = s % 3 ? () => ({}) : student(G, rnd); let J = null, free = null; for (let i = 0; i < 60 * 1500 && G.state !== "over"; i++) {
            const pre = G.players.map((p) => p.x), bx = G.ball.x; G.step(DT, B()); for (const e of G.take()) {
                if (e.k === "go") free = ["throw", "corner", "goalkick"].includes(e.why) ? e.team : null;
                if (["pass", "lob", "shot", "head"].includes(e.k)) { const t = e.p.team, S = t ? -1 : 1, xs = G.players.filter((q) => q.team !== t).map((q) => pre[q.id] * S).sort((a, c) => c - a), L = Math.max(xs[1], bx * S, 0); J = { t, p: e.p, ex: free === t, off: new Map(G.players.filter((q) => q.team === t && q !== e.p).map((q) => [q, pre[q.id] * S - L])) }; if (free === t) free = null; }
                if (e.k === "offside") { calls++; by[e.team]++; assert.ok(J && !J.ex && J.t === e.team && J.off.get(e.p) > 5, "a wrong call in match " + s + " at " + G.t.toFixed(1)); assert.equal(G.due, 1 - e.team); J = null; }
                if (e.k === "win" || e.k === "set" || ((e.k === "tackle" || e.k === "slide") && e.won)) J = null;
            }
            const p = G.ball.by; if (p && J) { if (p.team === J.t && p !== J.p && J.off.get(p) > 25) { if (J.ex) exempt++; else assert.fail("a missed offside in match " + s + " at " + G.t.toFixed(1)); } J = null; } if (G.ask) G.go(rnd() < 0.7 ? 0 : 1);
        }
    }
    for (let s = 1; s <= 4; s++) { const G = makeGame({ mode: "five", seed: s * 5, secs: 90, auto: true, teams: teams("five", 3) }); for (let i = 0; i < 60 * 600 && G.state !== "over"; i++) { G.step(DT, {}); for (const e of G.take()) if (e.k === "offside") five++; } } assert.equal(five, 0, "none in 5 v 5");
    console.log("   offside: " + (calls / N).toFixed(1) + " a match (" + by.join(" ours, ") + " theirs)"); assert.ok(calls / N > 0.2 && calls / N < 4, calls / N + " a match");
}
ok("a second referee agrees with every offside call in whole matches and finds none missed, there are a few a match at most, and none in 5 v 5");
console.log("# all " + n + " pass");
