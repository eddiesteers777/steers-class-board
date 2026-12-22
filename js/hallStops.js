/* ==========================================
   Anchor Board — the Arcade Hall (Dec 22 2026, QUEUE 328): what stands in the hall and where, and how big the hall is.
   Eddie: "immersive ... students can walk around and select different games and walk around in first person (I don't want this to
   cause saves needed though) almost like a single player lobby". Phase 1: the seven games, the leaderboard and the Game list.

   Nothing in the hall's files (js/hall*.js) saves or fetches. js/hallPage.js is the page around it; js/hubArcade.js opens it.
   A student stands 97 units tall; their eyes are at 94. x runs left to right, z from the leaderboard (-476) to the door (476).
========================================== */
export const X = 308, Z = 476, TOP = 300, EYE = 94, WALK = 235, TURN = 1.9;

/* yaw: which way it faces (0 is south, toward the door). at: where you stand. fit: how much of it fills the view (w, h, its middle). */
const ALL = [
    { id: "climb", kind: "cab", t: "The Climb", c: "#DCE9FF", x: -246, z: 160, yaw: 66 },
    { id: "blitz", kind: "cab", t: "Fact Blitz", c: "#F2B33D", x: -246, z: 24, yaw: 66 },
    { id: "golf", kind: "cab", t: "Slope Golf", c: "#46D08A", x: -246, z: -112, yaw: 66 },
    { id: "bridge", kind: "cab", t: "Balance Bridge", c: "#7FC4FF", x: -246, z: -248, yaw: 66 },
    { id: "drop", kind: "cab", t: "Block Drop", c: "#FF6B5E", x: 246, z: 24, yaw: -66 },
    { id: "merge", kind: "cab", t: "Number Merge", c: "#A98BFF", x: 246, z: -112, yaw: -66 },
    { id: "grid", kind: "cab", t: "Safe Grid", c: "#3FD6C8", x: 246, z: -248, yaw: -66 },
    { id: "list", kind: "wall", t: "Game list", c: "#F2B33D", x: 282, z: 160, yaw: -90, at: 150, fit: [132, 112, 104] },
    { id: "board", kind: "board", t: "Leaderboard", c: "#F2B33D", x: 0, z: -462, yaw: 0, at: 262, fit: [318, 210, 168] },
];
/** What is standing in the hall right now. layout() fills it before the hall opens; every hall file reads this one list. */
export const STOPS = [];
/** climb: false when the class has no standards marked, so The Climb has nothing to ask (the Arcade page leaves it out too). */
export function layout({ climb = true } = {}) { STOPS.splice(0, STOPS.length, ...ALL.filter((s) => s.id !== "climb" || climb)); return STOPS; }
layout();
export const stop = (id) => ALL.find((s) => s.id === id);
export const isCab = (s) => s.kind === "cab";
export const facing = (yaw) => [Math.sin((yaw * Math.PI) / 180), Math.cos((yaw * Math.PI) / 180)];
