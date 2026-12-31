/* ==========================================
   Anchor Board — the Student hub's main lobby, the room itself (Dec 23 2026; Dec 24, QUEUE 375: the inside of the Main Lobby building in Anchor Harbor; QUEUE 385: grander, and you walk
   about in it). Eddie: "I'd rather have a main lobby room and then everything disperses from there", "the inside of where doors and such should make sense to the exterior", and "I want
   the main lobby area that they start in to be walkable and to get grander and better graphics and detailed".
   The curved wall ahead of you IS the front of the building (js/townMap.js BAYS), and every window shows the real town (js/lobbyView.js). The shapes are js/lobbyShell.js, what they are
   made of and their light js/lobbySkin.js, the fish js/lobbyTank.js, walking js/lobbyWalk.js. Nothing in here saves or fetches; the page round it is js/lobbyPage.js.

   openLobby(canvas, o) -> { size(w, h, dpr), look(where, now), roam(where, now), through(id, done), enter(id), set({ agenda, shut, live, todo }), spots() (where each door, the desk, the map table and
     the board are on screen, 0 to 1, or null when they are out of view), stick(x, y) (the walking pad), near (the stop in front of them, or null), info(), end() }
   o: { agenda (js/lobbyCore.js boardOf, or null), shut: { arcade, ferry, ward }, live (words, or ""), todo (words), path (false: this class has no My Path, so a plain wall where the
        ferry's door is, as outside), map: true for the map table on the compass (js/lobbyTable.js), from (the door they come in by, or ""), pet (js/pets3d.js id, or ""), calm (less motion), gone("lost" | "slow"), rest() (let the page breathe),
        stepped(stop | null) (something is in front of them now), use(id) (E, or a tap on a door, the desk or the board), moved() (their first step) }
   look(where): they are shown something: where is { x, y, z, yaw, pitch, fov, off: [how far the picture sits to the side, down] }. roam(where): they are on foot. Where they stand is
   their own; only the first time, or with now, does it come from where; fov and off always do.
   enter(id): you are at that door looking in, and turn round to where you start.   VIEW: where the picture in the windows is taken from (js/lobbyView.js).
========================================== */
import * as T from "./vendor/three.min.js?v=3";
import * as G from "./shape3d.js?v=2";
import { makeStage } from "./stage3d.js?v=2";
import { makeMats, geo } from "./kid3d.js?v=5";
import { flat, sheet, stand } from "./hallKit.js?v=5";
import { sweep, face, edge } from "./hallShapes.js?v=3";
import { makeDoors } from "./hallDoors.js?v=12";
import { neonLogo, lights } from "./hallSigns.js?v=13";
import { makeCrew } from "./hallCrew.js?v=5";
import { onlySeen } from "./onlySeen.js?v=2";
import { picture } from "./coastLight.js?v=8";
import { BAYS, LOBBY } from "./townMap.js?v=20";
import { VIEW, townShape } from "./lobbyView.js?v=21";
import { makeShell, BOARD, HATCH } from "./lobbyShell.js?v=15";
import { lobbySkin, KINDS } from "./lobbySkin.js?v=8";
import { makeTank } from "./lobbyTank.js?v=5";
import { makeWalk, EYE } from "./lobbyWalk.js?v=14";
import { makeTable, SOLID as TABLED, STANDS, TABLE } from "./lobbyTable.js?v=1";
import { paintAgenda, AW, AH } from "./lobbyBoard.js?v=4";
const { rgb, mul, merge, D2R, clamp } = G;
export { VIEW };
/** What each door is called under its name, and the color of its line on the floor. */
const SUB = { ward: "\u2039 across the square", ferry: "to My Path", arcade: "across the square \u203A" }, TONE = { ward: "#8F6BFF", work: "#2FAE6B", ferry: "#17A79A", arcade: "#E0921E" };
/** At most this many dots on the screen, at each step down for a slow device. */
const DOTS = [17e5, 11e5, 8e5, 6e5];

export async function openLobby(canvas, o) {
    let dead = false; const ends = [], breathe = async () => { if (o.rest) await o.rest(); if (dead) throw new Error("the graphics were taken away"); };
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (dead) return; end(); if (o.gone) o.gone("lost"); });
    const S = makeStage(T, canvas, { shadows: false }), ren = S.renderer, scene = S.scene, cam = S.cam, C = { nv: rgb("#24150D"), bl: rgb("#6E4529"), lt: rgb("#F3E3C4"), am: rgb("#F2B33D") }, mats = makeMats(T); ren.info.autoReset = false; ren.setClearColor(0x1c120b, 1);
    const sh = sheet(2048), ns = sheet(1024), E = lights(ns), logo = neonLogo(ns, 300), white = [1, 1, 1], path = o.path !== false; let live = o.live || "", todo = o.todo || "", shut = Object.assign({}, o.shut);
    const FT = '"Bricolage Grotesque"', isDoor = (b) => b.kind === "door" && (b.id !== "ferry" || path), basic = (more) => { const m = new T.MeshBasicMaterial(Object.assign({ vertexColors: true, toneMapped: false }, more)); ends.push(() => m.dispose()); return m; }, glowM = basic();
    /** A shape of its own that can be put away or made again. */
    const solo = (g, m = glowM) => { const x = new T.Mesh(geo(T, g), m); scene.add(x); return x; };

    /* ---------- the room ---------- */
    const shell = makeShell({ C, sh, ns, E, path, todo }); await breathe(); const lamps = pickLamps(shell.lights), skin = lobbySkin(T, { lamps, path }); ends.push(() => skin.end());
    const count = (l) => l.reduce((n, g) => n + g.p.length / 3, 0), parts = [...shell.always, ...shell.ferry, ...shell.plain], counts = [count(shell.always), path ? count(shell.ferry) : 0, path ? 0 : count(shell.plain)];
    const whole = joined(parts), solid = skin.solid(whole), over = skin.part(solid, whole.high); scene.add(solid); scene.add(over); await breathe(); const tiles = skin.floor(joined(shell.floor)); scene.add(tiles);
    const twins = [], mirror = (m, q = new T.Mesh(m.geometry, m.material)) => { q.scale.y = -1; q.renderOrder = m.renderOrder > 0 ? 0 : -1; if (m.boundingSphere) q.boundingSphere = m.boundingSphere; scene.add(q); twins.push(q); return q; }; mirror(solid, skin.part(solid, whole.few, true)); mirror(over, skin.part(solid, whole.fewHigh, true));
    shell.lit.push(G.place(plate(logo, 80, 80), [0, 306, LOBBY.BACK - 8], G.turned(G.WORLD, [0, 180, 0])));
    function plate(uv, w, h, col = white) { const f = flat(); f.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], col, { uv }); return f.done(); }

    /* ---------- the agenda board: the biggest, brightest thing in the room ---------- */
    const bs = BAYS.find((b) => b.kind === "board"), BWD = 420, BHT = (BWD * AH) / AW, bz = bs.z + BOARD.out - 0.6, ac = document.createElement("canvas"); ac.width = AW; ac.height = AH; paintAgenda(ac.getContext("2d"), o.agenda || null); const at = new T.CanvasTexture(ac); at.colorSpace = T.SRGBColorSpace; at.anisotropy = 16; ends.push(() => at.dispose());
    const af = flat(); af.quad([-BWD / 2, BOARD.y - BHT / 2, bz], [BWD / 2, BOARD.y - BHT / 2, bz], [BWD / 2, BOARD.y + BHT / 2, bz], [-BWD / 2, BOARD.y + BHT / 2, bz], white, { uv: { u0: 0, v0: 0, u1: 1, v1: 1 } }); mirror(solo(af.done(), basic({ map: at })));

    /* ---------- the stand under it: one big sign for what the class is doing now, the lobby's name the rest of the time ---------- */
    const tilt = [[1, 0, 0], [0, 0.674, -0.739], [0, 0.739, 0.674]], label = (t) => (g, w, h) => { g.fillStyle = t ? "#F2B33D" : "#24150D"; g.fillRect(0, 0, w, h); g.fillStyle = t ? "#1B1300" : "#EBC98A"; g.textAlign = "center"; g.textBaseline = "alphabetic"; let q = t ? 84 : 70; do { g.font = (t ? "800 " : "700 ") + q + "px " + FT; q -= 2; } while (g.measureText(t || "Main Lobby").width > w - 40); g.fillText(t || "Main Lobby", w / 2, h / 2 + g.measureText("H").actualBoundingBoxAscent / 2); };
    /** The sign's frame, twice: amber with arrows to it while something is on, plain gold the rest of the time. */
    const desk = [["#F2B33D", true], ["#C98F34", false]].map(([hot, on]) => {
        const tone = rgb(hot), mine = [], D2 = stand({ x: 0, z: bs.z + 70 }, 0, { put: (kind, g) => mine.push(g), signs: [], lit: [] }); D2.put("gloss", sweep(214, 47, 13, [[0, 0], [0, 4], [0, 4], [-3, 7], [-3, 7], [null, 7]], (a, b, z, q) => mul(on ? tone : rgb("#24150D"), q < 3 ? 0.6 : 1), { n: 6 }), [0, 69.6, 35.6], tilt); D2.put("glow", edge(226, 58, 16, 0, 1.4, 1.2, mul(tone, on ? 1 : 0.8)), [0, 69.6, 35.6], tilt);
        if (on) { const f = flat(); for (let i = 0; i < 6; i++) { const z = -168 - i * 34; for (const q of [-1, 1]) f.quad([q * 3, 1, z - 16], [q * 18, 1, z], [q * 18, 1, z + 7], [q * 3, 1, z - 9], mul(tone, 0.45 + 0.09 * i), { out: [0, 1, 0] }); } mine.push(f.done()); }
        return solo(merge(mine));
    }), lab = sh.put(760, 150, label(live)); { const D = stand({ x: 0, z: bs.z + 70 }, 0, { put() {}, signs: shell.signs, lit: [] }); D.sign(face(200, 39.5, 8, lab), [0, 74.95, 40.5], tilt); } await breathe();

    /* ---------- the doors, and a line of colored stones on the floor to each ---------- */
    const doors = {}, lines = {}; for (const b of BAYS) {
        if (!isDoor(b) && b.kind !== "desk") continue; if (b.kind === "door") { const d = (doors[b.id] = makeDoors(T, { C, calm: true, id: b.id, at: { x: b.x, z: b.z, yaw: b.yaw }, sub: SUB[b.id], day: true })), g = new T.Group(); g.add(d.x); scene.add(g); d.g = g; d.step(0.01); ends.push(() => d.end()); await breathe(); }
        const f = flat(), a0 = b.a * D2R, dir = [Math.sin(a0), -Math.cos(a0)], sd = [dir[1], -dir[0]], P = (r, t) => [dir[0] * r + sd[0] * t, 0.95, dir[1] * r + sd[1] * t]; for (let i = 0; i < 7; i++) { const r = 262 + i * 34; f.quad(P(r - 9, 0), P(r, 5), P(r + 9, 0), P(r, -5), mul(rgb(TONE[b.id]), 0.5 + 0.06 * i), { out: [0, 1, 0] }); } lines[b.id] = solo(f.done());
    }

    /* ---------- the pictures, the light, the town outside, the fish ---------- */
    const ART = {}; for (const f of shell.frames) { ART[f.pic] = sh.put(512, Math.round((512 * f.h) / f.w), (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#5D7DB8"); q.addColorStop(0.6, "#E9B98A"); q.addColorStop(1, "#23406E"); g.fillStyle = q; g.fillRect(0, 0, w, h); }); shell.signs.push(G.place(plate(ART[f.pic], f.w, f.h, [0.9, 0.88, 0.84]), f.at, f.F)); }
    sh.work(); ns.work(); await breathe(); const still = (list, m, ro = 0) => { const x = solo(merge(list), m); x.renderOrder = ro; mirror(x); return x; }; const glowing = still(shell.glow, glowM), signs = still(shell.signs, basic({ map: sh.tex() })); still(shell.lit, basic({ map: ns.tex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending }), 5); ends.push(() => { sh.end(); ns.end(); }); void signs;
    const town = await (async () => { const g = geo(T, townShape()); let m; try { const im = await picture("../art/harbor/lobbyview.webp?v=2"), c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d").drawImage(im, 0, 0); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; ends.push(() => t.dispose()); m = new T.MeshBasicMaterial({ map: t, toneMapped: false, side: T.DoubleSide }); } catch (e) { m = new T.MeshBasicMaterial({ color: 0x8fb4de, side: T.DoubleSide }); }   // no picture: a plain evening sky
        const q = new T.Mesh(g, m); q.renderOrder = -5; scene.add(q); mirror(q); ends.push(() => m.dispose()); return q; })(); void town; await breathe();
    const tank = makeTank(T, { hatch: HATCH, calm: !!o.calm }); ends.push(() => tank.end()); for (const m of tank.list) scene.add(m); mirror(tank.list[0]);
    if (o.map) { const tb = makeTable(T); ends.push(() => tb.end()); scene.add(tb.shadow); for (const m of tb.list) { scene.add(m); const q = mirror(m); q.position.x = m.position.x; q.position.z = m.position.z; } tb.ready.then(() => { dirty = true; }); }
    const only = onlySeen(T, { round: [0, -60], cells: 40 }); for (const m of [solid, over, twins[0], twins[1], glowing]) only.add(m); ends.push(() => only.end());
    // light for the pet, which is made of the characters' own stuff
    const hemi = scene.children.find((x) => x.isHemisphereLight); hemi.color.setRGB(...rgb("#F0E2CC")); hemi.groundColor.setRGB(...rgb("#C9B79A")); hemi.intensity = 1.25; S.key.color.setRGB(...rgb("#FFE2B8")); S.key.intensity = 1.5; S.key.position.set(120, 620, 260); S.key.target.position.set(0, 0, -100); S.back.intensity = 0.7; scene.environmentIntensity = 0.4;

    /* ---------- on foot ---------- */
    const mark = (() => { const g = merge([G.ring([0, 0, 0], G.WORLD, 16, 1.2, C.am, { nu: 5, nv: 32 }), G.ring([0, 0, 0], G.WORLD, 8, 0.9, C.lt, { nu: 5, nv: 24 })]), m = solo(g); m.visible = false; return m; })(), rayV = new T.Vector3();
    const me = makeWalk({
        canvas, solid: o.map ? shell.solid.concat(TABLED) : shell.solid, more: o.map ? STANDS : [], safe: o.map ? [0, 190] : null, path, calm: !!o.calm, near: (s) => { if (o.stepped) o.stepped(s); }, tap: (id) => { if (o.use) o.use(id); }, use: (id) => { if (o.use) o.use(id); }, petted: () => {}, moved: () => { if (o.moved) o.moved(); }, ring(x, z) { mark.visible = x != null; if (x != null) mark.position.set(x, 1.8, z); dirty = true; },
        ray(x, y) { const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return null; const p = cam.position; rayV.set(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2, 0.5).unproject(cam).sub(p).normalize(); return { p: [p.x, p.y, p.z], d: [rayV.x, rayV.y, rayV.z] }; }, pet: () => Infinity,   // a tap on the pet is a tap on the floor under it: it comes along by itself
    }); ends.push(() => me.end());
    const crew = makeCrew(T, { scene, mats, calm: !!o.calm, land: me.land, home: o.map ? { x: 172, z: 96 } : { x: 120, z: 40 }, C }); ends.push(() => crew.end()); crew.dress({ pet: o.pet || "", sign: "" }); crew.shine(true);

    /* ---------- what is open, what is on, and what is still to do ---------- */
    /** The doors as the floor shows them: made again when one changes. */
    const shine = {}; function twin(id) { if (shine[id]) scene.remove(shine[id]); const q = doors[id].g.clone(true); q.scale.y = -1; q.traverse((x) => { x.renderOrder = -1; }); q.visible = level < 2; scene.add(q); shine[id] = q; }
    let level = 0, letters = null; const post = () => { if (letters) { scene.remove(letters); letters.geometry.dispose(); letters = null; } const g = shell.desk && shell.desk.mail(todo); if (g) letters = solo(g); };
    function dress(first) { for (const id in doors) { const off = !!shut[id], d = doors[id]; if (first || d.closed !== off) { d.shut(off); d.quick(); d.step(1); twin(id); } lines[id].visible = !off; } desk[0].visible = !!live; desk[1].visible = !live; dirty = true; }
    function set(q) {
        if (dead) return; if ("agenda" in q) { paintAgenda(ac.getContext("2d"), q.agenda || null); at.needsUpdate = true; } if (q.shut) shut = Object.assign({}, q.shut);
        const was = live, had = todo; if ("live" in q) live = q.live || ""; if ("todo" in q) todo = q.todo || ""; if (live !== was) sh.again(lab, label(live)); if (todo !== had && shell.desk) { shell.desk.say(todo); post(); } sh.work(); dress();
    }

    /* ---------- where you are looking from. V: the view as it is; on foot it follows P, and lens (how wide, and where the picture sits) glides to what the page asks ---------- */
    const P = me.P, V = { x: 0, y: EYE, z: VIEW.z, yaw: 0, pitch: 0, fov: 66, ox: 0, oy: 0 }, full = (v) => ({ x: v.x || 0, y: v.y || EYE, z: v.z == null ? VIEW.z : v.z, yaw: v.yaw || 0, pitch: v.pitch || 0, fov: v.fov || 66, ox: v.off ? v.off[0] : 0, oy: v.off ? v.off[1] : 0 }), lens = { fov: 66, ox: 0, oy: 0 }, feet = () => ({ x: P.x, y: EYE, z: P.z, yaw: P.yaw, pitch: P.pitch, ...lens });
    let W = 0, H = 0, DP = 1, go = null, dirty = true, raf = 0, last = 0, t = 4, drawn = 0, slow = 0, n = 0, sum = 0, good = 0, stood = false, foot = false;
    function aim() { cam.fov = V.fov; cam.aspect = W / H; cam.near = 5; cam.far = 6000; cam.position.set(V.x + Math.cos(V.yaw) * me.bob.x, V.y + me.bob.y, V.z - Math.sin(V.yaw) * me.bob.x); cam.rotation.set(V.pitch, V.yaw, 0, "YXZ"); cam.setViewOffset(W, H, V.ox * W, V.oy * H, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
    function size(w, h, dpr = 1) { if (dead || !w || !h) return; W = w; H = h; DP = dpr; ren.setPixelRatio(Math.min(dpr, slow ? 1 : 1.5, Math.sqrt(DOTS[Math.min(3, slow)] / (w * h)))); ren.setSize(w, h, false); aim(); dirty = true; }
    const near2 = (a, b) => b + Math.atan2(Math.sin(a - b), Math.cos(a - b));   // the same direction, said as the nearest turn to b
    function glide(to, dur, more) { me.on(false); V.yaw = near2(V.yaw, to.yaw); go = Object.assign({ from: Object.assign({}, V), to, k: 0, dur }, more); }
    /** They are shown something. now: at once. */
    function look(v, now) { foot = false; const to = full(v); if (now || o.calm) { me.on(false); go = null; Object.assign(V, to); aim(); dirty = true; return; } glide(to, 1.15); }
    const walkOn = () => { me.on(true); Object.assign(V, feet()); dirty = true; };
    /** They are on foot. */
    function roam(v, now) {
        const to = full(v); Object.assign(lens, { fov: to.fov, ox: to.ox, oy: to.oy }); if (!stood) { stood = true; me.put(to.x, to.z, to.yaw, to.pitch); } if (foot) { if (go) go.to = feet(); else if (now || o.calm) walkOn(); dirty = true; return; } foot = true;
        if (now || o.calm) { go = null; walkOn(); aim(); return; } glide(feet(), clamp(Math.hypot(V.x - P.x, V.z - P.z) / 420, 0.7, 1.3), { done: walkOn });
    }
    /** Where you are when you are at a door or the desk, so many steps from it: looking out, or (back) looking in. */
    const by_ = (id, far, back) => { const b = BAYS.find((q) => q.id === id), a = b.a * D2R; return full({ x: b.x - Math.sin(a) * far, z: b.z + Math.cos(a) * far, fov: back ? 66 : 62, yaw: back ? (b.a > 0 ? Math.PI : -Math.PI) - a : -a }); };
    /** Through a door: it opens and you go out. The desk: up to it. done runs as you get there. */
    function through(id, done) {
        const d = doors[id]; if (dead || o.calm || (id !== "work" && (!d || d.closed))) { done(); return; } if (d) d.want = 1; const to = by_(id, id === "work" ? 118 : 26); foot = false; glide(to, clamp(Math.hypot(V.x - to.x, V.z - to.z) / 420, 0.85, 1.5), { done, door: d ? id : "" });
    }
    /** In at a door: you start just inside it with the room before you, and turn round. */
    function enter(id) { if (dead || o.calm || !BAYS.some((b) => b.id === id && (b.kind === "door" || b.kind === "desk"))) return; const from = by_(id, 90, true), q = by_(id, 170, true); stood = true; me.put(q.x, q.z, 0); P.yaw = Math.atan2(q.x, q.z + 330) * 1; Object.assign(V, from, lens); aim(); foot = true; glide(feet(), 1.6, { done: walkOn }); }
    const ease = (u) => u * u * u * (u * (u * 6 - 15) + 10), mix = (a, b, k) => a + (b - a) * k, awake = () => !!go || dirty || me.busy || crew.busy;
    function frame(ms) {
        raf = 0; if (dead) return; raf = requestAnimationFrame(frame); if (document.hidden || !W || asleep) { last = 0; return; }
        const on = awake(); if (!on && (o.calm || ms - drawn < 40)) return;   // standing still: about 24 pictures a second for the pet and the fish; none with less motion
        const gap = last ? ms - last : 0, dt = gap ? Math.min(0.1, gap / 1000) : 0.016; last = ms; step(dt); if (on && gap && gap < 1500) { sum += gap; n++; if (n === 14) { const f = sum / n; n = sum = 0; if (f > 46) { good = 0; slower(f); } else if (++good > 6) good = 0; } }
    }
    /** Too slow while moving: plainer surfaces and a softer picture, then no reflections, then softer still, then the plain page. */
    function slower(f) { if (slow >= 3 && f < 90) return; slow++; if (slow > 5) { end(); if (o.gone) o.gone("slow"); return; } level = Math.min(2, slow); skin.level(level); tank.level(level); if (level === 2) { skin.shine(false); twins.forEach((m) => { m.visible = false; }); Object.values(shine).forEach((g) => { g.visible = false; }); crew.shine(false); } size(W, H, DP); }
    function step(dt) {
        t += dt; me.step(dt); if (dead) return;
        if (go) { go.k = Math.min(1, go.k + dt / go.dur); const k = ease(go.k), a = go.from, b = go.to; for (const q in V) V[q] = mix(a[q], b[q], k); if (go.door) doors[go.door].step(dt); if (go.k >= 1) { const f = go.done; go = null; dirty = true; if (f) f(); if (dead) return; } }
        else if (foot) { V.x = P.x; V.z = P.z; V.yaw = P.yaw; V.pitch = P.pitch; V.y = EYE; const e = 1 - Math.exp(-7 * dt); let far = 0; for (const q of ["fov", "ox", "oy"]) { const d = lens[q] - V[q]; V[q] += d * e; far += Math.abs(d) * (q === "fov" ? 1 : 60); } if (far > 0.05) more = true; else Object.assign(V, lens); }
        aim(); if (mark.visible) { const k = 1 + 0.12 * Math.sin(t * 7); mark.scale.set(k, 1, k); } crew.step(dt, t, V, W / H, !(foot || !go), null, null); tank.tick(t, P, dt); tank.show(level < 3 && inView(GLASS)); draw(); if (more) { more = false; dirty = true; }
    }
    let more = false, asleep = false;
    /** Something lies over the whole room: nothing is drawn, and no key walks. */
    function sleep(yes) { if (dead || asleep === yes) return; asleep = yes; last = 0; if (foot && !go) me.on(!yes); dirty = true; }
    /** Is any of the tank's glass in the picture? */
    const GLASS = [-1, 1].flatMap((s) => [HATCH.y0, HATCH.y1].map((y) => [s * HATCH.w, y, HATCH.z])), viewM = new T.Matrix4(); function inView(pts) { const o = [0, 0, 0, 0, 0]; viewM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const e = viewM.elements; for (const p of pts) { const [x, y, , w] = [0, 1, 2, 3].map((k) => e[k] * p[0] + e[4 + k] * p[1] + e[8 + k] * p[2] + e[12 + k]); o[0] += x < -w; o[1] += x > w; o[2] += y < -w; o[3] += y > w; o[4] += w < 1; } return !o.includes(pts.length); }
    function draw() { dirty = false; drawn = performance.now(); ren.info.reset(); ren.render(scene, cam); }
    /** Where the doors, the desk and the board are in the picture: { id: [left, top, right, bottom] }, each 0 to 1, or null. */
    function spots() {
        const out = {}, p = new T.Vector3(), box = (pts) => { let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (const q of pts) { p.set(...q).applyMatrix4(cam.matrixWorldInverse); if (p.z > -12) return null; p.applyMatrix4(cam.projectionMatrix); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } return x1 < -1 || x0 > 1 || y1 < -1 || y0 > 1 ? null : [(x0 + 1) / 2, (1 - y1) / 2, (x1 + 1) / 2, (1 - y0) / 2]; };
        aim(); for (const b of BAYS) if (isDoor(b) || b.kind === "desk") { const F = G.turned(G.WORLD, [0, b.yaw, 0]); out[b.id] = box([[-72, 0], [72, 0], [-82, 238], [82, 238]].map(([a, y]) => G.at([b.x, 0, b.z], F, a, y, b.kind === "desk" && !y ? 50 : 14))); } const w = BOARD.w / 2, h = BOARD.h / 2; { const t = TABLE; out.map = o.map ? box([[t.x - t.hw, 34, t.z + t.hd], [t.x + t.hw, 34, t.z + t.hd], [t.x - t.hw, 62, t.z - t.hd], [t.x + t.hw, 62, t.z - t.hd]]) : null; } out.board = box([[-w, BOARD.y - h, bz], [w, BOARD.y + h, bz], [w, BOARD.y - h, bz], [-w, BOARD.y + h, bz]]); return out;
    }
    post(); dress(true); await skin.dress(counts, breathe, false); if (dead) throw new Error("the graphics were taken away"); only.on(true);
    /** The reef, then the paintings of the town: they come in when there is time. */
    (async () => { try { if (await tank.load(breathe, false)) { tank.level(level); dirty = true; } } catch (e) { if (dead) return; } for (const k in ART) { try { const im = await picture("../art/harbor/" + k + ".webp?v=1"); if (dead) return; sh.again(ART[k], (g, w, h) => { const s = Math.max(w / im.width, h / im.height); g.drawImage(im, (w - im.width * s) / 2, (h - im.height * s) / 2, im.width * s, im.height * s); g.fillStyle = "rgba(255,214,150,.10)"; g.fillRect(0, 0, w, h); }); sh.work(); dirty = true; } catch (e) { /* the sky painted there stays */ } await new Promise((ok) => setTimeout(ok, 60)); } })();
    function end() { if (dead) return; dead = true; cancelAnimationFrame(raf); ends.splice(0).forEach((f) => { try { f(); } catch (e) { /* already gone */ } }); scene.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); if (scene.environment) scene.environment.dispose(); ren.dispose(); ren.forceContextLoss(); }
    raf = requestAnimationFrame(frame);
    return { size, look, roam, through, enter, sleep, set, spots, end, walk: me, stick: (x, y) => me.stick(x, y), get near() { return me.near; }, get lit() { return skin.lit; }, info: () => ({ draws: ren.info.render.calls, tris: ren.info.render.triangles, slow, lit: skin.lit, counts, at: [V.x, V.z, V.yaw], seen: only.info() }), shot(dt = 0) { step(dt); }, get moving() { return !!go || me.busy; } };
}
/** Shapes in one, each point keeping what it is made of. high: the triangles overhead, a draw of their own, because they are in view when the walls under them are not; i is left with the rest. few, fewHigh: of each, what the
    floor bothers to mirror: not cushions, leaves, sails or anything smaller than a hand is long. */
function joined(list) {
    const g = merge(list.length > 1 ? list : [list[0], { p: new Float32Array(0), n: new Float32Array(0), c: new Float32Array(0), t: new Float32Array(0), i: new Uint32Array(0) }]), k = new Float32Array(g.p.length), low = [], high = [], few = [], fewHigh = []; let a = 0, at = 0;
    for (const q of list) { k.set(q.k, a); a += q.k.length; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let j = 0; j < q.p.length; j++) { const x = q.p[j], d = j % 3; if (x < lo[d]) lo[d] = x; if (x > hi[d]) hi[d] = x; } const up = lo[1] > 358 || (hi[1] > 380 && lo[1] > 300 && hi[0] - lo[0] < 60), much = !SOFT.has(q.k[2]) && Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) > 34; for (let j = at; j < at + q.i.length; j++) { (up ? high : low).push(g.i[j]); if (much) (up ? fewHigh : few).push(g.i[j]); } at += q.i.length; }
    g.k = k; g.i = new Uint32Array(low); g.high = new Uint32Array(high); g.few = new Uint32Array(few); g.fewHigh = new Uint32Array(fewHigh); return g;
}
const SOFT = new Set(["leather", "leaf", "wool"].map((k) => Object.keys(KINDS).indexOf(k)));
/** The six lights whose shine you see in what is polished: the wheel in the middle twice (its two sides), the four lanterns. */
function pickLamps(l) { const balls = l.filter((q) => q.kind === "ball" && q.r === 10), hub = balls.slice(0, 8), k = (c, r) => mul(c, r * r); return [[...mid(hub.slice(0, 4)), k(hub[0].c, 20)], [...mid(hub.slice(4)), k(hub[0].c, 20)], ...balls.slice(8, 12).map((q) => [...q.at, k(q.c, q.r)])]; }
const mid = (l) => [0, 1, 2].map((k) => l.reduce((n, q) => n + q.at[k], 0) / l.length);
