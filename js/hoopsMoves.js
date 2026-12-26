/* ==========================================
   Anchor Board — how a ball player moves (Dec 26 2026, Harbor Hoops): recorded motion (js/hoopsMoves.data.js, made by tools/arena/run/moves.mjs), read at any moment, turned round for the
   other hand, and mixed. A pose: 57 numbers, seen from the player (x to their left, y up, z ahead): the hips' place, then 18 directions. No page and no network in here.
   pose(name, seconds or 0..1, { left, u }) -> Float32Array   mix(a, b, u) -> a new pose   clip(name) -> { n, secs, v, root }   more(clips) adds another game's (Harbor Kickoff)
========================================== */
import { MOVES } from "./hoopsMoves.data.js?v=1";
import { clamp, add, sub, mul, dot, cross, unit, len, at } from "./shape3d.js?v=2";
export const N = 57, FPS = 30;
const ready = {};
export function clip(k) {
    if (ready[k]) return ready[k]; const m = MOVES[k]; if (!m) throw new Error("no move " + k); const s = atob(m.d), B = new Int8Array(s.length); for (let i = 0; i < s.length; i++) B[i] = s.charCodeAt(i);
    const F = []; for (let f = 0; f < m.n; f++) { const p = new Float32Array(N); for (let j = 0; j < N; j++) { const v = B[f * N + j]; p[j] = j === 1 ? v / 2 + 50 : j < 3 ? v / 2 : v / 127; } F.push(p); }
    return (ready[k] = { n: m.n, secs: (m.v != null ? m.n : m.n - 1) / FPS, v: m.v || 0, loop: m.v != null, root: m.root || null, F });
}
/** Another game's moves, already read into the same frames: { name: { n, secs, v, loop, root, F } } (js/kickAnim.js). A name used here already must not be used again. */
export function more(clips) { Object.assign(ready, clips); }
const LR = [[6, 9], [7, 10], [8, 11], [12, 15], [13, 16], [14, 17]];
/** The same moment with left and right traded. */
export function mirror(p) { const o = new Float32Array(p); o[0] = -p[0]; for (let i = 0; i < 6; i++) o[3 + i * 3] = -p[3 + i * 3]; for (const [a, b] of LR) for (let c = 0; c < 3; c++) { const s = c ? 1 : -1; o[3 + a * 3 + c] = s * p[3 + b * 3 + c]; o[3 + b * 3 + c] = s * p[3 + a * 3 + c]; } return o; }
/** Where clip k is at u: a loop goes round (u: 0 to 1 is once), a move stops at its ends. */
export function pose(k, u, left = false) { const c = clip(k), n = c.n; let x, a, b; if (c.loop) { x = (((u % 1) + 1) % 1) * n; a = Math.floor(x) % n; b = (a + 1) % n; } else { x = Math.max(0, Math.min(1, u)) * (n - 1); a = Math.min(n - 1, Math.floor(x)); b = Math.min(n - 1, a + 1); } const p = mix(c.F[a], c.F[b], x - Math.floor(x)); return left ? mirror(p) : p; }
export function rootAt(k, u, left = false) { const c = clip(k), x = Math.max(0, Math.min(1, u)) * (c.n - 1), a = Math.min(c.n - 1, Math.floor(x)), b = Math.min(c.n - 1, a + 1), t = x - a, s = left ? -1 : 1, r = c.root[a].map((v, i) => v + (c.root[b][i] - v) * t); return [r[0] * s, r[1], r[2] * s]; }
export function mix(a, b, u, from = 0, to = N) { const o = new Float32Array(a); if (u <= 0) return o; for (let i = from; i < to; i++) o[i] = a[i] + (b[i] - a[i]) * u; for (let d = Math.max(3, from); d < to; d += 3) { const l = Math.hypot(o[d], o[d + 1], o[d + 2]); if (l > 1e-4) { o[d] /= l; o[d + 1] /= l; o[d + 2] /= l; } else { o[d] = b[d]; o[d + 1] = b[d + 1]; o[d + 2] = b[d + 2]; } } return o; }
/** Only an arm (or both): "l", "r". */
export const ARM = { l: [21, 30], r: [30, 39] };

/** The player's bones, 60 units to a meter. */
export const SIZE = { spine: 34, neck: 4, head: 12.6, shX: 14.6, shY: -4.4, upper: 19, fore: 17, hipX: 6.6, hipY: -3, thigh: 30, shin: 28, sole: 4.6 };
/* ---------- the skeleton a pose stands for ---------- */
const D = (P, i) => [P[3 + i * 3], P[4 + i * 3], P[5 + i * 3]];
const frame = (up, fwd) => { const Y = unit(up); let Z = sub(fwd, mul(Y, dot(fwd, Y))); Z = unit(Z); return [cross(Y, Z), Y, Z]; };
/** Turn frame F the shortest way so its up is Y. */
function bent(F, Y) { const a = F[1], c = clamp(dot(a, Y), -1, 1), x = cross(a, Y), s2 = dot(x, x); if (s2 < 1e-8) return c > 0 ? F : [mul(F[0], -1), Y, F[2]]; const k = (1 - c) / s2; return F.map((v) => add(add(mul(v, c), cross(x, v)), mul(x, dot(x, v) * k))); }
/** -> [place, frame] of: pelvis, chest, head, left upper arm, forearm, hand, right the same, left thigh, shin, foot, right the same. */
export function skeleton(P) {
    const S = SIZE, R = frame(D(P, 0), D(P, 1)), C = frame(D(P, 2), D(P, 3)), N = frame(D(P, 4), D(P, 5)), pelvis = [P[0], P[1], P[2]], chest = add(add(pelvis, mul(R[1], S.spine * 0.42)), mul(C[1], S.spine * 0.58)), head = add(add(chest, mul(C[1], S.neck)), mul(N[1], S.head)), out = [[pelvis, R], [chest, C], [head, N]];
    for (const [i, sx] of [[6, 1], [9, -1]]) { const u = unit(D(P, i)), f = unit(D(P, i + 1)), h = unit(D(P, i + 2)), sh = at(chest, C, sx * S.shX, S.shY, -0.3); let Z = sub(f, mul(u, dot(f, u))); const b = Math.hypot(...Z), keep = sub(C[2], mul(u, dot(C[2], u))); Z = add(mul(Z, 1.6), mul(keep, 0.35 * (1 - Math.min(1, b)))); const U = frame(mul(u, -1), len(Z) < 1e-3 ? C[2] : Z), W = bent(U, mul(f, -1)), el = add(sh, mul(u, S.upper)), wr = add(el, mul(f, S.fore)); out.push([sh, U], [el, W], [wr, bent(W, mul(h, -1))]); }
    for (const [i, sx] of [[12, 1], [15, -1]]) { const t = unit(D(P, i)), s = unit(D(P, i + 1)), f = unit(D(P, i + 2)), hp = at(pelvis, R, sx * S.hipX, S.hipY, 0), side = add(mul(t, 1), mul(s, -1)); let Z = sub(side, mul(t, dot(side, t))); Z = add(mul(Z, 2), mul(R[2], 0.5)); const Tn = frame(mul(t, -1), Z), kn = add(hp, mul(t, S.thigh)), L = bent(Tn, mul(s, -1)), an = add(kn, mul(s, S.shin)), y = unit(add([0, 1, 0], mul(L[1], 0.15))); let X = cross(y, f); X = unit(X); out.push([hp, Tn], [kn, L], [an, [X, cross(f, X), f]]); }
    return out;
}
