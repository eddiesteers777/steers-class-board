/* ==========================================
   Anchor Board — free drive's own places in kart country (Dec 26 2026, QUEUE 404): what there is to do, where it stands, and the ramps, pins, boards and signs that belong to it. Numbers first: the driving of it is
   js/kartRoam.js, what gets knocked over is js/kartLoose.js. The shape of this file (things, art, pieces) is js/kartThings.js's.
     SITES     everything there is to do: { id, name, kind, x, z, yaw (which way you go), r (the room it needs round x, z), keep: [[x0, z0, x1, z1, half its width] ...] (more ground to leave free) }
     taken(x, z, r) -> id or ""     OTHER BUILDERS: is this place, r wide, on ground that free drive needs? Put nothing solid there. (Grass, flowers and loose things are fine, except on a ramp's run-up.)
     SPAWNS    where free drive starts, by place: { x, z, yaw, v (already rolling) }, each pointed at something fun
     kinds: "jump" { ramp (x, z is its lip), strip, land: [from, to, half its width], stars: [m, m, m], hint }  "run" { gates: [[x, z, up] ...] }  "bend" { road, s0, s1 }  "speed" { road, s }
            "bowl" { lane, ball, pins }  "ball" { pitch }  "drop" { what, to }  "panel" { up, road }
     LIMITS    what gold, silver and bronze ask for
========================================== */
import { ROADS, LEAP } from "./kartMap.js?v=1";
import { PITCH } from "./kartBall.js?v=1";
import { flat } from "./fairSkin.js?v=7";
import { kit, signArt, pic, dice, WHITE, NAVY, GOLD, BRASS, CREAM, CEDAR, POST, ROPE } from "./townKit.js?v=9";
import { mul } from "./shape3d.js?v=2";
import { rampLook, flagOn, stick, boards, chevrons, CORAL, TEAL, SKYB } from "./kartWildParts.js?v=1";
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
/** How far for one, two and three stars (three also wants a clean landing), in meters: a plain run-up lands two, a boost or a good line three. Measured by driving them. */
const STARS = { hop: [6, 19, 26], kickoff: [6, 18, 25], inlet: [6, 18, 25], dune: [6, 17, 24], barrels: [6, 19, 26], miller: [6, 27, 35], overmill: [6, 27, 37], leap: [6, 21, 28], rim: [6, 22, 32], tunnel: [6, 20, 26], hump: [6, 16, 21], ridge: [6, 17, 23], sundown: [6, 21, 29], hay: [6, 17, 25], sound: [6, 26, 31], lagoon: [6, 27, 33], cove: [6, 27, 33] };
for (const j of JUMPS) j.stars = STARS[j.id];
/** Ring runs: [x, z] or [x, z, up] (up: that high over the ground, for the ones in the air), the first is the start, the last the finish. roads: gates near these stand right in the middle of them. */
/** The ground before a start, and some past each ring: nobody turns on the spot. */
const before = ([a, b], m) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] - ((b[0] - a[0]) / l) * m, a[1] - ((b[1] - a[1]) / l) * m]; };
const run = (id, name, gates, roads = [], past = 0, wide = 170) => { gates = gates.map(([x, z, up]) => { if (!up) for (const r of roads) { const q = ROADS[r].near(x, z); if (q.d < 60) return ROADS[r].at(q.s); } return up ? [x, z, up] : [x, z]; }); return { id, name, kind: "run", x: gates[0][0], z: gates[0][1], yaw: Math.atan2(gates[1][0] - gates[0][0], gates[1][1] - gates[0][1]), r: 230, gates, keep: [[...before(gates, 800), gates[0][0], gates[0][1], wide], ...gates.slice(1).flatMap((g, i) => { const a = gates[i], l = Math.hypot(g[0] - a[0], g[1] - a[1]) || 1; return [[a[0], a[1], g[0], g[1], wide], ...(past ? [[g[0], g[1], g[0] + ((g[0] - a[0]) / l) * past, g[1] + ((g[1] - a[1]) / l) * past, 160]] : [])]; })] }; };
export const RUNS = [
    run("yardrun", "Boatyard Run", [[5900, 2300], [6900, 2300], [7900, 3000], [8880, 1350, 330], [8600, 100], [7300, -700], [6300, 200], [6500, 1200], [7400, 1700], [7850, 2500], [8500, 3480]], [], 0, 30),
    run("millrun", "Up to the Windmill", [[9780, 2700], [9850, 1000], [9450, -950], [8650, -1280], [7395, -2400], [6750, -3507], [7900, -4300], [9500, -4700], [10280, -5700], [9800, -7000], [8650, -7480], [7900, -7060], [7560, -6350]], ["harbor", "linkEast", "kettle"]),
    run("pinerun", "Through the Pines", [[-6500, -2300], [-6950, -900], [-7750, 150], [-8850, 800], [-9650, 1700], [-9950, 2900], [-9900, 4100], [-9400, 5150], [-8450, 5700], [-7600, 5350], [-7190, 4390], [-6780, 3250, 300]], [], 420),
    run("tiderun", "Tide Run", [[9000, 7700], [10300, 7100], [10950, 6100], [10850, 4900], [10600, 3700], [10600, 1250, 480], [10700, 0], [10950, -1300], [10900, -2600], [10300, -3500]]),
    run("skiprun", "Hop, Skip and Splash", [[-1700, 9050], [-1000, 7440, 290], [-60, 6472], [1900, 6472], [3100, 4900], [3400, 3500], [3250, 1250, 520], [2750, -1000], [1900, -1350], [1000, -900], [300, 0], [-100, 1100], [-100, 2200], [200, 3350], [200, 4700, 320], [200, 5350]], [], 300),
    run("toprun", "Up and Over", [[-2700, -7500], [-4500, -6500], [-5150, -4900], [-4900, -3100], [-3700, -1900], [-1900, -1650], [-350, -2500], [80, -4100], [-450, -5700], [-1950, -6200], [-3350, -5600], [-3100, -4000], [-1560, -3990], [-350, -4240, 600], [2300, -4790]], ["kettle"]),
];
/** Bends to slide round: the road and from where to where along it. */
const bend = (id, name, road, from, to) => { const r = ROADS[road], s0 = r.find(...from), s1 = r.find(...to), d = r.dir(s0), [x, z] = r.at(s0); return { id, name, kind: "bend", road, s0, s1, x, z, yaw: Math.atan2(d[0], d[1]), r: r.half, keep: [] }; };
export const BENDS = [bend("westbend", "West Bend", "harbor", [-2700, 5250], [-1700, 7780]), bend("canyonbend", "Canyon Bend", "pine", [900, -3080], [1500, 150]), bend("millbend", "Windmill Bend", "kettle", [8600, -4480], [9000, -7850])];
/** Signs that tell how fast you came past. */
const speed = (id, name, road, at) => { const r = ROADS[road], s = r.find(...at), d = r.dir(s), [x, z] = r.at(s); return { id, name, kind: "speed", road, s, x, z, yaw: Math.atan2(d[0], d[1]), r: r.half, keep: [] }; };
export const SPEEDS = [speed("beachspeed", "Beach Straight", "harbor", [4900, 7790]), speed("pinespeed", "Pine Straight", "pine", [-600, 250]), speed("covespeed", "Cove Straight", "kettle", [2600, -6850])];
/** Something to bring somewhere: from x, z to `to`. */
const drop = (id, name, what, x, z, to) => ({ id, name, kind: "drop", what, x, z, yaw: Math.atan2(to[0] - x, to[1] - z), r: 200, to, keep: [[...before([[x, z], to], 700), x, z, 170], [to[0], to[1], to[0], to[1], 240]] });
export const DROPS = [drop("ropes", "Ropes for the Beach", "crate", 6500, 750, [10750, 5450]), drop("lanterns", "Lanterns for the Cove", "crate", 3900, -1700, [2300, -7900]), drop("pumpkins", "Pumpkins for the Fair", "pumpkin", -6200, 800, [700, 9450]), drop("flour", "Flour from the Mill", "crate", 8850, -6050, [-3000, 3300])];
/** Bowling in the Meadow: the lane goes north from its start ring; the ten pins stand at the far end. */
export const BOWL = { id: "bowl", name: "Meadow Bowling", kind: "bowl", x: -6500, z: 3720, yaw: Math.PI, r: 260, lane: { x: -6500, z0: 3520, z1: 1320, half: 260 }, ball: [-6500, 3080], pins: [-6500, 1980], gap: [118, 102], keep: [[-6500, 3900, -6500, 1000, 420]] };
/** Big Ball Field: half its length (x) and width (z), and the goals at its two ends. */
export const BALL = { id: "ball", name: "Big Ball", kind: "ball", x: PITCH.x, z: PITCH.z, yaw: Math.PI / 2, r: 0, pitch: PITCH, keep: [[-1000, 5350, 1400, 5350, 760]] };
/** Two against two: drive in through the north opening. */
export const MATCH = { id: "match", name: "Big Ball Match", kind: "ball", x: PITCH.x, z: PITCH.z - PITCH.hz - 60, yaw: 0, r: 200, keep: [[200, 6400, 200, 6000, 260], [200, 4700, 200, 4300, 260]] };
/** Twenty painted panels to find and break: [x, z, deg it faces, how high over the ground]. */
export const PANELS = [
    ["over the road", -900, 7200, 156, 170], ["over the lagoon", 3260, 1400, 184, 525], ["over the inlet", 10600, 1500, 180, 530], ["off the mill", 6450, -6050, 270, 500], ["under the ridge", -7100, 330, 140, 60],
    ["at the top of the Kettle", -1950, -4850, 250, 0], ["in the crater", -2500, -4300, 100, 0], ["behind the peak", -1700, -5300, 200, 0], ["in the tunnel", -2500, -3560, 90, 0, "pine"], ["by the tunnel's far end", 1250, -3400, 60, 0],
    ["on the ridge", -9950, 1500, 180, 0], ["on the west beach", -11450, 3400, 180, 0], ["in the far north west", -8300, -8300, 45, 0], ["in the cove", 3350, -8080, 90, 0], ["behind the windmill", 9000, -6900, 120, 0],
    ["beside the bridge", 9120, 2060, 40, 0], ["by the lagoon", 2350, 1150, 0, 0], ["in the dunes", 10450, 5450, 180, 0], ["at the end of the land", -9200, 8000, 45, 0], ["by the fair", 1300, 9650, 90, 0],
].map(([name, x, z, deg, up, road], i) => ({ road, id: "p" + (i + 1), name, kind: "panel", x, z, up, yaw: deg * D, r: 130, keep: [] }));
export const SITES = [...JUMPS, ...RUNS, ...BENDS, ...SPEEDS, ...DROPS, BOWL, BALL, MATCH, ...PANELS];
const far = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / l)) : 0; return Math.hypot(x - a - dx * t, z - b - dz * t); };
/** Is this ground spoken for? The id of what needs it, or "". Roads look after themselves (kinds bend and speed lie on them). */
export function taken(x, z, r = 0) { for (const q of SITES) { if (q.kind !== "bend" && q.kind !== "speed" && Math.hypot(x - q.x, z - q.z) < q.r + r) return q.id; for (const [a, b, c, d, w] of q.keep) if (far(x, z, a, b, c, d) < w + r) return q.id; } return ""; }
/** Gold, silver and bronze. m, s and mph: what a plain driver of the computer's measured (tools/hub/kart-roam.test.mjs drives them again): gold is a little better than it, silver about it, bronze easy. */
export const LIMITS = {
    yardrun: [11.5, 13.5, 18.5], millrun: [12.2, 14.3, 19.5], pinerun: [12.4, 14.5, 20], tiderun: [9.2, 11, 15], skiprun: [19.4, 23, 31], toprun: [16.4, 19.2, 27],
    westbend: [330, 220, 100], canyonbend: [330, 220, 100], millbend: [330, 220, 100], beachspeed: [77, 72, 58], pinespeed: [70, 62, 56], covespeed: [70, 62, 56], ball: [7, 5, 2], match: [3, 2, 1], bowl: [10, 8, 5], drop: [5, 4, 2],
};
const S = (x, z, deg, v = 500) => ({ x, z, yaw: Math.atan2(Math.sin(deg * D), Math.cos(deg * D)), v });
export const SPAWNS = { paddock: S(-1930, 9580, 156.5, 300), beach: S(10900, 5250, 180), yard: S(5760, 3480, 90), pitch: S(200, 2950, 0), windmill: S(8420, -6050, 270), kettle: S(-2700, -3690, 90), woods: S(-9950, -1350, 180), cove: S(1500, -8430, 90) };
/** Where to begin for anything in SITES: far enough back to get going, facing it. */
export function spawnAt(id) {
    if (SPAWNS[id]) return SPAWNS[id]; const q = SITES.find((s) => s.id === id); if (!q) return SPAWNS.paddock; if (q.kind === "bend" || q.kind === "speed") { const r = ROADS[q.road], s = r.wrap((q.s0 != null ? q.s0 : q.s) - (q.s0 != null ? 1500 : 2600)), [x, z] = r.at(s), d = r.dir(s); return { x, z, yaw: Math.atan2(d[0], d[1]), v: 800 }; }
    if (q.id === "ball") return S(PITCH.x - 620, PITCH.z, 90, 200); const b = q.kind === "jump" ? Math.min(q.run, 1150) : 480; return { x: q.x - Math.sin(q.yaw) * b, z: q.z - Math.cos(q.yaw) * b, yaw: q.yaw, v: 500 };
}
/* ---------- what stands there ---------- */
const RAMPS = [], LANE = 96, laneAt = (world) => { const { x, z0, z1, half } = BOWL.lane; return (X, Z) => { if (Math.abs(X - x) > half || Z < z1 || Z > z0 + 170) return null; return Z > z0 ? LANE + ((world.ground(X, z0 + 170) - 6 - LANE) * (Z - z0)) / 170 : LANE; }; };
/** The boards round Big Ball Field: [x, z, yaw, half as long], seen from its middle. */
const BOARDS = []; { const { hx, hz, cut, gate, goal: g } = PITCH, half = (hx - cut - gate) / 2, end = (hz - cut - g.half) / 2; for (const a of [1, -1]) for (const b of [1, -1]) BOARDS.push([a * (gate + half), b * (hz + 9), Math.PI / 2, half], [a * (hx - cut / 2 + 6), b * (hz - cut / 2 + 6), a * b > 0 ? -Math.PI / 4 : Math.PI / 4, cut * 0.7071], [a * (hx + 9), b * (g.half + end), 0, end]); }
export function things(world, put) {
    for (const j of JUMPS) if (j.ramp) { const { w, l, h, shape } = j.ramp, s = Math.sin(j.yaw), c = Math.cos(j.yaw); RAMPS.push([j, put.ramp({ x: j.x - s * l, z: j.z - c * l, yaw: j.yaw, w, l, h, shape, y0: world.ground(j.x - s * l * 2, j.z - c * l * 2) - 4 })]); }
    const { x, z, hx, goal: g } = PITCH, { lane } = BOWL; for (const [a, b, yaw, l] of BOARDS) put.box({ x: x + a, z: z + b, yaw, w: 7, l, h: 52 });
    for (const a of [1, -1]) { put.box({ x: x + a * (hx + g.deep + 8), z, yaw: 0, w: 8, l: g.half, h: g.high }); for (const b of [1, -1]) put.box({ x: x + a * (hx + g.deep / 2 + 6), z: z + b * (g.half + 9), yaw: Math.PI / 2, w: 8, l: g.deep / 2, h: g.high }); }
    put.deck({ x: lane.x, z: (lane.z0 + lane.z1) / 2, r: 1300, at: laneAt(world), kind: "wood" });
    // things to knock over. A stack: the same places again, one row up
    const row = (kind, x0, z0, dx, dz, n) => { for (let i = 0; i < n; i++) put.loose(kind, x0 + dx * i, z0 + dz * i, ((i * 7) % 5) * 0.05); }, pile = (kind, cx, cz, deg, n, gap = 56) => { const s = Math.sin(deg * D), c = Math.cos(deg * D); for (let k = n; k > 0; k--) for (let i = 0; i < k; i++) { const o = (i - (k - 1) / 2) * gap; put.loose(kind, cx + c * o, cz - s * o, deg * D); } };
    pile("crate", -560, 6420, 156.5, 4); pile("barrel", -240, 6500, 156.5, 2, 50); row("barrel", 6680, 3480, 88, 0, 9); pile("crate", 8250, 3480, 90, 3); for (const e of [1, -1]) { row("cone", 200 + e * 250, 6060, 0, 90, 3); row("cone", BOWL.x + e * 285, BOWL.z - 60, 0, 90, 3); row("hay", BOWL.x + e * 330, 1420, 0, -96, 2); }
    row("hay", BOWL.x - 230, 1180, 92, 0, 6); row("hay", BOWL.x - 184, 1180, 92, 0, 5); pile("hay", -6350, 2520 - 1900, 20, 3, 84); row("pumpkin", -7250, 1250, 62, 18, 6); row("pumpkin", -7230, 1320, 62, 18, 6); pile("crate", 10900, 1900, 180, 3); pile("barrel", 9000, 700, 180, 3, 50); row("buoy", 10330, 60, 80, 0, 5); pile("crate", 3180, 60, 184, 3); pile("barrel", 5400, -6050, 270, 3, 50); pile("crate", 7820, -3150, 0, 3); pile("tires", -7240, 330, 140, 3, 66); pile("crate", -7300, 2300, 160, 3); pile("crate", 4640, -8430, 90, 3); pile("hay", -11500, 2250, 270, 2, 84); pile("crate", -6250, -5900, 250, 3); pile("barrel", -2300, -4550, 40, 2, 50); pile("crate", 1650, 5350, 90, 4);
}
export const art = (names) => ({ ball: signArt(names, 900, 200, "Big Ball"), bowl: signArt(names, 1100, 200, "Meadow Bowling", { bg: ["#7A2F24", "#4C1712"] }), speed: signArt(names, 520, 260, "How fast?", { bg: ["#F2B33D", "#D9912A"], ink: "#081B45", glow: null, edge: "#081B45" }) });
export function* pieces(uv, { world }) {
    const all = [], G = (a, b) => world.ground(a, b), rnd = dice(395), hue = [CORAL, GOLD, TEAL, SKYB];
    for (const [i, [j, q]] of RAMPS.entries()) {   // ramps: weathered planks, a painted lip, arrows, a flag at each side of the top; the long ones have a painted strip before them
        const k = kit(), s = Math.sin(j.yaw), c = Math.cos(j.yaw), col = hue[i % 4]; rampLook(k, q, G, rnd, { edge: col, arrows: 2 });
        for (const e of [1, -1]) { const a = e * (q.w + 16), px = j.x - s * 14 + c * a, pz = j.z - c * 14 - s * a, g = G(px, pz), y = q.y0 + q.h; const f = flat(); stick(f, [px, g - 20, pz], [px, y + 150, pz], 6, 6, mul(POST, 1.05)); f.beam([px, y + 156, pz], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [9, 6, 9], BRASS, 1.4); k.b.put("wood", f); flagOn(k, px, y + 146, pz, 74, 44, i % 2 ? [col, CREAM, col] : [CREAM, col], { tail: true, dir: [-0.8, 0, -0.6] }); }
        if (j.strip) { const f = flat(), b0 = -(j.ramp.l * 2 + j.strip), P = (a, b) => { const X = j.x + s * b + c * a, Z = j.z + c * b - s * a; return [X, G(X, Z) + 5, Z]; }; for (let n = 0; n < 4; n++) { const b = b0 - 105 + n * 56; for (let m = 0; m < 4; m++) f.quad(P(-150 + m * 75, b), P(-75 + m * 75, b), P(-75 + m * 75, b + 52), P(-150 + m * 75, b + 52), n % 2 ? mul(NAVY, 0.9) : mul(NAVY, 1.15), { out: [0, 1, 0] }); } chevrons(f, (a, b) => { const p = P(a, b); p[1] += 3; return p; }, 110, [b0 - 90, b0 - 10], 38, GOLD); k.b.put("paint", f); }
        all.push(k); yield;
    }
    { // Big Ball Field: boards with a painted rail, white goals with rope nets, lines on the grass
        const k = kit(), { x, z, hx, hz, gate, goal: g } = PITCH, y = G(x, z), f = flat(), p = flat(), m = flat(); for (const [i, [a, b, yaw, l]] of BOARDS.entries()) { const s = Math.sin(yaw), c = Math.cos(yaw), P = (t, h) => [x + a + s * t, y + h, z + b + c * t], n = Math.max(1, Math.round(l / 90)); for (let q = 0; q < n; q++) { const t = -l + (2 * l * (q + 0.5)) / n; f.beam(P(t, 20), [[c, 0, -s], [0, 1, 0], [s, 0, c]], [4, 24, l / n - 2], (i + q) % 2 ? mul(WHITE, 0.96) : mul(NAVY, 1.25), 1); } p.beam(P(0, 49), [[c, 0, -s], [0, 1, 0], [s, 0, c]], [7, 5, l + 4], GOLD, 1.4); for (const t of [-l, l]) p.beam(P(t, 26), [[c, 0, -s], [0, 1, 0], [s, 0, c]], [8, 32, 8], mul(NAVY, 1.1), 1.4); }
        for (const a of [1, -1]) for (const b of [1, -1]) { const px = x + a * (gate + 14), pz = z + b * (hz + 9); stick(p, [px, y - 10, pz], [px, y + 230, pz], 8, 8, WHITE); flagOn(k, px, y + 226, pz, 96, 60, [NAVY, GOLD, NAVY], { dir: [-0.8, 0, -0.6] }); }
        for (const a of [1, -1]) { const X = x + a * hx, B = X + a * g.deep, T = y + g.high, col = a > 0 ? CORAL : TEAL; for (const e of [1, -1]) { const Z = z + e * (g.half + 9); stick(p, [X, y - 10, Z], [X, T + 9, Z], 9, 9, WHITE, 2); stick(p, [B, y - 10, Z], [B, T * 0.98, Z], 6, 6, col, 1.4); stick(p, [X, T, Z], [B, T, Z], 5, 5, col, 1); for (let n = 1; n < 5; n++) { const u = X + (a * g.deep * n) / 5; stick(m, [u, y, Z], [u, T, Z], 1.5, 1.5, ROPE, 0); } for (let n = 1; n < 5; n++) stick(m, [X, y + (g.high * n) / 5, Z], [B, y + (g.high * n) / 5, Z], 1.5, 1.5, ROPE, 0); }
            stick(p, [X, T, z - g.half - 9], [X, T, z + g.half + 9], 9, 9, WHITE, 2); stick(p, [B, T, z - g.half - 9], [B, T, z + g.half + 9], 5, 5, col, 1); for (let n = 0; n <= 8; n++) { const Z = z - g.half + (g.half * 2 * n) / 8; stick(m, [B, y, Z], [B, T, Z], 1.5, 1.5, ROPE, 0); stick(m, [X, T, Z], [B, T, Z], 1.5, 1.5, ROPE, 0); } for (let n = 1; n < 5; n++) stick(m, [B, y + (g.high * n) / 5, z - g.half], [B, y + (g.high * n) / 5, z + g.half], 1.5, 1.5, ROPE, 0); }
        yield; const L = flat(), line = (x0, z0, x1, z1, w = 5) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(d / 125)), nx = (-(z1 - z0) / d) * w, nz = ((x1 - x0) / d) * w, P = (u, e) => { const X = x + x0 + (x1 - x0) * u + e * nx, Z = z + z0 + (z1 - z0) * u + e * nz; return [X, G(X, Z) + 4, Z]; }; for (let i = 0; i < n; i++) L.quad(P(i / n, -1), P(i / n, 1), P((i + 1) / n, 1), P((i + 1) / n, -1), CREAM, { out: [0, 1, 0] }); };
        line(0, -hz, 0, hz); for (const a of [1, -1]) { line(a * hx, -g.half, a * hx, g.half, 7); line(a * (hx - 260), -400, a * (hx - 260), 400); line(a * hx, -400, a * (hx - 260), -400); line(a * hx, 400, a * (hx - 260), 400); } for (let i = 0; i < 28; i++) { const u = (i / 28) * 2 * Math.PI, v = ((i + 1) / 28) * 2 * Math.PI; line(Math.cos(u) * 190, Math.sin(u) * 190, Math.cos(v) * 190, Math.sin(v) * 190); }
        k.b.put("wood", f); k.b.put("paint", p, L); k.b.put("rope", m); board(k, uv.ball, x - 560, z + hz + 120, y, 0, 420, 94, NAVY); all.push(k); yield;
    }
    { // the bowling lane in the meadow
        const k = kit(), { x, z0, z1, half } = BOWL.lane, f = flat(), p = flat(), at = laneAt(world); boards(f, (t) => { const z = z0 + 168 - t * (z0 + 168 - z1); return [x, at(x, z) + 1, z]; }, [-1, 0, 0], half, 46, rnd, { th: 5, c: mul(CEDAR, 1.12) }); for (const e of [1, -1]) { for (let i = 0; i < 6; i++) { const a = z0 - ((z0 - z1) * i) / 6, b = z0 - ((z0 - z1) * (i + 1)) / 6; stick(p, [x + e * (half + 8), LANE + 4, a], [x + e * (half + 8), LANE + 4, b], 8, 9, i % 2 ? CORAL : CREAM, 1.4); } f.quad([x + e * (half + 3), 50, z0], [x + e * (half + 3), 50, z1], [x + e * (half + 3), LANE - 4, z1], [x + e * (half + 3), LANE - 4, z0], mul(CEDAR, 0.6), { out: [e, 0, 0], grain: "u" }); }
        chevrons(p, (a, b) => [x + a, LANE + 5, z0 - b], 90, [200, 330, 460], 34, mul(CORAL, 0.95)); k.b.put("wood", f); k.b.put("paint", p); for (const e of [1, -1]) { const g = flat(), px = x + e * (half + 40), y = G(px, z1 - 60); stick(g, [px, y - 20, z1 - 60], [px, LANE + 330, z1 - 60], 8, 8, POST); k.b.put("wood", g); flagOn(k, px, LANE + 326, z1 - 60, 90, 56, [CORAL, CREAM, CORAL], { dir: [-0.8, 0, -0.6] }); } board(k, uv.bowl, x, z1 - 66, LANE + 232, 0, 520, 95, mul(CORAL, 0.55), true); all.push(k); yield;
    }
    for (const q of SPEEDS) { const k = kit(), r = ROADS[q.road], a = -(r.half + 95), o = r.place(q.s, a), y = G(o[0], o[2]); board(k, uv.speed, o[0], o[2], y, q.yaw + Math.PI, 240, 120, NAVY); all.push(k); yield; }
    for (const q of BENDS) { const k = kit(), r = ROADS[q.road], f = flat(); for (const e of [1, -1]) { const o = r.place(q.s0, e * (r.half + 80)), y = G(o[0], o[2]); stick(f, [o[0], y - 20, o[2]], [o[0], y + 190, o[2]], 8, 8, POST); flagOn(k, o[0], y + 186, o[2], 84, 62, [SKYB, CREAM, SKYB], { tail: true, dir: [-0.8, 0, -0.6] }); } k.b.put("wood", f); all.push(k); yield; }
    return all;
}
/** A painted sign on two posts, its face toward yaw. up: y is the middle of the board, not the ground. */
function board(k, uv, x, z, y, yaw, w, h, col, up = false) {
    const s = Math.sin(yaw), c = Math.cos(yaw), Y = up ? y : y + 130 + h / 2, P = (a, b, d) => [x + c * a + s * d, b, z - s * a + c * d], f = flat(); f.beam(P(0, Y, 0), [[c, 0, -s], [0, 1, 0], [s, 0, c]], [w / 2 + 9, h / 2 + 9, 6], col, 2); if (!up) for (const e of [1, -1]) stick(f, P(e * w * 0.36, y - 20, -9), P(e * w * 0.36, Y + h / 2 + 16, -9), 7, 7, POST); k.b.put("paint", f); if (uv) pic(k.faces, uv, P(-w / 2, Y - h / 2, 7), P(w / 2, Y - h / 2, 7), P(w / 2, Y + h / 2, 7), P(-w / 2, Y + h / 2, 7), [s, 0, c]);
}
