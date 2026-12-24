// My Path's map (js/pathMap.js): node tools/hub/path-map.test.mjs [7th | 8th]   (about a minute; one class at a time is quicker)
// Every ACAP standard is one island, in its own section; nothing overlaps; and you can walk from the lighthouse to every
// island and back without leaving the boardwalk or getting stuck on something.
import assert from "node:assert/strict";
import { mapFor, groundOf, onWalk, readTree, HOME_R, WALK_W, TINTS } from "../../js/pathMap.js";
import { STATES } from "../../js/pathIsles.js"; import { plan, waysAt } from "../../js/pathLand.js"; import { BACK, GANG, ASHORE, OUTSIDE, NEAR, STAGE, POSTS } from "../../js/coastMap.js"; import { bag } from "../../js/coastSkin.js"; import { tower } from "../../js/coastTower.js"; import { ACAP } from "../../data/acap.js"; import { LINKS } from "../../data/stdLinks.js";
let n = 0; const ok = (t) => { n++; console.log("ok " + n + " - " + t); };
const MAPS = [["7th", "7"], ["8th", "8"], ["8th-acc", "8"]];

assert.deepEqual(readTree("1 (2) > 4"), [[1, null], [2, 1], [4, 1]]); assert.deepEqual(readTree("6 (7) > 8 > 9"), [[6, null], [7, 6], [8, 6], [9, 8]]);
assert.equal(mapFor("alg1"), null); assert.equal(mapFor(""), null);
for (const [cls, key] of MAPS) {
    const m = mapFor(cls), bp = ACAP[key], codes = m.isles.map((i) => i.code), want = []; bp.cats.forEach((c) => { for (let i = c.from; i <= c.to; i++) want.push(key + "." + i); });
    assert.deepEqual(codes.slice().sort(), want.slice().sort(), cls + ": every standard once");
    m.cats.forEach((c) => { const b = bp.cats.find((x) => x.id === c.id); assert.equal(c.codes.length, b.to - b.from + 1); assert.ok(c.codes.every((x) => +x.split(".")[1] >= b.from && +x.split(".")[1] <= b.to), cls + " " + c.id); assert.equal(c.pts, b.pts); assert.ok(TINTS[c.id]); assert.deepEqual(c.trails.flatMap((t) => t.codes).sort(), c.codes.slice().sort()); });
    assert.equal(m.cats.reduce((a, c) => a + c.pts, 0), bp.total);
}
ok("7th and 8th: every standard on the ACAP blueprint is one island, in the section the blueprint counts it in");

for (const [cls] of MAPS.slice(0, 2)) {
    const m = mapFor(cls), by = m.byCode; m.isles.forEach((i) => { const needs = ((LINKS[i.code] || {}).needs || []); assert.deepEqual(i.needs.concat(i.below).sort(), needs.slice().sort()); i.needs.forEach((c) => assert.ok(by.get(c).lights.includes(i.code))); i.lights.forEach((c) => assert.ok(by.get(c).needs.includes(i.code))); assert.ok(!i.lights.includes(i.code)); });
    // on a trail, what comes first is never something the island before it needs
    m.isles.forEach((i) => { let k = i, seen = 0; while (k.from && seen++ < 20) { k = by.get(k.from); assert.ok(!k.needs.includes(i.code), i.code + " comes after " + k.code + ", which needs it"); } });
    assert.ok(m.isles.some((i) => i.lights.some((c) => by.get(c).cat !== i.cat)), "some skills light another path");
}
ok("shared skills: each island's lights and needs agree both ways, and no trail asks for something before what it builds on");

for (const [cls] of MAPS.slice(0, 2)) {
    const m = mapFor(cls), rounds = [{ code: "home", x: 0, z: 0, r: HOME_R }].concat(m.decks.map((d) => ({ ...d, code: "@" + d.cat })), m.isles), gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r;
    for (let i = 0; i < rounds.length; i++) for (let j = i + 1; j < rounds.length; j++) assert.ok(gap(rounds[i], rounds[j]) > 30, cls + ": " + rounds[i].code + " and " + rounds[j].code + " are " + gap(rounds[i], rounds[j]).toFixed() + " apart");
    m.walks.forEach((w, k) => { const ends = rounds.filter((q) => [w.a, w.b].some((p) => Math.abs(Math.hypot(p[0] - q.x, p[1] - q.z) - (q.r - 16)) < 1)); assert.equal(ends.length, 2, cls + " walk " + k); for (let i = 0; i <= 40; i++) { const p = onWalk(w, i / 40); rounds.forEach((q) => { if (!ends.includes(q)) assert.ok(Math.hypot(p[0] - q.x, p[1] - q.z) > q.r + WALK_W, cls + ": a walk runs over " + q.code); }); m.walks.forEach((v, j) => { if (j <= k) return; for (let t = 0; t <= 40; t++) { const s = onWalk(v, t / 40), d = Math.hypot(p[0] - s[0], p[1] - s[1]); if (d < WALK_W * 2) assert.ok(rounds.some((q) => Math.hypot(p[0] - q.x, p[1] - q.z) < q.r + 170), cls + ": two walks cross"); } }); } });
}
ok("nothing overlaps: islands keep apart, and no boardwalk crosses another or runs over an island");

/** The land as the page has it (js/path3d.js): with the trees, rocks and lamps that stand on it when every island is at this state. */
function landOf(m, st) {
    const uv = new Proxy({}, { get: () => [0, 0, 1, 1] }), solid = [...POSTS, ...tower(bag(), [...m.cats.map((c) => ({ id: c.id, yaw: c.yaw, tint: c.tint, lit: 0.5 })), { yaw: 0, tint: "#F2B33D", lit: 1 }], uv, bag()).solid], dir = new Map();
    m.isles.forEach((i) => { const walks = waysAt(m, i); dir.set(i.code, walks[0]); plan({ r: i.r, kind: i.kind, st, seed: m.key + i.code, walks }).solid.forEach(([x, z, r]) => solid.push([i.x + x, i.z + z, r])); });
    return { g: groundOf(m, solid, 18, BACK), stop: (i) => [i.x + Math.sin(dir.get(i.code)) * 92, i.z + Math.cos(dir.get(i.code)) * 92] };
}
/** Walk the way the page does: to 26 of each point, 8 of the last. It must never get caught on the way. */
function go(g, p, l, step, why) {
    for (let i = 0; i < l.length; i++) for (let k = 0; ; k++) {
        const dx = l[i][0] - p.x, dz = l[i][1] - p.z, d = Math.hypot(dx, dz); if (d < 26 || (i === l.length - 1 && d < 8)) break; assert.ok(k < 2000, why); const x0 = p.x, z0 = p.z, s = Math.min(step, d);
        g.slide(p, (dx / d) * s, (dz / d) * s); assert.ok(g.snap(p.x, p.z).d < 0.5, why + ": on land"); assert.ok(Math.hypot(p.x - x0, p.z - z0) >= s * 0.12, why + ": caught at " + p.x.toFixed() + ", " + p.z.toFixed());
    }
}
let routes = 0;
for (const [cls] of MAPS.slice(0, 2)) if (!process.argv[2] || process.argv[2] === cls) for (const st of STATES) {
    const m = mapFor(cls), { g, stop } = landOf(m, st), home = [0, -290], door = [GANG.x - 8, GANG.z], all = st === "developing";
    for (const i of m.isles) {
        const p = { x: home[0], z: home[1] }; go(g, p, g.way(p.x, p.z, i.code, stop(i)), 9, cls + " " + st + " to " + i.code); assert.equal(g.near(p.x, p.z).code, i.code); routes++;
        const at = { ...p }; go(g, p, g.way(p.x, p.z, "home", home), 30, cls + " " + st + " home from " + i.code); routes++;
        if (all) for (const j of m.isles) if (j !== i) { const q = { ...at }; go(g, q, g.way(q.x, q.z, j.code, stop(j)), 9, cls + " " + i.code + " to " + j.code); routes++; }
    }
    {   // the landing: from the lighthouse's door to the ferry and back, from the ferry to every fifth island and back, and off the ferry, straight on to the lighthouse
        const p = { x: 0, z: -290 }, back = (why) => { go(g, p, g.way(p.x, p.z, "@ferry", door), 9, cls + " " + why); assert.ok(Math.hypot(p.x - GANG.x, p.z - GANG.z) < NEAR - 40, why + ": at the gangway " + JSON.stringify(p)); }; back(st + " to the ferry");
        for (const i of m.isles.filter((_, k) => k % 5 === 0)) { go(g, p, g.way(p.x, p.z, i.code, stop(i)), 9, cls + " the ferry to " + i.code); back(i.code + " to the ferry"); routes += 2; } go(g, p, g.way(p.x, p.z, "home", home), 9, cls + " the ferry to the lighthouse");
        for (const q of [ASHORE, OUTSIDE]) { assert.ok(g.snap(q.x, q.z).d === 0, "stands on the boards"); const k = { x: q.x, z: q.z }; go(g, k, g.way(k.x, k.z, "home", home), 9, cls + " from " + q.z); } routes += 4;
        const k = { x: 0, z: -900 }; g.slide(k, 400, 0); assert.ok(k.x < STAGE.half, "nobody walks off into the ferry or the water"); g.slide(k, 0, -400); assert.ok(k.z > STAGE.z1, "nor off the end");
    }
    // pushed about at random: always on land, never inside something
    let s = 7; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647, q = { x: 0, z: -300 }; for (let k = 0; k < 600; k++) { const t = rand() * 6.283; for (let j = 0; j < 4; j++) g.slide(q, Math.sin(t) * 30, Math.cos(t) * 30); assert.ok(isFinite(q.x) && isFinite(q.z) && g.snap(q.x, q.z).d < 0.5); assert.ok(Math.hypot(q.x, q.z) > 180, "not inside the lighthouse"); }
}
ok(routes + " walks, home to every island and back and between any two, and to the ferry, round the trees and lamps, and none gets caught or leaves the land");
console.log("path map: " + n + " checks passed");
