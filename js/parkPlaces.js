/* ==========================================
   Anchor Board — the places in Harbor Park, for its page and its map when it is open by itself (Dec 26 2026, QUEUE 400). Every number is js/parkMap.js's, on the town's map: x east, z south, so the park is where z is far under 0.
   PLACES: { id (the game, js/soloGames.js), g (its group), kind: "game", t, d, c, at: { x, z, yaw (radians) } where they stand to play, r: how near counts as standing there, pin: [x, z] the stand itself, dot: [x, z] on the map }
   Numbers only: tools/hub/areas.test.mjs runs this in node.
========================================== */
import { PLAY, STAND, PLACES as FIELDS, ARENA, BOWL } from "./parkMap.js?v=14";
const D2R = Math.PI / 180;
/** Where they start: just inside the park's gate, the field on the left and the court on the right. */
export const START = { x: 81, z: -1490, yaw: Math.PI, turn: 0.05 };
export const GROUPS = [["arena", "Tip Tide Arena"], ["bowl", "Full Tide Stadium"], ...FIELDS.map((f) => [f.id, f.t])].filter(([g]) => PLAY.some((p) => p.on === g));
/** Where a number on the map stands off its stand: the soccer field's and the court's stand along the same walk, and would lie on each other. */
const NUDGE = { field: [-150, 0], stripe: [-150, 0], hoop: [150, 0], key: [150, 0], fast: [150, 0] };
export const PLACES = GROUPS.flatMap(([g]) => PLAY.filter((p) => p.on === g)).map((p) => { const s = Math.sin(p.yaw * D2R), c = Math.cos(p.yaw * D2R); return { id: p.id, g: p.on, kind: "game", t: p.t, d: p.ask, c: p.c, at: { x: p.x + s * STAND.at, z: p.z + c * STAND.at, yaw: p.yaw * D2R + Math.PI }, r: 150, pin: [p.x, p.z], dot: [p.x + (NUDGE[p.id] || [0, 0])[0], p.z + (NUDGE[p.id] || [0, 0])[1]] }; });
/** What of the islands its map shows: [west, north, how wide, how tall]. */
const W0 = BOWL.isle.x - BOWL.isle.hx - 150;
export const VIEW = [W0, -2900, ARENA.isle.x + ARENA.isle.hx + 150 - W0, 2900 + 60];
