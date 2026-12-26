/* What item boxes change in the races (js/kartItems.js, QUEUE 406): node tools/hub/kart/items-balance.mjs [races each = 8] [road] [level]
   For each kind of made-up student (race-sim.mjs PUPILS): the average place without boxes, and with them when no answer, 6 in 10 or every answer is right. Then places won back: how many places somebody who was
   last or next to last at the row on the final lap makes up by the finish, and how often the leader at that point still wins. */
import { race, LOOPS } from "./race-sim.mjs";
const n = +process.argv[2] || 8, avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1), f = (x) => (isFinite(x) ? x : 0).toFixed(1);
for (const road of LOOPS) if (!process.argv[3] || process.argv[3] === road) for (const level of [0, 1, 2]) if (!process.argv[4] || +process.argv[4] === level) {
    const line = []; for (const who of ["new", "some", "good"]) { const out = []; for (const [boxes, right] of [["", 0], ["ask", 0], ["ask", 0.6], ["ask", 1]]) {
        const place = [], time = [], won = [], used = [], lead = []; let over = 0; for (let s = 1; s <= n; s++) { let back = 0, first = null; const q = race({ road, level, who, seed: s * 7 + level, boxes, right, each(mode) { const c = mode.cars[0]; if (!back && c.lap === 2 && c.total > c.rider.k.rowAt) back = 0; if (!first && mode.cars.some((x) => x.lap === 2)) { const l = mode.cars.slice().sort((a, b) => b.total - a.total); first = l[0]; back = l.indexOf(c) + 1; } } }); const p = q.result ? q.result.place : 6; place.push(p); time.push(q.times[0].t || 200); if (back >= 5) won.push(back - p); used.push(q.result ? q.result.items || 0 : 0); over += q.overtakes; if (first) lead.push(first === q.mode.cars.slice().sort((a, b) => (a.done || 999) - (b.done || 999))[0] ? 1 : 0); }
        out.push(f(avg(place)) + " (" + f(avg(time)) + " s" + (won.length ? ", back " + f(avg(won)) : "") + ", lead holds " + Math.round(avg(lead) * 100) + "%, passes " + Math.round(over / n) + ")"); } line.push(who.padEnd(5) + out.join("  |  ")); }
    console.log(road + " level " + level + "      no boxes | none right | 6 in 10 right | all right\n  " + line.join("\n  "));
}
