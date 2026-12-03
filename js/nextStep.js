/* ==========================================
   Anchor Board — "What's the next line?" for Live notes (js/nextStep.js).

   Dec 3, 2026 (Eddie: make live notes more hands-on). A bank problem that has a worked walkthrough (js/walk.js) is
   stopped partway: the students see the problem and the work so far, and tap which line comes next from four.

   Where the lines come from:
     - the work so far is the walkthrough's own lines, as Show Steps writes them;
     - the right next line is the walkthrough's next line (already checked by walk.js against the answer key);
     - the three wrong lines are common slips on that move: the sign flipped on the other side, done to one side
       only, multiplied instead of divided, the inequality sign not flipped, a term not distributed.
   Every wrong line is checked here: it must NOT have the same answers as the line before it, so a wrong line is
   always really wrong (an allowed but different move, like dividing first, is never offered as a wrong one).
   All four are written the same way (ax + b = c), so the right one can't be spotted by how it looks.

   Only one-variable linear equations and inequalities whose numbers are whole or terminating decimals.
   Pure JavaScript, no page needed: tools/notes/next-step-check.mjs runs it over the bank in Node.
========================================== */
import { walkFor, Q, dtText } from "./walk.js?v=14";

const MOVES = new Set(["both", "divide", "flip", "distribute", "combine", "reciprocal", "clear"]);
const MINUS = "−";
const REL = { "<": "<", ">": ">", "=": "=", "≤": "≤", "≥": "≥", "<=": "≤", ">=": "≥" };
const FLIP = { "<": ">", ">": "<", "≤": "≥", "≥": "≤", "=": "=" };
const q0 = new Q(0), q1 = new Q(1);

/** A number written out: whole or a terminating decimal, with a real minus sign; null when it repeats or is too long. */
function num(q) {
    let d = q.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5;
    if (d !== 1) return null;
    const v = q.n / q.d, s = String(+Math.abs(v).toFixed(6));
    if (s.length > 7 || /e/.test(s)) return null;
    return (v < 0 ? MINUS : "") + s;
}
/** One side, ax + b, written the usual way. */
function sideText(f, v) {
    const a = f.a, b = f.b;
    if (a.zero && b.zero) return "0";
    let out = "";
    if (!a.zero) { const c = a.eq(q1) ? "" : a.eq(q1.neg()) ? MINUS : num(a); if (c == null) return null; out = c + v; }
    if (!b.zero) {
        const t = num(b.abs()); if (t == null) return null;
        out = out ? out + (b.sign < 0 ? " " + MINUS + " " : " + ") + t : num(b);
    }
    return out;
}
const lineText = (L, R, rel, v) => { const l = sideText(L, v), r = sideText(R, v); return l == null || r == null ? null : l + " " + rel + " " + r; };
const val = (f, x) => f.a.mul(x).add(f.b);
function truth(L, R, rel, x) {
    const c = val(L, x).cmp(val(R, x));
    return rel === "=" ? c === 0 : rel === "<" ? c < 0 : rel === ">" ? c > 0 : rel === "≤" ? c <= 0 : c >= 0;
}
/** Do two lines have exactly the same answers? Tested at every point where either one changes, and between them. */
function sameAnswers(A, B) {
    const pts = [];
    [A, B].forEach((s) => { const da = s.L.a.sub(s.R.a); if (!da.zero) pts.push(s.R.b.sub(s.L.b).div(da)); });
    pts.push(q0); pts.sort((x, y) => x.cmp(y));
    const test = [pts[0].sub(q1), pts[pts.length - 1].add(q1)];
    pts.forEach((p, i) => { test.push(p); if (i) test.push(p.add(pts[i - 1]).div(new Q(2))); });
    return test.every((x) => truth(A.L, A.R, A.rel, x) === truth(B.L, B.R, B.rel, x));
}
const F = (a, b) => ({ a, b });
const big = (t) => Math.max(0, ...(String(t).match(/\d+(?:\.\d+)?/g) || []).map(Number));

/** The lines of a walkthrough, one per step (the step's last line): { move, title, why, L, R, rel, text } or null when not linear. */
function linesOf(w) {
    const out = [];
    w.steps.forEach((s) => {
        let row = null; s.seq.forEach((x) => { if (x.a === "row" && x.row && x.row.t === "line" && x.row.sem) row = x.row; });
        if (!row) return;
        const sem = row.sem, text = row.cells.map(dtText).join(" ").replace(/\s+/g, " ").trim();
        const ok = Array.isArray(sem.s) && sem.s.length === 2 && sem.r.length === 1 && REL[sem.r[0]];
        const own = (f) => F(new Q(f.a.n, f.a.d), new Q(f.b.n, f.b.d));   // our own copies, whichever copy of walk.js made them
        out.push({ move: s.move, title: s.title, why: s.why || "", text, L: ok ? own(sem.s[0]) : null, R: ok ? own(sem.s[1]) : null, rel: ok ? REL[sem.r[0]] : "" });
    });
    return out;
}
/** The wrong lines for one move, most likely slip first. */
function slips(C, T) {
    const out = [], add = (L, R, rel) => out.push({ L, R, rel: rel || T.rel });
    const neg = (f) => F(f.a.neg(), f.b.neg());
    if (T.move === "both") {
        // the side where a term cancels is done right; the slip is on the other side
        const gone = (c, t) => (!c.b.zero && t.b.zero) || (!c.a.zero && t.a.zero);
        const cutR = gone(C.R, T.R) && !gone(C.L, T.L);
        const d = cutR ? F(T.L.a.sub(C.L.a), T.L.b.sub(C.L.b)) : F(T.R.a.sub(C.R.a), T.R.b.sub(C.R.b));
        const O = cutR ? C.L : C.R, other = (g) => (cutR ? add(g, T.R) : add(T.L, g));
        other(F(O.a.sub(d.a), O.b.sub(d.b)));   // the other side went the wrong way
        other(O);                                // done to one side only
        add(T.L, neg(T.R));
    } else if (T.move === "divide" || T.move === "flip" || T.move === "reciprocal") {
        // the side with the letter on it is done right; the slip is on the other side
        const xL = !C.L.a.zero, k = xL ? T.L.a.div(C.L.a) : !C.R.a.zero ? T.R.a.div(C.R.a) : null;
        const other = (g) => (xL ? add(T.L, g) : add(g, T.R));
        if (k && !k.zero) {
            if (T.rel !== C.rel || (k.sign < 0 && T.rel !== "=")) add(T.L, T.R, C.rel);   // the inequality sign not flipped
            const O = xL ? C.R : C.L;
            other(F(O.a.div(k), O.b.div(k)));            // multiplied instead of divided
            other(F(O.a, O.b.sub(q1.div(k))));           // subtracted the number instead
        }
        add(T.L, neg(T.R));
    } else if (T.move === "distribute") {
        [["L", T.L], ["R", T.R]].forEach(([side, f]) => {
            if (f.a.zero || f.b.zero) return;
            const put = (g) => (side === "L" ? add(g, T.R) : add(T.L, g));
            if (!f.a.eq(q1) && !f.a.eq(q1.neg())) put(F(f.a, f.b.div(f.a)));   // the second term not multiplied
            put(F(f.a, f.b.neg()));                                           // the sign of the second term
        });
        add(T.L, neg(T.R));
    } else {
        add(F(T.L.a, T.L.b.neg()), T.R);
        add(F(T.L.a.neg(), T.L.b), T.R);
        // an adding slip: a two-digit sum off by ten (48 + 75 = 113), the kind a quick check by estimating catches
        const ten = new Q(10), bt = String(Math.abs(T.L.b.n)), was = new RegExp("(^|[^\\d.])" + bt + "(?![\\d.])").test(C.text);
        const sum = !was && T.L.b.abs().cmp(new Q(20)) >= 0 && T.L.b.d === 1 ? T.L.b : null;   // only a number this step added up
        if (sum) add(F(T.L.a, sum.sign < 0 ? sum.add(ten) : sum.sub(ten)), T.R);
        add(T.L, neg(T.R));
    }
    return out;
}
/** Every place a walkthrough can stop for "what's the next line?": { at, work, a, wrong[] } (at least two wrong lines). */
export function nextStops(w) {
    if (!w || !w.ok) return [];
    const ls = linesOf(w), out = [];
    for (let i = 1; i < ls.length; i++) {
        const C = ls[i - 1], T = ls[i];
        if (!MOVES.has(T.move) || !C.L || !T.L || C.rel === "" || T.rel === "") continue;
        const v = (T.text.match(/[a-z]/i) || C.text.match(/[a-z]/i) || [])[0]; if (!v) continue;
        if (T.L.a.zero && T.R.a.zero) continue;
        // a line written with fractions would come back as decimals here: leave those for Show Steps
        if (/\//.test(C.text) || /\//.test(T.text)) continue;
        const a = lineText(T.L, T.R, T.rel, v); if (!a) continue;
        if (!sameAnswers(C, T)) continue;   // never: walk.js checked it
        const seen = new Set([a]), wrong = [];
        slips(C, T).forEach((s) => {
            if (s.L.a.zero && s.R.a.zero) return;
            const t = lineText(s.L, s.R, s.rel, v); if (!t || seen.has(t)) return;
            // a slip a student would really make: no decimal in a whole-number problem, no number far bigger than the work's own
            if (/\./.test(t) && !/\./.test(C.text + T.text)) return;
            if (big(t) > Math.max(60, 3 * big(C.text + " " + a))) return;
            let bad = false; try { bad = !sameAnswers(C, s); } catch (e) { bad = false; }
            if (!bad) return;
            seen.add(t); wrong.push(t);
        });
        if (wrong.length < 2) continue;
        const work = ls.slice(0, i).map((x) => x.text).filter(Boolean);
        if (work.some((x) => x.length > 60) || work.join("").length > 240) continue;
        out.push({ at: i, work, a, wrong: wrong.slice(0, 3), move: T.title, why: T.why.slice(0, 200) });
    }
    return out;
}
/** One stop for a bank problem (with its walkthrough setup attached), choices shuffled: { work, ch, a, move, why } or null. */
export function nextStepOf(item, rand = Math.random) {
    let w = null; try { w = walkFor(item); } catch (e) { w = null; }
    return stopOf(w, rand);
}
/** The same, from a walkthrough already built (walkBank's cached copy, with the teacher's own why lines). */
export function stopOf(w, rand = Math.random) {
    const st = nextStops(w); if (!st.length) return null;
    const s = st[Math.floor(rand() * st.length)], ch = [s.a].concat(s.wrong);
    for (let i = ch.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [ch[i], ch[j]] = [ch[j], ch[i]]; }
    return { work: s.work, ch, a: s.a, move: s.move, why: s.why };
}
