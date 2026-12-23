/* ==========================================
   Anchor Board — the Arcade Hall (Dec 22 2026, QUEUE 328): what stands in the hall and where, and how big the hall is.
   Eddie: "immersive ... students can walk around and select different games and walk around in first person (I don't want this to
   cause saves needed though) almost like a single player lobby". Phase 1: the seven games, the leaderboard and the Game list.

   Nothing in the hall's files (js/hall*.js) saves or fetches. js/hallPage.js is the page around it; js/hubArcade.js opens it.
   A student stands 97 units tall; their eyes are at 94. x runs left to right, z from the leaderboard (-476) to the door (476).
========================================== */
export const X = 308, Z = 476, TOP = 300, EYE = 94, WALK = 235, TURN = 1.9;

/* yaw: which way it faces (0 is south, toward the door). at: where you stand. fit: how much of it fills the view (w, h, its middle).
   Skill games stand on the left (x under 0), board games on the right. The Game list faces the door, just past the last machine, so
   you can read all of it from where you come in. */
const ALL = [
    { id: "depth", kind: "cab", t: "Depth Finder", c: "#4C94FF", x: -246, z: 160, yaw: 66 },   // Dec 22: Eddie wanted it here in place of The Climb, which stays on the Arcade page
    { id: "blitz", kind: "cab", t: "Fact Blitz", c: "#F2B33D", x: -246, z: 24, yaw: 66 },
    { id: "golf", kind: "cab", t: "Slope Golf", c: "#46D08A", x: -246, z: -112, yaw: 66 },
    { id: "bridge", kind: "cab", t: "Balance Bridge", c: "#7FC4FF", x: -246, z: -248, yaw: 66 },
    { id: "drop", kind: "cab", t: "Block Drop", c: "#FF6B5E", x: 246, z: 24, yaw: -66 },
    { id: "merge", kind: "cab", t: "Number Merge", c: "#A98BFF", x: 246, z: -112, yaw: -66 },
    { id: "grid", kind: "cab", t: "Safe Grid", c: "#3FD6C8", x: 246, z: -248, yaw: -66 },
    { id: "list", kind: "wall", t: "Game list", c: "#F2B33D", x: 263, z: 118, yaw: -8, at: 118, fit: [84, 170, 85] },
    { id: "board", kind: "board", t: "Leaderboard", c: "#F2B33D", x: 0, z: -462, yaw: 0, at: 262, fit: [318, 210, 168] },
];
/** What is standing in the hall right now. layout() fills it before the hall opens; every hall file reads this one list. */
export const STOPS = [];
/** What only makes the room feel lived in, and is never a stop: { k: "bench" (w wide, back: it has a back to lean on) or "plant" (tall), x, z, yaw }. */
export const DRESS = [];
/** The neon math signs by the doors: [sign, x, y, z, color]. Each wall has a pair that undo each other. */
export const MATH = [["+", -X, 130, 395, "#F2B33D"], ["\u2212", -X, 130, 333, "#7FC4FF"], ["\u00D7", X, 130, 333, "#F2B33D"], ["\u00F7", X, 130, 395, "#7FC4FF"]];
/** depth: false when none of the class's standards have a dive (the Arcade page leaves it out too). A bench and a plant take its place. */
export function layout({ depth = true } = {}) {
    STOPS.splice(0, STOPS.length, ...ALL.filter((s) => s.id !== "depth" || depth)); const both = (d) => [-1, 1].map((k) => ({ ...d, x: k * d.x, yaw: d.yaw || 0 }));
    DRESS.splice(0, DRESS.length, ...both({ k: "bench", x: 162, z: Z - 21, yaw: 180, w: 108, back: 1 }), ...both({ k: "plant", x: 278, z: Z - 34, tall: 70 }), ...both({ k: "bench", x: 250, z: 24 - Z, w: 88 }), ...both({ k: "plant", x: 193, z: 28 - Z, tall: 62 }));
    if (!depth) DRESS.push({ k: "bench", x: 21 - X, z: 228, yaw: 90, w: 108, back: 1 }, { k: "plant", x: 30 - X, z: 100, yaw: 0, tall: 74 }); return STOPS;
}
layout();
export const stop = (id) => ALL.find((s) => s.id === id);
export const isCab = (s) => s.kind === "cab";
export const facing = (yaw) => [Math.sin((yaw * Math.PI) / 180), Math.cos((yaw * Math.PI) / 180)];
/** The machines on one side (-1 left, 1 right), and the middle of their row: the neon words hang over it. */
export const row = (k) => STOPS.filter((s) => isCab(s) && s.x * k > 0);
export const midRow = (k) => { const L = row(k); return L.reduce((a, s) => a + s.z, 0) / L.length; };
