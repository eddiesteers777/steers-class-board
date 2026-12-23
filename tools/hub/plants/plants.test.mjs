// The outside plants' numbers, checked without a browser: node tools/hub/plants/plants.test.mjs
import assert from "node:assert/strict"; import fs from "node:fs"; import * as M from "../../../js/coastMap.js"; import { spots, meadow, solids } from "../../../js/outsidePlantSpots.js"; import { onWalk, HOME_R } from "../../../js/pathMap.js";
const ok = (t) => console.log("ok  " + t), root = new URL("../../../", import.meta.url), src = ["js/outsidePlants.js", "js/outsidePlantSpots.js"].map((f) => fs.readFileSync(new URL(f, root), "utf8")).join("\n");
const way = M.WALKS.flatMap((w) => Array.from({ length: 81 }, (_, i) => onWalk(w, i / 80))), inBox = ([X, Z], x, z, p = 0) => x > X[0] - p && x < X[1] + p && z > Z[0] - p && z < Z[1] + p;
for (const cls of ["7th", "8th", "8th-acc"]) {
    const cats = M.around(cls).cats, S = spots(cats), L = meadow(cats), big = S.filter((s) => s.kind !== "flower" && s.y < 10 && s.h > 40); assert.ok(S.length > 120 && S.every((s) => ["palm", "tree", "oval", "shrub", "flower"].includes(s.kind) && [s.x, s.y, s.z, s.h, s.turn, s.hue].every(Number.isFinite)));
    assert.equal(big.length, 20 + 14 + 9 + 11); assert.deepEqual(big.map((s) => [Math.round(s.x), Math.round(s.z)].join()).sort(), solids(cats).map(([x, z]) => [Math.round(x), Math.round(z)].join()).sort());
    for (const s of big) { assert.ok(way.every((q) => Math.hypot(q[0] - s.x, q[1] - s.z) > M.WALK2 + 8), "a trunk on the boardwalk"); assert.ok(!inBox(M.HALLBOX, s.x, s.z) && !inBox(M.WARDBOX, s.x, s.z), "a tree in a building"); assert.ok(Math.hypot(s.x, s.z) < HOME_R || (M.landD(s.x, s.z) < -60 && Math.hypot(s.x - M.PLAZA.x, s.z - M.PLAZA.z) > M.PLAZA.r + 20), "a tree in the water or on the square"); }
    for (const q of M.LINE) assert.equal(L.thick(q[0], q[1]), 0, "grass on the way at " + q); for (const [bx, bz] of [[0, 0], [M.PIER.x, M.PIER.z], [M.PLAZA.x, M.PLAZA.z + 40], [M.REST.x, M.REST.z], [-400, -1700], [400, -1700]]) assert.equal(L.thick(bx, bz), 0); assert.ok(L.thick(720, -1650) > 0.5 && L.thick(-300, 100) > 0.5 && L.thick(M.GATE.x, M.GATE.z) === 0);
}
ok("every class: the trees stand where the toy ones did, off the ways, the square and the buildings; no grass anywhere you walk");
assert.ok(!/calera|shelby|alabama|eddie|steers/i.test(src)); ok("no school, place or person named");
for (const f of ["plants", "plants-s"]) assert.ok(fs.statSync(new URL("art/hall/" + f + ".webp", root)).size < 450000); ok("the pictures are small: " + ["plants", "plants-s"].map((f) => Math.round(fs.statSync(new URL("art/hall/" + f + ".webp", root)).size / 1024) + " KB").join(", "));
