/* The map of Anchor Harbor (js/townMap.js, QUEUE 375): every door and window of the three buildings is in the same place from inside and from outside, the ways between them can be
   walked, and the lighthouse is far out on the water. Run: node tools/hub/town-map.test.mjs */
import assert from "node:assert/strict";
import * as M from "../../js/townMap.js"; import { X, Z, EAST, WALL, W } from "../../js/hallStops.js"; import { mapFor } from "../../js/pathMap.js";
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok  " + name); }, near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + " is not " + b), D = Math.PI / 180;
t("the lobby's front: seven pieces, edge to edge, inside and out", () => {
    assert.deepEqual(M.BAYS.map((b) => b.id), ["ward", "winL", "work", "board", "ferry", "winR", "arcade"]);
    const end = (b, s) => { const r = b.yaw * D; return [b.x + s * (b.w / 2) * Math.cos(r), b.z - s * (b.w / 2) * Math.sin(r)]; };
    for (let i = 1; i < 7; i++) { const [a, b] = [end(M.BAYS[i - 1], 1), end(M.BAYS[i], -1)]; near(a[0], b[0]); near(a[1], b[1]); }
    const o = M.BAYS.map((b) => M.outside(b.id)), out = (b, s) => { const r = b.yaw * D, k = s < 0 ? -b.l : b.r; return [b.x + k * Math.cos(r), b.z - k * Math.sin(r)]; };   // from outside, the next one is on the left
    for (let i = 1; i < 7; i++) { const [a, b] = [out(o[i - 1], -1), out(o[i], 1)]; near(a[0], b[0]); near(a[1], b[1]); }
    near(out(o[6], -1)[0], M.LOBBYBOX.x0); near(out(o[0], 1)[0], M.LOBBYBOX.x1); near(out(o[6], -1)[1], M.LOBBYBOX.z1);
    const [x, z] = end(M.BAYS[6], 1); near(x, M.CORNER.x); near(z, M.CORNER.z);
});
t("a line straight through each piece of the lobby's wall comes out in the middle of the same piece outside", () => { for (const b of M.BAYS) { const r = b.yaw * D, [x, z] = M.lobbyToTown(b.x - Math.sin(r) * M.LOBBY.THICK, b.z - Math.cos(r) * M.LOBBY.THICK), o = M.outside(b.id); near(x, o.x); near(z, o.z); near(Math.sin(o.yaw * D), Math.sin(r)); near(Math.cos(o.yaw * D), Math.cos(r)); } });
t("each door of the lobby is on the side of the building its place is on, and the ferry's looks at the harbor", () => {
    const a = M.outside("arcade"), w = M.outside("ward"), f = M.outside("ferry"); assert.ok(a.x < -400 && w.x > 400); assert.ok(Math.sin(a.yaw * D) < -0.8 && Math.sin(w.yaw * D) > 0.8); assert.ok(Math.cos(f.yaw * D) > 0.8); near(M.outside("board").x, 0); near(M.outside("board").z, 0);
});
t("the town's map and the hall's turn into each other, and both front doors are the real doorways", () => {
    for (const [x, z] of [[0, 0], [-1900, 300], [1200, -80]]) { const [a, b] = M.toTown(...M.toHall(x, z)); near(a, x); near(b, z); }
    let [x, z] = M.toTown(0, Z + WALL); near(x, M.ARCADEDOOR.x); near(z, M.ARCADEDOOR.z); [x, z] = M.toTown(0, M.WARD_N - WALL); near(x, M.WARDDOOR.x); near(z, M.WARDDOOR.z);
    for (const s of M.TOWN) { if (s.kind === "pitch") continue; /* the park's stands face their own courts: tools/hub/park-map.test.mjs */ const r = s.yaw * D, [a, b] = M.toTown(s.x, s.z), [c, d] = M.toTown(s.x + Math.sin(r) * 100, s.z + Math.cos(r) * 100), o = s.bay ? M.outside(s.bay).yaw : s.id === "in" ? 90 : -90; near(c - a, 100 * Math.sin(o * D)); near(d - b, 100 * Math.cos(o * D)); }
    near(M.ARCADEBOX.x1, -M.FRONT); near(M.WARDBOX.x0, M.FRONT); near(M.ARCADEBOX.z1 - M.ARCADEBOX.z0, 2 * (X + WALL)); near(M.BAYBOX.z0, M.DOORS - EAST - WALL);
});
t("the hall's file puts the Wardrobe where the town does", () => near(W.N, M.WARD_N));
t("every building stands on the island, clear of the others and of the paving", () => {
    const B = [M.ARCADEBOX, M.BAYBOX, M.WARDBOX, M.LOBBYBOX]; for (const b of B) for (const x of [b.x0, (b.x0 + b.x1) / 2, b.x1]) for (const z of [b.z0, b.z1]) assert.ok(M.landD(x, z) < M.FLAT, [x, z, M.landD(x, z)].join());
    for (const b of [M.ARCADEBOX, M.WARDBOX]) assert.ok(b.x0 > M.LOBBYBOX.x1 + 150 || b.x1 < M.LOBBYBOX.x0 - 150); for (const r of [M.SQUARE, ...M.PAVED.rounds]) assert.ok(M.landD(r.x, r.z + r.r) < M.FLAT); assert.ok(M.landD(0, M.DOCK.z0) < M.FLAT && M.landD(0, M.DOCK.z1) > 200 && M.landD(M.BERTH.x, M.BERTH.z - 90) > 60);
});
const L = M.floor([[0, 350, 20], [-300, 420, 14], [300, 420, 14]]);
t("from every door to every other, and to the ferry, there is a way, never through a wall or the water, and it never jumps", () => {
    const at = M.TOWN.map((s) => { const r = s.yaw * D, x = s.x + Math.sin(r) * s.at, z = s.z + Math.cos(r) * s.at; assert.ok(L.open(x, z), "nowhere to stand at " + s.id + " " + M.toTown(x, z)); return [s.id, x, z]; });
    for (const a of at) for (const b of at) if (a !== b) { const w = L.way(a[1], a[2], b[1], b[2]); let was = null; for (let i = 0; i <= 300; i++) { const o = {}; w.at(i / 300, o); const p = L.stand(o.x, o.z); assert.ok(Math.hypot(p.x - o.x, p.z - o.z) < 6, a[0] + " to " + b[0] + ": " + M.toTown(o.x, o.z)); if (was) assert.ok(Math.hypot(o.x - was.x, o.z - was.z) < 40); was = o; } assert.ok(w.len < 1.35 * Math.hypot(a[1] - b[1], a[2] - b[2]) + 160, a[0] + " to " + b[0] + " is long: " + w.len); }
    const back = M.toHall(M.LANDED.x, M.LANDED.z); assert.ok(L.open(...back));
});
t("wherever they walk they stay on the ground and out of the walls", () => { let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 500; k++) { const p = L.stand(...M.toHall((rnd() - 0.5) * 3400, rnd() * 1900 - 700)); for (let i = 0; i < 40; i++) L.slide(p, (rnd() - 0.5) * 30, (rnd() - 0.5) * 30); assert.ok(L.open(p.x, p.z), String(M.toTown(p.x, p.z))); } });
t("the lighthouse is far out, straight ahead of the square, and no island of any class is in the ferry's way", () => { for (const c of ["7th", "8th", "8th-acc"]) for (const i of mapFor(c).isles) { const [x, z] = M.fromPath(i.x, i.z); assert.ok(z > 2600, i.code); assert.ok(z > M.LIGHT.z || Math.abs(x) > i.r + 160 + (M.LIGHT.z - z) * 0.2, i.code + " " + x + " " + z); } });
console.log(n + " of " + n + " pass");
