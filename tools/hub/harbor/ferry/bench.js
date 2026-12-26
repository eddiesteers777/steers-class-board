/* The harbor and the ferry by themselves, to try and to look at (Anchor Harbor piece 2). Not hosted. js/town3d.js, js/hall3d.js and js/path3d.js do in earnest what this file
   does in short: a dock to stand on, the ride out, the lighthouse seen from the ferry, the ride home. Everything of the ferry is the real thing (js/harborFerry.js, js/ride.js);
   the lobby, the Arcade and the Wardrobe are branch harbor-town's when they are there (js/townLobby.js, js/townFronts.js), else plain shapes. */
import * as T from "../../../../js/vendor/three.min.js?v=3";
import * as M from "../../../../js/vendor/three.more.min.js?v=1";
import * as G from "../../../../js/shape3d.js?v=2";
import * as Buddy from "../../../../js/buddy.js?v=3";
import { makeStage } from "../../../../js/stage3d.js?v=2";
import { makeCrowd } from "../../../../js/crowd3d.js?v=3";
import { halos, sheet } from "../../../../js/hallKit.js?v=5";
import { makeLight, heaven3, AIR, SUNNY, SUN2, LAMPS } from "../../../../js/coastLight.js?v=8";
import { skins, bag, surf } from "../../../../js/coastSkin.js?v=10";
import { makeSea } from "../../../../js/seaWater.js?v=4";
import { mapFor } from "../../../../js/pathMap.js?v=4";
import { floor, toHall, toTown, landD, heightAt } from "../../../../js/townMap.js?v=18";
import { lookOf } from "../../../../js/hubLook.js?v=4";
import { makePort } from "../../../../js/harborFerry.js?v=19";
import { blocks, KIOSK, BOARD } from "../../../../js/harbor.js?v=19";
import { lightland, skyline } from "../../../../js/rideFar.js?v=20";
import { openRide, rode } from "../../../../js/ride.js?v=20";
import { LEAVE, ARRIVE } from "../../../../js/rideCourse.js?v=18";
const { rgb, mul, clamp } = G, D2R = Math.PI / 180, $ = (id) => document.getElementById(id), rest = () => new Promise((f) => setTimeout(f, 0));
const LOOK = lookOf("Avery"), LAMP = {}, S0 = { closed: false, calm: false, slow: false, level: 1 }; mapFor("8th").isles.forEach((i, n) => { LAMP[i.code] = n < 5 ? 1 + (n % 3) : 0; });

async function openTown(box) {
    const canvas = document.createElement("canvas"); canvas.className = "bn-c"; const st = makeStage(T, canvas, { shadows: false }), ren = st.renderer, scene = new T.Scene(), world = new T.Group(), cam = new T.PerspectiveCamera(60, 1, 6, 24000); scene.add(world);
    const A = await makeLight(T, M, 0.7, { flat: true, box: [[-1500, -60, -400], [1300, 900, 1400]], ao: 2048 }); A.haze.value = 8200; const S = await skins(T, M, A, rest), sky = heaven3(T, A); scene.add(sky.x); await rest();
    const names = sheet(2048), port = await makePort(T, { S, names, level: S0.level, rest, calm: S0.calm }); names.work(Infinity); port.sign(S.paint(names.tex())); world.add(port.group); await rest();
    const add = (g, m) => { if (g && g.p.length) world.add(S.mesh(g, m)); }, extra = [], had = await Promise.all([import("../../../../js/townLobby.js?v=21"), import("../../../../js/townFronts.js?v=19")]).catch(() => null);
    if (had) { const [L, F] = had, big = sheet(2048), live = sheet(1024), uv = { ...L.art(big), ...L.liveArt(live), ...F.art(big) }; big.work(Infinity); live.work(Infinity); await rest(); G.detail([1, 0.7, 0.45][S0.level]); const kits = [L.townLobby(uv), ...Object.values(F.townFronts(uv))]; G.detail(1); for (const k of kits) { add(k.b.solid(), S.solid); add(k.b.lamp(), S.lamp); if (k.flags.length) add(G.merge(k.flags), S.flag); if (k.faces.length) add(G.merge(k.faces), S.paint(big.tex())); extra.push(...k.shines); await rest(); } }
    else { const q = skyline(); add(q.b.solid(), S.solid); add(q.b.lamp(), S.lamp); extra.push(...q.shines); }
    const at = (u, v) => [-1700 + 3100 * u, -700 + 1560 * v], land = surf(110, 70, (u, v) => { const [x, z] = at(u, v); return [x, heightAt(landD(x, z)) - 0.6, z]; }, (u, v) => { const [x, z] = at(u, v), d = landD(x, z); return d > -20 ? rgb("#D3B88C") : Math.abs(x) < 460 && z > 0 ? rgb("#A9A294") : z > 585 ? rgb("#B9AE9A") : rgb("#5E7F45"); }, { round: false }); { const b = bag(); b.put("sand", land); add(b.solid(), S.solid); } await rest();
    { const f = lightland({ map: mapFor("8th"), lamps: LAMP, level: 2 }), g = new T.Group(); g.position.z = 6200; for (const [a, m] of [[f.b.solid(), S.solid], [f.b.lamp(), S.lamp]]) g.add(S.mesh(a, m)); scene.add(g); }
    const sea = await makeSea(T, A, { y: -46, rest, shapes: [land, ...port.foam], calm: S0.calm, air: { AIR, SUNNY }, close: [-200, 700, 320, 1360], deck: [0.2, 0.1, 0.05] }); world.add(sea.x); port.water(sea); S.tier(S0.level); sea.tier(S0.level); A.lvl.value = S0.level; await A.bake(ren, scene, world, [sky.x, sea.x, ...port.hide]);
    scene.environment = st.scene.environment; scene.environmentIntensity = 0.5; const sun = st.key; sun.color.setRGB(...rgb("#FFD2A0")); sun.intensity = 3; sun.position.set(SUN2[0] * 800, SUN2[1] * 800 + 120, SUN2[2] * 800); scene.add(sun, new T.HemisphereLight("#B9CBF2", "#8A6A5C", 1.5)); const crowd = makeCrowd(T), me = crowd.body(LOOK, 0.4);
    const SH = [...port.shines, ...extra], shine = halos(SH.length + 1); scene.add(shine.x);
    const P = { x: 0, z: 0, yaw: 0, pitch: 0, y: 97 }, keys = new Set(); let land2 = floor(blocks(true)), W = 2, H = 2, t = 0, last = 0, raf = 0, on = true, play = null, glide = null, held = null;
    /** Stand at a place on the town's map, looking at another. */
    const to = ([x, z], [a, b], pitch = 0) => { const [hx, hz] = toHall(x, z), [ha, hb] = toHall(a, b); return { x: hx, z: hz, y: 97, yaw: Math.atan2(-(ha - hx), -(hb - hz)), pitch }; }, VIEWS = { gate: to([6, 610], [0, 1100], 0.05), kiosk: to([30, 858], [KIOSK.x, KIOSK.z], 0.05), board: to([BOARD.x - 40, BOARD.z - 26], [122, 1110], -0.18), off: to([0, 925], [0, 1200], 0.03) };
    const size = () => { const r = box.getBoundingClientRect(); W = Math.max(2, r.width | 0); H = Math.max(2, r.height | 0); const px = Math.min([1.5, 1.5, 1.25][S0.level], devicePixelRatio || 1, Math.sqrt([16e5, 10.5e5, 6e5][S0.level] / (W * H))); ren.setPixelRatio(1); ren.setSize(Math.round(W * px), Math.round(H * px), false); ren.setViewport(0, 0, Math.round(W * px), Math.round(H * px)); ren.setScissorTest(false); port.tall(W < H); };
    function draw(c) {
        const wide = c.fov || (W < H ? 74 : 60); cam.fov = wide; cam.aspect = W / H; cam.position.set(c.x, c.y, c.z); const [x, z] = toTown(c.x, c.z), [ax, az] = toTown(c.x - Math.sin(c.yaw) * 100, c.z - Math.cos(c.yaw) * 100); cam.position.set(x, c.y, z); cam.up.set(0, 1, 0); cam.lookAt(ax, c.y + 100 * Math.tan(c.pitch), az); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        const near = port.lights.map((q) => [...q, Math.hypot(q[0] - x, q[2] - z)]).sort((a, b) => a[4] - b[4]); for (let i = 0; i < LAMPS; i++) if (near[i]) { A.lampP.value[i].set(near[i][0], near[i][1], near[i][2]); A.lampK.value[i] = near[i][3] * 0.7; }
        [...SH, port.lamp()].forEach(([a, b, d, s, v, off = 0], i) => { const l = Math.hypot(a - x, b - c.y, d - z) || 1, k = clamp((l - 30) / (s * 1.5), 0.1, 1), o = Math.min(off, l * 0.5) / l; shine.put(i, a + (x - a) * o, b + (c.y - b) * o, d + (z - d) * o, s * (0.35 + 0.65 * k), k < 1 ? mul(v, k) : v); }); shine.done();
        if (me.mesh.parent) me.set(Buddy.poseAt("", 0, t), t); S.flag.uniforms.wt.value = S0.calm ? 1.7 : t; ren.render(scene, cam);
    }
    function frame(ts) {
        raf = requestAnimationFrame(frame); const dt = last ? Math.min(0.06, (ts - last) / 1000) : 0; last = ts; if (!on || document.hidden) return; t += dt; const [x, z] = toTown(P.x, P.z); sea.tick(dt, t, { x, y: 97, z }, { here: true }); port.tick(dt, t);
        if (play) { play.k = Math.min(1, play.k + dt / play.s); const c = play.fn(play.k); draw(c); if (play.k >= 1) { const p = play; play = null; held = c; p.ok(c); } return; }
        if (held) { draw(held); return; }
        if (glide) { glide.k = Math.min(1, glide.k + dt / 0.9); const u = glide.k * glide.k * (3 - 2 * glide.k); for (const q of ["x", "z", "pitch"]) P[q] = G.mixN(glide.a[q], glide.b[q], u); P.yaw = glide.a.yaw + Math.atan2(Math.sin(glide.b.yaw - glide.a.yaw), Math.cos(glide.b.yaw - glide.a.yaw)) * u; if (glide.k >= 1) glide = null; }
        else { const f = (keys.has("ArrowUp") || keys.has("KeyW") ? 1 : 0) - (keys.has("ArrowDown") || keys.has("KeyS") ? 1 : 0), s = (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0), r = (keys.has("ArrowLeft") ? 1 : 0) - (keys.has("ArrowRight") ? 1 : 0); P.yaw += r * dt * 1.7; if (f || s) land2.slide(P, (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * s) * 230 * dt, (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * s) * 230 * dt); }
        draw(P);
    }
    Object.assign(P, VIEWS.gate); box.prepend(canvas); size(); const ro = new ResizeObserver(size); ro.observe(box); let grip = null;
    canvas.addEventListener("pointerdown", (e) => { grip = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener("pointermove", (e) => { if (!grip) return; P.yaw += (e.clientX - grip[0]) * 0.0042; P.pitch = clamp(P.pitch + (e.clientY - grip[1]) * 0.0034, -0.6, 0.6); grip = [e.clientX, e.clientY]; }); for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, () => { grip = null; });
    const down = (e) => { if (/^(Arrow|Key[WASD]$)/.test(e.code) && !e.target.closest("input,select")) { keys.add(e.code); e.preventDefault(); } }, up = (e) => keys.delete(e.code); addEventListener("keydown", down); addEventListener("keyup", up); raf = requestAnimationFrame(frame);
    const run = (fn, s) => new Promise((ok) => { held = null; play = { fn, s, k: 0, ok }; });
    return {
        see(v) { glide = { a: { ...P }, b: VIEWS[v], k: 0 }; }, pause(y) { on = !y; last = 0; canvas.style.visibility = y ? "hidden" : ""; }, closed(y) { port.set({ running: !y }); land2 = floor(blocks(!y)); const p = land2.stand(P.x, P.z); Object.assign(P, p); },
        async leave() { glide = null; const from = { ...P }, first = port.board(0); await run((k) => { const u = k * k * (3 - 2 * k), o = { ...first }; for (const q of ["x", "y", "z", "pitch"]) o[q] = G.mixN(from[q], first[q], u); o.yaw = from.yaw + Math.atan2(Math.sin(first.yaw - from.yaw), Math.cos(first.yaw - from.yaw)) * u; o.fov = G.mixN(W < H ? 74 : 60, first.fov, u); return o; }, 0.9); await run((k) => port.board(k), S0.calm ? 0.01 : LEAVE); },
        async land() { port.board(null); port.aboard(me.mesh); port.land(0); const c = await run((k) => port.land(k), S0.calm ? 0.01 : ARRIVE); port.aboard(null); port.land(null); Object.assign(P, { x: c.x, z: c.z, yaw: c.yaw, pitch: c.pitch, y: 97 }); held = null; },
        back() { held = null; port.board(null); port.set({ home: false }); },
        end() { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener("keydown", down); removeEventListener("keyup", up); port.end(); sea.end(); S.end(); A.end(); ren.dispose(); const x = ren.getContext().getExtension("WEBGL_lose_context"); if (x) x.loseContext(); canvas.remove(); },
    };
}

/* ---------- the page ---------- */
const box = $("stage"); let town = null, ride = null, place = "dock", busy = true;
const say = (w) => { $("say").textContent = w || ""; }, show = () => { const dock = place === "dock"; $("go").hidden = busy || (dock && S0.closed); $("go").textContent = dock ? "Board the ferry" : "Ride home"; $("views").hidden = busy || !dock; $("where").textContent = busy ? "" : dock ? (S0.closed ? "My Path is closed, so the ferry is tied up. The chain keeps students on this side." : "You're at the harbor.") : "You're at the lighthouse. My Path opens here."; for (const e of $("set").querySelectorAll("input,select")) e.disabled = busy || (!dock && e.id !== "slow"); };
async function open3() { busy = true; show(); $("load").hidden = false; await new Promise((f) => setTimeout(f, 40)); try { if (town) town.end(); town = await openTown(box); if (S0.closed) { town.closed(true); town.see("off"); } say(""); } catch (e) { console.error(e); say("This device can't show the 3D harbor."); } $("load").hidden = true; busy = false; show(); }
/** Made while the ferry leaves, shown when it has (js/ride.js hold). */
function cross(way, parts) {
    const old = ride; let ok, slow; const over = new Promise((f) => (ok = f)), ready = S0.slow ? new Promise((f) => (slow = f)) : null, made = openRide(box, { way, parts, look: LOOK, cls: "8th", lamps: LAMP, next: { code: "8.5", name: "Scientific notation" }, ready, calm: S0.calm, level: S0.level, skip: rode("preview"), hold: true, on: { done: ok } }); made.catch(() => {});
    return async () => { const r = await made; ride = r; r.start(); if (slow) setTimeout(slow, 9000); if (old) old.end(); town.pause(true); await over; rode("preview", true); };
}
$("go").onclick = async () => {
    if (busy || !town) return; busy = true; show(); try {
        if (place === "dock") { const go = cross("out", ["cross", "arrive"]); await town.leave(); await go(); place = "light"; ride.debug.words.box.remove(); }
        else { await cross("home", ["leave", "cross"])(); town.pause(false); const p = town.land(); await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))); ride.end(); ride = null; await p; place = "dock"; }
    } catch (e) { console.error(e); say("The ride couldn't start on this device."); if (ride) ride.end(); ride = null; town.pause(false); town.back(); place = "dock"; } busy = false; show();
};
for (const b of $("views").querySelectorAll("button")) b.onclick = () => town && town.see(S0.closed && b.dataset.v === "board" ? "off" : b.dataset.v);
$("closed").onchange = (e) => { S0.closed = e.target.checked; town.closed(S0.closed); town.see(S0.closed ? "off" : "gate"); show(); }; $("slow").onchange = (e) => { S0.slow = e.target.checked; }; $("calm").onchange = (e) => { S0.calm = e.target.checked; open3(); }; $("level").onchange = (e) => { S0.level = +e.target.value; open3(); };
try { if (matchMedia("(prefers-reduced-motion: reduce)").matches) { S0.calm = true; $("calm").checked = true; } } catch { /* fine */ }
Promise.race([Promise.all(['800 40px "Bricolage Grotesque"', '700 20px "Instrument Sans"'].map((f) => document.fonts.load(f))).catch(() => {}), new Promise((f) => setTimeout(f, 3000))]).then(open3);
