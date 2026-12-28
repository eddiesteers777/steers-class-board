/* ==========================================
   Anchor Board — the Arcade Hall (Dec 22 2026, QUEUE 328): the 3D itself. A walk-around, first-person lobby for one student.
   Built on the class waiting room's code (its floor is js/lobby3d.js's) and the Student hub's 3D shapes. What stands where:
   js/hallStops.js. The page around it (panels, prompt, Game list): js/hallPage.js. Nothing in here saves or fetches.

   The rooms (Dec 24, QUEUE 375): this hall, the town's square outside its front door (js/town3d.js), and the Wardrobe across the square (js/ward3d.js). They stand on one
   map, js/hallStops.js WAYS says which doors join them, and a room is made the first time somebody comes near it. My Path is its own page: the ferry goes there.

   openHall(box, o) -> the hall, or an error: 3D won't start, the graphics were taken away while it opened, or quit() turned true. An error leaves
   nothing behind.
   o: { data: { pick (the machine under the spotlight), counts: [the games that count for their game work: each has a "Counts today" sign, js/countSign.js], games, open (is a class game open?), you }, board (js/hallBoard.js), free() (the part of the window the page leaves clear),
        you: what is this student's own, or null (the teacher): { work: [{ t, ty, due, go }], n (how many are to do), path: [{ t, n }] | null, stats: { lv, xp,
        coins, games }, tokens (null: no Store), look (their character), pet (js/pets3d.js id, or "": a small light leads them instead), sign (what it carries: "2 to do") }
        fair: true (the zip line to the fair's island runs), false (it stands there, and nobody can ride), or left out: this class has no fair, and nothing of it is there or loaded (QUEUE 387),
        sea: false when this class has no My Path at all (no ferry), walk: null when the ferry isn't running today, live: words when a class game is on (the town's boards show it)
        start: { room ("hall" | "town" | "ward"), x, z, yaw, pitch, park: true to start in Harbor Park, "west" or "north" at that stadium }: begin somewhere else than just inside the front door (yaw as h.place has it). That room is made first,
        and only that one; if it can't be, they begin in the hall and stuck(room) is told. rooms: { town: loader, ward: loader } (tests: a stand-in room).
        progress(0..1), quit() (true: the student left while it was opening), tier, force, manual (tests),
        near(stop | null), leaving(id), docked(id), undocked(), diving(on) (true or false; coming in to town on the ferry "home", on the zip line "in:zip"), dockKey(e, id), pressed(id, k) (a click on the machine
        in front of you, k 0; or on the leaderboard's desk, k 0 to 3: board back, board on, people up, people down), entered(room), opening(room | "park" | "") (they are standing at a door and what is behind it isn't ready yet), stuck(room) (it won't open), soon(e) (this click is the second half of a double
        click that brought you here: it may start a look round, never a step), petted() (a tap on their pet), used(e) (this key press already did something on the page), blink(), gone("lost" | "slow") }
   Where you are: dock is the stop you stepped up to (or are walking up to), inside is "" out in the hall, "in" moving into a screen, "on" the page
   has it, "out" coming back. Every call below is safe at any moment. Whatever was asked last wins: a walk or a push that is called off never
   runs what it was going to run, and one that arrives runs it once. gone("lost") comes after the hall has stopped itself; gone("slow") comes once,
   when the plainest picture is still too slow, and leaves the stopping to the page.
========================================== */
import * as T from "./vendor/three.min.js?v=3";
import * as G from "./shape3d.js?v=2";
import { makeStage } from "./stage3d.js?v=2";
import { makeMats, geo } from "./kid3d.js?v=5";
import { floor } from "./lobby3d.js?v=5";
import { flat, sheet, ground, seen } from "./hallKit.js?v=5";
import { tv } from "./hallTube.js?v=1";
import { STOPS, BAYS, stop, facing, isCab, isGame, isPlay, isTable, TABLE_Y, inWard, bayAt, floors, wallAhead, ROOMS, WAYS, W as WARDROOM, X, Z, NZ, EAST, WALL, TOP, OPEN_Y, EYE, WALK, TURN } from "./hallStops.js?v=13";
import { DOCK, SQUARE, toTown, toHall, overCourt, fairStop } from "./townMap.js?v=20";   // and it puts the town's stops in ROOMS
import { within as inPark } from "./parkMap.js?v=16";
import { makeDoors, HALF, HIGH } from "./hallDoors.js?v=12";
import { cabinet, topper } from "./hallCabs.js?v=10";
import { furnish } from "./hallThings.js?v=13";
import { SHOWS } from "./cabScreens.js?v=26";   // every machine's show, and the signs of the ones the Arcade page had first
import { ready, won, at as atCab, W as SW, H as SH } from "./hallScreens.js?v=9";
import { cabArts } from "./hallArt.js?v=10";
import { posters, outBoard } from "./hallSigns.js?v=13";
import { denArt } from "./hallDen.js?v=15";
import { makePlaces } from "./hallPlace.js?v=32";
import { makeRig } from "./hallRig.js?v=13";
import { makeGlow } from "./hallGlow.js?v=13";
import { makeTickets } from "./hallTickets.js?v=17";
import { makeParty } from "./hallParty.js?v=13";
import { makeCrew } from "./hallCrew.js?v=5";
import { makeCounts } from "./countSign.js?v=1";
import { onlySeen } from "./onlySeen.js?v=2";
import { makeLevel } from "./outLevel.js?v=1";
const { rgb, ring, WORLD, mul, merge, D2R, smooth, clamp, mixN } = G;

export const HOME = { x: 0, z: 392, yaw: 0, pitch: 0.01 };
/** How long the slow push into a machine's screen takes, in seconds; into anything else; and through the class game's gate, where a game may be about to start. */
const SLOW = 3.1, PUSH = { gate: 1.5, pitch: 2.6, table: 1.7 }, slowOf = (s) => (isCab(s) ? SLOW : PUSH[s.kind] || 2.2);
/** What the push ends on, for a stop that isn't a machine: how wide and tall it is, its middle, and how far out from the stop it is. */
const INTO = { gate: [66, 66, 78, 3], show: [118, 90, 106.5, 1], store: [128, 66, 112, -14], case: [128, 66, 112, -14], easel: [84, 62, 92, 2], mouth: [90, 118, 78, 1] };
/** How far the view reaches in each room: out on the square it goes to the horizon. How long the ferry takes to pull away, in seconds. */
const FAR = { hall: 3400, town: 12000, ward: 3400 }, SAIL = 3;
/** How sharp the picture is at each step down (0 is the best): at most this many dots a pixel, and this many dots in all. */
const SHARP = [2, 1.5, 1, 0.75], DOTS = [22e5, 12e5, 8e5, 5e5];

export async function openHall(box, o) {
    const way = { out() {} }; try { return await build(box, o, way); } catch (e) { way.out(); throw e; }
}

async function build(box, o, way) {
    const canvas = document.createElement("canvas"); canvas.className = "h3d"; canvas.setAttribute("aria-hidden", "true");
    const S = makeStage(T, canvas), ren = Object.assign(S.renderer, { autoClear: false }), scene = S.scene, cam = S.cam, ends = [], C = { nv: rgb("#081B45"), bl: rgb("#173F86"), lt: rgb("#B9D3EE"), am: rgb("#F2B33D") };
    ren.info.autoReset = false; for (const [k, q] of [["navy", "nv"], ["blue", "bl"], ["light", "lt"], ["amber", "am"]]) C[k] = new T.Color(...C[q]);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, kinds = makeMats(T), used = new Set(), mats = (k, e) => { const m = kinds(k, e); used.add(m); return m; };
    let dead = false, opened = false, raf = 0, last = 0, drawn = 0, t = 0, W = 0, H = 0, px = 0, tier = o.tier || 0, asleep = false;
    way.out = stopAll; ends.push(() => { used.forEach((m) => m.dispose()); scene.environment.dispose(); S.key.dispose(); });
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (dead) return; stopAll(); if (opened && o.gone) o.gone("lost"); });
    /** Let the page breathe between the heavy steps, so "Opening the hall" keeps moving on a slow Chromebook. k: how far along we are. ms: wait at least this long. */
    const begin = o.start && o.start.room && o.start.room !== "hall" && STOPS.some((s) => s.id === "town") && !(o.start.room === "ward" && o.data.shut && o.data.shut.ward) ? o.start : null; let share = begin ? 0.7 : 1;   // a room to make besides the hall: the bar keeps a part for it
    let held = 0; const breathe = async (k, ms = 0) => { if (o.progress) o.progress(k * share); if (!o.manual && (ms || performance.now() - held > 16)) { await (o.breathe && !ms ? o.breathe() : new Promise((r) => setTimeout(r, ms))); held = performance.now(); } if (dead || (o.quit && o.quit())) throw new Error(dead ? "the graphics were taken away" : "left before the hall opened"); };
    const ink = async (sh, a, b) => { for (let i = 1; !sh.work(o.manual ? Infinity : 24); i++) await breathe(b - (b - a) / i); };   // paint a picture sheet, a little at a time
    const add = (p) => { scene.add(p.x); ends.push(p.end); return p; };

    /* ---------- a cabinet can squash and stretch: only the machines' own materials know how ---------- */
    const BN = new Float32Array(8), bouncy = (m) => {
        const was = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : ""; m.onBeforeCompile = (s, r) => { if (was) was.call(m, s, r); s.uniforms.bn = { value: BN }; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform vec4 bn[2];").replace("#include <begin_vertex>", "#include <begin_vertex>\nfor(int i=0;i<2;i++){vec2 bq=transformed.xz-bn[i].xy;if(dot(bq,bq)<bn[i].z){transformed.y*=1.+bn[i].w;transformed.xz=bn[i].xy+bq*(1.-bn[i].w*.6);}}"); }; m.customProgramCacheKey = () => key + "-bn" + m.type; return m; };

    /* ---------- the picture sheets, the cabinets, the furniture ---------- */
    await breathe(0.02); const sh = sheet(2048), csh = sheet(2048), msh = STOPS.some((s) => isCab(s) && s.solo) ? sheet(1536) : null, dsh = STOPS.some(isTable) ? sheet(1024) : null, ns = sheet(1024), ys = sheet(2048), yours = [], solid = {}, put = (k, g) => (solid[k] = solid[k] || []).push(g), cabSolid = {}, cabPut = (k, g) => (cabSolid[k] = cabSolid[k] || []).push(g), signs = [], cabSigns = [], moreSigns = [], glowSigns = [], out = { sign: (g) => cabSigns.push(g) }, screens = [];
    const CABS = STOPS.filter(isCab), arts = Object.assign(cabArts(csh, CABS.filter((s) => !s.solo)), msh ? cabArts(msh, CABS.filter((s) => s.solo)) : {}), N = CABS.length; await ink(csh, 0.02, msh ? 0.12 : 0.16); if (msh) await ink(msh, 0.12, 0.16);
    for (const [i, s] of CABS.entries()) {
        await breathe(0.16 + (0.3 * i) / N); const c = cabinet(s, arts[s.id], cabPut, s.solo ? { sign: (g) => moreSigns.push(g) } : out), tg = geo(T, topper(s.id, s.c)), top = new T.Mesh(tg, mats("gloss")); top.position.set(c.o[0] + facing(s.yaw)[0] * -8, 145, c.o[2] + facing(s.yaw)[1] * -8); top.frustumCulled = false; scene.add(top); ends.push(() => tg.dispose());
        const cv = document.createElement("canvas"); cv.width = SW; cv.height = SH; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; const m = tv(T, tex, SH, BN), f = flat(); f.quad(...c.quad, [1, 1, 1]); const g = geo(T, f.done()), mesh = new T.Mesh(g, m); mesh.frustumCulled = false; scene.add(mesh); ends.push(() => { g.dispose(); m.dispose(); tex.dispose(); });
        await breathe(0.16 + (0.3 * (i + 0.5)) / N); const run = SHOWS[s.id](s.c), q = cv.getContext("2d", { willReadFrequently: true }), far = calm ? 1.56 : 7.8; for (let k = 0; k <= 8; k++) run(q, (far * k) / 8);   // already mid-game when you walk in
        screens.push({ s, mesh, m, tex, run, g: q, quad: c.quad, top, wait: 0, mode: "", m0: 0, n: 0, awake: false, amp: 0, bt: 9, spin: Math.random() * 6, lit: 0.8 });
    }
    const scrOf = (id) => screens.find((x) => x.s.id === id);
    /** A knock or a hop: the cabinet squashes, stretches and settles. */
    const bump = (id, a) => { const q = scrOf(id); if (!q || calm) return; q.amp = a; q.bt = 0; };

    await breathe(0.46); const F = furnish(T, { scene, mats, C, sh, ns, ys, put, signs, yours, glowSigns, board: o.board, data: o.data, calm, ends }), { lbX } = F; await breathe(0.5);
    const posterRects = posters(sh), outRect = STOPS.some((s) => s.id === "town") ? outBoard(sh, !(o.data.you && o.data.you.sea === false)) : null; await ink(sh, 0.5, 0.57); await ink(ys, 0.57, 0.6); await ink(ns, 0.6, 0.62); const denRects = dsh && denArt(dsh); if (dsh) await ink(dsh, 0.62, 0.63);
    const paint = new T.MeshBasicMaterial({ map: sh.tex(), vertexColors: true, toneMapped: false }), yPaint = new T.MeshBasicMaterial({ map: ys.tex(), vertexColors: true, toneMapped: false }), cabPaint = bouncy(new T.MeshBasicMaterial({ map: csh.tex(), vertexColors: true, toneMapped: false })), morePaint = msh && bouncy(new T.MeshBasicMaterial({ map: msh.tex(), vertexColors: true, toneMapped: false })), lit = new T.MeshBasicMaterial({ map: ns.tex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }); ends.push(() => { if (dsh) dsh.end(); paint.dispose(); yPaint.dispose(); cabPaint.dispose(); if (msh) { morePaint.dispose(); msh.end(); } lit.dispose(); sh.end(); csh.end(); ns.end(); ys.end(); });

    /* ---------- the floor and its shine ---------- */
    const right = BAYS.length ? EAST : X, tiles = add(floor(C, { COLS: Math.round((right + X) / 56), ROWS: Math.round((NZ + Z) / 56), FZ: (Z - NZ) / 2 })), slid = (tiles.x.position.x = (right - X) / 2), fm = tiles.x.material, was = fm.onBeforeCompile; fm.onBeforeCompile = (s) => { was(s); s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "float fz=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.);diffuseColor.a=mix(1.,mix(.93,.62,fz),saturate((1.-opacity)/.13));\n#include <opaque_fragment>"); }; fm.customProgramCacheKey = () => "hall-tile";
    const ug = geo(T, G.surf(1, 1, (u, v) => [-X + u * (right + X), -TOP - 4, -NZ + (1 - v) * (Z + NZ)], mul(C.nv, 0.3), { round: false, flip: false })), under = new T.Mesh(ug, mats("glow")); under.frustumCulled = false; scene.add(under); ends.push(() => ug.dispose());
    const EYES = [[24 - X, right - 24], [50, 190], [30 - NZ, Z - 20]];   // everywhere the view can ever be, x, y and z (tools/hub/hall/core-e2e.mjs checks it)
    const facing3 = (g, below) => { const q = seen(T, g, below ? [EYES[0], [-EYES[1][1], -EYES[1][0]], EYES[2]] : EYES); ends.push(() => q.dispose()); return q; };   // below: the shape as the floor mirrors it
    const trims = (m) => /* 0: only its front is ever drawn */ m.material.side === 0 && !m.isInstancedMesh && !!m.geometry.index;
    const twins = []; function mirrorAll(list, own, trim) { list.forEach((m) => { const cut = trim && trims(m), q = new T.Mesh(cut ? facing3(m.geometry, true) : m.geometry, m.material); if (cut && !m.castShadow) m.geometry = facing3(m.geometry, false); q.scale.y = -1; q.frustumCulled = false; q.renderOrder = -1; q.visible = tier === 0; scene.add(q); twins.push(q); own.push(() => { scene.remove(q); twins.splice(twins.indexOf(q), 1); }); }); }

    /** How much the floor shines, 0 to 1. Seen through the front door from the square it doesn't (that would draw the hall twice, on top of the town), and it comes up softly as you walk in. */
    let polish = 1; const buff = (k) => { polish = k; fm.opacity = 1 - 0.13 * k; under.visible = k > 0; for (const q of twins) q.visible = k > 0; };

    /* ---------- join the still things into a few big shapes ---------- */
    const stills = [], cabMats = {}, join = async (set, how, at) => { for (const k of Object.keys(set)) { await breathe(at); const g = geo(T, merge(set[k])), shelf = k === "shelf", m = new T.Mesh(g, how(shelf ? "glow" : k)); m.castShadow = m.receiveShadow = k !== "glow" && !shelf; m.frustumCulled = false; scene.add(m); if (shelf) m.geometry = facing3(g, false); else stills.push(m); ends.push(() => g.dispose()); } };   // shelf: what stands on a lit shelf, too far from the floor to show in it
    await join(solid, (k) => mats(k), 0.64); await join(cabSolid, (k) => cabMats[k] || (cabMats[k] = bouncy(mats(k, { cab: 1 }))), 0.68);
    for (const [list, mat, late] of [[signs, paint, 0], [yours, yPaint, 0], [cabSigns, cabPaint, 0], [moreSigns, morePaint, 0], [glowSigns, lit, 5]]) { if (!list.length) continue; const g = geo(T, merge(list)), m = new T.Mesh(g, mat); m.frustumCulled = false; if (late) m.renderOrder = late; scene.add(m); stills.push(m); ends.push(() => g.dispose()); }
    screens.forEach((s) => stills.push(s.mesh)); stills.push(lbX); mirrorAll(stills, [], true);

    /* ---------- light, tickets, confetti, the room ---------- */
    await breathe(0.72); const glow = makeGlow(T, { scene, C, calm, pick: o.data.pick, bn: BN, open: !!o.data.open }); ends.push(() => glow.end());
    const party = makeParty(T, { scene, calm }), tickets = makeTickets(T, { scene, calm, floor: fm, done(s) { const [a, b] = facing(s.yaw); bump(s.id, 0.04); glow.flash(s.id, 1); party.burst([s.x + a * 10, 150, s.z + b * 10], { n: 60, colors: [rgb(s.c), C.am, [1, 1, 1]], up: 170, wide: 130 }); } }); ends.push(() => { tickets.end(); party.end(); });
    /** How plain the board game room is drawn on a slow device (js/denSkin.js level). */
    const plainer = () => (tier > 2 ? 2 : tier ? 1 : 0);
    await breathe(0.75); ren.shadowMap.autoUpdate = false; const places = makePlaces(T, { scene, ren, C, mats, paint, posterRects, out: outRect, mirrorAll, calm, denRects, denPic: dsh && dsh.tex(), low: plainer() }); ends.push(() => places.end()); await places.build(() => breathe(0.76)); await breathe(0.78); const rig = makeRig(T, { S, scene, ren, C }); rig.look();
    const only = onlySeen(T, { round: BAYS.length ? [120, -110] : [0, -110] }); only.all(scene, (x) => x.material.isShaderMaterial && !screens.some((q) => q.m === x.material)); ends.push(only.end);   // of the joined shapes, only what is in view is drawn
    // from inside the board game room, looking away from the hall, none of the hall is drawn: its machines, its sky, its shine go to a layer no camera looks at
    const DEN = BAYS.find((b) => b.den), rest = []; let shutOut = false; if (DEN) { only.behind({ x: X + WALL / 2, z0: DEN.z0 - 12, z1: DEN.z1 + 12, o0: DEN.o0, o1: DEN.o1, top: OPEN_Y }); const B = new T.Vector3(); scene.updateMatrixWorld(true); scene.traverse((m) => { if (!m.isMesh || m.isInstancedMesh || !m.geometry.attributes.position) return; const g = m.geometry; g.computeBoundingBox(); const { min: a, max: b } = g.boundingBox; B.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2).applyMatrix4(m.matrixWorld); const wide = Math.max(b.x - a.x, b.z - a.z); if (m.scale.y < 0 || m.renderOrder <= -3 || (wide < 400 && !(B.x > X && B.z > DEN.z0 - 12 && B.z < DEN.z1 + 12)) || m === tiles.x) rest.push([m, m.layers.mask]); }); }
    const veil = () => { const on = DEN && !only.peek(cam); if (on === shutOut) return; shutOut = on; for (const [m, was] of rest) if (on) m.layers.set(2); else m.layers.mask = was; };
    // a ring on the floor where a tap sends you
    const rg = geo(T, merge([ring([0, 0, 0], WORLD, 16, 1.2, C.am, { nu: 5, nv: 32 }), ring([0, 0, 0], WORLD, 8, 0.9, C.lt, { nu: 5, nv: 24 })])), rm = new T.Mesh(rg, mats("glow")); rm.visible = false; scene.add(rm); ends.push(() => rg.dispose());

    /* ---------- what you can't walk through: the machines, the leaderboard's desk, the furniture ---------- */
    const SOLID = [...F.solid]; for (const s of STOPS) {
        if (s.kind === "door") continue; if (s.kind === "board") for (const k of [-36, 0, 36]) SOLID.push([k, s.z + 38, 34]);
        else if (s.wide) { const [a, b] = facing(s.yaw), w = s.wide / 2 - 24; for (const k of [-w, 0, w]) SOLID.push([s.x + b * k, s.z - a * k, 44]); }
        else if (isCab(s)) { SOLID.push([s.x, s.z, s.solo ? 50 : 46]); }
        else if (isTable(s)) SOLID.push([s.x, s.z, s.round ? 42 : 34, 1]);
    }
    for (const b of BAYS) if (b.solid) SOLID.push(...b.solid);
    const land = ground(SOLID, { x1: X - 34, z0: 40 - NZ, z1: Z - 30, me: 16, rooms: floors() });
    // the pet (or the small light) that knows what is due. Their character is in the Wardrobe
    const you = o.data.you || null, crew = makeCrew(T, { scene, mats, calm, land, home: { x: -84, z: 200 }, C }); ends.push(() => crew.end()); if (you) crew.dress(you);

    /* ---------- where you are ---------- */
    const P = { x: HOME.x, z: HOME.z, y: EYE, yaw: HOME.yaw, pitch: HOME.pitch, vx: 0, vz: 0, fov: 0, sx: 0, sy: 0 }, keys = new Set(), stick = { x: 0, y: 0 }, set = { look: 1, wide: 66, jump: calm, bob: !calm };   // fov 0: as wide as the student likes it
    let noPark = !!(o.data.shut && o.data.shut.park), go = null, dock = null, near = null, mark = null, drag = null, stand = "spot", inside = "", low = 0;   // stand: where you are at a stop, "spot" up close or "win" further back while it pays out. low: how far the lights are down
    /* ---------- the rooms. All on one map; R is the one you are in. What is behind a door is made the first time you come near it (the town: js/town3d.js, the
       Wardrobe: js/ward3d.js), so nobody waits for it on the way in ---------- */
    const level = makeLevel({ gl: ren.getContext(), slot: o.force ? null : undefined, start: o.force ? o.level || 0 : null }); ends.push(level.end); let beenOut = false;   // how detailed the outside is on this device: High, Medium or Low
    const HALL = { id: "hall", scene, stops: STOPS, land, at: [] }, rooms = { hall: { id: "hall", room: HALL }, town: { id: "town", room: null, making: null }, ward: { id: "ward", room: null, making: null } }; let R = HALL, ward = null, over = null, trying = null, view = ["body", 0]; const jobs = [];
    const built = STOPS.some((s) => s.id === "town") ? WAYS : [], noFerry = !!you && you.sea === false, fair = fairStop(!!built.length && !!you && you.fair != null), townStops = built.length ? ROOMS.town.stops.filter((s) => !(noFerry && (s.id === "ferry" || s.id === "lob-ferry"))) : [], NOROOM = {};   // the teacher's hall has its doors painted on the wall, and nothing behind them
    /** Every pair of doors, seen from the room its name is on (from). deep(p): how far past the door p is (under 0 on the from side), across(p): how far to its side, at(d): the
        place d past it, toward(x, z): how much of a step goes in. yaw: looking in. out: looking back. box: the corners of the doorway. doors: made when a room they are in is. */
    const ways = built.map((q) => {
        const s = stop(q.id), [a, b] = facing(s.yaw), mx = s.x - a * 8, mz = s.z - b * 8, none = { k: 0, want: 0, closed: false, x: null, quick() {}, step() {}, home() {}, end() {}, shut(on) { none.closed = !!on; } }, w = { id: q.id, back: q.back, from: rooms[q.from], to: rooms[q.to], doors: none, yaw: Math.atan2(a, b), out: Math.atan2(-a, -b), deep: (p) => (mx - p.x) * a + (mz - p.z) * b, across: (p) => (p.x - mx) * b - (p.z - mz) * a, at: (d) => ({ x: mx - a * d, z: mz - b * d }), toward: (x, z) => -(x * a + z * b), box: [],
            real() { if (w.doors !== none) return; w.doors = makeDoors(T, { C, calm, id: q.id, at: { x: s.x, z: s.z, yaw: s.yaw } }); w.doors.shut(none.closed); } };
        for (const u of [-HALF, HALF]) for (const y of [0, HIGH]) for (const d of [-8, 8]) w.box.push([mx + u * b - a * d, y, mz - u * a - b * d]); w.doors.shut(!!(o.data.shut && o.data.shut[q.id])); return w;
    }); ends.push(() => { for (const r of [rooms.town, rooms.ward]) if (r.built) r.built.end(); ways.forEach((w) => w.doors.end()); jobs.splice(0).forEach((f) => f()); });
    /** Which side of a pair you are on: 1 where its name is, -1 behind it, 0 when neither side is the room you are in. And the room on its other side. */
    const side = (w) => (w.from.room === R ? 1 : w.to.room === R ? -1 : 0), beyond = (w) => (side(w) > 0 ? w.to : w.from);
    /** The pair a door stop belongs to. The room a stop stands in. The pairs between the room you are in and another, nearest first: they stand in a row, hall, town, Wardrobe. */
    const doorOf = (id) => ways.find((w) => w.id === id || w.back === id), roomOf = (id) => (STOPS.some((s) => s.id === id) ? rooms.hall : townStops.some((s) => s.id === id) ? rooms.town : ways.length && ROOMS.ward.stops.some((s) => s.id === id) ? rooms.ward : null), LINE = ["hall", "town", "ward"];
    const path = (to) => { const a = LINE.indexOf(R.id), b = LINE.indexOf(to.id); return a < b ? ways.slice(a, b) : ways.slice(b, a).reverse(); }, wardWay = ways.find((w) => w.id === "ward"), known = (id) => !!roomOf(id), shutTo = (id) => !!wardWay && wardWay.doors.closed && (roomOf(id) === rooms.ward || id === "ward");
    /** Each pair stands in the room you are in, or in the one you can see it across (the town), or nowhere. Its name is lit on its own side only, whichever room it is drawn with. */
    function hang() { for (const w of ways) { const at = side(w) ? R : rooms.town.room; if (!at) continue; w.real(); w.doors.home(w.from.room ? w.from.room.scene : NOROOM); if (w.doors.x.parent !== at.scene) at.scene.add(w.doors.x); w.doors.x.traverse((m) => { if (m.isMesh && !m.material.transparent) m.renderOrder = at.id === "town" ? -101 : 0; }); } } hang();   // the town's own "hole" in a doorway is drawn at -100 and stops whatever is behind it: open leaves that swing in behind it go first
    /** Doors with a room to be seen through them right now. */
    const ajar = () => (tier < 2 ? ways.filter((w) => side(w) && beyond(w).room && w.doors.k > 0.01) : []);
    /* The signs over the games that count (Dec 25, QUEUE 391): one draw for the hall and one for the town, made the first time there is something to hang them on, and never for a class with no game work. */
    let counted = (o.data.counts || []).slice(); const hung = new Map(); ends.push(() => hung.forEach((q) => q.end()));
    const signsIn = (r) => { let q = hung.get(r); if (!q && counted.length) { q = makeCounts(T, r.scene, r.stops.filter((s) => isGame(s) || isPlay(s)).map((s) => ({ id: s.id, x: s.x, z: s.z, y: isPlay(s) ? 176 : isTable(s) ? 112 : 184, big: isPlay(s) ? 1.5 : 1 }))); q.set(counted); hung.set(r, q); } return q; };
    const aspect = () => (W && H ? W / H : 16 / 9), room = () => (o.free ? o.free() : { w: 1, h: 1, x: 0, y: 0 }), tanD = (a) => Math.tan((a * D2R) / 2), wideOf = () => (aspect() < 0.8 ? clamp(set.wide + 12, 60, 88) : set.wide);
    /** How far back you can go from something in a room off the hall before its wall is behind you: d, or less, and never under least. */
    const roomy = (s, yaw, d, least) => { const b = bayAt(s.x, s.z), f = facing(yaw)[1]; if (!b || R !== HALL) return d; while (d > least && (s.z + f * d < b.z0 + 14 || s.z + f * d > b.z1 - 14)) d -= 6; return d; };
    /** Where to stand for a stop, and how to look at it so it fills the space the page leaves free (stepping back if it has to). At a machine that is
        everything from the front of its buttons to the top of its name. */
    function spotOf(s) {
        const [a, b] = facing(s.yaw + (s.view || 0)), q = room(), wide = q.w * aspect(), half = (s.wide || 64) / 2 + 2, most = roomy(s, s.yaw + (s.view || 0), 560, 120); let d, y, up = 0, k;   // k: how much there is to see, up and down
        if (s.kind === "zip") { const tall = aspect() < 0.8, { spot: p, mid: m } = s; return { x: p.x, z: p.z, y: EYE, yaw: Math.atan2(p.x - m.x, p.z - m.z) + (tall ? 0.2 : 0), pitch: 0.26, fov: clamp((2 * Math.atan(0.66 / wide)) / D2R, 60, 84), sx: q.x, sy: q.y }; }   // back on the walk, so the whole station is in the picture
        if (isTable(s)) { const tall = aspect() < 0.8, d = tall ? (s.id === "four" ? 98 : 88) : 63; return { x: s.x + a * d, z: s.z + b * d, y: tall ? 92 : 84, yaw: Math.atan2(a, b), pitch: tall ? -0.36 : -0.33, fov: tall ? 74 : 60, sx: q.x, sy: q.y }; }   // sitting down
        if (isCab(s)) { y = 106; d = 88; do { d += 4; const top = Math.atan((142 - y) / (d - 10)), low = Math.atan((y - 71) / (d - 31)); up = (top - low) / 2; k = Math.max(Math.tan((top + low) / 2) / q.h, half / (d - 31) / wide); } while (k > tanD(74) && d < most); }
        else { const out = s.kind === "board" ? 0 : 8, need = Math.max(s.fit[1] / q.h, (s.fit[0] + (sit ? 44 : 0)) / wide) / 2; y = s.fit[2]; d = clamp(need / tanD(74) + out, s.at, 560); k = need / (d - out); }
        return { x: s.x + a * d, z: s.z + b * d, y, yaw: Math.atan2(a, b), pitch: up, fov: clamp((2 * Math.atan(k)) / D2R, 20, 88), sx: q.x, sy: q.y };
    }
    /** Back far enough to see the whole machine and the floor in front of it. */
    function winOf(s) { const [a, b] = facing(s.yaw + (s.win || 0)), q = room(), w = (s.wide || 64) + 40, h = 196, need = Math.max(h / q.h, w / q.w / aspect()), d = roomy(s, s.yaw + (s.win || 0), clamp(need / 2 / tanD(56), 222, 340), 200); return { x: s.x + a * d, z: s.z + b * d, y: 112, yaw: Math.atan2(a, b), pitch: Math.atan2(56 - 112, d - 20), fov: clamp((2 * Math.atan(need / 2 / Math.hypot(d - 20, 56))) / D2R, 24, 74), sx: q.x, sy: q.y }; }
    /** Right up against a machine's screen (or what a stop shows), square on, so its picture fills the whole view. */
    function intoOf(s) {
        if (isPlay(s)) return overCourt(s.id, aspect());   // a park game: up over its court, where its own camera stands
        if (inWard(s.id)) return ward.shot(view[0], view[1], room(), aspect());
        if (isTable(s)) { const [a, b] = facing(s.yaw), up = s.id === "four", d = up ? 44 : 16; return { x: s.x + a * d, z: s.z + b * d, y: TABLE_Y + (up ? 20 : 46), yaw: Math.atan2(a, b), pitch: up ? 0 : -1.24, fov: 44, sx: 0, sy: 0 }; }   // leaning in over the board
        if (!isCab(s)) { const [w, h, y, f] = INTO[s.kind], [a, b] = facing(s.yaw), d = Math.max(16, Math.min(h, w / aspect()) / 2 / tanD(36)); return { x: s.x + a * (f + d), z: s.z + b * (f + d), y, yaw: Math.atan2(a, b), pitch: 0, fov: 36, sx: 0, sy: 0 }; }
        const F = 36, q = scrOf(s.id).quad, c = [0, 1, 2].map((k) => (q[0][k] + q[1][k] + q[2][k] + q[3][k]) / 4), e = [0, 1, 2].map((k) => q[1][k] - q[0][k]), u = [0, 1, 2].map((k) => q[3][k] - q[0][k]), w = Math.hypot(...e), h = Math.hypot(...u);
        const n = [(e[1] * u[2] - e[2] * u[1]) / w / h, (e[2] * u[0] - e[0] * u[2]) / w / h, (e[0] * u[1] - e[1] * u[0]) / w / h], d = Math.min(h * 0.93, (w * 0.93) / aspect()) / 2 / tanD(F);
        return { x: c[0] + n[0] * d, y: c[1] + n[1] * d, z: c[2] + n[2] * d, yaw: Math.atan2(n[0], n[2]), pitch: -Math.asin(clamp(n[1], -1, 1)), fov: F, sx: 0, sy: 0 };
    }
    /** Where the view belongs right now, at the stop you are at. */
    const viewOf = (s) => (inside === "in" || inside === "on" ? intoOf(s) : stand === "win" ? winOf(s) : spotOf(s));
    const turnTo = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)), smoother = (u) => { const x = clamp(u, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
    const full = (q) => ({ x: q.x, z: q.z, y: q.y || EYE, yaw: q.yaw, pitch: q.pitch || 0, fov: q.fov || 0, sx: q.sx || 0, sy: q.sy || 0 }), snap = (q) => Object.assign(P, full(q), { vx: 0, vz: 0 });
    /** Walk somewhere along the floor. pull: how fast. begun: runs once the walk is under way. */
    function travel(to, done, { pull = 330, jump = set.jump, begun } = {}) {
        keys.clear(); left = ""; P.vx = P.vz = 0; to = full(to); go = null; if (jump) { if (begun) begun(); if (o.blink) o.blink(); snap(to); if (done) done(); return; }
        const way = R.land.way(P.x, P.z, to.x, to.z); go = { way, ex: to.x, ez: to.z, to, from: full(P), k: 0, dur: clamp(way.len / pull + 0.35, 0.5, (pull < 300 ? 4.6 : 2.4 + 0.7 * clamp((way.len - 760) / 500, 0, 1) + (R.id === "town" ? 0.9 * clamp((way.len - 1260) / 700, 0, 1) + 1.6 * clamp((way.len - 1960) / 1400, 0, 1) : 0)) * (R.id === "town" ? 1.25 : 1)), done, wait: 0, fast: 1, into: false }; if (begun) begun();
    }
    /** Move the view itself: into a screen, or back out of one. */
    function glide(to, dur, done, { wait = 0, into = false, mid } = {}) {   // mid: [is it time?, what to do then], once on the way
         keys.clear(); P.vx = P.vz = 0; go = { way: null, to: full(to), from: full(P), k: 0, dur, done, wait, fast: 1, into, mid }; }
    /** The student takes over (a key, the pad, a drag): stop strolling. Never while the view is still inside a machine. */
    const halt = () => { if (!go || dock || !R.land.open(P.x, P.z)) return false; go = null; mark = null; return true; };
    /** Something new was asked while the view was still backing out of a screen: call that finished, right where it is. */
    const landed = () => { if (inside !== "out") return; const g = go; go = null; if (g && g.done) g.done(); else inside = ""; };
    const setNear = (s) => { if (s === near) return; near = s; if (o.near) o.near(s); }, setLow = (k) => { if (low === k) return; low = k; if (R === HALL) rig.dim(smooth(k)); else R.dim(smooth(k)); };
    /** What a machine's screen shows. m: "" its own demo, "ready" for the push in, "won" n XP. */
    function mode(id, m, n = 0) { for (const q of screens) { const me = q.s.id === id; if (!me && !q.mode) continue; q.mode = me ? m : ""; q.m0 = t; q.n = n; q.wait = 9; } }
    /** Your pet on the way to something: lead is how far along you are (js/hallCrew.js), and where it sits down when you get there. */
    let left = "", sit = null; const lead = { on: false, k: 0, len: 0, at: null }, seatBy = (s) => { const [a, b] = facing(s.yaw); return { x: s.x + a * 44 - b * 52, z: s.z + b * 44 + a * 52 }; };
    const undock = () => { dock = null; sit = null; mode("", ""); if (o.undocked) o.undocked(); };

    /* ---------- through a door ---------- */
    const OPEN = { town: () => import("./town3d.js?v=27"), ward: () => import("./ward3d.js?v=30") }, MAKE = { town: "openTown", ward: "openWard" };
    /** Make a room (r: one of rooms), once. Its first pictures are drawn a few at a time inside the pictures of the room you are in (jobs), so nothing flickers. */
    function load(r) {
        return r.making || (r.making = (async () => {
            const make = (await (o.rooms && o.rooms[r.id] ? o.rooms[r.id]() : OPEN[r.id]()))[MAKE[r.id]]; if (dead) throw new Error("left"); const rest = () => (o.manual ? Promise.resolve() : (o.breathe ? o.breathe() : new Promise((r) => setTimeout(r, 0))).then(() => { if (dead) throw new Error("left"); }));
            const w = await make(T, { ren, rank: level.k, env: scene.environment, C, calm, you, home: !!o.home, store: !!you && you.tokens != null, rest, ink: async (sh) => { while (!sh.work(o.manual ? Infinity : 8)) await rest(); }, hear: (what, k) => { if (o.hear) o.hear(what, k); } });
            if (dead) { w.end(); throw new Error("left"); } r.built = w; w.id = r.id; w.at = atOf(w.stops); if (w.shutPark) w.shutPark(noPark);
            if (!o.manual) {
                const all = w.warm(), kinds = new Map(all.map((m) => [m.material.uuid + !!m.isInstancedMesh, m])), many = ren.getContext().getExtension("KHR_parallel_shader_compile"); for (const m of kinds.values()) { ren.compile(m, cam, w.scene); await rest(); }
                if (many) for (let i = 0; i < 300 && [...kinds.values()].some((m) => { const p = ren.properties.get(m.material).currentProgram; return p && !p.isReady(); }); i++) { await new Promise((r) => setTimeout(r, 12)); if (dead) { w.end(); throw new Error("left"); } }
                await Promise.all(all.map((m) => new Promise((done) => jobs.push(() => { if (dead) { done(); return; } const vis = []; w.scene.traverse((q) => { if (q.isMesh) { vis.push([q, q.visible]); q.visible = q === m; } }); const g = w.scene.children.find((q) => q.isGroup && q.scale.z < 0), gv = g && g.visible; if (g) g.visible = true; ren.setViewport(0, 0, 1, 1); ren.render(w.scene, cam); if (g) g.visible = gv; vis.forEach(([q, v]) => { q.visible = v; }); done(); })))); if (dead) throw new Error("left");
            }
            if (w.only) w.only.on(true); if (w.tier) level.on((k) => w.tier(k)); r.room = w; if (r.id === "ward") ward = w; if (you) w.dress(you); hang(); return w;
        })().catch((e) => { r.making = null; if (r.built && !r.room) { try { r.built.end(); } catch { /* it never got that far */ } r.built = null; } throw e; }));
    }
    /** Be in the other room. Your place doesn't change: they are all on one map. The doors on either side of it come along, and any others shut, out of sight. */
    function swap(to) { if (R === to) return; if (low) setLow(0); R = to; low = 0; if (polish && to !== HALL) buff(0); hang(); for (const w of ways) if (!side(w)) { w.doors.want = 0; w.doors.quick(); } setNear(null); tickets.clear(); if (o.entered) o.entered(R.id); }
    const calloff = () => { if (!over || over.on) return; over.w.doors.want = 0; over = null; };
    /** Walk to the first door on the way to a room (goal), wait for it to open, go through, then do something there. Jumping goes straight to goal: only that room is made, and
        so it does when the room between won't open but goal does. */
    function cross(then, goal) {
        const all = path(goal), w = all[0]; if (dead || !w || (over && over.on)) return; if (over && over.w !== w) calloff(); const k = side(w), door = k > 0 ? w.id : w.back; if (!over || dock !== door) { dock = door; left = ""; sit = null; stand = "spot"; mark = null; cv.style.cursor = ""; mode("", ""); setNear(null); }
        const me = over = { w, door, k, then, goal, to: beyond(w), last: w, here: false, on: false, ok: false, bad: false, wait: 0 }, near0 = Math.abs(w.across(P)) < 60 && Math.abs(w.deep(P)) < 138;
        const straight = () => { me.to = goal; me.last = all[all.length - 1]; }, get = () => { if (me.to.room) { me.ok = true; return; } load(me.to).then(() => { me.ok = true; }, (e) => { if (dead) return; console.warn("The room behind the door didn't open:", me.to.id, e); if (me.to !== goal) { straight(); get(); } else me.bad = true; }); }; if (set.jump) straight(); get();
        if (set.jump) { if (o.leaving) o.leaving(door); me.here = true; return; }
        travel({ ...w.at(near0 ? w.deep(P) : -k * 120), y: EYE, yaw: k > 0 ? w.yaw : w.out }, () => { me.here = true; }, { pull: 300, begun() { if (o.leaving) o.leaving(door); } });
    }
    /** Where someone who has just come through stands. */
    const place0 = (w) => snap({ ...w.at(side(w) * -92), yaw: side(w) > 0 ? w.out : w.yaw });
    let told0 = ""; const waiting = (id) => { if (id === told0) return; told0 = id; if (o.opening) o.opening(id); };
    function doorStep(dt) {
        for (const w of ways) {
            const s = side(w); if (!s) continue; const d = Math.abs(w.deep(P)), out = R.id === "town", front = Math.abs(w.across(P)) < (out ? 260 : 150) && d < (out ? 420 : 236), shut = w.doors.closed; if (you && !shut && !beyond(w).room && !beyond(w).making && !inside && front && (Math.cos(P.yaw - (s > 0 ? w.yaw : w.out)) > 0.2 || d < 80)) load(beyond(w)).catch(() => {});   // on the way to a door, or turned to it (they come in with the front door behind them): start making what is behind it
            if (!over || over.w !== w) w.doors.want = !over && beyond(w).room && !shut && !inside && !dock && near && (near.id === w.id || near.id === w.back) ? 1 : 0;
        }
        if (over && over.here && !over.ok) over.wait += dt; waiting(over && !over.bad && over.wait > 0.35 && !over.ok ? over.to.id : ""); if (!over) return;
        if (over.bad) { const id = over.to.id; over = null; go = null; if (o.stuck) o.stuck(id); if (!dead) undock(); return; } if (over.on || !over.here || !over.ok) return;   // what they came for still opens, on the page, so say so before the walk is forgotten
        const me = over, { w } = me, end = () => { const f = me.then; over = null; w.doors.want = 0; dock = null; if (f) { undock(); f(); } else undock(); };
        if (set.jump || me.to !== beyond(w)) { me.on = true; w.doors.want = 0; w.doors.quick(); if (o.blink) o.blink(); swap(me.to.room); place0(me.last); end(); return; }
        w.doors.want = 1; if (w.doors.k < 0.55) return; me.on = true; glide({ ...w.at(me.k * 92), y: EYE, yaw: me.k > 0 ? w.yaw : w.out }, 1.5, end, { mid: [() => w.deep(P) * me.k >= 0, () => swap(me.to.room)] });
    }
    /** Which room a place on the map is in. */
    const roomAt = (x, z) => (!ways.length || (z < Z + 8 && x > -X - WALL && x < EAST + WALL) ? rooms.hall : z > WARDROOM.N - 8 && Math.abs(x) < WARDROOM.X + WALL ? rooms.ward : rooms.town);

    /* ---------- the ferry and the zip line. ride: { id ("ferry" or "zip"), res (tell whoever asked: true at sea, false called off), on (they are aboard) }. afloat: "", or the one that has them: the town has moved it, and the view goes with it ---------- */
    let ride = null, afloat = "", asked = 0; const over2 = (yes) => { const r = ride; ride = null; if (r) r.res(yes); }, RUNS = { ferry: () => !!you && !!you.walk && !noFerry, zip: () => fair && you.fair === true }, CARS = { ferry: (t) => t, zip: (t) => t.zip }; ends.push(() => over2(false));
    const ashore = () => { if (!afloat) return; const id = afloat; afloat = ""; go = null; inside = ""; const q = rooms.town.room && CARS[id](rooms.town.room); if (q) q.board(null); setLow(0); if (o.diving) o.diving(false); snap(spotOf(stop(id))); };
    /** Standing at the gangway: step aboard, and off she goes. At the zip line: to the foot of the stair, up it, into the seat, and away (js/townZip.js board). */
    function aboard() {
        const me = ride, sea = me && rooms.town.room && CARS[me.id](rooms.town.room); if (dead) return; if (!me) { if (dock in CARS && o.docked) o.docked(dock); return; } if (!RUNS[me.id]() || !sea || !sea.board) { over2(false); if (o.docked) o.docked(me.id); return; } me.on = true; stand = "spot"; if (set.jump) { inside = "on"; over2(true); return; }
        inside = "in"; afloat = me.id; if (o.diving) o.diving(true); const v = sea.board(0); let first = null;
        glide(v, 1.2, () => { go = { follow: (k) => sea.board(k), from: full(P), to: full(v), k: 0, dur: sea.OUT || SAIL, wait: 0, fast: first.fast, done: () => { inside = "on"; over2(true); } }; }); first = go;   // a key pressed on the way aboard hurries the rest too
    }
    /** Go to one of them, from anywhere, and ride. */
    const rideOff = (id) => { if (dead || !known(id) || !RUNS[id]() || inside === "in" || inside === "on") return Promise.resolve(false); over2(false); const p = new Promise((res) => { ride = { id, res, on: false }; }); api.visit(id, { then: aboard }); return p; };
    /** One of them stopped running while they were on it, or on the way to it: back beside it. At the zip line, whose panel says why. */
    const called = () => { if (!ride || RUNS[ride.id]()) return; const { id, on } = ride; over2(false); if (on) { ashore(); if (o.docked) o.docked(id); } };
    /** Coming in on the zip line (js/townZip.js land): over the water, through the hoop, onto the landing deck and off it, where they stand facing the town. A key or a tap hurries it. */
    function comeDown() { const z = rooms.town.room && rooms.town.room.zip; if (dead || R !== rooms.town.room || !z || inside || set.jump) return Promise.resolve(false); inside = "in"; const v = z.land(0); snap(v); if (o.diving) o.diving("in:zip"); return new Promise((res) => { go = { follow: (k) => z.land(k), settle: true, from: full(v), to: full(v), k: 0, dur: z.IN, wait: 0, fast: 1, done: () => { z.land(null); inside = ""; snap({ x: P.x, z: P.z, yaw: P.yaw, pitch: 0 }); if (o.diving) o.diving(false); res(true); } }; }); }

    /** Coming in on the ferry (js/harborFerry.js land): over their own shoulder at the bow till it lies at the dock, then ashore, where they stand facing the town. A key or a tap hurries it. */
    async function comeIn() {
        const port = rooms.town.room && rooms.town.room.port; if (dead || R !== rooms.town.room || !port || inside || set.jump) return false; inside = "in"; port.land(0); const v0 = port.land(0); snap(v0); if (o.diving) o.diving("home");
        let kid = null; try { const [{ makeCrowd }, { poseAt }] = await Promise.all([import("./crowd3d.js?v=3"), import("./buddy.js?v=3")]); if (!dead && you && you.look) { kid = makeCrowd(T).body(you.look, 0.4); kid.mesh.castShadow = kid.mesh.receiveShadow = false; port.aboard(kid.mesh); kid.move = (k) => { kid.set(poseAt("", 0, t), t, [0, 0, -1.6 * (1 - k)]); kid.mesh.visible = k < 0.6; }; kid.move(0); } } catch { kid = null; } if (dead) return false;
        return new Promise((res) => { go = { follow: (k) => { if (kid) kid.move(k); return port.land(k); }, settle: true, from: full(v0), to: full(v0), k: 0, dur: SAIL, wait: 0, fast: 1, done: () => { port.land(null); if (kid) { port.aboard(null); kid.dispose(); } inside = ""; snap({ x: P.x, z: P.z, yaw: P.yaw, pitch: 0 }); if (o.diving) o.diving(false); res(true); } }; });
    }

    /** They asked for a game out in Harbor Park before it stands there (js/park3d.js makes it a little at a time): make it now, say so, and go when its gates open. */
    let parking = 0; function toPark(id, how) {
        landed(); calloff(); if (dock) undock(); const n = asked, k = ++parking, room = R, x = P.x, z = P.z, done = (ok) => { if (dead || k !== parking) return; if (o.opening) o.opening(""); if (n !== asked || R !== room || go || dock || noPark || Math.hypot(P.x - x, P.z - z) > 60) { if (!dock && o.undocked) o.undocked(); return; } if (ok) api.visit(id, how); else if (o.stuck) o.stuck("park"); };   // walked off meanwhile: they have changed their mind
        if (o.opening) o.opening("park"); room.park.build().then(() => done(room.park.ready));
    }

    /** Harbor Park, closed by their teacher or opened again. Anyone in it, or in a lane, or on the way to a game there, is back on the square, at no stop, looking at the lobby and the gates. */
    function shutPark(on) {
        if (dead || noPark === on) return; noPark = on; const town = rooms.town.room; if (!town) return; town.shutPark(on); if (!on || R !== town) return;
        const s = dock && stop(dock), there = inPark(...toTown(P.x, P.z)); if (!there && !(s && isPlay(s))) return; parking++; if (o.opening) o.opening(""); if (inside && o.diving) o.diving(false); go = null; inside = ""; mark = null; left = ""; setLow(0); undock(); const [x, z] = toHall(SQUARE.x, SQUARE.z + 40), q = R.land.stand(x, z); if (there) { if (o.blink) o.blink(); snap({ x: q.x, z: q.z, yaw: -Math.PI / 2, pitch: 0 }); } else snap({ x: P.x, z: P.z, yaw: P.yaw, pitch: 0 });
    }

    const api = {
        el: canvas, P, set, STOPS, tickets,
        /** Walk up to a stop (from anywhere) and face it. how: { fast (no walking), then (instead of telling the page), lead (your pet goes first, and sits down beside it) }. */
        visit(id, how = {}) {
            if (over && over.on) { over.then = () => api.visit(id, how); return; }   // already on the way through the doors: when they are in
            const w = doorOf(id), open = !!w && !w.doors.closed, goal = open ? (id === w.id ? w.to : w.from) : roomOf(id); if (dead || inside === "in" || inside === "on" || !goal || !known(id)) return; asked++;   // a door that isn't closed means the room behind it
            if (goal.room !== R) {
                landed(); const all = path(goal), bar = all.find((q) => q.doors.closed); if (bar) { if (bar === all[0]) api.visit(bar.id); else cross(() => api.visit(bar.id), bar.from); return; }   // closed: as far as its doors, where the page says so
                if (how.fast && goal.room) { calloff(); swap(goal.room); ways.forEach((q) => { q.doors.want = 0; q.doors.quick(); }); if (open) { go = null; undock(); place0(w); } api.visit(id, how); } else cross(() => api.visit(id, how), goal); return;
            }
            if (open) { landed(); calloff(); if (how.then) how.then(); return; } const s = R.stops.find((q) => q.id === id); if (!s) return;
            if (isPlay(s)) { if (noPark) return; if (R.park && !R.park.ready) { toPark(id, how); return; } }
            landed(); calloff(); if (dock === id && !go && stand === "spot") { if (how.then) how.then(); return; }
            dock = id; left = ""; sit = how.lead ? seatBy(s) : null; stand = "spot"; mark = null; cv.style.cursor = ""; mode("", ""); setNear(null); travel(spotOf(s), () => { if (how.then) how.then(); else if (o.docked) o.docked(id); }, { jump: how.fast || set.jump, pull: how.lead ? 205 : 330, begun() { if (o.leaving) o.leaving(id); } }); if (id === "me") ward.play("wave");
        },
        /** Step away from a stop, or give up walking to one. */
        back() {
            if (dead || !dock || inside === "in" || inside === "on" || (over && over.on)) return; landed(); if (!dock) return; calloff(); const s = stop(dock), [a, b] = facing(s.yaw), on = !!go, p = isCab(s) ? { x: s.x + a * 140, z: s.z + b * 140 } : { x: P.x + a * 46, z: P.z + b * 46 }; go = null; undock();
            if (!on) { const q = R.land.stand(p.x, p.z); travel({ x: q.x, z: q.z, yaw: P.yaw }); left = s.id; }
        },
        /** The slow push into a machine's screen, or into whatever a stop shows, then cb. Walks there first if you are somewhere else. False when it isn't here, or there is nothing to go into. */
        dive(id, cb) {
            const s = known(id) && stop(id), own = !!s && inWard(id) && s.kind !== "easel" && s.kind !== "door"; if (dead || !s || !(scrOf(id) || INTO[s.kind] || isPlay(s) || own) || afloat || inside === "in" || inside === "on" || shutTo(id)) return false; landed(); if (dock !== id) { api.visit(id, { then: () => api.dive(id, cb) }); return true; } if (go) { go.done = () => api.dive(id, cb); return true; } if (own) view = [s.look || "body", s.back ? 1 : 0];
            tickets.clear(); stand = "spot"; if (set.jump) { inside = "on"; setLow(1); if (own) { if (o.blink) o.blink(); snap(intoOf(s)); } cb(); return true; } inside = "in"; if (o.diving) o.diving(true); if (!own) { mode(id, "ready"); bump(id, -0.05); glow.flash(id, 1); }
            glide(intoOf(s), own ? 1.15 : slowOf(s), () => { inside = "on"; cb(); }, { wait: calm || own ? 0 : 0.32, into: !own }); return true;
        },
        /** Any key or tap during the push: finish it now. */
        /** They have come back on the ferry: it brings them in. Only when they began on the dock (start). "in:zip": on the zip line, beginning at its landing. -> a promise: true once they are ashore, false when there is no ferry (or zip line) to come in on. */
        comeIn: (by = "in:dock") => (by === "in:zip" ? comeDown() : comeIn()),
        hurry() { if (inside !== "in" || !go || go.fast === 6) return; go.fast = 6; const q = scrOf(dock); if (q && q.mode === "ready") q.m0 = Math.min(q.m0, t - (SLOW + 0.3) * 0.72); },
        /** Back out of the screen, then done. n: XP just earned, paid out as tickets. Called before the push has landed, it turns round where it is. */
        surface(n = 0, done) {
            if (dead) return; if (afloat) { over2(false); ashore(); if (done) done(); return; } landed(); const s = dock && stop(dock), was = inside, pay = n > 0 && !!s && isCab(s); if (!s || (!was && (go || !pay))) { if (done) done(); return; }
            size(); if (was === "on" && !set.jump) snap(intoOf(s)); inside = "out"; stand = pay ? "win" : "spot"; mode(dock, pay ? "won" : "", n); if (o.diving) o.diving(false);
            const end = () => { inside = ""; if (pay) tickets.print(s, n); if (done) done(); }; if (set.jump) { snap(viewOf(s)); go = null; setLow(0); end(); return; } glide(viewOf(s), pay ? 1.9 : 1.5, end);
        },
        /** The window or the page's panel changed size: look at the stop again so it fits (on the way there: change where that ends). */
        refit() { if (dead || !dock || over || afloat) return;   // on the way through a door the walk ends where it ends, whatever the window does
            const s = stop(dock), to = viewOf(s); if (!go) { snap(to); return; } go.to = full(to); if (inside === "out" && go.k < 0.1) go.from = full(intoOf(s)); },
        /** Something of the student's changed: their work, their path, their numbers, their tokens, their character or their pet. Only what is different is made again. */
        mine(v) { if (dead || !you || !v) return; Object.assign(you, v); if (!fair) delete you.fair; F.mine(v); ys.work(); crew.dress(v); for (const r of [rooms.town, rooms.ward]) if (r.room) r.room.dress(v); called(); },   // the ferry stopped running while they were on it: back on the dock
        /** The ferry to My Path: walk to it if need be, step aboard, and away it goes with them (with less motion they are just aboard). true: they are at sea and the page takes
            over; surface() brings them back to the dock. false: it isn't running, or they changed their mind on the way. A key or a tap on the way out hurries it (hurry). */
        sail: () => rideOff("ferry"),
        /** The zip line to the fair's island: the same, up its stair and away over the water. */
        zip: () => rideOff("zip"),
        /** Which room they are in: "hall", "town" or "ward". */
        get room() { return R.id; }, get crossing() { return !!over; },
        /** Trying on, while the Store or Make it yours is open beside the Wardrobe's stage. v: { look, pet, hd, hn, au, title, note, part ("head" | "body" | "feet"), back }, or null: what is really theirs. */
        wear(v) { if (dead || !ward) return; const first = !trying; trying = v; const taller = ward.wear(v); if (!v) return; const n = [v.part || "body", v.back ? 1 : 0]; if (n[0] === view[0] && n[1] === view[1] && !taller && !first) return; view = n;   // first: what goes on the back turns them round before anything is picked
            if (inside === "on" && dock) { if (set.jump) snap(viewOf(stop(dock))); else glide(viewOf(stop(dock)), 0.6, null); } },
        /** Their teacher closed the Wardrobe, or opened it again. Anyone inside, or stepping through its doors, is put back in front of them out on the square (or, when there is no
            square yet, just inside the Arcade's front door), at no stop: whatever they were walking to, pushing into or trying on is called off. */
        shut(on, id = "ward") {
            if (id === "park") { shutPark(!!on); return; } const w = ways.find((q) => q.id === id); if (dead || !w || w.doors.closed === !!on) return; const out = rooms.town.room ? w : ways[0];
            if (on && (R === ward || (over && over.on && (over.w === w || over.to === rooms.ward)))) { if (inside && o.diving) o.diving(false); go = over = null; inside = ""; mark = null; trying = null; if (ward) ward.wear(null); setLow(0); swap(out.from.room); place0(out); undock(); if (o.blink) o.blink(); }
            else if (on && over && !over.on && path(over.goal).includes(w)) { calloff(); undock(); go = null; }
            w.doors.shut(on); if (on) w.doors.quick();
        },
        /** Make a room ("town", "ward"), or the room a stop is in, now, so a visit can start there. */
        async ready(id) { const r = id === "ward" || id === "town" ? rooms[id] : roomOf(id); if (!r || r === rooms.hall || !ways.length) return null; if (!(r === rooms.ward && wardWay.doors.closed)) await load(r); return r.room; },
        ward: () => api.ready("ward"),
        /** Which games count for their game work now ([]: none, or they have finished). */
        counts(ids) { if (dead || ids.join() === counted.join()) return; counted = ids.slice(); hung.forEach((q) => q.set(counted)); },
        /** A class game opened on the board, or closed: the gate lights up, or goes quiet. */
        gate(on) { if (dead) return; glow.gate(on); F.gate(on); ys.work(); },
        /** The leaderboard turns over to what is picked now. quiet: new scores for the same board, painted in place. */
        flip(quiet) { if (dead) return; if (quiet) F.paintLb(); else F.flipLb(); }, get dock() { return dock; }, get near() { return near; }, get busy() { return !!go || !!over; }, get inside() { return inside; },
        /** The walking pad: x to turn, y to walk, each -1 to 1. */
        stick(x, y) { stick.x = x; stick.y = y; if (x || y) halt(); },
        /** Asleep: a game has the page. The clock stops, so the hall costs nothing until it wakes. */
        sleep(on) { on = !!on; if (dead || asleep === on) return; asleep = on; blur(); cancelAnimationFrame(raf); raf = 0; last = since = 0; if (on) return; size(); if (!o.manual) raf = requestAnimationFrame(tick); },
        /** Stroll to a place on the floor. */
        walk(x, z) { asked++; if (dead || inside === "in" || inside === "on" || (over && over.on)) return; landed(); calloff(); if (dock) undock(); const p = R.land.stand(x, z); travel({ x: p.x, z: p.z, yaw: Math.atan2(-(p.x - P.x), -(p.z - P.z)) }, null, { pull: 190 }); },
        /** Be somewhere at once, at no stop, in whichever room that place is in. A room that isn't there yet is made first: the promise is true once they stand there, false when it
            can't be made or something else was asked meanwhile. */
        place(x, z, yaw, pitch = 0) {
            const r = roomAt(x, z), n = ++asked, put = () => {
                if (go && go.settle) { const g = go; go = null; g.follow(1); g.done(); }   // still riding in to town: the ferry (or the seat) goes to its place first
                over2(false); if (afloat) ashore(); over = null; swap(r.room); ways.forEach((q) => { q.doors.want = 0; q.doors.quick(); }); const p = R.land.stand(x, z); go = null; dock = null; sit = null; left = ""; mark = null; inside = ""; stand = "spot"; mode("", ""); setLow(0); snap({ x: p.x, z: p.z, yaw, pitch }); return true; };
            return r.room ? Promise.resolve(put()) : load(r).then(() => !dead && n === asked && put(), () => false);
        },
        /** What is going on in here (tests). */
        info: () => ({ room: R.id, door: wardWay ? wardWay.doors.k : 0, doors: Object.fromEntries(ways.map((w) => [w.id, w.doors.k])), ward: ward ? ward.info() : null, town: rooms.town.room ? rooms.town.room.info() : null, afloat: !!afloat, riding: afloat, pet: crew.info(), eye: [P.x, P.y, P.z], tier, shadows: shade, confetti: party.busy, hops: screens.filter((q) => q.amp && q.bt < 1.4).length, calls: ren.info.render.calls, tris: ren.info.render.triangles, px, W, H, dock, near: near && near.id, counts: [...hung.values()].flatMap((q) => q.shown()), inside, level: level.info(), fed: tickets.fed, awake: screens.filter((q) => q.awake).map((q) => q.s.id), geos: ren.info.memory.geometries, texs: ren.info.memory.textures, progs: ren.info.programs.length }),
        /** What a tap at this place on the page would mean (tests): "pet", a stop's id, or "floor". */
        under(x, y) { const h = hit(x, y); return !h ? "" : h.pet ? "pet" : h.s ? h.s.id : "floor"; },
        /** One moment by hand (tests). quiet: move everything on, draw nothing. */
        frame(ts = 1000, dt = 0.033, quiet = false) { if (dead) return; size(); step(dt); if (!dead) draw(dt, quiet); }, /** High, Medium or Low outside (0, 1, 2), or null: by itself again. */ detail(k) { level.set(k); }, /** Draw every joined shape whole, seen or not (tests: the picture must be the same). */ whole(on) { only.on(!on); for (const r of [rooms.town, rooms.ward]) if (r.room && r.room.only) r.room.only.on(!on); }, tierTo(k) { tier = k; settle(); }, stop: stopAll,
    };

    /* ---------- hands: keys, drag to look, tap to go, trackpad ---------- */
    const KEY = { ArrowUp: "f", KeyW: "f", ArrowDown: "b", KeyS: "b", ArrowLeft: "tl", ArrowRight: "tr", KeyA: "l", KeyD: "r" }, cv = canvas;
    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !["range", "checkbox"].includes(e.target.type);
    const down = (e) => {
        if (asleep || (o.used && o.used(e)) || typing(e) || e.metaKey || e.ctrlKey || e.altKey || (e.target.type === "range" && /^Arrow/.test(e.code))) return; const k = KEY[e.code];
        if (inside === "on" && R === ward && (k === "tl" || k === "tr") && !(e.target.closest && e.target.closest("input,[role=slider],.hb-sticker"))) { e.preventDefault(); ward.turn(k === "tl" ? -16 : 16); return; }   // trying things on: the arrows turn the stage, as a drag does
        if (inside) { if (inside === "in" && !e.repeat && e.code !== "Tab") { e.preventDefault(); api.hurry(); } return; }
        if (dock) { if (o.dockKey && o.dockKey(e, dock)) { e.preventDefault(); return; } if (e.code === "Escape" || k === "b") { e.preventDefault(); if (!e.repeat) api.back(); } return; }   // a key still held from walking up here is not a step back
        if (k) { e.preventDefault(); if (go && (e.repeat || !halt())) return; keys.add(k); } else if (near && (e.code === "KeyE" || ((e.code === "Enter" || e.code === "Space") && !(e.target.closest && e.target.closest("button,a,input"))))) {   // E is only ever this. Enter and Space belong to a button that has the focus
            e.preventDefault(); if (!e.repeat) api.visit(near.id); }
    }, up = (e) => { keys.delete(KEY[e.code]); }, blur = () => { keys.clear(); stick.x = stick.y = 0; drag = null; };
    addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", blur); ends.push(() => { removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", blur); });
    /* Each stop's own numbers, worked out once (a stop with more than one side, js/townMap.js more, once for each). x, z: where it stands. a, b: which way it faces. tx, tz: the place in front of it, and near: how close to that is close enough. */
    const BOX = { pitch: [70, 0, 150], cab: [40, 0, 168], board: [160, 40, 276], wall: [42, 0, 170], gate: [74, 0, 150], show: [68, 40, 162], store: [86, 0, 182], case: [76, 0, 208], rack: [58, 0, 176], easel: [40, 0, 140], stage: [44, 0, 146], door: [60, 0, 168], mouth: [62, 0, 150], table: [38, 0, 96], zip: [150, 0, 560] }, FRONT = { pitch: [118, 150], board: [120, 170], gate: [84, 120], store: [96, 130], case: [84, 120], rack: [84, 84], easel: [72, 84], stage: [90, 74], door: [100, 130], mouth: [104, 150], table: [64, 86], zip: [150, 190] };   // how far each side, from, up to; and where you would stand, and how close to that is close enough
    const atOf = (list) => list.flatMap((s) => { const [a, b] = facing(s.yaw), [d, near] = FRONT[s.kind] || [60, 96], hit = BOX[s.kind]; return [{ s, a, b, x: s.x, z: s.z, tx: s.x + a * d, tz: s.z + b * d, near, hit: s.wide ? [s.wide / 2 + 6, hit[1], hit[2]] : hit }, ...(s.more || []).map((q) => { const [c, e] = facing(q.yaw); return { ...q, s, a: c, b: e }; })]; }); HALL.at = atOf(STOPS);
    const V = new T.Vector3(), HIT = { s: null, pet: false, x: 0, z: 0, k: 0, side: 0 }, tap = { x: 0, y: 0, on: false };   // tap: where the mouse is now, looked up once a picture
    /** What is under the pointer: their pet (pet), a stop (s), or a place on the floor (x, z). */
    function hit(cx, cy) {
        const r = cv.getBoundingClientRect(), p = cam.position; if (!r.width || !r.height) return null; V.set(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2, 0.5).unproject(cam).sub(p).normalize(); HIT.s = null; HIT.pet = false; HIT.k = Infinity; const wk = R === HALL ? wallAhead(p.x, p.y, p.z, V.x, V.y, V.z) : Infinity;   // wk: the wall in the way, of the rooms off the hall
        for (const q of R.at) { const nd = V.x * q.a + V.z * q.b; if (nd > -0.05) continue; for (let off = 0; off < 25; off += 24) { const k = ((q.x + q.a * off - p.x) * q.a + (q.z + q.b * off - p.z) * q.b) / nd; if (k <= 0 || k >= HIT.k || k > wk) continue; const y = p.y + V.y * k, side = (p.x + V.x * k - q.x) * q.b - (p.z + V.z * k - q.z) * q.a; if (y >= q.hit[1] && y <= q.hit[2] && Math.abs(side) <= q.hit[0]) { HIT.k = k; HIT.s = q.s; HIT.side = Math.abs(side); } } }
        const pk = R === HALL ? crew.hit(p, V) : R.crew ? R.crew.hit(p, V) : Infinity; if (pk < HIT.k) { HIT.s = null; HIT.pet = true; HIT.k = pk; return HIT; }
        let fk = V.y < -0.02 ? -p.y / V.y : Infinity; if (fk < 1400 && fk > wk) fk = Math.max(0, wk - 20); if (HIT.s && HIT.k < fk + 30) return HIT; if (fk >= 1400) return null; HIT.s = null; HIT.x = p.x + V.x * fk; HIT.z = p.z + V.z * fk; return HIT;
    }
    /** At a stop: what a click there means. 0 for the machine itself, 0 to 3 for the desk's four buttons, -1 for nothing. */
    function press(cx, cy) {
        if (!dock || go || inside) return -1; if (dock !== "board") { const s = stop(dock), h = s.kind !== "wall" && hit(cx, cy); return h && h.s && h.s.id === dock && h.side <= (isCab(s) ? (s.wide || 64) / 2 - 2 : 62) ? 0 : -1; }   // the thing itself, not the air beside it
        if (o.board.off) return -1;
        const r = cv.getBoundingClientRect(), s = stop(dock), at = [-33.5, -14.5, 14.5, 33.5].map((x) => { V.set(s.x + x, 82.5, s.z + 34.7).project(cam); return Math.hypot(r.left + ((V.x + 1) / 2) * r.width - cx, r.top + ((1 - V.y) / 2) * r.height - cy); }), k = at.indexOf(Math.min(...at));
        const gap = (19 / (Math.hypot(cam.position.x - s.x, cam.position.y - 82.5, cam.position.z - s.z - 34.7) * Math.tan((cam.fov * Math.PI) / 360) * 2)) * r.height; return at[k] <= Math.max(16, gap / 2) ? k : -1;   // js/hallThings.js puts them 19 apart
    }
    cv.addEventListener("pointerdown", (e) => { if (inside === "in") { api.hurry(); return; } if (e.button || (inside && !(inside === "on" && R === ward)) || (drag && e.pointerId !== drag.id)) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, far: 0, at: go ? "" : dock, look: !!(o.soon && o.soon(e)) }; onIt = false; try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ } });
    cv.addEventListener("pointermove", (e) => {
        if (!drag) { tap.x = e.clientX; tap.y = e.clientY; tap.on = e.pointerType === "mouse"; return; } if (e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy)); if (inside === "on") { ward.turn(dx * 0.5); return; }   // trying things on: a drag turns the stage
        if (drag.far < 7 || dock || (go && !halt())) return; cv.style.cursor = "grabbing"; P.yaw += dx * 0.0042 * set.look; P.pitch = clamp(P.pitch + dy * 0.0034 * set.look, -0.62, 0.62);
    });
    /* A press on the machine counts when it began here too (not while you were still walking up), and on the click, not the letting go: a page that opens
       any sooner would get the end of the same tap. */
    let onIt = false; cv.addEventListener("click", (e) => { const k = onIt ? press(e.clientX, e.clientY) : -1; onIt = false; if (k >= 0 && o.pressed) o.pressed(dock, k); });
    const release = (e) => {
        if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (dock) { onIt = d.at === dock && !d.look && d.far < 7 && e.type === "pointerup" && !inside; return; } cv.style.cursor = "grab"; if (d.look || d.far >= 7 || e.type !== "pointerup" || inside) return; const h = hit(e.clientX, e.clientY); if (!h) return; if (h.pet) { if (o.petted) o.petted(); return; } if (h.s) { api.visit(h.s.id); return; }
        const p = R.land.stand(h.x, h.z), y = Math.atan2(-(p.x - P.x), -(p.z - P.z)); if (Math.hypot(p.x - P.x, p.z - P.z) < 14) return; if (go && !R.land.open(P.x, P.z)) return; travel({ x: p.x, z: p.z, yaw: turnTo(P.yaw, y), pitch: P.pitch * 0.4 }); mark = go && { x: p.x, z: p.z, a: 0 };
    };
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) cv.addEventListener(n, release); cv.addEventListener("pointerleave", () => { tap.on = false; });
    cv.addEventListener("wheel", (e) => { if (e.ctrlKey) return; e.preventDefault(); if (dock || go || inside) return; const u = e.deltaMode ? 24 : 1, d = clamp(e.deltaY * u, -240, 240) * 0.55; P.yaw += e.deltaX * 0.0022 * u * set.look; if (d) left = ""; R.land.slide(P, Math.sin(P.yaw) * d, Math.cos(P.yaw) * d); }, { passive: false });

    /* ---------- one moment ---------- */
    /** How good a place this is to step up from: small is best, -1 is not close enough or not in front of you. */
    const reach = (q) => { const mine = q.s.id === left, d = Math.hypot(q.tx - P.x, q.tz - P.z); if (d >= q.near && !mine) return -1; const w = Math.atan2(P.x - q.x, P.z - q.z) - P.yaw, ang = Math.abs(Math.atan2(Math.sin(w), Math.cos(w))); return ang < 0.95 ? (mine ? 0 : d + ang * 60) : -1; };   // the one they just stepped back from comes first, until they walk
    function step(dt) {
        if (go) {
            if (go.wait > 0) go.wait -= dt * go.fast; else go.k = Math.min(1, go.k + (dt * go.fast) / go.dur);
            const k = go.k, A = go.from, B = go.to, w = wideOf(); let r, m;
            if (go.follow) { const v = go.follow(k); P.x = v.x; P.y = v.y; P.z = v.z; P.yaw = v.yaw; P.pitch = v.pitch || 0; P.fov = mixN(v.fov || w, w, go.settle ? smooth(clamp((k - 0.5) / 0.5, 0, 1)) : 0); P.sx = P.sy = 0; }
            else if (go.way) { const e = smooth(k); go.way.at(e, P); P.x += (B.x - go.ex) * e; P.z += (B.z - go.ez) * e; P.y = mixN(A.y, B.y, e); r = smooth(clamp(k * 1.15, 0, 1)); m = smooth(clamp(k * 1.6 - 0.6, 0, 1)); }
            else { const e = go.into ? mixN(smoother(k), smooth(k), 0.5) : smoother(k); r = go.into ? smooth(clamp(k * 1.35, 0, 1)) : e; m = e; P.x = mixN(A.x, B.x, e); P.y = mixN(A.y, B.y, e); P.z = mixN(A.z, B.z, e); }
            if (!go.follow) { P.yaw = A.yaw + (turnTo(A.yaw, B.yaw) - A.yaw) * r; P.pitch = mixN(A.pitch, B.pitch, r); P.fov = mixN(A.fov || w, B.fov || w, m); P.sx = mixN(A.sx, B.sx, m); P.sy = mixN(A.sy, B.sy, m); }
            if (go.mid && go.mid[0]()) { const f = go.mid[1]; go.mid = null; f(); if (dead) return; } if (k >= 1) { const g = go; go = null; mark = null; if (!g.follow) P.fov = B.fov; if (g.done) g.done(); if (dead) return; }
        } else if (!dock) {
            const f = (keys.has("f") ? 1 : 0) - (keys.has("b") ? 1 : 0) - stick.y, r = (keys.has("r") ? 1 : 0) - (keys.has("l") ? 1 : 0), tr = (keys.has("tl") ? 1 : 0) - (keys.has("tr") ? 1 : 0) - stick.x * 0.85; P.yaw += tr * TURN * dt * (0.55 + 0.45 * set.look);
            const l = Math.max(1, Math.hypot(f, r)), wx = ((-Math.sin(P.yaw) * f + Math.cos(P.yaw) * r) / l) * WALK, wz = ((-Math.cos(P.yaw) * f - Math.sin(P.yaw) * r) / l) * WALK, e = 1 - Math.exp(-11 * dt); P.vx += (wx - P.vx) * e; P.vz += (wz - P.vz) * e; if (Math.hypot(P.vx, P.vz) < 1) P.vx = P.vz = 0; else { left = ""; R.land.slide(P, P.vx * dt, P.vz * dt); const w = near && near.kind === "door" && doorOf(near.id); if (w && !w.doors.closed && Math.abs(w.across(P)) < 46 && Math.abs(w.deep(P)) < 70 && w.toward(P.vx, P.vz) * side(w) > 60) { api.visit(near.id); return; } }   // walking into the doorway takes you through
            if (P.fov || P.sx || P.sy || P.y !== EYE) {   // a walk back from a stop that was cut short: the rest of the way to standing up straight
                const q = set.jump ? 1 : 1 - Math.exp(-7 * dt), w = wideOf(); P.y += (EYE - P.y) * q; P.fov = (P.fov || w) + (w - (P.fov || w)) * q; P.sx -= P.sx * q; P.sy -= P.sy * q; if (Math.abs(EYE - P.y) + Math.abs(w - P.fov) + (Math.abs(P.sx) + Math.abs(P.sy)) * 50 < 0.05) { P.y = EYE; P.fov = P.sx = P.sy = 0; }
            }
        }
        // what is close enough, and in front of you (a stroll only lets go of it: nothing is offered while you pass by)
        if (!dock && !inside) { let best = null, w = 1e9; if (go) { if (near) for (const q of R.at) if (q.s === near && reach(q) >= 0) best = near; } else for (const q of R.at) { const v = reach(q); if (v >= 0 && v < w) { w = v; best = q.s; } } setNear(best); if (dead) return; }
        doorStep(dt); if (dead) return; if (ride && !ride.on && !over && dock !== ride.id) over2(false);   // they went somewhere else instead
        // the machines wake up as you come near, and doze off again behind you
        for (const q of screens) { const d = Math.hypot(q.s.x - P.x, q.s.z - P.z), on = dock === q.s.id || d < (q.awake ? 262 : 205); if (on !== q.awake) { q.awake = on; glow.level(q.s.id, on ? 1 : 0); if (on && drawn > 2 && !inside) { bump(q.s.id, 0.05); glow.flash(q.s.id, 0.9); } } }
        tickets.step(dt); if (tickets.fed && !dock && !inside && !tickets.busy) { const q = tickets.stop; if (Math.hypot(q.x - P.x, q.z - P.z) > 330) tickets.clear(); } party.step(dt);
        const want = !afloat && (inside === "in" || inside === "on") && !(dock && isPlay(stop(dock))) ? 1 : 0; if (low !== want) setLow(want > low ? Math.min(want, low + dt / 1.6) : Math.max(want, low - dt / 0.9));
    }
    cam.near = 5; cam.rotation.order = "YXZ";
    /** The body under the eyes (QUEUE 355, Eddie: "how the body moves"): walking, the view dips a little with each step and sways a little side to side, a figure 8,
        the way first person games do it (the side sway goes half as fast as the dip, and both grow with the walking speed). Only the camera moves: never where the student
        is. Never while gliding, at a machine, with jumping on, or with Walk sway off in Comfort. Each footfall is a step sound, if sound is on (js/hallSound.js). */
    const bob = { ph: 0, k: 0, y: 0, x: 0, foot: 0 };
    function sway(dt) {
        const sp = Math.hypot(P.vx, P.vz), on = set.bob && !set.jump && !go && !dock && !inside ? Math.min(1, sp / WALK) : 0; bob.k += (on - bob.k) * (1 - Math.exp(-8 * dt)); bob.ph += (sp * dt * Math.PI * 2) / 92;   // one sway each way every two steps, a step about every 46
        const f = Math.floor(bob.ph / Math.PI); if (f !== bob.foot) { bob.foot = f; if (sp > WALK * 0.35 && o.footstep) o.footstep(R && R.under ? R.under(P.x, P.z) : R === HALL ? "tile" : "carpet", Math.min(1, sp / WALK)); }
        bob.y = bob.k * 1.5 * (Math.cos(bob.ph * 2) - 1) * 0.5; bob.x = bob.k * 0.8 * Math.sin(bob.ph);
    }
    /** How the camera's picture is made, reaching as far as this room needs (FAR). The page's panel takes a part of the window: the middle moves over. */
    function lens(id) { const e = cam.projectionMatrix.elements; cam.far = FAR[id]; cam.updateProjectionMatrix(); e[8] = -P.sx; e[9] = -P.sy; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
    function aim() { cam.fov = P.fov || wideOf(); cam.aspect = aspect(); cam.position.set(P.x + Math.cos(P.yaw) * bob.x, P.y + bob.y, P.z - Math.sin(P.yaw) * bob.x); cam.rotation.set(P.pitch, P.yaw, 0); lens(R.id); cam.updateMatrixWorld(); }
    function draw(dt, quiet) {
        if (!W) return; t += dt; sway(dt); aim(); const two = ajar(), seen = two.map(beyond), shown = (r) => r.room && (R === r.room || seen.includes(r));
        if (o.listen) { const [, z] = toTown(P.x, P.z); o.listen(R.id, R.id === "town" ? 1 : seen.includes(rooms.town) ? 0.3 : 0, clamp((z - 120) / (DOCK.z0 - 160), 0, 1)); }   // what can be heard from here, and how near the water is (js/hallSound.js)
        glow.at(dock || ""); glow.step(dt); if (tap.on && !drag) { if (dock) cv.style.cursor = press(tap.x, tap.y) >= 0 ? "pointer" : ""; else { const h = hit(tap.x, tap.y); cv.style.cursor = h && (h.s || h.pet) ? "pointer" : "grab"; } tap.on = false; }
        for (const r of [rooms.town, rooms.ward]) if (shown(r)) r.room.tick(dt, t, P, { aspect: aspect(), here: R === r.room, open: two.map((w) => w.id), low, dock: dock || "", near: near ? near.id : "", inside, trying: !!trying, calm: set.jump });
        for (const r of [rooms.hall, rooms.town]) if (shown(r)) { const q = signsIn(r.room); if (q) q.step(P, dock || ""); }
        for (const w of ways) w.doors.step(dt); if (!shown(rooms.hall)) { paintOut(dt, quiet, two); return; }   // nobody can see the hall
        if (polish < 1 && tier === 0 && R === HALL) buff(Math.min(1, polish + dt / 0.6));
        // the tiles under you light up, like the waiting room
        tiles.spot(tiles.at(P.x - slid, P.z), C.am, 0.5); tiles.tick(dt, t, calm); places.tick(t);
        lead.on = !!(go && go.way && sit); if (lead.on) { lead.k = go.k; lead.len = go.way.len; lead.at = go.way.at; } crew.step(dt, t, P, aspect(), R !== HALL || !!inside || (!!dock && !sit), lead, sit);
        // squash, stretch, settle; and the little sculpture on top goes along with it
        BN.fill(0); let slot = 0; for (const q of screens) {
            q.bt += dt; const a = q.bt < 1.4 ? q.amp * Math.exp(-4.6 * q.bt) * Math.sin(17 * q.bt) : 0; if (Math.abs(a) > 0.0006 && slot < 8) { BN[slot] = q.s.x; BN[slot + 1] = q.s.z; BN[slot + 2] = q.s.wide ? 5200 : 2900; BN[slot + 3] = a; slot += 4; }
            const want = q.mode === "ready" ? 1.12 : q.awake ? 1.06 : 0.8; q.lit += (want - q.lit) * (1 - Math.exp(-8 * dt)); q.m.uniforms.k.value = q.lit; q.spin += calm ? 0 : dt * (q.awake ? 1.7 : 0.55); q.top.rotation.y = calm ? 0.5 : q.spin; const h = q.bt < 1.6 ? q.amp * 5 * Math.exp(-3.4 * q.bt) * Math.sin(12 * q.bt) : 0; q.top.position.y = 145 * (1 + a) + (calm ? 0 : (q.awake ? 2.2 : 0.8) * Math.sin(t * 1.9 + q.s.x)) + Math.max(0, h * 42); q.top.scale.set(1 - h * 0.5, 1 + h, 1 - h * 0.5);
        }
        // the nearest cabinets keep playing; far ones take turns, one picture a frame. With less motion only the one you are at plays
        let s = null, late = 0; for (const q of screens) { const hot = dock === q.s.id, gap = q.mode ? 0.04 : hot ? 0.05 : Math.hypot(q.s.x - P.x, q.s.z - P.z) < 260 ? 0.1 : 0.3; q.wait += dt; if (q.wait - gap > late && (!calm || hot || q.mode || q.fresh)) { late = q.wait - gap; s = q; } }
        if (s) { atCab(dock === s.s.id || (near && near.id === s.s.id)); if (s.mode === "ready") ready(s.g, clamp((t - s.m0) / (SLOW + 0.3), 0, 1), s.s.t, s.s.c, t); else if (s.mode === "won") won(s.g, t - s.m0, s.n, Math.round(tickets.fed), s.s.c); else s.run(s.g, t); s.fresh = !!s.mode; s.wait = 0; s.tex.needsUpdate = true; }   // fresh: one more picture of its own game once the page's words are done with
        F.tick(dt); rm.visible = !!mark; if (mark) { mark.a += dt; rm.position.set(mark.x, 1.6, mark.z); rm.scale.setScalar(calm ? 1 : 1 + 0.12 * Math.sin(mark.a * 7)); }
        paintOut(dt, quiet, two);
    }
    /** Look only through a doorway: the same picture there, but what the wall hides is out of view, so it isn't drawn. No numbers: the whole view again. */
    const whole = new T.Matrix4(), part = new T.Matrix4(); function crop(x, y, a, b, w, h) {
        if (!a) { cam.projectionMatrix.copy(whole); cam.projectionMatrixInverse.copy(whole).invert(); ren.setViewport(0, 0, canvas.width, canvas.height); return; }
        whole.copy(cam.projectionMatrix); part.set(w / a, 0, 0, (w - 2 * x) / a - 1, 0, h / b, 0, (h - 2 * y) / b - 1, 0, 0, 1, 0, 0, 0, 0, 1); cam.projectionMatrix.premultiply(part); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); ren.setViewport(x, y, a, b);
    }
    const V2 = new T.Vector3(); scene.children.filter((q) => q.renderOrder <= -3).forEach((q) => q.layers.set(1)); cam.layers.enable(1);   // the hall's night sky, for its windows: it can be drawn by itself
    /** Put the picture on the screen. two: the pairs of doors that are open. What is beyond them is drawn first, only as big as each doorway, and the room you are in over it. */
    function paintOut(dt, quiet, two) {
        drawn++; if (quiet) { if (jobs.length && o.manual) while (jobs.length) jobs.shift()(); return; } const w = canvas.width, h = canvas.height; ren.info.reset(); if (jobs.length) jobs.shift()();
        ren.setScissorTest(false); ren.setViewport(0, 0, w, h); ren.clear();
        if (two.length && R === HALL) { const s = ren.shadowMap.needsUpdate; ren.shadowMap.needsUpdate = false; cam.layers.set(1); ren.render(scene, cam); cam.layers.set(0); ren.shadowMap.needsUpdate = s; }   // the sky in the windows goes in before the rooms beyond, or it would cover them
        for (const q of two) {
            let a = 1, b = 1, c = -1, d = -1, back = 0; for (const [x, y, z] of q.box) { V2.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); if (V2.z > -cam.near) { back++; continue; } V2.applyMatrix4(cam.projectionMatrix); a = Math.min(a, V2.x); b = Math.min(b, V2.y); c = Math.max(c, V2.x); d = Math.max(d, V2.y); }
            if (back && back < 8) { a = b = -1; c = d = 1; }   // standing in the doorway: it could be anywhere
            a = clamp(a, -1, 1); b = clamp(b, -1, 1); c = clamp(c, -1, 1); d = clamp(d, -1, 1); if (back < 8 && c > a && d > b) { const X0 = Math.floor(((a + 1) / 2) * w), Y0 = Math.floor(((b + 1) / 2) * h); ren.setScissor(X0, Y0, Math.ceil(((c + 1) / 2) * w) - X0, Math.ceil(((d + 1) / 2) * h) - Y0); ren.setScissorTest(true); const r = beyond(q); lens(r.id); crop(X0, Y0, Math.ceil(((c + 1) / 2) * w) - X0, Math.ceil(((d + 1) / 2) * h) - Y0, w, h); ren.render(r.room.scene, cam); crop(); lens(R.id); ren.clearDepth(); ren.setScissorTest(false); }
        }
        if (R === HALL) veil(); ren.render(R.scene, cam); cam.layers.enable(1);
    }
    /** Measure the box. A hidden one has no size: keep what we had. */
    function size() { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; const q = R.id === "town" ? level.is : { sharp: 9, dots: Infinity }, k = Math.min(SHARP[tier], q.sharp, devicePixelRatio || 1, Math.sqrt(Math.min(DOTS[tier], q.dots) / (w * h))); if (W !== w || H !== h || px !== k) { const moved = W && (W !== w || H !== h); W = w; H = h; px = k; ren.setSize(Math.round(w * k), Math.round(h * k), false); if (moved) api.refit(); } }

    /* ---------- the clock, and keeping up: too slow for a while and the shine goes, then some sharpness, then the shadows ---------- */
    let n = 0, sum = 0, bad = 0, since = 0, strikes = 0, fine = 0, told = false, acc = 0, lastDraw = 0, slips = 0, shade = true;
    function settle() { const on = tier === 0; places.level(plainer()); crew.shine(on); buff(on && R === HALL ? 1 : 0); if (shade !== tier < 3) { shade = tier < 3; S.setShadows(shade); ren.shadowMap.needsUpdate = shade; } px = 0; if (!o.force && tier) level.lower(tier); }
    /** gap: how long the last picture took, in ms. Two seconds or so of mostly slow ones is a step down; one hiccup never is. Four slow spells with no
        good stretch between them is too slow. Good stretches take spells back, so a few in a long visit (another tab loading) don't add up, as in
        js/buddy3d.js. What was put away stays away: bringing it back would freeze the picture again. */
    function pace(gap, ts) {
        if (o.force || told) return; if (over || ways.some((w) => w.doors.k > 0.01)) { since = n = sum = bad = 0; level.pause(); return; }   // two rooms at once, for a moment: not a fair test
        if (R.id === "town") { beenOut = true; if (!level.frame(gap, ts)) worse(ts); return; } if (beenOut) { beenOut = false; level.unseen(); } if (!since) since = ts;   // outside, the level goes down first; the hall's own steps only help once it is at Low
        if (ts - since < 2500 || gap > 1500) return; n++; sum += gap; if (gap > 42) bad++; if (n < 40 && (n < 12 || sum < 2500)) return;
        const slow = bad > n * 0.5; n = sum = bad = 0; if (!slow) { if (strikes && ++fine > 2) { fine = 0; strikes--; } return; }
        worse(ts);
    }
    /** Too slow: one step plainer, or the hall gives up. */
    function worse(ts) {
        fine = 0; since = ts - 1200; if (++strikes > 3) { told = true; if (o.gone) o.gone("slow"); } else if (tier < 3) { tier++; settle(); }
    }
    const moving = () => { if (go || dock || drag || inside || keys.size || stick.x || stick.y || P.vx || P.vz || P.fov || F.busy || crew.busy || tickets.busy || party.busy || over || jobs.length || (R.crew && R.crew.busy) || ways.some((w) => w.doors.k !== w.doors.want)) return true; for (const q of screens) if (q.bt < 1.6) return true; return false; };
    function tick(ts) {
        raf = requestAnimationFrame(tick); if (document.hidden) { last = 0; return; } const gap = last ? ts - last : 16, dt = Math.min(0.1, gap / 1000); last = ts;
        try { size(); step(dt); if (dead || asleep) return; acc += dt; const live = moving(); if (!live && ts - lastDraw < 31) return; draw(acc); acc = 0; lastDraw = ts; slips = 0; if (live) pace(gap, ts); }
        catch (e) { console.error("Arcade hall:", e); if (++slips > 2 && !dead) { stopAll(); if (o.gone) o.gone("lost"); } }   // something is really wrong: give the page back
    }
    function stopAll() { if (dead) return; dead = true; cancelAnimationFrame(raf); ends.forEach((f) => { try { f(); } catch { /* already gone */ } }); try { ren.dispose(); if (!ren.getContext().isContextLost()) ren.forceContextLoss(); } catch { /* gone */ } canvas.remove(); }

    /* ---------- the first picture, before anyone sees it. The graphics driver makes the shaders, which is the slow part: it gets them one by one (all
       together when it can work on several at once). Then each thing is drawn once by itself, very small, to load its shape and its picture.
       The page keeps moving all the while ---------- */
    await breathe(0.8); box.prepend(canvas); size(); settle(); step(0.001); aim();
    if (!o.manual) {
        const gl = ren.getContext(), many = gl.getExtension("KHR_parallel_shader_compile"), all = [], kinds = new Map(), things = new Map(); scene.traverse((x) => { if (!x.isMesh) return; const k = x.material.uuid + !!x.isInstancedMesh; all.push([x, x.visible]); if (!kinds.has(k)) kinds.set(k, x); things.set(k + x.geometry.uuid, x); });
        const busy = (x) => { const p = ren.properties.get(x.material).currentProgram; return p && !p.isReady(); }, done = async (k) => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let i = 0; i < 400 && (gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED || [...kinds.values()].some(busy)); i++) await breathe(k, 6); gl.deleteSync(f); };
        let i = 0; for (const x of kinds.values()) { const k = 0.8 + (0.1 * i++) / kinds.size; await breathe(k); ren.compile(x, cam, scene); if (!many) await done(k); } await done(0.9);
        ren.shadowMap.needsUpdate = false; ren.setViewport(0, 0, 1, 1); for (const q of all) q[0].visible = false; i = 0; for (const x of things.values()) { await breathe(0.9 + (0.06 * i++) / things.size); x.visible = true; ren.render(scene, cam); x.visible = false; } for (const [x, v] of all) x.visible = v;
        await done(0.96); ren.shadowMap.needsUpdate = true; draw(0.016); await done(0.98);
    } else draw(0.016);
    /* ---------- beginning somewhere else (o.start): that room is made while the page still says it is opening, and only that one ---------- */
    let missed = ""; if (begin) {
        share = 1; const r = rooms[begin.room], from = performance.now(); /** Its pieces are made here, a few at a time, while the page waits. */ const make = async (p) => { let done = false; const made = p.then(() => { done = true; }); if (o.manual) await made; else while (!done) { const until = performance.now() + 12; while (jobs.length && performance.now() < until) jobs.shift()(); await breathe(1 - 0.3 * Math.exp((from - performance.now()) / 5000), 4); } if (dead) throw new Error("left"); };
        await make(load(r).catch((e) => { if (!dead) console.warn("They begin in the hall:", r.id, e); missed = r.id; }));
        const pk = begin.park && !noPark && r.room && r.room.park; if (pk) { await make(pk.build()); if (pk.ready && begin.park === "west") await make(pk.buildWest()); if (pk.ready && begin.park === "north") await make(pk.buildNorth()); }   // Dec 27, QUEUE 414: they start in Harbor Park, or at one of its stadiums, so it stands before they see it
        if (r.room) { await api.place(begin.x, begin.z, begin.yaw, begin.pitch || 0); draw(0.016); }
    }
    if (o.progress) o.progress(1); opened = true; only.on(true); if (!o.manual) raf = requestAnimationFrame(tick); if (missed && o.stuck) o.stuck(missed);
    return api;
}
