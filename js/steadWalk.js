/* ==========================================
   Anchor Board — Cloudstead: moving through blocks and pointing at them (no page, no 3D). Dec 23 2026.
   Body: 0.6 wide, 1.7 tall. Low steps are walked up; a one-block step is hopped by itself, which is kinder on a trackpad.
   Tested by tools/arena/stead.test.mjs.
========================================== */
import { W, H, SOLID, OPAQUE, BLOCKS, boxes, at, inside } from "./steadBlocks.js?v=1";
export const R = 0.3, TALL = 1.7, EYE = 1.52, WALK = 4.7, FLY = 8.5, HOP = 7.9, PULL = 23;
export const body = (x, y, z) => ({ x, y, z, vy: 0, on: false, fly: false, air: 0, bump: false });

/** Does a body standing at x, y, z touch a block? */
export function hits(a, x, y, z) {
    for (let j = Math.floor(y); j <= Math.floor(y + TALL - 1e-6); j++) for (let k = Math.floor(z - R); k <= Math.floor(z + R); k++) for (let i = Math.floor(x - R); i <= Math.floor(x + R); i++) {
        if (!inside(i, j, k)) continue; const id = a[at(i, j, k)]; if (!SOLID[id]) continue; if (OPAQUE[id]) return true;
        for (const b of boxes(id)) if (x + R > i + b[0] / 16 && x - R < i + b[3] / 16 && z + R > k + b[2] / 16 && z - R < k + b[5] / 16 && y + TALL > j + b[1] / 16 && y < j + b[4] / 16) return true;
    }
    return false;
}
/** One step of dt seconds. wx, wz: the way they push (length 0 to 1). up: 1 rise, -1 sink (flying). jump: pressed now. Returns "jump", "land" or "". */
export function step(p, a, { wx = 0, wz = 0, up = 0, jump = false }, dt) {
    let said = ""; const wet = inside(Math.floor(p.x), Math.floor(p.y + 0.4), Math.floor(p.z)) && BLOCKS[a[at(Math.floor(p.x), Math.floor(p.y + 0.4), Math.floor(p.z))]] && BLOCKS[a[at(Math.floor(p.x), Math.floor(p.y + 0.4), Math.floor(p.z))]].s === "water";
    const v = (p.fly ? FLY : wet ? WALK * 0.6 : WALK) * dt; p.bump = false;
    const slide = (dx, dz) => {
        if (!dx && !dz) return; const x = p.x + dx, z = p.z + dz; if (!hits(a, x, p.y, z)) { p.x = x; p.z = z; return; }
        if (p.on && !p.fly) for (const s of [0.25, 0.5, 0.56]) if (!hits(a, x, p.y + s, z) && !hits(a, p.x, p.y + s, p.z)) { p.x = x; p.z = z; p.y += s; return; }
        p.bump = true; if (p.on && !p.fly && !hits(a, x, p.y + 1.02, z) && !hits(a, p.x, p.y + 1.02, p.z)) { p.vy = HOP; p.on = false; said = "jump"; }
    };
    slide(wx * v, 0); slide(0, wz * v);
    if (p.fly) { p.vy += (up * FLY * 0.8 - p.vy) * Math.min(1, dt * 9); }
    else if (wet) { p.vy = Math.max(-2.2, p.vy - PULL * 0.3 * dt); if (jump || up > 0) p.vy = 4.6; }
    else { if (jump && (p.on || p.air < 0.1)) { p.vy = HOP; p.on = false; p.air = 1; said = "jump"; } p.vy = Math.max(-26, p.vy - PULL * dt); }
    let dy = p.vy * dt; const was = p.on; p.on = false;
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
export function floorAt(a, x, y, z, wet) { const i = Math.floor(x), k = Math.floor(z); for (let j = Math.min(H - 1, Math.floor(y)); j >= 0; j--) { if (!inside(i, j, k)) return -1; const id = a[at(i, j, k)]; if (SOLID[id] || (wet && id && BLOCKS[id].s === "water")) return j + Math.max(...boxes(id).map((b) => b[4])) / 16; } return -1; }
