/* ==========================================
   Anchor Board — the football stadium's island (Dec 27 2026): the soccer stadium's (js/bowlIsle.js) turned a quarter, with a little football field let into the stone, goal posts at both ends of it, and the lookout's edge
   paved where the bridge begins. Where everything stands is js/bowlIsle.js's, through js/parkMap.js ridgeOf().
     isle(k, uv)     everything but the plants, into the town's kit (js/townKit.js)
     isleShore()     its ground alone, plain: for js/seaWater.js
     islePlants      [[kind, x, z, high, y, lean]]      isleSolid   what stops you: [x, z, r]      BANNERS   [picture, x, z]
========================================== */
import * as G from "./shape3d.js?v=2";
import { tube, lathe, place } from "./coastSkin.js?v=10";
import { kit, into } from "./townKit.js?v=9";
import { BOWL, TURF, OVERLOOK, ridgeOf, bowlOf, RIDGE_TURN } from "./parkMap.js?v=16";
import { paintLine } from "./parkPlace.js?v=18";
import * as Twin from "./bowlIsle.js?v=4";
import { football, RED } from "./ridgeHouse.js?v=1";
const { WORLD, turned, mul } = G, [OX, OZ] = ridgeOf(0, 0), AT = [OX, 0, OZ], F = turned(WORLD, [0, RIDGE_TURN, 0]), over = ([x, z, ...more]) => [...ridgeOf(x, z), ...more];
export const isleShore = () => Twin.isleShore().map((g) => place(g, AT, F));
export const islePlants = Twin.islePlants.map(([kind, x, z, h, y, lean]) => [kind, ...ridgeOf(x, z), h, y, lean ? lean + (RIDGE_TURN * Math.PI) / 180 : lean]);
export const BANNERS = Twin.BANNERS.map(([id, x, z]) => [id, ...ridgeOf(x, z)]);
/** A soccer goal is filled across; between goal posts you can walk. */
const POST = 46; export const isleSolid = Twin.isleSolid.filter(([x, z]) => !(Math.abs(Math.abs(x - TURF.x) - 15) < 1 && Math.abs(z - BOWL.z) < TURF.hz + 40 && Math.abs(z - BOWL.z) > TURF.hz - 20)).map(over);
/** The little field: its edge, a line every five yards, hash marks, two end zones and a football in the middle. */
function field(f, X, Z, hw, hl, c, R) {
    const up = { out: [0, 1, 0] }, box = (x0, x1, z0, z1, y, q) => f.quad([X + x0, y, Z + z0], [X + x1, y, Z + z0], [X + x1, y, Z + z1], [X + x0, y, Z + z1], q, up), end = hl - 46; for (const s of [1, -1]) { box(-hw, hw, s > 0 ? end : -hl, s > 0 ? hl : -end, 0.8, s > 0 ? RED.brick : RED.orange); paintLine(f, X + s * hw, Z - hl, X + s * hw, Z + hl, 5, 1, c); paintLine(f, X - hw, Z + s * hl, X + hw, Z + s * hl, 5, 1, c); }
    for (let i = -5; i <= 5; i++) { const z = (i * end) / 5; paintLine(f, X - hw, Z + z, X + hw, Z + z, i ? 3 : 5, 1, c); if (R < 2 && i < 5) for (const s of [38, -38]) for (let j = 1; j < 4; j++) paintLine(f, X + s - 5, Z + z + (j * end) / 20, X + s + 5, Z + z + (j * end) / 20, 2, 1, c); }
    const n = 10, lens = (k, y, q) => { const at = (i, s) => { const t = (i / n) * 2 - 1; return [X + s * 30 * k * (1 - t * t), y, Z + t * 50 * k]; }; for (let i = 0; i < n; i++) f.quad(at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1), q, up); }; lens(1.12, 1.2, c); lens(1, 1.35, RED.leather); box(-2, 2, -20, 20, 1.5, c); for (let i = -2; i <= 2; i++) box(-8, 8, i * 9 - 1.5, i * 9 + 1.5, 1.55, c);
}
/** Goal posts to try a kick at: two padded feet, a bar, two uprights, low enough to see the game's sign over them. */
function goal(k, x, z, yaw, R) { const nu = [10, 8, 6][R], q = kit(), t = (a, b, r) => q.b.put("smooth", tube([a, b], r, RED.post, { nu, nv: 1 })); for (const s of [1, -1]) { t([s * POST, 0, 0], [s * POST, 112, 0], 3.2); q.b.put("smooth", lathe([s * POST, 0, 0], [[9, 0], [9, 36], [3.2, 38]], RED.wine, { nu })); } t([-POST, 52, 0], [POST, 52, 0], 3.2); into(k, q, [x, 0.8, z - Math.cos((yaw * Math.PI) / 180) * 20], yaw); }
export function isle(k, uv) {
    const q = kit(), a = bowlOf(OVERLOOK.x, OVERLOOK.z0), b = bowlOf(OVERLOOK.x, OVERLOOK.z1);
    Twin.isle(q, uv, { ball: football, field, goal, landing: { x0: a[0], x1: b[0], z: BOWL.z, w: OVERLOOK.w }, colors: { NV: RED.dark, GD: RED.orange, SNOW: RED.cream, GR: RED.brick, WARMER: mul(RED.orange, 0.95) } }); into(k, q, AT, RIDGE_TURN);
}
