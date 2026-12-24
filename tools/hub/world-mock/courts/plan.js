/* Mock-up only (Dec 24 2026, not hosted, not used by the site). Harbor Park's next four places: sand volleyball, tennis, a baseball diamond and a track straight.
   Same map and units as ../layout.js and ../park/plan.js: a student stands 97 tall, 0,0 is the lobby's front door, +z is south toward the dock.
   Nothing already placed has moved. The only new land is a beach on the east side (BEACH). check.mjs proves the places and the sizes below.
   Every line keeps its sport's real proportions, at one scale for each place. What a student stands next to (nets, bases, plates) is the students' size, 60 units to a meter. Balls are drawn bigger than that, to be seen. */

/** How each place is drawn: units to a real meter or foot. Student size is 60 to a meter, or 18.288 to a foot. */
export const SCALE = { volley: 48, tennis: 9.5, baseball: 3.85, track: 50 }, BODY = 60, BODY_FT = 60 * 0.3048;

/** The real sizes, in each sport's own units. */
export const REAL = {
    volley: { unit: "m", long: 16, wide: 8, net: 8.5, netTall: 1, netTop: 2.24, post: 0.85, free: 3 },                    // beach volleyball
    tennis: { unit: "ft", long: 78, wide: 36, singles: 27, service: 21, post: 3, netMid: 3, netEnd: 3.5, mark: 4 / 12 },    // doubles, with the singles lines
    baseball: { unit: "ft", base: 90, pitch: 60.5, mound: 9, moundAt: 59, moundTall: 10 / 12, arc: 95, grass: 3, round: 13, box: [4, 6], fence: 320 },   // arc: the dirt, from the pitcher's plate; grass: how far inside the base lines it starts; round: the dirt circles at the bases
    track: { unit: "m", lane: 1.22, long: 100 },
};
/** Where this island's version is shorter than the real thing. */
export const SHORT = { fence: 200, run: 25, lanes: 4 };

const V = SCALE.volley, T = SCALE.tennis, S = SCALE.baseball, K = SCALE.track;
export const VOLLEY = { cx: 1462, cz: -1230, hw: (REAL.volley.wide / 2) * V, hl: (REAL.volley.long / 2) * V };
export const TENNIS = { cx: 885, cz: -380, hw: (REAL.tennis.wide / 2) * T, hs: (REAL.tennis.singles / 2) * T, hl: (REAL.tennis.long / 2) * T, sv: REAL.tennis.service * T };
/** Home plate is by the lane. First base is straight north of it, third base straight west, second base on the corner between them. */
export const BASEBALL = { home: [-720, -60], base: REAL.baseball.base * S, pitch: REAL.baseball.pitch * S, mound: REAL.baseball.mound * S, top: REAL.baseball.moundTall * BODY_FT, arc: REAL.baseball.arc * S, round: REAL.baseball.round * S, plate: REAL.baseball.round * S * 1.5, fence: SHORT.fence * S };
export const TRACK = { x0: -1475, z0: -2459, lane: REAL.track.lane * K, run: SHORT.run * K };   // the start line; runners go east, to the lookout

/** The ground each place takes up: [x0, z0, x1, z1]. Nothing grows there and the ground is lowered under it. */
export const PLOTS = [[1190, -1694, 1734, -766], [625, -820, 1145, 60], [-1515, -848, -632, 45], [-1560, -2474, -96, -2200]];
export const NAMES = ["Sand volleyball", "Tennis", "Baseball", "Track"];
/** Room kept beside them for shade, signs and lamps. */
export const KEEP = [[1150, -1800, 1760, -720], [-1560, -2510, -96, -2474], [-240, -2200, -96, -2160]];
/** The ways in, each off a walk that is already there. */
export const WALKS = [[980, -952, 1181, -862], [575, -330, 616, -260], [-623, -330, -575, -260], [-87, -2330, -20, -2250]];

/** The new beach: a rounded block of sand joined to the island's east shore. b: how far outside the old island a place is (minus: inside). */
export const BEACH = { x: [700, 1830], z: [-1834, -626], r: 230, old: 1300 };
export function beach(b, x, z) {
    const B = BEACH, qx = Math.abs(x - (B.x[0] + B.x[1]) / 2) - ((B.x[1] - B.x[0]) / 2 - B.r), qz = Math.abs(z - (B.z[0] + B.z[1]) / 2) - ((B.z[1] - B.z[0]) / 2 - B.r);
    const c = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - B.r, h = Math.max(0, 150 - Math.abs(b - c)); return Math.min(b, c) - (h * h) / 600;
}
const inBox = (x, z, pad) => ([a, b, c, d]) => x > a - pad && x < c + pad && z > b - pad && z < d + pad;
/** Places where nothing may grow any more: five of the park's palms stood on them. */
export const taken = (x, z) => PLOTS.some(inBox(x, z, 14)) || KEEP.some(inBox(x, z, 0)) || WALKS.some(inBox(x, z, 14)) || (Math.abs(x + 640) < 1 && Math.abs(z + 900) < 1);

/** Meters on the sand (from the middle of the net: x east, y north), feet on the tennis court (the same), feet on the diamond (from home: x toward third, y toward first), meters down the track (lane 1 to 4). */
export const onSand = (x, y) => [VOLLEY.cx + x * V, VOLLEY.cz - y * V];
export const onTennis = (x, y) => [TENNIS.cx + x * T, TENNIS.cz - y * T];
export const onDiamond = (x, y) => [BASEBALL.home[0] - x * S, BASEBALL.home[1] - y * S];
export const onTrack = (m, lane) => [TRACK.x0 + m * K, TRACK.z0 + (SHORT.lanes - lane + 0.5) * TRACK.lane];
