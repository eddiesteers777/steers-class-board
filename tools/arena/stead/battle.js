// Made-up classmates' Build Battle islands: a lighthouse whose stripes, base and yard are the math rules, built from the readings the rules ask for.
import * as BT from "../../../js/steadBattle.js?v=2"; import * as B from "../../../js/steadBlocks.js?v=2";
const { ID, MID } = B, at = B.at;
const TREE = [ID.log, ID.leaf, ID.leafa, ID.leafb, ID.leafp];   // trees don't count as ground
export const top = (a, x, z) => { for (let y = B.H - 1; y >= 0; y--) if (B.SOLID[a[at(x, y, z)]] && !TREE.includes(a[at(x, y, z)])) return y; return B.GROUND; };
const set = (a, x, y, z, id) => { if (B.inside(x, y, z)) a[at(x, y, z)] = id; }, RING = []; for (let i = 0; i < 3; i++) RING.push([i, 0]); for (let i = 0; i < 3; i++) RING.push([3, i]); for (let i = 3; i > 0; i--) RING.push([i, 3]); for (let i = 3; i > 0; i--) RING.push([0, i]);
/** Level ground, so a flat shape really is flat. */
const flat = (a, x0, z0, w, d) => { let y = 0; for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) y = Math.max(y, top(a, x, z)); for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) for (let k = B.GROUND; k < B.H; k++) { const o = a[at(x, k, z)]; if (k <= y ? !B.SOLID[o] : B.BLOCKS[o] && (B.BLOCKS[o].s === "plant" || !B.SOLID[o])) set(a, x, k, z, k <= y ? ID.turf : 0); } return y + 1; };
/** Put one reading on the island. The counted colors go round the lighthouse in stripes. n: which counted rule this is. */
const YARD = [[12, 12], [18, 17], [4, 15], [18, 6]];
function put(a, t, r, spots) {
  const [A, C] = t.co.map((c) => ID[c]); if (t.tally) { const c = r.split(",").map(Number), l = [], s = spots.tally++, [x0, z0] = YARD[s % 4], left = c.slice(); while (left.some((v) => v > 0)) left.forEach((v, i) => { const k = Math.min(v, 12); for (let j = 0; j < k; j++) l.push(ID[t.co[i]]); left[i] -= k; }); const y0 = flat(a, x0, z0, 4, 4); l.forEach((id, i) => set(a, x0 + RING[i % 12][0], y0 + Math.floor(i / 12), z0 + RING[i % 12][1], id)); const h = Math.ceil(l.length / 12); for (let i = 0; i < 12; i++) set(a, x0 + RING[i][0], y0 + h, z0 + RING[i][1], ID.glass); set(a, x0 + 1, y0 + h, z0 + 1, ID.lamp); for (let i = 0; i < 16; i++) set(a, x0 + (i % 4), y0 + h + 1, z0 + Math.floor(i / 4), ID.slate); set(a, x0 + 1, y0 + h + 2, z0 + 1, ID.slate); return; }
  const rect = (c, w, d, x0, z0, y, h = 1) => { for (let k = 0; k < h; k++) for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) set(a, x0 + i, y + k, z0 + j, c); };
  if (t.k === "box") { const [w, d, h] = r.split("x").map(Number); rect(A, w, d, 17, 6, flat(a, 17, 6, w, d), h); } else if (t.k === "cube") { const [q, s] = r.split("|").map((x) => x.split("x").map(Number)); rect(A, q[0], q[1], 17, 7, flat(a, 17, 7, q[0], q[1]), q[2]); rect(C, s[0], s[1], 13, 15, flat(a, 13, 15, s[0], s[1])); }
  else if (t.k === "scale") { const [p, q] = r.split("|").map((x) => x.split("x").map(Number)), y = 22; rect(A, p[0], p[1], 2, 20 - p[1], y); rect(A, q[0], q[1], 3 + p[0] + 1, 20 - q[1], y); } else if (t.k === "rise" || t.k === "grow") { const h = r.split(",").map(Number), z = t.k === "rise" ? 19 : 22, y = flat(a, 8, z, h.length * 2, 1); h.forEach((n, i) => { for (let k = 0; k < n; k++) set(a, 8 + i * 2, y + k, z, A); }); }
  else if (t.k === "dist") { const [p, q] = r.split(",").map(Number); set(a, 4, 24, 5, A); set(a, 4 + q, 24, 5 + p, A); } else if (t.k === "twin") r.split("|").forEach((g, i) => g.split("/").forEach((row, z) => [...row].forEach((v, x) => { if (v === "1") set(a, 3 + x + i * 5, 23, 4 + z, i ? C : A); })));
}
/** One classmate's island. tasks: [[task, reading], …]. k: how carefully they decorate, 0 to 1. */
export function battleIsland(sd, stage, tasks, k = 1, n = 0) {
  const a = B.island(sd, stage).map((id) => (TREE.includes(id) ? 0 : id)), spots = { tally: 0 }; tasks.forEach(([t, r]) => put(a, t, r, spots)); let r = sd + n; const rnd = () => (r = (r * 16807 + 11) % 2147483647) / 2147483647;
  for (let i = 0; i < 26 * k; i++) { const q = rnd() * 6.28, d = 8 + rnd() * 3.4, x = Math.floor(MID + Math.cos(q) * d), z = Math.floor(MID + Math.sin(q) * d), y = top(a, x, z); if (a[at(x, y, z)] === ID.turf && !a[at(x, y + 1, z)]) set(a, x, y + 1, z, [ID.flowerr, ID.flowery, ID.flowerb, ID.post, ID.lamp][Math.floor(rnd() * 5)]); } return a;
}
