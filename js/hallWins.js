/* Where the hall's pillars stand along its long walls (z), and its high windows in the left wall between them (Dec 23 2026, QUEUE 355). Eddie: "When you look
   outside ... outside a window inside the arcade, you can see the lighthouse". Inside, js/hallPlace.js puts the windows here and hangs a picture of the
   way to the lighthouse beyond them; outside, js/coastLand.js lights the same windows on the hall's front. Numbers only.
   Dec 23, later (QUEUE 361): the hall inside is longer than its front outside, whose island ends there, so the two have their own numbers now: RIB and HIGH_WINS are the
   front's, as they were, and IN_RIB and IN_WINS are the hall's. */
import { Z, NZ, stop } from "./hallStops.js?v=5";
export const RIB = [-384, -248, -112, 24, 160, 296, 432], IN_RIB = [-560, -414, -214, -14, 186, 296, 432], HIGH_WIN = { y0: 214, y1: 281 };
/** [z from, to] of each high window: one between each pair of pillars, but not over the door to the lighthouse. */
const between = (e) => { const door = stop("coast").z, out = []; for (let i = 0; i + 1 < e.length; i++) { const a = e[i] + (i ? 9 : 4), b = e[i + 1] - (i + 2 < e.length ? 9 : 4); if (b - a > 40 && !(a < door && b > door)) out.push([a, b]); } return out; };
export const HIGH_WINS = between([-Z, ...RIB, Z]), IN_WINS = between([-NZ, ...IN_RIB, Z]);
/** Where the picture in those windows was taken from (tools/hub/hall/viewpic.sh, art/hall/seaview.webp): just outside them, looking out at the lighthouse. The hall hangs
    it d away, as big as the camera saw it, so it lines up with the real thing. Hall numbers; fov is up and down, in degrees. */
export const VIEW = { x: -350, y: 240, z: 190, pitch: 0.05, fov: 56, aspect: 3, d: 1500 };
