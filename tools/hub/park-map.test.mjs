/* The map of Harbor Park (js/parkMap.js, QUEUE 376): six places to play behind the Main Lobby. Each stands on land, clear of the buildings and of the others; there is a way to every one; each keeps its
   sport's real shape; and nothing that can be seen is ever left undrawn. Run: node tools/hub/park-map.test.mjs */
import assert from "node:assert/strict";
import * as P from "../../js/parkMap.js"; import * as M from "../../js/townMap.js";
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok  " + name); }, near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + " is not " + b);
const HOUSES = [M.ARCADEBOX, M.BAYBOX, M.WARDBOX, M.LOBBYBOX], meet = (a, b, p = 0) => a.x0 < b.x1 + p && a.x1 > b.x0 - p && a.z0 < b.z1 + p && a.z1 > b.z0 - p, corners = (b) => [[b.x0, b.z0], [b.x0, b.z1], [b.x1, b.z0], [b.x1, b.z1]], inBox = (b, x, z, p = 0) => x > b.x0 - p && x < b.x1 + p && z > b.z0 - p && z < b.z1 + p;
/* on the ground: the town's island, the arena's, or the bridge between them */
const A = P.ARENA, onSpan = (x, z, p = 0) => x > A.span.x0 - p && x < A.span.x1 + p && Math.abs(z - A.span.z) < A.span.w + p, dry = (x, z) => M.shoreD(x, z) < 0 || onSpan(x, z), solids = [];
for (const [f, k] of [["arenaIsle", "isleSolid"], ["arenaBridge", "bridgeSolid"]]) solids.push(...((await import("../../js/" + f + ".js"))[k] || []));
let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;

t("six places, each on land with room to walk round it, clear of the four buildings and of each other", () => {
    assert.deepEqual(P.PLACES.map((p) => p.id), ["soccer", "hoops", "volley", "tennis", "baseball", "track"]);
    for (const a of P.PLOTS) { for (const [x, z] of corners(a)) assert.ok(M.landD(x, z) < -20, a.id + " stands in the water at " + [x, z, Math.round(M.landD(x, z))]); for (const h of HOUSES) assert.ok(!meet(a, h, 10), a.id + " runs into a building"); for (const b of P.PLOTS) if (a !== b) assert.ok(!meet(a, b), a.id + " runs into " + b.id); for (const w of P.WALKS) assert.ok(!meet(a, w, -12), a.id + " lies on a walk"); }
    for (const q of [...P.WALKS, ...P.KEEPS]) for (const [x, z] of corners(q)) assert.ok(M.landD(x, z) < 0); assert.ok(M.landD(P.LOOKOUT.x, P.LOOKOUT.z - P.LOOKOUT.r) < 0);
});
t("each court has its sport's real shape", () => {
    const { volley: v, tennis: e, baseball: b, track: k } = P.REAL, S = P.SCALE; near(P.VOLLEY.hl / P.VOLLEY.hw, 2); near(P.TENNIS.hl / P.TENNIS.hw, 78 / 36); near(P.TENNIS.hs / P.TENNIS.hw, 27 / 36); near(P.DIAMOND.pitch / P.DIAMOND.base, 60.5 / 90);
    assert.deepEqual([v.long, v.wide, v.netTop, e.netMid, e.netEnd, b.pitch, k.lane], [16, 8, 2.24, 3, 3.5, 60.5, 1.22]); near(P.FIELD.hx / S.soccer, 8); near(P.FIELD.hz / S.soccer, 5);
});
t("signs, lamps and lights stand clear of each other, of the ways and of where the games are played", () => {
    const at = P.SIGNS.map(([id, x, z, yaw, w]) => { const p = P.placeOf(id), a = (yaw * Math.PI) / 180, d = w / 2 + 5; return { id, e: [1, -1].map((s) => P.from(p, x + s * d * Math.cos(a), z - s * d * Math.sin(a))) }; }), box = (s) => ({ x0: Math.min(s.e[0][0], s.e[1][0]) - 6, x1: Math.max(s.e[0][0], s.e[1][0]) + 6, z0: Math.min(s.e[0][1], s.e[1][1]) - 6, z1: Math.max(s.e[0][1], s.e[1][1]) + 6 });
    assert.equal(new Set(at.map((s) => s.id)).size, 6); for (const a of at) { for (const b of at) if (a !== b) assert.ok(!meet(box(a), box(b), 20), a.id + "'s sign stands on " + b.id + "'s"); for (const w of P.WALKS) assert.ok(!meet(box(a), w), a.id + "'s sign stands in a walk"); for (const [x, z] of a.e) assert.ok(M.landD(x, z) < -10); }
    const play = { soccer: [-P.FIELD.hx, -P.FIELD.hz, P.FIELD.hx, P.FIELD.hz], hoops: [-P.COURT.hx, -P.COURT.hz, P.COURT.hx, P.COURT.hz], volley: [-P.VOLLEY.hw, -P.VOLLEY.hl, P.VOLLEY.hw, P.VOLLEY.hl], tennis: [-P.TENNIS.hw, -P.TENNIS.hl, P.TENNIS.hw, P.TENNIS.hl], track: [P.TRACK.x0, P.TRACK.z0, P.TRACK.x0 + P.TRACK.run, P.TRACK.z0 + 4 * P.TRACK.lane] };
    for (const [id, b] of Object.entries(play)) { const q = P.boxOf(P.placeOf(id), b); for (const [x, z] of [...P.LAMPS, ...P.FLOODS.map(([i, a, c]) => P.from(P.placeOf(i), a, c))]) assert.ok(!inBox(q, x, z, 8), "a light stands on " + id); for (const s of at) assert.ok(!meet(box(s), q), s.id + "'s sign stands on " + id); }
});
const L = M.floor([[0, 350, 20], [-300, 420, 14], [300, 420, 14], ...solids]), IN = { soccer: [0, 250], hoops: [0, 0], volley: [0, 200], tennis: [0, 200], baseball: [-180, -180], track: [0, 0] };
t("a student can walk from the square to every place and to the lookout, never through a wall or the water, and it never jumps", () => {
    const start = M.toHall(0, 420), goals = [...Object.entries(IN).map(([id, q]) => [id, P.from(P.placeOf(id), ...q)]), ["lookout", [P.LOOKOUT.x, P.LOOKOUT.z + 20]], ["the map board", [P.BOARD.x, P.BOARD.z - 70]], ["the arena's plaza", [P.PLAZA.x, P.PLAZA.z]], ["the arena's door", P.arenaAt(0, A.door.out + 40)], ["behind the arena", P.arenaAt(0, -A.rz - 120)]];
    for (const [id, [x, z]] of goals) {
        const g = M.toHall(x, z); assert.ok(L.open(...g), "nowhere to stand at " + id); const w = L.way(...start, ...g); let was = null;
        for (let i = 0; i <= 600; i++) { const o = {}; w.at(i / 600, o); const p = L.stand(o.x, o.z); assert.ok(Math.hypot(p.x - o.x, p.z - o.z) < 6, id + ": the way goes through something at " + M.toTown(o.x, o.z).map(Math.round)); if (was) assert.ok(Math.hypot(o.x - was[0], o.z - was[1]) < 40, id + " jumps"); was = [o.x, o.z]; }
        near(was[0], g[0], 30); near(was[1], g[1], 30);
    }
});
t("every game's stand is clear of the goals, the nets and the benches, and nothing is between it and the student reading it", () => {
    for (const p of P.PLAY) {
        const a = (p.yaw * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a), pts = []; for (let u = -P.STAND.w / 2 - 12; u <= P.STAND.w / 2 + 12; u += 6) for (let v = 0; v <= P.STAND.at; v += 6) if (Math.abs(u) <= (P.STAND.w / 2 + 12) * (1 - v / P.STAND.at) + 14) pts.push([p.x + u * c + v * s, p.z - u * s + v * c]);   // from the whole board to the student's two eyes
        for (const [x, z] of pts) { for (const w of P.WALLS) assert.ok(!inBox(w, x, z, 4), p.id + ": something stands at " + [x, z].map(Math.round)); for (const [a0, b0, r] of P.POSTS) if (r !== 17) assert.ok(Math.hypot(x - a0, z - b0) > r, p.id + ": a post at " + [a0, b0].map(Math.round)); for (const h of HOUSES) assert.ok(!inBox(h, x, z, 4), p.id); }
        assert.ok(L.open(...M.toHall(p.x + s * P.STAND.at, p.z + c * P.STAND.at)), "nowhere to stand to read " + p.id); for (const q of P.PLAY) if (q !== p) assert.ok(Math.hypot(q.x - p.x, q.z - p.z) > P.STAND.w + 30, p.id + " and " + q.id);
    }
});
t("both lanes are open all the way: nothing stands where they walk", () => { for (const l of P.LANES) for (let z = l.z1 - 10; z > l.z0; z -= 10) { let free = 0; for (let x = l.x - l.w + 8; x < l.x + l.w; x += 6) if (L.open(...M.toHall(x, z))) free += 6; assert.ok(free >= 54, "only " + free + " wide at " + z); } });
t("the arena stands on its own island, off the park's and the town's, with room to walk all round it; the bridge runs from the walk to its sand, and its stand can be read from the paving", () => {
    for (let i = 0; i < 48; i++) { const a = (i * Math.PI) / 24, [x, z] = P.arenaAt(Math.sin(a) * A.rx, Math.cos(a) * A.rz); assert.ok(P.isleD(x, z) < -100, "the arena's wall at " + [x, z].map(Math.round)); assert.ok(!L.open(...M.toHall(x, z)), "its wall can be walked through at " + [x, z].map(Math.round)); assert.ok(L.open(...M.toHall(...P.arenaAt(Math.sin(a) * (A.rx + 72), Math.cos(a) * (A.rz + 72)))) || Math.abs(Math.sin(a)) < 0.3, "no way past it at " + [x, z].map(Math.round)); }
    for (let x = A.span.x0; x <= A.span.x1; x += 8) for (const z of [-30, 0, 30]) assert.ok(L.open(...M.toHall(x, A.span.z + z)), "the bridge is shut at " + x); let wet = 0; for (let x = 1850; x < 2700; x += 10) if (M.landD(x, A.z) > 60 && P.isleD(x, A.z) > 60) wet += 10; assert.ok(wet > 200, "only " + wet + " of water between them");
    assert.ok(M.landD(A.span.x0, A.span.z) < M.FLAT && P.isleD(A.span.x1, A.span.z) < M.FLAT); for (const [x, z, r2] of solids) { assert.ok(!(Math.abs(z - A.z) < 46 + r2 && x > A.span.x1 && x < A.x), "something stands in the way in, at " + [x, z].map(Math.round)); assert.ok(!onSpan(x, z, -30 + r2) , "something stands on the bridge at " + [x, z].map(Math.round)); assert.ok(dry(x, z) || onSpan(x, z, 60)); }
    const v = P.above("hoops", 1.78); assert.ok(Math.abs(v.z - A.z) < 1 && v.x > A.x - A.door.out && v.x < A.x - A.door.out + A.door.deep && v.y < A.door.h, "the way in ends inside its door");
});
t("wherever they walk in the park they stay on land and out of the walls", () => { for (let k = 0; k < 1300; k++) { const p = L.stand(...M.toHall(k < 900 ? (rnd() - 0.5) * 4200 : 1800 + rnd() * 2700, k < 900 ? -300 - rnd() * 2700 : 100 - rnd() * 2400)), [x, z] = M.toTown(p.x, p.z); assert.ok(dry(x, z), "in the water at " + [x, z]); for (const h of HOUSES) assert.ok(!inBox(h, x, z, -1)); for (const w of P.WALLS) assert.ok(!inBox(w, x, z, -1), "inside a wall at " + [Math.round(x), Math.round(z)]); } });

/* what is left undrawn. The straight look from a to b, with the buildings (and, for what is low, the lanes' fences) in the way */
const cuts = (q, x, z, a, b) => { let lo = 0, hi = 1; for (const [p, d, u, v] of [[x, a - x, q.x0, q.x1], [z, b - z, q.z0, q.z1]]) { if (Math.abs(d) < 1e-9) { if (p <= u || p >= v) return false; continue; } const s = (u - p) / d, e = (v - p) / d; lo = Math.max(lo, Math.min(s, e)); hi = Math.min(hi, Math.max(s, e)); } return lo < hi; };
const FENCES = P.LANES.map((l) => ({ x0: l.fence - 4, x1: l.fence + 4, z0: P.FENCE.z0, z1: l.end })), clear = (list, x, z, a, b) => !list.some((q) => cuts(q, x, z, a, b)), dot = (x, z) => ({ x0: x, x1: x, z0: z, z1: z });
const spot = (ok) => { for (;;) { const x = (rnd() - 0.5) * 3700, z = 1050 - rnd() * 3750; if (ok(x, z) && L.open(...M.toHall(x, z))) return [x, z]; } };
t("from the square, whatever of the park can be seen is drawn: low things through the lanes, tall ones over the fences too", () => {
    let low = 0, tall = 0; for (let k = 0; k < 60000; k++) { const [x, z] = k % 40 ? t.at : (t.at = spot((a, c) => !P.within(a, c))), a = (rnd() - 0.5) * 3700, b = -1040 - rnd() * 1680; if (clear([...HOUSES, ...FENCES], x, z, a, b)) { low++; assert.ok(P.shows(P.gaps(x, z), x, z, dot(a, b)), "low, from " + [x, z].map(Math.round) + " to " + [a, b].map(Math.round)); } if (clear(HOUSES, x, z, a, b)) { tall++; assert.ok(P.shows(P.over(x, z), x, z, dot(a, b)), "tall, from " + [x, z].map(Math.round) + " to " + [a, b].map(Math.round)); } }
    assert.ok(low > 300 && tall > low, low + " and " + tall);
});
t("and from the park, whatever of the square can be seen is drawn", () => {
    let low = 0, tall = 0; for (let k = 0; k < 60000; k++) { const [x, z] = k % 40 ? t.at : (t.at = spot((a, c) => P.within(a, c) && !(c > P.FENCE.z0 && Math.abs(a) < P.SIDE_X))), a = (rnd() - 0.5) * 3900, b = -80 + rnd() * 1080; if (Math.abs(a) < 600 && b < 0) continue; if (clear([...HOUSES, ...FENCES], x, z, a, b)) { low++; assert.ok(P.shows(P.openings(x, z), x, z, dot(a, b)), "low, from " + [x, z].map(Math.round) + " to " + [a, b].map(Math.round)); } if (clear(HOUSES, x, z, a, b)) { tall++; assert.ok(P.shows(P.openings(x, z, true), x, z, dot(a, b)), "tall, from " + [x, z].map(Math.round) + " to " + [a, b].map(Math.round)); } }
    assert.ok(low > 300 && tall > low, low + " and " + tall);
});
{ // every picture in the park goes on one 2048 sheet (js/hallKit.js sheet): with no room left the park would not open at all
    const pen = () => new Proxy({}, { get: (o, k) => (k === "measureText" ? () => ({ width: 10 }) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: () => true }); globalThis.document = { createElement: () => ({ getContext: pen }) };
    const { sheet } = await import("../../js/hallKit.js"), { parkArt } = await import("../../js/park3d.js"); t("all of the park's pictures fit on its one sheet, with a tenth of it to spare", () => { const uv = parkArt(sheet(2048), () => {}), low = Math.min(...Object.values(uv).flat().filter((r) => r && r.box).map((r) => 2048 - r.box[1] - r.box[3])); assert.ok(low > 200, low + " left"); for (const p of P.PLAY) assert.ok(uv["g-" + p.id], p.id); });
}
t("nothing in the park's words belongs to one teacher or one school", () => assert.ok(!/steers|calera|shelby/i.test(JSON.stringify(P.PLACES))));
console.log(n + " of " + n + " pass");
