/* ==========================================
   Anchor Board — what a kart can knock over (Dec 26 2026, QUEUE 404): crates, barrels, cones, hay, tires, signs, and the balls and the bowling pins of free drive. Numbers only, the same every time, no random numbers from
   outside, so node can test it. Races (js/kartRace.js) and free drive (js/kartRoam.js) both use it.
     makeLoose({ world, dressed }) -> {
       things      every one, always the same list and the same objects: { id, kind, x, y, z (its MIDDLE), q: [x, y, z, w], r (half its width), h (its height), moving, up (on the ground), hid (not there now) }
       step(riders, dt, ev)    riders: [{ id, me, k (js/kartCore.js) }]. Throws what they hit, moves what is moving, and says { t: "knock", kind, id, by, me, x, y, z, hard } in ev (if there is one)
       add({ kind, id, x, z, y, yaw, own }) -> thing     one more. own: it doesn't go home by itself (pins, balls, parcels)
       home(thing), set(thing, x, y, z, yaw)             back where it began, or somewhere else, standing still
       toss(thing, x, y, z, vx, vy, vz)                  thrown from there
       leans(thing) -> 0 (upright) to 2 (upside down)    reset()  everything back       count() -> how many are moving }
   A stack: put things on the same spot one after another (or a third over the gap between two); a thing that overlaps ones already there stands on them, and falls when they go.
   How it moves: each thing has a place, a speed, a spin. Its eight corners meet the ground (a flat piece of it, looked up again as it goes); two things, or a thing and a kart, meet as rounded sticks. A ball rolls.
   At most MOST move at once; what lies still costs nothing. About HEAL seconds after it was knocked over, and only when nobody is near or looking, a stack stands again.
========================================== */
import { U, SEA } from "./kartMap.js?v=1";
import { LOOSE } from "./kartThings.js?v=1";
export const MOST = 40, HEAL = 20;
/** Everything that can be knocked over, with the ones only free drive has. ball: it rolls. */
export const KIND = { ...LOOSE, pin: { r: 34, h: 196, m: 0.07 }, bowl: { r: 78, h: 156, m: 0.55, ball: true, e: 0.35, roll: 0.35 }, ball: { r: 93, h: 186, m: 0.16, ball: true, e: 0.62, roll: 0.75, g: 15 }, parcel: { r: 24, h: 40, m: 0.05 } };
const G = 25 * U, CELL = 256, key = (x, z) => Math.floor(x / CELL) * 8192 + Math.floor(z / CELL), clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const P = {}, near = { s: 0, t: 0, dx: 0, dy: 0, dz: 0, d: 0 };
/** The nearest two places of two sticks: middle a, half-way vector u; middle b, half-way vector v. d, and the way from the first to the second. */
function sticks(ax, ay, az, ux, uy, uz, bx, by, bz, vx, vy, vz) {
    const rx = ax - bx, ry = ay - by, rz = az - bz, a = ux * ux + uy * uy + uz * uz, e = vx * vx + vy * vy + vz * vz, f = vx * rx + vy * ry + vz * rz, c = ux * rx + uy * ry + uz * rz, b = ux * vx + uy * vy + uz * vz, den = a * e - b * b;
    let s = den > 1e-6 ? clamp((b * f - c * e) / den, -1, 1) : 0, t = e > 1e-6 ? (b * s + f) / e : 0; if (t < -1) { t = -1; s = a > 1e-6 ? clamp((-b - c) / a, -1, 1) : 0; } else if (t > 1) { t = 1; s = a > 1e-6 ? clamp((b - c) / a, -1, 1) : 0; }
    near.s = s; near.t = t; near.dx = -(rx + ux * s - vx * t); near.dy = -(ry + uy * s - vy * t); near.dz = -(rz + uz * s - vz * t); near.d = Math.hypot(near.dx, near.dy, near.dz); return near;
}
export function makeLoose({ world, dressed }) {
    const things = [], cells = new Map(), moving = []; let n = 0, seed = 7;
    const dice = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const into = (o) => { o.cell = key(o.x, o.z); let l = cells.get(o.cell); if (!l) cells.set(o.cell, (l = [])); l.push(o); }, out = (o) => { const l = cells.get(o.cell), i = l ? l.indexOf(o) : -1; if (i >= 0) { l[i] = l[l.length - 1]; l.pop(); } o.cell = null; };
    const axis = (o) => { const [x, y, z, w] = o.q; o.ax = 2 * (x * y - w * z) * o.half; o.ay = (1 - 2 * (x * x + z * z)) * o.half; o.az = 2 * (y * z + w * x) * o.half; };   // half a stick, along its own up
    function make(kind, id, x, y, z, yaw, own) {
        const K = KIND[kind], o = { id, kind, x, y: y + K.h / 2, z, q: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], r: K.r, h: K.h, moving: false, up: true, hid: false, own: !!own, m: K.m, ball: !!K.ball, half: Math.max(0, K.h / 2 - K.r * 0.85), fat: K.r * (K.ball ? 1 : 0.85), inert: K.ball ? 0.4 * K.r * K.r : 0.36 * (K.r * K.r + (K.h * K.h) / 4), e: K.e || 0.22, g: K.g ? K.g * U : G, roll: K.roll || 0,
            vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, ax: 0, ay: 0, az: 0, gy: y, gx: x, gz: z, nx: 0, ny: 1, nz: 0, look: 0, t: 0, still: 0, told: 0, by: null, me: false, over: [], pack: null, cell: null, hx: x, hy: y + K.h / 2, hz: z, hq: yaw };
        axis(o); things.push(o); return o;
    }
    // stacks: whoever overlaps something already there stands on it
    for (const q of dressed.loose) { const wide = KIND[q.kind].r; let y = q.y; const under = []; for (const l of [key(q.x, q.z), key(q.x + CELL, q.z), key(q.x - CELL, q.z), key(q.x, q.z + CELL), key(q.x, q.z - CELL), key(q.x + CELL, q.z + CELL), key(q.x - CELL, q.z - CELL), key(q.x + CELL, q.z - CELL), key(q.x - CELL, q.z + CELL)]) for (const o of cells.get(l) || []) if (Math.hypot(o.x - q.x, o.z - q.z) < (o.r + wide) * 0.8 && Math.abs(o.y - q.y) < 400) under.push(o); for (const o of under) y = Math.max(y, o.y + o.h / 2);
        const o = make(q.kind, q.id, q.x, y, q.z, q.yaw || 0); into(o); const feet = under.filter((u) => Math.abs(u.y + u.h / 2 - y) < 3); if (feet.length) { feet.forEach((u) => u.over.push(o)); const all = new Set([o]); for (const u of feet) for (const p of u.pack || [u]) all.add(p); const pack = [...all]; pack.forEach((p) => { p.pack = pack; }); } }
    function still(o) { const i = moving.indexOf(o); if (i >= 0) { moving[i] = moving[moving.length - 1]; moving.pop(); } if (o.moving) { o.moving = false; if (!o.hid) into(o); } o.vx = o.vy = o.vz = o.wx = o.wy = o.wz = 0; o.still = 0; }
    function wake(o, by, me) {
        o.still = 0; if (by) { o.by = by; o.me = me; } if (o.moving) return true;
        if (moving.length >= MOST) { let w = null, b = 1e9; for (const p of moving) { const s = p.vx * p.vx + p.vy * p.vy + p.vz * p.vz - p.t * 400 + (p.own ? 1e8 : 0); if (s < b) { b = s; w = p; } } still(w); }
        out(o); o.moving = true; o.t = 0; o.look = 0; o.up = false; moving.push(o); for (const p of o.over) if (!p.moving && !p.hid && Math.abs(p.x - o.x) < 90) { wake(p, by, me); p.vx += (dice() - 0.5) * 60; p.vz += (dice() - 0.5) * 60; } return true;
    }
    function set(o, x, y, z, yaw = 0) { const was = o.moving; if (was) { still(o); } if (o.cell != null) out(o); o.hid = false; o.x = x; o.y = y; o.z = z; o.q[0] = o.q[2] = 0; o.q[1] = Math.sin(yaw / 2); o.q[3] = Math.cos(yaw / 2); o.up = true; o.t = 0; axis(o); into(o); }
    const home = (o) => set(o, o.hx, o.hy, o.hz, o.hq), hide = (o) => { if (o.moving) still(o); if (o.cell != null) out(o); o.hid = true; o.y = -4000; };
    const add = (q) => { const o = make(q.kind, q.id || "x" + things.length, q.x, q.y != null ? q.y : world.surface(q.x, q.z, 1e5, P).y, q.z, q.yaw || 0, q.own !== false); into(o); return o; };
    function toss(o, x, y, z, vx, vy, vz) { set(o, x, y, z, dice() * 6); wake(o); o.vx = vx; o.vy = vy; o.vz = vz; o.wx = (dice() - 0.5) * 14; o.wy = (dice() - 0.5) * 9; o.wz = (dice() - 0.5) * 14; }
    const leans = (o) => 1 - (1 - 2 * (o.q[0] * o.q[0] + o.q[2] * o.q[2]));
    /** A push on it at (rx, ry, rz) from its middle, as a change of speed for a weight of 1. */
    const shove = (o, rx, ry, rz, jx, jy, jz) => { o.vx += jx; o.vy += jy; o.vz += jz; const i = 1 / o.inert; o.wx += (ry * jz - rz * jy) * i; o.wy += (rz * jx - rx * jz) * i; o.wz += (rx * jy - ry * jx) * i; };

    /* ---------- a kart drives into it ---------- */
    function kart(r, o, ev) {
        const k = r.k, sn = Math.sin(k.yaw), cs = Math.cos(k.yaw), ky = k.y + (o.ball ? 40 : 36), b = sticks(k.x, ky, k.z, sn * 30, 0, cs * 30, o.x, o.y, o.z, o.ax, o.ay, o.az), wide = 38 + o.fat; if (b.d >= wide || b.d < 1e-3) return;
        let nx = b.dx / b.d, ny = b.dy / b.d, nz = b.dz / b.d; const kvx = Math.sin(k.dir) * k.v, kvz = Math.cos(k.dir) * k.v, kvy = k.up ? k.gv : k.vy; const away = wide - b.d;
        if (o.ball) { const f = clamp(Math.hypot(kvx, kvz) / (24 * U), 0, 1), low = 0.1 + 0.3 * f * f; if (k.up && ny > low) { const l = Math.hypot(nx, nz) || 1, q = Math.sqrt(1 - low * low) / l; nx *= q; nz *= q; ny = low; } }   // a soft touch rolls it, a fast one lifts it
        else if (ny < 0.2) { ny = 0.16 + 0.2 * dice(); const l = Math.hypot(nx, nz) || 1, q = Math.sqrt(1 - ny * ny) / l; nx *= q; nz *= q; }
        const into2 = (kvx - o.vx) * nx + (kvy - o.vy) * ny + (kvz - o.vz) * nz; if (into2 < 25) { if (o.moving) { o.x += nx * away * 0.5; o.z += nz * away * 0.5; } return; }
        const M = k.weight || 1, me = 1 / (1 / o.m + 1 / M), e = o.ball ? 0.5 : 0.25, J = (1 + e) * into2 * me, hard = into2 / U; wake(o, r.id, r.me); o.x += nx * away; o.y += Math.max(0, ny * away * 0.5); o.z += nz * away;
        const jx = (J / o.m) * nx, jy = (J / o.m) * ny, jz = (J / o.m) * nz, cx = k.x + sn * 30 * b.s + nx * 38 - o.x, cy = clamp(ky + ny * 38 - o.y, -o.h / 2, o.h / 2), cz = k.z + cs * 30 * b.s + nz * 38 - o.z;
        if (o.ball) { o.vx += jx; o.vy += jy; o.vz += jz; o.wy += clamp((cz * jx - cx * jz) / o.inert, -6, 6) * 0.5; } else { shove(o, cx * 0.6, cy * 0.8, cz * 0.6, jx, jy, jz); const w = Math.min(10, hard * 0.55); o.wx += (dice() - 0.5) * w; o.wy += (dice() - 0.5) * w * 1.6; o.wz += (dice() - 0.5) * w; const sp = Math.hypot(o.vx, o.vz), top = Math.max(300, 1.4 * Math.hypot(kvx, kvz)); if (sp > top) { o.vx *= top / sp; o.vz *= top / sp; } }
        const loss = clamp((0.25 * J) / M / (Math.abs(k.v) + 60), 0, 0.12); k.v *= 1 - loss; if (o.told <= 0 && hard > 0.8 && ev) { ev.push({ t: "knock", kind: o.kind, id: o.id, by: r.id, me: !!r.me, x: o.x, y: o.y, z: o.z, hard }); } o.told = 0.35;
    }
    /* ---------- two things ---------- */
    function pair(a, o, ev) {
        const reach = a.half + a.fat + o.half + o.fat; if (Math.abs(a.x - o.x) > reach || Math.abs(a.z - o.z) > reach || Math.abs(a.y - o.y) > reach) return; const b = sticks(a.x, a.y, a.z, a.ax, a.ay, a.az, o.x, o.y, o.z, o.ax, o.ay, o.az), wide = a.fat + o.fat; if (b.d >= wide || b.d < 1e-3) return;
        const nx = b.dx / b.d, ny = b.dy / b.d, nz = b.dz / b.d, s = b.s, t = b.t, rx = a.ax * s + nx * a.fat, ry = a.ay * s + ny * a.fat, rz = a.az * s + nz * a.fat, qx = o.ax * t - nx * o.fat, qy = o.ay * t - ny * o.fat, qz = o.az * t - nz * o.fat;
        const vx = a.vx + a.wy * rz - a.wz * ry - (o.vx + o.wy * qz - o.wz * qy), vy = a.vy + a.wz * rx - a.wx * rz - (o.vy + o.wz * qx - o.wx * qz), vz = a.vz + a.wx * ry - a.wy * rx - (o.vz + o.wx * qy - o.wy * qx), c = vx * nx + vy * ny + vz * nz, over = wide - b.d;
        if (!o.moving) { if (c < 70 && over < 9) { if (c > 0) { a.vx -= c * nx; a.vy -= c * ny; a.vz -= c * nz; } a.x -= nx * over; a.y -= ny * over; a.z -= nz * over; if (ny < -0.5) a.up = true; return; } wake(o, a.by, a.me); }
        const sum = 1 / a.m + 1 / o.m, ia = 1 / a.m / sum, io = 1 / o.m / sum; a.x -= nx * over * ia * 0.7; a.y -= ny * over * ia * 0.7; a.z -= nz * over * ia * 0.7; o.x += nx * over * io * 0.7; o.y += ny * over * io * 0.7; o.z += nz * over * io * 0.7; if (c <= 0) return;
        const A = (ry * nz - rz * ny) ** 2 + (rz * nx - rx * nz) ** 2 + (rx * ny - ry * nx) ** 2, B = (qy * nz - qz * ny) ** 2 + (qz * nx - qx * nz) ** 2 + (qx * ny - qy * nx) ** 2, J = (1.35 * c) / (sum + (a.ball ? 0 : A / (a.inert * a.m)) + (o.ball ? 0 : B / (o.inert * o.m)));
        if (a.ball) { a.vx -= (J / a.m) * nx; a.vy -= (J / a.m) * ny; a.vz -= (J / a.m) * nz; } else shove(a, rx, ry, rz, (-J / a.m) * nx, (-J / a.m) * ny, (-J / a.m) * nz); if (o.ball) { o.vx += (J / o.m) * nx; o.vy += (J / o.m) * ny; o.vz += (J / o.m) * nz; } else shove(o, qx, qy, qz, (J / o.m) * nx, (J / o.m) * ny, (J / o.m) * nz);
        if (o.told <= 0 && c > 90 && ev) { ev.push({ t: "knock", kind: o.kind, id: o.id, by: a.by, me: a.me, x: o.x, y: o.y, z: o.z, hard: c / U, chain: true }); o.told = 0.35; }
    }
    /* ---------- one moment of one thing ---------- */
    function move(o, dt) {
        o.t += dt; o.told -= dt; const wet = o.y - o.h * 0.2 < SEA && world.ground(o.x, o.z) < SEA - 6;
        if (wet) { const deep = clamp((SEA - (o.y - o.h * 0.25)) / (o.h * 0.5), 0, 1.4), f = Math.exp(-2.2 * dt); o.vy += (-o.g + o.g * 1.9 * deep) * dt; o.vx *= f; o.vz *= f; o.vy *= f; o.wx *= f; o.wy *= f; o.wz *= f; } else o.vy -= o.g * dt;   // wood floats
        const x0 = o.x, z0 = o.z; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const q = o.q, hx = o.wx * dt * 0.5, hy = o.wy * dt * 0.5, hz = o.wz * dt * 0.5, [x, y, z, w] = q; q[0] = x + hx * w + hy * z - hz * y; q[1] = y + hy * w + hz * x - hx * z; q[2] = z + hz * w + hx * y - hy * x; q[3] = w - hx * x - hy * y - hz * z; const l = 1 / Math.hypot(q[0], q[1], q[2], q[3]); q[0] *= l; q[1] *= l; q[2] *= l; q[3] *= l;
        if (!o.ball) axis(o); const sp2 = o.vx * o.vx + o.vz * o.vz;
        if (sp2 > 900 && ((n + o.look) & 1 || o.ball)) { const hit = world.solids.hit(o.x, o.z, o.y, o.r * 0.85); if (hit && hit.q !== o.skip) { o.x += hit.nx * hit.depth; o.z += hit.nz * hit.depth; const c = o.vx * hit.nx + o.vz * hit.nz; if (c < 0) { const e = 1 + (o.ball ? 0.7 : 0.35); o.vx -= e * c * hit.nx; o.vz -= e * c * hit.nz; o.wy += (dice() - 0.5) * 4; } } }
        if (o.look-- <= 0) { const g = world.surface(o.x, o.z, o.y - o.h * 0.3, P); if (g.wall) { o.x = x0; o.z = z0; o.vx *= -0.35; o.vz *= -0.35; } else { o.gy = g.y; o.gx = o.x; o.gz = o.z; o.nx = g.nx; o.ny = g.ny; o.nz = g.nz; } o.look = o.ball ? 0 : sp2 > 4e5 ? 2 : 4; }
        const { nx, ny, nz } = o, high = (px, py, pz) => (px - o.gx) * nx + (py - o.gy) * ny + (pz - o.gz) * nz; o.up = false;
        if (o.ball) {   // it rolls: its spin follows its speed, and the ground slows it a little
            const d = o.r - high(o.x, o.y, o.z); if (d > 0) { o.x += nx * d; o.y += ny * d; o.z += nz * d; const c = o.vx * nx + o.vy * ny + o.vz * nz; o.up = true; if (c < 0) { const e = c < -1.2 * U ? 1 + o.e : 1; o.vx -= e * c * nx; o.vy -= e * c * ny; o.vz -= e * c * nz; }
                const f = 1 - Math.min(1, (o.roll * U * dt) / (Math.hypot(o.vx, o.vz) + 1)), a = 1 - Math.exp(-9 * dt); o.vx *= f * (1 - 0.1 * dt); o.vz *= f * (1 - 0.1 * dt); o.wx += (o.vz / o.r - o.wx) * a; o.wz += (-o.vx / o.r - o.wz) * a; o.wy *= 1 - 0.8 * dt; } else { o.vx *= 1 - 0.06 * dt; o.vz *= 1 - 0.06 * dt; }
        } else {
            let most = 0; const c = o.r * 0.78, b = o.h / 2, X = q[0], Y = q[1], Z = q[2], W = q[3], xx = 1 - 2 * (Y * Y + Z * Z), xy = 2 * (X * Y + W * Z), xz = 2 * (X * Z - W * Y), yx = 2 * (X * Y - W * Z), yy = 1 - 2 * (X * X + Z * Z), yz = 2 * (Y * Z + W * X), zx = 2 * (X * Z + W * Y), zy = 2 * (Y * Z - W * X), zz = 1 - 2 * (X * X + Y * Y);
            if (high(o.x, o.y, o.z) < Math.hypot(c * 1.42, b)) for (let i = 0; i < 8; i++) {
                const a = i & 1 ? c : -c, h = i & 2 ? b : -b, e = i & 4 ? c : -c, rx = xx * a + yx * h + zx * e, ry = xy * a + yy * h + zy * e, rz = xz * a + yz * h + zz * e, d = -high(o.x + rx, o.y + ry, o.z + rz); if (d <= 0) continue; if (d > most) most = d;
                const vx = o.vx + o.wy * rz - o.wz * ry, vy = o.vy + o.wz * rx - o.wx * rz, vz = o.vz + o.wx * ry - o.wy * rx, vn = vx * nx + vy * ny + vz * nz; if (vn >= 0) continue; const cx = ry * nz - rz * ny, cy = rz * nx - rx * nz, cz = rx * ny - ry * nx, j = (-(1 + (vn < -2 * U ? o.e : 0)) * vn) / (1 + (cx * cx + cy * cy + cz * cz) / o.inert) * 0.72;
                let tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz; const tl = Math.hypot(tx, ty, tz), f = tl > 1 ? -Math.min(0.55 * j, tl * 0.3) / tl : 0; tx *= f; ty *= f; tz *= f; shove(o, rx, ry, rz, nx * j + tx, ny * j + ty, nz * j + tz);
            }
            if (most) { o.up = true; o.x += nx * most * 0.6; o.y += ny * most * 0.6; o.z += nz * most * 0.6; const f = Math.exp(-1.7 * dt), g = Math.exp(-3.2 * dt); o.vx *= f; o.vz *= f; o.wx *= g; o.wy *= g; o.wz *= g; }
        }
        const calm = o.vx * o.vx + o.vy * o.vy + o.vz * o.vz < (o.ball ? 60 : 700) && o.wx * o.wx + o.wy * o.wy + o.wz * o.wz < 0.35; o.still = calm && (o.up || wet) ? o.still + dt : 0; if (o.y < SEA - 900 || !(o.x === o.x)) { home(o); return true; } return o.still > 0.3 || (!o.own && o.t > 9 && (o.up || wet));
    }
    const seen = (r, x, z) => { const k = r.k, dx = x - k.x, dz = z - k.z, d = Math.hypot(dx, dz); return d < 700 || (d < 4200 && dx * Math.sin(k.yaw) + dz * Math.cos(k.yaw) > -0.2 * d); };
    let turn = 0;
    function heal(riders, dt) {   // a few looked at each step, so it costs nothing
        const me = riders.find((r) => r.me) || riders[0]; for (let i = 0; i < 6 && things.length; i++) { turn = (turn + 1) % things.length; const o = things[turn]; if (o.own || o.moving || (o.x === o.hx && o.z === o.hz && o.y === o.hy)) continue; o.t += (dt * things.length) / 6; if (o.t < HEAL) continue; const pack = o.pack; if (me && (pack ? pack.some((p) => p.moving || seen(me, p.x, p.z) || seen(me, p.hx, p.hz)) : seen(me, o.x, o.z) || seen(me, o.hx, o.hz))) continue; if (pack) pack.forEach(home); else home(o); }
    }
    function step(riders, dt, ev) {
        n++; for (const r of riders) { const k = r.k; if (r.off) continue; for (let a = Math.floor((k.x - 170) / CELL); a <= Math.floor((k.x + 170) / CELL); a++) for (let b = Math.floor((k.z - 170) / CELL); b <= Math.floor((k.z + 170) / CELL); b++) { const l = cells.get(a * 8192 + b); if (l) for (let i = l.length - 1; i >= 0; i--) { const o = l[i]; if (o && Math.abs(o.y - k.y) < 220 && Math.abs(o.x - k.x) < 190 && Math.abs(o.z - k.z) < 190) kart(r, o, ev); } } for (let i = moving.length - 1; i >= 0; i--) { const o = moving[i]; if (o && Math.abs(o.x - k.x) < 190 && Math.abs(o.z - k.z) < 190 && Math.abs(o.y - k.y) < 220) kart(r, o, ev); } }
        for (let i = moving.length - 1; i >= 0; i--) { const o = moving[i]; if (!o) continue; if (o.vx * o.vx + o.vz * o.vz + o.vy * o.vy > 1200 || o.own) { for (let j = 0; j < i; j++) if (moving[j]) pair(o, moving[j], ev); if (o.moving) { const R = 130; for (let a = Math.floor((o.x - R) / CELL); a <= Math.floor((o.x + R) / CELL); a++) for (let b = Math.floor((o.z - R) / CELL); b <= Math.floor((o.z + R) / CELL); b++) { const l = cells.get(a * 8192 + b); if (l) for (let p = l.length - 1; p >= 0; p--) if (l[p]) pair(o, l[p], ev); } } } }
        for (let i = moving.length - 1; i >= 0; i--) { const o = moving[i]; if (o && move(o, dt)) still(o); }
        heal(riders, dt);
    }
    return { things, step, add, set, home, hide, toss, leans, wake, count: () => moving.length, reset() { while (moving.length) still(moving[0]); for (const o of things) if (!o.own) home(o); } };
}
