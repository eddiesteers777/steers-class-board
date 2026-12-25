/* ==========================================
   Anchor Board — what is outside the main lobby's windows (Dec 24 2026, QUEUE 375). Eddie: "the inside of where doors and such should make sense to the exterior".
   So the lobby looks out at the real town: art/harbor/lobbyview.webp is a picture of js/town3d.js itself, all the way round, taken from the place in the lobby where
   you stand (VIEW), with the lobby itself left out. It is hung on the town's own shape (js/townMap.js: the ground, the Arcade, the Wardrobe), so from VIEW every
   window shows just what is there, and it still lines up as you move to a door. One draw. After the town changes its looks, take it again: tools/hub/harbor/lobby/view.mjs.

   VIEW: where the picture was taken from, on the lobby's own map (0, 0 is the middle of the bow; -z is out of the front).
   spread(az), rise(el): where in the picture, 0 to 1, a direction is (degrees: right of straight ahead, and up). The front has most of the room in it. turn(), climb(): back again.
   hits(d): the place in the town, on the lobby's map, that you see from VIEW along d.
   townShape(): the town as one shape, to hang the picture on.
   sunOn(at, o): where the sun's light through a window falls on the floor. SUNWAY: the way sunlight goes, on the lobby's map (js/coastLight.js SUN).
========================================== */
import * as G from "./shape3d.js?v=2";
import { SUN } from "./coastLight.js?v=7";
import { ARCADEBOX, BAYBOX, WARDBOX, LOBBY, SIDE, CORNER, townToLobby, toTown, landD } from "./townMap.js?v=15";
const { D2R, clamp, mixN } = G;
export const VIEW = { x: 0, y: 104, z: 290 };
/** The picture: from FRONT degrees left to right of straight ahead takes SHARE of its width. Its foot, a line, and its top, in degrees up, and where the line is. */
const FRONT = 64, SHARE = 0.76, LOW = -9.5, KNEE = 23, TOP = 58, UPTO = 0.82;
export const spread = (az) => { const a = ((((az + 180) % 360) + 360) % 360) - 180, h = SHARE / 2; return a < -FRONT ? ((a + 180) / (180 - FRONT)) * (0.5 - h) : a > FRONT ? 0.5 + h + ((a - FRONT) / (180 - FRONT)) * (0.5 - h) : 0.5 + (a / FRONT) * h; };
export const turn = (u) => { const h = SHARE / 2; return u < 0.5 - h ? -180 + (u / (0.5 - h)) * (180 - FRONT) : u > 0.5 + h ? FRONT + ((u - 0.5 - h) / (0.5 - h)) * (180 - FRONT) : ((u - 0.5) / h) * FRONT; };
export const rise = (el) => clamp(el < KNEE ? ((el - LOW) / (KNEE - LOW)) * UPTO : UPTO + ((el - KNEE) / (TOP - KNEE)) * (1 - UPTO), 0, 1);
export const climb = (v) => (v < UPTO ? LOW + (v / UPTO) * (KNEE - LOW) : KNEE + ((v - UPTO) / (1 - UPTO)) * (TOP - KNEE));

/** The two buildings on the square as boxes on the lobby's map: [x0, x1, z0, z1, top]. */
const HOUSES = [[ARCADEBOX, 330], [BAYBOX, 330], [WARDBOX, 300]].map(([b, h]) => { const [a, c] = townToLobby(b.x0, b.z0), [d, e] = townToLobby(b.x1, b.z1); return [Math.min(a, d), Math.max(a, d), Math.min(c, e), Math.max(c, e), h]; });
const FAR = 2600, SEA = -46;
/** How far along d (level: one unit of it is one unit of floor) the outside of the lobby's own walls is: nothing of the town is hung nearer than that. */
const walls = (x, z) => { const T = LOBBY.THICK, r = LOBBY.R + T, b = VIEW.z * z, q = -b + Math.sqrt(b * b - VIEW.z ** 2 + r * r), side = (SIDE + T) / Math.max(1e-6, Math.abs(x)), back = z > 0 ? (LOBBY.BACK + T - VIEW.z) / z : Infinity; return VIEW.z + z * q < CORNER.z ? q : Math.min(side, back); };
export function hits(d) {
    const o = [VIEW.x, VIEW.y, VIEW.z]; let t = FAR / Math.hypot(d[0], d[2]);
    if (d[1] < 0) { t = Math.min(t, -o[1] / d[1]); const [x, z] = townToLobby(o[0] + d[0] * t, o[2] + d[2] * t); if (landD(x, z) > 0) t = Math.min(FAR / Math.hypot(d[0], d[2]), (SEA - o[1]) / d[1]); }
    for (const [x0, x1, z0, z1, h] of HOUSES) { let a = 0, b = Infinity; for (const [p, q, lo, hi] of [[o[0], d[0], x0, x1], [o[2], d[2], z0, z1], [o[1], d[1], 0, h]]) { if (Math.abs(q) < 1e-9) { if (p < lo || p > hi) b = -1; continue; } const m = (lo - p) / q, n = (hi - p) / q; a = Math.max(a, Math.min(m, n)); b = Math.min(b, Math.max(m, n)); } if (b > a && a > 1) t = Math.min(t, a); }
    { const l = Math.hypot(d[0], d[2]); t = Math.max(t, (walls(d[0] / l, d[2] / l) + 4) / l); }
    return [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
}
/** A direction from degrees round and up. */
export const aim = (az, el) => { const c = Math.cos(el * D2R); return [Math.sin(az * D2R) * c, Math.sin(el * D2R), -Math.cos(az * D2R) * c]; };
export function townShape(nu = 104, nv = 24) {
    const P = [], U = [], I = [], C = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = hits(aim(turn(u), climb(v))); P.push(...p); U.push(u, v); C.push(1, 1, 1); if (i && j) { const a = j * (nu + 1) + i, b = a - 1, c = a - nu - 1, e = c - 1; I.push(e, c, a, e, a, b); } }
    return { p: new Float32Array(P), n: new Float32Array(P.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), c: new Float32Array(C), t: new Float32Array(U), i: new Uint32Array(I) };
}

/* ---------- the sun: low over the harbor, so it comes in at the front ---------- */
export const SUNWAY = (() => { const [a, c] = toTown(0, 0), [x, z] = toTown(SUN[0], SUN[2]); return [x - a, -SUN[1], z - c]; })();   // toward the sun is (x, z) in town; the lobby's map is half a turn round, so away from it is the same two numbers there
/** Pieces of light on the floor from an opening: at(a, y) a place in it, panes [[a0, a1, y0, y1]], room: is this place on the floor of the room? -> [[four corners, how bright]] , farther ones fainter. */
export function sunOn(at, panes, room, n = 6) {
    const out = [], drop = (p) => { const k = p[1] / -SUNWAY[1]; return [p[0] + SUNWAY[0] * k, 0.95, p[2] + SUNWAY[2] * k, k]; };
    for (const [a0, a1, y0, y1] of panes) for (let i = 0; i < n; i++) { const q = [[a0, mixN(y0, y1, i / n)], [a1, mixN(y0, y1, i / n)], [a1, mixN(y0, y1, (i + 1) / n)], [a0, mixN(y0, y1, (i + 1) / n)]].map(([a, y]) => drop(at(a, y))); if (q.every((p) => room(p[0], p[2]))) out.push([q.map((p) => p.slice(0, 3)), Math.exp(-q[0][3] / 620)]); }
    return out;
}
