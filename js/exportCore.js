/* ==========================================
   Anchor Board — STEM Evidence, what an export says (Dec 21, 2026). Pure: no page, no network.
   Eddie: "Exports use counts, never student names." Every line goes through the same check: a line holding a first
   name from the rosters, in any case, is left out until the teacher says that word is not a student's name.
   Only first names on the rosters can be caught (the site keeps no last names), so the page says to read it over.
   Pictures and whiteboard work are never in an export.
========================================== */
import * as K from "./captureCore.js?v=3";
import { toBrackets } from "./evidenceCore.js?v=3";

/** The words in a text that match a first name on the rosters, as typed. "Will" and "will" are two words to clear. */
export function nameWords(text, firsts) {
    return [...new Set((String(text || "").match(/\p{L}[\p{L}'’-]*/gu) || []).map((w) => w.replace(/['’]s$/i, "")))].filter((w) => firsts.has(w.toLowerCase()) || w.split("-").some((x) => firsts.has(x.toLowerCase())));
}
export function firstNames(rosters) {
    const s = new Set(); Object.values(rosters || {}).forEach((l) => (l || []).forEach((n) => { const w = String(n).trim().split(/\s+/)[0]; if (w && w.length > 1) s.add(w.toLowerCase()); })); return s;
}
const when = (day, at) => new Date(day + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) + ", " + new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

/** o: { title, groups: [{ h, list: [{ day, e, kids }] }], labels: [src], rosters, keep: Set of words the teacher cleared }
    -> { title, groups: [{ h, list: [{ head, about, parts: [{ src, by, lines }] }] }], n, by: { src: entries }, words: [[word, lines]], out } */
export function buildExport(o) {
    const firsts = firstNames(o.rosters), keep = o.keep || new Set(), words = new Map(), by = {}; let out = 0, n = 0;
    const clean = (t) => { const bad = nameWords(t, firsts); bad.forEach((w) => words.set(w, (words.get(w) || 0) + 1)); if (bad.some((w) => !keep.has(w))) { out++; return null; } return toBrackets(t); };
    const groups = o.groups.map((g) => {
        const list = g.list.map(({ day, e, kids }) => {
            const parts = []; K.entryLines(e, kids).forEach((l) => {
                if (!o.labels.includes(l.src)) return; const t = clean(l.t); if (t == null) return; const last = parts[parts.length - 1];
                if (last && last.src === l.src) last.lines.push(t); else parts.push({ src: l.src, by: l.src === "obs" && e.by ? clean(e.by) || "" : "", lines: [t] });
            });
            if (!parts.length) return null; n++; [...new Set(parts.map((p) => p.src))].forEach((s) => (by[s] = (by[s] || 0) + 1)); const topic = e.topic ? clean(e.topic) : "";
            return { head: when(day, e.at) + ", " + e.p + " period, " + K.KIND[e.k].toLowerCase(), about: [e.topic && topic == null ? "Topic left out" : topic, e.std].filter(Boolean).join(", ") || "No topic or standard saved", parts };
        }).filter(Boolean);
        const h = g.h ? clean(g.h) : ""; return { h: g.h && h == null ? "Requirement left out" : h, list };
    }).filter((g) => g.list.length);
    const title = clean(o.title); return { title: title == null ? "Evidence" : title, groups, n, by, words: [...words].sort((a, b) => b[1] - a[1]), out };
}
export const countLine = (r) => r.n + (r.n === 1 ? " entry. " : " entries. ") + Object.keys(K.SRC).filter((s) => r.by[s]).map((s) => K.SRC[s] + " in " + r.by[s]).join(", ") + ".";
/** The export as plain text, for a form's text box. */
export function plain(r) {
    const out = [r.title, countLine(r), ""];
    r.groups.forEach((g) => { if (g.h) out.push(g.h, ""); g.list.forEach((x) => { out.push(x.head, x.about); x.parts.forEach((p) => { out.push(K.SRC[p.src] + (p.by ? ", " + p.by : "") + ":"); p.lines.forEach((l) => out.push("- " + l)); }); out.push(""); }); });
    return out.join("\n").trim() + "\n";
}
