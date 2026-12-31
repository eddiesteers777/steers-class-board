/* ==========================================
   Anchor Board — the map of Harbor Park (Dec 24 2026, QUEUE 376): six places to play behind the Main Lobby, on the far side of the island from the dock. Eddie: "a soccer
   field and basketball court ... on the opposite side of the dock", then sand volleyball, tennis, baseball and a track. Every number they share is here, once, and only here:
     the ground       LAND, joined(): the back of the island. js/townMap.js landD() has it, so the shore, the sand, the grass and what can be walked on all agree.
     the ways in      LANES: one down each side of the lobby, behind a tall fence, so nothing in the park is ever drawn while they stand on the square.
     the places       PLACES: where each one's middle is, how far it is turned, and the ground it takes up. js/parkPlace.js and js/parkCourts.js build each on its own map.
     the games        PLAY, GRID, VIEW, above(): the stand each game is played from, and how its court is looked at.
     what stops you   WALLS and POSTS: fences, nets, benches, goals.
   Numbers only: tools/hub/park-map.test.mjs runs this in node. It is the town's own map (js/townMap.js): 0, 0 is the middle of the lobby's front, x east, z south to the
   harbor, so the park is where z is far under 0. A student stands 97 tall. (js/parkMath.js, js/parkPlace.js and js/parkPlay.js are the park's games.)
========================================== */
const TAU = Math.PI * 2, D2R = Math.PI / 180;

/* ---------- the ground ---------- */
/** The back of the island: a rounded block, joined to the town's. */
export const LAND = { x: 15, z: -1292, hx: 1875, hz: 1443, r: 340 };
const block = (B, x, z) => { const a = Math.abs(x - B.x) - (B.hx - B.r), b = Math.abs(z - B.z) - (B.hz - B.r); return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - B.r; };
/** How far (x, z) is from the shore of both together, when it is d from the town's own (under 0: on land). Where the two shores meet, the corner is filled in with sand. */
export function joined(d, x, z) { const c = block(LAND, x, z), h = Math.max(0, 150 - Math.abs(d - c)); return Math.min(d, c) - (h * h) / 600; }
/** Tip Tide Arena, the stadium Harbor Hoops is played in (Dec 26 2026; Eddie: "separate ... to the right past the volleyball court with a bridge to its own island"). isle: its island, a block like LAND, out in the
    water east of the park. x, z: the arena's middle. rx, rz: half its size the long way (north and south) and front to back; its front looks west, at the bridge. high: the top of its wall, and ball: how far its roof,
    half a basketball, stands over that. door: how far out its front door stands from its middle, half as wide, how high; deep: how far in it goes. span: the bridge, level with the ground, from the end of the walk
    behind the lobby. js/arenaHouse.js, js/arenaBridge.js and js/arenaIsle.js build them. */
export const ARENA = { x: 3470, z: -1075, rx: 760, rz: 560, high: 396, ball: 400, door: { out: 626, w: 118, h: 222, deep: 150 }, isle: { x: 3330, z: -1075, hx: 1000, hz: 1000, r: 620 }, span: { x0: 1800, x1: 2424, z: -1075, w: 66 } };
/** Full Tide Stadium, the soccer stadium Harbor Kickoff is played in (Dec 26 2026; Eddie: "off to the left ... where the current soccer field is, but another like inside of a stadium one to the left of that"): the
    arena's twin on the west, in line with the park's soccer field, on an island of its own over a bridge. x, z: its middle. rx, rz: half its size the long way (north and south) and front to back; its front looks east, at
    the bridge. high: the top of its wall, roof: of its roof (a ring, the sky in its middle), mast: of its four floodlights. door: a goal you walk in through: out: how far its line stands from the middle, in: how far you
    get, w: half as wide, h: how high. js/bowlHouse.js, js/bowlBridge.js and js/bowlIsle.js build them. */
export const BOWL = { x: -3560, z: -1660, rx: 760, rz: 560, high: 352, roof: 500, mast: 800, door: { out: 706, in: 606, w: 290, h: 216 }, isle: { x: -3400, z: -1660, hx: 1100, hz: 1000, r: 620 }, span: { x0: -2394, x1: -1770, z: -1660, w: 66 } };
/** Riptide Stadium, the football stadium Harbor Gridiron is played in (Dec 27 2026; Eddie: "directly behind the park", "use the shell of the soccer stadium"): BOWL once more, the same size to the inch, on its own island north of the
    lookout, turned a quarter so its front looks south at the park. Everything the other one has a number for, this one has at ridgeOf() of the same place, so nothing is measured twice. x, z: its middle; rx: half its size the long
    way (now east and west). span: its bridge, from the lookout's north edge (z1) to its sand (z0). js/ridgeHouse.js, js/ridgeBridge.js and js/ridgeIsle.js dress it. */
export const RIDGE = { x: 81, z: -4444, rx: BOWL.rx, rz: BOWL.rz, high: BOWL.high, roof: BOWL.roof, mast: BOWL.mast, door: BOWL.door, isle: { x: 81, z: -4284, hx: 1000, hz: 1100, r: 620 }, span: { x: 81, z0: -3278, z1: -2654, w: 66 } };
/** A point of the soccer stadium's island as the same one of the football stadium's, and back. RIDGE_TURN: how far a whole kit is turned for it (js/townKit.js into(), about BOWL's middle). */
export const ridgeOf = (x, z) => [RIDGE.x + BOWL.z - z, RIDGE.z + x - BOWL.x], bowlOf = (x, z) => [BOWL.x + z - RIDGE.z, BOWL.z + RIDGE.x - x], RIDGE_TURN = -90;
const swell = (x, z) => 11 * Math.sin(x * 0.0061 + z * 0.0048 + 0.7) + 6 * Math.sin(x * 0.017 - z * 0.013);
/** How far (x, z) is from the arena island's shore (under 0: on it), as js/townMap.js landD() says it for the town's. */
export const isleD = (x, z) => block(ARENA.isle, x, z) + swell(x, z);
/** The same from the shore of the stadium's island. */
export const bowlD = (x, z) => block(BOWL.isle, x, z) + swell(x, z);
/** And from the football stadium's, the same shore turned. */
export const ridgeD = (x, z) => bowlD(...bowlOf(x, z));
/** East of this line everything is the arena's: the bridge's far part and its island. West of the other everything is the stadium's. North of NORTH_Z it is the football stadium's. */
export const EAST_X = 2100, WEST_X = -2230, NORTH_Z = -3114;
/** A point of the arena's own map (its front toward +z, 0, 0 its middle) on the town's, and the way that is: its yaw. */
export const arenaAt = (x, z) => [ARENA.x - z, ARENA.z + x], ARENA_YAW = -90;
/** The same for the stadium's own map. */
export const bowlAt = (x, z) => [BOWL.x + z, BOWL.z - x], BOWL_YAW = 90;
/** The same for the football stadium's own map: its front looks south, so nothing is turned. */
export const ridgeAt = (x, z) => [RIDGE.x + x, RIDGE.z + z], RIDGE_YAW = 0;
/** North of these lines the ground is the park's and has shadows of its own (js/parkLight.js): behind the game rooms, behind the lobby, behind the Wardrobe. The sun is low and stands behind the town,
    so with the town's one map of shadows every court would lie in the shade of a building. The three lines meet at the lanes' tall fences, x −SIDE_X and SIDE_X. */
export const SIDE_X = 760, LINE = { west: -618, mid: -1030, east: -124 };
export const inPark = (x, z) => x > EAST_X || x < WEST_X || z < (x < -SIDE_X ? LINE.west : x > SIDE_X ? LINE.east : LINE.mid);

/* ---------- the ways ---------- */
/** One down each side of the lobby (side: -1 west, 1 east). x: its middle, w: half as wide. mouth: where it leaves the square. fence, end: how far out the tall fence beside it stands, and where it meets the building in front. */
export const LANES = [-1, 1].map((side) => ({ side, x: side * 694, w: 50, z0: -1030, z1: -300, mouth: -344, fence: side * 760, end: side < 0 ? -602 : -96 }));
export const FENCE = { high: 128, thick: 8, z0: -1020 };
/** LOOKFLAG: the lookout's flagpole, beside it, out of the way to the football stadium's bridge (Dec 27). Paved, as boxes { x0, x1, z0, z1 }: the walk behind the lobby, and the one between the field and the court to the lookout. */
export const WALKS = [{ x0: -790, x1: 1806, z0: -1120, z1: -1030 }, { x0: 24, x1: 138, z0: -2512, z1: -1120 }], LOOKOUT = { x: 81, z: -2572, r: 92 }, LOOKFLAG = [81 + 118, -2540], GATE = { x: 81, z: -1140, hw: 78 };
/** The park's own map board, on the walk behind the lobby, read from the north. */
export const BOARD = { x: -60, z: -1000, yaw: 0 };

/* ---------- the places. Each is built round its own 0, 0 (its middle; baseball: home plate) and then turned yaw degrees and moved to x, z ---------- */
/** Units to a real meter or foot: every line keeps its sport's real shape at one scale. What a student stands next to (nets, bases, posts) is the students' size: BODY to a meter. */
export const SCALE = { soccer: 85, hoops: 60, volley: 48, tennis: 9.5, baseball: 3.85, track: 50 }, BODY = 60, BODY_FT = 60 * 0.3048;
/** The real sizes, in each sport's own units. */
export const REAL = {
    volley: { unit: "m", long: 16, wide: 8, net: 8.5, netTall: 1, netTop: 2.24, post: 0.85 },                                // beach volleyball
    tennis: { unit: "ft", long: 78, wide: 36, singles: 27, service: 21, post: 3, netMid: 3, netEnd: 3.5 },                   // doubles, with the singles lines
    baseball: { unit: "ft", base: 90, pitch: 60.5, mound: 9, moundAt: 59, moundTall: 10 / 12, arc: 95, grass: 3, round: 13, box: [4, 6] },   // arc: the dirt, from the pitcher's plate; grass: how far inside the base lines it starts; round: the dirt at each base
    track: { unit: "m", lane: 1.22, long: 100 }, hoops: { unit: "m", wide: 12, long: 20 },
};
/** Where this island's version is shorter than the real thing: the fence 200 ft from home, 25 m of the 100, 4 lanes. */
export const SHORT = { fence: 200, run: 25, lanes: 4 };
/** plot: the ground it takes up on its own map [x0, z0, x1, z1]; nothing grows there. ground: what it sounds like underfoot. */
export const PLACES = [
    { id: "soccer", t: "Soccer field", c: "#46D08A", x: -750, z: -1660, yaw: 0, plot: [-810, -471, 724, 471], ground: "grass", keep: [-700, -660, 700, -471] },
    { id: "hoops", t: "Basketball court", c: "#FF9F4A", x: 550, z: -1805, yaw: 0, plot: [-404, -660, 404, 660], ground: "stone", keep: [404, -330, 570, 330] },
    { id: "volley", t: "Sand volleyball", c: "#FFD98A", x: 1462, z: -1611, yaw: 0, plot: [-272, -464, 272, 464], ground: "sand", keep: [-312, -570, 298, -464] },
    { id: "tennis", t: "Tennis court", c: "#E08A5C", x: -1220, z: -890, yaw: 90, plot: [-260, -440, 260, 440], ground: "stone", keep: null },
    { id: "baseball", t: "Baseball diamond", c: "#8FC4FF", x: 900, z: -225, yaw: -90, plot: [-795, -795, 88, 105], ground: "grass", keep: null },
    { id: "track", t: "Track", c: "#E2705C", x: -828, z: -2512, yaw: 0, plot: [-732, -137, 732, 137], ground: "stone", keep: [-732, -172, 732, -137] },
];
export const placeOf = (id) => PLACES.find((p) => p.id === id);
const turn = (yaw) => { const s = Math.sin(yaw * D2R), c = Math.cos(yaw * D2R); return [Math.abs(s) < 1e-9 ? 0 : s, Math.abs(c) < 1e-9 ? 0 : c]; };
/** A point of a place's own map on the town's. */
export const from = (p, x, z) => { const [s, c] = turn(p.yaw); return [p.x + x * c + z * s, p.z - x * s + z * c]; };
/** A box of a place's own map on the town's: { x0, x1, z0, z1 }. */
export const boxOf = (p, [x0, z0, x1, z1]) => { const [a, b] = from(p, x0, z0), [c, d] = from(p, x1, z1); return { x0: Math.min(a, c), x1: Math.max(a, c), z0: Math.min(b, d), z1: Math.max(b, d) }; };
export const PLOTS = PLACES.map((p) => ({ id: p.id, ground: p.ground, ...boxOf(p, p.plot) })), KEEPS = PLACES.filter((p) => p.keep).map((p) => boxOf(p, p.keep));

/* ---------- sizes the builders and the walls below both need ---------- */
const s0 = SCALE;
export const FIELD = { hx: 8 * s0.soccer, hz: 5 * s0.soccer }, GOAL = { w: 300, h: 130, d: 88 }, COURT = { hx: 360, hz: 600, hoop: 480 };
export const VOLLEY = { hw: (REAL.volley.wide / 2) * s0.volley, hl: (REAL.volley.long / 2) * s0.volley, post: (REAL.volley.wide / 2 + REAL.volley.post) * s0.volley };
export const TENNIS = { hw: (REAL.tennis.wide / 2) * s0.tennis, hs: (REAL.tennis.singles / 2) * s0.tennis, hl: (REAL.tennis.long / 2) * s0.tennis, sv: REAL.tennis.service * s0.tennis, post: (REAL.tennis.wide / 2 + REAL.tennis.post) * s0.tennis, gap: 96 };   // gap: the way in through the low screen
export const DIAMOND = { base: REAL.baseball.base * s0.baseball, pitch: REAL.baseball.pitch * s0.baseball, mound: REAL.baseball.mound * s0.baseball, top: REAL.baseball.moundTall * BODY_FT, arc: REAL.baseball.arc * s0.baseball, round: REAL.baseball.round * s0.baseball, plate: REAL.baseball.round * s0.baseball * 1.5, fence: SHORT.fence * s0.baseball };
export const TRACK = { x0: -647, z0: -122, lane: REAL.track.lane * s0.track, run: SHORT.run * s0.track };   // the start line and the first lane's edge; runners go east, to the lookout

/* ---------- the games played out here (js/soloGames.js), each from a stand of its own beside the place (Dec 24, QUEUE 377) ---------- */
/** id: the game. on: its place. x, z, yaw: its stand, on the town's map. ask: the line on it. */
export const PLAY = [
    { id: "hoops", on: "arena", t: "Harbor Hoops", c: "#FF7A4A", x: 2770, z: -1318, yaw: -90, ask: "Step inside the stadium" },   // Dec 26: the arena, for any class (js/hoopsPlay.js), beside its own front door. The other games below are played out on the court itself
    { id: "kick", on: "bowl", t: "Harbor Kickoff", c: "#3DDC84", x: -2786, z: -1252, yaw: 112, ask: "Kick off under the lights" },   // Dec 26: the soccer stadium, for any class (js/kickPlay.js), beside the goal that is its front door, turned to whoever comes off the bridge
    { id: "snap", on: "ridge", t: "Harbor Gridiron", c: "#FF5A3C", x: -327, z: -3670, yaw: 22, ask: "Take the snap" },   // Dec 27: the football stadium, for any class (js/snapPlay.js), where the soccer stadium has its own: beside the front door, turned to whoever comes off the bridge
    { id: "hoop", on: "hoops", t: "Shot Range", c: "#FF9F4A", x: 176, z: -1440, yaw: -90, ask: "How far is the shot?" },
    { id: "key", on: "hoops", t: "Paint the Key", c: "#F2B33D", x: 176, z: -1690, yaw: -90, ask: "How much paint does it take?" },
    { id: "fast", on: "hoops", t: "Fast Break", c: "#FFB45E", x: 176, z: -1940, yaw: -90, ask: "When and where do they meet?" },
    { id: "field", on: "soccer", t: "Set the Play", c: "#46D08A", x: -14, z: -1366, yaw: 90, ask: "Where does each runner go?" },
    { id: "keeper", on: "soccer", t: "Read the Keeper", c: "#8FE3B0", x: -700, z: -1190, yaw: 0, ask: "How many go in?" },
    { id: "stripe", on: "soccer", t: "Stripe Pass", c: "#7FD8FF", x: -14, z: -1965, yaw: 90, ask: "Which angle gets it there?" },
    { id: "pace", on: "track", t: "Pace Light", c: "#E2705C", x: -122, z: -2338, yaw: 70, ask: "How fast, and from where?" },
    { id: "serve", on: "volley", t: "Thread the Serve", c: "#FFD98A", x: 1112, z: -1168, yaw: -38, ask: "How high is the ball there?" },
    { id: "bounce", on: "tennis", t: "Bounce Test", c: "#E9A06B", x: -836, z: -905, yaw: -90, ask: "How high does it bounce?" },
    { id: "coach", on: "baseball", t: "Coach's Map", c: "#8FC4FF", x: 812, z: -876, yaw: 90, ask: "How far is it really?" },
], STAND = { w: 132, h: 88, y: 98, at: 118 };
/** Where a game's grid lies on its place: its (0, 0) and how many units one step is; y goes north, or, with a yaw, the grid is turned that far. js/parkPlace.js at() is the same thing round the game's own middle.
    serve: x runs down the volleyball court from the server's end line, y toward the sea. fast: x runs down the basketball court from its far end line, 3 meters to the field's side of its middle, y toward the benches. keeper: the ball in front of the west goal, y to the goal.
    bounce: up the near side of the tennis court, y to the net. coach: home plate, y to second base, in feet. */
export const GRID = { hoop: { x: 0, z: 0, u: SCALE.hoops }, key: { x: 0, z: 0, u: SCALE.hoops }, field: { x: 0, z: 0, u: SCALE.soccer }, stripe: { x: 0, z: 0, u: SCALE.soccer }, pace: { x: TRACK.x0, z: TRACK.z0 + 2 * TRACK.lane, u: SCALE.track }, serve: { x: 0, z: -VOLLEY.hl, u: SCALE.volley, yaw: -90 }, fast: { x: -3 * SCALE.hoops, z: -COURT.hz, u: SCALE.hoops, yaw: -90 }, keeper: { x: 5 * BODY - FIELD.hx, z: 0, u: BODY, yaw: 90 }, bounce: { x: 0, z: 140, u: BODY }, coach: { x: 0, z: 0, u: SCALE.baseball, yaw: 45 } };
/** What must be in the picture while a game is played, on its grid [x, y, height], and from where it is looked at: degrees down, from the grid's near side; turn: that many degrees round to its right (under 0: to its left). js/parkScene.js plays it from there, and js/hall3d.js flies there from the stand. */
export const VIEW = {
    hoop: { pts: [[-6.4, -4.4, 0], [6.4, -4.4, 0], [-6.4, 10.6, 0], [6.4, 10.6, 0], [0, 9, 300], [-6, 9, 110], [6, 9, 110]], down: 41, fov: 30 },
    key: { pts: [[-5.9, -0.9, 0], [5.9, -0.9, 0], [-5.9, 10.5, 0], [5.9, 10.5, 0], [0, 9, 250]], down: 52, fov: 30 },
    field: { pts: [[-8.7, -5.3, 0], [8.7, -5.3, 0], [-8.7, 5.3, 0], [8.7, 5.3, 0], [-7, 5, 115], [7, 5, 115]], down: 54, fov: 28 },
    stripe: { pts: [[-6.6, -4.5, 0], [6.6, -4.5, 0], [-6.6, 4.5, 0], [6.6, 4.5, 0], [-5, 4.2, 100], [5, 4.2, 100]], down: 66, fov: 28 },
    serve: { pts: [[-1.9, -3.6, 0], [16.9, -4.6, 0], [-1.9, 3.6, 0], [16.9, 4, 0], [0.5, 0, 330], [15.5, 0, 330]], down: 26, turn: -24, fov: 30 },
    fast: { pts: [[-1.5, -2.2, 0], [21.6, -2.2, 0], [-1.5, 2.6, 0], [21.6, 2.6, 0], [0, 1.5, 300], [20, 1.5, 300]], down: 27, fov: 30 },
    keeper: { pts: [[-3.3, -1.5, 0], [3.3, -1.5, 0], [-3.3, 5, 0], [3.3, 5, 0], [-2.9, 5, 215], [2.9, 5, 215]], down: 27, fov: 32 },
    bounce: { pts: [[-4.8, -0.9, 0], [5.2, -0.9, 0], [-4.8, 1.2, 0], [5.1, 1.2, 0], [-4.6, 0, 236], [4.6, 0, 236]], down: 25, fov: 30 },
    coach: { pts: [[-146, 146, 0], [146, 146, 0], [0, 204, 0], [0, -18, 0], [-110, 165, 60], [110, 165, 60]], down: 40, fov: 30 },
    pace: { pts: [[-1.8, -4.6, 0], [26, -4.6, 0], [-1.8, 3.2, 0], [26, 3.2, 0], [0, 2.6, 330], [25, 2.6, 330]], down: 25, fov: 30 },
};
/** The camera over a game's court, for a picture this wide for its height: where it stands on the town's map, which way it is turned (degrees, 0: looking north), how far it looks down (radians), and how far to move the picture so its middle is right. */
export function above(g, aspect, fill = 0.94) {
    if (g === "hoops") { const [x, z] = arenaAt(0, ARENA.door.out - 34); return { x, y: 104, z, yaw: ARENA_YAW, down: 0, fov: aspect < 0.8 ? 62 : 44, sx: 0, sy: 0 }; }   // in at the arena's front door, up to the court you can see through it
    if (g === "kick") { const [x, z] = bowlAt(0, BOWL.door.in - 30); return { x, y: 128, z, yaw: BOWL_YAW, down: 0.06, fov: aspect < 0.8 ? 66 : 48, sx: 0, sy: 0 }; }   // in through the goal, over the gates, the whole pitch ahead
    if (g === "snap") { const [x, z] = ridgeAt(0, RIDGE.door.in - 30); return { x, y: 128, z, yaw: RIDGE_YAW, down: 0.06, fov: aspect < 0.8 ? 66 : 48, sx: 0, sy: 0 }; }   // in between the goal posts, over the gates, the whole field ahead
    const V = VIEW[g], q = GRID[g], p = placeOf(PLAY.find((s) => s.id === g).on), yaw = p.yaw + (q.yaw || 0) + (V.turn || 0), [oy, ox] = turn(yaw), [gs, gc] = turn(q.yaw || 0), a = V.down * D2R, S = Math.sin(a), C = Math.cos(a), t = Math.tan((V.fov * D2R) / 2);
    const pts = V.pts.map(([x, y, h]) => { const [X, Z] = from(p, q.x + x * q.u * gc - y * q.u * gs, q.z - x * q.u * gs - y * q.u * gc); return [X, h, Z]; }), mx = pts.reduce((s, v) => s + v[0], 0) / pts.length, mz = pts.reduce((s, v) => s + v[2], 0) / pts.length;   // [oy, ox]: from the middle toward the camera, x and z
    const box = (d) => { const b = [1e9, 1e9, -1e9, -1e9]; for (const [x, h, z] of pts) { const e = (x - mx) * ox - (z - mz) * oy, y = h - S * d, n = (x - mx) * oy + (z - mz) * ox - C * d, deep = -y * S - n * C, u = e / (deep * t * aspect), v = (y * C - n * S) / (deep * t); b[0] = Math.min(b[0], u); b[1] = Math.min(b[1], v); b[2] = Math.max(b[2], u); b[3] = Math.max(b[3], v); } return b; };
    let lo = 500, hi = 16000; for (let i = 0; i < 26; i++) { const d = (lo + hi) / 2, b = box(d); if (b[2] - b[0] <= 2 * fill && b[3] - b[1] <= 2 * fill) hi = d; else lo = d; } const b = box(hi); return { x: mx + C * hi * oy, y: S * hi, z: mz + C * hi * ox, yaw, down: a, fov: V.fov, sx: -(b[0] + b[2]) / 2, sy: -(b[1] + b[3]) / 2 };
}

/** Name signs: [place, x, z, yaw (all on its own map), wide, how high its middle is]. */
export const SIGNS = [["soccer", 446, 500, 0, 190, 104], ["hoops", -232, 676, 0, 200, 104], ["volley", -170, 484, 0, 200, 104], ["tennis", 280, 372, 90, 130, 92], ["baseball", -778, -260, 90, 170, 92], ["track", 560, 158, 0, 130, 92]];
/** Lamp posts along the ways, on the town's map; floodlights: [place, x, z, yaw] on its own. */
export const LAMPS = [...LANES.flatMap((l) => [-520, -880].map((z) => [l.x + l.side * 40, z])), [-470, -1022], [-250, -1022], [180, -1022], [500, -1022], [905, -1022], [1205, -1022], [1505, -1022], ...[-1250, -1500, -1865, -2130, -2360].map((z) => [2, z])];
export const FLOODS = [["soccer", -650, -500, 52], ["soccer", 650, -500, -52], ["hoops", 446, -500, -60], ["hoops", 446, 500, -120]];

/* ---------- what stops you. WALLS: boxes on the town's map; POSTS: [x, z, r] ---------- */
const wall = (id, x0, z0, x1, z1) => { const b = boxOf(placeOf(id), [x0, z0, x1, z1]); return b; }, post = (id, x, z, r) => [...from(placeOf(id), x, z), r];
const BOWLWALLS = (() => { const { rx, rz, door: d } = BOWL, box = (a, b) => ({ x0: BOWL.x - b, x1: BOWL.x + b, z0: BOWL.z - a, z1: BOWL.z + a }); return [box(rx * 0.9, rz * 0.36), box(rx * 0.68, rz * 0.68), box(rx * 0.36, rz * 0.9), { x0: BOWL.x + rz * 0.8, x1: BOWL.x + d.in, z0: BOWL.z - d.w - 66, z1: BOWL.z + d.w + 66 }, ...[1, -1].map((s) => ({ x0: BOWL.x + d.in, x1: BOWL.x + d.out + 8, z0: BOWL.z + s * (d.w + 8) - 8, z1: BOWL.z + s * (d.w + 8) + 8 }))]; })();
export const WALLS = [
    ...LANES.map((l) => ({ x0: l.fence - FENCE.thick, x1: l.fence + FENCE.thick, z0: FENCE.z0, z1: l.end })),
    // soccer: the two goals from the net back to the posts, the boards along the far side with the benches behind them
    wall("soccer", -FIELD.hx - GOAL.d - 4, -GOAL.w / 2 - 5, -FIELD.hx + 5, GOAL.w / 2 + 5), wall("soccer", FIELD.hx - 5, -GOAL.w / 2 - 5, FIELD.hx + GOAL.d + 4, GOAL.w / 2 + 5), wall("soccer", -644, -FIELD.hz - 48, 644, -FIELD.hz - 34), wall("soccer", -424, -652, 424, -FIELD.hz - 48),
    // basketball: benches; sand volleyball: the net; tennis: the net and the screens at both ends
    wall("soccer", -345, 440, -155, 497), wall("soccer", 155, 440, 345, 497), wall("hoops", -302, 620, -198, 648),
    wall("hoops", 424, -322, 560, -18), wall("hoops", 424, 18, 560, 322), wall("volley", -VOLLEY.post, -6, VOLLEY.post, 6), wall("tennis", -TENNIS.post, -5, TENNIS.post, 5),
    wall("tennis", -246, -434, 246, -422), wall("tennis", -252, -434, -240, -318), wall("tennis", 240, -434, 252, -318), wall("tennis", -246, 422, 246 - TENNIS.gap, 434), wall("tennis", -252, 318, -240, 434),
    // the arena: its door's two sides, and enough boxes to fill its round (POSTS has its wall)
    ...(() => { const { rx, rz, door: d } = ARENA, box = (a, b) => ({ x0: ARENA.x - b, x1: ARENA.x + b, z0: ARENA.z - a, z1: ARENA.z + a }); return [box(rx * 0.9, rz * 0.36), box(rx * 0.68, rz * 0.68), box(rx * 0.36, rz * 0.9), { x0: ARENA.x - d.out + 6, x1: ARENA.x - rz * 0.8, z0: ARENA.z - d.w - 62, z1: ARENA.z + d.w + 62 }]; })(),
    // the stadium: its round, its gates across the way in, and the two sides of the goal's net. The football stadium has the same round and the same gates, and no net: its goal posts are in POSTS
    ...BOWLWALLS, ...BOWLWALLS.slice(0, 4).map((b) => { const [a, c] = ridgeOf(b.x0, b.z0), [d, e] = ridgeOf(b.x1, b.z1); return { x0: Math.min(a, d), x1: Math.max(a, d), z0: Math.min(c, e), z1: Math.max(c, e) }; }),
    // baseball: the screens behind home, the two dugouts
    wall("baseball", 74, -112, 86, 20), wall("baseball", -112, 78, 20, 90), wall("baseball", 28, -520, 84, -340), wall("baseball", -380, 48, -200, 100),
];
export const POSTS = [
    ...Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * TAU, [x, z] = arenaAt(Math.sin(a) * (ARENA.rx - 44), Math.cos(a) * (ARENA.rz - 44)); return [x, z, 60]; }),
    ...[bowlAt, ridgeAt].flatMap((at) => Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * TAU, [x, z] = at(Math.sin(a) * (BOWL.rx - 44), Math.cos(a) * (BOWL.rz - 44)); return [x, z, 60]; })), ...[1, -1].map((s) => [...ridgeAt(s * (RIDGE.door.w + 12), RIDGE.door.out), 24]),
    ...[-1, 1].flatMap((s) => [post("hoops", 0, s * (COURT.hoop + 154), 26), post("volley", s * VOLLEY.post, 0, 12)]), post("volley", VOLLEY.post + 34, 0, 24), post("tennis", TENNIS.post + 26, 0, 24), post("tennis", TENNIS.post + 22, 218, 18),
    post("baseball", 48, 48, 30), ...Array.from({ length: 57 }, (_, i) => { const a = (i / 56) * (TAU / 4), r = DIAMOND.fence + 6; return post("baseball", -Math.sin(a) * r, -Math.cos(a) * r, 13); }),
    ...SIGNS.flatMap(([id, x, z, yaw, w]) => [1, -1].map((s) => { const a = (yaw * Math.PI) / 180, d = s * (w / 2 - 14); return post(id, x + Math.cos(a) * d, z - Math.sin(a) * d, 7); })), ...LAMPS.map(([x, z]) => [x, z, 11]), ...FLOODS.map(([id, x, z]) => post(id, x, z, 16)), [...LOOKFLAG, 17], ...[1, 0, -1].map((s) => [BOARD.x + s * 50, BOARD.z, 17]),
    ...[1, -1].map((s) => [GATE.x + s * GATE.hw, GATE.z, 20]), ...LANES.flatMap((l) => [1, -1].map((s) => [l.x + s * 56, l.mouth, 9])),
    ...PLAY.flatMap((p) => { const a = p.yaw * D2R; return [-1, 0, 1].map((s) => [p.x + s * (STAND.w / 2 - 14) * Math.cos(a), p.z - s * (STAND.w / 2 - 14) * Math.sin(a), 17]); }),
];

/* ---------- where you can walk ---------- */
/** More open ground for js/townMap.js YARD: the lanes, the garden behind the lobby, the park, and the two places that reach south of it. */
export const YARDS = [...LANES.map((l) => ({ x0: l.x - l.w, x1: l.x + l.w, z0: -1060, z1: -300 })), { x0: -744, x1: 744, z0: -1060, z1: -890 }, { x0: -1850, x1: 1880, z0: -2735, z1: -1030 }, { x0: -1652, x1: -772, z0: -1060, z1: -638 }, { x0: 776, x1: 1840, z0: -1060, z1: -145 }, { x0: ARENA.isle.x - ARENA.isle.hx, x1: ARENA.isle.x + ARENA.isle.hx, z0: ARENA.isle.z - ARENA.isle.hz, z1: ARENA.isle.z + ARENA.isle.hz }, { x0: BOWL.isle.x - BOWL.isle.hx, x1: BOWL.isle.x + BOWL.isle.hx, z0: BOWL.isle.z - BOWL.isle.hz, z1: BOWL.isle.z + BOWL.isle.hz }, { x0: RIDGE.isle.x - RIDGE.isle.hx, x1: RIDGE.isle.x + RIDGE.isle.hx, z0: RIDGE.isle.z - RIDGE.isle.hz, z1: RIDGE.isle.z + RIDGE.isle.hz }];
/** On the town's map: which of the park's grounds is this, or null. */
export const parkGround = (x, z) => { if (z < RIDGE.span.z1 && (z < NORTH_Z || Math.abs(x - RIDGE.span.x) < RIDGE.span.w)) return parkGround(...bowlOf(x, z)); if (overlook(x, z)) return "stone"; if (x > ARENA.span.x0 && Math.abs(z - ARENA.span.z) < ARENA.span.w && x < ARENA.span.x1) return "wood"; if (x > EAST_X) return arenaPaved(x, z) ? "stone" : isleD(x, z) > -100 ? "sand" : "grass"; if (x < BOWL.span.x1 && Math.abs(z - BOWL.span.z) < BOWL.span.w && x > BOWL.span.x0) return "wood"; if (x < WEST_X) return onTurf(x, z) ? "grass" : bowlPaved(x, z) ? "stone" : bowlD(x, z) > -100 ? "sand" : "grass"; if (landing(x, z)) return "stone"; for (const q of WALKS) if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) return "stone"; for (const l of LANES) if (Math.abs(x - l.x) < l.w && z > l.z0 && z < l.z1) return "stone"; if (Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z) < LOOKOUT.r) return "stone"; for (const q of PLOTS) if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) return q.ground; return null; };
/** The arena island's paving: from the bridge to the door, the round place in the middle of it, and a way all round the building. */
export const PLAZA = { x: 2660, z: -1075, r: 214 }, APRON = 1.2;
export const arenaPaved = (x, z, p = 0) => Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + p || (Math.abs(z - ARENA.z) < 96 + p && x > ARENA.span.x1 - 12 - p && x < ARENA.x) || Math.hypot((z - ARENA.z) / (ARENA.rx * APRON + p), (x - ARENA.x) / (ARENA.rz * APRON + p)) < 1;
/** The stadium island's: a small pitch in the way to the goal (TURF: its middle, half as wide the way you walk and half as long; the stone goes edge further out on every side), the ground under the goal, and a way all round the building. */
export const TURF = { x: -2632, z: -1660, hx: 156, hz: 296, edge: 60 };
const onTurf = (x, z) => Math.abs(x - TURF.x) < TURF.hx && Math.abs(z - TURF.z) < TURF.hz;
export const bowlPaved = (x, z, p = 0) => (Math.abs(x - TURF.x) < TURF.hx + TURF.edge + p && Math.abs(z - TURF.z) < TURF.hz + TURF.edge + p) || (Math.abs(z - BOWL.z) < 96 + p && x < BOWL.span.x0 + 12 + p && x > BOWL.x) || (Math.abs(z - BOWL.z) < BOWL.door.w + 46 + p && x > BOWL.x && x < TURF.x) || Math.hypot((z - BOWL.z) / (BOWL.rx * APRON + p), (x - BOWL.x) / (BOWL.rz * APRON + p)) < 1;
/** The park's end of the stadium's bridge: a paved place behind the soccer field's west goal. */
export const LANDING = { x0: BOWL.span.x1 - 6, x1: -1576, z: BOWL.z, w: 104 };
export const ridgePaved = (x, z, p = 0) => bowlPaved(...bowlOf(x, z), p);
/** The park's end of the football stadium's bridge: a strip of paving on the lookout's north side, under the round itself. */
export const OVERLOOK = { x: RIDGE.x, z0: RIDGE.span.z1 - 6, z1: -2590, w: 104 };
const overlook = (x, z, p = 0) => z > OVERLOOK.z0 - p && z < OVERLOOK.z1 + p && Math.abs(x - OVERLOOK.x) < OVERLOOK.w + p;
const landing = (x, z, p = 0) => x > LANDING.x0 - p && x < LANDING.x1 + p && Math.abs(z - LANDING.z) < LANDING.w + p;
/** Is this ground taken (a place, a way, the room kept beside one), or within p of it? Nothing grows there. */
const near = (q, x, z, p) => x > q.x0 - p && x < q.x1 + p && z > q.z0 - p && z < q.z1 + p;
export const taken = (x, z, p = 0) => (x > 1690 - p && x < 2300 && Math.abs(z - ARENA.span.z) < 170 + p) || (x < LANDING.x1 + p && x > -2300 && Math.abs(z - LANDING.z) < 170 + p) || (z < OVERLOOK.z1 + p && z > NORTH_Z && Math.abs(x - OVERLOOK.x) < 170 + p) || PLOTS.some((q) => near(q, x, z, p)) || KEEPS.some((q) => near(q, x, z, p)) || WALKS.some((q) => near(q, x, z, p)) || LANES.some((l) => near({ x0: l.x - l.w, x1: l.x + l.w, z0: l.z0, z1: l.z1 }, x, z, p) || near({ x0: l.fence - 10, x1: l.fence + 10, z0: FENCE.z0, z1: l.end }, x, z, p)) || Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z) < LOOKOUT.r + p || Math.hypot(x - LOOKFLAG[0], z - LOOKFLAG[1]) < 30 + p || Math.hypot(x - BOARD.x, z - BOARD.z) < 70 + p || PLAY.some((s) => [0, STAND.at].some((d) => Math.hypot(x - s.x - d * Math.sin(s.yaw * D2R), z - s.z - d * Math.cos(s.yaw * D2R)) < 74 + p));

/* ---------- what can be seen through the lanes ---------- */
/** The lobby's walls and the two tall fences leave two gaps between the square and the park. From (x, z), what shows through them: [{ s0, s1 }], each a fan of straight looks (x goes s for every step of z). */
const WALLX = 527, NEAR = -337, FAR = -847;
export function gaps(x, z) {
    const out = []; if (within(x, z) && z > FENCE.z0) return out;
    for (const { side, end } of LANES) {
        let a = -Infinity, b = Infinity; const keep = (at, lo, hi) => { const d = at - z; if (Math.abs(d) < 1) return; const p = (lo - x) / d, q = (hi - x) / d; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }, X = side > 0 ? [WALLX, SIDE_X - 8] : [8 - SIDE_X, -WALLX];
        for (const at of [NEAR, FAR]) keep(at, ...X); for (const at of [FENCE.z0, -344, ...(z > end ? [end] : [])]) if (side > 0) keep(at, -1e6, X[1]); else keep(at, X[0], 1e6); if (a < b) out.push({ s0: a, s1: b });
    }
    return out;
}
/** Does any part of the box { x0, x1, z0, z1 } (on the far side of the lanes) show through them? pad: how much more than that to count. */
export const shows = (list, x, z, q, pad = 40) => list.some(({ s0, s1 }) => { let a = Infinity, b = -Infinity; for (const at of [q.z0, q.z1]) for (const s of [s0, s1]) { const p = x + s * (at - z); a = Math.min(a, p); b = Math.max(b, p); } return b > q.x0 - pad && a < q.x1 + pad; });
/** From the square, what stands higher than the lanes' fences (palms, floodlights): all that shows between the lobby and the building beside it. */
export function over(x, z) {
    if (within(x, z)) return []; const at = (X, Z) => (X - x) / (Z - z);
    return LANES.map(({ side, end }) => { const by = at(side * WALLX, NEAR), wall = z > end + 1 ? at(side * SIDE_X, end) : -side * 1e6; return side > 0 ? { s0: wall, s1: by } : { s0: by, s1: wall }; }).filter((q) => q.s0 < q.s1);
}
/** The same from the park, looking back at the town: past the lobby on either side, west of the Arcade and east of the Wardrobe. tall: what stands higher than the lanes' fences shows over them too. */
export function openings(x, z, tall = false) {
    if (x > EAST_X || x < LAND.x - LAND.hx) return [{ s0: -1e6, s1: 1e6 }];   // from the arena's island, and from the stadium's and its bridge, all of the town can be seen; js/park3d.js behind() leaves out what a building hides
    if (tall && z > -400) return [{ s0: -1e6, s1: 1e6 }]; const out = tall ? [] : gaps(x, z), at = (X, Z) => (X - x) / (Z - z);
    if (tall) { const past = [NEAR, ...(z < FAR - 1 ? [FAR] : [])], e = { s0: Math.max(...past.map((q) => at(WALLX, q))), s1: at(SIDE_X, -96) }, w = { s0: at(-SIDE_X, z < LANES[0].end - 1 ? LANES[0].end : -154), s1: Math.min(...past.map((q) => at(-WALLX, q))) }; for (const q of [e, w]) if (q.s0 < q.s1) out.push(q); }
    out.push({ s0: at(1312, -96), s1: 1e6 }, { s0: -1e6, s1: at(-1968, -154) }); return out;
}
/** Standing in a lane, or north of the buildings: then the park is all round them. */
export const within = (x, z) => z < LANES[0].mouth + 30 || inPark(x, z);
