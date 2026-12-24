/* The town's harbor (js/harbor.js): the dock, the kiosk, the gangway to the ferry, and the chain on a day it isn't running.
   Run: node tools/hub/harbor/harbor.test.mjs */
import assert from "node:assert/strict"; import fs from "node:fs"; import { createHash } from "node:crypto";
import * as H from "../../../js/harbor.js"; import { floor, toHall, toTown } from "../../../js/townMap.js"; import { DOCK, BERTH, SEA, BOOTH, LANDED } from "../../../js/harborPlan.js";
const FORBID = ["a5ef1425f7b6", "3e5ef6ea4dce", "9d2647427fec", "546f0faad392", "a60355c3e6d7", "0eb38cad169b", "85df38705927"];
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok  " + name); }, SRC = fs.readFileSync(new URL("../../../js/harbor.js", import.meta.url), "utf8");
const tris = (g) => (g ? g.i.length / 3 : 0), box = (g) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < g.p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], g.p[i]); hi[i % 3] = Math.max(hi[i % 3], g.p[i]); } return { lo, hi }; };
/** A stand-in for the canvas a sign is painted on: it keeps the words. */
const paper = (words) => new Proxy({ measureText: (s) => ({ width: s.length * 10 }), fillText: (s) => words.push(s), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
/** A stand-in for js/hallKit.js sheet(): every picture in its own place. */
function sheet(S = 1536) { const jobs = []; let x = 4, y = 4, row = 0, area = 0, low = 0; return { put(w, h, draw) { if (x + w + 4 > S) { x = 4; y += row + 8; row = 0; } assert.ok(y + h + 4 <= S, "no room"); const r = { u0: x / S, u1: (x + w) / S, v1: 1 - y / S, v0: 1 - (y + h) / S }; jobs.push([w, h, draw]); x += w + 8; row = Math.max(row, h); area += w * h; low = y + h; return r; }, jobs, info: () => ({ area, low }) }; }
const ALL = [0, 1, 2].map((k) => H.harborShapes(k)), parts = (g) => ({ solid: g.solid, fine: g.fine, lamp: g.lamp, faces: g.faces, flags: g.flags, ramp: g.open.solid, ropes: g.lines.solid, chain: g.shut.solid, board: g.shut.faces });
/** Everywhere a student can walk to from the town, a few steps at a time. */
function reach(running, me = 14) { const seen = new Set(), next = [[0, Math.round(DOCK.z0 / 4) * 4]], key = (x, z) => x + "," + z; seen.add(key(...next[0])); while (next.length) { const [x, z] = next.pop(); for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) { const k = key(x + a, z + b); if (!seen.has(k) && H.open(x + a, z + b, running, me)) { seen.add(k); next.push([x + a, z + b]); } } } return [...seen].map((k) => k.split(",").map(Number)); }

t("the signs say what they should, in plain English, and nothing else has words on it", () => {
    const s = sheet(), words = []; H.signsOn(s); s.jobs.forEach(([w, h, draw]) => draw(paper(words), w, h));
    assert.deepEqual([...new Set(words)].sort(), ["Ferry to My Path", "Main Lobby", "Not running today", "To My Path"]); assert.ok(s.info().area < 1500 * 900, "room on the sheet: " + s.info().area); assert.ok(s.info().low < 900);
});
t("the way out is read from the town, the way home from the dock's end", () => {
    const uv = Object.fromEntries(["out", "home", "kiosk", "off", "inside", "wall", "chart"].map((k, i) => [k, { u0: i, u1: i + 0.9, v0: 0, v1: 1 }])), g = H.harborShapes(2, uv).faces, seen = {}; for (let i = 0; i < g.p.length / 3; i++) { const u = Math.floor(g.t[i * 2] + 1e-6); if (u < 2) (seen[u] = seen[u] || []).push(Math.sign(g.n[i * 3 + 2])); }
    assert.ok(seen[0].length === 4 && seen[0].every((q) => q === -1), "To My Path faces the town"); assert.ok(seen[1].length === 4 && seen[1].every((q) => q === 1), "Main Lobby faces the sea");
    // no sign is a mirror image: seen from its front, its picture's left is on the left
    for (let q = 0; q < g.p.length / 12; q++) { const P = (k) => [0, 1, 2].map((j) => g.p[(q * 4 + k) * 3 + j]), U = (k) => [g.t[(q * 4 + k) * 2], g.t[(q * 4 + k) * 2 + 1]], [a, b, c] = [P(0), P(1), P(2)], e = b.map((v, j) => v - a[j]), f = c.map((v, j) => v - a[j]), N = [0, 1, 2].map((j) => g.n[q * 12 + j]), turn = N[0] * (e[1] * f[2] - e[2] * f[1]) + N[1] * (e[2] * f[0] - e[0] * f[2]) + N[2] * (e[0] * f[1] - e[1] * f[0]), [ua, ub, uc] = [U(0), U(1), U(2)], turn2 = (ub[0] - ua[0]) * (uc[1] - ua[1]) - (ub[1] - ua[1]) * (uc[0] - ua[0]); assert.ok(turn * turn2 > 0, "picture " + q + " is mirrored"); }
});
t("the dock and the kiosk's deck are inside onDock, the water beside them is not", () => {
    for (const [x, z] of [[0, 742], [0, 1179], [61, 900], [-61, 1100], [BOOTH.x, BOOTH.z], [-157, 838], [-157, 934]]) assert.ok(H.onDock(x, z), [x, z].join()); for (const [x, z] of [[0, 700], [0, 1240], [92, 900], [-92, 1100], [-200, 886], [-100, 800], [BERTH.x, BERTH.z]]) assert.ok(!H.onDock(x, z), [x, z].join()); assert.ok(H.onDock(92, 900, 40) && H.onDock(-200, 886, 45));
    for (const run of [true, false]) for (const [x, z] of reach(run)) assert.ok(H.onDock(x, z), "off the boards: " + [x, z]);
});
t("a student walks from the town to the gangway when the ferry runs, and only as far as the chain when it doesn't", () => {
    const go = reach(true), no = reach(false), near = (list) => list.some(([x, z]) => Math.hypot(x - H.BOARD.x, z - H.BOARD.z) < 6); assert.ok(near(go), "the gangway can't be reached"); assert.ok(H.open(H.BOARD.x, H.BOARD.z, true)); assert.ok(!H.open(H.BOARD.x, H.BOARD.z, false)); assert.ok(!near(no));
    const far = Math.max(...no.map((p) => p[1])); assert.ok(far < H.CHAIN.z - 14, "through the chain: " + far); assert.ok(far > H.CHAIN.z - 60, "stopped too early to read the board: " + far); assert.ok(!no.some(([x, z]) => Math.hypot(x - H.BOARD.x, z - H.BOARD.z) < H.BOARD.r + 14), "could board from behind the chain");
    // the way between the arches is wide enough for two
    for (const w of [H.walls(true)]) { const posts = w.solids.filter(([, z]) => z === H.CHAIN.z).map(([x, , r]) => [x, r]); assert.equal(posts.length, 2); assert.ok(Math.abs(posts[0][0] - posts[1][0]) - posts[0][1] - posts[1][1] > 80); }
});
t("the kiosk can be walked up to and not into, and faces whoever comes out along the dock", () => {
    for (const run of [true, false]) { const all = reach(run); assert.ok(all.some(([x, z]) => Math.hypot(x - H.KIOSK.at.x, z - H.KIOSK.at.z) < 14), "can't get to its window"); assert.ok(all.every(([x, z]) => Math.hypot(x - H.KIOSK.x, z - H.KIOSK.z) >= 40)); }
    const to = Math.atan2(0 - H.KIOSK.x, DOCK.gate - H.KIOSK.z), d = Math.atan2(Math.sin(to - H.KIOSK.yaw), Math.cos(to - H.KIOSK.yaw)); assert.ok(Math.abs(d) < 0.4, "turned away by " + d);
});
t("the town's own floor, told about the harbor, stops at the chain too and lets you stand where you step ashore", () => {
    const go = floor(H.blocks(true)), no = floor(H.blocks(false)), hall = (x, z) => toHall(x, z); { const [x, z] = hall(LANDED.x, LANDED.z); assert.ok(go.open(x, z)); }
    for (const x of [-30, 0, 30]) { const [a, b] = hall(x, 980), p = { x: a, z: b }, q = { x: a, z: b }, far = hall(x, 1150); no.slide(p, far[0] - a, far[1] - b); go.slide(q, far[0] - a, far[1] - b); const back = (v) => toTown(v.x, v.z)[1]; assert.ok(back(p) < H.CHAIN.z - 14 && back(p) > H.CHAIN.z - 60, "stopped at " + back(p)); assert.ok(back(q) > BERTH.z, "held up at " + back(q)); }
});
t("the gangway goes from the dock's edge down onto the ferry's deck, through the gate in its rail", () => {
    const deck = SEA + 30, side = BERTH.x - 44; assert.ok(H.GANG.x0 <= DOCK.w && H.GANG.y0 > 0 && H.GANG.y0 < 3); assert.ok(H.GANG.x1 > side + 8 && H.GANG.x1 < BERTH.x, "its foot is on the deck"); assert.ok(H.GANG.y1 > deck && H.GANG.y1 < deck + 3); assert.equal(H.GANG.z, BERTH.z); assert.ok(H.GANG.half + 3 <= 18);
    for (const g of ALL) { const p = g.open.solid.p; for (let i = 0; i < p.length; i += 3) if (p[i] > side - 3 && p[i + 1] > deck + 24 && Math.abs(p[i + 2] - BERTH.z) < 28) assert.ok(Math.abs(p[i + 2] - BERTH.z) < 18.2, "through the rail beside the gate: " + p[i + 2]); }
});
t("nothing that stands on the dock reaches into the ferry", () => { for (const g of ALL) for (const k of ["solid", "fine", "lamp"]) { const p = g[k].p; for (let i = 0; i < p.length; i += 3) if (p[i + 2] > BERTH.z - 150 && p[i + 1] < 60) assert.ok(p[i] < BERTH.x - 44, k + " at " + [p[i], p[i + 1], p[i + 2]].map(Math.round)); } });
t("the chain, its board and the kiosk's shutter are only there when it isn't running; the lines both ways", () => {
    for (const g of ALL) { const a = box(g.shut.solid), b = box(g.open.solid); assert.ok(a.lo[2] < BOOTH.z + 40 && a.hi[2] >= H.CHAIN.z); assert.ok(b.lo[2] > H.CHAIN.z, "the gangway is past the chain"); const c = box(g.lines.solid); assert.ok(c.lo[2] > BERTH.z - 126 && c.hi[0] > BERTH.x - 40 && c.lo[0] < DOCK.w, "the lines go from the dock to the ferry"); assert.equal(tris(g.shut.faces), 6); let over = 0; const p = g.shut.solid.p; for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i + 2] - H.CHAIN.z) < 5) over = Math.max(over, Math.abs(p[i])); assert.ok(over > 45, "the chain goes all the way across"); }
});
t("not too much to draw: about 48,000 triangles on High, 31,500 on Medium, 16,500 on Low", () => { ALL.forEach((g, k) => { const all = [g.solid, g.lines.solid, g.fine, g.lamp, g.faces, g.flags].reduce((s, q) => s + tris(q), 0), more = Math.max(tris(g.open.solid), tris(g.shut.solid) + tris(g.shut.faces)); console.log("      " + ["High", "Medium", "Low"][k] + ": " + (all + more)); assert.ok(all + more <= [48500, 31500, 16500][k], k + ": " + (all + more)); }); });
t("no broken numbers, every point knows its material, and the water is told about every post", () => {
    for (const g of ALL) { for (const [k, q] of Object.entries(parts(g))) { for (const a of ["p", "n", "c", "t"]) assert.ok(q[a].every(Number.isFinite), k + "." + a); const v = q.p.length / 3; assert.ok(q.i.every((i) => i < v), k); if (["solid", "fine", "ramp", "ropes", "chain"].includes(k)) assert.ok(q.k.length === v * 4 && q.k.every(Number.isFinite), k + " has no material"); } for (const s of g.foam) assert.ok(s.p.every(Number.isFinite)); assert.ok(g.foam.filter((s) => box(s).lo[1] < SEA && box(s).hi[1] > SEA).length >= 19); for (const l of g.lights) assert.ok(l.length === 4 && l.every(Number.isFinite)); for (const s of g.shines) assert.ok(s.length === 6 && s[4].length === 3); }
});
t("making it leaves the shapes' detail as it was, and comes out the same every time", () => { const a = H.harborShapes(1), b = H.harborShapes(1); assert.equal(a.solid.p.length, b.solid.p.length); assert.ok(a.solid.p.every((v, i) => v === b.solid.p[i])); });
t("no names of people or places in the file", () => {   // kept as fingerprints, so this file doesn't name them either
    const no = new Set(FORBID), print = (w) => createHash("sha256").update("harbor:" + w).digest("hex").slice(0, 12); for (const src of [SRC, fs.readFileSync(new URL(import.meta.url), "utf8")]) for (const w of new Set(src.toLowerCase().match(/[a-z]{4,}/g))) assert.ok(!no.has(print(w)), "a name is in the file"); assert.ok(!/\p{Extended_Pictographic}/u.test(SRC));
});
console.log(n + " of " + n + " pass");
