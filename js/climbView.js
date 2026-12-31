/* ==========================================
   Anchor Board — The Arcade's results on Student Progress (Dec 22 2026; The Climb, Depth Finder, Signal Finder, Spot the Slip): practice by standard, for one student and for
   the class. Read from the period's profiles document (kids[key].cl, js/climbCore.js), which the page already watches.
   Shown apart, like card checks: it never changes a score, group, target, readiness square or grade.
========================================== */
import { cleanCl } from "./climbCore.js?v=3";
import { shortNames } from "./vaultCore.js?v=80";
import { kidKey } from "./profileCore.js?v=2";
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const pct = (r, n) => Math.round((100 * r) / n) + "%";
const right = (h) => [...h].filter((x) => x === "1").length;

/* A record's key: a standard (The Climb, and since Dec 22 My Path's stops), "Slip 8.11" (Spot the Slip on that standard), "Depth 8.11" (Depth Finder; its level is how deep their answers go) "Signal Finder" (integers) or "Game stats" (Harbor Hoops and Harbor Kickoff: math from the student's own shots, passes and points, js/statMath.js). */
const gameOf = (c) => (c === "Signal Finder" ? "signal" : c === "Game stats" ? "stats" : /^Slip /.test(c) ? "slip" : /^Depth /.test(c) ? "depth" : "climb");
const GAMES = { climb: "The Climb and My Path", depth: "Depth Finder", signal: "Signal Finder", slip: "Spot the Slip", stats: "Harbor Hoops and Harbor Kickoff" };
const nameOf = (c) => (gameOf(c) === "signal" ? "Integers" : gameOf(c) === "stats" ? "Math from their own game" : c.replace(/^(Slip|Depth) /, ""));
const about = (c, line) => (gameOf(c) === "signal" ? "Adding, subtracting, multiplying and dividing integers on a number line." : gameOf(c) === "stats" ? "Percents, ratios, rates and chance, from the student's own shots, passes and points." : line(c.replace(/^(Slip|Depth) /, "")));
const rank = (c, order) => { const i = order.indexOf(c.replace(/^(Slip|Depth) /, "")); return ["climb", "depth", "signal", "slip", "stats"].indexOf(gameOf(c)) * 1e5 + (i < 0 ? 1e4 : i); };
/** Each student's record: Map roster line -> { standard: record }, only students who have played. */
export function climbOf(profDoc, roster) {
    const kids = (profDoc && profDoc.kids) || {}, short = shortNames(roster), out = new Map();
    roster.forEach((s, i) => { const k = kids[kidKey(short[i])] || kids[kidKey(s)], cl = cleanCl(k && k.cl); if (Object.keys(cl).length) out.set(s, cl); });
    return out;
}
/** The class, one row a standard, in the class's order: { code, kids, n, r, lv: [at 1, 2, 3], stuck: [[student, right, of]] }. */
export function climbClass(recs, order) {
    const by = new Map();
    recs.forEach((cl, s) => Object.entries(cl).forEach(([code, x]) => {
        if (!x.n) return; const b = by.get(code) || { code, kids: 0, n: 0, r: 0, lv: [0, 0, 0], stuck: [] };
        b.kids++; b.n += x.n; b.r += x.r; b.lv[x.lv - 1]++;
        const last = x.h.slice(-6); if (last.length >= 4 && right(last) / last.length < 0.5) b.stuck.push([s, right(last), last.length]);
        by.set(code, b);
    }));
    const at = (c) => rank(c, order);
    return [...by.values()].map((b) => { b.stuck.sort((a, c) => a[1] / a[2] - c[1] / c[2]); return b; }).sort((a, b) => at(a.code) - at(b.code));
}
const NOTE = "Practice on the Student Hub (My Path and the Arcade), kept apart. It never changes a score, group, target or grade.";
export function climbClassView(out, recs, order, line, nameBtn) {
    const rows = climbClass(recs, order);
    out.append(el("h2", null, "Practice on the Student Hub"));
    if (!rows.length) { out.append(el("p", "sub", "Nobody in this period has practiced in My Path, The Climb, Depth Finder, Signal Finder or Spot the Slip yet. They're on the Student Hub.")); return; }
    out.append(el("p", "sub", recs.size + (recs.size === 1 ? " student has" : " students have") + " played. " + NOTE));
    let box = null, was = "";
    rows.forEach((b) => {
        const g = gameOf(b.code); if (g !== was) { was = g; box = el("div", "clvRows"); out.append(el("h3", "clvGame", GAMES[g]), box); }
        const r = el("div", "clvRow"), a = el("div"), w = el("div", "pgWho");
        a.append(el("b", null, nameOf(b.code)), el("small", null, about(b.code, line)));
        const c = el("div", "clvNum"); c.append(el("b", null, pct(b.r, b.n)), el("small", null, b.r + " of " + b.n + " right, " + b.kids + (b.kids === 1 ? " student" : " students")));
        const lv = el("div", "clvNum"); lv.append(el("b", null, b.lv.join(" · ")), el("small", null, "students at level 1 · 2 · 3"));
        r.append(a, c, lv);
        if (b.stuck.length) { w.append(el("small", "clvStuck", "Under half right lately:")); b.stuck.slice(0, 6).forEach(([s, x, n]) => { const t = nameBtn(s); t.append(el("small", null, x + " of " + n)); w.append(t); }); if (b.stuck.length > 6) w.append(el("small", null, "+" + (b.stuck.length - 6) + " more")); r.append(w); }
        box.append(r);
    });
}
export function climbKidView(out, cl, order, line) {
    out.append(el("h3", null, "Student Hub practice (kept apart)"));
    const codes = Object.keys(cl || {}).filter((c) => cl[c].n).sort((a, b) => rank(a, order) - rank(b, order));
    if (!codes.length) { out.append(el("p", "pgNote", "Hasn't practiced in My Path, The Climb, Depth Finder, Signal Finder or Spot the Slip yet.")); return; }
    out.append(el("p", "pgNote", NOTE));
    const box = el("div", "pgKStd");
    codes.forEach((c) => {
        const x = cl[c], r = el("div", "pgKStdRow clvK"), a = el("div"), d = el("span", "clvDots");
        const g = gameOf(c); a.append(el("b", null, GAMES[g] + ": " + (g === "signal" ? "integers" : g === "stats" ? "their own numbers" : nameOf(c))), el("small", null, about(c, line)));
        [...x.h].forEach((k) => d.append(el("i", k === "1" ? "on" : ""))); d.setAttribute("role", "img"); d.setAttribute("aria-label", "Last " + x.h.length + ": " + right(x.h) + " right"); d.title = "The last " + x.h.length + ", newest on the right";
        const l = el("span", "clvLv"); l.textContent = "Level " + x.lv + (x.top ? ", top" : "") + " · " + x.r + " of " + x.n + " right";
        r.append(a, d, l); box.append(r);
    });
    out.append(box);
}
