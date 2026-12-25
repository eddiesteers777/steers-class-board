/* ==========================================
   Anchor Board — what is outside the board game room's windows (Dec 24 2026, QUEUE 383). Eddie: "make what they see on the outside of the window show what is actually on
   the outside of those windows." The room is on the north side of the Arcade, by the front, so its windows look over Harbor Park: the tennis court right outside, the
   soccer field behind it, then the sea. art/hall/denview.webp is a picture of js/town3d.js itself with the park built, taken from VIEW in the middle of the room with the
   Arcade left out. Like the main lobby's (js/lobbyView.js) it is hung on the real shape of the place (the ground, the lane's fence, the tennis screens, the net), so from
   VIEW every pane shows just what is there, and it still lines up as they walk about. One draw. After the park changes its looks, take it again: tools/hub/den/view.mjs.
   VIEW, and everything here: the hall's own map (js/hallStops.js); straight out of the windows is +x, right is +z.
   spread(az), rise(el): where in the picture, 0 to 1, a direction is, in degrees: right of straight out, and up. turn(), climb(): back again.
   hits(d): the place you see from VIEW along d.     parkShape(): that place as one shape, to hang the picture on.
========================================== */
import { EAST, WALL } from "./hallStops.js?v=13";
import { toTown, landD } from "./townMap.js?v=13";
export const VIEW = { x: 590, y: 92, z: 286 };
const D2R = Math.PI / 180, FAR = 2150, SEA = -46;
/** Straight pieces from degrees to share of the picture: most of it goes to what is seen from the middle of the room. */
const H = [[-83, 0], [-50, 0.13], [50, 0.87], [83, 1]], V = [[-58, 0], [-20, 0.12], [31, 0.88], [62, 1]];
/** The same for a shader: from, to, across and up (js/denSkin.js). */
export const LINES = [H, V].flatMap((L) => [0, 1].map((k) => L.map((q) => q[k].toFixed(3)).join(",")));
const along = (L, x, a, b) => { const n = L.length; if (x <= L[0][a]) return L[0][b]; for (let i = 1; i < n; i++) if (x <= L[i][a]) return L[i - 1][b] + ((x - L[i - 1][a]) / (L[i][a] - L[i - 1][a])) * (L[i][b] - L[i - 1][b]); return L[n - 1][b]; };
export const spread = (az) => along(H, az, 0, 1), turn = (u) => along(H, u, 1, 0), rise = (el) => along(V, el, 0, 1), climb = (v) => along(V, v, 1, 0);
/** What stands close enough to slide against the rest as they walk: flat walls { x | z: where, from, to: along it, top, soft: how far over that it goes back to where the sky is }. The lane's hedge fence, the court's low screens, its net, the fence at its far end, and the benches, the sign and the shelter behind it. */
const UP = [{ z: 484, from: 772, to: 1190, top: 156 }, { z: 466, from: 814, to: 1210, top: 74 }, { x: 814, from: 350, to: 466, top: 74 }, { z: 32, from: 860, to: 1262, top: 66 }, { z: -398, from: 806, to: 1310, top: 124 }, { x: 1322, from: -470, to: 520, top: 300, soft: 420 }];
export const aim = (az, el) => { const c = Math.cos(el * D2R); return [Math.cos(az * D2R) * c, Math.sin(el * D2R), Math.sin(az * D2R) * c]; };
/** all: with the walls that stand close, or only the ground and what is far. */
export function hits(d, all = true) {
    const o = [VIEW.x, VIEW.y, VIEW.z], l = Math.hypot(d[0], d[2]); let t = FAR / l;
    if (d[1] < 0) { t = Math.min(t, -o[1] / d[1]); if (landD(...toTown(o[0] + d[0] * t, o[2] + d[2] * t)) > 0) t = Math.min(FAR / l, (SEA - o[1]) / d[1]); }
    for (const w of UP) { if (!all && !w.soft) continue; const i = w.x == null ? 2 : 0, q = ((w.x == null ? w.z : w.x) - o[i]) / d[i], a = o[2 - i] + d[2 - i] * q, y = o[1] + d[1] * q; if (q > 0 && q < t && a > w.from && a < w.to && y < w.top + (w.soft || 0)) { const k = w.soft ? Math.max(0, (y - w.top) / w.soft) : 0; t = q + (t - q) * k * k * (3 - 2 * k); } }
    if (d[0] > 0) t = Math.max(t, (EAST + WALL + 3 - o[0]) / d[0]); t = Math.min(t, FAR / l);   // nothing of it is ever in the room
    return [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
}
/** The ground and what is far, in one piece, and each close wall as a flat of its own. The picture is thrown onto them from VIEW (js/denSkin.js), so they need no places on it. */
export function parkShape(nu = 112, nv = 40) {
    const P = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...hits(aim(turn(i / nu), climb(j / nv)), false)); if (i && j) { const a = j * (nu + 1) + i, b = a - 1, c = a - nu - 1, e = c - 1; I.push(e, a, c, e, b, a); } }
    for (const w of UP) if (!w.soft) { const k = P.length / 3; for (const [a, y] of [[w.from, 0], [w.to, 0], [w.to, w.top], [w.from, w.top]]) P.push(...(w.x == null ? [a, y, w.z] : [w.x, y, a])); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    return { p: new Float32Array(P), i: new Uint32Array(I) };
}
