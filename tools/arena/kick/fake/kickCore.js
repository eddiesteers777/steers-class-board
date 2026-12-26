// A stand-in for js/kickCore.js, only for trying the page (tools/arena/kick/shoot.mjs FAKE=1): same names and shapes as BUILD.md, none of the real soccer. Dec 26 2026.
import { PITCH, ON } from "./kickField.js?v=1";
export function makeGame(o) {
    const P = PITCH[ON[o.mode]], events = [], say = (k, x) => events.push({ k, ...x }); let id = 0, askAt = 25, downShoot = false;
    const players = o.teams.flatMap((l, team) => l.map((m, i) => ({ id: id++, team, nm: m.nm, lk: m.lk, no: m.no, gk: i === l.length - 1 && o.mode !== "walk" || (o.mode === "walk" && team === 1), role: "fw", x: team ? 300 + i * 90 : -300 - i * 90, y: 0, z: ((i % 5) - 2) * 220, vx: 0, vz: 0, face: 0, ball: false, act: null })));
    const G = { mode: o.mode, pitch: P, players, me: players[0], ball: { x: 0, y: 7, z: 0, by: players[0], vx: 0, vz: 0 }, score: [0, 0], state: o.mode === "walk" ? "live" : "set", why: o.mode === "pens" ? "pen" : "kickoff", due: 0, ask: o.mode !== "walk", spot: [0, 0], t: 0, fire: [0, 0], heatOf: [0, 0], meter: null, clock: { half: 1, left: o.secs, min: 0 }, pens: o.mode === "pens" ? { turn: 0, shots: [[], []], of: 5, phase: "aim", aim: { z: 0, y: 60 } } : null };
    G.take = () => events.splice(0); G.heat = (t, n) => { G.heatOf[t] = Math.min(3, G.heatOf[t] + n); if (G.heatOf[t] === 3) { G.fire[t] = 30; say("fire", { team: t }); } };
    G.go = (t) => { if (G.state !== "set") return; if (t) G.heatOf[0] = 0; G.state = "live"; G.ask = false; G.ball.by = G.players.find((p) => p.team === t) || players[0]; G.me = players[0]; say("go", { team: t, why: G.why }); say("whistle", { n: 1 }); };
    const stop = (why, ask, due = 0) => { G.state = "set"; G.why = why; G.ask = ask; G.due = due; say("set", { why, due, ask }); };
    G.step = (dt, inp) => {
        G.t += dt; G.clock.min = Math.min(90, (G.t / ((o.secs || 1) * 2)) * 90); const me = G.me, b = G.ball; if (G.state === "over") return;
        if (G.state === "live") { me.x = Math.max(-P.hx, Math.min(P.hx, me.x + (inp.x || 0) * (inp.run ? 430 : 300) * dt)); me.z = Math.max(-P.hz, Math.min(P.hz, me.z + (inp.z || 0) * 300 * dt)); }
        if (inp.shoot && G.state === "live") G.meter = { k: "shoot", v: Math.min(1, (G.meter ? G.meter.v : 0) + dt * 1.2) };
        if (!inp.shoot && downShoot && G.meter) { G.meter = null; say("shot", { p: me }); if (G.pens) { const ok = G.pens.turn === 0; G.pens.shots[G.pens.turn].push(ok ? 1 : 0); say("pen", { ok, team: G.pens.turn }); G.pens.turn ^= 1; if (G.pens.shots[1].length >= 5) { G.state = "over"; say("end", { team: 0 }); } else stop("pen", true, G.pens.turn); } else { say("net", {}); say("goal", { team: 0, p: me }); G.score[0]++; stop("goal", o.mode !== "walk", 1); if (o.mode === "walk") G.state = "live"; } }
        downShoot = !!inp.shoot; if (b.by) { b.x = b.by.x + 26; b.z = b.by.z; }
        if (o.mode === "five" || o.mode === "match") { if (G.state === "live" && G.t > askAt) { askAt += 25; stop("corner", true, 0); } if (Number.isFinite(o.secs) && G.t > o.secs * 2 && G.state !== "over") { G.state = "over"; say("end", { team: G.score[0] > G.score[1] ? 0 : -1 }); } }
    };
    return G;
}
