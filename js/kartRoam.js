/* ==========================================
   Anchor Board — free drive in kart country (Dec 26 2026, QUEUE 404): from the first second you can go anywhere, and things to do are simply there. Nothing is accepted in a menu: driving through a start ring begins it, driving
   away ends it without a word, driving through the ring again starts it over at once. Numbers only: no page, no 3D, no clock but dt, chance only from o.rnd. Where everything stands: js/kartFun.js. What can be knocked
   over: js/kartLoose.js. The soccer: js/kartBall.js.

     makeRoam({ world, dressed, me: rider, found: [ids], best: {}, at, spot, seen, rnd }) -> mode      the mode of tools/hub/world-mock/karts/PLAN.md, and beside that
       go()         Enter: begins what is near (or races the driver beside you)        horn()   the driver beside you races you; others wave back
       best, found  the same shape as came in, kept up to date                         rider.load   null or { kind, n }: what is on the back of the kart
       marks        what js/kartFun3d.js draws: { id, kind, x, y, z, yaw, r, on, next, done, hid, t (its name), what (a start's picture), medal }. y: the ground there, or the middle of a ring in the air (cy: always the middle). hid: not there now
     makeFlow(ev) -> the chain on its own: link(kind, words, points), grow(words, points), hold(), step(dt), crash(), h
   The chain: everything you do well is a link. DIFFERENT things make the multiplier; the same thing again gives less. PAUSE seconds of calm bank it. A hard crash banks it too, without the multiplier: nothing is ever lost.
========================================== */
import { U, SEA, PLACES, ROADS, LOOPS } from "./kartMap.js?v=1";
import { TUNE, newKart, push, rescue } from "./kartCore.js?v=1";
import { BODIES, RIVALS } from "./kartGarage.js?v=1";
import { JUMPS, RUNS, BENDS, SPEEDS, DROPS, BOWL, BALL, MATCH, PANELS, LIMITS, spawnAt } from "./kartFun.js?v=1";
import { makeLoose, KIND } from "./kartLoose.js?v=1";
import { makePitch } from "./kartBall.js?v=1";
export const PAUSE = 2.5, MPH = 2.236936, RING = 165;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), one = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
const medalOf = (id, v, less) => { const l = LIMITS[id]; if (!l) return ""; for (let i = 0; i < 3; i++) if (less ? v <= l[i] : v >= l[i]) return ["gold", "silver", "bronze"][i]; return ""; };
const MANY = { crate: ["Crate", "Crates"], barrel: ["Barrel", "Barrels"], cone: ["Cone", "Cones"], tires: ["Tires", "Tires"], hay: ["Hay", "Hay"], sign: ["Sign", "Signs"], flag: ["Flag", "Flags"], pumpkin: ["Pumpkin", "Pumpkins"], buoy: ["Buoy", "Buoys"], plank: ["Planks", "Planks"], pin: ["Pin", "Pins"], parcel: ["Parcel", "Parcels"] };

/* ---------- the chain ---------- */
export function makeFlow(ev, bank = () => {}) {
    const h = { on: false, points: 0, x: 1, left: 0, parts: [] }, seen = new Map(); let base = 0, calm = 0, held = false, last = null, was = 0;
    const count = () => { h.x = Math.min(10, 1 + (seen.size - 1) * 0.5); h.points = Math.round(base * h.x); };
    function end(crash) { if (!h.on) return; const points = Math.round((base * (crash ? 1 : h.x)) / 10) * 10; ev.push({ t: "bank", points, x: crash ? 1 : h.x, crash: !!crash }); bank(points); h.on = false; h.points = 0; h.x = 1; h.left = 0; h.parts.length = 0; seen.clear(); base = 0; last = null; }
    return {
        h, end, get last() { return last; }, count: (kind) => seen.get(kind) || 0,
        link(kind, words, points, quiet) { const n = (seen.get(kind) || 0) + 1; seen.set(kind, n); h.on = true; was = 1 / (1 + 0.6 * (n - 1)); base += points * was; last = kind; h.parts.push(words); if (h.parts.length > 5) h.parts.shift(); calm = 0; count(); if (!quiet) ev.push({ t: "link", what: words, kind, points: Math.round(points * was), x: h.x }); },
        /** The last link gets longer (a drift goes on, one more crate). */
        grow(words, more) { if (!h.on) return; base += more * was; h.parts[h.parts.length - 1] = words; calm = 0; count(); },
        hold() { held = true; }, step(dt) { if (!h.on) return; calm = held ? 0 : calm + dt; held = false; h.left = clamp(1 - calm / PAUSE, 0, 1); if (calm >= PAUSE) end(false); }, crash() { end(true); },
    };
}

export function makeRoam({ world, dressed, me, found = [], best = {}, at = "paddock", spot = null, seen = [], rnd = () => 0.5 }) {
    const ev = [], L = makeLoose({ world, dressed }), P = {}, got = new Set(found), been = new Set(seen); let time = 0, n = 0;
    const flow = makeFlow(ev, (p) => { if (p > (best.chain || 0)) best.chain = p; }), ground = (x, z) => world.surface(x, z, 1e5, P).y;
    /** A kart put down somewhere, rolling. */
    function place(k, x, z, yaw, v = 0) { Object.assign(k, { x, z, y: ground(x, z), yaw, dir: yaw, v, vy: 0, gv: 0, drift: 0, held: false, charge: 0, tier: 0, boost: 0, kick: 0, spin: 0, spun: 0, wet: 0, stuck: 0, turn: 0, steer: 0, air: 0, up: true, hopped: false, tricked: false, towed: 0, first: true }); }

    /* ---------- three others, out for a drive ---------- */
    const mates = ["skipper", "gizmo", "breeze"].map((id) => RIVALS.find((r) => r.id === id)).filter((r) => r.tint !== me.tint || r.body !== me.body); for (const r of RIVALS) if (mates.length < 3 && !mates.includes(r) && (r.tint !== me.tint || r.body !== me.body)) mates.push(r);
    const friends = mates.map((r, i) => ({ r: { id: r.id, name: r.name, body: r.body, tint: r.tint, number: r.number, me: false, k: newKart({ feel: BODIES.find((b) => b.id === r.body).feel }), input: { steer: 0, gas: 0, brake: 0, drift: false, help: 0, top: 1 } }, road: null, i: 0, side: 110, pace: 0.72 + 0.05 * i, stuck: 0, away: 0, wave: 0, role: "", kid: i, back: 0 })), riders = [me, ...friends.map((f) => f.r)];
    me.load = null;
    function track(f, all) { const { X, Z, n: m } = f.road, k = f.r.k; let b = 1e18, i0 = f.i; if (all) { for (let i = 0; i < m; i++) { const e = (X[i] - k.x) ** 2 + (Z[i] - k.z) ** 2; if (e < b) { b = e; f.i = i; } } return; } for (let j = -4; j <= 14; j++) { const i = (i0 + j + m) % m, e = (X[i] - k.x) ** 2 + (Z[i] - k.z) ** 2; if (e < b) { b = e; f.i = i; } } f.off = Math.sqrt(b); }
    function onto(f, road, s, v = 700) { const p = road.place(road.wrap(s), f.side), d = road.dir(road.wrap(s)); if (world.part(road, road.wrap(s))) { s += 0; } f.road = road; place(f.r.k, p[0], p[2], Math.atan2(d[0], d[1]), v); f.r.k.y = p[1]; f.i = Math.round(road.wrap(s) / road.step) % road.n; f.stuck = 0; f.away = 0; }
    /** On the road, a little to the left, easy on the gas before bends. In a race with you: flat out. */
    function cruise(f, dt) {
        const r = f.road, k = f.r.k, i = f.r.input; track(f); if (f.off > 1500) { track(f, true); track(f); } const m = r.n, a = (f.i + Math.round((300 + Math.abs(k.v) * 0.42) / r.step)) % m, x = r.X[a] + r.TZ[a] * f.side, z = r.Z[a] - r.TX[a] * f.side, e = wrap(Math.atan2(x - k.x, z - k.z) - k.dir); i.steer = clamp(e * 2.8, -1, 1); i.drift = false; i.help = 0; i.top = f.dash ? 1 : f.pace;
        let most = 1e9; for (let j = 4; j < 34; j += 5) { const q = (f.i + j) % m, w = (q + 6) % m, bend = Math.abs(r.TX[q] * r.TZ[w] - r.TZ[q] * r.TX[w]) / (6 * r.step); if (bend > 1e-5) most = Math.min(most, Math.sqrt((1.05 / bend) ** 2 + 2 * 14 * U * j * r.step)); } i.gas = k.v < most ? 1 : 0; i.brake = k.v > most * 1.1 ? 0.8 : 0;
        f.stuck = Math.abs(k.v) < 1.5 * U ? f.stuck + dt : 0; if (f.stuck > 1.6) { f.stuck = 0; f.back = 1.1; f.tries = (f.tries || 0) + 1; if (Math.hypot(k.x - me.k.x, k.z - me.k.z) > 3400 || f.tries > 6) { f.tries = f.back = 0; onto(f, r, f.i * r.step, 300); } } else if (Math.abs(k.v) > 9 * U) f.tries = 0;
        if (f.back > 0) { f.back -= dt; i.gas = 0; i.brake = 1; i.steer = e > 0 ? -0.8 : 0.8; }   // near you it backs up and turns, as anybody would; it is put back on the road only out of sight
        // company: too long out of sight, it comes up from behind on the road you are on, or on the nearest one
        const far = Math.hypot(k.x - me.k.x, k.z - me.k.z); f.away = far > 5200 && !f.dash ? f.away + dt : 0; if (f.away > 9 + f.kid * 8) { const l = me.k.road && me.k.road.closed ? { road: me.k.road, s: me.k.s } : world.roadsNear(me.k.x, me.k.z).find((q) => q.road.closed); f.away = 0; if (l) { const s = l.road.wrap(l.s - 2300 - f.kid * 700), p = l.road.at(s); if (!world.part(l.road, s) && Math.hypot(p[0] - me.k.x, p[1] - me.k.z) > 1500 && !friends.some((g) => g !== f && Math.hypot(g.r.k.x - p[0], g.r.k.z - p[1]) < 400)) onto(f, l.road, s, 1500); } }
    }
    friends.forEach((f, i) => onto(f, [ROADS.harbor, ROADS.pine, ROADS.kettle][i], [0, 9000, 41000][i] + rnd() * 900));

    /* ---------- everything that stands on the ground ---------- */
    const mark = (q) => ({ on: true, next: false, done: false, hid: false, medal: "", ...q });
    /** Where a mark stands: y its foot on the ground (or, up in the air, its middle), cy its middle. */
    const foot = (x, z) => Math.max(world.surface(x, z, 1e5, P).y, SEA), stood = (m, up = 0) => { m.y = foot(m.x, m.z) + up; m.cy = up ? m.y : m.y + 95; return m; };
    const starts = [...RUNS, ...DROPS, BOWL, MATCH].map((s) => stood(mark({ id: s.id, kind: "start", what: s.kind, t: s.name, x: s.x, z: s.z, yaw: s.yaw, r: RING, site: s }))), gates = Array.from({ length: Math.max(...RUNS.map((r) => r.gates.length)) }, (_, i) => mark({ id: "g" + i, kind: "gate", x: 0, y: 0, z: 0, yaw: 0, r: RING, n: i, on: false, hid: true })), target = mark({ id: "target", kind: "target", x: 0, y: 0, z: 0, yaw: 0, r: 240, on: false, hid: true });
    const panels = PANELS.map((p) => { const r = p.road && ROADS[p.road], y = r ? r.y(r.find(p.x, p.z)) : world.ground(p.x, p.z); return mark({ id: p.id, kind: "panel", t: p.name, x: p.x, y: y + (p.up || 0), z: p.z, yaw: p.yaw, r: 80, on: !got.has(p.id), hid: got.has(p.id) }); });
    const marks = [...starts, target, ...gates, ...panels], small = [];   // small: what the little map shows (no panels: those are for finding)
    function minis() { small.length = 0; if (doing && doing.kind === "run") { for (const g of gates) if (!g.hid && !g.done) small.push(g); } else if (target.on) small.push(target); else for (const s of starts) small.push(s); }
    // the ball, the pins, what a delivery loses
    const pitch = makePitch({ L, world }), PIN = KIND.pin, pins = []; for (let row = 0; row < 4; row++) for (let j = 0; j <= row; j++) { const x = BOWL.pins[0] + (j - row / 2) * BOWL.gap[0], z = BOWL.pins[1] - row * BOWL.gap[1]; pins.push(L.add({ kind: "pin", id: "pin" + pins.length, x, z })); }
    const bowl = L.add({ kind: "bowl", id: "bowl", x: BOWL.ball[0], z: BOWL.ball[1] }), parcels = Array.from({ length: 5 }, (_, i) => { const o = L.add({ kind: "parcel", id: "parcel" + i, x: 0, z: 8800 }); L.hide(o); return o; }); let shed = 0;
    void PIN;

    /* ---------- what is being done ---------- */
    let doing = null, last = null, near = null, told = "", nearT = 0; const h = { mode: "roam", speed: 0, top: 0, tier: 0, charge: 0, boost: 0, tow: 0, air: 0, dots: riders.map((r) => ({ x: 0, z: 0, yaw: 0, tint: r.tint, me: !!r.me, ghost: false })), chain: flow.h, near: null, doing: null, found: got.size, panels: PANELS.length, stamps: [], place: "", marks: small }, show = { id: "", kind: "", t: "", goal: "", now: 0, of: 0, left: null, time: null, unit: "", best: null, medal: "" }, by = { id: "", t: "", d: "", m: 0, kind: "", best: null, unit: "", go: false };
    const LESS = { run: true }, UNIT = { run: "s", bend: "", speed: "mph", drop: "of 5", bowl: "pins", ball: "goals", jump: "m", dash: "m ahead" };
    function start(site, goal, more) { if (doing && doing.id !== site.id) quit(); else if (doing) wipe(); doing = { id: site.id, kind: site.kind, name: site.name, t: 0, ...more }; last = site; Object.assign(show, { id: site.id, kind: site.kind, t: site.name, goal, now: 0, of: 0, left: null, time: null, unit: "", best: best[site.id] != null ? best[site.id] : null, medal: "" }); const busy = site.kind === "run" || site.id === "match"; for (const s of starts) s.on = !busy || s.id === site.id; ev.push({ t: "begin", id: site.id, name: site.name, kind: site.kind }); minis(); }
    function wipe() { if (doing && doing.kind === "bowl") calmPins = 4; for (const g of gates) { g.on = g.next = g.done = false; g.hid = true; } target.on = false; target.hid = true; me.load = null; for (const s of starts) s.on = true; for (const f of friends) { if (f.role) { f.role = ""; if (Math.hypot(f.r.k.x - me.k.x, f.r.k.z - me.k.z) > 900) onto(f, f.road, f.i * f.road.step); } f.dash = false; } doing = null; minis(); }
    function quit() { if (!doing) return; const id = doing.id; wipe(); ev.push({ t: "quit", id }); }
    function finish(score, more) {
        const { id, kind, name } = doing, less = LESS[kind], medal = medalOf(LIMITS[id] ? id : kind, score, less), record = kind !== "dash" && score > 0 && (best[id] == null || (less ? score < best[id] : score > best[id])); if (record) best[id] = score; if (medal && kind !== "dash") best[id + ".m"] = Math.max(best[id + ".m"] || 0, { gold: 3, silver: 2, bronze: 1 }[medal]); wipe();
        for (const s of starts) if (s.id === id) s.medal = medal || s.medal; ev.push({ t: "end", id, name, kind, result: { score, unit: UNIT[kind], medal, record, ...more } });
    }
    /** Through a ring since the last step? */
    let px = 0, pz = 0; const through = (g, wide = g.r) => { const k = me.k; if (Math.abs(k.y + 50 - g.cy) > 250) return false; const dx = k.x - px, dz = k.z - pz, l = dx * dx + dz * dz; if (l > 40000) return false; const t = l ? clamp(((g.x - px) * dx + (g.z - pz) * dz) / l, 0, 1) : 0; return Math.hypot(px + dx * t - g.x, pz + dz * t - g.z) < wide; };
    const facing = (yaw, most = 1.3) => Math.abs(wrap(me.k.dir - yaw)) < most;

    /* ---------- ring runs ---------- */
    function beginRun(site) { start(site, site.gates.length + " rings", { gate: 1, late: 0, gap: 0 }); const g = site.gates; show.of = g.length - 1; show.time = 0; for (let i = 0; i < gates.length; i++) { const q = gates[i]; q.hid = !(i > 0 && i < g.length); q.on = i === 1; q.next = i === 2 && !q.hid; q.done = false; q.last = i === g.length - 1; if (q.hid) continue; q.x = g[i][0]; q.z = g[i][1]; stood(q, g[i][2]); q.r = g[i][2] || world.surface(q.x, q.z, 1e5, P).road ? 250 : RING; const a = g[i - 1], b = g[i + 1] || g[i]; q.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); } doing.site = site; minis(); }
    function stepRun(dt) {
        const g = doing.site.gates; doing.t += dt; doing.gap += dt; const pass = (i, add) => { gates[i].on = gates[i].next = false; gates[i].done = true; doing.gate = i + 1; doing.gap = 0; doing.t += add; for (const e of [1, 2]) if (i + e < g.length) { gates[i + e].on = e === 1; gates[i + e].next = e === 2; } ev.push({ t: "gate", id: doing.id, n: i, of: g.length - 1, x: gates[i].x, y: gates[i].cy, z: gates[i].z, late: add }); flow.link("ring", "Ring", 60, true); minis(); };
        const i = doing.gate; show.now = i - 1; show.time = doing.t; if (through(gates[i], gates[i].r + 20)) pass(i, 0); else if (i + 1 < g.length && through(gates[i + 1])) { gates[i].on = false; gates[i].hid = true; ev.push({ t: "miss", what: "ring", add: 2 }); pass(i + 1, 2); }
        if (doing.gate >= g.length) { finish(one(doing.t, 2)); return; } const q = gates[doing.gate], p = g[doing.gate - 1], leg = Math.hypot(q.x - p[0], q.z - p[1]); if (Math.hypot(me.k.x - q.x, me.k.z - q.z) > leg + 1500 || doing.gap > 25) quit();
    }
    /* ---------- deliveries: hard knocks shake some off; no hurry ---------- */
    function beginDrop(site) { start(site, "Bring all 5 there. Go easy on the bumps", { site, n: 5, cool: 0 }); me.load = { kind: site.what, n: 5 }; stood(Object.assign(target, { on: true, hid: false, x: site.to[0], z: site.to[1], yaw: site.yaw })); show.of = 5; show.now = 5; show.unit = "left"; minis(); }
    function shake(hard) { if (!doing || doing.kind !== "drop" || doing.cool > 0) return; const lose = Math.min(doing.n, hard > 16 ? 2 : 1); doing.cool = 1; for (let i = 0; i < lose; i++) { const o = parcels[shed++ % 5], k = me.k, a = k.yaw + (rnd() - 0.5) * 2; o.kind = "parcel"; L.toss(o, k.x - Math.sin(k.yaw) * 60, k.y + 90, k.z - Math.cos(k.yaw) * 60, Math.sin(k.dir) * k.v * 0.5 + Math.sin(a) * 180, 330 + rnd() * 160, Math.cos(k.dir) * k.v * 0.5 + Math.cos(a) * 180); } doing.n -= lose; me.load.n = doing.n; show.now = doing.n; ev.push({ t: "miss", what: "parcel", left: doing.n, x: me.k.x, y: me.k.y + 90, z: me.k.z }); if (!doing.n) quit(); }
    function stepDrop(dt) { doing.t += dt; doing.cool -= dt; if (through(target, target.r)) { const left = doing.n, k = me.k; flow.link("drop", "Delivered", 200); finish(left); push(k, 0.9, 0.2, "gift"); } }
    /* ---------- bowling: two throws, with the ball or with the kart ---------- */
    let calmPins = 0; const down = (p) => L.leans(p) > 0.25 || Math.hypot(p.x - p.hx, p.z - p.hz) > 50, stand = (all) => { for (const p of pins) if (all || !p.hid) L.home(p); L.home(bowl); };
    function beginBowl() { if (doing && doing.id === "bowl" && doing.throw === 1 && doing.over) { doing.throw = 2; doing.over = false; doing.hit = doing.rest = 0; for (const p of pins) if (doing.fell.has(p.id)) L.hide(p); else L.home(p); L.home(bowl); show.goal = "Second throw"; return; } start(BOWL, "Two throws. Push the ball, or drive through", { throw: 1, fell: new Set(), hit: 0, over: false, was: 0 }); show.of = 10; stand(true); }
    function stepBowl(dt) {
        const d = doing; d.t += dt; let moving = false, fell = 0; for (const p of pins) { if (p.moving) moving = true; if (!p.hid && down(p)) { fell++; d.fell.add(p.id); } } const all = d.fell.size; if (all > d.was) { const more = all - d.was; if (flow.last === "pins") flow.grow("Pins x" + (d.run += more), 40 * more); else { d.run = more; flow.link("pins", more > 1 ? "Pins x" + more : "Pin", 40 * more, true); } d.was = all; } show.now = all;
        if (d.over) { d.rest = (d.rest || 0) + dt; if (d.rest > 14 && Math.hypot(me.k.x - BOWL.x, me.k.z - BOWL.z) > 4200) finish(all); return; } if (fell || moving) d.hit += dt; const gone = me.k.z < BOWL.lane.z1 - 300 || (bowl.moving && bowl.z < BOWL.lane.z1 - 200), away = Math.hypot(me.k.x - BOWL.x, me.k.z - (BOWL.z - 1200)) > 3000; if (gone && !d.hit) d.pass = (d.pass || 0) + dt; else if (!d.hit) d.pass = 0; if (away && !d.hit && d.throw === 1) { quit(); stand(true); return; }
        if ((d.hit > 1 && !moving) || d.hit > 4.5 || d.pass > 1.6) { d.pass = 0; ev.push({ t: "strike", n: all, all: all === 10 && d.throw === 1, spare: all === 10 && d.throw === 2, x: BOWL.pins[0], y: pins[0].hy, z: BOWL.pins[1] - 160 }); if (all === 10 && d.throw === 1) { best.strike = (best.strike || 0) + 1; flow.link("strike", "Strike", 500); } if (all === 10 || d.throw === 2) finish(all, { strike: all === 10 && d.throw === 1 }); else { d.over = true; show.goal = "Through the ring for the second throw"; } }
    }
    /* ---------- Big Ball: alone from the first touch, or two against two ---------- */
    function beginBall() { start(BALL, "Goals in 2 minutes, at either end", { goals: 0, clock: 120 }); show.left = 120; show.now = 0; show.unit = "goals"; }
    function beginMatch() { start(MATCH, "First to 3. You shoot at the coral goal", { goals: 0, theirs: 0, clock: 180 }); show.of = 3; show.left = 180; pitch.kick(); [["go", -1], ["keep", -1], ["keep", 1]].forEach(([role, side], i) => { const f = friends[i]; f.role = role; f.side2 = side; f.p = { r: f.r, side, role, top: role === "keep" ? 0.8 : 0.78 }; const s = pitch.stand(f.p); place(f.r.k, s.x, s.z, s.yaw, 0); }); }
    function stepBall(dt) { const d = doing; d.t += dt; if (d.id === "ball" || pitch.live) d.clock -= dt; show.left = Math.max(0, d.clock); const far = Math.max(Math.abs(me.k.x - BALL.x) - 1000, Math.abs(me.k.z - BALL.z) - 650); if (d.clock <= 0) { over(); return; } d.gone = far > 700 ? (d.gone || 0) + dt : 0; if (d.gone > 2.5) { if (d.goals && d.id === "ball") over(); else quit(); } }
    function over() { rest = time + 5; const { goals, theirs, id } = doing; if (id === "ball") finish(goals); else finish(goals, { theirs, won: goals > theirs, even: goals === theirs }); }
    function goal(e) { const mine = doing && doing.id === "match" ? e.side === 1 : e.me || (doing && doing.id === "ball"); if (mine) { flow.link("goal", "Goal", 400); } if (!doing || doing.kind !== "ball") return; if (doing.id === "ball") { doing.goals++; show.now = doing.goals; return; } if (e.side === 1) doing.goals++; else doing.theirs++; e.now = doing.goals; e.theirs = doing.theirs; e.yours = e.side === 1; show.now = doing.goals; show.goal = doing.goals + " to " + doing.theirs; if (doing.goals >= 3 || doing.theirs >= 3) over(); }
    let rest = 0;
    /* ---------- a quick race with whoever is beside you ---------- */
    const beside = () => { const k = me.k; if (!k.road || !k.road.closed || k.v < 5 * U || doing) return null; for (const f of friends) if (f.road === k.road && !f.role && Math.hypot(f.r.k.x - k.x, f.r.k.z - k.z) < 620 && Math.abs(wrap(f.r.k.dir - k.dir)) < 0.8) return f; return null; };
    function beginDash(f) { const r = f.road, s = me.k.s; start({ id: "dash", kind: "dash", name: "Race " + f.r.name }, "First to 300 m", { f, m: 0, o: 0, sm: s, so: f.i * r.step, road: r }); f.dash = true; f.wave = 12; doing.lead = r.gap(s, doing.so); doing.o = doing.lead; show.of = 0; show.unit = "m"; }
    function stepDash() { const d = doing, r = d.road, so = d.f.i * r.step; if (me.k.road === r) { d.m += r.gap(d.sm, me.k.s); d.sm = me.k.s; d.lost = 0; } else d.lost = (d.lost || 0) + 1 / 60; d.o += r.gap(d.so, so); d.so = so; show.now = Math.max(0, d.m / U); if (d.lost > 4 || d.m < -600) { quit(); return; } if (d.m >= 300 * U || d.o >= 300 * U) { const won = d.m >= d.o; if (won) flow.link("dash", "Beat " + d.f.r.name, 300); const by2 = Math.round(Math.abs(d.m - d.o) / U); d.f.dash = false; const name = d.f.r.name; finish(won ? by2 : 0, { place: won ? 1 : 2, name, by: by2 }); if (won) best.dash = 1; } }

    /* ---------- jumps, bends, signs, panels: they need no beginning ---------- */
    let air = null, wall = 0; const lipOf = (k) => { for (const j of JUMPS) { const dx = k.x - j.x, dz = k.z - j.z; if (Math.abs(dx) > 520 || Math.abs(dz) > 520) continue; const s = Math.sin(j.yaw), c = Math.cos(j.yaw), along = dx * s + dz * c, side = dx * c - dz * s; if (Math.abs(side) < (j.ramp ? j.ramp.w + 40 : 330) && along > (j.ramp ? -140 : -330) && along < (j.ramp ? 150 : 420) && Math.abs(wrap(k.dir - j.yaw)) < 0.9) return j; } return null; };
    function landed(e) {
        const j = air, k = me.k; air = null; if (j && e.far > 6) {
            const s = Math.sin(j.yaw), c = Math.cos(j.yaw), dx = k.x - j.x, dz = k.z - j.z, along = dx * s + dz * c, side = Math.abs(dx * c - dz * s), wet = k.kind === "deep" || k.kind === "shallow", clean = !wall && !wet && Math.abs(k.slip) < 0.4 && along > j.land[0] && side < j.land[2], far = one(e.far), n3 = far >= j.stars[2] && clean ? 3 : far >= j.stars[1] ? 2 : 1, record = !(best[j.id] >= far); if (record) best[j.id] = far; if (!(best[j.id + ".s"] >= n3)) best[j.id + ".s"] = n3;
            ev.push({ t: "jump", id: j.id, name: j.name, far, air: one(e.air, 2), stars: n3, clean, record, x: k.x, y: k.y, z: k.z }); flow.link("jump:" + j.id, j.name, 8 * far + 60 * n3); last = last || j; return;
        } if (e.air > 0.5) flow.link("air", "Air " + one(e.air) + " s", 220 * e.air); if (e.air > (best.air || 0) && e.air > 0.8) best.air = one(e.air, 2);
    }
    const slide = { on: false, m: 0, pts: 0, live: false, t: 0, told: 0 }, bend = { q: null, pts: 0, m: 0 };
    function stepSlide(dt) {
        const k = me.k, on = k.drift && k.up && k.spin <= 0 && Math.abs(k.v) > 7 * U; if (on) { if (!slide.on) { slide.on = true; slide.m = 0; slide.live = false; slide.t = 0; } slide.t = 0; const m = (Math.abs(k.v) * dt) / U; slide.m += m; flow.hold(); const lean = clamp(Math.abs(k.slip) / 0.3, 0.4, 1.7); if (bend.q) { bend.pts += m * lean * 5; bend.m += m; show.now = Math.round(bend.pts); }
            if (slide.m > 10 && !slide.live) { slide.live = true; slide.told = slide.m; flow.link("drift", "Drift " + Math.round(slide.m) + " m", slide.m * 8, true); } else if (slide.live && slide.m - slide.told > 3) { if (flow.last === "drift") flow.grow("Drift " + Math.round(slide.m) + " m", (slide.m - slide.told) * 8); else flow.link("drift", "Drift " + Math.round(slide.m) + " m", (slide.m - slide.told) * 8, true); slide.told = slide.m; } }
        else if (slide.on && (slide.t += dt) > 0.25) { slide.on = false; if (slide.live) { const m = Math.round(slide.m); ev.push({ t: "link", what: "Drift " + m + " m", kind: "drift", points: m * 8, x: flow.h.x }); if (m > (best.slide || 0)) { const first = best.slide == null; best.slide = m; if (m >= 40 && !first && !doing) ev.push({ t: "end", id: "slide", name: "Longest drift", kind: "slide", result: { score: m, unit: "m", medal: "", record: true } }); } } }
    }
    const inBend = (q, k) => k.road && k.road.id === q.road && k.road.within([[q.s0, q.s1]], k.s) && facing(Math.atan2(k.road.TX[Math.round(k.s / k.road.step) % k.road.n], k.road.TZ[Math.round(k.s / k.road.step) % k.road.n]), 1.4);
    function stepBends() { const k = me.k; if (bend.q) { if (!doing || doing.id !== bend.q.id) { bend.q = null; return; } if ((k.up || k.road) && !inBend(bend.q, k)) { const p = Math.round(bend.pts / 10) * 10, q = bend.q; bend.q = null; if (p >= 60) finish(p, { m: Math.round(bend.m) }); else quit(); void q; } return; } if (doing || !k.drift || !k.up || !k.road || slide.m < 10) return; for (const q of BENDS) if (inBend(q, k)) { bend.q = q; bend.pts = slide.m * 5; bend.m = slide.m; start(q, "Slide long, slide wide"); show.unit = ""; } }
    let sAt = null; function stepSpeeds() { const k = me.k; let on = null; if (k.road) for (const q of SPEEDS) if (q.road === k.road.id) { const g = k.road.gap(q.s, k.s); if (Math.abs(g) < 500) { on = q; if (sAt === q && sG < 0 !== g < 0 && Math.abs(g - sG) < 200) { const mph = Math.round((Math.abs(k.v) / U) * MPH), medal = medalOf(q.id, mph), record = mph > (best[q.id] || 0); if (record) best[q.id] = mph; if (medal) { best[q.id + ".m"] = Math.max(best[q.id + ".m"] || 0, { gold: 3, silver: 2, bronze: 1 }[medal]); flow.link("sign", mph + " mph", 3 * mph); } if (mph > 30 && !doing) ev.push({ t: "end", id: q.id, name: q.name, kind: "speed", result: { score: mph, unit: "mph", medal, record } }); } sG = g; } } sAt = on; } let sG = 0;
    function stepPanels() { const k = me.k; for (const p of panels) if (!p.hid && Math.abs(p.x - k.x) < 120 && Math.abs(p.z - k.z) < 120 && Math.abs(k.y - 12 - p.y) < 120 && Math.hypot(p.x - k.x, p.z - k.z) < 118) { p.on = false; p.hid = true; got.add(p.id); mode.found.push(p.id); h.found = got.size; ev.push({ t: "find", id: p.id, name: p.t, n: got.size, of: PANELS.length, x: p.x, y: p.y + 57, z: p.z, yaw: p.yaw }); flow.link("panel", "Panel", 300); } }

    /* ---------- the small things that count ---------- */
    const smash = { kind: "", n: 0, t: 9 }, close = { q: null, seen: [], i: 0 }, H = {}; let fast = 0, tube = 0, edge = 0, wet = false, rolls = 0;
    function smashed(e) { if (e.kind === "ball" || e.kind === "bowl" || e.kind === "pin" || e.kind === "parcel") return; const w = MANY[e.kind] || ["Something", "Things"]; if (smash.t < 1.4 && smash.kind === e.kind && flow.last === "smash:" + e.kind) { smash.n++; flow.grow(w[1] + " x" + smash.n, 30); } else { smash.n = 1; smash.kind = e.kind; flow.link("smash:" + e.kind, w[0], 40, true); } smash.t = 0; }
    function stepStyle(dt) {
        const k = me.k, v = Math.abs(k.v) / U; smash.t += dt; if (n % 3 === 0 && v > 13 && k.up) {   // past something solid, close, and not into it
            const hit = world.solids.hit(k.x, k.z, k.y + 20, TUNE.size + 66), q = hit && (hit.q.r || hit.q.h >= 100) && !hit.q.soft ? hit.q : null; if (q !== close.q) { if (close.q && k.bump < -0.4 && !close.seen.includes(close.q)) { flow.link("close", "Close!", 110); close.seen[close.i++ % 6] = close.q; } close.q = q; } } else if (v <= 13) close.q = null;
        if (n % 3 === 1 && v > 14) for (const f of friends) { const o = f.r.k, d = Math.hypot(o.x - k.x, o.z - k.z); if (d < 190 && d > TUNE.size * 2 && k.bump < -0.4 && Math.abs(k.v - o.v * Math.cos(o.dir - k.dir)) > 7 * U && time - (f.passed || -9) > 6) { f.passed = time; flow.link("pass", "Past " + f.r.name, 130); } }
        fast = k.up && v > 26.2 ? fast + dt : 0; if (fast > 2.2) { flow.hold(); const w = "Flat out " + Math.floor(fast) + " s"; if (flow.last === "fast") { if (flow.h.parts[flow.h.parts.length - 1] !== w) flow.grow(w, 70); } else if (fast < 2.2 + dt * 1.5) flow.link("fast", w, 140, true); }
        const p = k.road && k.up ? world.part(k.road, k.s) : 0; if (p === 2) { tube += dt; if (v < 8) tube = 0; } else { if (tube > 1.4 && k.up) flow.link("tube", "Tunnel run", 250); if (k.up) tube = 0; }
        const w = k.kind === "shallow" && k.up; if (w && !wet && v > 8) flow.link("splash", "Splash", 90); wet = w;
        if (n % 6 === 2) { let on = false; if (k.up && v > 12 && (!k.road || !world.part(k.road, k.s))) { const c = Math.cos(k.yaw), s = Math.sin(k.yaw); for (const e of [190, -190]) if (k.y - world.ground(k.x + c * e, k.z - s * e) > 230) on = true; } edge = on ? edge + dt * 6 : 0; if (edge > 0.8) { edge = -4; flow.link("edge", "On the edge", 160); } }
    }
    function hear(k) {
        for (let i = 0; i < k.ev.length; i++) { const e = k.ev[i];
            if (e.t === "air") { const j = lipOf(k); wall = 0; air = j; } else if (e.t === "land") { landed(e); if (e.hard > 27) shake(e.hard - 14); }
            else if (e.t === "trick") flow.link("trick", "Trick", 150); else if (e.t === "boost" && e.why === "tow") flow.link("tow", "Tow", 150); else if (e.t === "wall") { wall++; close.q = null; if (e.hard > 5) shake(e.hard); if (e.hard > 9) flow.crash(); } else if (e.t === "bump") { if (e.hard > 6) shake(e.hard); } else if (e.t === "rescue") { flow.crash(); air = null; } }
        if (air && !k.up && !JUMPS.includes(air)) air = null; if (k.air > 0.3) flow.hold();
    }

    /* ---------- the stamp card ---------- */
    const count = (l, f) => l.reduce((s, q) => s + (f(q) ? 1 : 0), 0), medals = (l, m = 1) => count(l, (q) => (best[q.id + ".m"] || 0) >= m), STAMPS = [
        ["jumps", "Land 8 of the big jumps", 8, () => count(JUMPS, (j) => best[j.id] > 0)], ["stars", "Three stars on 5 jumps", 5, () => count(JUMPS, (j) => best[j.id + ".s"] >= 3)], ["chain", "Bank 5,000 in one chain", 1, () => (best.chain >= 5000 ? 1 : 0)], ["runs", "Finish all 6 ring runs", 6, () => count(RUNS, (r) => best[r.id] > 0)],
        ["gold", "Gold on 3 ring runs", 3, () => medals(RUNS, 3)], ["bends", "A medal on all 3 bends", 3, () => medals(BENDS)], ["signs", "A medal at all 3 speed signs", 3, () => medals(SPEEDS)], ["strike", "Ten pins in one throw", 1, () => (best.strike ? 1 : 0)],
        ["goals", "Score 3 goals in one game", 3, () => Math.min(3, Math.max(best.ball || 0, best.match || 0))], ["drops", "Make all 4 deliveries", 4, () => count(DROPS, (d) => best[d.id] > 0)], ["dash", "Win a race against a driver on the road", 1, () => best.dash || 0], ["panels", "Find 10 painted panels", 10, () => Math.min(10, got.size)],
    ]; h.stamps = STAMPS.map(([id, t, of, f]) => ({ id, t, of, got: Math.min(of, f()) })); let stampAt = 0;
    function stamps() { const i = stampAt++ % STAMPS.length, s = h.stamps[i], g = Math.min(s.of, STAMPS[i][3]()); if (g !== s.got) { const full = g >= s.of && s.got < s.of; s.got = g; if (full) ev.push({ t: "stamp", id: s.id, name: s.t, n: count(h.stamps, (q) => q.got >= q.of), of: h.stamps.length }); } }

    /* ---------- what is near ---------- */
    const HINT = { jump: (q) => q.hint || "Straight at the ramp", run: (q) => q.gates.length + " rings", drop: () => "Drive through to load up", bowl: () => "Drive through to begin", ball: (q) => (q.id === "match" ? "Two against two" : "Hit the ball"), bend: () => "Slide through it", speed: () => "How fast can you pass?", start: () => "Three laps" };
    const SITES = [...JUMPS, ...RUNS, ...DROPS, BOWL, BALL, MATCH, ...BENDS, ...SPEEDS, ...LOOPS.map((id) => { const [x, z] = ROADS[id].at(0), d = ROADS[id].dir(0); return { id, name: ROADS[id].name, kind: "start", x, z, yaw: Math.atan2(d[0], d[1]), road: id }; })], REACH = { jump: 1500, bend: 700, speed: 700, start: 520, ball: 1000 };
    function look() {
        const k = me.k; near = null; let b = 1; for (const q of SITES) { const dx = q.x - k.x, dz = q.z - k.z, d = Math.hypot(dx, dz), R = REACH[q.kind] || 900; if (d > R || (q.kind === "start" && k.v > 21 * U)) continue; const ahead = dx * Math.sin(k.yaw) + dz * Math.cos(k.yaw); if ((q.kind === "jump" || q.kind === "bend" || q.kind === "speed") && (ahead < 0 || !facing(q.yaw, 0.9))) continue; const s = d / R + (ahead < 0 ? 0.25 : 0); if (s < b) { b = s; near = q; by.m = Math.round(d / U); } }
        const f = beside(); if (f && (!near || near.kind === "start")) near = f.site || (f.site = { id: "dash", name: f.r.name, kind: "dash", f }); if (!near) { told = told && b >= 1 ? "" : told; h.near = null; return; }
        by.id = near.id; by.t = near.name; by.kind = near.kind; by.d = near.kind === "dash" ? "Honk for a quick race" : HINT[near.kind](near); by.best = near.kind !== "dash" && typeof best[near.id] === "number" ? best[near.id] : null; by.unit = UNIT[near.kind] || ""; by.go = near.kind === "run" || near.kind === "drop" || near.kind === "bowl" || near.id === "match" || near.kind === "start" || near.kind === "dash"; h.near = doing ? null : by; if (told !== near.id) { told = near.id; ev.push({ t: "near", id: near.id, name: near.name, kind: near.kind }); }
    }
    const BEGIN = { run: beginRun, drop: beginDrop, bowl: beginBowl }, begin = (q) => (q.id === "match" ? beginMatch() : BEGIN[q.kind](q));

    const mode = {
        id: "roam", riders, ghost: null, loose: L.things, marks, ev, shot: null, best, found: [...got], L, pitch,
        before(dt, input) {
            const i = me.input; i.steer = input.steer; i.gas = input.gas; i.brake = input.brake; i.drift = input.drift; i.help = input.help || 0; i.top = 1; px = me.k.x; pz = me.k.z;
            for (const f of friends) { if (f.role) pitch.play(f.p, dt); else cruise(f, dt); if (f.wave > 0) f.wave -= dt; }
        },
        after(dt) {
            n++; time += dt; const k = me.k; hear(k);
            for (const j of JUMPS) if (j.strip) for (const r of riders) { const o = r.k; if (!o.up || (o.strip || 0) > time) continue; const dx = o.x - j.x, dz = o.z - j.z, s = Math.sin(j.yaw), c = Math.cos(j.yaw), along = dx * s + dz * c + j.ramp.l * 2 + j.strip; if (Math.abs(along) < 110 && Math.abs(dx * c - dz * s) < j.ramp.w && Math.abs(wrap(o.dir - j.yaw)) < 0.8) { o.strip = time + 1; push(o, 1.1, 0.28, "pad"); } }
            const from = ev.length; L.step(riders, dt, ev); pitch.step(dt, ev);
            if (bowl.moving) { const { x, z0, z1, half } = BOWL.lane, w = half - bowl.r; if (bowl.z < z0 && bowl.z > z1 && Math.abs(bowl.x - x) < half + 60) { const e = bowl.x > x ? 1 : -1; bowl.vx -= bowl.vx * 1.6 * dt; if ((bowl.x - x) * e > w) { bowl.x = x + e * w; if (bowl.vx * e > 0) bowl.vx *= -0.55; } } }   // the lane has bumpers, and runs a little true
            for (let i = from; i < ev.length; i++) { const e = ev[i]; if (e.t === "knock") { if (e.me && !(e.chain && e.hard < 1.5)) smashed(e); if (e.me && e.kind === "ball" && !e.chain && !doing && pitch.live && time > rest) beginBall(); if (e.kind === "pin" && e.me && !doing && calmPins <= 0) { beginBowlNow(); } } else if (e.t === "goal") goal(e); }
            // rings
            if (!doing || doing.kind !== "dash") for (const s of starts) if (through(s) && facing(s.yaw, s.what === "drop" ? 9 : 1.35) && k.v > 60) { if (s.lock) continue; s.lock = true; if (!doing || (doing.kind === "drop" ? s.what === "drop" : doing.kind !== "run" && doing.id !== "match") || (doing.id === s.id && doing.kind === "run")) begin(s.site); /* a ring run's ring stands on the road a delivery takes: that is no reason to lose the boxes */ } else if (s.lock && Math.hypot(k.x - s.x, k.z - s.z) > 320) s.lock = false;
            stepSlide(dt); if (doing) { const d = doing; if (d.kind === "run") stepRun(dt); else if (d.kind === "drop") stepDrop(dt); else if (d.kind === "bowl") stepBowl(dt); else if (d.kind === "ball") stepBall(dt); else if (d.kind === "dash") stepDash(); } else if (calmPins > 0 && (calmPins -= dt) <= 0) stand(true);
            stepBends(); stepSpeeds(); stepPanels(); stepStyle(dt); flow.step(dt); if (n % 15 === 0) { look(); stamps(); }
            if (n % 20 === 7) { let p = ""; for (const q of PLACES) if (Math.hypot(k.x - q.x, k.z - q.z) < q.r) { p = q.id; if (!been.has(q.id)) { been.add(q.id); ev.push({ t: "place-in", id: q.id, name: q.t }); } } h.place = p; }
        },
        hud() {
            const k = me.k; h.speed = Math.abs(k.v) / U; h.top = clamp(Math.abs(k.v) / TUNE.top, 0, 1); h.tier = k.tier; const T = TUNE.tiers, a = k.tier ? T[k.tier - 1] : 0, b = T[k.tier]; h.charge = k.drift ? (b ? clamp((k.charge - a) / (b - a), 0, 1) : 1) : 0; h.boost = clamp(k.boost / 1.8, 0, 1); h.tow = k.towed; h.air = k.up ? 0 : k.air;
            for (let i = 0; i < riders.length; i++) { const d = h.dots[i], o = riders[i]; d.x = o.k.x; d.z = o.k.z; d.yaw = o.k.yaw; d.tint = o.tint; } h.doing = doing ? show : null; if (doing) h.near = null; return h;
        },
        again() { const id = doing ? doing.id : null, q = id && id !== "dash" ? id : null; if (doing) wipe(); flow.end(false); L.reset(); stand(true); pitch.kick(); const s = q ? spawnAt(q) : spawnAt(spot || at); place(me.k, s.x, s.z, s.yaw, s.v); reset(); },
        put() { if (doing && doing.kind === "run" && doing.gate > 1) { const g = doing.site.gates; let i = doing.gate - 1; while (i > 0 && g[i][2]) i--; const a = g[i], b = g[i + 1]; place(me.k, a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1]), 0); me.k.ev.push({ t: "rescue" }); } else rescue(me.k, world); reset(); },
        go() { const q = near; if (doing || !q) return false; if (q.kind === "dash") { beginDash(q.f); return true; } const s = starts.find((m) => m.id === q.id); if (!s) return false; if (Math.hypot(me.k.x - q.x, me.k.z - q.z) > RING) { place(me.k, q.x, q.z, q.yaw, 300); reset(); } s.lock = true; begin(q); return true; },
        horn() { const f = beside(); if (f) { beginDash(f); ev.push({ t: "wave", id: f.r.id, x: f.r.k.x, y: f.r.k.y, z: f.r.k.z }); return; } for (const g of friends) if (g.wave <= 0 && Math.hypot(g.r.k.x - me.k.x, g.r.k.z - me.k.z) < 1500) { g.wave = 5; ev.push({ t: "wave", id: g.r.id, x: g.r.k.x, y: g.r.k.y, z: g.r.k.z }); } },
        flow, stats: () => ({ moving: L.count(), doing: doing && doing.id, friends }),
    };
    /** Pins hit without coming through the ring: that counts as the first throw. */
    function beginBowlNow() { start(BOWL, "Two throws. Push the ball, or drive through", { throw: 1, fell: new Set(), hit: 0, over: false, was: 0 }); show.of = 10; }
    function reset() { px = me.k.x; pz = me.k.z; air = null; wall = 0; slide.on = false; bend.q = null; close.q = null; fast = tube = 0; edge = 0; rolls = 0; void rolls; }
    { const s = spawnAt(spot || at); place(me.k, s.x, s.z, s.yaw, s.v); reset(); for (const s2 of starts) s2.medal = ["", "bronze", "silver", "gold"][best[s2.id + ".m"] || 0]; minis(); } return mode;
}
