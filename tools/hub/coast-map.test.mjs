/* The way from the Arcade hall to the lighthouse (js/coastMap.js, QUEUE 347): you can always walk it, never into the water, and only your class's islands are out there.
   Run: node tools/hub/coast-map.test.mjs */
import assert from "node:assert/strict";
import * as C from "../../js/coastMap.js"; import { lighthouse } from "../../js/pathIsles.js"; import { stop, layout, STOPS, ROOMS } from "../../js/hallStops.js"; import { mapFor, HOME_R } from "../../js/pathMap.js";
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok  " + name); }, CLASSES = ["7th", "8th", "8th-acc"];
const landOf = (cls) => { const a = C.around(cls), home = lighthouse(HOME_R, [...a.cats.map((c) => ({ ...c, lit: 0 })), { yaw: 0, tint: "#F2B33D", lit: 1 }]); return { a, L: C.shore([...home.solid, ...C.LANTERNS.map((q) => [q.x, q.z, 8]), [60, -206, 15], [-60, -206, 15]]) }; };

/** How far a point is past the line you can't cross (0: it is inside it). */
const past = (L, o) => { if (L.open(o.x, o.z)) return 0; for (let r = 0.5; r < 60; r += 0.5) for (let k = 0; k < 24; k++) if (L.open(o.x + r * Math.cos(k * Math.PI / 12), o.z + r * Math.sin(k * Math.PI / 12))) return r; return 60; };

t("the two maps turn into each other", () => { for (const [x, z] of [[-324, 364], [-1000, 500], [-1824, 100]]) { const [a, b] = C.sea(x, z), [c, d] = C.hall(a, b); assert.ok(Math.abs(c - x) + Math.abs(d - z) < 1e-9); } const [a, b] = C.sea(C.WALL, stop("coast").z); assert.deepEqual([a, b].map(Math.round), [0, -C.LONG]); });
t("from the door to the lighthouse and back, every step is on the boards or the island, and it never jumps", () => {
    for (const cls of CLASSES) {
        const { L } = landOf(cls), door = [C.WALL - 92, stop("coast").z], light = stop("light"), at = [light.x + light.at, light.z];
        for (const [p, q] of [[door, at], [at, door], [door, C.hall(40, 300)], [C.hall(-250, 60), door]]) { const w = L.way(...L_(L, p), ...L_(L, q)); let was = null, off = 0, far = 0; for (let i = 0; i <= 500; i++) { const o = {}; w.at(i / 500, o); off = Math.max(off, past(L, o)); if (was) far = Math.max(far, Math.hypot(o.x - was.x, o.z - was.z)); was = o; } assert.ok(off <= 3, cls + ": " + off + " past the edge line, which itself stays " + C.BY + " in from the water"); assert.ok(far < 12, cls + " " + far); assert.ok(w.len < 2300); }
        const straight = L.way(...L_(L, door), ...L_(L, at)); assert.ok(straight.len > 1000 && straight.len < 1400, "no long way round: " + straight.len);
    }
    function L_(L, [x, z]) { const p = L.stand(x, z); return [p.x, p.z]; }
});
t("wherever they are put, they stand on something, and walking into the edge keeps them on it", () => {
    const { L } = landOf("8th"); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 600; k++) { const p = L.stand(-324 - rnd() * 2300, 364 + (rnd() - 0.5) * 1400); assert.ok(L.open(p.x, p.z), JSON.stringify(p)); for (let i = 0; i < 30; i++) L.slide(p, (rnd() - 0.5) * 24, (rnd() - 0.5) * 24); assert.ok(Number.isFinite(p.x + p.z)); assert.ok(L.open(p.x, p.z, 1) || L.open(L.stand(p.x, p.z).x, L.stand(p.x, p.z).z)); assert.ok(p.x <= C.WALL - C.BY + 0.01, "never back through the wall"); }
});
t("the arches stand over the way, a few steps apart, and their posts beside it, not on it", () => { assert.ok(C.ARCHES.length >= 5); for (const q of C.LANTERNS) { const d = Math.min(...C.LINE.map(([x, z]) => Math.hypot(x - q.x, z - q.z))); assert.ok(d > C.WALK2, "in the way: " + d); } C.ARCHES.reduce((a, b) => { assert.ok(b.s - a.s > 100); return b; }); for (const a of C.ARCHES) assert.ok(Math.min(...C.LINE.map(([x, z]) => Math.hypot(x - a.x, z - a.z))) < 14, "over the way"); assert.equal(C.LANTERNS.length, C.ARCHES.length * 2); });
t("the hall and the Wardrobe stand on their island, so does the square in front of the door, and the landing is where its beach meets the water", () => {
    for (const [X, Z] of [C.HALLBOX, C.WARDBOX]) for (const x of [X[0], (X[0] + X[1]) / 2, X[1]]) for (const z of [Z[0], Z[1]]) assert.ok(C.landD(x, z) < -90, "under a building: " + [x, z, C.landD(x, z)]);
    for (let k = 0; k < 24; k++) { const a = (k * Math.PI) / 12, x = C.PLAZA.x + (C.PLAZA.r - 18) * Math.sin(a), z = C.PLAZA.z - (C.PLAZA.r - 18) * Math.cos(a); if (z >= C.BY - C.LONG) assert.ok(C.heightAt(C.landD(x, z)) > -8, "the square is level: " + [x, z]); }
    assert.ok(C.landD(C.PIER.x, C.PIER.z + C.PIER.r) > 10 && C.landD(C.PIER.x, C.PIER.z - C.PIER.r) < -40, "half on the beach, half over the water"); assert.ok(C.heightAt(C.landD(C.REST.x, C.REST.z)) < -100 && C.landD(0, -440) > 300, "the lookout and the lighthouse are out on the water");
    for (const cls of CLASSES) for (const i of C.around(cls).isles) assert.ok(C.landD(i.x, i.z) > i.r + 60, i.code + " runs into the Arcade's island"); assert.equal(C.heightAt(-200), 0); assert.ok(C.heightAt(0) > -46 && C.heightAt(30) < -46, "the water meets the beach a little way past the shore line");
});
t("each class sees its own skills, every island once, none of them on the way or behind the hall's wall", () => {
    for (const cls of CLASSES) { const a = C.around(cls), all = mapFor(cls).isles.map((i) => i.code), here = a.isles.map((i) => i.code); assert.equal(new Set(here).size, here.length); assert.ok(here.every((c) => all.includes(c))); assert.ok(here.length >= all.length * 0.6, cls + ": " + here.length + " of " + all.length); for (const i of a.isles) { assert.ok(i.z - i.r > -C.LONG, i.code + " is through the wall"); for (const [x, z] of C.LINE) assert.ok(Math.hypot(x - i.x, z - i.z) > i.r + 120, i.code + " is on the way"); } for (const w of a.walks) assert.ok(here.includes(w.from) && here.includes(w.to)); assert.equal(a.isles.filter((i) => i.near).length, 8); }
    assert.equal(C.around("alg1"), null); assert.equal(C.around(""), null);
});
t("the door stands in the hall only when there is a My Path, and nothing else is in its way", () => {
    layout({ depth: true, class: true, duel: true, work: true, path: true, stats: true, ward: true, coast: true }); assert.ok(STOPS.some((s) => s.id === "coast")); const d = stop("coast"); for (const s of STOPS) if (s !== d) assert.ok(Math.hypot(s.x - d.x, s.z - d.z) > 150, s.id); assert.deepEqual(ROOMS.coast.stops.map((s) => s.id), ["light", "inland"]);
    layout({ depth: true, class: true, duel: true, work: true, path: true, stats: true, ward: true }); assert.ok(!STOPS.some((s) => s.id === "coast"));
});
console.log(n + " of " + n + " pass");
