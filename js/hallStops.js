/* ==========================================
   Anchor Board — the Arcade Hall (Dec 22 2026, QUEUE 328): what stands in the hall and where, and how big the hall is.
   Eddie: "immersive ... students can walk around and select different games and walk around in first person (I don't want this to
   cause saves needed though) almost like a single player lobby". Phase 1: the seven games, the leaderboard and the Game list.
   Phase 2: the class game's gate and Play a classmate on either side of the leaderboard, and the student's own things by the doors: My work
   and My path on the right, My stats beside the way in. Behind the double doors is the Wardrobe (below), with Make it yours and the Store, and through the
   door in the left wall a boardwalk leads to My Path's lighthouse (below). Nothing from Phase 1 moved
   (the Game list came 8 out from the wall, so My work never covers its edge).

   Nothing in the hall's files (js/hall*.js) saves or fetches. js/hallPage.js is the page around it; js/hubArcade.js opens it.
   A student stands 97 units tall; their eyes are at 94. x runs left to right, z from the leaderboard (-476) to the door (476).
========================================== */
export const X = 308, Z = 476, TOP = 300, EYE = 94, WALK = 235, TURN = 1.9;

/* yaw: which way it faces (0 is south, toward the door). at: where you stand. fit: how much of it fills the view (w, h, its middle).
   view, win: stand this many degrees off to the side, up close, or further back while it pays out. wide: a machine's width when it isn't 64.
   duo: a machine for two, not one of the seven games. kind: cab (a machine), gate, board, wall (the Game list), show (a lit display on a
   stand), case, door. Nothing stands in both rooms: the character, the Store and all there is to wear are only in the Wardrobe (Eddie, Dec 23).
   Skill games stand on the left (x under 0), board games on the right. The Game list faces the door, just past the last machine, so
   you can read all of it from where you come in. */
const ALL = [
    { id: "depth", kind: "cab", t: "Depth Finder", c: "#4C94FF", x: -246, z: 160, yaw: 66 },   // Dec 22: Eddie wanted it here in place of The Climb, which stays on the Arcade page
    { id: "blitz", kind: "cab", t: "Fact Blitz", c: "#F2B33D", x: -246, z: 24, yaw: 66 },
    { id: "golf", kind: "cab", t: "Slope Golf", c: "#46D08A", x: -246, z: -112, yaw: 66 },
    { id: "bridge", kind: "cab", t: "Balance Bridge", c: "#7FC4FF", x: -246, z: -248, yaw: 66 },
    // Dec 23: the class games that can be played alone (js/soloGames.js). Each stands here once the Arcade page has it (layout's has.solo): Crow's Nest by the lighthouse door, the other two by the way in
    { id: "mast", kind: "cab", solo: 1, t: "Crow's Nest", c: "#FF9F4A", x: -246, z: 270, yaw: 66 },
    { id: "glass", kind: "cab", solo: 1, south: 1, t: "Harbor Glass", c: "#54C8FF", x: -122, z: 434, yaw: 180 },
    { id: "stead", kind: "cab", solo: 1, south: 1, t: "Cloudstead", c: "#9BE26B", x: -214, z: 434, yaw: 180 },
    { id: "drop", kind: "cab", t: "Block Drop", c: "#FF6B5E", x: 246, z: 24, yaw: -66 },
    { id: "merge", kind: "cab", t: "Number Merge", c: "#A98BFF", x: 246, z: -112, yaw: -66 },
    { id: "grid", kind: "cab", t: "Safe Grid", c: "#3FD6C8", x: 246, z: -248, yaw: -66 },
    { id: "list", kind: "wall", t: "Game list", c: "#F2B33D", x: 255, z: 118, yaw: -8, at: 118, fit: [84, 170, 85] },
    { id: "board", kind: "board", t: "Leaderboard", c: "#F2B33D", x: 0, z: -462, yaw: 0, at: 262, fit: [318, 210, 168] },
    { id: "class", kind: "gate", t: "Play with your class", c: "#7FC4FF", x: -222, z: -432, yaw: 0, view: 22, at: 150, fit: [176, 238, 108] },
    { id: "duel", kind: "cab", duo: 1, wide: 104, win: -30, t: "Play a classmate", c: "#FF7FB0", x: 222, z: -418, yaw: -12 },
    { id: "work", kind: "show", t: "My work", c: "#7FC4FF", x: 290, z: 214, yaw: -90, at: 150, fit: [138, 120, 104] },
    { id: "path", kind: "show", t: "My path", c: "#46D08A", x: 290, z: 358, yaw: -90, at: 150, fit: [138, 120, 104] },
    { id: "stats", kind: "case", t: "My stats", c: "#F2B33D", x: 168, z: 452, yaw: 180, at: 160, fit: [160, 196, 110] },
    { id: "ward", kind: "door", t: "Wardrobe", c: "#A98BFF", x: 0, z: 476, yaw: 180, at: 128, fit: [130, 176, 92] },
    { id: "coast", kind: "door", t: "Lighthouse", c: "#3FD6C8", x: -308, z: 364, yaw: 90, at: 128, fit: [130, 176, 92] },   // Dec 23: "a door that you can go through into maybe a path that leads to the light house"
];
/* ---------- the Wardrobe: a second room through the double doors behind the way in (Eddie, Dec 22: "you walk into a room where your character is
   displayed ... you can try on clothes ... so that way I can almost like close that room off"). Same units, same map: it starts where the hall's wall
   ends. Your character stands on a turning stage in the middle; the racks stand round the walls, each one a tab of the page's own Make it yours
   (part: js/hubLook.js PART_TABS). look: what the view keeps in the middle while you try things on ("head", "body", "feet"); back: seen from behind. ---------- */
export const W = { X: 250, N: 492, S: 1012, TOP: 240, STAGE: { x: 0, z: 752, y: 14, r: 48 } };
const WARD = [
    { id: "hair", kind: "rack", part: 0, look: "head", t: "Hair and face", c: "#FF7FB0", x: -236, z: 588, yaw: 90 },
    { id: "hats", kind: "rack", part: 5, look: "head", t: "Hats", c: "#F2B33D", x: -236, z: 728, yaw: 90 },
    { id: "glasses", kind: "rack", part: 6, look: "head", t: "Glasses", c: "#3FD6C8", x: -236, z: 868, yaw: 90 },
    { id: "tops", kind: "rack", part: 2, look: "body", t: "Tops", c: "#7FC4FF", x: 236, z: 588, yaw: -90 },
    { id: "bottoms", kind: "rack", part: 3, look: "body", t: "Bottoms", c: "#46D08A", x: 236, z: 728, yaw: -90 },
    { id: "shoes", kind: "rack", part: 4, look: "feet", t: "Shoes", c: "#FF6B5E", x: 236, z: 868, yaw: -90 },
    { id: "packs", kind: "rack", part: 7, look: "body", back: 1, t: "Capes and packs", c: "#A98BFF", x: -168, z: 996, yaw: 180 },
    { id: "store", kind: "store", look: "body", t: "Store", c: "#F2B33D", x: 0, z: 974, yaw: 180 },
    { id: "me", kind: "stage", t: "Your look", c: "#A98BFF", x: 0, z: 752, yaw: 180, at: 150, fit: [84, 140, 70] },
    { id: "style", kind: "easel", t: "Page colors", c: "#46D08A", x: -158, z: 512, yaw: 0, at: 120, fit: [84, 100, 88] },
    { id: "out", kind: "door", t: "Arcade hall", c: "#7FC4FF", x: 0, z: 492, yaw: 0, at: 128, fit: [130, 176, 92] },
];
/* ---------- outside the left wall: a boardwalk to My Path's lighthouse (js/coastMap.js has the way there, js/coast3d.js draws it). Its lit doorway opens My Path ---------- */
const COAST = [
    { id: "light", kind: "mouth", t: "Lighthouse", c: "#F2B33D", x: -1663, z: 364, yaw: 90, at: 176, fit: [170, 190, 92] },
    { id: "inland", kind: "door", t: "Arcade hall", c: "#7FC4FF", x: -324, z: 364, yaw: -90, at: 128, fit: [130, 176, 92] },
];
/** The mirror on the Wardrobe's south wall: the middle of its glass, half as wide, its bottom and top. It is a hole in the wall with you behind it (js/wardShow.js). */
export const GLASS = { x: 168, z: 1012, w: 44, y0: 10, y1: 172 };
/** What stands in the Wardrobe for this student. wardrobe({ store: false }) leaves the Store out (no tokens yet). */
for (const s of WARD) if (s.kind === "rack") Object.assign(s, { at: 116, fit: [120, 172, 92] }); else if (s.kind === "store") Object.assign(s, { at: 150, fit: [190, 176, 92] });
export const RACKS = []; export const wardrobe = (has = {}) => { RACKS.splice(0, RACKS.length, ...WARD.filter((s) => s.id !== "store" || has.store !== false)); return RACKS; }; wardrobe();
export const inWard = (id) => WARD.some((s) => s.id === id), onCoast = (id) => COAST.some((s) => s.id === id);
/** The rooms behind the hall's doors, by the door that leads there: what stands in each, and the door that leads back. */
export const ROOMS = { ward: { stops: WARD, back: "out" }, coast: { stops: COAST, back: "inland" } };
/** What is standing in the hall right now. layout() fills it before the hall opens; every hall file reads this one list. */
export const STOPS = [];
/** What only makes the room feel lived in, and is never a stop: { k: "bench" (w wide, back: it has a back to lean on) or "plant" (tall), x, z, yaw }. */
export const DRESS = [];
/** The neon math signs by the doors: [sign, x, y, z, color]. Each wall has a pair that undo each other. layout() leaves out a pair that something stands in front of. */
export const MATH = [];
/** Where a poster can hang: [yaw, x, z, ...the stops that would cover it]. They keep their order: each place has its own picture (js/hallSigns.js posters). */
export const POSTERS = [[90, 3.4 - X, -44], [90, 3.4 - X, -180], [-90, X - 3.4, -44], [-90, X - 3.4, -180], [90, 3.4 - X, 92], [-90, X - 3.4, 228, "work"], [180, 162, Z - 3.4, "stats"], [180, -162, Z - 3.4, "glass", "stead"], [90, 3.4 - X, 228, "mast"]];
/**
 * What stands in the hall for this student. has: { depth (false: none of the class's standards have a dive, and the Arcade page leaves it out too; a bench and a
 * plant take its place), class, duel, work, path, stats, ward, coast (each true when that student has it), solo: the class games on their Arcade page [id] (what isn't in ALL has no machine yet) }. What isn't there leaves the wall as it was.
 */
export function layout(has = {}) {
    const solo = has.solo || [], south = ALL.some((s) => s.south && solo.includes(s.id)), here = (id) => (id === "depth" ? has.depth !== false : ["class", "duel", "work", "path", "stats", "ward", "coast"].includes(id) ? !!has[id] : ALL.find((s) => s.id === id).solo ? solo.includes(id) : true), right = has.path;
    STOPS.splice(0, STOPS.length, ...ALL.filter((s) => here(s.id))); const add = (when, d) => { if (when) DRESS.push({ yaw: 0, ...d }); }; DRESS.length = 0;
    for (const k of [-1, 1]) {
        add(k < 0 ? !south : !has.stats, { k: "bench", x: k * 162, z: Z - 21, yaw: 180, w: 108, back: 1 }); add(k > 0 || !(has.coast || solo.includes("stead")), { k: "plant", x: k * 278, z: Z - 34, tall: 70 });
        add(!has[k < 0 ? "class" : "duel"], { k: "bench", x: k * 250, z: 24 - Z, w: 88 }); add(!has[k < 0 ? "class" : "duel"], { k: "plant", x: k * 193, z: 28 - Z, tall: 62 });
    }
    add(!here("depth") && !here("mast"), { k: "bench", x: 21 - X, z: 228, yaw: 90, w: 108, back: 1 }); add(!here("depth"), { k: "plant", x: 30 - X, z: 86, tall: 74 });
    MATH.splice(0, MATH.length, ...(has.coast ? [] : [["+", -X, 130, 395, "#F2B33D"], ["\u2212", -X, 130, 333, "#7FC4FF"]]), ...(right ? [] : [["\u00D7", X, 130, 333, "#F2B33D"], ["\u00F7", X, 130, 395, "#7FC4FF"]])); return STOPS;
}
layout();
export const stop = (id) => ALL.find((s) => s.id === id) || WARD.find((s) => s.id === id) || COAST.find((s) => s.id === id);
export const isCab = (s) => s.kind === "cab";
/** The games (and not the machine for two). */
export const isGame = (s) => isCab(s) && !s.duo;
export const facing = (yaw) => [Math.sin((yaw * Math.PI) / 180), Math.cos((yaw * Math.PI) / 180)];
/** The machines along one side (-1 left, 1 right; not the ones by the way in), and the middle of their row: the neon words hang over it. */
export const row = (k) => STOPS.filter((s) => isCab(s) && !s.duo && !s.south && s.x * k > 0);
export const midRow = (k) => { const L = row(k); return L.reduce((a, s) => a + s.z, 0) / L.length; };
