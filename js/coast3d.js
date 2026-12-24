/* ==========================================
   Anchor Board — the lighthouse's world (Dec 23 2026, QUEUE 347; its own again since Dec 24, QUEUE 374). The sea far out, My Path's lighthouse on its island, and the landing
   where the ferry from town ties up: a short boardwalk, a round deck and a stage, with the ferry lying along it. A line of lit posts in the water shows the way back, and at the end
   of it, low on the water, stands the town (js/townFar.js), where it really is. The sky, the sea, the light and what everything is made of: js/coastLight.js, js/seaWater.js, js/coastSkin.js.
   Where everything stands: js/coastMap.js.

   Until Dec 24 the Arcade's own island and a long boardwalk were out here, and the hall opened onto them. The hall opens onto the town now (js/town3d.js), and only My Path opens this.

   openCoast(T, o) -> { scene, world, only, sea, plants, A, S, solid, shell, mine, air, shadows, beam, boat, tier(k), tick(dt, t, P), end(), info() }
   o: { ren, calm, rank (0 High, 1 Medium, 2 Low), rest() (let the page breathe), ink(sheet) (paint a picture sheet a little at a time),
        path: { map, share() (its sections, and how each is going), ready, box (what the sun's shadows cover), build(ctx) (the islands and boardwalks: js/pathWorld.js) } }
   boat: { at(x, z, yaw, { speed, sink, pitch, roll }) moves the ferry (speed 0 to 1 is its wake), tie() ties it up again, deck() -> where a passenger stands { x, y, z, yaw } , fer }
   Nothing in here saves or fetches: the lamps a student has lit are handed in.
========================================== */
import * as M from "./vendor/three.more.min.js?v=1";
import * as G from "./shape3d.js?v=2";
import { sheet, halos } from "./hallKit.js?v=5";
import { makeLight, heaven3, AIR, SUNNY, LAMPS } from "./coastLight.js?v=2";
import { skins, bag, flat, tube, lathe, ell, KINDS } from "./coastSkin.js?v=2";
import { POST, ROPE, IRON, CEDAR, timber } from "./coastWalk.js?v=4";
import { tower } from "./coastTower.js?v=4";
import { SEA } from "./pathIsles.js?v=4";
import { HOME_R } from "./pathMap.js?v=2";
import { way, fork } from "./pathLand.js?v=1";
import { DECK, WAY, STAGE, MOORED, BOLLARDS, GANG, MARKS, POSTS, open } from "./coastMap.js?v=8";
import { townFar, marks } from "./townFar.js?v=1";
import { ferry, makeWake } from "./ferry3d.js?v=1";
import { makeSea } from "./seaWater.js?v=1";
import { createPlants } from "./outsidePlants.js?v=2";
import { meadow } from "./outsidePlantSpots.js?v=4";
import { onlySeen } from "./onlySeen.js?v=1";
import { makeLife } from "./coastLife.js?v=5";
const { rgb, light, dark, mul, TAU, clamp, mixN } = G;
const GOLD = rgb("#F2B33D"), WOOD = rgb("#A8845E"), WARM = rgb("#FFC766"), AMBER = "#F2B33D";

/** The picture of the lighthouse's room, or null when it doesn't come soon: nobody waits at the door for it. */
const photo = () => new Promise((done) => { const m = new Image(), late = setTimeout(() => done(null), 2500); m.onload = () => { clearTimeout(late); done(m); }; m.onerror = () => { clearTimeout(late); done(null); }; m.src = new URL("../art/hall/lighthouse.webp?v=2", import.meta.url).href; });


/** The lighthouse's beam: two long soft wedges from its light room. Turn x round; m.uniforms.k is how bright. */
function ray(T) {
    const g = new T.BufferGeometry(), L = 2600, P = [], U = [], w = 330; for (const s of [1, -1]) for (const up of [0, 1]) { const a = up ? [0, 1] : [1, 0]; P.push(0, 0, 0, s * L, a[1] * w, a[0] * w, s * L, -a[1] * w, -a[0] * w); U.push(0, 0.5, 1, 0, 1, 1); } g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
    const m = new T.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: "varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;uniform float k;void main(){float e=1.-abs(p.y-.5)*2./max(p.x,.02);if(e<0.)discard;gl_FragColor=vec4(vec3(1.,.78,.45)*k*e*e*pow(1.-p.x,1.7),1.);}" }), x = new T.Mesh(g, m); x.position.y = 676; x.frustumCulled = false; x.renderOrder = 6;
    return { x, m, end() { g.dispose(); m.dispose(); } };
}

const sag = (a, b, d) => (t) => [mixN(a[0], b[0], t), mixN(a[1], b[1], t) - d * 4 * t * (1 - t), mixN(a[2], b[2], t)];
/** The landing, into the bag b: My Path's own boardwalk and round deck (js/pathLand.js), and the stage, with no rail where the ferry lies. */
function landing(b) {
    way(b, WAY, WAY.half, { lit: true, tint: AMBER }); fork(b, DECK.x, DECK.z, DECK.r, AMBER, [0, Math.PI]); way(b, { a: [0, STAGE.z0 + 14], mid: [0, (STAGE.z0 + STAGE.z1) / 2], b: [0, STAGE.z1] }, STAGE.half, { lit: true, tint: AMBER, skip: (x, z) => x > 10 && z < STAGE.z0 - 30 });
    // the end of the stage: three piles bound with rope; and the two bollards on the open side
    for (const [x, z, up] of [[-34, -10, 0], [-16, -18, 6], [-28, -28, 0]]) b.put("wood", tube([[x, SEA - 30, STAGE.z1 + z], [x, 46 + up, STAGE.z1 + z]], 7, dark(POST, 0.8), { nu: 10, nv: 2 })).put("metal", ell([x, 47 + up, STAGE.z1 + z], [7.2, 3, 7.2], mul(IRON, 1.2), { nu: 10, nv: 6 }));
    b.put("rope", ...[30, 24].map((y) => tube([[-34, y, STAGE.z1 - 2], [-8, y, STAGE.z1 - 18], [-28, y, STAGE.z1 - 38], [-44, y, STAGE.z1 - 14], [-34, y, STAGE.z1 - 2]], 2, ROPE, { nu: 5, nv: 24, caps: false })));
    for (const [x, z] of BOLLARDS) b.put("metal", lathe([x, 0, z], [[6.4, 0], [6.4, 1.6], [4.6, 3], [4.2, 9], [6.2, 11], [6.2, 13], [0, 13.5]], mul(IRON, 1.15), { nu: 12 }));
}
/** What is there only while the ferry is tied up: the gangplank, with its rope rails, and the ferry's two lines. */
function lines(b, fer) {
    const y1 = SEA + 36, x0 = STAGE.half - 2, x1 = MOORED.x - 46, z = GANG.z, k = flat(); timber(k, [x0, 0.6, z], [x1, y1, z], 15, 1.6, mul(CEDAR, 0.95), 0.5); for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, x = mixN(x0, x1, t), y = mixN(0.6, y1, t) + 1.7; timber(k, [x, y, z - 14], [x, y, z + 14], 1.2, 0.5, mul(POST, 0.8), 0.2); } b.put("wood", k);
    for (const s of [15, -15]) b.put("wood", tube([[x0, 0, z + s], [x0, 34, z + s]], 1.8, POST, { nu: 6, nv: 1 }), tube([[x1, y1, z + s], [x1, y1 + 30, z + s]], 1.6, POST, { nu: 6, nv: 1 })).put("rope", tube(sag([x0, 32, z + s], [x1, y1 + 28, z + s], 3), 1, ROPE, { nu: 4, nv: 6, caps: false }));
    const l = (fer.long || 340) / 2; for (const [[x, q], from, w] of [[BOLLARDS[0], l * 0.8, 34], [BOLLARDS[1], -l * 0.86, 44]]) b.put("rope", tube(sag([MOORED.x - w, SEA + fer.deck.y + 6, MOORED.z + from], [x, 10, q], 5), 1.1, ROPE, { nu: 4, nv: 8, caps: false }));
}

export async function openCoast(T, o) {
    const scene = new T.Scene(), world = new T.Group(), ends = [], stood = [], { calm, rest, path: mp } = o; scene.add(world);
    let dead = false; const end = () => { if (dead) return; dead = true; ends.forEach((f) => { try { f(); } catch { /* already gone */ } }); };
    try {
        const cats = mp.map.cats, solid = [], lights = [], shines = [];
        const A = await makeLight(T, M, 0.3 + 0.6 * mp.ready, { flat: true, box: mp.box, ao: o.rank ? 1024 : 2048 }); A.lvl.value = o.rank || 0; ends.push(() => A.end()); await rest(); const S = await skins(T, M, A, rest); ends.push(() => S.end()); await rest();   // a little more of the morning is up with every lamp that is lit
        /** One shape in the world, standing still. */
        const add = (g, m) => { if (m === S.solid) stood.push([g, 0, 0]); const x = S.mesh(g, m); x.updateMatrix(); x.matrixAutoUpdate = false; world.add(x); return x; };

        /* ---------- the picture of the room My Path opens in, seen through the lighthouse's open door ---------- */
        const names = sheet(1024), room = await photo(), inside = names.put(420, 610, (g, w, h) => {   // the room My Path opens in, as it really is (tools/hub/hall/roompic.mjs takes the picture); warm light until it can be had
                const q = g.createRadialGradient(w * 0.5, h * 0.36, 10, w * 0.5, h * 0.42, h * 0.62); [[0, "#FFF6D8"], [0.25, "#C99A62"], [0.6, "#2A3566"], [1, "#0B1A47"]].forEach(([o, c]) => q.addColorStop(o, c)); g.fillStyle = q; g.fillRect(0, 0, w, h); if (room) g.drawImage(room, 0, 0, w, h);
            });

        /* ---------- the landing, the ground the lighthouse stands on, and the lighthouse itself (js/coastTower.js) ---------- */
        const base = bag(); landing(base); solid.push(...POSTS); await rest();
        const body = bag(), home = tower(base, [...mp.share(), { yaw: 0, tint: AMBER, lit: 1 }], inside, body); solid.push(...home.solid); await rest();
        home.bowls.forEach((b, k) => { const c = rgb(cats[k] ? cats[k].tint : AMBER); shines.push([b[0], b[1], b[2], 60 + 70 * b[3], mul(c, 0.12 + 0.18 * b[3]), 27]); lights.push([b[0], 74, b[2], 0.25 + 0.6 * b[3]]); });
        lights.push([0, 74, -236, 0.5], [0, 60, DECK.z, 0.45], [STAGE.half, 50, GANG.z - 40, 0.4]); shines.push([0, 62, -178, 170, mul(WARM, 0.2)]); for (const s of [1, -1]) shines.push([s * 60, 84, -236, 62, mul(WARM, 0.28), 10]);   // the light out of its open door, and its two lamps
        await o.ink(names); const matS = S.paint(names.tex(), 0.95); names.tex().anisotropy = 8; ends.push(() => names.end());
        const put = (b, m = S.solid) => { const g = m === S.solid ? b.solid() : b.lamp(); return g ? add(g, m) : null; };
        { const fine = bag(), small = [KINDS.rope, KINDS.metal].map((q) => Object.values(KINDS).indexOf(q)); base.by.solid = base.by.solid.filter((q) => { const yes = q.k && small.includes(Math.round(q.k[2])); if (yes) fine.by.solid.push(q); return !yes; }); const x = put(fine); if (x) x.userData.reach = 1100; } put(base); put(base, S.lamp); await rest();   // rope, nails and brass by themselves: nobody makes those out from far off

        /* ---------- the ferry, and its lines ---------- */
        const fer = ferry(), boat = new T.Group(); await rest(); for (const [g, m] of [[fer.b.solid(), S.solid], [fer.b.lamp(), S.lamp], [fer.flags && fer.flags.length ? G.merge(fer.flags) : null, S.flag]]) if (g) { const x = S.mesh(g, m); x.matrixAutoUpdate = false; boat.add(x); }
        const tied = (() => { const b = bag(); lines(b, fer); const x = S.mesh(b.solid(), S.solid); x.matrixAutoUpdate = false; world.add(x); return x; })(); await rest();
        /* ---------- the town, and the posts that show the way to it: far, so whole and plain, and in no shadow ---------- */
        const town = (() => { const b = bag(), a = townFar(b), c = marks(b, MARKS); shines.push(...a.shines, ...c.shines); return [[b.solid(), S.solid], [b.lamp(), S.lamp]].map(([g, m]) => { const x = S.mesh(g, m); x.matrixAutoUpdate = false; world.add(x); return x; }); })(); await rest();

        /* ---------- the islands (js/pathWorld.js); then the lighthouse, apart: it is left out while they are inside it ---------- */
        const mine = await mp.build({ T, M, S, A, world, stood, rest, ink: o.ink, rank: o.rank || 0, calm, onEnd: (f) => ends.push(f) }), shell = [add(body.solid(), S.solid), add(body.lamp(), S.lamp), add(home.face, matS)];

        /* ---------- the sky and the sea ---------- */
        const sky = heaven3(T, A); scene.add(sky.x); ends.push(sky.end);
        const sea = await makeSea(T, A, { y: SEA, rest, shapes: stood, calm, air: { AIR, SUNNY }, close: [-210, STAGE.z1 - 40, 220, WAY.a[1] + 14], deck: dark(WOOD, 0.8), sand: rgb("#C9AE84"), leaf: rgb("#3C5A2A"),
            towers: [{ x: 0, z: 0, top: 790, r0: 140, r1: 84, wall: rgb("#EDE6DA"), band: rgb("#16306E"), bands: [[124, 260], [400, 530]], lamp: light(GOLD, 0.4), lampY: 676 }], blocks: [] }); world.add(sea.x); ends.push(sea.end); stood.length = 0;
        const wake = makeWake(T, sea, fer); world.add(wake.strip); boat.add(wake.ring); wake.fade(6500); ends.push(() => wake.end());
        /* ---------- what grows: grass, trees, bushes and flowers in the wind (js/outsidePlants.js), standing where js/coastTower.js and js/pathWorld.js say ---------- */
        const KIND = { pine: "oval", bush: "shrub", flowers: "flower" }, part = (x, z) => (((x * 0.317 + z * 0.771) % 1) + 1) % 1, onHome = (x, z) => Math.hypot(x, z) < HOME_R, spots = home.plants.map(([k, x, z, h, y = 0, lean]) => ({ kind: KIND[k] || k, x, y, z, h: h * ({ palm: 1.25, tree: 1.2, pine: 1.15 }[k] || 1), turn: lean == null ? part(x, z) * TAU : lean, hue: part(z, x), door: true })).concat(mine.spots);
        const turf = meadow(cats, [0.075, 0.12, 0.03]), lawn = mine.lawn({ soil: turf.soil, boxes: [[-HOME_R, -HOME_R, HOME_R, HOME_R]], floor: () => 0, thick: (x, z) => (onHome(x, z) ? turf.thick(x, z) : 0) });
        const REACH = [1, 0.7, 0.45], Q = ["high", "medium", "low"], none = { group: new T.Group(), update() {}, through() {}, again() {}, setQuality() {}, info: () => ({}), dispose() {} }, plants = await createPlants(T, { spots, lawn, air: A, look: { AIR, SUNNY }, quality: Q[o.rank || 0], calm }).catch((e) => { console.warn("No plants outside:", e); return none; }); world.add(plants.group);   // without their picture My Path still opens, only barer
        ends.push(() => plants.dispose()); await rest();
        const beam = ray(T); world.add(beam.x); ends.push(beam.end); beam.m.uniforms.k.value = 0.12;
        const shine = halos(shines.length + 2); world.add(shine.x); ends.push(shine.end); const S0 = shines.length, lantern = fer.shines && fer.shines[0];
        /* ---------- what lives here: gulls, a fish now and then, two buoys (js/coastLife.js) ---------- */
        const life = makeLife(T, A, { calm, water: (x, z) => open(x, z, 30) && mp.map.isles.every((i) => Math.hypot(x - i.x, z - i.z) > i.r + 40), pool() {} }); world.add(life.group); ends.push(life.end);

        /* ---------- where the ferry is ---------- */
        const at = { x: MOORED.x, z: MOORED.z, yaw: MOORED.yaw, speed: 0, sink: 0, pitch: 0, roll: 0, back: null, tied: true }, V = new T.Vector3();
        /** Set it on the water as it is there now. y: the moment, for how it rocks. */
        const float = (y) => { const h = sea.lift(at.x, at.z), [sx, sz] = sea.tilt(at.x, at.z), c = Math.cos(at.yaw), s = Math.sin(at.yaw), k = at.tied ? 0.5 : 1; boat.position.set(at.x, SEA + (h - SEA) * k + at.sink, at.z); boat.rotation.set(-0.6 * k * (sx * s + sz * c) + at.pitch + 0.006 * Math.sin(y * 0.8), at.yaw, 0.6 * k * (sx * c - sz * s) + at.roll + 0.01 * Math.sin(y * 1.1), "YXZ"); boat.updateMatrixWorld(true); };
        const ferryAt = {
            fer, group: boat, get tied() { return at.tied; },
            /** back(s): where it was, s behind its stern, for the wake; left out, it leaves none. */
            at(x, z, yaw, { speed = 0, sink = 0, pitch = 0, roll = 0, back = null } = {}) { Object.assign(at, { x, z, yaw, speed, sink, pitch, roll, back, tied: false }); tied.visible = false; },
            tie() { Object.assign(at, { x: MOORED.x, z: MOORED.z, yaw: MOORED.yaw, speed: 0, sink: 0, pitch: 0, roll: 0, back: null, tied: true }); tied.visible = true; },
            /** Where a point of the ferry is in the world now (p: on its own map; left out, where a passenger stands). */
            point(p) { const d = p || fer.deck; V.set(d.x, d.y, d.z).applyMatrix4(boat.matrixWorld); return [V.x, V.y, V.z]; }, float,
        };

        /* ---------- one moment ---------- */
        let rank = o.rank || 0, next = 0, foam = -1; sea.tier(rank);
        /** The few lights nearest the student are real: they fall on what is round them. */
        const near = (x, z) => { const l = [...lights, ...mine.lights].map((q) => [...q, Math.hypot(q[0] - x, q[2] - z)]).sort((a, b) => a[4] - b[4]); for (let i = 0; i < LAMPS; i++) { const q = l[i]; if (q) { A.lampP.value[i].set(q[0], q[1], q[2]); A.lampK.value[i] = q[3]; } else A.lampK.value[i] = 0; } };
        /** The soft lights in the air, seen from here. Right beside one it steps back, so it never washes the view out; a lantern's is a little nearer than its glass, so the glass shines too. */
        const soft = (x, y, z, inside) => {
            const one = (i, a, b, c, s, v, off = 0) => { const d = Math.hypot(a - x, b - y, c - z) || 1, k = clamp((d - 30) / (s * 1.5), 0.1, 1), u = Math.min(off, d * 0.5) / d; shine.put(i, a + (x - a) * u, b + (y - b) * u, c + (z - c) * u, s * (0.35 + 0.65 * k), k < 1 ? mul(v, k) : v); };
            shines.forEach(([a, b, c, s, v, u], i) => (inside && Math.hypot(a, c) < 262 ? shine.put(i, 0, 0, 0, 0, [0, 0, 0]) : one(i, a, b, c, s, v, u || 0))); one(S0, 0, 679, 0, inside ? 0 : 420, mul(WARM, 0.42)); if (lantern) { const p = ferryAt.point({ x: lantern[0], y: lantern[1], z: lantern[2] }); one(S0 + 1, ...p, lantern[3], lantern[4], lantern[5] || 0); }
        };
        /** P: { x, y, z, look (the way they look), inside }. */
        function tick(dt, t, P) {
            next -= dt; if (next <= 0) { next = 0.12; near(P.x, P.z); } const y = calm ? 0 : t;
            float(y); if (at.speed > 0.01 && at.back) { wake.set(at.back, 1900, at.speed, at.speed); foam = 1; } else if (foam) { wake.set(() => [at.x, at.z], 1, 0, 0.16); foam = 0; }
            soft(P.x, P.y, P.z, P.inside); shine.done(); beam.x.rotation.y = calm ? 0.5 : t * 0.22; sea.tick(dt, y, P, { here: true });
            plants.through(false); plants.update(y, { x: P.x, z: P.z, yaw: P.look }); S.flag.uniforms.wt.value = rank < 2 ? y : 0; life.tick(dt, t, { x: P.x, z: P.z }, P.look);
        }
        const air = [sky.x, sea.x, shine.x, beam.x, life.group, wake.strip, tied, ...town, ...mine.air], shadows = await A.bake(o.ren, scene, world, air, rest); world.add(boat); float(0);
        const moves = new Set([...mine.moves, boat, tied, beam.x, life.group, sea.x, sky.x, shine.x, wake.strip, ...town]), only = onlySeen(T, { line: [0, 1], grow: 6 }); only.all(world, (x) => moves.has(x) || moves.has(x.parent)); only.near(REACH[rank]); ends.push(only.end);   // of the joined shapes, only what is in view is drawn
        return {
            scene, only, sea, plants, world, A, S, solid, shell, mine, air, shadows, beam, bowls: home.bowls, boat: ferryAt, wake, town, tick, end,
            /** How detailed: 0 High, 1 Medium, 2 Low (js/outLevel.js). Every part that can be drawn more simply is told here. It may be called at any moment. */
            tier(k) { if (k === rank) return; rank = k; A.lvl.value = k; S.tier(k); only.near(REACH[k]); sea.tier(k); plants.setQuality(Q[k]); },
            info: () => ({ tied: at.tied, ferry: [Math.round(at.x), Math.round(at.z)] }),
        };
    } catch (e) { end(); throw e; }
}
