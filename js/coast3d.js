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
import { air, lands, glowing, painted, heaven, LAMPS } from "./path3d.js?v=3";
import * as I from "./pathIsles.js?v=3";
import { onWalk, HOME_R, WALK_W } from "./pathMap.js?v=1";
import { AT, LONG, PIER, REST, PLAZA, WALKS, ARCHES, GATE, WALK2, HALLBOX, WARDBOX, longOf, along, landD, sea as toSea, hall as toHall, shore, around } from "./coastMap.js?v=5";
import { island, building, windy } from "./coastLand.js?v=2";
import { makeSea } from "./seaWater.js?v=1";
import { makeLife } from "./coastLife.js?v=2";
import { ROOMS } from "./hallStops.js?v=5";
import { portal, HALF, HIGH } from "./hallDoors.js?v=3";
import { slab, bulb } from "./hallShapes.js?v=3";
import { makeCrew } from "./hallCrew.js?v=4";
const { rgb, tint, light, dark, mul, tube, lathe, ell, ring, surf, place, turned, merge, WORLD, TAU, D2R, smooth, clamp, mixN } = G;
const BERTH = [PIER.x + 170, PIER.z + 90];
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
    const scene = new T.Scene(), world = new T.Group(), A = air(), matL = lands(A), matG = glowing(A), ends = [() => { matL.dispose(); matG.dispose(); }], stood = [], { C, calm, rest } = o, walk = (o.you && o.you.walk) || {}, lampsOf = (c) => clamp(Math.round(+(walk.lamps || {})[c] || 0), 0, 3);
    let dead = false; const end = () => { if (dead) return; dead = true; ends.forEach((f) => { try { f(); } catch { /* already gone */ } }); };
    world.position.set(AT.x, 0, AT.z); world.rotation.y = -Math.PI / 2; scene.add(world);
    /** One shape on the lighthouse's own map. cull: leave it out when it isn't in view. */
    const add = (g, m, cull = false, at = null) => { if (m === matL) stood.push([g, at ? at.x : 0, at ? at.z : 0]); const b = geo(T, g), x = new T.Mesh(b, m); if (cull) b.computeBoundingSphere(); x.frustumCulled = cull; if (at) x.position.set(at.x, 0, at.z); x.updateMatrix(); x.matrixAutoUpdate = false; world.add(x); ends.push(() => b.dispose()); return x; };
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

        /* ---------- pictures: the hall's name, the Wardrobe's, the shop window, the gateways' names, and the room My Path opens in ---------- */
        const names = sheet(1536), sign = names.put(1000, 250, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#14387E"); q.addColorStop(1, "#081B45"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 176px " + FT; g.shadowColor = "#F2B33D"; for (const b of [54, 22]) { g.shadowBlur = b; g.fillStyle = "#F2B33D"; g.fillText("ARCADE", w / 2, h / 2 + 8); } g.shadowBlur = 0; g.fillStyle = "#FFF3D6"; g.fillText("ARCADE", w / 2, h / 2 + 8); }),
            way = names.put(500, 154, (g, w, h) => { g.fillStyle = "#0B2150"; g.fillRect(0, 0, w, h); g.fillStyle = "#F2B33D"; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h); g.fillStyle = "#F4F7FB"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 84px " + FT; g.fillText("My Path", w / 2, h / 2 + 4); }),
            room = await photo(), inside = names.put(420, 610, (g, w, h) => {   // the room My Path opens in, as it really is (tools/hub/hall/roompic.mjs takes the picture); warm light until it can be had
                const q = g.createRadialGradient(w * 0.5, h * 0.36, 10, w * 0.5, h * 0.42, h * 0.62); [[0, "#FFF6D8"], [0.25, "#C99A62"], [0.6, "#2A3566"], [1, "#0B1A47"]].forEach(([o, c]) => q.addColorStop(o, c)); g.fillStyle = q; g.fillRect(0, 0, w, h); if (room) g.drawImage(room, 0, 0, w, h);
            }),
            ward = names.put(600, 126, (g, w, h) => { g.fillStyle = "#2C1C52"; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 92px " + FT; g.shadowColor = "#A98BFF"; for (const b of [34, 14]) { g.shadowBlur = b; g.fillStyle = "#C9B6FF"; g.fillText("WARDROBE", w / 2, h / 2 + 6); } g.shadowBlur = 0; g.fillStyle = "#F6F0FF"; g.fillText("WARDROBE", w / 2, h / 2 + 6); }),
            shop = names.put(344, 292, (g, w, h) => {   // the Wardrobe's window: warm light, a rail of clothes, a stand with a hat and a jacket, a mirror. Nobody in particular
                const q = g.createRadialGradient(w * 0.5, h * 0.3, 8, w * 0.5, h * 0.5, w * 0.75); q.addColorStop(0, "#FFE7B8"); q.addColorStop(0.45, "#E6A869"); q.addColorStop(1, "#5B3A7A"); g.fillStyle = q; g.fillRect(0, 0, w, h);
                g.fillStyle = "rgba(60,30,90,.35)"; g.fillRect(0, h * 0.82, w, h * 0.18); g.strokeStyle = "#7A5530"; g.lineWidth = 5; g.beginPath(); g.moveTo(w * 0.04, h * 0.2); g.lineTo(w * 0.5, h * 0.2); g.stroke();
                ["#FF8FB8", "#7FC4FF", "#46D08A", "#F2B33D", "#A98BFF", "#FF6B5E"].forEach((c, i) => { const x = w * 0.07 + i * w * 0.07; g.fillStyle = c; g.beginPath(); g.moveTo(x - 14, h * 0.27); g.lineTo(x + 14, h * 0.27); g.lineTo(x + 17, h * 0.62); g.lineTo(x - 17, h * 0.62); g.closePath(); g.fill(); g.strokeStyle = "#5A3A20"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, h * 0.2); g.lineTo(x, h * 0.27); g.stroke(); });
                const mx = w * 0.72; g.fillStyle = "#3A2560"; g.fillRect(mx - 3, h * 0.55, 6, h * 0.28); g.fillRect(mx - 26, h * 0.82, 52, 6); g.fillStyle = "#4C94FF"; g.beginPath(); g.moveTo(mx - 30, h * 0.3); g.lineTo(mx + 30, h * 0.3); g.lineTo(mx + 24, h * 0.58); g.lineTo(mx - 24, h * 0.58); g.closePath(); g.fill(); g.fillStyle = "#F2B33D"; g.fillRect(mx - 30, h * 0.3, 60, 8); g.beginPath(); g.ellipse(mx, h * 0.2, 18, 14, 0, 0, Math.PI * 2); g.fillStyle = "#E8D6C0"; g.fill(); g.fillStyle = "#081B45"; g.fillRect(mx - 26, h * 0.12, 52, 7); g.fillRect(mx - 16, h * 0.02, 32, h * 0.11);
                g.fillStyle = "rgba(255,255,255,.18)"; g.beginPath(); g.moveTo(w * 0.1, 0); g.lineTo(w * 0.3, 0); g.lineTo(w * 0.05, h); g.lineTo(0, h); g.closePath(); g.fill();
            }),
            path = names.put(640, 140, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#14387E"); q.addColorStop(1, "#081B45"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 70px " + FT; g.shadowColor = "#F2B33D"; g.shadowBlur = 18; g.fillStyle = "#FFE2A0"; g.fillText("To the Lighthouse", w / 2, h / 2 + 4); g.shadowBlur = 0; g.fillStyle = "#FFF6E0"; g.fillText("To the Lighthouse", w / 2, h / 2 + 4); }),
            back = names.put(640, 140, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#14387E"); q.addColorStop(1, "#081B45"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 70px " + FT; g.shadowColor = "#F2B33D"; g.shadowBlur = 18; g.fillStyle = "#FFE2A0"; g.fillText("Back to the Arcade", w / 2, h / 2 + 4); g.shadowBlur = 0; g.fillStyle = "#FFF6E0"; g.fillText("Back to the Arcade", w / 2, h / 2 + 4); }),
            faces = [];
        { const d = surf(16, 8, (u, v) => [(u - 0.5) * 66, 4 + v * (74 + 22 * Math.cos((u - 0.5) * 3)), 15.4], [1, 1, 1], { round: false, flip: false, keep: "all" }); for (let i = 0; i < d.t.length / 2; i++) { d.t[i * 2] = inside.u0 + (inside.u1 - inside.u0) * (d.p[i * 3] / 66 + 0.5); d.t[i * 2 + 1] = inside.v0 + ((inside.v1 - inside.v0) * (d.p[i * 3 + 1] - 4)) / 96; } faces.push(place(d, [0, 2, -146], turned(WORLD, [0, 180, 0]))); }
        /* ---------- the Arcade's island: the ground, the square, rocks, trees, the two buildings (js/coastLand.js) ---------- */
        const isle = island(), trees = [], flags = [];
        land.push(...isle.land); glow.push(...isle.glow); trees.push(...isle.trees); flags.push(...isle.flags); solid.push(...isle.solid); lights.push(...isle.lights); shines.push(...isle.shines); await rest();
        const own = { land: [], glow: [], faces: [] }, K = stand({ x: 0, z: -LONG }, 0, { put: (k, q) => own[k === "glow" ? "glow" : "land"].push(q), signs: own.faces, lit: own.faces }); building(K, { C, uv: { sign, ward, shop }, shines, lights, solid }); await rest();   // own: the two buildings, kept apart, since from inside the hall they can never be seen
        // lights strung from the hall over the door out to two tall posts at the front of the square, either side of the way to the landing
        { const toPier = Math.atan2(PIER.x - PLAZA.x, PIER.z - PLAZA.z), ends = [1, -1].map((s) => { const a = toPier + s * 0.5, r = PLAZA.r + 22; return [PLAZA.x + r * Math.sin(a), PLAZA.z + r * Math.cos(a)]; });
            const up = (a, b, sag, m) => { const Lf = (t) => [mixN(a[0], b[0], t), mixN(a[1], b[1], t) - sag * 4 * t * (1 - t), mixN(a[2], b[2], t)]; put("land", tube(Lf, 0.7, dark(WOOD, 0.4), { nu: 3, nv: 14, caps: false })); for (let i = 1; i < m; i++) { const p = Lf(i / m); put("glow", ell([p[0], p[1] - 4, p[2]], [3, 4, 3], i % 2 ? WARM : CREAM, { nu: 6, nv: 4 })); } };
            ends.forEach(([x, z], i) => { put("land", tube([[x, 0, z], [x, 190, z]], (t) => 5.4 - 1.8 * t, dark(WOOD, 0.8), { nu: 8, nv: 2 }), ell([x, 192, z], [6, 6, 6], GOLD, { nu: 9, nv: 7 }), lathe([x, 18, z], [[11, 0], [11, 5], [7, 9]], rgb("#8D9CC0"), { nu: 10 })); solid.push([x, z, 9]); up([i ? -120 : 120, 232, 8 - LONG], [x, 186, z], 34, 11); up([0, 300, 8 - LONG], [x, 186, z], 40, 13); });
            up([ends[0][0], 186, ends[0][1]], [ends[1][0], 186, ends[1][1]], 18, 11); }

        /* ---------- the boardwalk: wider than My Path's, on pilings, a handrail on each side with a rope of light under it, two round decks with a rope round the part over the water ---------- */
        /** A rope between two points, hanging sag lower in the middle. */
        const sag = (a, b, d) => (t) => [mixN(a[0], b[0], t), mixN(a[1], b[1], t) - d * 4 * t * (1 - t), mixN(a[2], b[2], t)];
        const grand = (w) => {   // planks across the way, a beam under each edge, a post every so often with a rail on top, a lit rope between; open where it runs past the lookout
            const way = [[0, 0]]; { let p = onWalk(w, 0), l = 0; for (let i = 1; i <= 160; i++) { const q = onWalk(w, i / 160); l += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; way.push([i / 160, l]); } }   // how long it really is up to each point, so the planks, posts and rails are evenly spaced all along the curve
            const long = way[160][1], at = (k) => { const l = clamp(k, 0, 1) * long; let i = 1; while (i < 160 && way[i][1] < l) i++; const [t0, l0] = way[i - 1], [t1, l1] = way[i]; return onWalk(w, t0 + ((t1 - t0) * (l - l0)) / (l1 - l0)); }, f = flat(), n = Math.max(4, Math.round(long / 16)), hw = WALK2, out = { land: [], glow: [] }; let r = 7;
            const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647), dir = (t) => { const p = at(t + 0.004), q = at(t - 0.004), l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return [(p[0] - q[0]) / l, (p[1] - q[1]) / l]; };
            for (let i = 0; i < n; i++) {
                const t = (i + 0.5) / n, p = at(t), [ux, uz] = dir(t), hd = (long / n) * 0.468, y = -rnd() * 0.9, k = 0.78 + rnd() * 0.34, C = (s, e, yy) => [p[0] - uz * s + ux * e, yy, p[1] + ux * s + uz * e], top = dark(tint(WOOD, rgb("#E9D3A6"), 0.28), k), side = dark(WOOD, 0.45 * k);
                f.quad(C(-hw, -hd, y), C(hw, -hd, y), C(hw, hd, y), C(-hw, hd, y), top, { out: [0, 1, 0] });
                for (const s of [1, -1]) f.quad(C(s * hw, -hd, y - 9), C(s * hw, hd, y - 9), C(s * hw, hd, y), C(s * hw, -hd, y), side, { out: [-uz * s, 0, ux * s] });
            }
            out.land.push(f.done());
            const m = Math.max(2, Math.round(long / 74)), open = (x, z) => Math.hypot(x - REST.x, z - REST.z) < REST.r + 10 || Math.hypot(x - PIER.x, z - PIER.z) < PIER.r + 6 || Math.hypot(x, z) < HOME_R + 30, side = (t, s) => { const p = at(t), [ux, uz] = dir(t); return [p[0] - uz * s * (hw + 4), p[1] + ux * s * (hw + 4)]; };
            for (const s of [1, -1]) for (let i = 0; i <= m; i++) {
                const p = side(i / m, s); if (landD(p[0], p[1]) > -20) out.land.push(tube([[p[0], I.SEA - 14, p[1]], [p[0], -6, p[1]]], 5, dark(WOOD, 0.55), { nu: 6, nv: 1, caps: false }));   // pilings only where there is water under it
                if (open(p[0], p[1])) continue;
                out.land.push(tube([[p[0], -2, p[1]], [p[0], 40, p[1]]], (u) => 4.2 - u, dark(WOOD, 0.8), { nu: 6, nv: 1 }), ell([p[0], 41, p[1]], [5.6, 3.6, 5.6], GOLD, { nu: 8, nv: 4 }));
                if (i < m) { const d = side((i + 1) / m, s), e = side((i + 0.5) / m, s); if (open(d[0], d[1])) continue; out.land.push(tube([[p[0], 39, p[1]], [e[0], 39, e[1]], [d[0], 39, d[1]]], 2.2, dark(WOOD, 1.05), { nu: 4, nv: 2, caps: false })); out.glow.push(tube(sag([p[0], 33, p[1]], [d[0], 33, d[1]], 10), 1.1, tint(GOLD, CREAM, 0.3), { nu: 3, nv: 8, caps: false })); }
            }
            return out;
        };
        for (const w of WALKS) { const q = grand(w); land.push(...q.land); glow.push(...q.glow); } await rest();
        const gaps = { rest: [], pier: [] };
        { const s = WALKS[0]; let best = [0, 1e9]; for (let k = 0; k <= 80; k++) { const p = onWalk(s, k / 80), d = Math.hypot(p[0] - REST.x, p[1] - REST.z); if (d < best[1]) best = [Math.atan2(p[0] - REST.x, -(p[1] - REST.z)), d]; } gaps.rest.push([best[0], 1.15]); }   // the lookout's side to the boardwalk is open
        for (const [x, z] of [[0, -LONG], WALKS[0].b, [WALKS[0].b[0], WALKS[0].b[1]]]) gaps.pier.push([Math.atan2(x - PIER.x, -(z - PIER.z)), 0.62]);   // the pier opens to the square and to the boardwalk
        for (const q of [PIER, REST]) {
            const d = I.deck(q.r, "#F2B33D"); put("land", ...d.land.map((g, i) => place(g, [q.x, i ? -5 : 0, q.z]))); put("glow", ...d.glow.map((g) => place(g, [q.x, 0, q.z])));
            { const f = flat(), R = q.r - 5, n = Math.round((2 * R) / 15), a = q === REST ? 0.5 : 0, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < n; i++) { const u0 = -R + (2 * R * i) / n + 0.5, u1 = -R + (2 * R * (i + 1)) / n - 0.5, v0 = Math.sqrt(Math.max(0, R * R - u0 * u0)), v1 = Math.sqrt(Math.max(0, R * R - u1 * u1)), p = (u, v) => [q.x + u * s + v * c, 1.1, q.z + u * c - v * s]; f.quad(p(u0, -v0), p(u0, v0), p(u1, v1), p(u1, -v1), dark(tint(WOOD, rgb("#E9D3A6"), 0.28), 0.8 + 0.3 * Math.abs(Math.sin(i * 12.9898 + q.x))), { out: [0, 1, 0] }); } put("land", f.done()); }   // real boards across it, the same wood as the boardwalk
            const at = (a, r = q.r - 7) => [q.x + r * Math.sin(a), q.z - r * Math.cos(a)], water = (a) => { const [x, z] = at(a); return landD(x, z) > 4; }, G2 = gaps[q.cat].slice().sort((p, r) => p[0] - r[0]);
            G2.forEach(([a, w], i) => { const [b, v] = G2[(i + 1) % G2.length], from = a + w; let to = b - v + (G2.length === 1 ? TAU : 0); while (to < from) to += TAU; const n = Math.max(1, Math.round(((to - from) * q.r) / 62)), step = (to - from) / n; for (let k = 0; k <= n; k++) {
                const u = from + step * k; if (!water(u)) continue; const [x, z] = at(u); put("land", tube([[x, I.SEA - 14, z], [x, 34, z]], 4, dark(WOOD, 0.75), { nu: 6, nv: 1 }), ell([x, 35, z], [5, 3, 5], GOLD, { nu: 7, nv: 4 }));
                if (k < n && water(u + step)) { const [c, d2] = at(u + step); put("glow", tube(sag([x, 30, z], [c, 30, d2], 9), 1.2, tint(GOLD, CREAM, 0.3), { nu: 3, nv: 8, caps: false })); } } });
        }
        // the lookout: a bench, and a telescope pointed at the islands
        { const f = flat(), F = turned(WORLD, [0, 118, 0]), s = [REST.x + 40, 0, REST.z + 30], c = [dark(WOOD, 0.55), dark(WOOD, 1.05)]; f.box(-34, 17, -10, 34, 21, 10, c); f.box(-34, 25, -12, 34, 46, -9, c); for (const x of [-27, 27]) f.box(x - 2.5, 0, -10, x + 2.5, 44, 9, dark(WOOD, 0.6)); put("land", place(f.done(), s, F)); solid.push([s[0], s[2], 26]); }
        { const x = REST.x + 20, z = REST.z - 40, F = turned(WORLD, [-8, 150, 0]); put("land", lathe([x, 0, z], [[15, 0], [14, 3], [5, 7], [4, 48], [7, 52], [0, 54]], light(rgb("#16306E"), 0.14), { nu: 14 }), place(tube([[0, 0, -16], [0, 0, 22]], (t) => 6 + 3.4 * t, GOLD, { nu: 12, nv: 3 }), [x, 61, z], F), place(ring([0, 0, 22], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], 9.6, 1.4, dark(GOLD, 0.6), { nu: 5, nv: 16 }), [x, 61, z], F), ell([x, 55, z], [8, 5, 8], GOLD, { nu: 12, nv: 6 })); solid.push([x, z, 15]); }
        // the arches: a post each side, a curved beam over the way, a lantern on each post and a big one hanging in the middle, all lighting up as you come to them, and pennants under the beam
        const glass = [], tips = [], FLAG = ["#F2B33D", "#7FC4FF", "#FF6B5E", "#46D08A", "#A98BFF", "#FFFFFF"].map(rgb);
        ARCHES.forEach((A0, ai) => {
            const px = Math.cos(A0.yaw), pz = -Math.sin(A0.yaw), w = A0.w, top = 168, rise = 40, at = (t, y = 0) => [A0.x + px * w * Math.cos(Math.PI * t), top + rise * Math.sin(Math.PI * t) + y, A0.z + pz * w * Math.cos(Math.PI * t)], apex = at(0.5);
            for (const k of [1, -1]) { const x = A0.x + px * w * k, z = A0.z + pz * w * k, lx = x + px * 17 * k, lz = z + pz * 17 * k;   // the lantern hangs from a bracket on the water's side of its post
                put("land", tube([[x, I.SEA - 14, z], [x, top + 6, z]], (t) => 7 - 2 * t, dark(WOOD, 0.82), { nu: 8, nv: 2 }), lathe([x, -2, z], [[12, 0], [12, 12], [8, 16]], dark(WOOD, 0.6), { nu: 12 }), tube([[x, 128, z], [lx, 134, lz], [lx, 126, lz]], 1.5, GOLD, { nu: 5, nv: 6 }), lathe([lx, 91, lz], [[0, 0], [8, 1.5], [9, 4], [7.5, 5.5], [0, 5.5]], GOLD, { nu: 12 }), lathe([lx, 114, lz], [[0, 0.5], [10, 0], [8.4, 4], [2, 9.5], [0, 13]], GOLD, { nu: 12 })); glass.push([ai, ell([lx, 105, lz], [6.8, 10, 6.8], [1, 1, 1], { nu: 12, nv: 7 })]); solid.push([x, z, 10]); }
            put("land", tube((t) => at(t), 5.4, dark(WOOD, 0.9), { nu: 7, nv: 12 }), tube((t) => at(t, 8.4), 2, GOLD, { nu: 4, nv: 12 }), tube([apex, [apex[0], apex[1] - 14, apex[2]]], 0.9, GOLD, { nu: 4, nv: 1 }), lathe([apex[0], apex[1] - 22, apex[2]], [[0, 0.5], [9.4, 0], [8, 4], [2, 9], [0, 12]], GOLD, { nu: 14 }), lathe([apex[0], apex[1] - 44, apex[2]], [[0, 0], [7.6, 1.5], [8.6, 4], [7, 5.5], [0, 5.5]], GOLD, { nu: 14 }));
            glass.push([ai, ell([apex[0], apex[1] - 30, apex[2]], [6.6, 9.4, 6.6], [1, 1, 1], { nu: 12, nv: 7 })]); tips.push([apex[0], apex[1] - 30, apex[2]]);
            const f = flat(); for (let i = 1; i < 12; i++) { if (i === 6) continue; const a = at((i - 0.36) / 12, -3), b = at((i + 0.36) / 12, -3), m = at(i / 12, -3), tip = [m[0], m[1] - 19, m[2]]; f.quad(a, b, tip, tip, FLAG[(i + ai) % FLAG.length], { out: [Math.sin(A0.yaw), 0, Math.cos(A0.yaw)] }); } flags.push(f.done());
        });
        /** The far side of a gateway's sign says the way home. first: which of its two sides that is. */
        const homeward = (g, uv, first) => { for (let i = first * 8; i < first * 8 + 8; i += 2) { g.face.t[i] = back.u0 + ((g.face.t[i] - uv.u0) / (uv.u1 - uv.u0)) * (back.u1 - back.u0); g.face.t[i + 1] = back.v0 + ((g.face.t[i + 1] - uv.v0) / (uv.v1 - uv.v0)) * (back.v1 - back.v0); } };
        // the gateway from the landing onto the boardwalk, with the lighthouse's name
        { const g = I.gate(path, GATE.w, "#F2B33D"), F = turned(WORLD, [0, GATE.yaw / D2R, 0]), o3 = [GATE.x, 0, GATE.z]; homeward(g, path, 0); land.push(...g.land.map((q) => place(q, o3, F))); glow.push(...g.glow.map((q) => place(q, o3, F))); for (const k of [1, -1]) solid.push([GATE.x + k * Math.cos(GATE.yaw) * (GATE.w + 26), GATE.z - k * Math.sin(GATE.yaw) * (GATE.w + 26), 14]);
            faces.push(place(g.face, o3, F)); g.lamps.forEach(([lx, ly, lz]) => { const v = G.at(o3, F, lx, ly, lz); shines.push([v[0], v[1], v[2], 60, mul(GOLD, 0.4), 12]); lights.push([v[0], v[1], v[2], 0.4]); }); }
        // what keeps this side of the open doors clear, so the hall drawn behind them shows: nothing is painted here, and nothing out here is drawn over it (js/hall3d.js paintOut)
        const hole = (() => { const f = flat(), a = [-HALF, 0.4], b = [HALF, HIGH], z = -LONG - 14, y0 = a[1], c = [0, 0, 0]; f.quad([a[0], y0, z], [b[0], y0, z], [b[0], b[1], z], [a[0], b[1], z], c, { out: [0, 0, 1] }).quad([a[0], y0, z], [b[0], y0, z], [b[0], y0, -LONG - 2], [a[0], y0, -LONG - 2], c, { out: [0, 1, 0] }).quad([a[0], b[1], z], [b[0], b[1], z], [b[0], b[1], -LONG], [a[0], b[1], -LONG], c, { out: [0, -1, 0] }); for (const s of [1, -1]) f.quad([s * HALF, y0, z], [s * HALF, y0, -LONG], [s * HALF, b[1], -LONG], [s * HALF, b[1], z], c, { out: [-s, 0, 0] }); const m = new T.MeshBasicMaterial({ colorWrite: false }), x = add(f.done(), m); ends.push(() => m.dispose()); x.renderOrder = -100; x.visible = false; return x; })();
        const gg = add(merge(glass.map((q) => q[1])), matG), gc = gg.geometry.attributes.color, OFF = tint(rgb("#16306E"), rgb("#DCE6F8"), 0.22), ON = rgb("#FFD27A");
        const parts = []; { let o2 = 0; for (const [ai, g] of glass) { let lo = Infinity, hi = -Infinity; for (let i = 1; i < g.p.length; i += 3) { lo = Math.min(lo, g.p[i]); hi = Math.max(hi, g.p[i]); } const mid = (lo + hi) / 2 - (hi - lo) * 0.1; parts.push({ ai, o: o2, k: Array.from({ length: g.p.length / 3 }, (_, i) => 1 - Math.min(1, Math.abs(g.p[i * 3 + 1] - mid) / ((hi - lo) * 0.62))) }); o2 += g.p.length; } }   // k: how near a point of the glass is to the flame
        await rest();

        // the gateway onto the lighthouse's island, with its name: the one My Path hangs over each of its own boardwalks
        { const w = WALKS[0], at = 96 / longOf(w), p = onWalk(w, at), q = onWalk(w, at + 0.01), F = turned(WORLD, [0, Math.atan2(q[0] - p[0], q[1] - p[1]) / D2R, 0]), g = I.gate(way, WALK2 + 4, "#F2B33D"); homeward(g, way, 1); land.push(...g.land.map((x) => place(x, [p[0], 0, p[1]], F))); glow.push(...g.glow.map((x) => place(x, [p[0], 0, p[1]], F))); faces.push(place(g.face, [p[0], 0, p[1]], F)); g.lamps.forEach(([x, y, z]) => { const v = G.at([p[0], 0, p[1]], F, x, y, z); shines.push([v[0], v[1], v[2], 60, mul(GOLD, 0.4), 12]); }); }
        await o.ink(names); const matS = painted(A, names.tex()); ends.push(() => { names.end(); matS.dispose(); }); add(merge(faces), matS); add(merge(land), matL); add(merge(glow), matG); const fronts = [add(merge(own.faces), matS), add(merge(own.land), matL), add(merge(own.glow), matG)];
        const matT = windy(T, A, "tree"), matF = windy(T, A, "flag"), wind = [matT, matF]; ends.push(() => wind.forEach((m) => m.dispose())); add(merge(trees), matT); add(merge(flags), matF); const sides = [...fronts, isle.side.land.length && add(merge(isle.side.land), matL), isle.side.trees.length && add(merge(isle.side.trees), matT)].filter(Boolean); await rest();   // the buildings' fronts and the island's two ends: only drawn out here, since through the door from the hall they can't be seen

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
            const flip = (q) => { const i = q.i.slice(), n = q.n.map((x) => -x); for (let k = 0; k < i.length; k += 3) { const a = i[k]; i[k] = i[k + 1]; i[k + 1] = a; } return { ...q, i, n }; }; for (const z of [-20, 12]) f.box(-16, 3, z - 5, 16, 5.4, z + 5, WOOD); const x = new T.Mesh(geo(T, merge([hull, flip(hull), inside, flip(inside), f.done(), tube([[-9, 7, -40], [10, 8, 30]], 1.5, CREAM, { nu: 5, nv: 2 }), ell([12, 8.4, 38], [4.4, 1.2, 11], CREAM, { nu: 8, nv: 5 })])), matL); x.frustumCulled = false; world.add(x); ends.push(() => x.geometry.dispose()); return x; })(), berth = BERTH;

        /* ---------- the sky and the sea. A little morning comes up behind the lighthouse with every lamp that is lit ---------- */
        const sky = heaven(), dawn = 0.2 + 0.62 * lit, edge = sky.set(dawn); sky.x.rotation.y = Math.PI / 2; scene.add(sky.x); ends.push(sky.end);
        const box = [WALKS[0].a, WALKS[0].b, WALKS[0].mid, [REST.x - REST.r, REST.z], [REST.x + REST.r, REST.z], [PIER.x - PIER.r, PIER.z - PIER.r], [PIER.x + PIER.r, PIER.z]], sea = await makeSea(T, A, { y: I.SEA, rest, shapes: stood, calm, close: [Math.min(...box.map((q) => q[0])) - 60, Math.min(...box.map((q) => q[1])), Math.max(...box.map((q) => q[0])) + 20, Math.max(...box.map((q) => q[1]))],
            sky: { high: G.lerp(rgb("#101F52"), rgb("#4A5FA8"), dawn), glow: mul(rgb("#F59C86"), 0.5 * dawn), cloud: G.lerp(rgb("#3A4A86"), rgb("#D79AA8"), dawn) }, deck: dark(WOOD, 0.8), sand: rgb("#C9AE84"), leaf: rgb("#2F7A4E"),
            towers: [{ x: 0, z: 0, top: 790, r0: 140, r1: 84, wall: rgb("#F4F7FB"), band: rgb("#16306E"), bands: [[124, 260], [400, 530]], lamp: light(GOLD, 0.4), lampY: 676 }],
            blocks: [{ x: HALLBOX[0], z: HALLBOX[1], top: 336, wall: tint(C.nv, C.bl, 0.5), glass: rgb("#FFC470"), panes: [214, 281], every: 170 }, { x: WARDBOX[0], z: WARDBOX[1], top: 300, wall: rgb("#3A2C78"), glass: rgb("#E6A869"), panes: [30, 165], every: 248 }] }); world.add(sea.x); ends.push(sea.end); stood.length = 0;
        A.fogC.value.setRGB(...edge); A.fogA.value = 1700; A.fogB.value = 6400;
        const pool = pools(T, map.isles.length + ARCHES.length + 5); { let k = 0; const p = (x, z, r, c) => pool.set(k++, x, z, r, c); p(0, 0, HOME_R * 2.1, mul(GOLD, 0.2 + 0.3 * dawn)); p(PLAZA.x, PLAZA.z, 520, mul(WARM, 0.12)); p(REST.x, REST.z, 250, mul(WARM, 0.1)); map.isles.forEach((i) => p(i.x, i.z, i.r * 2.1, mul(rgb(i.tint), 0.05 + 0.13 * lampsOf(i.code)))); tips.forEach(([x, , z]) => p(x, z, 0.01, [0, 0, 0])); p(0, 0, 0.01, [0, 0, 0]); p(0, 0, 0.01, [0, 0, 0]); pool.done(); } world.add(pool.x); ends.push(pool.end); const pool0 = map.isles.length + 3, poolF = pool0 + ARCHES.length;
        const beam = ray(T); world.add(beam.x); ends.push(beam.end); beam.m.uniforms.k.value = 0.34;
        const star = (() => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([0, 0, 0, 620, 7, 0, 620, -7, 0], 3)); g.setAttribute("color", new T.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 1, 1], 3)); g.setIndex([0, 2, 1, 0, 1, 2]); const m = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }), x = new T.Mesh(g, m); x.visible = false; x.frustumCulled = false; x.renderOrder = -7; scene.add(x); ends.push(() => { g.dispose(); m.dispose(); }); return { x, m, at: 14, k: 9 }; })();
        const shine = halos(shines.length + ARCHES.length + 1); world.add(shine.x); ends.push(shine.end); const S0 = shines.length;
        // the light on everything: from low on the lighthouse's left, warmer the more is lit. dim(k): how far it is down, for the walk in at the door
        const base = { sun: mul(G.lerp(rgb("#C3D4FF"), rgb("#FFC890"), clamp(0.35 + dawn, 0, 1)), 0.75 + 0.55 * dawn), sky: mul(G.lerp(rgb("#9FBDF8"), rgb("#D9DCF5"), dawn), 0.66 + 0.25 * dawn), low: mul(G.lerp(rgb("#4F68AE"), rgb("#A98BB0"), dawn), 0.5) }, down = (k) => { A.sunC.value.setRGB(...mul(base.sun, 1 - 0.5 * k)); A.skyC.value.setRGB(...mul(base.sky, 1 - 0.5 * k)); A.lowC.value.setRGB(...mul(base.low, 1 - 0.5 * k)); }; down(0); A.sunD.value.set(...G.unit([220, 330, -300]));

        /* ---------- the surf on the beach, and what lives here: gulls, a fish now and then, two buoys (js/coastLand.js, js/coastLife.js) ---------- */
        const life = makeLife(T, A, { calm, water: (x, z) => landD(x, z) > 80 && map.isles.every((i) => Math.hypot(x - i.x, z - i.z) > i.r + 40) && Math.hypot(x, z) > HOME_R + 60, pool: (i, x, z, r, c) => { pool.set(poolF + i, x, z, r, c); pool.done(); } }); world.add(life.group); ends.push(life.end);
        /* ---------- the student's pet comes along (or the small light that leads those who have none): the hall's own, one at a time (js/hallCrew.js) ---------- */
        const key = new T.DirectionalLight("#DCE6FF", 1.5), fill = new T.HemisphereLight("#C9D8FF", "#5A5C90", 1.7); key.position.set(220, 330, -300); scene.add(key, fill);
        const floor = shore(solid), crew = o.you ? makeCrew(T, { scene, calm, land: floor, home: { x: toHall(0, PIER.z + 60)[0], z: AT.z }, C }) : null; if (crew) { ends.push(() => crew.end()); crew.shine(false); crew.dress(Object.assign({}, o.you, { sign: "" })); }

        /* ---------- one moment ---------- */
        const bulbs = ARCHES.map(() => 0); let seenK = "", was = -1, next = 0;
        /** The few lights nearest the student are real: they fall on what is round them. */
        const near = (x, z) => { const l = [...tips.map((q, i) => [q[0], q[1], q[2], 0.8 * bulbs[i]]).filter((q) => q[3] > 0.01), ...lights].map((q) => [...q, Math.hypot(q[0] - x, q[2] - z)]).sort((a, b) => a[4] - b[4]); for (let i = 0; i < LAMPS; i++) { const q = l[i]; if (q) { const [a, b] = toHall(q[0], q[2]); A.lampP.value[i].set(a, q[1], b); A.lampK.value[i] = q[3]; } else A.lampK.value[i] = 0; } };
        /** The soft lights in the air, seen from here. Right beside one it steps back, so it never washes the view out; a lantern's is a little nearer than its glass, so the glass shines too. */
        const near2 = (x, y, z) => { const one = (i, a, b, c, s, v, off = 0) => { const d = Math.hypot(a - x, b - y, c - z) || 1, k = clamp((d - 30) / (s * 1.5), 0.1, 1), o = Math.min(off, d * 0.5) / d; shine.put(i, a + (x - a) * o, b + (y - b) * o, c + (z - c) * o, s * (0.35 + 0.65 * k), k < 1 ? mul(v, k) : v); }; shines.forEach(([a, b, c, s, v, o], i) => one(i, a, b, c, s, v, o || 0)); tips.forEach((q, i) => { const b = bulbs[i], e = b * (1 + 0.5 * Math.sin(Math.min(1, b) * Math.PI)); one(S0 + i, q[0], q[1], q[2], 64 * e + 0.01, mul(WARM, 0.26 * e), 15); }); one(S0 + ARCHES.length, 0, 676, 0, 760, mul(WARM, 0.62)); };
        function tick(dt, t, P, at) {
            const [x, z] = toSea(P.x, P.z), s = at.here ? along(x, z) : 0; was = Math.max(was, s); next -= dt;
            ARCHES.forEach((q, i) => { const to = calm || was > q.s - 460 ? 1 : 0; if (to && !bulbs[i] && !calm && o.hear) o.hear("ting", 1); if (bulbs[i] !== to) bulbs[i] = calm ? 1 : Math.min(1, bulbs[i] + dt / 0.55); }); const k = bulbs.map((b) => b.toFixed(2)).join();
            if (k !== seenK) { seenK = k; const col = bulbs.map((b) => { const e = b * (1 + 0.5 * Math.sin(Math.min(1, b) * Math.PI)); return [e, G.lerp(OFF, ON, Math.min(1, e))]; }); for (const q of parts) { const [e, c] = col[q.ai]; q.k.forEach((l, a) => gc.array.set(mul(tint(c, CREAM, 0.7 * e * l * l), 0.72 + 0.3 * l), q.o + a * 3)); } tips.forEach(([x, , z], i) => pool.set(pool0 + i, x, z, 230 * bulbs[i] + 0.01, mul(WARM, 0.09 * bulbs[i]))); gc.needsUpdate = true; pool.done(); next = 0; }
            if (next <= 0) { next = 0.12; near(x, z); }
            const y = calm ? 0 : t; near2(x, P.y, z); shine.done(); beam.x.rotation.y = calm ? 0.5 : t * 0.22; sails.forEach((q, i) => { q.x.rotation.z = calm ? 0.4 : t * (0.35 + 0.25 * q.k) + i; });
            boat.position.set(berth[0], sea.lift(...berth) + 3, berth[1]); boat.rotation.set(0.03 * Math.sin(y * 0.7), 0.5 + 0.05 * Math.sin(y * 0.31), 0.05 * Math.sin(y * 1.1)); sea.tick(dt, y, P, at); sky.x.position.set(P.x, 0, P.z);
            if (!calm) { star.at -= dt; if (star.at <= 0) { star.at = 22 + 26 * Math.random(); star.k = 0; const a = Math.PI / 2 + (Math.random() - 0.5) * 1.3; star.d = [-Math.sin(a) * 7600, 3300 + 1500 * Math.random(), -Math.cos(a) * 7600]; star.x.rotation.set(0, Math.PI / 2 - 0.2, -0.5 - 0.3 * Math.random()); } star.k += dt / 0.9; star.x.visible = star.k < 1; if (star.x.visible) { const u = star.k * 1700; star.x.position.set(P.x + star.d[0], star.d[1] - u * 0.45, P.z + star.d[2] + u); star.m.opacity = 0.9 * Math.sin(Math.PI * star.k); } }
            matT.uniforms.wt.value = matF.uniforms.wt.value = y; life.tick(dt, t, { x, z }, Math.atan2(-Math.cos(P.yaw || 0), Math.sin(P.yaw || 0)));   // which way they look, on this map
            if (o.hear) for (const [sx, sz] of life.splashes()) o.hear("splash", clamp(1 - Math.hypot(sx - x, sz - z) / 700, 0.15, 1));
            hole.visible = !!at.here && !!at.open; for (const m of sides) m.visible = !!at.here; life.group.visible = !!at.here;   // the gulls, the fish, the buoys and the foam too: through the doorway they would hardly show
            if (crew) crew.step(dt, t, P, at.aspect, !at.here || !!at.inside || !!at.dock, { on: false, k: 0, len: 0, at: null }, null);
        }
        world.updateMatrixWorld(true);
        return {
            scene, sea, stops: ROOMS.coast.stops, land: floor, crew, tick, dim: down, end, warm: () => { const a = []; scene.traverse((q) => { if (q.isMesh) a.push(q); }); return a; },
            /** Something of theirs changed while they were out here: only a pet can. */
            dress(you) { if (crew) crew.dress(Object.assign({}, you, { sign: "" })); },
            /** What is underfoot at hall x, z, for the sound of a step: "wood" on the boardwalk and the decks, "stone" on the square, "sand" on the beach. */
            under(hx, hz) { const [x, z] = toSea(hx, hz); if ([PIER, REST].some((q) => Math.hypot(x - q.x, z - q.z) < q.r) ) return "wood"; if (Math.hypot(x, z) < HOME_R) return "stone"; for (const w of WALKS) for (let k = 0; k <= 40; k++) { const p = onWalk(w, k / 40); if (Math.hypot(x - p[0], z - p[1]) < WALK2 + 6) return "wood"; } return Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 10 ? "stone" : "sand"; },
            info: () => ({ lanterns: bulbs.filter((b) => b >= 1).length, of: ARCHES.length, lit, isles: map.isles.length, pet: crew ? crew.info() : null }),
        };
    } catch (e) { end(); throw e; }
}
