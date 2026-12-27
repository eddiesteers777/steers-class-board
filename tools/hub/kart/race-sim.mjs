/* Whole kart races without a picture (QUEUE 404): used by tools/hub/kart-race.test.mjs, medals.mjs and balance.mjs.
     race({ road, level, kind, who, laps, seed, rivals, body, ghost, best, secs, boxes, right }) -> what happened        steps the mode as js/kartView.js does: before, every kart, meet, tow, after
     boxes: "ask" or "open" puts item boxes in (js/kartItems.js); right: how many of their answers are right, 0 to 1; they use what they win about a second later, on a straight
     PUPILS: made-up students at the keys. They see late (delay), hold keys all or nothing, and know the road more or less: "new" (first time, never drifts), "some" (a few races), "good" (practised), "keen" (many hours: knows the line and
     the drifts, but still has only keys, held or not, changed at most ten times a second and a tenth of a second late) */
import { open, ROADS, U, LOOPS } from "../../../js/kartMap.js?v=1";
import { DT, newKart, step, meet, tow, TUNE } from "../../../js/kartCore.js?v=1";
import { RIVALS, feelOf } from "../../../js/kartGarage.js?v=1";
import { dress } from "../../../js/kartThings.js?v=1";
import { makeRace } from "../../../js/kartRace.js?v=1";
import { newDriver, lineOf, ACE } from "../../../js/kartDrivers.js?v=1";
export const world = open(), dressed = dress(world);
export const dice = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), feel = (r) => feelOf(r);
export const input = () => ({ steer: 0, gas: 0, brake: 0, drift: false, help: 0, top: 1 }), kart = (r) => ({ ...r, me: false, k: newKart({ feel: feel(r) }), input: input() });
export const PUPILS = {
    first: { feel: 0.08, delay: 0.32, look: 0.24, dead: 0.2, line: 0, slide: 0, lift: 9, brake: 0.01, nap: 2.6, trick: 0, start: 0 },   // never held a wheel, on a phone: sees the bend late, turns too long, never lets go of the gas
    new: { feel: 0.2, delay: 0.24, look: 0.42, dead: 0.13, line: 0.15, slide: 0, lift: 0.75, brake: 1.25, nap: 5, trick: 0, start: 0.15 }, some: { feel: 0.24, delay: 0.19, look: 0.4, dead: 0.09, line: 0.5, slide: 0.45, aim: 2, lift: 0.6, brake: 1.0, nap: 11, trick: 0.2, start: 0.4 },
    hands: { feel: 0, delay: 0.1, look: 0.3, dead: 99, line: 0, slide: 0, lift: 99, brake: 0.01, nap: 99, trick: 0, start: 0 },
    good: { feel: 0.25, delay: 0.13, look: 0.38, dead: 0.06, line: 0.85, slide: 0.9, aim: 3, lift: 0.55, brake: 0.8, nap: 30, trick: 0.8, start: 0.8 },
};
function pupil(q, road, mode, rnd) {
    const line = lineOf(world, road), car = mode.cars[0], k = car.k, seen = [], inp = input(); let nap = q.nap * (0.5 + rnd()), asleep = 0, slide = 0, gate = -1, will = false, trick = false, t = 0, begin = rnd() < q.start ? -(0.05 + 0.4 * rnd()) : -9;
    return (clock) => {
        t += DT; if (clock < 0) { inp.gas = 1; inp.drift = clock > begin && begin > -1; inp.steer = 0; return inp; } if (clock < 0.1) inp.drift = false;
        const T = car.T, v = Math.max(200, k.v), s = T.s + 220 + v * q.look, a = line.A[Math.round(s / road.step) % road.n] * q.line, p = road.place(s, a), dir = road.dir(T.s), e = wrap(Math.atan2(p[0] - k.x, p[2] - k.z) - k.dir) - k.turn * q.feel - wrap(k.yaw - k.dir) * 0.7, turn = road.curv(T.s + v * 0.35), back = Math.abs(wrap(k.yaw - Math.atan2(dir[0], dir[1]))) > 1.7; let big = 0; for (let j = 0; j < 8; j++) big = Math.max(big, Math.abs(road.curv(T.s + j * v * 0.08)));
        seen.push([e, turn, big, back]); while (seen.length > q.delay / DT) seen.shift(); const [E, C, B] = seen[0]; if ((nap -= DT) < 0) { nap = q.nap * (0.5 + rnd()); asleep = 0.35 + 0.3 * rnd(); } if ((asleep -= DT) > 0) return inp;
        inp.steer = Math.abs(E) > (inp.steer && Math.sign(inp.steer) === Math.sign(E) ? q.dead * 0.35 : q.dead) ? Math.sign(E) : 0; const need = v * B; inp.gas = Math.abs(E) > q.lift && k.v > 10 * U ? 0 : 1; inp.brake = need > 1.5 / q.brake + 0.35 && k.v > 15 * U ? 1 : 0;
        if (k.stuck > 0.6) { inp.back = 0.9; } if (inp.back > 0) { inp.back -= DT; inp.gas = 0; inp.brake = 1; inp.drift = false; return inp; }
        let hold = false; if (k.drift) { slide += DT; hold = k.tier < q.aim && Math.abs(C) > 1 / 4200 && Math.sign(C) === k.drift && Math.abs(T.a) < road.half + 120; if (!hold && !k.tier && slide < 1.4 && Math.abs(T.a) < road.half - 40) hold = true; }
        else if (k.up && q.slide && k.road === road && Math.abs(T.a) < road.half - 60 && Math.abs(E) < 0.5 && Math.abs(C) > 1 / 2700 && Math.sign(C) === inp.steer && !k.held) { const g = Math.round(T.s / 900); if (g !== gate) { gate = g; will = rnd() < q.slide; } hold = will; slide = 0; }
        if (!k.up && !k.drift && !k.hopped && Math.abs(T.a) < road.half) { if (k.air < 0.05) trick = rnd() < q.trick; hold = trick && k.air > 0.06 && k.lip < 0.3 && !k.tricked && !k.held; } inp.drift = hold; return inp;
    };
}
function keen(road, mode, rnd) {
    const car = mode.cars[0], d = newDriver({ world, road, rider: { k: car.k, input: input() }, my: { ...ACE, tidy: 0.9, bias: (rnd() - 0.5) * 60, wander: 25, phase: rnd() * 6, turn: 0.93, drift: 0.85, trick: 0.8, slips: 0.6, late: 0.1, brakes: 18 * U }, rnd }), late = [], inp = input(); let left = 0, owed = 0, first = -0.05 - 0.4 * rnd();
    return (clock) => {
        inp.gas = 1; if (clock < 0) { inp.drift = clock > first; return inp; } const w = d.think(DT, car, mode.cars, true); late.push([w.steer, w.gas, w.brake]); if (late.length > 6) late.shift(); const [st, g, b] = late[0]; inp.gas = g > 0.5 ? 1 : 0; inp.brake = b > 0.3 ? 1 : 0; inp.drift = w.drift;
        owed += (st - inp.steer) * DT; if ((left -= DT) <= 0) { const v = st + owed * 8, key = v > 0.5 ? 1 : v < -0.5 ? -1 : 0; if (key !== inp.steer) { inp.steer = key; left = 0.1; } } owed = Math.max(-0.12, Math.min(0.12, owed)); return inp;
    };
}
export function race(q) {
    const rnd = dice(q.seed || 1), road = ROADS[q.road], body = q.body || "launch", me = { id: "me", name: "You", me: true, body, tint: "coral", number: 8, k: newKart({ feel: feel({ body, wheels: q.wheels, engine: q.engine }) }), input: input() }, pool = RIVALS.slice(); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const mode = makeRace({ world, dressed, road: q.road, laps: q.laps || 3, me, rivals: q.kind === "trial" ? [] : (q.rivals || pool.slice(0, 5)).map(kart), level: q.level || 0, kind: q.kind || "race", boxes: q.boxes || "", ghost: q.ghost, best: q.best, rnd }), ks = mode.riders.map((r) => r.k), out = { mode, evs: [], walls: 0, mine: 0, overtakes: 0, leads: 0, resc: 0, bumps: 0, off: 0, t: 0, places: [], marks: [], sum: 0 };
    const p = q.who === "ace" ? null : q.who === "keen" ? keen(road, mode, rnd) : pupil(PUPILS[q.who || "some"], road, mode, rnd), ace = p ? null : newDriver({ world, road, rider: { k: me.k, input: input() }, my: { ...ACE, ...(q.my || {}) }, rnd: () => 0.5 }), none = { ...input(), gas: 1 }; let order = "", first = "", clock = -3.6, stood = 0, came = 0, held = 0; const luck = dice((q.seed || 1) + 977);
    for (let i = 0; i < (q.secs || 260) / DT; i++) {
        const go = mode.hud().phase === "go"; if (mode.halt) { out.asked2 = (out.asked2 || 0) + 1; mode.answer(luck() < (q.right == null ? 1 : q.right)); mode.go(); } if (go && me.k.item && !me.k.using) { held += DT; if (held > 0.9 && me.k.up && me.k.boost <= 0.05 && Math.abs(road.curv(road.wrap(mode.cars[0].T.s + 500))) < 1 / 2200 && mode.use()) held = 0.2; } else if (!me.k.item) held = 0; const inp = p ? p(clock) : go ? ace.think(DT, mode.cars[0], mode.cars, true) : clock > -0.1 ? { ...none, drift: true } : none; if (q.help != null) inp.help = q.help; mode.before(DT, inp); for (const r of mode.riders) step(r.k, r.input, world, DT); if (q.each) q.each(mode, clock); meet(ks); tow(ks, DT);
        for (const [i, r] of mode.riders.entries()) for (const e of r.k.ev) { if (e.t === "wall") { if (i) out.walls++; else out.mine++; out.marks.push(["wall", r.id, Math.round(mode.cars[i].T.s), Math.round(mode.cars[i].T.a), +e.hard.toFixed(1)]); } if (e.t === "bump") out.bumps++; }
        mode.after(DT); if (p && go) { const c = mode.cars[0]; if (c.total > came + 150) { came = c.total; stood = 0; } else if ((stood += DT) > 5) { stood = 0; came = c.total - 1500; out.asked = (out.asked || 0) + 1; mode.put(); } } for (const [i, r] of mode.riders.entries()) { if (!i && !(r.k.off && r.k.up) && r.k.road) r.k.wasOff = false; for (const e of r.k.ev) if (e.t === "rescue") { out.resc++; out.marks.push(["rescue", r.id, Math.round(mode.cars[i].T.s)]); } if (r.k.off && r.k.up) { if (!i) { out.off += DT; if (!me.k.wasOff) out.left = (out.left || 0) + 1; r.k.wasOff = true; } else out.offR = (out.offR || 0) + DT; } }
        clock += DT; out.t = clock; if (mode.ev.length) { for (const e of mode.ev) out.evs.push({ ...e, at: clock }); mode.ev.length = 0; }
        if (go && clock > 5 && i % 6 === 0) { const h = mode.hud(), ids = h.order.map((x) => x.id).join(); if (h.order[0].id !== first) { if (first) out.leads++; first = h.order[0].id; } if (ids !== order) { if (order) out.overtakes++; order = ids; } }
        if (mode.cars.every((c) => c.done)) break; if (q.kind === "trial" && mode.cars[0].done) break;
    }
    out.result = mode.hud().result; out.times = mode.cars.map((c) => ({ id: c.rider.id, body: c.rider.body, t: c.done, laps: c.laps.slice() })); return out;
}
export { LOOPS, ROADS, U, DT, TUNE };
