/* ==========================================
   Anchor Board — the sign over a game that counts (Dec 25 2026, QUEUE 391 step 2): "Counts today", the same sign over a machine in the Arcade hall, a table in the board game
   room, a stand in Harbor Park and a place at the fair. Which games: the ones their teacher gave (js/gameWork.js), until this student has finished.

   makeCounts(T, scene, spots) -> { set(ids), step(P, skip), end(), shown() }
     spots: [{ id, x, z, y (the middle of the sign), big (1, or how many times bigger) }], in the scene's own numbers; a student is 97 tall in all of them.
     step: once before each picture. P: the camera (x, y, z). skip: the place they have stepped up to, whose sign would be in the way.
   One picture, painted once, and one draw however many there are. It is made only for a student who has game work, so nobody else's hall draws anything more.
========================================== */
import * as G from "./shape3d.js?v=2";
import { geo as shape } from "./kid3d.js?v=5";
const WORDS = "Counts today", TALL = 17, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** How big a sign is from d away: near ones stay small, far ones can still be read. */
export const sizeAt = (d, big = 1) => TALL * big * clamp(d / 330, 0.6, 2.2);
export function makeCounts(T, scene, spots) {
    const c = document.createElement("canvas"), g = c.getContext("2d"), H = 96, font = '800 54px "Instrument Sans", system-ui, sans-serif'; g.font = font; const W = Math.ceil(g.measureText(WORDS).width) + 130; c.width = W; c.height = H + 22;
    g.font = font; g.textAlign = "left"; g.textBaseline = "middle"; g.beginPath(); g.roundRect(5, 5, W - 10, H - 10, 28); g.moveTo(W / 2 - 20, H - 6); g.lineTo(W / 2, H + 16); g.lineTo(W / 2 + 20, H - 6); g.fillStyle = "#F2B33D"; g.fill(); g.fillStyle = "#1B1300"; g.fillText(WORDS, 92, H / 2 + 3);
    g.beginPath(); g.moveTo(38, H / 2 + 1); g.lineTo(52, H / 2 + 15); g.lineTo(76, H / 2 - 14); g.lineWidth = 11; g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#1B1300"; g.stroke();
    const tex = new T.CanvasTexture(c), geo = shape(T, G.surf(1, 1, (u, v) => [u - 0.5, v - 0.5, 0], [1, 1, 1], { round: false, flip: false })), mat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false }), x = new T.InstancedMesh(geo, mat, spots.length), M = new T.Matrix4(), wide = W / (H + 22); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    x.frustumCulled = false; x.renderOrder = 7; x.count = 0; x.visible = false; scene.add(x); let on = [], last = "";
    return {
        set(ids) { on = spots.filter((s) => ids.includes(s.id)); x.count = on.length; x.visible = on.length > 0; last = ""; },
        step(P, skip = "") {
            if (!on.length) return; const k = [P.x.toFixed(1), P.y.toFixed(1), P.z.toFixed(1), skip].join(); if (k === last) return; last = k;
            on.forEach((s, i) => { const dx = P.x - s.x, dz = P.z - s.z, d = Math.hypot(dx, dz), h = s.id === skip ? 0 : sizeAt(d, s.big), a = Math.atan2(dx, dz), S = Math.sin(a), C = Math.cos(a), w = h * wide, y = s.y + h / 2; M.set(C * w, 0, S, s.x, 0, h, 0, y, -S * w, 0, C, s.z, 0, 0, 0, 1); x.setMatrixAt(i, M); }); x.instanceMatrix.needsUpdate = true;
        },
        shown: () => on.map((s) => s.id), end() { scene.remove(x); geo.dispose(); mat.dispose(); tex.dispose(); x.dispose(); },
    };
}
