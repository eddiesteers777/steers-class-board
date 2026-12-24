// The ferry to My Path (js/ferry3d.js), without drawing it: the numbers other files rely on are the ones its shapes have. Run: node tools/hub/harbor/ferry3d.test.mjs
import assert from "node:assert/strict"; import fs from "node:fs";
import * as T from "../../../js/vendor/three.min.js?v=3"; import { FERRY as F, ferryShapes, makeFerry } from "../../../js/ferry3d.js";
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok  " + name); }, near = (a, b, d, s) => assert.ok(Math.abs(a - b) <= d, s + ": " + a.toFixed(2) + ", not " + b);
const S = [0, 1, 2].map(ferryShapes), tris = (g) => g.i.length / 3, KID = 97;
/** Each triangle's three corners. */
const corners = function* (g) { for (let k = 0; k < g.i.length; k += 3) yield [0, 1, 2].map((j) => { const a = g.i[k + j] * 3; return [g.p[a], g.p[a + 1], g.p[a + 2]]; }); };
/** How many triangles reach into a box [[x0, y0, z0], [x1, y1, z1]]: each is cut by the box's six sides, and counts if anything is left. */
const inside = (g, [lo, hi]) => {
    let m = 0; for (let P of corners(g)) {
        for (let a = 0; a < 3 && P.length; a++) for (const [s, d] of [[1, lo[a]], [-1, -hi[a]]]) { const out = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = s * p[a] - d, v = s * q[a] - d; if (u >= 0) out.push(p); if (u >= 0 !== v >= 0) { const k = u / (u - v); out.push(p.map((x, j) => x + (q[j] - x) * k)); } }); P = out; if (!P.length) break; }
        if (P.length) m++;
    } return m;
};
/** The highest thing under a point that looks up. */
const floor = (g, x, z, under) => { let best = -1e9; for (const [a, b, c] of corners(g)) { const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-9) continue; const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const y = u * a[1] + v * b[1] + (1 - u - v) * c[1]; if (y < under && y > best) best = y; } return best; };

t("the numbers everyone agreed on", () => {
    assert.equal(F.L, 150); assert.equal(F.W, 44); assert.equal(F.deck, 30); assert.deepEqual(F.gate, { z0: -18, z1: 18 }); assert.deepEqual(F.bow, [0, 30, 96]);
    near(Math.max(...Array.from({ length: 201 }, (_, i) => F.half(i / 200))), F.W, 0.01, "its widest"); near(F.Z(0), -150, 1e-9, "the stern"); near(F.Z(1), 150, 1e-9, "the stem"); near(F.Z(F.T(37)), 37, 1e-9, "there and back"); assert.ok(F.half(1) < 1 && F.sheer(1) > F.sheer(0.5) && F.sheer(0.5) > F.deck);
});
t("few enough triangles at each level, and nothing broken in any shape", () => {
    [22000, 12000, 6000].forEach((most, k) => { const all = tris(S[k].solid) + tris(S[k].lamp) + tris(S[k].flag); assert.ok(all <= most, "level " + k + ": " + all); console.log("      level " + k + ": " + all); });
    for (const s of S) for (const g of Object.values(s)) { for (const a of [g.p, g.n, g.c, g.t]) assert.ok(a.every(Number.isFinite)); assert.ok(g.i.every((i) => i < g.p.length / 3)); assert.ok(g.c.every((c) => c >= 0 && c <= 1.6)); } for (const s of S) assert.equal(s.solid.k.length / 4, s.solid.p.length / 3);
    assert.ok(tris(S[0].hull) <= 600, "the hull for the foam is light");
});
t("nothing sticks out further than the docks were told", () => { for (const s of S) for (const g of [s.solid, s.lamp, s.flag, s.hull]) for (let k = 0; k < g.p.length; k += 3) { assert.ok(Math.abs(g.p[k]) <= F.W + 10, "x " + g.p[k]); assert.ok(Math.abs(g.p[k + 2]) <= F.L + 6, "z " + g.p[k + 2]); } });
t("the deck is where a student stands: at the bow, in both gates and all along the middle", () => { for (const s of S) for (const [x, z] of [[0, 96], [0, 0.3], [3.1, -50], [-3.1, 60], [38.7, 0.3], [-38.7, 0.3], [41, 5], [-41, 5]]) near(floor(s.solid, x, z, 60), F.deck, 1.2, "at " + [x, z]); });
t("both gates are really open, from the side to the middle, as high as a student and a hat", () => { for (const s of S) for (const g of [s.solid, s.lamp]) for (const d of [1, -1]) { const x = [6, 60].map((v) => v * d).sort((a, b) => a - b), high = F.deck + KID + 6; assert.equal(inside(g, [[x[0], F.deck + 2.6, F.gate.z0 + 0.4], [x[1], high, F.gate.z1 - 0.4]]), 0, "side " + d); assert.equal(inside(g, [[x[0], 80, -27], [x[1], high, 27]]), 0, "room for a wide head, side " + d); } });
t("a student fits at the bow, under the awning and on the way between", () => { for (const s of S) for (const g of [s.solid, s.lamp]) { assert.equal(inside(g, [[-18, F.deck + 0.5, 74], [18, F.deck + 130, 114]]), 0, "at the bow"); assert.equal(inside(g, [[-17, F.deck + 0.5, -56], [17, F.deck + KID + 6, 112]]), 0, "down the middle"); } assert.ok(F.awning.eave - F.deck >= KID + 5); });
t("the sides are closed everywhere but at the gates", () => { for (const s of S) for (const d of [1, -1]) for (const z of [-100, -60, -30, 30, 60, 100]) { const w = F.half(F.T(z)) * d, x = [w - 4 * d, w + 4 * d].sort((a, b) => a - b); assert.ok(inside(s.solid, [[x[0], 34, z - 2], [x[1], 44, z + 2]]) > 0, "a hole at " + z); } });
t("the same on both sides, so it can lie either way round at a dock", () => { for (const s of S) { const box = { 1: [1e9, -1e9, 1e9, -1e9, 1e9, -1e9, 0], "-1": [1e9, -1e9, 1e9, -1e9, 1e9, -1e9, 0] }; for (let k = 0; k < s.solid.p.length; k += 3) { const x = s.solid.p[k]; if (Math.abs(x) < 0.01) continue; const b = box[Math.sign(x)], v = [Math.abs(x), s.solid.p[k + 1], s.solid.p[k + 2]]; v.forEach((q, a) => { b[a * 2] = Math.min(b[a * 2], q); b[a * 2 + 1] = Math.max(b[a * 2 + 1], q); }); b[6]++; } box[1].slice(1, 6).forEach((q, i) => near(q, box[-1][i + 1], 0.6, "side " + i)); near(box[1][6], box[-1][6], 60, "as many points"); } });
t("the seats are on the benches, inside the sides", () => { assert.ok(F.seats.length >= 4); for (const [x, y, z] of F.seats) { near(floor(S[0].solid, x, z + 0.2, y + 3), y, 0.8, "a seat at " + [x, z]); assert.ok(Math.abs(x) < F.half(F.T(z)) - 6 && Math.abs(z) > F.gate.z1); } });
t("it floats: the hull goes under the water all the way round, and the pennant is tied to its mast", () => { const w = S[0].hull; let lo = 1e9; for (let k = 1; k < w.p.length; k += 3) lo = Math.min(lo, w.p[k]); assert.ok(lo < -15); for (const a of [0, 0.3, 0.6, 0.9, 1]) assert.ok(F.width(a, 0) >= 0.3); const v = S[0].flag.t.filter((_, i) => i % 2); assert.ok(Math.min(...v) >= 0 && Math.max(...v) <= 1.0001); });
t("ready to draw: at most four draws, and another level changes shapes only", () => {
    const mesh = (g, m) => { const b = new T.BufferGeometry(); b.setAttribute("position", new T.BufferAttribute(g.p, 3)); b.setIndex(new T.BufferAttribute(g.i, 1)); return new T.Mesh(b, m); }, mats = { solid: {}, lamp: {}, flag: {}, mesh }, names = { put: (w, h, draw) => { assert.ok(w > h && typeof draw === "function"); return { u0: 0, u1: 1, v0: 0, v1: 0.25 }; } };
    const f = makeFerry(T, mats, { names, level: 2 }); assert.equal(f.group.children.length, 3); f.sign({ paint: 1 }); f.sign({ paint: 1 }); assert.equal(f.group.children.length, 4); const was = f.group.children.map((x) => x.material), g2 = f.group.children[0].geometry; f.tier(0); assert.ok(f.group.children[0].geometry.index.count > g2.index.count); f.group.children.forEach((x, i) => assert.equal(x.material, was[i])); f.tier(2); assert.equal(f.group.children[0].geometry, g2, "made once"); assert.equal(f.name.v1, 0.25); f.end(); makeFerry(T, mats, {}).sign({});
});
t("names nobody and no school, and fetches nothing", () => { const s = fs.readFileSync(new URL("../../../js/ferry3d.js", import.meta.url), "utf8"); assert.ok(!/eddie|steers|calera|shelby|alabama|ACAP/i.test(s)); assert.ok(!/fetch\(|new Image|localStorage|https?:/.test(s)); });
console.log(n + " of " + n + " pass");
