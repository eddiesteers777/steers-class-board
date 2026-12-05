/* ==========================================
   Anchor Board — saved student work (Dec 5, spec 2.4 and 3.5: Magma's "Show your thinking" canvas and replay).
   No page, no network: tested in Node (tools/assign/pad.test.mjs).

   The student's pad (js/studentPad.js) keeps a log of what happened, in order, with the time from the first touch:
     { s: stroke, t }   a pen, highlighter or eraser line: { c colour, w width, h highlighter, e eraser, p [[x, y], …] }
     { u: 1, t }        Undo                 { x: 1, t }   Clear the pad
     { a: n, t }        the student checked an answer here (attempt n), so the teacher can step through attempts
   Erased and redone work stays in the log, so the teacher's replay shows everything (spec 3.5).
   The math tools (number lines, graphs and so on) are not in the log; the replay shows pen work only.

   Saved as short strings (Firestore can't hold lists of lists), one entry per problem:
     asg/{code}/w/{guest}   { per, ni, at, w: { "<skill>_<problem>": { o: [strings], at, n } } }
========================================== */
export const MAX_CHARS = 20000;   // one problem's work, about 400 short lines; longer work keeps its first part
export const MAX_DOC = 700000;    // a student's whole assignment (Firestore allows 1 MB a document)
export const MAX_MSG = 280;       // teacher feedback, like Magma
export const COLORS = ["#14213D", "#1552D6", "#C62828", "#1B7F3B", "#F2B33D", "#000"];

const b36 = (n) => Math.max(0, Math.round(+n || 0)).toString(36);
const n36 = (s) => parseInt(s, 36) || 0;

/** One log entry as a string. */
export function encodeOp(op) {
    const t = b36(op.t);
    if (op.u) return "u" + t; if (op.x) return "x" + t; if (op.a != null) return "a" + t + "." + b36(op.a);
    const s = op.s || {}, ci = Math.max(0, COLORS.indexOf(s.c)), f = (s.h ? 1 : 0) + (s.e ? 2 : 0);
    return "s" + t + "." + ci + "." + b36(s.w) + "." + f + "." + (s.p || []).map(([x, y]) => b36(x) + "," + b36(y)).join(";");
}
export function decodeOp(str) {
    const k = String(str || "")[0], rest = String(str || "").slice(1);
    if (k === "u") return { u: 1, t: n36(rest) }; if (k === "x") return { x: 1, t: n36(rest) };
    if (k === "a") { const [t, a] = rest.split("."); return { a: n36(a), t: n36(t) }; }
    if (k !== "s") return null;
    const [t, ci, w, f, pts] = rest.split("."), s = { c: COLORS[+ci] || COLORS[0], w: n36(w), p: (pts || "").split(";").filter(Boolean).map((xy) => xy.split(",").map(n36)) };
    if (+f & 1) s.h = 1; if (+f & 2) s.e = 1;
    return s.p.length ? { s, t: n36(t) } : null;
}
/** The log as strings, cut to MAX_CHARS (the first part is kept, with a note that it was cut). */
export function encode(ops) {
    const out = []; let n = 0;
    for (const op of ops || []) { const s = encodeOp(op); if (n + s.length > MAX_CHARS) return { o: out, cut: true }; out.push(s); n += s.length; }
    return { o: out, cut: false };
}
export const decode = (list) => (Array.isArray(list) ? list.map(decodeOp).filter(Boolean) : []);
export const size = (entry) => (entry && Array.isArray(entry.o) ? entry.o.reduce((a, s) => a + String(s).length, 0) : 0);

/** The strokes on the pad after the first `upto` log entries (undo and clear work as they do on the pad). */
export function strokesAt(ops, upto = Infinity) {
    let strokes = []; const hist = [];
    (ops || []).slice(0, upto).forEach((op) => {
        if (op.s) { hist.push(strokes); strokes = strokes.concat([op.s]); }
        else if (op.x) { if (!strokes.length) return; hist.push(strokes); strokes = []; }
        else if (op.u) { if (hist.length) strokes = hist.pop(); }
    });
    return strokes;
}
/** How many log entries have happened by time t (ms from the first touch). */
export const countAt = (ops, t) => { let n = 0; while (n < (ops || []).length && ops[n].t <= t) n++; return n; };
/** The attempts in a log: [{ n, at: log index after the mark }]; the end of the log is the last one if work came after. */
export function attempts(ops) {
    const out = []; (ops || []).forEach((op, j) => { if (op.a != null) out.push({ n: op.a, at: j + 1, t: op.t }); });
    return out;
}
/** The work's length in ms (for the replay bar). */
export const duration = (ops) => (ops && ops.length ? ops[ops.length - 1].t : 0);
/** Is there real pen work (not just a tap or an eraser)? */
export function shown(ops) {
    let len = 0;
    strokesAt(ops).forEach((s) => { if (s.e) return; for (let i = 1; i < s.p.length; i++) len += Math.hypot(s.p[i][0] - s.p[i - 1][0], s.p[i][1] - s.p[i - 1][1]); });
    return len >= 60;
}
/** The key for one problem's work. */
export const keyOf = (k, i) => String(k) + "_" + String(i);
/** Teacher feedback, trimmed to MAX_MSG. */
export const cleanMsg = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, MAX_MSG);
