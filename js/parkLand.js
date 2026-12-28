/* ==========================================
   Anchor Board — the ground between the places of Harbor Park (Dec 24 2026, QUEUE 376): the two lanes past the lobby with their tall fences, the walks, the gate, the
   lookout, signs, lamps and what grows. Made with the town's own makers (js/townKit.js); every number is js/parkMap.js's. The six places: js/parkPlace.js, js/parkCourts.js.
     laneArt(names), lanes(k, uv)     what can be seen from the square: goes into the town's own shapes (js/townSquare.js)
     leaves()                         the four leaves of the two low lane gates, shut until the park stands: [{ x, z, turn (how far each swings, degrees), kit }]
     landArt(names), LAND_STEPS       everything behind: small steps f(k, uv), so the page can breathe between them (js/park3d.js)
     plants                           [kind, x, z, high, y, lean], as js/townSquare.js has them
     sign(k, uv, x, z, yaw, w, y)     a name on two posts, the same on both sides
     standArt(names, paint), gameStand(k, uv, p)   where a game is played from (js/parkMap.js PLAY)
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat, tube, lathe, ell, place as moved } from "./coastSkin.js?v=10";
import { kit, into, pic, signArt, marquee, lampPost, bench, flagpole, dice, WHITE, STONE, COOL, SAND, NAVY, GOLD, BRASS, WARM } from "./townKit.js?v=9";
import { LANES, FENCE, WALKS, LOOKOUT, LOOKFLAG, GATE, LAMPS, SIGNS, PLACES, PLAY, STAND, placeOf, from, taken } from "./parkMap.js?v=16";
import { ball } from "./parkPlace.js?v=18";
const { rgb, tint, mul, turned, WORLD, D2R, mixN } = G, NV = mul(NAVY, 0.85), GD = mul(GOLD, 0.92), LEAF = rgb("#39532B");

/* ---------- cut stone in rows, like the town's (js/townSquare.js slab()), from (x0, z0) to (x1, z1) ---------- */
function stones(k, x0, z0, x1, z1, y = 0.2, seed = 7) {
    const f = flat(), rnd = dice(seed), long = x1 - x0 > z1 - z0, L = long ? x1 - x0 : z1 - z0, W = long ? z1 - z0 : x1 - x0, nt = Math.max(2, Math.round(W / 36)), ns = Math.round(L / 42);
    const at = (s, t) => (long ? [x0 + s, z0 + t] : [x0 + t, z0 + s]), one = (s0, t0, s1, t1) => { const q = [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)], c = mul(tint(STONE, rnd() > 0.52 ? SAND : COOL, 0.5 * rnd()), 0.84 + 0.3 * rnd()), e = 1.1, m = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2], h = y + 0.25 * rnd(), top = q.map(([x, z]) => [x + Math.sign(m[0] - x) * e, h, z + Math.sign(m[1] - z) * e]); f.quad(...top, c, { out: [0, 1, 0] }); const s = mul(c, 0.78); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, a = [(q[i][0] + q[j][0]) / 2 - m[0], (q[i][1] + q[j][1]) / 2 - m[1]], l = Math.hypot(...a) || 1; f.quad([q[i][0], h - 1.1, q[i][1]], [q[j][0], h - 1.1, q[j][1]], top[j], top[i], s, { out: [a[0] / l, 1, a[1] / l] }); } };
    for (let j = 0; j < nt; j++) { const o = j % 2 ? 0.5 : 0; for (let i = 0; i <= ns; i++) { const s0 = Math.max(0, ((i - o) * L) / ns), s1 = Math.min(L, ((i + 1 - o) * L) / ns); if (s1 - s0 > 8) one(s0 + 0.5, (j * W) / nt + 0.5, s1 - 0.5, ((j + 1) * W) / nt - 0.5); } }
    const b = flat(), n = Math.ceil(L / 260), c = mul(STONE, 0.5); for (let i = 0; i < n; i++) { const [a, d] = at((i * L) / n, -1), [e, g] = at(((i + 1) * L) / n, W + 1); b.quad([a, -0.7, d], [e, -0.7, d], [e, -0.7, g], [a, -0.7, g], c, { out: [0, 1, 0] }); } k.b.put("stone", f, b);
}

/* ---------- the lanes: a paved way between the lobby's wall and a tall garden fence ---------- */
export const laneArt = (names) => ({ lane: signArt(names, 440, 96, "Harbor Park", { size: 0.7, font: 700 }), laneBack: signArt(names, 440, 96, "Town square", { size: 0.7, font: 700 }) });
export function lanes(k, uv) {
    for (const l of LANES) {
        stones(k, l.x - l.w, l.z0, l.x + l.w, l.z1, 0.3, 11 + l.side);
        // the fence: clipped green behind a white lattice, on a stone foot
        const x = l.fence, H = FENCE.high, L = l.end - FENCE.z0, n = Math.round(L / 124), g = flat(), p = flat(), s = flat(); g.beam([x, H / 2 + 5, (FENCE.z0 + l.end) / 2], WORLD, [4.4, H / 2 - 8, L / 2 - 2], [mul(LEAF, 0.42), mul(LEAF, 0.72)], 1.6, { low: false }); s.beam([x, 5, (FENCE.z0 + l.end) / 2], WORLD, [8, 9, L / 2], mul(STONE, 0.86), 1, { low: false });
        for (const [y, h, w] of [[H + 1, 2.6, 6.6], [H * 0.66, 1.6, 5.8], [17, 2, 6]]) p.beam([x, y, (FENCE.z0 + l.end) / 2], WORLD, [w, h, L / 2], WHITE, 0.5, { low: y > 60 });
        for (let i = 0; i <= n; i++) { const z = mixN(FENCE.z0, l.end, i / n); p.beam([x, H / 2 + 4, z], WORLD, [7.4, H / 2 + 6, 7.4], WHITE, 0.8, { low: false }); p.beam([x, H + 11.4, z], WORLD, [9.4, 1.8, 9.4], WHITE, 0.6); k.b.put("metal", ell([x, H + 18, z], [6, 6, 6], BRASS, { nu: 10, nv: 7 })); if (i === n) break;
            const z1 = mixN(FENCE.z0, l.end, (i + 1) / n), w = z1 - z, y0 = 19, y1 = H * 0.66, bars = 6; for (const e of [1, -1]) for (let j = 0; j < bars; j++) for (const d of [1, -1]) { const h = y1 - y0, a = (j * w) / bars, c = a + w / bars, F = turned(WORLD, [(d * Math.atan2(w / bars, h)) / D2R, 0, 0]); p.beam([x + e * 5.2, (y0 + y1) / 2, z + (a + c) / 2], F, [0.8, Math.hypot(h, w / bars) / 2, 1.3], mul(WHITE, 0.94), 0); } }
        k.b.put("turf", g).put("paint", p).put("stone", s);
        // the way in: two posts, a name in light over them on both sides
        const q = kit(), f = flat(); for (const e of [1, -1]) { f.beam([e * 56, 88, 0], WORLD, [6, 92, 6], WHITE, 1); f.beam([e * 56, 12, 0], WORLD, [9, 13, 9], mul(STONE, 0.94), 1.2, { low: false }); f.beam([e * 56, 181, 0], WORLD, [8.4, 2.2, 8.4], WHITE, 0.6); q.b.put("metal", ell([e * 56, 189, 0], [6.6, 6.6, 6.6], BRASS, { nu: 12, nv: 8 })); }
        f.beam([0, 158, 0], WORLD, [50, 13.6, 2.8], NV, 0.8); for (const y of [142.6, 173.4]) f.beam([0, y, 0], WORLD, [50, 1.8, 4.2], GD, 0.5); q.b.put("paint", f); for (const [e, u] of [[1, uv.lane], [-1, uv.laneBack]]) pic(q.faces, u, [-e * 49, 147, e * 3.3], [e * 49, 147, e * 3.3], [e * 49, 169, e * 3.3], [-e * 49, 169, e * 3.3], [0, 0, e]); q.shines.push([0, 158, 14, 120, mul(WARM, 0.12), 14]); q.lights.push([0, 120, 20, 0.4]); into(k, q, [l.x, 0, l.mouth], 0);
    }
    for (const [x, z] of LAMPS.slice(0, 4)) lampPost(k, x, z, 0);
}
/** Low white gates across each lane's mouth, two leaves each, hung on its posts. */
export function leaves() {
    return LANES.flatMap((l) => [1, -1].map((e) => { const q = kit(), f = flat(), w = 47; for (const y of [22, 58]) f.beam([-e * (w / 2 + 1), y, 0], WORLD, [w / 2, 2.4, 1.6], WHITE, 0.4); for (let i = 0; i < 6; i++) { const a = 4 + i * 8.6; f.beam([-e * a, 38 + 6 * Math.sin((i / 5) * Math.PI), 0], WORLD, [2.4, 32 + 6 * Math.sin((i / 5) * Math.PI), 1.2], WHITE, 0.4); } q.b.put("paint", f); return { x: l.x + e * 49, z: l.mouth, turn: e * 96, kit: q }; }));
}

/* ---------- behind: the walks, the gate, the lookout, the signs ---------- */
export const landArt = (names) => ({ gate: signArt(names, 1000, 140, "HARBOR PARK", { size: 0.72 }), gateBack: signArt(names, 1000, 140, "MAIN LOBBY", { size: 0.72 }), ...Object.fromEntries(PLACES.map((p) => ["s-" + p.id, signArt(names, 480, 106, p.t, { size: 0.64, glow: null, edge: "#F2B33D" })])) });
export function sign(k, uv, x, z, yaw, w = 190, y = 104) {
    const q = kit(), f = flat(), h = (w * 0.22) / 2; for (const s of [1, -1]) { f.beam([s * (w / 2 - 14), (y + h) / 2 - 6, 0], WORLD, [4, (y + h) / 2 + 6, 1.6], WHITE, 0.6); q.b.put("metal", ell([s * (w / 2 - 14), y + h + 9, 0], [5, 5, 5], GOLD, { nu: 10, nv: 7 })); }
    f.beam([0, y, 0], WORLD, [w / 2 + 5, h + 5, 2.6], NV, 1); q.b.put("paint", f); for (const s of [1, -1]) pic(q.faces, uv, [-s * w / 2, y - h, s * 3.1], [s * w / 2, y - h, s * 3.1], [s * w / 2, y + h, s * 3.1], [-s * w / 2, y + h, s * 3.1], [0, 0, s]); into(k, q, [x, 0, z], yaw);
}
/** Five to a row on the sheet. The picture on a game's stand: its lit sign, the same one its machine has (paint, js/cabScreens.js signOn), and what it asks. */
export const standArt = (names, paint) => Object.fromEntries(PLAY.map((p) => ["g-" + p.id, names.put(400, 266, (g, w, h) => {
    const W = 540, H = 360, top = 178; g.scale(w / W, h / H); g.fillStyle = "#081B45"; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(0, 0, W, top); g.clip(); g.scale(1, top / 166); paint(g, W, 166, p.id); g.restore(); const q = g.createLinearGradient(0, top, 0, H); q.addColorStop(0, "#14387E"); q.addColorStop(1, "#0B2455"); g.fillStyle = q; g.fillRect(0, top, W, H - top); g.fillStyle = p.c; g.fillRect(0, top, W, 7);
    const words = p.ask.split(" "), lines = [""]; g.textAlign = "center"; g.textBaseline = "middle"; g.font = '700 50px "Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif'; for (const w of words) { const t = (lines[lines.length - 1] + " " + w).trim(); if (g.measureText(t).width > W - 70 && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = t; } g.fillStyle = "#FFF3D6"; lines.forEach((t, i) => g.fillText(t, W / 2, (top + H) / 2 + 5 + (i - (lines.length - 1) / 2) * 58)); g.strokeStyle = "#F2B33D"; g.lineWidth = 9; g.strokeRect(4.5, 4.5, W - 9, H - 9);
})]));
/** A game's stand: that picture on a board between two posts, a row of small lights over it, and something from the game at its foot. Its front faces yaw. */
export function gameStand(k, uv, p) {
    const q = kit(), f = flat(), { w, h, y } = STAND, W = w / 2, H = h / 2; for (const s of [1, -1]) { f.beam([s * (W + 6), (y + H) / 2 + 1, -1], WORLD, [4.4, (y + H) / 2 + 1, 4.4], WHITE, 0.8); f.beam([s * (W + 6), 5, -1], WORLD, [8, 6, 10], mul(STONE, 0.94), 1, { low: false }); f.beam([s * (W + 6), y + H + 3.4, -1], WORLD, [6, 1.6, 6], WHITE, 0); }
    f.beam([0, y, -1], WORLD, [W + 2, H + 3, 3], NV, 0.8); f.beam([0, y + H + 2.4, -1], WORLD, [W + 2, 1.8, 4.6], GD, 0); f.beam([0, y - H - 4, -1], WORLD, [W + 2, 1.8, 4.6], GD, 0); q.b.put("paint", f); pic(q.faces, uv["g-" + p.id], [-W, y - H, 2.6], [W, y - H, 2.6], [W, y + H, 2.6], [-W, y + H, 2.6], [0, 0, 1]);
    for (let i = 0; i < 6; i++) q.b.put("lamp", ell([(i - 2.5) * (w / 6.4), y + H + 5.6, -1], [2.4, 2.4, 2.4], WARM, { nu: 8, nv: 6 })); q.shines.push([0, y, 30, 150, mul(WARM, 0.1), 24]);
    if (["hoop", "hoops", "kick", "snap", "field", "serve", "fast", "keeper", "bounce", "coach"].includes(p.id)) q.b.put("smooth", ...ball(p.id === "hoops" ? "hoop" : p.id === "kick" ? "field" : p.id, p.id === "hoop" || p.id === "hoops" || p.id === "fast" ? 11 : 10).map((g) => moved(g, [W - 22, 11.4, 15])));
    else if (p.id === "stripe") for (const [x, z, c] of [[W - 18, 12, "#FF7A3D"], [W - 44, 20, "#FFD23F"]]) q.b.put("smooth", lathe([x, 0, z], [[9.5, 0], [9.5, 1.6], [6.4, 2], [2, 17], [0, 17.4]], rgb(c), { nu: 14 }));
    else if (p.id === "key") { q.b.put("metal", lathe([W - 24, 0, 14], [[8.4, 0.4], [10.4, 19], [11, 19], [11, 20.4], [9.8, 20.4], [9.4, 17]], mul(COOL, 1.2), { nu: 20 })); q.b.put("paint", lathe([W - 24, 0, 14], [[9.5, 17.2], [0, 17.4]], GD, { nu: 20 }), lathe([W - 24, 0, 14], [[9.8, 6], [10.4, 13]], GD, { nu: 20 })); }
    else for (let i = 0; i < 3; i++) { const b = flat(); b.beam([W - 48 + i * 20, 5, 15], WORLD, [7, 5, 7], NV, 1); q.b.put("paint", b); q.b.put("lamp", ell([W - 48 + i * 20, 10, 15], [5, 3.4, 5], rgb("#7CF0A0"), { nu: 12, nv: 6 })); }
    into(k, q, [p.x, 0, p.z], p.yaw);
}
export const LAND_STEPS = [
    (k, uv) => { for (const p of PLAY) if (!["arena", "bowl", "ridge"].includes(p.on)) gameStand(k, uv, p); },   // the arena's own stands on its island, and the two stadiums' on theirs (js/park3d.js)
    (k) => { const q = WALKS[0]; stones(k, q.x0, q.z0, q.x1, q.z1, 0.3, 21); },
    (k) => { const q = WALKS[1]; stones(k, q.x0, q.z0, q.x1, q.z1, 0.25, 22); },
    (k, uv) => {
        const { x, z, hw } = GATE, f = flat(), q = kit(); for (const s of [1, -1]) { const X = x + s * hw; f.beam([X, 8, z], WORLD, [19, 12, 19], mul(STONE, 0.9), 1.4, { low: false }); f.beam([X, 104, z], WORLD, [12, 86, 12], WHITE, 1.4); for (const y of [40, 172]) f.beam([X, y, z], WORLD, [14.5, 3, 14.5], WHITE, 1); f.beam([X, 193, z], WORLD, [17, 3.4, 17], WHITE, 1); k.b.put("metal", ell([X, 210, z], [13, 13, 13], BRASS, { nu: 18, nv: 12 })); }
        marquee(q, uv.gate, 0, 226, 32, { deep: 20 }); pic(q.faces, uv.gateBack, [113, -16, -20.8], [-113, -16, -20.8], [-113, 16, -20.8], [113, 16, -20.8], [0, 0, -1]); into(k, q, [x, 232, z + 10], 0); k.b.put("paint", f); k.lights.push([x, 150, z + 40, 0.7]);
    },
    (k) => {
        const O = LOOKOUT; k.b.put("stone", lathe([O.x, 0, O.z], [[O.r, -20], [O.r, 1], [O.r - 6, 2.2], [0, 2.2]], mul(STONE, 0.95), { nu: 40 }), lathe([O.x, 0, O.z], [[O.r - 16, 2.3], [O.r - 16, 3], [O.r - 22, 3], [O.r - 22, 2.3]], mul(NAVY, 0.8), { nu: 40 })); bench(k, O.x - 62, O.z + 4, -90, 70); bench(k, O.x + 62, O.z + 4, 90, 70); flagpole(k, ...LOOKFLAG, 250, 0, 2);   // the way north goes between the benches, on to the football stadium's bridge (Dec 27); they look out to sea on both sides
        const P = O.r - 6; for (const e of [1, -1]) { const at = (i, y) => { const a = Math.PI * (1 + e * (0.29 + 0.19 * i)); return [O.x + Math.sin(a) * P, y, O.z + Math.cos(a) * P]; }; for (let i = 0; i <= 3; i++) k.b.put("paint", tube([at(i / 3, 0), at(i / 3, 40)], 2, WHITE, { nu: 6, nv: 1 })); for (const [y, r] of [[40, 2.2], [22, 1.2]]) k.b.put("paint", tube(Array.from({ length: 7 }, (_, i) => at(i / 6, y)), r, WHITE, { nu: 6, nv: 8 })); }
    },
    (k, uv) => { for (const [id, x, z, yaw, w, y] of SIGNS) { const p = placeOf(id), [a, b] = from(p, x, z); sign(k, uv["s-" + id], a, b, yaw + p.yaw, w, y); } },
    (k) => { for (const [x, z] of LAMPS.slice(4)) lampPost(k, x, z, 0); bench(k, -360, -1052, 0, 80); bench(k, 640, -1052, 0, 80); bench(k, 40, -1560, 90, 70); },
];

/* ---------- what grows: palms by the water, round trees where there is room, flowers and shrubs beside the ways ---------- */
export const plants = (() => {
    const l = [], rnd = dice(77), put = (kind, x, z, h, pad = 16, lean) => { if (!taken(x, z, pad)) l.push([kind, x, z, h, -1.2, lean]); };
    for (const [x, z, a] of [[1800, -2330, 2], [1420, -2620, 2.8], [1060, -2620, 3], [640, -2610, 3.1], [300, -2640, 3.1], [-300, -2700, 3.2], [-800, -2712, 3.1], [-1320, -2712, 3.4], [-1700, -2560, 3.9], [-1740, -2060, 4.6], [-1744, -1470, 4.7], [-1742, -1320, 4.7], [1812, -1020, 1.6], [1810, -1500, 1.6], [1806, -1960, 1.7], [1790, -620, 1.5], [1786, -260, 1.4]]) put("palm", x + 30 * (rnd() - 0.5), z + 30 * (rnd() - 0.5), 160 + 60 * rnd(), 8, a);
    for (const [k, x, z, h] of [["tree", -1690, -2300, 120], ["pine", -1650, -1190, 112], ["tree", -1700, -880, 124], ["pine", -1712, -1040, 108], ["tree", -240, -2250, 118], ["tree", -1330, -2250, 122], ["pine", -90, -2220, 104], ["pine", 1010, -2300, 112], ["tree", 1080, -2430, 124], ["tree", 1050, -1330, 104], ["tree", 1420, -2320, 118], ["pine", 1240, -2360, 106], ["tree", 1640, -960, 112], ["pine", 1500, -1060, 104]]) put(k, x, z, h, 30);
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) put(i % 3 === 1 ? "bush" : "flowers", GATE.x + s * (120 + i * 30), -1132 + 4 * rnd(), i % 3 === 1 ? 13 : 16, 1);
    for (let i = 0; i < 12; i++) put(i % 3 ? "flowers" : "bush", 8 + 6 * rnd(), -1200 - i * 104 - 30 * rnd(), 14 + 4 * rnd(), 0);
    for (let i = 0, t = 0; i < 26 && t < 400; t++) { const x = -1700 + 3450 * rnd(), z = -2600 + 2300 * rnd(); if (z > -1130 && x > -780 && x < 790) continue; const n = l.length; put(rnd() > 0.45 ? "bush" : "flowers", x, z, 13 + 9 * rnd(), 14); if (l.length > n) i++; }
    return l;
})();
