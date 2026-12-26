/* ==========================================
   Anchor Board — what stands beside the roads of kart country (Dec 26 2026, QUEUE 404), an area as js/kartThings.js wants one. Numbers first: things() reads the roads themselves (how sharply they bend, how high they
   lie, how far the ground falls away beside them) and works out one list, LIST, of what stands where; pieces() builds the looks from the very same list. So when a road is moved, its signs and rails move with it.
     Bends      arrow boards on the outside, turned to who is coming; three boards with 3, 2, 1 bars before the hard ones
     Edges      open, except where leaving the road is a long way down: a timber rail, a low stone wall high up on the Kettle, tires where it also bends
     Pads       painted planks with brass edges (js/kartMap.js PADS), a tall flag on each side of the road; their moving light is makeMoving()
     Signs      humps, the leap, fingerposts where two roads meet, a banner over the road at one and two thirds of a lap, a log arch over the start of Pine Run and a stone one with a copper kettle over Kettle Climb's
     Places     lamps, strings of bulbs, fences with loose planks where a way through the woods or the field starts, churns, hay, cones, flower beds. And last of all the trees (js/kartWoods.js)
   ARCHES       { pine, kettle }: { x, z, yaw (the way they drive), lamps: [[x, y, z] ...] (the four start lamps, left to right for the driver) }; the lamps are filled in by things()
   makeMoving(T, S, { world, rank }) -> { group, tick(dt, t), end() }      the light that runs over the boost pads
   Each road has its own look: Harbor Loop navy and gold, Pine Run plain timber with cream paint, Kettle Climb red and cream with stone. Shapes: js/kartRoadParts.js.
========================================== */
import { ROADS, LOOPS, LINKS, PADS, PLACES, SEA } from "./kartMap.js?v=1";
import { SITES } from "./kartFun.js?v=1";
import { sow, free, seg, RIDES, hash } from "./kartWoods.js?v=1";
import { wildKeep } from "./kartWildSide.js?v=1";
import * as Harbor from "./kartHarborSide.js?v=1";
import { kit } from "./townKit.js?v=8";
import * as P from "./kartRoadParts.js?v=1";
export { makeMoving } from "./kartRoadParts.js?v=1";
const { harbor, pine, kettle } = ROADS, yawOf = (d) => Math.atan2(d[0], d[1]);
const start = (r) => { const p = r.at(0); return { x: p[0], z: p[1], yaw: yawOf(r.dir(0)), lamps: [] }; };
export const ARCHES = { pine: start(pine), kettle: start(kettle) };
/** How far from the road's edge things stand: posts, rails, the arches' feet. Leaving the road is part of the game, so there is room beside it. */
const OUT = 160, RAIL = 160;
/** Where a rail stands whatever the ground does: [road, side (-1: right), from, to]. New drivers run wide here, over a drop: the spiral up to the rim, and Windmill Point after its hump. */
const SURE = [[kettle, -1, 17000, 29500], [kettle, -1, 41200, 43400]];
/** What stands where: { t (which kind), x, y, z, yaw, ... }. Filled once. */
export const LIST = [];
/** The bends of a road: { side (1: it goes left), s0, s1, R (the sharpest radius), turn (radians in all) }. */
export function bends(r, most = 1 / 2200) {
    const out = []; let b = null; for (let s = 0; s < r.len; s += 40) { const c = r.curv(s), g = Math.sign(c); if (Math.abs(c) > most && b && b.side === g && s - b.s1 < 260) { b.s1 = s; b.R = Math.min(b.R, 1 / Math.abs(c)); b.turn += Math.abs(c) * 40; } else if (Math.abs(c) > most) { if (b) out.push(b); b = { side: g, s0: s, s1: s, R: 1 / Math.abs(c), turn: 0 }; } } if (b) out.push(b);
    return out.filter((q) => q.turn > 0.42 && q.s1 - q.s0 > 300);
}
/** The tops of the humps the karts fly off. */
export function crests(W, r) { const over = (s) => r.y(r.wrap(s)) - (r.y(r.wrap(s - 500)) + r.y(r.wrap(s + 500))) / 2, out = []; for (let s = 0; s < r.len; s += 40) { const h = over(s); if (h > 58 && over(s - 40) <= h && over(s + 40) < h && !W.part(r, s) && !r.gaps.some(([a]) => Math.abs(r.gap(a, s)) < 700)) out.push(s); } return out; }
export function things(W, put) {
    LIST.length = 0; const keep = [], add = (q) => { LIST.push(q); return q; };
    /** A place d from the road's edge on side e (1: left): its foot on the ground, or at the road's own height where the ground is far below. */
    const beside = (r, s, e, d) => { const p = r.place(s, e * (r.half + d)), g = W.ground(p[0], p[2]); return { x: p[0], z: p[2], y: g < p[1] - 70 ? p[1] - 12 : g, yaw: yawOf(r.dir(s)), low: g < p[1] - 70 }; };
    /** Room for something r wide: clear of every road's edge by 70, of what stands there, of what free drive needs. */
    const room = (x, z, r = 20) => { const l = W.roadsNear(x, z); return (!l.length || l[0].d > r + 70) && free(x, z, r) && put.clear(x, z, r + 10); };
    const look = (r) => (r.id === "harbor" ? "navy" : r.id === "pine" ? "wood" : r.id === "kettle" ? "red" : r.kind === "dirt" ? "wood" : "navy");

    /** The run-off: open ground on the outside of every real bend, from a little way into it to a good way past it, so whoever runs wide only loses a little time. No posts and no trees in it. */
    /** Where karts come down after a hump: nothing hard for a long way out on the outside of a bend that follows. */
    const tops = Object.fromEntries(LOOPS.map((id) => [id, crests(W, ROADS[id])])), lands = (r, s) => !!tops[r.id] && tops[r.id].some((c) => { const g = r.gap(c, s); return g > 600 && g < 2300; });
    const wide = []; for (const id of LOOPS) { const r = ROADS[id]; for (const b of bends(r)) { const s0 = b.s0 + (b.s1 - b.s0) * 0.15, hard = b.R < 1290; wide.push([r, s0, b.s1 + 1100 - s0, -b.side]); for (let s = s0; s < b.s1 + 1000; s += 420) { const m = hard ? 230 : 190, c = beside(r, r.wrap(s), -b.side, m), d = beside(r, r.wrap(s + 420), -b.side, m); keep.push([c.x, c.z, d.x, d.z, hard ? 330 : 200]); } for (let s = b.s0 - 1400; s < b.s1; s += 420) if (lands(r, r.wrap(s))) { const c = beside(r, r.wrap(s), -b.side, 300), d = beside(r, r.wrap(s + 420), -b.side, 300); keep.push([c.x, c.z, d.x, d.z, 330]); } } }
    const isWide = (r, s, e) => wide.some((q) => q[0] === r && q[3] === e && r.wrap(s - q[1]) < q[2]);

    /* ---------- the two arches, and the lamps beside the start ---------- */
    for (const [id, r] of [["pine", pine], ["kettle", kettle]]) {
        const A = ARCHES[id], y = r.y(0), d = r.dir(0), L = [d[1], -d[0]]; A.lamps = [-1.5, -0.5, 0.5, 1.5].map((k) => { const a = -k * 62; return [A.x + L[0] * a, y + P.LAMPS_UP[id], A.z + L[1] * a]; }); add({ t: "arch", id, x: A.x, y, z: A.z, yaw: A.yaw, half: r.half });
        for (const e of [1, -1]) put.box({ x: A.x + L[0] * e * (r.half + P.ARCH[id]), z: A.z + L[1] * e * (r.half + P.ARCH[id]), yaw: A.yaw, w: 42, l: 42, h: 420 });
        for (const e of [1, -1]) for (const s of [-1300, -900, -480, 480, 900]) { const q = beside(r, s, e, OUT); if (isWide(r, r.wrap(s), e) || !room(q.x, q.z, 10)) continue; put.round({ x: q.x, z: q.z, r: 9, h: 230 }); add({ t: "lamp", ...q, e, style: look(r), line: s === 480 || s === -1300 || s === -900 ? e : 0, to: beside(r, s + 420, e, OUT) }); }
    }

    /* ---------- rails: only where the ground falls a long way, or into water ---------- */
    /** How far from the edge: well out where karts come down wide after the leap (a plain driver lands up to 130 off the road there), near it elsewhere. */
    const out = (r, s) => { let d = RAIL; for (const [, b] of r.gaps) { const g = r.gap(b, s); if (g > -200 && g < 3300) d = RAIL + 100 * Math.min(1, (3300 - g) / 700); } return d; };
    /** How far over this place one of free drive's ways goes: 0 on its run-up or where it leaves the ground (only as wide as its ramp), more in the air, Infinity if none comes near. What is in the tunnel far below doesn't count. */
    const flight = (x, y, z) => { let low = Infinity; for (const q of SITES) if (q.kind !== "bend" && q.kind !== "speed") q.keep.forEach(([a, b, c, d, w], i) => {
        const far = seg(x, z, [a, b], [c + 0.01, d]); if (far > w) return; const jump = q.kind === "jump", slim = jump && q.ramp ? q.ramp.w + 62 : w; if (!i) { if (far < slim && Math.abs(W.ground(q.x, q.z) - y) < 420) low = 0; return; }
        const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))), y0 = W.ground(a, b), y1 = W.ground(c, d), up = y0 * (1 - t) + y1 * t + (jump ? Math.max(0, y0 - y1) * t * (1 - t) : 0) - y; if (up > -300 && far < slim + (w - slim) * Math.min(1, t * 2)) low = Math.min(low, Math.max(0, up)); }); return low; };
    const railed = [], hasRail = (r, s, e) => railed.some((q) => q[0] === r && q[2] === e && Math.abs(r.gap(q[1], s)) < 200), wall = (r, e) => {
        const bad = (s) => { if (W.part(r, s)) return false; if (SURE.some((q) => q[0] === r && q[1] === e && s >= q[2] && s <= q[3])) return true; const y = r.y(s); for (const d of [640, 390, 200]) { const p = r.place(s, e * (r.half + d)), g = W.ground(p[0], p[2]); if (g < SEA && d < 420) return true; if (y - g > 262) return true; if (d === 640 && y - g < 30 && g > SEA + 60) return false; } return false; }, open = (s) => { const p = r.place(s, e * (r.half + out(r, s))), l = W.roadsNear(p[0], p[2]); return l.some((q) => (W.part(q.road, q.s) !== 3 || q.road.gaps.some(([, c]) => q.road.gap(q.s, c) < 700)) && (q.road !== r || Math.abs(r.gap(q.s, s)) > 600) && q.d < 210 && Math.abs(q.road.y(q.s) - p[1]) < 300) || flight(p[0], p[1], p[2]) < 150; };
        const N = Math.floor(r.len / 80), on = new Array(N).fill(false); for (let i = 0; i < N; i += 2) if (bad(i * 80)) on[i] = on[(i + 1) % N] = true; for (let i = 0; i < N; i++) if (!on[i]) { let a = 1, b = 1; while (a < 7 && !on[(i - a + N) % N]) a++; while (b < 7 && !on[(i + b) % N]) b++; if (a + b < 7) on[i] = "fill"; } const runs = []; let q = null; for (let i = 0; i < N; i++) { const s = i * 80; if (on[i] && !W.part(r, s) && !open(s)) { if (q) q[1] = s; else q = [s, s]; } else if (q) { runs.push(q); q = null; } } if (q) runs.push(q);
        return runs.filter(([a, b]) => b - a >= 560);
    };
    for (const r of [kettle, pine, harbor]) for (const e of [1, -1]) for (const [s0, s1] of wall(r, e)) {
        const n = Math.max(2, Math.round((s1 - s0) / 160)), pts = Array.from({ length: n + 1 }, (_, i) => { const s = s0 + ((s1 - s0) * i) / n, p = r.place(s, e * (r.half + out(r, s))), g = W.ground(p[0], p[2]), bend = Math.abs(r.curv(s)) > 1 / 1500 && r.curv(s) * e < 0; return { x: p[0], z: p[2], y: Math.max(g, p[1] - (out(r, s) > RAIL + 1 ? 160 : 30)), s, bend, high: r.y(s) > 1090, over: flight(p[0], p[1], p[2]) }; });
        for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z); put.box({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, yaw: Math.atan2(b.x - a.x, b.z - a.z), w: 11, l: l / 2 + 7, h: Math.min(a.over, b.over) < 420 ? 110 : 230, y0: Math.min(a.y, b.y) - 70 }); }
        for (const q of pts) railed.push([r, q.s, e]); add({ t: "rail", pts, e, id: r.id, x: pts[n >> 1].x, y: pts[n >> 1].y, z: pts[n >> 1].z });
    }

    /* ---------- a banner over the road at one and two thirds of the lap: the nearest place where both its masts stand well ---------- */
    for (const id of LOOPS) for (const third of [1, 2]) {
        const r = ROADS[id], s0 = (r.len * third) / 3, humps = tops[id]; let done = false; for (let k = 0; k < 90 && !done; k++) { const s = r.wrap(s0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 110); if ([-500, -200, 0, 300, 900].some((d) => W.part(r, r.wrap(s + d))) || humps.some((c) => r.gap(c, s) > -200 && r.gap(c, s) < 1300) || r.gaps.some(([, b]) => r.gap(b, s) > -1500 && r.gap(b, s) < 3400)) continue; const a = beside(r, s, 1, P.MAST), b = beside(r, s, -1, P.MAST), y = r.y(s); if (a.low || b.low || Math.abs(a.y - y) > 90 || Math.abs(b.y - y) > 90 || !room(a.x, a.z, 14) || !room(b.x, b.z, 14)) continue; for (const q of [a, b]) put.round({ x: q.x, z: q.z, r: 13, h: 380 }); add({ t: "banner", id, third, style: look(r), x: r.at(s)[0], y, z: r.at(s)[1], yaw: a.yaw, half: r.half, a, b }); done = true; }
    }

    /* ---------- bends: arrow boards, bars before the hard ones, cones inside ---------- */
    for (const id of [...LOOPS, "linkHill"]) {
        const r = ROADS[id]; for (const b of bends(r)) {
            const e = -b.side, long = b.s1 - b.s0, hard = b.R < 1290, at = []; const most = hard ? Math.min(long * 0.8, 1500) : Math.min(long * 0.6, 900), step = hard ? 330 : 400; for (let s = b.s0 + (hard ? 60 : 140); s < b.s0 + 140 + most; s += step) at.push(s); if (long > 3000) for (let s = b.s0 + 2600; s < b.s1 - 300; s += 1500) at.push(s, s + 330);
            for (const s1 of at) {
                const s = r.wrap(s1); if (W.part(r, s) || r.gaps.some(([a, c]) => r.gap(a, s) > -900 && r.gap(c, s) < 300)) continue; let q = null; const rail = hasRail(r, s, e); for (const d of rail ? [262, 290, 330] : lands(r, s) ? [640, 740, 560] : b.R < 1290 ? [460, 520, 400, 350, 300, 260] : [350, 400, 300, 260, 225]) { const c = beside(r, s, e, d); if (room(c.x, c.z, rail ? 78 : 108)) { q = c; break; } } if (!q || (r.link && LOOPS.some((o) => Math.abs(ROADS[o].near(q.x, q.z).a) < 1350))) continue;   // a link's boards never where a loop's driver could take them for his own
                const from = r.at(r.wrap(s - 1050)), yaw = Math.atan2(from[0] - q.x, from[1] - q.z); put.box({ x: q.x, z: q.z, yaw, w: 108, l: 8, h: 190, y0: q.y - 60 }); add({ t: "arrow", ...q, of: id, s0: s, yaw, left: b.side > 0, style: look(r) }); const v = r.place(r.wrap(s - 1100), e * r.half * 0.5); keep.push([v[0], v[2], q.x, q.z, 100, 1]);
            }
            if (b.R < 1290 && id !== "linkHill") for (const [n, d] of [[3, 1150], [2, 780], [1, 410]]) { const s = r.wrap(b.s0 + 60 - d), q = W.part(r, s) ? null : [...(lands(r, s) ? [] : [[e, hasRail(r, s, e) ? 104 : OUT + 20], [e, OUT + 60]]), [-e, OUT + 20], [-e, OUT + 60], ...(lands(r, s) ? [] : [[e, 104]])].map(([f, d1]) => beside(r, s, f, d1)).find((c) => !c.low && room(c.x, c.z, 10)); if (!q) continue; put.round({ x: q.x, z: q.z, r: 8, h: 130 }); add({ t: "bars", n, ...q, yaw: q.yaw + Math.PI, style: look(r) }); keep.push([q.x, q.z, ...r.at(r.wrap(s - 900)), 60, 1]); }
            if (hard && r.kind === "asphalt") { const m = b.s0 + long * 0.45; for (let i = -2; i <= 2; i++) { const q = beside(r, r.wrap(m + i * 95), b.side, 34); if (free(q.x, q.z, 0)) put.loose("cone", q.x, q.z, 0); } }
            if (hard && r.kind === "dirt") for (let i = 0; i < 6; i++) { const s = r.wrap(b.s0 + long * 0.3 + i * 88), q = beside(r, s, e, 104 + (i % 3) * 10); if (room(q.x, q.z, 0)) put.loose("hay", q.x, q.z, q.yaw); }
        }
        if (!r.link) for (const c of tops[id]) for (const e of [1, -1]) { const s = r.wrap(c - 1150), q = beside(r, s, e, OUT + 20); if (W.part(r, s) || !room(q.x, q.z, 12)) continue; put.round({ x: q.x, z: q.z, r: 9, h: 170 }); add({ t: "hump", ...q, yaw: q.yaw + Math.PI, style: look(r) }); keep.push([q.x, q.z, ...r.at(r.wrap(s - 900)), 70, 1]); }
    }

    /* ---------- the leap: a big sign well before it (its arch and lamps are js/kartWildSide.js's) ---------- */
    { const r = kettle, [lip] = r.gaps[0]; for (const e of [1, -1]) { const q = beside(r, lip - 2600, e, 200); if (room(q.x, q.z, 60)) { put.box({ x: q.x, z: q.z, yaw: q.yaw, w: 130, l: 8, h: 200, y0: q.y - 60 }); add({ t: "leap", ...q, yaw: q.yaw + Math.PI - e * 0.22 }); break; } } }

    /* ---------- boost pads, and a tall flag on each side of the road beside them ---------- */
    PADS.forEach((p, i) => { add({ t: "pad", i, x: p.road.at(p.s)[0], y: p.road.y(p.s), z: p.road.at(p.s)[1], p }); for (const e of [1, -1]) for (const d of [OUT, OUT + 40, OUT - 40]) { const s = p.s + 20, q = beside(p.road, s, e, d); if (W.part(p.road, s) || q.low || !room(q.x, q.z, 4)) continue; put.round({ x: q.x, z: q.z, r: 7, h: 260 }); add({ t: "flag", ...q, high: 250, style: "gold", e }); break; } });

    /* ---------- fingerposts where two roads meet: each arm points at the real place ---------- */
    const place = Object.fromEntries(PLACES.map((q) => [q.id, [q.t, q.x, q.z]])), SAYS = { linkWest: [["paddock", "pitch"], ["woods", "kettle"]], linkMid: [["kettle", "woods"], ["yard", "beach"]], linkEast: [["yard", "beach"], ["windmill", "kettle"]], linkHill: [["kettle", "woods"], ["cove", "windmill"]], linkNorth: [["woods", "kettle"], ["cove", "kettle"]] };
    for (const id of LINKS) for (const end of [0, 1]) {
        const r = ROADS[id], to = ROADS[r.link[end]]; let done = false; for (const e of [1, -1]) for (const d of [380, 470, 560, 660]) { if (done) continue; const s = end ? r.len - to.half - d * 0.62 : to.half + d * 0.62, q = beside(r, s, e, OUT - 10); if (!room(q.x, q.z, 12)) continue; done = true; const mid = r.at(r.len / 2), arms = [[r.name, ...mid], ...SAYS[id][end].map((k) => place[k])].map(([t, x, z]) => ({ text: t, yaw: Math.atan2(x - q.x, z - q.z) }));
            put.round({ x: q.x, z: q.z, r: 11, h: 260 }); add({ t: "post", ...q, arms }); keep.push([q.x, q.z, ...to.at(to.find(q.x, q.z)), 130, 1]); const c = beside(r, s + (end ? -230 : 230), e, OUT); if (room(c.x, c.z, 10)) { put.round({ x: c.x, z: c.z, r: 9, h: 230 }); add({ t: "lamp", ...c, e, style: look(r) }); } for (let k = 0; k < 7; k++) { const a = k * 0.9, x = q.x + Math.sin(a) * 44, z = q.z + Math.cos(a) * 44; if (W.roadsNear(x, z).every((l) => l.d > 34)) put.tree("flower", x, z, 34 + 10 * hash(k, d, 3), false); } }
    }

    /* ---------- fences: beside the lanes, and across the mouth of a way through, with planks that give in the middle ---------- */
    const fence = (pts) => { let run = []; const end = () => { if (run.length > 1) { for (let i = 1; i < run.length; i++) { const a = run[i - 1], b = run[i]; put.box({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, yaw: Math.atan2(b.x - a.x, b.z - a.z), w: 6, l: Math.hypot(b.x - a.x, b.z - a.z) / 2 + 5, h: 80 }); } add({ t: "fence", pts: run, x: run[0].x, y: run[0].y, z: run[0].z }); } run = []; }; for (const q of pts) { if (room(q.x, q.z, 6)) run.push(q); else end(); } end(); };
    const along = (r, s0, s1, e, d) => Array.from({ length: Math.round((s1 - s0) / 165) + 1 }, (_, i) => beside(r, s0 + i * 165, e, d));
    fence(along(ROADS.linkWest, 760, 1750, 1, OUT)); fence(along(ROADS.linkWest, 1150, 2350, -1, OUT)); fence(along(ROADS.linkMid, 900, 2100, 1, OUT)); fence(along(ROADS.linkMid, 1500, 2600, -1, OUT)); fence(along(harbor, 28350, 29500, -1, OUT)); fence(along(harbor, 17900, 18900, -1, OUT));
    /** Across the way from a toward b: rails to both sides, three loose planks in the gap. */
    const gate = (r, x, z, a, w = 128) => { const s = r.find(x, z), p = r.near(x, z), e = Math.sign(p.a) || 1; const q0 = beside(r, s, e, OUT + 90), F = [Math.sin(q0.yaw), Math.cos(q0.yaw)]; void a; for (const k of [1, -1]) { const l = []; for (let i = 0; i < 3; i++) { const t = k * (w + i * 160), q = beside(r, s + t, e, OUT + 90); l.push(q); } fence(l); } for (let i = -1; i <= 1; i++) put.loose("plank", q0.x + F[0] * i * 78, q0.z + F[1] * i * 78, q0.yaw + Math.PI / 2); add({ t: "way", ...q0, e }); };
    for (const l of RIDES) for (const [a, b] of [[l[0], l[1]], [l[l.length - 1], l[l.length - 2]]]) gate(pine, a[0], a[1], b);
    gate(harbor, -2050, 4950, [-2700, 7400]); gate(harbor, -2900, 7180, [-2050, 4950]);

    /* ---------- a few small places ---------- */
    for (const [r, s, e] of [[ROADS.linkWest, 2600, 1], [ROADS.linkMid, 600, -1], [harbor, 31200, -1]]) { const q = beside(r, s, e, 122); if (room(q.x, q.z, 40)) { put.box({ x: q.x, z: q.z, yaw: q.yaw, w: 26, l: 62, h: 70 }); add({ t: "churns", ...q }); } }
    for (const [r, s, e, n] of [[ROADS.linkWest, 2050, 1, 5], [harbor, 34300, -1, 6], [harbor, 24000, 1, 5], [pine, 39700, 1, 5]]) for (let i = 0; i < n; i++) { const q = beside(r, s + (i % 3) * 84, e, 120 + Math.floor(i / 3) * 84); put.loose("hay", q.x, q.z, q.yaw + 0.1 * i); }
    // bulbs along the beach road
    for (const e of [1, -1]) { const l = []; for (let s = 7700; s <= 9500; s += 300) { const q = beside(harbor, s, e, OUT); if (!room(q.x, q.z, 6)) { l.push(null); continue; } put.round({ x: q.x, z: q.z, r: 7, h: 220 }); l.push(q); } l.forEach((q, i) => { if (q) add({ t: "bulbs", ...q, next: l[i + 1] || null, flags: i % 2 === 0, e }); }); }
    // flags where there is a view
    for (const [r, s, e] of [[kettle, 43300, -1], [kettle, 43500, -1], [harbor, 15900, -1], [harbor, 16100, -1]]) { const q = beside(r, s, e, 170); if (room(q.x, q.z, 8)) { put.round({ x: q.x, z: q.z, r: 8, h: 300 }); add({ t: "flag", ...q, high: 320, style: r === kettle ? "red" : "navy", e }); } }
    // every tree keeps out of the way of what has to be read, and of the places the wild side and the harbor side want seen
    sow(W, put, [...keep, ...wildKeep(W), ...(Harbor.harborKeep ? Harbor.harborKeep(W) : [])]);
}
export const art = (names) => P.art(names, [...LINKS.map((k) => ROADS[k].name), ...PLACES.map((q) => q.t)]);
/** One thing at a time, so the page can breathe. */
export function* pieces(uv) { const kits = []; let k = kit(), n = 0; for (const q of LIST) { P.BUILD[q.t](k, q, uv); if (++n % 6 === 0 || q.t === "rail" || q.t === "arch") { kits.push(k); k = kit(); yield; } } kits.push(k); return kits; }
