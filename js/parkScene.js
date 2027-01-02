/* ==========================================
   Anchor Board — draws the park games' court or field in 3D (Dec 24 2026). The place: js/parkPlace.js. The light, the surfaces and the plants are the ones on the way to the
   lighthouse (js/coastLight.js, js/coastSkin.js, js/outsidePlants.js), the players are the students' own characters (js/crowd3d.js).
   It draws only when asked (draw()), so a page where nothing moves costs nothing. js/parkFlat.js is the same thing drawn flat, for a device with no 3D: the two answer to the same calls.

   openPark(canvas, g, { calm, rest }) -> S.   g: one of js/parkMap.js GRID.   Points [x, y] are the grid's; h is a height (a student stands 97 tall).
     S.size(w, h, dpr, free)   the page's size, and the part of it nothing covers: { x0, y0, x1, y1 }. The whole place is moved and fitted into that part.
     S.project([x, y], h) -> [px, py]   S.head([x, y]) -> just over the head of someone standing there      S.pick(px, py) -> [x, y], where that spot of the page is on the ground, or null
     S.person(look) -> { at([x, y], face), pose(name, t), show(on), end(), spot }     face: a point to look at, or a turn in radians. pose: a name in POSE, "jog" (t: steps), or [a, b, how far]
     S.ball([x, y, h] | null, roll)     S.balls([{ p, c }])     S.marks(list) js/parkPlace.js lines()     S.draw()     S.slow(ms) tells it how long a frame took     S.end()
   bank only (its shapes: js/fairBankPlace.js), points moved so that the middle of the picture is (0, 0):
     S.hole(t, zero) this problem's hole, and the picture fitted to it     S.cup([x, y] | null)     S.rail({ ax, v, a, b, out } | null) one the student lays     a person's pose may be "putt", "back", "thru" (or "putt2"...): they hold a putter
========================================== */
import * as T from "./vendor/three.min.js?v=3";
import * as M from "./vendor/three.more.min.js?v=1";
import * as G from "./shape3d.js?v=2";
import * as Buddy from "./buddy.js?v=2";
import { makeStage } from "./stage3d.js?v=2";
import { sheet } from "./hallKit.js?v=5";
import { makeLight, heaven3, AIR, SUNNY, LAMP } from "./coastLight.js?v=7";
import { skins, bag, LIT, made } from "./coastSkin.js?v=9";
import { makeSea } from "./seaWater.js?v=3";
import { createPlants } from "./outsidePlants.js?v=4";
import { makeCrowd, jog } from "./crowd3d.js?v=3";
import { U, at, place, art, ball as ballOf, lines, RIM, REG_U, setSoccerUnit } from "./parkPlace.js?v=24";
import { makeCrowdMesh, makeSeatMesh } from "./stadiumCrowd.js?v=6";
import { pitchShader, lawnShader } from "./stadiumLook.js?v=6";
import { VIEW as LOOK, GRID, TRACK } from "./parkMap.js?v=13";

/* ---------- poses ---------- */
const pose = (d) => Object.assign(Buddy.poseAt("", 0, 1.2), d);
/** The keeper goes all the way down to one side of the goal, both arms out. s: -1 to the left of whoever kicks, 1 to the right. */
const DIVE = (s) => pose({ root: [0, 0, s * -62], pos: [0, 6, 0], spine: [4, 0, s * -10], neck: [-6, 0, s * 26], shr: 2, lSh: [-30, 0, s > 0 ? 150 : 128], rSh: [-30, 0, s > 0 ? -128 : -150], lEl: [-12, 0, 0], rEl: [-12, 0, 0], lFt: [s > 0 ? 24 : 12, s > 0 ? 18 : 8, -2], rFt: [s > 0 ? -12 : -24, s > 0 ? 8 : 18, -2], mouth: 2 });
export const POSE = {
    stand: pose({}), ready: pose({ pos: [0, -2.6, 0], spine: [10, 0, 0], neck: [-8, 0, 0], lSh: [-22, 0, 22], rSh: [-22, 0, -22], lEl: [-40, 0, 0], rEl: [-40, 0, 0], lFt: [8, 4.2, 1], rFt: [-8, 4.2, 1] }),
    hold: pose({ pos: [0, -4, 0], spine: [12, 0, 0], neck: [-14, 0, 0], lSh: [-58, 0, 6], lEl: [-62, 0, 0], rSh: [-58, 0, -6], rEl: [-62, 0, 0], lFt: [6.5, 4.2, 1], rFt: [-6.5, 4.2, 1] }),
    shoot: pose({ pos: [0, 5, 0], spine: [-4, 0, 0], neck: [-12, 0, 0], shr: 2, lSh: [-150, 0, 16], lEl: [-24, 0, 0], rSh: [-160, 0, -10], rEl: [-14, 0, 0], lFt: [5.1, 9, 0], rFt: [-5.1, 9, 0], lToe: 26, rToe: 26, mouth: 1 }),
    kick: pose({ pos: [0, 0.6, -1], spine: [-6, 10, 0], neck: [6, 0, 0], lSh: [-30, 0, 46], lEl: [-20, 0, 0], rSh: [30, 0, -40], rEl: [-20, 0, 0], lFt: [5.1, 4.2, -2], rFt: [-4, 14, 17], rToe: 24 }),
    keep: pose({ pos: [0, -4, 0], spine: [12, 0, 0], neck: [-10, 0, 0], lSh: [-20, 0, 74], rSh: [-20, 0, -74], lEl: [-24, 0, 20], rEl: [-24, 0, -20], lFt: [11, 4.2, 1], rFt: [-11, 4.2, 1] }),
    catch: pose({ spine: [4, 0, 0], lSh: [-78, 0, 16], rSh: [-78, 0, -16], lEl: [-34, 0, 0], rEl: [-34, 0, 0], mouth: 1 }), diveL: DIVE(-1), diveR: DIVE(1), cheer: Buddy.poseAt("cheer", 0.46, 1.2), oops: Buddy.poseAt("oops", 0.6, 1.2),
};
const mix = (a, b, u) => { const o = {}; for (const k in a) { const x = a[k], y = b[k] == null ? x : b[k]; o[k] = Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * u) : typeof x === "number" && typeof y === "number" ? (k === "mouth" || k === "eyes" ? (u < 0.5 ? x : y) : x + (y - x) * u) : u < 0.5 ? x : y; } return o; };

/** What must be in the picture, and from how high it is looked at, are js/parkMap.js VIEW: the walk up to it in the town ends on the same look. Here: where the sun is, and how much of the place it lights. cast: the shadows fall away from that sun too, so they are short enough to see the ground by. */
const VIEW = {
    hoop: { sun: [0.5, 0.78, 0.6], box: [[-1100, -60, -1120], [1100, 520, 700]] },
    field: { sun: [0.62, 0.58, 0.44], box: [[-1250, -60, -1000], [1250, 560, 620]] },
    key: { sun: [0.5, 0.78, 0.6], box: [[-1100, -60, -1120], [1100, 520, 700]] },
    pace: { sun: [0.4, 0.8, 0.62], box: [[-620, -60, -700], [1900, 560, 460]] },
    stripe: { sun: [0.62, 0.58, 0.44], box: [[-1250, -60, -1000], [1250, 560, 620]] },
    serve: { sun: [-0.3, 0.8, 0.56], box: [[-560, -60, -760], [1560, 560, 560]] },
    fast: { sun: [0.4, 0.8, 0.62], box: [[-420, -60, -760], [1660, 560, 420]] },
    keeper: { sun: [-0.52, 0.58, 0.50], box: [[-760, -60, -640], [760, 560, 760]] },
    bank: { sun: [0.5, 0.82, 0.5], box: [[-1000, -60, -900], [1000, 420, 760]], pts: [[-7, -5, 0], [7, -5, 0], [7, 5, 0], [-7, 5, 0]], down: 54, fov: 26 },
    bounce: { cast: 1, sun: [0.46, 0.8, 0.5], box: [[-520, -60, -700], [520, 560, 420]] },
    coach: { cast: 1, sun: [0.5, 0.82, 0.36], box: [[-900, -60, -1050], [900, 560, 260]] },
};

/** The places whose shapes are js/parkCourts.js: which of their steps this game shows. */
const OWN = { pace: (C) => C.track, serve: (C) => C.volley.slice(0, 3), bounce: (C) => C.tennis, coach: (C) => C.baseball };

export async function openPark(canvas, g, o = {}) {
    const V = { ...LOOK[g], ...VIEW[g] }, rest = o.rest || (() => new Promise((r) => setTimeout(r, 0))), S0 = makeStage(T, canvas, { shadows: false }), ren = S0.renderer, scene = new T.Scene(), world = new T.Group(), ends = []; scene.add(world);
    const soccer = g === "field" || g === "stripe" || g === "keeper";
    if (soccer) {
        setSoccerUnit(REG_U); ends.push(() => setSoccerUnit()); V.box = [[-5200, -60, -4600], [5600, 1400, 4800]]; V.cast = 1;
        if (g === "keeper") { V.pts = [[-6.4, -5.2, 0], [6.4, -5.2, 0], [-6.4, 10.2, 0], [6.4, 10.2, 0], [-3.5, 5.2, 230], [3.5, 5.2, 230], [-5.2, 8.4, 40], [5.2, 8.4, 40]]; V.down = 17; V.fov = 36; }
    }
    let dead = false, W = 2, H = 2, dpr = 1, free = null, lost = false; const cam = new T.PerspectiveCamera(V.fov, 1, soccer ? 70 : 20, soccer ? 46000 : 24000), kids = new Set();
    const onLost = (e) => { e.preventDefault(); lost = true; if (o.lost) o.lost(); }; canvas.addEventListener("webglcontextlost", onLost); ends.push(() => canvas.removeEventListener("webglcontextlost", onLost));
    const end = () => { if (dead) return; dead = true; kids.forEach((k) => k.end()); ends.reverse().forEach((f) => { try { f(); } catch (e) { /* already gone */ } }); try { ren.dispose(); const x = ren.getContext().getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } catch (e) { /* ok */ } };
    try {
        const night = !!o.night, A = await makeLight(T, M, night ? 0.04 : soccer ? 0.88 : 0.86, { flat: true, box: V.box, ao: 1024, sun: V.cast ? V.sun : null }); ends.push(() => A.end()); A.sunD.value.set(...G.unit(V.sun)); A.haze.value = soccer ? 22000 : 9000; A.lvl.value = o.level == null ? 1 : o.level; await rest();
        if (night) {   // the coast's first light is still a sunrise; a match at night wants a dark sky, stars, and the floods
            A.zenC.value.set(0.012, 0.02, 0.055); A.midC.value.set(0.03, 0.05, 0.12); A.horC.value.set(0.06, 0.08, 0.16); A.antC.value.set(0.03, 0.04, 0.09);
            A.lowC.value.set(0.02, 0.03, 0.07); A.glowC.value.set(0.08, 0.07, 0.1); A.cloudC.value.set(0.05, 0.06, 0.1); A.shadeC.value.set(0.04, 0.05, 0.1);
            A.skyC.value.set(soccer ? 0.14 : 0.08, soccer ? 0.16 : 0.1, soccer ? 0.26 : 0.2); A.sunC.value.set(soccer ? 0.18 : 0.12, soccer ? 0.2 : 0.14, soccer ? 0.28 : 0.22); A.stars.value = 1;
            const Uf = REG_U, X = 8 * Uf, Z = 5 * Uf, M = 60, Hy = 990, fieldFloods = [[-(X + 20 * M), Hy, -(Z + 18 * M)], [X + 20 * M, Hy, -(Z + 18 * M)], [-(X + 20 * M), Hy, Z + 16 * M], [X + 20 * M, Hy, Z + 16 * M]];
            const spots = !soccer ? [[-650, 430, -500], [650, 430, -500], [-720, 460, 80], [720, 460, 80]] : g === "keeper" ? fieldFloods.map(([x, y, z]) => [-z, y, 8 * Uf - 5 * 60 + x]) : fieldFloods;
            spots.forEach((p, i) => { A.lampP.value[i].set(p[0], p[1], p[2]); A.lampK.value[i] = soccer ? 1600 : 3.2; });
        }
        const S = await skins(T, M, A, rest); ends.push(() => S.end()); await rest();
        /* the pictures on the signs and the floor */
        try { await Promise.race([Promise.all(['800 40px "Bricolage Grotesque"'].map((f) => document.fonts.load(f, "A"))), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* the page's other letters will do */ }
        const B = g === "bank" ? await import("./fairBankPlace.js?v=4") : null, names = sheet(soccer ? 2048 : 1024), pics = B ? B.art(names) : OWN[g] ? await Promise.all([import("./parkCourts.js?v=17"), import("./townKit.js?v=8")]).then(([C, K]) => ({ steps: OWN[g](C.COURTS), uv: C.courtArt(names), kit: K.kit, x0: TRACK.x0, z0: GRID.bounce.z })) : art(g, names, g === "field" || g === "stripe" || g === "keeper"); if (pics) { pics.night = night; pics.reg = g === "field" || g === "stripe" || g === "keeper"; } while (!names.work(12)) await rest(); const tex = new T.CanvasTexture(names.canvas); Object.assign(tex, { colorSpace: T.SRGBColorSpace, anisotropy: 8, generateMipmaps: true, minFilter: M.LinearMipmapLinearFilter }); ends.push(() => tex.dispose()); const signs = S.paint(tex, 1.0);
        const put = (k, to) => { const out = [], s = k.b.solid(), l = k.b.lamp(); if (s) out.push(S.mesh(s, S.solid)); if (l) out.push(S.mesh(l, S.lamp)); if (k.faces.length) out.push(S.mesh(G.merge(k.faces), signs)); if (k.flags.length) out.push(S.mesh(G.merge(k.flags), S.flag)); out.forEach((x) => to.add(x)); return out; };
        const K = B ? B.lawn() : place(g, pics); await rest(); put(K, world); await rest();
        let gridMesh = null;
        if (K.grid) { gridMesh = S.mesh(made("paint", K.grid), S.solid); world.add(gridMesh); }
        if (K.pitch) {
            const air = AIR + SUNNY + LAMP, pitch = soccer ? pitchShader(T, A, air, night) : new T.ShaderMaterial({ uniforms: Object.assign({}, A), vertexShader: "attribute vec3 color;varying vec3 c,w,n;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*normal;c=color;gl_Position=projectionMatrix*viewMatrix*p;}", fragmentShader: air + `varying vec3 c,w,n;
void main(){vec3 g=normalize(n);float sh=1.;if(shK>.5){vec3 q=(shM*vec4(w+g*14.+sunD*6.,1.)).xyz*.5+.5;if(min(min(q.x,q.y),min(1.-q.x,1.-q.y))>=.002&&q.z<=1.)sh=texture(shT,q);}
float nl=max(0.,dot(g,sunD));vec3 up=mix(lowC,skyC,.5);gl_FragColor=done(c*(sunC*nl*sh+(up+lampsAt(w,g))*skyOn(w)),w);}` });
            ends.push(() => pitch.dispose()); world.add(S.mesh(K.pitch, pitch));
            if (K.lawn) { const lawn = soccer ? lawnShader(T, A, air, night) : pitch; if (lawn !== pitch) ends.push(() => lawn.dispose()); world.add(S.mesh(K.lawn, lawn)); }
        }
        if (soccer && K.seats && K.seats.length) {
            try { const chairs = makeSeatMesh(T, K.seats); world.add(chairs.mesh); ends.push(chairs.end); }
            catch (e) { console.warn("The stadium seats didn't start:", e); }
            try { const crowd = makeCrowdMesh(T, K.seats, night, M); world.add(crowd.mesh); ends.push(crowd.end); }
            catch (e) { console.warn("The stadium crowd didn't start:", e); }
        }
        let sea = null;
        if (soccer && K.shore) {
            try { sea = await makeSea(T, A, { y: -46, rest, shapes: [K.shore], calm: false, tier: 0, air: { AIR, SUNNY }, close: [6180, 3020, 12040, 3560], sand: [0.72, 0.58, 0.38], leaf: [0.12, 0.28, 0.1], towers: [], blocks: [], deep: night ? [0.08, 0.42, 0.50] : undefined, shallow: night ? [0.18, 0.62, 0.58] : undefined }); world.add(sea.x); ends.push(sea.end); sea.tier(0); }
            catch (e) { console.warn("The stadium sea didn't start:", e); }
        }
        const plants = await createPlants(T, { spots: K.plants.map(([kind, x, z, h], i) => ({ kind, x, y: 0, z, h, turn: i * 2.4, hue: (i * 0.37) % 1, door: false })), air: A, look: { AIR, SUNNY }, quality: "medium", calm: true }); world.add(plants.group); ends.push(() => plants.dispose());
        const sky = heaven3(T, A); scene.add(sky.x); ends.push(() => sky.end());
        const sun = new T.DirectionalLight(night ? "#9BB4D8" : "#FFD9B0", night ? 0.22 : 2.5), fill = new T.HemisphereLight(night ? "#1A2744" : "#C4D3F5", night ? "#0A1220" : "#8A7A5C", night ? 0.42 : 1.55); sun.position.set(...V.sun.map((v) => v * 800)); scene.add(sun, fill); scene.environment = S0.scene.environment; scene.environmentIntensity = night ? 0.12 : 0.45; world.updateMatrixWorld(true); await A.bake(ren, scene, world, sea ? [sky.x, sea.x] : [sky.x], rest); if (dead) throw new Error("closed");

        /* ---------- a soft shadow under what stands on the ground ---------- */
        const dark = document.createElement("canvas"); dark.width = dark.height = 64; { const c = dark.getContext("2d"), q = c.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, "rgba(5,12,30,1)"); q.addColorStop(1, "rgba(5,12,30,0)"); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }
        const dt = new T.CanvasTexture(dark), dm = new T.MeshBasicMaterial({ map: dt, transparent: true, depthWrite: false, opacity: 0.5 }), dg = new T.BufferGeometry(); dg.setAttribute("position", new T.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 3)); dg.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); dg.setIndex([0, 1, 2, 0, 2, 3]); ends.push(() => { dt.dispose(); dm.dispose(); dg.dispose(); });
        const shade = (r) => { const x = new T.Mesh(dg, dm); x.scale.set(r, 1, r); x.position.y = 4.2; x.renderOrder = 2; world.add(x); return x; };

        const v = new T.Vector3();
        /* ---------- the players ---------- */
        if (B) for (const n in B.HANDS) if (!POSE[n]) POSE[n] = pose(B.HANDS[n]); const crowd = makeCrowd(T), poseOf = (n, t) => (n === "jog" ? jog(pose({}), t, 1) : Array.isArray(n) ? mix(POSE[n[0]], POSE[n[1]], n[2]) : POSE[n] || POSE.stand);
        function person(look) {
            const b = crowd.body(look, 0.4), s = shade(soccer ? 62 : 34); if (soccer) b.mesh.scale.setScalar(1.92); world.add(b.mesh); const me = {
                spot: [0, 0], turn: 0, at(p, face) { me.spot = p; const [x, z] = at(g, p); b.mesh.position.set(x, 1, z); s.position.x = x + 8; s.position.z = z - 6; if (typeof face === "number") me.turn = face; else if (face) { const [fx, fz] = at(g, face); if (Math.hypot(fx - x, fz - z) > 1) me.turn = Math.atan2(fx - x, fz - z); } b.mesh.rotation.y = me.turn; return me; },
                pose(n, t = 0) { b.set(poseOf(n, t), 1.2 + t); if (B) hold(me, b.mesh, B.club(n)); return me; }, show(on) { b.mesh.visible = s.visible = !!on; return me; }, end() { if (!kids.delete(me)) return; b.dispose(); world.remove(s); } }; me.pose("stand"); kids.add(me); return me;
        }

        /** Their putter, in their hands at p, its head at q: made the first time it is needed. */
        function hold(me, mesh, at2) { if (!at2) { if (me.club) me.club.visible = false; return; } const [p, q] = at2; if (!me.club) { me.club = new T.Group(); put(B.putter(Math.hypot(...G.sub(q, p))), me.club); mesh.add(me.club); } me.club.visible = true; me.club.position.set(...p); me.club.quaternion.setFromUnitVectors(v.set(0, -1, 0), new T.Vector3(...G.unit(G.sub(q, p)))); }

        /** The light lights the track around it. */
        const halo = () => { const x = document.createElement("canvas"); x.width = x.height = 64; const c = x.getContext("2d"), q = c.createRadialGradient(32, 32, 3, 32, 32, 32); q.addColorStop(0, "rgba(255,240,170,1)"); q.addColorStop(0.35, "rgba(255,214,96,.75)"); q.addColorStop(1, "rgba(255,196,60,0)"); c.fillStyle = q; c.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(x), m = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }); t.colorSpace = T.SRGBColorSpace; ends.push(() => { t.dispose(); m.dispose(); }); return m; };
        /* ---------- the ball and the marks ---------- */
        const bm = g === "pace" ? S.mesh(bag().put("lamp", ...ballOf(g)).lamp(), S.lamp) : S.mesh(bag().put("smooth", ...(B ? B.ball() : ballOf(g))).solid(), S.solid), bs = shade(17); if (g === "pace") bs.material = halo(); bm.visible = bs.visible = false; bm.frustumCulled = false; world.add(bm);
        const ball = (p, roll = 0) => { bm.visible = bs.visible = !!p; if (!p) return; const [x, z] = at(g, p); bm.position.set(x, p[2] + 1, z); bm.rotation.set(-roll, roll * 0.35, 0); if (soccer) bm.scale.setScalar(1.28); bs.position.x = x + p[2] * 0.12; bs.position.z = z - p[2] * 0.08; const r = g === "pace" ? 62 : B ? 10 : (soccer ? 22 : 17) + p[2] * 0.03; bs.scale.set(r, 1, r); };
        /** Several balls at once, each its own color: [{ p: [x, y, h], c }]. */
        const many = []; const balls = (list) => { list.forEach((q, i) => { let o = many[i]; if (!o || o.c !== q.c) { if (o) { world.remove(o.m, o.s); o.m.geometry.dispose(); } o = many[i] = { c: q.c, m: S.mesh(bag().put("smooth", ...ballOf(g, 11, q.c)).solid(), S.solid), s: shade(17) }; o.m.frustumCulled = false; world.add(o.m); } const [x, z] = at(g, q.p); o.m.position.set(x, q.p[2] + 1, z); o.s.position.x = x + q.p[2] * 0.12; o.s.position.z = z - q.p[2] * 0.08; const r = 17 + q.p[2] * 0.03; o.s.scale.set(r, 1, r); }); many.forEach((o, i) => { o.m.visible = o.s.visible = i < list.length; }); };
        let drawn = []; const marks = (list) => { drawn.forEach((x) => { world.remove(x); x.geometry.dispose(); }); drawn = list && list.length ? put(lines(g, list), world) : []; };

        /* ---------- Bank Shot: this problem's hole, the cup (its own piece, since it can slide), the rail a student lays, and what stands beside the hole ---------- */
        const drop = (o) => { if (!o) return null; world.remove(o); o.traverse((x) => { if (x.geometry && x.geometry !== dg) x.geometry.dispose(); }); return null; }, group = (k, more = []) => { const o = new T.Group(); put(k, o); more.forEach((x) => o.add(x)); world.add(o); return o; }, spot = (x, z, r) => { const m = new T.Mesh(dg, dm); m.scale.set(r, 1, r); m.position.set(x, 4.4, z); m.renderOrder = 2; return m; };
        let green = null, cupG = null, pinG = null, barG = null; const sides = B ? [0, 1, 2, 3].map((i) => group(B.side(pics, i))) : [];
        const golf = B && {
            hole(t, zero) { green = drop(green); cupG = drop(cupG); pinG = drop(pinG); barG = drop(barG); green = group(B.green(t, zero), B.dark(t).map((q) => spot(...q))); cupG = group(B.cup(pics, { flag: !t.flag, cart: !!t.to })); golf.cup(t.cup); if (t.flag) { pinG = group(B.pin(pics)); const [x, z] = at(g, t.flag); pinG.position.set(x, 0, z); } B.corners(t).forEach(([x, z], i) => { sides[i].position.set(x, 0, z); }); const [a, b, c, d] = t.look; P3 = [[a, b, 0], [c, b, 0], [a, d, 0], [c, d, 0]].map(([x, y, h]) => { const [e, f] = at(g, [x, y]); return [e, h, f]; }); mid = [0, 0, 0]; frame(); { const q = sides[1].position; sides[1].visible = W > H && project([q.x / U[g], -q.z / U[g]], 88)[1] > 0; } },
            cup(p) { if (!cupG) return; cupG.visible = !!p; if (p) { const [x, z] = at(g, p); cupG.position.set(x, 0, z); } }, rail(r) { barG = drop(barG); if (r) barG = group(B.bar(r)); },
        };

        /* ---------- the camera: everything in VIEW fits the free part of the page ---------- */
        let P3 = V.pts.map(([x, y, h]) => { const [a, b] = at(g, [x, y]); return [a, h, b]; }), mid = P3.reduce((s, p) => [s[0] + p[0] / P3.length, 0, s[2] + p[2] / P3.length], [0, 0, 0]);
        const easeCam = (u) => u * u * (3 - 2 * u);
        let held = null, shot = "answer", camFrom = null, camTo = null, camT0 = 0, camMs = 1;
        const snapCam = () => ({ p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, e8: cam.projectionMatrix.elements[8], e9: cam.projectionMatrix.elements[9] });
        const applySnap = (s) => { cam.position.copy(s.p); cam.quaternion.copy(s.q); cam.fov = s.fov; cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] = s.e8; cam.projectionMatrix.elements[9] = s.e9; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(); };
        function frame() {
            cam.aspect = W / H; cam.fov = V.fov; const f = free || { x0: 0, y0: 0, x1: W, y1: H }, fw = Math.max(60, f.x1 - f.x0), fh = Math.max(60, f.y1 - f.y0), a = (V.down * Math.PI) / 180, round = ((V.turn || 0) * Math.PI) / 180, box = (d) => { cam.position.set(mid[0] + Math.sin(round) * Math.cos(a) * d, Math.sin(a) * d, mid[2] + Math.cos(round) * Math.cos(a) * d); cam.lookAt(mid[0], 0, mid[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const b = [1e9, 1e9, -1e9, -1e9]; for (const p of P3) { v.set(...p).project(cam); const x = (v.x * 0.5 + 0.5) * W, y = (0.5 - v.y * 0.5) * H; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
            let lo = 700, hi = soccer ? 48000 : 16000; for (let i = 0; i < 26; i++) { const d = (lo + hi) / 2, b = box(d); if (b[2] - b[0] <= fw && b[3] - b[1] <= fh) hi = d; else lo = d; } A.haze.value = soccer ? Math.max(16000, Math.min(28000, hi * 1.45)) : Math.max(9000, hi * 3.2); const b = box(hi), sx = (f.x0 + f.x1) / 2 - (b[0] + b[2]) / 2, sy = (f.y0 + f.y1) / 2 - (b[1] + b[3]) / 2;
            cam.projectionMatrix.elements[8] -= (2 * sx) / W; cam.projectionMatrix.elements[9] += (2 * sy) / H; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); plants.update(1.2, { x: cam.position.x, z: cam.position.z, yaw: Math.PI + round });
            held = { d: hi, a, round, sx, sy, answer: snapCam() };
        }
        /** Match cameras: answer stays the fitted math look; the others are stadium shots that still sit in the free part beside the card. */
        function poseShot(name) {
            if (gridMesh) gridMesh.visible = !soccer || name === "answer";
            if (!held || name === "answer" || !soccer) { applySnap(held.answer); return; }
            const Uf = U.field, pitchX = 8 * Uf, pitchZ = 5 * Uf, shift = () => { cam.projectionMatrix.elements[8] = held.answer.e8; cam.projectionMatrix.elements[9] = held.answer.e9; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(); plants.update(1.2, { x: cam.position.x, z: cam.position.z, yaw: Math.PI + held.round }); };
            cam.aspect = W / H;
            let look = [0, 36, -60];
            if (name === "arrive") { cam.fov = 38; cam.position.set(pitchX + 720, 640, pitchZ + 980); look = [-40, 80, 20]; }
            else if (name === "overhead") { cam.fov = 38; cam.position.set(3200, 12800, 9800); look = [1800, 0, 700]; }
            else if (g === "keeper") {
                if (name === "goal") { cam.fov = 30; cam.position.set(30, 188, 540); look = [0, 78, -5 * 60]; }
                else { cam.fov = 36; cam.position.set(70, 310, 1120); look = [0, 64, -160]; }
            } else if (name === "goal") { cam.fov = 30; cam.position.set(pitchX * 0.42, 640, pitchZ + 620); look = [pitchX * 0.78, 48, 40]; }
            else { cam.fov = 33; cam.position.set(16, 860, pitchZ + 1480); look = [0, 170, -120]; }
            cam.lookAt(look[0], look[1], look[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
            A.haze.value = name === "overhead" ? 52000 : Math.max(16000, Math.min(28000, cam.position.length() * 1.7));
            shift();
        }
        function setCamera(name = "answer", ms = 780) {
            if (!soccer || !held) return; const next = name === "intro" ? "answer" : name; if (name === "intro") { poseShot("broadcast"); shot = "broadcast"; }
            camFrom = snapCam(); poseShot(next); camTo = snapCam(); applySnap(camFrom); shot = next; camT0 = performance.now(); camMs = o.calm || ms <= 1 ? 1 : ms;
            if (camMs <= 1) applySnap(camTo);
        }
        const moving = () => soccer && camTo && camMs > 1 && performance.now() - camT0 < camMs;
        function tickCam() {
            if (!camTo) return; const u = Math.min(1, (performance.now() - camT0) / Math.max(1, camMs)), e = easeCam(u);
            cam.position.lerpVectors(camFrom.p, camTo.p, e); cam.quaternion.slerpQuaternions(camFrom.q, camTo.q, e); cam.fov = camFrom.fov + (camTo.fov - camFrom.fov) * e;
            cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] = camFrom.e8 + (camTo.e8 - camFrom.e8) * e; cam.projectionMatrix.elements[9] = camFrom.e9 + (camTo.e9 - camFrom.e9) * e; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
            if (u >= 1) { applySnap(camTo); camTo = null; if (gridMesh) gridMesh.visible = !soccer || shot === "answer"; }
        }
        function size(w, h, ratio, part) { W = Math.max(2, w); H = Math.max(2, h); dpr = ratio || dpr; free = part || null; ren.setPixelRatio(dpr); ren.setSize(W, H, false); frame(); if (shot !== "answer") poseShot(shot); }
        const project = (p, h = 0) => { const [x, z] = at(g, p); v.set(x, h, z).project(cam); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; };
        const head = (p) => project(p, soccer ? 196 : 128), pick = (px, py) => { v.set((px / W) * 2 - 1, 1 - (py / H) * 2, 0.5).unproject(cam); const c = cam.position, dy = v.y - c.y; if (dy >= -1e-6) return null; const t = -c.y / dy; return [(c.x + (v.x - c.x) * t) / U[g], -(c.z + (v.z - c.z) * t) / U[g]]; };
        const draw = () => { if (dead || lost) return; if (camTo) tickCam(); if (sea) sea.tick(0, 12, cam.position, { here: true }); ren.setScissorTest(false); ren.setViewport(0, 0, W, H); ren.render(scene, cam); };
        /* slower than 24 pictures a second for a while: fewer dots first, then plainer light */
        let late = 0; const slow = (ms) => { late = ms > 42 ? late + 1 : Math.max(0, late - 0.5); if (late < 14) return; late = 0; if (dpr > 1) { dpr = Math.max(1, dpr - 0.5); } else if (A.lvl.value < 2) A.lvl.value += 1; else if (dpr > 0.7) dpr = 0.7; else return; ren.setPixelRatio(dpr); ren.setSize(W, H, false); };
        size(canvas.clientWidth || 800, canvas.clientHeight || 500, 1); if (gridMesh) gridMesh.visible = true;
        return { kind: "3d", size, project, head, pick, person, ball, balls, marks, ...golf, draw, slow, end, setCamera, moving, info: () => ({ tris: ren.info.render.triangles, calls: ren.info.render.calls, dpr, lvl: A.lvl.value, shot }), rim: RIM };
    } catch (e) { end(); throw e; }
}
