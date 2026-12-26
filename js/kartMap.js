/* ==========================================
   Anchor Board — kart country, the big land behind the carnival games at Fairwinds (Dec 26 2026, QUEUE 404). Eddie: "I want the go karts to be great ... Racing games free play games"
   and "It can have a larger space to itself behind all the caravel games". This file is the land itself, as numbers only: no picture, no page, so the driving (js/kartCore.js), the races
   (js/kartRace.js), the free drive (js/kartRoam.js) and the 3D (js/kartLand3d.js) all stand on the very same ground, and node can test it.

   Units as everywhere in the hub's 3D: a student stands 97 tall, 62 to a meter. x east, z south (toward the fair), y up. 0, 0 is the middle of the land. yaw: 0 looks along +z, atan2(dx, dz).
     LAND                the block of land; shore(x, z): how far from the shore, under 0 on land; SEA: how high the water lies
     FAIR                where the fair's own map (js/fairPlan.js) sits: a fair place (x, z) is (x + FAIR.x, z + FAIR.z) here
     ROADS               every road by id: three loops to race on (harbor, pine, kettle) and five links between them
       road { id, name, kind ("asphalt"|"dirt"), closed, half (half its width), len, n, at(s) -> [x, z], dir(s) -> [dx, dz], y(s) (the middle's height), bank(s) (its lean: height for each unit to the left),
              curv(s) (1 / the bend's radius; above 0: to the left), place(s, a, up) -> [x, y, z] a units LEFT of the middle, wrap(s), near(x, z, s0) -> { s, a, d }, find(x, z) -> s,
              gaps, decks, tubes, rails ([s0, s1, side]) }     s: units along it from its start line, in driving direction
     PADS, PAD           the boost pads on the roads and how big one is
     open()              makes the land once (about a fifth of a second) and gives back the world:
       ground(x, z)      the land's own height there (hills, beaches, cuttings; not bridges)
       surface(x, z, y, out) -> out { y, nx, ny, nz, kind, road, s, a, wall }: what a kart at height y stands on there. kind: a name in KINDS
       cut(x, z)         true where the land has no ground of its own (a tunnel's mouth): leave those triangles out
       solids.add(q), solids.hit(x, z, y, r)   what can't be driven through
       decks             more to drive on (ramps, piers): { x, z, r, at(x, z) -> height or null, kind }
       roadsNear(x, z)   the roads close by, nearest first: [{ road, s, a, d (from its edge, under 0 on it) }]
       H, NX, NZ, CELL, X0, Z0   the height grid itself, for drawing the very ground they drive on
   PLACES                the named parts of the land, for the map and the signs.
========================================== */
const TAU = Math.PI * 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, u) => a + (b - a) * u, smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
export const U = 62, SEA = -60;
export const LAND = { x: 0, z: 0, hx: 12000, hz: 10000, r: 4200 };
export const FAIR = { x: 0, z: 11100 };
/** What each kind of ground does: top (a share of top speed), grip, rough (how much it shakes), loud. A boost runs over all of them at full speed. */
export const KINDS = {
    asphalt: { top: 1, grip: 1, rough: 0 }, dirt: { top: 0.975, grip: 0.84, rough: 0.25 }, wood: { top: 1, grip: 0.95, rough: 0.35 }, stone: { top: 0.98, grip: 0.95, rough: 0.2 }, curb: { top: 0.99, grip: 0.95, rough: 0.7 },
    grass: { top: 0.76, grip: 0.8, rough: 0.45 }, sand: { top: 0.7, grip: 0.66, rough: 0.3 }, rock: { top: 0.72, grip: 0.85, rough: 0.8 }, shallow: { top: 0.55, grip: 0.7, rough: 0.2 }, deep: { top: 0.3, grip: 0.4, rough: 0 },
};
export const PLACES = [
    { id: "paddock", t: "The Paddock", x: -300, z: 8500, r: 1500 }, { id: "beach", t: "Long Beach", x: 9700, z: 5200, r: 1900 }, { id: "yard", t: "The Boatyard", x: 7300, z: 2500, r: 1700 }, { id: "pitch", t: "Big Ball Field", x: 200, z: 5350, r: 1600 },
    { id: "windmill", t: "Windmill Point", x: 8300, z: -6500, r: 2100 }, { id: "kettle", t: "The Kettle", x: -2500, z: -4200, r: 1700 }, { id: "woods", t: "Pine Ridge", x: -9000, z: 700, r: 2600 }, { id: "cove", t: "Lantern Cove", x: 3300, z: -7900, r: 1500 },
];

/* ---------- the shape of the land ---------- */
/** Bays: [x, z, how wide, x2, z2]: water cut into the land along a line. */
const BAYS = [[12600, 900, 620, 9300, 1500], [4200, -10800, 1500, 3500, -9700], [-12600, -1800, 900, -11500, -1900]];
const seg = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a - dx * t, z - b - dz * t); };
export function shore(x, z) {
    const qx = Math.abs(x - LAND.x) - (LAND.hx - LAND.r), qz = Math.abs(z - LAND.z) - (LAND.hz - LAND.r); let d = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - LAND.r;
    d += 130 * Math.sin(x * 0.00093 + z * 0.0007) + 90 * Math.sin(x * 0.0021 - z * 0.0018 + 1.3) + 34 * Math.sin(x * 0.0061 + z * 0.0052);
    for (const [a, b, w, c, e] of BAYS) { const k = w - seg(x, z, a, b, c, e), h = clamp(0.5 + (0.5 * (k - d)) / 260, 0, 1); d = mix(d, k, h) + 260 * h * (1 - h); }   // a soft join, so the mouth of a bay has no corners
    // the neck to the fair: a wide causeway in the south
    const neck = Math.max(Math.abs(x) - 1750, 8800 - z); return z > 8800 ? Math.min(d, neck) : d;
}
/** Bumpy, but the same every time: 0 to 1. */
const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const bumps = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(x - i), v = smooth(z - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
export const KETTLE = { x: -2500, z: -4200, r: 4500, h: 2250, rim: 1120, deep: 430 }, POINT = { x: 8300, z: -6500, r: 2300, h: 880 };
/** The hills before any road is cut into them. */
function hills(x, z) {
    let y = 40 + 95 * bumps(x / 2100 + 7, z / 2100 + 3) + 34 * bumps(x / 760, z / 760);
    { const r = Math.hypot(x - KETTLE.x, z - KETTLE.z) * (1 + 0.05 * Math.sin(Math.atan2(x - KETTLE.x, z - KETTLE.z) * 3 + 1)), u = r / KETTLE.r; if (u < 1) y += KETTLE.h * (1 - u * u) ** 2; if (r < KETTLE.rim) y -= KETTLE.deep * (1 - (r / KETTLE.rim) ** 2) ** 2 + 0; }
    { const r = Math.hypot(x - POINT.x, z - POINT.z); y += POINT.h * (1 - smooth((r - 1100) / (POINT.r - 700))); }
    { const u = Math.abs(x + 9300 + 500 * Math.sin(z * 0.0006)) / 2600, v = 1 - smooth((Math.abs(z - 700) - 3300) / 2300); if (u < 1) y += 640 * (1 - u * u) ** 2 * v * (0.75 + 0.5 * bumps(x / 1300, z / 1300)); }
    { const u = Math.hypot((x - 9800) / 1500, (z - 4900) / 2600); if (u < 1) y += (1 - u * u) * (46 * Math.sin(x * 0.0052 + z * 0.0021) + 20); }   // dunes
    const calm = Math.max(1 - smooth((Math.hypot(x / 1.6, z - 8000) - 1300) / 1200), 1 - smooth((Math.hypot((x - 200) / 1.45, z - 5350) - 800) / 700), 1 - smooth((Math.hypot(x - 7300, z - 2500) - 1250) / 700)); return mix(y, 62, calm);   // level ground: the paddock, the field, the boatyard
}
/** How steep the shore is there: 0 a beach, 1 a cliff. */
export const cliff = (x, z) => Math.max(1 - smooth((Math.hypot(x - 8800, z + 7000) - 2600) / 1500), 0.8 * (1 - smooth((Math.hypot(x + 10800, z + 2600) - 2400) / 1500)), 0.7 * (1 - smooth((Math.hypot(x + 2600, z + 9400) - 2600) / 1600)));
/** The lagoon in the middle: how deep into it a place is, 0 to 1. */
export const LAGOON = { x: 3250, z: 1150, rx: 900, rz: 700 };
const lagoon = (x, z) => { const a = Math.atan2(z - LAGOON.z, x - LAGOON.x), d = Math.hypot((x - LAGOON.x) / LAGOON.rx, (z - LAGOON.z) / LAGOON.rz) / (1 + 0.1 * Math.sin(a * 2 + 0.8) + 0.06 * Math.sin(a * 3)); return 1 - smooth((d - 0.62) / 0.7); };
export function wild(x, z) { const y = dry(x, z), k = Math.abs(x - LAGOON.x) < 1700 && Math.abs(z - LAGOON.z) < 1400 ? lagoon(x, z) : 0; return k ? mix(y, SEA - 90, k) : y; }
function dry(x, z) {
    const d = shore(x, z), c = cliff(x, z), wide = mix(1500, 210, c); if (d > 700) return SEA - 260; const y = hills(x, z), low = mix(26, y, smooth((-d - 120) / wide));
    if (d < -40) return mix(-34 + 34 * smooth((-d - 40) / 180) + 20, low, smooth((-d - 90) / 240)); return mix(-14, SEA - 260, smooth((d + 40) / mix(760, 200, c)));
}

/* ---------- roads: closed or open curves (a smooth spline that passes near its points, so its bends ease in and out) ---------- */
const STEP = 40;
function curve(P, closed) {
    const n = P.length, spans = closed ? n : n - 1, N = spans * 60, at = (i) => (closed ? P[((i % n) + n) % n] : i < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : i >= n ? [2 * P[n - 1][0] - P[n - 2][0], 2 * P[n - 1][1] - P[n - 2][1]] : P[i]), Q = [], S = [0];
    for (let i = 0; i <= N; i++) { const u = (i / N) * spans, k = Math.min(spans - 1, Math.floor(u)), f = u - k, w = [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6]; Q.push([0, 1].map((q) => w.reduce((m, x, j) => m + x * at(k - 1 + j)[q], 0))); if (i) S.push(S[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); }
    const L = S[N], m = Math.round(L / STEP), X = new Float64Array(m + 1), Z = new Float64Array(m + 1); for (let i = 0, k = 0; i <= m; i++) { const s = (i / m) * L; while (k < N - 1 && S[k + 1] < s) k++; const f = (s - S[k]) / (S[k + 1] - S[k] || 1); X[i] = mix(Q[k][0], Q[k + 1][0], f); Z[i] = mix(Q[k][1], Q[k + 1][1], f); }
    return { L, m, X, Z };
}
/** wide: half its width. start: the start line lies nearest this place. */
const SHAPES = {
    harbor: { name: "Harbor Loop", kind: "asphalt", wide: 340, start: [900, 7800], pts: [[-3300, 7650], [-1300, 7800], [1400, 7800], [4200, 7800], [6900, 7560], [9050, 6500], [9650, 4700], [9700, 2900], [9900, 1100], [9500, -900], [7900, -1750], [6050, -1250], [5150, 150], [5350, 1750], [5000, 3500], [3300, 4150], [2350, 2900], [900, 1950], [-1050, 2300], [-1850, 3750], [-2500, 5200], [-4150, 5750], [-4650, 6900]] },
    pine: { name: "Pine Run", kind: "dirt", wide: 300, start: [-6900, 7250], pts: [[-5700, 6500], [-6600, 7300], [-8300, 7150], [-9800, 6150], [-10050, 4500], [-9000, 3100], [-8350, 1800], [-8900, 350], [-9750, -800], [-9950, -2100], [-9950, -3300], [-9950, -4500], [-9750, -5700], [-8700, -6600], [-7400, -6200], [-6900, -5000], [-6350, -3950], [-5000, -3650], [-2500, -3500], [0, -3250], [1700, -2900], [2750, -2000], [2550, -600], [1300, 150], [0, 250], [-1300, 250], [-2600, 400], [-3700, 1050], [-4150, 2200], [-5150, 3000], [-5700, 4100], [-5700, 5300]] },
    kettle: { name: "Kettle Climb", kind: "asphalt", wide: 310, start: [7100, -7650], pts: [[9900, -6900], [8900, -7900], [7000, -7750], [5000, -7300], [3200, -6700], [1500, -7400], [-500, -7800], [-2700, -7500], [-4500, -6500], [-5150, -4900], [-4900, -3100], [-3700, -1900], [-1900, -1650], [-350, -2500], [100, -4100], [-450, -5700], [-1950, -6200], [-3350, -5600], [-3650, -4350], [-2700, -3700], [-1500, -4000], [-300, -4260], [900, -4490], [2100, -4740], [3300, -5020], [4550, -4900], [5500, -4100], [6600, -3750], [7900, -4300], [9500, -4700], [10300, -5600]] },
    linkWest: { name: "Orchard Lane", kind: "dirt", wide: 210, link: ["harbor", "pine"], pts: [[-2560, 5000], [-3300, 4500], [-4400, 4300], [-5650, 4250]] },
    linkMid: { name: "Mill Lane", kind: "dirt", wide: 210, link: ["pine", "harbor"], pts: [[2650, -1100], [3500, -900], [4400, -300], [5170, 700]] },
    linkEast: { name: "Point Road", kind: "asphalt", wide: 240, link: ["harbor", "kettle"], pts: [[7900, -1680], [7500, -2300], [7000, -2900], [6600, -3560]] },
    linkHill: { name: "Tunnel Road", kind: "dirt", wide: 210, link: ["pine", "kettle"], pts: [[1500, -2980], [2100, -3400], [2700, -3900], [2950, -4470]] },
    linkNorth: { name: "Ranger Road", kind: "dirt", wide: 210, link: ["pine", "kettle"], pts: [[-8300, -6430], [-7200, -7300], [-5700, -7400], [-4300, -6630]] },
};
function road(id, q) {
    const closed = !q.link, { L, m, X, Z } = curve(q.pts, closed); let first = 0; if (q.start) { let d = 1e18; for (let i = 0; i < m; i++) { const e = (X[i] - q.start[0]) ** 2 + (Z[i] - q.start[1]) ** 2; if (e < d) { d = e; first = i; } } }
    const step = L / m, n = closed ? m : m + 1, x = new Float64Array(n), z = new Float64Array(n), y = new Float64Array(n), k = new Float64Array(n), b = new Float64Array(n), tx = new Float64Array(n), tz = new Float64Array(n);
    for (let i = 0; i < n; i++) { const j = closed ? (i + first) % m : i; x[i] = X[j]; z[i] = Z[j]; }
    const ix = closed ? (i) => ((i % n) + n) % n : (i) => clamp(i, 0, n - 1);
    for (let i = 0; i < n; i++) { const a = ix(i - 1), c = ix(i + 1), l = Math.hypot(x[c] - x[a], z[c] - z[a]); tx[i] = (x[c] - x[a]) / l; tz[i] = (z[c] - z[a]) / l; }
    for (let i = 0; i < n; i++) { const a = ix(i - 4), c = ix(i + 4); k[i] = Math.asin(clamp(tz[a] * tx[c] - tx[a] * tz[c], -1, 1)) / (step * 8); }   // above 0: to the left
    const wrap = closed ? (s) => ((s % L) + L) % L : (s) => clamp(s, 0, L), read = (A) => (s) => { const v = wrap(s) / step, i = Math.floor(v), f = v - i; return A[ix(i)] + (A[ix(i + 1)] - A[ix(i)]) * f; };
    const me = { id, name: q.name, kind: q.kind, closed, half: q.wide, len: L, n, step, X: x, Z: z, Y: y, TX: tx, TZ: tz, B: b, link: q.link || null, gaps: [], decks: [], tubes: [], rails: [], wrap, y: read(y), bank: read(b), curv: read(k) };
    const px = read(x), pz = read(z), dx = read(tx), dz = read(tz); me.at = (s) => [px(s), pz(s)]; me.dir = (s) => { const a = dx(s), c = dz(s), l = Math.hypot(a, c) || 1; return [a / l, c / l]; };
    me.place = (s, a = 0, up = 0) => { const d = me.dir(s); return [px(s) + d[1] * a, me.y(s) + me.bank(s) * a + up, pz(s) - d[0] * a]; };
    /** The nearest place on it, looked for near s0 (or everywhere): s along it, a to the left, d from its edge (under 0: on it). */
    me.near = (X1, Z1, s0) => {
        let i0 = 0, best = 1e18; if (s0 == null) { for (let i = 0; i < n; i += 4) { const e = (x[i] - X1) ** 2 + (z[i] - Z1) ** 2; if (e < best) { best = e; i0 = i; } } } else i0 = Math.round(s0 / step);
        best = 1e18; let bi = i0; for (let tries = 0; tries < 12; tries++) { let bj = 0; for (let j = -8; j <= 8; j++) { const i = ix(i0 + j), e = (x[i] - X1) ** 2 + (z[i] - Z1) ** 2; if (e < best) { best = e; bi = i; bj = j; } } if (Math.abs(bj) < 7) break; i0 = bi; }
        const ox = X1 - x[bi], oz = Z1 - z[bi], along = clamp(ox * tx[bi] + oz * tz[bi], -step, step), s = wrap(bi * step + along), p = me.at(s), d = me.dir(s), a = (X1 - p[0]) * d[1] - (Z1 - p[1]) * d[0]; return { s, a, d: Math.abs(a) - me.half };
    };
    me.find = (X1, Z1) => me.near(X1, Z1).s; me.gap = (s0, s1) => { const g = s1 - s0; return closed ? ((g % L) + L * 1.5) % L - L / 2 : g; };
    me.within = (list, s) => list.some(([a, c]) => (a <= c ? s >= a && s <= c : s >= a || s <= c)); return me;
}
export const ROADS = {}; for (const [id, q] of Object.entries(SHAPES)) { if (q.link) q.link.forEach((to, i) => { const r = ROADS[to], k = i ? q.pts.length - 1 : 0; q.pts[k] = r.at(r.find(...q.pts[k])); }); ROADS[id] = road(id, q); }
export const LOOPS = ["harbor", "pine", "kettle"], LINKS = Object.keys(ROADS).filter((k) => ROADS[k].link);
/** The parts of a road that aren't laid on the ground, by the places they start and end near. */
const { harbor, pine, kettle } = ROADS;
/** Humps: crests the karts fly off. [road, near this place, how high, how long up, how long down] */
const HUMPS = [[harbor, [5230, 1450], 115, 620, 700], [pine, [-9950, -2700], 170, 620, 760], [pine, [350, 240], 150, 600, 760], [pine, [-5700, 4650], 70, 420, 520], [kettle, [5750, -7510], 190, 640, 900], [kettle, [7750, -4180], 130, 600, 800]];
export const LEAP = { from: [-1330, -4040], to: [460, -4400], up: 0.16 };   // the big jump off the Kettle's rim, over their own road

/** Boost pads: { road, s, a (left of the middle) }, found from the places named here: [road, near this place, how far left]. Half of one is PAD[0] wide and PAD[1] long. */
export const PAD = [92, 105], PADS = [["harbor", [3600, 7800], 0], ["harbor", [9720, 3900], 170], ["harbor", [9720, 3300], -170], ["harbor", [-900, 2300], 0], ["pine", [-9950, -1500], 0], ["pine", [-3600, -3560], -150], ["pine", [-1200, -3400], 150], ["pine", [1500, 180], 0], ["kettle", [200, -7700], 150], ["kettle", [-250, -2450], -160], ["kettle", [-2900, -3700], 0], ["kettle", [6300, -3850], 0]].map(([id, at, a]) => ({ road: ROADS[id], s: ROADS[id].find(...at), a }));

/** Steady grades: from near here to near there the road climbs (or drops) evenly, whatever the hill does; the two numbers are its heights there, if not the ground's. */
const GRADES = [["kettle", [1500, -7400], [-4950, -3300], 95, 940], ["kettle", [-4950, -3300], [-250, -2800], 940, 1080], ["kettle", [-250, -2800], [-1500, -3990], 1080, 2060], ["kettle", [250, -4360], [2650, -4870], 1330, 150], ["pine", [-9900, 5500], [-8350, 1800]], ["pine", [-8350, 1800], [-9850, -1500]], ["pine", [-9950, -4300], [-6350, -3950], 480, 150], ["pine", [-6350, -3950], [1700, -2900], 150, 130]];

let world = null;
export function open() {
    if (world) return world;
    const blur = (r, A, w) => { const n = r.n, k = Math.max(1, Math.round(w / r.step)), o = new Float64Array(n), ix = r.closed ? (i) => ((i % n) + n) % n : (i) => clamp(i, 0, n - 1); let sum = 0; for (let j = -k; j <= k; j++) sum += A[ix(j)]; for (let i = 0; i < n; i++) { o[i] = sum / (2 * k + 1); sum += A[ix(i + k + 1)] - A[ix(i - k)]; } return o; };
    // the harbor road crosses the inlet on a bridge; the pine road goes through the Kettle in a tunnel; the climb leaps off the rim
    { const a = harbor.find(9800, 2350), c = harbor.find(9760, 150); harbor.decks.push([a, c]); } { const a = pine.find(-5650, -3740), c = pine.find(650, -3160); pine.tubes.push([a, c]); }
    { const a = kettle.find(...LEAP.from), c = kettle.find(...LEAP.to); kettle.gaps.push([a, c]); }
    const loop = (r, floor) => {
        const { n } = r; let y = new Float64Array(n); for (let i = 0; i < n; i++) y[i] = Math.max(30, floor(r.X[i], r.Z[i]));
        for (const [a, c] of [...r.decks, ...r.tubes]) { const i0 = Math.round(a / r.step), m = Math.round(r.wrap(c - a) / r.step), y0 = y[i0 % n], y1 = y[(i0 + m) % n]; for (let j = 0; j <= m; j++) y[(i0 + j) % n] = mix(y0, y1, smooth(j / m)) + (r.decks.length ? 70 * Math.sin((Math.PI * j) / m) : 0); }
        for (const [, a, c, h0, h1] of GRADES.filter((g) => g[0] === r.id)) { const s0 = r.find(...a), s1 = r.find(...c), i0 = Math.round(s0 / r.step), m = Math.round(r.wrap(s1 - s0) / r.step), y0 = h0 || y[i0 % n], y1 = h1 || y[(i0 + m) % n]; for (let j = 0; j <= m; j++) y[(i0 + j) % n] = mix(y0, y1, j / m); }
        y = blur(r, blur(r, blur(r, y, 420), 420), 300); return y;
    };
    for (const id of LOOPS) { const r = ROADS[id], y = loop(r, wild); r.Y.set(y); }
    { // the rim: up to the lip, then nothing, then the landing on the far side
        const r = kettle, [a, c] = r.gaps[0], ia = Math.round(a / r.step), ic = Math.round(c / r.step), top = r.Y[ia] + 40, up = Math.round(520 / r.step); for (let j = 0; j <= up; j++) { const u = j / up; r.Y[ia - up + j] = mix(r.Y[ia - up + j], top, smooth(u)) + LEAP.up * 170 * u * u; } for (let i = ia + 1; i < ic; i++) r.Y[i] = mix(r.Y[ia], r.Y[ic], (i - ia) / (ic - ia));
    }
    for (const [r, at, h, up, down] of HUMPS) { const s = r.find(...at), i0 = Math.round(s / r.step), a = Math.round(up / r.step), b = Math.round(down / r.step); for (let j = -a; j <= b; j++) { const i = ((i0 + j) % r.n + r.n) % r.n, u = j < 0 ? 1 + j / a : 1 - j / b; r.Y[i] += h * (j < 0 ? u * u * (1.6 - 0.6 * u) : smooth(u)); } }
    for (const id of LOOPS) { const r = ROADS[id], k = new Float64Array(r.n); for (let i = 0; i < r.n; i++) k[i] = clamp(-r.curv(i * r.step) * 190, -0.17, 0.17); r.B.set(blur(r, blur(r, k, 320), 320)); for (const [a, c] of r.gaps) { const m = Math.round(r.wrap(c - a) / r.step), i0 = Math.round(a / r.step); for (let j = -14; j <= m + 14; j++) { const q = Math.min(1, Math.min(Math.abs(j), Math.abs(j - m)) / 14); if (j < 0 || j > m) r.B[((i0 + j) % r.n + r.n) % r.n] *= q; else r.B[(i0 + j) % r.n] = 0; } } }
    // the links: laid on the ground, their two ends at the height of the roads they meet
    for (const id of LINKS) { const r = ROADS[id], y = new Float64Array(r.n), ends = [[r.link[0], 0], [r.link[1], r.n - 1]].map(([k, i]) => { const q = ROADS[k], h = q.near(r.X[i], r.Z[i]); return [i, q.y(h.s) + q.bank(h.s) * h.a]; }); for (let i = 0; i < r.n; i++) { y[i] = mix(ends[0][1], ends[1][1], smooth(i / (r.n - 1))); for (const k of r.link) { const q = ROADS[k], h = q.near(r.X[i], r.Z[i]); if (h.d < 500 && (k === r.link[0]) === i < r.n / 2) {
            const lies = (e) => { const [dx, dz] = r.dir(i * r.step), f = q.near(r.X[i] + dz * e, r.Z[i] - dx * e, h.s); return q.y(f.s) + q.bank(f.s) * clamp(f.a, -q.half - 34, q.half + 34); }, w = smooth((h.d - 60) / 440); y[i] = mix(lies(0), y[i], w); r.B[i] = ((lies(150) - lies(-150)) / 300) * (1 - w);
        } } } r.Y.set(y); }   // near a loop it lies just as the loop does, lean and climb too: no step where they meet

    /* ---------- which roads are near each place: the four nearest strands (a strand: 5,000 units of one road, so a road that comes back over itself is there twice), on a grid ---------- */
    const CELL = 125, X0 = -LAND.hx - 1500, Z0 = -LAND.hz - 1500, NX = Math.round((LAND.hx * 2 + 3000) / CELL) + 1, NZ = Math.round((LAND.hz * 2 + 4500) / CELL) + 1, all = Object.values(ROADS), REACH = 1500, K = 4, strands = [];
    const Rn = new Int16Array(NX * NZ * K).fill(-1), Rs = new Float32Array(NX * NZ * K), Rd = new Float32Array(NX * NZ * K).fill(1e9);
    /** Which part of a road it is at s: 0 laid on the ground, 1 on a bridge, 2 in a tunnel, 3 nothing there (a leap). */
    const part = (r, s) => (r.gaps.length && r.within(r.gaps, s) ? 3 : r.decks.length && r.within(r.decks, s) ? 1 : r.tubes.length && r.within(r.tubes, s) ? 2 : 0);
    const reach = Math.ceil(REACH / CELL); for (const r of all) for (let i = 0, id = -1, last = -1; i < r.n; i += 2) {
        const s = i * r.step, own = Math.floor(s / 5000); if (own !== last) { last = own; id = strands.push(r) - 1; } if (part(r, s) === 3) continue; const ci = Math.round((r.X[i] - X0) / CELL), cj = Math.round((r.Z[i] - Z0) / CELL);
        for (let b = Math.max(0, cj - reach); b <= Math.min(NZ - 1, cj + reach); b++) for (let a = Math.max(0, ci - reach); a <= Math.min(NX - 1, ci + reach); a++) {
            const d = Math.hypot(X0 + a * CELL - r.X[i], Z0 + b * CELL - r.Z[i]) - r.half; if (d > REACH - r.half) continue; const k = (b * NX + a) * K; let j = 0; while (j < K && Rn[k + j] !== id && Rn[k + j] >= 0) j++;
            if (j === K) { j = 0; for (let q = 1; q < K; q++) if (Rd[k + q] > Rd[k + j]) j = q; } if (Rn[k + j] === id ? d < Rd[k + j] : Rn[k + j] < 0 || d < Rd[k + j]) { Rn[k + j] = id; Rs[k + j] = s; Rd[k + j] = d; }
        }
    }
    const nearAt = (x, z) => { const a = clamp(Math.round((x - X0) / CELL), 0, NX - 1), b = clamp(Math.round((z - Z0) / CELL), 0, NZ - 1); return (b * NX + a) * K; };
    /** The roads close by, the nearest first, each place on them once. */
    function roadsNear(x, z) { const k = nearAt(x, z), out = []; for (let j = 0; j < K; j++) if (Rn[k + j] >= 0) { const r = strands[Rn[k + j]], q = r.near(x, z, Rs[k + j]); if (!out.some((o) => o.road === r && Math.abs(r.gap(o.s, q.s)) < 400)) out.push({ road: r, s: q.s, a: q.a, d: q.d }); } return out.sort((a, b) => a.d - b.d); }

    /* ---------- the ground: the hills with the roads cut into them ---------- */
    const H = new Float32Array(NX * NZ), DROP = 9;
    /** 0 at a tunnel's mouth to 1 well away from it: the cutting that leads there narrows toward it. */
    const mouthNear = (r, s) => (r.tubes.length ? smooth((Math.min(...r.tubes.flat().map((q) => Math.abs(r.gap(q, s)))) - 120) / 1500) : 1);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
        const x = X0 + i * CELL, z = Z0 + j * CELL; let y = wild(x, z); const l = roadsNear(x, z).filter((n) => { const p = part(n.road, n.s); if (p === 3) { const [[a, c]] = n.road.gaps, e = Math.abs(n.road.gap(n.s, c)), f = Math.abs(n.road.gap(a, n.s)); n.fade = Math.min(e / 1000, f / 220); n.s = e / 1000 < f / 220 ? c : a; return n.fade < 1; } return !p; });
        for (let q = l.length - 1; q >= 0; q--) { const n = l[q], r = n.road, h = r.y(n.s) + r.bank(n.s) * clamp(n.a, -r.half - 60, r.half + 60) - DROP, by = mouthNear(r, n.s), far = mix(130, clamp(260 + Math.abs(y - h) * 1.25, 300, 1100), by), w = Math.max(smooth((n.d - 90) / far), n.fade ? smooth(n.fade) : 0); y = mix(h, y, w); }
        H[j * NX + i] = y;
    }
    /** The land's height: the very triangles that are drawn (each square is cut from its low corner to its high one). */
    function ground(x, z) { const u = clamp((x - X0) / CELL, 0, NX - 1.001), v = clamp((z - Z0) / CELL, 0, NZ - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * NX + i, a = H[k], b = H[k + 1], c = H[k + NX], d = H[k + NX + 1]; return f > g ? a + (b - a) * f + (d - b) * g : a + (c - a) * g + (d - c) * f; }

    /* ---------- tunnels: their mouths ---------- */
    const mouths = []; for (const r of all) for (const [a, c] of r.tubes) for (const [s, out] of [[a, -1], [c, 1]]) { const p = r.at(s), d = r.dir(s); mouths.push({ road: r, s, x: p[0], z: p[1], y: r.y(s), dx: d[0] * out, dz: d[1] * out, half: r.half + 40, high: 520 }); }
    const cut = (x, z) => mouths.some((m) => { const ox = x - m.x, oz = z - m.z, along = ox * m.dx + oz * m.dz, side = Math.abs(ox * m.dz - oz * m.dx); return along > -190 && along < 60 && side < m.half; });
    /** The last of the way in: the hill's edge slopes over the road here, and the road is what counts. */
    const wayIn = (x, z) => mouths.some((m) => { const ox = x - m.x, oz = z - m.z, along = ox * m.dx + oz * m.dz; return along >= 0 && along < 240 && Math.abs(ox * m.dz - oz * m.dx) < m.half; });

    /* ---------- what a kart stands on ---------- */
    const CLIMB = 46, decksOf = [];   // more ways to stand (ramps, piers), added by js/kartThings.js: { x, z, r (how far they reach), at(x, z) -> height or null, kind }
    const wetAt = (y) => (y < SEA - 46 ? "deep" : y < SEA + 6 ? "shallow" : null);
    function kindAt(x, z, y, n) { const w = wetAt(y); if (w) return w; const d = shore(x, z); if (d > -420 && cliff(x, z) < 0.5 && y < 60) return "sand"; const g = Math.hypot((x - 9800) / 1500, (z - 4900) / 2600); if (g < 0.92) return "sand"; if (n < 0.8 || Math.hypot(x - KETTLE.x, z - KETTLE.z) < 1500) return "rock"; return "grass"; }
    const near = [];
    function surface(x, z, y, out = {}) {
        let best = ground(x, z), kind = null, on = null, os = 0, oa = 0, lean = 0, rise = 0; const k = nearAt(x, z), hidden = best > y + CLIMB, up = y + CLIMB; if (hidden) best = -1e9;
        for (let j = 0; j < K; j++) {
            if (Rn[k + j] < 0 || Rd[k + j] > 200) continue; const r = strands[Rn[k + j]], q = r.near(x, z, Rs[k + j]); if (q.d > (r.link ? 0 : 34)) continue; const p = part(r, q.s); if (p === 3) continue; const h = r.y(q.s) + r.bank(q.s) * q.a, in0 = r.tubes.length && q.d < 30 && ((Math.abs(h - y) < 160 && (p === 2 || cut(x, z))) || (p !== 2 && Math.abs(h - y) < 260 && wayIn(x, z))); const joins = on && !!on.link !== !!r.link && Math.abs(h - best) < 140; if (joins && r.link) continue;   // where a link runs into a loop, the loop is what they stand on
            if (h > up || (!in0 && !joins && h < best - (p ? 0 : 60))) continue;   // in0: in a tunnel, or in its mouth: its floor, not the hill over it
            best = h; on = r; os = q.s; oa = q.a; kind = p === 1 ? "wood" : q.d > -46 && !r.link && r.kind === "asphalt" ? "curb" : r.kind; lean = r.bank(q.s); rise = (r.y(q.s + 30) - r.y(q.s - 30)) / 60;
        }
        for (const d of decksOf) { if (Math.abs(x - d.x) > d.r || Math.abs(z - d.z) > d.r) continue; const h = d.at(x, z); if (h == null || h > up || h < best) continue; best = h; kind = d.kind || "wood"; on = null; const e = 12, hx = d.at(x + e, z), hz = d.at(x, z + e); out.nx = hx == null ? 0 : (h - hx) / e; out.nz = hz == null ? 0 : (h - hz) / e; near[0] = d; }
        out.wall = hidden && best < -1e8; if (out.wall) best = ground(x, z);
        if (on) { const d = on.dir(os); out.nx = -(d[0] * rise + d[1] * lean); out.nz = -(d[1] * rise - d[0] * lean); } else if (!near[0]) { const e = 40; out.nx = (ground(x - e, z) - ground(x + e, z)) / (2 * e); out.nz = (ground(x, z - e) - ground(x, z + e)) / (2 * e); }
        near[0] = null; const l = Math.hypot(out.nx, 1, out.nz); out.nx /= l; out.nz /= l; out.ny = 1 / l; out.y = best; out.kind = kind || kindAt(x, z, best, out.ny); out.road = on; out.s = os; out.a = oa; return out;
    }
    /* ---------- what can't be driven through: round things { x, z, r, h } and boxes { x, z, yaw, w, l, h } (half its width and length), from y0 (left out: the ground) up to h above it ---------- */
    const SQ = 600, boxes = new Map(), solids = {
        n: 0, add(q) { const R = q.r || Math.hypot(q.w, q.l); if (q.y0 == null) q.y0 = ground(q.x, q.z) - 60; q.y1 = q.y0 + 60 + (q.h || 200); for (let a = Math.floor((q.x - R - 80) / SQ); a <= Math.floor((q.x + R + 80) / SQ); a++) for (let b = Math.floor((q.z - R - 80) / SQ); b <= Math.floor((q.z + R + 80) / SQ); b++) { const k = a * 4096 + b; if (!boxes.has(k)) boxes.set(k, []); boxes.get(k).push(q); } solids.n++; return q; },
        /** The deepest one a round thing r wide at (x, z), standing at y, is in: { nx, nz (the way out), depth, q } or null. */
        hit(x, z, y, r) {
            const l = boxes.get(Math.floor(x / SQ) * 4096 + Math.floor(z / SQ)); if (!l) return null; let best = null;
            for (const q of l) {
                if (q.off || y > q.y1 || y < q.y0 - 80) continue; const ox = x - q.x, oz = z - q.z; let nx, nz, depth;
                if (q.r) { const d = Math.hypot(ox, oz); depth = q.r + r - d; if (depth <= 0) continue; nx = d > 1e-3 ? ox / d : 1; nz = d > 1e-3 ? oz / d : 0; }
                else { const c = Math.cos(q.yaw || 0), n = Math.sin(q.yaw || 0), u = ox * c - oz * n, v = ox * n + oz * c, au = q.w + r - Math.abs(u), av = q.l + r - Math.abs(v); if (au <= 0 || av <= 0) continue; const cu = Math.abs(u) - q.w, cv = Math.abs(v) - q.l; let lu, lv; if (cu > 0 && cv > 0) { const d = Math.hypot(cu, cv); if (d >= r) continue; depth = r - d; lu = (Math.sign(u) * cu) / d; lv = (Math.sign(v) * cv) / d; } else if (au < av) { depth = au; lu = Math.sign(u) || 1; lv = 0; } else { depth = av; lu = 0; lv = Math.sign(v) || 1; } nx = lu * c + lv * n; nz = -lu * n + lv * c; }
                if (!best || depth > best.depth) best = { nx, nz, depth, q };
            }
            return best;
        },
    };
    world = { roads: ROADS, solids, ground, surface, cut, mouths, roadsNear, part, H, NX, NZ, CELL, X0, Z0, decks: decksOf, wild, kindAt }; return world;
}
void TAU;
