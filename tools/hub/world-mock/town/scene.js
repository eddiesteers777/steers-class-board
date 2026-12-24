/* Mock-up only (Dec 23 2026, never hosted): the proposed town round the Main Lobby, built from the site's real 3D pieces, for pictures (town.html, shoot.mjs).
   Places: tools/hub/world-mock/layout.js. The light, sky, sea, plants, surfaces, the Arcade and the Wardrobe from outside, the doors, the gateway, the arches, the lanterns
   and the lighthouse are the site's own modules, imported as they are (nothing in js/ is changed). New here: the Main Lobby (lobby.js), the ferry (ferry.js), the square,
   the promenade, the dock and its kiosk, and where everything stands. buildTown(canvas) -> { view(name), set(state), info() }. */
import * as T from "/js/vendor/three.min.js?v=3";
import * as M from "/js/vendor/three.more.min.js?v=1";
import * as G from "/js/shape3d.js?v=2";
import * as Buddy from "/js/buddy.js?v=2";
import { makeStage } from "/js/stage3d.js?v=2";
import { sheet, halos } from "/js/hallKit.js?v=5";
import { makeLight, heaven3, AIR, SUNNY, LAMPS } from "/js/coastLight.js?v=2";
import { skins, bag, flat, tube, lathe, ell, ring, ground, place, guess, join } from "/js/coastSkin.js?v=2";
import { gateway } from "/js/coastWalk.js?v=4";
import { tower, boulder } from "/js/coastTower.js?v=4";
import { heightAt } from "/js/coastMap.js?v=8";
import { building } from "/js/coastLand.js?v=7";
import { farIsle } from "/js/coastIsles.js?v=4";
import { makeSea } from "/js/seaWater.js?v=1";
import { createPlants } from "/js/outsidePlants.js?v=2";
import { makeCrowd } from "/js/crowd3d.js?v=3";
import { lookOf } from "/js/hubLook.js?v=4";
import { makeDoors, porch } from "/js/hallDoors.js?v=6";
import { stand } from "/js/hallKit.js?v=5";
import { LOBBY, SQUARE, ARCADE, WARDROBE, PROMENADE, DOCK, BERTH, LIGHT_Z } from "../layout.js";
import { kit, into, wall, lapped, pic, signArt, anchorMark, marquee, lampPost, bench, flagpole, bunting, piling, post, arch, worn, sag, WHITE, STONE, COOL, SAND, NAVY, GOLD, BRASS, IRON, WARM, CREAM, CEDAR, POST, ROPE, FT, dice, lantern, bulbs, timber, bent } from "./bits.js";
import { lobby, L as LB } from "./lobby.js";
import { ferry } from "./ferry.js";
const { rgb, tint, light, dark, mul, turned, WORLD, TAU, D2R, clamp, mixN, smooth, lerp } = G;
const SEA = -46, C = { nv: rgb("#081B45"), bl: rgb("#173F86"), lt: rgb("#B9D3EE"), am: rgb("#F2B33D") };

/* ---------- the town's island: a rounded block of land with a beach all round (js/coastMap.js landD's way, on the town's own map) ---------- */
const ISLE = { cx: -225, cz: 5, hx: 1525, hz: 955, r: 260 };
export function landD(x, z) {
    const qx = Math.abs(x - ISLE.cx) - (ISLE.hx - ISLE.r), qz = Math.abs(z - ISLE.cz) - (ISLE.hz - ISLE.r), b = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - ISLE.r, calm = 1 - 0.75 * smooth((z - 500) / 300);
    return b + calm * (15 * Math.sin(x * 0.0093 + z * 0.006) + 8 * Math.sin(x * 0.023 - z * 0.017 + 1.3));
}
const floorAt = (x, z) => (landD(x, z) < -78 ? 0 : heightAt(landD(x, z)));
/** Paved places: the square (round) and the ways and the promenade (boxes). */
const PAVE = [[-260, 40, 260, 200], [ARCADE.x[1] - 4, 352, -250, 488], [250, 352, WARDROBE.x[0] + 4, 488], [-110, 700, 110, 806], [PROMENADE.x[0], PROMENADE.z[0], PROMENADE.x[1], PROMENADE.z[1]]];
const onSquare = (x, z, pad = 0) => Math.hypot(x - SQUARE.x, z - SQUARE.z) < SQUARE.r + 10 + pad;
const onPave = (x, z, pad = 0) => onSquare(x, z, pad) || PAVE.some(([a, b, c, d]) => x > a - pad && x < c + pad && z > b - pad && z < d + pad);
const BOXES = [[LOBBY.x[0] - 20, LOBBY.z[0] - 20, LOBBY.x[1] + 20, 170], [ARCADE.x[0] - 30, ARCADE.z[0] - 30, ARCADE.x[1] + 20, ARCADE.z[1] + 30], [WARDROBE.x[0] - 20, WARDROBE.z[0] - 40, WARDROBE.x[1] + 30, WARDROBE.z[1] + 30]];
const under = (x, z, pad = 0) => BOXES.some(([a, b, c, d]) => x > a - pad && x < c + pad && z > b - pad && z < d + pad);
const onDock = (x, z, pad = 0) => (Math.abs(x) < DOCK.w / 2 + pad && z > DOCK.from.z - 10 && z < DOCK.to.z + 20 + pad) || (x > -160 - pad && x < -50 && z > 930 - pad && z < 1030 + pad);

export async function buildTown(canvas, o = {}) {
    const rest = async () => {}, S0 = makeStage(T, canvas, { shadows: false }), ren = S0.renderer, scene = new T.Scene(), world = new T.Group(); scene.add(world);
    ren.setPixelRatio(o.dpr || 1); ren.setSize(o.w || innerWidth, o.h || innerHeight, false); ren.info.autoReset = true;
    const cam = new T.PerspectiveCamera(50, (o.w || innerWidth) / (o.h || innerHeight), 4, 24000);
    const A = await makeLight(T, M, 0.82, { flat: true, box: [[-1900, -70, -1100], [1500, 1000, 1450]], ao: 2048 }); A.sunD.value.set(...G.unit([0.5, 0.27, 0.82])); A.haze.value = 7600;
    const S = await skins(T, M, A, rest);
    const stood = [], seaShapes = [], all = { lights: [], shines: [] };
    /** Draw a kit: its shapes, pictures and cloth, in group g (default: the world). */
    const draw = (k, matS, g = world, keep = true) => { const out = []; const s = k.b.solid(); if (s) { const x = S.mesh(s, S.solid); g.add(x); out.push(x); if (keep && g === world) seaShapes.push(s); } const l = k.b.lamp(); if (l) { const x = S.mesh(l, S.lamp); g.add(x); out.push(x); } if (k.faces.length && matS) { const x = S.mesh(G.merge(k.faces), matS); g.add(x); out.push(x); } if (k.flags.length) { const x = S.mesh(G.merge(k.flags), S.flag); g.add(x); out.push(x); } return out; };
    const keepLights = (k, F = null) => { const P = F ? (p) => { const v = new T.Vector3(...p).applyMatrix4(F); return [v.x, v.y, v.z]; } : (p) => p; k.shines.forEach(([x, y, z, s, c, f]) => { const v = P([x, y, z]); all.shines.push([v[0], v[1], v[2], s, c, f || 0]); }); k.lights.forEach(([x, y, z, s]) => { const v = P([x, y, z]); all.lights.push([v[0], v[1], v[2], s]); }); };

    /* ---------- pictures: every sign in the town, on one sheet (js/hallKit.js sheet) ---------- */
    const names = sheet(3072), U = {
        sign: names.put(1000, 250, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#14387E"); q.addColorStop(1, "#081B45"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 176px " + FT; g.shadowColor = "#F2B33D"; for (const b of [54, 22]) { g.shadowBlur = b; g.fillStyle = "#F2B33D"; g.fillText("ARCADE", w / 2, h / 2 + 8); } g.shadowBlur = 0; g.fillStyle = "#FFF3D6"; g.fillText("ARCADE", w / 2, h / 2 + 8); }),
        ward: names.put(600, 126, (g, w, h) => { g.fillStyle = "#2C1C52"; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 92px " + FT; g.shadowColor = "#A98BFF"; for (const b of [34, 14]) { g.shadowBlur = b; g.fillStyle = "#C9B6FF"; g.fillText("WARDROBE", w / 2, h / 2 + 6); } g.shadowBlur = 0; g.fillStyle = "#F6F0FF"; g.fillText("WARDROBE", w / 2, h / 2 + 6); }),
        name: signArt(names, 1320, 136, "MAIN LOBBY", { size: 0.74 }),
        banner: names.put(712, 184, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#FFC75E"); q.addColorStop(1, "#F29A2E"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = "#081B45"; g.lineWidth = 8; g.beginPath(); g.roundRect(12, 12, w - 24, h - 24, 22); g.stroke(); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#081B45"; g.font = "800 40px " + FT; g.fillText("NOW", w / 2, 52); g.font = "800 72px " + FT; g.fillText("Join live notes", w / 2, 118); }),
        clock: names.put(512, 512, (g, w) => { g.fillStyle = "#F1E9DA"; g.fillRect(0, 0, w, w); const c = w / 2; g.beginPath(); g.arc(c, c, c - 6, 0, TAU); const q = g.createRadialGradient(c, c * 0.8, 10, c, c, c); q.addColorStop(0, "#173F86"); q.addColorStop(1, "#081B45"); g.fillStyle = q; g.fill(); g.lineWidth = 12; g.strokeStyle = "#F2B33D"; g.stroke(); for (let i = 0; i < 60; i++) { const a = (i * TAU) / 60, l = i % 5 ? 12 : 34, r = c - 26; g.strokeStyle = i % 5 ? "#C9D8EA" : "#F2B33D"; g.lineWidth = i % 5 ? 4 : 11; g.beginPath(); g.moveTo(c + Math.sin(a) * r, c - Math.cos(a) * r); g.lineTo(c + Math.sin(a) * (r - l), c - Math.cos(a) * (r - l)); g.stroke(); } anchorMark(g, c - 120, c - 112, 240); const hand = (a, l, wd, col) => { g.strokeStyle = col; g.lineWidth = wd; g.lineCap = "round"; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.sin(a) * l, c - Math.cos(a) * l); g.stroke(); }; hand((-55 * TAU) / 360 + TAU, 120, 16, "#F2B33D"); hand((60 * TAU) / 360, 175, 10, "#FFE9B0"); g.beginPath(); g.arc(c, c, 14, 0, TAU); g.fillStyle = "#F2B33D"; g.fill(); }),
        kiosk: signArt(names, 760, 150, "Ferry to My Path", { size: 0.56, edge: "#F2B33D" }),
        times: names.put(300, 380, (g, w, h) => { g.fillStyle = "#0B2150"; g.fillRect(0, 0, w, h); g.strokeStyle = "#F2B33D"; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = "#F2B33D"; g.textAlign = "center"; g.font = "800 46px " + FT; g.fillText("FERRY", w / 2, 70); g.fillStyle = "#FFF3D6"; g.font = "700 34px " + FT; ["To the", "Lighthouse", "", "About 10 s"].forEach((t, i) => g.fillText(t, w / 2, 140 + i * 50)); g.fillStyle = "#46D08A"; g.beginPath(); g.arc(w / 2, 330, 14, 0, TAU); g.fill(); }),
        off: signArt(names, 640, 200, "Not running today", { size: 0.5, edge: "#F2B33D", glow: null, bg: ["#1B4897", "#0A1F4F"] }),
        gateOut: signArt(names, 640, 140, "To My Path", { size: 0.6 }), gateHome: signArt(names, 640, 140, "Main Lobby", { size: 0.6 }),
        fname: names.put(560, 96, (g, w, h) => { g.fillStyle = "#F3EBDD"; g.fillRect(0, 0, w, h); g.fillStyle = "#1B3A78"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 60px " + FT; g.fillText("MY PATH FERRY", w / 2, h / 2 + 3); }),
        mark: names.put(256, 256, (g, w) => { g.fillStyle = "#0E2756"; g.fillRect(0, 0, w, w); g.strokeStyle = "#E3A32B"; g.lineWidth = 10; g.strokeRect(9, 9, w - 18, w - 18); anchorMark(g, 22, 26, w - 44, { blue: "#3B6BC0" }); }),
        notice: names.put(512, 120, (g, w, h) => { g.fillStyle = "#081B45"; g.fillRect(0, 0, w, h); g.fillStyle = "#F2B33D"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 64px " + FT; g.fillText("Class notices", w / 2, h / 2 + 4); }),
        posters: names.put(512, 256, (g, w, h) => { const cols = ["#F2B33D", "#46D08A", "#7FC4FF", "#E2584C", "#A98BFF", "#F4F1EA"]; g.fillStyle = "#2B3A57"; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const x = 8 + (i % 3) * 168, y = 8 + Math.floor(i / 3) * 124; g.fillStyle = cols[i]; g.fillRect(x, y, 158, 116); g.fillStyle = "rgba(8,27,69,.7)"; for (let j = 0; j < 4; j++) g.fillRect(x + 14, y + 20 + j * 22, 130 - j * 24, 9); } }),
        inside: names.put(420, 610, (g, w, h) => { const q = g.createRadialGradient(w * 0.5, h * 0.36, 10, w * 0.5, h * 0.42, h * 0.62); [[0, "#FFF6D8"], [0.25, "#C99A62"], [0.6, "#2A3566"], [1, "#0B1A47"]].forEach(([a, c]) => q.addColorStop(a, c)); g.fillStyle = q; g.fillRect(0, 0, w, h); }),
    };
    // the lobby inside, as seen through its windows: warm walls, the week's board, lamps (a painting, not a photograph)
    const inside = (() => { const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d"), q = g.createLinearGradient(0, 0, 0, 512); [[0, "#F7DDA6"], [0.45, "#D9A25E"], [0.7, "#8A5A34"], [1, "#3A2418"]].forEach(([a, b]) => q.addColorStop(a, b)); g.fillStyle = q; g.fillRect(0, 0, 1024, 512);
        g.fillStyle = "#4A2E1E"; g.fillRect(0, 360, 1024, 152); g.fillStyle = "#6A4430"; for (let x = 0; x < 1024; x += 64) g.fillRect(x + 6, 372, 52, 70); g.fillStyle = "#2A1A12"; g.fillRect(0, 470, 1024, 42);
        for (const x of [120, 900]) { g.fillStyle = "#1E2F66"; g.beginPath(); g.moveTo(x - 60, 470); g.lineTo(x - 60, 230); g.arc(x, 230, 60, Math.PI, 0); g.lineTo(x + 60, 470); g.fill(); g.fillStyle = "rgba(255,210,140,.55)"; g.fillRect(x - 46, 250, 92, 200); }
        g.fillStyle = "#0B2150"; g.fillRect(330, 170, 364, 220); g.fillStyle = "#F2B33D"; g.fillRect(330, 170, 364, 34); g.fillStyle = "rgba(201,216,234,.35)"; g.fillRect(352, 226, 150, 8);
        for (const x of [210, 512, 814]) { const r = g.createRadialGradient(x, 80, 4, x, 80, 150); r.addColorStop(0, "rgba(255,250,225,1)"); r.addColorStop(0.2, "rgba(255,220,150,.8)"); r.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = r; g.fillRect(x - 150, 0, 300, 260); g.fillStyle = "#3A2A1A"; g.fillRect(x - 1, 0, 2, 70); }
        const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; })();

    /* ---------- the ground: turf, a beach all round, wet sand at the water; paving lowered into it ---------- */
    const rnd = dice(31), land = kit(); land.plants = [];
    {
        const x0 = -2150, x1 = 1700, z0 = -1300, z1 = 1500, nu = 150, nv = 120;
        const g = ground(nu, nv, (u, v) => { const x = mixN(x0, x1, u), z = mixN(z0, z1, v), d = landD(x, z), dune = smooth(clamp((d + 150) / 60, 0, 1)) * smooth(clamp((-10 - d) / 40, 0, 1)) * (2.2 * Math.sin(x * 0.041 + 2 * Math.sin(z * 0.017)) * Math.sin(z * 0.047) + 1.5 * Math.sin(x * 0.09 - z * 0.07)), y = Math.max(-150, heightAt(d)) + dune + (d < -120 && !under(x, z, 20) && !onPave(x, z, 30) ? 2.2 * Math.sin(x * 0.023) * Math.sin(z * 0.019) : 0); return [x, onPave(x, z, 14) ? Math.min(y, -5) : under(x, z, 6) ? Math.min(y, -0.6) : y, z]; }, SAND, { round: false, flip: true });
        g.b = new Float32Array(g.p.length / 3).map((_, i) => clamp((landD(g.p[i * 3], g.p[i * 3 + 2]) + 142 + 12 * Math.sin(g.p[i * 3] * 0.031) * Math.sin(g.p[i * 3 + 2] * 0.027)) / 52, 0, 1)); land.b.put("land", g);
    }
    // the square: rings of cut stone round a brass compass, a low planted wall with four ways through it, lamps, benches
    {
        const P = SQUARE, R = P.r + 10, f = flat(), toward = { n: Math.PI, s: 0, w: -Math.PI / 2, e: Math.PI / 2 }, gaps = [[toward.n, 0.92], [toward.s, 0.4], [toward.w, 0.46], [toward.e, 0.46]], inGap = (a, pad = 0) => gaps.some(([c, w]) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))) < w + pad), polar = (a, r, y) => [P.x + r * Math.sin(a), y, P.z + r * Math.cos(a)];
        land.b.put("stone", lathe([P.x, 0, P.z], [[R, -26], [R, -1.2], [0, -1.2]], mul(STONE, 0.66), { nu: 72 }));
        for (let r = 30, kk = 0; r < R - 4; r += 23, kk++) { const n = Math.round((TAU * (r + 11)) / 35); for (let i = 0; i < n; i++) { const j = 0.55, r0 = r + j, r1 = Math.min(R - 1, r + 23 - j), a0 = ((i + (kk % 2) / 2) * TAU) / n + j / (r + 11), a1 = ((i + 1 + (kk % 2) / 2) * TAU) / n - j / (r + 11), m = (a0 + a1) / 2; if (r < 66) continue; const c = mul(tint(STONE, rnd() > 0.55 ? SAND : COOL, 0.5 * rnd()), 0.84 + 0.32 * rnd()), y = 0.35 + 0.5 * rnd(), e = 0.7, am = e / (r + 11);
            f.quad(polar(a0 + am, r0 + e, y), polar(a1 - am, r0 + e, y), polar(a1 - am, r1 - e, y), polar(a0 + am, r1 - e, y), c, { out: [0, 1, 0] }); f.quad(polar(a0, r0, y - 1), polar(a1, r0, y - 1), polar(a1 - am, r0 + e, y), polar(a0 + am, r0 + e, y), mul(c, 0.8), { out: [-Math.sin(m), 1, -Math.cos(m)] }).quad(polar(a0, r1, y - 1), polar(a1, r1, y - 1), polar(a1 - am, r1 - e, y), polar(a0 + am, r1 - e, y), mul(c, 0.8), { out: [Math.sin(m), 1, Math.cos(m)] }); } }
        land.b.put("stone", f, lathe([P.x, 0, P.z], [[66, -1], [66, 1.1], [65, 1.5], [59, 1.5], [59, 1.1]], mul(STONE, 1.05), { nu: 48 }), lathe([P.x, 0, P.z], [[58, 1.15], [0, 1.15]], mul(NAVY, 0.55), { nu: 48 }));
        for (const r of [57, 40, 14]) land.b.put("metal", lathe([P.x, 0, P.z], [[r, 1.1], [r - 0.2, 1.7], [r - 1.8, 1.7], [r - 2, 1.1]], BRASS, { nu: 48 })); { const star = flat(); for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16 + Math.PI, l = i % 2 ? 20 : i % 4 ? 33 : 54, p = (b, d, y = 1.6) => [P.x + d * Math.sin(b), y, P.z + d * Math.cos(b)], tip = p(a, l), mid = [P.x, 3, P.z]; for (const q of [1, -1]) star.quad(mid, p(a + (q * TAU) / 32, 9), tip, tip, q > 0 ? light(BRASS, 0.1) : dark(BRASS, 0.55), { out: [0, 1, 0] }); } land.b.put("metal", star); for (let i = 0; i < 32; i++) { const a = (i * TAU) / 32, q = flat(); q.beam([P.x + 48.5 * Math.sin(a), 1.4, P.z + 48.5 * Math.cos(a)], turned(WORLD, [0, a / D2R, 0]), [i % 4 ? 0.4 : 0.9, 0.3, i % 4 ? 3 : 6.4], BRASS, 0); land.b.put("metal", q); } }
        // the planted wall
        const W = P.r + 22, N = 64; for (let i = 0; i < N; i++) { const a0 = (TAU * i) / N, a1 = (TAU * (i + 1)) / N, m = (a0 + a1) / 2; if (inGap(m)) continue; const [ax, , az] = polar(m, W, 0), w = flat(), F = turned(WORLD, [0, m / D2R, 0]), Lh = (W * (a1 - a0)) / 2;
            for (const [y, h, o2] of [[-9, 9, 0], [5, 5, (i % 2) * 0.12]]) for (const s of [-0.5, 0.5]) { const c = mul(tint(STONE, rnd() > 0.5 ? COOL : SAND, 0.35 * rnd()), 0.72 + 0.22 * rnd()); w.beam(G.at([ax, y, az], F, Lh * (s + o2), 0, 0), F, [Lh / 2 - 0.3, h, 12], c, 0.9, { low: false }); } for (const s of [1, -1]) w.beam(G.at([ax, 12, az], F, 0, 0, s * 10.6), F, [Lh + 0.6, 2, 3.8], mul(STONE, 1.02), 0.9); land.b.put("stone", w); const e = flat(); e.quad(polar(a0, W - 8, 11.5), polar(a1, W - 8, 11.5), polar(a1, W + 8, 11.5), polar(a0, W + 8, 11.5), rgb("#4A3A28"), { out: [0, 1, 0] }); land.b.put("sand", e);
            land.plants.push(i % 3 === 0 ? ["bush", ax, az, 13 + rnd() * 3, 12] : ["flowers", ax, az, 13 + rnd() * 6, 12]); }
        for (const [c, w] of gaps) for (const s of [1, -1]) { const a = c + s * (w - 0.015), [x, , z] = polar(a, W, 0), g = flat(), F = turned(WORLD, [0, a / D2R, 0]); g.beam([x, -10, z], F, [15, 18, 15], mul(STONE, 0.84), 1.2); g.beam([x, 18, z], F, [13, 10, 13], mul(STONE, 0.94), 1.2); g.beam([x, 30, z], F, [16.5, 2.4, 16.5], mul(STONE, 1.06), 1.2); g.beam([x, 34, z], F, [12.5, 1.6, 12.5], STONE, 0.9); land.b.put("stone", g, lathe([x, 35, z], [[8, 0], [8, 2], [4.4, 4], [4, 6], [6, 8], [9.4, 12], [10.6, 17], [9.4, 22.4], [5.6, 26.6], [0, 28]], mul(STONE, 1.02), { nu: 20 })); land.solid.push([x, z, 20]); }
        for (const [c, w] of gaps) for (const s of [1, -1]) { const a = c + s * (w + 0.2), [x, , z] = polar(a, P.r - 30, 0); lampPost(land, x, z); }
        for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) { const [x, , z] = polar(a, P.r - 70, 0); bench(land, x, z, Math.atan2(P.x - x, P.z - z) / D2R); }
        for (const a of [Math.PI / 4 + 0.32, (7 * Math.PI) / 4 - 0.32]) { const [x, , z] = polar(a, P.r - 64, 0); land.b.put("stone", lathe([x, 0, z], [[24, 0], [24, 22], [21, 24], [21, 20], [0, 20]], mul(STONE, 0.9), { nu: 24 })); land.plants.push(["palm", x, z, 170 + 30 * rnd(), 20, a + Math.PI]); land.solid.push([x, z, 26]); }
        // the notice board for the class: a round column with posters and its name
        { const x = P.x + 172, z = P.z + 136, col = mul(rgb("#1E3E7E"), 0.85); land.b.put("paint", lathe([x, 0, z], [[26, 0], [26, 8], [23, 10], [23, 150], [27, 152], [27, 160], [20, 166], [12, 176], [0, 180]], col, { nu: 28 })); land.b.put("metal", lathe([x, 180, z], [[3, 0], [3, 8], [6, 12], [0, 20]], BRASS, { nu: 10 }));
            for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + 0.3, a1 = a + TAU / 6 - 0.08, r = 23.9 / Math.cos((a1 - a) / 2), P2 = (b, y) => [x + r * Math.sin(b), y, z + r * Math.cos(b)], u0 = U.posters.u0 + ((U.posters.u1 - U.posters.u0) * (i % 3)) / 3, u1 = u0 + (U.posters.u1 - U.posters.u0) / 3, vm = (U.posters.v0 + U.posters.v1) / 2, uv = i < 3 ? { u0, u1, v0: vm, v1: U.posters.v1 } : { u0, u1, v0: U.posters.v0, v1: vm }; pic(land.faces, uv, P2(a1, 30), P2(a, 30), P2(a, 118), P2(a1, 118), [Math.sin((a + a1) / 2), 0, Math.cos((a + a1) / 2)]); }
            for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4 + Math.PI / 4, a1 = a + TAU / 4 - 0.1, r = 27.5 / Math.cos((a1 - a) / 2), P2 = (b, y) => [x + r * Math.sin(b), y, z + r * Math.cos(b)]; pic(land.faces, U.notice, P2(a, 152.4), P2(a1, 152.4), P2(a1, 159.6), P2(a, 159.6), [Math.sin((a + a1) / 2), 0, Math.cos((a + a1) / 2)]); } land.solid.push([x, z, 30]); }
    }
    // paving for the ways and the promenade: flags of stone on a bed, never over the square's own stones
    for (const [a, b, c, d] of PAVE) { const f = flat(), base = flat(); base.beam([(a + c) / 2, -8, (b + d) / 2], WORLD, [(c - a) / 2, 8, (d - b) / 2], mul(STONE, 0.62), 0.6, { low: false }); land.b.put("stone", base); const s = 38;
        for (let x = a; x < c - 4; x += s) for (let z = b; z < d - 4; z += s * 0.8) { const x1 = Math.min(c, x + s), z1 = Math.min(d, z + s * 0.8), mx = (x + x1) / 2, mz = (z + z1) / 2; if (onSquare(mx, mz, 8)) continue; const col = mul(tint(STONE, rnd() > 0.5 ? SAND : COOL, 0.45 * rnd()), 0.82 + 0.3 * rnd()); f.beam([mx, 0.1, mz], WORLD, [(x1 - x) / 2 - 0.8, 0.5 + 0.2 * rnd(), (z1 - z) / 2 - 0.8], col, 0.5, { low: false }); } land.b.put("stone", f); }
    // the promenade: a low sea wall with a white rail, lamps and bunting, a way down to the dock
    { const z = PROMENADE.z[1] + 4, gap = DOCK.w / 2 + 8, f = flat(), rail = flat(); for (let x = PROMENADE.x[0]; x < PROMENADE.x[1];) { const e = Math.min(PROMENADE.x[1], x + 40 + rnd() * 26); if (!(x < gap && e > -gap)) f.beam([(x + e) / 2, -10, z], WORLD, [(e - x) / 2 - 0.3, 22, 9], mul(tint(STONE, COOL, rnd() * 0.5), 0.72 + 0.2 * rnd()), 1, { low: false }); x = e; }
        for (const [x0, x1] of [[PROMENADE.x[0], -gap], [gap, PROMENADE.x[1]]]) { f.beam([(x0 + x1) / 2, 13, z], WORLD, [(x1 - x0) / 2, 2, 11], mul(STONE, 1.04), 0.9); for (let x = x0 + 4; x <= x1 - 4; x += 42) rail.beam([x, 30, z], WORLD, [1.6, 16, 1.6], WHITE, 0.4); for (const y of [44, 30]) land.b.put("paint", tube([[x0, y, z], [x1, y, z]], 1.4, WHITE, { nu: 6, nv: 2 })); }
        land.b.put("stone", f); land.b.put("paint", rail); const lamps = []; for (let x = PROMENADE.x[0] + 60; x < PROMENADE.x[1]; x += 230) { if (Math.abs(x) < 120) continue; lampPost(land, x, z - 22); lamps.push([x, 172 - 14, z - 22]); } for (let i = 0; i < lamps.length - 1; i++) if (lamps[i + 1][0] - lamps[i][0] < 300) bunting(land, lamps[i], lamps[i + 1], 22, 26, i);
        for (let x = PROMENADE.x[0] + 170; x < PROMENADE.x[1]; x += 230) { if (Math.abs(x) < 200) continue; bench(land, x, z - 40, 180); } }
    // rocks along the beach, more where the waves come in, never under the dock
    for (let i = 0, kk = 0; i < 90 && kk < 3000; kk++) { const x = mixN(-2000, 1550, rnd()), z = mixN(-1200, 1250, rnd()), d = landD(x, z); if (d < -40 || d > 40 || onDock(x, z, 40) || (z > 700 && Math.abs(x) < 220)) continue; const n = 1 + Math.floor(rnd() * 3); for (let j = 0; j < n; j++) { const r = (7 + rnd() ** 2 * 26) * (j ? 0.55 : 1), a = rnd() * TAU, X = x + j * 20 * Math.sin(a), Z = z + j * 20 * Math.cos(a); land.b.put("rock", boulder(X, heightAt(landD(X, Z)) - r * 0.1, Z, r, rnd)); } i++; }
    // where things grow: palms near the beach, round trees and pines inland behind the buildings, bushes and flowers on the grass
    { const planted = [], free = (x, z, r) => planted.every(([a, b, q]) => Math.hypot(x - a, z - b) > q + r), plant = (n, lo, hi, pad, make, zMax = 2000) => { for (let i = 0, kk = 0; i < n && kk < 4000; kk++) { const x = mixN(-2000, 1550, rnd()), z = mixN(-1200, 1250, rnd()), d = landD(x, z); if (z > zMax || d < lo || d > hi || under(x, z, pad) || onPave(x, z, pad) || onDock(x, z, pad) || !free(x, z, pad)) continue; make(x, z, d); i++; } };
        plant(34, -190, -88, 36, (x, z) => { land.plants.push(["palm", x, z, 150 + rnd() * 70, 0, Math.atan2(x - ISLE.cx, z - ISLE.cz) + (rnd() - 0.5)]); planted.push([x, z, 34]); });
        plant(46, -900, -170, 44, (x, z) => { const h = 90 + rnd() * 70; land.plants.push(rnd() > 0.6 ? ["pine", x, z, h * 1.2, 0] : ["tree", x, z, h, 0]); planted.push([x, z, 44]); }, 660);
        plant(90, -900, -112, 14, (x, z) => land.plants.push(["bush", x, z, 12 + rnd() * 12, 0])); plant(80, -900, -112, 8, (x, z) => land.plants.push(["flowers", x, z, 12 + rnd() * 8, 0])); }
    draw(land, null); keepLights(land);

    /* ---------- the dock: a boardwalk out over the water, a gateway, two arches of lanterns, the kiosk on its own deck, bollards at the berth ---------- */
    const dock = kit(), glass = []; {
        const hw = DOCK.w / 2, z0 = DOCK.from.z, z1 = DOCK.to.z, f = flat(), nails = flat(), n = Math.round((z1 - z0) / 11.4), step = (z1 - z0) / n, r = dice(7);
        for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) * step, y = -1.7 - r() * 0.5, F = turned(WORLD, [0, 90 + (r() - 0.5) * 0.6, 0]); f.beam([(r() - 0.5) * 2, y, z], F, [step * 0.5 - 0.42, 1.7, hw + 1 + r() * 2], worn(r), 0.55, { low: false }); for (const s of [-0.86, -0.3, 0.3, 0.86]) for (const e of [-0.24, 0.24]) { const q = (a, c2) => [s * hw + a, y + 1.78, z + e * step + c2]; nails.quad(q(-0.42, -0.42), q(0.42, -0.42), q(0.42, 0.42), q(-0.42, 0.42), mul(IRON, 1.5), { out: [0, 1, 0] }); } }
        for (const s of [1, 0, -1]) timber(f, [s * (hw - 9), -9.4, z0], [s * (hw - 9), -9.4, z1], 3.4, 5.6, mul(POST, 0.7), 0.6, { ends: false });
        for (let z = z0 + 30; z <= z1; z += 56) { for (const s of [1, -1]) { const x = s * (hw - 9); if (landD(x, z) > -30) piling(dock, x, z, -14, 5.4); } if (landD(0, z) > -20) { timber(f, [hw - 9, -16, z], [-hw + 9, SEA + 5, z], 1.6, 3, mul(POST, 0.62), 0); timber(f, [-hw + 9, -16, z], [hw - 9, SEA + 5, z], 1.6, 3, mul(POST, 0.56), 0); } }
        // posts, a handrail, rope and bulbs along both sides, open where the gangway and the kiosk's deck are
        const open = (s, z) => (s > 0 && z > 1150 && z < 1245) || (s < 0 && z > 930 && z < 1030) || z < 905; for (const s of [1, -1]) for (let z = z0 + 26; z < z1 - 10; z += 56) { const x = s * (hw + 2), e = z + 56; if (open(s, z)) continue; post(dock, f, x, z, -12, 41, 0); if (e < z1 && !open(s, e)) { dock.b.put("wood", ...bent((t) => [x, 38.4, mixN(z, e, t)], 4.2, 1.3, 4, mul(worn(r), 1.02)), ...bent((t) => [x, 34.6, mixN(z, e, t)], 1.2, 2.4, 4, mul(POST, 0.9))); dock.b.put("rope", tube(sag([x, 24, z], [x, 24, e], 5.5), 1.35, ROPE, { nu: 6, nv: 8, caps: false })); bulbs(dock.b, [x, 33, z], [x, 33, e], 3.4, 24); } }
        // the end: a cross beam and two bollards at the berth
        f.beam([0, -3, z1 + 3], WORLD, [hw + 2, 4, 3], mul(POST, 0.8), 0.6); for (const z of [1158, 1240]) { dock.b.put("metal", lathe([hw - 10, 0, z], [[7, 0], [7, 3], [5, 5], [4.6, 14], [7.4, 17], [7.4, 20], [0, 21]], mul(IRON, 1.1), { nu: 14 })); dock.solid.push([hw - 10, z, 9]); }
        // the kiosk's deck
        { const x0 = -160, x1 = -hw, za = 930, zb = 1030; for (let x = x0; x < x1; x += 11.4) f.beam([x + 5.7, -1.9, (za + zb) / 2], WORLD, [5.3, 1.7, (zb - za) / 2], worn(r), 0.55, { low: false }); for (const [x, z] of [[x0 + 8, za + 8], [x0 + 8, zb - 8], [x1 - 6, za + 8], [x1 - 6, zb - 8], [x0 + 8, (za + zb) / 2]]) piling(dock, x, z, -6, 5.6); for (const z of [za + 4, zb - 4]) for (let x = x0 + 6; x < x1 - 10; x += 52) { post(dock, f, x, z, -12, 38, Math.PI / 2); dock.b.put("rope", tube(sag([x, 24, z], [Math.min(x + 52, x1 - 4), 24, z], 4), 1.3, ROPE, { nu: 6, nv: 8, caps: false })); } post(dock, f, x0 + 4, (za + zb) / 2, -12, 38, 0); dock.b.put("rope", tube(sag([x0 + 4, 24, za + 4], [x0 + 4, 24, zb - 4], 4), 1.3, ROPE, { nu: 6, nv: 8, caps: false })); }
        dock.b.put("wood", f); dock.b.put("metal", nails);
        // the gateway onto the dock, with the way out on one side and the way home on the other (js/coastWalk.js gateway)
        { const gb = bag(), gw = gateway(gb, U.gateOut, hw + 6), o3 = [DOCK.gate.x, 0, DOCK.gate.z]; for (let i = 0; i < 8; i += 2) { const uv = U.gateOut, to = U.gateHome; gw.face.t[i] = to.u0 + ((gw.face.t[i] - uv.u0) / (uv.u1 - uv.u0)) * (to.u1 - to.u0); gw.face.t[i + 1] = to.v0 + ((gw.face.t[i + 1] - uv.v0) / (uv.v1 - uv.v0)) * (to.v1 - to.v0); }
            dock.b.by.solid.push(...gb.by.solid.map((q) => place(q, o3))); dock.b.by.lamp.push(...gb.by.lamp.map((q) => G.place({ ...q, c: q.c.map((_, i) => WARM[i % 3]) }, o3))); dock.faces.push(place(gw.face, o3)); gw.lamps.forEach(([a, y, c]) => { dock.shines.push([o3[0] + a, y, o3[2] + c, 60, mul(GOLD, 0.26), 12]); }); }
        arch(dock, 0, 1010, 0, hw + 12, glass, 0); arch(dock, 0, 1112, 0, hw + 12, glass, 3);
        for (const g of glass) dock.b.put("lamp", { ...g, c: g.c.map((_, i) => tint(WARM, CREAM, 0.4)[i % 3]) });
    }
    // the kiosk: a little booth, its counter window lit, the name on a board on its roof, the times on its side
    const kioskK = kit(); { const q = kit(), f = flat(), T2 = (x0, y0, z0, x1, y1, z1, c, e = 0.8) => f.beam([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], WORLD, [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2], c, e), nv = mul(NAVY, 0.85), w = 30, d = 26;
        T2(-w, 0, -d, w, 70, d, nv, 1); for (const s of [1, -1]) for (const y of [14, 42]) T2(-w + 6, y, s * (d + 0.4), w - 6, y + 22, s * (d + 1.4), mul(nv, 1.2), 0.5); T2(-w - 3, 68, -d - 3, w + 3, 74, d + 6, mul(CEDAR, 1.05), 0.8);
        for (const [x, z] of [[-w, -d], [w, -d], [-w, d], [w, d]]) T2(x - 3, 74, z - 3, x + 3, 132, z + 3, WHITE, 0.6); T2(-w + 3, 74, -d + 3, w - 3, 132, -d + 6, mul(nv, 1.1), 0.6); for (const s of [1, -1]) T2(s * (w - 1) - 2, 74, -d + 3, s * (w - 1) + 2, 132, d - 3, mul(nv, 1.1), 0.6);
        q.rooms.push({ at: [[-w + 3, 76, d - 1], [w - 3, 76, d - 1], [w - 3, 128, d - 1], [-w + 3, 128, d - 1]], n: [0, 0, 1], pic: [0, 0, 1, 1], span: [-90, 90, 0, 200], deep: 30, lit: 2.4 });
        T2(-w - 10, 132, -d - 12, w + 10, 138, d + 16, nv, 1); T2(-w - 11, 131, -d - 13, w + 11, 133, d + 17, rgb("#E3A32B"), 0.4); { const roof = flat(), y0 = 138, top = 160; roof.quad([-w - 10, y0, d + 16], [w + 10, y0, d + 16], [0, top, 0], [0, top, 0], mul(rgb("#4A5470"), 1), { out: [0, 1, 1] }).quad([w + 10, y0, -d - 12], [-w - 10, y0, -d - 12], [0, top, 0], [0, top, 0], rgb("#4A5470"), { out: [0, 1, -1] }).quad([w + 10, y0, d + 16], [w + 10, y0, -d - 12], [0, top, 0], [0, top, 0], rgb("#4A5470"), { out: [1, 1, 0] }).quad([-w - 10, y0, -d - 12], [-w - 10, y0, d + 16], [0, top, 0], [0, top, 0], rgb("#4A5470"), { out: [-1, 1, 0] }); q.b.put("shingle", roof); }
        for (const s of [1, -1]) timber(f, [s * 40, 150, 4], [s * 40, 200, 4], 2, 2, IRON, 0.3); T2(-62, 168, 0, 62, 206, 6, nv, 1); pic(q.faces, U.kiosk, [-58, 171, 6.4], [58, 171, 6.4], [58, 203, 6.4], [-58, 203, 6.4], [0, 0, 1]); pic(q.faces, U.kiosk, [58, 171, -0.4], [-58, 171, -0.4], [-58, 203, -0.4], [58, 203, -0.4], [0, 0, -1]); for (let i = 0; i <= 14; i++) for (const s of [1, -1]) q.b.put("lamp", ell([-60 + (120 * i) / 14, 187 + s * 21, 6.8], [1.8, 1.8, 1.8], i % 2 ? WARM : CREAM, { nu: 6, nv: 4 }));
        pic(q.faces, U.times, [w + 1.6, 12, d - 6], [w + 1.6, 12, -d + 6], [w + 1.6, 64, -d + 6], [w + 1.6, 64, d - 6], [1, 0, 0]); const lg = lantern(q.b, [-w - 4, 140, d + 10], 0.8); q.b.put("lamp", { ...lg, c: lg.c.map((_, i) => WARM[i % 3]) }); q.shines.push([0, 187, 20, 160, mul(GOLD, 0.16)], [-w - 4, 118, d + 10, 50, mul(WARM, 0.3), 8]); q.lights.push([0, 120, 50, 0.5]);
        q.b.put("paint", f); q.solid.push([0, 0, 40]); kioskK.rooms = q.rooms; into(kioskK, q, [0, 0, 0], 0); }
    draw(dock, null); keepLights(dock);
    const kG = new T.Group(); kG.position.set(DOCK.kiosk.x - 8, 0, DOCK.kiosk.z); kG.rotation.y = (150 * Math.PI) / 180; world.add(kG);

    /* ---------- the Main Lobby (lobby.js) ---------- */
    const lob = lobby(U, {}); keepLights(lob); land.plants.push(...lob.plants); land.solid.push(...lob.solid);

    /* ---------- the Arcade and the Wardrobe, from outside: js/coastLand.js building(), each turned to face the square ---------- */
    const house = bag(), flags = [], rooms = [], bShines = [], bLights = [], faces = await building(house, flags, { uv: { sign: U.sign, ward: U.ward }, rooms, shines: bShines, lights: bLights, solid: [], rest });
    /** Which of the two buildings a triangle belongs to: the Wardrobe stands right of the hall's end (x past 131 on the coast's map) and is lower. */
    const isWard = (cx, cy, mnx, mxy) => cx > 131 && !(cy > 296 && cx < 162) && !(mnx < 138 && mxy < 14);
    const isStep = (P) => P.every(([x, y, z]) => Math.abs(x) <= 75.2 && y <= 1.6 && z >= -1502.2);
    const split = (g, pick) => { const I = g.i, p = g.p, keep = []; for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]].map((i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]), cx = (v[0][0] + v[1][0] + v[2][0]) / 3, cy = (v[0][1] + v[1][1] + v[2][1]) / 3, mnx = Math.min(v[0][0], v[1][0], v[2][0]), mxy = Math.max(v[0][1], v[1][1], v[2][1]); if (pick(cx, cy, mnx, mxy, v)) keep.push(I[t], I[t + 1], I[t + 2]); } return { ...g, i: new Uint32Array(keep) }; };
    const hallK = kit(), wardK = kit();
    for (const g of house.by.solid) { hallK.b.by.solid.push(split(g, (cx, cy, mnx, mxy, v) => !isWard(cx, cy, mnx, mxy) && !isStep(v))); wardK.b.by.solid.push(split(g, (cx, cy, mnx, mxy) => isWard(cx, cy, mnx, mxy))); }
    for (const g of house.by.lamp) { hallK.b.by.lamp.push(split(g, (cx) => cx < 140)); wardK.b.by.lamp.push(split(g, (cx) => cx >= 140)); }
    const ctr = (g) => { let x = 0; for (let i = 0; i < g.p.length; i += 3) x += g.p[i]; return x / (g.p.length / 3); };
    for (const g of faces) (ctr(g) > 131 ? wardK : hallK).faces.push(g); for (const g of flags) (ctr(g) > 131 ? wardK : hallK).flags.push(g);
    bShines.forEach((s) => (s[0] > 131 ? wardK : hallK).shines.push(s)); bLights.forEach((s) => (s[0] > 131 ? wardK : hallK).lights.push(s));
    hallK.rooms = rooms.filter((q) => q.at[0][0] <= 131); wardK.rooms = rooms.filter((q) => q.at[0][0] > 131);
    // the hall's old door to the lighthouse (its left wall, now facing the harbor) becomes a window into the Arcade
    { const Z = -1500, f = flat(), Tq = (x0, y0, z0, x1, y1, z1, c, e = 0.6) => f.beam([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], WORLD, [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], c, e); hallK.rooms.push({ at: [[-53, 30, Z - 6], [53, 30, Z - 6], [53, 150, Z - 6], [-53, 150, Z - 6]], n: [0, 0, 1], pic: [2 / 3, 0, 1, 512 / 992], span: [-210, 210, -6, 274], deep: 80, lit: 2.3 });
        Tq(-54, 0, Z - 7, 54, 30, Z - 1, mul(rgb("#2F5C9E"), 0.7), 0.8); Tq(-54, 26, Z - 5, 54, 30, Z + 6, WHITE, 0.8); Tq(-54, 150, Z - 7, 54, 156, Z + 2, WHITE, 0.6); for (const x of [-18, 18]) Tq(x - 1.5, 30, Z - 6, x + 1.5, 150, Z - 2, WHITE, 0.4); Tq(-53, 104, Z - 6, 53, 106.4, Z - 2, WHITE, 0.4); hallK.b.put("paint", f); }
    // the Wardrobe's side that stood against the hall gets a wall of its own, the same as its other side
    { const f = flat(), r2 = dice(9), W0 = 128, Hw = 262, wz0 = -1558, wz1 = -2090, x = W0 + 8, lilac = mul(rgb("#7566AE"), 0.86), cream = rgb("#EFE4D2"), Cb = (x0, y0, z0, x1, y1, z1, e = 0.9, c = cream) => f.beam([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], WORLD, [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], c, e);
        lapped(f, wz1 - 2, wz0 + 2, 12, Hw - 12, lilac, (z, y, d) => [x - d, y, z], [-1, 0, 0], r2, undefined, 18); Cb(x - 10, -50, wz1 - 6, x + 2, 12, wz0 + 8, 1, mul(STONE, 0.8)); Cb(W0 + 8 - 28 - 2, Hw - 7, wz1 - 28, W0 + 8 - 28 + 12, Hw + 1, wz0 + 28); Cb(x - 8, Hw - 20, wz1, x + 2, Hw - 7, wz0); Cb(x - 4, 12, wz1 - 6, x + 10, Hw - 20, wz1 + 6, 1);
        for (const z of [wz1 + 155, wz0 - 155]) { wardK.b.put("lamp", place(ell([0, 0, 0], [2, 28, 28], mul(WARM, 0.7), { nu: 16, nv: 12 }), [x - 1, 120, z])); wardK.b.put("metal", place(ring([0, 0, 0], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], 31, 4, cream, { nu: 8, nv: 32 }), [x - 3, 120, z])); Cb(x - 4, 119, z - 28, x, 121, z + 28, 0); Cb(x - 4, 92, z - 1, x, 148, z + 1, 0); }
        wardK.b.put("paint", f); }
    const HALL = { x: ARCADE.x[1] - 128, z: ARCADE.door.z + 1824 }, WARD = { x: WARDROBE.x[0] - 1558, z: WARDROBE.door.z - 404 };
    const hallG = new T.Group(); hallG.position.set(HALL.x, 0, HALL.z); world.add(hallG); const wardG = new T.Group(); wardG.position.set(WARD.x, 0, WARD.z); wardG.rotation.y = -Math.PI / 2; world.add(wardG); world.updateMatrixWorld(true);
    keepLights(hallK, hallG.matrixWorld); keepLights(wardK, wardG.matrixWorld);
    // the Arcade's one front door, on the end that faces the square: the hall's own doors (js/hallDoors.js), their porch with the bulbs and the name, a white surround, a marquee on the roof
    const front = kit(); { const D = (x, y, z) => [ARCADE.x[1] + 14 + (z - 476), y, ARCADE.door.z + x]; void D;
        const F = turned(WORLD, [0, -90, 0]);
        porch(stand({ x: 0, z: 476 }, 180, { put: (kind, q) => front.b.put(kind === "gloss" ? "metal" : "paint", G.place(q, [ARCADE.x[1] + 14 + 476, 0.6, ARCADE.door.z], F)) }), C, [], "arcade");
        const x0 = ARCADE.x[1] - 1, x1 = ARCADE.x[1] + 13, zc = ARCADE.door.z, f = flat(), B = (a0, y0, b0, a1, y1, b1, c = WHITE, e = 1) => f.beam([(a0 + a1) / 2, (y0 + y1) / 2, (b0 + b1) / 2], WORLD, [Math.abs(a1 - a0) / 2, Math.abs(y1 - y0) / 2, Math.abs(b1 - b0) / 2], c, e);
        for (const s of [1, -1]) { B(x0, 0, zc + s * 70.6, x1, 250, zc + s * 96, WHITE, 1.2); B(x0, 0, zc + s * 66, x1 + 3, 18, zc + s * 100, mul(WHITE, 0.94), 1.2); B(x1 - 2, 30, zc + s * 78, x1 + 2, 236, zc + s * 88, WHITE, 0.6); }
        B(x0, 172, zc - 71, x1, 250, zc + 71, mul(rgb("#2F5C9E"), 0.7), 0.6); B(x0, 250, zc - 104, x1 + 6, 262, zc + 104, WHITE, 1.2); B(x0, 262, zc - 110, x1 + 12, 268, zc + 110, WHITE, 1); B(x0 - 12, -20, zc - 110, x1 + 22, 1.2, zc + 110, mul(STONE, 1.05), 1.2);
        front.b.put("paint", f); for (const s of [1, -1]) { const z = zc + s * 122, y = 112; front.b.put("metal", tube([[x0 + 1, y + 8, z], [x0 + 8, y + 16, z], [x0 + 15, y + 17, z], [x0 + 18, y + 11, z]], 1.1, IRON, { nu: 7, nv: 12 })); const g = lantern(front.b, [x0 + 18, y + 12, z], 0.9); front.b.put("lamp", { ...g, c: g.c.map((_, i) => WARM[i % 3]) }); front.shines.push([x0 + 22, y - 8, z, 62, mul(WARM, 0.28), 10]); }
        front.shines.push([x1 + 20, 200, zc, 200, mul(GOLD, 0.12)]); front.lights.push([x1 + 50, 130, zc, 0.8]);
        const mq = kit(); marquee(mq, U.sign, 0, 300, 75, { legs: 3 }); into(front, mq, [ARCADE.x[1] - 18, 322 + 118, zc], 90); }
    draw(front, null); keepLights(front);
    const doors = makeDoors(T, { C, calm: true, id: "arcade" }); doors.x.rotation.y = -Math.PI / 2; doors.x.position.set(ARCADE.x[1] + 14 + 476, 0.6, ARCADE.door.z); doors.quick(); world.add(doors.x);

    await names.work(Infinity); const matS = S.paint(names.tex(), 0.95); names.tex().anisotropy = 8;
    const winTex = await new Promise((done) => { const m = new Image(); m.onload = () => { const t = new M.Texture(m); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = M.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; done(t); }; m.onerror = () => done(null); m.src = "/art/hall/windows.webp?v=1"; });
    // now the pictures can be drawn: everything that has some
    draw(lob, matS, world, false); if (lob.rooms.length) world.add(S.rooms(inside, lob.rooms));
    draw(hallK, matS, hallG, false); draw(wardK, matS, wardG, false); if (winTex) { if (hallK.rooms.length) hallG.add(S.rooms(winTex, hallK.rooms)); if (wardK.rooms.length) wardG.add(S.rooms(winTex, wardK.rooms)); }
    draw({ ...kit(), faces: land.faces }, matS); draw({ ...kit(), faces: dock.faces }, matS); draw({ ...kit(), faces: front.faces }, matS);
    draw(kioskK, matS, kG, false); kG.add(S.rooms(inside, kioskK.rooms)); kG.updateMatrixWorld(true); keepLights(kioskK, kG.matrixWorld);

    /* ---------- the ferry at its berth, its gangway out (ferry.js) ---------- */
    const fk = ferry({ name: U.fname, mark: U.mark }), fG = new T.Group(); draw(fk, matS, fG, false); fG.add(S.rooms(inside, fk.rooms)); world.add(fG);
    const gang = kit(); { const a = [DOCK.w / 2 - 4, 0, 1196], b = [BERTH.x - 40, -13, 1196], f = flat(), F = (p, q) => timber(f, p, q, 15, 1.4, mul(CEDAR, 0.95), 0.5); F(a, b); for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7, p = lerp(a, b, t); f.beam([p[0], p[1] + 1.6, p[2]], WORLD, [0.8, 0.5, 14], mul(CEDAR, 0.7), 0.2); } for (const s of [1, -1]) { gang.b.put("metal", tube([[a[0], 0, a[2] + s * 14], [a[0], 30, a[2] + s * 14]], 1.2, BRASS, { nu: 6, nv: 1 }), tube([[b[0], b[1], b[2] + s * 14], [b[0], b[1] + 30, b[2] + s * 14]], 1.2, BRASS, { nu: 6, nv: 1 })); gang.b.put("rope", tube(sag([a[0], 30, a[2] + s * 14], [b[0], b[1] + 30, b[2] + s * 14], 3), 1, ROPE, { nu: 5, nv: 6, caps: false })); } gang.b.put("wood", f); }
    const gangM = draw(gang, matS, world, false);
    // mooring lines from the ferry to the bollards
    const lines = kit(); for (const [z, fz] of [[1158, 1120], [1240, 1290]]) lines.b.put("rope", tube(sag([DOCK.w / 2 - 10, 18, z], [BERTH.x - 34, -6, fz], 6), 1.1, ROPE, { nu: 5, nv: 10, caps: false })); draw(lines, matS, world, false);
    // "Not running today": a chain across the way to the berth with a board on it, and the same board on the kiosk's window
    const offK = kit(); { const z = 1140, f = flat(); for (const x of [-DOCK.w / 2 + 6, DOCK.w / 2 - 6]) offK.b.put("metal", lathe([x, 0, z], [[6, 0], [6, 3], [3, 5], [3, 64], [5, 66], [0, 70]], mul(IRON, 1.2), { nu: 12 })); for (let i = 0; i < 24; i++) { const t = i / 24, p = sag([-DOCK.w / 2 + 6, 58, z], [DOCK.w / 2 - 6, 58, z], 12)(t); offK.b.put("metal", ell(p, [2, 1.2, 1.2], BRASS, { nu: 6, nv: 4 })); }
        f.beam([0, 34, z], WORLD, [33, 12, 1.4], mul(NAVY, 0.6), 0.5); offK.b.put("paint", f); pic(offK.faces, U.off, [-31, 23, z + 1.6], [31, 23, z + 1.6], [31, 45, z + 1.6], [-31, 45, z + 1.6], [0, 0, -1].map((v) => -v)); pic(offK.faces, U.off, [31, 23, z - 1.6], [-31, 23, z - 1.6], [-31, 45, z - 1.6], [31, 45, z - 1.6], [0, 0, -1]); for (const s of [1, -1]) offK.b.put("metal", tube([[s * 22, 46, z], [s * 16, 52, z]], 0.5, BRASS, { nu: 4, nv: 1 }));
    }
    const offKi = kit(); { const g2 = flat(); g2.beam([0, 102, 27.6], WORLD, [29, 19, 0.5], mul(NAVY, 0.6), 0.3); offKi.b.put("paint", g2); pic(offKi.faces, U.off, [-27, 84, 28.3], [27, 84, 28.3], [27, 120, 28.3], [-27, 120, 28.3], [0, 0, 1]); }
    const offM = [...draw(offK, matS, world, false), ...draw(offKi, matS, kG, false)]; offM.forEach((x) => { x.visible = false; });

    /* ---------- the lighthouse, far out at sea, small on the horizon, its beam turning (js/coastTower.js tower), and a few of My Path's islands round it ---------- */
    const lhG = new T.Group(); lhG.position.set(0, 0, LIGHT_Z); world.add(lhG); { const lb = bag(), own = bag(), home = tower(lb, [{ yaw: 0, tint: "#F2B33D", lit: 1 }], U.inside, own); for (const b of [lb, own]) { const s = b.solid(); if (s) lhG.add(S.mesh(s, S.solid)); const l = b.lamp(); if (l) lhG.add(S.mesh(l, S.lamp)); } lhG.add(S.mesh(home.face, matS));
        const far = [], farG = [], kinds = ["mill", "crystal", "scale", "bars", "dice", "mill"], tints = ["#F2B33D", "#46D08A", "#7FC4FF", "#A98BFF", "#FF8A7A", "#3FD6C8"]; [[70, 820], [112, 1100], [150, 760], [210, 900], [250, 1150], [290, 800]].forEach(([deg, r], i) => { const a = (deg * Math.PI) / 180, x = r * Math.sin(a), z = -r * Math.cos(a), q = farIsle({ x, z, r: 190, kind: kinds[i], tint: tints[i], lit: 2, seed: "town" + i, walks: [Math.atan2(-x, -z)], near: false }); far.push(...q.solid); farG.push(...q.lamp); });
        if (far.length) lhG.add(S.mesh(join(far.map((q) => (q.k ? q : guess(q)))), S.solid)); if (farG.length) lhG.add(S.mesh(G.merge(farG), S.lamp)); }
    const beam = (() => { const g = new T.BufferGeometry(), Lr = 2600, P = [], Uv = [], w = 330; for (const s of [1, -1]) for (const up of [0, 1]) { const a = up ? [0, 1] : [1, 0]; P.push(0, 0, 0, s * Lr, a[1] * w, a[0] * w, s * Lr, -a[1] * w, -a[0] * w); Uv.push(0, 0.5, 1, 0, 1, 1); } g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(Uv, 2));
        const m = new T.ShaderMaterial({ uniforms: { k: { value: 0.3 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: "varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;uniform float k;void main(){float e=1.-abs(p.y-.5)*2./max(p.x,.02);if(e<0.)discard;gl_FragColor=vec4(vec3(1.,.78,.45)*k*e*e*pow(1.-p.x,1.7),1.);}" }), x = new T.Mesh(g, m); x.position.set(0, 676, LIGHT_Z); x.frustumCulled = false; x.renderOrder = 6; scene.add(x); return { x, m }; })();
    all.shines.push([0, 679, LIGHT_Z, 520, mul(WARM, 0.5), 0]);

    /* ---------- the sea (js/seaWater.js): the town's shores, the dock's posts and the ferry's hull in it, the buildings and the lighthouse mirrored ---------- */
    const hullShape = fk.b.solid(); const sea = await makeSea(T, A, { y: SEA, rest, shapes: [...seaShapes, [G.place(hullShape, [0, SEA + 2, 0]), BERTH.x, BERTH.z]], calm: true, air: { AIR, SUNNY }, close: [-200, 860, 220, 1360], deck: dark(CEDAR, 0.8), sand: rgb("#C9AE84"), leaf: rgb("#3C5A2A"),
        towers: [{ x: 0, z: LIGHT_Z, top: 790, r0: 140, r1: 84, wall: rgb("#EDE6DA"), band: rgb("#16306E"), bands: [[124, 260], [400, 530]], lamp: light(GOLD, 0.4), lampY: 676 }],
        blocks: [{ x: LOBBY.x, z: LOBBY.z, top: 380, wall: rgb("#22427E"), glass: rgb("#FFC470"), panes: [40, 300], every: 110 }, { x: [ARCADE.x[0] - 24, ARCADE.x[1]], z: [ARCADE.z[0] - 4, ARCADE.z[1] + 4], top: 336, wall: rgb("#2F5296"), glass: rgb("#FFC470"), panes: [214, 281], every: 170 }, { x: [WARDROBE.x[0], WARDROBE.x[1] + 12], z: [WARDROBE.z[0] - 26, WARDROBE.z[1] + 10], top: 300, wall: rgb("#5A3E9A"), glass: rgb("#E6A869"), panes: [30, 165], every: 248 }] });
    world.add(sea.x); sea.tier(0);
    const fy = sea.lift(BERTH.x, BERTH.z) + 2; fG.position.set(BERTH.x, fy, BERTH.z); fG.rotation.set(0.01, BERTH.yaw, -0.015);

    /* ---------- what grows (js/outsidePlants.js) ---------- */
    const KIND = { pine: "oval", bush: "shrub", flowers: "flower" }, part = (x, z) => (((x * 0.317 + z * 0.771) % 1) + 1) % 1;
    const spots = land.plants.map(([kd, x, z, h, y = 0, lean]) => ({ kind: KIND[kd] || kd, x, y: y || floorAt(x, z), z, h: h * ({ palm: 1.25, tree: 1.2, pine: 1.15 }[kd] || 1), turn: lean == null ? part(x, z) * TAU : lean, hue: part(z, x), door: false }));
    const lawn = { soil: [0.075, 0.12, 0.03], boxes: [[-2000, -1200, 1550, 1000]], floor: floorAt, thick(x, z) { const d = landD(x, z), kk = 1 - smooth((d + 142) / 44); if (kk <= 0 || under(x, z, 6) || onPave(x, z, 16) || onDock(x, z, 10) || (Math.hypot(x - SQUARE.x, z - SQUARE.z) < SQUARE.r + 40)) return 0; if (x > LB.X0 - 30 && x < LB.X1 + 30 && z > -20 && z < 60) return 0; return kk; } };
    const plants = await createPlants(T, { spots, lawn, air: A, look: { AIR, SUNNY }, quality: "high", calm: true }); world.add(plants.group);

    /* ---------- the sky ---------- */
    const sky = heaven3(T, A); scene.add(sky.x);

    /* ---------- a few students (js/crowd3d.js, made-up names like the bench's) ---------- */
    const crowd = makeCrowd(T), kids = [], sun = new T.DirectionalLight("#FFD2A0", 2.6), fill = new T.HemisphereLight("#B9CBF2", "#8A6A5C", 1.5); sun.position.set(A.sunD.value.x * 800, A.sunD.value.y * 800, A.sunD.value.z * 800); scene.add(sun, fill); scene.environment = S0.scene.environment; scene.environmentIntensity = 0.45;
    const person = (nm, x, z, yaw, y = 0, move = "", mt = 0) => { const b = crowd.body(lookOf(nm), 0.4); const P = Buddy.poseAt(move, mt, 1.2); b.set(P, 1.2); b.mesh.position.set(x, y + 1, z); b.mesh.rotation.set(0, yaw, 0); world.add(b.mesh); kids.push(b); return b; };
    const me = person("Avery", -30, 250, 0.1); person("Jordan", -196, 548, 2.2); person("Maya", -238, 590, 0.9); person("Leo", -178, 600, -2.6); const sam = person("Sam", -14, 1120, 0.3), riley = person("Riley", 34, 1176, 1.5); person("Noah", -300, 410, -1.55); person("Zoe", 300, 760, -0.4);
    world.updateMatrixWorld(true);

    /* ---------- the soft lights in the air, and the real ones nearest the eye ---------- */
    const shine = halos(all.shines.length + 4); scene.add(shine.x);
    const shines = all.shines.map((q) => [q[0], q[1], q[2], q[3], q[4], q[5] || 0]);
    const glow = (eye) => { const [x, y, z] = eye; shines.forEach(([a, b, c, s, v, off], i) => { const d = Math.hypot(a - x, b - y, c - z) || 1, kk = clamp((d - 30) / (s * 1.5), 0.1, 1), o2 = Math.min(off, d * 0.5) / d; shine.put(i, a + (x - a) * o2, b + (y - b) * o2, c + (z - c) * o2, s * (0.35 + 0.65 * kk), kk < 1 ? mul(v, kk) : v); }); shine.done(); };
    const near = (x, z) => { const l = all.lights.map((q) => [...q, Math.hypot(q[0] - x, q[2] - z)]).sort((a, b) => a[4] - b[4]); for (let i = 0; i < LAMPS; i++) { const q = l[i]; if (q) { A.lampP.value[i].set(q[0], q[1], q[2]); A.lampK.value[i] = q[3] * 0.7; } else A.lampK.value[i] = 0; } };

    /* ---------- shadows, once (js/coastLight.js bake) ---------- */
    const air = [sky.x, sea.x, shine.x, beam.x, ...offM]; await A.bake(ren, scene, world, air, rest);

    /* ---------- the pictures ---------- */
    const VIEWS = {
        aerial: { p: [520, 2250, 3150], t: [-180, 120, 120], fov: 40, haze: 16000 },
        doors: { p: [0, 176, 30], t: [0, 92, 900], fov: 70 },
        doors2: { p: [0, 190, 118], t: [0, 80, 900], fov: 74 },
        lobby: { p: [-40, 112, 660], t: [0, 360, -40], fov: 56 },
        dock: { p: [60, 98, 905], t: [-24, 126, 1100], fov: 72 },
        dock2: { p: [70, 110, 860], t: [-20, 130, 1100], fov: 70 },
        closed: { p: [-262, 136, 530], t: [-560, 126, 418], fov: 56 },
        ferryoff: { p: [-50, 112, 1030], t: [70, 40, 1190], fov: 62 },
    };
    let state = { closed: false, off: false };
    function set(s) { state = Object.assign(state, s); sam.mesh.position.set(...(state.off ? [-52, 1, 1118] : [-14, 1, 1120])); sam.mesh.rotation.y = state.off ? 0.2 : 0.3; riley.mesh.visible = !state.off; doors.shut(!!state.closed); doors.quick(); offM.forEach((x) => { x.visible = !!state.off; }); gangM.forEach((x) => { x.visible = !state.off; }); }
    function view(name, opt = {}) {
        const v = Object.assign({}, VIEWS[name], opt); A.haze.value = v.haze || 7600; cam.fov = v.fov; cam.aspect = (o.w || innerWidth) / (o.h || innerHeight); cam.position.set(...v.p); cam.lookAt(...v.t); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        me.mesh.visible = name !== "aerial" || true; const yaw = Math.atan2(v.t[0] - v.p[0], v.t[2] - v.p[2]); near(v.p[0] * 0.5 + v.t[0] * 0.5, v.p[2] * 0.5 + v.t[2] * 0.5); glow(v.p);
        plants.update(1.2, { x: v.p[0], z: v.p[2], yaw }); sea.tick(0, 7.3, { x: v.p[0], y: v.p[1], z: v.p[2] }, { here: true }); beam.x.rotation.y = v.beam != null ? v.beam : 0.9; S.flag.uniforms.wt.value = 1.7;
        ren.render(scene, cam); const i = ren.info; return { calls: i.render.calls, tris: i.render.triangles, geos: i.memory.geometries, tex: i.memory.textures, plants: plants.info ? plants.info() : null, sea: sea.info() };
    }
    return { view, set, VIEWS, cam, ren, scene };
}
void kit; void into; void wall; void anchorMark; void flagpole; void FT; void bulbs; void timber; void bent; void light; void ground; void tube; void ell; void ring; void lathe;
