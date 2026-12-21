// The 3D characters (js/kid3d.js, js/pets3d.js): every piece of every look builds, stays a sensible size and has no broken points,
// and every Store pet and extra has a 3D version. No graphics needed.   node tools/profiles/kid3d.test.mjs
import assert from "node:assert/strict";
// a stand-in canvas: the pictures on shirts and faces aren't checked here
const g2 = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === "createRadialGradient" || k === "createLinearGradient" ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => g2, addEventListener() {} }) };
const T = await import("../../js/vendor/three.min.js"), K = await import("../../js/kid3d.js"), P3 = await import("../../js/pets3d.js"), B = await import("../../js/buddy.js"), SC = await import("../../js/storeCore.js");
let n = 0; const ok = (name) => console.log("ok " + ++n + " - " + name);
const mat = K.makeMats(T), cache = K.makeCache(1e4);
function check(root, name, max = 130) {
    let tris = 0; root.traverse((m) => { if (!m.geometry) return; const p = m.geometry.getAttribute("position").array, nn = m.geometry.getAttribute("normal").array, c = m.geometry.getAttribute("color").array; tris += m.geometry.index.count / 3;
        for (let i = 0; i < p.length; i++) { assert.ok(Number.isFinite(p[i]) && Math.abs(p[i]) < max, name + ": a broken point"); assert.ok(Number.isFinite(nn[i]), name + ": a broken normal"); assert.ok(c[i] >= 0 && c[i] < 3, name + ": a broken color " + c[i]); } });
    return tris;
}
let most = 0;
for (const [k, label, list] of B.PARTS) for (let i = 0; i < list.length; i++) for (const other of [{}, { h: 3, a: 2 }, { h: 2, t: 2, b: 3 }]) {
    const look = B.stringify(Object.assign(B.parse(""), other, { [k]: i })), kid = K.makeKid(T, mat, look, { cache });
    kid.pose(B.poseAt("", 0, 1.2), 1.2, [0, 0, 0]); most = Math.max(most, check(kid.root, label + " " + list[i][0])); kid.dispose();
}
ok("every piece of every part builds (" + B.PARTS.reduce((s, p) => s + p[2].length, 0) + " pieces, alone and with long hair and a hat, curls and a skirt)");
assert.ok(most < 52000, "triangles: " + most); ok("the busiest of them is " + most + " triangles");
const all = K.makeKid(T, mat, "s4h2c0e2m1t4u2b3v8f4w3a6k3g5x2", { cache, hold: true });
for (const mv of Object.keys(B.MOVES)) for (let q = 0; q <= 10; q++) all.pose(B.poseAt(mv, (B.MOVES[mv].dur * q) / 10, q), q, [3, -4, 5]), check(all.root, mv);
ok("every move bends it without breaking, hair and cape swinging");
for (const it of SC.ITEMS) { if (!["pe", "hd", "hn"].includes(it[1])) continue; assert.ok(P3.has3d(it[0]), it[0] + " has no 3D version"); const th = P3.makeThing(T, mat, it[0]); for (const t of [0, 0.7, 2.9]) th.tick(t); check(th.root, it[0]); }
ok("every Store pet and extra has a 3D version");
const a = cache.size; K.makeKid(T, mat, "s4h2c0e2m1t4u2b3v8f1w3a6k3g5x2", { cache }); assert.ok(cache.size - a <= 2); ok("changing the shoes only makes new shoes");
console.log("1.." + n);
