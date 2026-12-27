/* ==========================================
   Anchor Board — the races and time trials of kart country (Dec 26 2026, QUEUE 404). Numbers only: no picture, no page, no clock but the steps, no chance but o.rnd, so node plays whole races in a blink (tools/hub/kart-race.test.mjs).
   The shape every mode has (before, after, hud, ev ...) is in tools/hub/world-mock/karts/PLAN.md. js/kartView.js steps the karts and lets them meet between before() and after().

     makeRace(o) -> mode      o: { world, dressed, road: "harbor" | "pine" | "kettle", laps, me: rider, rivals: [rider], level: 0 | 1 | 2, kind: "race" | "trial", ghost (a tape of js/kartGhost.js), best: { race, box, trial, lap }, rnd,
                                   boxes: "ask" | "open" for item boxes (js/kartItems.js), left out for none }
     MEDALS                   seconds for three laps: { harbor: [gold, silver, bronze], ... }: worked out from the best computer drive there is, by tools/hub/kart/medals.mjs
   What is kept fair:
     A lap counts when its road was driven. Cutting a corner is allowed up to CUT units of road saved; more, and the race waits at the place where the road was left: "miss" says so, and after a moment the kart is set back there.
     Falling short of the big leap puts a kart back at its run-up, rolling. Deep water does the same. Nobody loses a lap or a medal for it, just the moment.
     Places go by how far each has come, and change only when somebody is clearly past. The computer's drivers hold the same wheel and pedals as the student (js/kartDrivers.js).
   With item boxes: mode.halt is true while the student has a question, and nothing moves; mode.answer(ok), then mode.go(). mode.use() uses what is in hand. mode.items is js/kartItems.js's own.
     A race in which the student used an item has a best of its own (best.box) and no medal; one without is the same race as ever.
   After the student's finish the race goes on behind the results: those still driving finish by themselves, and the student's kart rolls on by itself.
========================================== */
import { U } from "./kartMap.js?v=1";
import { TUNE, newKart, push, rescue } from "./kartCore.js?v=3";
import { newTrack, follow, setTrack, lineOf, newDriver, skillOf, pack } from "./kartDrivers.js?v=3";
import { makeTape, readTape } from "./kartGhost.js?v=3";
import { makeItems } from "./kartItems.js?v=2";
export const MEDALS = { harbor: [74.5, 84, 110], pine: [78, 89.5, 130], kettle: [84, 95.5, 132] };
export const CUT = 900, LEAD = 3.6;
/** Seconds off the road, or going the wrong way, before the student is picked up and set back on it (the karts everybody knows do the same). R does it at once. */
export const PICK = { off: 4, wrong: 6 };
const NAMES = ["gold", "silver", "bronze"], MARK = 400, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
/** The words for a time: 1:17.0 */
/** A gap in seconds, never "0.0". */
export const apart = (s) => (s < 0.95 ? Math.max(0.01, s).toFixed(2) : s.toFixed(1));
const clock = (s) => { const t = Math.round(s * 10) / 10, m = Math.floor(t / 60); return m + ":" + (t - m * 60).toFixed(1).padStart(4, "0"); };
export const medalFor = (road, laps, time) => NAMES[MEDALS[road].findIndex((s) => time <= (s * laps) / 3)] || "";

export function makeRace(o) {
    const { world, me } = o, road = world.roads[o.road] || world.roads.harbor, laps = o.laps || 3, trial = o.kind === "trial", level = clamp(o.level | 0, 0, 2), rnd = o.rnd || (() => 0.5), best = o.best || {}, len = road.len, whole = len * laps, line = lineOf(world, road);
    const riders = [me, ...(trial ? [] : o.rivals || [])], ev = [], tape = trial ? makeTape() : null, old = trial ? readTape(o.ghost) : null, ghost = old ? { x: 0, y: 0, z: 0, yaw: 0, on: false } : null, N = riders.length;
    /** One of the karts in the race. total: how far it has come by the road; s: the last place on the road that counts; out: how far it has driven since it left the road. */
    const cars = riders.map((rider) => { const skill = rider.me ? 0.75 : skillOf(level, rider.how, rnd, road.id); return { rider, k: rider.k, T: newTrack(road), me: !!rider.me, total: 0, s: 0, out: 0, off: false, missed: 0, fell: 0, under: 0, lap: 0, since: 0, laps: [], done: 0, wrong: 0, right: 0, stray: 0, wait: 0, lead: 0, marks: new Float32Array(Math.ceil(whole / MARK) + 3), mark: 0, driver: newDriver({ world, road, rider, skill, how: rider.how, rnd, line }) }; });
    const mine = cars[0], rank = cars.slice(), slots = [], items = !trial && o.boxes ? makeItems({ road, laps, level, cars, rnd, ev, how: o.boxes, pilot: (dt) => mine.driver.think(dt, mine, cars, true) }) : null;
    { const mid = Math.floor(N / 2), others = cars.slice(1); for (let i = 0; i < N; i++) slots.push(i === mid ? mine : others.shift()); }   // the student in the middle of the grid
    let phase = "grid", clockT = -LEAD, said = 4, pressed = 0, wasGas = true, wasDrift = true, started = false, keyDown = false, final = false, result = null, far = 0, air = 0, seek = 0, delta = null, packT = 0;
    /** When the ghost passed each mark of the road: kept beside its tape, in hundredths of a second, each from the one before. */
    const gate = ghost && Array.isArray(o.ghost.m) && o.ghost.m.length ? Float32Array.from({ length: Math.max(3, o.ghost.m.length + 2) }, (() => { let t = 0; return (_, i) => (i < o.ghost.m.length ? (t += +o.ghost.m[i] || 0) / 100 : 1e9); })()) : null;
    /** Everybody on their marks: two by two, a little apart. */
    function line_up() {
        phase = "grid"; clockT = -LEAD; said = 4; pressed = 0; wasGas = wasDrift = true; started = keyDown = false; final = false; result = null; far = air = 0; seek = 0; delta = null; ev.length = 0; mode.shot = "grid"; if (tape) tape.clear(); if (items) items.clear(); h.count = 3;
        slots.forEach((c, i) => {
            const s = road.wrap(-(190 + i * 155)), a = N > 1 ? (i % 2 ? -125 : 125) : 0, p = road.place(s, a), d = road.dir(s), k = c.k, evs = k.ev; Object.assign(k, newKart({ x: p[0], y: p[1], z: p[2], yaw: Math.atan2(d[0], d[1]), feel: k.feel }), { ev: evs }); evs.length = 0; setTrack(c.T, s); follow(c.T, k.x, k.z);
            Object.assign(c, { s: c.T.s, total: road.gap(0, c.T.s), out: 0, off: false, missed: 0, fell: 0, under: 0, lap: 0, since: 0, done: 0, wrong: 0, right: 0, stray: 0, lead: 0, mark: 0, gx: k.x, gz: k.z, gyaw: k.yaw, start: 0 }); c.laps.length = 0; c.driver.reset(); c.driver.help = 1;
            // how well the computer's drivers get away
            const x = c.driver.skill; c.wait = 0.02 + (1 - x) * (0.12 + 0.3 * rnd()); c.start = rnd() < x * 0.9 - 0.1 ? (rnd() < x * 0.6 ? 2 : 1) : 0;
        });
        rank.length = 0; rank.push(...slots);
    }
    let strayed = 0; const jumpAt = road.gaps.length ? road.gaps[0] : null, RUN = 1000;
    /** Back on the road at the last place that counted, rolling; at the leap: a little before it and fast enough that holding the gas carries them over. */
    function back(c) {
        let s = c.s, v = 11 * U; if (jumpAt && road.within([[road.wrap(jumpAt[0] - RUN), jumpAt[1]]], s)) { s = road.wrap(jumpAt[0] - RUN); v = 24.5 * U; } c.total += road.gap(c.s, s); c.s = s; c.k.ev.length = 0; rescue(c.k, world, road, s); c.k.v = v; setTrack(c.T, s); c.out = 0; c.missed = c.fell = c.under = c.stray = c.wrong = 0; c.off = false; c.driver.reset(); if (c.me && !final) delta = null;
    }
    /** How far has it come? */
    function along(c, dt) {
        const k = c.k, T = c.T; follow(T, k.x, k.z); const own = k.up && k.road === road, under = jumpAt && Math.abs(T.a) < road.half + 260 && road.within([[jumpAt[0] - 60, jumpAt[1] + 60]], T.s) && c.under < 1.9; let across = false;
        // short of the leap they land on the road below it: straight on is the way across, so that counts; only who stays down there is set back
        if (under) { c.under += k.up ? dt : 0; across = k.up; } else if (c.under && Math.abs(road.gap(T.s, c.s)) < 400 && own && !(Math.abs(road.gap(T.s, k.s)) > 500)) c.under = 0; if (!across && own && Math.abs(road.gap(T.s, k.s)) > 500) { setTrack(T, k.s); follow(T, k.x, k.z); }
        const on = across || k.up ? across || own : Math.abs(T.a) < road.half + 70 && Math.abs(k.y - road.y(T.s)) < 700, went = Math.abs(k.v) * dt; c.off = k.up && !k.road && Math.abs(T.a) > road.half + 60; if (!on) {
            c.out += went; if (c.missed) c.missed += dt; if (c.fell) c.fell += dt; else if (c.out > 900 && k.y < Math.min(road.y(c.s), road.y(T.s)) - 420) { c.fell = dt; if (c.me && phase === "go") ev.push({ t: "miss", what: "fall" }); } return;   // over the edge of the mountain: no need to watch it all the way down
        }
        const by = road.gap(c.s, T.s), saved = by - c.out - went;
        if (saved > CUT) { if (!c.missed) { c.missed = dt; if (c.me && phase === "go") ev.push({ t: "miss", what: "road", saved: Math.round(saved) }); } else c.missed += dt; c.out += went; return; }
        if (by < -(c.out + 1500)) { if (!c.fell) { c.fell = dt; if (c.me && phase === "go") ev.push({ t: "miss", what: "leap" }); } else c.fell += dt; c.out += went; return; }
        c.total += by; c.s = T.s; c.out = 0; c.missed = c.fell = 0;
    }
    function lapsOf(c, dt) {
        const t = clockT; while (c.mark < c.marks.length && c.total >= c.mark * MARK) c.marks[c.mark++] = t; if (c.done || c.total < (c.lap + 1) * len) return;
        const at = t - Math.min(dt, (c.total - (c.lap + 1) * len) / Math.max(1, Math.abs(c.k.v))), time = at - c.since; c.laps.push(time); c.lap++; c.since = at; const top = Math.min(...c.laps); if (c.lap >= laps) { c.done = at; if (c.me) finish(); else c.driver.reset(); return; }
        if (c.me) { ev.push({ t: "lap", n: c.lap, time, best: !c.used && time <= top && !(best.lap <= time) && (c.lap > 1 || best.lap > 0) }); if (c.lap === laps - 1 && laps > 1) { final = true; ev.push({ t: "final" }); } }
    }
    /** Who is ahead of whom: only a clear pass counts, so side by side nothing flickers. */
    function places(dt) {
        const was = rank.indexOf(mine) + 1; for (let i = 1; i < N; i++) {
            const a = rank[i - 1], b = rank[i]; let swap = false; if (b.done && (!a.done || b.done < a.done)) swap = true; else if (!a.done) { const by = b.total - a.total; if (by > 24) { b.lead += dt; swap = by > 110 || b.lead > 0.22; } else b.lead = 0; }
            if (swap) { rank[i - 1] = b; rank[i] = a; a.lead = b.lead = 0; }
        }
        const now = rank.indexOf(mine) + 1; if (now !== was && phase === "go" && clockT > 1) ev.push({ t: "place", now, was });
    }
    /** Seconds behind the first one, by when the first one passed this very place. The finished: by the clock. */
    function behind(c, first) {
        if (c === first) return 0; if (c.done && first.done) return c.done - first.done; if (first.done && !c.done && phase === "done") { const t = Math.max(1, clockT), pace = clamp(c.total / t, TUNE.top * 0.3, TUNE.top); return t + (whole - c.total) / pace - first.done; }
        const u = Math.max(0, c.total / MARK), i = Math.min(c.marks.length - 2, Math.floor(u)); if (c.total <= 0 || first.mark <= i + 1) return Math.max(0, (first.total - c.total) / TUNE.top); return Math.max(0, clockT - (first.marks[i] + (first.marks[i + 1] - first.marks[i]) * (u - i)));
    }
    function finish() {
        phase = "done"; mode.shot = "finish"; places(0); const time = mine.done, place = rank.indexOf(mine) + 1, bestLap = Math.min(...mine.laps), used = mine.used || 0, medal = used ? "" : medalFor(road.id, laps, time), key = trial ? "trial" : used ? "box" : "race", record = !(best[key] <= time), n = NAMES.indexOf(medal), goal = used || medal === "gold" ? null : NAMES[(n < 0 ? 3 : n) - 1], need = goal ? (MEDALS[road.id][NAMES.indexOf(goal)] * laps) / 3 : 0;
        // one thing that is just ahead to beat: the nearest one, or else what went best
        const ahead = place > 1 ? rank[place - 2] : null, by = ahead ? time - ahead.done : 1e9, short = goal ? time - need : 1e9, own = record ? 1e9 : time - best[key]; let next;
        if (ahead && (by <= short || place > 3)) next = ahead.rider.name + " was " + apart(by) + " s ahead."; else if (own < 1e8 && own < short) next = (used ? "Your best with items is " : "Your best is ") + clock(best[key]) + ". You were " + apart(own) + " s from it."; else if (goal) next = goal[0].toUpperCase() + goal.slice(1) + " is " + clock(need) + ". You were " + apart(short) + " s from it."; else next = air > 0.6 && far > 25 ? "Longest jump: " + Math.round(far) + " m." : "Best lap: " + bestLap.toFixed(1) + " s.";
        result = { kind: key, place, time, laps: mine.laps.slice(), bestLap, medal, record, items: used, next, jump: { far: Math.round(far), air: Math.round(air * 10) / 10 }, ghost: null }; if (trial) { const t = tape.take(); if (t) { let was = 0; t.m = Array.from(mine.marks.subarray(0, mine.mark), (x) => { const v = Math.round(x * 100) - was; was += v; return v; }); result.ghost = t; } } h.result = result; mine.driver.reset(); ev.push({ t: "finish", result });
    }
    const hold = (inp, steer) => { inp.steer = steer; inp.gas = 0; inp.brake = 0; inp.drift = false; inp.help = 0; inp.top = 1; inp.on = null; };
    const h = { mode: trial ? "trial" : "race", speed: 0, top: 0, tier: 0, charge: 0, boost: 0, tow: 0, air: 0, dots: riders.map((r) => ({ x: 0, z: 0, yaw: 0, tint: r.tint, me: !!r.me, ghost: false })), phase, count: 3, lead: 0, lap: 1, laps, place: 1, of: N, time: 0, lapTime: 0, best: best.lap || null, delta: null, wrong: false, missed: false, final: false, order: riders.map(() => ({ id: "", name: "", tint: "", number: 0, me: false, gap: 0, done: false })), result: null }; if (ghost) h.dots.push({ x: 0, z: 0, yaw: 0, tint: me.tint, me: false, ghost: true });

    const mode = {
        id: trial ? "trial" : "race", riders, ghost, loose: [], marks: [], ev, shot: "grid", road: road.id, cars, items, get halt() { return !!items && items.halt; },
        answer(ok) { if (items) items.answer(ok); }, go() { if (items) items.go(); }, use() { return !!items && phase === "go" && items.use(mine); },
        before(dt, input) {
            const inp = me.input; if (phase === "grid" || phase === "count") {
                // a good start: the gas (or the drift key, when the kart goes by itself) pressed just before "go". The first press in the last second is the one that counts
                const gas = (input.gas || 0) > 0.5, drift = !!input.drift, fresh = (gas && !wasGas) || (drift && !wasDrift); wasGas = gas; wasDrift = drift; if (fresh && clockT > -1 && !pressed) pressed = clockT; for (const c of cars) hold(c.rider.input, 0); inp.steer = input.steer || 0; return;
            }
            if (phase === "go") {
                Object.assign(inp, input); inp.top = 1; inp.on = mine.T; if (keyDown) { if (input.drift) inp.drift = false; else keyDown = false; }   // the press that made the start isn't a hop too
                if (!started) { const gas = (input.gas || 0) > 0.5, drift = !!input.drift; if (!pressed && ((gas && !wasGas) || (drift && !wasDrift))) pressed = 1; wasGas = gas; wasDrift = drift; if (pressed || clockT > 0.14) { started = true; keyDown = keyDown || (pressed === 1 && drift); const good = pressed === 1 ? 1 : pressed < 0 && pressed > -0.24 ? 2 : pressed < 0 && pressed > -0.5 ? 1 : 0; if (good) push(me.k, good > 1 ? 1.15 : 0.7, good > 1 ? 0.26 : 0.18, "start", good); ev.push({ t: "start", good }); } }
            } else mine.driver.think(dt, mine, cars, false);
            for (let i = 1; i < N; i++) { const c = cars[i]; if (!c.done && clockT < c.wait) { hold(c.rider.input, 0); continue; } if (c.start) { push(c.k, c.start > 1 ? 1.15 : 0.7, c.start > 1 ? 0.26 : 0.18, "start", c.start); c.start = 0; } c.driver.think(dt, c, cars, !c.done); }
            if (items) items.before(dt, phase === "go");
        },
        after(dt) {
            clockT += dt; if (phase === "grid" || phase === "count") {
                for (const c of cars) { const k = c.k; k.x = c.gx; k.z = c.gz; k.yaw = k.dir = c.gyaw; k.v = k.turn = 0; } const n = Math.max(0, Math.ceil(-clockT)); if (n <= 3) phase = "count"; if (n < said && n <= 3) { said = n; ev.push({ t: "count", n }); } if (clockT >= 0) { phase = "go"; mode.shot = null; keyDown = wasDrift; } return;
            }
            for (let i = 0; i < N; i++) {
                const c = cars[i], k = c.k; let wet = false; for (let j = 0; j < k.ev.length; j++) { const e = k.ev[j]; if (e.t === "rescue") wet = true; else if (c.me && e.t === "land" && e.far > far && phase === "go") { far = e.far; air = e.air; } } if (wet) { back(c); continue; }
                const from = c.total; along(c, dt); if (items && phase === "go") items.pass(c, from, c.total); lapsOf(c, dt); if (c.fell > 0.7 || c.missed > (c.me ? 3.4 : 0.5) || (!c.me || phase === "done" ? c.driver.lost > 3.2 : k.stuck > 3.5)) back(c);
            }
            if (N > 1) { places(dt); packT -= dt; if (packT <= 0) { packT = 0.2; for (let i = 1; i < N; i++) { const c = cars[i]; c.driver.help += clamp((phase === "go" ? pack((c.total - mine.total) / TUNE.top, clockT, mine.total / whole, level) : 1) - c.driver.help, -0.004, 0.004); } } }
            if (phase === "go") {
                const k = me.k, T = mine.T, way = Math.sin(k.dir) * road.TX[T.i] + Math.cos(k.dir) * road.TZ[T.i]; if (k.up && k.v > 2.5 * U && way < -0.25) { mine.wrong += dt; mine.right = 0; } else if (way > 0 && k.v > U) { mine.right += dt; if (mine.right > 0.25) mine.wrong = 0; } if (mine.wrong > 1.2 !== h.wrong) { h.wrong = !h.wrong; ev.push({ t: "wrong", on: h.wrong }); }
                // a new driver out on the grass, or going the wrong way, is picked up and set back where they left the road: soon, unless they are on their way back by themselves
                if (mine.off) mine.stray += dt * (Math.abs(T.a) < strayed - 0.5 ? 0.45 : 1); else if (k.up && k.road === road) mine.stray = 0; strayed = Math.abs(T.a); if (mine.stray > PICK.off || mine.wrong > PICK.wrong) { back(mine); h.wrong = false; ev.push({ t: "back" }); }
                if (tape) tape.add(k); if (ghost) { old.at(clockT - dt, ghost); if (gate && mine.total > 0) { const u = mine.total / MARK; while (seek < gate.length - 2 && seek < Math.floor(u)) seek++; const a = gate[seek], b = gate[seek + 1]; delta = b < 1e8 && u >= seek ? clockT - (a + (b - a) * Math.min(1, u - seek)) : null; } }
            } else if (ghost) ghost.on = false;
        },
        hud() {
            const k = me.k, q = TUNE.tiers, lo = k.tier ? q[k.tier - 1] : 0; h.speed = Math.abs(k.v) / U; h.top = clamp(Math.abs(k.v) / (TUNE.top * TUNE.most), 0, 1); h.tier = k.drift ? k.tier : 0; h.charge = !k.drift ? 0 : k.tier > 2 ? 1 : clamp((k.charge - lo) / (q[k.tier] - lo), 0, 1); h.boost = k.using ? k.using.u : clamp(k.boost / 1.8, 0, 1); h.item = k.item || null; h.using = k.using || null; h.boxes = items ? items.how : ""; h.tow = k.towed; h.air = k.up ? 0 : k.air;
            for (let i = 0; i < N; i++) { const d = h.dots[i], c = cars[i].k; d.x = c.x; d.z = c.z; d.yaw = c.yaw; d.tint = riders[i].tint; } if (ghost) { const d = h.dots[N]; d.x = ghost.x; d.z = ghost.z; d.yaw = ghost.yaw; d.on = ghost.on; }
            h.best = mine.laps.length && !mine.used ? Math.min(best.lap || 1e9, ...mine.laps) : best.lap || null; h.phase = phase; h.count = phase === "grid" ? 3 : phase === "count" ? Math.max(1, Math.ceil(-clockT)) : 0; h.lead = clamp(1 + clockT / LEAD, 0, 1); h.lap = Math.min(laps, mine.lap + 1); h.place = rank.indexOf(mine) + 1; h.time = mine.done || Math.max(0, clockT); h.lapTime = mine.done ? mine.laps[laps - 1] : Math.max(0, clockT - mine.since); h.delta = delta; h.missed = mine.missed > 0; h.final = final; h.result = result;
            for (let i = 0; i < N; i++) { const c = rank[i], r = c.rider, q2 = h.order[i]; q2.id = r.id; q2.name = r.name; q2.tint = r.tint; q2.number = r.number; q2.me = c.me; q2.gap = behind(c, rank[0]); q2.done = !!c.done; } return h;
        },
        again() { h.wrong = false; line_up(); }, put() { if (phase === "go") back(mine); },
    };
    line_up(); return mode;
}
