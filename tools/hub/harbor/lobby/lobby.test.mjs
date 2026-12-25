// The inside of the lobby against the town outside it (Anchor Harbor piece 3).   node --test tools/hub/harbor/lobby/lobby.test.mjs
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../.."), src = (f) => fs.readFileSync(ROOT + "/js/" + f, "utf8"), imp = (f) => import("file://" + ROOT + "/js/" + f + "?v=1");
const V = await imp("lobbyView.js"), M = await imp("townMap.js"), near = (a, b, e = 0.5) => assert.ok(Math.abs(a - b) <= e, a + " is not " + b), MINE = ["lobbyRoom.js", "lobbyBoard.js", "lobbyView.js", "lobbyDesk.js", "lobbyShell.js", "lobbySkin.js", "lobbyTank.js", "lobbyWalk.js"];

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

/* ---------- the room you walk in (Dec 24 2026, QUEUE 385) ---------- */
const { inflateSync } = await import("node:zlib");
/** A PNG's points, red green blue alpha, with nothing but node. */
function png(f) {
    const b = fs.readFileSync(ROOT + "/art/harbor/" + f); let at = 8, w = 0, h = 0, k = 4; const d = []; while (at < b.length) { const n = b.readUInt32BE(at), t = b.toString("latin1", at + 4, at + 8), x = b.subarray(at + 8, at + 8 + n); if (t === "IHDR") { w = x.readUInt32BE(0); h = x.readUInt32BE(4); k = { 2: 3, 6: 4 }[x[9]]; assert.equal(x[8], 8); } if (t === "IDAT") d.push(x); at += 12 + n; }
    const q = inflateSync(Buffer.concat(d)), S = w * k, o = new Uint8Array(w * h * 4), was = new Uint8Array(S), row = new Uint8Array(S); for (let y = 0; y < h; y++) { const m = q[y * (S + 1)]; for (let i = 0; i < S; i++) { const a = i >= k ? row[i - k] : 0, u = was[i], c = i >= k ? was[i - k] : 0, p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c); row[i] = q[y * (S + 1) + 1 + i] + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][m]; } was.set(row); for (let x = 0; x < w; x++) for (let j = 0; j < 4; j++) o[(y * w + x) * 4 + j] = j < k ? row[x * k + j] : 255; } return o;
}
const rect = () => ({ u0: 0, v0: 0, u1: 1, v1: 1 }), art = { put: rect }, rgb = (await imp("shape3d.js")).rgb, C = { nv: rgb("#081B45"), bl: rgb("#173F86"), lt: rgb("#B9D3EE"), am: rgb("#F2B33D") }, E = new Proxy({}, { get: rect }), X = await imp("lobbyShell.js"), shell = (p) => X.makeShell({ C, sh: art, ns: art, E, path: p, todo: "2 to do" }), full = shell(true), plain = shell(false), points = (l) => l.reduce((n, g) => n + g.p.length / 3, 0);
test("the room's light was made for this very room (if not: tools/hub/harbor/lobby/light.mjs)", () => {
    const q = png("lobbypoints.png"), end = q.length - 12, num = (i) => q[end + i * 4] + q[end + i * 4 + 1] * 256 + q[end + i * 4 + 2] * 65536; assert.deepEqual([num(0), num(1), num(2)], [points(full.always), points(full.ferry), points(plain.plain)]); assert.equal(points(full.always), points(plain.always));
    for (const g of [...full.always, ...full.ferry, ...full.floor, ...full.glow, ...plain.plain]) for (const v of g.p) assert.ok(Number.isFinite(v));
});
test("everything in it stands inside the walls, and under the roof you see from the square", () => {
    for (const g of [...full.always, ...full.ferry]) for (let i = 0; i < g.p.length; i += 3) { const [x, y, z] = [g.p[i], g.p[i + 1], g.p[i + 2]], r = Math.hypot(x, z); if (y > 400 && r < 600) assert.ok(y < 630 - 0.4 * r, "the dome pokes through the roof at " + [x, y, z].map(Math.round)); if (y < 200 || r > 600) continue; /* the doorways have a back to them, for when they open; and the porch's columns stand outside the glass */ if (z < M.CORNER.z) assert.ok(r < M.LOBBY.R + M.LOBBY.THICK + 14, "out of the front at " + [x, y, z].map(Math.round)); else assert.ok(Math.abs(x) < M.SIDE + M.LOBBY.THICK + 2); }
});
test("the reef and the fish come out of their picture whole", async () => {
    const { shapes } = await imp("lobbyTank.js"), l = shapes(png("lobbyreef.png")); assert.equal(l.length, 11); assert.equal(l[0].cols.length, 15); for (const s of l.slice(1)) assert.equal(s.cols.length, 9); for (const s of l) for (const i of s.i) assert.ok(i < s.m); const { w, y0, y1, deep } = X.HATCH; let out = 0; for (let i = 0; i < l[0].m; i++) { const [x, y, z] = [0, 1, 2].map((k) => (l[0].cols[k][i] - 32768) / 64); if (Math.abs(x) > w + 40 || y < y0 - 40 || y > y1 + 6 || z < -9 || z > deep + 40) out++; } assert.equal(out, 0); assert.ok(l[0].i.length / 3 < 1e5);
});
test("they can walk to every door, the desk, the board and the tank, never through anything", async () => {
    globalThis.window ??= { addEventListener() {}, removeEventListener() {} }; const { makeWalk, STOPS } = await imp("lobbyWalk.js"), cv = { style: {}, addEventListener() {}, removeEventListener() {}, setPointerCapture() {} };
    for (const path of [true, false]) {
        const seen = []; let near = null; const w = makeWalk({ canvas: cv, solid: full.solid, path, calm: false, ray: () => null, pet: () => Infinity, near: (s) => { near = s; if (s) seen.push(s.id); }, tap: (id) => seen.push("in " + id), use() {}, petted() {}, moved() {}, ring() {} }); w.put(0, 262, 0); w.on(true);
        const stops = [...STOPS(path).map((s) => [s.tx, s.tz, s.id]), [0, 260, ""], [-150, 250, ""], [330, 160, ""], [-330, 0, ""], [0, 262, ""]]; for (const [x, z, id] of stops) { assert.ok(w.spot(x, z), "no floor at " + id); w.walk(x, z); let n = 0; while (w.busy && n++ < 400) { const a = { ...w.P }; w.step(1 / 30); assert.ok(Math.hypot(w.P.x - a.x, w.P.z - a.z) < 30, "a jump on the way to " + id); assert.ok(w.land.open(w.P.x, w.P.z, 6), "through something on the way to " + id + " at " + [w.P.x, w.P.z].map(Math.round)); } assert.ok(Math.hypot(w.P.x - x, w.P.z - z) < 44, "stopped short of " + (id || [x, z]) + " at " + [w.P.x, w.P.z].map(Math.round)); }
        for (const [x, z] of [[0, -440], [60, -439], [-505, 0], [505, 40], [0, 329]]) { const p = w.spot(x, z); w.put(0, 60, 0); w.walk(x, z); let n = 0; while (w.busy && n++ < 400) w.step(1 / 30); assert.ok(Math.hypot(w.P.x - p.x, w.P.z - p.z) < 3); assert.ok(p.z > -402 && p.z < 300, "in the gap behind something at " + [p.x, p.z].map(Math.round)); }
        void near; void seen;
    }
});
