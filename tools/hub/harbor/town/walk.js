/* Walk round the town of Anchor Harbor by itself (Dec 24 2026, QUEUE 374): a trial page for js/town3d.js, until js/hall3d.js walks there. The room is the real one; only the
   walking is this page's own, and a plain pier stands in for the dock and the ferry, which are js/harbor.js's. */
import * as T from "../../../../js/vendor/three.min.js?v=3";
import * as G from "../../../../js/shape3d.js?v=2";
import * as Map3 from "../../../../js/townMap.js?v=1";
import * as K from "../../../../js/townKit.js?v=1";
import * as Skin from "../../../../js/coastSkin.js?v=2";
import { makeStage } from "../../../../js/stage3d.js?v=2";
import { makeDoors } from "../../../../js/hallDoors.js?v=6";
import { lookOf } from "../../../../js/hubLook.js?v=4";
import { openTown } from "../../../../js/town3d.js?v=1";
const $ = (id) => document.getElementById(id), bar = (k, t) => { $("bar").style.setProperty("--k", k + "%"); if (t) $("told").textContent = t; };
const still = matchMedia("(prefers-reduced-motion: reduce)").matches; $("calm").checked = still;
const breathe = () => new Promise((ok) => setTimeout(ok, 0));

async function start() {
    bar(38); await Promise.all(["800 40px 'Bricolage Grotesque'", "700 40px 'Bricolage Grotesque'", "600 20px 'Instrument Sans'"].map((f) => document.fonts.load(f).catch(() => {}))); bar(56, "Building the square");
    const { rgb } = G, C = { nv: rgb("#081B45"), bl: rgb("#173F86"), lt: rgb("#B9D3EE"), am: rgb("#F2B33D") }, S = makeStage(T, $("see"), { shadows: false }), ren = S.renderer, { toHall, toTown, toHallYaw } = Map3, EYE = 94, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    /** The stand-in for the dock: planks on posts, no more. */
    const pier = async () => { const k = K.kit(), { x, w, z0, z1 } = Map3.DOCK, f = Skin.flat(); let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let z = z0 + 62; z < z1; z += 12) f.beam([x, -2.4, z], G.WORLD, [w, 2.4, 5.6], G.mul(K.CEDAR, 0.8 + 0.25 * rnd()), 0.6); for (const e of [1, -1]) { f.beam([x + e * (w - 3), 5, (z0 + 62 + z1) / 2], G.WORLD, [3, 4, (z1 - z0 - 62) / 2], G.mul(K.CEDAR, 0.75), 0.8); for (let z = z0 + 90; z <= z1; z += 86) k.b.put("wood", Skin.tube([[x + e * (w - 6), -120, z], [x + e * (w - 6), 26, z]], 5, K.POST, { nu: 9, nv: 1 })); } k.b.put("wood", f); return { kits: [k] }; };
    const level = () => +$("rank").value, you = () => ({ live: $("live").checked ? "Join live notes" : "", shut: $("shut").checked, walk: {}, pet: "pe-slime", look: lookOf("Avery") });
    let R = await openTown(T, { ren, rank: level(), C, calm: still, you: you(), rest: breathe, ink: async (s) => { while (!s.work(12)) await breathe(); }, harbor: pier }); bar(88, "Opening the doors");
    R.scene.environment = S.scene.environment; R.scene.environmentIntensity = 0.5;
    // the two buildings' doors, which js/hall3d.js will hang: shut here, their own signs put away since the town has its own
    for (const [id, d] of [["town", Map3.ARCADEDOOR], ["ward", Map3.WARDDOOR]]) { const [x, z] = toHall(d.x, d.z), q = makeDoors(T, { C, calm: true, id, at: { x, z, yaw: toHallYaw(d.yaw) } }); q.x.children[0].visible = false; q.x.position.y = 0.6; R.scene.add(q.x); }

    /* ---------- where you are, and how you get about ---------- */
    const cam = new T.PerspectiveCamera(66, 1, 5, 12000), P = { x: 0, z: 0, y: EYE, yaw: 0, pitch: 0 }; cam.rotation.order = "YXZ"; const put = (x, z, yaw, pitch = 0.02) => { const [a, b] = toHall(x, z), p = R.land.stand(a, b); P.x = p.x; P.z = p.z; P.y = EYE; P.yaw = yaw + Math.PI / 2; P.pitch = pitch; };   // yaw here: 0 looks out to sea, half a turn looks at the lobby
    const at = (id, back = 150) => { const s = Map3.TOWN.find((q) => q.id === id), a = Math.sin((s.yaw * Math.PI) / 180), b = Math.cos((s.yaw * Math.PI) / 180), d = s.at + back; return { x: s.x + a * d, z: s.z + b * d, yaw: Math.atan2(a, b), pitch: 0.16 }; }, town = (x, z, yaw, pitch) => { const [a, b] = toHall(x, z); return { x: a, z: b, yaw: yaw + Math.PI / 2, pitch }; };
    const PLACES = [["The square", () => town(0, 610, Math.PI, 0.14)], ["Main Lobby", () => at("lob-ferry", 10)], ["Arcade", () => at("in")], ["Wardrobe", () => at("ward")], ["Seaside walk", () => town(-560, 742, 1.42, 0.02)], ["Look out to sea", () => town(0, 1080, 0, 0.03)]];
    let go = null, air = false; const keys = new Set(), turn = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)), ease = (u) => { const x = clamp(u, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
    const stop = () => { go = null; $("skip").hidden = true; }, down = () => { if (air) { air = false; put(0, 610, Math.PI, 0.14); } };
    function walk(to) { down(); const p = R.land.stand(to.x, to.z); to = { ...to, x: p.x, z: p.z }; if ($("calm").checked) { Object.assign(P, { x: to.x, z: to.z, yaw: to.yaw ?? P.yaw, pitch: to.pitch ?? P.pitch }); stop(); return; } const way = R.land.way(P.x, P.z, to.x, to.z); go = { way, to, k: 0, dur: clamp(way.len / 330 + 0.35, 0.5, 4.2), yaw: P.yaw, pitch: P.pitch, last: P.yaw }; $("skip").hidden = way.len < 200; }
    $("skip").onclick = () => { if (!go) return; const { to } = go; Object.assign(P, { x: to.x, z: to.z, yaw: to.yaw ?? P.yaw, pitch: to.pitch ?? 0 }); stop(); $("see").focus(); };
    for (const [t, f] of PLACES) { const b = document.createElement("button"); b.textContent = t; b.onclick = () => walk(f()); $("go").append(b); } { const b = document.createElement("button"); b.textContent = "From above"; b.onclick = () => { stop(); air = true; const [x, z] = toHall(0, 1900); Object.assign(P, { x, z, y: 1000, yaw: -Math.PI / 2, pitch: -0.5 }); }; $("go").append(b); }
    const KEYS = { ArrowUp: "f", w: "f", ArrowDown: "b", s: "b", ArrowLeft: "l", a: "sl", ArrowRight: "r", d: "sr", q: "l", e: "r" }; addEventListener("keydown", (e) => { if (e.target.matches("input,select,button,summary")) return; const k = KEYS[e.key] || KEYS[e.key.toLowerCase()]; if (!k || e.ctrlKey || e.metaKey) return; e.preventDefault(); down(); stop(); keys.add(k); }); addEventListener("keyup", (e) => { const k = KEYS[e.key] || KEYS[e.key.toLowerCase()]; if (k) keys.delete(k); }); addEventListener("blur", () => keys.clear());
    let drag = null; const see = $("see"); see.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, far: 0, id: e.pointerId }; see.setPointerCapture(e.pointerId); see.focus(); });
    see.addEventListener("pointermove", (e) => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; if (drag.far > 9) { if (go) stop(); const k = (cam.fov * Math.PI) / 180 / innerHeight; P.yaw += dx * k; P.pitch = clamp(P.pitch + dy * k, -1.1, 1.1); } });
    see.addEventListener("pointerup", (e) => { const d = drag; drag = null; if (!d || d.far > 9 || air) return; const v = new T.Vector3((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, 0.5).applyMatrix4(cam.projectionMatrixInverse).applyMatrix4(cam.matrixWorld).sub(cam.position); if (v.y > -0.04 * v.length()) return; const k = Math.min(-cam.position.y / v.y, 900 / Math.hypot(v.x, v.z)); walk({ x: P.x + v.x * k, z: P.z + v.z * k }); }); see.addEventListener("pointercancel", () => { drag = null; });
    $("rank").onchange = () => { R.tier(level()); size(); }; $("live").onchange = $("shut").onchange = () => R.dress(you());
    const DOTS = [16e5, 10.5e5, 6e5]; function size() { const w = innerWidth, h = innerHeight, k = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(DOTS[level()] / (w * h))); ren.setPixelRatio(1); ren.setSize(Math.round(w * k), Math.round(h * k), false); cam.aspect = w / h; cam.fov = w < h ? 78 : 66; cam.updateProjectionMatrix(); } addEventListener("resize", size); size();

    /* ---------- the clock ---------- */
    let was = performance.now(), t = 0, n = 0, sum = 0, tris = 0, draws = 0; ren.info.autoReset = false;
    const frame = (now) => {
        requestAnimationFrame(frame); const gap = now - was; was = now; const dt = Math.min(0.05, gap / 1000); t += dt;
        if (go) { go.k += dt / go.dur; const u = ease(go.k), p = {}, q = {}; go.way.at(u, p); go.way.at(Math.min(1, u + 40 / Math.max(40, go.way.len)), q); const ahead = Math.hypot(q.x - p.x, q.z - p.z) > 4 ? Math.atan2(p.x - q.x, p.z - q.z) : go.last; go.last = ahead; const end = go.to.yaw ?? ahead, mix = ease((u - 0.62) / 0.38), want = ahead + (turn(ahead, end) - ahead) * mix; P.x = p.x; P.z = p.z; P.yaw = turn(P.yaw, P.yaw + (turn(P.yaw, want) - P.yaw) * Math.min(1, dt * 5)); P.pitch += ((go.to.pitch ?? 0.02) - P.pitch) * Math.min(1, dt * 3); if (go.k >= 1) { if (go.to.yaw != null && Math.abs(turn(P.yaw, go.to.yaw) - P.yaw) > 0.01 && go.k < 1.6) { /* finish turning */ } else stop(); } }
        else if (keys.size) { const f = (keys.has("f") ? 1 : 0) - (keys.has("b") ? 1 : 0), s = (keys.has("sr") ? 1 : 0) - (keys.has("sl") ? 1 : 0); P.yaw += ((keys.has("l") ? 1 : 0) - (keys.has("r") ? 1 : 0)) * dt * 1.7; const v = 260 * dt; if (f || s) R.land.slide(P, (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * s) * v, (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * s) * v); }
        cam.position.set(P.x, P.y, P.z); cam.rotation.set(P.pitch, P.yaw, 0); cam.updateMatrixWorld(); R.tick(dt, t, P, { here: true, open: [], aspect: cam.aspect, calm: $("calm").checked }); ren.info.reset(); ren.render(R.scene, cam); draws = Math.max(draws, ren.info.render.calls); tris = Math.max(tris, ren.info.render.triangles);
        n++; sum += gap; if (sum > 1000) { $("cost").textContent = `${Math.round((1000 * n) / sum)} pictures a second. ${draws} draws, ${Math.round(tris / 1000)}k triangles.`; n = sum = draws = tris = 0; }
    };
    put(0, 610, Math.PI, 0.14); R.tick(0.016, 0, P, { here: true, open: [], aspect: 1 }); cam.position.set(P.x, P.y, P.z); cam.rotation.set(P.pitch, P.yaw, 0); ren.render(R.scene, cam); R.only.on(true); bar(100); $("wait").style.opacity = 0; setTimeout(() => $("wait").remove(), still ? 0 : 520); see.focus({ preventScroll: true }); requestAnimationFrame((x) => { was = x; frame(x); });
}
start().catch((e) => { console.error(e); $("told").textContent = "The town couldn't open here. " + (e && e.message ? e.message : ""); $("bar").hidden = true; });
