/* ==========================================
   Anchor Board — the map table in the main lobby (Dec 27 2026, QUEUE 414): walnut and brass on the floor's compass, with the harbor from the sky (art/harbor/map-s.webp) set in its top and a small light on each place.
   Step up to it and the harbor map opens (js/harborMap.js). TABLE: where it stands and how big. SOLID: what stops you walking through it (js/lobbyWalk.js). STANDS: the sides you can step up to it from.
   makeTable(T) -> { list: the meshes (they show in the floor too), shadow: the one that doesn't, end() }. It shines by itself like the rest of the room's wood does from afar, so it costs no light and one small picture.
========================================== */
import { picture } from "./coastLight.js?v=8";
import { PLACES } from "./harborMapCore.js?v=1";
export const TABLE = { x: 0, z: -6, hw: 109, hd: 66, high: 48, tilt: 0.24 };
export const SOLID = [-43, 0, 43].map((x) => [TABLE.x + x, TABLE.z, 66]);
export const STANDS = [[0, 1, 0], [1, 0, 90], [-1, 0, -90]].map(([a, c, yaw]) => { const out = a ? TABLE.hw : TABLE.hd, d = out + 54; return { id: "map", kind: "map", x: TABLE.x, z: TABLE.z, yaw, a, c, tx: TABLE.x + a * d, tz: TABLE.z + c * d, near: 84, hit: [a ? TABLE.hd : TABLE.hw, 0, 84], out }; });
const N = 96, lin = (h) => { const n = parseInt(h.slice(1), 16); return [16, 8, 0].map((s) => { const v = ((n >> s) & 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); };
/** A point of a rounded box's edge. */
const edge = (hw, hd, r, i) => { const q = Math.floor(i / (N / 4)) % 4, u = (i % (N / 4)) / (N / 4 - 1), a = ((q + u) * Math.PI) / 2; return [[1, -1, -1, 1][q] * (hw - r) + r * Math.cos(a), [1, 1, -1, -1][q] * (hd - r) + r * Math.sin(a)]; };

export function makeTable(T) {
    const HW = TABLE.hw - 3, HD = TABLE.hd - 3, HI = TABLE.high, ends = [], keep = (x) => { ends.push(() => x.dispose()); return x; }, list = [], add = (g, m, ro = 0) => { const x = new T.Mesh(keep(g), keep(m)); x.position.set(TABLE.x, 0, TABLE.z); x.renderOrder = ro; list.push(x); return x; };
    const shape = (p, i, more) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); for (const k in more) g.setAttribute(k, new T.Float32BufferAttribute(more[k], k === "uv" ? 2 : 3)); g.setIndex(i); return g; };
    /* the table: rings from the floor up, [out from the top's edge, how high, color, how it is lit: 0 plain, 1 on the sloped top, 2 bright] */
    const W = "#5A3018", D = "#2C170C", B = "#D9A441", rows = [[-34, 0, B], [-34, 4, B], [-40, 5, D], [-44, 12, D], [-46, HI - 26, W], [-40, HI - 22, B], [-38, HI - 19, B], [-8, HI - 14, D, 1], [2, HI - 11, W, 1], [3, HI - 4, W, 1], [3, HI - 4, B, 1], [2, HI - 1, "#FFE2A0", 2], [-2, HI + 0.5, B, 2], [-7, HI - 0.5, W, 2], [-9, HI - 1, "#FFD98A", 2]], p = [], c = [], ix = [];
    for (const [dw, y, col, lit] of rows) for (let i = 0; i < N; i++) { const [x, z] = edge(HW + dw, HD + dw, Math.max(4, 22 + dw), i), l = (lit === 2 ? 1 : 0.55 + 0.45 * Math.max(0, z / HD)) * (1 + 0.12 * Math.sin(i * 2.1)); p.push(x, y - (lit ? z * TABLE.tilt : 0), z); c.push(...lin(col).map((v) => v * l)); }
    for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < N; i++) { const a = k * N + i, b = k * N + ((i + 1) % N); ix.push(a, b, a + N, b, b + N, a + N); } add(shape(p, ix, { color: c }), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: T.DoubleSide }));
    /* the map in its top */
    const w = HW - 9, d = HD - 9, mp = [0, HI - 1, 0], uv = [0.5, 0.5], mi = []; for (let i = 0; i < N; i++) { const [x, z] = edge(w, d, 13, i); mp.push(x, HI - 1 - z * TABLE.tilt, z); uv.push((x / w + 1) / 2, 1 - (z / d + 1) / 2); mi.push(0, 1 + ((i + 1) % N), 1 + i); }
    const top = add(shape(mp, mi, { uv }), new T.MeshBasicMaterial({ color: 0x1b5f9e, toneMapped: false, side: T.DoubleSide }));
    const ready = picture("../art/harbor/map-s.webp?v=1").then((im) => { const cv = document.createElement("canvas"); cv.width = im.width; cv.height = im.height; cv.getContext("2d").drawImage(im, 0, 0); const t = keep(new T.CanvasTexture(cv)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; top.material.map = t; top.material.color.set(0xffffff); top.material.needsUpdate = true; }).catch(() => { /* the plain blue sea stays */ });
    /* a light standing on each place */
    const gl = document.createElement("canvas"); gl.width = gl.height = 64; const q = gl.getContext("2d"), gr = q.createRadialGradient(32, 32, 1, 32, 32, 31); [[0, "#fff"], [0.22, "#ffe9b0"], [0.4, "rgba(255,190,80,.45)"], [1, "rgba(255,170,50,0)"]].forEach(([k, v]) => gr.addColorStop(k, v)); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); const gt = keep(new T.CanvasTexture(gl)); gt.colorSpace = T.SRGBColorSpace;
    const lp = [], lc = [], lu = [], li = [], sp = [], si = []; for (const s of PLACES) { const x = (s.x / 50 - 1) * w, z = (s.y / 50 - 1) * d, y = HI - 1 - z * TABLE.tilt, h = s.id === "lobby" ? 13 : 9, r = s.id === "lobby" ? 6 : 4.5, n = lp.length / 3, m = sp.length / 3; lp.push(x - r, y + h - r, z, x + r, y + h - r, z, x + r, y + h + r, z, x - r, y + h + r, z); lu.push(0, 0, 1, 0, 1, 1, 0, 1); for (let i = 0; i < 4; i++) lc.push(...lin(s.c)); li.push(n, n + 1, n + 2, n, n + 2, n + 3); sp.push(x - 0.35, y, z, x + 0.35, y, z, x + 0.35, y + h, z, x - 0.35, y + h, z); si.push(m, m + 1, m + 2, m, m + 2, m + 3); }
    add(shape(sp, si), new T.MeshBasicMaterial({ color: 0xffe9b0, toneMapped: false, side: T.DoubleSide })); add(shape(lp, li, { uv: lu, color: lc }), new T.MeshBasicMaterial({ map: gt, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide }), 8);
    /* it stands on the floor: a soft shadow round its foot */
    const sh = document.createElement("canvas"); sh.width = sh.height = 64; const u = sh.getContext("2d"), sg = u.createRadialGradient(32, 32, 8, 32, 32, 32); [[0, "rgba(0,0,0,.8)"], [0.5, "rgba(0,0,0,.62)"], [1, "rgba(0,0,0,0)"]].forEach(([k, v]) => sg.addColorStop(k, v)); u.fillStyle = sg; u.fillRect(0, 0, 64, 64); const st = keep(new T.CanvasTexture(sh)), a = HW + 34, b = HD + 40;
    const shadow = add(shape([-a, 0.6, b, a, 0.6, b, a, 0.6, -b, -a, 0.6, -b], [0, 1, 2, 0, 2, 3], { uv: [0, 0, 1, 0, 1, 1, 0, 1] }), new T.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, toneMapped: false }), 6); list.pop();
    return { list, shadow, ready, end: () => ends.forEach((f) => f()) };
}
