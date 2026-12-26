/* ==========================================
   Anchor Board — free drive's own places in kart country (Dec 26 2026, QUEUE 395): what there is to do, where it stands, and the ramps, pins, boards and signs that belong to it. Numbers first: the driving of it is
   js/kartRoam.js, what gets knocked over is js/kartLoose.js. The shape of this file (things, art, pieces) is js/kartThings.js's.
     SITES     everything there is to do: { id, name, kind, x, z, yaw (which way you go), r (the room it needs round x, z), keep: [[x0, z0, x1, z1, half its width] ...] (more ground to leave free) }
     taken(x, z, r) -> id or ""     OTHER BUILDERS: is this place, r wide, on ground that free drive needs? Put nothing solid there. (Grass, flowers and loose things are fine, except on a ramp's run-up.)
     SPAWNS    where free drive starts, by place: { x, z, yaw, v (already rolling) }, each pointed at something fun
     kinds: "jump" { ramp (x, z is its lip), strip, land: [from, to, half its width], stars: [m, m, m], hint }  "run" { gates: [[x, z] ...] }  "bend" { road, s0, s1 }  "speed" { road, s, goal }
            "bowl" { lane }  "ball" { hx, hz, goal }  "drop" { to }  "panel" { y }
========================================== */
import { ROADS, LEAP } from "./kartMap.js?v=1";
const D = Math.PI / 180, on = (x, z, deg, d) => [x + Math.sin(deg * D) * d, z + Math.cos(deg * D) * d];
/** A jump: its lip at x, z, flying toward deg (0 south, 90 east, 180 north, 270 west). run: how much run-up to keep free. land: where it comes down: [from, to, half its width], measured from the lip. */
const jump = (id, name, x, z, deg, run, land, ramp, more = {}) => ({ id, name, kind: "jump", x, z, yaw: Math.atan2(Math.sin(deg * D), Math.cos(deg * D)), r: 260, run, land, ramp, keep: [[...on(x, z, deg, -run), x, z, 230], [x, z, ...on(x, z, deg, land[1]), Math.max(land[2], 230)]], ...more });
const R = (w, l, h, shape = "kick") => ({ w, l, h, shape });
export const JUMPS = [
    jump("hop", "Over the Road", -1336, 8215, 156.5, 1500, [700, 1700, 300], R(200, 230, 150)),
    jump("kickoff", "Kickoff", 200, 4080, 0, 1100, [650, 1700, 400], R(200, 230, 130)),
    jump("inlet", "Inlet Hop", 8880, 2150, 180, 900, [1000, 1900, 300], R(180, 230, 150)),
    jump("sound", "The Long Way Over", 10600, 2060, 180, 1000, [1450, 2600, 320], R(180, 240, 150), { strip: 420 }),
    jump("lagoon", "Lagoon Leap", 3300, 2010, 184, 1500, [1500, 2700, 340], R(190, 240, 150), { strip: 420 }),
    jump("dune", "Dune Hop", 10900, 3680, 180, 1300, [600, 1500, 300], R(170, 210, 110)),
    jump("barrels", "Nine Barrels", 6500, 3480, 90, 1000, [700, 1600, 280], R(180, 230, 150)),
    jump("miller", "Miller's Leap", 7150, -6050, 270, 1000, [1100, 2400, 420], R(180, 220, 90)),
    jump("overmill", "Over the Climb", 7820, -5560, 0, 1200, [1000, 2300, 420], R(180, 220, 100)),
    jump("leap", "The Leap", LEAP.from[0], LEAP.from[1], 101, 900, [1300, 3000, 310], null),
    jump("rim", "Off the Rim", -3960, -5080, 250, 700, [1200, 3000, 500], R(180, 200, 70)),
    jump("tunnel", "Over the Tunnel", 430, -2960, 72, 600, [1000, 2400, 460], R(170, 200, 60)),
    jump("hump", "Log Hump", -9950, -2700, 180, 900, [200, 1300, 300], null),
    jump("ridge", "Ridge Drop", -7990, 1200, 140, 800, [900, 2200, 420], R(180, 210, 90)),
    jump("sundown", "Sundown Drop", -10240, 2250, 270, 800, [800, 1900, 380], R(180, 210, 70)),
    jump("cove", "Cove Crossing", 2680, -8430, 90, 900, [1450, 2500, 320], R(180, 240, 150), { strip: 420 }),
    jump("hay", "Hay Jump", -7050, 4000, 160, 900, [600, 1500, 280], R(180, 220, 140)),
];
/** Ring runs: [x, z] or [x, z, up] (up: that high over the ground, for the ones in the air), the first is the start, the last the finish. */
const run = (id, name, gates) => ({ id, name, kind: "run", x: gates[0][0], z: gates[0][1], yaw: Math.atan2(gates[1][0] - gates[0][0], gates[1][1] - gates[0][1]), r: 230, gates, keep: gates.slice(1).map((g, i) => [gates[i][0], gates[i][1], g[0], g[1], 170]) });
export const RUNS = [
    run("yardrun", "Boatyard Run", [[5900, 2300], [6900, 2300], [8000, 2750], [8880, 1350, 260], [8600, 100], [7300, -700], [6300, 200], [6500, 1200], [7400, 1700], [8000, 2750], [7300, 3480, 200], [8500, 3480]]),
    run("millrun", "Up to the Windmill", [[9780, 2700], [9850, 1000], [9450, -950], [7900, -1745], [7480, -2320], [6700, -3480], [7900, -4300], [9500, -4700], [10280, -5700], [9800, -7000], [8650, -7480], [7900, -7060], [7560, -6350]]),
    run("pinerun", "Through the Pines", [[-6500, -2300], [-6900, -900], [-7600, 200], [-8900, 420], [-9900, 1300], [-10500, 2700], [-10450, 4100], [-9900, 5300], [-8600, 5900], [-7500, 5100], [-7400, 3700], [-7150, 2500]]),
    run("tiderun", "Tide Run", [[9000, 7700], [10300, 7100], [11050, 6000], [10900, 4600], [10900, 3100], [10600, 1250, 260], [10700, 0], [10950, -1300], [10900, -2600], [10300, -3500]]),
    run("skiprun", "Hop, Skip and Splash", [[-1700, 9050], [-1000, 7440, 260], [-100, 6330], [1560, 5700], [2700, 4700], [3390, 3400], [3250, 1250, 330], [3000, -100], [1500, 160], [-300, 250, 150], [-1600, 900], [-900, 2280], [100, 3200], [200, 4700, 230], [200, 5350]]),
    run("toprun", "Up and Over", [[-2700, -7500], [-4500, -6500], [-5150, -4900], [-4900, -3100], [-3700, -1900], [-1900, -1650], [-350, -2500], [80, -4100], [-450, -5700], [-1950, -6200], [-3350, -5600], [-3650, -4350], [-2700, -3700], [-350, -4240, 160], [900, -4490]]),
];
/** Bends to slide round: the road and from where to where along it. */
const bend = (id, name, road, from, to) => { const r = ROADS[road], s0 = r.find(...from), s1 = r.find(...to), d = r.dir(s0), [x, z] = r.at(s0); return { id, name, kind: "bend", road, s0, s1, x, z, yaw: Math.atan2(d[0], d[1]), r: r.half, keep: [] }; };
export const BENDS = [bend("westbend", "West Bend", "harbor", [-3600, 5560], [-2900, 7690]), bend("canyonbend", "Canyon Bend", "pine", [1500, -2960], [2100, -120]), bend("millbend", "Windmill Bend", "kettle", [9300, -4640], [9600, -7300])];
/** Signs that tell how fast you came past. */
const speed = (id, name, road, at) => { const r = ROADS[road], s = r.find(...at), d = r.dir(s), [x, z] = r.at(s); return { id, name, kind: "speed", road, s, x, z, yaw: Math.atan2(d[0], d[1]), r: r.half, keep: [] }; };
export const SPEEDS = [speed("beachspeed", "Beach Straight", "harbor", [4900, 7790]), speed("pinespeed", "Pine Straight", "pine", [-600, 250]), speed("covespeed", "Cove Straight", "kettle", [2600, -6850])];
/** Something to bring somewhere: from x, z to `to`. */
const drop = (id, name, what, x, z, to) => ({ id, name, kind: "drop", what, x, z, yaw: Math.atan2(to[0] - x, to[1] - z), r: 200, to, keep: [[to[0], to[1], to[0], to[1], 240]] });
export const DROPS = [drop("ropes", "Ropes for the Beach", "crate", 6500, 750, [10750, 5450]), drop("lanterns", "Lanterns for the Cove", "crate", -2350, 8750, [2300, -7900]), drop("pumpkins", "Pumpkins for the Fair", "pumpkin", -6200, 800, [700, 9450]), drop("flour", "Flour from the Mill", "crate", 8850, -6050, [-3000, 3300])];
/** Bowling in the Meadow: the lane goes north from its start ring; the ten pins stand at the far end. */
export const BOWL = { id: "bowl", name: "Meadow Bowling", kind: "bowl", x: -6500, z: 3720, yaw: Math.PI, r: 260, lane: { x: -6500, z0: 3520, z1: 1320, half: 260 }, ball: [-6500, 3080], pins: [-6500, 1980], keep: [[-6500, 3900, -6500, 1000, 420]] };
/** Big Ball Field: half its length (x) and width (z), and the goals at its two ends. */
export const BALL = { id: "ball", name: "Big Ball", kind: "ball", x: 200, z: 5350, yaw: Math.PI / 2, r: 0, hx: 1000, hz: 650, goal: { half: 260, high: 260, deep: 150 }, keep: [[-1000, 5350, 1400, 5350, 760]] };
/** Twenty painted panels to find and break: [x, z, deg it faces, how high over the ground]. */
export const PANELS = [
    ["over the road", -900, 7200, 156, 170], ["over the lagoon", 3260, 1400, 184, 330], ["over the inlet", 10600, 1500, 180, 270], ["off the mill", 6450, -6050, 270, 500], ["under the ridge", -7100, 330, 140, 60],
    ["at the top of the Kettle", -1950, -4850, 250, 0], ["in the crater", -2500, -4300, 100, 0], ["behind the peak", -1700, -5300, 200, 0], ["in the tunnel", -2500, -3560, 90, 0], ["by the tunnel's far end", 1250, -3400, 60, 0],
    ["on the ridge", -9950, 1500, 180, 0], ["on the west beach", -11450, 3400, 180, 0], ["in the far north west", -8300, -8300, 45, 0], ["in the cove", 3350, -8080, 90, 0], ["behind the windmill", 9000, -6900, 120, 0],
    ["beside the bridge", 9120, 2060, 40, 0], ["by the lagoon", 2350, 1150, 0, 0], ["in the dunes", 10450, 5450, 180, 0], ["at the end of the land", -9200, 8000, 45, 0], ["by the fair", 1300, 9650, 90, 0],
].map(([name, x, z, deg, up], i) => ({ id: "p" + (i + 1), name, kind: "panel", x, z, up, yaw: deg * D, r: 130, keep: [] }));
export const SITES = [...JUMPS, ...RUNS, ...BENDS, ...SPEEDS, ...DROPS, BOWL, BALL, ...PANELS];
const far = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / l)) : 0; return Math.hypot(x - a - dx * t, z - b - dz * t); };
/** Is this ground spoken for? The id of what needs it, or "". Roads look after themselves (kinds bend and speed lie on them). */
export function taken(x, z, r = 0) { for (const q of SITES) { if (q.kind !== "bend" && q.kind !== "speed" && Math.hypot(x - q.x, z - q.z) < q.r + r) return q.id; for (const [a, b, c, d, w] of q.keep) if (far(x, z, a, b, c, d) < w + r) return q.id; } return ""; }
export const SPAWNS = {
    paddock: { x: -1930, z: 9580, yaw: 156.5 * D, v: 300 },
};
export function things(world, put) {
    for (const j of JUMPS) if (j.ramp) { const { w, l, h, shape } = j.ramp, c = [j.x - Math.sin(j.yaw) * l, j.z - Math.cos(j.yaw) * l], foot = world.ground(j.x - Math.sin(j.yaw) * l * 2, j.z - Math.cos(j.yaw) * l * 2), lip = world.ground(j.x, j.z); void lip; put.ramp({ x: c[0], z: c[1], yaw: j.yaw, w, l, h, shape, y0: foot - 4 }); }
}
export const art = () => ({});
export function* pieces() { return []; }
