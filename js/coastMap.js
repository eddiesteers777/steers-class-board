/* ==========================================
   Anchor Board — the lighthouse's own landing, where the ferry from town ties up (Dec 24 2026, QUEUE 374). Eddie: "when they walk out of the lobby there is a boat that takes
   them to the lighthouse". The Arcade stood here on its own island until then; now it is in town (js/townMap.js), 6,200 across the water, and this side of the
   lighthouse, which js/pathMap.js keeps free of islands, is where you come ashore: a short boardwalk from the island, a round deck, and a landing stage with the ferry along it.
   Numbers only: tools/hub/coast-map.test.mjs runs this in node. js/coast3d.js draws it, js/path3d.js walks on it.

   One map, My Path's own (js/pathMap.js): the lighthouse at 0, 0 with its big doors toward -z. The town is the same way, straight ahead: js/townMap.js toPath().
========================================== */
import { onWalk, HOME_R } from "./pathMap.js?v=2";

/** WAY: from the lighthouse's island to the round deck (js/pathMap.js's kind of boardwalk, 2 * half wide). DECK. STAGE: straight on from the deck, open on its right (east), where the ferry lies. */
export const DECK = { x: 0, z: -640, r: 84 }, WAY = { a: [0, -414], mid: [0, -492], b: [0, DECK.z + DECK.r - 14], half: 50, cat: "landing", codes: [] }, STAGE = { x: 0, z0: -712, z1: -960, half: 40 };
/** The gateway where the boardwalk leaves the island: "Ferry to town" as you walk out, "Lighthouse" as you come. half: half the way through it. nx, nz: the way out. */
export const GATE = { x: 0, z: -398, half: 54, nx: 0, nz: -1 };
/** Where the ferry lies when it is tied up: along the stage, its bow to the lighthouse. BOLLARDS: what its lines go to. GANG: where you step aboard (on the stage). */
export const MOORED = { x: 112, z: -846, yaw: 0 }, BOLLARDS = [[STAGE.half - 8, -728], [STAGE.half - 8, -940]], GANG = { x: 18, z: -840 };
/** Where you stand when you have come off the ferry (yaw 0: facing the lighthouse), and when you have walked out of the big doors to look at the sea. The ferry can be taken from within NEAR of GANG. */
export const ASHORE = { x: 0, z: -690, yaw: 0 }, OUTSIDE = { x: 0, z: -505, yaw: Math.PI }, NEAR = 124;
/** What nobody walks through here: the gateway's posts, the bollards. [[x, z, r]] */
export const POSTS = [...[1, -1].map((k) => [GATE.x + k * (GATE.half + 26), GATE.z, 14]), ...BOLLARDS.map(([x, z]) => [x, z, 8])];

/** The way the ferry comes in, on this map: the last of js/ride.js's crossing. at(k), k 0 to 1: [x, z, yaw]. It ends alongside with its bow to the lighthouse, and it never turns sharply. */
export const COURSE = (() => {
    const P = [[470, -3150], [430, -2450], [300, -1750], [128, -1250], [MOORED.x, MOORED.z]], c = (a, b, d, e, u) => 0.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u), end = [MOORED.x, 2 * MOORED.z - P[3][1]];
    const raw = (t) => { const u = Math.min(1, Math.max(0, t)) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(u)), q = [P[i - 1] || [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]], P[i], P[i + 1], P[i + 2] || end]; return [0, 1].map((k) => c(q[0][k], q[1][k], q[2][k], q[3][k], u - i)); };
    const T = [[0, 0]]; let l = 0, p = raw(0); for (let i = 1; i <= 400; i++) { const q = raw(i / 400); l += Math.hypot(q[0] - p[0], q[1] - p[1]); T.push([i / 400, l]); p = q; }
    const place = (s) => { const v = Math.min(l, Math.max(0, s)); let a = 0, b = 400; while (b - a > 1) { const m = (a + b) >> 1; if (T[m][1] <= v) a = m; else b = m; } const w = (v - T[a][1]) / (T[b][1] - T[a][1] || 1); return raw(T[a][0] + (T[b][0] - T[a][0]) * w); };
    /** s along it, in steps of the map; before its start it goes on straight back, for the wake. */
    const along = (s) => { const [x, z] = place(s), a = place(Math.max(0, s - 6)), b = place(Math.min(l, s + 6)), yaw = s >= l - 2 ? 0 : Math.atan2(b[0] - a[0], b[1] - a[1]); return s < 0 ? [x + Math.sin(yaw) * s, z + Math.cos(yaw) * s, yaw] : [x, z, yaw]; };
    return { long: l, along, at: (k) => along(k * l) };
})();
/** The lit posts that mark the deep water between here and town: [x, z, side]. side 1 is on the right as you go out to the lighthouse (red, pointed), -1 on the left (green, square). Clear of every class's islands and of COURSE. */
export const MARKS = [[-1500, 215], [-2300, 420], [-3200, 470], [-4150, 420], [-5000, 300]].flatMap(([z, x], i) => [[x + 210, z, -1], [x - 210 - (i ? 0 : 40), z, 1]]);

/** For My Path's own ground (js/pathMap.js groundOf, more): the landing. The stage's spot is where you step aboard; its line is the way there from the deck. */
export const BACK = {
    spots: [{ id: "@landing", ...DECK, up: "home", line: [...Array(7)].map((_, i) => onWalk(WAY, i / 6)) }, { id: "@ferry", x: GANG.x - 8, z: GANG.z, r: 40, up: "@landing", line: [[0, DECK.z - 40], [0, STAGE.z0 - 20], [GANG.x - 8, GANG.z + 10]] }],
    ways: [WAY, { a: [0, DECK.z - 30], mid: [0, (DECK.z - 30 + STAGE.z1) / 2], b: [0, STAGE.z1 + 42], half: STAGE.half }],   // the stage's own ends short of its end: a way's end is round
};
/** Is (x, z) open water, r from anything of the landing's or the lighthouse's? */
export const open = (x, z, r = 0) => Math.hypot(x, z) > HOME_R + 40 + r && Math.hypot(x - DECK.x, z - DECK.z) > DECK.r + 20 + r && !(Math.abs(x) < 60 + r && z > STAGE.z1 - 40 - r && z < 0) && !(x > 30 - r && x < MOORED.x + 80 + r && Math.abs(z - MOORED.z) < 190 + r);
/** About how long a boardwalk is: along its two straight parts. */
export const longOf = (w) => Math.hypot(w.a[0] - w.mid[0], w.a[1] - w.mid[1]) + Math.hypot(w.b[0] - w.mid[0], w.b[1] - w.mid[1]);

/* ---------- the island the Arcade stood on until Dec 24 2026 ----------
   Nothing of My Path is made from this any more. js/coastLand.js, js/outsidePlantSpots.js and four shapes in js/coastWalk.js (walkway, decks, lookout, arches) still are, and
   the town borrows from those files. When nobody opens js/coastLand.js any more, all of this can go but heightAt: a beach is a beach. */
export const LONG = 1500, BY = 30, WALK2 = 62;
export const PIER = { cat: "pier", x: 16, z: -1262, r: 86 }, REST = { cat: "rest", x: 156, z: -640, r: 88 }, PLAZA = { cat: "plaza", x: -20, z: -1560, r: 300 };
export const ISLE = { x: -60, z: -1880, hx: 1000, hz: 520, r: 240 }, FRONT = { x: -20, z: -1560, r: 352 }, HALLBOX = [[-840, 112], [-2132, -LONG]], WARDBOX = [[128, 648], [-2074, -1574]];
/** How far (x, z) is from the island's shore: under 0 on the island, over 0 out on the water. A little wobble, so the beach isn't drawn with a ruler. */
export function landD(x, z) {
    const qx = Math.abs(x - ISLE.x) - (ISLE.hx - ISLE.r), qz = Math.abs(z - ISLE.z) - (ISLE.hz - ISLE.r), b = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - ISLE.r, c = Math.hypot(x - FRONT.x, z - FRONT.z) - FRONT.r, k = 150, h = Math.min(1, Math.max(0, 0.5 + (0.5 * (c - b)) / k));
    return c * (1 - h) + b * h - k * h * (1 - h) + 15 * Math.sin(x * 0.0093 + z * 0.006) + 8 * Math.sin(x * 0.023 - z * 0.017 + 1.3);
}
/** How high the ground is that far from the shore: flat on the island, a beach, then down under the water (js/pathIsles.js SEA is -46). */
export const heightAt = (d) => (d < -78 ? 0 : d < 34 ? -58 * Math.pow((d + 78) / 112, 1.6) : -58 - (d - 34) * 0.9);
const link = (p, q, bend) => {   // a boardwalk from the edge of one round place to the edge of the next, a little curved: js/pathMap.js's own way
    const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), m = [(p.x + q.x) / 2 - (dz / l) * bend, (p.z + q.z) / 2 + (dx / l) * bend], to = (c) => { const ex = m[0] - c.x, ez = m[1] - c.z, e = Math.hypot(ex, ez); return [c.x + (ex / e) * (c.r - 16), c.z + (ez / e) * (c.r - 16)]; };
    return { a: to(p), mid: m, b: to(q), cat: q.cat, codes: [] };
};
export const WALKS = [link({ x: 0, z: 0, r: HOME_R }, PIER, 128)];
/** The middle of the way, from the door across the square and the landing to the lighthouse's door, a point about every 24: [x, z, how far along]. */
export const LINE = (() => {
    const far = [[0, BY - LONG]], go = (w) => { const n = Math.ceil(longOf(w) / 24); for (let i = 0; i <= n; i++) far.push(onWalk(w, 1 - i / n)); }, to = (x, z) => { const [a, b] = far[far.length - 1], n = Math.ceil(Math.hypot(x - a, z - b) / 24); for (let i = 1; i <= n; i++) far.push([a + ((x - a) * i) / n, b + ((z - b) * i) / n]); };
    to(PIER.x, PIER.z); { const [x, z] = WALKS[0].b; to(x, z); } go(WALKS[0]); to(0, -214);
    let s = 0; return far.map(([x, z], i) => { if (i) s += Math.hypot(x - far[i - 1][0], z - far[i - 1][1]); return [x, z, s]; });
})();
export const ARCHES = (() => {
    const near = (x, z) => { let b = 0, bd = Infinity; LINE.forEach((q) => { const d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; b = q[2]; } }); return b; }, at = (s) => { const i = Math.max(1, LINE.findIndex((q) => q[2] >= s)), p = LINE[i], q = LINE[Math.min(LINE.length - 1, i + 1)], r = LINE[i - 1], l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1; return [p[0], p[1], (q[0] - r[0]) / l, (q[1] - r[1]) / l]; };
    const out = [], end = LINE[LINE.length - 1][2], gate = near(...onWalk(WALKS[0], 96 / longOf(WALKS[0]))), pier = near(PIER.x, PIER.z), onDeck = (x, z) => Math.hypot(x - PIER.x, z - PIER.z) < PIER.r + 22 || Math.hypot(x - REST.x, z - REST.z) < REST.r - 4;
    for (let s = pier + PIER.r + 118; s < end - 120; s += 112) { let t = s; while (onDeck(...at(t)) && t < end) t += 12; if (Math.abs(t - gate) < 110 || t > end - 120) continue; if (out.length && t - out[out.length - 1].s < 104) continue; const [x, z, dx, dz] = at(t); out.push({ x, z, yaw: Math.atan2(dx, dz), s: t, w: WALK2 + 12 }); }
    return out;
})();
