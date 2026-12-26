/* ==========================================
   Anchor Board — where you can walk on Fairwinds, the fair's island (Dec 24 2026, QUEUE 387): the pier and its wide end, the gate, the midway, both plazas, the walks, the ride corner's boardwalk, the grass and
   the beach down to near the water. Not into anything that stands there, the sea, the kart road or the putt-putt course: those two aren't open, so you come up to their gate or their rail and see in.
   Numbers only (tools/hub/fair-floor.test.mjs runs it in node, and holds it against the real shapes of every place). On the fair's map (js/fairPlan.js); a student stands 97 tall.

   openFloor(solid, me) -> floor      solid: [[x, z, r]] more to walk round (js/fairWorld.js solid); me: how far from a wall the middle of a student stays
     ok(x, z)                can you stand there
     slide(p, dx, dz)        moves p { x, z } that way, along whatever is in it
     stand(x, z)             the nearest place to stand that can be walked to -> { x, z, d (how far off it is) }
     way(ax, az, bx, bz)     the way on foot -> [[x, z], ...], the points to walk through (the last one is where it ends)
     back(x, z, sx, sz, far) how far the picture can back off from a student at x, z along (sx, sz) before something tall is in between
========================================== */
import { PIER, END, landD, CAROUSEL, WHEEL, ZIP } from "./fairPlan.js?v=1";
import { on, ASHORE } from "./fairRide.js?v=1";
import { TRACK } from "./fairKart.js?v=11";
import { SLIDE, SWINGS, BAND } from "./fairRides.js?v=6";
/** How far down the beach you can go: the ground is about 23 lower there than the grass, and the water starts at 46. */
export const SHORE = -18;

/* ---------- what stands there: [x0, x1, z0, z1, tall] with straight sides, [x, z, r, tall] round, and [half its thickness, [x, z], [x, z], ...] long and thin. tall: the picture stays on this side of it ---------- */
const BOXES = [
    // the booths, west and east of the walk, each with its counter; then the barrels and crates behind them, and the two carts
    [-396, -188, 654, 906, 1], [188, 382, 654, 906, 1], [212, 384, 430, 638, 1], [-350, -220, 380, 488, 1], [-382, -210, -178, 20, 1], [212, 384, -178, 20, 1], [-392, -186, -452, -190, 1], [186, 384, -452, -190, 1],
    [382, 450, 676, 740], [382, 430, 842, 910], [-450, -382, 842, 910], [-430, -382, 684, 742], [-440, -376, -58, 20], [376, 430, -48, 18], [382, 450, -266, -206], [-430, -386, -396, -334], [-168, -114, 606, 694], [114, 166, 448, 528],
    [-272, 272, -976, -606, 1],                                                                     // the big wheel, inside its fence
    [-880, -478, -230, 326], [-490, -466, 128, 158], [-490, -466, 276, 306],                        // the karts' pit and garage, and the posts of its gate
    [478, 702, -174, 58], [700, 1424, -174, 902], [484, 702, 306, 902], [674, 702, 50, 310],        // the putt-putt course
    [ZIP.x - 124, ZIP.x - 20, ZIP.z - 78, END.z1],                                                  // the deck the line lands on
    [250, 396, 951, 1060, 1], [-380, -246, 966, 1060], [232, 270, 950, 982], [-272, -170, -606, -564], [212, 270, -606, -578],   // by the gate: the greeter's hut and the map of the fair; the wheel's two ticket stands
];
const ROUNDS = [
    [CAROUSEL.x, CAROUSEL.z, 154, 1], [-99, 30, 18], [99, 30, 18], [-99, 402, 18], [99, 402, 18], [WHEEL.x - 206, -562, 22], [WHEEL.x + 118, -576, 22], [WHEEL.x + 204, -552, 20],
    [SWINGS.x, SWINGS.z, 190, 1], [SLIDE.x, SLIDE.z, 118, 1], [BAND.x, BAND.z, BAND.r + 6, 1], [ZIP.x + ZIP.off, ZIP.z, 66], [ZIP.x + ZIP.off + 124, ZIP.z - 26, 62],
    [-276, 574, 62], [-408, 342, 46], [408, 342, 46], [408, 88, 46], [-408, 88, 46],                 // the ship's bell, the picnic tables
    [-136, 896, 19], [136, 896, 19], [-136, 1024, 19], [136, 1024, 19], [-232, 38, 20], [240, 38, 20], [236, 392, 27], [-206, 637, 10],    // tubs of flowers and bins
    [560, -620, 12], [588, -503, 19], [752, -568, 9], [628, -612, 16], [622, -500, 16], [1009, -606, 18], [954, -585, 10], [650, -462, 9], [1010, -462, 9], [1162, -480, 22], [1153, -440, 18], [752, -352, 9], [954, -422, 16], [928, -284, 16], [1310, -471, 11], [908, -350, 20],   // the ride corner's gate, tubs, lamps and flag
    [-560, -263, 13], [-1400, -330, 14], [658, 296, 9], [480, 296, 9],
];
const LINES = [
    [46, [508, 92], [640, 160]], [6, [-372, 505], [-372, 642]], [8, [-1190, -920], [-786, -916]],                                     // the golf hut and its awning; the posts behind the bell; the kart track's banners
    [14, [784, -310], [852, -498]], [14, [846, -317], [896, -453]],                                  // the benches in front of the bandstand
    [5, [574, -634], [574, -690], [598, -742]], [5, [590, -486], [606, -400], [640, -318], [720, -262], [800, -248]], [5, [1116, -262], [1230, -300], [1330, -390], [1380, -500]],   // the ride corner's picket fence
    [3, [PIER.w + 4, 1116], [PIER.w + 4, END.z0], [END.x1, END.z0]], [3, [-PIER.w - 4, 1116], [-PIER.w - 4, END.z0]],   // the pier's rail
];
{ const n = Math.round(TRACK.length / 26); for (let i = 0; i < n; i++) { const p = TRACK.at(i / n); ROUNDS.push([p[0], p[2], TRACK.half + 44]); } }

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** How far (x, z) is from a thing: under 0 inside it. */
const boxD = (b, x, z) => { const qx = Math.max(b[0] - x, x - b[1]), qz = Math.max(b[2] - z, z - b[3]); return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0); };
const onto = (a, b, x, z) => { const u = b[0] - a[0], v = b[1] - a[1], t = clamp(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1), 0, 1); return [a[0] + u * t, a[1] + v * t]; };

export function openFloor(solid = [], me = 17) {
    // everything as { d(x, z), box: [x0, x1, z0, z1] }, sorted into squares, so a step asks about the few things near it
    const things = [...BOXES.map((b) => ({ d: (x, z) => boxD(b, x, z), box: b })), ...[...ROUNDS, ...solid.filter(([, z, r]) => z < END.z0 || r < 20)].map(([a, b, r]) => ({ d: (x, z) => Math.hypot(x - a, z - b) - r, box: [a - r, a + r, b - r, b + r] })), ...LINES.flatMap(([h, ...l]) => l.slice(1).map((q, i) => { const p = l[i]; return { d: (x, z) => { const [a, b] = onto(p, q, x, z); return Math.hypot(x - a, z - b) - h; }, box: [Math.min(p[0], q[0]) - h, Math.max(p[0], q[0]) + h, Math.min(p[1], q[1]) - h, Math.max(p[1], q[1]) + h] }; }))];
    const C = 120, MORE = me + 24, bins = new Map(), NONE = [], bin = (i, j) => i * 4096 + j, by = (x, z) => bins.get(bin(Math.floor(x / C), Math.floor(z / C))) || NONE;
    for (const q of things) for (let i = Math.floor((q.box[0] - MORE) / C); i <= Math.floor((q.box[1] + MORE) / C); i++) for (let j = Math.floor((q.box[2] - MORE) / C); j <= Math.floor((q.box[3] + MORE) / C); j++) { const k = bin(i, j); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(q); }
    /** The two pieces of the pier, inside their rails. */
    const PLANKS = [[PIER.x - PIER.w + me, PIER.x + PIER.w - me, PIER.z0 - 60, END.z0 + 60], [END.x0 + 6 + me, END.x1 - 6 - me, END.z0 + 3 + me, END.z1 - 6 - me]];
    /** How much room there is: how far (x, z) is from the nearest wall, rail or water's edge that a student's middle keeps to (0 and up: they can stand there). */
    const space = (x, z) => { let m = Math.min(24, Math.max(SHORE - landD(x, z), -boxD(PLANKS[0], x, z), -boxD(PLANKS[1], x, z))); for (const q of by(x, z)) m = Math.min(m, q.d(x, z) - me); return m; }, ok = (x, z, s = 0.3) => space(x, z) >= -s;

    /** Out of whatever p is in, and onto the ground. False if there is no place right there. */
    function settle(p) {
        for (let i = 0; i < 8; i++) {
            if (ok(p.x, p.z, 0.05)) return true;
            for (const q of by(p.x, p.z)) { const d = q.d(p.x, p.z) - me; if (d < 0) { const a = q.d(p.x + 0.5, p.z) - q.d(p.x - 0.5, p.z), b = q.d(p.x, p.z + 0.5) - q.d(p.x, p.z - 0.5), l = Math.hypot(a, b) || 1; p.x -= (a / l) * (d - 0.02); p.z -= (b / l) * (d - 0.02); } }
            const w = landD(p.x, p.z) - SHORE; if (w > 0 && PLANKS.every((b) => boxD(b, p.x, p.z) > 0)) {   // off the edge: back to the nearest of the beach and the pier
                const a = landD(p.x + 1, p.z) - landD(p.x - 1, p.z), b = landD(p.x, p.z + 1) - landD(p.x, p.z - 1), l = Math.hypot(a, b) || 1; let best = [p.x - (a / l) * (w + 0.1), p.z - (b / l) * (w + 0.1)], bd = w; for (const q of PLANKS) { const x = clamp(p.x, q[0], q[1]), z = clamp(p.z, q[2], q[3]), d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; best = [x, z]; } } [p.x, p.z] = best;
            }
        }
        return ok(p.x, p.z);
    }
    function slide(p, dx, dz) { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 6)); for (let i = 0; i < n; i++) { const x = p.x, z = p.z; p.x += dx / n; p.z += dz / n; if (!settle(p) || Math.hypot(p.x - x, p.z - z) > 22) { p.x = x; p.z = z; break; } } return p; }

    /* ---------- the way round things: a net of places S apart, those that can be walked to from the landing, and the shortest walk over it, pulled tight ---------- */
    const S = 20, X0 = -1660, Z0 = -1263, NX = 167, NZ = 149, at = (i) => [X0 + (i % NX) * S, Z0 + Math.floor(i / NX) * S], AIR = 12; let net = null;
    const clear = (a, b, air = 0) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let u = 0; ;) { const k = l ? Math.min(1, u / l) : 1, m = space(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); if (m < air - 0.6) return false; if (k >= 1) return true; u += Math.max(4, m * 0.8); } };   // a long step where there is a lot of room
    function open() {   // 0: no, 1: only just, 2: with room to spare
        if (net) return net; const N = Uint8Array.from({ length: NX * NZ }, (_, i) => { const m = space(...at(i)); return m < 0 ? 0 : m < AIR ? 1 : 2; }), seen = new Uint8Array(N.length), [ax, , az] = on("fair", ASHORE.x, 0, ASHORE.z), q = []; let b = -1, bd = Infinity; for (let i = 0; i < N.length; i++) if (N[i]) { const [x, z] = at(i), d = Math.hypot(x - ax, z - az); if (d < bd) { bd = d; b = i; } }
        q.push(b); seen[b] = 1; while (q.length) { const i = q.pop(), x = i % NX, z = Math.floor(i / NX); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (z + dz) * NX + x + dx; if (x + dx < 0 || x + dx >= NX || z + dz < 0 || z + dz >= NZ || seen[j] || !N[j]) continue; seen[j] = 1; q.push(j); } } for (let i = 0; i < N.length; i++) if (!seen[i]) N[i] = 0; return (net = N);
    }
    /** The nearest place of the net, one that can be walked to in a straight line first. */
    function near(x, z) { const N = open(), l = []; let b = -1, bd = Infinity; for (let i = 0; i < N.length; i++) if (N[i]) { const [a, c] = at(i), d = Math.hypot(a - x, c - z); if (d < bd) { bd = d; b = i; } if (d < S * 2.3) l.push([d, i]); } l.sort((p, q) => p[0] - q[0]); for (const [, i] of l) if (clear([x, z], at(i))) return i; return b; }
    /** Out of a corner the net doesn't reach into (behind the booths there are a few): short steps every way from there, till a place of the net is straight ahead. -> [the steps, that place], or null */
    function out(x, z) {
        const N = open(), T = 6, seen = new Map([["0,0", ""]]), q = [[0, 0]], xy = ([i, j]) => [x + i * T, z + j * T], by = ([i, j]) => i + "," + j;
        const ahead = (p) => { const i0 = Math.floor((p[0] - X0) / S), j0 = Math.floor((p[1] - Z0) / S); for (let k = 0; k < 4; k++) { const i = i0 + (k & 1), j = j0 + (k >> 1), g = j * NX + i; if (i >= 0 && j >= 0 && i < NX && j < NZ && N[g] && clear(p, at(g))) return g; } return -1; };
        for (let n = 0; n < q.length && n < 6000; n++) {
            const g = ahead(xy(q[n])), p = xy(q[n]); if (g >= 0) { const l = []; for (let c = by(q[n]); c; c = seen.get(c)) l.push(xy(c.split(",").map(Number))); return [l.reverse(), g]; }
            for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = [q[n][0] + a, q[n][1] + b], k = by(c); if (seen.has(k) || !clear(p, xy(c))) continue; seen.set(k, by(q[n])); q.push(c); }
        }
        for (let r = 12; r < 90; r += 12) for (let k = 0; k < 16; k++) { const p = slide({ x, z }, r * Math.sin((k * Math.PI) / 8), r * Math.cos((k * Math.PI) / 8)), g = ahead([p.x, p.z]); if (g >= 0) return [[[p.x, p.z]], g]; }   // wedged between two things: out the way they got in, along one of them
        return null;
    }
    function stand(x, z) { const p = { x, z }; if (settle(p)) { const N = open(), i = near(p.x, p.z), [a, b] = at(i); if (N[i] && Math.hypot(a - p.x, b - p.z) < S * 2.3 && clear([p.x, p.z], [a, b])) return { ...p, d: Math.hypot(p.x - x, p.z - z) }; } const [a, b] = at(near(x, z)); return { x: a, z: b, d: Math.hypot(a - x, b - z) }; }
    function way(ax, az, bx, bz) {
        const a = [ax, az], e = stand(bx, bz), b = [e.x, e.z]; if (clear(a, b, 4)) return [b]; const N = open(); let from = near(ax, az), first = []; if (!clear(a, at(from))) { const o = out(ax, az); if (o) [first, from] = o; } const to = near(...b), G = new Float32Array(N.length).fill(Infinity), up = new Int32Array(N.length).fill(-1), [tx, tz] = at(to), heap = [[0, from]]; G[from] = 0;
        const push = (v) => { let i = heap.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
        while (heap.length) { const [, i] = pop(); if (i === to) break; const cx = i % NX, cz = Math.floor(i / NX); for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= NX || z >= NZ) continue; const j = z * NX + x; if (!N[j] || (dx && dz && !(N[cz * NX + x] && N[z * NX + cx]))) continue; const g = G[i] + S * (dx && dz ? Math.SQRT2 : 1) * (N[j] > 1 ? 1 : 1.7); if (g < G[j] - 1e-3) { G[j] = g; up[j] = i; const [x2, z2] = at(j); push([g + Math.hypot(x2 - tx, z2 - tz), j]); } } }
        const l = [b]; for (let i = to; i >= 0; i = up[i]) l.push(at(i)); l.push(...first.reverse(), a); l.reverse(); const pts = []; for (let i = 0; i < l.length - 1;) { let j = l.length - 1; while (j > i + 1 && !clear(l[i], l[j], 8)) j--; pts.push(l[j]); i = j; } return pts;
    }

    const HIGH = [...BOXES.filter((b) => b[4]), ...ROUNDS.filter((r) => r[3]).map(([x, z, r]) => [x, z, r])], IN = 10;
    /** A straight look back from the student: where it would go into something tall. */
    function back(x, z, sx, sz, far) {
        let d = far; for (const h of HIGH) {
            if (h.length > 3) { let a = -Infinity, b = Infinity; for (const [p, s, lo, hi] of [[x, sx, h[0] - IN, h[1] + IN], [z, sz, h[2] - IN, h[3] + IN]]) { if (Math.abs(s) < 1e-6) { if (p < lo || p > hi) a = Infinity; continue; } const u = (lo - p) / s, v = (hi - p) / s; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } if (a > 0 && a < b) d = Math.min(d, a); }
            else { const ox = x - h[0], oz = z - h[1], q = ox * sx + oz * sz, r = h[2] + IN, c = q * q - (ox * ox + oz * oz) + r * r; if (c > 0) { const u = -q - Math.sqrt(c); if (u > 0) d = Math.min(d, u); } }
        } return d;
    }
    return { ok, space, slide, stand, way, clear, back, net: { at, open, S } };
}
