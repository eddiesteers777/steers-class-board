/* ==========================================
   Anchor Board — which way each Harbor Hoops player is bent right now (Dec 26 2026): picks and mixes the recorded moves (js/hoopsMoves.js) from how fast they go and what they are doing,
   turns the legs to where they run while the chest stays on the play, keeps their eyes up, and says when a dribbling hand lets go of the ball and gets it back. Pure: no page, no 3D.

   makeAnim() -> { step(p, dt, world) -> pose, hand(side) -> [x, y, z] in the world, air: how long until the ball is back | 0 }     p: a player of js/hoopsCore.js
========================================== */
import { clip, pose, mix, mirror, skeleton, SIZE, N } from "./hoopsMoves.js?v=2";
import { clamp, smooth } from "./shape3d.js?v=2";
const lerp = (a, b, u) => a + (b - a) * u, wrap = (a) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2, damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
const HAND = { l: 8, r: 11 }, tip = (S, h, out = 7) => { const [o, F] = S[h === "l" ? 5 : 8]; return [o[0] - F[1][0] * out, o[1] - F[1][1] * out, o[2] - F[1][2] * out]; };

/* ---------- the loops, lined up so that every one of them has its left foot furthest ahead at 0, and when each one's dribbling hand lets go ---------- */
const marks = {};
function mark(k, left) {
    const id = k + left; if (marks[id]) return marks[id]; const c = clip(k), n = c.n; let best = -1e9, off = 0; const y = [];
    for (let i = 0; i < n; i++) { const S = skeleton(pose(k, i / n, left)), d = S[11][0][2] - S[14][0][2]; if (d > best) { best = d; off = i / n; } y.push(tip(S, left ? "l" : "r")[1]); }
    let low = 0; for (let i = 0; i < n; i++) if (y[i] < y[low]) low = i; const air = clamp(0.4, 0.3 * c.secs, 0.62 * c.secs); let let_ = (low / n - 0.035 / c.secs - off + 2) % 1; return (marks[id] = { off, let: let_, air });
}
const at = (k, ph, left) => pose(k, ph + mark(k, left).off, left);
/** Turn a stretch of the pose (directions from i on, how many) by a around straight up. */
function yaw(P, list, a) { const c = Math.cos(a), s = Math.sin(a); for (const i of list) { const j = 3 + i * 3, x = P[j], z = P[j + 2]; P[j] = x * c + z * s; P[j + 2] = -x * s + z * c; } }
const LEGS = [12, 13, 14, 15, 16, 17], HIPS = [0, 1], TOP = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
/** Both arms (or one) toward these directions: { l: [upper, lower, hand], r: [...] }, u: how much. */
function arms(P, A, u) { const Q = new Float32Array(P); for (const [s, i] of [["l", 6], ["r", 9]]) if (A[s]) A[s].forEach((v, k) => { const q = Math.hypot(...v) || 1; for (let c = 0; c < 3; c++) Q[3 + (i + k) * 3 + c] = v[c] / q; }); return mix(P, Q, u, 21, 39); }
const UP = { l: [[0.35, 0.9, 0.25], [0.02, 1, 0.12], [0, 1, 0.2]], r: [[-0.35, 0.9, 0.25], [-0.02, 1, 0.12], [0, 1, 0.2]] }, WIDE = { l: [[0.85, -0.35, 0.4], [0.75, 0.3, 0.6], [0.5, 0.6, 0.6]], r: [[-0.85, -0.35, 0.4], [-0.75, 0.3, 0.6], [-0.5, 0.6, 0.6]] };
const PUMP = { r: [[-0.45, 0.45, 0.6], [0.1, 0.95, 0.2], [0, 1, 0.1]], l: [[0.3, -0.8, 0.3], [0.1, 0.1, 1], [0, 0.2, 1]] }, PASS = { l: [[0.2, -0.25, 0.95], [-0.12, 0.02, 1], [0, -0.1, 1]], r: [[-0.2, -0.25, 0.95], [0.12, 0.02, 1], [0, -0.1, 1]] }, HANG = { l: [[0.2, 0.96, 0.2], [-0.05, 1, 0.1], [-0.05, 0.6, 0.8]], r: [[-0.2, 0.96, 0.2], [0.05, 1, 0.1], [0.05, 0.6, 0.8]] }, SWIPE = { r: [[-0.15, -0.5, 0.85], [0.1, -0.35, 0.9], [0.2, -0.1, 0.9]] }, HEADS = { l: [[0.75, 0.2, 0.3], [-0.55, 0.75, 0.1], [-0.6, 0.3, 0]], r: [[-0.75, 0.2, 0.3], [0.55, 0.75, 0.1], [0.6, 0.3, 0]] };
/* a step back: plant the front foot, push off, land with the ball in hand; and the hesitation: stood up tall as if to shoot, ball held high in the hand. Written for the right hand, made from what the recorded stances already do */
const legsTo = (P, A, u) => { const Q = new Float32Array(P); A.forEach((v, k) => { const q = Math.hypot(...v) || 1; for (let c = 0; c < 3; c++) Q[39 + k * 3 + c] = v[c] / q; }); return mix(P, Q, u, 39, 57); };
const PLANT = [[0.12, -0.8, 0.62], [0.04, -0.98, -0.12], [0, -0.05, 1], [-0.2, -0.93, -0.12], [-0.08, -0.72, -0.7], [0, -0.45, 0.9]], HOP = [[0.14, -0.86, 0.5], [0.05, -0.92, 0.36], [0, 0.3, 1], [-0.16, -0.95, -0.22], [-0.06, -0.86, -0.5], [0, -0.35, 0.95]], LAND = [[0.2, -0.86, 0.46], [0.05, -0.9, -0.42], [0, 0, 1], [-0.2, -0.86, 0.42], [-0.05, -0.9, -0.44], [0, 0, 1]];
const GATHER = { l: [[0.3, -0.9, 0.3], [-0.42, 0.12, 0.9], [-0.2, 0.2, 1]], r: [[-0.32, -0.9, 0.2], [0.3, 0.12, 0.95], [0, 0.35, 1]] }, LOW = { l: [[0.55, -0.75, 0.35], [0, -0.1, 1], [0, 0, 1]], r: [[-0.35, -0.9, 0.1], [-0.05, -0.62, 0.8], [0, -0.7, 0.8]] }, TALL = { l: [[0.34, -0.62, 0.7], [-0.4, 0.52, 0.72], [-0.2, 0.9, 0.4]], r: [[-0.5, -0.72, 0.25], [0.02, 0.3, 0.95], [0.1, -0.35, 0.95]] };
export const ACTS = { cross: { k: "cross", secs: 0.46, let: 0.2, back: 0.68 }, legs: { k: "legs", secs: 0.56, let: 0.24, back: 0.72 }, spin: { k: "spin", secs: 0.78, let: 0.42, back: 0.8 }, back: { secs: 0.52, let: 0.04, back: 0.52 }, hesi: { secs: 0.5 }, shot: { k: "shot", secs: 1.24, off: 0.47 }, set: { k: "set", secs: 1.5, off: 0.5 }, lay: { k: "lay", secs: 1.34, off: 0.565 }, dunk: { k: "lay", secs: 1.42, off: 0.6 }, fake: { k: "fake", secs: 0.62 }, steal: { secs: 0.42 }, block: { secs: 0.8 }, grab: { secs: 0.7 }, fall: { secs: 1.05 }, slip: { secs: 0.7 }, catch: { secs: 0.24 }, pass: { secs: 0.34, off: 0.42 }, cheer: { secs: 1.8 }, sad: { secs: 1.6 } };

export function makeAnim() {
    let ph = Math.random(), from = null, fade = 0, fadeT = 0.14, was = "", last = null, S = null, turn = 0, lean = [0, 0], look = 0, down = 0, legs = 0, air = 0, prev = 0, wasBall = false;
    const go = (key, secs) => { if (key !== was) { was = key; if (last) { from = last; fade = fadeT = secs; } } };
    function loco(p, dt, w) {
        const c = Math.cos(p.face), s = Math.sin(p.face), f = p.vx * s + p.vz * c, l = p.vx * c - p.vz * s, v = Math.hypot(f, l), ball = p.ball && w.drib, left = p.hand === "l", g = p.guard && !p.ball; let way = v > 22 ? Math.atan2(l, f) : 0, back = false;
        if (g && Math.abs(way) > 0.75 && Math.abs(way) < 2.5 && v > 36) { const right = way < 0, rate = v / clip("slide").v / clip("slide").secs; ph += dt * clamp(rate, 0.9, 2.6); const q = pose("slide", ph, !right); down = 1; return mix(pose("guard", ph * 0.4), q, smooth(v / 90)); }
        if (Math.abs(way) > 1.75) { back = true; way = wrap(way + Math.PI); } legs = damp(legs, clamp(way, -1.2, 1.2), 14, dt);
        const K = ball ? ["dStand", "dWalk", "dRun"] : g ? ["guard", "walk", "run"] : [p.ball ? "hold" : "stand", "walk", "run"], v1 = clip(K[1]).v, v2 = clip(K[2]).v, a = smooth(v / (v1 * 0.85)), b = smooth((v - v1 * 0.9) / (v2 * 0.72 - v1 * 0.9));
        const r0 = 1 / clip(K[0]).secs, r1 = v / v1 / clip(K[1]).secs, r2 = v / v2 / clip(K[2]).secs, rate = lerp(lerp(K[0] === "dStand" ? r0 : r0 * 0.5, Math.max(r1, 0.7), a), clamp(r2, 1.2, 2.5), b); prev = ph; ph += dt * rate * (back ? -1 : 1);
        let P = at(K[0], ph, ball && left); if (a > 0) P = mix(P, at(K[1], ph, ball && left), a); if (b > 0) P = mix(P, at(K[2], ph, ball && left), b);
        if (g && b > 0.3) P[1] -= 5 * b; if (Math.abs(legs) > 0.02) { yaw(P, LEGS, legs); yaw(P, HIPS, legs * 0.6); }
        if (ball && !air && !(p.act && (p.act.k === "back" || p.act.k === "hesi"))) { const k = b > 0.5 ? K[2] : a > 0.5 ? K[1] : K[0], m = mark(k, left), x0 = ((prev % 1) + 1) % 1, x1 = x0 + Math.abs(ph - prev), t = back ? 1 - m.let : m.let; if ((x0 < t && x1 >= t) || (x0 < t + 1 && x1 >= t + 1)) { air = clamp(m.air * (clip(k).secs * rate > 0 ? 1 / Math.max(0.8, clip(k).secs * rate) : 1), 0.26, 0.42); w.push(p, air); } }
        return P;
    }
    /** dt seconds on. w: { drib: is the ball being dribbled, push(p, secs): the hand let go, look: [x, z] what they watch } */
    function step(p, dt, w) {
        air = Math.max(0, air - dt); const A = p.act, D = A && ACTS[A.k]; let P;
        if (p.ball !== wasBall) { wasBall = p.ball; if (!p.ball) air = 0; }
        if (D && D.k) { const u = clamp(A.t / D.secs, 0, 1); go(A.k + A.id, A.k === "spin" ? 0.1 : 0.12); P = pose(D.k, u, p.hand === "l" && A.k !== "shot" && A.k !== "set" ? true : A.left); if (A.k === "dunk") { const r = smooth((u - 0.3) / 0.2), dn = smooth((u - D.off) / 0.07); P = arms(P, HANG, r * (1 - dn * (A.no ? 1 : 0.45))); if (dn > 0 && !A.no) P = arms(P, PASS, dn * 0.55 * (1 - smooth((u - 0.74) / 0.14))); } ph += dt; }
        else {
            const v = Math.hypot(p.vx, p.vz); go(p.ball && w.drib ? "d" + p.hand : p.ball ? "h" : p.guard ? "g" : "f", 0.18); P = loco(p, dt, w);
            if (A && (A.k === "back" || A.k === "hesi")) P = fooling(P, A, clamp(A.t / D.secs, 0, 1), p.hand === "l");
            else if (A) { const u = clamp(A.t / D.secs, 0, 1), arc = smooth(u / 0.22) * (1 - smooth((u - 0.72) / 0.28));
                if (A.k === "block" || A.k === "grab") { P = arms(mix(P, at("stand", 0), arc * 0.6, 0, 21), UP, arc); }
                else if (A.k === "steal") P = arms(P, p.hand === "l" ? { l: SWIPE.r.map(([x, y, z]) => [-x, y, z]) } : SWIPE, arc); else if (A.k === "pass") P = arms(P, PASS, arc); else if (A.k === "catch") P = arms(P, PASS, arc * 0.7);
                else if (A.k === "cheer") { P = arms(P, A.n % 3 === 0 ? UP : A.n % 3 === 1 ? PUMP : WIDE, arc); P[1] += Math.abs(Math.sin(u * 9)) * 6 * arc; } else if (A.k === "sad") { P = arms(P, HEADS, arc); }
                else if (A.k === "slip" || A.k === "fall") { P = arms(P, WIDE, arc); P[1] -= (A.k === "fall" ? 34 : 13) * arc; const b = A.k === "fall" ? 0.75 : 0.35; for (const i of [0, 2, 4]) { P[3 + i * 3 + 2] -= b * arc; } } }
            void v;
        }
        /* eyes on the play: the recorded dribblers watch the ball, a ball player on a team doesn't */
        if (w.look) { const a = wrap(Math.atan2(w.look[0] - p.x, w.look[1] - p.z) - p.face - turn), t = Math.abs(a) > 2 ? 0 : clamp(a, -1.05, 1.05); look = damp(look, t, 9, dt); const u = A && (A.k === "shot" || A.k === "lay" || A.k === "dunk") ? 0.35 : 0.86, q = new Float32Array(P), up = clamp(w.high || 0, -0.25, 0.6); q[15] = 0; q[16] = 1; q[17] = -up; q[18] = Math.sin(look); q[19] = up; q[20] = Math.cos(look); P = mix(P, q, u, 15, 21); }
        /* the body leans into a start, a stop and a turn */
        const c = Math.cos(p.face), s = Math.sin(p.face), ax = clamp((p.ax || 0) / 5200, -0.2, 0.2), az = clamp((p.az || 0) / 5200, -0.2, 0.2); lean = [damp(lean[0], ax * c - az * s, 10, dt), damp(lean[1], ax * s + az * c, 10, dt)]; if (!D || !D.k) for (const i of [0, 2]) { P[3 + i * 3] += lean[0]; P[3 + i * 3 + 2] += lean[1]; }
        if (fade > 0 && from) { fade -= dt; P = mix(from, P, smooth(1 - Math.max(0, fade) / fadeT)); if (fade > 0) from = mix(from, P, clamp(dt * 3, 0, 1)); } last = P; turn = p.spin || 0;
        S = skeleton(P); return P;
    }
    function fooling(P0, A, u, left) {
        let P = left ? mirror(P0) : P0; const lean = (x) => { for (const i of [0, 2]) P[3 + i * 3 + 2] += x * (i ? 1 : 0.6); };
        if (A.k === "back") { const a = smooth(u / 0.16), b = smooth((u - 0.18) / 0.16), c = smooth((u - 0.52) / 0.2), out = 1 - smooth((u - 0.86) / 0.14); P = mix(P, at("dStand", 0), a * out, 3, 21); P = legsTo(P, PLANT, a * out); P = legsTo(P, HOP, b * out); P = legsTo(P, LAND, c * out); { const K = skeleton(P), low = Math.min(K[11][0][1], K[14][0][1]) - SIZE.sole; P[1] += (9 * b * (1 - c) - low) * a * out; } lean((0.42 * a * (1 - b) - 0.32 * b * (1 - c) + 0.1 * c) * out); P = arms(P, LOW, a * (1 - c)); P = arms(P, GATHER, c * out); }
        else { const a = smooth(u / 0.2), out = 1 - smooth((u - 0.6) / 0.3), k = a * out, H = at("stand", 0); P = mix(P, H, k * 0.75, 3, 15); P[1] += (Math.max(P[1], 66) - P[1]) * k; P = arms(P, TALL, k); lean(0.32 * smooth((u - 0.62) / 0.2) * (1 - smooth((u - 0.88) / 0.12))); }
        return left ? mirror(P) : P;
    }
    const world = (p, q) => { const a = p.face + (p.spin || 0), c = Math.cos(a), s = Math.sin(a); return [p.x + q[0] * c + q[2] * s, p.y + q[1], p.z - q[0] * s + q[2] * c]; };
    return { step, get air() { return air; }, set air(v) { air = v; }, bones: () => S, hand: (p, h, out = 7) => (S ? world(p, tip(S, h, out)) : [p.x, 80, p.z]), mid(p) { if (!S) return [p.x, 80, p.z]; const a = tip(S, "l", 5), b = tip(S, "r", 5); return world(p, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + 3]); } };
}
void N; void SIZE; void HAND; void TOP;
