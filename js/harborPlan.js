/* ==========================================
   Anchor Board — where the harbor and the ferry's way are (Dec 24 2026, Anchor Harbor piece 2). Everything js/ferry3d.js, js/harbor.js and js/ride.js know about places
   comes through this one file.
   ONE LINE TO CHANGE: when js/townMap.js (piece 0, the shared floor plan) is on main, the block marked TOWN MAP below becomes
       export { DOCK, BERTH, LIGHT_Z, LIGHT_DOCK, ROUTE, RIDE_S, LOBBY, SQUARE, ARCADE, WARDROBE, PROMENADE, TOWN_ISLE } from "./townMap.js?v=1";
   and nothing else in these files changes. Units: a student is 97 tall. Town map: the lobby's front door at 0, 0, facing +z, toward the harbor and the lighthouse.
   Pure numbers: tools/hub/harbor/plan.test.mjs runs it in node.
========================================== */
/* ---------- TOWN MAP (the same numbers as the approved plan's floor plan) ---------- */
export const LOBBY = { x: [-460, 460], z: [-700, 0], tower: { x: 0, z: -560, top: 640 } }, SQUARE = { x: 0, z: 420, r: 320 };
export const ARCADE = { x: [-1520, -560], z: [100, 740] }, WARDROBE = { x: [560, 1080], z: [170, 670] };
export const PROMENADE = { z: [800, 880], x: [-1400, 1100] }, TOWN_ISLE = { x: [-1750, 1300], z: [-950, 900], r: 260 };
export const DOCK = { from: { x: 0, z: 880 }, to: { x: 0, z: 1240 }, w: 120, gate: { x: 0, z: 900 }, kiosk: { x: -95, z: 980 } };
export const BERTH = { x: 115, z: 1215, yaw: 0 };
export const LIGHT_Z = 6200, LIGHT_DOCK = { x: 0, z: LIGHT_Z - 640 };
export const ROUTE = [[BERTH.x, BERTH.z + 40], [650, 2400], [520, 4300], [60, LIGHT_DOCK.z - 30]], RIDE_S = 10;
/* ---------- end of TOWN MAP ---------- */

/** The height of the water on every map of the outside (js/pathIsles.js SEA). The dock's boards and the island's ground are at 0. */
export const SEA = -46;
/** The lighthouse's own map (js/pathMap.js: the tower at 0, 0, its door toward -z) and the town's: the same directions, only LIGHT_Z apart. */
export const toTown = (x, z) => [x, z + LIGHT_Z], toLight = (x, z) => [x, z - LIGHT_Z];

/** The lighthouse's landing, on the lighthouse's own map, inside the wedge js/pathMap.js keeps free of islands: a round deck, then a straight stage toward the town, open on its +x side. */
export const LANDING = { deck: { x: 0, z: LIGHT_DOCK.z - LIGHT_Z, r: 84 }, stage: { x: 0, z0: LIGHT_DOCK.z - LIGHT_Z - 72, z1: LIGHT_DOCK.z - LIGHT_Z - 320, half: 40 }, gate: { x: 0, z: -398, half: 54 } };
/** Where the ferry lies at the lighthouse, bow toward it. */
export const MOORED = { x: 98, z: LANDING.stage.z0 - 130, yaw: 0 };
