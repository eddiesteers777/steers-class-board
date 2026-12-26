import { makeGame } from "../../../js/hoopsCore.js";
// the computer plays itself: does a whole game end, and how does it go?
const N = +process.argv[2] || 6, mode = process.argv[3] || "one"; let nan = 0; const tot = {};
for (let s = 1; s <= N; s++) { const n = { one: 1, two: 2, full: 3 }[mode], mk = (t, k) => Array.from({ length: n }, (_, i) => ({ nm: t + i, skill: k })), G = makeGame({ mode, seed: s, teams: [mk("a", 0.6), mk("b", 0.6)] }); G.me = null; G.check(0); let t = 0; const ev = {};
    for (; t < 600; t += 1 / 60) { G.step(1 / 60); for (const e of G.take()) { ev[e.k] = (ev[e.k] || 0) + 1; if (e.k === "next") G.check(e.team); if (e.k === "score") ev["s_" + e.kind] = (ev["s_" + e.kind] || 0) + 1; } if (G.players.some((p) => !Number.isFinite(p.x + p.z + p.y + p.face + p.pose[4])) || !Number.isFinite(G.ball.x + G.ball.y + G.ball.z)) { nan++; console.log("NaN at", t, G.players.map((p) => [p.x, p.act && p.act.k])); break; } if (G.state === "over") break; }
    console.log(s, G.score.join("-"), G.state, t.toFixed(0) + "s", JSON.stringify(ev)); }
