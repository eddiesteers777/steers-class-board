/* ==========================================
   Anchor Board — Start together, the board's copy of the class game rules (Dec 17, 2026; phase 4 of the Student hub
   game). The same rules as functions-hub/core.js TG and tgState (tools/hub/hub.test.mjs checks they match).
   One small document per period: teacher/{uid}/settings/go-{period} = { o: opened ms, set, at: start ms or 0, in: [names], tch: the teacher's name when they joined (Dec 18) }.
========================================== */
export const TG = { life: 20 * 60e3, max: 60, run: 60e3, tail: 30e3, lead: 10e3 };
export const BLITZ_SETS = ["mul", "div", "ias", "imd", "int", "mix", "sq", "sqr", "cu", "cur", "pct", "eq1", "fx", "exr", "p10"];
/** Where a class game stands at time t: none | lobby | count | run | done. */
export function tgState(doc, t) {
    const d = doc && typeof doc === "object" ? doc : {}, o = +d.o || 0, at = +d.at || 0;
    const set = BLITZ_SETS.includes(d.set) ? d.set : "";
    const nms = Array.isArray(d.in) ? d.in.filter((x) => typeof x === "string").slice(0, TG.max) : [];
    if (!o || !set || t < o - 60e3 || t > o + TG.life + (at ? TG.run + TG.tail : 0)) return { st: "none", set: "", at: 0, o: 0, nms: [], tch: "" };
    const st = !at ? "lobby" : t < at ? "count" : t < at + TG.run ? "run" : t < at + TG.run + TG.tail ? "done" : "none";
    const tch = typeof d.tch === "string" && d.tch.length > 0 && d.tch.length <= 30 && nms.includes(d.tch) ? d.tch : "";   // Dec 18: the teacher, when they joined
    return st === "none" ? { st, set: "", at: 0, o: 0, nms: [], tch: "" } : { st, set, at, o, nms, tch };
}
