// Plays every jump of the Crow's Nest course with the game's own movement (js/mastCourse.js) and writes js/mastRoute.js:
// the fewest jumps to each deck, and the route the classmates' characters follow. node tools/arena/mast-solve.mjs [--write]
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";
import * as C from "../../js/mastCourse.js";
const here = path.dirname(fileURLToPath(import.meta.url)), Q = C.COURSE, DT = 1 / 60;
/** From block b at x: every way a student might leave it. Returns [{ to, x, cost, air:[jump-again time], path, gems }]. */
function leave(b, x, t0, each) {
    const spring = b.k === "b";
    for (const d of [-1, 0, 1]) for (const run of spring || !d ? [0] : [0, 1]) for (const jump of spring ? [0] : [0, 1]) for (const hold of jump ? [0.07, 9] : [9]) for (const again of [0, 0.24, 0.42, 0.68]) for (const rel of d ? [9, 0.3, 0.5, 0.8] : [9]) {
        if (!jump && !spring && (!d || again)) continue;
        const wayOut = (a, t, d2, from) => {   // run it to the next landing
            const pts = [], gems = new Set(); let wind = false;
            for (let k = 0; k < 330; k++, t += DT) {
                const s = k * DT + from, dir = d2 != null ? d2 : s < rel ? d : 0; const e = C.step(a, { x: dir, jump: (jump && s < DT / 2) || (again > 0 && Math.abs(s - again) < DT / 2), hold: s < hold || s >= again, can: true }, t, Q, null, DT);
                if (k % 3 === 0) pts.push([a.x, a.y]); Q.pearls.forEach((g) => { if (Math.hypot(g.x - a.x, g.y - a.y - 0.8) < 1) gems.add(g.i); });
                if (/H/.test(e)) return null; if (/L|B/.test(e)) return { to: /B/.test(e) ? a.hit : a.on, x: a.x, pts, gems, t: s, wind };
                if (!wind && Q.winds.some((q) => a.x > q.x && a.x < q.x + q.w && a.y > q.y && a.y < q.y + q.h)) wind = true;
                if (wind && d2 == null && s >= rel) return { branch: true, a: JSON.parse(JSON.stringify(a)), t, s, pts };
            }
            return null;
        };
        const p = C.placeAt(b, t0), a = C.climber(x + p[0], p[1], b.i); if (run) a.vx = d * C.MOVE.run; if (spring) { a.on = -1; a.vy = C.MOVE.bounce; a.jumped = true; }
        let r = wayOut(a, t0, null, 0); const cost = jump + (again ? 1 : 0), send = (r, pts) => { if (r && !r.branch) each({ to: r.to, x: r.x, cost, gems: r.gems, path: pts.concat(r.pts), again, t: r.t }); };
        if (r && r.branch) { for (const wait of [0.2, 0.6, 1, 1.4, 1.8]) for (const d2 of [-1, 1]) { const a2 = JSON.parse(JSON.stringify(r.a)); let t = r.t, ok = true; const pts = r.pts.slice(); for (let k = 0; k < wait / DT && ok; k++, t += DT) { const e = C.step(a2, { x: 0, hold: true, can: true }, t, Q, null, DT); if (k % 3 === 0) pts.push([a2.x, a2.y]); if (/L|B|H/.test(e)) ok = false; } if (ok) send(wayOut(a2, t, d2, r.s + wait), pts); } } else send(r, []);
    }
}
const edges = new Map(), gemBy = new Map(), tries = new Map();
/** Every jump of one level (one worker each, so the levels run side by side). */
function level(z) {
    const edges = new Map(), gems = new Map(), tries = new Map(), mine = Q.blocks.filter((b) => b.z === z), T0 = mine.some((b) => /[mk]/.test(b.k)) ? [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.9] : [0];
    for (const b of mine) for (let x = 0.3; x < b.w; x += b.k === "f" ? 1.5 : 0.7) for (const t0 of T0) {
        if (b.k === "k" && (!C.thereAt(b, t0) || C.blinkLeft(b, t0) < 0.35)) continue; const seen = new Set(), n = tries.get(b.i) || [0, 0]; n[0]++; tries.set(b.i, n);
        leave(b, x, t0, (r) => { n[1]++; const k = b.i + ">" + r.to, e = edges.get(k) || { a: b.i, b: r.to, n: 0, cost: 9, best: null, spots: 0 }; e.n++; if (!seen.has(k)) { seen.add(k); e.spots++; } if (r.cost < e.cost || (r.cost === e.cost && r.path.length < e.best.length)) { e.cost = r.cost; e.best = r.path; } edges.set(k, e); r.gems.forEach((g) => { const m = gems.get(g) || new Map(); m.set(b.i, (m.get(b.i) || 0) + 1); gems.set(g, m); }); });
    }
    return { edges, gems, tries };
}
if (!isMainThread) { parentPort.postMessage(level(workerData)); process.exit(0); }
{ const todo = Q.levels.map((_, z) => z), one = async () => { while (todo.length) { const z = todo.shift(), r = await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: z }); w.once("message", ok); w.once("error", no); }); r.edges.forEach((v, k) => edges.set(k, v)); r.gems.forEach((v, k) => gemBy.set(k, v)); r.tries.forEach((v, k) => tries.set(k, v)); } }; await Promise.all([1, 2, 3, 4].map(one)); }
/** Shortest way between floors. w(e): what a hop costs. */
function way(from, to, w) {
    const D = new Map([[from, 0]]), P = new Map(), todo = new Set([from]); while (todo.size) { const u = [...todo].sort((a, b) => D.get(a) - D.get(b))[0]; todo.delete(u); if (u === to) break; edges.forEach((e) => { if (e.a !== u || Q.blocks[e.b].y < Q.blocks[from].y) return; const d = D.get(u) + w(e); if (d < (D.get(e.b) ?? 1e9) - 1e-9) { D.set(e.b, d); P.set(e.b, e); todo.add(e.b); } }); }
    if (!D.has(to)) return null; const out = []; for (let v = to; v !== from; v = P.get(v).a) out.unshift(P.get(v)); return out;
}
const floors = Q.blocks.filter((b) => b.k === "f").map((b) => b.i), need = [0], route = []; let bad = 0;
for (let z = 0; z + 1 < floors.length; z++) {
    const few = way(floors[z], floors[z + 1], (e) => e.cost), easy = way(floors[z], floors[z + 1], (e) => 1 + e.cost * 0.6 + 0.05 / Math.max(0.002, e.n / tries.get(e.a)[1])); if (!few || !easy) { console.log("LEVEL", z + 1, "CAN'T BE CLIMBED"); bad++; need.push(NaN); continue; }
    const n = few.reduce((s, e) => s + e.cost, 0); need.push(need[z] + n); console.log("\n" + Q.levels[z].n + ": fewest jumps " + n + ", easiest way " + easy.reduce((s, e) => s + e.cost, 0));
    easy.forEach((e) => { const s = e.spots / tries.get(e.a)[0], n = e.n / tries.get(e.a)[1]; console.log("  " + Q.blocks[e.a].k + e.a + " > " + Q.blocks[e.b].k + e.b + "  jumps " + e.cost + "  from " + Math.round(s * 100) + "% of spots, " + (n * 100).toFixed(1) + "% of ways" + (n < 0.02 ? "   <- HARD" : "")); route.push(e); });
    const seen = new Set(easy.map((e) => e.b)), can = new Set([floors[z]]); let grew = true; while (grew) { grew = false; edges.forEach((e) => { if (can.has(e.a) && !can.has(e.b) && Q.blocks[e.b].z === z) { can.add(e.b); grew = true; } }); }
    Q.blocks.filter((b) => b.z === z && b.k !== "f").forEach((b) => { if (!can.has(b.i)) { console.log("  block " + b.k + b.i + " can't be reached"); bad++; } });
    Q.pearls.filter((g) => g.z === z).forEach((g) => { const m = gemBy.get(g.i), n = m ? [...m].filter(([b]) => can.has(b)).reduce((s, x) => s + x[1], 0) : 0; console.log("  pearl " + g.i + ": " + (n ? n + " ways" : "CAN'T BE REACHED")); if (!n) bad++; });
}
if (process.argv.includes("--write") && !bad) {
    fs.writeFileSync(path.join(here, "../../js/mastRoute.js"), "/* Anchor Board — Crow's Nest: worked out from the course by tools/arena/mast-solve.mjs. NEED: the fewest jumps it takes to reach each deck, from the bottom. ROUTE: the easiest way up, block by block (js/mastCourse.js numbers them), which the classmates' characters follow. */\nexport const NEED = " + JSON.stringify(need) + ";\nexport const ROUTE = " + JSON.stringify([0].concat(route.map((e) => e.b))) + ";\n");
    console.log("\nwrote js/mastRoute.js", route.length, "hops");
}
process.exit(bad ? 1 : 0);
