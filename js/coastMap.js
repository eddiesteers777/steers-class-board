/* ==========================================
   Anchor Board — where you can walk between the Arcade hall and the lighthouse, and what lies round it (Dec 23 2026, QUEUE 347). Eddie: "create a
   door that you can go through into maybe a path that leads to the light house". The door is in the hall's left wall (js/hallStops.js "coast"); outside it are
   a landing, a boardwalk with a lookout halfway, and My Path's own lighthouse on its island, with the islands of the student's class round it.
   Dec 23, later (QUEUE 355). Eddie: "when you look back at the arcade, it's not floating above water ... make it make sense ... the outside path is a
   little janky, make it more grand". The hall and the Wardrobe now stand on their own island (landD), with a square in front of the door (PLAZA), the
   landing sits where its beach meets the water, and the boardwalk is wider (WALK2), with an arch of lanterns over it every so often (ARCHES).
   Numbers only: tools/hub/coast-map.test.mjs runs this in node. js/coast3d.js draws it.

   Two maps. The hall's: x, z as in js/hallStops.js, so walking through the door changes nothing about where you are. And the lighthouse's own, as in
   js/pathMap.js: it stands at 0, 0 with its door toward -z. sea() goes from the first to the second, hall() back.
========================================== */
import { mapFor, onWalk, HOME_R } from "./pathMap.js?v=2";
import { stop, X, Z, W } from "./hallStops.js?v=7";
import { stride } from "./hallKit.js?v=5";

/** How far the hall's wall is from the middle of the lighthouse, and how close to that wall you can stand. */
export const LONG = 1500, BY = 30, WALL = -(X + 16);
export const AT = { x: WALL - LONG, z: stop("coast").z };
export const sea = (x, z) => [z - AT.z, AT.x - x], hall = (a, b) => [AT.x - b, AT.z + a];
/** The landing where the island's beach meets the water, and the lookout halfway, a round deck off the side of the boardwalk. PLAZA: the square in front of the door, on the island (only the part
    in front of the wall is ever stood on). WALK2: half a boardwalk out here, wider than My Path's own (WALK_W, 46). */
export const PIER = { cat: "pier", x: 16, z: -1262, r: 86 }, REST = { cat: "rest", x: 156, z: -640, r: 88 }, HOME = { x: 0, z: 0, r: HOME_R }, PLAZA = { cat: "plaza", x: -20, z: -1560, r: 300 }, WALK2 = 62;
/** The Arcade's island: a long rounded block under the hall and the Wardrobe, and a round bulge in front of the door. HALLBOX, WARDBOX: where the two buildings stand
    on this map ([x from, to], [z from, to]), the hall's real walls (js/hallStops.js X, Z) and the Wardrobe's (W) turned onto it. */
export const ISLE = { x: -60, z: -1880, hx: 1000, hz: 520, r: 240 }, FRONT = { x: -20, z: -1560, r: 352 };
export const HALLBOX = [[-Z - stop("coast").z, Z - stop("coast").z], [-LONG - 2 * X - 16, -LONG]], WARDBOX = [[W.N - stop("coast").z, W.S - stop("coast").z], [-LONG - 16 - X - W.X, -LONG - 16 - X + W.X]];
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
/** The boardwalk: one long bow from the lighthouse out to the landing, passing the lookout. */
export const WALKS = [link(HOME, PIER, 128)];
export const longOf = (w) => Math.hypot(w.a[0] - w.mid[0], w.a[1] - w.mid[1]) + Math.hypot(w.b[0] - w.mid[0], w.b[1] - w.mid[1]);
/** The middle of the way, from the door across the square and the landing to the lighthouse's door, a point about every 24: [x, z, how far along]. */
export const LINE = (() => {
    const far = [[0, BY - LONG]], go = (w) => { const n = Math.ceil(longOf(w) / 24); for (let i = 0; i <= n; i++) far.push(onWalk(w, 1 - i / n)); }, to = (x, z) => { const [a, b] = far[far.length - 1], n = Math.ceil(Math.hypot(x - a, z - b) / 24); for (let i = 1; i <= n; i++) far.push([a + ((x - a) * i) / n, b + ((z - b) * i) / n]); };
    to(PIER.x, PIER.z); { const [x, z] = WALKS[0].b; to(x, z); } go(WALKS[0]); to(0, -214);
    let s = 0; return far.map(([x, z], i) => { if (i) s += Math.hypot(x - far[i - 1][0], z - far[i - 1][1]); return [x, z, s]; });
})();
const nearest = (x, z) => { let b = 0, bd = Infinity; LINE.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; b = i; } }); return b; };
/** How far along the way you are, from the door. */
export const along = (x, z) => LINE[nearest(x, z)][2];
/** Where the way is at s along it, and which way it runs there: [x, z, dx, dz]. */
export const lineAt = (s) => { const i = Math.max(1, LINE.findIndex((q) => q[2] >= s)), p = LINE[i < 1 ? LINE.length - 1 : i], q = LINE[Math.min(LINE.length - 1, i + 1)], r = LINE[i - 1], dx = q[0] - r[0], dz = q[1] - r[1], l = Math.hypot(dx, dz) || 1; return [p[0], p[1], dx / l, dz / l]; };
/** The gateway with the lighthouse's name, where the boardwalk leaves the landing: far enough from the door that it is read, not walked into. */
export const GATE = (() => { const s = along(PIER.x, PIER.z) + PIER.r + 6, [x, z, dx, dz] = lineAt(s); return { x, z, yaw: Math.atan2(dx, dz), s, w: WALK2 + 6 }; })();
/** The arches of lanterns over the way: the first one a little past the gateway, then about every 110, never on a round deck or right at the lighthouse's own gateway.
    { x, z, yaw (the way it faces along the way), s (how far along), w (half its width) }. Each one lights up as you come to it. */
export const ARCHES = (() => {
    const out = [], end = LINE[LINE.length - 1][2], gate = along(...onWalk(WALKS[0], 96 / longOf(WALKS[0]))), pier = along(PIER.x, PIER.z), onDeck = (x, z) => Math.hypot(x - PIER.x, z - PIER.z) < PIER.r + 22 || Math.hypot(x - REST.x, z - REST.z) < REST.r - 4;
    for (let s = pier + PIER.r + 118; s < end - 120; s += 112) { let t = s; while (onDeck(...lineAt(t)) && t < end) t += 12; if (Math.abs(t - gate) < 110 || t > end - 120) continue; if (out.length && t - out[out.length - 1].s < 104) continue; const [x, z, dx, dz] = lineAt(t); out.push({ x, z, yaw: Math.atan2(dx, dz), s: t, w: WALK2 + 12 }); }
    return out;
})();
/** The arches' posts, beside the way: { x, z, s }. Nothing walks through them. */
export const LANTERNS = ARCHES.flatMap((a) => [1, -1].map((k) => ({ x: a.x + Math.cos(a.yaw) * a.w * k, z: a.z - Math.sin(a.yaw) * a.w * k, s: a.s })));

/** What can be stood on: round places (decks, the square, the lighthouse's island) and boardwalks WALK2 wide, less what stands on them. (js/pathMap.js groundOf, with a wider way.) */
function floorOf(rounds, walks, solid, me) {
    const segs = []; walks.forEach((w) => { for (let i = 0; i < 12; i++) segs.push({ a: onWalk(w, i / 12), b: onWalk(w, (i + 1) / 12) }); });
    function snap(x, z) {
        let best = Infinity, bx = 0, bz = 0;
        for (const q of rounds) { const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), R = q.r - me; if (d <= R) return { d: 0, x, z }; if (d - R < best) { best = d - R; bx = q.x + (dx / d) * R; bz = q.z + (dz / d) * R; } }
        for (const s of segs) { const ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], l2 = ex * ex + ez * ez, t = Math.max(0, Math.min(1, ((x - s.a[0]) * ex + (z - s.a[1]) * ez) / l2)), px = s.a[0] + ex * t, pz = s.a[1] + ez * t, dx = x - px, dz = z - pz, d = Math.hypot(dx, dz), R = WALK2 - me * 0.6; if (d <= R) return { d: 0, x, z }; if (d - R < best) { best = d - R; bx = px + (dx / d) * R; bz = pz + (dz / d) * R; } }
        return { d: best, x: bx, z: bz };
    }
    const out = (p) => { for (const [x, z, r] of solid) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), R = r + me; if (d < R) { const k = R / Math.max(d, 0.01); p.x = x + dx * k; p.z = z + (d < 0.01 ? R : dz * k); } } };
    return { snap, slide(p, dx, dz) { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 6)); for (let i = 0; i < n; i++) { p.x += dx / n; p.z += dz / n; out(p); const s = snap(p.x, p.z); if (s.d > 0) { p.x = s.x; p.z = s.z; } } return p; } };
}

/** The floor out here, for js/hall3d.js (the same five calls as js/hallKit.js ground). solid: [[x, z, r]] on the lighthouse's own map. */
export function shore(solid, me = 18) {
    const G = floorOf([HOME, REST, PIER, PLAZA], WALKS, solid, me), clamp = (p) => { if (p.z < BY - LONG) p.z = BY - LONG; return p; };
    const ok = (x, z, slack = 0.3) => z >= BY - LONG - slack && G.snap(x, z).d <= slack && solid.every(([a, b, r]) => Math.hypot(x - a, z - b) >= r + me - slack), settle = (p) => { for (let i = 0; i < 5; i++) { const s = G.snap(p.x, p.z); p.x = s.x; p.z = s.z; clamp(G.slide(p, 0, 0)); } return p; };
    const clear = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 8); for (let i = 1; i < n; i++) if (!ok(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false; return true; };
    const onHome = (p) => Math.hypot(p[0], p[1]) < HOME_R - 10, bear = (p) => Math.atan2(p[0], -p[1]);
    /** Round the lighthouse from a to b, the short way. */
    const round = (a, b) => { const t0 = bear(a), d = Math.atan2(Math.sin(bear(b) - t0), Math.cos(bear(b) - t0)), n = Math.ceil(Math.abs(d) / 0.12), ra = Math.max(236, Math.hypot(a[0], a[1])), rb = Math.max(236, Math.hypot(b[0], b[1])), out = []; for (let i = 0; i <= n; i++) { const u = n ? i / n : 0, r = Math.max(236, Math.min(ra + (rb - ra) * u, 236 + Math.abs(ra - 236) * Math.max(0, 1 - u * 2.5) + Math.abs(rb - 236) * Math.max(0, u * 2.5 - 1.5))); out.push([r * Math.sin(t0 + d * u), -r * Math.cos(t0 + d * u)]); } return out; };
    const step = (i, j) => { const out = []; if (i < j) for (let k = i + 1; k < j; k++) out.push(LINE[k]); else for (let k = i - 1; k > j; k--) out.push(LINE[k]); return out; };
    return {
        open(x, z) { return ok(...sea(x, z)); },
        slide(p, dx, dz) { const [a, b] = sea(p.x, p.z), q = clamp(G.slide({ x: a, z: b }, dz, -dx)), [x, z] = hall(q.x, q.z); p.x = x; p.z = z; },
        stand(x, z) { const [a, b] = sea(x, z), [e, f] = LINE[nearest(a, b)]; for (let k = 0; ; k += 0.1) { const q = settle(clamp({ x: a + (e - a) * k, z: b + (f - b) * k })); if (k >= 1 || ok(q.x, q.z)) { const [c, d] = hall(q.x, q.z); return { x: c, z: d }; } } },   // squeezed between a tree and the edge: a step nearer the middle of the way
        way(ax, az, bx, bz) {
            const a = sea(ax, az), b = sea(bx, bz); let l = [a, b];
            if (!clear(a, b)) { const ha = onHome(a), hb = onHome(b), edge = LINE.findIndex((q) => onHome(q)), i = nearest(...a), j = nearest(...b); l = ha && hb ? [a, ...round(a, b), b] : hb ? [a, ...step(i, edge), ...round(LINE[edge], b), b] : ha ? [a, ...round(a, LINE[edge]), ...step(edge, j), b] : [a, ...step(i, j), b]; }
            const P = [{ x: l[0][0], z: l[0][1] }]; for (let i = 1; i < l.length; i++) { const p = l[i - 1], q = l[i], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 24)); for (let k = 1; k <= n; k++) P.push({ x: p[0] + ((q[0] - p[0]) * k) / n, z: p[1] + ((q[1] - p[1]) * k) / n }); }
            for (let k = 0; k < 14; k++) for (let i = 1; i < P.length - 1; i++) { const p = P[i]; p.x = (p.x + (P[i - 1].x + P[i + 1].x) / 2) / 2; p.z = (p.z + (P[i - 1].z + P[i + 1].z) / 2) / 2; clamp(G.slide(p, 0, 0)); }   // the corners rounded off
            return stride(P.map((p) => { const [x, z] = hall(p.x, p.z); return { x, z }; }));
        },
    };
}

/** The same way out, for My Path's own ground (js/pathMap.js groundOf, more): from the lighthouse's island back to the square in front of the Arcade's doors. */
export const BACK = (() => {
    const w = WALKS[0], line = (from, to) => { const l = []; for (let i = 0; i <= 8; i++) l.push(onWalk(w, from + ((to - from) * i) / 8)); return l; }; let t = 0, bd = Infinity; for (let i = 0; i <= 60; i++) { const p = onWalk(w, i / 60), d = Math.hypot(p[0] - REST.x, p[1] - REST.z); if (d < bd) { bd = d; t = i / 60; } }
    return { spots: [{ id: "@pier", ...PIER, up: "home", line: line(0, 1) }, { id: "@rest", ...REST, up: "home", line: line(0, t) }, { id: "@plaza", ...PLAZA, up: "@pier", line: [[PIER.x, PIER.z - 20], [PIER.x * 0.5, PIER.z - 60]] }], ways: [Object.assign({ half: WALK2 }, w)], edge: BY - LONG };
})();

/**
 * What lies round the lighthouse for a class, just as My Path has it (js/pathMap.js keeps this side of the water free for the Arcade): { key, cats: [{ id, tint, yaw, codes }], isles: [{ code, cat, kind, tint, x, z, r, walks: [directions its boardwalks leave in],
 * near (true: worth all its detail) }], walks: [a boardwalk between two of them] }, or null when the class has no My Path. An island behind the hall's wall is left out.
 */
export function around(cls, many = 8) {
    const m = mapFor(cls); if (!m) return null;
    const isles = m.isles.map((i) => { const { x, z } = i, k = m.cats.find((q) => q.id === i.cat); return { code: i.code, cat: i.cat, kind: i.kind, tint: k.tint, x, z, r: i.r, walks: [] }; }).filter((i) => i.z - i.r > 90 - LONG && landD(i.x, i.z) > i.r + 70), by = new Map(isles.map((i) => [i.code, i]));
    const at = (p) => isles.find((i) => Math.hypot(p[0] - i.x, p[1] - i.z) < i.r + 6), walks = [];
    for (const w of m.walks) { const q = { a: w.a, mid: w.mid, b: w.b, cat: w.cat }, A = at(q.a), B = at(q.b); if (B) B.walks.push(Math.atan2(q.b[0] - B.x, q.b[1] - B.z)); if (A) A.walks.push(Math.atan2(q.a[0] - A.x, q.a[1] - A.z)); if (A && B) walks.push(Object.assign(q, { from: A.code, to: B.code })); }
    const far = (i) => Math.min(Math.hypot(i.x, i.z) - 420, ...LINE.map((q) => Math.hypot(q[0] - i.x, q[1] - i.z))); [...isles].sort((a, b) => far(a) - far(b)).forEach((i, k) => { i.near = k < many; }); walks.forEach((w) => { w.near = by.get(w.from).near && by.get(w.to).near; });
    return { key: m.key, isles, walks, cats: m.cats.map((q) => ({ id: q.id, tint: q.tint, codes: q.codes, yaw: q.yaw })) };
}
