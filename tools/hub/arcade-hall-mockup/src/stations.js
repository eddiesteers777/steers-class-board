/* What stands in the hall and where: one stop for everything on the Student hub today. */
import * as G from "@repo/shape3d.js";
import { flat } from "./kit.js";
const { rgb, tint, light, dark, ell, tube, lathe, ring, place, turned, frameOf, WORLD, mul, D2R, TAU, smooth, clamp } = G;

/* yaw: which way it faces (0 is south, toward the door). at: where you stand. fit: how much of it fills the view. */
export const GAMES = ["blitz", "golf", "bridge", "drop", "merge", "grid"];
export const STOPS = [
    { id: "blitz", kind: "cab", t: "Fact Blitz", c: "#F2B33D", x: -246, z: 24, yaw: 66 },
    { id: "golf", kind: "cab", t: "Slope Golf", c: "#46D08A", x: -246, z: -112, yaw: 66 },
    { id: "bridge", kind: "cab", t: "Balance Bridge", c: "#7FC4FF", x: -246, z: -248, yaw: 66 },
    { id: "drop", kind: "cab", t: "Block Drop", c: "#FF6B5E", x: 246, z: 24, yaw: -66 },
    { id: "merge", kind: "cab", t: "Number Merge", c: "#A98BFF", x: 246, z: -112, yaw: -66 },
    { id: "grid", kind: "cab", t: "Safe Grid", c: "#3FD6C8", x: 246, z: -248, yaw: -66 },
    { id: "class", kind: "gate", t: "Play with your class", c: "#7FC4FF", x: -222, z: -432, yaw: 0, view: 22, r: 62, at: 150, fit: [150, 170, 82] },
    { id: "duel", kind: "duel", t: "Play a classmate", c: "#FF7FB0", x: 222, z: -418, yaw: -12, wide: 104, win: -30 },
    { id: "board", kind: "board", t: "Leaderboard", c: "#F2B33D", x: 0, z: -462, yaw: 0, r: 0, at: 262, fit: [318, 210, 168] },
    { id: "work", kind: "wall", t: "My work", c: "#7FC4FF", x: -290, z: 178, yaw: 90, r: 0, at: 150, fit: [132, 112, 104] },
    { id: "path", kind: "wall", t: "My path", c: "#46D08A", x: -290, z: 326, yaw: 90, r: 0, at: 150, fit: [132, 112, 104] },
    { id: "store", kind: "store", t: "Store", c: "#F2B33D", x: 262, z: 178, yaw: -90, r: 0, at: 150, fit: [156, 156, 104] },
    { id: "me", kind: "podium", t: "Make it yours", c: "#A98BFF", x: 226, z: 322, yaw: -72, r: 40, at: 170, fit: [110, 134, 66] },
    { id: "stats", kind: "case", t: "My stats", c: "#F2B33D", x: 0, z: 452, yaw: 180, r: 0, at: 160, fit: [156, 176, 116] },
];
export const stop = (id) => STOPS.find((s) => s.id === id);
export const facing = (yaw) => [Math.sin(yaw * D2R), Math.cos(yaw * D2R)];

/** The class-game gate: the waiting room's gate, a size smaller. */
export function gate(s, C, put) {
    const navy = tint(C.nv, C.bl, 0.35), o = [s.x, -4, s.z], R = [[1, 0, 0], [0, 0, 1], [0, -1, 0]], y = 82;
    put("gloss", lathe(o, [[0, 0], [74, 0], [74, 7], [62, 8], [62, 15], [0, 15.4]], (u, v) => (v > 0.7 ? light(navy, 0.08) : navy), { nu: 40 })); put("glow", ring([s.x, 3.4, s.z], WORLD, 74.4, 0.8, C.am, { nu: 6, nv: 48 })); put("glow", ring([s.x, 11.2, s.z], WORLD, 62.4, 0.7, C.lt, { nu: 6, nv: 44 }));
    put("gloss", ring([s.x, y, s.z], R, 60, 8, (u, v) => tint(navy, C.bl, 0.6 + 0.4 * Math.cos(TAU * v * 12)), { nu: 12, nv: 60 })); put("glow", ring([s.x, y, s.z + 4.6], R, 52.6, 1.3, C.am, { nu: 6, nv: 56 })); put("glow", ring([s.x, y, s.z + 6.6], R, 62, 0.9, C.lt, { nu: 6, nv: 56 }));
    for (let i = 0; i < 12; i++) { const a = (TAU * i) / 12; put("metal", ell([s.x + 60 * Math.sin(a), y + 60 * Math.cos(a), s.z + 5.5], [3, 3, 3], light(C.am, 0.15), { nu: 10, nv: 8 })); }
    return [s.x, y, s.z];
}
