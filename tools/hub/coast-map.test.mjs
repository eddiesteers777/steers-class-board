/* The lighthouse's landing and the way to town (js/coastMap.js, js/townFar.js, js/ferry3d.js, QUEUE 375): it stands clear of every class's islands, the ferry comes in without
   touching anything, and the town you see from here is the town on its own map. How you walk on it: path-map.test.mjs. Run: node tools/hub/coast-map.test.mjs */
import assert from "node:assert/strict"; import fs from "node:fs";
import * as C from "../../js/coastMap.js"; import { mapFor, onWalk, HOME_R, WALK_W } from "../../js/pathMap.js"; import { LIGHT, toPath, fromPath, DOCK, LOBBYBOX, ARCADEBOX, WARDBOX, landD } from "../../js/townMap.js"; import { bag } from "../../js/coastSkin.js"; import { townFar, marks } from "../../js/townFar.js"; import { FERRY } from "../../js/ferry3d.js"; import { at, toLight, TURN } from "../../js/rideCourse.js"; import { SEA } from "../../js/pathIsles.js";
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok  " + name); }, CLASSES = ["7th", "8th", "8th-acc"], HALF = FERRY.W, LONG = FERRY.L * 2, far = (x, z, a, b) => Math.hypot(x - a, z - b), tris = (l) => l.reduce((a, g) => a + g.i.length / 3, 0);
const way = (dir, part, from = 0) => Array.from({ length: 401 }, (_, i) => { const q = toLight(at(dir, part, from + (1 - from) * (i / 400))); return [q.x, q.z, q.yaw]; });
// what is seen of the ferry's way on this map: the end of the crossing, coming in, and backing out again
const course = way("out", "arrive"), out = way("home", "leave"), all = [...way("out", "cross", TURN), ...course, ...out];
/** The ferry's outline when it is at (x, z) and points along yaw: [x, z] all the way round. */
const hull = ([x, z, yaw]) => [-1, -0.5, 0, 0.5, 0.86, 1].flatMap((k) => [1, 0, -1].map((s) => { const a = s * HALF * (k > 0.8 ? 0.55 : 1) * (k === 1 ? 0.1 : 1), b = (k * LONG) / 2; return [x + Math.cos(yaw) * a + Math.sin(yaw) * b, z - Math.sin(yaw) * a + Math.cos(yaw) * b]; }));

t("the landing is joined up: island, boardwalk, round deck, stage", () => {
    assert.ok(Math.hypot(...C.WAY.a) < HOME_R && far(...C.WAY.b, C.DECK.x, C.DECK.z) < C.DECK.r); assert.ok(C.STAGE.z0 > C.DECK.z - C.DECK.r, "the stage starts under the deck's edge"); assert.ok(C.STAGE.z1 < C.STAGE.z0 - 150);
    assert.ok(C.GATE.half > C.WAY.half, "the gateway is wider than the way through it"); assert.ok(Math.abs(C.GATE.z) < HOME_R, "its posts stand on the island"); assert.ok(far(C.GANG.x, C.GANG.z, C.STAGE.x, C.GANG.z) < C.STAGE.half - 18, "you step aboard from the boards");
});
t("no island and no boardwalk of any class comes near the landing, the ferry's course or the lit posts", () => {
    for (const cls of CLASSES) { const m = mapFor(cls), rounds = [...m.isles, ...m.decks];
        for (const q of rounds) { assert.ok(far(q.x, q.z, C.DECK.x, C.DECK.z) > q.r + C.DECK.r + 60, cls + " by the deck"); for (const p of all) assert.ok(far(q.x, q.z, p[0], p[1]) > q.r + LONG / 2 + 40, cls + ": the ferry runs into " + (q.code || q.cat)); for (const [x, z] of C.MARKS) assert.ok(far(q.x, q.z, x, z) > q.r + 120, cls + ": a post by " + (q.code || q.cat)); }
        for (const w of m.walks) for (let i = 0; i <= 40; i++) { const p = onWalk(w, i / 40); assert.ok(far(...p, C.DECK.x, C.DECK.z) > C.DECK.r + WALK_W + 60, cls); assert.ok(p[1] > C.STAGE.z0 || Math.abs(p[0]) > 300, cls + ": a boardwalk by the stage"); } }
});
t("the ferry comes in along the stage: nothing in its way, no sharp turn, its bow to the lighthouse, and it never jumps", () => {
    for (const l of [course, out]) { let was = null; for (const p of l) {
        for (const [x, z] of hull(p)) { assert.ok(!(Math.abs(x) < C.STAGE.half + 3 && z > C.STAGE.z1 - 4 && z < C.STAGE.z0) && !(x > -50 && x < 0 && z > C.STAGE.z1 - 40 && z < C.STAGE.z0), "into the stage or the piles at its end: " + [x, z].map(Math.round)); assert.ok(far(x, z, C.DECK.x, C.DECK.z) > C.DECK.r + 2, "into the deck"); assert.ok(Math.hypot(x, z) > HOME_R * 1.35, "aground"); for (const [a, b] of C.MARKS) assert.ok(far(x, z, a, b) > 30, "into a post"); for (const [a, b] of [[300, -1000], [-170, -620]]) assert.ok(far(x, z, a, b) > 24, "into a buoy"); }
        if (was) { assert.ok(far(p[0], p[1], was[0], was[1]) < 9); assert.ok(Math.abs(p[2] - was[2]) < 0.035, "turned " + (p[2] - was[2])); } was = p;
    } }
    for (const e of [course.at(-1), out[0]]) assert.ok(far(e[0], e[1], C.MOORED.x, C.MOORED.z) < 0.5 && Math.abs(e[2]) < 1e-3, e.join()); assert.ok(C.MOORED.x - HALF > C.STAGE.half + 4 && C.MOORED.x - HALF < C.STAGE.half + 32, "a gangplank from the stage");
});
t("you come ashore on the boards, facing the lighthouse, and not yet at the gangway", () => { assert.equal(C.ASHORE.yaw, 0); assert.ok(far(C.ASHORE.x, C.ASHORE.z, C.GANG.x, C.GANG.z) > C.NEAR); assert.ok(far(C.ASHORE.x, C.ASHORE.z, C.DECK.x, C.DECK.z) < C.DECK.r - 18); assert.ok(C.OUTSIDE.z < C.GATE.z && C.OUTSIDE.z > C.DECK.z, "outside the gateway, looking at the sea"); });
t("the lit posts lead to the town's dock: one of each side by side, wide enough for the ferry", () => { const end = toPath(DOCK.x, DOCK.z1); assert.equal(C.MARKS.length % 2, 0); for (let i = 0; i < C.MARKS.length; i += 2) { const [a, b] = [C.MARKS[i], C.MARKS[i + 1]]; assert.deepEqual([a[2], b[2]].sort(), [-1, 1]); assert.equal(a[1], b[1]); assert.ok(a[0] - b[0] > 350); assert.ok(a[1] > end[1] + 10, "in the water, not on the town"); } });
t("the town stands where its own map has it: 6,200 out, straight ahead, over 4,000 from the landing, and its beach meets the same water", () => {
    assert.deepEqual([LIGHT.x, LIGHT.z], [0, 6200]); assert.deepEqual(fromPath(...toPath(12, -34)), [12, -34]); const b = bag(), r = townFar(b), all = [...b.by.solid, ...b.by.lamp]; let near = -Infinity, low = Infinity, wide = [Infinity, -Infinity], top = 0;
    for (const g of all) for (let i = 0; i < g.p.length; i += 3) { assert.ok(isFinite(g.p[i] + g.p[i + 1] + g.p[i + 2])); near = Math.max(near, g.p[i + 2]); low = Math.min(low, g.p[i + 1]); wide = [Math.min(wide[0], g.p[i]), Math.max(wide[1], g.p[i])]; top = Math.max(top, g.p[i + 1]); }
    assert.ok(Math.abs(near - toPath(0, DOCK.z1)[1]) < 90, "the dock reaches " + near); assert.ok(C.STAGE.z1 - near > 4000); assert.ok(low < SEA - 10, "its shore goes under the water"); assert.ok(wide[0] < ARCADEBOX.x0 && wide[1] > WARDBOX.x1); assert.ok(top > 700 && top < 1000, "the clock tower: " + top); assert.ok(LOBBYBOX.x0 > ARCADEBOX.x1 && landD(0, 0) < 0);
    for (const [x, , z] of r.shines) assert.ok(z < C.STAGE.z1 - 4000 && x > -4900 && x < 4600);   // to the right as far as the arena's own island, to the left as far as the soccer stadium's
    const c = bag(); marks(c, C.MARKS); const much = tris(b.by.solid) + tris(b.by.lamp) + tris(c.by.solid) + tris(c.by.lamp); assert.ok(much < 23500, "town and posts: " + much + " triangles");
});
t("open water is open water", () => { assert.ok(C.open(600, -1600, 30) && C.open(-400, -700, 30)); for (const [x, z] of [[0, 0], [0, -500], [0, -640], [20, -850], [112, -846], [0, 440]]) assert.ok(!C.open(x, z), [x, z].join()); });
t("a beach is a beach (js/coastLand.js and the town still read heightAt)", () => { assert.equal(C.heightAt(-200), 0); assert.ok(C.heightAt(0) > SEA && C.heightAt(30) < SEA, "the water meets the beach a little way past the shore line"); });
t("nothing of My Path is made of the old island any more, and none of it saves, fetches or names anybody", () => {
    const read = (f) => fs.readFileSync(new URL("../../js/" + f, import.meta.url), "utf8"), old = /\b(HALLBOX|WARDBOX|PLAZA|PIER|REST|ARCHES|WALKS|coastLand|coastIsles|landD)\b/; for (const f of ["coast3d.js", "pathWorld.js", "path3d.js"]) assert.ok(!old.test(read(f)), f + ": " + (read(f).match(old) || [])[0]);
    for (const f of ["coastMap.js", "coast3d.js", "townFar.js", "ferry3d.js", "path3d.js"]) { const s = read(f); assert.ok(!/\bfetch\(|XMLHttpRequest|sendBeacon|setItem/.test(s), f); assert.ok(!/@[a-z]+\.(org|com|edu)|Calera|Steers/i.test(s), f); }
});
console.log(n + " of " + n + " pass");
