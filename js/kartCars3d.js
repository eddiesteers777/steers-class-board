/* ==========================================
   Anchor Board — the karts and drivers of kart country in 3D (Dec 26 2026, QUEUE 404). The shapes are js/kartBodies.js, who can be picked js/kartGarage.js, how a kart drives js/kartCore.js; this file puts a kart and its
   driver together into ONE mesh that bends on the graphics chip (33 joints: the body on its springs, four wheels, the steering wheel, the flag, the driver), so a kart is one draw however much moves on it.

     await makeCars(T, M, { A, S, rank, rest, calm, world }) -> { group, car(o), end(), tier(k), info() }     A, S: the world's light and materials (js/coastLight.js, js/coastSkin.js). world: optional (js/kartMap.js), for shadows on slopes while in the air
       car({ id, body, tint, number, hat, wheels, engine, flag, trail, look, name, main, ghost }) -> car     look: the driver's character (js/buddy.js), or null: a computer driver's own (RIVAL_LOOKS by id). main: the one the camera follows. ghost: see-through, one cheap material
     car: set(p, k, dt, t)     one picture. p: the smoothed place { x, y, z, yaw, nx, ny, nz, steer, slip }; k: the kart (v, turn, drift, tier, boost, up, air, vy, gy, spin, spun, kind, road, s, ev: all that happened since the last picture)
          dress(o)             any of the above changed; a new color or number costs nothing, a new shape a few thousandths of a second
          show(on)             showing it again also puts its driver back to "drive"
          mood(m)              "drive", "cheer" (they finished) or "look" (in the garage: they look round and wave now and then, also while dt is 0)
          end()
   How it is drawn: every shape has six versions, each simpler than the last (js/fairSkin.js lodJoin), picked by how far the camera is just before it is drawn. The light is the world's own baked sun and shade, looked up where the
   kart is, so it goes dark under trees; in a tunnel the sky's share goes too. Folds and undersides are dark because every point knows how open it is (worked out once, on a coarse grid). Its shadow on the ground is worked out in
   the shader from a few round shapes: a soft one right under it, which says how high it is, and one thrown by the sun. All shadows are one draw. What glows and flies (flames, sparks, dust) is js/kartFx3d.js's.
   Nothing here makes a new object in a picture.
========================================== */
import * as G from "./shape3d.js?v=2";
import * as Buddy from "./buddy.js?v=2";
import { makeKid, makeCache, bones, eyeArt, mouthArt } from "./kid3d.js?v=5";
import { flatQ } from "./coastSkin.js?v=10";
import { lodJoin } from "./fairSkin.js?v=7";
import { KINDS as GROUND, U } from "./kartMap.js?v=1";
import { TUNE } from "./kartCore.js?v=4";
import { body as makeBody, wheels as makeWheels, engine as makeEngine, flag as makeFlag, helmet as makeHelmet, numberArt, bag, SPEC, KIND, KINDS, J, PAINTS, RIVAL_LOOKS, SKIN, MAST, CLOTH } from "./kartBodies.js?v=2";
import { TRAILS } from "./kartGarage.js?v=2";
const { rgb, clamp, smooth, mixN, D2R, TAU } = G;
/** How far off the true shape each version may be, in lengths; and which of them a kart gets: [the one followed, near, from 15 m, from 40 m], for High, Medium and Low. */
const LOOSE = [0.12, 0.42, 0.85, 1.5, 3, 6], PICK = [[0, 1, 3, 4], [1, 2, 4, 5], [2, 3, 4, 5]], FAR1 = 15 * U, FAR2 = 40 * U;
const N = J.n, MAN = J.man, HEAD = MAN + 2, kindNo = Object.fromEntries(KINDS.map((k, i) => [k, i])), STAND = Object.assign({}, Buddy.REST, { lSh: [0, 0, 14], rSh: [0, 0, -14], lEl: [0, 0, 0], rEl: [0, 0, 0], blink: 0, mouth: -1, eyes: -1, brow: 0, worried: 0 });
const CORE = ["pelvis", "chest", "head", "lArm", "lFore", "rArm", "rFore", "lThigh", "lShin", "lFoot", "rThigh", "rShin", "rFoot"], NO = Object.fromEntries(CORE.map((k, i) => [k, MAN + i]));
const framesOf = (b) => [[b.pelvis, b.R], [b.chest, b.S], [b.head, b.N], [b.l.sh, b.l.U], [b.l.el, b.l.W], [b.r.sh, b.r.U], [b.r.el, b.r.W], [b.l.hp, b.l.T], [b.l.kn, b.l.L], [b.l.an, b.l.F], [b.r.hp, b.r.T], [b.r.kn, b.r.L], [b.r.an, b.r.F]];

/* ---------- places and turns without making objects: a joint is 12 numbers: its X, Y and Z axes and where it is ---------- */
const mat = () => { const m = new Float64Array(12); m[0] = m[4] = m[8] = 1; return m; };
/** o = b inside a. o is neither of them. */
function inA(o, a, b) { for (let c = 0; c < 12; c += 3) { const x = b[c], y = b[c + 1], z = b[c + 2]; o[c] = a[0] * x + a[3] * y + a[6] * z; o[c + 1] = a[1] * x + a[4] * y + a[7] * z; o[c + 2] = a[2] * x + a[5] * y + a[8] * z; } o[9] += a[9]; o[10] += a[10]; o[11] += a[11]; return o; }
/** Turned by x, then y, then z (radians), standing at a, b, c: js/shape3d.js turned(). */
function turn(o, x, y, z, a = 0, b = 0, c = 0) { const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z); o[0] = cz * cy; o[1] = sz * cy; o[2] = -sy; o[3] = cz * sy * sx - sz * cx; o[4] = sz * sy * sx + cz * cx; o[5] = cy * sx; o[6] = cz * sy * cx + sz * sx; o[7] = sz * sy * cx - cz * sx; o[8] = cy * cx; o[9] = a; o[10] = b; o[11] = c; return o; }
/** Turning about the place a, b, c instead of about 0: moves o so that place stays where it is, plus dx, dy, dz. */
function about(o, a, b, c, dx = 0, dy = 0, dz = 0) { o[9] = a + dx - (o[0] * a + o[3] * b + o[6] * c); o[10] = b + dy - (o[1] * a + o[4] * b + o[7] * c); o[11] = c + dz - (o[2] * a + o[5] * b + o[8] * c); return o; }
const ofFrame = ([o, F]) => Float64Array.from([...F[0], ...F[1], ...F[2], ...o]);
const back = (m) => { const o = mat(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = m[j * 3 + i]; for (let i = 0; i < 3; i++) o[9 + i] = -(m[i * 3] * m[9] + m[i * 3 + 1] * m[10] + m[i * 3 + 2] * m[11]); return o; };   // the other way
/** Where a driver's joints are while its mesh is made (standing up straight), and the way back from there. */
const STOOD = framesOf(bones(STAND)).map(ofFrame), UNDO = STOOD.map(back);

/* ---------- shapes into one set of points with six orders to draw them in ---------- */
/** A shape that was joined from several grids (js/kid3d.js), taken apart again, so each can be made simpler. */
function apart(g) {
    const i = g.i, n = i.length, low = new Uint32Array(n + 1); low[n] = 1e9; for (let k = n - 1; k >= 0; k--) low[k] = Math.min(low[k + 1], i[k]); const out = []; let from = 0, top = -1;
    for (let k = 0; k <= n; k += 3) { if (k === n || (k > from && low[k] > top)) { if (k > from) { const a = low[from], V = (k === n ? g.p.length / 3 : low[k]) - a, cut = (x, w) => x.subarray(a * w, (a + V) * w), o = new Uint32Array(k - from); for (let q = from; q < k; q++) o[q - from] = i[q] - a; out.push({ p: cut(g.p, 3), n: cut(g.n, 3), c: cut(g.c, 3), t: cut(g.t, 2), i: o, x: cut(g.x, 1), b: cut(g.b, 3), m: g.m && cut(g.m, 1) }); } from = k; } if (k < n) top = Math.max(top, i[k], i[k + 1], i[k + 2]); }
    return out;
}
/** list: { g, kind, s, j }, g: { p, n, c, i, t, q (its place on the material, in lengths), uv (its place on a picture instead) }. g.b, g.bn: where its points are when it is made, if p is only where they are when it sits (so a bent elbow keeps its rows). */
function pack(list) {
    let V = 0; const at = []; for (const e of list) { at.push(V); V += e.g.p.length / 3; } const from = new Uint32Array(V); list.forEach((e, k) => from.fill(k, at[k], k + 1 < list.length ? at[k + 1] : V));
    const j = lodJoin(list.map((e, k) => { const n = e.g.p.length / 3, t = new Float32Array(n * 2); for (let i = 0; i < n; i++) t[i * 2] = at[k] + i; return { p: e.g.p, n: e.g.n, c: e.g.c, t, i: e.g.i, k: null, a: null }; }), LOOSE); if (!j) return null;
    const W = j.p.length / 3, o = { V: W, pos: new Float32Array(W * 3), nor: new Int8Array(W * 4), col: new Uint8Array(W * 4), att: new Uint8Array(W * 4), q: new Float32Array(W * 2), i: j.i, runs: j.runs, sit: j.p, sitN: j.n }, P = [0, 0, 0];
    for (let v = 0; v < W; v++) {
        const id = j.t[v * 2], e = list[from[id]], k = id - at[from[id]], g = e.g, b = g.b || g.p, bn = g.bn || g.n, K = KIND[e.kind]; P[0] = b[k * 3]; P[1] = b[k * 3 + 1]; P[2] = b[k * 3 + 2]; o.pos.set(P, v * 3); for (let c = 0; c < 3; c++) { o.nor[v * 4 + c] = Math.round(bn[k * 3 + c] * 127); o.col[v * 4 + c] = Math.round(255 * Math.sqrt(clamp(g.c[k * 3 + c], 0, 1))); } o.col[v * 4 + 3] = 255;
        o.att[v * 4] = kindNo[e.kind] + 32 * e.s; const w = g.m ? g.m[k] : typeof e.j === "function" ? e.j(P) : e.j; if (typeof w === "number") o.att[v * 4 + 2] = o.att[v * 4 + 3] = w; else { o.att[v * 4 + 1] = Math.round(255 * clamp(w[2], 0, 1)); o.att[v * 4 + 2] = w[0]; o.att[v * 4 + 3] = w[1]; }
        if (g.uv) { o.q[v * 2] = g.uv[k * 2]; o.q[v * 2 + 1] = g.uv[k * 2 + 1]; } else if (e.kind === "art") { o.q[v * 2] = g.q[k * 2]; o.q[v * 2 + 1] = g.q[k * 2 + 1]; } else { if (!g.q) flatQ(g); const s = K[1]; o.q[v * 2] = g.q[k * 2] * (g.round ? Math.max(1, Math.round(g.round / s)) / g.round : 1 / s); o.q[v * 2 + 1] = g.q[k * 2 + 1] / s; }
    }
    return o;
}

/* ---------- how open each point is to the sky: a coarse grid of what is solid, and a few looks out from each point ---------- */
const CELL = 2.6, GX = 32, GY = 46, GZ = 54, X0 = -GX * CELL * 0.5, Y0 = -5, Z0 = -72, LOOKS = (() => { const o = []; for (const [x, y, z] of G.spread(26)) o.push([x, y, z]); return o; })(), STEPS = [[4, 1], [7, 0.85], [11, 0.65], [16, 0.45], [23, 0.28]];
const cellOf = (x, y, z) => { const i = ((x - X0) / CELL) | 0, j = ((y - Y0) / CELL) | 0, k = ((z - Z0) / CELL) | 0; return i < 0 || j < 0 || k < 0 || i >= GX || j >= GY || k >= GZ ? -1 : (k * GY + j) * GX + i; };
function solidIn(grid, o, skip = -1) { const [a, n] = o.runs[1], p = o.sit; for (let t = a; t < a + n; t += 3) { const A = o.i[t] * 3, B = o.i[t + 1] * 3, C = o.i[t + 2] * 3; if (skip >= 0 && o.att[(o.i[t]) * 4 + 2] >= skip && o.att[o.i[t] * 4 + 2] < MAN) continue; const L = Math.max(Math.hypot(p[A] - p[B], p[A + 1] - p[B + 1], p[A + 2] - p[B + 2]), Math.hypot(p[A] - p[C], p[A + 1] - p[C + 1], p[A + 2] - p[C + 2])), m = Math.min(24, Math.ceil(L / CELL) + 1); for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / m, v = j / m, w = 1 - u - v, c = cellOf(p[A] * w + p[B] * u + p[C] * v, p[A + 1] * w + p[B + 1] * u + p[C + 1] * v, p[A + 2] * w + p[B + 2] * u + p[C + 2] * v); if (c >= 0) grid[c] = 1; } } return grid; }
function openOf(grid, o) {
    const out = new Uint8Array(o.V), p = o.sit, n = o.sitN; for (let v = 0; v < o.V; v++) {
        const a = v * 3, x = p[a] + n[a] * 3.2, y = p[a + 1] + n[a + 1] * 3.2, z = p[a + 2] + n[a + 2] * 3.2; let s = 0, m = 0;
        for (const d of LOOKS) { const f = d[0] * n[a] + d[1] * n[a + 1] + d[2] * n[a + 2]; if (f < 0.15) continue; let hit = 0; for (let q = 0; q < 5; q++) { const l = STEPS[q][0], yy = y + d[1] * l; if (yy < 0) { hit = Math.max(hit, 0.55 * STEPS[q][1]); break; } const c = cellOf(x + d[0] * l, yy, z + d[2] * l); if (c >= 0 && grid[c]) { hit = STEPS[q][1]; break; } } s += f * (1 - hit); m += f; }
        const k = m ? s / m : 1; out[v] = Math.round(255 * clamp(0.12 + 0.95 * k * (0.35 + 0.65 * k), 0, 1));
    } return out;
}

/* ---------- a driver: the student's own character, seated ---------- */
const fake = (kind, extra) => ({ userData: { kind, two: !!(extra && extra.two) }, dispose() {} }), AS = { skin: "skin", hair: "hair", cloth: "cloth", felt: "cloth", gloss: "satin", metal: "brass", gem: "enamel", glow: "satin", lens: "enamel", visor: "enamel" };
/** The seat as js/kid3d.js sees it: hips where the kart has them, feet at the pedals. Arms and head are worked out in every picture. */
const seated = (S) => Object.assign({}, STAND, { pos: [0, S.hip[1] - 37.3, S.hip[2]], spine: [-7, 0, 0], neck: [5, 0, 0], lFt: [3.6, S.foot[1], S.foot[2]], rFt: [-3.6, S.foot[1], S.foot[2]], lToe: -18, rToe: -18, lSh: [-52.6, -1.8, 32.4], lEl: [-68.3, 0, -1.2], rSh: [-52.7, 1.9, -33], rEl: [-68.3, 0, 0.1] });
const FACE = 256, SIDE = 64, cellAt = (i) => [(i % 4) * SIDE, FACE / 2 + Math.floor(i / 4) * SIDE];
/** Their shirt, eyes and mouths in one small picture: cells 0 to 3 the left eye, the right, shut, happy; 4 to 6 their own mouth, a big smile, an "oh". */
function faceArt(o, shirt, px) { const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d"); g.scale(px / FACE, px / FACE); if (shirt) g.drawImage(shirt, 0, 0, FACE, FACE / 2 - 4); const cell = (i, half, draw) => { const [x, y] = cellAt(i); g.save(); g.beginPath(); g.rect(x, y, SIDE, SIDE); g.clip(); g.translate(x + SIDE / 2, y + SIDE / 2); g.scale(SIDE / 2 / half, SIDE / 2 / half); draw(); g.restore(); }; cell(0, 6.6, () => eyeArt(g, o.e, 1, 1)); cell(1, 6.6, () => eyeArt(g, o.e, 1, -1)); cell(2, 6.6, () => eyeArt(g, 0, 0, 1)); cell(3, 6.6, () => eyeArt(g, 1, 1, 1)); cell(4, 5.4, () => mouthArt(g, o.m)); cell(5, 5.4, () => mouthArt(g, 1)); cell(6, 5.4, () => mouthArt(g, 2)); return c; }
/** Builds a driver from a look. helmet: "open", "goggles" or "none". Under a helmet there is no hat and no hair but what hangs out below it. */
function makeDriver(T, look, helmet, cache) {
    const capped = helmet !== "none", o = Buddy.parse(look); o.x = 0; if (capped) o.a = 0; if (helmet === "goggles") o.g = 0; const was = G.detail(0.55); let kid; try { kid = makeKid(T, fake, Buddy.stringify(o), { cache }); } finally { G.detail(was); } kid.pose(STAND, 0, [0, 0, 0]); kid.root.updateMatrixWorld(true);
    const list = [], hangs = [], seat = framesOf(bones(seated(SPEC.launch))).map(ofFrame), head = STOOD[2]; let shirt = null;
    const bend = [...Array(13)].map((_, i) => inA(mat(), seat[i], UNDO[i])), jointOf = (x) => { for (let q = x; q; q = q.parent) { const d = q.userData; if (d.b) return NO[d.b]; if (d.hang) { const k = d.hang.o.join(); let i = hangs.findIndex((h) => h.k === k); if (i < 0) { if (hangs.length >= 2) return HEAD; hangs.push({ k, o: d.hang.o, loose: d.hang.k }); i = hangs.length - 1; } return J.hang + i; } } return MAN; };
    kid.root.traverse((x) => {
        if (!x.geometry) return; const d = x.userData, md = x.material.userData || {}, kind = d.face ? "face" : d.shirt ? "shirt" : AS[md.kind]; if (!kind) return; const topped = x.parent && x.parent.userData.b === "head"; if (capped && topped && !d.face && ["hair", "felt", "cloth"].includes(md.kind)) return; const own = d.limb ? 0 : jointOf(x); if (!d.limb && (own === NO.lFoot || own === NO.rFoot)) return;   // shoes: under the deck, nobody ever sees them
        const g = x.geometry, p = g.getAttribute("position").array, n = g.getAttribute("normal").array, c0 = g.getAttribute("color").array, t = g.getAttribute("uv").array, e = x.matrixWorld.elements, V = p.length / 3, b = new Float32Array(V * 3), bn = new Float32Array(V * 3), P = new Float32Array(V * 3), Nn = new Float32Array(V * 3), W = d.rows ? V / d.rows.length : 1, m = new Array(V), c = d.face ? new Float32Array(V * 3) : c0; if (d.shirt) shirt = d.shirt.image; if (d.face) { const s = rgb(Buddy.SKINS[o.s] || Buddy.SKINS[0]); for (let i = 0; i < V; i++) c.set(s, i * 3); }
        const uv = d.face || d.shirt ? new Float32Array(V * 2) : null, hung = own >= J.hang ? hangs[own - J.hang] : null;
        for (let i = 0; i < V; i++) {
            const a = i * 3; for (let r = 0; r < 3; r++) { b[a + r] = e[r] * p[a] + e[4 + r] * p[a + 1] + e[8 + r] * p[a + 2] + e[12 + r]; bn[a + r] = e[r] * n[a] + e[4 + r] * n[a + 1] + e[8 + r] * n[a + 2]; } const l = Math.hypot(bn[a], bn[a + 1], bn[a + 2]) || 1; bn[a] /= l; bn[a + 1] /= l; bn[a + 2] /= l;
            if (hung) {   // hair that hangs: tucked in under the helmet, and shorter, so it lies between their back and the seat
                const y = b[a + 1] - head[10], q = Math.hypot(b[a] - head[9], b[a + 2] - head[11]), most = capped ? mixN(18.4, 40, smooth((-13 - y) / 9)) : 99, k = q > most ? most / q : 1; b[a] = head[9] + (b[a] - head[9]) * k; b[a + 2] = head[11] + (b[a + 2] - head[11]) * k; if (y < -15) b[a + 1] = head[10] - 15 + (y + 15) * 0.62; if (b[a + 2] < head[11] - 8) b[a + 2] += 3.4 * smooth((-14 - y) / 12);
            }
            let j0 = own, j1 = own, w = 0; if (d.limb) { const s = d.rows[Math.floor(i / W)]; if (d.limb === "body") { j0 = MAN; j1 = MAN + 1; w = smooth(s * 1.15); } else if (d.limb === "skirt") { j0 = MAN; j1 = b[a] > 0 ? NO.lThigh : NO.rThigh; w = 0.75 * smooth(-s * 1.1) * smooth(Math.abs(b[a]) / 5); } else if (d.limb.endsWith("Arm")) { j0 = NO[d.limb]; j1 = j0 + 1; w = smooth((s - 0.66) / 0.68); } else { j0 = NO[d.limb[0] + "Thigh"]; j1 = j0 + 1; w = smooth((s - 0.6) / 0.8); if (s < 0.12) { j1 = MAN; w = 0.4 * smooth((0.12 - s) / 0.17); } } }
            m[i] = w ? [j0, j1, w] : j0; for (let r = 0; r < 3; r++) { let v = 0, vn = 0; for (const [jj, f] of w ? [[j0, 1 - w], [j1, w]] : [[j0, 1]]) { const M = bend[jj >= J.hang ? 2 : jj - MAN]; v += f * (M[r] * b[a] + M[3 + r] * b[a + 1] + M[6 + r] * b[a + 2] + M[9 + r]); vn += f * (M[r] * bn[a] + M[3 + r] * bn[a + 1] + M[6 + r] * bn[a + 2]); } P[a + r] = v; Nn[a + r] = vn; }
            if (uv) { uv[i * 2] = clamp(t[i * 2], 0, 1) + (d.face ? 10 * d.face : 0); uv[i * 2 + 1] = d.shirt ? 0.516 + clamp(t[i * 2 + 1], 0, 1) * 0.484 : clamp(t[i * 2 + 1], 0, 1); }
        }
        const id = new Float32Array(V); for (let i = 0; i < V; i++) id[i] = i; for (const q of apart({ p: P, n: Nn, c, t, i: Uint32Array.from(g.index.array), x: id, b })) { const V2 = q.x.length, f = q.x[0], cut = { p: q.p, n: q.n, c: q.c, t: q.t, i: q.i, b: q.b, bn: bn.subarray(f * 3, (f + V2) * 3), m: m.slice(f, f + V2), uv: uv && uv.subarray(f * 2, (f + V2) * 2) }; if (!uv) { const l = { p: cut.b, n: cut.bn }; flatQ(l); cut.q = l.q; } list.push({ g: cut, kind, s: 0, j: 0 }); }
    });
    if (capped) for (const e of helmetOf(helmet).list) { const g = e.g, stood = G.place(g, [head[9], head[10], head[11]]), M = bend[2]; const V = g.p.length / 3, P = new Float32Array(V * 3), Nn = new Float32Array(V * 3), m = new Array(V); for (let i = 0; i < V; i++) { const a = i * 3; m[i] = typeof e.j === "function" ? e.j([g.p[a], g.p[a + 1], g.p[a + 2]]) : e.j; for (let r = 0; r < 3; r++) { P[a + r] = M[r] * stood.p[a] + M[3 + r] * stood.p[a + 1] + M[6 + r] * stood.p[a + 2] + M[9 + r]; Nn[a + r] = M[r] * g.n[a] + M[3 + r] * g.n[a + 1] + M[6 + r] * g.n[a + 2]; } } list.push({ ...e, j: 0, g: { p: P, n: Nn, c: g.c, t: g.t, i: g.i, b: stood.p, bn: g.n, m, q: g.q, uv: g.uv, round: g.round } }); }
    kid.dispose(); return { part: pack(list), hangs, look: o, shirt };
}
const helmets = {}; const helmetOf = (k) => helmets[k] || (helmets[k] = makeHelmet(k));

/* ---------- the graphics programs ---------- */
const VERT = `attribute vec4 kc,kb;attribute vec2 kq;uniform vec4 uJ[${N * 3}];uniform vec3 pal[7];uniform vec4 uFace;uniform float num;varying vec3 c,w,n;varying vec2 q;varying float o;flat varying float m;
void main(){int a=int(kb.z+.5)*3,b=int(kb.w+.5)*3;float s=kb.y/255.;vec4 A=mix(uJ[a],uJ[b],s),B=mix(uJ[a+1],uJ[b+1],s),C=mix(uJ[a+2],uJ[b+2],s),l=vec4(position,1.);vec4 p=modelMatrix*vec4(dot(A,l),dot(B,l),dot(C,l),1.);w=p.xyz;n=mat3(modelMatrix)*vec3(dot(A.xyz,normal),dot(B.xyz,normal),dot(C.xyz,normal));
float sl=floor((kb.x+.5)/32.);m=kb.x-32.*sl;c=kc.rgb*kc.rgb*pal[int(sl+.5)];o=kc.a;q=kq;int K=int(m+.5);
if(K==${kindNo.art}){float e=floor(q.x);vec2 f=vec2(fract(q.x),q.y);if(e<.5)e=num-1.;q=vec2((mod(e,4.)+f.x)*.25,1.-(floor(e*.25+.01)+1.-f.y)*.25);}
else if(K==${kindNo.face}||K==${kindNo.glass}){float e=floor(q.x*.1+.02);vec2 f=.03+.94*vec2(q.x-10.*e,q.y);e=e<1.5?uFace.x:e<2.5?uFace.y:uFace.z;q=vec2((mod(e,4.)+f.x)*.25,1.-(.5+(floor(e*.25+.01)+1.-f.y)*.25));}
gl_Position=projectionMatrix*viewMatrix*p;}`;
/** head: the world's own light, straight from js/coastSkin.js's material, so a kart is lit the way the ground under it is. */
const paintJob = (head) => head + `const vec4 HOW2[${KINDS.length}]=vec4[](${KINDS.map((k) => { const [l, , r, d, s] = KIND[k]; return `vec4(${l}.,${r.toFixed(3)},${d.toFixed(3)},${s.toFixed(3)})`; }).join(",")});const float MIR[${KINDS.length}]=float[](${KINDS.map((k) => KIND[k][5].toFixed(3)).join(",")});
uniform sampler2D art,pic;uniform float amb;uniform vec3 pal[7];uniform vec4 uFace;varying vec3 c,w,n;varying vec2 q;varying float o;flat varying float m;
void main(){int K=int(m+.5);vec3 g=normalize(n),v=cameraPosition-w,e=normalize(v),cc=c;vec2 dx=dFdx(q),dy=dFdy(q);
if(K==${kindNo.lamp}){float f=max(0.,dot(g,e)),l=dot(c,vec3(.4));gl_FragColor=done(c*c*(1.05+1.1*f*f)+vec3(1.,.74,.46)*(.22+1.5*f*f*f*f)*l*l,w);return;}
vec4 H=HOW2[K],t=vec4(.5,.502,.502,.502);bool metal=K==${kindNo.brass}||K==${kindNo.iron};
if(K==${kindNo.art})cc=textureGrad(art,q,dx,dy).rgb;else if(K==${kindNo.shirt})cc=textureGrad(pic,q,dx,dy).rgb;else if(K==${kindNo.face}){vec4 x=textureGrad(pic,q,dx,dy);if(x.a<.06)discard;cc=cc*(1.-x.a)+x.rgb;}
else if(K==${kindNo.glass}){vec4 x=textureGrad(pic,q,dx,dy)*uFace.w;cc=(mix(pal[1]*.7,c,uFace.w)*(1.-x.a)+x.rgb)*vec3(1.,.63,.22);}
else if(K==${kindNo.shell}){float x=abs(q.x*96.),f=max(fwidth(x),.04);cc=mix(cc,pal[2],1.-smoothstep(4.7-f,4.7+f,x)*(1.-smoothstep(6.-f,6.+f,x)*(1.-smoothstep(7.4-f,7.4+f,x))));t=textureGrad(skin,vec3(q*.4,H.x),dx*.4,dy*.4);}else t=textureGrad(skin,vec3(q,H.x),dx,dy);
cc*=(.35+t.r*1.3)*(vec3(1.)+vec3(.34,.02,-.4)*(t.g-.502));vec3 N=g;
if(lvl<.5&&H.z>.04){vec3 px=dFdx(w),py=dFdy(w),r1=cross(py,g),r2=cross(g,px),tu=r1*dx.x+r2*dy.x,tv=r1*dx.y+r2*dy.y;float im=inversesqrt(max(max(dot(tu,tu),dot(tv,tv)),1e-20));vec2 b=(t.ba-.502)*2.*H.z;N=normalize(g+(tu*b.x+tv*b.y)*im);}
float open=o*amb,nl=max(0.,dot(N,sunD)),sh=dot(g,sunD)>-.1?sunAt(w,g)*smoothstep(.1,.5,o):0.,nv=max(0.,dot(N,e));vec3 up=mix(lowC,skyC,N.y*.5+.5);
if(lvl<.5){vec3 f=normalize(vec3(sunD.x,0.,sunD.z));up+=horC*.2*max(0.,dot(N,f))+antC*.08*max(0.,-dot(N,f));}
if(lvl<1.5)up+=lampsAt(w,N)/max(.3,amb);vec3 L=cc*(sunC*nl*sh+up*open);
float r=clamp(H.y+(.5-t.r)*.3,.12,1.),a2=r*r*r*r,F=1.-nv;F*=F*F*F*(1.-r*.6);vec3 h=normalize(e+sunD),R=reflect(-e,N);float D=min(16.,exp((max(0.,dot(N,h))-1.)*2./max(a2,.002))/(3.14*max(a2,.002)));
float s=dot(R.xz,sunD.xz)*inversesqrt(max(dot(R.xz,R.xz)*dot(sunD.xz,sunD.xz),1e-6))*.5+.5;vec3 sky=lvl<.5?airAt(normalize(vec3(R.x,abs(R.y)+.03,R.z))):mix(mix(antC,horC,s*s*s),mix(midC,zenC,smoothstep(.3,1.,R.y)),smoothstep(0.,.35,R.y));sky=mix(lowC*.55,sky,smoothstep(-.12,.16,R.y));
float M=MIR[K];if(metal){L=L*(1.-.55*M)+cc*sky*open*M*1.5+(cc*.7+.1)*sunC*nl*sh*H.w*D*.16;}
else L+=sky*open*M*(.045+.8*F)+sunC*nl*sh*H.w*D*(.04+.5*F)*.3;
if(K==${kindNo.skin}||K==${kindNo.face}||K==${kindNo.hair}||K==${kindNo.shirt}||K==${kindNo.cloth})L+=(vec3(.4,.5,.68)*(.3+.7*cc))*F*open*.55;
gl_FragColor=done(L,w);}`;
const GHOSTLY = `varying vec3 c,w,n;varying vec2 q;varying float o;flat varying float m;void main(){vec3 e=normalize(cameraPosition-w);float f=1.-abs(dot(normalize(n),e));f*=f;gl_FragColor=vec4(mix(vec3(.55,.78,1.),vec3(.93,.98,1.),f),.2+.55*f);}`;
/** The shadows. l: the place on the ground, in the kart's own frame; s: the way to the sun there. A few round shapes stand for the kart. */
const DARKV = `attribute vec3 l,s;attribute vec2 d;varying vec3 p,u,w;varying vec2 k;void main(){p=l;u=s;k=d;w=position;vec4 v=viewMatrix*vec4(position,1.);float L=length(v.xyz);v.xyz*=1.-min(.05,11./L);gl_Position=projectionMatrix*v;}`;
const darkF = (head) => head + `varying vec3 p,u,w;varying vec2 k;
float near(vec3 d,vec3 a,vec3 b,float r){a-=p;b-=p;float ta=dot(a,d);a-=d*ta;b-=d*dot(b,d);vec3 e=b-a;float t=clamp(-dot(a,e)/max(dot(e,e),1e-4),0.,1.),g=2.2+max(0.,ta)*.035;return 1.-smoothstep(r-g,r+g,length(a+e*t));}
void main(){float a;if(k.x<.5){vec2 q=abs(p.xz)-vec2(20.,38.);float d=length(max(q,0.));a=1.-smoothstep(0.,30.,d);vec2 t=vec2(abs(p.x)-27.,abs(p.z)-32.);a=max(a*a*.78,exp(-dot(t,t)*.007));a*=k.y;}
else{vec3 d=normalize(u);a=near(d,vec3(0.,20.,-38.),vec3(0.,19.,40.),16.5);a=max(a,near(d,vec3(0.,62.,-16.),vec3(0.,63.,-16.),22.));a=max(a,near(d,vec3(0.,28.,-22.),vec3(0.,50.,-17.),13.));a=max(a,near(d,vec3(-26.,13.,-31.),vec3(26.,13.,-31.),12.));a=max(a,near(d,vec3(-26.,11.,33.),vec3(26.,11.,33.),10.));if(a<.01)discard;a*=k.y*sunAt(w,vec3(0.,1.,0.));}
if(a<.004)discard;gl_FragColor=vec4(.02,.035,.10,a);}`;

export async function makeCars(T, M, o) {
    const { A, S, rest = async () => {}, calm = false } = o, world = o.world || null, group = new T.Group(), t00 = performance.now(), cache = makeCache(), cars = new Set(), ends = [], kits = {}, drivers = new Map(); let rank = o.rank || 0, worst = 0, tick = t00; const breathe = async () => { worst = Math.max(worst, performance.now() - tick); await rest(); tick = performance.now(); }; group.name = "karts";
    /* ---------- made once: every body with all its wheels and flags, the numbers, the computer's drivers ---------- */
    const art = (() => { const px = [1024, 512, 512][rank], c = document.createElement("canvas"); c.width = c.height = px; numberArt(c.getContext("2d"), px, px); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = rank ? 2 : 6; ends.push(() => t.dispose()); return t; })();
    const nude = (id) => { const S1 = SPEC[id], b = bag(); b.put("satin", 0, 0, G.ell([0, S1.hip[1] + 22, S1.hip[2] - 2], [10, 16, 8], [1, 1, 1], { nu: 8, nv: 8 }), G.ell([0, S1.hip[1] + 43, S1.hip[2] - 2], [21, 21, 21], [1, 1, 1], { nu: 10, nv: 10 }), G.tube([[-5, S1.hip[1] - 3, S1.hip[2]], [-4, S1.foot[1] + 6, S1.foot[2] - 8]], 5, [1, 1, 1], { nu: 6, nv: 4 }), G.tube([[5, S1.hip[1] - 3, S1.hip[2]], [4, S1.foot[1] + 6, S1.foot[2] - 8]], 5, [1, 1, 1], { nu: 6, nv: 4 })); return pack(b.list); };
    function* kitOf(id) { const k = { base: pack(makeBody(id).list), wheels: {}, engines: {}, flags: {} }; yield; k.grid = solidIn(new Uint8Array(GX * GY * GZ), k.base, 1); for (const w of ["fat", "spoke", "white", "mud"]) { k.wheels[w] = pack(makeWheels(id, w).list); yield; } const g2 = solidIn(solidIn(k.grid.slice(), k.wheels.fat), nude(id)), lit = (q) => { const a = openOf(g2, q); for (let v = 0; v < q.V; v++) { const j = q.att[v * 4 + 2]; q.col[v * 4 + 3] = j === J.puff1 || j === J.puff2 ? 255 : a[v]; } }; lit(k.base); yield; for (const w in k.wheels) { lit(k.wheels[w]); yield; } for (const e of ["long", "spring", "boiler"]) { k.engines[e] = pack(makeEngine(id, e).list); lit(k.engines[e]); yield; } for (const f of ["pennant", "wind", "none"]) k.flags[f] = pack(makeFlag(id, f).list); kits[id] = k; }
    const kit = (id) => { if (!kits[id]) { const g = kitOf(id); while (!g.next().done); } return kits[id]; };
    function driverOf(look, hat) { const key = look + "/" + hat; let d = drivers.get(key); if (!d) { if (drivers.size > 24) drivers.delete(drivers.keys().next().value); d = makeDriver(T, look, hat, cache); d.open = {}; drivers.set(key, d); } return d; }
    /** How open the driver's points are depends on the kart round them. */
    const openIn = (d, id) => { if (!d.open[id]) { const S1 = SPEC[id], L = SPEC.launch, q = d.part, dy = S1.hip[1] - L.hip[1], dz = S1.hip[2] - L.hip[2], moved = { ...q, sit: q.sit.slice() }; for (let v = 0; v < q.V; v++) { moved.sit[v * 3 + 1] += dy; moved.sit[v * 3 + 2] += dz; } d.open[id] = openOf(solidIn(kit(id).grid.slice(), moved), moved); } return d.open[id]; };
    for (const id of Object.keys(SPEC)) { const g = kitOf(id); while (!g.next().done) await breathe(); await breathe(); } for (const id in RIVAL_LOOKS) { driverOf(RIVAL_LOOKS[id], "goggles"); await breathe(); }

    /* ---------- materials ---------- */
    const head = S.solid.fragmentShader.split("varying vec3 c,w,n;")[0], solid = paintJob(head), box = (() => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array([0, -85, 0, 0, 175, 0]), 3)); g.computeBoundingSphere(); return g.boundingSphere; })();
    const paint = (uni) => new T.ShaderMaterial({ uniforms: Object.assign({}, S.solid.uniforms, uni), vertexShader: VERT, fragmentShader: solid }), veil = (uni, only) => new T.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: GHOSTLY, transparent: true, colorWrite: !only });

    /* ---------- shadows: two patches of ground a kart, all in one draw ---------- */
    const MOST = 9, dark = (() => { const g = new T.BufferGeometry(), n = MOST * 8, P = new Float32Array(n * 3), L = new Float32Array(n * 3), s = new Float32Array(n * 3), d = new Float32Array(n * 2), I = []; for (let i = 0; i < MOST * 2; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); const at = {}; for (const [k, a, w] of [["position", P, 3], ["l", L, 3], ["s", s, 3], ["d", d, 2]]) { at[k] = new T.BufferAttribute(a, w); at[k].setUsage(35048); g.setAttribute(k, at[k]); } g.setIndex(I); const m = new T.ShaderMaterial({ uniforms: S.solid.uniforms, vertexShader: DARKV, fragmentShader: darkF(head), transparent: true, depthWrite: false, side: T.DoubleSide }), x = new T.Mesh(g, m); x.frustumCulled = false; x.renderOrder = 1; x.name = "kart shadows"; group.add(x); ends.push(() => { g.dispose(); m.dispose(); }); return { x, P, L, s, d, at }; })();
    const slots = new Array(MOST).fill(null);
    dark.x.onBeforeRender = () => { for (const k in dark.at) dark.at[k].needsUpdate = true; };

    function car(spec0) {
        const st = { body: "launch", tint: "navy", number: 1, hat: "open", wheels: "fat", engine: "ferry", flag: "pennant", trail: "gold", look: null, name: "", main: false, ghost: false }, slot = slots.indexOf(null); let on = true, dead = false, geo = null, face = null, key = "", mesh, mats, runs = null, lv = -1, S1 = SPEC.launch, hangs = [], mood = "drive", far = 0;
        const uJ = new Float32Array(N * 12), pal = Array.from({ length: 7 }, () => new T.Vector3(1, 1, 1)), uni = { uJ: { value: uJ }, pal: { value: pal }, uFace: { value: new Float32Array([0, 1, 4, 0]) }, num: { value: 1 }, amb: { value: 1 }, art: { value: art }, pic: { value: art } }; for (let i = 0; i < N; i++) uJ[i * 12] = uJ[i * 12 + 5] = uJ[i * 12 + 10] = 1;
        const q = {};   // everything that swings or eases, as plain numbers
        const calmDown = () => Object.assign(q, { y: 0, vy: 0, sq: 0, vsq: 0, pi: 0, vpi: 0, ro: 0, vro: 0, le: 0, vle: 0, fo: 0, vfo: 0, hy: 0, st: 0, sp: 0, sr: 0, sf: 0, v0: 0, ac: 0, d0: 0, d1: 0, d2: 0, d3: 0, vd: 0, dist: 0, trick: 0, tk: 0, tdir: 1, spin0: 0, turns: 0, up: 0, cheer: 0, look: 0, ly: 0, lp: 0, lt: 0, wave: 0, wt: 3, go: 0.6, bo: 0, fl: 0, wind: 0.2, ph: 0, hx: 0, vhx: 0, hz: 0, vhz: 0, gy: 0, ny: 1, nx: 0, nz: 0, gx0: 0, gz0: 0, gy0: 0, set: false, blink: 0, bt: 1.5, dim: 1, puff: 0, clock: 0, last: 0, gsx: 0, gsz: 0, n: 0 }); calmDown();
        /* ---------- what it wears ---------- */
        function dress(n = {}) {
            for (const k in st) if (n[k] !== undefined) st[k] = n[k]; if (n.id) st.id = n.id; if (!SPEC[st.body]) st.body = "launch"; S1 = SPEC[st.body]; const look = st.look || RIVAL_LOOKS[st.id] || Buddy.seedLook(st.name || st.id || "Sam"), hat = st.ghost ? "open" : st.hat;
            PAINTS(st.tint, (TRAILS.find((x) => x.id === st.trail) || TRAILS[0]).c).forEach((c, i) => pal[i + 1].set(c[0], c[1], c[2])); uni.num.value = st.number || 1; const was = key; key = [st.body, st.wheels, st.engine, st.flag, look, hat].join("|"); if (was === key) return;
            const d = driverOf(look, hat), k = kit(st.body), parts = [k.base, k.wheels[st.wheels] || k.wheels.fat, k.engines[st.engine], d.part, k.flags[st.flag]].filter(Boolean), V = parts.reduce((s, p) => s + p.V, 0), pos = new Float32Array(V * 3), nor = new Int8Array(V * 4), col = new Uint8Array(V * 4), att = new Uint8Array(V * 4), uv = new Float32Array(V * 2), open = openIn(d, st.body); hangs = d.hangs;
            let v = 0; const base = parts.map((p) => { const b = v; pos.set(p.pos, v * 3); nor.set(p.nor, v * 4); col.set(p.col, v * 4); att.set(p.att, v * 4); uv.set(p.q, v * 2); if (p === d.part) for (let i = 0; i < p.V; i++) col[(v + i) * 4 + 3] = open[i]; v += p.V; return b; });
            const idx = new (V < 65536 ? Uint16Array : Uint32Array)(parts.reduce((s, p) => s + p.i.length, 0)); runs = []; let x = 0; for (let l = 0; l < LOOSE.length; l++) { const from = x; parts.forEach((p, i) => { const [a, m] = p.runs[l], b = base[i]; for (let e = a; e < a + m; e++) idx[x++] = p.i[e] + b; }); runs.push([from, x - from]); }
            const g = new T.BufferGeometry(); for (const [n2, a, w, nm] of [["position", pos, 3, false], ["normal", nor, 4, true], ["kc", col, 4, true], ["kb", att, 4, false], ["kq", uv, 2, false]]) g.setAttribute(n2, new T.BufferAttribute(a, w, nm)); g.setIndex(new T.BufferAttribute(idx, 1)); g.boundingSphere = box; if (geo) geo.dispose(); geo = g; lv = -1; { const c = rgb(Buddy.SKINS[d.look.s] || Buddy.SKINS[0]); pal[SKIN].set(c[0], c[1], c[2]); }
            if (!st.ghost) { const px = st.main ? 512 : 256, id = look + px; if (!face || face.id !== id) { if (face) face.t.dispose(); const t = new T.CanvasTexture(faceArt(d.look, d.shirt, px)); t.colorSpace = T.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = 2; face = { id, t }; uni.pic.value = t; } }
            if (!mesh) {
                mats = st.ghost ? [veil(uni, true), veil(uni, false)] : [paint(uni)]; mesh = mats.map((m, i) => { const y = new T.Mesh(g, m); y.matrixAutoUpdate = false; y.renderOrder = st.ghost ? 4 + i : 0; y.name = st.ghost ? "ghost" : "kart"; group.add(y); return y; });
                mesh[0].onBeforeRender = (r, sc, cam) => { const p = cam.position, e = mesh[0].matrixWorld.elements; far = Math.hypot(p.x - e[12], p.y - e[13], p.z - e[14]); level(); };
            } else mesh.forEach((y) => { y.geometry = g; });
            legs();
        }
        /** Just before it is drawn: as plain as its distance allows, with a little play so it doesn't flicker between two. */
        function level() { const P = PICK[rank]; let l; if (mood === "look") l = 0; else { const a = lv === P[2] || lv === P[3] ? 0.94 : 1.03, b = lv === P[3] ? 0.94 : 1.03; l = far > FAR2 * b ? 3 : far > FAR1 * a ? 2 : st.main ? 0 : 1; l = P[l]; } if (st.ghost) l = Math.max(l, 3); if (l !== lv) { lv = l; } geo.setDrawRange(runs[l][0], runs[l][1]); }

        /* ---------- the joints ---------- */
        const C = mat(), X = mat(), Y = mat(), Z = mat(), W = mat(), pel = mat(), che = mat(), hea = mat(), R0 = mat(), legM = [...Array(7)].map(mat);
        /** Joint j is at m in the kart's own frame (or, on: false, in the frame of the ground); undo: how it was made. */
        function put(j, m, undo, ride = true) { let a = m; if (ride) a = inA(Y, C, m); if (undo) a = inA(Z, a, undo); const e = j * 12; for (let r = 0; r < 3; r++) { uJ[e + r * 4] = a[r]; uJ[e + r * 4 + 1] = a[3 + r]; uJ[e + r * 4 + 2] = a[6 + r]; uJ[e + r * 4 + 3] = a[9 + r]; } }
        /** Hips, legs and feet never move in the seat: worked out when the kart is dressed. */
        function legs() { const b = framesOf(bones(seated(S1))).map(ofFrame); pel.set(b[0]); [0, 7, 8, 9, 10, 11, 12].forEach((i, k) => { inA(legM[k], b[i], UNDO[i]); }); }
        /** One arm: from the shoulder to the hand's place h, the elbow out and down. s: 1 left, -1 right. */
        function arm(s, hx, hy, hz, lift) {
            const a = 11.2, b = 13.2, i = s > 0 ? 3 : 5, sx = che[9] + che[0] * s * 10.4 + che[3] * (-3.6 + lift) + che[6] * -0.3, sy = che[10] + che[1] * s * 10.4 + che[4] * (-3.6 + lift) + che[7] * -0.3, sz = che[11] + che[2] * s * 10.4 + che[5] * (-3.6 + lift) + che[8] * -0.3; let dx = hx - sx, dy = hy - sy, dz = hz - sz, d = Math.hypot(dx, dy, dz) || 1; dx /= d; dy /= d; dz /= d; d = clamp(d, 5, a + b - 0.25);
            let px = s * 0.8, py = -0.62 + lift * 0.18, pz = -0.2; const f = px * dx + py * dy + pz * dz; px -= f * dx; py -= f * dy; pz -= f * dz; const l = Math.hypot(px, py, pz) || 1; px /= l; py /= l; pz /= l; const u = (a * a - b * b + d * d) / (2 * d), v = Math.sqrt(Math.max(0, a * a - u * u));
            const ex = sx + dx * u + px * v, ey = sy + dy * u + py * v, ez = sz + dz * u + pz * v, wx = sx + dx * d, wy = sy + dy * d, wz = sz + dz * d; bone(X, sx, sy, sz, ex, ey, ez, wx - ex, wy - ey, wz - ez, a); put(MAN + i, X, UNDO[i]); bone2(W, X, ex, ey, ez, wx, wy, wz, b); put(MAN + i + 1, W, UNDO[i + 1]);
        }
        /** A bone hanging from p toward e; it bends toward t. */
        function bone(m, px, py, pz, ex, ey, ez, tx, ty, tz, L) { const yx = (px - ex) / L, yy = (py - ey) / L, yz = (pz - ez) / L, f = tx * yx + ty * yy + tz * yz; let zx = tx - f * yx, zy = ty - f * yy, zz = tz - f * yz; const l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l; m[0] = yy * zz - yz * zy; m[1] = yz * zx - yx * zz; m[2] = yx * zy - yy * zx; m[3] = yx; m[4] = yy; m[5] = yz; m[6] = zx; m[7] = zy; m[8] = zz; m[9] = px; m[10] = py; m[11] = pz; }
        /** The next one, with the same side axis. */
        function bone2(m, u, px, py, pz, ex, ey, ez, L) { const yx = (px - ex) / L, yy = (py - ey) / L, yz = (pz - ez) / L, ax = u[0], ay = u[1], az = u[2]; m[0] = ax; m[1] = ay; m[2] = az; m[3] = yx; m[4] = yy; m[5] = yz; m[6] = ay * yz - az * yy; m[7] = az * yx - ax * yz; m[8] = ax * yy - ay * yx; m[9] = px; m[10] = py; m[11] = pz; }
        const spring = (x, v, to, k, c, h) => { q[v] += ((to - q[x]) * k - q[v] * c) * h; q[x] += q[v] * h; };

        /* ---------- one picture ---------- */
        function set(p, k, dt, t) {
            if (dead || !on) return; if (mood !== "drive" && !dt) { const now = performance.now(); dt = q.last ? Math.min(0.05, (now - q.last) / 1000) : 0; q.last = now; } else q.last = 0; if (mood === "look") { q.clock += dt; t = q.clock; }
            const still = mood === "look", v = still ? 0 : (k.v || 0) / U, av = Math.abs(v), steer = p.steer || 0, slip = p.slip || 0, up = still || k.up !== false, ev = still ? null : k.ev, rough = up ? (GROUND[k.kind] || GROUND.asphalt).rough : 0, top = clamp((av * U) / TUNE.top, 0, 1.35), turnR = still ? 0 : k.turn || 0, drift = still ? 0 : k.drift || 0, nyx = p.nx || 0, nyy = p.ny == null ? 1 : p.ny, nyz = p.nz || 0;
            if (!q.set || Math.hypot(p.x - q.gx0, p.z - q.gz0) > 900) { q.set = true; q.gy = p.y; q.v0 = v; q.gx0 = p.x; q.gz0 = p.z; q.gy0 = p.y; q.nx = nyx; q.ny = nyy; q.nz = nyz; q.dim = 1; }
            if (ev) for (let i = 0; i < ev.length; i++) { const e = ev[i]; if (e.t === "hop") { q.vsq += 1.5; q.vy += 26; } else if (e.t === "land") { const h = clamp((e.hard || 0) / 13, 0.12, 1); q.vsq -= 3.4 * h; q.vy -= 95 * h; q.vfo += 3.2 * h; q.vd -= 30 * h; } else if (e.t === "trick") { q.trick = 1e-4; q.tdir = Math.abs(steer) > 0.2 ? Math.sign(steer) : q.n % 2 ? 1 : -1; q.tk = (k.vy || 0) > 9 * U ? (q.n % 2 ? 2 : 0) : [0, 1, 3][q.n % 3]; q.n++; } else if (e.t === "wall" || e.t === "bump") { const h = clamp((e.hard || 0) / 12, 0.1, 1); q.vro += (q.n++ % 2 ? 1 : -1) * 3 * h; q.vfo += 3 * h; q.vsq -= h; } else if (e.t === "boost") { q.vpi -= 1.5; q.vsq += 0.5; } else if (e.t === "spin") { q.spin0 = 0; } else if (e.t === "rescue") { calmDown(); q.set = true; q.gy = p.y; q.gx0 = p.x; q.gz0 = p.z; q.gy0 = p.y; q.nx = nyx; q.ny = nyy; q.nz = nyz; } }
            const boost = still ? 0 : clamp((k.boost || 0) * 5, 0, 1); if (dt) {
                const ac = clamp((v - q.v0) / dt, -34, 34); q.v0 = v; q.ac += (ac - q.ac) * (1 - Math.exp(-9 * dt)); const lat = clamp(turnR * v, -40, 40), jolt = calm ? 0 : rough * Math.min(1, av / 12); q.dist += v * U * dt; const D = q.dist, n = Math.min(8, Math.ceil(dt / 0.009)), h = dt / n;
                const bump = jolt * (1.5 * Math.sin(D * 0.051) + 0.9 * Math.sin(D * 0.117 + 1)), toRoll = lat * 0.0034 + drift * 0.035 + jolt * 0.018 * Math.sin(D * 0.073 + 2), toPitch = up ? -q.ac * 0.0034 - boost * 0.028 + jolt * 0.012 * Math.sin(D * 0.063) : clamp(-(k.vy || 0) / U * 0.006, -0.09, 0.09), toSq = up ? 0 : clamp((k.vy || 0) / U * 0.008, -0.05, 0.085), lean = -lat * 0.0052 - drift * 0.09, fore = up ? q.ac * 0.004 - boost * 0.05 : 0;
                for (let i = 0; i < n; i++) { spring("y", "vy", up ? bump : 1.6, 330, 19, h); spring("sq", "vsq", toSq, 420, 17, h); spring("pi", "vpi", toPitch, 210, 17, h); spring("ro", "vro", toRoll, 190, 16, h); spring("le", "vle", lean, 130, 15, h); spring("fo", "vfo", fore, 150, 14, h); spring("hy", "vd", up ? 0 : -4.6, 260, 20, h); spring("hx", "vhx", clamp(-lat * 0.012, -0.5, 0.5), 70, 7, h); spring("hz", "vhz", clamp(q.ac * 0.012 - top * 0.42 - (up ? 0 : clamp((k.vy || 0) / U * 0.03, -0.4, 0.4)), -0.7, 0.4), 70, 7, h); }
                q.y = clamp(q.y, -4.2, 4.5); q.sq = clamp(q.sq, -0.15, 0.11); q.hy = clamp(q.hy, -5.5, 4);
                const e = 1 - Math.exp(-16 * dt), want = drift ? clamp(slip * 0.95 + steer * 0.12, -0.6, 0.6) : steer * mixN(0.52, 0.3, Math.min(1, top)); q.st += (want - q.st) * e; q.sw = (q.sw || 0) + ((drift ? clamp(slip * 1.5, -0.95, 0.95) : steer * 0.72) - (q.sw || 0)) * e;
                const rate = (r) => { const w = (v * U) / r; return (24 * w) / (24 + Math.abs(w)) * (1 + 0.2 * boost); }; q.sr = (q.sr + rate(S1.rear[2]) * dt) % TAU; q.sf = (q.sf + rate(S1.front[2]) * dt) % TAU;
                q.bo += (boost - q.bo) * (1 - Math.exp(-(boost > q.bo ? 22 : 9) * dt)); q.wind += (clamp(0.16 + av / 15, 0, 1.25) - q.wind) * (1 - Math.exp(-3.5 * dt)); q.ph += dt * (3 + 11 * q.wind); const wantUp = q.trick || (!up && k.air > 0.75) ? 1 : 0; q.up += (wantUp - q.up) * (1 - Math.exp(-13 * dt)); q.cheer += ((mood === "cheer" ? 1 : 0) - q.cheer) * (1 - Math.exp(-6 * dt)); q.look += ((still ? 1 : 0) - q.look) * (1 - Math.exp(-7 * dt)); q.go += ((still ? 0 : 1) - q.go) * (1 - Math.exp(-7 * dt));
                if (q.trick) { q.trick += (dt / 0.46) * (up ? 2.6 : 1); if (q.trick >= 1) q.trick = 0; } if ((q.bt -= dt) < 0) { q.blink = 0.13; q.bt = 1.6 + 3.1 * Math.abs(Math.sin(t * 7.3 + slot)); } q.blink = Math.max(0, q.blink - dt); q.puff += dt * (q.bo > 0.2 ? 2.1 : 0.55 + top * 0.5);
                if (still) { if ((q.lt -= dt) < 0) { const w = [0.55, -0.15, -0.6, 0.2, 0.05][q.n++ % 5]; q.gsx = w; q.gsz = w > 0.4 || w < -0.4 ? 0.06 : -0.05; q.lt = 1.5 + (q.n % 3) * 0.7; } if ((q.wt -= dt) < 0) { q.wave = 1.7; q.wt = 7.5; } } q.wave = Math.max(0, q.wave - dt); const le = 1 - Math.exp(-5 * dt); q.ly += ((still ? q.gsx : 0) - q.ly) * le; q.lp += ((still ? q.gsz : 0) - q.lp) * le;
                // the tunnel: the sky's share fades from its mouth in
                let dim = 1; const r = k.road; if (r && up && r.tubes && r.tubes.length) for (let i = 0; i < r.tubes.length; i++) { const deep = Math.min(r.gap(r.tubes[i][0], k.s), r.gap(k.s, r.tubes[i][1])); if (deep > -80) dim = Math.min(dim, 1 - 0.7 * smooth((deep + 80) / 700)); } q.dim += (dim - q.dim) * (1 - Math.exp(-6 * dt)); uni.amb.value = q.dim;
            }
            /* where it stands: the ground's own up, which way it points, and any trick on top of that */
            let l = Math.hypot(nyx, nyy, nyz) || 1; const ux = nyx / l, uy = nyy / l, uz = nyz / l; let ay = p.yaw, ar = 0, ap = 0, lift = 0; if (q.trick && !calm) { const u = smooth(q.trick), s = Math.sin(Math.PI * q.trick); if (q.tk === 0) ay += q.tdir * TAU * u; else if (q.tk === 1) { ay -= q.tdir * 1.35 * s; ar = q.tdir * 0.4 * s; } else if (q.tk === 2) { ar = -q.tdir * TAU * u; lift = 26 * s; } else { ap = -0.55 * s; ay += q.tdir * 0.7 * Math.sin(TAU * q.trick); lift = 5 * s; } }
            if (!still && k.spin > 0) { const all = k.spin * 9 + (k.spun || 0); if (!q.spin0) { q.spin0 = all || 1; q.turns = Math.max(1, Math.round(q.spin0 / TAU)); } const u = clamp((k.spun || 0) / q.spin0, 0, 1); ay += q.turns * TAU * (1 - (1 - u) * (1 - u)); } else q.spin0 = 0;
            const f = Math.sin(ay), g = Math.cos(ay), d = f * ux + g * uz; let zx = f - ux * d, zy = -uy * d, zz = g - uz * d; l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l; R0[0] = uy * zz - uz * zy; R0[1] = uz * zx - ux * zz; R0[2] = ux * zy - uy * zx; R0[3] = ux; R0[4] = uy; R0[5] = uz; R0[6] = zx; R0[7] = zy; R0[8] = zz; R0[9] = p.x; R0[10] = p.y + 0.4; R0[11] = p.z; let G0 = R0; if (ar || ap || lift) { turn(X, ap, 0, ar); about(X, 0, 30, 0, 0, lift, 0); G0 = inA(W, R0, X); W.set(G0); G0 = W; }
            for (let i = 0; i < mesh.length; i++) { mesh[i].matrix.set(G0[0], G0[3], G0[6], G0[9], G0[1], G0[4], G0[7], G0[10], G0[2], G0[5], G0[8], G0[11], 0, 0, 0, 1); mesh[i].matrixWorldNeedsUpdate = true; }
            /* the body on its springs: rolled, nosed up or down, squashed, and trembling while the engine idles */
            const idle = calm ? 0 : clamp(1 - av / 5, 0, 1) * (still ? 0.7 : 1), hum = idle * 0.32 * Math.sin(t * 61), shake = idle * 0.0045 * Math.sin(t * 47 + 1), bounce = calm ? 0 : q.cheer * 1.6 * Math.abs(Math.sin(t * 5.2)), sy = 1 + q.sq, sx = 1 - q.sq * 0.45; turn(C, q.pi, 0, q.ro + shake); about(C, 0, 8, 0, 0, q.y + hum + bounce, 0); for (let i = 0; i < 3; i++) { C[i] *= sx; C[3 + i] *= sy; C[6 + i] *= sx; }
            turn(X, 0, 0, 0); put(0, X, null);
            /* wheels on the ground, each over its own bumps; hanging while it is in the air */
            const jolt = calm ? 0 : rough * Math.min(1, av / 10) * 2.1; for (let i = 0; i < 4; i++) { const w = i < 2 ? S1.front : S1.rear, s = i % 2 ? -1 : 1, by = q.hy + (up ? jolt * Math.sin(q.dist * (0.083 + 0.011 * i) + i * 2.1) : 0) + (up ? clamp(-s * (drift * 0.7), -0.8, 0.8) : 0); turn(X, i < 2 ? q.sf : q.sr, i < 2 ? q.st : 0, 0); about(X, s * w[0], w[2], w[1], 0, by, 0); put(1 + i, X, null, false); turn(X, 0, 0, 0, 0, by, 0); put(J.HFL + i, X, null, false); }
            /* the steering wheel turns about its own axle, and the hands go with it */
            const th = q.sw || 0, ti = (90 - S1.tilt) * D2R, c0 = S1.wheel, ct = Math.cos(ti), si = Math.sin(ti), ch = Math.cos(th), sh = Math.sin(th); { const ax = ct, az = -si, k1 = 1 - ch; X[0] = ch; X[1] = az * sh; X[2] = -ax * sh; X[3] = -az * sh; X[4] = ch + ax * ax * k1; X[5] = ax * az * k1; X[6] = ax * sh; X[7] = ax * az * k1; X[8] = ch + az * az * k1; about(X, c0[0], c0[1], c0[2]); put(J.helm, X, null); }
            /* the tug's puffs */
            if (S1.puff) for (let i = 0; i < 2; i++) { const u = (q.puff + i * 0.5) % 1, s = (0.35 + 0.95 * q.bo) * smooth(u * 3.2) * (1 - smooth((u - 0.62) / 0.38)) * (0.55 + 0.8 * u), pf = S1.puff; if (s < 0.03) { gone(J.puff1 + i); continue; } X.fill(0); X[0] = X[4] = X[8] = s; X[9] = pf[0] * (1 - s) + 2 * Math.sin(u * 5 + i * 3); X[10] = pf[1] * (1 - s) + u * (24 + 16 * q.bo); X[11] = pf[2] * (1 - s) - u * (6 + av * 1.6); put(J.puff1 + i, X, null); } else { gone(J.puff1); gone(J.puff2); }
            turn(X, q.vfo * 0.004, 0, -q.vro * 0.012); about(X, 0, 36, -46); put(J.sway, X, null);
            /* the aerial whips back with the wind; the flag hangs when it is calm and streams when it is not */
            { const m = S1.mast, H = MAST + (st.body === "tug" || st.body === "woody" ? -10 : 0), wi = Math.min(1, q.wind), sway = calm ? 0 : 0.03 * Math.sin(t * 2.1 + slot) + 0.02 * wi * Math.sin(q.ph * 1.7); turn(X, -0.03 - 0.17 * wi - clamp(q.ac, -20, 20) * 0.003 + q.vsq * 0.02, 0, q.ro * 1.2 + sway); about(X, m[0], m[1], m[2]); put(J.mast, X, null); W.set(X); if (st.flag !== "none") { let ox = m[0], oy = m[1] + H, oz = m[2] - 0.8; const px = W[0] * ox + W[3] * oy + W[6] * oz + W[9], py = W[1] * ox + W[4] * oy + W[7] * oz + W[10], pz = W[2] * ox + W[5] * oy + W[8] * oz + W[11]; let a = px, b = py, c = pz, droop = 1.15 * (1 - smooth(wi * 1.05)); const wag = calm ? 0.12 : 1; for (let i = 0; i < 3; i++) { const yaw = wag * (0.1 + 0.2 * wi) * Math.sin(q.ph - i * 1.25) - (still ? 0.5 : clamp(turnR * 0.12, -0.25, 0.25)), pit = -droop * (0.75 + 0.2 * i) + wag * 0.07 * Math.sin(q.ph * 0.8 - i); turn(X, pit, yaw, 0); const hz = oz - CLOTH * i; X[9] = a - (X[0] * ox + X[3] * oy + X[6] * hz); X[10] = b - (X[1] * ox + X[4] * oy + X[7] * hz); X[11] = c - (X[2] * ox + X[5] * oy + X[8] * hz); put(J.f1 + i, X, null); a -= X[6] * CLOTH; b -= X[7] * CLOTH; c -= X[8] * CLOTH; } } }
            if (!st.ghost || true) person(t, steer, drift, slip, av, top, still);
            shadow(p, k, up, still, dt);
        }
        const gone = (j) => { const e = j * 12; for (let i = 0; i < 12; i++) uJ[e + i] = 0; uJ[e + 7] = 14; uJ[e + 11] = -30; };   // nothing of it is drawn: every point in one place inside the kart
        /* ---------- the driver ---------- */
        function person(t, steer, drift, slip, av, top, still) {
            for (let i = 0; i < 7; i++) put(MAN + (i ? 6 + i : 0), legM[i], null); const breathe = calm ? 0 : 0.012 * Math.sin(t * 2.2 + slot), pump = calm ? 0 : Math.sin(t * 10.4), glee = q.cheer;
            // the back: leans into a bend and against the brakes; the head stays more upright than the body and looks where they are going
            turn(X, -0.12 + clamp(q.fo, -0.32, 0.4) + breathe + glee * 0.03 * pump, q.ly * 0.25 - q.sw * 0.1, clamp(q.le, -0.34, 0.34), 0, 0, 0); inA(che, pel, X); { const a = che[3] * 20.6, b = che[4] * 20.6, c = che[5] * 20.6; che[9] += a; che[10] += b; che[11] += c; } put(MAN + 1, che, UNDO[1]);
            const yaw = clamp(steer * 0.42 * (drift ? 0.4 : 1) + slip * 0.75, -0.75, 0.75) * (1 - glee) + q.ly, pit = 0.1 - clamp(q.fo, -0.3, 0.4) * 0.75 + q.lp - glee * 0.16 - q.up * 0.1; turn(X, pit, yaw, -clamp(q.le, -0.34, 0.34) * 0.45 - q.ro * 0.5 + 0.07 * glee * Math.sin(t * 5.2)); inA(hea, che, X); { const a = hea[3] * 20.2 + hea[6] * 0.8, b = hea[4] * 20.2 + hea[7] * 0.8, c = hea[5] * 20.2 + hea[8] * 0.8; hea[9] += a; hea[10] += b; hea[11] += c; } put(HEAD, hea, UNDO[2]);
            if (st.hat === "goggles") { turn(X, 0.92 * smooth(q.go), 0, 0); inA(W, hea, X); put(J.gog, W, UNDO[2]); }
            for (let i = 0; i < hangs.length; i++) { const o2 = hangs[i].o; turn(X, clamp(q.hz * 0.55 + (calm ? 0 : 0.05 * top * Math.sin(t * 13 + i)), -0.5, 0.3) * hangs[i].loose, 0, clamp(q.hx + (calm ? 0 : 0.03 * Math.sin(t * 1.7 + i)), -0.5, 0.5) * hangs[i].loose, o2[0], o2[1], o2[2]); inA(W, hea, X); put(J.hang + i, W, null); uJ0(J.hang + i, o2); }
            // hands on the wheel at nine and three, and up in the air for a trick or a cheer
            const c0 = S1.wheel, ti = (90 - S1.tilt) * D2R, ct = Math.cos(ti), si = Math.sin(ti), R = 9.6, th = q.sw || 0, ch = Math.cos(th), sh = Math.sin(th), wave = q.wave > 0 ? smooth(Math.min(q.wave, 1.7 - q.wave) * 4) : 0;
            for (let s = 1; s >= -1; s -= 2) { const ua = Math.max(q.up, glee * (0.75 + 0.25 * (calm ? 1 : Math.sin(t * 10.4 + s)))), u2 = s > 0 ? Math.max(ua, wave) : ua, x1 = c0[0] + s * R * ch, y1 = c0[1] - s * R * sh * si + 0.9 * ct, z1 = c0[2] - s * R * sh * ct - 0.9 * si, wob = calm ? 0 : Math.sin(t * 11) * wave * 5 * (s > 0 ? 1 : 0), x2 = che[9] + s * 21 + wob + che[3] * 6, y2 = che[10] + 21 + glee * 3 * pump, z2 = che[11] + 6; arm(s, mixN(x1, x2, u2), mixN(y1, y2, u2) + 6 * u2 * (1 - u2), mixN(z1, z2, u2) + 10 * u2 * (1 - u2), 1.8 * u2); }
            const F = uni.uFace.value, shut = q.blink > 0, glad = glee > 0.5; F[0] = shut ? 2 : glad ? 3 : 0; F[1] = shut ? 2 : glad ? 3 : 1; F[3] = smooth(q.go); F[2] = q.spin0 ? 6 : glad || q.bo > 0.3 || q.up > 0.4 || wave > 0.2 ? 5 : 4;
        }
        /** Hair that hangs is kept from where it is fixed, not from the middle of the head. */
        function uJ0(j, o2) { const e = j * 12, x = STOOD[2][9] + o2[0], y = STOOD[2][10] + o2[1], z = STOOD[2][11] + o2[2]; for (let r = 0; r < 3; r++) uJ[e + r * 4 + 3] -= uJ[e + r * 4] * x + uJ[e + r * 4 + 1] * y + uJ[e + r * 4 + 2] * z; }

        /* ---------- its shadow ---------- */
        const Gs = {}; function shadow(p, k, up, still, dt) {
            const sun = A.sunD.value, i0 = slot * 8; if (slot < 0) return; let gy = up ? p.y : k.gy != null ? k.gy : p.y; if (st.ghost) { hide(); return; }
            // the ground under it: its own up on the ground; in the air how the ground rises along the way, or, if the world is known, on both sides
            if (up) { q.nx = p.nx || 0; q.ny = p.ny == null ? 1 : p.ny; q.nz = p.nz || 0; q.gy = gy; } else if (dt) { q.gy += (gy - q.gy) * (1 - Math.exp(-30 * dt)); if (Math.abs(gy - q.gy) > 60) q.gy = gy; const e = 1 - Math.exp(-14 * dt); let sx = 0, sz = 0; if (world) { const a = world.surface(p.x + 34, p.z, p.y, Gs).y, b = world.surface(p.x - 34, p.z, p.y, Gs).y, c = world.surface(p.x, p.z + 34, p.y, Gs).y, d2 = world.surface(p.x, p.z - 34, p.y, Gs).y; sx = clamp((a - b) / 68, -1, 1); sz = clamp((c - d2) / 68, -1, 1); } else { const dx = p.x - q.gx0, dz = p.z - q.gz0, l2 = dx * dx + dz * dz; if (l2 > 1) { const r = clamp((gy - q.gy0) / l2, -0.06, 0.06); sx = dx * r; sz = dz * r; } } const l = Math.hypot(sx, 1, sz); q.nx += (-sx / l - q.nx) * e; q.ny += (1 / l - q.ny) * e; q.nz += (-sz / l - q.nz) * e; } if (dt) { q.gx0 = p.x; q.gz0 = p.z; q.gy0 = gy; }
            const l = Math.hypot(q.nx, q.ny, q.nz) || 1, nx = q.nx / l, ny = q.ny / l, nz = q.nz / l, high = Math.max(0, p.y - q.gy), f0 = Math.sin(p.yaw), g0 = Math.cos(p.yaw), d = f0 * nx + g0 * nz; let zx = f0 - nx * d, zy = -ny * d, zz = g0 - nz * d; const lz = Math.hypot(zx, zy, zz) || 1; zx /= lz; zy /= lz; zz /= lz; const xx = ny * zz - nz * zy, xy = nz * zx - nx * zz, xz = nx * zy - ny * zx, P = dark.P, L = dark.L, sA = dark.s, dA = dark.d;
            const fade = 1 / (1 + high / 90), size = mixN(1, 0.72, smooth(high / 260)) * (still ? 1.03 : 1), gx = p.x + nx * 1.1, gz = p.z + nz * 1.1, g1 = q.gy + ny * 1.1;
            for (let i = 0; i < 4; i++) { const a = (i & 1 ? 1 : -1) * 54, b = (i & 2 ? 1 : -1) * 74, v = (i0 + i) * 3; P[v] = gx + (xx * a + zx * b) * size; P[v + 1] = g1 + (xy * a + zy * b) * size; P[v + 2] = gz + (xz * a + zz * b) * size; L[v] = a; L[v + 1] = 0; L[v + 2] = b; dA[(i0 + i) * 2] = 0; dA[(i0 + i) * 2 + 1] = 0.8 * Math.max(0.3, fade); }
            // the sun's: from the kart down the light to the ground
            const m = mesh[0].matrix.elements, sn = Math.max(0.12, sun.x * nx + sun.y * ny + sun.z * nz), kx = sun.y ? 1 / sn : 0, dx = nx * 0 - (sun.x - nx * sn) * kx, dy = -(sun.y - ny * sn) * kx, dz = -(sun.z - nz * sn) * kx, dl = Math.hypot(dx, dy, dz) || 1, ex = dx / dl, ey = dy / dl, ez = dz / dl, wx = ny * ez - nz * ey, wy = nz * ex - nx * ez, wz = nx * ey - ny * ex, n0 = (high * ny) * dl - 60, n1 = (high * ny + 92) * dl + 60, al = 0.62 * (1 - smooth(high / 420)); const lx = sun.x * m[0] + sun.y * m[1] + sun.z * m[2], ly = sun.x * m[4] + sun.y * m[5] + sun.z * m[6], lz2 = sun.x * m[8] + sun.y * m[9] + sun.z * m[10];
            for (let i = 0; i < 4; i++) { const a = (i & 1 ? 1 : -1) * 70, b = i & 2 ? n1 : n0, v = (i0 + 4 + i) * 3, X1 = gx + wx * a + ex * b, Y1 = g1 + wy * a + ey * b, Z1 = gz + wz * a + ez * b, rx = X1 - m[12], ry = Y1 - m[13], rz = Z1 - m[14]; P[v] = X1; P[v + 1] = Y1; P[v + 2] = Z1; L[v] = rx * m[0] + ry * m[1] + rz * m[2]; L[v + 1] = rx * m[4] + ry * m[5] + rz * m[6]; L[v + 2] = rx * m[8] + ry * m[9] + rz * m[10]; sA[v] = lx; sA[v + 1] = ly; sA[v + 2] = lz2; dA[(i0 + 4 + i) * 2] = 1; dA[(i0 + 4 + i) * 2 + 1] = al; }
        }
        const hide = () => { if (slot < 0) return; dark.P.fill(0, slot * 24, slot * 24 + 24); dark.d.fill(0, slot * 16, slot * 16 + 16); };
        const me = {
            set, dress, get at() { return mesh[0].matrix; }, show(v) { on = !!v; mesh.forEach((y) => { y.visible = on; }); if (on) { mood = "drive"; q.set = false; } else hide(); }, mood(m) { if (m === mood) return; mood = m; q.last = 0; if (m === "look") { q.wt = 1.4; q.lt = 0.6; } }, end() { if (dead) return; dead = true; hide(); mesh.forEach((y) => { group.remove(y); }); mats.forEach((y) => y.dispose()); if (geo) geo.dispose(); if (face) face.t.dispose(); if (slot >= 0) slots[slot] = null; cars.delete(me); },
            get tris() { return runs && lv >= 0 ? runs[lv][1] / 3 : 0; }, info: () => ({ body: st.body, look: key, level: lv, tris: me.tris, far: Math.round(far), versions: runs.map((r) => r[1] / 3) }),
        }; if (slot >= 0) slots[slot] = me; dress(spec0); hide(); cars.add(me); return me;
    }
    // the ghost's program is made now, not when the first ghost drives off: one tiny one is drawn once behind the curtain
    { const g = car({ ghost: true, body: "launch", name: "Sam" }); g.set({ x: 0, y: -3000, z: 0, yaw: 0 }, { v: 0, up: true }, 0, 0); const kids = group.children.filter((x) => x.name === "ghost"); kids.forEach((x, i) => { x.frustumCulled = false; x.onAfterRender = () => { if (i) queueMicrotask(() => g.end()); }; }); }
    worst = Math.max(worst, performance.now() - tick); const built = { ms: Math.round(performance.now() - t00), worst: Math.round(worst) };
    return { group, car, tier(k) { rank = k; }, end() { [...cars].forEach((c) => c.end()); ends.forEach((f) => f()); drivers.clear(); cache.trim && cache.trim(0); }, info: () => { let tris = 0; for (const c of cars) tris += c.tris; return { karts: cars.size, tris: Math.round(tris), built, cars: [...cars].map((c) => c.info()) }; } };
}
