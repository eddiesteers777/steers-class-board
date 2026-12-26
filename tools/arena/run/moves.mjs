/* Makes js/hoopsMoves.data.js: how a basketball player really moves, from recorded motion.
   The recordings: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217." Free for research and commercial projects.
   Get them: github.com/meshula/cmu-mocap (B. Hahne's BVH copies), folders data/006, 078, 102, 124.   Run: node tools/arena/run/moves.mjs FOLDER   (FOLDER: the one that holds 006, 078...)
   A pose is 51 numbers, all seen from the player (x to their left, y up, z ahead): where the hips are (3), then directions, each a unit vector:
     hips up, hips ahead, chest up, chest ahead, head up, head ahead (18), left arm: upper, lower, hand (9), right arm (9), left leg: thigh, shin, foot (9), right leg (9) = 57 with the hips. */
import fs from "node:fs"; import path from "node:path"; import { readBvh } from "./bvh.mjs";
const DIR = process.argv[2] || "/home/user/src/cm/r/data", LEG = 58, FPS = 30;   // LEG: the player's thigh and shin, js/hoopsBody.js
export const N = 57;
const sub = (a, b) => a.map((v, i) => v - b[i]), len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map((v) => v / l); }, rotY = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };
const col = (m, k) => [m[k], m[3 + k], m[6 + k]], timesT = (m, t) => { const o = Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = m[r * 3] * t[c * 3] + m[r * 3 + 1] * t[c * 3 + 1] + m[r * 3 + 2] * t[c * 3 + 2]; return o; };
const cache = new Map(), load = (f) => { if (!cache.has(f)) cache.set(f, readBvh(path.join(DIR, f.slice(0, 3), f.slice(4) + ".bvh"), FPS)); return cache.get(f); };
/** Every frame of a recording as poses in the world (not yet turned to the player), and where the hips are over the floor. */
function world(f) {
    const b = load(f), I = b.ix, T = b.T, leg = len(sub(T.P[I.LeftLeg], T.P[I.LeftUpLeg])) + len(sub(T.P[I.LeftFoot], T.P[I.LeftLeg])), k = LEG / leg; let low = 1e9; for (const F of b.F) low = Math.min(low, F.P[I.LeftFoot][1], F.P[I.RightFoot][1]);
    return b.F.map(({ P, M }) => { const G = (n) => timesT(M[I[n]], T.M[I[n]]), d = (a, c) => unit(sub(P[I[c]], P[I[a]])), H = G("Hips"), C = G("Spine1"), N1 = G("Head");
        return { root: [P[0][0] * k, (P[0][1] - low) * k, P[0][2] * k], face: Math.atan2(col(H, 2)[0], col(H, 2)[2]), d: [col(H, 1), col(H, 2), col(C, 1), col(C, 2), col(N1, 1), col(N1, 2), d("LeftArm", "LeftForeArm"), d("LeftForeArm", "LeftHand"), d("LeftHand", "LeftHandIndex1"), d("RightArm", "RightForeArm"), d("RightForeArm", "RightHand"), d("RightHand", "RightHandIndex1"), d("LeftUpLeg", "LeftLeg"), d("LeftLeg", "LeftFoot"), d("LeftFoot", "LeftToeBase"), d("RightUpLeg", "RightLeg"), d("RightLeg", "RightFoot"), d("RightFoot", "RightToeBase")] }; });
}
const ang = (a) => ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
const flat = (w, yaw, o) => { const p = rotY([w.root[0] - o[0], w.root[1], w.root[2] - o[1]], -yaw); return [...p, ...w.d.flatMap((v) => rotY(v, -yaw))]; };
const diff = (a, b) => { let s = ((a[1] - b[1]) / 20) ** 2; for (let i = 3; i < N; i++) s += (a[i] - b[i]) ** 2; return s; };
const smooth = (l, loop) => l.map((p, i) => p.map((v, j) => { const n = l.length, a = loop ? l[(i - 1 + n) % n] : l[Math.max(0, i - 1)], c = loop ? l[(i + 1) % n] : l[Math.min(n - 1, i + 1)]; return a[j] * 0.22 + v * 0.56 + c[j] * 0.22; }));

/** A loop: the stretch of a..b, least..most frames long, whose end is most like its start. dir: which way they travel, in degrees from where they face (null: they stay). */
function loop(f, a, b, least, most, o = {}) {
    const W = world(f); b = Math.min(b, W.length - 2); let best = null; const loc = W.map((w) => flat(w, w.face, w.root.filter((_, i) => i !== 1)));
    for (let i = a + 1; i < b - least; i++) for (let n = least; n <= most && i + n < b; n++) { const j = i + n, go = Math.hypot(W[j].root[0] - W[i].root[0], W[j].root[2] - W[i].root[2]) / n * FPS, c = diff(loc[i], loc[j]) + diff(loc[i + 1].map((v, k) => v - loc[i - 1][k]), loc[j + 1].map((v, k) => v - loc[j - 1][k])) * 4 + (o.still ? go * 0.02 : 0); if (!best || c < best.c) best = { c, i, j, n }; }
    const { i, j, n } = best, v = [(W[j].root[0] - W[i].root[0]) / n, (W[j].root[2] - W[i].root[2]) / n], speed = Math.hypot(...v) * FPS, moves = speed > 25; let fx = 0, fz = 0; for (let q = i; q < j; q++) { fx += Math.sin(W[q].face); fz += Math.cos(W[q].face); } const face = Math.atan2(fx, fz), way = Math.atan2(v[0], v[1]), yaw = moves && o.dir != null ? way - (o.dir * Math.PI) / 180 : face;
    let P = []; for (let q = i; q < j; q++) P.push(flat(W[q], yaw, [W[i].root[0] + v[0] * (q - i), W[i].root[2] + v[1] * (q - i)]));
    const E = flat(W[j], yaw, [W[i].root[0] + v[0] * n, W[i].root[2] + v[1] * n]); P = P.map((p, q) => p.map((x, k) => x + (P[0][k] - E[k]) * (q / n - 0.5) + (q / n < 0 ? 0 : 0)));   // the small jump at the seam, spread over the whole loop
    const mid = [0, 2].map((k) => P.reduce((s, p) => s + p[k], 0) / n); P.forEach((p) => { p[0] -= mid[0]; p[2] -= mid[1]; });
    console.log("  loop", f, i + "-" + j, "cost", best.c.toFixed(3), "speed", (speed / 60).toFixed(2), "m/s"); return { P: smooth(P, true), loop: 1, v: Math.round(speed) };
}
/** One move, from frame a to b, turned the way they face at frame `at` (or the way the hips travel by then). root: where the hips go and how far they have turned, kept apart from the pose. */
function once(f, a, b, o = {}) {
    const W = world(f); b = Math.min(b, W.length - 1); const w0 = W[a], way = o.way ? Math.atan2(W[o.way[1]].root[0] - W[o.way[0]].root[0], W[o.way[1]].root[2] - W[o.way[0]].root[2]) : W[o.at == null ? a : o.at].face, R = [], P = []; let turn = 0, was = w0.face; const t0 = ang(w0.face - way);
    for (let q = a; q <= b; q++) { const w = W[q]; turn += ang(w.face - was); was = w.face; const yaw = o.spin ? way + turn + t0 * 0 : way, p = rotY([w.root[0] - w0.root[0], 0, w.root[2] - w0.root[2]], -way); P.push(flat(w, yaw, [w.root[0], w.root[2]])); R.push([Math.round(p[0]), Math.round(p[2]), Math.round((o.spin ? turn : 0) * 100) / 100]); }
    return { P: smooth(P, false), root: R };
}
const CLIPS = {
    stand: () => loop("078/78_24", 0, 22, 12, 20, { still: 1 }), hold: () => loop("102/102_20", 0, 46, 24, 40, { still: 1 }), guard: () => loop("078/78_26", 50, 81, 14, 26, { still: 1 }),
    walk: () => loop("006/06_01", 10, 120, 28, 40, { dir: 0 }), run: () => loop("078/78_12", 0, 25, 17, 22, { dir: 0 }), slide: () => loop("078/78_29", 10, 42, 12, 22, { dir: -90 }),
    dStand: () => loop("006/06_13", 0, 1200, 15, 30, { still: 1 }), dWalk: () => loop("006/06_02", 50, 150, 30, 42, { dir: 0 }), dRun: () => loop("102/102_30", 26, 53, 14, 20, { dir: 0 }), dSide: () => loop("006/06_08", 8, 85, 20, 40, { dir: 90 }), dBack: () => loop("006/06_06", 8, 98, 26, 40, { dir: 180 }),
    cross: () => once("006/06_14", 6, 24, { at: 14 }), legs: () => once("006/06_13", 374, 396, { at: 384 }), spin: () => once("078/78_17", 2, 34, { way: [26, 40], spin: 1 }), go: () => once("102/102_30", 8, 32, { way: [10, 40] }),
    shot: () => once("124/124_05", 82, 126, { at: 100 }), set: () => once("124/124_04", 100, 160, { at: 136 }), lay: () => once("124/124_06", 74, 122, { way: [80, 100] }), fake: () => once("102/102_20", 46, 92, { at: 66 }),
};
const want = process.argv[3] ? process.argv[3].split(",") : Object.keys(CLIPS), out = {};
for (const k of want) { const c = CLIPS[k](), B = new Int8Array(c.P.length * N); c.P.forEach((p, i) => { for (let j = 0; j < N; j++) { let v; if (j < 3) v = j === 1 ? (p[1] - 50) * 2 : p[j] * 2; else { const b = 3 + Math.floor((j - 3) / 3) * 3; v = (p[j] / (Math.hypot(p[b], p[b + 1], p[b + 2]) || 1)) * 127; } B[i * N + j] = Math.max(-127, Math.min(127, Math.round(v))); } }); out[k] = { n: c.P.length, ...(c.loop ? { v: c.v } : { root: c.root }), d: Buffer.from(B.buffer).toString("base64") }; console.log(k, c.P.length, "frames", c.root ? "goes " + c.root.at(-1) : ""); }
const file = new URL("../../../js/hoopsMoves.data.js", import.meta.url); fs.writeFileSync(file, "/* Made by tools/arena/run/moves.mjs. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. */\nexport const MOVES = {\n" + Object.entries(out).map(([k, v]) => "    " + k + ": " + JSON.stringify(v)).join(",\n") + "\n};\n"); console.log(fs.statSync(file).size, "bytes");
