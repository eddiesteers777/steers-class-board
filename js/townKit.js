/* Small builders for the town round the main lobby (js/town3d.js, Dec 23 2026, QUEUE 375): what js/townLand.js, js/townLobby.js, js/townFronts.js and js/ferry.js share.
   js/coastSkin.js and js/coastWalk.js make the shapes; here are lapped boards, framed pictures, signs, and the town's lamps, benches, flags and arches. */
import * as G from "./shape3d.js?v=2";
import { flat, tube, lathe, ell, ring, surf, place, bag } from "./coastSkin.js?v=10";
import { IRON, BRASS, WARM, CREAM, CEDAR, POST, ROPE, dice, lantern, lights as bulbs, timber, bent } from "./coastWalk.js?v=12";
const { rgb, tint, light, dark, mul, turned, WORLD, TAU, D2R, clamp, mixN, lerp } = G;
export const WHITE = rgb("#EDE8DE"), STONE = rgb("#A9A294"), COOL = rgb("#8D929C"), SAND = rgb("#D3B88C"), NAVY = rgb("#1E3E7E"), GOLD = rgb("#F2B33D"), INK = rgb("#081B45");
export { IRON, BRASS, WARM, CREAM, CEDAR, POST, ROPE, dice, lantern, bulbs, timber, bent };
export const FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif';

/** A wall frame: o its corner, ax along it, out away from it (up is +y). pt(a, y, d). box(a0, y0, d0, a1, y1, d1, col, e) a bevelled box in that frame, into f. */
export function wall(o, ax, out) {
    const F = [ax, [0, 1, 0], out], pt = (a, y, d) => [o[0] + ax[0] * a + out[0] * d, o[1] + y, o[2] + ax[2] * a + out[2] * d];
    return { F, pt, out, box: (f, a0, y0, d0, a1, y1, d1, c, e = 0.8) => f.beam(pt((a0 + a1) / 2, (y0 + y1) / 2, (d0 + d1) / 2), F, [Math.abs(a1 - a0) / 2, Math.abs(y1 - y0) / 2, Math.abs(d1 - d0) / 2], c, e) };
}
/** Lapped boards from y0 to y1 (js/coastLand.js's own, here so the town's walls can have them too). at(a, y, d): along the wall, up it, out from it. cuts(y0, y1): holes [[a0, a1]]. */
export function lapped(f, x0, x1, y0, y1, c, at, out, rnd, cuts = () => [], pitch = 9) {
    const n = Math.round((y1 - y0) / pitch), h = (y1 - y0) / n;
    for (let j = 0; j < n; j++) { const y = y0 + j * h, yy = y + h; let a = x0; for (const [s0, s1] of [...cuts(y, yy), [x1, x1]]) { let p = a; while (p < s0 - 0.5) { const e = s0 - p < 210 ? s0 : Math.min(s0, p + 110 + rnd() * 90), q = mul(c, 0.9 + 0.17 * rnd()); f.quad(at(p + 0.15, y, 1.9), at(e - 0.15, y, 1.9), at(e - 0.15, yy + 0.6, 0.5), at(p + 0.15, yy + 0.6, 0.5), q, { out, grain: "u" }); f.quad(at(p, y, 0), at(e, y, 0), at(e, y, 1.9), at(p, y, 1.9), mul(q, 0.4), { out: [0, -1, 0], grain: "u" }); p = e; } a = Math.max(a, s1); } }
}
/** A picture from the sheet on a quad a b c d (going round), facing out. */
export function pic(faces, uv, a, b, c, d, out) { const f = flat(); f.quad(a, b, c, d, [1, 1, 1], { out }); const g = f.done(), P = (k) => [g.p[k * 3], g.p[k * 3 + 1], g.p[k * 3 + 2]], far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), U = [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]], from = [a, b, c, d]; for (let k = 0; k < 4; k++) { const j = from.findIndex((q) => far(q, P(k)) < 1e-3); g.t[k * 2] = U[j][0]; g.t[k * 2 + 1] = U[j][1]; } faces.push(g); }
/** A flat picture standing in a wall frame W at (a, y) of w by h, d out. */
export const wpic = (faces, uv, W, a, y, w, h, d) => pic(faces, uv, W.pt(a - w / 2, y - h / 2, d), W.pt(a + w / 2, y - h / 2, d), W.pt(a + w / 2, y + h / 2, d), W.pt(a - w / 2, y + h / 2, d), W.out);

/** Everything one part of the town is made of, in its own frame: shapes by material, pictures, cloth, the rooms seen through windows, soft lights, real lights. */
export function kit() { return { b: bag(), faces: [], flags: [], rooms: [], shines: [], lights: [], solid: [] }; }
/** Put kit q into kit k, turned yaw degrees and moved to o (only for kits with no rooms). */
export function into(k, q, o, yaw = 0) {
    const F = turned(WORLD, [0, yaw, 0]), P = (p) => G.at(o, F, p[0], p[1], p[2]);
    k.b.by.solid.push(...q.b.by.solid.map((g) => place(g, o, F))); k.b.by.lamp.push(...q.b.by.lamp.map((g) => G.place(g, o, F))); k.faces.push(...q.faces.map((g) => place(g, o, F))); k.flags.push(...q.flags.map((g) => place(g, o, F)));
    q.shines.forEach(([x, y, z, s, c, f]) => { const v = P([x, y, z]); k.shines.push([v[0], v[1], v[2], s, c, f]); }); q.lights.forEach(([x, y, z, s]) => { const v = P([x, y, z]); k.lights.push([v[0], v[1], v[2], s]); });
    q.solid.forEach(([x, z, r]) => { const v = P([x, 0, z]); k.solid.push([v[0], v[2], r]); });
}

/** A sign board with a name in light, painted on a canvas region (sheet.put). kind: the board's colors. */
export function signArt(names, w, h, text, { bg = ["#14387E", "#081B45"], ink = "#FFF3D6", glow = "#F2B33D", font = 800, size = 0.62, edge = null, sub = null, subInk = "#F2B33D" } = {}) {
    return names.put(w, h, (g, W, H) => {
        const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, bg[0]); q.addColorStop(1, bg[1]); g.fillStyle = q; g.fillRect(0, 0, W, H);
        if (edge) { g.strokeStyle = edge; g.lineWidth = Math.max(6, H * 0.05); g.beginPath(); g.roundRect(H * 0.08, H * 0.08, W - H * 0.16, H - H * 0.16, H * 0.14); g.stroke(); }
        g.textAlign = "center"; g.textBaseline = "middle"; let s = H * size * (sub ? 0.8 : 1); do { g.font = font + " " + s + "px " + FT; s -= 2; } while (g.measureText(text).width > W * 0.86); const y = sub ? H * 0.38 : H / 2 + H * 0.03;
        if (glow) { g.shadowColor = glow; for (const b of [H * 0.22, H * 0.09]) { g.shadowBlur = b; g.fillStyle = glow; g.fillText(text, W / 2, y); } g.shadowBlur = 0; }
        g.fillStyle = ink; g.fillText(text, W / 2, y);
        if (sub) { let t = H * 0.2; do { g.font = "700 " + t + "px " + FT; t -= 1; } while (g.measureText(sub).width > W * 0.84); g.fillStyle = subInk; g.fillText(sub, W / 2, H * 0.75); }
    });
}
/** The ring anchor (brand/logo.svg), drawn in a box of side s at x, y. */
export function anchorMark(g, x, y, s, { gold = "#F2B33D", white = "#F8F6F0", blue = "#2B5BA8", soft = "#C9D8EA" } = {}) {
    g.save(); g.translate(x, y); g.scale(s / 512, s / 512); g.lineCap = "round"; g.fillStyle = "none";
    const arc = (d, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(new Path2D(d)); };
    arc("M101.9 317.8 A170 170 0 0 1 101.9 174.2", blue, 30); arc("M410.1 174.2 A170 170 0 0 1 410.1 317.8", blue, 30); arc("M400.2 336.1 A170 170 0 0 1 111.8 336.1", gold, 30);
    arc("M353.0 190.0 A112 112 0 0 1 358.3 291.6", soft, 28); arc("M153.7 291.6 A112 112 0 0 1 159.0 190.0", soft, 28); arc("M352.0 303.7 A112 112 0 0 1 160.0 303.7", white, 28); arc("M256 160 L256 344", white, 28); arc("M204 200 L308 200", white, 24);
    g.beginPath(); g.arc(256, 122, 30, 0, TAU); g.strokeStyle = gold; g.lineWidth = 22; g.stroke(); g.restore();
}

/** A marquee: a board with bulbs all round in a brass frame, its face on the sheet. Made facing +z with its middle at 0, y; w by h. Into kit k. */
export function marquee(k, uv, y, w, h, { frame = mul(NAVY, 0.62), bulbA = WARM, bulbB = CREAM, deep = 24, legs = 0 } = {}) {
    const f = flat(), m = flat(), T = (x0, y0, z0, x1, y1, z1, c, e = 1.2, q = f) => q.beam([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], WORLD, [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], c, e);
    const W = w / 2, H = h / 2; T(-W - 16, y - H - 14, -deep, W + 16, y + H + 14, -2, frame, 2);
    for (const [a, c, d, e] of [[-W - 24, -W - 16, -H - 20, H + 20], [W + 16, W + 24, -H - 20, H + 20], [-W - 24, W + 24, H + 14, H + 22], [-W - 24, W + 24, -H - 22, -H - 14]]) T(a, y + d, -deep - 2, c, y + e, 3, BRASS, 1.4, m);
    pic(k.faces, uv, [-W, y - H, -1.4], [W, y - H, -1.4], [W, y + H, -1.4], [-W, y + H, -1.4], [0, 0, 1]);
    const nx = Math.max(6, Math.round(w / 12)), ny = Math.max(3, Math.round(h / 12)); for (let i = 0; i <= nx; i++) for (const s of [1, -1]) k.b.put("lamp", ell([-W - 9 + ((2 * W + 18) * i) / nx, y + s * (H + 8), 1], [2.6, 2.6, 2.6], i % 2 ? bulbA : bulbB, { nu: 8, nv: 6 })); for (let i = 1; i < ny; i++) for (const s of [1, -1]) k.b.put("lamp", ell([s * (W + 9), y - H - 8 + ((2 * H + 16) * i) / ny, 1], [2.6, 2.6, 2.6], i % 2 ? bulbA : bulbB, { nu: 8, nv: 6 }));
    for (let i = 0; i < legs; i++) { const x = -W + (2 * W * (i + 0.5)) / legs; timber(m, [x, y - H - 14, -deep + 8], [x, y - H - 14 - 90, -deep + 8], 3, 3, IRON, 0.4); timber(m, [x, y - H - 104, -deep - 70], [x, y, -deep - 2], 2.2, 2.2, IRON, 0.4); }
    k.b.put("paint", f); k.b.put("metal", m); k.shines.push([0, y, 30, Math.max(w, h) * 1.25, mul(BRASS, 0.12)]);
}

/** An iron lamp post with a lantern (js/coastLand.js island()'s own), at x, z on the ground y0. */
export function lampPost(k, x, z, y0 = 0, s = 1) {
    const C = mul(rgb("#2B3A57"), 0.8), Y = (v) => y0 + v * s; k.b.put("metal", lathe([x, y0, z], [[13, 0], [13, 3], [11.4, 5], [11, 13], [8, 16], [6.4, 24], [7, 26], [4.4, 29], [3.9, 60], [3.3, 118], [5, 120], [5, 122], [3, 124], [2.4, 134]].map(([r, y]) => [r * s, y * s]), C, { nu: 16, wav: (q, v) => (v > 0.55 && v < 0.75 ? 1 + 0.06 * Math.cos(q * 10) : 1) }), tube([[x - 10, Y(114), z], [x + 10, Y(114), z]], 0.9, C, { nu: 6, nv: 2 }));
    const tmp = bag(), g = lantern(tmp, [x, Y(172), z], 1.15 * s); tmp.by.solid.forEach((q) => k.b.by.solid.push(q)); k.b.put("lamp", { ...g, c: g.c.map((_, i) => WARM[i % 3]) }); k.shines.push([x, Y(143), z, 90 * s, mul(WARM, 0.32), 17]); k.lights.push([x, Y(143), z, 0.55]); k.solid.push([x, z, 11]);
}
/** A park bench facing +z at 0: slats, iron ends. */
export function bench(k, x, z, yaw, w = 60) {
    const q = kit(), f = flat(), F = WORLD; for (let i = 0; i < 4; i++) f.beam([0, 19, -8 + i * 5.2], F, [w / 2, 1.2, 2.2], mul(CEDAR, 0.95 + 0.05 * i), 0.5, { ends: true }); const B = turned(F, [-12, 0, 0]); for (let i = 0; i < 3; i++) f.beam(G.at([0, 0, 0], F, 0, 28 + i * 6.6, -12.4 - i * 1.4), B, [w / 2, 2.5, 1], mul(CEDAR, 1 - 0.05 * i), 0.5, { ends: true }); q.b.put("wood", f);
    for (const s of [-w / 2 + 8, w / 2 - 8]) q.b.put("metal", tube([[s, 0, 9], [s, 9, 7], [s, 17.6, 9]], 1.5, IRON, { nu: 5, nv: 4 }), tube([[s, 0, -13], [s, 16, -9.6], [s, 45, -17.6]], 1.5, IRON, { nu: 5, nv: 5 }), tube([[s, 17.6, 9.6], [s, 17.6, -9.6]], 1.3, IRON, { nu: 5, nv: 1 }), tube([[s, 18, 9], [s, 30, 8], [s, 31.5, 0], [s, 30, -11]], 1.3, IRON, { nu: 5, nv: 6 }));
    q.solid.push([0, 0, w / 2]); into(k, q, [x, 0, z], yaw);
}
/** A flagpole with the brand's flag (js/coastLand.js island()'s own colors). */
export function flagpole(k, x, z, high = 262, alt = 0, y0 = 0) {
    const Y = (v) => y0 + v; k.b.put("paint", tube([[x, Y(4), z], [x, Y(high), z]], (t) => 3.6 - 1.6 * t, WHITE, { nu: 12, nv: 4 })); k.b.put("metal", ell([x, Y(high + 4), z], [5, 5, 5], BRASS, { nu: 14, nv: 10 }), lathe([x, Y(high - 3), z], [[3.4, 0], [3.4, 2], [2, 3]], BRASS, { nu: 12 })); k.b.put("stone", lathe([x, y0, z], [[17, 0], [17, 7], [15.4, 9], [11, 9], [10.4, 14], [8, 16]], STONE, { nu: 10 })); k.b.put("rope", tube([[x + 4, Y(high - 12), z], [x + 5.4, Y(high * 0.5), z + 1], [x + 4, Y(26), z]], 0.4, WHITE, { nu: 4, nv: 8, caps: false })); k.solid.push([x, z, 10]);
    const f = flat(), NV = mul(NAVY, 0.9), GD = rgb("#E3A32B"), n = 12, top = Y(high - 12); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const u0 = i / n, u1 = (i + 1) / n, y1 = top - j * 19, at = (u, y) => [x + 4 + u * 98, y, z]; f.quad(at(u0, y1 - 19), at(u1, y1 - 19), at(u1, y1), at(u0, y1), (j + alt) % 2 ? GD : NV, { out: [0, 0, 1] }); }
    const g = f.done(); for (let i = 0; i < g.t.length / 2; i++) { g.t[i * 2] = (g.p[i * 3] - x) / 60; g.t[i * 2 + 1] = (g.p[i * 3] - x - 4) / 98; } k.flags.push(g);
}
/** Pennants on a line from a to c, sagging d (js/coastWalk.js arches()'s pennants, on a rope). */
export function bunting(k, a, c, d, gap = 22, seed = 0) {
    const FLAG = ["#E3A32B", "#5FA4DC", "#E2584C", "#3DB277", "#8F74E0", "#F4F1EA"].map(rgb), L = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.max(2, Math.round(L / gap)), at = (t) => [mixN(a[0], c[0], t), mixN(a[1], c[1], t) - d * 4 * t * (1 - t), mixN(a[2], c[2], t)];
    k.b.put("rope", tube(at, 0.5, ROPE, { nu: 4, nv: Math.max(8, n), caps: false })); const y = flat(), dir = [(c[0] - a[0]) / L, 0, (c[2] - a[2]) / L], out = [-dir[2], 0, dir[0]];
    for (let i = 1; i < n; i++) { const p = at((i - 0.36) / n), e = at((i + 0.36) / n), m = at(i / n), h = 18, col = FLAG[(i + seed) % FLAG.length]; for (let r = 0; r < 3; r++) { const u0 = r / 3, u1 = (r + 1) / 3, q = (s, u) => { const b = s < 0 ? p : e; return [mixN(b[0], m[0], u), mixN(b[1], m[1], u) - h * u, mixN(b[2], m[2], u)]; }; y.quad(q(-1, u1), q(1, u1), q(1, u0), q(-1, u0), col, { out }); } }
    const g = y.done(); for (let i = 0; i < g.t.length / 8; i++) { const r = i % 3; for (let j = 0; j < 4; j++) { const low = g.p[(i * 4 + j) * 3 + 1], ys = [0, 1, 2, 3].map((q) => g.p[(i * 4 + q) * 3 + 1]), mid = ys.reduce((s, v) => s + v, 0) / 4; g.t[(i * 4 + j) * 2] = j * 0.2 + i * 0.37; g.t[(i * 4 + j) * 2 + 1] = ((low < mid ? r + 1 : r) / 3) * 0.55; } } k.flags.push(g);
}
/** A round piling down into the water (js/coastWalk.js's own). */
export function piling(k, x, z, top, r = 5.4, wound = true, sea = -46) { k.b.put("wood", tube([[x, sea - 40, z], [x, sea + 16, z], [x, top, z]], r, (u, v) => (v < 0.68 ? mul(tint(POST, rgb("#3F4A3C"), 0.5), 0.6) : mul(POST, 0.86)), { nu: 10, nv: 6, caps: false })); if (wound) for (let i = 0; i < 3; i++) k.b.put("rope", ring([x, top - 5 - i * 2.3, z], WORLD, r + 0.7, 1.15, ROPE, { nu: 4, nv: 12 })); }
/** A squared post with a brass cap (js/coastWalk.js's own). */
export function post(k, f, x, z, y0, y1, yaw, r = 3.9) { const F = turned(WORLD, [0, yaw / D2R, 0]), c = mul(POST, 0.9 + 0.16 * Math.sin(x * 7 + z)); f.beam([x, (y0 + y1) / 2, z], F, [r, (y1 - y0) / 2, r], [dark(c, 0.8), c], 0.8, { low: false }); f.beam([x, y1 + 1.1, z], F, [r + 1.5, 1.2, r + 1.5], light(c, 0.05), 0.6); k.b.put("metal", lathe([x, y1 + 2.2, z], [[r * 0.8, 0], [r * 0.8, 0.7], [1.3, 1.3], [1.2, 2], [2.4, 3], [2.75, 4.4], [2.3, 5.8], [1, 6.7], [0, 6.9]], BRASS, { nu: 10 })); }
export const sag = (a, b, d) => (t) => [mixN(a[0], b[0], t), mixN(a[1], b[1], t) - d * 4 * t * (1 - t), mixN(a[2], b[2], t)];
/** What a board looks like after some years out here (js/coastWalk.js worn). */
export const worn = (rnd) => { const k = rnd(); return mul(k > 0.93 ? light(CEDAR, 0.12) : tint(CEDAR, rgb("#A59C90"), clamp(k * 0.9, 0.1, 0.75)), 0.72 + 0.42 * rnd()); };

/** An arch of lanterns over a way (js/coastWalk.js arches(), for one arch anywhere): at x, z, facing along yaw (radians), w half its width. Its lantern glass comes back in glass. */
export function arch(k, x0, z0, yaw, w, glassOut, seed = 0) {
    const FLAG = ["#E3A32B", "#5FA4DC", "#E2584C", "#3DB277", "#8F74E0", "#F4F1EA"].map(rgb), px = Math.cos(yaw), pz = -Math.sin(yaw), top = 166, rise = 42, at = (t, y = 0) => [x0 + px * w * Math.cos(Math.PI * t), top + rise * Math.sin(Math.PI * t) + y, z0 + pz * w * Math.cos(Math.PI * t)], apex = at(0.5), F = turned(WORLD, [0, yaw / D2R, 0]), f = flat(), thru = [Math.sin(yaw), 0, Math.cos(yaw)], c = mul(POST, 1.02);
    for (const s of [1, -1]) {
        const x = x0 + px * w * s, z = z0 + pz * w * s, P = (a, y, d = 0) => [x + px * a * s + thru[0] * d, y, z + pz * a * s + thru[2] * d]; piling(k, x, z, -10, 7, false);
        f.beam([x, 76, z], F, [5.6, 92, 5.6], [mul(c, 0.8), c], 1.1); f.beam([x, 8, z], F, [9.5, 12, 9.5], mul(c, 0.82), 1.4); f.beam([x, 21, z], F, [8, 1.6, 8], mul(c, 0.95), 0.8); f.beam([x, 167, z], F, [8, 2.2, 8], c, 0.9); f.beam([x, 162, z], F, [6.8, 2, 6.8], mul(c, 0.86), 0.6);
        for (const y of [30, 150]) f.beam([x, y, z], F, [6.1, 1.7, 6.1], mul(IRON, 0.8), 0.3); timber(f, P(-3, 138), P(-30, 176), 3, 3.4, mul(c, 0.92), 0.6);
        k.b.put("metal", tube([P(5, 132), P(13, 140), P(20, 139), P(19, 133), P(16, 134)], 1.1, IRON, { nu: 6, nv: 16 }), tube([P(5, 120), P(8, 129), P(14, 137.6)], 0.9, IRON, { nu: 5, nv: 8 }), tube([P(19.4, 138), P(19.4, 131)], 0.5, IRON, { nu: 4, nv: 1 })); const l = P(19.4, 131); glassOut.push(lantern(k.b, l, 0.95)); k.shines.push([l[0], l[1] - 22, l[2], 60, mul(WARM, 0.3), 12]); k.solid.push([x, z, 10]);
    }
    for (const [d, y, hw, hh, m] of [[4.2, 0, 1.9, 5, 0.94], [-4.2, 0, 1.9, 5, 0.88], [0, 6.6, 7.4, 1.3, 1.06]]) k.b.put("wood", ...bent((t) => { const a = at(t, y); return [a[0] + thru[0] * d, a[1], a[2] + thru[2] * d]; }, hw, hh, 24, mul(c, m), thru));
    for (let i = 1; i < 8; i++) { const p = at(i / 8); f.beam(p, F, [2.4, 3.4, 2.6], mul(c, 0.7), 0); }
    k.b.put("wood", f); k.b.put("metal", tube([[apex[0], apex[1] - 4, apex[2]], [apex[0], apex[1] - 14, apex[2]]], 0.6, IRON, { nu: 5, nv: 1 })); glassOut.push(lantern(k.b, [apex[0], apex[1] - 13, apex[2]], 1.25)); k.shines.push([apex[0], apex[1] - 40, apex[2], 80, mul(WARM, 0.34), 15]); k.lights.push([apex[0], apex[1] - 40, apex[2], 0.6]);
    bulbs(k.b, at(0.03, 12), at(0.5, 14), -14, 18); bulbs(k.b, at(0.5, 14), at(0.97, 12), -14, 18);
    const y = flat(); for (let i = 1; i < 12; i++) { if (i === 6) continue; const a = at((i - 0.36) / 12, -6), e = at((i + 0.36) / 12, -6), m = at(i / 12, -6), h = 20, col = FLAG[(i + seed) % FLAG.length]; for (let r = 0; r < 3; r++) { const u0 = r / 3, u1 = (r + 1) / 3, p = (s, u) => { const q = s < 0 ? a : e; return [mixN(q[0], m[0], u), mixN(q[1], m[1], u) - h * u, mixN(q[2], m[2], u)]; }; y.quad(p(-1, u1), p(1, u1), p(1, u0), p(-1, u0), col, { out: thru }); } }
    const g = y.done(); for (let i = 0; i < g.t.length / 8; i++) { const r = i % 3; for (let j = 0; j < 4; j++) { const low = g.p[(i * 4 + j) * 3 + 1], ys = [0, 1, 2, 3].map((q) => g.p[(i * 4 + q) * 3 + 1]), mid = ys.reduce((s, v) => s + v, 0) / 4; g.t[(i * 4 + j) * 2] = j * 0.2 + i * 0.37; g.t[(i * 4 + j) * 2 + 1] = ((low < mid ? r + 1 : r) / 3) * 0.55; } } k.flags.push(g);
}
void surf; void lerp; void dice;

/** A joined shape in n parts, each triangle where pick(x, y, z, top) of its middle, and of its highest point, says. */
export function cut(g, n, pick) {
    const V = g.p.length / 3, to = Array.from({ length: n }, () => ({ i: [], at: new Map() })); for (let t = 0; t < g.i.length; t += 3) { const m = [0, 0, 0, -Infinity]; for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) m[a] += g.p[g.i[t + k] * 3 + a] / 3; for (let k = 0; k < 3; k++) m[3] = Math.max(m[3], g.p[g.i[t + k] * 3 + 1]); const q = to[pick(...m)]; for (let k = 0; k < 3; k++) { const v = g.i[t + k]; let at = q.at.get(v); if (at === undefined) q.at.set(v, (at = q.at.size)); q.i.push(at); } }
    return to.map((q, part) => ({ ...q, part })).filter((q) => q.i.length).map((q) => { const o = { ...g, part: q.part, i: new Uint32Array(q.i) }, from = [...q.at.keys()]; for (const key of Object.keys(g)) { const a = g[key]; if (key === "i" || !ArrayBuffer.isView(a) || a.length % V) continue; const w = a.length / V, b = new a.constructor(from.length * w); from.forEach((v, j) => { for (let c = 0; c < w; c++) b[j * w + c] = a[v * w + c]; }); o[key] = b; } return o; });
}
