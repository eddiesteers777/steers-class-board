/* ==========================================
   Anchor Board — the path to the lighthouse (Dec 23 2026, QUEUE 347): what is outside the door in the Arcade hall's left wall. A boardwalk over the water with a
   lookout halfway, My Path's own lighthouse at the end of it, and the islands of the student's class round it. Going in at the lighthouse opens My Path.

   js/hall3d.js loads this file the first time a student comes near that door, and walks, looks and draws out here with the hall's own code. The sky, the sea, the light,
   the lighthouse, the islands and the boardwalk are My Path's (js/path3d.js, js/pathIsles.js), so it looks like the same place, because it is. Where everything
   stands: js/coastMap.js. Nothing in here saves or fetches: the lamps a student has lit are handed in.

   openCoast(T, o) -> { scene, stops, land, dress(you), tick(dt, t, P, at), dim(k), warm() (meshes to load), info(), end() }
   o: { C (colors), calm, you ({ walk: { cls, lamps: { "7.4": 2 } }, pet, ... }), rest() (let the page breathe), ink(sheet) (paint a picture sheet a little at a time) }
   An island here says only how many of its lamps are lit: how a skill is going is My Path's to say, inside.
========================================== */
import * as G from "./shape3d.js?v=2";
import { geo } from "./kid3d.js?v=5";
import { flat, sheet, stand, halos } from "./hallKit.js?v=4";
import { air, lands, glowing, painted, heaven, water, LAMPS } from "./path3d.js?v=3";
import * as I from "./pathIsles.js?v=3";
import { onWalk, HOME_R, WALK_W } from "./pathMap.js?v=1";
import { AT, LONG, PIER, REST, WALKS, LANTERNS, LINE, longOf, along, sea as toSea, hall as toHall, shore, around } from "./coastMap.js?v=3";
import { ROOMS } from "./hallStops.js?v=5";
import { portal, HALF, HIGH } from "./hallDoors.js?v=3";
import { slab, bulb } from "./hallShapes.js?v=3";
import { makeCrew } from "./hallCrew.js?v=4";
const { rgb, tint, light, dark, mul, tube, lathe, ell, ring, surf, place, turned, merge, WORLD, TAU, D2R, smooth, clamp, mixN } = G;
const FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif', GOLD = rgb("#F2B33D"), WOOD = rgb("#9A6B45"), CREAM = rgb("#FFF1CF"), WARM = rgb("#FFC766");

/** The picture of the lighthouse's room, or null when it doesn't come soon: nobody waits at the door for it. */
const photo = () => new Promise((done) => { const m = new Image(), late = setTimeout(() => done(null), 2500); m.onload = () => { clearTimeout(late); done(m); }; m.onerror = () => { clearTimeout(late); done(null); }; m.src = new URL("../art/hall/lighthouse.webp?v=1", import.meta.url).href; });

/* The two below look the same as My Path's own (js/path3d.js), which keeps them to itself. */
/** Soft round lights lying on the water and the sand, n of them: set(i, x, z, how wide, color), then done(). */
function pools(T, n) {
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, -1, 0, -1, 1, 0, -1], 3)); g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 1, 2, 2, 1, 3]);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: "varying vec2 p;varying vec3 q;void main(){p=uv*2.-1.;q=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;varying vec3 q;void main(){float r=length(p);if(r>1.)discard;gl_FragColor=vec4(q*pow(1.-r,1.8),1.);\n#include <colorspace_fragment>\n}" });
    const x = new T.InstancedMesh(g, m, n); x.frustumCulled = false; x.renderOrder = -4; const M = new T.Matrix4(), c = new T.Color();
    return { x, set(i, px, pz, s, col) { M.makeScale(s, 1, s); M.setPosition(px, I.SEA + 2, pz); x.setMatrixAt(i, M); x.setColorAt(i, c.setRGB(...col)); }, done() { x.instanceMatrix.needsUpdate = true; x.instanceColor.needsUpdate = true; }, end() { g.dispose(); m.dispose(); x.dispose(); } };
}
/** The lighthouse's beam: two long soft wedges from its light room. Turn x round; m.uniforms.k is how bright. */
function ray(T) {
    const g = new T.BufferGeometry(), L = 2600, P = [], U = [], w = 330; for (const s of [1, -1]) for (const up of [0, 1]) { const a = up ? [0, 1] : [1, 0]; P.push(0, 0, 0, s * L, a[1] * w, a[0] * w, s * L, -a[1] * w, -a[0] * w); U.push(0, 0.5, 1, 0, 1, 1); } g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
    const m = new T.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: "varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;uniform float k;void main(){float e=1.-abs(p.y-.5)*2./max(p.x,.02);if(e<0.)discard;gl_FragColor=vec4(vec3(1.,.8,.45)*k*e*pow(1.-p.x,1.5),1.);\n#include <colorspace_fragment>\n}" }), x = new T.Mesh(g, m); x.position.y = 676; x.frustumCulled = false; x.renderOrder = 6;
    return { x, m, end() { g.dispose(); m.dispose(); } };
}

export async function openCoast(T, o) {
    const scene = new T.Scene(), world = new T.Group(), A = air(), matL = lands(A), matG = glowing(A), ends = [() => { matL.dispose(); matG.dispose(); }], { C, calm, rest } = o, walk = (o.you && o.you.walk) || {}, lampsOf = (c) => clamp(Math.round(+(walk.lamps || {})[c] || 0), 0, 3);
    let dead = false; const end = () => { if (dead) return; dead = true; ends.forEach((f) => { try { f(); } catch { /* already gone */ } }); };
    world.position.set(AT.x, 0, AT.z); world.rotation.y = -Math.PI / 2; scene.add(world);
    /** One shape on the lighthouse's own map. cull: leave it out when it isn't in view. */
    const add = (g, m, cull = false, at = null) => { const b = geo(T, g), x = new T.Mesh(b, m); if (cull) b.computeBoundingSphere(); x.frustumCulled = cull; if (at) x.position.set(at.x, 0, at.z); x.updateMatrix(); x.matrixAutoUpdate = false; world.add(x); ends.push(() => b.dispose()); return x; };
    try {
        const map = around(walk.cls) || { isles: [], walks: [], cats: [] }, land = [], glow = [], solid = [], lights = [], shines = [], put = (k, ...g) => (k === "glow" ? glow : land).push(...g), all = map.cats.flatMap((c) => c.codes), lit = all.reduce((n, c) => n + lampsOf(c), 0) / Math.max(1, all.length * 3);

        /* ---------- the lighthouse and its island: a bowl of light for each section, as in My Path, and a gold one by the way in ---------- */
        const home = I.lighthouse(HOME_R, [...map.cats.map((c) => ({ yaw: c.yaw, tint: c.tint, lit: c.codes.reduce((n, k) => n + lampsOf(k), 0) / (c.codes.length * 3) })), { yaw: 0, tint: "#F2B33D", lit: 1 }]); add(home.land, matL); add(home.glow, matG); solid.push(...home.solid); await rest();
        home.bowls.forEach((b, k) => { const c = rgb(map.cats[k] ? map.cats[k].tint : "#F2B33D"); shines.push([b[0], b[1], b[2], 60 + 100 * b[3], mul(c, 0.2 + 0.25 * b[3]), 27]); lights.push([b[0], 74, b[2], 0.25 + 0.6 * b[3]]); });
        lights.push([0, 74, -236, 0.36]); shines.push([0, 62, -178, 210, mul(WARM, 0.36)]);   // the light out of its open door
        // its way in, for somebody who walks right up to it: two columns under a little roof, steps, a lamp on each side, and the real room to be seen through it
        {
            const f = flat(), star8 = flat(), roof = rgb("#0F2C66"), white = rgb("#D3DAEC"), stone = tint(rgb("#6F7FA6"), CREAM, 0.42);
            for (const s of [1, -1]) {
                put("land", lathe([s * 60, 0, -206], [[15, 0], [15, 7], [12, 10], [10.4, 14], [9.4, 60], [9, 100], [12, 104], [14, 106], [14, 109.5]], (u, v) => (v < 0.24 || v > 0.62 ? GOLD : white), { nu: 20 })); solid.push([s * 60, -206, 15]);
                f.quad([s * 86, 118, -128], [s * 86, 118, -222], [0, 158, -222], [0, 158, -128], [dark(roof, 0.8), dark(roof, 0.8), light(roof, 0.12), light(roof, 0.12)], { out: [s * 40, 86, 0] }); f.quad([s * 86, 113, -128], [s * 86, 113, -222], [0, 153, -222], [0, 153, -128], dark(roof, 0.5), { out: [-s * 40, -86, 0] });
                put("land", tube([[s * 88, 116, -223], [0, 157, -223]], 3.4, GOLD, { nu: 6, nv: 1 }), tube([[s * 88, 116, -223], [s * 88, 116, -130]], 3, GOLD, { nu: 6, nv: 1 }));
                put("land", tube([[s * 60, 98, -216], [s * 60, 101, -224], [s * 60, 96, -228]], 1.4, GOLD, { nu: 5, nv: 4 }), lathe([s * 60, 91, -228], [[7, 0], [5, 4], [0, 6]], GOLD, { nu: 10 })); put("glow", ell([s * 60, 84, -228], [5.4, 7.4, 5.4], light(GOLD, 0.45), { nu: 10, nv: 7 })); shines.push([s * 60, 84, -230, 62, mul(WARM, 0.42), 10]);
            }
            f.quad([-82, 119, -219], [82, 119, -219], [0, 156, -219], [0, 156, -219], [white, white, white, white], { out: [0, 0, -1] }); f.box(-76, 109, -218, 76, 118, -128, [dark(GOLD, 0.6), GOLD]);
            for (const [d, y] of [[52, 6], [32, 12], [12, 18]]) f.box(-50 - d * 0.35, 0, -168 - d, 50 + d * 0.35, y, -120, [dark(stone, 0.7), stone]); put("land", f.done(), place(ring([0, 0, 0], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], 14, 1.5, GOLD, { nu: 6, nv: 22 }), [0, 133, -221]));
            for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8, l = i % 2 ? 6.4 : 11.6, p = (b, d) => [d * Math.sin(b), 133 + d * Math.cos(b), -219.4], tip = p(a, l), mid = [0, 133, -223]; for (const q of [1, -1]) star8.quad(mid, p(a + (q * TAU) / 16, 3.2), tip, tip, q > 0 ? GOLD : dark(GOLD, 0.62), { out: [0, 0, -1] }); } put("land", star8.done());
        }

        /* ---------- the way there: two boardwalks and two round decks, with a rope round each ---------- */
        for (const w of WALKS) { const q = I.boardwalk((k) => onWalk(w, k), longOf(w), WALK_W, true, "#FFD98A"); put("land", ...q.land); put("glow", ...q.glow); } await rest();
        const gaps = { rest: [], pier: [0] }; for (const w of WALKS) for (const [e, q] of [[w.a, REST], [w.b, REST], [w.b, PIER]]) if (Math.hypot(e[0] - q.x, e[1] - q.z) < q.r) gaps[q.cat].push(Math.atan2(e[0] - q.x, -(e[1] - q.z)));   // where a rope would be in the way
        for (const q of [PIER, REST]) {
            const d = I.deck(q.r, "#F2B33D"), a0 = Math.asin((WALK_W + 14) / q.r); put("land", ...d.land.map((g, i) => place(g, [q.x, i ? -5 : 0, q.z]))); put("glow", ...d.glow.map((g) => place(g, [q.x, 0, q.z])));
            const at = (a, r = q.r - 7) => [q.x + r * Math.sin(a), q.z - r * Math.cos(a)], G2 = gaps[q.cat].map((a) => [a, a === 0 ? 0.74 : a0]).sort((p, r) => p[0] - r[0]);
            G2.forEach(([a, w], i) => { const [b, v] = G2[(i + 1) % G2.length], from = a + w; let to = b - v; while (to < from) to += TAU; const n = Math.max(1, Math.round(((to - from) * q.r) / 62)); for (let k = 0; k <= n; k++) {
                const u = from + ((to - from) * k) / n, [x, z] = at(u); put("land", tube([[x, I.SEA - 14, z], [x, 34, z]], 4, dark(WOOD, 0.75), { nu: 6, nv: 1 }), ell([x, 35, z], [5, 3, 5], dark(WOOD, 1.1), { nu: 7, nv: 4 }));
                if (k < n) { const m = u + (to - from) / n / 2, [c, d2] = at(u + (to - from) / n), [e, f] = at(m); put("glow", tube([[x, 30, z], [e, 20, f], [c, 30, d2]], 1.5, tint(GOLD, CREAM, 0.3), { nu: 4, nv: 6, caps: false })); } } });
        }
        // the lookout: a bench, and a telescope pointed at the islands
        { const f = flat(), F = turned(WORLD, [0, 118, 0]), s = [REST.x + 50, 0, REST.z + 14], c = [dark(WOOD, 0.55), dark(WOOD, 1.05)]; f.box(-34, 17, -10, 34, 21, 10, c); f.box(-34, 25, -12, 34, 46, -9, c); for (const x of [-27, 27]) f.box(x - 2.5, 0, -10, x + 2.5, 44, 9, dark(WOOD, 0.6)); put("land", place(f.done(), s, F)); solid.push([s[0], s[2], 26]); }
        { const x = REST.x - 60, z = REST.z - 34, F = turned(WORLD, [-8, 214, 0]); put("land", lathe([x, 0, z], [[15, 0], [14, 3], [5, 7], [4, 48], [7, 52], [0, 54]], light(rgb("#16306E"), 0.14), { nu: 14 }), place(tube([[0, 0, -16], [0, 0, 22]], (t) => 6 + 3.4 * t, GOLD, { nu: 12, nv: 3 }), [x, 61, z], F), place(ring([0, 0, 22], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], 9.6, 1.4, dark(GOLD, 0.6), { nu: 5, nv: 16 }), [x, 61, z], F), ell([x, 55, z], [8, 5, 8], GOLD, { nu: 12, nv: 6 })); solid.push([x, z, 15]); }
        // the lanterns: each one lights as you come to it
        const glass = [], post = (x, z) => put("land", tube([[x, I.SEA - 14, z], [x, 84, z]], (t) => 4.6 - 1.4 * t, dark(WOOD, 0.8), { nu: 7, nv: 2, caps: false }), lathe([x, 82, z], [[0, 0], [9, 2], [10, 5], [8, 6]], GOLD, { nu: 10 }), lathe([x, 106, z], [[11, 0], [9, 4], [2, 10], [0, 14]], GOLD, { nu: 10 })); LANTERNS.forEach(({ x, z }) => { post(x, z); solid.push([x, z, 8]); glass.push(ell([x, 97, z], [7.6, 10.4, 7.6], [1, 1, 1], { nu: 14, nv: 9 })); for (let i = 0; i < 4; i++) { const a = (TAU * (i + 0.5)) / 4, s = Math.sin(a), c = Math.cos(a); put("land", tube([[x + 9.4 * s, 87, z + 9.4 * c], [x + 8.6 * s, 97, z + 8.6 * c], [x + 9.8 * s, 107, z + 9.8 * c]], 0.8, GOLD, { nu: 4, nv: 4, caps: false })); } });
        const gg = add(merge(glass), matG), gc = gg.geometry.attributes.color, nG = glass[0].p.length, OFF = tint(rgb("#16306E"), rgb("#DCE6F8"), 0.22), ON = rgb("#FFD27A"), lamp = Array.from({ length: nG / 3 }, (_, i) => 1 - Math.min(1, Math.abs(glass[0].p[i * 3 + 1] - 95) / 13));   // lamp: how near a point of the glass is to the flame
        await rest();

        /* ---------- the hall from outside: painted boards, round windows, stripes over the door, and its name in lights ---------- */
        const names = sheet(1024), sign = names.put(1000, 250, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#14387E"); q.addColorStop(1, "#081B45"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 176px " + FT; g.shadowColor = "#F2B33D"; for (const b of [54, 22]) { g.shadowBlur = b; g.fillStyle = "#F2B33D"; g.fillText("ARCADE", w / 2, h / 2 + 8); } g.shadowBlur = 0; g.fillStyle = "#FFF3D6"; g.fillText("ARCADE", w / 2, h / 2 + 8); }),
            way = names.put(500, 154, (g, w, h) => { g.fillStyle = "#0B2150"; g.fillRect(0, 0, w, h); g.fillStyle = "#F2B33D"; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h); g.fillStyle = "#F4F7FB"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 84px " + FT; g.fillText("My Path", w / 2, h / 2 + 4); }),
            room = await photo(), inside = names.put(420, 610, (g, w, h) => {   // the room My Path opens in, as it really is (tools/hub/hall/roompic.mjs takes the picture); warm light until it can be had
                const q = g.createRadialGradient(w * 0.5, h * 0.36, 10, w * 0.5, h * 0.42, h * 0.62); [[0, "#FFF6D8"], [0.25, "#C99A62"], [0.6, "#2A3566"], [1, "#0B1A47"]].forEach(([o, c]) => q.addColorStop(o, c)); g.fillStyle = q; g.fillRect(0, 0, w, h); if (room) g.drawImage(room, 0, 0, w, h);
            }), faces = [];
        { const d = surf(16, 8, (u, v) => [(u - 0.5) * 66, 4 + v * (74 + 22 * Math.cos((u - 0.5) * 3)), 15.4], [1, 1, 1], { round: false, flip: false, keep: "all" }); for (let i = 0; i < d.t.length / 2; i++) { d.t[i * 2] = inside.u0 + (inside.u1 - inside.u0) * (d.p[i * 3] / 66 + 0.5); d.t[i * 2 + 1] = inside.v0 + ((inside.v1 - inside.v0) * (d.p[i * 3 + 1] - 4)) / 96; } faces.push(place(d, [0, 2, -146], turned(WORLD, [0, 180, 0]))); }
        {
            const K = stand({ x: 0, z: -LONG }, 0, { put: (k, q) => put(k === "glow" ? "glow" : "land", q), signs: faces, lit: faces }), W = 430, H = 262, wall = tint(C.nv, C.bl, 0.55), deep = tint(C.nv, C.bl, 0.2), trim = tint(C.bl, C.lt, 0.35), f = flat(); let r = 5; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
            const board = (x0, x1, y0, y1, c) => f.quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], [dark(c, 0.62), dark(c, 0.62), c, c], { out: [0, 0, 1] });
            for (let y = 0; y < H; y += 17.47) { const y1 = Math.min(H, y + 17.47), c = () => mul(wall, 0.86 + 0.28 * rnd()), cut = y < HIGH - 1; if (cut) { for (const s of [1, -1]) for (const [a, b] of [[HALF, 240], [240, W]]) board(s > 0 ? a : -b, s > 0 ? b : -a, y, Math.min(y1, y + 17.47), c()); if (y1 > HIGH) board(-HALF, HALF, HIGH, y1, c()); } else for (const [a, b] of [[-W, -215], [-215, 0], [0, 215], [215, W]]) board(a, b, y, y1, c()); }
            f.box(-W - 8, -90, -300, W + 8, 0, -0.2, [dark(deep, 0.3), dark(deep, 0.9)]); for (const s of [1, -1]) { f.box(Math.min(s * HALF, s * (W + 14)), 0, 0, Math.max(s * HALF, s * (W + 14)), 12, 8, [deep, trim]); f.box(Math.min(s * (W - 10), s * (W + 8)), 0, -300, Math.max(s * (W - 10), s * (W + 8)), H, 6, [dark(wall, 0.4), dark(wall, 0.95)]); for (const x of [214]) f.box(Math.min(s * (x - 7), s * (x + 7)), 0, 0, Math.max(s * (x - 7), s * (x + 7)), H, 5, [dark(trim, 0.4), dark(trim, 0.85)]); }
            f.box(-W - 16, H, -300, W + 16, H + 13, 14, [deep, trim]); f.box(-250, H + 13, -300, 250, H + 40, 6, [dark(wall, 0.7), wall]); f.box(-256, H + 40, -300, 256, H + 47, 11, trim); f.box(-172, H + 47, -40, 172, H + 172, 3, [dark(wall, 0.6), wall]); f.box(-180, H + 172, -46, 180, H + 182, 10, trim);
            K.put("land", f.done()); K.put("glow", tube([[-W - 14, H + 6, 15], [W + 14, H + 6, 15]], 1.4, GOLD, { nu: 5, nv: 1 })); K.pic(sign, [0, H + 109, 6], 316, 79); K.put("land", slab(328, 92, 4, 8, mul(deep, 0.7), 0.8, 3), [0, H + 109, 1]);
            for (let i = 0; i < 26; i++) for (const s of [1, -1]) K.put("glow", bulb([-160 + (320 * i) / 25, H + 109 + s * 50, 5], 3, i % 2 ? WARM : CREAM)); for (let i = 1; i < 8; i++) for (const s of [1, -1]) K.put("glow", bulb([s * 168, H + 59 + (100 * i) / 8, 5], 3, i % 2 ? WARM : CREAM));
            for (const s of [1, -1]) for (const x of [146, 318]) { const O = [[1, 0, 0], [0, 0, 1], [0, -1, 0]]; K.put("glow", surf(20, 3, (u, v) => [s * x + 33 * v * Math.sin(u * TAU), 122 + 33 * v * Math.cos(u * TAU), 3], (u, v, p) => tint(rgb("#FFDFA0"), rgb("#C9702A"), clamp(Math.hypot(p[0] - s * x, p[1] - 112) / 46, 0, 1)), { round: false, flip: false })); K.put("land", ring([s * x, 122, 4], O, 34, 4.4, GOLD, { nu: 7, nv: 30 }), [0, 0, 0]); const g = flat(); g.box(s * x - 1.4, 89, 3, s * x + 1.4, 155, 5.4, dark(GOLD, 0.7)); g.box(s * x - 33, 120.6, 3, s * x + 33, 123.4, 5.4, dark(GOLD, 0.7)); K.put("land", g.done()); shines.push([s * x, 122, 10 - LONG, 120, mul(WARM, 0.2)]); }
            portal(K, "land", HALF, HIGH, [[0, 0], [0, 7], [3, 9], [12, 9], [15, 6], [15, 0]], (x, y) => mul(GOLD, 0.45 + 0.5 * smooth(y / 120)));
            const n = 12, w = 2 * (HALF + 26); for (let i = 0; i < n; i++) { const a = -w / 2 + (w * i) / n, b = a + w / n, c = i % 2 ? CREAM : rgb("#E0632F"), P = [[HIGH + 54, 3], [HIGH + 34, 30], [HIGH + 17, 52], [HIGH + 6, 52]]; for (let k = 0; k < 3; k++) { const g = flat(), [y0, z0] = P[k], [y1, z1] = P[k + 1], q = mul(c, k === 2 ? 0.75 : 0.95); g.quad([a, y1, z1], [b, y1, z1], [b, y0, z0], [a, y0, z0], q, { out: [0, z1 - z0 || 0.01, y0 - y1] }); g.quad([a, y1, z1], [b, y1, z1], [b, y0, z0], [a, y0, z0], mul(c, 0.34), { out: [0, -(z1 - z0) || -0.01, -(y0 - y1)] }); K.put("land", g.done()); } }
            lights.push([0, 128, 46 - LONG, 0.8]); shines.push([0, H + 109, 30 - LONG, 460, mul(GOLD, 0.16)]);
            // two tall posts on the landing, and lights strung from them to the hall and out over the boardwalk
            for (const s of [1, -1]) { const x = s * 84, z = PIER.z + 72, q = [[s * 214, 232, 8 - LONG], [x, 168, z]], up = (a, b, sag, m) => { const L = (t) => [mixN(a[0], b[0], t), mixN(a[1], b[1], t) - sag * 4 * t * (1 - t), mixN(a[2], b[2], t)]; put("land", tube(L, 0.7, dark(WOOD, 0.4), { nu: 3, nv: 14, caps: false })); for (let i = 1; i < m; i++) { const p = L(i / m); put("glow", ell([p[0], p[1] - 4, p[2]], [3, 4, 3], i % 2 ? WARM : CREAM, { nu: 6, nv: 5 })); } };
                put("land", tube([[x, I.SEA - 14, z], [x, 170, z]], (t) => 5 - 1.6 * t, dark(WOOD, 0.8), { nu: 8, nv: 2 }), ell([x, 172, z], [6, 6, 6], GOLD, { nu: 9, nv: 7 })); solid.push([x, z, 8]); up(q[0], q[1], 34, 9); if (s > 0) up([x, 166, z], [-x, 166, z], 16, 9); }
        }
        // the gateway onto the lighthouse's island, with its name: the one My Path hangs over each of its own boardwalks
        { const w = WALKS[0], at = 96 / longOf(w), p = onWalk(w, at), q = onWalk(w, at + 0.01), F = turned(WORLD, [0, Math.atan2(q[0] - p[0], q[1] - p[1]) / D2R, 0]), g = I.gate(way, WALK_W, "#F2B33D"); land.push(...g.land.map((x) => place(x, [p[0], 0, p[1]], F))); glow.push(...g.glow.map((x) => place(x, [p[0], 0, p[1]], F))); faces.push(place(g.face, [p[0], 0, p[1]], F)); g.lamps.forEach(([x, y, z]) => { const v = G.at([p[0], 0, p[1]], F, x, y, z); shines.push([v[0], v[1], v[2], 60, mul(GOLD, 0.4), 12]); }); }
        await o.ink(names); const matS = painted(A, names.tex()); ends.push(() => { names.end(); matS.dispose(); }); add(merge(faces), matS); add(merge(land), matL); add(merge(glow), matG); await rest();

        /* ---------- the islands: the near ones in full, the rest as low shapes far off ---------- */
        const far = [], farG = [], mills = [];
        for (const i of map.isles) {
            const n = lampsOf(i.code);
            if (i.near) { const q = I.isle({ r: i.r, kind: i.kind, st: n ? "developing" : "notyet", lamps: n, tint: i.tint, seed: map.key + i.code, walks: i.walks.length ? i.walks : [Math.atan2(-i.x, -i.z)] }); add(q.land, matL, true, i); if (q.glow) add(q.glow, matG, true, i); if (q.mill) mills.push([i, q.mill]); q.lamps.forEach(([x, y, z, on]) => { if (on) shines.push([i.x + x, y, i.z + z, 130, mul(WARM, 0.6)]); }); await rest(); }
            else {
                const top = n ? rgb("#4A9A5A") : rgb("#B9A67F"), c = rgb(i.tint), a0 = i.x * 0.013; far.push(lathe([i.x, 0, i.z], [[i.r * 1.1, -60], [i.r * 1.03, -10], [i.r * 0.95, -1], [i.r * 0.6, 3], [0, 5]], (u, v) => (v < 0.3 ? rgb("#4D5B85") : top), { nu: 18 }), lathe([i.x, 0, i.z - 60], [[52, 0], [44, 60], [22, 118], [0, 132]], (u, v) => tint(dark(c, 0.45), c, v), { nu: 9 }));
                for (let k = 0; k < 4; k++) { const a = a0 + k * 1.7, x = i.x + Math.sin(a) * i.r * 0.66, z = i.z + Math.cos(a) * i.r * 0.66; far.push(lathe([x, 0, z], [[26, 22], [16, 60], [0, 92]], (u, v) => tint(rgb("#1F5F47"), rgb("#4DB36E"), v), { nu: 7 })); }
                for (let k = 0; k < n; k++) { farG.push(ell([i.x + (k - 1) * 26, 96, i.z], [10, 12, 10], light(GOLD, 0.45), { nu: 7, nv: 5 })); shines.push([i.x + (k - 1) * 26, 96, i.z, 150, mul(WARM, 0.55)]); }
            }
            if (n) lights.push([i.x, 104, i.z, 0.45 + 0.3 * n]);
        }
        for (const w of map.walks) { const long = longOf(w); if (w.near) { const q = I.boardwalk((k) => onWalk(w, k), long, WALK_W, false, "#FFFFFF"); far.push(...q.land); } else { const f = flat(); for (let k = 0; k < 6; k++) { const p = onWalk(w, k / 6), q = onWalk(w, (k + 1) / 6), l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (-(q[1] - p[1]) / l) * WALK_W, z = ((q[0] - p[0]) / l) * WALK_W; f.quad([p[0] - x, 0, p[1] - z], [p[0] + x, 0, p[1] + z], [q[0] + x, 0, q[1] + z], [q[0] - x, 0, q[1] - z], dark(WOOD, 0.8), { out: [0, 1, 0] }); } far.push(f.done()); } }
        if (far.length) add(merge(far), matL); if (farG.length) add(merge(farG), matG); await rest();
        const sg = mills.length ? geo(T, I.sails("#7FC4FF")) : null; if (sg) ends.push(() => sg.dispose()); const sails = mills.map(([i, m]) => { const x = new T.Mesh(sg, matL); x.position.set(i.x + m[0], m[1], i.z + m[2]); x.rotation.set(0, m[3], 0, "YXZ"); world.add(x); return { x, k: lampsOf(i.code) }; });

        /* ---------- a rowboat tied up by the landing ---------- */
        const boat = (() => { const L = 52, half = (t) => 17 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), 2.4)), 0.7) + 0.4, hull = surf(16, 8, (u, v) => { const z = (u - 0.5) * 2 * L, a = (v - 0.5) * Math.PI, w = half(u); return [Math.sin(a) * w, 9 - Math.cos(a) * 17 + 9 * Math.pow(Math.abs(2 * u - 1), 2.2), z]; }, (u, v) => (Math.abs(v - 0.5) > 0.4 ? CREAM : tint(rgb("#D8492F"), rgb("#7A2114"), 1 - Math.abs(v - 0.5) * 2)), { round: false }), inside = surf(16, 8, (u, v) => { const z = (u - 0.5) * 2 * (L - 2), a = (v - 0.5) * Math.PI, w = half(u) * 0.9; return [Math.sin(a) * w, 9 - Math.cos(a) * 13.5 + 9 * Math.pow(Math.abs(2 * u - 1), 2.2), z]; }, dark(WOOD, 0.8), { round: false }), f = flat();
            const flip = (q) => { const i = q.i.slice(), n = q.n.map((x) => -x); for (let k = 0; k < i.length; k += 3) { const a = i[k]; i[k] = i[k + 1]; i[k + 1] = a; } return { ...q, i, n }; }; for (const z of [-20, 12]) f.box(-16, 3, z - 5, 16, 5.4, z + 5, WOOD); const x = new T.Mesh(geo(T, merge([hull, flip(hull), inside, flip(inside), f.done(), tube([[-9, 7, -40], [10, 8, 30]], 1.5, CREAM, { nu: 5, nv: 2 }), ell([12, 8.4, 38], [4.4, 1.2, 11], CREAM, { nu: 8, nv: 5 })])), matL); x.frustumCulled = false; world.add(x); ends.push(() => x.geometry.dispose()); return x; })(), berth = [PIER.x + 168, PIER.z + 84];

        /* ---------- the sky and the sea. A little morning comes up behind the lighthouse with every lamp that is lit ---------- */
        const sky = heaven(), sea = water(A), dawn = 0.2 + 0.62 * lit, edge = sky.set(dawn); sky.x.rotation.y = Math.PI / 2; scene.add(sky.x, sea.x); ends.push(sky.end, sea.end); A.fogC.value.setRGB(...edge); sea.u.far.value.setRGB(...edge); sea.u.near.value.setRGB(...G.lerp(rgb("#0D2658"), rgb("#28599C"), 0.15 + dawn * 0.7)); A.fogA.value = 1700; A.fogB.value = 6400;
        const pool = pools(T, map.isles.length + LANTERNS.length + 3); { let k = 0; const p = (x, z, r, c) => pool.set(k++, x, z, r, c); p(0, 0, HOME_R * 2.1, mul(GOLD, 0.2 + 0.3 * dawn)); p(0, 20 - LONG, 620, mul(WARM, 0.16)); p(REST.x, REST.z, 250, mul(WARM, 0.1)); map.isles.forEach((i) => p(i.x, i.z, i.r * 2.1, mul(rgb(i.tint), 0.05 + 0.13 * lampsOf(i.code)))); LANTERNS.forEach((l) => p(l.x, l.z, 0.01, [0, 0, 0])); pool.done(); } world.add(pool.x); ends.push(pool.end); const pool0 = map.isles.length + 3;
        const beam = ray(T); world.add(beam.x); ends.push(beam.end); beam.m.uniforms.k.value = 0.34;
        const star = (() => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([0, 0, 0, 620, 7, 0, 620, -7, 0], 3)); g.setAttribute("color", new T.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 1, 1], 3)); g.setIndex([0, 2, 1, 0, 1, 2]); const m = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }), x = new T.Mesh(g, m); x.visible = false; x.frustumCulled = false; x.renderOrder = -7; scene.add(x); ends.push(() => { g.dispose(); m.dispose(); }); return { x, m, at: 14, k: 9 }; })();
        const shine = halos(shines.length + LANTERNS.length + 1); world.add(shine.x); ends.push(shine.end); const S0 = shines.length;
        // the light on everything: from low on the lighthouse's left, warmer the more is lit. dim(k): how far it is down, for the walk in at the door
        const base = { sun: mul(G.lerp(rgb("#C3D4FF"), rgb("#FFC890"), clamp(0.35 + dawn, 0, 1)), 0.75 + 0.55 * dawn), sky: mul(G.lerp(rgb("#9FBDF8"), rgb("#D9DCF5"), dawn), 0.66 + 0.25 * dawn), low: mul(G.lerp(rgb("#4F68AE"), rgb("#A98BB0"), dawn), 0.5) }, down = (k) => { A.sunC.value.setRGB(...mul(base.sun, 1 - 0.5 * k)); A.skyC.value.setRGB(...mul(base.sky, 1 - 0.5 * k)); A.lowC.value.setRGB(...mul(base.low, 1 - 0.5 * k)); }; down(0); A.sunD.value.set(...G.unit([220, 330, -300]));

        /* ---------- the student's pet comes along (or the small light that leads those who have none): the hall's own, one at a time (js/hallCrew.js) ---------- */
        const key = new T.DirectionalLight("#DCE6FF", 1.5), fill = new T.HemisphereLight("#C9D8FF", "#5A5C90", 1.7); key.position.set(220, 330, -300); scene.add(key, fill);
        const floor = shore(solid), crew = o.you ? makeCrew(T, { scene, calm, land: floor, home: { x: toHall(0, PIER.z + 60)[0], z: AT.z }, C }) : null; if (crew) { ends.push(() => crew.end()); crew.shine(false); crew.dress(Object.assign({}, o.you, { sign: "" })); }

        /* ---------- one moment ---------- */
        const bulbs = LANTERNS.map(() => 0); let seenK = "", was = -1, next = 0;
        /** The few lights nearest the student are real: they fall on what is round them. */
        const near = (x, z) => { const l = [...LANTERNS.map((q, i) => [q.x, 94, q.z, 0.62 * bulbs[i]]).filter((q) => q[3] > 0.01), ...lights].map((q) => [...q, Math.hypot(q[0] - x, q[2] - z)]).sort((a, b) => a[4] - b[4]); for (let i = 0; i < LAMPS; i++) { const q = l[i]; if (q) { const [a, b] = toHall(q[0], q[2]); A.lampP.value[i].set(a, q[1], b); A.lampK.value[i] = q[3]; } else A.lampK.value[i] = 0; } };
        /** The soft lights in the air, seen from here. Right beside one it steps back, so it never washes the view out; a lantern's is a little nearer than its glass, so the glass shines too. */
        const near2 = (x, y, z) => { const one = (i, a, b, c, s, v, off = 0) => { const d = Math.hypot(a - x, b - y, c - z) || 1, k = clamp((d - 30) / (s * 1.5), 0.1, 1), o = Math.min(off, d * 0.5) / d; shine.put(i, a + (x - a) * o, b + (y - b) * o, c + (z - c) * o, s * (0.35 + 0.65 * k), k < 1 ? mul(v, k) : v); }; shines.forEach(([a, b, c, s, v, o], i) => one(i, a, b, c, s, v, o || 0)); LANTERNS.forEach((q, i) => { const b = bulbs[i], e = b * (1 + 0.5 * Math.sin(Math.min(1, b) * Math.PI)); one(S0 + i, q.x, 96, q.z, 120 * e + 0.01, mul(WARM, 0.46 * e), 13); }); one(S0 + LANTERNS.length, 0, 676, 0, 760, mul(WARM, 0.62)); };
        function tick(dt, t, P, at) {
            const [x, z] = toSea(P.x, P.z), s = at.here ? along(x, z) : 0; was = Math.max(was, s); next -= dt;
            LANTERNS.forEach((q, i) => { const to = calm || was > q.s - 205 ? 1 : 0; if (bulbs[i] !== to) bulbs[i] = calm ? 1 : Math.min(1, bulbs[i] + dt / 0.55); }); const k = bulbs.map((b) => b.toFixed(2)).join();
            if (k !== seenK) { seenK = k; LANTERNS.forEach((q, i) => { const b = bulbs[i], e = b * (1 + 0.5 * Math.sin(Math.min(1, b) * Math.PI)), c = G.lerp(OFF, ON, Math.min(1, e)); for (let a = 0; a < nG / 3; a++) gc.array.set(mul(tint(c, CREAM, 0.7 * e * lamp[a] * lamp[a]), 0.72 + 0.3 * lamp[a]), i * nG + a * 3); pool.set(pool0 + i, q.x, q.z, 190 * b + 0.01, mul(WARM, 0.22 * b)); }); gc.needsUpdate = true; pool.done(); next = 0; }
            if (next <= 0) { next = 0.12; near(x, z); }
            const y = calm ? 0 : t; near2(x, P.y, z); shine.done(); beam.x.rotation.y = calm ? 0.5 : t * 0.22; sails.forEach((q, i) => { q.x.rotation.z = calm ? 0.4 : t * (0.35 + 0.25 * q.k) + i; });
            boat.position.set(berth[0], I.SEA + 3 + 2.4 * Math.sin(y * 0.9), berth[1]); boat.rotation.set(0.03 * Math.sin(y * 0.7), 0.5 + 0.05 * Math.sin(y * 0.31), 0.05 * Math.sin(y * 1.1)); sea.u.t.value = y; sea.u.eye.value.set(P.x, P.y, P.z); sky.x.position.set(P.x, 0, P.z);
            if (!calm) { star.at -= dt; if (star.at <= 0) { star.at = 22 + 26 * Math.random(); star.k = 0; const a = Math.PI / 2 + (Math.random() - 0.5) * 1.3; star.d = [-Math.sin(a) * 7600, 3300 + 1500 * Math.random(), -Math.cos(a) * 7600]; star.x.rotation.set(0, Math.PI / 2 - 0.2, -0.5 - 0.3 * Math.random()); } star.k += dt / 0.9; star.x.visible = star.k < 1; if (star.x.visible) { const u = star.k * 1700; star.x.position.set(P.x + star.d[0], star.d[1] - u * 0.45, P.z + star.d[2] + u); star.m.opacity = 0.9 * Math.sin(Math.PI * star.k); } }
            if (crew) crew.step(dt, t, P, at.aspect, !at.here || !!at.inside || !!at.dock, { on: false, k: 0, len: 0, at: null }, null);
        }
        world.updateMatrixWorld(true);
        return {
            scene, stops: ROOMS.coast.stops, land: floor, crew, tick, dim: down, end, warm: () => { const a = []; scene.traverse((q) => { if (q.isMesh) a.push(q); }); return a; },
            /** Something of theirs changed while they were out here: only a pet can. */
            dress(you) { if (crew) crew.dress(Object.assign({}, you, { sign: "" })); },
            info: () => ({ lanterns: bulbs.filter((b) => b >= 1).length, of: LANTERNS.length, lit, isles: map.isles.length, pet: crew ? crew.info() : null }),
        };
    } catch (e) { end(); throw e; }
}
