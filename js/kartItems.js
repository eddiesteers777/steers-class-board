/* ==========================================
   Anchor Board — item boxes in the kart races (Dec 26 2026, QUEUE 406): where they stand, what is in them, what each item does. Numbers only, no picture and no chance but o.rnd, so node plays whole races with them
   (tools/hub/kart-items.test.mjs). js/kartRace.js owns one of these for a race; a time trial has none. The looks are js/kartItems3d.js, the question js/kartAsk.js.

   One row a lap, on a straight. When the student drives through a box the whole race holds still (mode.halt: every kart and the clock), they answer a question, and it goes on from the same spot. So nobody reads at speed, and
   somebody who reads slowly loses nothing by it. A right answer is the item. A miss shows the answer and costs nothing. Driving round the boxes is allowed, and so is a race without them.
   What is in a box isn't luck: it goes by the place you are in, it is the same for everybody, and it is told before the question.   first: Life ring   the next: Bellows   the back half: Tow line   last: Twin sails
   The computer's drivers don't answer questions, so they open fewer: one box a race at Easy, two at Medium, three at Hard (OPENS), each in laps of their own. The student can open one every lap.
   Friendly: no item touches another kart. Nothing here changes how karts drive but js/kartCore.js push() (a boost, like a drift's) and k.safe (nothing slows them).

     ITEMS                     { ring, puff, line, sail }: { t (name), d (what it does), n (how many times) }
     itemFor(place, of) -> id
     ROWS                      { harbor, pine, kettle }: how far round the loop the row stands
     makeItems({ road, laps, level, cars, rnd, ev, how, pilot }) -> I          how: "ask" (a question first) or "open" (no questions here: a box opens by itself). pilot(dt): lets a good driver fill in the student's input
       I.row [{ x, y, z, yaw, pop (seconds since the student took it, or 9), nod (since somebody else did) }]     I.halt     I.how (may be changed between boxes)
       I.pass(c, from, to, dt)  c went along the road: did it go through a box?      I.answer(ok)  the student's answer: true, false, or null (left alone)       I.go()  on with the race
       I.use(c)  the item in hand, now        I.before(dt, racing)  before the karts are stepped: what is working, and the drivers' choices        I.clear()
   On a rider's kart, for the picture and the page: k.item { id, n } or null (in hand), k.using { id, u (1 to 0, how much is left) } or null, k.rope { x, y, z } (a tow line's far end) or null.
   Events: box { how, item, place, x, y, z } (the student went through one)   got { item, id, me, x, y, z }   use { item, id, me, x, y, z }   spent { item, me }
========================================== */
import { U } from "./kartMap.js?v=1";
import { push } from "./kartCore.js?v=4";
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const ITEMS = {
    ring: { t: "Life ring", d: "Nothing slows you for 8 seconds", n: 1 },
    puff: { t: "Bellows", d: "Three puffs of speed", n: 3 },
    line: { t: "Tow line", d: "Pulls you up to the kart ahead", n: 1 },
    sail: { t: "Twin sails", d: "Ten seconds of strong wind", n: 1 },
};
export const ORDER = ["ring", "puff", "line", "sail"];
/** The further back, the more it helps. Of six: 1 / 2, 3 / 4, 5 / 6. */
export const itemFor = (place, of) => (of < 2 || place <= 1 ? "ring" : place >= of ? "sail" : (place - 1) / (of - 1) <= 0.5 ? "puff" : "line");
/** On a straight, with room after it, and far enough from the finish that what the last one gives can still be used. */
export const ROWS = { harbor: 12000, pine: 24300, kettle: 8000 };
/** How each one works. secs: how long; kick: how much faster (a drift's best boost is 0.28); near: how close the line brings you. */
export const WORK = { ring: { secs: 8 }, puff: { push: [1.5, 0.28] }, line: { secs: 5.5, kick: 0.32, near: 4.5 * U, off: [1.2, 0.26] }, sail: { secs: 10, kick: 0.35 } };
export const OPENS = [1, 2, 3], ACROSS = [-225, -75, 75, 225], REACH = 80;
/** Does driver i open one in this lap (from 0)? Spread out, so they don't all sail off together. */
export const opensIn = (level, i, lap) => (lap + i) % 3 < OPENS[level];
/** After a question the hands are still finding the keys: for this long the wheel helps. */
const EASE = 1.6;

export function makeItems({ road, laps, level, cars, rnd = () => 0.5, ev, how = "ask", pilot = null }) {
    const s0 = ROWS[road.id], half = road.half, across = ACROSS.map((a) => clamp(a, -half + 60, half - 60)), row = across.map((a) => { const p = road.place(s0, a), d = road.dir(s0); return { x: p[0], y: p[1], z: p[2], a, yaw: Math.atan2(d[0], d[1]), pop: 9, nod: 9 }; }), N = cars.length; let ease = 0, asked = null;
    const say = (t, c, item, more) => { const k = c.k; ev.push({ t, item, id: c.rider.id, me: c.me, x: k.x, y: k.y, z: k.z, ...more }); };
    const I = {
        row, halt: false, how, s: s0,
        clear() { I.halt = false; asked = null; ease = 0; for (const b of row) b.pop = b.nod = 9; for (const c of cars) { c.used = 0; c.wants = c.blown = 0; c.k.item = c.k.using = c.k.rope = null; c.k.safe = 0; } },
        pass(c, from, to) {
            if (c.done || !(to > from)) return; const lap = Math.floor((to - s0) / road.len), at = lap * road.len + s0; if (lap < 0 || lap >= laps || from >= at || to < at || to - from > 2000) return; const k = c.k, a = c.T.a; let b = null; for (const q of row) if (Math.abs(q.a - a) < REACH && (!b || Math.abs(q.a - a) < Math.abs(b.a - a))) b = q;
            const place = 1 + cars.reduce((n, o) => n + (o !== c && (o.done || o.total > c.total) ? 1 : 0), 0), id = itemFor(place, N); if (!c.me) { if (!opensIn(level, cars.indexOf(c) - 1, lap)) return; if (b) b.nod = 0; give(c, id); return; }
            if (!b || Math.abs(k.y - b.y) > 170) return; b.pop = 0; asked = { id, place }; ev.push({ t: "box", how: I.how, item: id, place, x: b.x, y: b.y, z: b.z }); if (I.how === "ask") I.halt = true; else { give(c, id); asked = null; }
        },
        answer(ok) { if (!asked) return; const q = asked; asked = null; if (ok) give(cars[0], q.id); },
        go() { if (!I.halt) return; I.halt = false; asked = null; ease = EASE; },
        use(c) {
            const k = c.k, q = k.item; if (!q || I.halt || c.done) return false; const w = WORK[q.id]; const hook = q.id === "line" ? ahead(c, w.near * 1.4) || ahead(c) : null; if (q.id === "line" && !hook) return false; q.n--; if (q.n <= 0) k.item = null; c.used++; say("use", c, q.id);
            if (q.id === "puff") { push(k, ...w.push, "item"); c.blown = w.push[0] + 0.35; return true; } k.using = { id: q.id, u: 1, t: 0 }; c.hook = hook; if (hook) k.rope = { x: k.x, y: k.y, z: k.z }; return true;
        },
        before(dt, racing) {
            for (const b of row) { b.pop = Math.min(9, b.pop + dt); b.nod = Math.min(9, b.nod + dt); } if (ease > 0) { ease -= dt; if (!cars[0].k.using) steady(cars[0], dt, 0.8 * clamp(ease / 0.8, 0, 1)); }
            for (const c of cars) { if (!c.me && c.k.item && racing && !c.done) choose(c, dt); if (c.blown > 0) { c.blown -= dt; if (c.me && !c.k.using) steady(c, dt, 0.6, true); } if (c.k.using) work(c, dt); }
        },
    };
    function give(c, id) { const k = c.k; if (k.item) { while (k.item && I.use2(c)); k.item = null; } k.item = { id, n: ITEMS[id].n }; c.wants = 0.5 + 1.3 * rnd(); say("got", c, id); }
    /** A second one while the first is still in hand: the first is used right there, so nothing earned is lost. */
    I.use2 = (c) => { const was = I.halt; I.halt = false; const ok = I.use(c); I.halt = was; return ok; };
    /** Who is just ahead by the road, at least so far, and still racing. */
    function ahead(c, by = 0) { let best = null; for (const o of cars) if (o !== c && !o.done && o.total > c.total + by && (!best || o.total < best.total)) best = o; return best; }
    function stop(c) { const k = c.k, id = k.using.id; k.using = null; k.rope = c.hook = null; k.safe = 0; ev.push({ t: "spent", item: id, me: c.me }); }
    function work(c, dt) {
        const k = c.k, q = k.using, w = WORK[q.id], inp = c.rider.input; q.t += dt; q.u = clamp(1 - q.t / w.secs, 0, 1); if (q.t >= w.secs || c.done) { stop(c); return; } if (q.id === "ring") { k.safe = 0.2; if (c.me) steady(c, dt, 0.4, true); return; }
        let pull = w.kick; if (q.id === "line") {
            const o = c.hook; if (!o || o.done) { stop(c); return; } const gap = o.total - c.total; if (gap < w.near) { stop(c); push(k, ...w.off, "item"); return; } if (gap < w.near * 2.2) pull *= 0.75;
            // the rope follows the road toward them, and shows no more of itself than looks right
            const far = Math.min(gap, 13 * U), p = gap <= 13 * U ? [o.k.x, o.k.y, o.k.z] : road.place(road.wrap(c.T.s + far), c.T.a * 0.6), r = k.rope || (k.rope = { x: 0, y: 0, z: 0 }), e = 1 - Math.exp(-9 * dt); r.x += (p[0] - r.x) * e; r.y += (p[1] - r.y) * e; r.z += (p[2] - r.z) * e;
        }
        if (c.me) steady(c, dt, 0.9); if (!(inp.brake > 0.1)) { if (k.kick < pull || k.boost <= 0) k.kick = pull; k.boost = Math.max(k.boost, 0.12); }
    }
    /** The wind and the rope know the way: somebody who is far back is mostly somebody who finds the bends hard, and more speed alone would only put them on the grass (tools/hub/kart/items-balance.mjs). The student's own
     *  wheel still counts, and their brake always does. With steering help on (js/kartCore.js guide) that knows the way already: two hands on one wheel put beginners on the grass. light: the wheel only, and not while they slide: somebody who can is left to it. */
    function steady(c, dt, much, light) { if (!pilot || c.rider.input.help) return; const inp = c.rider.input, st = inp.steer, br = inp.brake, dr = inp.drift, top = inp.top, gas = inp.gas; if (light && (dr || c.k.drift)) return; pilot(dt); if (light) { inp.steer = clamp(inp.steer * much + st * (1.15 - much), -1, 1); inp.gas = gas; inp.brake = br; inp.drift = dr; inp.top = top; return; } inp.steer = clamp(inp.steer * much + st * (1.15 - much), -1, 1); inp.drift = dr && !!c.k.drift; inp.top = top; if (br > 0.1) { inp.brake = br; inp.gas = 0; } }
    /** When a computer's driver uses what it has: after a moment, on a straight, one puff when the last has blown out. */
    function choose(c, dt) { const k = c.k, id = k.item.id; c.wants -= dt; if (c.wants > 0 || !k.up || k.drift || k.boost > 0.05 || k.using) return; if (id !== "ring") { let m = 0; for (let j = 0; j < 5; j++) m = Math.max(m, Math.abs(road.curv(road.wrap(c.T.s + 150 + j * 260)))); if (m > 1 / 2400) return; } if (I.use(c)) c.wants = 0.7 + 0.8 * rnd(); else c.wants = 0.5; }
    I.clear(); return I;
}
