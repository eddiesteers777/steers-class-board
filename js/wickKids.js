/* ==========================================
   Anchor Board — the students' characters as small pictures, for Wickwood's flat map (Dec 21 2026).
   Each student's own 3D character (js/crowd3d.js) is drawn once, from the map's camera, standing and walking, facing five
   ways (the other three are the same pictures mirrored). After that the game only moves pictures, which is what lets a
   school Chromebook show a whole class. A device without 3D graphics gets the drawn character (js/buddy.js) instead.
   The pictures are made a few at a time, between frames, so the game never waits for them.
========================================== */
import * as Buddy from "./buddy.js?v=2";
import { can as can3d } from "./char3d.js?v=4";

const EL = (42 * Math.PI) / 180, WIDE = 92, TALL = 112, FOOT = 92;   // a picture's size and where the feet are, in map steps
const WAYS = [0, 45, 90, 135, 180];                                  // toward us, then turning to the right, to away
const STEPS = 6;
/* Dec 23 2026 (Crow's Nest, js/mastPlay.js): the same pictures from the side, for a climbing game. makeKids({ side: true }).
   Two ways: running to the right (mirrored for the left) and facing us. Frames: 0 standing, 1 to 8 running, 9 going up,
   10 coming down, 11 and 12 cheering. */
const SIDE = { el: (7 * Math.PI) / 180, tall: 128, foot: 104, ways: [62, 0], n: 13 };
const FLAT = { el: EL, tall: TALL, foot: FOOT, ways: WAYS, n: STEPS + 1 };
function sidePose(i, jog) {
    if (i >= 11) return Buddy.poseAt("cheer", i === 11 ? 0.46 : 0.84, 1.2);
    const P = Buddy.poseAt("", 0, 1.2); if (i >= 1 && i <= 8) return jog(P, (i - 1) / 8, 1.15);
    if (i === 9) Object.assign(P, { pos: [0, 2, 0], spine: [8, 6, 0], neck: [-12, -4, 0], lFt: [4.6, 15, 9], rFt: [-4.6, 5, -9], lToe: 18, rToe: 46, lSh: [-120, 0, 18], lEl: [-30, 0, 0], rSh: [38, 0, -26], rEl: [-46, 0, 0], brow: 0.5, mouth: 1 });
    if (i === 10) Object.assign(P, { pos: [0, 1, 0], spine: [-4, 0, 0], neck: [10, 0, 0], lFt: [5.4, 7, 6], rFt: [-5.4, 9, -4], lToe: 30, rToe: 36, lSh: [-30, 0, 96], rSh: [-30, 0, -96], lEl: [-24, 0, 30], rEl: [-24, 0, -30], brow: 0.7 });
    return P;
}
let T = null, K = null, loading = null;
/** The 3D pieces, loaded once. Null when this device can't. */
function engine() {
    if (loading) return loading;
    loading = !can3d() ? Promise.resolve(null) : Promise.all([import("./vendor/three.min.js?v=3"), import("./stage3d.js?v=2"), import("./crowd3d.js?v=3")]).then(([t, s, c]) => {
        T = t; const cv = document.createElement("canvas"), S = s.makeStage(T, cv, { shadows: false }), cam = new T.PerspectiveCamera(20, 1, 1, 3000);
        const view = (v) => { if (cam.v === v) return; cam.v = v; cam.position.set(0, Math.sin(v.el) * 900, Math.cos(v.el) * 900); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); };
        cam.updateProjectionMatrix = () => { const v = cam.v; if (!v) return; cam.projectionMatrix.makeOrthographic(-WIDE / 2, WIDE / 2, v.foot, v.foot - v.tall, 1, 3000, 2000, false); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); };
        S.key.intensity = 2.3; S.back.intensity = 1.5; let lost = false; cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; });
        return (K = { S, cam, view, crowd: c.makeCrowd(T), jog: c.jog, cv, get lost() { return lost; } });
    }).catch((e) => { console.warn("Wickwood characters in 3D:", e); return null; });
    return loading;
}
/** px: picture pixels per map step (2 for my own character, about 1.3 for classmates). */
export function makeKids({ side = false } = {}) {
    const V = side ? SIDE : FLAT;
    const all = new Map(), todo = []; let ok = null, dead = false; engine().then((k) => { ok = !!k; });
    const drawn = (e) => {   // the flat character, for a device without 3D
        if (e.img) return; const im = new Image(); let s = Buddy.svg(e.lk, { size: 200 }); if (!/xmlns=/.test(s)) s = s.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"'); im.onload = () => { e.flat = im; }; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s); e.img = im;
    };
    function get(lk, px = 1.3) {
        const key = lk + "@" + px; let e = all.get(key);
        if (!e) { e = { lk, px, n: 0, w: Math.round(WIDE * px), h: Math.round(V.tall * px) }; all.set(key, e); if (px > 1.5) todo.unshift(e); else todo.push(e); }
        return e;
    }
    /** Make a few more pictures. ms: how long it may take. */
    function work(ms = 5) {
        if (dead || ok == null || !todo.length) return; if (!ok || K.lost) { todo.splice(0).forEach(drawn); return; }
        const end = performance.now() + ms, { S, cam, crowd, jog, cv } = K; K.view(V);
        do {
            const e = todo[0];
            if (!e.body) { try { e.body = crowd.body(e.lk, e.px > 1.5 ? 0.4 : 0.28); } catch (x) { console.warn(x); todo.shift(); drawn(e); continue; } e.sheet = document.createElement("canvas"); e.sheet.width = e.w * V.n; e.sheet.height = e.h * V.ways.length; e.g = e.sheet.getContext("2d"); if (performance.now() > end) return; }
            const way = side ? Math.floor(e.n / V.n) : [0, 2, 1, 4, 3][Math.floor(e.n / V.n)], st = e.n % V.n, P = side ? sidePose(st, jog) : Buddy.poseAt("", 0, 1.2); if (st && !side) jog(P, (st - 1) / STEPS, 1);
            e.body.set(P, 1.2); const m = e.body.mesh; m.rotation.y = (V.ways[way] * Math.PI) / 180; S.scene.add(m); S.fit(e.w, e.h); S.renderer.setViewport(0, 0, e.w, e.h); S.renderer.setScissor(0, 0, e.w, e.h); S.renderer.setScissorTest(true); S.renderer.render(S.scene, cam); S.scene.remove(m);
            e.g.drawImage(cv, 0, cv.height - e.h, e.w, e.h, st * e.w, way * e.h, e.w, e.h); (e.has = e.has || {})[way] = Math.max(e.has[way] || 0, st + 1);
            if (++e.n >= V.ways.length * V.n) { e.done = true; if (K.kept) e.body.dispose(); else { K.kept = e.body; } e.body = null; todo.shift(); }   // the first one is kept: with none left the graphics card forgets how to draw them and has to learn again for every student (a pause each time)
        } while (todo.length && performance.now() < end);
    }
    let swept = 0;
    /** Pictures nobody has used for a while (a student changed their look, or left) give their memory back. */
    function sweep(now) { if (now - swept < 10000) return; swept = now; all.forEach((e, k) => { if (e.used && now - e.used > 30000 && (e.done || e.flat)) { if (e.sheet) { e.sheet.width = e.sheet.height = 0; } all.delete(k); } }); }
    /** Draw one: feet at (x, y) on g, k: canvas pixels per map step. yaw: which way they face (radians, 0 toward us, right is positive). p: steps walked, go: walking. */
    function draw(g, e, x, y, k, yaw, p, go) {
        const now = performance.now(); e.used = now; sweep(now); if (!e.has && !e.img && ok) drawn(e);   // the flat character stands in until the 3D one is ready, so nobody is only a name
        if (e.has && e.has[0]) {
            let a = (((yaw * 180) / Math.PI) % 360 + 540) % 360 - 180, flip = a < 0, w = Math.round(Math.abs(a) / 45); if (!e.has[w]) w = e.has[2] ? 2 : 0;
            const st = go ? 1 + (Math.floor((((p % 1) + 1) % 1) * STEPS) % STEPS) : 0, s = st < e.has[w] ? st : 0, W = WIDE * k, H = TALL * k;
            if (flip) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(e.sheet, s * e.w, w * e.h, e.w, e.h, -W / 2, y - FOOT * k, W, H); g.restore(); } else g.drawImage(e.sheet, s * e.w, w * e.h, e.w, e.h, x - W / 2, y - FOOT * k, W, H);
            return true;
        }
        if (e.flat) { const h = 88 * k, w = (h * e.flat.width) / e.flat.height, b = go ? Math.abs(Math.sin(p * Math.PI * 2)) * 4 * k : 0; g.save(); g.translate(x, y - b); if (Math.sin(yaw) < -0.2) g.scale(-1, 1); g.drawImage(e.flat, -w / 2, -h, w, h); g.restore(); return true; }
        return false;
    }
    /** The side view: feet at (x, y). right: which way they face. f: the frame (see SIDE). front: facing us. sq: 1, or squashed (under 1) and stretched (over 1). */
    function drawSide(g, e, x, y, k, right, f, front, sq = 1) {
        const now = performance.now(); e.used = now; sweep(now); if (!e.has && !e.img && ok) drawn(e);
        const has = e.has && (e.has[front ? 1 : 0] || 0), way = has ? (front ? 1 : 0) : 0, n = has || (e.has && e.has[0]) || 0;
        if (n) { const s = f < n ? f : 0, w = WIDE * k * (2 - sq), h = V.tall * k * sq, up = V.foot * k * sq; if (!right) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(e.sheet, s * e.w, way * e.h, e.w, e.h, -w / 2, y - up, w, h); g.restore(); } else g.drawImage(e.sheet, s * e.w, way * e.h, e.w, e.h, x - w / 2, y - up, w, h); return true; }
        if (e.flat) { const h = 106 * k * sq, w = (h * e.flat.width) / e.flat.height, b = f >= 1 && f <= 8 ? Math.abs(Math.sin((f / 8) * Math.PI * 2)) * 4 * k : 0; g.save(); g.translate(x, y - b); if (!right) g.scale(-1, 1); if (f >= 9) g.rotate(f === 9 ? 0.12 : -0.08); g.drawImage(e.flat, -w / 2, -h * 0.97, w, h); g.restore(); return true; }
        return false;
    }
    return { get, work, draw, drawSide, busy: () => todo.length, is3d: () => ok, stop() { dead = true; todo.forEach((e) => e.body && e.body.dispose()); todo.length = 0; all.clear(); } };
}
