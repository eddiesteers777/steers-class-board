/* ==========================================
   Anchor Board — where you can walk between the Arcade hall and the lighthouse, and what lies round it (Dec 23 2026, QUEUE 347). Eddie: "create a
   door that you can go through into maybe a path that leads to the light house". The door is in the hall's left wall (js/hallStops.js "coast"); outside it are
   a landing, a boardwalk with a lookout halfway, and My Path's own lighthouse on its island, with the islands of the student's class round it.
   Numbers only: tools/hub/coast-map.test.mjs runs this in node. js/coast3d.js draws it.

   Two maps. The hall's: x, z as in js/hallStops.js, so walking through the door changes nothing about where you are. And the lighthouse's own, as in
   js/pathMap.js: it stands at 0, 0 with its door toward -z. sea() goes from the first to the second, hall() back.
========================================== */
import { mapFor, groundOf, onWalk, HOME_R, WALK_W } from "./pathMap.js?v=1";
import { stop, X } from "./hallStops.js?v=5";
import { stride } from "./hallKit.js?v=4";

/** How far the hall's wall is from the middle of the lighthouse, and how close to that wall you can stand. */
export const LONG = 1500, BY = 30, WALL = -(X + 16);
export const AT = { x: WALL - LONG, z: stop("coast").z };
export const sea = (x, z) => [z - AT.z, AT.x - x], hall = (a, b) => [AT.x - b, AT.z + a];
/** The landing outside the door, and the lookout halfway: round decks. */
export const PIER = { cat: "pier", x: 0, z: 104 - LONG, r: 118 }, REST = { cat: "rest", x: 70, z: -915, r: 92 }, HOME = { x: 0, z: 0, r: HOME_R };
const link = (p, q, bend) => {   // a boardwalk from the edge of one round place to the edge of the next, a little curved: js/pathMap.js's own way
    const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), m = [(p.x + q.x) / 2 - (dz / l) * bend, (p.z + q.z) / 2 + (dx / l) * bend], to = (c) => { const ex = m[0] - c.x, ez = m[1] - c.z, e = Math.hypot(ex, ez); return [c.x + (ex / e) * (c.r - 16), c.z + (ez / e) * (c.r - 16)]; };
    return { a: to(p), mid: m, b: to(q), cat: q.cat, codes: [] };
};
/** The two boardwalks: from the lighthouse out to the lookout, and from there to the landing. */
export const WALKS = [link(HOME, REST, 34), link(REST, PIER, -40)];
export const longOf = (w) => Math.hypot(w.a[0] - w.mid[0], w.a[1] - w.mid[1]) + Math.hypot(w.b[0] - w.mid[0], w.b[1] - w.mid[1]);
/** The middle of the way, from the landing to the lighthouse's door, a point about every 24: [x, z, how far along]. */
export const LINE = (() => {
    const far = [[PIER.x, PIER.z]], go = (w) => { const n = Math.ceil(longOf(w) / 24); for (let i = 0; i <= n; i++) far.push(onWalk(w, 1 - i / n)); }, to = (x, z) => { const [a, b] = far[far.length - 1], n = Math.ceil(Math.hypot(x - a, z - b) / 24); for (let i = 1; i <= n; i++) far.push([a + ((x - a) * i) / n, b + ((z - b) * i) / n]); };
    go(WALKS[1]); to(REST.x, REST.z); { const [x, z] = WALKS[0].b; to(x, z); } go(WALKS[0]); to(0, -214);
    let s = 0; return far.map(([x, z], i) => { if (i) s += Math.hypot(x - far[i - 1][0], z - far[i - 1][1]); return [x, z, s]; });
})();
const nearest = (x, z) => { let b = 0, bd = Infinity; LINE.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; b = i; } }); return b; };
/** How far along the way you are, from the landing. */
export const along = (x, z) => LINE[nearest(x, z)][2];
/** The lanterns: by the way, one side and then the other: { x, z, s (how far along) }. */
export const LANTERNS = (() => {
    const out = [], end = LINE[LINE.length - 1][2]; let k = 1; for (let s = 150; s < end - 40; s += 146) { const i = LINE.findIndex((q) => q[2] >= s), p = LINE[i], q = LINE[Math.min(LINE.length - 1, i + 1)], r = LINE[i - 1], dx = q[0] - r[0], dz = q[1] - r[1], l = Math.hypot(dx, dz) || 1, onDeck = Math.hypot(p[0] - REST.x, p[1] - REST.z) < REST.r + 24, w = onDeck ? REST.r - 14 : WALK_W + 9; out.push({ x: p[0] - (dz / l) * w * k, z: p[1] + (dx / l) * w * k, s: p[2] }); k = -k; }
    return out;
})();

/** The floor out here, for js/hall3d.js (the same five calls as js/hallKit.js ground). solid: [[x, z, r]] on the lighthouse's own map. */
export function shore(solid, me = 18) {
    const G = groundOf({ decks: [REST, PIER], isles: [], walks: WALKS }, solid, me), clamp = (p) => { if (p.z < BY - LONG) p.z = BY - LONG; return p; };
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

/** My Path's islands, turned so that the way out to the hall runs between two of them: each class's widest gap in front of the lighthouse. */
const TURN = { 7: -24, 8: -34 };
/**
 * What lies round the lighthouse for a class: { key, cats: [{ id, tint, yaw, codes }], isles: [{ code, cat, kind, tint, x, z, r, walks: [directions its boardwalks leave in],
 * near (true: worth all its detail) }], walks: [a boardwalk between two of them] }, or null when the class has no My Path. An island behind the hall's wall is left out.
 */
export function around(cls, many = 8) {
    const m = mapFor(cls); if (!m) return null; const t = (TURN[m.key] * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), spin = ([x, z]) => [x * c - z * s, x * s + z * c];
    const isles = m.isles.map((i) => { const [x, z] = spin([i.x, i.z]), k = m.cats.find((q) => q.id === i.cat); return { code: i.code, cat: i.cat, kind: i.kind, tint: k.tint, x, z, r: i.r, walks: [] }; }).filter((i) => i.z - i.r > 90 - LONG), by = new Map(isles.map((i) => [i.code, i]));
    const at = (p) => isles.find((i) => Math.hypot(p[0] - i.x, p[1] - i.z) < i.r + 6), walks = [];
    for (const w of m.walks) { const q = { a: spin(w.a), mid: spin(w.mid), b: spin(w.b), cat: w.cat }, A = at(q.a), B = at(q.b); if (B) B.walks.push(Math.atan2(q.b[0] - B.x, q.b[1] - B.z)); if (A) A.walks.push(Math.atan2(q.a[0] - A.x, q.a[1] - A.z)); if (A && B) walks.push(Object.assign(q, { from: A.code, to: B.code })); }
    const far = (i) => Math.min(Math.hypot(i.x, i.z) - 420, ...LINE.map((q) => Math.hypot(q[0] - i.x, q[1] - i.z))); [...isles].sort((a, b) => far(a) - far(b)).forEach((i, k) => { i.near = k < many; }); walks.forEach((w) => { w.near = by.get(w.from).near && by.get(w.to).near; });
    return { key: m.key, isles, walks, cats: m.cats.map((q) => ({ id: q.id, tint: q.tint, codes: q.codes, yaw: q.yaw + t })) };
}
