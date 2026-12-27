/* ==========================================
   Anchor Board — the places in Harbor Park, for its page and its map when it is open by itself (Dec 26 2026, QUEUE 400). Every number is js/parkMap.js's, on the town's map: x east, z south, so the park is where z is far under 0.
   PLACES: { id (the game, js/soloGames.js), g (its group), kind: "game", t, d, c, at: { x, z, yaw (radians) } where they stand to play, r: how near counts as standing there, pin: [x, z] the stand itself, dot: [x, z] on the map }
   Numbers only: tools/hub/areas.test.mjs runs this in node.
========================================== */
import { PLAY, STAND, PLACES as FIELDS, ARENA, BOWL, RIDGE } from "./parkMap.js?v=15";
const D2R = Math.PI / 180;
/** Where they start: just inside the park's gate, the field on the left and the court on the right. */
export const START = { x: 81, z: -1490, yaw: Math.PI, turn: 0.05 };
export const GROUPS = [["arena", "Tip Tide Arena"], ["bowl", "Full Tide Stadium"], ["ridge", "Riptide Stadium"], ...FIELDS.map((f) => [f.id, f.t])].filter(([g]) => PLAY.some((p) => p.on === g));
/** The three stadiums' islands are drawn at half size on the map, each drawn in to its own end of its bridge, so the park with its ten games stays big enough to read. INSET: where each one's bridge leaves the park. lay(x, z): where that is on the map. */
export const HALF = 0.5, INSET = { west: [BOWL.span.x1, BOWL.span.z], east: [ARENA.span.x0, ARENA.span.z], north: [RIDGE.span.x, RIDGE.span.z1] };
export const lay = (x, z) => { const q = x < INSET.west[0] ? INSET.west : x > INSET.east[0] ? INSET.east : z < INSET.north[1] ? INSET.north : null; return q ? [q[0] + (x - q[0]) * HALF, q[1] + (z - q[1]) * HALF] : [x, z]; };
/** Where a number on the map stands off its stand: the soccer field's and the court's stand along the same walk, and would lie on each other. */
const NUDGE = { field: [-150, 0], stripe: [-150, 0], hoop: [150, 0], key: [150, 0], fast: [150, 0] };
export const PLACES = GROUPS.flatMap(([g]) => PLAY.filter((p) => p.on === g)).map((p) => { const s = Math.sin(p.yaw * D2R), c = Math.cos(p.yaw * D2R); return { id: p.id, g: p.on, kind: "game", t: p.t, d: p.ask, c: p.c, at: { x: p.x + s * STAND.at, z: p.z + c * STAND.at, yaw: p.yaw * D2R + Math.PI }, r: 150, pin: [p.x, p.z], dot: lay(p.x + (NUDGE[p.id] || [0, 0])[0], p.z + (NUDGE[p.id] || [0, 0])[1]) }; });
/** What of the islands its map shows: [west, north, how wide, how tall]. */
const W0 = Math.round(lay(BOWL.isle.x - BOWL.isle.hx, 0)[0] - 150), E0 = Math.round(lay(ARENA.isle.x + ARENA.isle.hx, 0)[0] + 150);
const N0 = Math.round(lay(0, RIDGE.isle.z - RIDGE.isle.hz)[1] - 150); export const VIEW = [W0, N0, E0 - W0, 60 - N0];
