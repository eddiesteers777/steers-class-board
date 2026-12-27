/* ==========================================
   Anchor Board — the map of Anchor Harbor, the town round the main lobby (Dec 23 2026, QUEUE 375). Eddie: "the exterior for the main lobby to be there and then
   everything come from it and it all make sense ... when they walk out of the lobby there is a boat that takes them to the lighthouse ... the inside of where doors
   and such should make sense to the exterior". So every number that a building's inside and its outside share is here, once:
     the lobby       BAYS: what each piece of its bowed front is. js/lobbyRoom.js builds it from inside, js/townLobby.js the same bays from outside.
     the Arcade      its hall (js/hallStops.js) stands in the town as it is, turned a quarter: its double doors are its front door on the square.
     the Wardrobe    the same, across the square from it.
     the harbor      the dock on the square's middle line, the ferry beside it, and the lighthouse straight ahead, far out.
   Numbers only, and what can be walked on: tools/hub/town-map.test.mjs runs this in node.

   Three maps. The town's: 0, 0 is the middle of the lobby's front, x to the right on a map (east), z toward the harbor (south). The hall's (js/hallStops.js), which the
   Wardrobe shares: toHall() and toTown() turn one into the other, so walking through a door changes nothing about where you are. And My Path's (js/pathMap.js), with the
   lighthouse at 0, 0: fromPath() and toPath(). Directions: a yaw y in degrees looks along (sin y, cos y) on its own map; toHallYaw() turns the town's into the hall's.
   A student stands 97 tall.
========================================== */
import { X, Z, EAST, WALL, W, ROOMS } from "./hallStops.js?v=13";
import { stride } from "./hallKit.js?v=5";
import { joined, isleD, bowlD, ridgeD, ARENA, BOWL, RIDGE, WALLS, POSTS, YARDS, PLAY, STAND, above } from "./parkMap.js?v=16";
const D2R = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- the lobby: a room with a bowed front. You start looking out of the front, toward the harbor, so what is on your right inside is to the west outside ---------- */
/** On the lobby's own map (js/lobbyRoom.js): the bow is made of straight pieces whose inside corners are all R from 0, 0; SIDE walls at x = -SIDE and SIDE; the back wall at z = BACK; HI is the ceiling. THICK: every wall. */
export const LOBBY = { R: 536, HI: 384, BACK: 330, THICK: 16, name: "Main Lobby" };
/** Each piece of the bow: id, how wide, and what it is: a door (HALF, HIGH in js/hallDoors.js), a window (inside and out), the desk (My work: inside a counter, outside the same
    piece of wall with its brass letter slot), or the board. Left to right as you stand inside. to: where a door leads. */
const BOW = [["ward", 156, "door"], ["winL", 130, "window"], ["work", 156, "desk"], ["board", 456, "board"], ["ferry", 156, "door"], ["winR", 130, "window"], ["arcade", 156, "door"]];
/** { id, kind, w, a (degrees round from straight ahead, right is +), h (half of the turn it takes up), d (how far its inside face is from 0, 0), x, z (the middle of that face on
    the lobby's map), yaw (which way it looks) }. Edges meet exactly. */
export const BAYS = (() => {
    const half = (w) => Math.asin(w / 2 / LOBBY.R) / D2R, mid = BOW.findIndex((b) => b[2] === "board"), out = BOW.map(([id, w, kind]) => ({ id, w, kind, a: 0, h: half(w), d: Math.sqrt(LOBBY.R ** 2 - (w / 2) ** 2) }));
    for (const s of [1, -1]) { let a = out[mid].h; for (let i = mid + s; i >= 0 && i < out.length; i += s) { out[i].a = s * (a + out[i].h); a += 2 * out[i].h; } }
    return out.map((b) => ({ ...b, x: b.d * Math.sin(b.a * D2R), z: -b.d * Math.cos(b.a * D2R), yaw: b.a ? -b.a : 0 }));
})();
export const bay = (id) => BAYS.find((b) => b.id === id);
/** Where the bow ends and the straight side walls start: the inside corner { x (SIDE), z }. */
export const CORNER = (() => { const b = BAYS[BAYS.length - 1], e = (b.a + b.h) * D2R; return { x: LOBBY.R * Math.sin(e), z: -LOBBY.R * Math.cos(e) }; })();
export const SIDE = CORNER.x;
/** The middle of the bow on the town's map, and about how far its outside is from there (its corners; the board's piece is nearer). */
export const BOWED = { x: 0, z: -bay("board").d - LOBBY.THICK, r: LOBBY.R + LOBBY.THICK };
/** The lobby's map to the town's: half a turn, the outside of the board's piece just touching 0, 0. */
export const lobbyToTown = (x, z) => [x ? -x : 0, BOWED.z - z], townToLobby = lobbyToTown;
/** The outside of a bay: { id, kind, w (inside), x, z (straight behind the middle of its inside, at the ground, on the town's map), yaw (the way it faces: 0 is toward the harbor), l, r (how far
    the outside wall goes to the left and right of there, as you face it from outside) }. */
export const outside = (id) => {
    const i = BAYS.findIndex((b) => b.id === id), b = BAYS[i], k = (b.d + LOBBY.THICK) / b.d, [x, z] = lobbyToTown(b.x * k, b.z * k), more = (q) => LOBBY.THICK * Math.tan(((q ? b.h + q.h : 90 - Math.abs(b.a)) / 2) * D2R);   // the last ones turn into the side walls
    return { id, kind: b.kind, w: b.w, x, z, yaw: b.yaw, l: b.w / 2 + more(BAYS[i + 1]), r: b.w / 2 + more(BAYS[i - 1]) };
};
/** The lobby's outside walls: { x0, x1, z0 (its back), z1 (where the bow starts) }. */
export const LOBBYBOX = { x0: -SIDE - LOBBY.THICK, x1: SIDE + LOBBY.THICK, z0: lobbyToTown(0, LOBBY.BACK + LOBBY.THICK)[1], z1: (() => { const o = outside("ward"); return o.z - o.r * Math.sin(o.yaw * D2R); })() };
/** The ring of columns under the roof in front of the bow: how far out, how thick, and at how many degrees each stands (at the edges between bays, and two either side of the board). */
export const COLUMNS = { r: BOWED.r + 84, thick: 15, at: (() => { const e = []; BAYS.forEach((b) => { e.push(b.a + b.h); if (b === BAYS[0]) e.push(b.a - b.h); }); e.push(-8.6, 8.6); return e.map((a) => +a.toFixed(3)).sort((p, q) => p - q); })() };

/* ---------- the two buildings on the square: the hall and the Wardrobe as they really are inside, a quarter turn round ---------- */
/** How far either front stands from the square's middle line, and where along it their doors are. */
export const FRONT = 760, DOORS = 170;
export const toTown = (x, z) => [z - Z - WALL - FRONT, DOORS - x], toHall = (x, z) => [DOORS - z, x + FRONT + Z + WALL];
export const toHallYaw = (y) => y - 90, toTownYaw = (y) => y + 90;
/** Where the Wardrobe's inside starts on the hall's map (js/hallStops.js W.N): its door's outside face is FRONT to the east. */
export const WARD_N = toHall(0, 0)[1] + FRONT + WALL;
const turned = (x0, x1, z0, z1) => { const [a, b] = toTown(x0, z0), [c, d] = toTown(x1, z1); return { x0: Math.min(a, c), x1: Math.max(a, c), z0: Math.min(b, d), z1: Math.max(b, d) }; };
/** Their outside walls on the town's map. ARCADEBOX: the hall. BAYBOX: its three game rooms, joined on its north side; the board game room is the one by the front, flush with it, its windows looking north over Harbor Park. WARDBOX: the Wardrobe. */
export const ARCADEBOX = turned(-X - WALL, X + WALL, -716, Z + WALL), BAYBOX = turned(X, EAST + WALL, -680, Z + WALL), WARDBOX = turned(-W.X - WALL, W.X + WALL, WARD_N - WALL, WARD_N + (W.S - W.N) + WALL);
/** Their front doors on the town's map: the middle of the doorway in the outside face, and the way it faces. */
export const ARCADEDOOR = { x: -FRONT, z: DOORS, yaw: 90 }, WARDDOOR = { x: FRONT, z: DOORS, yaw: -90 };

/* ---------- the square, the seaside walk, the dock and the ferry ---------- */
export const SQUARE = { x: 0, z: 350, r: 285 };   // round, with the compass in its middle
/** Paved besides the square: a ring in front of the bow (from its wall out to r), a round place at each front door, and straight ways between { a, b, w: half as wide }. */
export const PAVED = { apron: { x: BOWED.x, z: BOWED.z, r: BOWED.r + 170 }, rounds: [{ x: -620, z: DOORS, r: 138 }, { x: 620, z: DOORS, r: 138 }], ways: [{ a: [-560, 190], b: [-200, 300], w: 66 }, { a: [560, 190], b: [200, 300], w: 66 }, { a: [-470, -170], b: [-600, 100], w: 58 }, { a: [470, -170], b: [600, 100], w: 58 }, { a: [0, 600], b: [0, 740], w: 74 }] };
export const PROMENADE = { x0: -1500, x1: 1240, z0: 684, z1: 768 };
/** The dock: a straight pier on the square's middle line. The ferry lies along its east side with its bow to the sea; you step aboard at z = BERTH.z. */
export const DOCK = { x: 0, w: 62, z0: 740, z1: 1180, gate: 800 }, BERTH = { x: 122, z: 1080, yaw: 0 };
/** The island: a long rounded block, with Harbor Park's joined to it at the back (js/parkMap.js). landD: how far (x, z) is from its shore, under 0 on it. townD: the same for the town's block alone. */
export const ISLE = { x: -300, z: -90, hx: 1810, hz: 950, r: 300 };
const wave = (x, z) => 13 * Math.sin(x * 0.0067 + z * 0.005) + 7 * Math.sin(x * 0.019 - z * 0.015 + 1.3);
export const landD = (x, z) => joined(townD(x, z) - wave(x, z), x, z) + wave(x, z);
export function townD(x, z) {
    const qx = Math.abs(x - ISLE.x) - (ISLE.hx - ISLE.r), qz = Math.abs(z - ISLE.z) - (ISLE.hz - ISLE.r), b = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - ISLE.r;
    return b + wave(x, z);
}
/** The nearest shore, the arena's own island and the two stadiums' (js/parkMap.js) counted too. */
export const shoreD = (x, z) => (x > 2000 ? Math.min(landD(x, z), isleD(x, z)) : x < -2000 ? Math.min(landD(x, z), bowlD(x, z)) : z < -2700 ? Math.min(landD(x, z), ridgeD(x, z)) : landD(x, z));
/** How high the ground is that far from the shore: flat, a beach, then down under the water (the sea is at -46). */
export const FLAT = -78, heightAt = (d) => (d < FLAT ? 0 : d < 34 ? -58 * Math.pow((d - FLAT) / 112, 1.6) : -58 - (d - 34) * 0.9);

/* ---------- far out: the lighthouse, on My Path's own map ---------- */
export const LIGHT = { x: 0, z: 6200 };
export const fromPath = (x, z) => [x + LIGHT.x, z + LIGHT.z], toPath = (x, z) => [x - LIGHT.x, z - LIGHT.z];

/* ---------- the painting place (QUEUE 412): a raised deck at the west end of the seaside walk, out over the beach, with an easel that looks out to sea (js/townPaint.js) ---------- */
/** DECK: its boards on the town's map (from the walk's edge out over the water), y how high they are; the two steps up to it lie on the walk, STEPS deep. EASEL: the easel's stop, and the way it
    faces (toward whoever paints): they look past the canvas a little west of south, the lighthouse on their left and the low sun on their right. The canvas is js/hall3d.js INTO.easel: 84 wide,
    62 high, its middle at y 92, 2 in front of the stop. */
export const DECK = { x0: -1420, x1: -1240, z0: 797, z1: 975, y: 16 }, STEPS = 24, EASEL = { x: -1330, z: 902, yaw: 165 };
/** On the deck or its steps? p: that much more all round. */
export const onDeck = (x, z, p = 0) => x > DECK.x0 - p && x < DECK.x1 + p && z > DECK.z0 - STEPS - p && z < DECK.z1 + p;

/* ---------- what there is to do outside, as js/hall3d.js wants it: on the hall's map ---------- */
const out = (id, kind, t, c, [x, z], yaw, more) => { const [a, b] = toHall(x, z); return { id, kind, t, c, x: a, z: b, yaw: toHallYaw(yaw), ...more }; }, spotOf = (id) => { const o = outside(id); return [[o.x, o.z], o.yaw]; };
/** in: back into the Arcade. ward: the Wardrobe's front door. lob-*: the lobby's three doors, by the name of the bay they are in. ferry: the gangway. The rest: the games' stands in Harbor Park. A "mouth" opens a page of its own. */
export const TOWN = [
    out("in", "door", "Arcade", "#F2B33D", [ARCADEDOOR.x, ARCADEDOOR.z], ARCADEDOOR.yaw, { at: 128, fit: [130, 176, 92] }),
    out("ward", "door", "Wardrobe", "#A98BFF", [WARDDOOR.x, WARDDOOR.z], WARDDOOR.yaw, { at: 128, fit: [130, 176, 92] }),
    ...["arcade", "ferry", "ward"].map((id) => out("lob-" + id, "mouth", "Main Lobby", "#7FC4FF", ...spotOf(id), { bay: id, at: 150, fit: [150, 190, 92] })),
    out("ferry", "mouth", "Ferry to My Path", "#3FD6C8", [DOCK.x + DOCK.w, BERTH.z], -90, { at: 66, fit: [190, 150, 80] }),
    out("paint", "easel", "Art Studio", "#FF7FA8", [EASEL.x, EASEL.z], EASEL.yaw, { at: 104, fit: [124, 118, 100] }),   // you stand at the top of its steps, the canvas and the sea ahead
    ...PLAY.map((p) => out(p.id, "pitch", p.t, p.c, [p.x, p.z], p.yaw, { at: STAND.at, fit: [STAND.w + 14, STAND.h + 16, STAND.y] })),
];
ROOMS.town.stops.splice(0, 99, ...TOWN);   // js/hallStops.js stop("in"), stop("ferry") ... find them from now on

/* ---------- the zip line to the fair's island (QUEUE 387), at the end of the seaside walk. Only in a town whose class has the fair (js/town3d.js you.fair): without it nothing below is used ---------- */
/** The middle of its station on the ground, and the way it looks: at the fair. js/fairFar.js TOWNSTOP works these out; they stand here too, so a town without a fair loads nothing of it (tools/hub/town-map.test.mjs keeps them the same). */
export const ZIPLINE = { x: 1272.218, z: 740.702, yaw: 55 };
/** A place on the station's own map (js/fairRide.js: +z toward the fair, the tower at x 72, the deck you land on at x -72), on the town's; and a way to look, in degrees. */
export const zipAt = (x, z) => { const a = ZIPLINE.yaw * D2R; return [ZIPLINE.x + x * Math.cos(a) + z * Math.sin(a), ZIPLINE.z - x * Math.sin(a) + z * Math.cos(a)]; }, zipOwn = (x, z) => { const a = ZIPLINE.yaw * D2R, dx = x - ZIPLINE.x, dz = z - ZIPLINE.z; return [dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)]; };
/** The round place in front of its stair, the ground added up to it, and the hedge that goes round that instead of straight on (from and to, x and z). */
export const ZIPROUND = { x: 1185, z: 592, r: 112 }, ZIPGROUND = [{ x0: 1080, x1: 1330, z0: 480, z1: 700 }], ZIPHEDGE = { from: 1066, row: [[760, 586, 1066, 586], [1066, 586, 1066, 466], [1066, 466, 1398, 466]] };
/** What grew or stood there goes: is (x, z) in the way of the station, its round, or the line out over the beach? */
export const zipTakes = (x, z, p = 0) => { if (Math.hypot(x - ZIPROUND.x, z - ZIPROUND.z) < ZIPROUND.r + 20 + p) return true; const [a, b] = zipOwn(x, z); return a > -170 - p && a < 290 + p && b > -140 - p && b < 560; };
/** Where you stand to get on, at the foot of the stair, and where you stand when you have come in (js/fairRide.js BOARD and ASHORE). */
export const ZIPFOOT = (() => { const [x, z] = zipAt(162, -106); return { x, z, yaw: ZIPLINE.yaw + 0.36 / D2R }; })(), ZIPASHORE = (() => { const [x, z] = zipAt(-110, -106); return { x, z, yaw: ZIPLINE.yaw + 180 }; })();
/** The stop: the front of the tower, offered from the round and (more) from the foot of the stair. spot: where you stand for it, on the walk, with the whole station and the fair behind it in the picture; mid: what that looks at. */
const ZIPSTOP = (() => { const s = [72, -58], v = [-60, -300], far = (id) => { const [x, z] = toHall(...zipAt(...id)); return { x, z }; }, yaw = ZIPLINE.yaw + Math.atan2(v[0] - s[0], v[1] - s[1]) / D2R; return out("zip", "zip", "Zip line to the fair", "#FF9A62", zipAt(...s), yaw, { at: 276, fit: [360, 420, 94], spot: far(v), mid: far([52, 0]), more: [{ ...far([196, -26]), yaw: toHallYaw(ZIPLINE.yaw + 180), tx: far([162, -106]).x, tz: far([162, -106]).z, near: 92, hit: [62, 0, 350] }] }); })();
/** The town's stops with the zip line's among them, or without it (as they always are for a class with no fair). */
export function fairStop(on) { const l = ROOMS.town.stops, i = l.findIndex((s) => s.id === "zip"); if (on && i < 0) l.splice(l.findIndex((s) => s.id === "ferry") + 1, 0, ZIPSTOP); else if (!on && i >= 0) l.splice(i, 1); return !!on; }
/** The view from over a park game's court, looking north, on the hall's map (js/hall3d.js flies up to it from the stand as the game opens). */
export const overCourt = (id, aspect) => { const v = above(id, aspect), [x, z] = toHall(v.x, v.z); return { x, z, y: v.y, yaw: toHallYaw(v.yaw) * D2R, pitch: -v.down, fov: v.fov, sx: v.sx, sy: v.sy }; };
/** Where you stand when you come off the ferry, and which way you look (town). */
export const LANDED = { x: 0, z: BERTH.z - 60, yaw: 180 };

/* ---------- where you can walk ---------- */
/** The open part of town: in front of the buildings and along the water. What is behind them is garden, and hedges close it off; two lanes beside the lobby go through it to Harbor Park (js/parkMap.js YARDS). */
export const YARD = [{ x0: -FRONT, x1: FRONT, z0: -330, z1: 800 }, { x0: PROMENADE.x0, x1: PROMENADE.x1, z0: 600, z1: 800 }], GROUNDS = [...YARD, ...YARDS];
/**
 * The floor out here, for js/hall3d.js (the same calls as js/hallKit.js ground), on the hall's map. solid: [[x, z, r]] on the town's, what can't be walked through.
 * me: how far from a wall your eyes stay. Doors: right up to them (BY) in front of a doorway. more: more ground than GROUNDS (ZIPGROUND, for a town with the zip line).
 */
export function floor(solid = [], me = 20, more = []) {
    const boxes = [ARCADEBOX, WARDBOX, LOBBYBOX, BAYBOX, ...WALLS].map((b) => ({ x0: b.x0 - me, x1: b.x1 + me, z0: b.z0 - me, z1: b.z1 + me })), Q = [...solid, ...POSTS, [BOWED.x, BOWED.z, BOWED.r], ...COLUMNS.at.map((a) => [BOWED.x - COLUMNS.r * Math.sin(a * D2R), BOWED.z + COLUMNS.r * Math.cos(a * D2R), COLUMNS.thick])].map(([x, z, r]) => [x, z, r + me]);
    const C = 130, bins = new Map(), NONE = [], bin = (i, j) => i * 4096 + j, by = (x, z) => bins.get(bin(Math.floor(x / C), Math.floor(z / C))) || NONE; for (const q of Q) for (let i = Math.floor((q[0] - q[2] - 2) / C); i <= Math.floor((q[0] + q[2] + 2) / C); i++) for (let j = Math.floor((q[1] - q[2] - 2) / C); j <= Math.floor((q[1] + q[2] + 2) / C); j++) { const k = bin(i, j); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(q); }   // what stands near each place, so a step asks about a few of them, not all
    // deck: the painting place's boards (no shore under them, like the pier's); steps: the walk in front of its steps, right up to the sea wall's rail (js/townSquare.js EDGE)
    const LAND = more.length ? [...GROUNDS, ...more] : GROUNDS, pier = { x0: DOCK.x - DOCK.w + me, x1: DOCK.x + DOCK.w - me, z0: DOCK.z0 - 40, z1: DOCK.z1 - me }, deck = { x0: DECK.x0 + me, x1: DECK.x1 - me, z0: DECK.z0 - STEPS - 30, z1: DECK.z1 - me }, steps = { x0: DECK.x0 - 60, x1: DECK.x1 + 60, z0: DECK.z0 - STEPS - 40, z1: 806 - me }, spans = [ARENA.span, BOWL.span].map((q) => ({ x0: q.x0, x1: q.x1, z0: q.z - q.w + me, z1: q.z + q.w - me })).concat({ x0: RIDGE.span.x - RIDGE.span.w + me, x1: RIDGE.span.x + RIDGE.span.w - me, z0: RIDGE.span.z0, z1: RIDGE.span.z1 }), within = (r, x, z, s = 0) => x >= r.x0 - s && x <= r.x1 + s && z >= r.z0 - s && z <= r.z1 + s;
    const ground = (x, z, s = 0) => within(pier, x, z, s) || within(deck, x, z, s) || within(steps, x, z, s) || spans.some((q) => within(q, x, z, s)) || (LAND.some((r) => within(r, x, z, s)) && shoreD(x, z) <= FLAT + s * 2), clearOf = (x, z, s = 0) => !boxes.some((b) => within(b, x, z, -s - 1e-6)) && by(x, z).every(([a, b, r]) => Math.hypot(x - a, z - b) >= r - s), ok = (x, z, s = 0.3) => ground(x, z, s) && clearOf(x, z, s);
    /** Out of whatever p is in, and onto the ground. False if there is no place right there. */
    function settle(p) {
        for (let i = 0; i < 8; i++) {
            if (ok(p.x, p.z, 0.05)) return true;
            for (const b of boxes) if (within(b, p.x, p.z)) { const d = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], k = d.indexOf(Math.min(...d)); if (k < 2) p.x = k ? b.x1 : b.x0; else p.z = k > 2 ? b.z1 : b.z0; }
            for (const [x, z, r] of by(p.x, p.z)) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < r) { const k = r / Math.max(d, 0.01); p.x = x + dx * k; p.z = z + (d < 0.01 ? r : dz * k); } }
            if (!ground(p.x, p.z)) {   // the nearest of the places there are
                let bx = p.x, bz = p.z, bd = Infinity; for (const r of [pier, deck, steps, ...spans, ...LAND]) { let x = clamp(p.x, r.x0, r.x1), z = clamp(p.z, r.z0, r.z1); if (r !== pier && r !== deck && r !== steps && !spans.includes(r)) for (let k = 0; k < 6 && shoreD(x, z) > FLAT; k++) { const d = shoreD(x, z), a = shoreD(x + 1, z) - d, b = shoreD(x, z + 1) - d, q = (d - FLAT + 0.5) / (Math.hypot(a, b) || 1); x -= a * q; z -= b * q; } const d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; bx = x; bz = z; } }
                p.x = bx; p.z = bz;
            }
        }
        return ok(p.x, p.z);
    }
    function slide(p, dx, dz) { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 6)); for (let i = 0; i < n; i++) { const x = p.x, z = p.z; p.x += dx / n; p.z += dz / n; if (!settle(p) || Math.hypot(p.x - x, p.z - z) > 26) { p.x = x; p.z = z; break; } } return p; }
    function stand(x, z) { const p = { x, z }; if (settle(p)) return p; for (let r = 14; r < 900; r += 14) for (let k = 0, n = Math.max(8, Math.round(r / 6)); k < n; k++) { const a = (k / n) * Math.PI * 2, q = { x: x + r * Math.sin(a), z: z + r * Math.cos(a) }; if (ok(q.x, q.z)) return q; } return { x: SQUARE.x, z: SQUARE.z }; }
    const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9); for (let i = 0; i <= n; i++) if (!ok(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, 1.2)) return false; return true; };
    // the way round things: a net of places 26 apart, and the shortest walk over it, pulled tight
    const S = 26, X0 = -4602, Z0 = -5408, NX = 343, NZ = 255; let net = null; const at = (i) => [X0 + (i % NX) * S, Z0 + Math.floor(i / NX) * S];
    const open = () => net || (net = Uint8Array.from({ length: NX * NZ }, (_, i) => (ok(...at(i), 0) ? 1 : 0))), near = (x, z) => { const N = open(); let b = -1, bd = Infinity; for (let i = 0; i < N.length; i++) if (N[i]) { const [a, c] = at(i), d = Math.hypot(a - x, c - z); if (d < bd && (d < S * 1.5 || bd === Infinity || d < bd - S)) { bd = d; b = i; } } return b; };
    function route(a, b) {
        if (clear(a, b)) return [a, b]; const N = open(), from = near(...a), to = near(...b), G = new Float32Array(N.length).fill(Infinity), up = new Int32Array(N.length).fill(-1), [tx, tz] = at(to), heap = [[0, from]]; G[from] = 0;
        const push = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
        while (heap.length) { const [, i] = pop(); if (i === to) break; const cx = i % NX, cz = Math.floor(i / NX); for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= NX || z >= NZ) continue; const j = z * NX + x; if (!N[j] || (dx && dz && !(N[cz * NX + x] && N[z * NX + cx]))) continue; const g = G[i] + S * (dx && dz ? Math.SQRT2 : 1); if (g < G[j] - 1e-4) { G[j] = g; up[j] = i; const [x2, z2] = at(j); push([g + Math.hypot(x2 - tx, z2 - tz), j]); } } }
        const l = [b]; for (let i = to; i >= 0; i = up[i]) l.push(at(i)); l.push(a); l.reverse(); const out = [l[0]]; for (let i = 0; i < l.length - 1;) { let j = l.length - 1; while (j > i + 1 && !clear(l[i], l[j])) j--; out.push(l[j]); i = j; } return out;
    }
    return {
        /** On the town's map, for whoever else walks here. */
        town: { ok, slide, stand, route },
        open: (x, z) => ok(...toTown(x, z)),
        slide(p, dx, dz) { const [a, b] = toTown(p.x, p.z), q = slide({ x: a, z: b }, dz, -dx), [x, z] = toHall(q.x, q.z); p.x = x; p.z = z; },
        stand(x, z) { const q = stand(...toTown(x, z)), [a, b] = toHall(q.x, q.z); return { x: a, z: b }; },
        way(ax, az, bx, bz) {
            const l = route(toTown(ax, az), toTown(bx, bz)), P = [{ x: l[0][0], z: l[0][1] }]; for (let i = 1; i < l.length; i++) { const p = l[i - 1], q = l[i], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 24)); for (let k = 1; k <= n; k++) P.push({ x: p[0] + ((q[0] - p[0]) * k) / n, z: p[1] + ((q[1] - p[1]) * k) / n }); }
            for (let k = 0; k < 14; k++) for (let i = 1; i < P.length - 1; i++) { const p = P[i], x = (p.x + (P[i - 1].x + P[i + 1].x) / 2) / 2, z = (p.z + (P[i - 1].z + P[i + 1].z) / 2) / 2; if (ok(x, z, 0)) { p.x = x; p.z = z; } }   // the corners rounded off
            return stride(P.map((p) => { const [x, z] = toHall(p.x, p.z); return { x, z }; }));
        },
    };
}
