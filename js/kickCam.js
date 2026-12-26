/* ==========================================
   Anchor Board — where Harbor Kickoff is seen from (Dec 26 2026). Numbers only. The main camera is the television one: on the side (z > 0), above the near stand, going along with the ball a little ahead of it,
   and always with the student's player and the ball both on the screen. The near stand is only ever seen from behind here, and is drawn from the front only, so it is never in the way.

   makeLens({ calm }) -> { aim(G, dt, view, W, H) -> { eye, at, fov }, hit(n) a shake, cut() go there at once, star(p) who the "goal" camera goes round, who() that player, way(sx, sy) -> [x, z], copy(lens), now() }
     view.cam: "play" | "walk" the same, closer | "pens" low behind the kicker | "goal" round the scorer | "show" a slow turn over the pitch | "intro" two seconds down from the sky into "play"
========================================== */
import { TALL } from "./kickField.js?v=1";
const damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); }, D2R = Math.PI / 180;
/** How many units high the picture is where the ball is: a player (TALL) is about an eighth of it on the small pitch, a tenth on the big one. */
const VIEW = { five: TALL * 7.5, match: TALL * 9.1, walk: TALL * 6 }, FOV = 30;
export function makeLens({ calm = false } = {}) {
    const at = [0, 40, 0], eye = [0, 900, 1600], lead = [0, 0]; let fov = FOV, first = true, shake = 0, zoom = 1, was = "", t0 = 0, star = null, clock = 0, look = null, tall = false;
    /** The television camera: where it looks, how high the picture is there, and how steeply down. */
    function tv(G, dt, W, H, close) {
        const P = G.pitch, b = G.ball, me = G.me || b.by || G.players[0], five = P.k === "five", as = W / H, slim = clamp(Math.pow(1.6 / as, 0.62), 1, 1.66), el = (five ? 31 : 27) + 13 * clamp((1.1 - as) / 0.5, 0, 1); let high = (close ? VIEW.walk : five ? VIEW.five : VIEW.match) * slim;
        const sp = Math.hypot(b.vx || 0, b.vz || 0), long = b.by ? 0 : clamp((b.y - 130) / 500, 0, 0.26) + clamp((sp - 800) / 5000, 0, 0.1); let need = 1 + long;
        /* a little ahead of the way the ball and they are going */
        const lx = clamp((b.vx || 0) * 0.32 + me.vx * 0.3, -230, 230), lz = clamp((b.vz || 0) * 0.16 + me.vz * 0.14, -90, 90); lead[0] = damp(lead[0], lx, 1.6, dt); lead[1] = damp(lead[1], lz, 1.6, dt); const w = close ? 0.5 : 0.24; let fx = b.x * (1 - w) + me.x * w + lead[0], fz = b.z * (1 - w) + me.z * w + lead[1];
        /* both of them on the screen: further out if they are far apart, then moved over. The ball matters most */
        const s = Math.sin(el * D2R), wide = Math.abs(b.x - me.x) + 190, deep = Math.abs(b.z - me.z) * s + 260; need = Math.max(need, Math.min(1.5, Math.max(wide / (high * as * 0.86), deep / (high * 0.8)))); zoom = damp(zoom, need, need > zoom ? 3.2 : 1.1, dt); high *= first ? need : zoom; const hx = high * as * 0.42 - 60, hz = (high * 0.36) / s;
        fx = clamp(fx, Math.max(b.x, me.x) - hx, Math.min(b.x, me.x) + hx); if (Math.max(b.x, me.x) - hx > Math.min(b.x, me.x) + hx) fx = clamp(fx, b.x - hx, b.x + hx);
        const mx = Math.max(0, P.hx + 170 - high * as * 0.44), mz = Math.max(0, P.hz + (five ? 70 : 110) - (high * 0.42) / s); fx = clamp(fx, -mx, mx); fz = clamp(fz, -mz, mz + 60); fx = clamp(fx, b.x - hx, b.x + hx); fz = clamp(fz, Math.max(b.z, me.z) - hz, Math.min(b.z, me.z) + hz * 1.1);
        const D = high / 2 / Math.tan((FOV / 2) * D2R), e = el * D2R; return { at: [fx, 34, fz], eye: [fx * 0.93, 34 + D * Math.sin(e), fz + D * Math.cos(e)], fov: FOV, rate: 4.6 };
    }
    function aim(G, dt, v, W, H) {
        const cam = v.cam || "play", P = G.pitch, b = G.ball, me = G.me || G.players[0], as = W / H, base = cam === "walk" || cam === "intro" ? "play" : cam; clock += dt; tall = as < 0.9; if (base !== was.split(" ")[0] || (cam === "intro" && !was.endsWith("intro"))) { first = true; t0 = clock; } was = base + " " + cam; const t = clock - t0; let q;
        if (cam === "pens") {   // behind the kicker, enough to one side that no corner of the goal is behind them
            const sx = P.hx - P.spot, wide = clamp(1.5 / as, 1, 2.3), far = 0.72 + 0.28 * wide; q = { eye: [sx - 450 * far, 190 + 40 * (wide - 1), 205 * far], at: [P.hx, 74, clamp(b.z * 0.18, -60, 60)], fov: clamp(39 * wide, 30, 60), rate: 4 }; if (b.x > sx + 60) q.at[1] += clamp((b.y - 60) * 0.12, 0, 30);
        } else if (cam === "goal") {   // round the scorer, from the front, slowly
            const p = star || b.by || me, a = p.face + 0.75 - Math.min(5, t) * 0.32, r = (tall ? 430 : 330) - 40 * smooth(t / 3), x = clamp(p.x + Math.sin(a) * r, -P.hx - 60, P.hx + 60), z = clamp(p.z + Math.cos(a) * r, -P.hz - 60, P.hz + 60), d = Math.hypot(x - p.x, z - p.z); q = { eye: [x, 92 + Math.max(0, r - d) * 0.9, z], at: [p.x, 72, p.z], fov: 36, rate: 5 };
        } else if (cam === "show") { const a = clock * 0.07 + 0.5, k = P.k === "five" ? 1 : 1.5; q = { eye: [Math.sin(a) * 1500 * k, 560 * k, Math.cos(a) * 1180 * k], at: [Math.sin(a) * -180, 40, Math.cos(a) * -120], fov: tall ? 52 : 36, rate: 6 }; }
        else { q = tv(G, dt, W, H, cam === "walk"); if (cam === "intro") { const u = smooth(t / 2), k = 1 - u, a = k * 1.15, D = [q.eye[0] - q.at[0], q.eye[1] - q.at[1], q.eye[2] - q.at[2]], m = 1 + k * 0.75; q.eye = [q.at[0] + (D[0] * Math.cos(a) - D[2] * Math.sin(a)) * m, q.at[1] + D[1] * (1 + k * 1.6), q.at[2] + (D[2] * Math.cos(a) + D[0] * Math.sin(a)) * m]; q.fov = FOV + 14 * k; q.rate = 60; } }
        if (first || calm && (cam === "intro")) { for (let i = 0; i < 3; i++) { at[i] = q.at[i]; eye[i] = q.eye[i]; } fov = q.fov; first = false; }
        for (let i = 0; i < 3; i++) { const r = q.rate * (i === 1 ? 0.8 : 1); at[i] = damp(at[i], q.at[i], r, dt); eye[i] = damp(eye[i], q.eye[i], r, dt); } fov = damp(fov, q.fov, 5, dt); shake = Math.max(0, shake - dt * 2.6); const j = calm ? 0 : shake * shake * 11; look = { eye: [eye[0] + Math.sin(clock * 71) * j, eye[1] + Math.cos(clock * 83) * j, eye[2]], at: [...at], fov }; return look;
    }
    return { aim, hit(n = 1) { shake = Math.min(1, Math.max(shake, n)); }, cut() { first = true; t0 = clock; was = was || ""; }, star(p) { star = p; }, who: () => star, now: () => ({ at, eye, fov, zoom, first }), copy(l) { const f = l.now(); for (let i = 0; i < 3; i++) { at[i] = f.at[i]; eye[i] = f.eye[i]; } fov = f.fov; zoom = f.zoom; first = f.first; },
        /** A stick or the arrow keys (sx right, sy up on the screen) as a way on the pitch. Only the penalty camera looks along the pitch. */
        way: (sx, sy) => (was.startsWith("pens") ? [sy, sx] : [sx, -sy]) };
}
