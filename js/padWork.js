/* ==========================================
   Anchor Board — saved student work (Dec 5, spec 2.4 and 3.5: Magma's "Show your thinking" canvas and replay).
   No page, no network: tested in Node (tools/assign/pad.test.mjs).

   The student's pad (js/studentPad.js) keeps a log of what happened, in order, with the time from the first touch:
     { s: stroke, t }   a pen, highlighter or eraser line: { c colour, w width, h highlighter, e eraser, p [[x, y], …] }
     { u: 1, t }        Undo                 { x: 1, t }   Clear the pad
     { a: n, t }        the student checked an answer here (attempt n), so the teacher can step through attempts
     { d: i, t }        Dec 22: the whole-line eraser took line i off the pad (i counts the lines there at that moment). Redo
                        writes the undone entry again, so it needs no entry of its own.
     { g: kind, t }     Dec 16 (Eddie: "the entire background could become a graph"): the student changed the paper
                        (one of PAPERS); work with none is on the grid. Pages from before Dec 16 skip it (decodeOp: null).
   Erased and redone work stays in the log, so the teacher's replay shows everything (spec 3.5).
   The math tools (number lines, graphs and so on) are not in the log; the replay shows pen work only.

   Saved as short strings (Firestore can't hold lists of lists), one entry per problem:
     asg/{code}/w/{guest}   { per, ni, at, w: { "<skill>_<problem>": { o: [strings], at, n } } }
========================================== */
export const MAX_CHARS = 20000;   // one problem's work, about 400 short lines; longer work keeps its first part
export const MAX_DOC = 700000;    // a student's whole assignment (Firestore allows 1 MB a document)
export const MAX_MSG = 280;       // teacher feedback, like Magma
export const COLORS = ["#14213D", "#1552D6", "#C62828", "#1B7F3B", "#F2B33D", "#000"];
/** The papers a student can pick for the pad (js/padPaper.js draws them). The order is the saved code: only add to the end. */
export const PAPERS = ["grid", "graph", "q1", "dots", "lines", "blank"];

const b36 = (n) => Math.max(0, Math.round(+n || 0)).toString(36);
const n36 = (s) => parseInt(s, 36) || 0;

/** One log entry as a string. */
export function encodeOp(op) {
    const t = b36(op.t);
    if (op.u) return "u" + t; if (op.x) return "x" + t; if (op.a != null) return "a" + t + "." + b36(op.a);
    if (op.d != null) return "d" + t + "." + b36(op.d);
    if (op.g) return "g" + t + "." + Math.max(0, PAPERS.indexOf(op.g));
    const s = op.s || {}, ci = Math.max(0, COLORS.indexOf(s.c)), f = (s.h ? 1 : 0) + (s.e ? 2 : 0);
    return "s" + t + "." + ci + "." + b36(s.w) + "." + f + "." + (s.p || []).map(([x, y]) => b36(x) + "," + b36(y)).join(";");
}
export function decodeOp(str) {
    const k = String(str || "")[0], rest = String(str || "").slice(1);
    if (k === "u") return { u: 1, t: n36(rest) }; if (k === "x") return { x: 1, t: n36(rest) };
    if (k === "a") { const [t, a] = rest.split("."); return { a: n36(a), t: n36(t) }; }
    if (k === "d") { const [t, d] = rest.split("."); return { d: n36(d), t: n36(t) }; }
    if (k === "g") { const [t, g] = rest.split("."); return PAPERS[+g] ? { g: PAPERS[+g], t: n36(t) } : null; }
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
    // Dec 10 audit: one pass (it copied the whole list on every stroke, so a huge log could freeze the teacher's replay).
    // hist holds a length for a stroke (undo cuts back to it) or the cleared list for a clear (undo brings it back).
    let strokes = []; const hist = [], list = ops || [], n = Math.min(list.length, upto);
    for (let j = 0; j < n; j++) { const op = list[j];
        if (op.s) { hist.push(strokes.length); strokes.push(op.s); }
        else if (op.d != null) { if (!strokes[op.d]) continue; hist.push({ i: op.d, s: strokes[op.d] }); strokes.splice(op.d, 1); }
        else if (op.x) { if (!strokes.length) continue; hist.push(strokes); strokes = []; }
        else if (op.u) { if (!hist.length) continue; const h = hist.pop(); if (typeof h === "number") strokes.length = h; else if (Array.isArray(h)) strokes = h; else strokes.splice(h.i, 0, h.s); }
    }
    return strokes.slice();
}
/** The paper under the work after the first `upto` log entries ("grid" until the student picks another). */
export function paperAt(ops, upto = Infinity) {
    let g = "grid"; const list = ops || [], n = Math.min(list.length, upto);
    for (let j = 0; j < n; j++) if (list[j] && list[j].g) g = list[j].g;
    return g;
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
/* Dec 10 (Eddie, test audit #15): corrections ask for real work, not a scribble. The pad's own lines decide, right on the
   Chromebook when the student taps Check (nothing is sent anywhere). The pad is 1000 units wide whatever the screen.
     marks   pen lines that are real writing: not a dot, not a scribble, not highlighter or eraser
     rows    lines of writing (strokes whose middles sit inside the same band of height)
     scrib   scribbles: one stroke going back and forth over a small area (its length is many times its size)
   Typed math in a text box counts too: each box with 3 or more characters is a line of 2 marks.
   Real work = at least 4 marks on at least 2 lines. Someone determined can still fake that; the teacher's replay and the
   work notes on the results page are there for that. */
export const INK = { minMarks: 4, minRows: 2, dot: 8, scribLen: 120, scribCoil: 5, valveMarks: 6 };
/** strokes: [[x, y], …] point lists (pen only); texts: the strings typed in the pad's text boxes. */
export function inkStats(strokes, texts) {
    const S = (strokes || []).filter((p) => Array.isArray(p) && p.length > 1).map((p) => {
        let len = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        p.forEach(([x, y], i) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); if (i) len += Math.hypot(x - p[i - 1][0], y - p[i - 1][1]); });
        const diag = Math.hypot(x1 - x0, y1 - y0);
        return { len, y0, y1, h: y1 - y0, cy: (y0 + y1) / 2, scrib: len >= INK.scribLen && len / (diag + 20) > INK.scribCoil };
    });
    const real = S.filter((s) => !s.scrib && s.len >= INK.dot), scrib = S.filter((s) => s.scrib).length;
    // lines of writing: tall strokes (brackets, long arrows) don't make or join lines; dashes like "=" or a fraction bar do
    const hs = real.map((s) => s.h).filter((h) => h > 0).sort((a, b) => a - b), med = hs.length ? hs[Math.floor(hs.length / 2)] : 0;
    const tol = Math.max(6, med * 0.25), bands = [];
    real.filter((s) => !med || s.h <= med * 2.5).sort((a, b) => a.cy - b.cy).forEach((s) => {
        const b = bands[bands.length - 1];
        if (b && s.cy <= b.y1 + tol) { b.y1 = Math.max(b.y1, s.y1); } else bands.push({ y0: s.y0, y1: s.y1 });
    });
    const typed = (texts || []).filter((t) => String(t || "").replace(/\s/g, "").length >= 3).length;
    return { marks: real.length + typed * 2, rows: bands.length + typed, scrib, ink: S.length };
}
/** Is this real work? seen: how many times this problem was already sent back for being on one line (the safety valve:
    lots of real writing on one line goes through on the second tap, flagged for the teacher). */
export function inkCheck(strokes, texts, seen = 0) {
    const st = inkStats(strokes, texts), out = Object.assign({ ok: false, msg: "", why: "", valve: false }, st);
    if (!st.ink && !st.marks) return Object.assign(out, { why: "none", msg: "Show your work on the pad first, then check." });
    if (st.marks < INK.minMarks) return Object.assign(out, st.scrib ? { why: "scribble", msg: "That looks like a scribble. Write the steps you used, one step per line." } : { why: "few", msg: "Show more of your work: write out each step you used." });
    if (st.rows < INK.minRows) {
        if (seen >= 1 && st.marks >= INK.valveMarks) return Object.assign(out, { ok: true, valve: true });
        return Object.assign(out, { why: "oneLine", msg: "Write your steps on separate lines, one step per line." + (st.marks >= INK.valveMarks ? " (If it really fits on one line, tap Check again.)" : "") });
    }
    return Object.assign(out, { ok: true });
}
/** The key for one problem's work. */
export const keyOf = (k, i) => String(k) + "_" + String(i);
/** Teacher feedback, trimmed to MAX_MSG. */
export const cleanMsg = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, MAX_MSG);
