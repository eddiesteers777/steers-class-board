/* ==========================================
   Anchor Board — the path to the lighthouse (Dec 23 2026, QUEUE 347): what is outside the door in the Arcade hall's left wall. A boardwalk over the water with a
   lookout halfway, My Path's own lighthouse at the end of it, and the islands of the student's class round it. Going in at the lighthouse opens My Path.

   js/hall3d.js loads this file the first time a student comes near that door, and walks, looks and draws out here with the hall's own code. The sky, the sea, the light,
   the lighthouse, the islands and the boardwalk are My Path's (js/path3d.js, js/pathIsles.js), so it looks like the same place, because it is. Where everything
   stands: js/coastMap.js. Nothing in here saves or fetches: the lamps a student has lit are handed in.

   openCoast(T, o) -> { scene, stops, land, dress(you), tick(dt, t, P, at), dim(k), warm() (meshes to load), info(), end() }
   o: { C (colors), calm, you ({ walk: { cls, lamps: { "7.4": 2 } }, pet, ... }), rest() (let the page breathe), ink(sheet) (paint a picture sheet a little at a time) }
   An island here says only how many of its lamps are lit: how a skill is going is My Path's to say, inside.

   My Path itself is this same place (Dec 23 2026. Eddie: "once you enter the lighthouse, I want there to be a way like you can look back and you can actually see the
   arcade"). o.path (js/pathWorld.js) asks for it: { map, share() (its sections, and how each is going), ready, build(ctx) (its own islands and boardwalks go in where the
   small ones for the view would) }. Then the world stands on the lighthouse's own map, nobody else is drawn in it, and P is { x, y, z, look (the way they look) } on that map.
========================================== */
import * as M from "./vendor/three.more.min.js?v=1";
import * as G from "./shape3d.js?v=2";
import { geo } from "./kid3d.js?v=5";
import { sheet, halos } from "./hallKit.js?v=5";
import { makeLight, heaven3, AIR, SUNNY, SUN, LAMPS } from "./coastLight.js?v=2";
import { skins, bag, guess, join, flat, tube, lathe, ell, place, KINDS } from "./coastSkin.js?v=2";
import { walkway, decks, lookout, arches, gateway, rowboat, lights as bulbs } from "./coastWalk.js?v=4";
import { tower } from "./coastTower.js?v=4";
import * as I from "./pathIsles.js?v=4";
import { onWalk, HOME_R, WALK_W } from "./pathMap.js?v=2";
import { AT, LONG, PIER, REST, PLAZA, WALKS, ARCHES, GATE, WALK2, HALLBOX, WARDBOX, longOf, along, landD, heightAt, sea as offHall, hall as onHall, shore, around } from "./coastMap.js?v=8";
import { farIsle } from "./coastIsles.js?v=4";
import { island, building, SIDE } from "./coastLand.js?v=7";
import { makeSea } from "./seaWater.js?v=1";
import { createPlants } from "./outsidePlants.js?v=2";
import { meadow } from "./outsidePlantSpots.js?v=4";
import { onlySeen } from "./onlySeen.js?v=1";
import { makeLife } from "./coastLife.js?v=5";
import { ROOMS } from "./hallStops.js?v=7";
import { HALF, HIGH } from "./hallDoors.js?v=6";
import { makeCrew } from "./hallCrew.js?v=5";
const { rgb, tint, light, dark, mul, turned, WORLD, TAU, D2R, clamp, mixN } = G;
const BERTH = [PIER.x + 128, PIER.z + 34];
const FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif', GOLD = rgb("#F2B33D"), WOOD = rgb("#A8845E"), CREAM = rgb("#FFF1CF"), WARM = rgb("#FFC766");

/** The picture of the lighthouse's room, or null when it doesn't come soon: nobody waits at the door for it. */
const photo = () => new Promise((done) => { const m = new Image(), late = setTimeout(() => done(null), 2500); m.onload = () => { clearTimeout(late); done(m); }; m.onerror = () => { clearTimeout(late); done(null); }; m.src = new URL("../art/hall/lighthouse.webp?v=2", import.meta.url).href; });

/** The sheet of photographs for the windows, or null when it doesn't come soon. */
const window3 = (T, M, src = "../art/hall/windows.webp?v=1") => new Promise((done) => { const m = new Image(), late = setTimeout(() => done(null), 4000); m.onload = () => { clearTimeout(late); const t = new M.Texture(m); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = M.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; done(t); }; m.onerror = () => { clearTimeout(late); done(null); }; m.src = new URL(src, import.meta.url).href; });
/** The lighthouse's beam: two long soft wedges from its light room. Turn x round; m.uniforms.k is how bright. */
function ray(T) {
    const g = new T.BufferGeometry(), L = 2600, P = [], U = [], w = 330; for (const s of [1, -1]) for (const up of [0, 1]) { const a = up ? [0, 1] : [1, 0]; P.push(0, 0, 0, s * L, a[1] * w, a[0] * w, s * L, -a[1] * w, -a[0] * w); U.push(0, 0.5, 1, 0, 1, 1); } g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
    const m = new T.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: "varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;uniform float k;void main(){float e=1.-abs(p.y-.5)*2./max(p.x,.02);if(e<0.)discard;gl_FragColor=vec4(vec3(1.,.78,.45)*k*e*e*pow(1.-p.x,1.7),1.);}" }), x = new T.Mesh(g, m); x.position.y = 676; x.frustumCulled = false; x.renderOrder = 6;
    return { x, m, end() { g.dispose(); m.dispose(); } };
}

export async function openCoast(T, o) {
    const scene = new T.Scene(), world = new T.Group(), ends = [], stood = [], { C, calm, rest, path: mp = null } = o, walk = (o.you && o.you.walk) || {}, lampsOf = (c) => clamp(Math.round(+(walk.lamps || {})[c] || 0), 0, 3);
    let dead = false; const end = () => { if (dead) return; dead = true; ends.forEach((f) => { try { f(); } catch { /* already gone */ } }); };
    if (!mp) { world.position.set(AT.x, 0, AT.z); world.rotation.y = -Math.PI / 2; } scene.add(world);
    const same = (x, z) => [x, z], toSea = mp ? same : offHall, toHall = mp ? same : onHall, facing = (P) => (mp ? P.look : Math.atan2(-Math.cos(P.yaw || 0), Math.sin(P.yaw || 0)));   // facing: which way they look, on the lighthouse's own map
    try {
        const map = mp ? { key: mp.map.key, isles: [], walks: [], cats: mp.map.cats } : around(walk.cls, [3, 3, 2][o.rank || 0]) || { isles: [], walks: [], cats: [] }, solid = [], lights = [], shines = [], all = map.cats.flatMap((c) => c.codes), lit = all.reduce((n, c) => n + lampsOf(c), 0) / Math.max(1, all.length * 3), dawn = 0.3 + 0.6 * (mp ? mp.ready : lit);   // a little more of the morning is up with every lamp that is lit
        const A = await makeLight(T, M, dawn, mp ? { flat: true, box: mp.box, ao: o.rank ? 1024 : 2048 } : {}); A.lvl.value = o.rank || 0; ends.push(() => A.end()); await rest(); const S = await skins(T, M, A, rest); ends.push(() => S.end()); await rest();
        /** One shape on the lighthouse's own map. cull: leave it out when it isn't in view. */
        const add = (g, m, cull = true, at = null) => { if (m === S.solid) stood.push([g, at ? at.x : 0, at ? at.z : 0]); const x = S.mesh(g, m); x.frustumCulled = cull; if (at) x.position.set(at.x, 0, at.z); x.updateMatrix(); x.matrixAutoUpdate = false; world.add(x); return x; };

        /* ---------- pictures: the hall's name, the Wardrobe's, the shop window, the gateways' names, and the room My Path opens in ---------- */
        const names = sheet(1536), sign = names.put(1000, 250, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#14387E"); q.addColorStop(1, "#081B45"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 176px " + FT; g.shadowColor = "#F2B33D"; for (const b of [54, 22]) { g.shadowBlur = b; g.fillStyle = "#F2B33D"; g.fillText("ARCADE", w / 2, h / 2 + 8); } g.shadowBlur = 0; g.fillStyle = "#FFF3D6"; g.fillText("ARCADE", w / 2, h / 2 + 8); }),
            way = names.put(500, 154, (g, w, h) => { g.fillStyle = "#0B2150"; g.fillRect(0, 0, w, h); g.fillStyle = "#F2B33D"; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h); g.fillStyle = "#F4F7FB"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 84px " + FT; g.fillText("My Path", w / 2, h / 2 + 4); }),
            room = await photo(), inside = names.put(420, 610, (g, w, h) => {   // the room My Path opens in, as it really is (tools/hub/hall/roompic.mjs takes the picture); warm light until it can be had
                const q = g.createRadialGradient(w * 0.5, h * 0.36, 10, w * 0.5, h * 0.42, h * 0.62); [[0, "#FFF6D8"], [0.25, "#C99A62"], [0.6, "#2A3566"], [1, "#0B1A47"]].forEach(([o, c]) => q.addColorStop(o, c)); g.fillStyle = q; g.fillRect(0, 0, w, h); if (room) g.drawImage(room, 0, 0, w, h);
            }),
            ward = names.put(600, 126, (g, w, h) => { g.fillStyle = "#2C1C52"; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 92px " + FT; g.shadowColor = "#A98BFF"; for (const b of [34, 14]) { g.shadowBlur = b; g.fillStyle = "#C9B6FF"; g.fillText("WARDROBE", w / 2, h / 2 + 6); } g.shadowBlur = 0; g.fillStyle = "#F6F0FF"; g.fillText("WARDROBE", w / 2, h / 2 + 6); }),
            path = names.put(640, 140, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#14387E"); q.addColorStop(1, "#081B45"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 70px " + FT; g.shadowColor = "#F2B33D"; g.shadowBlur = 18; g.fillStyle = "#FFE2A0"; g.fillText("To the Lighthouse", w / 2, h / 2 + 4); g.shadowBlur = 0; g.fillStyle = "#FFF6E0"; g.fillText("To the Lighthouse", w / 2, h / 2 + 4); }),
            back = names.put(640, 140, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#14387E"); q.addColorStop(1, "#081B45"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 62px " + FT; g.shadowColor = "#F2B33D"; g.shadowBlur = 18; g.fillStyle = "#FFE2A0"; g.fillText("Back to the Arcade", w / 2, h / 2 + 4); g.shadowBlur = 0; g.fillStyle = "#FFF6E0"; g.fillText("Back to the Arcade", w / 2, h / 2 + 4); }),
            faces = [];
        /* ---------- the Arcade's island: the ground, the square, rocks, trees, the two buildings (js/coastLand.js) ---------- */
        const isle = await island(rest), flags = [...isle.flags], front = isle.front, way0 = bag(), house = bag(); solid.push(...isle.solid); lights.push(...isle.lights); shines.push(...isle.shines); await rest();
        const rooms = [], own = await building(house, flags, { uv: { sign, ward }, rooms, shines, lights, solid, rest }); await rest();   // the two buildings, kept apart, since from inside the hall they can never be seen
        // lights strung from the hall over the door out to two tall posts at the front of the square, either side of the way to the landing
        { const toPier = Math.atan2(PIER.x - PLAZA.x, PIER.z - PLAZA.z), at = [1, -1].map((s) => { const a = toPier + s * 0.5, r = PLAZA.r + 22; return [PLAZA.x + r * Math.sin(a), PLAZA.z + r * Math.cos(a)]; }), up = (a, b, d, m) => bulbs(front, a, b, d, Math.hypot(a[0] - b[0], a[2] - b[2]) / m, 0.5);
            at.forEach(([x, z], i) => { front.put("wood", tube([[x, 0, z], [x, 190, z]], (t) => 5.4 - 1.8 * t, dark(WOOD, 0.7), { nu: 12, nv: 3 })); front.put("metal", ell([x, 192, z], [5, 5, 5], rgb("#C9973F"), { nu: 12, nv: 8 }), lathe([x, 10, z], [[9, 0], [9, 5], [6, 9]], rgb("#3A3F4C"), { nu: 14 })); solid.push([x, z, 9]); up([i ? -120 : 120, 232, 8 - LONG], [x, 186, z], 34, 15); up([0, 300, 8 - LONG], [x, 186, z], 40, 17); }); up([at[0][0], 186, at[0][1]], [at[1][0], 186, at[1][1]], 18, 15); }

        /* ---------- the boardwalk, the landing, the lookout, the arches, the gateways (js/coastWalk.js), and the lighthouse (js/coastTower.js) ---------- */
        walkway(way0); await rest(); decks(way0, solid); lookout(way0, solid); const { glass, tips } = arches(way0, flags, solid); await rest();
        const body = mp ? bag() : null, home = tower(way0, [...(mp ? mp.share() : map.cats.map((c) => ({ yaw: c.yaw, tint: c.tint, lit: c.codes.reduce((n, k) => n + lampsOf(k), 0) / (c.codes.length * 3) }))), { yaw: 0, tint: "#F2B33D", lit: 1 }], inside, body); solid.push(...home.solid); if (!mp) faces.push(home.face); await rest();
        home.bowls.forEach((b, k) => { const c = rgb(map.cats[k] ? map.cats[k].tint : "#F2B33D"); shines.push([b[0], b[1], b[2], 60 + 70 * b[3], mul(c, 0.12 + 0.18 * b[3]), 27]); lights.push([b[0], 74, b[2], 0.25 + 0.6 * b[3]]); });
        lights.push([0, 74, -236, 0.5]); shines.push([0, 62, -178, 170, mul(WARM, 0.2)]); for (const s of [1, -1]) shines.push([s * 60, 84, -236, 62, mul(WARM, 0.28), 10]);   // the light out of its open door, and its two lamps
        /** The far side of a gateway's sign says the way home. first: which of its two sides that is. */
        const homeward = (g, uv, first) => { for (let i = first * 8; i < first * 8 + 8; i += 2) { g.face.t[i] = back.u0 + ((g.face.t[i] - uv.u0) / (uv.u1 - uv.u0)) * (back.u1 - back.u0); g.face.t[i + 1] = back.v0 + ((g.face.t[i + 1] - uv.v0) / (uv.v1 - uv.v0)) * (back.v1 - back.v0); } };
        const gate = (uv, half, x, z, yaw, first, near) => { const b = bag(), g = gateway(b, uv, half), F = turned(WORLD, [0, yaw / D2R, 0]), o3 = [x, 0, z]; homeward(g, uv, first); for (const k of ["solid", "lamp"]) way0.by[k].push(...b.by[k].map((q) => place(k === "lamp" ? { ...q, c: q.c.map((_, i) => WARM[i % 3]) } : q, o3, F))); faces.push(place(g.face, o3, F)); g.lamps.forEach(([a, y, c]) => { const v = G.at(o3, F, a, y, c); shines.push([v[0], v[1], v[2], 60, mul(GOLD, 0.26), 12]); if (near) lights.push([v[0], v[1], v[2], 0.4]); }); };
        // one from the landing onto the boardwalk, with the lighthouse's name; one onto the lighthouse's island, with My Path's
        gate(path, GATE.w, GATE.x, GATE.z, GATE.yaw, 0, true); for (const k of [1, -1]) solid.push([GATE.x + k * Math.cos(GATE.yaw) * (GATE.w + 26), GATE.z - k * Math.sin(GATE.yaw) * (GATE.w + 26), 14]);
        if (!mp) { const w = WALKS[0], at = 96 / longOf(w), p = onWalk(w, at), q = onWalk(w, at + 0.01); gate(way, WALK2 + 4, p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1]), 1, false); } await rest();
        // what keeps this side of the open doors clear, so the hall drawn behind them shows: nothing is painted here, and nothing out here is drawn over it (js/hall3d.js paintOut)
        const hole = (() => { const f = flat(), a = [-HALF, 0.4], b = [HALF, HIGH], z = -LONG - 14, y0 = a[1], c = [0, 0, 0]; f.quad([a[0], y0, z], [b[0], y0, z], [b[0], b[1], z], [a[0], b[1], z], c, { out: [0, 0, 1] }).quad([a[0], y0, z], [b[0], y0, z], [b[0], y0, -LONG - 2], [a[0], y0, -LONG - 2], c, { out: [0, 1, 0] }).quad([a[0], b[1], z], [b[0], b[1], z], [b[0], b[1], -LONG], [a[0], b[1], -LONG], c, { out: [0, -1, 0] }); for (const s of [1, -1]) f.quad([s * HALF, y0, z], [s * HALF, y0, -LONG], [s * HALF, b[1], -LONG], [s * HALF, b[1], z], c, { out: [-s, 0, 0] }); const m = new T.MeshBasicMaterial({ colorWrite: false }), x = add(f.done(), m, false); ends.push(() => m.dispose()); x.renderOrder = -100; x.visible = false; return x; })();
        const gg = add(G.merge(glass.map((q) => q[1])), S.lamp), gc = gg.geometry.attributes.color, OFF = tint(rgb("#16306E"), rgb("#DCE6F8"), 0.22), ON = rgb("#FFD27A");
        const parts = []; { let o2 = 0; for (const [ai, g] of glass) { let lo = Infinity, hi = -Infinity; for (let i = 1; i < g.p.length; i += 3) { lo = Math.min(lo, g.p[i]); hi = Math.max(hi, g.p[i]); } const mid = (lo + hi) / 2 - (hi - lo) * 0.1; parts.push({ ai, o: o2, k: Array.from({ length: g.p.length / 3 }, (_, i) => 1 - Math.min(1, Math.abs(g.p[i * 3 + 1] - mid) / ((hi - lo) * 0.62))) }); o2 += g.p.length; } }   // k: how near a point of the glass is to the flame
        await rest();

        await o.ink(names); const matS = S.paint(names.tex(), 0.95); names.tex().anisotropy = 8; ends.push(() => names.end());
        const put = (b, m = S.solid) => { const g = m === S.solid ? b.solid() : b.lamp(); return g ? add(g, m) : null; }; add(G.merge(faces), matS); put(front); put(front, S.lamp); await rest(); { const fine = bag(), small = [KINDS.rope, KINDS.metal].map((q) => Object.values(KINDS).indexOf(q)); way0.by.solid = way0.by.solid.filter((q) => { const yes = q.k && small.includes(Math.round(q.k[2])); if (yes) fine.by.solid.push(q); return !yes; }); const x = put(fine); if (x) x.userData.reach = 1100; } put(way0); put(way0, S.lamp); await rest(); add(G.merge(flags), S.flag);
        const seen = await window3(T, M); if (seen) ends.push(() => seen.dispose()); const glass3 = seen ? S.rooms(seen, rooms) : null; if (glass3) { glass3.frustumCulled = false; world.add(glass3); }
        const hall = mp ? await window3(T, M, "../art/hall/inside.webp?v=1") : null; if (hall) { ends.push(() => hall.dispose()); const z = -LONG - 9, x = S.rooms(hall, [{ at: [[-HALF, 0.4, z], [HALF, 0.4, z], [HALF, HIGH, z], [-HALF, HIGH, z]], n: [0, 0, 1], pic: [0, 0, 1, 1], span: [-150, 150, -14, 286], deep: 130, lit: 2 }]); world.add(x); }   // through the Arcade's doors: the hall itself, from a photograph (tools/hub/hall/doorpic.sh)
        const sides = [glass3, add(G.merge(own), matS), put(house), put(house, S.lamp), put(isle.side), put(isle.side, S.lamp)].filter(Boolean); await rest();   // the buildings' fronts and the island's two ends: only drawn out here, since through the door from the hall they can't be seen

        /* ---------- the islands: the near ones in full, the rest as low shapes far off ---------- */
        const mine = mp ? await mp.build({ T, M, S, A, world, stood, rest, ink: o.ink, rank: o.rank || 0, calm, onEnd: (f) => ends.push(f) }) : null, shell = [];
        if (body) { shell.push(add(body.solid(), S.solid), add(body.lamp(), S.lamp), add(home.face, matS)); }   // the lighthouse itself, apart: it is left out while they are inside it
        const far = [], farG = [], mills = [], merge = G.merge, matL = S.solid, matG = S.lamp;
        for (const i of map.isles) {
            const n = lampsOf(i.code);
            const q = farIsle({ x: i.x, z: i.z, r: i.r, kind: i.kind, tint: i.tint, lit: n, seed: map.key + i.code, walks: i.walks.length ? i.walks : [Math.atan2(-i.x, -i.z)], near: i.near }); far.push(...q.solid); farG.push(...q.lamp); isle.plants.push(...q.plants); if (q.mill) mills.push([i, q.mill]); q.lamps.forEach(([x, y, z, on]) => { if (on) shines.push([x, y, z, 130, mul(WARM, 0.6)]); }); await rest();
            if (n) lights.push([i.x, 104, i.z, 0.45 + 0.3 * n]);
        }
        for (const w of map.walks) { const long = longOf(w); if (w.near) { const q = I.boardwalk((k) => onWalk(w, k), long, WALK_W, false, "#FFFFFF"); far.push(...q.land); } else { const f = flat(); for (let k = 0; k < 6; k++) { const p = onWalk(w, k / 6), q = onWalk(w, (k + 1) / 6), l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (-(q[1] - p[1]) / l) * WALK_W, z = ((q[0] - p[0]) / l) * WALK_W; f.quad([p[0] - x, 0, p[1] - z], [p[0] + x, 0, p[1] + z], [q[0] + x, 0, q[1] + z], [q[0] - x, 0, q[1] - z], dark(WOOD, 0.8), { out: [0, 1, 0] }); } far.push(f.done()); } }
        if (far.length) add(join(far.map((q) => (q.k ? q : guess(q)))), matL); if (farG.length) add(merge(farG), matG); await rest();
        const sg = mills.length ? S.mesh(guess(I.sails("#7FC4FF")), matL).geometry : null; const sails = mills.map(([i, m]) => { const x = new T.Mesh(sg, matL); x.position.set(m[0], m[1], m[2]); void i; x.rotation.set(0, m[3], 0, "YXZ"); world.add(x); return { x, k: lampsOf(i.code) }; });

        /* ---------- a rowboat tied up by the landing ---------- */
        const boat = (() => { const x = S.mesh(rowboat().solid(), S.solid); x.frustumCulled = false; world.add(x); return x; })(), berth = BERTH;

        /* ---------- the sky and the sea ---------- */
        const sky = heaven3(T, A); scene.add(sky.x); ends.push(sky.end); const box = [WALKS[0].a, WALKS[0].b, WALKS[0].mid, [REST.x - REST.r, REST.z], [REST.x + REST.r, REST.z], [PIER.x - PIER.r, PIER.z - PIER.r], [PIER.x + PIER.r, PIER.z]], xs = box.map((q) => q[0]), zs = box.map((q) => q[1]);
        const sea = await makeSea(T, A, { y: I.SEA, rest, shapes: stood, calm, air: { AIR, SUNNY }, close: [Math.min(...xs) - 60, Math.min(...zs), Math.max(...xs) + 20, Math.max(...zs)], deck: dark(WOOD, 0.8), sand: rgb("#C9AE84"), leaf: rgb("#3C5A2A"),
            towers: [{ x: 0, z: 0, top: 790, r0: 140, r1: 84, wall: rgb("#EDE6DA"), band: rgb("#16306E"), bands: [[124, 260], [400, 530]], lamp: light(GOLD, 0.4), lampY: 676 }],
            blocks: [{ x: HALLBOX[0], z: HALLBOX[1], top: 336, wall: rgb("#2F5296"), glass: rgb("#FFC470"), panes: [214, 281], every: 170 }, { x: WARDBOX[0], z: WARDBOX[1], top: 300, wall: rgb("#5A3E9A"), glass: rgb("#E6A869"), panes: [30, 165], every: 248 }] }); world.add(sea.x); ends.push(sea.end); stood.length = 0;
        /* ---------- what grows: grass, trees, palms, bushes and flowers in the wind (js/outsidePlants.js), standing where js/coastLand.js, js/coastTower.js and js/coastIsles.js say ---------- */
        const KIND = { pine: "oval", bush: "shrub", flowers: "flower" }, part = (x, z) => (((x * 0.317 + z * 0.771) % 1) + 1) % 1, onHome = (x, z) => Math.hypot(x, z) < HOME_R, spots = [...isle.plants, ...home.plants].map(([k, x, z, h, y = 0, lean]) => ({ kind: KIND[k] || k, x, y: y || (onHome(x, z) ? 0 : heightAt(landD(x, z))), z, h: h * ({ palm: 1.25, tree: 1.2, pine: 1.15 }[k] || 1), turn: lean == null ? part(x, z) * TAU : lean, hue: part(z, x), door: onHome(x, z) || (Math.abs(x) < SIDE && z > -LONG) })); if (mine) spots.push(...mine.spots);
        const REACH = [1, 0.7, 0.45], Q = ["high", "medium", "low"], none = { group: new T.Group(), update() {}, through() {}, setQuality() {}, info: () => ({}), dispose() {} }, plants = await createPlants(T, { spots, lawn: mine ? mine.lawn(meadow(map.cats, [0.075, 0.12, 0.03])) : meadow(map.cats, [0.075, 0.12, 0.03]), air: A, look: { AIR, SUNNY }, quality: Q[o.rank || 0], calm }).catch((e) => { console.warn("No plants outside:", e); return none; }); world.add(plants.group);   // without their picture the way out still opens, only barer
        ends.push(() => plants.dispose()); await rest();
        const beam = ray(T); world.add(beam.x); ends.push(beam.end); beam.m.uniforms.k.value = 0.12;
        const star = (() => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([0, 0, 0, 620, 7, 0, 620, -7, 0], 3)); g.setAttribute("color", new T.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 1, 1], 3)); g.setIndex([0, 2, 1, 0, 1, 2]); const m = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }), x = new T.Mesh(g, m); x.visible = false; x.frustumCulled = false; x.renderOrder = -7; scene.add(x); ends.push(() => { g.dispose(); m.dispose(); }); return { x, m, at: 14, k: 9 }; })();
        const shine = halos(shines.length + ARCHES.length + 1); world.add(shine.x); ends.push(shine.end); const S0 = shines.length;
        /** How far the light is down, for the walk in at the lighthouse's door. */
        const down = (k) => { A.dim.value = 1 - 0.55 * k; };

        /* ---------- the surf on the beach, and what lives here: gulls, a fish now and then, two buoys (js/coastLand.js, js/coastLife.js) ---------- */
        const life = makeLife(T, A, { calm, water: (x, z) => landD(x, z) > 80 && (mine ? mp.map : map).isles.every((i) => Math.hypot(x - i.x, z - i.z) > i.r + 40) && Math.hypot(x, z) > HOME_R + 60, pool() {} }); world.add(life.group); ends.push(life.end);
        /* ---------- the student's pet comes along (or the small light that leads those who have none): the hall's own, one at a time (js/hallCrew.js) ---------- */
        const key = new T.DirectionalLight("#FFD2A0", 3), fill = new T.HemisphereLight("#B9CBF2", "#8A6A5C", 1.5); key.position.set(SUN[0] * 500, SUN[1] * 500 + 120, SUN[2] * 500); if (!mp) scene.add(key, fill);
        const floor = shore(solid), crew = o.you ? makeCrew(T, { scene, calm, land: floor, home: { x: toHall(0, PIER.z + 60)[0], z: AT.z }, C }) : null; if (crew) { ends.push(() => crew.end()); crew.shine(false); crew.dress(Object.assign({}, o.you, { sign: "" })); }

        /* ---------- one moment ---------- */
        let rank = o.rank || 0; sea.tier(rank); const on = ARCHES.map(() => 0); let seenK = "", was = -1, next = 0;
        /** The few lights nearest the student are real: they fall on what is round them. */
        const near = (x, z) => { const l = [...tips.map((q, i) => [q[0], q[1], q[2], 0.8 * on[i]]).filter((q) => q[3] > 0.01), ...lights, ...(mine ? mine.lights : [])].map((q) => [...q, Math.hypot(q[0] - x, q[2] - z)]).sort((a, b) => a[4] - b[4]); for (let i = 0; i < LAMPS; i++) { const q = l[i]; if (q) { const [a, b] = toHall(q[0], q[2]); A.lampP.value[i].set(a, q[1], b); A.lampK.value[i] = q[3]; } else A.lampK.value[i] = 0; } };
        /** The soft lights in the air, seen from here. Right beside one it steps back, so it never washes the view out; a lantern's is a little nearer than its glass, so the glass shines too. */
        const near2 = (x, y, z, P0) => { const one = (i, a, b, c, s, v, off = 0) => { const d = Math.hypot(a - x, b - y, c - z) || 1, k = clamp((d - 30) / (s * 1.5), 0.1, 1), o = Math.min(off, d * 0.5) / d; shine.put(i, a + (x - a) * o, b + (y - b) * o, c + (z - c) * o, s * (0.35 + 0.65 * k), k < 1 ? mul(v, k) : v); }; shines.forEach(([a, b, c, s, v, o], i) => (P0 && P0.inside && Math.hypot(a, c) < 262 ? shine.put(i, 0, 0, 0, 0, [0, 0, 0]) : one(i, a, b, c, s, v, o || 0))); tips.forEach((q, i) => { const b = on[i], e = b * (1 + 0.5 * Math.sin(Math.min(1, b) * Math.PI)); one(S0 + i, q[0], q[1], q[2], 64 * e + 0.01, mul(WARM, 0.26 * e), 15); }); one(S0 + ARCHES.length, 0, 679, 0, P0 && P0.inside ? 0 : 420, mul(WARM, 0.42)); };
        function tick(dt, t, P, at) {
            const [x, z] = toSea(P.x, P.z), s = at.here ? along(x, z) : 0; was = Math.max(was, s); next -= dt;
            ARCHES.forEach((q, i) => { const to = calm || mp || was > q.s - 460 ? 1 : 0; if (to && !on[i] && !calm && !mp && o.hear) o.hear("ting", 1); if (on[i] !== to) on[i] = calm ? 1 : Math.min(1, on[i] + dt / 0.55); }); const k = on.map((b) => b.toFixed(2)).join();
            if (k !== seenK) { seenK = k; const col = on.map((b) => { const e = b * (1 + 0.5 * Math.sin(Math.min(1, b) * Math.PI)); return [e, G.lerp(OFF, ON, Math.min(1, e))]; }); for (const q of parts) { const [e, c] = col[q.ai]; q.k.forEach((l, a) => gc.array.set(mul(tint(c, CREAM, 0.7 * e * l * l), 0.72 + 0.3 * l), q.o + a * 3)); } gc.needsUpdate = true; next = 0; }
            if (next <= 0) { next = 0.12; near(x, z); }
            const y = calm ? 0 : t; near2(x, P.y, z, P); shine.done(); beam.x.rotation.y = calm ? 0.5 : t * 0.22; sails.forEach((q, i) => { q.x.rotation.z = calm ? 0.4 : t * (0.35 + 0.25 * q.k) + i; });
            boat.position.set(berth[0], sea.lift(...berth) + 3, berth[1]); boat.rotation.set(0.03 * Math.sin(y * 0.7), 0.5 + 0.05 * Math.sin(y * 0.31), 0.05 * Math.sin(y * 1.1)); sea.tick(dt, y, P, at);
            if (!calm && !mp) { star.at -= dt; if (star.at <= 0) { star.at = 22 + 26 * Math.random(); star.k = 0; const a = Math.PI / 2 + (Math.random() - 0.5) * 1.3; star.d = [-Math.sin(a) * 7600, 3300 + 1500 * Math.random(), -Math.cos(a) * 7600]; star.x.rotation.set(0, Math.PI / 2 - 0.2, -0.5 - 0.3 * Math.random()); } star.k += dt / 0.9; star.x.visible = star.k < 1; if (star.x.visible) { const u = star.k * 1700; star.x.position.set(P.x + star.d[0], star.d[1] - u * 0.45, P.z + star.d[2] + u); star.m.opacity = 0.9 * Math.sin(Math.PI * star.k); } }
            { const yaw = facing(P); plants.through(!at.here); plants.update(y, { x, z, yaw }); } S.flag.uniforms.wt.value = rank < 2 ? y : 0; life.tick(dt, t, { x, z }, facing(P));
            if (o.hear) for (const [sx, sz] of life.splashes()) o.hear("splash", clamp(1 - Math.hypot(sx - x, sz - z) / 700, 0.15, 1));
            hole.visible = !!at.here && !!at.open; for (const m of sides) m.visible = !!at.here; life.group.visible = !!at.here;   // the gulls, the fish, the buoys and the foam too: through the doorway they would hardly show
            if (crew) crew.step(dt, t, P, at.aspect, !at.here || !!at.inside || !!at.dock, { on: false, k: 0, len: 0, at: null }, null);
        }
        const air = [sky.x, sea.x, shine.x, beam.x, star.x, life.group, ...(mine ? mine.air : [])], shadows = await A.bake(o.ren, scene, world, air, rest);
        const moves = new Set([...(mine ? mine.moves : []), boat, beam.x, life.group, sea.x, sky.x, shine.x, ...sails.map((q) => q.x)]), only = onlySeen(T, { line: [0, 1], grow: 6 }); only.all(world, (x) => moves.has(x) || moves.has(x.parent) || x === gg || x === hole); only.near(REACH[rank]); ends.push(only.end);   // of the joined shapes, only what is in view is drawn
        return {
            scene, only, sea, plants, ...(mp ? { world, A, S, solid, shell, mine, air, shadows, beam, bowls: home.bowls } : {}), /** How detailed: 0 High, 1 Medium, 2 Low (js/outLevel.js). Every part that can be drawn more simply is told here. It may be called at any moment. */ tier(k) { if (k === rank) return; rank = k; A.lvl.value = k; S.tier(k); only.near(REACH[k]); sea.tier(k); plants.setQuality(Q[k]); }, stops: ROOMS.coast.stops, land: floor, crew, tick, dim: down, end, warm: () => { const a = []; scene.traverse((q) => { if (q.isMesh) a.push(q); }); return a; },
            /** Something of theirs changed while they were out here: only a pet can. */
            dress(you) { if (crew) crew.dress(Object.assign({}, you, { sign: "" })); },
            /** What is underfoot at hall x, z, for the sound of a step: "wood" on the boardwalk and the decks, "stone" on the square, "sand" on the beach. */
            under(hx, hz) { const [x, z] = toSea(hx, hz); if ([PIER, REST].some((q) => Math.hypot(x - q.x, z - q.z) < q.r) ) return "wood"; if (Math.hypot(x, z) < HOME_R) return "stone"; for (const w of WALKS) for (let k = 0; k <= 40; k++) { const p = onWalk(w, k / 40); if (Math.hypot(x - p[0], z - p[1]) < WALK2 + 6) return "wood"; } return Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 10 ? "stone" : "sand"; },
            info: () => ({ lanterns: on.filter((b) => b >= 1).length, of: ARCHES.length, lit, isles: map.isles.length, pet: crew ? crew.info() : null }),
        };
    } catch (e) { end(); throw e; }
}
