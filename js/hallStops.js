/* ==========================================
   Anchor Board — the Arcade Hall (Dec 22 2026, QUEUE 328): what stands in the hall and where, and how big the hall is.
   Eddie: "immersive ... students can walk around and select different games and walk around in first person (I don't want this to
   cause saves needed though) almost like a single player lobby". Phase 1: the seven games, the leaderboard and the Game list.
   Phase 2: the class game's gate and Play a classmate on either side of the leaderboard, and the student's own things by the doors: My work
   and My path on the right, My stats beside the way in. The double doors are the Arcade's front door, onto the town's square (js/townMap.js). Nothing from Phase 1 moved
   (the Game list came 8 out from the wall, so My work never covers its edge).

   Nothing in the hall's files (js/hall*.js) saves or fetches. js/hallPage.js is the page around it; js/hubArcade.js opens it.
   Dec 23, later (QUEUE 362). Eddie: "the machines are so close to each other and the doors are so close ... the games are maybe categorized so that it's not just
   cluttered and kids don't know what is what ... multi-dimensional rather than just one hall", and of three layouts he picked "Main hall and game rooms". The hall
   is longer, and two open rooms (BAYS) stand along its right side, each for one kind of game (GROUPS), with no doors to wait for. It grew north and east only:
   the lighthouse's door and the Wardrobe's are where they were, and nothing outside changed. To add a game: a line in ALL with its g and an empty place (the
   benches in the rooms stand on them), and its picture and signs as before.
   A student stands 97 units tall; their eyes are at 94. x runs left to right, z from the leaderboard (-NZ) to the door (Z).
========================================== */
export const X = 308, Z = 476, NZ = 700, EAST = 756, WALL = 16, OPEN_Y = 212, TOP = 300, EYE = 94, WALK = 235, TURN = 1.9;

/* yaw: which way it faces (0 is south, toward the door). at: where you stand. fit: how much of it fills the view (w, h, its middle).
   view, win: stand this many degrees off to the side, up close, or further back while it pays out. wide: a machine's width when it isn't 64.
   duo: a machine for two, not one of the seven games. kind: cab (a machine), gate, board, wall (the Game list), show (a lit display on a
   stand), case, door. Nothing stands in both rooms: the character, the Store and all there is to wear are only in the Wardrobe (Eddie, Dec 23).
   g: which kind of game it is (GROUPS). Skill games stand along the window wall, the others in their own rooms. The Game list faces the door, beside
   the first room, so you can read all of it from where you come in. */
/** The kinds of games, in the order the Game list says them: name, color. The only place they are named: the signs, the Game list and its map read this. */
export const GROUPS = { skill: { t: "Skill games", c: "#F2B33D" }, table: { t: "Board games", c: "#FF9A62" }, adv: { t: "Adventure games", c: "#46D08A" }, board: { t: "Puzzle games", c: "#7FC4FF" } };   // Dec 24: board was "Board games" until there were real ones (Eddie: "Let's rename that room and add real board games")
/** The open rooms on the right: which games, from z0 to z1, and the opening from o0 to o1 (OPEN_Y high). They run from the hall's wall (WALL thick) to EAST. layout() puts the ones with a game in them in BAYS;
    a room with none is a plain wall. den: the board game room (Dec 24, js/hallDen.js makes all of it): no machines, tables you sit down at. solid: what else you can't walk through, as js/hallKit.js ground has it. They are in order from the way in. */
const ROOMY = [{ g: "table", den: 1, z0: 112, z1: 460, o0: 200, o1: 372, solid: [[546, 446, 40], [590, 446, 40], [634, 446, 40], [500, 436, 32], [700, 408, 26, 1], [640, 286, 34, 1]] }, { g: "adv", z0: -276, z1: 96, o0: -258, o1: 74 }, { g: "board", z0: -664, z1: -292, o0: -592, o1: -310 }];
export const BAYS = [];
const ALL = [
    { id: "depth", kind: "cab", t: "Depth Finder", c: "#4C94FF", g: "skill", x: -246, z: 86, yaw: 66 },   // Dec 22: Eddie wanted it here in place of The Climb, which stays on the Arcade page
    { id: "blitz", kind: "cab", t: "Fact Blitz", c: "#F2B33D", g: "skill", x: -246, z: -94, yaw: 66 },
    { id: "golf", kind: "cab", t: "Slope Golf", c: "#46D08A", g: "skill", x: -246, z: -274, yaw: 66 },
    { id: "bridge", kind: "cab", t: "Balance Bridge", c: "#7FC4FF", g: "skill", x: -246, z: -454, yaw: 66 },
    // Dec 23: the class games that can be played alone (js/soloGames.js). Each stands here once the Arcade page has it (layout's has.solo)
    { id: "mast", kind: "cab", solo: 1, t: "Crow's Nest", c: "#FF9F4A", g: "adv", x: 402, z: -214, yaw: 14 },
    { id: "glass", kind: "cab", solo: 1, t: "Harbor Glass", c: "#54C8FF", g: "adv", x: 566, z: -214, yaw: 6 },
    { id: "stead", kind: "cab", solo: 1, t: "Cloudstead", c: "#9BE26B", g: "adv", x: 694, z: -112, yaw: -78 },
    { id: "cove", kind: "cab", solo: 1, t: "Lighthouse Defense", c: "#FF7A62", g: "adv", x: 694, z: 30, yaw: -84 },
    { id: "drop", kind: "cab", t: "Block Drop", c: "#FF6B5E", g: "board", x: 402, z: -602, yaw: 14 },
    { id: "merge", kind: "cab", t: "Number Merge", c: "#A98BFF", g: "board", x: 566, z: -602, yaw: 6 },
    { id: "grid", kind: "cab", t: "Safe Grid", c: "#3FD6C8", g: "board", x: 694, z: -496, yaw: -78 },
    // Dec 24: the board game room's tables. Each is a seat: you stand (sit) on its yaw side. The id is the game's in js/soloGames.js. Chess and checkers share the long table
    { id: "chess", kind: "table", solo: 1, t: "Chess", c: "#E8B65A", g: "table", x: 640, z: 240, yaw: -90 },
    { id: "checkers", kind: "table", solo: 1, t: "Checkers", c: "#FF7A62", g: "table", x: 640, z: 332, yaw: -90 },
    { id: "four", kind: "table", solo: 1, t: "Four in a Row", c: "#2FC3AB", g: "table", x: 510, z: 176, yaw: 0 },
    { id: "eights", kind: "table", solo: 1, round: 1, t: "Crazy Eights", c: "#F2B33D", g: "table", x: 440, z: 392, yaw: -112 },
    { id: "list", kind: "wall", t: "Game list", c: "#F2B33D", x: 252, z: 122, yaw: -8, at: 118, fit: [84, 170, 85] },
    { id: "board", kind: "board", t: "Leaderboard", c: "#F2B33D", x: 0, z: 14 - NZ, yaw: 0, at: 262, fit: [318, 210, 168] },
    { id: "class", kind: "gate", t: "Play with your class", c: "#7FC4FF", x: -222, z: 44 - NZ, yaw: 0, view: 22, at: 150, fit: [176, 238, 108] },
    { id: "duel", kind: "cab", duo: 1, wide: 104, win: -30, t: "Play a classmate", c: "#FF7FB0", x: 222, z: 58 - NZ, yaw: -12 },
    { id: "work", kind: "show", t: "My work", c: "#7FC4FF", x: -290, z: 358, yaw: 90, at: 150, fit: [138, 120, 104] },
    { id: "path", kind: "show", t: "My path", c: "#46D08A", x: -290, z: 214, yaw: 90, at: 150, fit: [138, 120, 104] },
    { id: "stats", kind: "case", t: "My stats", c: "#F2B33D", x: 168, z: 452, yaw: 180, at: 160, fit: [160, 196, 110] },
    { id: "town", kind: "door", t: "Town square", c: "#7FC4FF", x: 0, z: 476, yaw: 180, at: 128, fit: [130, 176, 92] },   // Dec 23: the Arcade's one front door. The Wardrobe has its own across the square, and the ferry goes to the lighthouse (js/townMap.js)
];
/* ---------- the Wardrobe (Eddie, Dec 22: "you walk into a room where your character is displayed ... you can try on clothes ... so that way I can almost like close
   that room off"). Dec 23: its own building, across the square from the Arcade, and its door looks at the Arcade's. Same units, same map: it starts FAR further on
   than the hall's wall, which is how wide the square is (js/townMap.js WARD_N, tested). Your character stands on a turning stage in the middle; the racks stand round
   the walls, each one a tab of the page's own Make it yours (part: js/hubLook.js PART_TABS). look: what the view keeps in the middle while you try things on ("head",
   "body", "feet"); back: seen from behind. ---------- */
const FAR = 1536;
export const W = { X: 250, N: 492 + FAR, S: 1012 + FAR, TOP: 240, STAGE: { x: 0, z: 752 + FAR, y: 14, r: 48 } };
const WARD = [
    { id: "hair", kind: "rack", part: 0, look: "head", t: "Hair and face", c: "#FF7FB0", x: -236, z: 588 + FAR, yaw: 90 },
    { id: "hats", kind: "rack", part: 5, look: "head", t: "Hats", c: "#F2B33D", x: -236, z: 728 + FAR, yaw: 90 },
    { id: "glasses", kind: "rack", part: 6, look: "head", t: "Glasses", c: "#3FD6C8", x: -236, z: 868 + FAR, yaw: 90 },
    { id: "tops", kind: "rack", part: 2, look: "body", t: "Tops", c: "#7FC4FF", x: 236, z: 588 + FAR, yaw: -90 },
    { id: "bottoms", kind: "rack", part: 3, look: "body", t: "Bottoms", c: "#46D08A", x: 236, z: 728 + FAR, yaw: -90 },
    { id: "shoes", kind: "rack", part: 4, look: "feet", t: "Shoes", c: "#FF6B5E", x: 236, z: 868 + FAR, yaw: -90 },
    { id: "packs", kind: "rack", part: 7, look: "body", back: 1, t: "Capes and packs", c: "#A98BFF", x: -168, z: 996 + FAR, yaw: 180 },
    { id: "store", kind: "store", look: "body", t: "Store", c: "#F2B33D", x: 0, z: 974 + FAR, yaw: 180 },
    { id: "me", kind: "stage", t: "Your look", c: "#A98BFF", x: 0, z: 752 + FAR, yaw: 180, at: 150, fit: [84, 140, 70] },
    { id: "style", kind: "easel", t: "Page colors", c: "#46D08A", x: -158, z: 512 + FAR, yaw: 0, at: 120, fit: [84, 100, 88] },
    { id: "out", kind: "door", t: "Town square", c: "#7FC4FF", x: 0, z: 492 + FAR, yaw: 0, at: 128, fit: [130, 176, 92] },
];
/** The mirror on the Wardrobe's south wall: the middle of its glass, half as wide, its bottom and top. It is a hole in the wall with you behind it (js/wardShow.js). */
export const GLASS = { x: 168, z: W.S, w: 44, y0: 10, y1: 172 };
/** What stands in the Wardrobe for this student. wardrobe({ store: false }) leaves the Store out (no tokens yet). */
for (const s of WARD) if (s.kind === "rack") Object.assign(s, { at: 116, fit: [120, 172, 92] }); else if (s.kind === "store") Object.assign(s, { at: 150, fit: [190, 176, 92] });
export const RACKS = []; export const wardrobe = (has = {}) => { RACKS.splice(0, RACKS.length, ...WARD.filter((s) => s.id !== "store" || has.store !== false)); return RACKS; }; wardrobe();
export const inWard = (id) => WARD.some((s) => s.id === id), inTown = (id) => ROOMS.town.stops.some((s) => s.id === id);
/** The rooms besides the hall: what stands in each. js/townMap.js fills in the town's (its places are worked out there, from this file's numbers). */
export const ROOMS = { town: { stops: [] }, ward: { stops: WARD } };
/** Every pair of doors: its name (the stop's, on the side it is named from), the room on that side (from) and the stop there, the room behind it (to) and the stop on that side. The town is in the middle of everything. */
export const WAYS = [{ id: "town", from: "hall", to: "town", back: "in" }, { id: "ward", from: "town", to: "ward", back: "out" }];
/** What is standing in the hall right now. layout() fills it before the hall opens; every hall file reads this one list. */
export const STOPS = [];
/** What only makes the room feel lived in, and is never a stop: { k: "bench" (w wide, back: it has a back to lean on) or "plant" (tall), x, z, yaw }. */
export const DRESS = [];
/** The neon math signs by the doors: [sign, x, y, z, color]. Each wall has a pair that undo each other. layout() leaves out a pair that something stands in front of. */
export const MATH = [];
/** The ring lamps down the middle of the hall. */
export const RINGS = [316, -60, -430];
/** Where a poster can hang: [yaw, x, z, ...the stops that would cover it]. They keep their order: each place has its own picture (js/hallSigns.js posters). */
export const POSTERS = [[90, 3.4 - X, -184], [90, 3.4 - X, -364], [-90, EAST - 3.4, -38], [-90, EAST - 3.4, -416], [90, 3.4 - X, -4], [-90, X - 3.4, 424], [180, 162, Z - 3.4, "stats"], [180, -162, Z - 3.4], [90, 3.4 - X, -540]];
/**
 * What stands in the hall for this student. has: { depth (false: none of the class's standards have a dive, and the Arcade page leaves it out too; a bench and a
 * plant take its place), class, duel, work, path, stats, town (each true when that student has it), solo: the class games on their Arcade page [id] (what isn't in ALL has no machine yet) }. What isn't there leaves the wall as it was.
 */
export function layout(has = {}) {
    const solo = has.solo || [], here = (id) => (id === "depth" ? has.depth !== false : ["class", "duel", "work", "path", "stats", "town"].includes(id) ? !!has[id] : ALL.find((s) => s.id === id).solo ? solo.includes(id) : true);
    STOPS.splice(0, STOPS.length, ...ALL.filter((s) => here(s.id))); BAYS.splice(0, BAYS.length, ...ROOMY.filter((b) => STOPS.some((s) => s.g === b.g))); const den = BAYS.some((b) => b.den); const add = (when, d) => { if (when) DRESS.push({ yaw: 0, ...d }); }; DRESS.length = 0;
    for (const k of [-1, 1]) {
        add(k < 0 || !has.stats, { k: "bench", x: k * 162, z: Z - 21, yaw: 180, w: 108, back: 1 }); add(1, { k: "plant", x: k * 278, z: Z - 34, tall: 70 });
        add(!has[k < 0 ? "class" : "duel"], { k: "bench", x: k * 250, z: 24 - NZ, w: 88 }); add(!has[k < 0 ? "class" : "duel"], { k: "plant", x: k * 193, z: 28 - NZ, tall: 62 });
    }
    add(!here("depth"), { k: "bench", x: 21 - X, z: 84, yaw: 90, w: 108, back: 1 }); add(!here("depth"), { k: "plant", x: 30 - X, z: 4, tall: 74 });
    for (const b of BAYS) { if (b.den) continue; const z = (v) => b.z1 - v; add(!(b.g === "adv" && here("cove")), { k: "bench", x: EAST - 21, z: z(62), yaw: -90, w: 88, back: 1 }); add(1, { k: "plant", x: EAST - 32, z: b.z0 + 34, tall: 76 }); add(1, { k: "plant", x: X + WALL + 34, z: z(32), tall: 62 }); }   // a bench where the next game will stand
    MATH.splice(0, MATH.length, ...(has.work || has.path ? [] : [["+", -X, 130, 395, "#F2B33D"], ["\u2212", -X, 130, 333, "#7FC4FF"]]), ...(den ? [] : [["\u00D7", X, 130, 333, "#F2B33D"], ["\u00F7", X, 130, 395, "#7FC4FF"]])); return STOPS;
}
layout();
export const stop = (id) => ALL.find((s) => s.id === id) || ROOMS.town.stops.find((s) => s.id === id) || WARD.find((s) => s.id === id);
export const isCab = (s) => s.kind === "cab";
/** The games (and not the machine for two). */
export const isGame = (s) => (isCab(s) && !s.duo) || isTable(s);
/** A table in the board game room: you sit down at it. How high its top is. */
export const isTable = (s) => s.kind === "table", TABLE_Y = 46;
/** A game's stand out in Harbor Park (js/parkMap.js PLAY): stepped up to like a machine, with the same words and the same Play. */
export const isPlay = (s) => s.kind === "pitch";
export const facing = (yaw) => [Math.sin((yaw * Math.PI) / 180), Math.cos((yaw * Math.PI) / 180)];
/** The room a place is in, or undefined out in the hall. */
export const bayAt = (x, z) => (x < X + WALL / 2 ? undefined : BAYS.find((b) => z > b.z0 - 8 && z < b.z1 + 8));
/** The hall's right wall without the openings: [from, to] of each piece, from the way in to the far end. */
export const rightWall = () => { const E = [Z, ...BAYS.flatMap((b) => [b.o1, b.o0]), -NZ], out = []; for (let i = 0; i < E.length; i += 2) out.push([E[i + 1], E[i]]); return out; };
/** Where each group's sign hangs: [group, x, z, which way it is turned]. It faces both the way in and the middle of the hall. */
export const signs = () => [["skill", -214, -110, 40], ...BAYS.map((b) => (b.den ? [b.g, 170, 128, -36] : [b.g, 204, (b.o0 + b.o1) / 2 + 6, b.g === "adv" ? -42 : -36]))].filter(([g]) => STOPS.some((s) => s.g === g));
/** What a straight look from (ax, ay, az) along (dx, dy, dz) meets first of the walls round the rooms: how far along it is, or Infinity. */
export function wallAhead(ax, ay, az, dx, dy, dz) {
    if (!BAYS.length) return Infinity; let best = Infinity; const hit = (k, yes) => { if (k > 0.01 && k < best && yes(ax + dx * k, ay + dy * k, az + dz * k)) best = k; };
    if (dx) for (const x of [X, X + WALL]) hit((x - ax) / dx, (_, y, z) => z > -NZ && z < Z && !BAYS.some((b) => z > b.o0 && z < b.o1 && y < OPEN_Y)); if (dz) for (const b of BAYS) for (const z of [b.z0, b.z1]) hit((z - az) / dz, (x) => x > X + WALL && x < EAST); return best;
}
/** The floor as rooms, for js/hallKit.js ground: how near the walls you can stand. The hall, then each room and the way into it. */
export const floors = () => [{ x0: 34 - X, x1: X - 34, z0: 40 - NZ, z1: Z - 30 }, ...BAYS.map((b) => ({ x0: X + WALL + 30, x1: EAST - 34, z0: b.z0 + 34, z1: b.z1 - 30, way: { x0: X - 40, x1: X + WALL + 40, z0: b.o0 + 26, z1: b.o1 - 26 } }))];
