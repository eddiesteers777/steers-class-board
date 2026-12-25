/* Game work's sample classes (gamework.html?demo): made-up first names and counts, the same rules as the hub server (js/gameWork.js). Nothing is read or saved. */
import { cleanWork, gamesFor } from "./gameWork.js?v=1";
export const PERIODS = [["1st", "8th"], ["2nd", "8th"], ["4th", "8th"], ["5th", "7th"], ["6th", "8th-acc"]];
const m = (s, d) => ({ s, d }), G8 = { "8.14": m("teaching", "2026-12-14"), "8.16": m("teaching", "2026-12-16"), "8.11": m("reteach", "2026-12-10"), "8.9": m("taught", "2026-12-04"), "8.7": m("taught", "2026-11-20") };
export const MARKS = { "8th": G8, "7th": { "7.4": m("teaching", "2026-12-15"), "7.3": m("reteach", "2026-12-09"), "7.2": m("taught", "2026-12-01"), "7.1": m("taught", "2026-11-17") }, "8th-acc": { "8.12": m("teaching", "2026-12-15"), "Alg I.10": m("teaching", "2026-12-11"), "8.28": m("reteach", "2026-12-08"), "8.27": m("taught", "2026-12-01") } };
const NAMES = ["Maya", "Jordan", "Leo", "Priya", "Sam", "Noah", "Zoe", "Rosa", "Kai", "Eli", "Nina", "Omar", "Ivy", "Avery", "Cruz", "Dana", "Wes", "Theo"], SIZE = { "1st": 18, "2nd": 17, "4th": 16, "5th": 17, "6th": 16 };
const R = [15, 15, 15, 15, 15, 15, 15, 12, 11, 9, 9, 8, 7, 6, 4, 3, 0, 0], T = [16, 19, 17, 22, 18, 16, 20, 15, 14, 12, 10, 11, 9, 8, 11, 9, 0, 0], all = (s) => { const g = gamesFor(s); return g.made.concat(g.any); };
let id = 100; const work = {}, begun = {}; const give = (p, o, going) => { const had = work[p], same = had && had.s === o.s; work[p] = cleanWork({ ...o, id: same ? had.id : "demo" + ++id, at: Date.now() }); if (!same) begun[p] = going; };
give("5th", { s: "7.4", gs: all("7.4"), n: 15, lk: true }, true); if (new URLSearchParams(location.search).has("given")) give("1st", { s: "8.16", gs: all("8.16"), n: 15, lk: true }, true);
export async function call(d) {
    await new Promise((r) => setTimeout(r, 120)); if (d.op === "tGame") d.pers.forEach((p) => { if (d.std === null) { delete work[p]; return; } give(p, { s: d.std, gs: d.gs, n: d.n, lk: d.lk }, false); });
    const t = Date.now(); return { per: Object.fromEntries(d.pers.map((p) => { const w = work[p] || null, n = SIZE[p]; return [p, { w, kids: NAMES.slice(0, n).map((nm, i) => { const k = (i + 18 - n) % 18, on = w && begun[p] && T[k]; return { nm, r: on ? Math.round((R[k] / 15) * w.n) : 0, n: on ? Math.max(T[k], Math.round((R[k] / 15) * w.n)) : 0, g: on ? w.gs[(i * 3) % w.gs.length] : "", at: on ? t - k * 5e4 : 0 }; }) }]; })), hrs: { on: true, open: true, s: "08:00", e: "15:30" }, now: t };
}
