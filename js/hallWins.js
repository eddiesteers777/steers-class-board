/* Where the hall's pillars stand along its long walls (z), its high windows in the left wall between them, and the Wardrobe's two windows by its door (Dec 23 2026,
   QUEUE 355). Eddie: "When you look outside ... outside a window inside the arcade, you can see the lighthouse". One list for both sides of each wall (QUEUE 375: "the
   inside of where doors and such should make sense to the exterior"): inside, js/hallPlace.js and js/wardRoom.js make the windows here; outside, js/townFronts.js makes the
   very same ones in the buildings' walls. A wall with no window in this list has none on either side. Numbers only, on the hall's map. */
import { NZ, Z } from "./hallStops.js?v=13";
export const RIB = [-560, -414, -214, -14, 186, 296, 432], HIGH_WIN = { y0: 214, y1: 281 };
/** [z from, to] of each high window in the hall's left wall, which looks over the harbor: one between each pair of pillars. */
export const HIGH_WINS = (() => { const e = [-NZ, ...RIB, Z], out = []; for (let i = 0; i + 1 < e.length; i++) { const a = e[i] + (i ? 9 : 4), b = e[i + 1] - (i + 2 < e.length ? 9 : 4); if (b - a > 40) out.push([a, b]); } return out; })();
/** The Wardrobe's two windows, either side of its door, in the wall that looks at the square: [x from, to]. */
export const WARD_WIN = { y0: 44, y1: 152 }, WARD_WINS = [[-226, -96], [96, 226]];
/** Where the picture in the hall's windows was taken from (tools/hub/hall/viewpic.sh, art/hall/seaview.webp): just outside them, looking out over the harbor. The hall hangs
    it d away, as big as the camera saw it, so it lines up with the real thing. Hall numbers; fov is up and down, in degrees. */
export const VIEW = { x: -350, y: 240, z: 190, pitch: 0.05, fov: 56, aspect: 3, d: 1500 };
/** The board game room's three windows (Dec 24 2026, QUEUE 383), in the wall that looks north over Harbor Park, [z from, to]: js/hallDen.js makes them inside, js/townFronts.js outside. */
export const DEN_WIN = { y0: 58, y1: 196 }, DEN_WINS = [[146, 236], [246, 326], [336, 426]];
/** The photograph of that room behind its windows, as the town shows it (art/hall/denin.webp, tools/hub/den/look.mjs): the upright plane in the room it was taken onto, deep behind the glass (hall x EAST - deep). */
export const DEN_LOOK = { z0: 40, z1: 532, y0: 4, y1: 290, deep: 170 };
/** Its hearth, on the wall that is the lane's outside: the middle (x), and the chimney's half width there and over the roof. */
export const HEARTH = { x: 590, w: 58, top: 40 };
