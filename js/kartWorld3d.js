/* ==========================================
   Anchor Board — kart country in 3D (Dec 26 2026, QUEUE 404): the light, the sky, the ground (js/kartLand3d.js), what stands on it (the areas in js/kartThings.js), the trees (js/kartTrees3d.js), all put together
   and kept light. No karts in it: those are js/kartCars3d.js, put in by js/kartView.js. The way things that stand still are sorted into cells with simpler versions is js/fairSkin.js's own.
     openKartWorld(T, { ren, calm, rank (0 High, 1 Medium, 2 Low), rest() (rejects when told to stop), ink(sheet), hour (0 morning to 1 evening) }) -> {
       scene, A (the light: js/coastLight.js), S (the materials), M, world (js/kartMap.js open(), dressed), dressed (js/kartThings.js), tick(dt, t, P) (P: { x, y, z: the camera, look }), tier(k), ready(points), end(), info() }
   Limits (what the whole picture may draw): MOST triangles, 90 draws.
========================================== */
import * as M from "./vendor/three.more.min.js?v=1";
import * as G from "./shape3d.js?v=2";
import { sheet, halos } from "./hallKit.js?v=5";
import { makeLight, heaven3 } from "./coastLight.js?v=8";
import { skins } from "./coastSkin.js?v=10";
import { LOOSE, chop, cells, lodJoin } from "./fairSkin.js?v=7";
import { LAND, open } from "./kartMap.js?v=1";
import { dress, AREAS } from "./kartThings.js?v=1";
import { makeLand } from "./kartLand3d.js?v=1";
import { makeTrees } from "./kartTrees3d.js?v=1";
const { clamp } = G, FINE = [0.7, 0.5, 0.36], STEPS = [[900, 2600, 6500], [700, 2000, 5000], [250, 900, 2300]];
export const MOST = [260e3, 160e3, 90e3], BOX = [[-LAND.hx, -120, -LAND.hz], [LAND.hx, 2700, LAND.hz + 1800]];
export async function openKartWorld(T, o) {
    const scene = new T.Scene(), group = new T.Group(), ends = [], calm = !!o.calm; scene.add(group); let dead = false, rank = o.rank || 0, last = performance.now(); const end = () => { if (dead) return; dead = true; ends.forEach((f) => { try { f(); } catch { /* already gone */ } }); };
    const rest = async () => { await o.rest(); last = performance.now(); }, breathe = () => (performance.now() - last > 14 ? rest() : null);
    try {
        const world = open(); await rest(); const dressed = dress(world); await rest();
        const A = await makeLight(T, M, 0.82, { sun: [0.56, 0.42, 0.7], box: BOX, ao: rank ? 1024 : 2048, off: rank > 1 ? 7 : 4, own: true }); ends.push(() => A.end()); A.lvl.value = rank; A.haze.value = 17000;   // its shadows fall the way its sun shines; one dot of them is 8 units wide here (16 at Low), so they start that much further off
        await rest(); const S = await skins(T, M, A, rest); ends.push(() => S.end()); await rest();
        const made = (f) => { const was = G.detail(FINE[rank]); try { return f(); } finally { G.detail(was); } }, slowly = async (gen) => { for (;;) { const q = made(() => gen.next()); if (q.done) return q.value || []; await breathe(); } };
        const land = await makeLand(T, M, { A, S, world, rank, calm, rest: breathe }); group.add(land.group); ends.push(land.end); await rest();
        // the signs: one sheet
        const size = [3072, 2048, 2048][rank], names = sheet(size), k0 = size / 4096, small = { put: (w, h, draw) => names.put(Math.round(w * k0), Math.round(h * k0), (g, W, H) => { g.scale(W / w, H / h); draw(g, w, h); }) }, uv = {}; ends.push(() => names.end()); for (const [id, a] of Object.entries(AREAS)) uv[id] = a.art ? a.art(small) : {}; await o.ink(names); await rest(); const matS = S.paint(names.tex(), 0.95);
        const kits = []; for (const [id, a] of Object.entries(AREAS)) { const l = await slowly(a.pieces(uv[id], { world, dressed })); kits.push(...l); }
        const all = [], loose = LOOSE[rank]; const cell = (shapes, m, name) => { const j = lodJoin(shapes, loose); if (!j) return; const x = S.mesh(j, m); x.name = name; x.frustumCulled = false; x.matrixAutoUpdate = false; group.add(x); const b = j.box; all.push({ x, runs: j.runs, box: [b[0] - 6, b[1] - 6, b[2] - 6, b[3] + 6, b[4] + 6, b[5] + 6], lv: 0 }); x.geometry.setDrawRange(...j.runs[0]); }, of = (f) => kits.flatMap(f);
        const inCells = async (list, m, most, wide, name) => { let l = []; for (const g of list) { l.push(...chop(g, 900)); await breathe(); } for (const p of cells(l, most, wide)) { cell(p, m, name); await breathe(); } };
        await inCells(of((k) => k.b.by.solid), S.solid, [46000, 36000, 26000][rank], 3400, "solid"); await inCells(of((k) => k.b.by.lamp), S.lamp, 9000, 6000, "lamp"); await inCells(of((k) => k.flags), S.flag, 9000, 6000, "cloth"); await inCells(of((k) => k.faces), matS, 9000, 9000, "signs");
        const trees = await makeTrees(T, M, { A, S, world, dressed, rank, calm, rest }); group.add(trees.group); ends.push(trees.end); await rest();
        const sky = heaven3(T, A); sky.x.renderOrder = 9; scene.add(sky.x); ends.push(sky.end); const shines = [...of((k) => k.shines), ...(land.shines || [])], shine = halos(Math.max(1, shines.length)); scene.add(shine.x); ends.push(shine.end);
        const soft = [0, 0, 0], glow = (x, y, z) => { for (let i = 0; i < shines.length; i++) { const h = shines[i], a = h[0], b = h[1], c = h[2], s = h[3], v = h[4], ex = a - x, ey = b - y, ez = c - z, d = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1, k = clamp((d - 30) / (s * 1.5), 0.1, 1), q = Math.min(h[5] || 0, d * 0.5) / d; let tone = v; if (k < 1) { soft[0] = v[0] * k; soft[1] = v[1] * k; soft[2] = v[2] * k; tone = soft; } shine.put(i, a - ex * q, b - ey * q, c - ez * q, s * (0.35 + 0.65 * k), tone); } shine.done(); };
        const seas = land.group.children.filter((x) => x.name === "sea"); group.updateMatrixWorld(true); A.lvl.value = rank > 1 ? 2 : 0; await A.bake(o.ren, scene, group, [sky.x, shine.x, ...seas], rest); A.lvl.value = rank;   // Medium gets the fine shadow picture too: 24 MB more on the card
        // what turns, flies or floats: an area's makeMoving(). Put in after the shadows are made, so it leaves none standing still
        const moving = []; for (const a of Object.values(AREAS)) if (a.makeMoving) { const m = made(() => a.makeMoving(T, S, { rank, world })); group.add(m.group); moving.push(m); await breathe(); }
        let live = false; const V = new T.Matrix4(), W = new Float32Array(24);
        scene.onBeforeRender = (r, s, cam) => {   // only what is in view, each cell as plain as its distance allows
            if (!live || dead) return; const e = V.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, D = STEPS[rank], p = cam.position; for (let k = 0; k < 6; k++) { const q = k >> 1, m = k & 1 ? -1 : 1; for (let c = 0; c < 4; c++) W[k * 4 + c] = e[c * 4 + 3] + m * e[c * 4 + q]; }
            for (const c of all) { const b = c.box, d = Math.hypot(Math.max(0, b[0] - p.x, p.x - b[3]), Math.max(0, b[1] - p.y, p.y - b[4]), Math.max(0, b[2] - p.z, p.z - b[5])); let l = c.lv; while (l < 3 && d > D[l] * 1.05) l++; while (l > 0 && d < D[l - 1] * 0.95) l--; if (l !== c.lv) { c.lv = l; c.x.geometry.setDrawRange(...c.runs[l]); } let ok = c.runs[l][1] > 0; for (let k = 0; ok && k < 24; k += 4) if (W[k] * b[W[k] > 0 ? 3 : 0] + W[k + 1] * b[W[k + 1] > 0 ? 4 : 1] + W[k + 2] * b[W[k + 2] > 0 ? 5 : 2] + W[k + 3] < 0) ok = false; c.x.visible = ok; }
        }; ends.push(() => { scene.onBeforeRender = () => {}; });
        function tick(dt, t, P) { const y = calm ? 0 : t; glow(P.x, P.y, P.z); land.tick(dt, y, P); trees.tick(dt, y, P); for (const m of moving) m.tick(calm ? 0 : dt, y, P); S.flag.uniforms.wt.value = calm ? 1.7 : y; }
        /** The view from some places drawn into one dot, so the first time they are seen nothing stutters. */
        async function ready(points = [[0, 200, 7800]]) { const cam = new T.PerspectiveCamera(100, 1, 8, 40000), r = o.ren, s2 = r.getSize({ x: 0, y: 0, set(a, b) { this.x = a; this.y = b; return this; } }); for (const [x, y, z] of points) for (let a = 0; a < 4; a++) { if (dead) return; const look = (a * Math.PI) / 2; cam.position.set(x, y, z); cam.lookAt(x + Math.sin(look), y, z + Math.cos(look)); cam.updateMatrixWorld(); tick(0, 0, { x, y, z, look }); r.setScissor(0, 0, 1, 1); r.setScissorTest(true); r.render(scene, cam); r.setScissorTest(false); r.setScissor(0, 0, s2.x, s2.y); await rest(); } }
        live = true; await ready();
        return { scene, group, A, S, M, world, dressed, land, trees, tick, ready, end, tier(k) { if (k === rank) return; rank = k; A.lvl.value = k; S.tier(k); land.tier(k); trees.tier(k); }, info: () => ({ cells: all.length, seen: all.filter((c) => c.x.visible).length, land: land.info(), trees: trees.info() }) };
    } catch (e) { end(); throw e; }
}
