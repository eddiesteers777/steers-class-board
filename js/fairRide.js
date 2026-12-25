/* ==========================================
   Anchor Board — the zip line between the town and Fairwinds, in numbers (Dec 24 2026, QUEUE 384). Eddie: "make the way you get to it a zip line". Where the seat is at every moment and where the
   picture is taken from, so the town (js/hall3d.js) and the fair (js/fair3d.js) draw two halves of one ride. No page and no 3D: tools/hub/fair.test.mjs runs it in node.

   Everything is on the FAIR's map (js/fairPlan.js); the town turns it into its own with js/fairFar.js toTown. A ride has two parts, one for each place that draws it, and the page changes in between:
     leave   LEAVE s    off the tower you climbed, till you are out over the water
     arrive  ARRIVE s   on over the water, through the hoop of lights and onto the painted target
   Both stations are the same (js/fairZip.js station), facing each other. A station's own map: 0, 0 its middle on the ground, +z toward the other one, the launch tower at x = off, the landing at x = -off.

   on(which, x, y, z)     a place on a station's own map -> [x, y, z] on the fair's. which: "fair" or "town"
   when(part, k)          how far along the line, 0 to 1, k of the way through a part. It speeds up, then slows; the two parts meet at CUT at the same speed
   line(way, u)           the line itself there -> [x, y, z]. way: "out" (town to fair) or "home"
   seat(way, u)           where the seat hangs and its student sits -> { x, y, z (the line), feet: [x, y, z], yaw, tilt (radians, leaning back a little as it flies) }
   climb(k)               up the winding stair and across to the seat -> { x, y, z, yaw } on the station's own map, feet
   eyes(way, u), chase(way, u)   the picture as they see it themselves; and from behind, with them in it -> { p, t, fov }
   BOARD, ASHORE          where you stand to get on; where you stand when you have come in -> { x, z, yaw } on the station's own map
========================================== */
import { ZIP } from "./fairPlan.js?v=1";
export const LEAVE = 3, ARRIVE = 3.6, CLIMB = 2.2, CUT = 0.42;
const WAIT = 0.3, D2R = Math.PI / 180, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, soft = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const LONG = ZIP.far - ZIP.z;
export const on = (which, x, y, z) => (which === "town" ? [ZIP.x - x, y, ZIP.far - z] : [ZIP.x + x, y, ZIP.z + z]);
/** The station a part of a ride is at. */
export const at = (way, part) => ((way === "out") === (part === "leave") ? "town" : "fair");
/** How fast it is going where the two parts meet, in line lengths a second. */
export const PACE = (CUT * 2) / (LEAVE - WAIT);
export function when(part, k) {
    k = clamp(k); if (part === "leave") return CUT * clamp((k * LEAVE - WAIT) / (LEAVE - WAIT)) ** 2;
    const a = PACE * ARRIVE, k2 = k * k, k3 = k2 * k; return CUT + (k3 - 2 * k2 + k) * a + (3 * k2 - 2 * k3) * (1 - CUT);
}
const dip = (u) => mix(ZIP.high + ZIP.hang, ZIP.low + ZIP.hang, u) - ZIP.sag * 4 * u * (1 - u);
export function line(way, u) { const s = u * LONG, out = way === "out"; return [ZIP.x + (out ? -ZIP.off : ZIP.off), dip(u), out ? ZIP.far - s : ZIP.z + s]; }
export function seat(way, u) {
    const [x, y, z] = line(way, u), dir = way === "out" ? -1 : 1, tilt = -7 * D2R * soft(u / 0.05) * soft((1 - u) / 0.06), h = ZIP.hang + 1;
    return { x, y, z, feet: [x, y - h * Math.cos(tilt), z - dir * h * Math.sin(tilt)], yaw: dir > 0 ? 0 : Math.PI, tilt };
}
/** The stair winds up a mast at the tower's side (js/fairZip.js station: the same numbers). */
const STAIR = { x: ZIP.off + 124, z: -26, a0: 200, turn: 500, r: 38, steps: 27 };
export const BOARD = { x: STAIR.x - 34, z: -106, yaw: 0.36 }, ASHORE = { x: -ZIP.off - 38, z: -106, yaw: Math.PI };
export function climb(k) {
    const top = 0.8, step = (i) => { const a = (STAIR.a0 + (STAIR.turn * i) / STAIR.steps) * D2R; return [STAIR.x + Math.sin(a) * STAIR.r, (ZIP.high * i) / STAIR.steps, STAIR.z + Math.cos(a) * STAIR.r, a]; };
    const path = (t) => { t = clamp(t); if (t < 0.08) { const [x, y, z] = step(1), u = t / 0.08; return [mix(BOARD.x, x, u), y * u, mix(BOARD.z, z, u)]; } if (t < top) return step(1 + ((t - 0.08) / (top - 0.08)) * (STAIR.steps - 1)); const [x, , z] = step(STAIR.steps), u = (t - top) / (1 - top); return [mix(x, ZIP.off, u), ZIP.high, mix(z, 0, soft(u))]; };
    const e = mix(k, soft(k), 0.5), [x, y, z] = path(e), [x2, , z2] = path(e + 0.012), [x0, , z0] = path(e - 0.012), turn = Math.atan2(x2 - x0, z2 - z0), last = soft((k - 0.86) / 0.14); return { x, y, z, yaw: turn + Math.atan2(Math.sin(-turn), Math.cos(-turn)) * last };
}
export function eyes(way, u) { const s = seat(way, u), dir = way === "out" ? -1 : 1, [, y, z] = [0, s.feet[1] + 88, s.feet[2]], near = soft((u - 0.7) / 0.3); return { p: [s.x, y, z + dir * 4], t: [s.x + (way === "out" ? -20 : 20) * (1 - near), y - mix(46, 30, near) + 30 * soft(u / 0.1) * (1 - near), z + dir * 600], fov: 62 }; }
export function chase(way, u) { const [x, y, z] = line(way, u), dir = way === "out" ? 1 : -1, in2 = soft((u - 0.72) / 0.28); return { p: [x - dir * mix(104, 58, in2), y - mix(40, 22, in2), z + dir * mix(206, 250, in2)], t: [x - dir * mix(20, 6, in2), y - mix(62, 104, in2), z - dir * 760 * mix(1, 0.4, in2)], fov: 60 }; }
void TAU;
