/* ==========================================
   Anchor Board — which way each Harbor Gridiron player is bent right now (Dec 27 2026). The twin of js/kickAnim.js: recorded running with football's moves (js/snapMoves.js) over it. The legs go where they run while the
   chest stays on the play; whoever has the ball tucks it; two who block each other have their hands on each other; a tackler's arms go round the one tackled and both end where they really met; hands go to a pass.
   Pure: no page, no 3D.

   makeAnim() -> { step(p, dt, world) -> pose, ball(p) -> { at: [x, y, z], way: [x, y, z] } where the ball is in the hands of the one who has it and which way it points, off: [x, z] how far from the game's place they are
     drawn (two who tackle meet), at(p, i) a joint (js/hoopsMoves.js skeleton) in the world }     lift(p)
     world: { ball, pocket: the quarterback may still throw, kick: G.kick, near: worth the finer work, who(p) -> the player of an id or the player itself }
========================================== */
import { clip, pose, mix, skeleton, SIZE } from "./hoopsMoves.js?v=2";
import { ankle } from "./kickAnim.js?v=1";
import { HOW } from "./snapMoves.js?v=1";
import { ACTS } from "./snapField.js?v=1";
import { clamp, smooth } from "./shape3d.js?v=2";
const lerp = (a, b, u) => a + (b - a) * u, wrap = (a) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2, damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
const ARMS = [21, 39], TOP = [9, 39], LARM = [21, 30], RARM = [30, 39], TURN_LEGS = [12, 13, 14, 15, 16, 17], FOOT = { l: 12, r: 15 }, HAND = { l: 6, r: 9 };
/* ---------- a leg or an arm put somewhere (js/kickAnim.js has the same) ---------- */
const X = [0, 0, 0], hipAt = (P, s) => { const k = s === "l" ? 1 : -1; X[0] = P[4] * P[8] - P[5] * P[7]; X[1] = P[5] * P[6] - P[3] * P[8]; X[2] = P[3] * P[7] - P[4] * P[6]; const l = Math.hypot(X[0], X[1], X[2]) || 1, a = (k * SIZE.hipX) / l, b = SIZE.hipY; return [P[0] + X[0] * a + P[3] * b, P[1] + X[1] * a + P[4] * b, P[2] + X[2] * a + P[5] * b]; };
function reach(P, i, a, b, l1, l2) {
    let x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], d = Math.hypot(x, y, z) || 1; x /= d; y /= d; z /= d; d = clamp(d, Math.abs(l1 - l2) + 2, l1 + l2 - 0.5); const q = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - q * q)); let hx = P[i] - P[i + 3], hy = P[i + 1] - P[i + 4], hz = P[i + 2] - P[i + 5]; if (Math.hypot(hx, hy, hz) < 0.08) { hx = P[6]; hy = P[7]; hz = P[8]; } const k = hx * x + hy * y + hz * z; hx -= x * k; hy -= y * k; hz -= z * k; const l = Math.hypot(hx, hy, hz) || 1; hx /= l; hy /= l; hz /= l;
    const ux = x * q + hx * h, uy = y * q + hy * h, uz = z * q + hz * h; P[i] = ux / l1; P[i + 1] = uy / l1; P[i + 2] = uz / l1; P[i + 3] = (x * d - ux) / l2; P[i + 4] = (y * d - uy) / l2; P[i + 5] = (z * d - uz) / l2;
}
/** Both hands go u of the way to a place each. */
const hands = (P, l, r, u) => { const B = skeleton(P); for (const [h, i, e, to] of [["l", 3, 5, l], ["r", 6, 8, r]]) { if (!to) continue; const g = B[e][0]; reach(P, 3 + HAND[h] * 3, B[i][0], g.map((v, c) => v + (to[c] - v) * u), SIZE.upper, SIZE.fore); } };
const yaw = (P, list, a) => { const c = Math.cos(a), s = Math.sin(a); for (const i of list) { const j = 3 + i * 3, x = P[j], z = P[j + 2]; P[j] = x * c + z * s; P[j + 2] = -x * s + z * c; } };
const off0 = {}; function start(k) { if (off0[k] != null) return off0[k]; let best = -1e9, at = 0; for (let i = 0; i < 60; i++) { const P = pose(k, i / 60), d = ankle(P, "l")[2] - ankle(P, "r")[2]; if (d > best) { best = d; at = i / 60; } } return (off0[k] = at); }
const at = (k, ph) => pose(k, ph + start(k)), GAIT = [["stand", 0], ["walk", 78], ["k jog", 215], ["run", 335]], RATE = (k, v) => v / clip(k).v / clip(k).secs;
const FALL = { tackled: ["s tackled", "s tackledBack", "s tackledSide"] }, GROUND = { tackled: 1, pancake: 1, dive: 1, wrap: 1 };

/** How far off the grass the game has them. The moves have their own jumps. */
export const lift = (p) => (p.act ? 0 : Math.max(0, p.y || 0));
export function makeAnim() {
    let ph = Math.random(), from = null, fade = 0, fadeT = 0.14, was = "", last = null, S = null, legs = 0, look = 0, nod = 0, tuck = 0, grip = 0, left = false, crouch = 0, aim = null, aimId = -1, me = null, big = 1; const pin = { l: null, r: null }, v0 = [0, 0], lean = [0, 0], off = [0, 0];
    const go = (key, secs) => { if (key !== was) { was = key; if (last) { from = last; fade = fadeT = secs; } } };
    /** Standing, walking, running, going backward or sideways. */
    function loco(p, dt) {
        const c = Math.cos(p.face), s = Math.sin(p.face), f = p.vx * s + p.vz * c, l = p.vx * c - p.vz * s, v = Math.hypot(f, l); let way = v > 20 ? Math.atan2(l, f) : 0, P; const low = p.eng ? 1 : p.back && !p.ball && v < 330 ? 0.8 : 0; crouch = damp(crouch, low, 8, dt);
        const sidew = Math.abs(way) > 0.8 && Math.abs(way) < 2.35, backw = Math.abs(way) >= 2.35 || (Math.abs(way) > 1.9 && !low);
        if (sidew && low && v > 30 && v < 300) { ph += dt * clamp(RATE("slide", v), 0.8, 2.4); legs = damp(legs, 0, 10, dt); P = mix(pose("guard", ph * 0.3), pose("slide", ph, way > 0), smooth(v / 80)); }
        else {
            if (backw) way = wrap(way + Math.PI); legs = damp(legs, clamp(way, -1.25, 1.25), 13, dt);
            if (backw) { const u = smooth(v / 70); ph += dt * lerp(0.4, clamp(RATE("k back", v), 0.75, 2.4), u); P = mix(at("stand", ph), at("k back", ph), u); }
            else { let i = 0; while (i < GAIT.length - 2 && v > GAIT[i + 1][1]) i++; const [a, va] = GAIT[i], [b, vb] = GAIT[i + 1], u = clamp((v - va) / (vb - va), 0, 1), dash = smooth((v - 325) / 100), ra = i ? RATE(a, v) : 0.45, rb = RATE(b, v); ph += dt * clamp(lerp(ra, rb, u) * (1 - 0.1 * dash), 0.4, 2.7); P = mix(at(a, ph), at(b, ph), u);
                if (dash > 0.01) { for (const j of [FOOT.l, FOOT.r, HAND.l, HAND.r]) P[5 + j * 3] *= 1 + 0.3 * dash; P[5] += 0.1 * dash; P[11] += 0.2 * dash; P[13] -= 0.2 * dash; } }   // flat out: longer steps, leaning in
            if (crouch > 0.02) { const k = crouch * (1 - smooth((v - 120) / 200)), q = pose("guard", ph * 0.3); if (k > 0.01) { P = v < 40 ? mix(P, q, k) : mix(P, q, k * 0.8, ...TOP); if (v >= 40) P[1] -= 4 * k; } }
        }
        if (Math.abs(legs) > 0.02) { yaw(P, TURN_LEGS, legs); yaw(P, [0, 1], legs * 0.6); } return P;
    }
    const seen = (p, q) => { const c = Math.cos(p.face), s = Math.sin(p.face), x = q.x - p.x - off[0], z = q.z - p.z - off[1]; return [(x * c - z * s) / big, (q.y - lift(p)) / big, (x * s + z * c) / big]; };
    /** The arm the ball is under, and the other: over the running, a little of its own swing left in the free one. */
    const carry = (P, u) => { const q = pose("s tuck", 0, left); P = mix(P, q, u, ...(left ? LARM : RARM)); return P; };
    function act(p, dt, w) {
        const A = p.act, a = ACTS[A.k], how = HOW[A.k]; if (!a || !how) return null; const secs = A.secs || a.secs, hit = A.hit != null ? A.hit : a.hit, t = clamp(A.t, 0, secs), v = Math.hypot(p.vx, p.vz), high = A.high == null ? 0.5 : clamp(A.high, 0, 1); let k = how.c, side = A.side || 0, turn = !!A.left;
        if (A.k === "spin") { const P = carry(loco(p, dt), 1), u = smooth(t / secs), s = side || 1, up = Math.sin(u * Math.PI); go("spin" + A.id, 0.08); P[1] -= 5 * up; yaw(P, Array.from({ length: 18 }, (_, i) => i), s * u * Math.PI * 2); for (const i of [0, 2]) P[3 + i * 3] += 0.14 * s * up; legs = 0; return P; }
        if (A.k === "catch") k = high < 0.3 ? "s low" : high > 0.72 ? "s high" : "s chest"; else if (A.k === "tackled") { k = FALL.tackled[A.n || 0] || k; turn = (A.n || 0) === 2 ? side < 0 : left; } else if (A.k === "cheer") k = ["k punch", "k knees", "k punch"][v < 60 ? 0 : (A.n || 0) % 3]; else if (A.k === "sad" && (A.n || 0) % 2) k = "k droop";
        if (A.k === "juke" || A.k === "stiff") turn = side < 0; else if (A.k === "hand" || A.k === "fake" || A.k === "pitch") turn = side < 0; if ((A.k === "stiff") && p.ball) left = turn;
        const C = clip(k), h = how.h || C.h, u = clamp(h && hit ? (t < hit ? (t / hit) * h : h + ((t - hit) / (secs - hit)) * (1 - h)) : t / secs, 0, 1); go(k + A.id, A.k === "tackled" || A.k === "pancake" ? 0.12 : 0.08); let P = pose(k, u, turn);
        /* from the hips up only, over the running */
        if (how.arms) { const L = loco(p, dt), low = A.k === "catch" && high < 0.3 && t < hit + 0.12 && v < 250 ? 1 : 0, m = low ? 1 : 1 - smooth((v - 25) / 60), Q = mix(L, P, m); P = mix(Q, P, how.still ? smooth(t / 0.1) : 1, ...(A.k === "stiff" || A.k === "take" ? ARMS : TOP)); if (A.k === "throw" || A.k === "catch") { const e = smooth((u - 0.8) / 0.2); if (e > 0) P = mix(P, L, e, ...TOP); } }
        else { ph += dt * 1.2; const e = smooth((u - 0.74) / 0.26); if (e > 0 && v > 60 && !GROUND[A.k] && A.k !== "cheer") P = mix(P, p.ball ? carry(loco(p, 0), 1) : loco(p, 0), e); }
        /* the hands go to the ball just before they meet, and stay with it a moment */
        if (hit != null && w.ball && (A.k === "catch" || A.k === "leap" || A.k === "swat")) { if (aimId !== A.id) { aimId = A.id; aim = null; } if (t <= hit + 0.03 || !aim) aim = seen(p, w.ball); const near = t < hit ? smooth((t - hit + 0.16) / 0.15) : 1 - smooth((t - hit) / 0.16); if (near > 0 && Math.hypot(aim[0], aim[1] - 80, aim[2]) < 120 && (A.k === "catch" || aim[1] > 75)) { const d = [aim[0] * 0.92, aim[1], aim[2] - 3]; hands(P, A.k === "swat" ? null : [d[0] + 5, d[1], d[2]], [d[0] - 5, d[1], d[2]], near); } }
        /* a tackler's arms go round them */
        if ((A.k === "wrap" || A.k === "hit") && A.who != null) { const q = w.who(A.who), g = q && seen(p, { x: q.x, y: 0, z: q.z }); if (g && Math.hypot(g[0], g[2]) < 95) { const near = smooth((t - hit + 0.1) / 0.1) * (1 - smooth((u - 0.8) / 0.2)), y = q.pose ? clamp(q.pose[1] - 4, 9, 62) : 48, l = Math.hypot(g[0], g[2]) || 1, sx = (g[2] / l) * 12, sz = (-g[0] / l) * 12; hands(P, [g[0] + sx, y + 4, g[2] + sz + 4], A.k === "hit" ? null : [g[0] - sx, y - 2, g[2] - sz + 4], near * 0.85); } }
        return P;
    }
    /** A foot on the grass stays where it came down until it lifts. */
    function plant(P, p, dt) {
        const c = Math.cos(p.face) * big, s = Math.sin(p.face) * big; for (const k of ["l", "r"]) { const a = ankle(P, k), low = a[1] < 9.5 && lift(p) < 2, wx = p.x + off[0] + a[0] * c + a[2] * s, wz = p.z + off[1] - a[0] * s + a[2] * c, q = pin[k]; if (!low) { pin[k] = null; continue; } const dx = q ? q.x - wx : 99, dz = q ? q.z - wz : 0, d = Math.hypot(dx, dz); if (d > 20) { pin[k] = { x: wx, z: wz }; continue; } const u = (1 - smooth((d - 9) / 11)) / (big * big); q.x -= dx * (1 - Math.exp(-2.5 * dt)); q.z -= dz * (1 - Math.exp(-2.5 * dt)); reach(P, 3 + FOOT[k] * 3, hipAt(P, k), [a[0] + (dx * c - dz * s) * u, a[1], a[2] + (dx * s + dz * c) * u], SIZE.thigh, SIZE.shin); }
    }
    /** Two who meet are drawn where they meet: a tackler is moved up against the one tackled, never more than an arm's length. */
    function meet(p, dt, w) {
        const A = p.act, q = A && (A.k === "wrap" || A.k === "hit") && A.who != null ? w.who(A.who) : null; let x = 0, z = 0; if (q && A.t < (A.secs || ACTS[A.k].secs) * 0.9) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1, want = A.k === "wrap" ? 38 : 32; if (d < 110) { const m = clamp(d - want, -26, 46); x = (dx / d) * m; z = (dz / d) * m; } } off[0] = damp(off[0], x, x || z ? 16 : 5, dt); off[1] = damp(off[1], z, x || z ? 16 : 5, dt);
    }
    function step(p, dt, w) {
        me = p; big = p.big || 1; meet(p, dt, w); const A = p.act, held = p.ball && !w.pocket, v = Math.hypot(p.vx, p.vz); let P = A ? act(p, dt, w) : null; const did = !!P;
        if (!P && p.stance && v < 45) { const q = p.stance === "down" ? (w.kick ? "s kneel" : "s lie") : "s " + p.stance; go(p.stance, p.stance === "down" ? 0.4 : 0.22); P = pose(q, 0); if (p.stance !== "down") P[1] += Math.sin((ph += dt * 0.35) * 6.28) * 0.5; tuck = grip = 0; }
        else if (!P) { go(p.eng ? "e" : "f", 0.16); P = loco(p, dt); tuck = damp(tuck, held ? 1 : 0, 12, dt); grip = damp(grip, p.ball && !held ? 1 : 0, 12, dt); if (tuck > 0.02) P = carry(P, tuck); if (grip > 0.02) P = mix(P, pose("s hold", 0), grip, ...ARMS);
            /* blocking: hands on the other one's chest, elbows bent */
            if (p.eng && !p.ball) { const q = w.who(p.eng), g = q && seen(p, q); if (g && Math.hypot(g[0], g[2]) < 130) { const y = 78, d = Math.max(20, Math.hypot(g[0], g[2]) - 12), a = clamp(Math.atan2(g[0], g[2]), -1, 1), s = Math.sin(a), c = Math.cos(a); P = mix(P, pose("s block", 0), 0.75, ...TOP); hands(P, [s * d + 8 * c, y, c * d - 8 * s], [s * d - 8 * c, y, c * d + 8 * s], 0.9); } } }
        if (did) { tuck = p.ball ? 1 : 0; grip = w.pocket && p.ball ? 1 : 0; }
        /* eyes on the ball, or on what the game says they look at */
        const q = p.look ? seen(p, { x: p.look[0], y: p.look[1], z: p.look[2] }) : w.ball && !p.ball ? seen(p, w.ball) : null, calm = !did || A.k === "throw" || A.k === "stiff"; if (q && calm && p.stance !== "down") { const a = Math.atan2(q[0], q[2]), f = Math.hypot(q[0], q[2]); look = damp(look, Math.abs(a) > 2.2 ? 0 : clamp(a, -1.1, 1.1), 9, dt); nod = damp(nod, clamp((q[1] - 104) / Math.max(90, f), -0.4, 0.75), 9, dt); const H = new Float32Array(P); H[15] = 0; H[16] = 1; H[17] = -nod; H[18] = Math.sin(look); H[19] = nod; H[20] = Math.cos(look); P = mix(P, H, 0.8, 15, 21); }
        /* the body leans into a start, a stop and a turn */
        const ax = dt > 0 ? (p.vx - v0[0]) / dt : 0, az = dt > 0 ? (p.vz - v0[1]) / dt : 0; v0[0] = p.vx; v0[1] = p.vz; const c = Math.cos(p.face), s = Math.sin(p.face), gx = clamp(ax / 3600, -0.3, 0.3), gz = clamp(az / 3600, -0.3, 0.3); lean[0] = damp(lean[0], gx * c - gz * s, 7, dt); lean[1] = damp(lean[1], gx * s + gz * c, 7, dt); if (!did && !p.stance) for (const i of [0, 2]) { P[3 + i * 3] += lean[0] * (i ? 1 : 0.7); P[5 + i * 3] += lean[1] * (i ? 1 : 0.7); }
        if (fade > 0 && from) { fade -= dt; P = mix(from, P, smooth(1 - Math.max(0, fade) / fadeT)); } last = P;
        if (w.near && dt < 0.1) { P = new Float32Array(P); plant(P, p, dt); } else pin.l = pin.r = null; S = P; return P;
    }
    const spin = (p, q) => { const c = Math.cos(p.face), s = Math.sin(p.face); return [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]; }, world = (p, q) => { const r = spin(p, q); return [p.x + off[0] + r[0] * big, lift(p) + r[1] * big, p.z + off[1] + r[2] * big]; };
    return { step, off, at: (p, i) => (S ? world(p, skeleton(S)[i][0]) : [p.x, 60, p.z]),
        ball(p) {
            if (!S) return { at: [p.x, 80, p.z], way: [0, 0, 1] }; const B = skeleton(S), A = p.act && p.act.k, two = grip > 0.5 || A === "hand" || A === "fake" || A === "pitch" || A === "take" || A === "snap", l = B[5], r = B[8];
            if (A === "throw") { const q = r[0].map((v, c) => v - r[1][1][c] * 6 + (c === 1 ? 2 : 0)); return { at: world(p, q), way: spin(p, [0.25, 0.3, 1]) }; }
            if (two || A === "catch" || A === "leap") { const q = [0, 1, 2].map((c) => (l[0][c] - l[1][1][c] * 6 + r[0][c] - r[1][1][c] * 6) / 2); return { at: world(p, q), way: spin(p, A ? [1, 0.2, 0.3] : [0.35, 0.9, 0.3]) }; }
            const w = left ? l : r, e = left ? B[4] : B[7], f = w[0].map((v, c) => v - e[0][c]), n = left ? -1 : 1, C = B[1][1]; return { at: world(p, w[0].map((v, c) => v - f[c] * 0.42 + C[0][c] * 2.5 * n + C[2][c] * 3)), way: spin(p, f) };   // under the arm: along it, its point by the hand
        } };
}

