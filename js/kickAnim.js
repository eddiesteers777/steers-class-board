/* ==========================================
   Anchor Board — which way each Harbor Kickoff player is bent right now (Dec 26 2026). Mixes real recorded running and kicking with moves made by hand (js/kickMoves.data.js, and what Harbor Hoops already has in
   js/hoopsMoves.js), turns the legs to where they run while the chest stays on the play, keeps a foot that is on the grass where it is, and brings the foot, the head or the hands to the ball at the moment
   js/kickField.js ACTS says they meet. Pure: no page, no 3D.

   lift(p)   ankle(pose, "l" | "r")   makeAnim() -> { step(p, dt, world) -> pose, hands(p) -> [x, y, z] the middle of both hands in the world (the one that rolls it out, then), at(p, name) }
     p: a player of js/kickCore.js.  world: { ball: { x, y, z }, near: is this one worth the finer work, dead: is play stopped }
========================================== */
import { clip, pose, mix, more, skeleton, SIZE, N, FPS } from "./hoopsMoves.js?v=1";
import { MOVES } from "./kickMoves.data.js?v=1";
import { ACTS, PACE, BALL } from "./kickField.js?v=1";
import { clamp, smooth } from "./shape3d.js?v=2";
const lerp = (a, b, u) => a + (b - a) * u, wrap = (a) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2, damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
const LEG = [39, 57], ARMS = [21, 39], TOP = [9, 39];   // stretches of a pose's 57 numbers
const TURN_LEGS = [12, 13, 14, 15, 16, 17], TURN_HIPS = [0, 1], FOOT = { l: 12, r: 15 }, HAND = { l: 6, r: 9 };

/* ---------- the moves, read once. A made one is a few key moments: a curve through them, looked at 30 times a second ---------- */
(() => {
    const got = {}; for (const [k, m] of Object.entries(MOVES)) {
        const s = atob(m.d), K = []; for (let f = 0; f < s.length / N; f++) { const p = new Float32Array(N); for (let j = 0; j < N; j++) { const v = (s.charCodeAt(f * N + j) << 24) >> 24; p[j] = j === 1 ? v / 2 + 50 : j < 3 ? v / 2 : v / 127; } K.push(p); }
        if (!m.t) { got["k " + k] = { n: K.length, secs: (m.v != null ? m.n : m.n - 1) / FPS, v: m.v || 0, loop: m.v != null, h: m.h ? m.h / (m.n - 1) : 0, F: K }; continue; }
        const T = m.t.map((x) => x / 100), end = T[T.length - 1] || 0.01, n = K.length < 2 ? 1 : Math.ceil(end * FPS) + 1, F = []; const slope = (i, j) => { if (i === 0 || i === K.length - 1) return 0; const a = (K[i][j] - K[i - 1][j]) / (T[i] - T[i - 1]), b = (K[i + 1][j] - K[i][j]) / (T[i + 1] - T[i]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };   // no swinging past a key
        for (let f = 0; f < n; f++) { const t = n < 2 ? 0 : (f / (n - 1)) * end; let i = 0; while (i < K.length - 2 && t > T[i + 1]) i++; const p = new Float32Array(N); if (K.length < 2) p.set(K[0]); else { const h = T[i + 1] - T[i], u = clamp((t - T[i]) / h, 0, 1), u2 = u * u, u3 = u2 * u; for (let j = 0; j < N; j++) p[j] = (2 * u3 - 3 * u2 + 1) * K[i][j] + (u3 - 2 * u2 + u) * h * slope(i, j) + (3 * u2 - 2 * u3) * K[i + 1][j] + (u3 - u2) * h * slope(i + 1, j); for (let j = 3; j < N; j += 3) { const l = Math.hypot(p[j], p[j + 1], p[j + 2]) || 1; p[j] /= l; p[j + 1] /= l; p[j + 2] /= l; } } F.push(p); }
        got["k " + k] = { n, secs: end, v: 0, loop: false, h: 0, F };
    }
    more(got);
})();

/* ---------- legs and arms put somewhere: the quick way, straight from the pose's own directions ---------- */
const X = [0, 0, 0], hipAt = (P, s) => { const k = s === "l" ? 1 : -1; X[0] = P[4] * P[8] - P[5] * P[7]; X[1] = P[5] * P[6] - P[3] * P[8]; X[2] = P[3] * P[7] - P[4] * P[6]; const l = Math.hypot(X[0], X[1], X[2]) || 1, a = (k * SIZE.hipX) / l, b = SIZE.hipY; return [P[0] + X[0] * a + P[3] * b, P[1] + X[1] * a + P[4] * b, P[2] + X[2] * a + P[5] * b]; };
/** Where the ankle is, seen from the player. */
export function ankle(P, s) { const h = hipAt(P, s), i = 3 + FOOT[s] * 3; return [h[0] + P[i] * SIZE.thigh + P[i + 3] * SIZE.shin, h[1] + P[i + 1] * SIZE.thigh + P[i + 4] * SIZE.shin, h[2] + P[i + 2] * SIZE.thigh + P[i + 5] * SIZE.shin]; }
/** Bend a leg or an arm (its two halves start at number i of the pose) so it reaches from a to b. The knee or elbow stays on the side it was on. */
function reach(P, i, a, b, l1, l2) {
    let x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], d = Math.hypot(x, y, z) || 1; x /= d; y /= d; z /= d; d = clamp(d, Math.abs(l1 - l2) + 2, l1 + l2 - 0.5); const q = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - q * q)); let hx = P[i] - P[i + 3], hy = P[i + 1] - P[i + 4], hz = P[i + 2] - P[i + 5]; if (Math.hypot(hx, hy, hz) < 0.08) { hx = P[6]; hy = P[7]; hz = P[8]; } const k = hx * x + hy * y + hz * z; hx -= x * k; hy -= y * k; hz -= z * k; const l = Math.hypot(hx, hy, hz) || 1; hx /= l; hy /= l; hz /= l;
    const ux = x * q + hx * h, uy = y * q + hy * h, uz = z * q + hz * h; P[i] = ux / l1; P[i + 1] = uy / l1; P[i + 2] = uz / l1; P[i + 3] = (x * d - ux) / l2; P[i + 4] = (y * d - uy) / l2; P[i + 5] = (z * d - uz) / l2;
}
const foot = (P, s, to) => reach(P, 3 + FOOT[s] * 3, hipAt(P, s), to, SIZE.thigh, SIZE.shin);
/** Turn a stretch of the pose by a around straight up. */
function yaw(P, list, a) { const c = Math.cos(a), s = Math.sin(a); for (const i of list) { const j = 3 + i * 3, x = P[j], z = P[j + 2]; P[j] = x * c + z * s; P[j + 2] = -x * s + z * c; } }

/* ---------- the ways to go, lined up so every one has its left foot furthest ahead at 0 ---------- */
const off = {}; function start(k) { if (off[k] != null) return off[k]; let best = -1e9, at = 0; for (let i = 0; i < 60; i++) { const P = pose(k, i / 60), d = ankle(P, "l")[2] - ankle(P, "r")[2]; if (d > best) { best = d; at = i / 60; } } return (off[k] = at); }
const at = (k, ph) => pose(k, ph + start(k)), GAIT = [["stand", 0], ["walk", 78], ["k jog", 215], ["run", 335]], STEPS_ = (k, v) => v / clip(k).v / clip(k).secs;
/** Which clip draws which move. m: also blend with this one by how high the ball is. foot, hand, head: what meets the ball. sole: from above. */
const DRAW = { pass: { c: "k pass", foot: 1 }, shot: { c: "k shot", foot: 1 }, lob: { c: "k lob", foot: 1 }, head: { c: "k head", head: 1 }, trap: { c: "k trap", foot: 1 }, tackle: { c: "k tackle", foot: 1 }, slide: { c: "k slide" }, step: { c: "k step" }, roll: { c: "k roll", foot: 1, sole: 1 }, turn: { c: "k turn", foot: 1, sole: 1 }, cut: { c: "k cut", foot: 1 }, stumble: { c: "k stumble" }, fall: { c: "k fall" }, toss: { c: "k toss" }, block: { c: "k block" }, save: { c: "k save", hand: 1 }, dive: { c: "k dive", m: "k diveHigh", hand: 1 }, scoop: { c: "k scoop", hand: 1 }, bowl: { c: "k bowl" }, punt: { c: "k punt" }, cheer: { c: "k punch" }, sad: { c: "k sad" } };
const SKILL = { step: 1, roll: 1, turn: 1, cut: 1, dive: 1 };   // these go to a side: act.side 1 is their own left

/** How far off the grass the game has them. During a move it is nothing: the moves have their own jumps. */
export const lift = (p) => (p.act ? 0 : Math.max(0, p.y || 0));
export function makeAnim() {
    let ph = Math.random(), from = null, fade = 0, fadeT = 0.14, was = "", last = null, S = null, legs = 0, lean = [0, 0], look = 0, nod = 0, quick = 0, crouch = 0, aim = null, aimId = -1, party = null; const pin = { l: null, r: null }, v0 = [0, 0];
    const go = (key, secs) => { if (key !== was) { was = key; if (last) { from = last; fade = fadeT = secs; } } };
    /** Standing, walking, running, going backward or sideways. */
    function loco(p, dt, w) {
        const c = Math.cos(p.face), s = Math.sin(p.face), f = p.vx * s + p.vz * c, l = p.vx * c - p.vz * s, v = Math.hypot(f, l), drib = p.ball && !p.hands; let way = v > 20 ? Math.atan2(l, f) : 0, P;
        const low = (p.jock || (p.gk && !p.hands && !w.dead)) && !drib && v < PACE.jog * 1.15 ? 1 : 0; crouch = damp(crouch, low, 8, dt); quick = damp(quick, drib ? 1 : 0, 8, dt);
        const sidew = Math.abs(way) > 0.8 && Math.abs(way) < 2.35, backw = Math.abs(way) >= 2.35 || (Math.abs(way) > 1.9 && !low);
        if (sidew && low && v > 30) { ph += dt * clamp(STEPS_("slide", v), 0.8, 2.6); legs = damp(legs, 0, 10, dt); P = mix(pose(p.gk ? "k ready" : "guard", ph * 0.3), pose("slide", ph, way > 0), smooth(v / 80)); }
        else {
            if (backw) way = wrap(way + Math.PI); legs = damp(legs, clamp(way, -1.25, 1.25), 13, dt);
            if (backw) { const u = smooth(v / 70), r = clamp(STEPS_("k back", v), 0.75, 2.4); ph += dt * lerp(0.4, r, u); P = mix(at("stand", ph), at("k back", ph), u); }
            else { let i = 0; while (i < GAIT.length - 2 && v > GAIT[i + 1][1]) i++; const [a, va] = GAIT[i], [b, vb] = GAIT[i + 1], u = clamp((v - va) / (vb - va), 0, 1), dash = smooth((v - 325) / 100), ra = i ? STEPS_(a, v) : 0.45, rb = STEPS_(b, v); ph += dt * clamp(lerp(ra, rb, u) * (1 + 0.22 * quick) * (1 - 0.1 * dash), 0.4, 2.7); P = mix(at(a, ph), at(b, ph), u); if (quick > 0.02 && i) P = mix(P, at("stand", 0), 0.2 * quick, ...LEG);
                if (dash > 0.01) { for (const j of [FOOT.l, FOOT.r, HAND.l, HAND.r]) P[5 + j * 3] *= 1 + 0.3 * dash; P[5] += 0.1 * dash; P[11] += 0.2 * dash; P[13] -= 0.2 * dash; } }   // with the ball: shorter, quicker steps. Flat out: longer ones, leaning in
            if (crouch > 0.02) { const k = crouch * (1 - smooth((v - 120) / 160)); if (k > 0.01) { const q = pose(p.gk ? "k ready" : "guard", ph * 0.3); P = v < 40 ? mix(P, q, k) : mix(P, q, k * 0.8, ...TOP); P[1] -= 4 * k * (v < 40 ? 0 : 1); } }
        }
        if (Math.abs(legs) > 0.02) { yaw(P, TURN_LEGS, legs); yaw(P, TURN_HIPS, legs * 0.6); } return P;
    }
    /** The ball, or any place, seen from the player. */
    const seen = (p, q) => { const c = Math.cos(p.face), s = Math.sin(p.face), x = q.x - p.x, z = q.z - p.z; return [x * c - z * s, q.y - lift(p), x * s + z * c]; };
    function act(p, dt, w) {
        const A = p.act, a = ACTS[A.k], D = DRAW[A.k]; if (!a || !D) return null; const secs = A.secs || a.secs, hit = A.hit != null ? A.hit : a.hit, t = A.t, v = Math.hypot(p.vx, p.vz), high = clamp(A.high || 0, 0, 1); let k = D.c, left = !!A.left;
        if (SKILL[A.k] && A.side) left = A.k === "dive" ? A.side < 0 : A.side < 0;
        if (A.k === "trap" && high > 0.35) k = "k chest"; else if (A.k === "save") k = high < 0.26 ? "k saveLow" : high < 0.62 ? "k save" : "k saveHigh"; else if (A.k === "cheer") { if (!party || party.id !== A.id) party = { id: A.id, k: v < 90 ? "k punch" : ["k plane", "k knees", "k punch"][(A.n || 0) % 3] }; k = party.k; if (k === "k plane" && v < 45) k = party.k = "k punch"; } else if (A.k === "sad" && (A.n || 0) % 2) k = "k droop";
        const C = clip(k), u = clamp(C.h ? (t < hit ? (t / hit) * C.h : C.h + ((t - hit) / (secs - hit)) * (1 - C.h)) : t / secs, 0, 1); go(k + A.id, A.k === "pass" || A.k === "trap" ? 0.07 : 0.09); let P;
        if (k === "k plane") { P = mix(loco(p, dt, w), pose(k, 0), smooth(t / 0.25) * (1 - smooth((t - secs + 0.3) / 0.3)), ...ARMS); const sw = Math.sin(t * 5) * 0.25; for (const i of [2, 6, 7, 8, 9, 10, 11]) { P[3 + i * 3 + 1] += sw * P[3 + i * 3]; } return P; }
        P = pose(k, u, left); if (D.m) P = mix(P, pose(D.m, u, left), high); ph += dt * 1.2;
        const out = smooth((u - 0.72) / 0.28); if (out > 0 && v > 60 && A.k !== "cheer") P = mix(P, loco(p, 0, w), out);   // running again by the end of it
        /* the foot, the hands or the head go to where the ball is, just before and just after they meet */
        if (hit != null && (D.foot || D.hand || D.head) && w.ball) {
            if (aimId !== A.id) { aimId = A.id; aim = null; } if (t <= hit + 0.02 || !aim) aim = seen(p, w.ball); const near = t < hit ? smooth((t - hit + 0.13) / 0.12) : 1 - smooth((t - hit) / (D.hand ? 0.2 : 0.12)); if (near > 0 && aim) {
                const s = left ? "l" : "r"; if (D.foot && k !== "k chest") { const g = ankle(P, s), to = D.sole ? [aim[0], aim[1] + BALL + 4.4, aim[2] - 4] : [aim[0] + (s === "l" ? 2 : -2), Math.max(5.5, aim[1] + 2), aim[2] - BALL - 8], d = Math.hypot(to[0] - g[0], to[1] - g[1], to[2] - g[2]), q = near * clamp(34 / Math.max(34, d), 0, 1); if (d < 70) foot(P, s, g.map((x, i) => x + (to[i] - x) * q)); }
                else if (D.head) { const y = headAt(P) + 3; P[1] += clamp(aim[1] - y, -14, 26) * near; } else if (D.hand) { const B = skeleton(P); for (const [h, i, e, x] of [["l", 3, 5, 6], ["r", 6, 8, -6]]) { const sh = B[i][0], g = B[e][0], o = [aim[0] - sh[0], aim[1] - sh[1], aim[2] - sh[2]], d = Math.hypot(...o) || 1, q = near * clamp(46 / Math.max(46, Math.hypot(aim[0] - g[0], aim[1] - g[1], aim[2] - g[2])), 0, 1), keep = Math.max(0, d - 9) / d; reach(P, 3 + HAND[h] * 3, sh, g.map((v_, j) => v_ + (sh[j] + o[j] * keep + (j === 0 && A.k !== "dive" ? x : 0) - v_) * q), SIZE.upper, SIZE.fore); } }
            }
        } return P;
    }
    const headAt = (P) => P[1] + SIZE.spine * (0.42 * P[4] + 0.58 * P[10]) + SIZE.neck * P[10] + SIZE.head * P[16];
    /** A foot on the grass stays where it came down until it lifts. */
    function plant(P, p, dt) {
        const c = Math.cos(p.face), s = Math.sin(p.face); for (const k of ["l", "r"]) {
            const a = ankle(P, k), low = a[1] < 9.5 && lift(p) < 2, wx = p.x + a[0] * c + a[2] * s, wz = p.z - a[0] * s + a[2] * c; let q = pin[k]; if (!low) { pin[k] = null; continue; } if (!q) { pin[k] = { x: wx, z: wz, u: 1 }; continue; }
            const dx = q.x - wx, dz = q.z - wz, d = Math.hypot(dx, dz); if (d > 20) { pin[k] = { x: wx, z: wz, u: 1 }; continue; } const u = 1 - smooth((d - 9) / 11); q.x -= dx * (1 - Math.exp(-2.5 * dt)); q.z -= dz * (1 - Math.exp(-2.5 * dt)); foot(P, k, [a[0] + (dx * c - dz * s) * u, a[1], a[2] + (dx * s + dz * c) * u]);
        }
    }
    function step(p, dt, w) {
        const A = p.act; let P = A ? act(p, dt, w) : null; const did = !!P; if (!P) { go(p.hands ? "h" : p.jock ? "j" : p.ball ? "b" : "f", 0.17); P = loco(p, dt, w); }
        if (p.hands && !A) P = mix(P, pose(p.gk ? "k carry" : "k over", 0), 1, ...ARMS);
        /* eyes on the ball, or on what the game says they look at */
        const q = p.look ? seen(p, { x: p.look[0], y: p.look[1], z: p.look[2] }) : w.ball ? seen(p, w.ball) : null, still = !did || (A.k === "pass" && A.t > 0.2); if (q) { const a = Math.atan2(q[0], q[2]), f = Math.hypot(q[0], q[2]); look = damp(look, Math.abs(a) > 2.2 ? 0 : clamp(a, -1.1, 1.1), 9, dt); nod = damp(nod, clamp((q[1] - 104) / Math.max(90, f), p.ball ? -0.32 : -0.5, 0.75), 9, dt); if (still) { const H = new Float32Array(P); H[15] = 0; H[16] = 1; H[17] = -nod; H[18] = Math.sin(look); H[19] = nod; H[20] = Math.cos(look); P = mix(P, H, 0.85, 15, 21); } }
        /* the body leans into a start, a stop and a turn */
        const ax = dt > 0 ? (p.vx - v0[0]) / dt : 0, az = dt > 0 ? (p.vz - v0[1]) / dt : 0; v0[0] = p.vx; v0[1] = p.vz; const c = Math.cos(p.face), s = Math.sin(p.face), gx = clamp(ax / 3600, -0.3, 0.3), gz = clamp(az / 3600, -0.3, 0.3); lean[0] = damp(lean[0], gx * c - gz * s, 7, dt); lean[1] = damp(lean[1], gx * s + gz * c, 7, dt); if (!did) { for (const i of [0, 2]) { P[3 + i * 3] += lean[0] * (i ? 1 : 0.7); P[5 + i * 3] += lean[1] * (i ? 1 : 0.7); } }
        if (fade > 0 && from) { fade -= dt; P = mix(from, P, smooth(1 - Math.max(0, fade) / fadeT)); } last = P;
        if (w.near && dt < 0.1) { if (last === P) P = new Float32Array(P); plant(P, p, dt); } else pin.l = pin.r = null;
        S = P; return P;
    }
    const world = (p, q) => { const c = Math.cos(p.face), s = Math.sin(p.face); return [p.x + q[0] * c + q[2] * s, lift(p) + q[1], p.z - q[0] * s + q[2] * c]; };
    return { step, hands(p) { if (!S) return [p.x, 80, p.z]; const B = skeleton(S), o = [0, 0, 0], one = p.act && p.act.k === "bowl" && p.act.t > 0.08 ? (p.act.left ? 5 : 8) : 0; if (one) { const [w, F] = B[one]; return world(p, w.map((v, c) => v - F[1][c] * 10 + (c === 1 ? 2 : 0))); } for (const i of [5, 8]) for (let c = 0; c < 3; c++) o[c] += (B[i][0][c] - B[i][1][1][c] * 6) / 2; return world(p, o); }, at: (p, i) => (S ? world(p, skeleton(S)[i][0]) : [p.x, 60, p.z]) };
}
