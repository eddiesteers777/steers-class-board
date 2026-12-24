/* ==========================================
   Anchor Board — Cloudstead: moving through blocks and pointing at them (no page, no 3D). Dec 23 2026.
   Body: 0.6 wide, 1.8 tall. Low steps are walked up; a one-block step is hopped by itself, which is kinder on a trackpad.
   Creeping never steps off an edge. A fence is half a block taller to walk into than it looks, so nobody hops over it.
   Dec 24: the pace, the jump and the way they speed up and slow down are the ones students know from other block games: a quick jump
   of a block and a quarter, a stride that starts and stops in a moment, and little steering in the air. The jump is worked out
   exactly, so it is just as high on a slow Chromebook.
   Tested by tools/arena/stead.test.mjs.
========================================== */
import { W, H, SOLID, OPAQUE, BLOCKS, boxes, at, inside, joins } from "./steadBlocks.js?v=2";
import { waterTop } from "./steadLife.js?v=2";
export const R = 0.3, TALL = 1.8, EYE = 1.62, WALK = 4.32, RUN = 5.61, CREEP = 1.3, FLY = 8.5, HOP = 8.95, PULL = 32, DRIFT = 1.5;   // blocks a second: walking, running, creeping, flying; how hard a jump and the ground pull; how fast running water carries them
const GRIP = 14, GLIDE = 7, SWIM = 6, AIR = 3.2;   // how quickly they reach the pace they push for: on the ground, flying, in water, in the air
export const body = (x, y, z) => ({ x, y, z, vx: 0, vz: 0, vy: 0, on: false, fly: false, air: 0, bump: false });

const FENCE = BLOCKS.map((b) => !!b && b.s === "post"), idAt = (a, x, y, z) => (inside(x, y, z) ? a[at(x, y, z)] : 0);
/** Does a body standing at x, y, z touch a block? */
export function hits(a, x, y, z) {
    for (let j = Math.floor(y) - 1; j <= Math.floor(y + TALL - 1e-6); j++) for (let k = Math.floor(z - R); k <= Math.floor(z + R); k++) for (let i = Math.floor(x - R); i <= Math.floor(x + R); i++) {
        if (!inside(i, j, k)) continue; const id = a[at(i, j, k)], fence = FENCE[id]; if (!SOLID[id] || (!fence && j < Math.floor(y))) continue; if (OPAQUE[id]) return true;
        for (const b of fence ? boxes(id, [joins(idAt(a, i - 1, j, k)), joins(idAt(a, i + 1, j, k)), joins(idAt(a, i, j, k - 1)), joins(idAt(a, i, j, k + 1))]) : boxes(id)) if (x + R > i + b[0] / 16 && x - R < i + b[3] / 16 && z + R > k + b[2] / 16 && z - R < k + b[5] / 16 && y + TALL > j + (fence ? 0 : b[1] / 16) && y < j + (fence ? 1.5 : b[4] / 16)) return true;
    }
    return false;
}
/** The water round a body: in (deep enough to swim), under (over their eyes), at (the place it is in, -1 for none). */
export function wetness(p, a, flow) {
    const i = Math.floor(p.x), k = Math.floor(p.z), test = (y) => { const j = Math.floor(y); if (!inside(i, j, k)) return -1; const n = at(i, j, k); return y - j < waterTop(a, flow, n) ? n : -1; }; const low = test(p.y + 0.06), mid = test(p.y + 0.4);
    return { in: mid >= 0, under: test(p.y + EYE + 0.05) >= 0, at: mid >= 0 ? mid : low };
}
/** One step of dt seconds. wx, wz: the way they push (length 0 to 1). up: 1 rise, -1 sink (flying). jump: pressed now. run, creep: how they move. hop: false when they'd rather jump for themselves. flow: running water; push: [x, z] the way it runs here. Returns "jump", "land", "splash" or "". */
export function step(p, a, { wx = 0, wz = 0, up = 0, jump = false, run = false, creep = false, hop = true, flow = null, push = null }, dt) {
    let said = ""; const wet = wetness(p, a, flow).in; if (wet && !p.wet && p.vy < -5) said = "splash"; p.wet = wet; creep = creep && !p.fly && !wet;
    const v = p.fly ? FLY * (run ? 1.5 : 1) : wet ? WALK * (run ? 0.85 : 0.6) : creep ? CREEP : run ? RUN : WALK, near = 1 - Math.exp(-(p.fly ? GLIDE : wet ? SWIM : p.on ? GRIP : wx || wz ? AIR : AIR * 0.6) * dt); p.vx += (wx * v - p.vx) * near; p.vz += (wz * v - p.vz) * near; if (Math.abs(p.vx) < 0.02) p.vx = 0; if (Math.abs(p.vz) < 0.02) p.vz = 0; p.bump = false;
    const slide = (dx, dz) => {
        if (!dx && !dz) return; const x = p.x + dx, z = p.z + dz; if (!hits(a, x, p.y, z)) { if (creep && p.on && !hits(a, x, p.y - 0.58, z)) { if (dx) p.vx = 0; else p.vz = 0; return; } p.x = x; p.z = z; return; }   // creeping stops at an edge
        if (p.on && !p.fly) for (const s of [0.25, 0.5, 0.56]) if (!hits(a, x, p.y + s, z) && !hits(a, p.x, p.y + s, p.z)) { p.x = x; p.z = z; p.y += s; return; }
        p.bump = true; if (p.on || p.vy <= 0 || p.fly) { if (dx) p.vx = 0; else p.vz = 0; } if (p.fly || creep || (!wx && !wz)) return; if (hop && p.on && !hits(a, x, p.y + 1.02, z) && !hits(a, p.x, p.y + 1.02, p.z)) { p.vy = HOP; p.on = false; said = "jump"; } else if (wet && up > 0 && !hits(a, x, p.y + 1.1, z)) p.vy = Math.max(p.vy, HOP * 0.86);   // out of the water at the side
    };
    slide(p.vx * dt, 0); slide(0, p.vz * dt); if (push && !p.fly && (push[0] || push[1])) { const b = p.bump; for (const [dx, dz] of [[push[0] * DRIFT * dt, 0], [0, push[1] * DRIFT * dt]]) if (!hits(a, p.x + dx, p.y, p.z + dz)) { p.x += dx; p.z += dz; } p.bump = b; }
    let fell = null; if (p.fly) { p.vy += (up * FLY * 0.8 - p.vy) * Math.min(1, dt * 9); }
    else if (wet) { const to = jump || up > 0 ? 3.4 : up < 0 ? -3.2 : -1.5; if (jump && p.on) p.vy = 4.6; p.vy += (to - p.vy) * Math.min(1, dt * (p.vy < -4 ? 9 : 6)); }
    else { if (jump && (p.on || p.air < 0.1)) { p.vy = HOP; p.on = false; p.air = 1; said = "jump"; } const v0 = p.vy; p.vy = Math.max(-40, v0 - PULL * dt); fell = ((v0 + p.vy) / 2) * dt; }
    let dy = fell == null ? p.vy * dt : fell; const was = p.on; p.on = false;
    while (Math.abs(dy) > 1e-9) { const s = Math.max(-0.2, Math.min(0.2, dy)); if (!hits(a, p.x, p.y + s, p.z)) { p.y += s; dy -= s; } else { let lo = 0, hi = s; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (hits(a, p.x, p.y + m, p.z)) hi = m; else lo = m; } p.y += lo; if (s < 0) { p.on = true; if (!was && p.vy < -6) said = "land"; if (p.fly && up < 0) p.fly = false; } p.vy = 0; break; } }
    if (p.on) p.air = 0; else p.air += dt; return said;
}
/** Lift someone out of blocks that were just put where they stand (the island grew, or an undo). */
export function free(p, a) { for (let i = 0; i < H * 2 && hits(a, p.x, p.y, p.z); i++) p.y = Math.floor(p.y * 2 + 1) / 2; }

/** The first block along a line. from, dir: [x, y, z] (dir of length 1). solid(id, i): should it stop here? Returns { x, y, z, n (the side it came in by), d, id }. */
export function point(a, from, dir, most, solid) {
    let x = Math.floor(from[0]), y = Math.floor(from[1]), z = Math.floor(from[2]), d = 0, n = [0, 0, 0]; const s = dir.map((v) => (v > 0 ? 1 : -1)), inv = dir.map((v) => (v ? Math.abs(1 / v) : Infinity)), next = dir.map((v, i) => (v ? (v > 0 ? Math.floor(from[i]) + 1 - from[i] : from[i] - Math.floor(from[i])) * inv[i] : Infinity));
    for (let g = 0; g < 200 && d <= most; g++) {
        if (inside(x, y, z)) {
            const i = at(x, y, z), id = solid ? solid(a[i], i) : a[i];
            if (id) {
                if (OPAQUE[id] || !BLOCKS[id].s) return { x, y, z, n: n.slice(), d, id };
                let best = null; for (const b of boxes(id)) {   // a smaller shape: which of its sides, if any
                    let lo = -Infinity, hi = Infinity, ax = 0; const c = [x, y, z]; for (let k = 0; k < 3; k++) { const p0 = c[k] + b[k] / 16, p1 = c[k] + b[k + 3] / 16; if (!dir[k]) { if (from[k] < p0 || from[k] > p1) { lo = 1; hi = 0; } continue; } const t0 = (p0 - from[k]) / dir[k], t1 = (p1 - from[k]) / dir[k], near = Math.min(t0, t1); if (near > lo) { lo = near; ax = k; } hi = Math.min(hi, Math.max(t0, t1)); }
                    if (lo <= hi && hi >= 0 && lo <= most && (!best || lo < best.d)) { const m = [0, 0, 0]; m[ax] = -s[ax]; best = { x, y, z, n: m, d: Math.max(0, lo), id }; }
                }
                if (best) return best;
            }
        }
        const k = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2; d = next[k]; next[k] += inv[k]; if (k === 0) x += s[0]; else if (k === 1) y += s[1]; else z += s[2]; n = [0, 0, 0]; n[k] = -s[k];
        if ((x < 0 && s[0] < 0) || (x >= W && s[0] > 0) || (z < 0 && s[2] < 0) || (z >= W && s[2] > 0) || (y < 0 && s[1] < 0) || (y >= H && s[1] > 0)) return null;
    }
    return null;
}
/** The ground under a spot: how high the top of the highest block at or below y is. -1: nothing there. wet: water holds it up too. */
export function floorAt(a, x, y, z, wet) { const i = Math.floor(x), k = Math.floor(z); for (let j = Math.min(H - 1, Math.floor(y)); j >= 0; j--) { if (!inside(i, j, k)) return -1; const id = a[at(i, j, k)]; if (SOLID[id] || (wet && id && BLOCKS[id].s === "water")) return j + (FENCE[id] ? 1.5 : Math.max(...boxes(id).map((b) => b[4])) / 16); } return -1; }   // over a fence it is too high to step: that is how one keeps animals in
