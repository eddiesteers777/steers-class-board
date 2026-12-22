/* ==========================================
   Anchor Board — "Predict, then check" on a student's copy of a math tool (Eddie, 2026-12-02: "what's going to help
   them understand the topic more").

   A student's own copy of a tool starts with the answer hidden. The student types a guess and taps Check; this file
   reads the guess the way a student writes it (2x + 1, y = −1/2x + 3, 1 1/4, 36π, (2, 3), no solution) and says
   whether it matches. Pure: no DOM, so it runs in node tests.

   An answer is one of:
     { t: "val", v: [numbers], round: true }   a number; any of v counts; round lets 6.40 stand for √41
     { t: "fn", f }                            a rule in x: 2x + 1 and 1 + 2x both count
     { t: "fn", f, ce }                        the same; ce(g) names an x where the guess g and the rule differ (fnTry)
     { t: "fn", f, simple: true }              the same, but it must be as simple as it gets: one x term, one number, no parentheses
     { t: "xline", x }                         a vertical line, x = 3
     { t: "pt", x, y } | { t: "none" } | { t: "many" }   a system's answer
     { t: "reg", ok, why, none }               any point that works in both inequalities: ok([x, y]); why([x, y]) says which
                                               one it misses; none when no point works
     { t: "pair", v: [a, b] }                  two numbers in order: 15 and 25
     { t: "set", v: [numbers], bad: [numbers] } every answer of an equation, any order, or "no solution" when v is empty;
                                               bad are extraneous answers, named when a student includes one
     { t: "pick", v: "A" | "B" | "same", what } which of two: "A", "function B", "A > B", "the same"
     { t: "word", v: [names], near: [names] }  a shape's name: "rectangle", "a square", "it's a circle"; near are names
                                               that are true but not the most exact (a square is a rectangle)
========================================== */
import { buildList, calcValue } from "./graphCalc.js?v=1";
import * as M from "./manipCore.js?v=32";
import { solInfo, solAnswer, solSteps, solQ } from "./solidCore.js?v=2";

const XS = [-3, -1.5, 0, 1, 2.5, 4];
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

/** A student's text, tidied: mixed numbers read as one number (1 1/4 is 1 + 1/4, not 1 × 1/4), units and "≈ …" dropped. */
export function tidy(text) {
    let s = String(text || "").replace(/[−–—]/g, "-").trim();
    s = s.split("≈")[0].trim();
    s = s.replace(/(^|[^\d.\w)])(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)/g, (m, pre, neg, w, n, d) => pre + "(" + neg + "(" + w + "+" + n + "/" + d + "))");
    s = s.replace(/\s*(cubic\s+)?\b(mm|cm|m|km|in|inches|ft|feet|yd|yards|units?|degrees|deg)\b\s*(\^?\s*[23]|[²³])?\s*\.?$/i, "");
    s = s.replace(/°\s*$/, "");
    return s.trim();
}

/** A number from the student's text, or null. "x = 5", "5", "-1/2", "1 1/4", "36π", "√41", "37.5%" all read. */
export function readNum(text) {
    let s = tidy(text).replace(/^[a-z]\s*=\s*/i, "");
    if (!s) return null;
    const r = calcValue(s);
    return r && typeof r.v === "number" && Number.isFinite(r.v) ? r.v : null;
}
const decimals = (text) => { const m = /\.(\d+)/.exec(tidy(text)); return m ? m[1].length : 0; };

/** A rule in x from "y = 2x + 1", "f(x) = 2x+1", "2x + 1" or "2(x + 3)", as a function; or null. */
export function readFn(text) {
    let s = tidy(text).replace(/^[a-wz]\s*\(\s*x\s*\)\s*=/i, "y =");
    if (!s) return null;
    const row = buildList([{ t: s }]).rows[0];
    if (row && row.kind === "fn" && typeof row.f === "function") return row.f;
    if (row && row.kind === "val") { const v = row.value; return () => v; }
    return null;
}
/** x = 3 as 3, or null. */
function readXLine(text) {
    const m = /^\s*x\s*=\s*(.+)$/i.exec(tidy(text)); if (!m) return null;
    return readNum(m[1]);
}
/** (2, 3), "x = 2, y = 3", "2, 3" as [x, y], or null. */
export function readPt(text) {
    const s = tidy(text);
    const xy = /x\s*=\s*([^,;]+)[,;]?\s*(?:and\s*)?y\s*=\s*(.+)$/i.exec(s);
    if (xy) { const x = readNum(xy[1]), y = readNum(xy[2]); return x != null && y != null ? [x, y] : null; }
    let t = s; if (/^\(.*\)$/.test(t)) t = t.slice(1, -1);
    let d = 0, at = -1; for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === "(") d++; else if (c === ")") d--; else if (c === "," && !d) { if (at >= 0) return null; at = i; } }
    if (at < 0) return null;
    const x = readNum(t.slice(0, at)), y = readNum(t.slice(at + 1));
    return x != null && y != null ? [x, y] : null;
}
/** Every number in the text, in order: "girls 15, boys 25" -> [15, 25]. */
export function readNums(text) {
    const s = tidy(text), out = [];
    (s.match(/-?\d+(?:\.\d+)?(?:\s*\/\s*\d+)?/g) || []).forEach((t) => { const v = readNum(t); if (v != null) out.push(v); });
    return out;
}
const NONE = /\b(no\s*solutions?|none|never|parallel|don'?t\s*cross|do\s*not\s*cross|no\s*answer)\b/i;
const MANY = /\b(infinite(ly)?|infinity|∞|many|all\s*(real\s*)?(numbers|points)?|same\s*(line|function)|every)\b/i;

/** Is a rule in x the same as f? (checked at six values of x) */
function sameFn(g, f) { return XS.every((x) => { const a = g(x), b = f(x); return Number.isFinite(a) && Number.isFinite(b) && near(a, b); }); }
const slopeOf = (f) => f(1) - f(0), startOf = (f) => f(0);
const isLinear = (f) => XS.every((x) => near(f(x), f(0) + slopeOf(f) * x));

/** Check a guess against an answer. Returns { ok, read, msg }: read false means the text didn't read as that kind of answer. */
export function checkGuess(ans, text) {
    const raw = String(text || "").trim();
    if (!raw) return { ok: false, read: false, msg: "Type your guess first." };
    if (ans.t === "val") {
        const v = readNum(raw);
        if (v == null) return { ok: false, read: false, msg: "I couldn't read that number. Try one like " + (ans.eg || "12") + "." };
        const d = decimals(raw), tol = ans.round && d >= 1 ? 0.5 * Math.pow(10, -d) + 1e-9 : 0;
        const ok = ans.v.some((a) => near(v, a) || (tol && Math.abs(v - a) <= tol));
        return { ok, read: true, msg: ok ? "" : "Not yet. Look at the picture again, then try once more." };
    }
    if (ans.t === "fn" || ans.t === "xline") {
        const xl = readXLine(raw);
        if (ans.t === "xline") return xl != null && near(xl, ans.x) ? { ok: true, read: true, msg: "" } : { ok: false, read: xl != null || !!readFn(raw), msg: "Not yet. Every point on this line has the same x." };
        if (xl != null) return { ok: false, read: true, msg: "x = " + raw.split("=")[1].trim() + " is a straight-up-and-down line. This one is y = …" };
        const g = readFn(raw);
        if (!g) return { ok: false, read: false, msg: "I couldn't read that. Try one like " + (ans.eg || "y = 2x + 1") + "." };
        if (sameFn(g, ans.f)) {
            if (ans.simple) {   // the same value, but is it as simple as it gets? one x term, one number, no parentheses
                const t = raw.replace(/^\s*y\s*=/i, "").replace(/\s/g, "").replace(/[−–]/g, "-");
                if (/[()]/.test(t)) return { ok: false, read: true, msg: "That's equal, but write it without the parentheses." };
                const terms = t.split(/(?=[+-])/).filter((x) => x && x !== "+" && x !== "-"), xs = terms.filter((x) => /x/i.test(x)).length;
                if (xs > 1 || terms.length - xs > 1) return { ok: false, read: true, msg: "That's equal. Now combine like terms: " + (xs > 1 ? "the x terms" + (terms.length - xs > 1 ? " and the numbers" : "") : "the numbers") + " into one each." };
            }
            return { ok: true, read: true, msg: "" };
        }
        const c = ans.ce ? ans.ce(g) : null, sg = (v) => (v < 0 ? "−" + Math.abs(v) : String(v));
        const at = c && !c.ok ? "At x = " + sg(c.x) + " your rule gives " + (c.mine == null ? "no number" : sg(c.mine)) + ", but the machine gives " + sg(c.real) + ". " : "";
        if (isLinear(ans.f) && isLinear(g)) {
            const sOk = near(slopeOf(g), slopeOf(ans.f)), bOk = near(startOf(g), startOf(ans.f));
            if (sOk && !bOk) return { ok: false, read: true, msg: at + "The slope is right. Check where it crosses the y-axis." };
            if (bOk && !sOk) return { ok: false, read: true, msg: at + "It starts in the right place. Check the slope: rise ÷ run." };
        }
        return { ok: false, read: true, msg: at ? at + "Try " + sg(c.x) + " in the machine." : "Not yet. Try a value of x in your rule and see if it fits." };
    }
    if (ans.t === "pt" || ans.t === "none" || ans.t === "many") {
        if (NONE.test(raw)) return ans.t === "none" ? { ok: true, read: true, msg: "" } : { ok: false, read: true, msg: "Not yet. Look again: do the lines ever meet?" };
        if (MANY.test(raw)) return ans.t === "many" ? { ok: true, read: true, msg: "" } : { ok: false, read: true, msg: "Not yet. Are they really the same line?" };
        const p = readPt(raw);
        if (!p) return { ok: false, read: false, msg: "Write a point like (2, 3), or no solution, or infinitely many." };
        if (ans.t !== "pt") return { ok: false, read: true, msg: "Not yet. Look again at where the lines go." };
        const ok = near(p[0], ans.x) && near(p[1], ans.y);
        if (ok) return { ok, read: true, msg: "" };
        if (near(p[0], ans.y) && near(p[1], ans.x)) return { ok: false, read: true, msg: "Close: x comes first, then y." };
        return { ok: false, read: true, msg: "Not yet. Put your point into both equations to check it." };
    }
    if (ans.t === "reg") {
        if (NONE.test(raw)) return ans.none ? { ok: true, read: true, msg: "" } : { ok: false, read: true, msg: "Not yet. Look again: is there a place where both shadings overlap?" };
        const p = readPt(raw);
        if (!p) return { ok: false, read: false, msg: "Write a point like (2, 3), or no solution." };
        if (ans.none) return { ok: false, read: true, msg: "Not yet. Put your point into both inequalities: does it really work in both?" };
        return ans.ok(p) ? { ok: true, read: true, msg: "" } : { ok: false, read: true, msg: ans.why(p) };
    }
    if (ans.t === "pair") {
        const n = readNums(raw);
        if (n.length < 2) return { ok: false, read: false, msg: "Give both numbers, like " + (ans.eg || "15 and 25") + "." };
        const ok = near(n[0], ans.v[0]) && near(n[1], ans.v[1]);
        if (!ok && near(n[0], ans.v[1]) && near(n[1], ans.v[0])) return { ok: false, read: true, msg: "Those numbers are right, but in the wrong order." };
        return { ok, read: true, msg: ok ? "" : "Not yet. How much is one unit? Start there." };
    }
    if (ans.t === "set") {
        if (NONE.test(raw)) return ans.v.length ? { ok: false, read: true, msg: "Not yet. Try a value of x on the line: does one work?" } : { ok: true, read: true, msg: "" };
        const bits = raw.split(/\s*(?:,|;|\bor\b|\band\b|&)\s*/i).filter(Boolean), each = bits.map(readNum);
        const n = each.every((v) => v != null) ? each : readNums(raw.replace(/\b[a-z]\s*=/gi, " "));
        if (!n.length) return { ok: false, read: false, msg: "Write your answers like " + (ans.eg || "x = 1 or x = 7") + ", or no solution." };
        const has = (L, v) => L.some((a) => near(v, a)), u = n.filter((v, i) => !n.slice(0, i).some((w) => near(v, w)));
        if (u.some((v) => has(ans.bad || [], v))) return { ok: false, read: true, msg: "One of those is extraneous. Put it back in: is the right side negative there?" };
        if (u.length === ans.v.length && u.every((v) => has(ans.v, v))) return { ok: true, read: true, msg: "" };
        if (u.every((v) => has(ans.v, v))) return { ok: false, read: true, msg: "That one works. Is there another? Try the other case." };
        return { ok: false, read: true, msg: "Not yet. Split it into two cases, solve each, then check each answer." };
    }
    if (ans.t === "pick") {
        const t = tidy(raw).toLowerCase().replace(/\bfunctions?\b/g, " ");
        let v = null;
        if (/\b(same|equal|neither|tie|both)\b/.test(t)) v = "same";
        else if (/\ba\s*>\s*b\b|\bb\s*<\s*a\b/.test(t)) v = "A";
        else if (/\bb\s*>\s*a\b|\ba\s*<\s*b\b/.test(t)) v = "B";
        else { const L = /\b([ab])\b/.exec(t); if (L) v = L[1].toUpperCase(); }
        if (!v) return { ok: false, read: false, msg: "Answer A, B, or the same." };
        const ok = v === ans.v;
        return { ok, read: true, msg: ok ? "" : ans.what === "start" ? "Not yet. Find y when x = 0 for each one, then compare." : "Not yet. For each one, how much does y change when x goes up 1? Then compare." };
    }
    if (ans.t === "word") {
        const t = " " + raw.toLowerCase().replace(/[^a-z ]+/g, " ").replace(/\b(it|its|is|a|an|the|shape|slice|cross|section|i|think)\b/g, " ").replace(/\s+/g, " ").trim() + " ";
        const has = (w) => t.includes(" " + w + " ") || t.includes(" " + w + "s ");
        if (ans.v.some(has)) return { ok: true, read: true, msg: "" };
        if ((ans.near || []).some(has)) return { ok: false, read: true, msg: "True, but there's a more exact name. Check its sides and corners." };
        return { ok: false, read: true, msg: "Not yet. Count the slice's sides and look at its corners, then try once more." };
    }
    return { ok: false, read: false, msg: "" };
}

/* ---------- what each tool asks a student ---------- */
const fv = (f) => f[0] / f[1];
const Q = (q, ans, show, lock, open) => ({ q, ans, show, lock: lock || (() => {}), open: open || (() => {}) });
/** The question one tool's copy asks, its answer, and how to hide and show the answer in the tool; or null when the
    tool has nothing to guess right now (a calculator, a spinner, a rule the student is making up). */
export function guessFor(k, T) {
    if (!T) return null;
    if (k === "balance") {
        if (M.isIneq(T)) return null;
        const v = M.solveOf(T.e), fr = M.fracText((() => { const n = T.e[3] - T.e[1], d = T.e[0] - T.e[2], g = M.gcd(n, d), s = d < 0 ? -1 : 1; return [s * n / g, s * d / g]; })());
        return Q("Guess x first. Then solve it on the scale to check.", { t: "val", v: [v], eg: "x = 5" }, "x = " + fr);
    }
    if (k === "line") {
        const o = M.lineOf(T);
        const ans = o.vert ? { t: "xline", x: o.x } : { t: "fn", f: (x) => fv(o.m) * x + fv(o.b), eg: "y = 2x + 1" };
        return Q("What's the equation of this line?", ans, M.lineEq(T), (L) => { L.eq = false; }, (L) => { L.eq = true; });
    }
    if (k === "area") {
        if (T.m !== "exp") return null;
        return Q("Write " + M.exFactored(T.a, T.b, T.c) + " without the parentheses.", { t: "fn", f: (x) => T.a * T.b * x + T.a * T.c, eg: M.exLin(2, 3) }, M.exFactored(T.a, T.b, T.c) + " = " + M.exExpanded(T.a, T.b, T.c),
            (E) => { E.hide = true; E.rv = [false, false]; }, (E) => { E.rv = [true, true]; });
    }
    if (k === "counters") {
        if (T.m !== "expr") return null;
        const [A, B] = M.xtAns(T), eg = [[2, 1], [-1, 4], [3, -2]].find(([a, b]) => a !== A || b !== B);
        return Q("Write " + M.xtProb(T) + " as simply as you can.", { t: "fn", f: (x) => A * x + B, simple: true, eg: M.xtLin(eg[0], eg[1]) }, M.xtProb(T) + " = " + M.xtLin(A, B),
            (K) => { K.s = Math.min(K.s, 3); }, (K) => { K.s = 4; });
    }
    if (k === "nl" && T.m === "abs") {
        const C = M.abCases(T), all = C.filter((c) => c.x).map((c) => fv(c.x));
        const eg = [[0, 6], [-2, 5], [-8, 10]].find((e) => !e.some((v) => all.some((a) => near(a, v)))) || [-8, 10];   // an example that isn't an answer
        const ans = { t: "set", v: M.abSols(T).map(fv), bad: C.filter((c) => c.x && !c.ok).map((c) => fv(c.x)), eg: "x = " + M.fracText([eg[0], 1]) + " or x = " + eg[1] };
        return Q("Solve " + M.abEq(T) + ", then check each answer. (or: no solution)", ans, M.abEq(T) + ": " + M.abAns(M.abSols(T)),
            (N) => { N.hide = true; N.rv = false; N.xs = 0; }, (N) => { N.rv = true; N.xs = 3; });
    }
    if (k === "nl") {
        const v = T.m === "dist" ? Math.abs(T.b - T.a) / T.d : M.nlEnd(T) / T.d;
        return Q(T.m === "dist" ? "How far apart are the two points?" : "What is " + M.nlSum(T, true).replace(/ = \?$/, "") + "?", { t: "val", v: [v], eg: T.f === "dec" ? "2.5" : "1 1/4" }, M.nlSum(T, false),
            (N) => { N.hide = true; N.rv = false; }, (N) => { N.rv = true; });
    }
    if (k === "sys" && T.iq) {
        const kind = M.sysIqKind(T), inn = (p) => [0, 1].map((i) => M.sysIn(T, i, p));
        const ans = { t: "reg", eg: "(1, 6)", none: kind === "none", ok: (p) => inn(p).every(Boolean),
            why: (p) => { const w = inn(p); return w[0] || w[1] ? "That works in line " + (w[0] ? 1 : 2) + "'s inequality, but not line " + (w[0] ? 2 : 1) + "'s." : "That point works in neither inequality. Try one on the shaded side of both."; } };
        return Q("Name a point that works in both inequalities (or: no solution)", ans, kind === "none" ? "No solution" : kind === "line" ? "Any point on the line" : "Any point where both shadings overlap",
            (S) => { S.hide = true; S.rv = false; S.ss = 0; }, (S) => { S.rv = true; });
    }
    if (k === "sys") {
        const r = M.sysSolve(T), ans = r.kind === "one" ? { t: "pt", x: fv(r.x), y: fv(r.y), eg: "(2, 5)" } : { t: r.kind, eg: "(2, 5)" };
        return Q("Where do the lines cross? (or: no solution, infinitely many)", ans, M.sysAns(T), (S) => { S.hide = true; S.rv = false; S.ss = 0; }, (S) => { S.rv = true; });
    }
    if (k === "tape") {
        const lock = (S) => { if (S.s > 1) S.s = 1; }, open = (S) => { S.s = 2; };
        if (T.m === "pct") {
            const v = M.tpPct(T.p), a = T.p.ask;
            return Q(M.tpPctQ(T.p), { t: "val", v: a === "part" ? [v.part] : a === "whole" ? [v.whole] : [v.pct, v.pct / 100], eg: a === "pct" ? "30%" : "24" }, M.tpPctA(T.p), lock, open);
        }
        const v = M.tpRat(T.r), [na, nb] = M.TP_CTX[T.r.c];
        return Q(M.tpRatQ(T.r) + (T.r.ask === "one" ? "" : " (" + na.toLowerCase() + " first)"), T.r.ask === "one" ? { t: "val", v: [v.B], eg: "20" } : { t: "pair", v: [v.A, v.B], eg: "12 and 20" }, M.tpRatA(T.r), lock, open);
    }
    if (k === "vol") {
        const o = M.volOf(T), n = M.volN(T);
        const ans = T.ask === "v" ? { t: "val", v: [(Math.PI * o.n) / o.d, (3.14 * o.n) / o.d], round: true, eg: T.pi === "pi" ? M.piText(12) : "37.68" } : { t: "val", v: [T.ask === "h" ? o.h : o.r], eg: "4" };
        return Q(M.volQ(T), ans, M.volA(T), (V) => { if (V.s > n - 1) V.s = n - 1; }, (V) => { V.s = n; });
    }
    if (k === "sol") {
        if (T.v === "net" || T.v === "fill") {   // Dec 22: the net's surface area, or the volume
            const A = solAnswer(T), n = solSteps(T).length, u = T.v === "net" ? " units²" : " units³";
            return Q(solQ(T), { t: "val", v: A.pi ? [A.v, A.alt] : [A.v], round: true, eg: A.pi ? M.piText(12) : "52" }, A.text + u, (S) => { if (S.s > n - 1) S.s = n - 1; }, (S) => { S.s = n; });
        }
        const i = solInfo(T);
        if (i.kind === "none" || i.kind === "curved") return null;   // a curved shape with straight sides has no one word to guess
        const noun = i.name.split(" ").pop(), v = [i.name, noun].concat(i.name === "ellipse" ? ["oval"] : []);   // "triangle" is enough for an isosceles one
        return Q("What shape is the slice?", { t: "word", v, near: i.also.filter((w) => !v.includes(w)), eg: "pentagon" }, i.name.charAt(0).toUpperCase() + i.name.slice(1), (S) => { S.name = false; }, (S) => { S.name = true; });
    }
    if (k === "circ") {
        const o = M.circOf(T), n = M.circN(T), a = T.ask;
        const ans = a === "C" ? { t: "val", v: [Math.PI * o.c, 3.14 * o.c], round: true, eg: T.pi === "pi" ? M.piText(10) : "31.4" }
            : a === "A" ? { t: "val", v: [Math.PI * o.a, 3.14 * o.a], round: true, eg: T.pi === "pi" ? M.piText(25) : "78.5" } : { t: "val", v: [a === "d" ? o.d : o.r], eg: "6" };
        return Q(M.circQ(T), ans, M.circA(T), (V) => { if (V.s > n - 1) V.s = n - 1; }, (V) => { V.s = n; });
    }
    if (k === "fn") {
        if (T.m !== "mach" || !T.hide) return null;
        return Q("What's the mystery rule? Try some inputs, then guess.", { t: "fn", f: (x) => M.fnOut(T, x), eg: "y = 2x + 1", ce: (g) => M.fnTry(T, g) }, "y = " + M.fnRule(T), (F) => { F.hide = true; }, (F) => { F.hide = false; });
    }
    if (k === "ratio") {
        if (T.m !== "rate") return null;
        const u = M.rtUnit(T), c = M.RT_CTX[T.c];
        return Q("How many " + c[2] + " for 1 " + c[1] + "?", { t: "val", v: [M.rtv(u.yx)], eg: "3" }, M.rtRate(T, false), (R) => { R.hide = true; R.rv = false; }, (R) => { R.rv = true; });
    }
    if (k === "cmp") {
        const lock = (C) => { C.hide = true; C.rv = [false, false, false]; }, open = (C) => { C.rv[M.CF_ASKS.indexOf(C.ask)] = true; };
        if (T.ask === "meet") {
            const r = M.cfMeet(T), ans = r.kind === "one" ? { t: "pt", x: fv(r.x), y: fv(r.y), eg: "(2, 5)" } : { t: r.kind, eg: "(2, 5)" };
            return Q("Where do A and B meet? (or: never)", ans, M.cfMeetText(T), lock, open);
        }
        const r = T.ask === "rate" ? M.cfRate(T) : M.cfStart(T), what = T.ask === "rate" ? "rate of change" : "starting value";
        return Q("Which has the greater " + what + ", A or B? (or: the same)", { t: "pick", v: r.kind, what: T.ask, eg: "A" }, M.cfVerdict(T, T.ask) + " (A " + M.fracText([r.a, 1]) + ", B " + M.fracText([r.b, 1]) + ")", lock, open);
    }
    if (k === "pyth") {
        const o = M.pyOf(T);
        return Q("How long is the hypotenuse, c?", { t: "val", v: [o.c], round: true, eg: o.whole ? "5" : "√" + o.c2 }, "c = " + (o.whole ? o.cText : o.cText + " ≈ " + o.c.toFixed(2)), (P) => { P.c = false; }, (P) => { P.c = true; });
    }
    return null;
}
