/* ==========================================
   Anchor Board — the ground of kart country as you see it (Dec 26 2026, QUEUE 393): hills, beaches, roads, the bridge, the tunnel and the water, drawn from js/kartMap.js, so wheels sit on just what is drawn.
     makeLand(T, M, { A, S, world, rank, calm, rest }) -> { group, still: [meshes that cast the sun's shadow], tick(dt, t, P), tier(k), end(), info() }
   A: js/coastLight.js's light. S: js/coastSkin.js's materials. rest(): lets the page breathe between two pieces.
========================================== */
import { ROADS, SEA, shore, cliff } from "./kartMap.js?v=1";
import * as G from "./shape3d.js?v=2";
import { made, flat } from "./coastSkin.js?v=9";
const { rgb, mul, lerp } = G, TILE = 16;
const GRASS = rgb("#5B7F3C"), SANDY = rgb("#D8BE92"), ROCKY = rgb("#8A8078"), TAR = rgb("#575B66"), DIRT = rgb("#9A7448"), PLANK = rgb("#9A7550"), CURB = [rgb("#D9573F"), rgb("#F1E9D6")];
export async function makeLand(T, M, { A, S, world: W, rank, calm, rest }) {
    const group = new T.Group(), still = [], ends = [], tiles = []; void A; void M; void calm;
    // the hills: squares of 16 by 16 cells, each with three coarser ways to draw the same points, and a skirt so no crack shows between two of them
    for (let b = 0; b < W.NZ - 1; b += TILE) { for (let a = 0; a < W.NX - 1; a += TILE) {
        const n = Math.min(TILE, W.NX - 1 - a), m = Math.min(TILE, W.NZ - 1 - b), P = [], N = [], C = [], K = [], I = []; let top = -1e9; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) top = Math.max(top, W.H[(b + j) * W.NX + a + i]); if (top < SEA - 200) continue;
        for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = W.X0 + (a + i) * W.CELL, z = W.Z0 + (b + j) * W.CELL, y = W.H[(b + j) * W.NX + a + i], h = (p, q) => W.H[Math.min(W.NZ - 1, Math.max(0, b + j + q)) * W.NX + Math.min(W.NX - 1, Math.max(0, a + i + p))], v = G.unit([h(-1, 0) - h(1, 0), 2 * W.CELL, h(0, -1) - h(0, 1)]), kind = W.kindAt(x, z, y, v[1]), sand = kind === "sand" || kind === "deep" || kind === "shallow"; P.push(x, y, z); N.push(...v); C.push(...(sand ? SANDY : kind === "rock" ? ROCKY : [1, 1, 1])); K.push(x / 130, z / 130, kind === "rock" ? 6 : 12, sand ? 1 : 0); }
        const runs = []; for (const st of [1, 2, 4]) { const from = I.length; for (let j = 0; j < m; j += st) for (let i = 0; i < n; i += st) { const e = Math.min(n, i + st), f = Math.min(m, j + st), q = [j * (n + 1) + i, j * (n + 1) + e, f * (n + 1) + i, f * (n + 1) + e], mx = W.X0 + (a + (i + e) / 2) * W.CELL, mz = W.Z0 + (b + (j + f) / 2) * W.CELL; if (W.cut(mx, mz)) continue; I.push(q[0], q[3], q[1], q[0], q[2], q[3]); } runs.push([from, I.length - from]); }
        const g = { p: new Float32Array(P), n: new Float32Array(N), c: new Float32Array(C), k: new Float32Array(K), t: new Float32Array(P.length / 3 * 2), i: new Uint32Array(I) }, x = S.mesh(g, S.solid); x.matrixAutoUpdate = false; x.geometry.setDrawRange(...runs[0]); group.add(x); still.push(x); tiles.push({ x, runs, cx: W.X0 + (a + n / 2) * W.CELL, cz: W.Z0 + (b + m / 2) * W.CELL, lv: 0 });
    } await rest(); }
    // the roads: ribbons that lie on their own heights
    for (const r of Object.values(ROADS)) {
        const f = flat(), st = r.link ? 80 : 60, c0 = r.kind === "dirt" ? DIRT : TAR; for (let s = 0; s < r.len; s += st) { const e = Math.min(r.len, s + st), mid = (s + e) / 2, p = W.part(r, mid); if (p === 3) continue; const c = p === 1 ? PLANK : c0, h = r.half; f.quad(r.place(s, h, 2), r.place(s, -h, 2), r.place(e, -h, 2), r.place(e, h, 2), c, { out: [0, 1, 0] }); if (r.kind === "asphalt" && !r.link) for (const q of [1, -1]) f.quad(r.place(s, q * h, 4), r.place(s, q * (h - 44), 4), r.place(e, q * (h - 44), 4), r.place(e, q * h, 4), CURB[Math.floor(s / 120) % 2], { out: [0, 1, 0] }); if (s % 480 < st && r.kind === "asphalt") f.quad(r.place(s, 7, 4), r.place(s, -7, 4), r.place(s + 200, -7, 4), r.place(s + 200, 7, 4), CURB[1], { out: [0, 1, 0] }); }
        const x = S.mesh(made(r.kind === "dirt" ? "sand" : "stone", f.done()), S.solid); x.matrixAutoUpdate = false; group.add(x); still.push(x); await rest();
    }
    { const f = flat(), R = 40000; f.quad([-R, SEA, R], [R, SEA, R], [R, SEA, -R], [-R, SEA, -R], mul(rgb("#2F7FA0"), 0.8), { out: [0, 1, 0] }); const x = S.mesh(made("smooth", f.done()), S.solid); x.name = "sea"; group.add(x); }
    void shore; void cliff; void lerp; let k = rank; const D = [[5200, 11000], [3800, 8000], [2400, 5600]];
    return { group, still, tick(dt, t, P) { for (const q of tiles) { const d = Math.hypot(q.cx - P.x, q.cz - P.z), l = d < D[k][0] ? 0 : d < D[k][1] ? 1 : 2; if (l !== q.lv) { q.lv = l; q.x.geometry.setDrawRange(...q.runs[l]); } } }, tier(v) { k = v; }, end() { ends.forEach((f) => f()); }, info: () => ({ tiles: tiles.length }) };
}
