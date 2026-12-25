/* ==========================================
   Anchor Board — My Path in 3D (Dec 22, 2026): the lighthouse room and the sea of islands round it, walked with the
   student's own character. The map is js/pathMap.js, the shapes js/pathIsles.js and js/pathRoom.js, the page round it js/pathPage.js.

   Everything here runs on the student's device. It never saves: walking, looking round and sailing cost nothing.
   The room stands in the world itself (js/pathWorld.js, js/coast3d.js), and its big doors look at the landing. Dec 24 2026 (QUEUE 375):
   the ferry from town ties up there. You can come in on it (arrive) and leave on it (depart), and the town is across the water.
   It is as detailed as the device can take (js/outLevel.js: High, Medium or Low, the level the town has on this device), and goes down by itself.
========================================== */
import * as T from "./vendor/three.min.js?v=3";
import * as G from "./shape3d.js?v=2";
import * as Buddy from "./buddy.js?v=3";
import { makeStage } from "./stage3d.js?v=2";
import { makeCrowd, jog } from "./crowd3d.js?v=3";
import { halos, sheet } from "./hallKit.js?v=5";
import { mapFor, groundOf, HOME_R } from "./pathMap.js?v=4";
import { BACK, DECK, STAGE, MOORED, GANG, ASHORE, OUTSIDE, NEAR } from "./coastMap.js?v=10";
import { at as course, behind as wakeOf, toLight, LEAVE, ARRIVE } from "./rideCourse.js?v=15";
import { LIGHT } from "./townMap.js?v=15";
import { SUN2 } from "./coastLight.js?v=7";
import { makeLevel } from "./outLevel.js?v=1";
import { openWorld } from "./pathWorld.js?v=16";
import { makeRoom, K, LIFT } from "./pathRoom.js?v=12";
const { rgb, clamp, mixN, smooth, TAU } = G;

const SPEED = 360, RUN = 560, EYE = 92;
/** The ferry's ride, in seconds: coming in (the end of js/ride.js's crossing), stepping ashore; stepping aboard, backing out and turning (js/rideCourse.js has the way it goes). */
const IN = ARRIVE, OFF = 0.9, ABOARD = 0.8, OUT = LEAVE - 0.4;
/** What the sun's shadows cover while they are in the room: the lighthouse and the landing. */
const ROOMBOX = [[-900, -60, -1200], [900, 420, 430]];
const calmNow = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** One flat sheet of two triangles, 2 wide, lying down (lie) or standing. */
const sheet2 = (lie) => { const g = new T.BufferGeometry(), P = lie ? [-1, 0, 1, 1, 0, 1, -1, 0, -1, 1, 0, -1] : [-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]; g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; };

/**
 * Open My Path in box (it fills it). o: {
 *   cls, look, name,
 *   isles: { [code]: { st: "none" | "notyet" | "developing" | "secure", lamps: 0-3 } },   // js/pathCore3.js worked these out
 *   ready: 0-1, cats: { [id]: 0-1 }, next: code or "",
 *   where: "room" | "world" (where to start), calm,
 *   ferry: true when the ferry can be taken from here, so it is somewhere to go,
 *   breathe(): a promise to wait for between two heavy steps, begin(): one to wait for before anything moves (the ferry's crossing is still on: js/crossing.js),
 *   arrive: true to come in on the ferry (about 4 seconds; skip() ends it) and stand on the landing, facing the lighthouse. With less motion there is no ride: it starts at `where`,
 *   on: { spot(spot|null), use(spot), label(list, map?), moved(where), home(near the lighthouse?), landed(the ride in is over), gone(why) }
 *       // spot: { kind: "isle", code } | { kind: "home" } | { kind: "door", cat } | { kind: "core" } | { kind: "out" } (the room's open doors) | { kind: "ferry" }: what the student is standing at
 *   manual: true for a test, which then calls frame(ms)
 * }
 * Resolves, once the world is made, to { go(where, to) (to: a section, an island, "ferry": outside the room's big doors, facing the landing, or "gangway": beside the ferry), sail(code), walkTo(code, "home" or "ferry"),
 * riding, skip(), depart() -> promise (about 3 seconds: aboard, and off toward town; at once with less motion), lit(code, { st, lamps }), setReady(v, cats), over(on), play(move), key(k, down), stop(), ... }
 */
export async function openPath(box, o) {
    const canvas = document.createElement("canvas"); canvas.className = "mp-3d"; canvas.setAttribute("aria-hidden", "true");
    const S = makeStage(T, canvas, { shadows: false }), { renderer: ren, cam } = S, ends = [], still = o.calm != null ? o.calm : calmNow(), map = mapFor(o.cls), on = o.on || {};
    const state = (c) => Object.assign({ st: "none", lamps: 0 }, (o.isles || {})[c]), share = () => map.cats.map((c) => ({ id: c.id, yaw: c.yaw, tint: c.tint, lit: clamp(((o.cats || {})[c.id]) || 0, 0, 1) }));
    let dead = false, raf = 0, last = 0, t = 0, W = 0, H = 0, ready = clamp(+o.ready || 0, 0, 1), where = "", hidden = false, scene = null;
    /** Let the page breathe between two steps of making the world. Told to stop, or the picture gone: the rest is not made. */
    const rest = () => (dead ? Promise.reject(new Error(lost ? "lost" : "stopped")) : o.manual ? Promise.resolve() : o.breathe ? o.breathe() : new Promise((go) => setTimeout(go, 0)));
    let lost = false, closed = null; canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; if (closed) closed("lost"); else dead = true; });   // closed: the world is made, and this is how it closes
    cam.fov = 50; if (o.held) o.held(() => { dead = true; });
    try {
    const level = makeLevel({ gl: ren.getContext() }); ends.push(level.end);
    const w3 = await openWorld(T, { map, state, share, ready, ren, C: { nv: rgb("#081B45"), bl: rgb("#173F86"), lt: rgb("#B9D3EE"), am: rgb("#F2B33D") }, calm: still, rank: level.k, rest, ink: async (sh) => { while (!sh.work(o.manual ? Infinity : 8)) await rest(); } }), { world, A, isles, gates } = w3; ends.push(w3.end);
    scene = w3.scene; scene.environment = S.scene.environment; scene.environmentIntensity = 0.5; const hemi = S.scene.children.find((x) => x.isHemisphereLight), sun = S.key; scene.add(sun, sun.target, S.back, S.warm, hemi); await rest();

    /* ---------- the room inside the lighthouse: it stands in the world, where the tower does, so what is out of its doors and windows is really there ---------- */
    const names = sheet(1024), lobby = makeRoom({ T, S: w3.S, map, share, ready: () => ready, state, halos, names, still }); ends.push(() => names.end(), lobby.end); while (!names.work(o.manual ? Infinity : 8)) await rest(); lobby.refresh(); scene.add(lobby.group);
    const shell = (inside) => { w3.shell.forEach((x) => { x.visible = !inside; }); lobby.group.visible = inside; };
    shell(true); const inShade = await A.bake(ren, scene, scene, [...w3.air, ...lobby.air], rest, { box: ROOMBOX, roof: lobby.lid, more: true }), outShade = w3.shadows; shell(false);
    const solid = w3.solid.slice(); isles.forEach((q) => q.p.solid.forEach(([x, z, r]) => solid.push([q.i.x + x, q.i.z + z, r])));
    const land = groundOf(map, solid, 18, BACK), N = map.isles.length * 4 + map.cats.length * 3 + 70, shine = halos(N); scene.add(shine.x); ends.push(shine.end); const beam = w3.beam;
    // light arcs: what the island you stand on helps with, on whatever branch it is
    const arcs = (() => { const n = 64, m = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: "attribute vec3 color;varying vec2 p;varying vec3 q;void main(){p=uv;q=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;varying vec3 q;uniform float t,k;void main(){float e=1.-abs(p.x-.5)*2.,d=.35+.65*smoothstep(.55,1.,sin(p.y*26.-t*4.));gl_FragColor=vec4(q*k*e*d*mix(.35,1.,smoothstep(.04,.34,p.y))*smoothstep(0.,.04,p.y)*smoothstep(1.,.96,p.y),1.);\n#include <colorspace_fragment>\n}" }); let x = null, code = "", up = 0;
        const make = (c) => { if (x) { scene.remove(x); x.geometry.dispose(); x = null; } const a = isles.get(c); if (!a) return; const to = a.i.lights.map((k) => isles.get(k)).filter(Boolean); if (!to.length) return; const P = [], U = [], C = [], Ix = []; to.forEach((b) => { const dx = b.i.x - a.i.x, dz = b.i.z - a.i.z, l = Math.hypot(dx, dz), hgt = 190 + l * 0.16, sx = (-dz / l) * 5, sz = (dx / l) * 5, o0 = P.length / 3; for (let i = 0; i <= n; i++) { const u = i / n, y = 116 + (hgt) * 4 * u * (1 - u), px = a.i.x + dx * u, pz = a.i.z + dz * u; P.push(px - sx, y, pz - sz, px + sx, y, pz + sz); U.push(0, u, 1, u); const col = G.lerp(a.tint, b.tint, u); C.push(...col, ...col); if (i < n) { const k = o0 + i * 2; Ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } }); const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setIndex(Ix); x = new T.Mesh(g, m); x.frustumCulled = false; x.renderOrder = 5; scene.add(x); };
        ends.push(() => { if (x) x.geometry.dispose(); m.dispose(); });
        return (dt, c) => { if (c !== code) { up = Math.max(0, up - dt * 4); if (up <= 0) { code = c; make(c); } } else up = Math.min(1, up + dt * 1.6); m.uniforms.t.value = still ? 0 : t; m.uniforms.k.value = up * 0.6; }; })();

    /* ---------- the student ---------- */
    const crowd = makeCrowd(T), kid = { x: 0, z: 0, yaw: Math.PI, go: 0, step: 0, y: 0, up: 0, move: "", mt: 0, body: null, lag: [0, 0, 0], lagV: [0, 0, 0], vx: 0, vz: 0 };
    function wear(lk) { if (kid.body) kid.body.dispose(); kid.body = crowd.body(lk, 0.4); kid.body.mesh.castShadow = kid.body.mesh.receiveShadow = false; scene.add(kid.body.mesh); }
    wear(o.look); ends.push(() => { if (kid.body) kid.body.dispose(); });
    const shade = (() => { const g = sheet2(true), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;void main(){float r=length(p);if(r>1.)discard;gl_FragColor=vec4(.01,.03,.1,.5*pow(1.-r,.8));}" }), x = new T.Mesh(g, m); x.renderOrder = 1; scene.add(x); ends.push(() => { g.dispose(); m.dispose(); }); return x; })();

    /* ---------- the camera: behind the student, turned by dragging; or far above, for the map ---------- */
    const eye = { yaw: Math.PI, pitch: 0.13, dist: 350, x: 0, y: 200, z: 300, lx: 0, ly: 90, lz: 0, set: false }, fly = { on: false, k: 0, x: 0, z: 0 };
    const keys = new Set(); let carried = 0, atHome = null, side = 0, sideTo = 0, tallTo = 0, tall0 = 0, flash = 0, route = null, spot = null, spotKey = "", drag = null, dragged = 0;
    const solidRoom = lobby.ground;
    const slide = (p, dx, dz) => (where === "room" ? solidRoom.slide(p, dx, dz) : land.slide(p, dx, dz));
    /** The room is a small place in the world: everything in it, and whoever is in it, is drawn this much smaller, and stands this much higher. */
    const U = () => (where === "room" ? K : 1), Y = () => (where === "room" ? LIFT : 0), onBoards = () => Math.hypot(kid.x, kid.z) > HOME_R && !land.near(kid.x, kid.z);
    const say = (n, ...a) => { try { if (on[n]) on[n](...a); } catch (e) { console.error(e); } };

    function lookFor() {   // what is the student standing at?
        let s = null;
        if (where === "room") s = lobby.near(kid.x, kid.z);
        else { const i = land.near(kid.x, kid.z); if (i) s = Math.hypot(kid.x - i.x, kid.z - i.z) < 128 ? { kind: "isle", code: i.code, at: true } : { kind: "isle", code: i.code }; else if (Math.hypot(kid.x, kid.z + 210) < 92) s = { kind: "home" }; else if (o.ferry && Math.hypot(kid.x - GANG.x, kid.z - GANG.z) < NEAR) s = { kind: "ferry" }; }
        const k = s ? s.kind + (s.code || s.cat || "") + (s.at ? "!" : "") : ""; if (k !== spotKey) { spotKey = k; spot = s; say("spot", s); }
        const yard = where === "world" && Math.hypot(kid.x, kid.z) < HOME_R - 46; if (yard !== atHome) { atHome = yard; say("home", yard); }
    }
    function walk(dt) {
        let fx = 0, fz = 0; if (!fly.on) { if (keys.has("up")) fz -= 1; if (keys.has("down")) fz += 1; if (keys.has("left")) fx -= 1; if (keys.has("right")) fx += 1; }
        const by = fx || fz; if (by) route = null;
        let sp = where === "room" ? 270 : keys.has("run") ? RUN : SPEED, dx = 0, dz = 0;
        if (by) { const c = Math.cos(eye.yaw), s = Math.sin(eye.yaw), l = Math.hypot(fx, fz); dx = (fx * c + fz * s) / l; dz = (-fx * s + fz * c) / l; }   // eye.yaw: the way from the student to the camera
        else if (route) { const p = route.pts[route.i]; if (!p) { const r = route; route = null; if (r.then) r.then(); } else { const ax = p[0] - kid.x, az = p[1] - kid.z, l = Math.hypot(ax, az); if (l < 26 || (route.i === route.pts.length - 1 && l < 8)) route.i++; else { dx = ax / l; dz = az / l; } sp = route.fast ? RUN : sp; } }
        const ox = kid.x, oz = kid.z; if (dx || dz) slide(kid, dx * sp * dt, dz * sp * dt);
        const mx = kid.x - ox, mz = kid.z - oz, went = Math.hypot(mx, mz), going = went > sp * dt * 0.12; if (route && !by && (dx || dz) && !going) { route.stuck = (route.stuck || 0) + dt; if (route.stuck > 0.5) { route.i++; route.stuck = 0; } }
        kid.go += ((going ? 1 : 0) - kid.go) * (1 - Math.exp(-11 * dt)); if (kid.go < 0.01) kid.go = 0; kid.step += went / 92; kid.vx = dt ? mx / dt : 0; kid.vz = dt ? mz / dt : 0;
        if (dx || dz) { const want = Math.atan2(dx, dz); const d = angle(want - kid.yaw); kid.yaw += d * (1 - Math.exp(-12 * dt)); kid.turn = d; }
        // the camera swings round behind on a walk, slowly, unless they are turning it themselves
        if ((dx || dz) && !drag && !still) { const back = Math.atan2(-dx, -dz), d = angle(back - eye.yaw), side = by && !fz ? 0.35 : by && fz > 0 ? 0 : route ? 1.5 : 0.9; eye.yaw += d * (1 - Math.exp(-side * dt)); }
    }
    function pose(ts, dt) {
        const m = Buddy.MOVES[kid.move], mt = Math.max(0, (ts - kid.mt) / 1000), act = !!m && mt <= m.dur; if (m && !act) kid.move = "";
        const tt = still ? 1.2 : t, q = Buddy.poseAt(act ? kid.move : "", mt, tt); jog(q, kid.step, kid.go * (act ? 0.35 : 1));
        if (!still && dt) { const c = Math.cos(kid.yaw), s = Math.sin(kid.yaw), lx = kid.vx * c - kid.vz * s, lz = kid.vx * s + kid.vz * c, w = [clamp(-lx * 0.02, -5, 5), 0, clamp(-lz * 0.018, -5, 5)]; for (let i = 0; i < 3; i++) { kid.lagV[i] += (60 * (w[i] - kid.lag[i]) - 9 * kid.lagV[i]) * Math.min(dt, 0.04); kid.lag[i] = clamp(kid.lag[i] + kid.lagV[i] * Math.min(dt, 0.04), -7, 7); } }
        kid.body.set(q, tt, kid.lag); const x = kid.body.mesh, k = U(), y = Y(); x.position.set(kid.x * k, y + kid.up + (where === "room" ? 0.6 : ride || onBoards() ? 0.4 : 1.4), kid.z * k); x.scale.setScalar(k); x.rotation.set(0, kid.yaw, 0); shade.position.set(kid.x * k, y + kid.up + 2.2 * k, kid.z * k); shade.scale.set(30 * k, 1, 24 * k);
    }
    const whole = (() => { const xs = map.isles.map((i) => i.x).concat(0), zs = map.isles.map((i) => i.z).concat(0, STAGE.z1 - 40), a = Math.min(...xs) - 330, b = Math.max(...xs) + 330, c = Math.min(...zs) - 330, d = Math.max(...zs) + 330; return { x: (a + b) / 2, z: (c + d) / 2, hx: (b - a) / 2, hz: (d - c) / 2 }; })();
    function look(dt) {
        fly.k += ((fly.on ? 1 : 0) - fly.k) * (still || !dt ? 1 : 1 - Math.exp(-3.2 * dt)); if (Math.abs((fly.on ? 1 : 0) - fly.k) < 0.002) fly.k = fly.on ? 1 : 0;
        const inside = where === "room", p = eye.pitch, sx = Math.sin(eye.yaw), sz = Math.cos(eye.yaw); let d = Math.min(eye.dist, inside ? 420 : 9e9) * Math.cos(p);
        // never through the lighthouse, and never through the room's wall: come closer instead, and look from a little higher
        const full = d, bb = kid.x * sx + kid.z * sz, r2 = kid.x * kid.x + kid.z * kid.z;
        if (inside) { const Rr = lobby.R - 40, q = bb * bb - r2 + Rr * Rr; d = Math.min(d, -bb + Math.sqrt(Math.max(0, q))); } else { const Rr = kid.z < 0 && Math.abs(kid.x) < 110 ? 268 : 192, q = bb * bb - r2 + Rr * Rr; if (q > 0) { const u = -bb - Math.sqrt(q); if (u > 0) d = Math.min(d, u); } }
        d = Math.max(d, 70); const wx = kid.x + sx * d, wz = kid.z + sz * d;
        const wy = EYE + (inside ? 40 : 26) + Math.sin(p) * eye.dist + (full - d) * (inside ? 0.2 : 0.3);
        const e = !eye.set || !dt ? 1 : 1 - Math.exp(-9 * dt); eye.x += (wx - eye.x) * e; eye.y += (wy - eye.y) * e; eye.z += (wz - eye.z) * e; const ex = 1 - (1 - e) * (1 - e); eye.lx += (kid.x - Math.sin(eye.yaw) * 60 - eye.lx) * ex; eye.lz += (kid.z - Math.cos(eye.yaw) * 60 - eye.lz) * ex; eye.ly += ((inside ? 168 : 108) - eye.ly) * ex; eye.set = true;
        kid.body.mesh.visible = fly.k > 0.3 || inside || Math.hypot(eye.x - kid.x, eye.z - kid.z) > 96;   // right up against a wall: they see past themselves
        const k = smooth(fly.k), tn = Math.tan((cam.fov * Math.PI) / 360), tall = Math.max(whole.hz * 1.03, (whole.hx / (W / H)) * 1.02) / tn * (H < 700 ? 1.16 : 1.11), fx = whole.x, fy = tall, fz = whole.z + tall * 0.2;
        const u = U(), up = Y(); cam.position.set(mixN(eye.x * u, fx, k), Math.pow(eye.y * u + up, 1 - k) * Math.pow(fy, k), mixN(eye.z * u, fz, k)); cam.up.set(0, 1, 0); cam.lookAt(mixN(eye.lx * u, fx, k), mixN(eye.ly * u + up, 0, k), mixN(eye.lz * u, whole.z - tall * 0.012, k));
        const far = 14000 + 8000 * k, nr = inside ? 5 : 12 + 60 * k; if (cam.near !== nr || cam.far !== far) { cam.near = nr; cam.far = far; cam.updateProjectionMatrix(); } A.haze.value = 6400 + 40000 * k;
    }
    /** Room for a panel: the picture slides over (share of the width) or up (share of the height), so the student stays in sight beside it. */
    function shift(dt) {
        const e = still || !dt ? 1 : 1 - Math.exp(-7 * dt), a = side, b = tall0; side += (sideTo - side) * e; tall0 += (tallTo - tall0) * e; if (Math.abs(sideTo - side) < 0.001) side = sideTo; if (Math.abs(tallTo - tall0) < 0.001) tall0 = tallTo;
        if (a === side && b === tall0 && !shift.again) return; shift.again = false; if (side || tall0) cam.setViewOffset(W, H, W * side, H * tall0, W, H); else cam.clearViewOffset();
    }
    const sparks = [];   // little lights that fly: from an answer to the lamp
    function shineAll(ts) {
        let i = 0; const put = (x, y, z, s, c) => { if (i < N) shine.put(i++, x, y, z, s, c); }, AM = rgb("#FFC766");
        put(0, 676, 0, 300 * ready + 900 * flash, G.mul(AM, 0.3 * ready + 0.4 * flash)); w3.gateLamps.forEach((l) => { const k = gates[l[4]].k; put(l[0], l[1], l[2], 60 * k, G.mul(l[3], 0.26 * k)); });
        isles.forEach((q) => { const near = Math.hypot(q.i.x - kid.x, q.i.z - kid.z); q.lamps.forEach((l, k) => { if (l[3]) put(q.i.x + l[0], l[1], q.i.z + l[2], (near > 1500 ? 150 : 92) * (still ? 1 : 1 + 0.05 * Math.sin(t * 5 + k * 2 + q.i.n)), G.mul(AM, near > 1500 ? 0.55 : 0.34)); }); });
        if (o.next && isles.has(o.next)) { const n = isles.get(o.next).i, k = still ? 0.8 : 0.65 + 0.35 * Math.sin(t * 2.4); for (let j = 0; j < 7; j++) put(n.x, 190 + j * 34, n.z, 74 - j * 7, G.mul(rgb("#FFE3A8"), k * (0.5 - j * 0.055))); }   // a pillar of light over the suggested one
        for (let j = 0; j < Math.min(5, carried); j++) { const a = (still ? 0 : t * 1.6) + (TAU * j) / Math.min(5, carried); put(kid.x + Math.sin(a) * 34, 92 + 5 * Math.sin(t * 3 + j), kid.z + Math.cos(a) * 34, 46, G.mul(rgb("#FFD98A"), 0.85)); }   // the lights they are carrying
        for (let j = sparks.length - 1; j >= 0; j--) { const s = sparks[j], u = (ts - s.at) / s.ms; if (u >= 1) { sparks.splice(j, 1); if (s.then) s.then(); continue; } if (u < 0) continue; const e = smooth(u); put(mixN(s.a[0], s.b[0], e), mixN(s.a[1], s.b[1], e) + Math.sin(Math.PI * u) * s.up, mixN(s.a[2], s.b[2], e), s.size * (0.7 + 0.5 * Math.sin(Math.PI * u)), s.c); }
        while (i < N) shine.put(i++, 0, 0, 0, 0, [0, 0, 0]); shine.done();
    }
    const V = new T.Vector3();
    /** Is the lighthouse between the picture and this island? */
    const behind = (i) => { const cx = cam.position.x, cz = cam.position.z, dx = i.x - cx, dz = i.z - cz, u = clamp(-(cx * dx + cz * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(cx + dx * u, cz + dz * u) < 165; };
    function labels() {   // where the names of islands belong on the page (the page draws them, so they stay sharp and readable)
        if (!on.label) return; const l = []; if (ride) { say("label", l, false); return; }
        if (where === "world") isles.forEach((q) => { const d = Math.hypot(q.i.x - cam.position.x, cam.position.y, q.i.z - cam.position.z); if (fly.k < 0.5 && ((d > 2300 && q.i.code !== o.next) || behind(q.i))) return; V.set(q.i.x, fly.k > 0.5 ? 60 : 176, q.i.z).project(cam); if (V.z > 1 || Math.abs(V.x) > 1.04 || Math.abs(V.y) > 1.04) return; l.push({ code: q.i.code, x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H, d, st: q.s.st, lamps: q.s.lamps, tint: map.cats.find((c) => c.id === q.i.cat).tint, up: fly.k > 0.5 }); });
        else l.push(...lobby.labels(cam, V, W, H));
        if (where === "world" && fly.k > 0.5) { V.set(0, 60, DECK.z - 120).project(cam); if (V.z < 1 && Math.abs(V.x) < 1.04 && Math.abs(V.y) < 1.04) l.push({ ferry: true, x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H, d: 1, up: true }); }
        l.sort((a, b) => a.d - b.d); say("label", l, fly.k > 0.5);
    }
    /** In the room, the light of its own lamps on what is round them (out in the world js/coast3d.js sees to it). */
    function lampsNear() { if (where !== "room") return; const l = lobby.lights.map(([x, y, z, k, own]) => [x * K, y * K + LIFT, z * K, own ? 0.35 + 0.5 * ready : k * 0.6, own ? 0 : Math.hypot(x - kid.x, z - kid.z)]).sort((a, b) => a[4] - b[4]); A.lampP.value.forEach((p, i) => { const q = l[i]; if (q) { p.set(q[0], q[1], q[2]); A.lampK.value[i] = q[3]; } else A.lampK.value[i] = 0; }); }
    function scenery() {
        const inside = where === "room"; shell(inside); shine.x.visible = beam.x.visible = !inside; A.use(inside ? inShade : outShade);
        // the student's character is lit by the stage's own lights, everything else by A: the same sun for both
        sun.position.set(SUN2[0] * 500, SUN2[1] * 500 + 120, SUN2[2] * 500); sun.color.setRGB(...rgb(inside ? "#FFE3B8" : "#FFD2A0")); sun.intensity = inside ? 1.5 : 3; hemi.intensity = inside ? 1.7 : 1.5; hemi.color.setRGB(...rgb(inside ? "#E9E2DC" : "#B9CBF2")); hemi.groundColor.setRGB(...rgb("#8A6A5C")); S.back.intensity = 1; S.back.position.set(240, 200, 260); S.warm.intensity = 0.7;
        ren.setClearColor(0x9AA6C4, 1); lampsNear();
    }

    /* ---------- the ferry: coming in on it, and leaving on it. Its way is js/rideCourse.js, the same one js/ride.js rides; what is close to the landing is made before it starts, and nothing is made on the way ---------- */
    let ride = null; const ferry = w3.boat, ease = (u) => smooth(clamp(u, 0, 1));
    /** Where the picture is taken from, on the ferry's own map: coming in, over the student's shoulder, just as the crossing left it; going, from behind, back at the lighthouse while it turns away. */
    const SEAT = { bow: { p: [-146, 168, -40], l: [34, 72, 600] }, out: { p: [-120, 176, -190], l: [20, 60, 240] } }, both = (a, b, u) => a.map((v, i) => mixN(v, b[i], u)), on3 = (q) => ({ p: ferry.point({ x: q.p[0], y: q.p[1], z: q.p[2] }), l: ferry.point({ x: q.l[0], y: q.l[1], z: q.l[2] }) });
    /** The ferry, k of the way through its part of the ride. */
    const put = (way, part, k) => { const q = toLight(course(way, part, k)), b = wakeOf(way, part, k); ferry.at(q.x, q.z, q.yaw, { speed: q.speed, back: q.astern ? null : (d) => { const p = b(d); return [p[0] - LIGHT.x, p[1] - LIGHT.z]; } }); ferry.float(still ? 0 : t); return q; };
    /** The student, from here to there, u 0 to 1, up over the rail on the way. */
    const step = (a, b, u, hop) => { kid.x = mixN(a[0], b[0], u); kid.z = mixN(a[2], b[2], u); kid.up = mixN(a[1], b[1], u) + hop * 4 * u * (1 - u); };
    const moor = () => { if (!ride) return; const r = ride; ride = null; ferry.tie(); kid.up = 0; w3.hold(false); if (r.done) r.done(); };
    /** One moment of the ride. */
    function sail(dt) {
        const r = ride; r.t += dt; const ox = kid.x, oz = kid.z;
        if (r.in) {
            const { yaw } = put("out", "arrive", clamp(r.t / IN, 0, 1));
            const w = clamp((r.t - IN) / OFF, 0, 1), deck = ferry.point(), edge = [GANG.x, 0, ASHORE.z - 72]; if (w <= 0) { step(deck, deck, 0, 0); kid.yaw = yaw; kid.go = 0; } else if (w < 0.5) { step(deck, edge, w * 2, 26); kid.yaw = -1.5 * Math.sin(w * Math.PI); } else { step(edge, [ASHORE.x, 0, ASHORE.z], w * 2 - 1, 0); kid.yaw = -1.5 * Math.sin(w * Math.PI) * (1 - ease(w * 2 - 1)); kid.go = 0.8 * (1 - ease((w - 0.8) / 0.2)); }
            kid.step += Math.hypot(kid.x - ox, kid.z - oz) / 92 * (w > 0 ? 1 : 0); if (w > 0 && !ferry.tied && w >= 1) ferry.tie();
            const b = on3(SEAT.bow), e = ease((r.t - IN + 0.75) / (OFF + 0.65)); r.p = both(b.p, r.to.p, e); r.l = both(b.l, r.to.l, e); if (r.t >= IN + OFF) ashore();
        } else {
            const w = clamp(r.t / ABOARD, 0, 1), { yaw } = put("home", "leave", 1 - clamp((ABOARD + OUT - r.t) / LEAVE, 0, 1));
            const deck = ferry.point(); step(r.from, deck, w, 26 * (w < 1 ? 1 : 0)); kid.go = w < 1 ? 0.7 : 0; kid.step += w < 1 ? Math.hypot(kid.x - ox, kid.z - oz) / 92 : 0; kid.yaw = w < 1 ? mixN(r.yaw, r.yaw + angle(-r.yaw), ease(w)) : yaw;
            const b = on3(SEAT.out), e = ease(r.t / 1.7), way = (p, l) => [Math.atan2(l[0] - p[0], l[2] - p[2]), (l[1] - p[1]) / Math.hypot(l[0] - p[0], l[2] - p[2])], [ya, ta] = way(r.eye.p, r.eye.l), [yb, tb] = way(b.p, b.l), y = ya + angle(yb - ya) * e; r.p = both(r.eye.p, b.p, e); r.l = [r.p[0] + 900 * Math.sin(y), r.p[1] + 900 * mixN(ta, tb, e), r.p[2] + 900 * Math.cos(y)];   // the picture turns round, it never looks through itself
            if (r.t >= ABOARD + OUT) { const d = r.done; r.done = null; if (d) d(); }   // it stays out there until the page goes
        }
    }
    /** The picture, on the ferry. */
    function aboard() { const r = ride; if (!r || !r.p) { look(0); return; } cam.position.set(...r.p); cam.up.set(0, 1, 0); cam.lookAt(...r.l); r.look = Math.atan2(r.l[0] - r.p[0], r.l[2] - r.p[2]); if (cam.near !== 12 || cam.far !== 14000) { cam.near = 12; cam.far = 14000; cam.updateProjectionMatrix(); } A.haze.value = 6400; kid.body.mesh.visible = true; }
    /** The ride in is over, or was skipped: they stand on the landing, facing the lighthouse. */
    function ashore(cut) { if (!ride || !ride.in) return; moor(); Object.assign(kid, ASHORE, { go: 0, up: 0 }); eye.yaw = Math.PI; eye.set = !cut; if (!cut) Object.assign(eye, ride0); spotKey = "-"; say("landed", !!cut); }
    let ride0 = null;
    /** Everything the ride will show is made, and drawn once behind the curtain, so it runs smoothly from its first picture. */
    async function comeIn() {
        stand("world", "ashore"); look(0); ride0 = { x: eye.x, y: eye.y, z: eye.z, lx: eye.lx, ly: eye.ly, lz: eye.lz }; await w3.ready([[ASHORE.x, ASHORE.z], [0, -300], [MOORED.x, MOORED.z - 300]]); w3.hold(true);
        ride = { in: true, t: 0, to: { p: [eye.x, eye.y, eye.z], l: [eye.lx, eye.ly, eye.lz] }, look: 0 }; if (!o.manual) for (const u of [IN + OFF * 0.6, IN * 0.5, 0]) { ride.t = u; frame(0, 0); await rest(); } ride.t = 0; drawn = 0; last = 0;
    }
    /** Aboard, and off toward town. The page says goodbye when it comes back. */
    function depart() { if (dead || still || where !== "world" || ride) return Promise.resolve(); route = null; keys.clear(); fly.on = false; fly.k = 0; w3.hold(true); return new Promise((done) => { ride = { in: false, t: 0, from: [kid.x, 0, kid.z], yaw: kid.yaw, eye: { p: [eye.x, eye.y, eye.z], l: [eye.lx, eye.ly, eye.lz] }, look: eye.yaw + Math.PI, done }; spotKey = ""; spot = null; say("spot", null); }); }

    /* ---------- time ---------- */
    let drawn = 0, eased = 0, poor = 0; const forced = (() => { try { return localStorage.getItem("anchor-3d") === "force"; } catch { return false; } })();   // forced: never gives up for being slow (previews and tests, js/char3d.js)
    const fovNow = () => (W < H ? 64 : where === "room" ? 58 : 50);
    function size() { const r = box.getBoundingClientRect(), w = Math.max(2, Math.round(r.width)), h = Math.max(2, Math.round(r.height)); W = w; H = h; const px = Math.min(level.is.sharp, window.devicePixelRatio || 1, Math.sqrt(level.is.dots / (w * h))) * [1, 0.85, 0.7, 0.56][eased]; ren.setPixelRatio(1); ren.setSize(Math.round(w * px), Math.round(h * px), false); cam.aspect = w / h; cam.fov = fovNow(); cam.updateProjectionMatrix(); ren.setViewport(0, 0, Math.round(w * px), Math.round(h * px)); ren.setScissorTest(false); shift.again = true; }
    function frame(ts, step) {
        if (dead) return; const raw = last ? Math.min(0.25, (ts - last) / 1000) : 0, dt = step != null ? step : Math.min(0.06, raw); last = ts; t += dt;
        if (ride) sail(step != null ? step : raw); else walk(dt); pose(ts, dt); if (ride) aboard(); else look(dt); shift(dt); if (!ride) lookFor();
        cam.updateMatrixWorld(); w3.tick(dt, t, fly.k > 0.5 ? { x: cam.position.x, y: cam.position.y, z: cam.position.z, look: null } : { x: cam.position.x, y: cam.position.y, z: cam.position.z, look: ride ? ride.look : eye.yaw + Math.PI, inside: where === "room" }); if (where !== "room") {
            // a gateway folds away while it stands between the student and the picture
            gates.forEach((q) => { const c1 = (cam.position.x - q.x) * q.nx + (cam.position.z - q.z) * q.nz, k1 = (kid.x - q.x) * q.nx + (kid.z - q.z) * q.nz, by = Math.hypot(kid.x - q.x, kid.z - q.z), far = Math.hypot(cam.position.x - q.x, cam.position.z - q.z), off = !fly.on && ((c1 * k1 < 0 && by < 480) || far < 190); q.k = still || !dt ? (off ? 0 : 1) : clamp(q.k + (off ? -dt : dt) / 0.18, 0, 1); q.g.visible = q.k > 0.02; if (q.g.visible) q.g.scale.set(1, q.k, 1); }); flash = Math.max(0, flash - dt / 2.2); beam.m.uniforms.k.value = 0.08 + 0.16 * ready * (1 - 0.35 * ready) + 0.6 * flash; shineAll(ts); arcs(dt, spot && spot.kind === "isle" && !fly.on ? spot.code : "");
        } else lampsNear();
        labels(); ren.render(scene, cam); drawn++;
    }
    /** Slower than it should be: less detail first (js/outLevel.js), then a smaller picture, and when even that is too much, the page has the same thing as a list. */
    function pace(gap, ts) { if (level.frame(gap, ts)) return true; if (eased < 3) { eased++; size(); level.pause(); poor = 0; return true; } if (gap < 1500) poor = poor * 0.95 + gap * 0.05; if (poor > 120 && !forced) { quit("slow"); return false; } return true; }
    const loop = (ts) => { if (dead) return; raf = requestAnimationFrame(loop); if (hidden || document.hidden) { last = 0; level.pause(); return; } const gap = last ? ts - last : 0; frame(ts); if (dead || !gap) return; if (ride) level.pause(); else pace(gap, ts); };   // the ride is four seconds: how this device keeps up is judged after it

    /* ---------- where they are ---------- */
    function stand(w, to) {
        where = w; route = null; keys.clear(); eye.set = false; spotKey = "-";
        if (w === "room") { Object.assign(kid, lobby.start, { go: 0 }); eye.yaw = lobby.start.yaw + Math.PI; eye.pitch = 0.07; }
        else if (to === "ferry") { Object.assign(kid, OUTSIDE, { go: 0 }); eye.yaw = 0; eye.pitch = 0.05; }
        else if (to === "ashore") { Object.assign(kid, ASHORE, { go: 0 }); eye.yaw = Math.PI; eye.pitch = 0.05; }
        else if (to === "gangway") { Object.assign(kid, { x: GANG.x - 8, z: GANG.z, yaw: Math.PI / 2, go: 0 }); eye.yaw = Math.PI; eye.pitch = 0.05; }
        else { const c = map.cats.find((x) => x.id === to) || map.cats.find((x) => x.codes.includes(to || o.next)) || map.cats[0], i = to && isles.get(to); if (i) { const a = i.walks[0]; kid.x = i.i.x + Math.sin(a) * 150; kid.z = i.i.z + Math.cos(a) * 150; kid.yaw = a + Math.PI; } else { kid.x = Math.sin(c.yaw) * 480; kid.z = -Math.cos(c.yaw) * 480; kid.yaw = Math.atan2(Math.sin(c.yaw), -Math.cos(c.yaw)); } eye.yaw = kid.yaw + Math.PI; eye.pitch = 0.13; land.slide(kid, 0, 0); }
        fly.on = false; fly.k = 0; cam.fov = fovNow(); cam.updateProjectionMatrix(); scenery(); say("moved", w);
    }
    ends.push(level.on((k) => { w3.tier(k); size(); })); size(); box.append(canvas); w3.only.on(true); if (o.arrive && !still) await comeIn(); else stand(o.where || "room", o.to);
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => { size(); if (o.manual) frame(last, 0); }) : null; if (ro) ro.observe(box);

    /* ---------- dragging to look round, and tapping to walk ---------- */
    const down = (e) => { if (e.button) return; if (ride) return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId, yaw: eye.yaw, pitch: eye.pitch }; dragged = 0; try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ } };
    const move = (e) => { if (!drag || e.pointerId !== drag.id || fly.on) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; dragged = Math.max(dragged, Math.hypot(dx, dy)); if (dragged > 6) { eye.yaw = drag.yaw - dx * 0.0052; eye.pitch = clamp(drag.pitch + dy * 0.0035, 0.02, 0.95); } };
    const up = (e) => { if (!drag || e.pointerId !== drag.id) return; drag = null; if (dragged <= 6) tap(e.clientX, e.clientY); };
    const hit = new T.Vector3(), aim = new T.Vector3();
    function tap(px, py) {
        if (ride) return; const r = box.getBoundingClientRect(); aim.set(((px - r.left) / r.width) * 2 - 1, 1 - ((py - r.top) / r.height) * 2, 0.5).unproject(cam).sub(cam.position).normalize(); if (aim.y > -0.01 && where !== "room") return;
        hit.copy(aim).multiplyScalar(aim.y < -0.01 ? -cam.position.y / aim.y : 4000).add(cam.position); const ray = { o: cam.position, v: aim };
        if (where === "room") { ray.o = cam.position.clone(); ray.o.y -= LIFT; ray.o.multiplyScalar(1 / K); hit.copy(aim).multiplyScalar(aim.y < -0.01 ? -ray.o.y / aim.y : 4000).add(ray.o); }
        if (where === "room") { const s = lobby.tap(ray, hit); if (s) { route = { pts: [s], i: 0 }; } return; }
        if (fly.on) { let b = null, bd = 420; map.isles.forEach((i) => { const d = Math.hypot(i.x - hit.x, i.z - hit.z); if (d < bd) { bd = d; b = i; } }); if (b) say("use", { kind: "map", code: b.code }); else if (Math.hypot(hit.x, hit.z - DECK.z + 100) < 330) say("use", { kind: "map", ferry: true }); return; }
        const s = land.snap(hit.x, hit.z); if (s.d > 260 || Math.hypot(hit.x - kid.x, hit.z - kid.z) > 2200) return; const to = land.placeAt(s.x, s.z); route = { pts: land.way(kid.x, kid.z, to, [s.x, s.z]), i: 0 };
    }
    canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", () => { drag = null; });
    const wheel = (e) => { e.preventDefault(); eye.dist = clamp(eye.dist * (1 + clamp(e.deltaY, -60, 60) * 0.003), 210, 620); }; canvas.addEventListener("wheel", wheel, { passive: false });

    function quit(why) { if (dead) return; stop(); say("gone", why); }
    function stop() { if (dead) return; dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); ends.forEach((f) => { try { f(); } catch { /* going away */ } }); if (scene) scene.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); ren.dispose(); try { ren.forceContextLoss(); } catch { /* fine */ } canvas.remove(); }
    closed = quit; if (o.begin) { await o.begin(); if (dead) throw new Error(lost ? "lost" : "stopped"); } if (!o.manual) raf = requestAnimationFrame(loop);

    const stopAt = (c) => { const i = isles.get(c), a = i.walks[0]; return [i.i.x + Math.sin(a) * 92, i.i.z + Math.cos(a) * 92]; };
    return {
        canvas, get where() { return where; }, get spot() { return spot; }, get tier() { return level.k; }, map, frame, stop, wear,
        go(w, to) { if (!dead) { moor(); stand(w, to); } },
        /** On the ferry now, coming in or going out. */
        get riding() { return !!ride; }, skip() { if (ride && ride.in) ashore(true); }, depart,
        /** Walk there on foot, the whole way. */
        walkTo(c, then) { if (where !== "world" || ride) return; if (c === "home") { route = { pts: land.way(kid.x, kid.z, "home", [0, -290]), i: 0, fast: true, then }; return; } if (c === "ferry") { route = { pts: land.way(kid.x, kid.z, "@ferry", [GANG.x - 8, GANG.z]), i: 0, fast: true, then }; return; } if (!isles.has(c)) return; route = { pts: land.way(kid.x, kid.z, c, stopAt(c)), i: 0, fast: true, then }; },
        sail(c) { if (!isles.has(c)) return; moor(); stand("world", c); },
        /** Something changed on an island: a lamp was lit, or class data moved it on. */
        lit(c, s) { o.isles = Object.assign({}, o.isles, { [c]: Object.assign(state(c), s) }); if (!isles.has(c)) return; w3.lit(c, { lamps: state(c).lamps }); lobby.refresh(); },
        setReady(v, cats) { ready = clamp(v, 0, 1); if (cats) o.cats = cats; A.morning(0.3 + 0.6 * ready); scenery(); lobby.refresh(); },
        next(c) { o.next = c; },
        over(v) { fly.on = !!v && where === "world" && !ride; route = null; }, get flying() { return fly.on; },
        play(m) { kid.move = m; kid.mt = last || performance.now(); },
        key(k, d) { if (d) keys.add(k); else keys.delete(k); }, letGo() { keys.clear(); drag = null; },
        /** A spark from the student to a lamp on this island; then() when it gets there. */
        spark(c, lamp, then) { const q = isles.get(c); if (!q) return; const l = q.lamps[lamp]; sparks.push({ a: [kid.x, 110, kid.z], b: [q.i.x + l[0], l[1], q.i.z + l[2]], at: last || performance.now(), ms: still ? 1 : 700, up: 60, size: 70, c: G.mul(rgb("#FFD98A"), 0.95), then }); },
        /** Turn to the lamp of the island they are on. */
        face(c) { const q = isles.get(c); if (q) { const a = Math.atan2(q.i.x - kid.x, q.i.z - kid.z); kid.yaw = a; } },
        /** The lights they carried go up into the lighthouse, one after another; then() when the last is in. */
        bring(n, then) { const at = last || performance.now(); for (let i = 0; i < n; i++) sparks.push({ a: [kid.x + 14 * Math.sin(i * 2.4), 120, kid.z + 14 * Math.cos(i * 2.4)], b: [0, 676, 0], at: at + (still ? 0 : i * 260), ms: still ? 1 : 1500, up: 120, size: 90, c: G.mul(rgb("#FFD98A"), 0.95), then: () => { flash = 1; if (i === n - 1 && then) then(); } }); },
        carry(n) { carried = n; },
        /** Room for a panel at the side (a share of the width) or at the bottom (of the height). */
        room(w, h) { sideTo = w || 0; tallTo = h || 0; },
        pause(v) { hidden = !!v; }, turn(a) { eye.yaw += a; },
        /** For tests: where things are, and how much is drawn. */
        debug: { kid, eye, cam, scene, ren, shade, info: () => ({ calls: ren.info.render.calls, tris: ren.info.render.triangles, tier: level.k, level: level.info(), drawn, mem: ren.info.memory.geometries, ...w3.info() }), land, isles, world: w3, lobby, detail(k) { level.set(k); }, put(x, z, yaw) { kid.x = x; kid.z = z; if (yaw != null) { kid.yaw = yaw; eye.yaw = yaw + Math.PI; } eye.set = false; }, routeOf: () => route, ride: () => ride && { in: ride.in, t: ride.t } },
    };
    } catch (e) { dead = true; ends.forEach((f) => { try { f(); } catch { /* going away */ } }); ren.dispose(); try { ren.forceContextLoss(); } catch { /* fine */ } canvas.remove(); throw e; }
}
