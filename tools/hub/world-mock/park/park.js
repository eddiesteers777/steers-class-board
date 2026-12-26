/* Mock-up only (Dec 24 2026): Harbor Park, drawn with the town's own makers (../town/bits.js, js/coastSkin.js). park(U) -> a kit, with plants, ready for the town's draw(). */
import * as G from "/js/shape3d.js?v=2";
import { flat, tube, lathe, ell, ring } from "/js/coastSkin.js?v=10";
import { kit, into, pic, signArt, anchorMark, marquee, lampPost, bench, flagpole, bunting, WHITE, STONE, NAVY, BRASS, IRON, WARM, CREAM, CEDAR, dice, bulbs, timber, FT } from "../town/bits.js";
import { SQ, MT, FIELD, COURT, GATE, LOOKOUT, PLOTS, onField, onCourt } from "./plan.js";
const { rgb, tint, light, dark, mul, turned, WORLD, TAU, D2R } = G;
const LINE = rgb("#F6F4EC"), GOLDC = rgb("#E7A92F"), NV = mul(NAVY, 0.85);

/* ---------- pictures for its signs, on the town's sheet ---------- */
export function parkArt(names) {
    const board = (t, bg, fg) => names.put(420, 84, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; let z = 46; g.font = `800 ${z}px ` + FT; while (g.measureText(t).width > w - 36) g.font = `800 ${--z}px ` + FT; g.fillText(t, w / 2, h / 2 + 3); });
    const score = (t, c, next) => names.put(820, 330, (g, w, h) => {
        g.fillStyle = "#06122F"; g.fillRect(0, 0, w, h); g.strokeStyle = c; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24); g.textAlign = "center"; g.textBaseline = "middle";
        g.fillStyle = "#FFF3D6"; g.font = "800 80px " + FT; g.fillText(t, w / 2, 76); g.fillStyle = c; g.font = "800 50px " + FT; g.fillText("TODAY'S GAME", w / 2, 156); g.fillStyle = "#FFFFFF"; g.font = "800 98px " + FT; g.fillText(next, w / 2, 248); });
    return {
        gate: signArt(names, 1100, 150, "HARBOR PARK", { size: 0.72 }), gateBack: signArt(names, 1100, 150, "MAIN LOBBY", { size: 0.72 }),
        toField: signArt(names, 560, 100, "Soccer field", { size: 0.62, glow: null }), toCourt: signArt(names, 560, 100, "Basketball court", { size: 0.62, glow: null }),
        fboard: score("SOCCER FIELD", "#46D08A", "Set the Play"), cboard: score("BASKETBALL COURT", "#FF9F4A", "Shot Range"),
        slogans: [["SHOW YOUR WORK", "#0E2756", "#FFF3D6"], ["CHECK THE SIGN", "#F2B33D", "#081B45"], ["LABEL YOUR UNITS", "#173F86", "#FFFFFF"], ["EXPLAIN IT", "#F4F1EA", "#0E2756"], ["ONE STEP AT A TIME", "#0E2756", "#F2B33D"]].map(([t, b, f]) => board(t, b, f)),
        disc: names.put(512, 512, (g, w) => { g.fillStyle = "#0E2756"; g.fillRect(0, 0, w, w); anchorMark(g, 76, 76, w - 152); }),
        back: names.put(360, 214, (g, w, h) => { g.fillStyle = "#F7F5EF"; g.fillRect(0, 0, w, h); g.strokeStyle = "#0E2756"; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16); g.strokeStyle = "#E2584C"; g.lineWidth = 11; g.strokeRect(w / 2 - 58, h - 126, 116, 88); }),
    };
}

/* ---------- lines painted on the ground ---------- */
export function paintLine(f, x0, z0, x1, z1, w = 5, y = 1.9, c = LINE) { const L = Math.hypot(x1 - x0, z1 - z0) || 1, ax = ((z1 - z0) / L) * w / 2, az = (-(x1 - x0) / L) * w / 2, ex = ((x1 - x0) / L) * w / 2, ez = ((z1 - z0) / L) * w / 2; f.quad([x0 - ex + ax, y, z0 - ez + az], [x1 + ex + ax, y, z1 + ez + az], [x1 + ex - ax, y, z1 + ez - az], [x0 - ex - ax, y, z0 - ez - az], c, { out: [0, 1, 0] }); }
export function paintArc(f, cx, cz, r, a0 = 0, a1 = TAU, w = 5, y = 1.9, c = LINE) { const n = Math.max(6, Math.ceil(((a1 - a0) * r) / 16)), p = (a, q) => [cx + Math.sin(a) * q, y, cz + Math.cos(a) * q]; for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n; f.quad(p(a, r - w / 2), p(b, r - w / 2), p(b, r + w / 2), p(a, r + w / 2), c, { out: [0, 1, 0] }); } }
export function paintDisc(f, cx, cz, r, y, c) { const n = Math.max(12, Math.ceil((TAU * r) / 14)); for (let i = 0; i < n; i++) { const a = (i * TAU) / n, b = ((i + 1) * TAU) / n, m = [cx, y, cz]; f.quad([cx + Math.sin(a) * r, y, cz + Math.cos(a) * r], [cx + Math.sin(b) * r, y, cz + Math.cos(b) * r], m, m, c, { out: [0, 1, 0] }); } }

/* ---------- balls ---------- */
export function soccerBall(k, x, y, z, r = 10) { k.b.put("smooth", ell([x, y, z], [r, r, r], rgb("#F7F5EF"), { nu: 24, nv: 16 })); const p = (1 + Math.sqrt(5)) / 2; for (const [a, b, c] of [[0, 1, p], [0, -1, p], [0, 1, -p], [0, -1, -p], [1, p, 0], [-1, p, 0], [1, -p, 0], [-1, -p, 0], [p, 0, 1], [p, 0, -1], [-p, 0, 1], [-p, 0, -1]]) { const d = G.unit([a, b, c]), F = G.frameOf(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]); k.b.put("smooth", ell([x + d[0] * r * 0.965, y + d[1] * r * 0.965, z + d[2] * r * 0.965], [r * 0.36, r * 0.07, r * 0.36], rgb("#16254A"), { nu: 5, nv: 6, F })); } }
export function basketBall(k, x, y, z, r = 10, tilt = 20) { const O = rgb("#D9702A"), S = rgb("#2A1710"), F = turned(WORLD, [tilt, tilt * 1.7, 12]); k.b.put("smooth", ell([x, y, z], [r, r, r], O, { nu: 24, nv: 16 })); for (const H of [F, turned(F, [90, 0, 0]), turned(F, [0, 0, 90])]) k.b.put("smooth", ring([x, y, z], H, r * 0.985, r * 0.05, S, { nu: 5, nv: 30 })); }

/* ---------- a goal: mouth facing +x at the goal line; into() turns it ---------- */
export const GOAL = { w: 300, h: 130, d: 88 };
function goal() {
    const k = kit(), { w, h, d } = GOAL, hw = w / 2, W = rgb("#F7F6F1"), g = rgb("#C9D1DA"), t = (p, r = 4.6, c = W) => k.b.put("smooth", tube(p, r, c, { nu: 12, nv: Math.max(2, p.length) }));
    t([[0, 0, -hw], [0, h, -hw]]); t([[0, 0, hw], [0, h, hw]]); t([[0, h, -hw - 4], [0, h, hw + 4]]); for (const s of [1, -1]) { t([[0, h, s * hw], [-34, h, s * hw], [-d, 3, s * hw]], 2.4, g); t([[-d, 3, s * hw], [0, 3, s * hw]], 2.2, g); } t([[-d, 3, -hw], [-d, 3, hw]], 2.4, g); t([[-34, h, -hw], [-34, h, hw]], 1.8, g);
    const N = rgb("#EEF1F4"), n = (a, b, c) => k.b.put("rope", tube(c ? [a, b, c] : [a, b], 0.62, N, { nu: 4, nv: c ? 3 : 1, caps: false }));
    for (let z = -hw + 15; z < hw; z += 15) n([0, h, z], [-34, h, z], [-d, 3, z]); for (let i = 1; i < 10; i++) { const u = i / 10, x = -34 - (d - 34) * u, y = h - (h - 3) * u; n([x, y, -hw], [x, y, hw]); for (const s of [1, -1]) n([x, y, s * hw], [0, y, s * hw]); } for (const x of [-12, -24]) { n([x, h, -hw], [x, h, hw]); for (const s of [1, -1]) n([x, h, s * hw], [x, 3, s * hw]); } for (const x of [-38, -54, -70]) for (const s of [1, -1]) n([x, h - ((h - 3) * (-x - 34)) / (d - 34), s * hw], [x, 3, s * hw]);
    return k;
}

/* ---------- a hoop: the ring's middle at 0, RIM, 0; the board behind it toward -z ---------- */
export const RIM = 183;
function hoop(U) {
    const k = kit(), pole = mul(NAVY, 0.8), Z = -MT * 2 - 34, f = flat(); k.b.put("metal", tube([[0, 0, Z], [0, 150, Z], [0, 204, Z + 34], [0, 208, -46]], 7, pole, { nu: 14, nv: 22 }), tube([[0, 120, Z], [0, 186, -44]], 3.4, pole, { nu: 10, nv: 4 }), lathe([0, 0, Z], [[24, 0], [24, 5], [12, 8], [8, 12]], mul(IRON, 1.2), { nu: 20 }));
    f.beam([0, 60, Z], WORLD, [13, 58, 13], mul(NAVY, 0.6), 3); f.beam([0, 24, Z], WORLD, [14, 4, 14], GOLDC, 1); f.beam([0, 212, -38], WORLD, [57, 34, 2.4], rgb("#E9EDF1"), 1); k.b.put("paint", f); pic(k.faces, U.back, [-55, 180, -35.3], [55, 180, -35.3], [55, 245, -35.3], [-55, 245, -35.3], [0, 0, 1]);
    const O = rgb("#E0561F"), R = 17; k.b.put("smooth", ring([0, RIM, 0], WORLD, R, 1.7, O, { nu: 8, nv: 36 }), tube([[-7, RIM, -R + 1], [-7, RIM, -36]], 1.6, O, { nu: 6, nv: 1 }), tube([[7, RIM, -R + 1], [7, RIM, -36]], 1.6, O, { nu: 6, nv: 1 }));
    const nt = rgb("#F4F4F0"), rr = (u) => R * (1 - 0.42 * u + 0.1 * u * u), n = 12, p = (i, j) => { const a = ((i + (j % 2) / 2) * TAU) / n, u = j / 5; return [Math.sin(a) * rr(u), RIM - 1 - 30 * u, Math.cos(a) * rr(u)]; }; for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) k.b.put("rope", tube([p(i, j), p(i, j + 1)], 0.5, nt, { nu: 4, nv: 1, caps: false }), tube([p(i, j), p(j % 2 ? i + 1 : i - 1, j + 1)], 0.5, nt, { nu: 4, nv: 1, caps: false }));
    return k;
}

/* ---------- small things: a floodlight, a stand of benches, a team shelter, a corner flag ---------- */
function flood(k, x, z, yaw, h = 430) {
    const q = kit(), C = mul(rgb("#2B3A57"), 0.8), f = flat(); q.b.put("metal", lathe([0, 0, 0], [[17, 0], [17, 5], [10, 9], [7.4, 18], [5.4, h * 0.6], [4.4, h]], C, { nu: 14 })); f.beam([0, h + 8, 0], WORLD, [46, 24, 4], C, 1.4); q.b.put("paint", f);
    for (const x2 of [-30, 0, 30]) for (const y of [-2, 19]) { q.b.put("metal", lathe([x2, h + y, 4], [[12, 0], [13, 5]], IRON, { nu: 16, F: turned(WORLD, [90, 0, 0]) })); q.b.put("lamp", ell([x2, h + y, 8], [9.6, 9.6, 3], tint(WARM, CREAM, 0.6), { nu: 14, nv: 8 })); } q.shines.push([0, h + 8, 14, 170, mul(WARM, 0.24), 20]); q.solid.push([0, 0, 16]); into(k, q, [x, 0, z], yaw);
}
/** Benches in steps, facing +z, w long. */
function stands(k, x, z, yaw, w, rows = 5) {
    const q = kit(), wood = flat(), iron = flat(), paint = flat(); for (let i = 0; i < rows; i++) { const y = 20 + i * 19, zz = -i * 31; for (const e of [-6.6, 0, 6.6]) wood.beam([0, y, zz + e], WORLD, [w / 2, 1.5, 3], mul(CEDAR, 0.92 + 0.05 * ((i + (e > 0)) % 3)), 0.5); wood.beam([0, y - 18.5 + 19, zz - 16], WORLD, [w / 2, 1.2, 9], mul(CEDAR, 0.7), 0.4, { low: false }); paint.beam([0, y - 9, zz - 8], WORLD, [w / 2, 7.4, 0.8], i % 2 ? NV : mul(GOLDC, 0.92), 0.4); }
    const n = Math.max(3, Math.round(w / 130)); for (let j = 0; j <= n; j++) { const a = -w / 2 + 6 + ((w - 12) * j) / n; timber(iron, [a, 6, 4], [a, 14 + (rows - 1) * 19, -(rows - 1) * 31 - 14], 2, 3, IRON, 0.3); for (let i = 0; i < rows; i++) iron.beam([a, (18 + i * 19) / 2, -i * 31], WORLD, [2, (18 + i * 19) / 2, 2], IRON, 0.3); }
    const zb = -(rows - 1) * 31 - 24, yt = 20 + (rows - 1) * 19; for (const y of [yt + 22, yt + 42]) q.b.put("paint", tube([[-w / 2, y, zb], [w / 2, y, zb]], 1.8, WHITE, { nu: 8, nv: 2 })); for (let j = 0; j <= n; j++) { const a = -w / 2 + ((w * j) / n); q.b.put("paint", tube([[a, 0, zb], [a, yt + 44, zb]], 2, WHITE, { nu: 8, nv: 2 })); }
    q.b.put("wood", wood); q.b.put("metal", iron); q.b.put("paint", paint); into(k, q, [x, 0, z], yaw);
}
function shelter(k, x, z, yaw, w = 190) {
    const q = kit(), f = flat(), wd = flat(); for (const s of [1, -1]) { f.beam([s * (w / 2 - 4), 48, -20], WORLD, [3, 48, 3], WHITE, 0.6); f.beam([s * (w / 2 - 4), 44, 16], WORLD, [3, 44, 3], WHITE, 0.6); f.beam([s * (w / 2 - 2), 44, -2], WORLD, [1.4, 34, 18], mul(NAVY, 0.9), 0.5); } f.beam([0, 44, -21], WORLD, [w / 2 - 4, 36, 1.4], mul(NAVY, 0.9), 0.5); f.beam([0, 98, 0], turned(WORLD, [7, 0, 0]), [w / 2 + 8, 2.6, 34], NV, 1); f.beam([0, 93.6, 33], WORLD, [w / 2 + 8, 3.6, 1.6], GOLDC, 0.5);
    for (const e of [-13, -6, 1]) wd.beam([0, 21, e], WORLD, [w / 2 - 10, 1.4, 3], CEDAR, 0.5); for (const s of [-1, 0, 1]) f.beam([s * (w / 2 - 20), 10, -6], WORLD, [2, 10, 9], IRON, 0.4); q.b.put("paint", f); q.b.put("wood", wd); into(k, q, [x, 0, z], yaw);
}
function kerb(k, [x0, z0, x1, z1], c = mul(STONE, 0.94)) { const f = flat(), r = dice(5), w = 9, run = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 62)); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n; f.beam([ax + (bx - ax) * a, -4.5, az + (bz - az) * a], WORLD, bx !== ax ? [L / n / 2 - 0.4, 7.4, w] : [w, 7.4, L / n / 2 - 0.4], mul(c, 0.9 + 0.2 * r()), 1); } }; run(x0, z0, x1, z0); run(x0, z1, x1, z1); run(x0, z0, x0, z1); run(x1, z0, x1, z1); k.b.put("stone", f); }

/* ---------- the park ---------- */
export function park(U) {
    const k = kit(), rnd = dice(77); k.plants = []; const F = FIELD, C = COURT;

    // ===== the soccer field: stripes a square wide, so the grid is already in the grass =====
    {
        const [px0, pz0, px1, pz1] = PLOTS[0], t = flat(), l = flat(), A = rgb("#6FA648"), B = rgb("#558C36"), edge = rgb("#5B9040"), q = (x0, z0, x1, z1, c) => { const nx = Math.ceil((x1 - x0) / 170), nz = Math.ceil((z1 - z0) / 170); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + ((x1 - x0) * i) / nx, b = x0 + ((x1 - x0) * (i + 1)) / nx, m = z0 + ((z1 - z0) * j) / nz, n = z0 + ((z1 - z0) * (j + 1)) / nz; t.quad([a, 1, n], [b, 1, n], [b, 1, m], [a, 1, m], c, { out: [0, 1, 0], at: [a, -n] }); } };
        for (let i = 0; i < 16; i++) q(F.x[0] + i * SQ, F.z[0], F.x[0] + (i + 1) * SQ, F.z[1], i % 2 ? A : B); q(px0, pz0, px1, F.z[0], edge); q(px0, F.z[1], px1, pz1, edge); q(px0, F.z[0], F.x[0], F.z[1], edge); q(F.x[1], F.z[0], px1, F.z[1], edge); k.b.put("turf", t); kerb(k, PLOTS[0]);
        const L = (a, b, c, d) => { const [x0, z0] = onField(a, b), [x1, z1] = onField(c, d); paintLine(l, x0, z0, x1, z1, 6.4); }, box = (s, d, h) => { L(s * 8, h, s * (8 - d), h); L(s * (8 - d), h, s * (8 - d), -h); L(s * (8 - d), -h, s * 8, -h); };
        L(-8, -5, 8, -5); L(-8, 5, 8, 5); L(-8, -5, -8, 5); L(8, -5, 8, 5); L(0, -5, 0, 5); for (const s of [1, -1]) { box(s, 2, 3); box(s, 0.8, 2.2); const [x, z] = onField(s * 6.7, 0); paintDisc(l, x, z, 6, 1.95, LINE); const a = Math.acos((0.7 * SQ) / 118); paintArc(l, x, z, 118, (s > 0 ? -Math.PI / 2 : Math.PI / 2) - a, (s > 0 ? -Math.PI / 2 : Math.PI / 2) + a, 6.4); }
        paintArc(l, F.cx, F.cz, 1.5 * SQ, 0, TAU, 6.4); paintDisc(l, F.cx, F.cz, 8, 1.95, LINE); [[-8, -5, Math.PI / 2], [8, -5, Math.PI], [8, 5, -Math.PI / 2], [-8, 5, 0]].forEach(([a, b, s]) => { const [x, z] = onField(a, b); paintArc(l, x, z, 24, s, s + Math.PI / 2, 5); }); k.b.put("paint", l);
        into(k, goal(), [F.x[0], 1, F.cz], 0); into(k, goal(), [F.x[1], 1, F.cz], 180);
        // the east goal's net stands over the kerb, so the walk keeps clear of it; corner flags
        for (const [a, b] of [[-8, -5], [8, -5], [8, 5], [-8, 5]]) { const [x, z] = onField(a, b), c = flat(); k.b.put("paint", tube([[x, 0, z], [x, 74, z]], 1.8, LINE, { nu: 8, nv: 2 })); c.quad([x, 74, z], [x + 30, 66, z], [x + 30, 66, z], [x, 56, z], GOLDC, { out: [0, 0, 1] }); const g = c.done(); for (let i = 0; i < g.t.length / 2; i++) { g.t[i * 2] = (g.p[i * 3] - x) / 60; g.t[i * 2 + 1] = (g.p[i * 3] - x) / 98; } k.flags.push(g); }
        // boards along the far side, the stands behind them, two team shelters on the near side, the scoreboard, four floodlights
        const bz = F.z[0] - 40, n = 6, w = 210; for (let i = 0; i < n; i++) { const x = F.cx + (i - (n - 1) / 2) * (w + 4), u = U.slogans[i % U.slogans.length], f = flat(); f.beam([x, 21, bz - 3], turned(WORLD, [-6, 0, 0]), [w / 2, 21, 2], NV, 0.8); k.b.put("paint", f); pic(k.faces, u, [x - w / 2 + 2, 2, bz + 1.6], [x + w / 2 - 2, 2, bz + 1.6], [x + w / 2 - 2, 40, bz - 2.6], [x - w / 2 + 2, 40, bz - 2.6], [0, 0, 1]); }
        stands(k, F.cx - 230, F.z[0] - 84, 0, 380); stands(k, F.cx + 230, F.z[0] - 84, 0, 380);
        { const m = kit(); marquee(m, U.fboard, 0, 224, 90, { legs: 0, deep: 18 }); for (const s of [1, -1]) m.b.put("metal", tube([[s * 84, -232, -12], [s * 84, -50, -12]], 6, mul(IRON, 1.3), { nu: 12, nv: 2 })); into(k, m, [F.cx, 232, F.z[0] - 250], 0); }
        shelter(k, F.cx - 250, F.z[1] + 28, 180); shelter(k, F.cx + 250, F.z[1] + 28, 180);
        for (const [x, z, y] of [[F.x[0] - 10, F.z[0] - 74, 52], [F.x[1] - 40, F.z[0] - 74, -52], ...(U.games ? [] : [[F.x[0] - 10, F.z[1] + 82, 128], [F.x[1] - 210, F.z[1] + 82, -128]])]) flood(k, x, z, y);
        for (let i = 0; i < 3; i++) soccerBall(k, F.cx - 150 + i * 23, 11, F.z[1] + 26 + (i % 2) * 14);
        for (let i = 0; i < 4; i++) { const x = F.cx + 110 + i * 14, z = F.z[1] + 24; k.b.put("smooth", lathe([x, 1, z], [[9, 0], [9, 1.6], [6, 2], [1.6, 17], [0, 17.4]], rgb("#F07A2A"), { nu: 14 })); }
    }

    // ===== the basketball court =====
    {
        const [px0, pz0, px1, pz1] = PLOTS[1], f = flat(), l = flat(), rim = rgb("#1A3A7C"), floor = rgb("#4C86BE"), key = rgb("#E3A02E"), q = (x0, z0, x1, z1, c, y) => { const nx = Math.ceil((x1 - x0) / 120), nz = Math.ceil((z1 - z0) / 120); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + ((x1 - x0) * i) / nx, b = x0 + ((x1 - x0) * (i + 1)) / nx, m = z0 + ((z1 - z0) * j) / nz, n = z0 + ((z1 - z0) * (j + 1)) / nz; f.quad([a, y, n], [b, y, n], [b, y, m], [a, y, m], c, { out: [0, 1, 0], at: [a, -n] }); } };
        q(px0, pz0, px1, pz1, rim, 1); q(C.x[0], C.z[0], C.x[1], C.z[1], floor, 1.5); kerb(k, PLOTS[1], mul(STONE, 1.02));
        const W = 12, H = 20, P = (x, y) => onCourt(x, y), L = (a, b, c, d) => { const [x0, z0] = P(a, b), [x1, z1] = P(c, d); paintLine(l, x0, z0, x1, z1, 4.4, 2.6); }, D = (cx, cy, r, a0, a1, w = 4.4) => { const [x, z] = P(cx, cy); paintArc(l, x, z, r * MT, a0, a1, w, 2.6); }, kw = C.key.w / 2, kl = C.key.l;
        L(0, 0, W, 0); L(0, H, W, H); L(0, 0, 0, H); L(W, 0, W, H); L(0, H / 2, W, H / 2); D(W / 2, H / 2, 1.8, 0, TAU);
        for (const s of [0, 1]) { const y = (v) => (s ? H - v : v), up = s ? 0 : Math.PI, [x0, z0] = P(W / 2 - kw, y(0)), [x1, z1] = P(W / 2 + kw, y(kl)); q(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), key, 2);
            { const [cx, cz] = P(W / 2, y(kl)), n = 24, a0 = up - Math.PI / 2; for (let i = 0; i < n; i++) { const a = a0 + (i * Math.PI) / n, b = a0 + ((i + 1) * Math.PI) / n, m = [cx, 2, cz], r = C.key.r * MT; f.quad([cx + Math.sin(a) * r, 2, cz + Math.cos(a) * r], [cx + Math.sin(b) * r, 2, cz + Math.cos(b) * r], m, m, key, { out: [0, 1, 0] }); } }
            L(W / 2 - kw, y(0), W / 2 - kw, y(kl)); L(W / 2 + kw, y(0), W / 2 + kw, y(kl)); L(W / 2 - kw, y(kl), W / 2 + kw, y(kl)); D(W / 2, y(kl), C.key.r, up - Math.PI / 2, up + Math.PI / 2);
            const off = 5.4, a = Math.asin(off / C.three), rise = Math.cos(a) * C.three; for (const e of [1, -1]) L(W / 2 + e * off, y(0), W / 2 + e * off, y(C.hoop + rise)); D(W / 2, y(C.hoop), C.three, up - a, up + a);
            for (const e of [1, -1]) for (const v of [2.6, 3.5, 4.4]) L(W / 2 + e * kw, y(v), W / 2 + e * (kw + 0.22), y(v)); }
        k.b.put("paint", f, l);
        { const [x, z] = P(W / 2, H / 2), r = 1.72 * MT; k.discs = [{ x, z, r }]; const n = 40; for (let i = 0; i < n; i++) { const a = (i * TAU) / n, b = ((i + 1) * TAU) / n, uv = (t) => [U.disc.u0 + (U.disc.u1 - U.disc.u0) * (0.5 + 0.5 * Math.sin(t)), U.disc.v0 + (U.disc.v1 - U.disc.v0) * (0.5 - 0.5 * Math.cos(t))], c = [(U.disc.u0 + U.disc.u1) / 2, (U.disc.v0 + U.disc.v1) / 2]; k.faces.push({ p: new Float32Array([x, 2.4, z, x + Math.sin(a) * r, 2.4, z + Math.cos(a) * r, x + Math.sin(b) * r, 2.4, z + Math.cos(b) * r]), n: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), c: new Float32Array(9).fill(1), t: new Float32Array([...c, ...uv(a), ...uv(b)]), i: new Uint32Array([0, 1, 2]) }); } }
        { const [x, z] = P(W / 2, C.hoop); into(k, hoop(U), [x, 0, z], 180); const [x2, z2] = P(W / 2, H - C.hoop); into(k, hoop(U), [x2, 0, z2], 0); }
        stands(k, C.x[1] + 78, C.cz - 170, -90, 300, 4); stands(k, C.x[1] + 78, C.cz + 170, -90, 300, 4); for (const z of [C.cz - 300, C.cz + 300]) bench(k, C.x[0] - 26, z, 90, 90);
        { const m = kit(); marquee(m, U.cboard, 0, 224, 90, { legs: 0, deep: 18 }); for (const s of [1, -1]) m.b.put("metal", tube([[s * 84, -232, -12], [s * 84, -50, -12]], 6, mul(IRON, 1.3), { nu: 12, nv: 2 })); into(k, m, [C.cx - 250, 232, C.z[0] - 120], 0); }
        if (!U.games) { const poles = [[C.x[0] - 34, C.z[0] - 40], [C.x[1] + 34, C.z[0] - 40], [C.x[0] - 34, C.cz], [C.x[1] + 34, C.cz], [C.x[0] - 6, C.z[1] + 40], [C.x[1] + 34, C.z[1] + 40]]; poles.forEach(([x, z]) => { k.b.put("metal", lathe([x, 0, z], [[13, 0], [13, 4], [7, 8], [5, 20], [4, 300], [6, 303], [0, 308]], mul(rgb("#2B3A57"), 0.8), { nu: 12 })); k.solid.push([x, z, 12]); });
        for (const [a, b] of [[0, 1], [2, 3], [4, 5], [0, 3], [1, 2], [2, 5], [3, 4]]) { const [x0, z0] = poles[a], [x1, z1] = poles[b]; bulbs(k.b, [x0, 298, z0], [x1, 298, z1], 34, 46); k.shines.push([(x0 + x1) / 2, 268, (z0 + z1) / 2, 150, mul(WARM, 0.1), 10]); } }
        // a rack of balls by the south baseline
        { const x = C.x[0] + 60, z = C.z[1] + 34, m = flat(); for (const y of [18, 46]) for (const e of [-7, 7]) m.beam([x, y, z + e], WORLD, [46, 1.4, 1.4], mul(IRON, 1.4), 0.4); for (const s of [1, -1]) for (const e of [-9, 9]) m.beam([x + s * 46, 30, z + e], WORLD, [1.8, 30, 1.8], mul(IRON, 1.4), 0.4); k.b.put("metal", m); for (const y of [18, 46]) for (let i = 0; i < 4; i++) basketBall(k, x - 33 + i * 22, y + 9, z, 9.4, 20 + i * 47 + y); }
    }

    // ===== the way in: a gate with a ball on each post, finger signs on the square's lanes, lamps, bunting, a lookout =====
    {
        const { x, z } = GATE, f = flat(), hw = 86; for (const s of [1, -1]) { const X = x + s * hw; f.beam([X, 8, z], WORLD, [19, 12, 19], mul(STONE, 0.9), 1.4); f.beam([X, 104, z], WORLD, [13, 86, 13], WHITE, 1.4); for (const y of [40, 172]) f.beam([X, y, z], WORLD, [15.5, 3, 15.5], mul(WHITE, 1.02), 1); f.beam([X, 193, z], WORLD, [18, 3.4, 18], WHITE, 1); }
        const m = kit(); marquee(m, U.gate, 0, 250, 34, { deep: 20 }); pic(m.faces, U.gateBack, [125, -17, -20.8], [-125, -17, -20.8], [-125, 17, -20.8], [125, 17, -20.8], [0, 0, -1]); into(k, m, [x, 226, z + 10], 0); k.b.put("paint", f); soccerBall(k, x - hw, 283, z, 18); basketBall(k, x + hw, 283, z, 18); k.lights.push([x, 150, z + 40, 0.7]);
        for (const s of [1, -1]) { const X = s * 590, Z = 84, g = kit(), h = flat(); g.b.put("paint", tube([[0, 0, 0], [0, 150, 0]], 4.4, WHITE, { nu: 12, nv: 3 })); g.b.put("metal", ell([0, 154, 0], [6, 6, 6], BRASS, { nu: 12, nv: 10 })); [[U.toField, 132], [U.toCourt, 108]].forEach(([u, y]) => { h.beam([0, y, 6], WORLD, [48, 9.4, 1.6], NV, 0.6); pic(g.faces, u, [-46, y - 8, 7.9], [46, y - 8, 7.9], [46, y + 8, 7.9], [-46, y + 8, 7.9], [0, 0, 1]); }); g.b.put("paint", h); into(k, g, [s > 0 ? X + 16 : -470, 0, 36], 0); }
        for (const lx of [-592, 592]) for (const lz of [-160, -430, -700]) lampPost(k, lx, lz); for (const lx of [-330, -110, 190, 420, 700]) lampPost(k, lx, -842); for (const lz of [-1180, -1480, -1780, -2080]) lampPost(k, -34, lz); for (const lz of [-1330, -1630, -1930, -2230]) lampPost(k, 116, lz);
        for (let i = 0; i < 3; i++) { const a = -1180 - i * 300; bunting(k, [-34, 158, a], [116, 158, a - 150], 16, 20, i); bunting(k, [116, 158, a - 150], [-34, 158, a - 300], 16, 20, i + 3); }
        const O = LOOKOUT; k.b.put("stone", lathe([O.x, 0, O.z], [[O.r, -20], [O.r, 1], [O.r - 6, 2.2], [0, 2.2]], mul(STONE, 0.95), { nu: 48 }), lathe([O.x, 0, O.z], [[O.r - 16, 2.3], [O.r - 16, 3], [O.r - 22, 3], [O.r - 22, 2.3]], mul(NAVY, 0.8), { nu: 48 })); bench(k, O.x - 44, O.z - 26, 180, 70); bench(k, O.x + 44, O.z - 26, 180, 70); flagpole(k, O.x, O.z - 64, 250, 0, 2);
        const P = O.r - 6; for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.55 + (0.9 * i) / 10); const px = O.x + Math.sin(a) * P, pz = O.z + Math.cos(a) * P; k.b.put("paint", tube([[px, 0, pz], [px, 40, pz]], 2, WHITE, { nu: 8, nv: 1 })); } k.b.put("paint", tube(Array.from({ length: 21 }, (_, i) => { const a = Math.PI * (0.55 + (0.9 * i) / 20); return [O.x + Math.sin(a) * P, 40, O.z + Math.cos(a) * P]; }), 2, WHITE, { nu: 8, nv: 40 }));
        // planting: hedges and flowers either side of the gate and along the walk
        for (let i = 0; i < 9; i++) for (const s of [1, -1]) { const bx = x + s * (130 + i * 34); k.plants.push([i % 3 === 1 ? "flowers" : "bush", bx, -978, 13 + rnd() * 5, 0]); }
        for (const [px, pz] of [[-640, -900], [-640, -760], [640, -760], [1040, -900], [-1590, -1120], [-1590, -1870], [1060, -1080], [1060, -2180], ...(U.games ? [] : [[-420, -790], [330, -790]]), [-150, -2090], [150, -2420], [-120, -2420], [-1240, -2150], [-250, -2150]]) k.plants.push(["palm", px, pz, 160 + rnd() * 60, 0]);
    }
    return k;
}
void light; void dark; void D2R;
