/* How the races of kart country come out (QUEUE 395): node tools/hub/kart/balance.mjs [races each = 8] [road] [level]. For every loop and level: how far apart the five rivals finish, where four made-up students come in
   (new: first time; some: a few races; good: practised; keen: many hours), passes and changes of the lead in a race, walls and rescues of a rival in a race. Then whether the four karts are equally fast. */
import { race, LOOPS, DT, TUNE } from "./race-sim.mjs";
import { BODIES } from "../../../js/kartGarage.js?v=1";
const n = +process.argv[2] || 8, avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1), mid = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], f = (x, d = 1) => (x || 0).toFixed(d), col = (a, w) => a.map((x, i) => String(x).padEnd(w[i])).join("");
const W = [8, 6, 24, 8, 40, 8, 7, 9, 8, 8, 6], count = {}; console.log(col(["loop", "level", "rivals: first mid last", "spread", "place of new / some / good / keen", "passes", "leads", "walls", "rescues", "off s", "ms"], W));
for (const road of LOOPS) if (!process.argv[3] || process.argv[3] === road) for (const level of [0, 1, 2]) if (!process.argv[4] || +process.argv[4] === level) {
    const first = [], middle = [], last = [], place = { new: [], some: [], good: [], keen: [] }, over = [], leads = [], walls = [], resc = [], off = [], t0 = performance.now(); let steps = 0;
    for (const who of ["new", "some", "good", "keen"]) for (let s = 1; s <= n; s++) {
        const q = race({ road, level, who, seed: s * 7 + level }), T = q.times.slice(1).map((x) => x.t || 400).sort((a, b) => a - b); first.push(T[0]); middle.push(T[2]); last.push(T[4]); place[who].push(q.result ? q.result.place : 6); over.push(q.overtakes); leads.push(q.leads); walls.push(q.walls / 5); resc.push(q.marks.filter((m) => m[0] === "rescue" && m[1] !== "me").length / 5); off.push((q.offR || 0) / 5); steps += q.t / DT;
        for (const m of q.marks) if (m[1] !== "me") { const k = road + " " + m[0] + " at s " + Math.round(m[2] / 500) * 500; count[k] = (count[k] || 0) + 1; }
    }
    console.log(col([road, level, f(avg(first)) + " " + f(avg(middle)) + " " + f(avg(last)), f(avg(last) - avg(first)), ["new", "some", "good", "keen"].map((w) => f(avg(place[w])) + " (" + Math.min(...place[w]) + "-" + Math.max(...place[w]) + ")").join(" "), f(avg(over)), f(avg(leads)), f(avg(walls), 2), f(avg(resc), 2), f(avg(off), 2), f((performance.now() - t0) / steps, 3)], W));
}
console.log("where rivals hit walls or were set back most:", Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + " (" + v + ")").join(", ") || "nowhere");
if (!process.argv[3]) for (const b of BODIES) console.log(b.id.padEnd(8), LOOPS.map((road) => { const q = race({ road, kind: "trial", who: "ace", body: b.id }); return road + " " + f(Math.min(...q.times[0].laps), 2); }).join("   ")); void TUNE; void mid;
