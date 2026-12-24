/* Mock-up only (Dec 23 2026, not hosted, not used by the site). The proposed new Student hub world: one town island with the main lobby in the middle,
   everything leaving from its square, and the lighthouse + My Path islands pushed far out to sea, reached by a ferry from the harbor.
   Units as everywhere in the hub's 3D: a student stands about 97 tall. Town map: the lobby's front door at 0,0, facing +z (south, toward the harbor and the lighthouse).
   Every mock-up (map pictures and 3D shots) reads its places from here so they agree. */
export const LOBBY = { x: [-460, 460], z: [-700, 0], door: { x: 0, z: 0, w: 140, h: 240, faces: "+z" }, tower: { x: 0, z: -560, top: 640 }, name: "Main Lobby" };
export const SQUARE = { x: 0, z: 420, r: 320 };   // the town square in front of the lobby: compass rose (like today's PLAZA), lamps, benches, flags, a class notice kiosk
export const ARCADE = { x: [-1520, -560], z: [100, 740], door: { x: -560, z: 420, faces: "+x" }, name: "Arcade" };       // the hall, turned so its one front door faces the square
export const WARDROBE = { x: [560, 1080], z: [170, 670], door: { x: 560, z: 420, faces: "-x" }, name: "Wardrobe" };     // its own shop front on the square
export const PROMENADE = { z: [800, 880], x: [-1400, 1100] };   // a seaside walk along the town's south shore
export const DOCK = { from: { x: 0, z: 880 }, to: { x: 0, z: 1240 }, w: 120, gate: { x: 0, z: 900 }, kiosk: { x: -95, z: 980, words: "Ferry to My Path" } };
export const BERTH = { x: 115, z: 1215, yaw: 0 };              // where the ferry waits, bow toward the lighthouse (+z)
export const TOWN_ISLE = { x: [-1750, 1300], z: [-950, 900], r: 260 };   // rounded rectangle of land; beach round it; the dock runs out past its shore
/** The lighthouse is now far out: in town units it stands at 0, LIGHT_Z. In My Path's own map (js/pathMap.js) it is 0,0 with its door toward -z, which is now toward the town,
    and the 76-degree wedge js/pathMap.js already keeps free of islands (ARCADE) is where the ferry comes in. */
export const LIGHT_Z = 6200;
export const LIGHT_DOCK = { x: 0, z: LIGHT_Z - 640 };          // the lighthouse's landing, inside the free wedge
export const ROUTE = [[BERTH.x, BERTH.z + 40], [650, 2400], [520, 4300], [60, LIGHT_DOCK.z - 30]];   // the ferry's way out (smooth curve through these); back is the same way reversed
export const RIDE_S = 10;                                      // seconds the ride takes (skippable)
/** My Path's map to town units: (px, pz) on js/pathMap.js -> (px, pz + LIGHT_Z). */
export const fromPath = (px, pz) => [px, pz + LIGHT_Z];
