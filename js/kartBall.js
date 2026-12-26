/* ==========================================
   Anchor Board — Big Ball, the soccer of kart country (Dec 26 2026, QUEUE 395): one ball three meters across, a boarded field, two goals. Numbers only. The ball itself (rolling, bouncing, being hit) is a loose thing of
   js/kartLoose.js; this file keeps it on the field, sees goals, and drives the computer's players. js/kartRoam.js starts and ends the games.
     PITCH              { x, z (the middle), hx, hz (half its length and width), cut (its corners), gate (half of the two openings in the long sides), goal: { half, high, deep } }
     makePitch({ L, world }) -> {
       ball             the thing
       step(dt, ev)     keeps the ball in; a goal says { t: "goal", side: 1 (the east goal) or -1, by, me, x, y, z } and the ball comes back to the middle a moment later
       live             false between a goal and the ball's return      kick()  the ball to the middle, at once
       play(p, dt)      one computer player: p { r: rider, side: 1 | -1 (the goal it shoots at), role: "keep" | "go", top }: fills in p.r.input
       stand(p) }       where that player begins: { x, z, yaw }
   The ball can't leave: the boards are low for karts, but for the ball there is a net above them. Posts and the bar are round and it comes off them.
========================================== */
import { U } from "./kartMap.js?v=1";
export const PITCH = { x: 200, z: 5350, hx: 1000, hz: 650, cut: 260, gate: 240, goal: { half: 260, high: 260, deep: 270 } };
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), OFF = 0.74, R2 = Math.SQRT1_2;
export function makePitch({ L, world }) {
    const P = PITCH, G = P.goal, ball = L.things.find((o) => o.id === "ball") || L.add({ kind: "ball", id: "ball", x: P.x, z: P.z }), r = ball.r, floor = world.ground(P.x, P.z); let wait = 0, idle = 0, dead = false;
    const kick = () => { L.set(ball, P.x, floor + r + (dead ? 260 : 0), P.z); dead = false; wait = 0; idle = 0; L.wake(ball); ball.vy = 0; }, off = (nx, nz, depth) => { ball.x += nx * depth; ball.z += nz * depth; const c = ball.vx * nx + ball.vz * nz; if (c < 0) { ball.vx -= (1 + OFF) * c * nx; ball.vz -= (1 + OFF) * c * nz; if (c > -240) { ball.vx += nx * 60; ball.vz += nz * 60; } } };
    function post(px, pz) { const dx = ball.x - P.x - px, dz = ball.z - P.z - pz, d = Math.hypot(dx, dz), w = r + 10; if (d < w && d > 1e-3 && ball.y < floor + G.high + r) off(dx / d, dz / d, w - d); }
    function step(dt, ev) {
        if (dead) { wait -= dt; ball.vx *= 1 - 3 * dt; ball.vz *= 1 - 3 * dt; keep(); if (wait <= 0) kick(); return; } if (!ball.moving) return; keep();
        const x = ball.x - P.x, e = Math.sign(x); if (Math.abs(x) > P.hx + r * 0.62 && !dead) { dead = true; wait = 1.7; ev.push({ t: "goal", side: e, by: ball.by, me: ball.me, x: ball.x, y: ball.y, z: ball.z }); }
        // against the boards and nobody near: it rolls back into play by itself
        const edge = Math.abs(ball.z - P.z) > P.hz - r - 30 || Math.abs(x) > P.hx - r - 30, slow = ball.vx * ball.vx + ball.vz * ball.vz < 160 ** 2; idle = edge && slow ? idle + dt : 0; if (idle > 1.2) { ball.vx -= Math.sign(x) * 220 * dt; ball.vz -= Math.sign(ball.z - P.z) * 260 * dt; ball.still = 0; }
    }
    function keep() {
        let x = ball.x - P.x, z = ball.z - P.z; const ax = Math.abs(x), az = Math.abs(z), sx = Math.sign(x) || 1, sz = Math.sign(z) || 1, y = ball.y - floor; if (y > 900) { ball.vy = Math.min(ball.vy, 0); }
        if (ax > P.hx - r && az < G.half && y < G.high) {   // in the mouth of a goal: posts, bar, side nets and the back net
            if (ax < P.hx) { post(sx * P.hx, sz * G.half); if (y + r > G.high && ax > P.hx - r * 0.5 && ball.vy > 0) ball.vy *= -0.5; } else { if (az > G.half - r) { ball.z = P.z + sz * (G.half - r); ball.vz *= -0.3; } if (y + r > G.high) { ball.y = floor + G.high - r; ball.vy = Math.min(0, ball.vy) - 40; } }
            if (ax > P.hx + G.deep - r) { ball.x = P.x + sx * (P.hx + G.deep - r); ball.vx *= -0.12; ball.vz *= 0.6; } return;
        }
        if (ax > P.hx - r) off(-sx, 0, ax - P.hx + r); if (az > P.hz - r) off(0, -sz, az - P.hz + r); x = Math.abs(ball.x - P.x); z = Math.abs(ball.z - P.z); const c = (x + z - (P.hx + P.hz - P.cut)) * R2 + r; if (c > 0) off(-sx * R2, -sz * R2, c);
    }

    /* ---------- the computer's players: the same wheel and pedals as everybody ---------- */
    /** Toward a place, as a driver would: turn to it, slow down when it is behind. */
    function to(p, x, z, fast, dt) { const k = p.r.k, i = p.r.input, dx = x - k.x, dz = z - k.z, e = wrap(Math.atan2(dx, dz) - k.yaw), d = Math.hypot(dx, dz); i.drift = false; i.help = 0; i.top = p.top || 0.9;
        if (p.back > 0) { p.back -= dt; i.gas = 0; i.brake = 1; i.steer = -Math.sign(e) * 0.8; return; } if (Math.abs(k.v) < 1.2 * U && i.gas > 0) { p.slow = (p.slow || 0) + dt; if (p.slow > 0.9) { p.slow = 0; p.back = 0.7; } } else p.slow = 0;
        i.steer = clamp(e * 2.6, -1, 1); const want = fast * (Math.abs(e) > 1.1 ? 0.35 : Math.abs(e) > 0.5 && d < 700 ? 0.6 : 1) * 27 * U; i.gas = k.v < want ? 1 : 0; i.brake = k.v > want * 1.25 ? 0.7 : 0; }
    const stand = (p) => (p.role === "keep" ? { x: P.x - p.side * (P.hx - 66), z: P.z - 60, yaw: 0 } : { x: P.x - p.side * 520, z: P.z + 240, yaw: (p.side * Math.PI) / 2 });
    function play(p, dt) {
        const k = p.r.k, i = p.r.input, s = p.side, bx = ball.x - P.x, bz = ball.z - P.z, kx = k.x - P.x, kz = k.z - P.z;
        if (p.role === "keep") {   // on the line, side on to the field, forward and back along it; out to clear the ball when it is close and slow
            const line = -s * (P.hx - 66), t = clamp((bx - line) / (-ball.vx || 1e-3), 0, 1.6), coming = ball.vx * s < -60, want = clamp((coming ? bz + ball.vz * t : bz * 0.45), -G.half + 40, G.half - 40), near = Math.hypot(bx - kx, bz - kz);
            if (near < 520 && (bx - kx) * s > 90 && Math.hypot(ball.vx, ball.vz) < 9 * U && !dead) { to(p, P.x + bx + ball.vx * 0.2, P.z + bz + ball.vz * 0.2, 0.75, dt); return; }
            const dx = line - kx, away = Math.abs(dx), face = Math.abs(k.yaw) < Math.PI / 2 ? 0 : Math.PI; if (away > 210) { to(p, P.x + line, P.z + want * 0.5, away > 420 ? 0.7 : 0.42, dt); return; }
            const go = (want - kz) * (face ? -1 : 1), e = wrap(face - k.yaw), lean = clamp((dx * (face ? -1 : 1)) / 260, -0.5, 0.5) * (k.v >= 0 ? 1 : -1); i.drift = false; i.help = 0; i.top = 0.8; i.steer = clamp((e + lean) * 2.2 * (k.v >= 0 ? 1 : -1), -1, 1); const v = k.v / U, brakes = go * v < 0 || Math.abs(go) < v * v * 1.4; i.gas = go > 30 && !brakes ? 1 : go < -30 && v < -0.5 && brakes ? 1 : 0; i.brake = go < -30 && !brakes ? 1 : go > -30 && v > 0.5 && brakes ? 1 : 0; return;
        }
        // the one who goes for it: get behind the ball, on the line to the goal, then through it
        const u = clamp(Math.hypot(bx - kx, bz - kz) / (20 * U), 0, 0.9), tx = bx + ball.vx * u * 0.8, tz = clamp(bz + ball.vz * u * 0.8, -P.hz + r, P.hz - r), gx = s * (P.hx + 60) - tx, gz = clamp(-tz * 0.2, -90, 90) - tz, gl = Math.hypot(gx, gz) || 1, ux = gx / gl, uz = gz / gl, dx = tx - kx, dz = tz - kz, d = Math.hypot(dx, dz) || 1, line = (dx * ux + dz * uz) / d;
        if (dead) { to(p, P.x - s * 420, P.z, 0.5, dt); return; } if (line > 0.82 || (line > 0.6 && d < 260)) { to(p, P.x + tx, P.z + tz, 1, dt); return; }
        const side = Math.sign(kx * uz - kz * ux - (tx * uz - tz * ux)) || 1, back = 330, wide = line < 0.1 ? 260 : 60, ax = clamp(tx - ux * back + uz * side * wide, -P.hx + 90, P.hx - 90), az = clamp(tz - uz * back - ux * side * wide, -P.hz + 90, P.hz - 90); to(p, P.x + ax, P.z + az, 0.85, dt);
    }
    return { ball, step, kick, play, stand, get live() { return !dead; }, P };
}
