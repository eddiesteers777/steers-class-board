/* The map of Anchor Harbor (js/townMap.js, QUEUE 375): every door and window of the three buildings is in the same place from inside and from outside, the ways between them can be
   walked, and the lighthouse is far out on the water. Run: node tools/hub/town-map.test.mjs */
import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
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
    for (const s of M.TOWN) { if (s.kind === "pitch") continue; /* the park's stands face their own courts: tools/hub/park-map.test.mjs */ const r = s.yaw * D, [a, b] = M.toTown(s.x, s.z), [c, d] = M.toTown(s.x + Math.sin(r) * 100, s.z + Math.cos(r) * 100), o = s.bay ? M.outside(s.bay).yaw : s.id === "in" ? 90 : s.id === "paint" ? M.EASEL.yaw : -90; near(c - a, 100 * Math.sin(o * D)); near(d - b, 100 * Math.cos(o * D)); }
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
    for (const a of at) for (const b of at) if (a !== b) { const w = L.way(a[1], a[2], b[1], b[2]); let was = null; for (let i = 0; i <= 300; i++) { const o = {}; w.at(i / 300, o); const p = L.stand(o.x, o.z); assert.ok(Math.hypot(p.x - o.x, p.z - o.z) < 6, a[0] + " to " + b[0] + ": " + M.toTown(o.x, o.z)); if (was) assert.ok(Math.hypot(o.x - was.x, o.z - was.z) < 40); was = o; } const park = (id) => M.TOWN.find((s) => s.id === id).kind === "pitch"; if (!([a[0], b[0]].includes("paint") && (park(a[0]) || park(b[0])))) assert.ok(w.len < 1.35 * Math.hypot(a[1] - b[1], a[2] - b[2]) + 160, a[0] + " to " + b[0] + " is long: " + w.len); }   // the painting place is at the far end of the walk: to Harbor Park it is back along it to the lanes, however the crow flies
    const back = M.toHall(M.LANDED.x, M.LANDED.z); assert.ok(L.open(...back));
});
t("wherever they walk they stay on the ground and out of the walls", () => { let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 500; k++) { const p = L.stand(...M.toHall((rnd() - 0.5) * 3400, rnd() * 1900 - 700)); for (let i = 0; i < 40; i++) L.slide(p, (rnd() - 0.5) * 30, (rnd() - 0.5) * 30); assert.ok(L.open(p.x, p.z), String(M.toTown(p.x, p.z))); } });
t("the lighthouse is far out, straight ahead of the square, and no island of any class is in the ferry's way", () => { for (const c of ["7th", "8th", "8th-acc"]) for (const i of mapFor(c).isles) { const [x, z] = M.fromPath(i.x, i.z); assert.ok(z > 2600, i.code); assert.ok(z > M.LIGHT.z || Math.abs(x) > i.r + 160 + (M.LIGHT.z - z) * 0.2, i.code + " " + x + " " + z); } });

/* ---------- the painting place (QUEUE 412): a deck at the walk's west end, its easel facing whoever paints ---------- */
t("the painting place: its stop faces whoever stands at the easel, they stand on its steps, and the deck can be walked out to its rail but never past it", () => {
    const s = M.TOWN.find((q) => q.id === "paint"), r = s.yaw * D, [x, z] = M.toTown(s.x, s.z), { DECK: K, EASEL: E } = M; assert.ok(s && s.kind === "easel"); near(x, E.x); near(z, E.z); near(M.toTownYaw(s.yaw), E.yaw);
    assert.ok(M.onDeck(x, z) && x > K.x0 + 60 && x < K.x1 - 60 && z > K.z0 + 60 && z < K.z1 - 40, "the easel stands well in on the deck"); const sx = s.x + Math.sin(r) * s.at, sz = s.z + Math.cos(r) * s.at, [a, b] = M.toTown(sx, sz); assert.ok(L.open(sx, sz) && M.onDeck(a, b, 2), "where they stand: " + [a, b]);
    assert.ok(Math.cos((E.yaw + 180) * D) > 0.9, "they look out to sea"); assert.ok(M.landD(M.LIGHT.x, M.LIGHT.z) > 0 && M.landD((K.x0 + K.x1) / 2, K.z1) > 60, "its far end is out over the water");
    for (let x2 = K.x0 + 22; x2 < K.x1 - 21; x2 += 17) { assert.ok(L.open(...M.toHall(x2, K.z1 - 22)), "the far rail at " + x2); assert.ok(!L.open(...M.toHall(x2, K.z1 + 6)), "past the rail at " + x2); }
    for (let z2 = K.z0 - 10; z2 < K.z1; z2 += 23) assert.ok(!L.open(...M.toHall(K.x0 - 8, z2)) && !L.open(...M.toHall(K.x1 + 8, z2 + 2)) || z2 < K.z0 + 2, "over its side rails at " + z2);
});

/* ---------- the zip line to the fair's island (QUEUE 387): only in a town whose class has the fair ---------- */
const FAR = await import("../../js/fairFar.js"), R = await import("../../js/fairRide.js"), S = await import("../../js/hallStops.js" + /hallStops\.js(\?v=\d+)/.exec(readFileSync(new URL("../../js/townMap.js", import.meta.url), "utf8"))[1]);   // the same copy of it js/townMap.js fills
const plain = JSON.stringify(S.ROOMS.town.stops), FEET = [[72, 0, 70], [196, -26, 62], [-72, -30, 60]].map(([x, z, r]) => [...M.toHall(...M.zipAt(x, z)), r]);   // the feet of its station (js/fairZip.js station: solid)
t("the numbers the town keeps for the zip line are the fair's own", () => {
    for (const k of ["x", "z", "yaw"]) near(M.ZIPLINE[k], FAR.TOWNSTOP[k], 0.002);
    for (const [ours, theirs] of [[M.ZIPFOOT, R.BOARD], [M.ZIPASHORE, R.ASHORE]]) { const [x, z] = M.zipAt(theirs.x, theirs.z); near(ours.x, x, 0.002); near(ours.z, z, 0.002); near(Math.sin(ours.yaw * D), Math.sin(M.ZIPLINE.yaw * D + theirs.yaw)); near(Math.cos(ours.yaw * D), Math.cos(M.ZIPLINE.yaw * D + theirs.yaw)); }
    for (const [x, z] of [[72, 0], [-110, -106], [0, 400]]) { const [a, b] = M.zipOwn(...M.zipAt(x, z)); near(a, x); near(b, z); const f = R.on("town", x, 0, z), w = FAR.toTown(f[0], f[2]), o = M.zipAt(x, z); near(w[0], o[0], 0.01); near(w[1], o[1], 0.01); }
});
t("without the fair there is no zip line: not a stop of it, and the floor is the one it always was", () => {
    assert.equal(S.stop("zip"), undefined); assert.ok(!S.inTown("zip")); assert.ok(!M.TOWN.some((s) => s.id === "zip")); assert.equal(M.fairStop(false), false); assert.equal(JSON.stringify(S.ROOMS.town.stops), plain);
    assert.equal(M.fairStop(true), true); M.fairStop(true); assert.equal(S.ROOMS.town.stops.filter((s) => s.id === "zip").length, 1); assert.ok(S.inTown("zip")); assert.equal(S.ROOMS.town.stops.length, JSON.parse(plain).length + 1); M.fairStop(false); assert.equal(JSON.stringify(S.ROOMS.town.stops), plain);
    const same = M.floor([[0, 350, 20], [-300, 420, 14], [300, 420, 14]], 20, []); for (let x = -1700; x <= 1500; x += 53) for (let z = -900; z <= 1200; z += 47) { const p = M.toHall(x, z), a = L.stand(...p), b = same.stand(...p); assert.equal(L.open(...p), same.open(...p)); assert.deepEqual([a.x, a.z], [b.x, b.z]); }
    assert.ok(!L.open(...M.toHall(M.ZIPFOOT.x, M.ZIPFOOT.z)), "the stair's foot is ground only with the fair");
});
t("with it, there is a way to the zip line and back from every door in town, and every place it is used from can be stood on", () => {
    M.fairStop(true); const F = M.floor([[0, 350, 20], [-300, 420, 14], [300, 420, 14], ...FEET], 20, M.ZIPGROUND), z = S.stop("zip"), foot = M.toHall(M.ZIPFOOT.x, M.ZIPFOOT.z), ashore = M.toHall(M.ZIPASHORE.x, M.ZIPASHORE.z), r0 = z.yaw * D;
    const goal = [["the front of the tower", z.spot.x, z.spot.z], ["the round", z.x + Math.sin(r0) * 150, z.z + Math.cos(r0) * 150], ["the foot of the stair", ...foot], ["where they come in", ...ashore]]; for (const [name, x, y] of goal) assert.ok(F.open(x, y), name + " " + M.toTown(x, y).map(Math.round));
    const from = M.TOWN.map((s) => { const r = s.yaw * D; return [s.id, s.x + Math.sin(r) * s.at, s.z + Math.cos(r) * s.at]; }); for (const a of from) assert.ok(F.open(a[1], a[2]), a[0]);
    for (const a of from) for (const b of goal) for (const [p, q] of [[a, b], [b, a]]) { const w = F.way(p[1], p[2], q[1], q[2]); let was = null; for (let i = 0; i <= 300; i++) { const o = {}; w.at(i / 300, o); const g = F.stand(o.x, o.z); assert.ok(Math.hypot(g.x - o.x, g.z - o.z) < 6, p[0] + " to " + q[0] + ": " + M.toTown(o.x, o.z).map(Math.round)); if (was) assert.ok(Math.hypot(o.x - was.x, o.z - was.z) < 40); was = o; } near(was.x, q[1], 1); near(was.z, q[2], 1); }
    let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 300; k++) { const p = F.stand(...M.toHall(950 + rnd() * 420, 450 + rnd() * 380)); for (let i = 0; i < 60; i++) F.slide(p, (rnd() - 0.5) * 30, (rnd() - 0.5) * 30); const w = M.toTown(p.x, p.z); assert.ok(F.open(p.x, p.z), String(w)); assert.ok(M.landD(...w) < M.FLAT + 2, "in the water at " + w); }
    M.fairStop(false);
});
console.log(n + " of " + n + " pass");
