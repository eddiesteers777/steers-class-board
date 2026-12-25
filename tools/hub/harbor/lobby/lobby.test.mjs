// The inside of the lobby against the town outside it (Anchor Harbor piece 3).   node --test tools/hub/harbor/lobby/lobby.test.mjs
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../.."), src = (f) => fs.readFileSync(ROOT + "/js/" + f, "utf8"), imp = (f) => import("file://" + ROOT + "/js/" + f + "?v=1");
const V = await imp("lobbyView.js"), M = await imp("townMap.js"), near = (a, b, e = 0.5) => assert.ok(Math.abs(a - b) <= e, a + " is not " + b), MINE = ["lobbyRoom.js", "lobbyBoard.js", "lobbyView.js", "lobbyDesk.js"];

test("a direction goes into the picture and comes back out", () => {
    for (let az = -179; az < 180; az += 7) near(V.turn(V.spread(az)), az, 1e-6); for (let el = -9; el < 58; el += 3) near(V.climb(V.rise(el)), el, 1e-6);
});
test("the town is hung on the town: straight out of the front is the harbor, the Arcade is to the right, the Wardrobe to the left", () => {
    const ground = V.hits(V.aim(0, -4)), box = (b) => { const [x0, z0] = M.townToLobby(b.x0, b.z0), [x1, z1] = M.townToLobby(b.x1, b.z1); return [(x0 + x1) / 2, (z0 + z1) / 2]; };
    near(ground[1], 0, 1); assert.ok(ground[2] < -M.LOBBY.R, "the ground you see is outside the wall"); assert.ok(box(M.ARCADEBOX)[0] > 500); assert.ok(box(M.WARDBOX)[0] < -500);
    for (const b of [M.ARCADEBOX, M.WARDBOX]) { const [x, z] = box(b), az = (Math.atan2(x - V.VIEW.x, V.VIEW.z - z) * 180) / Math.PI, h = V.hits(V.aim(az, 3)); const [tx, tz] = M.lobbyToTown(h[0], h[2]); assert.ok((b === M.ARCADEBOX ? [b, M.BAYBOX] : [b]).some((q) => tx > q.x0 - 1 && tx < q.x1 + 1 && tz > q.z0 - 1 && tz < q.z1 + 1), "you see the building itself"); }
});
test("nothing of the town is hung inside the room", () => {
    const s = V.townShape(), R = M.LOBBY.R + M.LOBBY.THICK; let n = 0;
    for (let i = 0; i < s.p.length; i += 3) { const x = s.p[i], z = s.p[i + 2], inside = z > M.CORNER.z ? Math.abs(x) < M.SIDE && z < M.LOBBY.BACK : Math.hypot(x, z) < R - 1; if (inside) n++; } assert.equal(n, 0);
    assert.equal(s.p.length / 3, s.t.length / 2);
});
test("the sun comes in at the front, never at the back", () => {
    assert.ok(V.SUNWAY[1] < 0 && V.SUNWAY[2] > 0); const w = M.BAYS.find((b) => b.id === "winR"), a = (w.a * Math.PI) / 180;
    const at = (q, y) => [w.x + q * Math.cos(a), y, w.z + q * Math.sin(a)], lit = V.sunOn(at, [[-50, 50, 44, 236]], (x, z) => Math.hypot(x, z) < M.LOBBY.R || z > M.CORNER.z); assert.ok(lit.length > 2); for (const [q] of lit) for (const p of q) assert.ok(p[2] > w.z);
});
test("left to right the bays are the doors as the page has them, and each opens where its door is outside", () => {
    assert.deepEqual(M.BAYS.filter((b) => b.kind === "door" || b.kind === "desk" || b.kind === "board").map((b) => b.id), ["ward", "work", "board", "ferry", "arcade"]);
    const page = [...src("lobbyPage.js").match(/export const DOORS = \[(.*)\];/)[1].matchAll(/\["(\w+)"/g)].map((m) => m[1]); assert.deepEqual(page, ["ward", "work", "ferry", "arcade"]);
    for (const b of M.BAYS) { const [x, z] = M.lobbyToTown(b.x, b.z), [q, r] = M.townToLobby(x, z); near(q, b.x, 1e-6); near(r, b.z, 1e-6); }
});
test("the room reads the map, not numbers of its own", () => {
    const s = src("lobbyRoom.js"); assert.match(s, /townMap\.js\?v=\d+/); assert.match(s, /for \(const b of BAYS\)/); for (const w of ["size", "look", "through", "enter", "set", "spots", "end"]) assert.match(s, new RegExp("return \\{[^}]*\\b" + w + "\\b"));
});
test("each file is asked for by one number, and nothing in here belongs to one teacher or one school", () => {
    const all = fs.readdirSync(ROOT + "/js").filter((f) => /\.js$/.test(f)).map((f) => [f, src(f)]);
    for (const f of MINE) { const s = src(f); assert.doesNotMatch(s.replace(/Eddie[^."]*["”:.]/g, ""), /Steers|Calera|Shelby|Alabama|ACAP/i); for (const [, g, v] of s.matchAll(/from "\.\/([\w./]+)\?v=(\d+)"/g)) { const seen = new Set(all.filter(([n]) => /^(hall|town|coast|lobby|harbor|ride)/.test(n)).flatMap(([, t]) => [...t.matchAll(new RegExp('"\\./' + g.replace(/\./g, "\\.") + "\\?v=(\\d+)", "g"))].map((m) => m[1]))); assert.deepEqual([...seen], [v], f + " and " + g); } }
});
test("the picture is there and small", () => { const n = fs.statSync(ROOT + "/art/harbor/lobbyview.webp").size; assert.ok(n > 40000 && n < 220000, n + " bytes"); });
