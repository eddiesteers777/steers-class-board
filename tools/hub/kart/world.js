/* For tests only: opens js/kartWorld3d.js and lets world.mjs take pictures and count in it. window.kw: { w, shot(view), count(), V, build }. */
import * as T from "/js/vendor/three.min.js?v=3";
import { makeStage } from "/js/stage3d.js?v=2";
import { openKartWorld } from "/js/kartWorld3d.js?v=1";
import { ROADS, LOOPS } from "/js/kartMap.js?v=1";
const q = new URLSearchParams(location.search), rank = +(q.get("rank") || 0);
/** Pictures by name: where from, looking where, how wide. on("harbor", 1200) is the view of somebody driving there. */
const V = { over: { p: [9000, 9500, 19000], t: [-400, 0, 900], fov: 50 }, north: { p: [-9000, 6500, -17000], t: [400, 0, 900], fov: 50 }, top: { p: [0, 26000, 900], t: [0, 0, 0], fov: 48 }, paddock: { p: [-2600, 420, 8700], t: [1200, 60, 7700], fov: 62 }, kettle: { p: [3200, 900, -1400], t: [-2300, 1100, -4200], fov: 60 }, leap: { p: [700, 1000, -3700], t: [-1500, 1900, -4050], fov: 60 }, bridge: { p: [8200, 420, 2900], t: [9900, 60, 900], fov: 62 }, yard: { p: [5900, 380, 3500], t: [7400, 60, 2400], fov: 62 }, field: { p: [-1100, 420, 6300], t: [300, 60, 5300], fov: 62 }, windmill: { p: [6300, 1500, -4700], t: [8400, 900, -6600], fov: 60 }, woods: { p: [-7600, 900, 3000], t: [-9300, 500, 300], fov: 62 }, tunnel: { p: [-7000, 420, -4500], t: [-5600, 250, -3750], fov: 62 }, cove: { p: [1900, 500, -6500], t: [3500, 0, -8800], fov: 62 }, beach: { p: [8900, 300, 6900], t: [10400, 40, 4300], fov: 62 }, lagoon: { p: [1900, 420, 2300], t: [3400, -40, 900], fov: 62 } };
const on = (id, s, back = 340, up = 150) => { const r = ROADS[id], a = r.place(s - back, 0, up), b = r.place(s + 260, 0, 60); return { p: a, t: b, fov: 68 }; };
try {
    await Promise.all(['800 40px "Bricolage Grotesque"', '700 30px "Instrument Sans"'].map((x) => document.fonts.load(x, "A")));
    const S = makeStage(T, document.getElementById("c"), { shadows: false }), ren = S.renderer, cam = new T.PerspectiveCamera(60, 1, 8, 60000), t0 = performance.now(); ren.setPixelRatio(1); ren.setSize(1280, 720, false); let worst = [0, ""], at = t0;
    const rest = async () => { const now = performance.now(); if (now - at > worst[0]) worst = [Math.round(now - at), (new Error().stack || "").split("\n").slice(2, 5).join(" ").replace(/https?:\/\/[^/]+\/js\//g, "")]; await new Promise((r) => setTimeout(r, 0)); at = performance.now(); };
    const w = await openKartWorld(T, { ren, calm: true, rank, rest, ink: async (s) => { while (!s.work(8)) await rest(); } }); let t = 0;
    const look = (v, W, H) => { cam.fov = v.fov || 60; cam.aspect = W / H; cam.position.set(...v.p); cam.lookAt(...v.t); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); t += 0.02; w.tick(0.02, t, { x: v.p[0], y: v.p[1], z: v.p[2], look: Math.atan2(v.t[0] - v.p[0], v.t[2] - v.p[2]) }); ren.render(w.scene, cam); return [ren.info.render.triangles, ren.info.render.calls]; };
    const named = (n) => { if (typeof n !== "string") return n; const m = n.match(/^(\w+)@(\d+)$/); return m ? on(m[1], +m[2]) : V[n]; };
    function shot(n, W = 1280, H = 720) { const v = named(n); ren.setSize(W, H, false); look(v, W, H); const [tris, calls] = look(v, W, H); return { tris, calls, url: document.getElementById("c").toDataURL("image/jpeg", 0.9) }; }
    /** The view of a driver every `step` along every loop, forward and back: the most triangles and draws. */
    function count(step = 900) { const gl = ren.getContext(), names = ["drawElements", "drawElementsInstanced", "drawArrays", "drawArraysInstanced"], was = names.map((k) => gl[k]); names.forEach((k) => { gl[k] = () => {}; }); ren.setSize(64, 36, false); const out = { tris: [0, ""], calls: [0, ""], sum: 0, n: 0 }; for (const id of LOOPS) for (let s = 0; s < ROADS[id].len; s += step) for (const b of [340, -340]) { const v = on(id, s, b); if (b < 0) v.t = ROADS[id].place(s - 260, 0, 60); const [a, c] = look(v, 1366, 700); if (a > out.tris[0]) out.tris = [a, id + "@" + s + (b < 0 ? " back" : "")]; if (c > out.calls[0]) out.calls = [c, id + "@" + s]; out.sum += a; out.n++; } names.forEach((k, i) => { gl[k] = was[i].bind(gl); }); return { ...out, avg: Math.round(out.sum / out.n) }; }
    window.kw = { w, T, ren, cam, shot, count, look, V, build: { ms: Math.round(performance.now() - t0), worst, info: w.info() } };
} catch (e) { console.error(e.stack || String(e)); }
document.body.classList.add("ready");
