/* ==========================================
   Anchor Board — walking about outside with the student's own character, in one place that stands alone (Dec 26 2026, QUEUE 400; it was js/fair3d.js, made for the fair on Dec 24, QUEUE 387). The same feel as My Path
   (js/path3d.js): arrow keys or W A S D, Shift to run, drag to look round, tap to walk there. Which place it is comes with it: the fair (js/fair3d.js) or Harbor Park (js/parkWalk.js), and only that place's files are loaded.

   Everything here runs on the student's device. It never saves and never asks a server for anything.
   At the fair they come in on the zip line, in the swing seat, through the hoop of lights and onto the painted target, and step off; the ride home goes the other way: up the winding stair, into the seat, and off toward town.
   It is as detailed as the device can take (js/outLevel.js: High, Medium or Low, the level the town has on this device), and goes down by itself.

   land: {
     open(T, o) -> the world, as js/fairWorld.js openFairWorld says it (seats: null where there is no ride)      floor(world) -> where you can walk, as js/fairFloor.js openFloor says it
     places: [{ id, t, d, kind, at: { x, z, yaw }, r, pin: [x, z] }]      bulk: { id: [how high its middle is, how far round] } for a tap, half: what one without a line in it has      gates: ids tapped at their gate
     start: { x, z, yaw }, turn: how far the first picture is swung round      to: [x, z], a walk worked out before the first tap      see: [[x, z]], where the first pictures are made ready      far: how far off anything is drawn (14000)      flag: { y, out, big }, their "Counts today" signs
     ride: null, or the numbers of the zip line { ZIP, SIT, when, climb, chase, spotOn, BOARD, ASHORE, LEAVE, ARRIVE, CLIMB }
   }
========================================== */
import * as T from "./vendor/three.min.js?v=3";
import * as G from "./shape3d.js?v=2";
import * as Buddy from "./buddy.js?v=3";
import { makeStage } from "./stage3d.js?v=2";
import { makeCrowd, jog } from "./crowd3d.js?v=3";
import { makeLevel } from "./outLevel.js?v=1";
import { makeCounts } from "./countSign.js?v=1";
const { rgb, clamp, mixN, smooth } = G;

const SPEED = 360, RUN = 560, EYE = 92;
/** Getting up from the seat and down the three steps, in seconds; and the few steps to the foot of the stair. */
const OFF = 2, TO = 0.45;
const calmNow = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (u) => smooth(clamp(u, 0, 1)), both = (a, b, u) => a.map((v, i) => mixN(v, b[i], u));

/**
 * Open a place in box (it fills it). o: {
 *   look (the student's character), name, calm (left out: as the device says),
 *   arrive: true to come in on the zip line (about 5 seconds; skip() ends it). With less motion there is no ride: they stand on the pier, looking at the gate,
 *   breathe(): a promise to wait for between two heavy steps, begin(): one to wait for before anything moves (js/crossing.js is still up), held(fn): gives a function that stops the making,
 *   on: { spot(place|null) (what they are standing at), use(place) (they tapped the place they are standing at), landed(cut) (the ride in is over; cut: skipped), moved() (they are walking: about eight times a second, and once when they stop), gone(why: "lost"|"slow") },
 *   manual: true for a test, which then calls frame(ms, dt)
 * }
 * Resolves, once the world is made, to walk: {
 *   at { x, z, yaw } (now), spot, riding, going (walking somewhere by itself), go(id) (walk there; false: no such place), stopWalk(),
 *   depart() -> promise (about 6 seconds: up the stair, into the seat, away; at once with less motion; from anywhere: they are put at the foot of the stair first), skip() (ends the ride that is on),
 *   key("up"|"down"|"left"|"right"|"run", down), letGo(), over(yes) (something lies over the picture: keys let go), room(w, h) (the picture moves over for a panel: a share of the width, or of the height),
 *   counts(ids) (the places whose game counts for their game work: each gets a "Counts today" sign, js/countSign.js; []: none), wear(look), pause(yes), frame(ms, dt), info(), stop()
 * }
 */
export async function openWalk(box, land, o) {
    const PLACES = land.places, placeOf = (id) => PLACES.find((p) => p.id === id), LANDED = land.start, R = land.ride || {}, { ZIP, SIT = {}, when, climb, chase, spotOn, BOARD, ASHORE, LEAVE, ARRIVE, CLIMB } = R;
    /** The station's own places on this map: where the line lets you off, and the foot of its stair. */
    const spotAt = (q) => { const [x, , z] = spotOn("fair", q.x, 0, q.z); return { x, z, yaw: q.yaw }; }, OFFHERE = land.ride && spotAt(ASHORE), FOOT = land.ride && spotAt(BOARD);
    const canvas = document.createElement("canvas"); canvas.className = "fw-3d"; canvas.setAttribute("aria-hidden", "true");
    const S = makeStage(T, canvas, { shadows: false }), { renderer: ren, cam } = S, ends = [], still = o.calm != null ? !!o.calm : calmNow(), on = o.on || {};
    let dead = false, raf = 0, last = 0, t = 0, W = 0, H = 0, hidden = false, scene = null, lost = false, closed = null;
    /** Let the page breathe between two steps of making the world. Told to stop, or the picture gone: the rest is not made. */
    const rest = () => (dead ? Promise.reject(new Error(lost ? "lost" : "stopped")) : o.manual ? Promise.resolve() : o.breathe ? o.breathe() : new Promise((go) => setTimeout(go, 0)));
    const drop = (e) => { e.preventDefault(); lost = true; if (closed) closed("lost"); else dead = true; }; canvas.addEventListener("webglcontextlost", drop);   // closed: the world is made, and this is how it closes
    cam.fov = 50; if (o.held) o.held(() => { dead = true; });
    try {
    const level = makeLevel({ gl: ren.getContext() }); ends.push(level.end);
    const w3 = await land.open(T, { ren, calm: still, rank: level.k, rest, ink: async (sh) => { while (!sh.work(o.manual ? Infinity : 8)) await rest(); } }); ends.push(w3.end); if (dead) await rest();
    scene = w3.scene; scene.environment = S.scene.environment; scene.environmentIntensity = 0.5;
    // the student's character is lit by the stage's own lights, everything else by the world: the same sun for both
    { const hemi = S.scene.children.find((x) => x.isHemisphereLight), sun = S.key, d = w3.A.sunD.value; sun.position.set(d.x * 800, d.y * 800 + 100, d.z * 800); sun.color.setRGB(...rgb("#FFD2A0")); sun.intensity = 3; hemi.intensity = 1.5; hemi.color.setRGB(...rgb("#B9CBF2")); hemi.groundColor.setRGB(...rgb("#8A6A5C")); S.back.intensity = 1; S.back.position.set(-240, 200, -260); S.warm.intensity = 0.7; scene.add(sun, sun.target, S.back, S.warm, hemi); ren.setClearColor(0x9AA6C4, 1); }
    const floor = land.floor(w3); await rest(); floor.way(LANDED.x, LANDED.z, ...land.to); await rest();   // the net of ways is made now, not on the first tap

    /* ---------- the student ---------- */
    const crowd = makeCrowd(T), kid = { ...LANDED, y: 0, go: 0, step: 0, body: null, lag: [0, 0, 0], lagV: [0, 0, 0], vx: 0, vz: 0, sit: 0, want: null };
    function wear(lk) { if (kid.body) kid.body.dispose(); kid.body = crowd.body(lk, 0.4); kid.body.mesh.castShadow = kid.body.mesh.receiveShadow = false; kid.body.mesh.rotation.order = "YXZ"; scene.add(kid.body.mesh); }
    wear(o.look); ends.push(() => { if (kid.body) kid.body.dispose(); });
    const shade = (() => { const g = new T.BufferGeometry(), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;void main(){float r=length(p);if(r>1.)discard;gl_FragColor=vec4(.01,.03,.1,.5*pow(1.-r,.8));}" }); g.setAttribute("position", new T.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, -1, 0, -1, 1, 0, -1], 3)); g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 1, 2, 2, 1, 3]); const x = new T.Mesh(g, m); x.renderOrder = 1; scene.add(x); ends.push(() => { g.dispose(); m.dispose(); }); return x; })();

    /* ---------- the picture: behind the student, turned by dragging ---------- */
    /** How far back the picture is taken from: closer where the line lets them off, and back to this once they walk. */
    const BACK = 350, NEAR = 290, eye = { yaw: 0, pitch: 0.12, dist: BACK, free: true, x: 0, y: 200, z: 300, lx: 0, ly: 90, lz: 0, set: false }, keys = new Set();
    let side = 0, sideTo = 0, tall0 = 0, tallTo = 0, route = null, spot = null, spotKey = "", drag = null, dragged = 0, told = 0, ride = null, was = false;
    const say = (n, ...a) => { try { if (on[n]) on[n](...a); } catch (e) { console.error(e); } };

    function lookFor() {   // what are they standing at?
        let s = null, m = Infinity; for (const p of PLACES) { const d = Math.hypot(kid.x - p.at.x, kid.z - p.at.z); if (d < p.r && d < m) { m = d; s = p; } }
        const k = s ? s.id : ""; if (k !== spotKey) { spotKey = k; spot = s; say("spot", s); }
    }
    function walk(dt) {
        let fx = 0, fz = 0; if (keys.has("up")) fz -= 1; if (keys.has("down")) fz += 1; if (keys.has("left")) fx -= 1; if (keys.has("right")) fx += 1;
        const by = fx || fz, sp = keys.has("run") || (route && route.fast && !by) ? RUN : SPEED, ox = kid.x, oz = kid.z; let dx = 0, dz = 0; if (by) { route = null; kid.want = null; }
        if (by) { const c = Math.cos(eye.yaw), s = Math.sin(eye.yaw), l = Math.hypot(fx, fz); dx = (fx * c + fz * s) / l; dz = (-fx * s + fz * c) / l; floor.slide(kid, dx * sp * dt, dz * sp * dt); }   // eye.yaw: the way from the student to the camera
        else if (route) { for (let left = sp * dt, n = 0; route && left > 0.01 && n < 6; n++) { const p = route.pts[route.i]; if (!p) { const r = route; route = null; if (r.then) r.then(); break; } const ax = p[0] - kid.x, az = p[1] - kid.z, l = Math.hypot(ax, az), s = Math.min(l, left); if (l > 0.5) { dx = ax / l; dz = az / l; floor.slide(kid, dx * s, dz * s); } left -= s; if (l - s < 3) route.i++; } }
        const mx = kid.x - ox, mz = kid.z - oz, went = Math.hypot(mx, mz), going = went > sp * dt * 0.12; if (route && dt && !going) { route.stuck = (route.stuck || 0) + dt; if (route.stuck > 0.5) { route.i++; route.stuck = 0; } }
        kid.go += ((going ? 1 : 0) - kid.go) * (1 - Math.exp(-11 * dt)); if (kid.go < 0.01) kid.go = 0; kid.step += went / 92; kid.vx = dt ? mx / dt : 0; kid.vz = dt ? mz / dt : 0; const y = w3.floorAt(kid.x, kid.z); kid.y = dt && Math.abs(y - kid.y) < 60 ? kid.y + (y - kid.y) * (1 - Math.exp(-16 * dt)) : y;
        if (dx || dz) { const d = angle(Math.atan2(dx, dz) - kid.yaw); kid.yaw += d * (1 - Math.exp(-12 * dt)); if (!eye.free) { eye.dist += (BACK - eye.dist) * (1 - Math.exp(-1.6 * dt)); if (BACK - eye.dist < 1) eye.free = true; } }
        else if (kid.want != null) { const d = angle(kid.want - kid.yaw), e = still || !dt ? 1 : 1 - Math.exp(-9 * dt); kid.yaw += d * e; if (!drag) eye.yaw += angle(kid.want + Math.PI - eye.yaw) * (still || !dt ? 1 : 1 - Math.exp(-3.4 * dt)); if (Math.abs(d) < 0.01 && Math.abs(angle(kid.want + Math.PI - eye.yaw)) < 0.02) kid.want = null; }   // there: they turn to look at it
        // the picture swings round behind on a walk, slowly, unless they are turning it themselves
        if ((dx || dz) && !drag && !still) { const back = Math.atan2(-dx, -dz), d = angle(back - eye.yaw), q = by && !fz ? 0.35 : by && fz > 0 ? 0 : route ? 1.7 : 0.9; eye.yaw += d * (1 - Math.exp(-q * dt)); }
        if (dx || dz ? t - told > 0.12 : was) { told = t; say("moved"); } was = !!(dx || dz);
    }
    const V = new T.Vector3();
    function pose(dt) {
        const tt = still ? 1.2 : t, q = Buddy.poseAt("", 0, tt), s = kid.sit, x = kid.body.mesh; jog(q, kid.step, kid.go);
        if (s > 0) for (const k in SIT) { const a = q[k], b = SIT[k]; q[k] = Array.isArray(b) ? both(Array.isArray(a) ? a : b, b, s) : mixN(typeof a === "number" ? a : b, b, s); }
        if (!still && dt) { const c = Math.cos(kid.yaw), n = Math.sin(kid.yaw), lx = kid.vx * c - kid.vz * n, lz = kid.vx * n + kid.vz * c, w = [clamp(-lx * 0.02, -5, 5), 0, clamp(-lz * 0.018, -5, 5)]; for (let i = 0; i < 3; i++) { kid.lagV[i] += (60 * (w[i] - kid.lag[i]) - 9 * kid.lagV[i]) * Math.min(dt, 0.04); kid.lag[i] = clamp(kid.lag[i] + kid.lagV[i] * Math.min(dt, 0.04), -7, 7); } }
        kid.body.set(q, tt, kid.lag); x.visible = true; const seat = ride && ride.seat;
        if (seat) { V.set(0, -(ZIP.hang + 1), 0).applyMatrix4(seat.x.matrixWorld); x.position.set(V.x, V.y + 1, V.z); x.rotation.copy(seat.x.rotation); }   // in the seat: they swing with it
        else { x.position.set(kid.x, kid.y + 1, kid.z); x.rotation.set(0, kid.yaw, 0); }
        const low = ride ? ride.low : kid.y; shade.visible = low != null; if (shade.visible) { shade.position.set(kid.x, low + 2, kid.z); shade.scale.set(30, 1, 24); }
    }
    function look(dt) {
        const p = eye.pitch, sx = Math.sin(eye.yaw), sz = Math.cos(eye.yaw), full = eye.dist * Math.cos(p), d = Math.max(70, floor.back(kid.x, kid.z, sx, sz, full));   // never inside a booth or a building: come closer instead, and look from a little higher
        const wx = kid.x + sx * d, wz = kid.z + sz * d, wy = kid.y + EYE + 26 + Math.sin(p) * eye.dist + (full - d) * 0.3, e = !eye.set || !dt ? 1 : 1 - Math.exp(-9 * dt), e2 = 1 - (1 - e) * (1 - e);
        eye.x += (wx - eye.x) * e; eye.y += (wy - eye.y) * e; eye.z += (wz - eye.z) * e; eye.lx += (kid.x - sx * 60 - eye.lx) * e2; eye.lz += (kid.z - sz * 60 - eye.lz) * e2; eye.ly += (kid.y + 108 - eye.ly) * e2; eye.set = true;
        kid.body.mesh.visible = Math.hypot(eye.x - kid.x, eye.z - kid.z) > 96;   // right up against a wall: they see past themselves
        cam.position.set(eye.x, eye.y, eye.z); cam.up.set(0, 1, 0); cam.lookAt(eye.lx, eye.ly, eye.lz); lens(fovNow());
    }
    /** Room for a panel: the picture slides over (a share of the width) or up (of the height), so the student stays in sight beside it. */
    function shift(dt) {
        const e = still || !dt ? 1 : 1 - Math.exp(-7 * dt), a = side, b = tall0; side += (sideTo - side) * e; tall0 += (tallTo - tall0) * e; if (Math.abs(sideTo - side) < 0.001) side = sideTo; if (Math.abs(tallTo - tall0) < 0.001) tall0 = tallTo;
        if (a === side && b === tall0 && !shift.again) return; shift.again = false; if (side || tall0) cam.setViewOffset(W, H, W * side, H * tall0, W, H); else cam.clearViewOffset();
    }

    /* ---------- the zip line. Every number of it is in js/fairRide.js; what is close to where it goes is made before it starts, and nothing is made on the way ---------- */
    const { out: seatIn, home: seatOut } = w3.seats || {}, DECK = land.ride ? [ZIP.x - ZIP.off, ZIP.low, ZIP.z] : null;
    /** From the seat, along the deck and down its three steps, to where they stand: as places, and how far along each one is. */
    const DOWN = DECK ? [DECK, [DECK[0], ZIP.low, ZIP.z - 60], [DECK[0], 0, ZIP.z - 106], [OFFHERE.x, 0, OFFHERE.z], [LANDED.x, 0, LANDED.z]] : [], AT = DOWN.map((_, i) => DOWN.slice(1, i + 1).reduce((n, b, j) => n + Math.hypot(...b.map((v, k) => v - DOWN[j][k])), 0));
    const downAt = (u) => { const l = u * AT[AT.length - 1]; let i = 1; while (i < AT.length - 1 && AT[i] < l) i++; return both(DOWN[i - 1], DOWN[i], (l - AT[i - 1]) / (AT[i] - AT[i - 1])); };
    const set = (p, yaw) => { const s = Math.hypot(p[0] - kid.x, p[1] - kid.y, p[2] - kid.z); kid.x = p[0]; kid.y = p[1]; kid.z = p[2]; if (yaw != null) kid.yaw = yaw; return s; };
    const feet = (seat) => { V.set(0, -(ZIP.hang + 1), 0).applyMatrix4(seat.x.matrixWorld); return [V.x, V.y, V.z]; };
    /** One moment of the ride. */
    function fly(dt) {
        const r = ride; r.t += dt;
        if (r.in) {
            const u = when("arrive", r.t / ARRIVE), w = clamp((r.t - ARRIVE) / OFF, 0, 1), c = chase("out", u); seatIn.at(u); kid.sit = 1 - ease(w / 0.28); r.seat = w < 0.1 ? seatIn : null; r.low = u > 0.93 ? ZIP.low : null;
            if (w <= 0) { set(feet(seatIn), Math.PI); kid.go = 0; } else { const e = ease((w - 0.12) / 0.88), a = [kid.x, kid.z], s = set(downAt(e)), way = Math.atan2(kid.x - a[0], kid.z - a[1]); kid.step += s / 92; kid.go = clamp(Math.min((w - 0.14) * 6, (1 - w) * 7), 0, 0.8); if (s > 0.4 && w < 0.86) kid.yaw += angle(way - kid.yaw) * (1 - Math.exp(-10 * dt)); else kid.yaw += angle(LANDED.yaw - kid.yaw) * (1 - Math.exp(-12 * dt)); r.low = kid.y; }
            const e = ease((r.t - ARRIVE + 0.3) / (OFF + 0.25)); r.p = both(c.p, r.to.p, e); r.p[0] = mixN(c.p[0], r.to.p[0], e ** 2.4); r.l = both(c.t, r.to.l, e); r.fov = mixN(wide(c.fov), fovNow(), e);   /* it goes through the hoop before it goes sideways */ if (r.t >= ARRIVE + OFF) ashore();
        } else {
            const k = clamp((r.t - TO) / CLIMB, 0, 1), v = (r.t - TO - CLIMB) / LEAVE; let c;
            if (r.t < TO) { const e = clamp(r.t / TO, 0, 1), s = set([mixN(r.from[0], FOOT.x, e), 0, mixN(r.from[1], FOOT.z, e)], r.yaw + angle(FOOT.yaw - r.yaw) * ease(e)); kid.step += s / 92; kid.go = s > 0.3 ? 0.7 : 0; }
            else if (k < 1) { const q = climb(k), s = set(spotOn("fair", q.x, q.y, q.z), q.yaw); kid.step += s / 92; kid.go = clamp((1 - k) * 12, 0, 0.85); kid.sit = ease((k - 0.93) / 0.07); r.seat = null; }
            if (k >= 1) { const u = when("leave", v); seatOut.at(u); r.seat = seatOut; kid.sit = 1; kid.go = 0; set(feet(seatOut), 0); c = chase("home", u); r.p = c.p; r.l = c.t; }
            else {   // round to behind them, and up with them. At the top it is where chase() begins
                c = chase("home", 0); const f = spotOn("fair", ZIP.off, ZIP.high, 0), b = [c.p[0] - f[0], c.p[1] - f[1], c.p[2] - f[2]], e = ease(r.t / (TO + CLIMB)), a = r.eye.yaw + angle(Math.atan2(b[0], b[2]) - r.eye.yaw) * e, d = mixN(r.eye.d, Math.hypot(b[0], b[2]), e), see = both(both(r.eye.l, [0, 80, 0], ease(r.t / 0.5)), [c.t[0] - f[0], c.t[1] - f[1], c.t[2] - f[2]], ease((k - 0.55) / 0.45) ** 2);
                r.p = [kid.x + Math.sin(a) * d, kid.y + mixN(r.eye.h, b[1], e), kid.z + Math.cos(a) * d]; r.l = [kid.x + see[0], kid.y + see[1], kid.z + see[2]];
            }
            r.fov = mixN(fovNow(), wide(c.fov), ease(r.t / (TO + CLIMB))); r.low = k >= 1 ? (v < 0.12 ? ZIP.high : null) : r.t < TO ? 0 : null; if (v >= 1) finish();   // it stays out there until the page goes
        }
        kid.vx = kid.vz = 0;
    }
    const finish = () => { if (!ride) return; const d = ride.done; ride.done = null; if (d) d(true); };
    /** The picture, on the ride. */
    function aboard() { const r = ride; if (!r || !r.p) { look(0); return; } cam.position.set(...r.p); cam.up.set(0, 1, 0); cam.lookAt(...r.l); r.look = Math.atan2(r.l[0] - r.p[0], r.l[2] - r.p[2]); lens(r.fov); kid.body.mesh.visible = true; }
    /** The ride in is over, or was skipped: they stand on the pier, looking at the gate, looking up the pier. */
    function ashore(cut) { if (!ride || !ride.in) return; const to = ride.eye; ride = null; w3.hold(false); seatIn.at(1); stand(LANDED); if (!cut) Object.assign(eye, to, { set: true }); say("landed", !!cut); }
    /** Everything the ride will show is made, and drawn once behind the curtain, so it runs smoothly from its first picture. */
    async function comeIn() {
        stand(LANDED); look(0); await w3.ready([[LANDED.x, LANDED.z], [0, 960], [0, 420]]); w3.hold(true); const { x, y, z, lx, ly, lz } = eye;
        ride = { in: true, t: 0, to: { p: [x, y, z], l: [lx, ly, lz] }, eye: { x, y, z, lx, ly, lz }, look: 0, low: null }; if (!o.manual) for (const u of [ARRIVE + OFF * 0.6, ARRIVE * 0.5, 0]) { ride.t = u; frame(0, 0); await rest(); } ride.t = 0; drawn = 0; last = 0;
    }
    function depart() {
        if (dead || still || !land.ride) return Promise.resolve(false); if (ride && !ride.in) return Promise.resolve(false); if (ride) ashore(true); if (Math.hypot(kid.x - FOOT.x, kid.z - FOOT.z) > 130) { stand(FOOT); look(0); }
        route = null; kid.want = null; keys.clear(); drag = null; w3.hold(true); spotKey = ""; spot = null; say("spot", null);
        return new Promise((done) => { ride = { in: false, t: 0, from: [kid.x, kid.z], yaw: kid.yaw, eye: { yaw: Math.atan2(eye.x - kid.x, eye.z - kid.z), d: Math.hypot(eye.x - kid.x, eye.z - kid.z), h: eye.y - kid.y, l: [eye.lx - kid.x, eye.ly - kid.y, eye.lz - kid.z] }, look: eye.yaw + Math.PI, low: 0, done }; });
    }

    /* ---------- time ---------- */
    let drawn = 0, eased = 0, poor = 0; const forced = (() => { try { return localStorage.getItem("anchor-3d") === "force"; } catch { return false; } })();   // forced: never gives up for being slow (previews and tests, js/char3d.js)
    const fovNow = () => (W < H ? 64 : 50), wide = (f) => (W < H ? f + 10 : f), lens = (f) => { if (Math.abs(cam.fov - f) > 0.01 || cam.near !== 12) { cam.fov = f; cam.near = 12; cam.far = land.far || 14000; cam.updateProjectionMatrix(); } };
    function size() { const r = box.getBoundingClientRect(), w = Math.max(2, Math.round(r.width)), h = Math.max(2, Math.round(r.height)); W = w; H = h; const px = Math.min(level.is.sharp, window.devicePixelRatio || 1, Math.sqrt(level.is.dots / (w * h))) * [1, 0.85, 0.7, 0.56][eased]; ren.setPixelRatio(1); ren.setSize(Math.round(w * px), Math.round(h * px), false); cam.aspect = w / h; cam.near = 0; lens(fovNow()); ren.setViewport(0, 0, Math.round(w * px), Math.round(h * px)); ren.setScissorTest(false); shift.again = true; }
    let tags = null, tagged = ""; function counts(ids) { const k = ids.join(); if (dead || k === tagged) return; tagged = k; if (!tags) { tags = makeCounts(T, scene, PLACES.filter((p) => p.kind === "game").map((p) => ({ id: p.id, x: p.at.x + Math.sin(p.at.yaw) * land.flag.out, z: p.at.z + Math.cos(p.at.yaw) * land.flag.out, y: land.flag.y, big: land.flag.big }))); ends.push(tags.end); } tags.set(ids); }
    function frame(ts, step) {
        if (dead) return; const raw = last ? Math.min(0.25, (ts - last) / 1000) : 0, dt = step != null ? step : Math.min(0.06, raw); last = ts; t += dt;
        if (ride) fly(step != null ? step : raw); else walk(dt); if (dead) return; pose(dt); if (ride) aboard(); else look(dt); shift(dt); if (!ride) lookFor(); if (dead) return;
        cam.updateMatrixWorld(); w3.tick(dt, t, { x: cam.position.x, y: cam.position.y, z: cam.position.z, look: ride ? ride.look : eye.yaw + Math.PI, inside: false }); if (tags) tags.step(cam.position, !ride && spot ? spot.id : ""); ren.render(scene, cam); drawn++;
    }
    /** Slower than it should be: less detail first (js/outLevel.js), then a smaller picture, and when even that is too much, the page has the same thing as a list. */
    function pace(gap, ts) { if (gap < 1500) poor = poor ? poor * 0.9 + gap * 0.1 : gap; if (level.frame(gap, ts)) return; if (eased < 3) { eased = poor > 120 ? 3 : eased + 1; size(); level.pause(); poor = 0; return; } if (poor > 120 && !forced) quit("slow"); }   // poor: how long a picture takes these days, in ms
    const loop = (ts) => { if (dead) return; raf = requestAnimationFrame(loop); if (hidden || document.hidden) { last = 0; level.pause(); return; } const gap = last ? ts - last : 0; frame(ts); if (dead || !gap) return; if (ride) level.pause(); else pace(gap, ts); };   // the ride is a few seconds: how this device keeps up is judged after it

    /* ---------- where they are ---------- */
    function stand(p) { route = null; keys.clear(); spotKey = "-"; Object.assign(kid, { x: p.x, z: p.z, yaw: p.yaw, y: w3.floorAt(p.x, p.z), go: 0, sit: 0, want: null, vx: 0, vz: 0 }); eye.set = false; eye.pitch = 0.1; eye.yaw = angle(p.yaw + Math.PI) + (p === LANDED ? land.turn || 0 : 0); eye.free = p !== LANDED || W < H; eye.dist = eye.free ? BACK : NEAR; }
    ends.push(level.on((k) => { w3.tier(k); size(); })); size(); box.append(canvas); w3.only.on(true); if (o.arrive && !still && land.ride) await comeIn(); else { const p = o.at && placeOf(o.at), s = p ? p.at : LANDED; stand(s); await w3.ready(p ? [[s.x, s.z], p.pin] : land.see); }
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => { if (dead) return; size(); if (o.manual) frame(last, 0); }) : null; if (ro) ro.observe(box); ends.push(() => { if (ro) ro.disconnect(); });

    /* ---------- dragging to look round, and tapping to walk ---------- */
    const down = (e) => { if (e.button || ride) return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId, yaw: eye.yaw, pitch: eye.pitch }; dragged = 0; try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ } };
    const move = (e) => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; dragged = Math.max(dragged, Math.hypot(dx, dy)); if (dragged > 6) { kid.want = null; eye.yaw = drag.yaw - dx * 0.0052; eye.pitch = clamp(drag.pitch + dy * 0.0035, 0.02, 0.95); } };
    const up = (e) => { if (!drag || e.pointerId !== drag.id) return; drag = null; if (dragged <= 6) tap(e.clientX, e.clientY); };
    const hit = new T.Vector3(), aim = new T.Vector3();
    const walkTo = (x, z, more) => { const pts = floor.way(kid.x, kid.z, x, z); kid.want = null; route = { pts, i: 0, ...more }; };
    function tap(px, py) {
        if (ride) return; const r = box.getBoundingClientRect(); aim.set(((px - r.left) / r.width) * 2 - 1, 1 - ((py - r.top) / r.height) * 2, 0.5).unproject(cam).sub(cam.position).normalize();
        const c = cam.position, far = aim.y < -0.01 ? (kid.y - c.y) / aim.y : Infinity; let best = null, bd = Math.min(far, 2600);   // the thing itself first, if it is nearer than the ground there
        for (const p of PLACES) { const gate = land.gates.includes(p.id), q = land.bulk[p.id] || land.half, x = gate ? p.at.x + Math.sin(p.at.yaw) * 90 : p.pin[0], z = gate ? p.at.z + Math.cos(p.at.yaw) * 90 : p.pin[1], rr = gate ? 70 : q[1], a = [x - c.x, q[0] - c.y, z - c.z], b = a[0] * aim.x + a[1] * aim.y + a[2] * aim.z, h = rr * rr - (a[0] ** 2 + a[1] ** 2 + a[2] ** 2 - b * b); if (h < 0 || b < 0) continue; const d = b - Math.sqrt(h); if (d > 0 && d < bd) { bd = d; best = p; } }
        if (best) { if (best === spot) say("use", best); else go(best.id, true); return; }
        if (far === Infinity) return; hit.copy(aim).multiplyScalar(far).add(c); if (Math.hypot(hit.x - kid.x, hit.z - kid.z) > 2600) return; const s = floor.stand(hit.x, hit.z); if (s.d > 200) return; walkTo(s.x, s.z);
    }
    /** Walk to a place, the whole way, and turn to look at it. */
    function go(id, slow) { const p = placeOf(id); if (!p || ride || dead) return false; walkTo(p.at.x, p.at.z, { fast: !slow || Math.hypot(p.at.x - kid.x, p.at.z - kid.z) > 700, then: () => { kid.want = p.at.yaw; } }); return true; }
    const noDrag = () => { drag = null; }, wheel = (e) => { e.preventDefault(); eye.free = true; eye.dist = clamp(eye.dist * (1 + clamp(e.deltaY, -60, 60) * 0.003), 210, 620); };
    canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", noDrag); canvas.addEventListener("wheel", wheel, { passive: false });

    function quit(why) { if (dead) return; stop(); say("gone", why); }
    function stop() { if (dead) return; dead = true; cancelAnimationFrame(raf); if (ride) finish(); away(); }
    function away() { ends.forEach((f) => { try { f(); } catch { /* going away */ } }); ends.length = 0; if (scene) scene.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); if (S.scene.environment) S.scene.environment.dispose(); canvas.removeEventListener("webglcontextlost", drop); ren.dispose(); try { ren.forceContextLoss(); } catch { /* fine */ } canvas.remove(); }
    closed = quit; if (o.begin) { await o.begin(); if (dead) throw new Error(lost ? "lost" : "stopped"); } if (!o.manual) raf = requestAnimationFrame(loop);
    return {
        canvas, at: { get x() { return kid.x; }, get z() { return kid.z; }, get yaw() { return kid.yaw; } }, get spot() { return spot; }, get riding() { return !!ride; }, get going() { return !!route; },
        go: (id) => go(id), stopWalk() { route = null; }, depart, skip() { if (!ride) return; if (ride.in) ashore(true); else finish(); },
        key(k, d) { if (d) keys.add(k); else keys.delete(k); }, letGo() { keys.clear(); drag = null; }, over(yes) { if (yes) { keys.clear(); drag = null; } }, room(w, h) { sideTo = w || 0; tallTo = h || 0; },
        wear, counts, pause(v) { hidden = !!v; }, frame, stop, info: () => ({ ...w3.info(), calls: ren.info.render.calls, tris: ren.info.render.triangles, tier: level.k, level: level.info(), drawn, shapes: ren.info.memory.geometries, pictures: ren.info.memory.textures }),
        /** For tests and pictures only. */
        debug: { kid, eye, cam, ren, scene, floor, world: w3, detail(k) { level.set(k); }, put(x, z, yaw) { stand({ x, z, yaw }); }, tap, route: () => route, ride: () => ride && { in: ride.in, t: ride.t } },
    };
    } catch (e) { dead = true; ends.forEach((f) => { try { f(); } catch { /* going away */ } }); canvas.removeEventListener("webglcontextlost", drop); ren.dispose(); try { ren.forceContextLoss(); } catch { /* fine */ } canvas.remove(); throw e; }
}
