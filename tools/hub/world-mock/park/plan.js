/* Mock-up only (Dec 24 2026, not hosted, not used by the site). Harbor Park: a soccer field and a basketball court on the back of the island, behind the Main Lobby, on the
   opposite side from the dock (Eddie, Dec 24). Same map and units as ../layout.js: a student stands 97 tall, 0,0 is the lobby's front door, +z is south toward the dock.
   Nothing the island plan already placed has moved. Only the island's north shore moves out, from z -950 to z -2560.
   The field is a coordinate plane: 16 by 10 squares, SQ units each, 0,0 at the center spot, x to the east, y to the north.
   The court is real size for its kind, 12 m by 20 m, MT units to a meter. */
export const SQ = 85, MT = 60;
export const NORTH = -2560;
export const FIELD = { x: [-1430, -70], z: [-1910, -1060], cx: -750, cz: -1485 };
export const COURT = { x: [190, 910], z: [-2230, -1030], cx: 550, cz: -1630, hoop: 2, key: { w: 4, l: 6, r: 2 }, three: 6.5 };   // meters from the baseline
export const GATE = { x: 40, z: -962 }, LOOKOUT = { x: 40, z: -2390, r: 92 };
/** Paving, as in the town's scene.js: [x0, z0, x1, z1]. A lane each side of the lobby from the square, a cross walk behind it, and a walk between the field and the court to a lookout. */
export const WALKS = [[-540, 62, -260, 128], [260, 62, 575, 128], [-575, -862, -500, 62], [500, -862, 575, 62], [-575, -952, 980, -862], [-20, -2330, 100, -952]];
/** The two playing places with their edges: nothing grows there and the ground is lowered under them. */
export const PLOTS = [[FIELD.x[0] - 130, FIELD.z[0] - 46, FIELD.x[1] + 44, FIELD.z[1] + 46], [COURT.x[0] - 44, COURT.z[0] - 60, COURT.x[1] + 44, COURT.z[1] + 60]];
export const STANDS = [[FIELD.cx - 420, FIELD.z[0] - 230, FIELD.cx + 420, FIELD.z[0] - 60], [COURT.x[1] + 60, COURT.cz - 330, COURT.x[1] + 205, COURT.cz + 330]];
/** Field squares to town units, and meters on the court (from the south-west corner, y toward the north) to town units. */
export const onField = (x, y) => [FIELD.cx + x * SQ, FIELD.cz - y * SQ];
export const onCourt = (x, y) => [COURT.x[0] + x * MT, COURT.z[1] - y * MT];
