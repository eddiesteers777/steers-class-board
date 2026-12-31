/* ==========================================
   Anchor Board — kart country, running (Dec 26 2026, QUEUE 404): the clock, the picture, the camera, the controls, and everything put together. The rules of driving are js/kartCore.js, what there is to do
   js/kartRoam.js and js/kartRace.js, the land js/kartWorld3d.js, the karts js/kartCars3d.js, what flies about js/kartFx3d.js and js/kartFun3d.js, the sound js/kartSound.js, the words and buttons js/kartPage.js.

   The rules run 60 steps a second whatever the picture does, and the picture shows the place between the last two steps, so it is smooth at any speed and the same drive on every device.
   Everything is on the student's device. Nothing is saved or sent from here: what should be kept is handed to the page (on.ev).

     await openKart(box, o) -> game     o and game: tools/hub/world-mock/karts/PLAN.md, "The running game"; o.thin: the plainest picture from the start, and it isn't stopped for being slow (they asked for that)
       o: { look (their character), name, pick (js/kartGarage.js fit()), set (settings), calm, breathe(), held(fn), start: { mode, at }, saved: { found, best }, manual (a test calls frame(ms, dt)),
            on: { step(words, share) (making it), hud(h), ev(list), ready(), key(what: "pause" | "map" | "photo" | "go" | "use"), lost(why: "lost" | "slow") } }
       game: play({ mode: "roam", at } | { mode: "race" | "trial", road, laps, level, rivals, ghost, best }), again(), put(), pause(on), use() (the item in hand), answer(ok) and go() (a race that holds still for a question: js/kartItems.js), cue(ev) (a sound of the page's own), dress(pick), garage(on, free) (js/kartRoom.js; free: a function that says what part of the screen no board covers), face(back) (in the garage: its stern turns to the front, or its nose again), touch(o), look(on) (look behind), turn(dx, dy) and zoom(d)
             (the garage and photos), aim(place or null) (free drive: where the big arrow points), photo(on), snap() -> Promise<Blob>, horn(), set(settings), camera(), frame(ms, dt), state(), info(), end()
========================================== */
import * as T from "./vendor/three.min.js?v=3";
import { rgb } from "./shape3d.js?v=2";
import { makeStage } from "./stage3d.js?v=2";
import { makeLevel } from "./outLevel.js?v=1";
import { openKartWorld } from "./kartWorld3d.js?v=1";
import { DT, TUNE, newKart, step, meet, tow, snap, between, rescue, push } from "./kartCore.js?v=4";
import { U, FAIR, PLACES, ROADS, LOOPS, shore } from "./kartMap.js?v=1";
import { RIVALS, TRAILS, fit, feelOf } from "./kartGarage.js?v=2";
import { AREAS } from "./kartThings.js?v=1";
import { makeCamera } from "./kartCamera.js?v=4";
import { makeKeys } from "./kartKeys.js?v=3";
import { makeCars } from "./kartCars3d.js?v=4";
import { makeFx } from "./kartFx3d.js?v=4";
import { makeFun } from "./kartFun3d.js?v=4";
import { makeKartSound } from "./kartSound.js?v=2";
import { makeRace } from "./kartRace.js?v=4";
import { lineOf } from "./kartDrivers.js?v=4";
import { makeRoam } from "./kartRoam.js?v=4";
import { makeRoom } from "./kartRoom.js?v=1";
export const SET = { sound: true, music: true, shake: true, help: 1, line: true, auto: true, quality: null, near: false };
const feel = feelOf, trailOf = (id) => TRAILS.find((q) => q.id === id) || TRAILS[0], clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
/** How far a sound carries, and how many other engines are heard. */
const HEAR = 46 * U, ENGINES = 3;

export async function openKart(box, o) {
    const canvas = document.createElement("canvas"); canvas.className = "kt-3d"; canvas.setAttribute("aria-hidden", "true"); const S = makeStage(T, canvas, { shadows: false }), { renderer: ren, cam } = S, ends = [], on = o.on || {}, calm = !!o.calm, set = { ...SET, ...(o.set || {}) }, store = { found: [], best: {}, ...(o.saved || {}) };
    let dead = false, lost = false, closed = null, raf = 0, last = 0, t = 0, W = 2, H = 2, paused = false, scene = null;
    const say = (n, ...a) => { try { return on[n] ? on[n](...a) : undefined; } catch (e) { console.error(e); } }, rest = () => (dead ? Promise.reject(new Error(lost ? "lost" : "stopped")) : o.manual ? Promise.resolve() : o.breathe ? o.breathe() : new Promise((go) => setTimeout(go, 0)));
    const drop = (e) => { e.preventDefault(); lost = true; if (closed) closed("lost"); else dead = true; }; canvas.addEventListener("webglcontextlost", drop); if (o.held) o.held(() => { dead = true; });
    const away = () => { dead = true; cancelAnimationFrame(raf); ends.splice(0).reverse().forEach((f) => { try { f(); } catch { /* going away */ } }); if (scene) scene.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); if (S.scene.environment) S.scene.environment.dispose(); canvas.removeEventListener("webglcontextlost", drop); ren.dispose(); try { ren.forceContextLoss(); } catch { /* fine */ } canvas.remove(); };
    try {
        const level = makeLevel({ gl: ren.getContext(), slot: o.manual ? null : "ab-kart-level" }); ends.push(level.end); if (o.thin) level.set(2); else if (set.quality != null) level.set(set.quality); say("step", "The land", 0.05);
        const w = await openKartWorld(T, { ren, calm, rank: level.k, rest, ink: async (sh) => { while (!sh.work(o.manual ? Infinity : 8)) await rest(); } }); ends.push(w.end); scene = w.scene; const { world, dressed, A } = w; await rest();
        scene.environment = S.scene.environment; scene.environmentIntensity = 0.5;
        { const hemi = S.scene.children.find((x) => x.isHemisphereLight), sun = S.key, d = A.sunD.value; sun.position.set(d.x * 800, d.y * 800 + 100, d.z * 800); sun.color.setRGB(...rgb("#FFD2A0")); sun.intensity = 3; hemi.intensity = 1.5; hemi.color.setRGB(...rgb("#B9CBF2")); hemi.groundColor.setRGB(...rgb("#8A6A5C")); S.back.intensity = 1; S.back.position.set(-240, 200, -260); S.warm.intensity = 0.7; scene.add(sun, sun.target, S.back, S.warm, hemi); ren.setClearColor(0x9aa6c4, 1); }
        say("step", "The karts", 0.7); const parts = { A, S: w.S, rank: level.k, rest, calm }, cars = await makeCars(T, w.M, parts); scene.add(cars.group); ends.push(cars.end); await rest();
        say("step", "The last bits", 0.85); const fx = await makeFx(T, w.M, parts); scene.add(fx.group); ends.push(fx.end); await rest(); const fun = await makeFun(T, w.M, { ...parts, world, dressed }); scene.add(fun.group); ends.push(fun.end); await rest();
        const snd = makeKartSound({ on: set.sound, music: set.music }); ends.push(() => snd.end());

        /* ---------- who is on the land ---------- */
        let pick = fit(o.pick || {}); const me = { id: "me", name: o.name || "You", me: true, body: pick.body, tint: pick.tint, number: pick.number, k: newKart({ feel: feel(pick) }), input: { steer: 0, gas: 0, brake: 0, drift: false, help: 0, top: 1 } };
        const shown = new Map(), eye = makeCamera(world), P = { x: 0, y: 0, z: 0, yaw: 0, nx: 0, ny: 1, nz: 0, steer: 0, slip: 0 }; let mode = null, spec = null, ghostCar = null, riders = [], ks = [], acc = 0, garage = null, photo = null, slow = 0;
        /** What the picture keeps of each rider: the last two places, everything that happened since the last picture, and its kart. */
        const slot = (r) => { let q = shown.get(r.id); if (!q) { q = { r, car: cars.car({ ...looks(r), main: !!r.me }), a: snap(r.k), b: snap(r.k), p: { ...P }, evs: [], d: 0, pan: 0 }; shown.set(r.id, q); } q.r = r; return q; };
        const looks = (r) => (r.me ? { ...pick, look: o.look || null, name: "" } : { flag: "pennant", hat: "goggles", look: null, ...(RIVALS.find((q) => q.id === r.id) || {}), ...r, k: undefined, input: undefined });
        function cast() {   // the karts this mode wants, and no others
            riders = mode.riders; ks = riders.map((r) => r.k); const want = new Set(riders.map((r) => r.id)); for (const [id, q] of shown) if (!want.has(id)) { q.car.show(false); snd.quiet(id); }
            for (const r of riders) { const q = slot(r); if (!r.me) q.car.dress(looks(r)); q.car.show(true); q.evs.length = 0; snap(r.k, q.a); snap(r.k, q.b); } if (mode.ghost && !ghostCar) ghostCar = cars.car({ ...pick, look: null, ghost: true }); if (ghostCar) ghostCar.show(false);
        }
        function play(s) {
            spec = s; const common = { world, dressed, me, rnd: o.rnd || Math.random }; Object.assign(me, { load: null, body: pick.body, tint: pick.tint, number: pick.number, input: { steer: 0, gas: 0, brake: 0, drift: false, help: 0, top: 1 } }); me.k = newKart({ feel: feel(pick) }); if (mode && mode.end) mode.end();
            if (s.mode === "roam") mode = makeRoam({ ...common, at: s.at || "paddock", spot: s.spot, found: store.found, best: store.best });
            else { const pool = RIVALS.filter((r) => r.tint !== pick.tint || r.body !== pick.body); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(common.rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
                const rivals = s.mode === "trial" ? [] : pool.slice(0, s.rivals != null ? s.rivals : 5).map((r) => ({ ...r, me: false, k: newKart({ feel: feel(r) }), input: { steer: 0, gas: 0, brake: 0, drift: false, help: 0, top: 1 } })); mode = makeRace({ ...common, road: s.road || "harbor", laps: s.laps || 3, rivals, level: s.level || 0, kind: s.mode, ghost: s.ghost || null, best: s.best || null, boxes: s.boxes || "" }); }
            begin();
        }
        function begin() { cast(); fx.clear(); acc = 0; slow = 0; garage = photo = null; keys.let(); keys.roll(true); snap(me.k, P); eye.cut(P, me.k); snd.music(mode.id === "roam" ? "roam" : "race"); evs.length = 0; }
        const again = () => { if (!mode) return; if (mode.again) { mode.again(); begin(); } else play(spec); }, put = () => { if (mode && mode.put) mode.put(); else rescue(me.k, world); const q = shown.get("me"); snap(me.k, q.a); snap(me.k, q.b); snap(me.k, P); eye.cut(P, me.k); };

        /* ---------- the controls ---------- */
        const keys = makeKeys({ tap(what, v) { if (what === "back") behind = v; else if (what === "put") put(); else if (what === "horn") horn(); else if (what === "camera") camera(); else say("key", what); } }); ends.push(keys.end); let behind = false; const evs = [];
        const horn = () => { snd.hear({ t: "horn" }, 1, 0); if (mode && mode.horn) mode.horn(); }, camera = () => { set.near = !set.near; say("set", { near: set.near }); };

        /* ---------- one step of the rules ---------- */
        function tick() {
            const inp = keys.read(me.k, set); for (let i = 0; i < riders.length; i++) { const q = shown.get(riders[i].id); snap(q.r.k, q.a); }
            mode.before(DT, inp); for (let i = 0; i < riders.length; i++) step(riders[i].k, riders[i].input, world, DT); meet(ks); tow(ks, DT); mode.after(DT);
            for (let i = 0; i < riders.length; i++) { const q = shown.get(riders[i].id), k = q.r.k; snap(k, q.b); if (k.ev.length) for (let j = 0; j < k.ev.length; j++) if (q.evs.length < 40) q.evs.push(k.ev[j]); if (Math.hypot(q.b.x - q.a.x, q.b.z - q.a.z) > 400) snap(k, q.a); }   // put back on the road: no streak across the land
            if (mode.riders !== riders) cast();
        }
        /** Where a sound is for the one driving: how loud, and on which side. */
        const heard = { near: 0, pan: 0 }, ears = (x, z) => { const dx = x - cam.position.x, dz = z - cam.position.z, d = Math.hypot(dx, dz), a = eye.yaw(); heard.near = clamp(1 - d / HEAR, 0, 1) ** 1.6; heard.pan = d > 1 ? clamp((-(dx * Math.cos(a) - dz * Math.sin(a)) / d) * Math.min(1, d / 300), -1, 1) : 0; return heard; };
        const voice = { v: 0, gas: 0, boost: 0, up: true, kind: "asphalt", drift: 0, slip: 0, tier: 0, charge: 0, pan: 0, near: 1, body: "launch", me: false, top: 1 }, air = { place: "", high: 0, water: 0, wind: 0, tunnel: false, fair: 0 }, order = []; let amb = 0;
        function sounds(dt) {
            order.length = 0; for (let i = 0; i < riders.length; i++) { const q = shown.get(riders[i].id), k = q.r.k, e = ears(q.p.x, q.p.z); q.d = q.r.me ? 2 : e.near; q.pan = e.pan; if (!q.r.me) order.push(q); for (const v of q.evs) if (q.r.me || q.d > 0.12) snd.hear(v, q.r.me ? 1 : q.d * 0.6, q.r.me ? 0 : q.pan); void k; } order.sort((a, b) => b.d - a.d);
            const engine = (q) => { const k = q.r.k, i = q.r.input; voice.v = k.v / U; voice.gas = i.gas; voice.boost = k.boost; voice.up = k.up; voice.kind = k.kind; voice.drift = k.drift; voice.slip = k.slip; voice.tier = k.tier; voice.charge = k.charge; voice.pan = q.r.me ? 0 : q.pan; voice.near = q.r.me ? 1 : q.d; voice.body = q.r.body; voice.me = !!q.r.me; voice.top = Math.abs(k.v) / TUNE.top; snd.engine(q.r.id, voice); };
            engine(shown.get("me")); for (let i = 0; i < order.length; i++) if (i < ENGINES && order[i].d > 0.05) engine(order[i]); else snd.quiet(order[i].r.id);
            if ((amb -= dt) <= 0) { amb = 0.25; const k = me.k; air.high = clamp((k.y - 300) / 1500, 0, 1); air.water = clamp(1 + shore(k.x, k.z) / 1400, 0, 1); air.wind = clamp(Math.abs(k.v) / TUNE.top, 0, 1.3); air.tunnel = !!k.road && k.up && world.part(k.road, k.s) === 2; air.fair = clamp(1 - Math.hypot(k.x - FAIR.x, k.z - FAIR.z) / 6000, 0, 1); air.place = ""; for (const q of PLACES) if (Math.hypot(k.x - q.x, k.z - q.z) < q.r) air.place = q.id; snd.ambience(air); }
        }

        /* ---------- one picture ---------- */
        const shot = { kind: "", u: 0, t: 0, yaw: 0, dist: 0, up: 0, fov: 0, side: 0 }; let done = 0, drawn = 0;
        const LOUD = { knock: "crate", strike: "strike", goal: "goal", find: "find", finish: "confetti", box: "crate" };
        function frame(ms, dtIn) {
            if (dead || !mode) return; const dt = dtIn != null ? dtIn : last ? Math.min(0.1, (ms - last) / 1000) : DT; last = ms; if (garage) { workshop(dt); return; } const still = paused || !!mode.halt;
            if (!still && !photo) { acc += dt; let n = 0; while (acc >= DT && n < 6 && !mode.halt) { tick(); acc -= DT; n++; } if (n === 6) acc = 0; t += dt; } const u = still || photo ? 1 : acc / DT;
            const mine = shown.get("me"); for (let i = 0; i < riders.length; i++) { const q = shown.get(riders[i].id), k = q.r.k, was = k.ev; between(q.a, q.b, u, q.p); k.ev = q.evs; q.car.set(q.p, k, still ? 0 : dt, t); if (!still) fx.kart(q.r.id, q.p, k, q.r.me ? trailOf(pick.trail) : TRAILS[i % TRAILS.length], dt); k.ev = was; }
            if (ghostCar) { const g = mode.ghost; ghostCar.show(!!(g && g.on)); if (g && g.on) ghostCar.set(g, GHOST, still ? 0 : dt, t); }
            // the camera
            for (const e of mine.evs) { if (e.t === "land") { eye.dip(e.hard); if (e.hard > 15) eye.kick(Math.min(0.7, (e.hard - 12) / 26)); } else if (e.t === "wall" || e.t === "bump") eye.kick(Math.min(0.8, e.hard / 18)); else if (e.t === "rescue") { snap(me.k, mine.p); eye.cut(mine.p, me.k); } }
            opt.near = set.near; opt.shake = set.shake; opt.back = behind; opt.aspect = W / H; opt.shot = null; if (photo) { const q = photo; shot.kind = "turn"; shot.yaw = q.yaw; shot.dist = q.dist; shot.up = q.up; shot.fov = q.fov; shot.side = q.side || 0; opt.shot = shot; } else if (mode.shot === "grid") { shot.kind = "grid"; const h = mode.hud(); shot.u = h.phase === "go" ? 1 : clamp(h.lead != null ? h.lead : 1 - (h.count || 0) / 3, 0, 1); opt.shot = calm ? null : shot; } else if (mode.shot === "finish") { shot.kind = "finish"; shot.t = done += dt; shot.dist = 0; shot.up = null; shot.fov = 0; shot.side = 0; opt.shot = shot; } else done = 0;
            const c = eye.step(mine.p, me.k, Math.max(dt, 1e-4), opt); cam.position.set(c.x, c.y, c.z); cam.up.set(Math.sin(c.roll) * Math.cos(eye.yaw()), Math.cos(c.roll), -Math.sin(c.roll) * Math.sin(eye.yaw())); cam.lookAt(c.tx, c.ty, c.tz); if (Math.abs(cam.fov - c.fov) > 0.02) { cam.fov = c.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
            view.x = c.x; view.y = c.y; view.z = c.z; view.look = eye.yaw(); view.kx = mine.p.x; view.ky = mine.p.y; view.kz = mine.p.z;
            mine.p.up = me.k.up; fun.set(mode, still ? 0 : dt, t, cam, me.load, mine.car.at.elements, frameOf, mine.p, way); for (const e of mode.ev) if (LOUD[e.t]) fx.burst(e.t === "knock" ? e.kind : LOUD[e.t], e.z != null ? e.x : me.k.x, e.y != null ? e.y : me.k.y, e.z != null ? e.z : me.k.z, e); fx.step(still ? 0 : dt, t, cam); w.tick(dt, t, view); ren.render(scene, cam); drawn++;
            if (!still) sounds(dt); if (!still || mode.halt) { for (const e of mode.ev) { if (e.z != null) { const q = ears(e.x, e.z); snd.hear(e, Math.max(0.15, q.near), q.pan); } else snd.hear(e, 1, 0); if (e.t === "final") snd.music("final"); else if (e.t === "finish") { snd.music("done"); mine.car.mood("cheer"); } else if (e.t === "find" && !store.found.includes(e.id)) store.found.push(e.id); } }
            if (mode.ev.length) { say("ev", mode.ev); mode.ev.length = 0; } for (let i = 0; i < riders.length; i++) shown.get(riders[i].id).evs.length = 0; say("hud", mode.hud());
        }
        /** The garage: the kart by itself on the turntable, in front of the picture of the workshop. Nothing of the land is drawn. */
        const room = makeRoom(T, box), hall = new T.Scene(); ends.push(() => room.end());
        function workshop(dt) {
            const g = garage, me1 = shown.get("me"); if (g.to != null) { const w = Math.atan2(Math.sin(g.to - g.turn), Math.cos(g.to - g.turn)); g.turn += w * (calm ? 1 : 1 - Math.exp(-5 * dt)); if (Math.abs(w) < 0.02) g.to = null; } else if (!calm && !g.held) g.turn += dt * 0.22;
            g.p.yaw = g.yaw + g.turn; g.t += dt; const k = me1.r.k, was = k.ev; k.ev = none; me1.car.set(g.p, k, 0, g.t); k.ev = was; const c = room.cam.position; view.x = c.x; view.y = c.y; view.z = c.z; view.look = g.yaw + Math.PI; view.kx = g.p.x; view.ky = g.p.y; view.kz = g.p.z; w.tick(dt, t, view); const sun = A.shK.value; A.shK.value = 0; ren.setClearAlpha(0); ren.render(hall, room.cam); ren.setClearAlpha(1); A.shK.value = sun; drawn++;
        }
        const none = [], FRONT = 0.62, STERN = Math.PI - 0.66;
        const frameOf = (id) => { const q = shown.get(id); return q ? q.car.at.elements : null; };
        const way = { line: set.line !== false, aim: null }, opt = { near: false, shake: true, calm, back: false, aspect: 1.6, shot: null }, view = { x: 0, y: 0, z: 0, look: 0, kx: 0, ky: 0, kz: 0 }, GHOST = Object.assign(newKart(), { ghost: true });

        /* ---------- how big, how detailed ---------- */
        let eased = o.thin ? 3 : 0, poor = 0; const SCALE = [1, 0.85, 0.72, 0.6];
        function size() { const r = box.getBoundingClientRect(); W = Math.max(2, Math.round(r.width)); H = Math.max(2, Math.round(r.height)); const px = Math.min(level.is.sharp, window.devicePixelRatio || 1, Math.sqrt(level.is.dots / (W * H))) * SCALE[eased]; ren.setPixelRatio(1); ren.setSize(Math.round(W * px), Math.round(H * px), false); cam.near = 12; cam.far = 42000; cam.aspect = W / H; cam.updateProjectionMatrix(); if (garage) garage.lay(); }
        function pace(gap, ts) { if (gap < 1500) poor = poor ? poor * 0.9 + gap * 0.1 : gap; if (level.frame(gap, ts)) return; if (eased < 3) { eased = poor > 90 ? 3 : eased + 1; size(); level.pause(); poor = 0; return; } if (poor > 110 && !slow && !o.thin) { slow = 1; if (closed) closed("slow"); } }
        const loop = (ts) => { if (dead) return; raf = requestAnimationFrame(loop); if (document.hidden) { last = 0; level.pause(); return; } if (paused) { last = 0; level.pause(); if (redraw > 0) { redraw--; frame(ts, 0); } return; } const gap = last ? ts - last : 0; frame(ts); if (!dead && gap && !garage && !photo) pace(gap, ts); }; let redraw = 0;
        ends.push(level.on((k) => { w.tier(k); cars.tier(k); fx.tier(k); fun.tier(k); size(); })); const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => { if (!dead) { size(); redraw = 2; } }) : null; if (ro) { ro.observe(box); ends.push(() => ro.disconnect()); } size(); box.append(canvas);
        closed = (why) => { if (dead) return; away(); say("lost", why); };
        play(o.start && o.start.mode ? o.start : { mode: "roam", at: "paddock" }); say("step", "Ready", 0.97);
        // everything drawn once, small, before anybody sees it: nothing is made ready later in the middle of a drive
        await w.ready([[me.k.x, me.k.y + 160, me.k.z], [6000, 700, 5200], [-2000, 1500, -2600], [7600, 1000, -6000], [-8800, 700, 400]]); await rest(); for (const id of LOOPS) { lineOf(world, ROADS[id]); await rest(); } frame(0, 1 / 60); keys.on(true); if (!o.manual) raf = requestAnimationFrame(loop); say("ready");
        const orbit = (yaw, dist, up, fov) => ({ yaw, dist, up, fov, side: 0, held: false });
        const game = {
            play, again, put, horn, camera, aim(p) { way.aim = p || null; }, use: () => !!(mode && mode.use && !paused && mode.use()), answer(ok) { if (mode && mode.answer) mode.answer(ok); }, go() { if (mode && mode.go) { mode.go(); acc = 0; last = 0; } }, touch: (v) => { keys.touch(v); snd.unlock(); }, look(v) { behind = !!v; }, unlock: () => snd.unlock(), cue(e) { snd.hear(e, 1, 0); },
            pause(v, still) { paused = !!v; keys.on(!paused && !garage && !photo && !still); last = 0; snd.pause(paused); redraw = 2; },
            dress(p) { pick = fit(p); Object.assign(me, { body: pick.body, tint: pick.tint, number: pick.number }); me.k.feel = feel(pick); me.k.weight = me.k.feel.weight; slot(me).car.dress(looks(me)); redraw = 2; },
            garage(v, free) {
                if (!v) { if (!garage) return; garage = null; room.show(false); scene.add(cars.group); for (const r of riders) shown.get(r.id).car.show(true); keys.on(!paused); eye.cut(P, me.k); shown.get("me").car.mood("drive"); last = 0; return; }
                const s = AREAS.harbor.GARAGE.stand, g = world.surface(s.x, s.z, 1e5), d = A.sunD.value; garage = { turn: FRONT, to: null, held: false, zoom: 1, t, yaw: Math.atan2(d.x, d.z) - 0.5, p: { x: s.x, y: g.y, z: s.z, yaw: 0, nx: 0, ny: 1, nz: 0, steer: 0.35, slip: 0 }, lay() { room.at(W, H, (free && free()) || { x: 0, y: 0, w: W, h: H }, garage.zoom); } };
                room.place(garage.p, garage.yaw); garage.lay(); room.show(true); hall.add(cars.group); if (ghostCar) ghostCar.show(false); for (const [id, q] of shown) if (id !== "me") q.car.show(false); keys.on(false); shown.get("me").car.mood("look"); snd.music("garage"); redraw = 2;
            },
            face(back) { if (garage) { garage.to = back ? STERN : FRONT; garage.held = !!back; } }, lay() { if (garage) garage.lay(); },
            photo(v) { if (!v) { photo = null; keys.on(!paused && !garage); return; } photo = orbit(eye.yaw() + 0.5, 6 * U, 1.5 * U, 50); keys.on(false); }, turn(dx, dy) { const q = photo; if (garage) { garage.to = null; garage.held = true; garage.turn -= dx; } else if (q) { q.to = null; q.yaw += dx; q.up = clamp(q.up + dy, 0.3 * U, 6 * U); q.held = true; } }, zoom(d) { const q = photo; if (garage) { garage.zoom = clamp(garage.zoom / d, 1, 1.7); garage.lay(); } else if (q) q.dist = clamp(q.dist * d, 2.8 * U, 16 * U); },
            snap: () => new Promise((go) => { ren.render(scene, cam); canvas.toBlob(go, "image/jpeg", 0.92); }), set(v) { Object.assign(set, v); way.line = set.line !== false; if ("sound" in v || "music" in v) snd.set({ on: set.sound, music: set.music }); if ("quality" in v) { eased = 0; level.set(v.quality); size(); } },
            frame, state: () => ({ mode, spec, me, k: me.k, hud: mode && mode.hud(), paused, garage: !!garage, photo: !!photo, level: level.k, eased, drawn, cam: { x: cam.position.x, y: cam.position.y, z: cam.position.z, fov: cam.fov } }), info: () => ({ ...w.info(), cars: cars.info(), fx: fx.info(), fun: fun.info(), calls: ren.info.render.calls, tris: ren.info.render.triangles, level: level.k, eased }), push: (s, k) => push(me.k, s, k, "gift"), debug: { w, cam, ren, scene, keys, eye, cars, fx, fun, snd, shown }, end() { if (!dead) away(); },
        };
        return game;
    } catch (e) { away(); throw e; }
}
