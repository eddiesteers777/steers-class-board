/* ==========================================
   Anchor Board — a colleague observes a class (observe.html, Dec 21, 2026). Pure: no page, no network.
     observe/{link}          what the observer's page needs: the period, the day, the topic and the room with NUMBERED
                             seats. Never a name, a score or a grade. The teacher makes it and turns it off.
     observe/{link}/o/{who}  one observer's taps, in the same shape as a capture (js/captureCore.js).
   Nothing an observer taps reaches the teacher's evidence until the teacher adds it, and only through fromObserver,
   which keeps the fields a capture really has and cuts everything else. Rules: firestore.rules, match /observe.
========================================== */
import * as K from "./captureCore.js?v=3";
import { seatList, isSeat } from "./seats.js?v=7";
export { newToken, okToken } from "./shareToken.js?v=2";

export const observeUrl = (origin, token) => origin.replace(/\/$/, "") + "/observe.html#" + token;
/** The link works until midnight at the end of its day, on the teacher's clock. */
export const untilOf = (day) => { const t = new Date(day + "T12:00:00"); t.setHours(24, 0, 0, 0); return t.getTime(); };
/** The shared room. chart: the period's seating chart or null; count: students on the roster (used when there's no chart). */
export function linkDoc(o) {
    const c = o.chart, taken = c ? seatList(c).filter((s) => c.seats[s.key]).map((s) => s.key) : [];
    const items = taken.length ? c.items.map((it) => { const x = { id: it.id, k: it.k, x: it.x, y: it.y, r: it.r || 0 }; if (it.w) x.w = it.w; if (it.h) x.h = it.h; if (!isSeat(it.k)) x.label = ""; return x; }) : [];   // typed labels stay home: one could be a name
    return { owner: o.owner, kind: "observe", v: 1, on: true, day: o.day, until: untilOf(o.day), per: o.per, cls: o.cls, topic: String(o.topic || "").slice(0, 200), std: String(o.std || "").slice(0, 120), n: taken.length || o.count || 0, items, seats: taken };
}

const str = (v, n) => (typeof v === "string" ? v.slice(0, n) : ""), num = (v, max) => (typeof v === "number" && isFinite(v) ? Math.min(max, Math.max(0, v)) : null);
const TEXT = { fmt: 10, g: 12, a: 12, lv: 2, seat: 24, r: 60, f: 60, t: 500 }, NUM = { ac: 1, w1: 3600, w2: 3600, ms: 6 * 3600000, n: 99, no: 1, claim: 1, ev: 1, reason: 1, crit: 1, due: 99 };
const KINDS = new Set(K.TOOLS.map((t) => t.id).concat("run", "note"));
/** One observer's saved taps as entries for the teacher's log: { id: entry }. link: { day, per }. */
export function fromObserver(who, data, link) {
    const out = {}, pre = "ob" + String(who).replace(/[^A-Za-z0-9]/g, "").slice(0, 8), end = untilOf(link.day), start = end - 25 * 3600000, by = str(data && data.role, 60).trim(), idOf = (id) => pre + String(id).replace(/[^A-Za-z0-9]/g, "").slice(0, 24);
    Object.entries((data && data.ev) || {}).slice(0, 500).forEach(([id, e]) => {
        if (!e || typeof e !== "object" || !KINDS.has(e.k)) return; const at = num(e.at, 9e15); if (at == null || at < start || at > end) return;
        const x = { k: e.k, at, p: link.per, topic: str(e.topic, 200), std: str(e.std, 120), src: "obs", run: e.run ? idOf(str(e.run, 40)) : "" }; if (by) x.by = by;
        if (e.x) { out[idOf(id)] = Object.assign(x, { topic: "", std: "", x: 1 }); return; }
        Object.entries(TEXT).forEach(([f, n]) => { if (typeof e[f] === "string") x[f] = str(e[f], n); }); Object.entries(NUM).forEach(([f, n]) => { const v = num(e[f], n); if (v != null) x[f] = v; });
        if (Array.isArray(e.how)) x.how = e.how.filter((h) => typeof h === "string").slice(0, 8).map((h) => str(h, 60));
        if (e.k === "run") { x.end = num(e.end, end) || 0; x.focus = (Array.isArray(e.focus) ? e.focus : []).filter((f) => KINDS.has(f)).slice(0, 2); }
        out[idOf(id)] = x;
    });
    return out;
}
const sig = (e) => JSON.stringify(Object.keys(e).sort().filter((k) => !["topic", "std", "x"].includes(k)).map((k) => [k, e[k]]));
/** What still has to be saved: new taps, taps changed or undone since. have: the day's saved entries. What the teacher deleted stays deleted; their topic and standard stay. */
export function toAdd(incoming, have) {
    const out = {}; Object.entries(incoming).forEach(([id, e]) => {
        const h = (have || {})[id]; if (!h) { if (!e.x) out[id] = e; return; } if (h.x) return;
        if (e.x) out[id] = K.removed(h); else if (sig(e) !== sig(h)) out[id] = Object.assign({}, e, { topic: h.topic || "", std: h.std || "" });
    });
    return out;
}
