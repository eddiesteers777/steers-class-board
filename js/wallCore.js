/* ==========================================
   Anchor Board — the live whiteboard wall, the parts with no page and no network (tested in tools/assign/wall.test.mjs).
   Dec 22 (phase 4 of the student screens audit; Eddie picked "Tests and assignments" first): the teacher sees every
   student's work pad as they write, on one screen.

   It lives in the Realtime Database only while the teacher has the wall open, and is erased when they close it (or their
   computer goes to sleep). Pen lines are sent, not pictures: a full page of work is about 6 KB as lines and 70 KB as a
   picture. The saved copy of the work (asg/{code}/w/{guest}, js/padWork.js) is separate and unchanged.
     walls/{code}/on         { o: the teacher's uid, p: period, at }        only the teacher writes it
     walls/{code}/s/{guest}  { n: spot in the class list, p: period, k: "<skill>_<problem>", a: server time,
                               o: { 0: line, 1: line, … }, x: words typed on the pad, off: 1 when the page closed }
                             only that student writes it, only the teacher reads it
   database.rules.json has the rules. asg/{code}.wall (a time, or 0) is what tells an open student page to look.
   Live notes and the bellringer use it too (Dec 22, step 2): the code is the room's, k is "c<check-in>" or "L<ladder>:<problem>",
   n is -1 (the Remote knows each student by their guest id), and the mark is rooms/{code}.wall. Vault Raid (step 3) is the same, with k "q<question number>".
========================================== */
import * as W from "./padWork.js?v=5";

export const SDK = "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";
export const MAX_LINE = 4000;    // one pen line, about 500 points; a longer one loses every other point until it fits
export const MAX_LINES = 1000;   // entries for one problem (the rules' cap)
export const MAX_TEXT = 300;
export const QUIET_MS = 180000;  // no new work for this long: "Quiet"

/** One log entry as the wall sends it. */
export function line(op) {
    let s = W.encodeOp(op), p = op.s && op.s.p;
    while (s.length > MAX_LINE && p && p.length > 4) { p = p.filter((_, i) => i % 2 === 0 || i === p.length - 1); s = W.encodeOp({ t: op.t, s: Object.assign({}, op.s, { p }) }); }
    return s;
}
/** What to send next. sent: { k, n, x } from the last call (null: nothing yet); now: { k, ops, x } on the pad.
    { set: { k, o, x } } starts the problem over, { add: { "o/3": …, x } } adds to it, null: nothing new. */
export function plan(sent, now) {
    const ops = (now.ops || []).slice(0, MAX_LINES), x = String(now.x || "").slice(0, MAX_TEXT), next = { k: now.k, n: ops.length, x };
    if (!sent || sent.k !== now.k || ops.length < sent.n) {
        const o = {}; ops.forEach((op, i) => { o[i] = line(op); });
        return { set: Object.assign({ k: now.k }, ops.length ? { o } : {}, x ? { x } : {}), next };
    }
    if (ops.length === sent.n && x === sent.x) return null;
    const add = {}; for (let i = sent.n; i < ops.length; i++) add["o/" + i] = line(ops[i]);
    if (x !== sent.x) add.x = x || null;
    return { add, next };
}
/** The lines in order (the database gives a list back as an array or an object). */
export const linesOf = (v) => { const o = (v && v.o) || {}; return Object.keys(o).map(Number).sort((a, b) => a - b).map((i) => o[i]).filter((s) => typeof s === "string"); };
export const opsOf = (v) => W.decode(linesOf(v));

/** What a tile says about a student: [kind, words]. seen: when their work last changed here; opened: when the wall opened.
    flag: what the page already knows instead (Live notes: ["help", "Stuck"], ["done", "Sent"], ["none", "Voting"]); wait: the words with no pad yet. */
export function status({ done, pad, seen, opened, now, flag, wait }) {
    if (flag && !(pad && pad.off && flag[0] !== "done")) return flag;
    if (done) return ["done", "Turned in"];
    if (!pad) return ["none", wait || "Not on a question"];
    if (pad.off) return ["off", "Left the page"];
    const ms = now - Math.max(seen || 0, opened || 0);
    if (ms >= QUIET_MS) return ["quiet", "Quiet " + Math.floor(ms / 60000) + " min"];
    return seen && now - seen < 8000 ? ["on", "Writing"] : ["ok", ""];
}
/** The fewest columns that show the whole class at once with no scrolling (GAP between tiles, BARS a tile's name and
    status lines). If no width does, a readable size that scrolls. The teacher's − and + change it from there. */
export const GAP = 12, BARS = 69;
export function colsFor(n, width, height) {
    for (let c = 1; c <= 8; c++) { const w = (width - (c - 1) * GAP) / c, rows = Math.ceil(n / c); if (w < 150) break; if (rows * (w / 2 + BARS) + (rows - 1) * GAP <= height) return c; }
    return Math.max(1, Math.min(8, Math.floor(width / 260)));
}
/** order: "class" (as given), "quiet" (stuck, quiet and left first), "q" (by question). */
export function sortTiles(list, order) {
    const rank = { help: -1, quiet: 0, off: 1, none: 2, ok: 3, on: 3, done: 4 }, l = list.map((x, i) => ({ x, i }));
    if (order === "quiet") l.sort((a, b) => rank[a.x.st] - rank[b.x.st] || (a.x.st === "quiet" ? a.x.seen - b.x.seen : 0) || a.i - b.i);
    if (order === "q") l.sort((a, b) => (a.x.k < 0) - (b.x.k < 0) || a.x.k - b.x.k || a.i - b.i);
    return l.map((y) => y.x);
}
