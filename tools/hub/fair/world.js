/* For tests only: opens js/fairWorld.js and lets world.mjs count in it and take pictures. window.fw: { build, look, walk, rides, shot, V }. */
import * as T from "/js/vendor/three.min.js?v=3";
import { makeStage } from "/js/stage3d.js?v=2";
import { openFairWorld } from "/js/fairWorld.js?v=12";
import * as P from "/js/fairPlan.js?v=1";
import * as R from "/js/fairRide.js?v=1";
const q = new URLSearchParams(location.search), rank = +(q.get("rank") || 0);
/** Pictures by name: where from, looking where, how wide. */
const V = {
    gate: { p: [0, 97, 1330], t: [0, 200, 960], fov: 62 }, land: { p: [-6, 150, 1290], t: [150, 150, 1600], fov: 60 }, midway: { p: [30, 128, 900], t: [0, 180, -300], fov: 64 }, booths: { p: [40, 97, 640], t: [-290, 110, 500], fov: 60 }, carousel: { p: [34, 104, 500], t: [-10, 140, 215], fov: 64 },
    wheel: { p: [-46, 97, -196], t: [0, 330, -760], fov: 70 }, rides: { p: [306, 97, -640], t: [820, 196, -590], fov: 56 }, slide: { p: [905, 97, -520], t: [1180, 215, -600], fov: 72 }, swings: { p: [742, 97, -424], t: [850, 176, -752], fov: 70 }, kart: { p: [-440, 97, 215], t: [-900, 120, 100], fov: 60 }, pit: { p: [-560, 97, 330], t: [-760, 100, 560], fov: 62 }, bridge: { p: [-640, 97, 60], t: [-960, 110, -60], fov: 62 },
    putt: { p: [470, 105, 215], t: [900, 70, 420], fov: 62 }, green: { p: [760, 97, 470], t: [1050, 40, 640], fov: 62 }, falls: { p: [1010, 97, 200], t: [1210, 90, 20], fov: 60 }, home: { p: [-40, 97, 1470], t: [240, 210, 1540], fov: 66 }, over: { p: [700, 1500, 2750], t: [60, -80, 330], fov: 43 }, back: { p: [-400, 97, -420], t: [200, 160, 260], fov: 60 },
};
for (const [n, way, u] of [["fly1", "out", 0.05], ["fly2", "out", 0.42], ["fly3", "out", 0.72], ["fly4", "out", 0.93], ["bye1", "home", 0.02], ["bye2", "home", 0.2]]) { const c = R.chase(way, u); V[n] = { p: c.p, t: c.t, fov: c.fov }; }
try {
    await Promise.all(['800 40px "Bricolage Grotesque"', '700 30px "Bricolage Grotesque"', '700 30px "Instrument Sans"', '500 30px "Instrument Sans"'].map((x) => document.fonts.load(x, "A")));
    const S = makeStage(T, document.getElementById("c"), { shadows: false }), ren = S.renderer, cam = new T.PerspectiveCamera(50, 1, 4, 26000), steps = []; ren.setPixelRatio(1); ren.setSize(1280, 720, false);
    // the time each step takes, from one rest to the next: a step is what the page cannot do anything else during
    const waits = []; let at = performance.now(); const first = at, rest = async () => { const now = performance.now(), l = (new Error().stack || "").split("\n").filter((x) => /\/js\/\w+\.js|world\.js/.test(x) && !/\b(rest|breathe)\b/.test(x.split("(")[0]))[1] || ""; steps.push([Math.round(now - at), l.trim().replace(/^.*\/js\//, "").replace(/\?v=\d+/, "").replace(/\)$/, "")]); const t0 = performance.now(); await new Promise((r) => setTimeout(r, 0)); at = performance.now(); if (at - t0 > 25) waits.push([Math.round(at - t0), steps[steps.length - 1][1]]); };
    const w = await openFairWorld(T, { ren, calm: !q.has("move"), rank, rest, ink: async (s) => { while (!s.work(8)) await rest(); } }); await rest();
    const build = { ms: Math.round(performance.now() - first), work: steps.reduce((n, s) => n + s[0], 0), steps: steps.length, slow: steps.slice().sort((a, b) => b[0] - a[0]).slice(0, 14), waited: waits.sort((a, b) => b[0] - a[0]).slice(0, 8) };
    const gl = ren.getContext(), draws = { drawElements: gl.drawElements, drawElementsInstanced: gl.drawElementsInstanced, drawArrays: gl.drawArrays, drawArraysInstanced: gl.drawArraysInstanced }; let t = 0;
    /** Counting only: three.js does all it does for a picture, and the drawing itself is left out, so a thousand views take seconds. */
    const quiet = (on) => { for (const k of Object.keys(draws)) gl[k] = on ? () => {} : draws[k].bind(gl); };
    const SHAPES = { wide: [512, 256, 54], tall: [180, 390, 64] };
    /** One view: triangles and draws. */
    function look(p, to, fov, aspect) { cam.fov = fov; cam.aspect = aspect; cam.position.set(...p); cam.up.set(0, 1, 0); cam.lookAt(...to); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); t += 0.02; w.tick(0.02, t, { x: p[0], y: p[1], z: p[2], look: Math.atan2(to[0] - p[0], to[2] - p[2]), inside: false }); ren.render(w.scene, cam); return [ren.info.render.triangles, ren.info.render.calls]; }
    const add = (r, k, n, c, where) => { if (n > r.tris[0]) r.tris = [n, c, where]; if (c > r.draws[0]) r.draws = [c, n, where]; (r.top ||= []).push([n, c, where]); r.eased = Math.max(r.eased || 0, w.info().eased); r.often = (r.often || 0) + (w.info().eased > 0); r.all = (r.all || 0) + 1; void k; };
    const none = () => ({ tris: [0, 0, ""], draws: [0, 0, ""] });
    /** Every place a student can stand, `step` apart, looking 8 ways, eyes at 92 and (as the picture over their shoulder is taken) at 150. */
    function walk(step = 130) {
        quiet(true); ren.setSize(64, 64, false); const out = {}; let n = 0, places = 0; for (const s in SHAPES) out[s] = none();
        for (let z = -1240; z <= 1690; z += step) for (let x = -1640; x <= 1640; x += step) { if (!(P.landD(x, z) < -20 || P.onPier(x, z, -10))) continue; places++; for (const s in SHAPES) { const [W, H, f] = SHAPES[s]; for (let a = 0; a < 8; a++) { const yaw = (a * Math.PI) / 4, y = w.floorAt(x, z) + (a % 2 ? 92 : 150), [k, c] = look([x, y, z], [x + Math.sin(yaw) * 100, y - (a % 2 ? 0 : 12), z + Math.cos(yaw) * 100], f, W / H); add(out[s], s, k, c, [Math.round(x), Math.round(y), Math.round(z), "looking " + a * 45]); n++; } } }
        quiet(false); ren.setSize(1280, 720, false); return { views: n, places, ...trim(out) };
    }
    const trim = (o) => { for (const s in o) if (o[s].top) o[s].top = o[s].top.sort((a, b) => b[0] - a[0]).filter((q, i, l) => i === l.findIndex((r) => Math.hypot(r[2][0] - q[2][0], r[2][2] - q[2][2]) < 250)).slice(0, 6); return o; };
    /** Both rides: as they see it and from behind them, at `n` moments each. */
    function rides(n = 12) { quiet(true); ren.setSize(64, 64, false); w.hold(true); const out = {}; for (const s in SHAPES) out[s] = none(); let m = 0; for (const way of ["out", "home"]) for (const how of ["eyes", "chase"]) for (let i = 0; i < n; i++) { const u = i / (n - 1), c = R[how](way, u); for (const s in SHAPES) { const [W, H] = SHAPES[s], [k, d] = look(c.p, c.t, c.fov, W / H); add(out[s], s, k, d, [...c.p.map(Math.round), way + " " + how + " " + u.toFixed(2)]); m++; } } w.hold(false); quiet(false); ren.setSize(1280, 720, false); return { views: m, ...trim(out) }; }
    /** A real picture. */
    function shot(name, W = 1280, H = 720) { const v = typeof name === "string" ? V[name] : name; ren.setSize(W, H, false); for (let i = 0; i < 2; i++) look(v.p, v.t, v.fov || 60, W / H); const r = ren.info.render; return { tris: r.triangles, calls: r.calls, url: document.getElementById("c").toDataURL("image/jpeg", 0.9) }; }
    /** What a view is made of, by shape: for finding what is heavy. */
    function parts(p, to, fov = 54, aspect = 2) { const by = {}; look(p, to, fov, aspect); const seen = []; w.scene.traverse((x) => { if (x.isMesh) { const f = x.onAfterRender; x.onAfterRender = (...a) => { const g = x.geometry, all = g.index ? g.index.count : g.attributes.position.count, c = g.drawRange.count === Infinity ? all : g.drawRange.count; seen.push([x.name || "?", Math.round((c / 3) * (x.isInstancedMesh ? x.count : 1))]); void a; }; x.userData.was = f; } }); ren.render(w.scene, cam); w.scene.traverse((x) => { if (x.isMesh) { x.onAfterRender = x.userData.was; } }); for (const [n, k] of seen) by[n] = (by[n] || 0) + k; return Object.entries(by).sort((a, b) => b[1] - a[1]); }
    window.fw = { build, look, walk, rides, shot, parts, V, world: w, ren, cam, R, memory: () => { let v = 0, i = 0; const seen = new Set(); w.scene.traverse((x) => { const g = x.geometry; if (!g || seen.has(g)) return; seen.add(g); for (const a of Object.values(g.attributes)) v += a.array.byteLength; if (g.index) i += g.index.array.byteLength; }); return { points: Math.round(v / 1e5) / 10, order: Math.round(i / 1e5) / 10, pictures: ren.info.memory.textures, shapes: ren.info.memory.geometries }; } };
} catch (e) { window.failed = String((e && e.stack) || e); console.error(window.failed); }
document.body.classList.add("ready");
