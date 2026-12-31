/* Harbor Park by itself (Dec 26, QUEUE 400; js/parkWalk.js, js/parkPlaces.js): a student whose class has only the park can reach every place in it, and no step takes them to the square, the town or the water.
   Run: node tools/hub/park-alone.test.mjs */
import assert from "node:assert/strict";
import { parkFloor, PARK } from "../../js/parkWalk.js"; import { SHUT_Z } from "../../js/parkWorld.js"; import * as M from "../../js/townMap.js"; import { ARENA, BOWL, RIDGE, PLAY } from "../../js/parkMap.js";
import { PLACES, VIEW, INSET, lay } from "../../js/parkPlaces.js";
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok  " + name); }, F = parkFloor(), S = PARK.start;

t("they start on their feet, looking at the park", () => { assert.ok(F.ok(S.x, S.z)); const [x, z] = M.toTown(S.x, S.z); assert.ok(z < SHUT_Z, "past the lanes"); assert.ok(Math.hypot(x - 81, z + 1490) < 1); });

/* every spot a student can get to, found by walking: from the start, a step at a time in eight ways, the way the page moves them */
const STEP = 22, seen = new Map(), key = (x, z) => Math.round(x / STEP) + "," + Math.round(z / STEP), at = [{ x: S.x, z: S.z }]; seen.set(key(S.x, S.z), at[0]);
for (let i = 0; i < at.length; i++) for (let a = 0; a < 8; a++) { const p = { x: at[i].x, z: at[i].z }, q = F.slide(p, Math.cos((a * Math.PI) / 4) * STEP, Math.sin((a * Math.PI) / 4) * STEP) || p, k = key(q.x, q.z); if (seen.has(k) || !F.ok(q.x, q.z)) continue; const c = { x: q.x, z: q.z }; seen.set(k, c); at.push(c); }
const spots = [...seen.values()].map((p) => M.toTown(p.x, p.z));

t("nowhere they can walk is the square, the town or a doorway of another building (" + spots.length + " spots)", () => {
    assert.ok(spots.length > 3000); const south = Math.max(...spots.filter(([x]) => Math.abs(x) < 756).map(([, z]) => z)), side = Math.max(...spots.map(([, z]) => z)); assert.ok(south < SHUT_Z + 1, "down a lane as far as " + Math.round(south) + ", and they are shut at " + SHUT_Z); assert.ok(side < M.ARCADEBOX.z0 + 20, "past the end of the fields at the sides: " + Math.round(side));   // the ball field and the track lie beside the lobby, behind their fences, and end at the Arcade's back wall
    for (const b of [M.ARCADEBOX, M.BAYBOX, M.WARDBOX, M.LOBBYBOX]) for (const [x, z] of spots) assert.ok(!(x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1), "inside a building at " + [Math.round(x), Math.round(z)]);
});
t("nor the water: the island, the three stadiums' islands or the bridges to them", () => { for (const [x, z] of spots) assert.ok(M.shoreD(x, z) < 6 || (x > ARENA.span.x0 - 20 && x < ARENA.span.x1 + 20 && Math.abs(z - ARENA.span.z) < ARENA.span.w + 12) || (x > BOWL.span.x0 - 20 && x < BOWL.span.x1 + 20 && Math.abs(z - BOWL.span.z) < BOWL.span.w + 12) || (z > RIDGE.span.z0 - 20 && z < RIDGE.span.z1 + 20 && Math.abs(x - RIDGE.span.x) < RIDGE.span.w + 12), "off the land at " + [Math.round(x), Math.round(z)]); });
t("every place to play is reached, the three stadiums over their bridges too", () => { assert.equal(PARK.places.length, PLAY.length); for (const p of PARK.places) { const d = Math.min(...[...seen.values()].map((q) => Math.hypot(q.x - p.at.x, q.z - p.at.z))); assert.ok(d < 45, p.t + " is " + Math.round(d) + " away from the nearest spot"); const w = F.way(S.x, S.z, p.at.x, p.at.z); assert.ok(w.length > 0); for (const [x, z] of w) { const q = M.toTown(x, z); assert.ok(Math.abs(q[0]) > 756 || q[1] < SHUT_Z, "the way to " + p.t + " goes out by the lanes"); } } });
t("no place in it leads out: they are all games", () => { assert.ok(PARK.places.every((p) => p.kind === "game")); assert.deepEqual(PARK.gates, []); assert.equal(PARK.ride, null); });
t("the map shows every place, no two numbers hide each other, and each stadium's number is on its own island", () => { const W = VIEW[2]; for (const p of PLACES) { assert.ok(p.dot[0] > VIEW[0] + 100 && p.dot[0] < VIEW[0] + W - 100 && p.dot[1] > VIEW[1] + 100 && p.dot[1] < VIEW[1] + VIEW[3] - 100, p.t + " is off the map"); for (const q of PLACES) assert.ok(q === p || Math.hypot(p.dot[0] - q.dot[0], p.dot[1] - q.dot[1]) > W * 0.036, p.t + " lies on " + q.t); } const at = (id, i = 0) => PLACES.find((p) => p.id === id).dot[i]; assert.ok(at("kick") < INSET.west[0] && at("hoops") > INSET.east[0] && at("snap", 1) < INSET.north[1]); assert.deepEqual(lay(0, -1500), [0, -1500]); });
console.log(n + " checks passed");
