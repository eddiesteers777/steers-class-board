// The light characters for a full class (js/crowd3d.js): every piece of every look becomes one mesh that is light enough, bends with
// no broken points in every move and while walking, and never asks for more joints than the graphics program has.   node tools/arena/crowd3d.test.mjs
import assert from "node:assert/strict";
const g2 = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /^create.*Gradient$/.test(k) ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => g2, addEventListener() {} }) };
const T = await import("../../js/vendor/three.min.js"), C = await import("../../js/crowd3d.js"), B = await import("../../js/buddy.js?v=3"), G = await import("../../js/shape3d.js?v=2");
let n = 0; const ok = (name) => console.log("ok " + ++n + " - " + name), crowd = C.makeCrowd(T);
/** Bend the mesh the way the graphics chip does and check where every point lands. */
function check(b, name, low = -8, high = 175) {
    const g = b.mesh.geometry, p = g.getAttribute("position").array, j = g.getAttribute("aJ").array, J = b.uni.uJ.value; let lo = 1e9, hi = -1e9;
    for (let i = 0; i < J.length; i++) assert.ok(Number.isFinite(J[i]), name + ": a broken joint");
    for (let i = 0; i < p.length / 3; i++) { assert.ok(j[i * 4] < 20 && j[i * 4 + 1] < 20, name + ": joint " + j[i * 4]); const w = j[i * 4 + 2] / 255; let y = 0; for (const [q, k] of [[j[i * 4], 1 - w], [j[i * 4 + 1], w]]) { const a = q * 12 + 4; y += k * (J[a] * p[i * 3] + J[a + 1] * p[i * 3 + 1] + J[a + 2] * p[i * 3 + 2] + J[a + 3]); } if (y < lo) lo = y; if (y > hi) hi = y; }
    assert.ok(lo > low && hi < high, name + ": from " + lo.toFixed(1) + " to " + hi.toFixed(1)); return [lo, hi];
}
for (const [fine, max] of [[0.4, 18000], [0.28, 13500]]) {
    let most = 0, sum = 0, k = 0;
    for (const [key, label, list] of B.PARTS) for (let i = 0; i < list.length; i++) for (const other of [{}, { h: 3, a: 2 }]) { const b = crowd.body(B.stringify(Object.assign(B.parse(""), other, { [key]: i })), fine); b.set(B.poseAt("", 0, 1.2), 1.2); check(b, label + " " + i); most = Math.max(most, b.tris); sum += b.tris; k++; b.dispose(); }
    assert.ok(most <= max, "too heavy: " + most); ok("every piece at detail " + fine + ": the busiest is " + Math.round(most) + " triangles, " + Math.round(sum / k) + " on average");
}
const all = ["s4h8c0e2m1t4u2b3v8f4w3a6k3g5x2", "s2h3c0e2m1t0u2b0v8f4w3a0k3g0x4", "s1h1c0e2m1t2u2b1v8f3w3a5k3g1x3"].map((l) => crowd.body(l, 0.28));
for (const b of all) { for (const mv of Object.keys(B.MOVES)) for (let q = 0; q <= 8; q++) { b.set(B.poseAt(mv, (B.MOVES[mv].dur * q) / 8, q), q, [3, -4, 5]); check(b, mv, -14); } } ok("every move bends them without breaking, hair and capes swinging");
for (const b of all) for (let q = 0; q < 24; q++) { b.set(C.jog(B.poseAt("", 0, q), q / 24, 1), q); const [lo] = check(b, "jog", -7); assert.ok(lo < 3, "a foot stays near the floor: " + lo); } ok("walking: a foot is always near the floor, and never far under it");
assert.equal(G.detail(0), 1); ok("the hub's own detail is left as it was");
const t0 = performance.now(), L = Array.from({ length: 30 }, (_, i) => crowd.body(B.seedLook("kid" + i), 0.28)); assert.ok(L.reduce((s, b) => s + b.tris, 0) < 260000); ok("a class of 30: " + Math.round(L.reduce((s, b) => s + b.tris, 0)) + " triangles, built in " + Math.round(performance.now() - t0) + " ms");
console.log("1.." + n);
