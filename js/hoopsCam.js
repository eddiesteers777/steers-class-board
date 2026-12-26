/* ==========================================
   Anchor Board — where Harbor Hoops is seen from (Dec 26 2026). Numbers only, so the stadium (js/hoopsScene.js) the light view (js/hoopsSoft.js) and the plain one (js/hoopsFlat.js) look from the same place, and one can take over from the
   other in the middle of a play.
   makeLens({ calm }) -> { aim(G, dt, view, W, H) -> { eye, at, fov }, hit(n) a shake, cut() go there at once, copy(lens) start where another one is, dir }     view: see js/hoopsScene.js
========================================== */
import { COURT } from "./hoopsCourt.js?v=2";
const damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (a) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;
export function makeLens({ calm = false } = {}) {
    const at = { x: 0, y: 70, z: 0 }, eye = { x: 0, y: 300, z: 700 }; let dir = 0, first = true, shake = 0, fov = 42;
    function aim(G, dt, v, W, H) {
        const me = G.me || G.players[0], b = G.ball, held = b.by; let tx, ty, tz, ex, ey, ez, f = 42, rate = 5; const tall = H > W * 1.05, far = tall ? 1.34 : 1;
        if (v.cam === "play") { const s = G.half ? G.side(0) : G.side(G.poss), lim = (z) => (z * s > 560 ? s * (560 + (z * s - 560) * 0.3) : z); dir = first ? (s < 0 ? Math.PI : 0) : dir + wrap((s < 0 ? Math.PI : 0) - dir) * (1 - Math.exp(-2.6 * dt)); const up = Math.max(0, b.y - 170) * 0.25, w = b.st === "shot" && b.shot && b.shot.p === me ? 0.1 : 0.26, fx = me.x * (1 - w) + b.x * w, fz = lim(me.z * (1 - w) + b.z * w), c = Math.cos(dir), sn = Math.sin(dir), hoop = Math.abs(s * COURT.rimZ - fz), back = (330 + clamp(hoop, 0, 700) * 0.12) * far; ex = fx * 0.86 - sn * back; ez = fz - c * back; ey = 262 * (tall ? 1.15 : 1) + up; tx = fx * 0.8 + sn * 210; tz = fz + c * 210; ty = 66 + up * 1.4; f = tall ? 56 : 44; rate = 5.5; }
        else if (v.cam === "racks") { const s = G.side(0), a = Math.atan2(-me.x, s * COURT.rimZ - me.z), c = Math.cos(a), sn = Math.sin(a), up = Math.max(0, b.y - 170) * 0.3; ex = me.x - sn * 250 * far + c * 62; ez = me.z - c * 250 * far - sn * 62; ey = (tall ? 262 : 172) + up * 0.4; tx = me.x + sn * 200 + c * 14; tz = me.z + c * 200 - sn * 14; ty = 124 + up; f = tall ? 58 : 46; rate = 4; }
        else { const a = v.yaw, c = Math.cos(a), sn = Math.sin(a), pit = clamp(v.pitch == null ? 0.2 : v.pitch, -0.1, 0.9), D = (me.z > COURT.apron.z ? 300 : 370) * far; ex = me.x - sn * D * Math.cos(pit); ez = me.z - c * D * Math.cos(pit); ey = 96 + D * Math.sin(pit); tx = me.x + sn * 60; tz = me.z + c * 60; ty = 82; f = tall ? 60 : 48; rate = 12; if (Math.abs(ex) < 400 && ez > COURT.apron.z + 10) { ex = clamp(ex, -118, 118); ey = Math.min(ey, 150); } else { ex = clamp(ex, -COURT.apron.x + 10, COURT.apron.x - 10); ez = Math.max(ez, -COURT.apron.z + 10); if (Math.abs(ex) > 118) ez = Math.min(ez, COURT.apron.z - 10); } }
        if (v.cam === "show") { const t = G.t * 0.16, q = held || me; ex = q.x + Math.sin(t) * 230; ez = q.z + Math.cos(t) * 230; ey = 120; tx = q.x; tz = q.z; ty = 92; f = 38; rate = 3; }
        if (first) { Object.assign(at, { x: tx, y: ty, z: tz }); Object.assign(eye, { x: ex, y: ey, z: ez }); fov = f; first = false; } at.x = damp(at.x, tx, rate, dt); at.y = damp(at.y, ty, rate, dt); at.z = damp(at.z, tz, rate, dt); eye.x = damp(eye.x, ex, rate, dt); eye.y = damp(eye.y, ey, rate * 0.8, dt); eye.z = damp(eye.z, ez, rate, dt); fov = damp(fov, f, 4, dt); shake = Math.max(0, shake - dt * 3); const j = calm ? 0 : shake * shake * 7;
        return { eye: [eye.x + Math.sin(G.t * 71) * j, eye.y + Math.cos(G.t * 83) * j, eye.z], at: [at.x, at.y, at.z], fov };
    }
    return { aim, hit(n = 1) { shake = Math.min(1, Math.max(shake, n)); }, cut() { first = true; }, get dir() { return dir; }, now: () => ({ at, eye, dir, fov, first }), copy(l) { const f = l.now(); Object.assign(at, f.at); Object.assign(eye, f.eye); dir = f.dir; fov = f.fov; first = f.first; } };
}
