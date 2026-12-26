/* ==========================================
   Anchor Board — how the pictures of Harbor Hoops' stadium fit back onto its shape (Dec 26 2026). tools/arena/run/bake.html takes the pictures with the real stadium (js/hoopsArena.js); js/hoopsSoft.js puts them
   back, on a simpler shape, and draws them with no graphics chip. Both read this file, so they can't disagree. Numbers only. If the stadium changes, take the pictures again: node tools/arena/run/bake.mjs
========================================== */
export const HX = 660, HZ = 1030, R0 = 70, SX = HX - R0, SZ = HZ - R0;   // as in js/hoopsArenaShape.js
export const FLOOR = { x: 660, z: 1030, w: 1408, h: 2197 }, WAY = { x: 140, z0: 1030, z1: 2100, w: 160, h: 611 };
/** The stands from the front wall up and out: [how far out, how high]. The rows of people count as the surface. */
export const SIDE = [[0, 0], [0, 44], [20, 82], [150, 140], [300, 228], [450, 318], [600, 408], [650, 408], [650, 534], [560, 534], [560, 618], [590, 650], [770, 780], [950, 910], [1127, 1036], [1127, 1260]];
/** A place on the ring: piece p (0 right side, 2 the tunnel's end, 4 left, 6 far end, odd: corners), t along it, d out. -> [x, z, which way is out] */
export function at(p, t, d) {
    const x = HX + d, z = HZ + d, r = R0 + d; if (p === 0) return [x, -SZ + 2 * SZ * t, 1, 0]; if (p === 2) return [SX - 2 * SX * t, z, 0, 1]; if (p === 4) return [-x, SZ - 2 * SZ * t, -1, 0]; if (p === 6) return [-SX + 2 * SX * t, -z, 0, -1];
    const a = (((p - 1) / 2 + t) * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), q = [[SX, SZ], [-SX, SZ], [-SX, -SZ], [SX, -SZ]][(p - 1) / 2]; return [q[0] + r * c, q[1] + r * s, c, s];
}
/** The tiles there are pictures of, 3 by 3 on one sheet. The left side and two corners are the others turned half round. */
export const TILE = 640, TILES = [[0, 0, 1 / 3], [0, 1 / 3, 2 / 3], [0, 2 / 3, 1], [1, 0, 1], [2, 0, 0.5], [2, 0.5, 1], [6, 0, 0.5], [6, 0.5, 1], [7, 0, 1]].map(([p, a, b], i) => ({ p, a, b, i, px: TILE }));
export const PLACES = [...TILES.map((t) => [t, 1]), ...TILES.filter((t) => t.p === 0 || t.p === 1 || t.p === 7).map((t) => [t, -1])];   // [tile, 1 as it is or -1 turned half round]
/** Where a tile's picture was taken from. */
export function eyeOf(t) { const [x, z, nx, nz] = at(t.p, (t.a + t.b) / 2, 0), D = 700, y = 240, up = Math.tan((6.5 * Math.PI) / 180); return { eye: [x - nx * D, y, z - nz * D], at: [x, y + D * up, z], n: [nx, nz], up, fov: t.p % 2 ? 66 : 58 }; }
/** A point of the world in a tile's picture: 0 to 1 across and down. */
export function inTile(t, p) { const e = eyeOf(t), l = Math.hypot(1, e.up), f = [e.n[0] / l, e.up / l, e.n[1] / l], r = [-e.n[1], 0, e.n[0]], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], d = [p[0] - e.eye[0], p[1] - e.eye[1], p[2] - e.eye[2]], k = 1 / Math.tan((e.fov * Math.PI) / 360), z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2]; return [0.5 + (0.5 * k * (d[0] * r[0] + d[2] * r[2])) / z, 0.5 - (0.5 * k * (d[0] * u[0] + d[1] * u[1] + d[2] * u[2])) / z]; }
/** The right side and the far end once more, as they look to somebody facing along them (1: toward +z or +x, -1: the other way): seen at a slant, all of it at once. Turned half round they are the left side and the near end. */
export const LONG = { lean: 1.6, up: -0.12, s: 0.55, w: 2048, h: 650, from: { 1: -2763, "-1": -960 }, y: -4, px: HX }, END = { lean: 1.6, up: -0.12, s: 0.55, w: 1640, h: 650, from: { 1: -2393, "-1": -590 }, y: -4, px: HZ };
/** A point of the world in it, in dots. For the far end first turned to stand like the right side: [-z, y, x]. */
export const inLong = (L, way, p) => [(p[2] - way * L.lean * (p[0] - L.px) - L.from[way]) * L.s, L.h - (p[1] - L.up * (p[0] - L.px) - L.y) * L.s];
/** Everything that stands beside the court, as cut out cards, one above the other on one sheet: the two long sides flat on (way 0) and at a slant (way 1 and -1, as LONG). at: the card's middle. n: the way it faces. */
export const CARDS = [{ k: "right", at: [600, 54, 0], n: [-1, 0], half: 704, tall: 112, w: 1408, h: 112 }, { k: "left", at: [-600, 54, 0], n: [1, 0], half: 704, tall: 112, w: 1408, h: 112 }, ...[1, -1].flatMap((way) => [1, -1].map((x) => ({ k: (x > 0 ? "right" : "left") + way, way, at: [600 * x, 54, 0], n: [-x, 0], half: 704, tall: 112, w: 1408, h: 112 }))), { k: "near", at: [0, 54, 984], n: [0, -1], half: 500, tall: 112, w: 1000, h: 112 }, { k: "far", at: [0, 54, -984], n: [0, 1], half: 500, tall: 112, w: 1000, h: 112 }];
/** Two small signs on each goal, taken from the one at the tunnel's end: the pad's anchor and the shot clock. */
export const SIGNS = [{ k: "pad", at: [0, 24, 929], n: [0, 0, -1], w: 84, h: 48, pw: 168, ph: 96, near: 9 }, { k: "clock", at: [0, 255, 788.6], n: [0, 0, -1], w: 34, h: 20, pw: 136, ph: 80, near: 8 }];
/** Inside the way in: the two walls, the roof and the sign over the door, one above the other on one sheet. w, h: how big in the world; pw, ph: in dots; near: how far in front of it is cut away. */
export const INNER = [{ k: "east", at: [140, 104, 1565], n: [-1, 0, 0], w: 1070, h: 208, pw: 1070, ph: 208, near: 12 }, { k: "west", at: [-140, 104, 1565], n: [1, 0, 0], w: 1070, h: 208, pw: 1070, ph: 208, near: 12 }, { k: "roof", at: [0, 205, 1740], n: [0, -1, 0], w: 280, h: 720, pw: 140, ph: 360, near: 12 }, { k: "door", at: [0, 189, 1384], n: [0, 0, 1], w: 280, h: 52, pw: 560, ph: 104, near: 6 }, { k: "front", at: [0, 189, 1329], n: [0, 0, -1], w: 280, h: 52, pw: 560, ph: 104, same: 1 }, { k: "back", at: [0, 104, 2100], n: [0, 0, -1], w: 280, h: 208, pw: 70, ph: 52, near: 6 }];
export const INNER_AT = { east: [0, 0], west: [0, 208], roof: [0, 416], door: [150, 416], front: [150, 416], back: [150, 530], pad: [300, 530], clock: [500, 530] }, INNER_SIZE = [1070, 776];
