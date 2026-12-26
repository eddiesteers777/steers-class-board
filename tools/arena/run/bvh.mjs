/* Reads a motion file (BVH) and says where every joint is, and which way it is turned, at each moment. Used by moves.mjs. Units: as in the file (CMU's: 1 is about 5.6 cm). */
import fs from "node:fs";
const D = Math.PI / 180, mul = (a, b) => { const o = Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]; return o; };
const app = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const R = { X: (a) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)], Y: (a) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)], Z: (a) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1] };
export function readBvh(file, fps = 30) {
    const txt = fs.readFileSync(file, "utf8").split(/\r?\n/), J = []; let i = 0, stack = [], cur = -1, end = false;
    for (; !/^MOTION/.test(txt[i]); i++) { const w = txt[i].trim().split(/\s+/); if (w[0] === "ROOT" || w[0] === "JOINT") { J.push({ n: w[1], p: cur, o: null, ch: [] }); stack.push(cur); cur = J.length - 1; end = false; } else if (w[0] === "End") { stack.push(cur); end = true; } else if (w[0] === "OFFSET") { if (end) J[cur].tip = w.slice(1).map(Number); else J[cur].o = w.slice(1).map(Number); } else if (w[0] === "CHANNELS") J[cur].ch = w.slice(2); else if (w[0] === "}") { cur = stack.pop(); end = false; } }
    const n = +txt[i + 1].split(":")[1], ft = +txt[i + 2].split(":")[1], rows = txt.slice(i + 3, i + 3 + n), step = 1 / fps / ft, F = [];
    const solve = (row) => { const v = row.trim().split(/\s+/).map(Number), P = [], M = []; let k = 0; J.forEach((j, a) => { let t = null, r = [1, 0, 0, 0, 1, 0, 0, 0, 1]; for (const c of j.ch) { const x = v[k++]; if (/position/.test(c)) { t = t || [0, 0, 0]; t["XYZ".indexOf(c[0])] = x; } else r = mul(r, R[c[0]](x * D)); } const p = j.p < 0 ? (t || j.o) : (() => { const q = app(M[j.p], t && a ? t : j.o); return q.map((x, b) => x + P[j.p][b]); })(); P.push(p); M.push(j.p < 0 ? r : mul(M[j.p], r)); }); return { P, M }; };
    const T = solve(rows[0]); for (let f = 1; f < n - 0.5; f += step) F.push(solve(rows[Math.min(n - 1, Math.round(f))]));
    return { J, ix: Object.fromEntries(J.map((j, a) => [j.n, a])), T, F, fps, app };
}
