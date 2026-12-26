/* ==========================================
   Anchor Board — where the trees of kart country stand (Dec 26 2026, QUEUE 395). Numbers only: js/kartRoadside.js asks for it last of all, so nothing grows where another part of the land has put something, on ground
   that free drive needs (js/kartFun.js taken), or within 130 units of a road's edge. js/kartTrees3d.js draws them.
     sow(world, put, keep) -> how many      the pine woods on the west side with their clearings, edges and rides (clear lines through), broad trees in groups on the middle land, an orchard by Orchard Lane, palms on the beaches,
                                       shrubs at the edges and flowers in the clearings
     RIDES                             the clear lines through the woods: [[x, z] ...], cut RIDE wide to each side
   No chance in it: every place decides for itself from its own numbers (js/kartMap.js bumps and hash()), so it is the same woods every time.
========================================== */
import { bumps, shore, KETTLE, POINT, LAGOON, SEA, ROADS } from "./kartMap.js?v=1";
import { SITES } from "./kartFun.js?v=1";
const smooth = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
export const hash = (a, b, c = 0) => { let h = (Math.imul(Math.round(a), 374761393) + Math.imul(Math.round(b), 668265263) + Math.imul(c, 974634777)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 1597334677); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Across the bend at the top of Pine Run, and along the west shore. */
export const RIDES = [[[-9900, -4950], [-8500, -5150], [-6980, -5240]], [[-10200, -900], [-10900, -2350], [-10950, -3900], [-10150, -5350]]], RIDE = 150;
export const seg = (x, z, [a, b], [c, d]) => { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a - dx * t, z - b - dz * t); };
export const onRide = (x, z, r) => RIDES.some((l) => l.some((p, i) => i > 0 && seg(x, z, l[i - 1], p) < RIDE + r));
/** Strips of ground (from (a, b) to (c, d), w to each side) and a quick answer to "does one come within r of here?", r up to 130: the land in squares 800 wide, each with its own short list. */
function strips() {
    const of = new Map(), n = (v) => Math.floor((v + 14400) / 800); return {
        add(a, b, c, d, w, low = 0) { const k = w + 130, q = { a, b, x: c - a, z: d - b, l: (c - a) ** 2 + (d - b) ** 2 || 1, w, low }; for (let i = n(Math.min(a, c) - k); i <= n(Math.max(a, c) + k); i++) for (let j = n(Math.min(b, d) - k); j <= n(Math.max(b, d) + k); j++) { const m = i + 64 * j, l = of.get(m); if (l) l.push(q); else of.set(m, [q]); } },
        near(x, z, r, low = 0) { const l = of.get(n(x) + 64 * n(z)); if (l) for (const q of l) { if (low && q.low) continue; const t = Math.max(0, Math.min(1, ((x - q.a) * q.x + (z - q.b) * q.z) / q.l)), e = x - q.a - q.x * t, f = z - q.b - q.z * t, m = q.w + r; if (e * e + f * f < m * m) return true; } return false; },
    };
}
/** Is this ground free of what free drive keeps for itself? The same answer as js/kartFun.js taken(), but quick. */
let sites = null;
export function free(x, z, r) { if (!sites) { sites = strips(); for (const q of SITES) { if (q.kind !== "bend" && q.kind !== "speed") sites.add(q.x, q.z, q.x, q.z, q.r); for (const k of q.keep) sites.add(...k); } } return !sites.near(x, z, r); }
/** Ground that belongs to somebody else, or that is better open. */
const kept = (x, z, r) => (x > -7600 + 190 - r && x < -4700 - 190 + r && z > 500 + 190 - r && z < 5300 - 190 + r) || (Math.abs(x - 200) < 1320 + r && Math.abs(z - 5350) < 930 + r) || (Math.abs(x) < 2700 && z > 7250) || Math.hypot(x - 7300, z - 2500) < 1300 + r || Math.hypot(x - POINT.x, z - POINT.z) < 760 + r || (z > 8700 && Math.abs(x) < 2000);
/** keep: more ground without trees, so signs can be seen: [[x0, z0, x1, z1, half its width, 1 if low shrubs may stand there] ...] */
export function sow(W, put, keep = []) {
    let n = 0; const open = strips(); for (const k of keep) open.add(...k); const mouths = W.mouths.filter((m) => m.road.id === "pine");
    /** Room for a tree: from the road, from what stands there, from what free drive needs, on dry ground that isn't a cliff. What costs least is asked first. */
    const room = (x, z, r, road = 130) => {
        if (kept(x, z, 60)) return false; const l = W.roadsNear(x, z); if (l.length && l[0].d < road) return false; for (const m of mouths) if (Math.hypot(x - m.x, z - m.z) < 420) return false;
        if (open.near(x, z, 0, r <= 24 && road <= 100) || !free(x, z, r)) return false; const y = W.ground(x, z); return y > SEA + 34 && !W.solids.hit(x, z, y + 30, r) && Math.hypot(W.ground(x + 70, z) - y, W.ground(x, z + 70) - y) < 58;
    };
    const tree = (kind, x, z, h, r = 26, road = 130) => { if (!room(x, z, r, road)) return false; put.tree(kind, x, z, h, kind !== "shrub"); n++; return true; };

    /* ---------- the pines ---------- */
    const wood = (x, z) => { let w = 1 - smooth((x + 7100) / 1700); if (z > 6900) w *= 0.6; if (z < -6300 && x < -2600) w = Math.max(w, 0.72 * (1 - smooth((x + 4600) / 1900))); if (z > -1500 && z < 1700 && x > -5600 && x < 600) w = Math.max(w, 0.42 * smooth((bumps(x / 900 + 5, z / 900 + 1) - 0.42) / 0.2)); const k = Math.hypot(x - KETTLE.x, z - KETTLE.z); if (k > 2500 && k < 4700) w = Math.max(w, 0.5 * smooth((bumps(x / 800 + 15, z / 800 + 11) - 0.45) / 0.2)); if (x > 600 && x < 6400 && z < -5400) w = Math.max(w, 0.42 * smooth((bumps(x / 1000 + 25, z / 1000 + 31) - 0.4) / 0.2)); return w; };
    /** How thick the woods are: thick groups with thin places between, and now and then a clearing. */
    const thick = (x, z) => { const w = wood(x, z); return w <= 0 ? 0 : w * smooth((bumps(x / 640 + 3.1, z / 640 + 8.7) - 0.16) / 0.3) * smooth((bumps(x / 1750 + 41, z / 1750 + 7) - 0.24) / 0.1); };
    const G = 196; for (let j = 0, z = -9700; z < 7900; z += G, j++) for (let i = 0, x = -11900 + (j % 2) * G * 0.5; x < 6500; x += G, i++) {
        if (x > -5000 && (i + j) % 2 && x > 700) continue; const px = x + (hash(i, j, 1) - 0.5) * 150, pz = z + (hash(i, j, 2) - 0.5) * 150, d = thick(px, pz); if (d < 0.04) continue; if (shore(px, pz) > -330) continue; const e = hash(i, j, 3);
        if (e < d) { if (onRide(px, pz, 30)) continue; const big = mix(0.62, 1, smooth(d / 0.8)); tree("pine", px, pz, (610 + 330 * hash(i, j, 4)) * big, 24, 275 + 50 * hash(i, j, 5)); }
        else if (d < 0.6 && e < d + 0.12) tree("shrub", px, pz, 44 + 34 * hash(i, j, 4), 24, 90);
        else if (e > 0.93 && !onRide(px, pz, 0)) tree(hash(i, j, 6) < 0.5 ? "oval" : "shrub", px, pz, hash(i, j, 6) < 0.5 ? 380 + 120 * hash(i, j, 4) : 60, 24, 150);
    }
    // nearer the road on Pine Run: more trees in the front row, with gaps to look through
    { const r = ROADS.pine; for (let s = 500; s < r.len; s += 230) { const p0 = r.at(s); if (W.part(r, s) || p0[0] > -5300) continue; for (const e of [1, -1]) { const i = Math.round(s / 230), gap = bumps(s / 900 + e * 7, 3.3); if (gap < 0.36) continue; const p = r.place(s + 150 * hash(i, e, 7), e * (r.half + 285 + 130 * hash(i, e, 8))); if (wood(p[0], p[2]) < 0.4 || onRide(p[0], p[2], 30)) continue; tree("pine", p[0], p[2], 580 + 320 * hash(i, e, 9), 70, 270); } } }

    /* ---------- broad trees in groups on the middle land and the point ---------- */
    const Q = 930; for (let j = 0, z = -9300; z < 9500; z += Q, j++) for (let i = 0, x = -4700; x < 11400; x += Q, i++) {
        const cx = x + (hash(i, j, 21) - 0.5) * 700, cz = z + (hash(i, j, 22) - 0.5) * 700, k = hash(i, j, 23); if (Math.hypot(cx - KETTLE.x, cz - KETTLE.z) < 3700 || k < 0.34 || W.kindAt(cx, cz, W.ground(cx, cz), 1) !== "grass" || shore(cx, cz) > -500) continue;
        const m = 2 + Math.floor(k * k * 8), kind = hash(i, j, 24) < 0.62 ? "tree" : "oval"; for (let t = 0; t < m; t++) { const a = TAU * hash(i, j, 30 + t) + t * 2.4, q = t ? 130 + 330 * Math.sqrt(hash(i, j, 50 + t)) : 0; tree(hash(i, j, 70 + t) < 0.8 ? kind : kind === "tree" ? "oval" : "tree", cx + Math.sin(a) * q, cz + Math.cos(a) * q, (kind === "tree" ? 400 : 470) * (0.78 + 0.45 * hash(i, j, 90 + t)) * (t ? 1 : 1.12), 62, 175); }
        for (let t = 0; t < 3; t++) { const a = TAU * hash(i, j, 110 + t), q = 150 + 330 * hash(i, j, 120 + t); tree("shrub", cx + Math.sin(a) * q, cz + Math.cos(a) * q, 46 + 40 * hash(i, j, 130 + t), 40, 80); }
    }
    // round the lagoon, thicker on the side away from the jump
    for (let i = 0; i < 26; i++) { const a = (TAU * i) / 26, k = 1.55 + 0.35 * hash(i, 3, 5), x = LAGOON.x + Math.cos(a) * LAGOON.rx * k, z = LAGOON.z + Math.sin(a) * LAGOON.rz * k; if (hash(i, 9, 2) < 0.7) tree(hash(i, 4, 4) < 0.4 ? "oval" : "shrub", x, z, hash(i, 4, 4) < 0.4 ? 420 : 62, 40, 120); }
    // the orchard: small round trees in rows, above Orchard Lane
    for (let a = 0; a < 7; a++) for (let b = 0; b < 4; b++) tree("tree", -4380 + a * 262, 3990 - b * 236 - a * 14, 232 + 26 * hash(a, b, 61), 36, 120);

    /* ---------- palms: Long Beach and the cove ---------- */
    { const r = ROADS.harbor; for (let s = 6600; s < 12300; s += 150) for (const e of [1, -1]) { const i = Math.round(s / 150); if (bumps(s / 620 + e * 9, 1.7) < 0.42) continue; const p = r.place(s + 90 * hash(i, e, 41), e * (r.half + 150 + 330 * hash(i, e, 42) ** 1.5)); if (tree("palm", p[0], p[2], 430 + 210 * hash(i, e, 43), 40, 140) && hash(i, e, 44) < 0.4) tree("palm", p[0] + 90, p[2] + 60, 330 + 90 * hash(i, e, 45), 20, 140); }
      for (let i = 0; i < 26; i++) { const z = 2700 + i * 200, x = 11150 + 240 * (hash(i, 5, 46) - 0.5); if (shore(x, z) < -190 && bumps(i / 3, 8.2) > 0.4) tree("palm", x, z, 400 + 200 * hash(i, 6, 46), 40); }
      for (let i = 0; i < 44; i++) { const a = Math.PI * (0.06 + 0.88 * (i / 43)), q = 1880 + 420 * hash(i, 7, 47), x = 3650 - Math.cos(a) * q * 1.04, z = -9700 + Math.sin(a) * q; const d = shore(x, z); if (d < -150 && d > -900 && bumps(i / 3.2, 5.5) > 0.36) tree("palm", x, z, 390 + 220 * hash(i, 8, 47), 40, 140); } }

    /* ---------- flowers: in the clearings and along the lanes ---------- */
    const bed = (cx, cz, k) => { for (let t = 0; t < 9; t++) { const a = t * 2.4, q = 26 * Math.sqrt(t), x = cx + Math.sin(a) * q, z = cz + Math.cos(a) * q; if (W.roadsNear(x, z).some((l) => l.d < 40) || W.ground(x, z) < 0) continue; put.tree("flower", x, z, 34 + 14 * hash(t, k, 8), false); } };
    for (const id of ["linkWest", "linkMid", "linkNorth", "linkEast"]) { const r = ROADS[id]; for (let s = 380, i = 0; s < r.len - 300; s += 420, i++) { const e = i % 2 ? 1 : -1, p = r.place(s, e * (r.half + 90 + 60 * hash(i, 5, 9))); if (free(p[0], p[2], 40)) bed(p[0], p[2], i); } }
    return n;
}
