// Fresh numbers templates (js/fresh.js), checked in node: node tools/fresh/fresh.test.mjs [count per template, default 2000]
// Every problem is solved a second, separate way here: the "Find:" problems are read back from the question text and
// worked with this file's own exact arithmetic (BigInt fractions, its own parser); the story and reasoning problems
// each have their own solver below, reading the numbers out of the question. Then the house rules: the answer is one
// of the four choices, no two choices are the same number, the answer lands on A-D evenly, numbers stay in range,
// and nothing reads oddly ("− −", "+ −5" without parentheses, a hyphen for minus, "1{0/4}" ...).
import { TEMPLATES, build, templatesFor } from "../../js/fresh.js";
import { sameAnswer } from "../../js/vaultCore.js";
const N = +process.argv[2] || 2000;
let fails = 0, checks = 0;
const bad = (id, msg, p) => { fails++; if (fails < 40) console.log("FAIL " + id + ": " + msg + (p ? "\n     " + p.q + "  →  " + p.a + "   [" + p.ch.join(" | ") + "]" : "")); };

/* ---------- this file's own exact numbers ---------- */
const bg = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a || 1n; };
const Q = (n, d = 1n) => { n = BigInt(n); d = BigInt(d); if (d < 0n) { n = -n; d = -d; } const g = bg(n, d); return { n: n / g, d: d / g }; };
const qa = (a, b) => Q(a.n * b.d + b.n * a.d, a.d * b.d), qs = (a, b) => Q(a.n * b.d - b.n * a.d, a.d * b.d), qm = (a, b) => Q(a.n * b.n, a.d * b.d), qd = (a, b) => Q(a.n * b.d, a.d * b.n);
const qeq = (a, b) => a.n === b.n && a.d === b.d, qabs = (a) => Q(a.n < 0n ? -a.n : a.n, a.d);
/** Read a number written the bank's way: −3, 2.25, −{3/4}, −1{1/4}. */
function readNum(s) {
    s = s.trim().replace(/−/g, "-"); let m;
    if ((m = /^(-?)(\d+)\{(\d+)\/(\d+)\}$/.exec(s))) return Q((BigInt(m[2]) * BigInt(m[4]) + BigInt(m[3])) * (m[1] ? -1n : 1n), m[4]);
    if ((m = /^(-?)\{(\d+)\/(\d+)\}$/.exec(s))) return Q(BigInt(m[2]) * (m[1] ? -1n : 1n), m[3]);
    if ((m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s))) { const f = m[3] || ""; return Q(BigInt(m[2] + f) * (m[1] ? -1n : 1n), 10n ** BigInt(f.length)); }
    return null;
}
/** Work out an expression like  −{3/4} + (−{1/2})  or  (−2)(3)(−4)  or  −30 ÷ (−5),  left to right with × ÷ first. */
function evalExpr(s) {
    const toks = []; let rest = s.replace(/\)\(/g, ") × (").trim();
    while (rest.length) {
        rest = rest.trimStart(); if (!rest) break;
        let m = /^\((−?[\d.{}\/]+)\)/.exec(rest) || /^(−?\d+\{\d+\/\d+\}|−?\{\d+\/\d+\}|−?\d+(?:\.\d+)?)/.exec(rest);
        if (m) { const v = readNum(m[1]); if (!v) return null; toks.push(v); rest = rest.slice(m[0].length); continue; }
        m = /^[+−×÷]/.exec(rest); if (m) { toks.push(m[0]); rest = rest.slice(1); continue; }
        return null;
    }
    // × and ÷ first
    const st = [toks[0]];
    for (let i = 1; i < toks.length; i += 2) { const op = toks[i], v = toks[i + 1]; if (op === "×" || op === "÷") { const l = st.pop(); if (op === "÷" && v.n === 0n) return null; st.push(op === "×" ? qm(l, v) : qd(l, v)); } else st.push(op, v); }
    let acc = st[0]; for (let i = 1; i < st.length; i += 2) acc = st[i] === "+" ? qa(acc, st[i + 1]) : qs(acc, st[i + 1]);
    return acc;
}
const num = (s) => { const m = /^(−?[\d.{}\/]+)/.exec(String(s)); return m ? readNum(m[1].replace(/\.$/, "")) : null; };
const ints = (q) => [...q.matchAll(/−?\d+(?:\.\d+)?/g)].map((m) => readNum(m[0]));

/* ---------- this file's own algebra: read  3x − 7,  {1/3}(6x + 6),  −2(x − 4) + 5x,  12s + 5h  and work it out ---------- */
/** Value of an expression at the given letters (env {x: Q}), or throws if it can't be read. Implicit multiplication: 3x, 2(x + 1), {1/3}(…). */
function algebra(src, env) {
    const t = src.replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/").replace(/\s+/g, ""); let i = 0;
    const peek = () => t[i], eat = (c) => { if (t[i] !== c) throw new Error("expected " + c + " at " + i + " in " + src); i++; };
    function atom() {
        let m;
        if (peek() === "(") { i++; const v = sum(); eat(")"); return v; }
        if (peek() === "|") { i++; const v = sum(); eat("|"); return qabs(v); }
        const rest = t.slice(i);
        if ((m = /^(\d+)\{(\d+)\/(\d+)\}/.exec(rest)) || (m = /^\{(\d+)\/(\d+)\}/.exec(rest)) || (m = /^\d+(?:\.\d+)?/.exec(rest))) { i += m[0].length; return readNum(m[0]); }
        if ((m = /^[a-z]/.exec(rest))) { i++; if (!(m[0] in env)) throw new Error("no value for " + m[0]); return env[m[0]]; }
        throw new Error("can't read " + rest + " in " + src);
    }
    function factor() { if (peek() === "-") { i++; const v = factor(); return Q(-v.n, v.d); } let v = atom(); while (i < t.length && /[a-z(|]/.test(peek()) && !(peek() === "|" && depthBar())) v = qm(v, atom()); return v; }
    const depthBar = () => (t.slice(0, i).split("|").length - 1) % 2 === 1; // a closing bar, not an opening one
    function prod() { let v = factor(); while (peek() === "*" || peek() === "/") { const op = t[i++], w = factor(); if (op === "/" && w.n === 0n) throw new Error("÷0"); v = op === "*" ? qm(v, w) : qd(v, w); } return v; }
    function sum() { let v = prod(); while (peek() === "+" || peek() === "-") { const op = t[i++], w = prod(); v = op === "+" ? qa(v, w) : qs(v, w); } return v; }
    const v = sum(); if (i !== t.length) throw new Error("left over " + t.slice(i) + " in " + src); return v;
}
const REL = /\s(=|<|>|≤|≥)\s/;
/** "L rel R" → { L, R, rel } with L, R as text. */
function relation(s) { const parts = s.split(REL); if (parts.length !== 3) throw new Error("not one relation: " + s); return { L: parts[0], rel: parts[1], R: parts[2] }; }
/** L − R at the letters given. */
const gap = (e, env) => qs(algebra(e.L, env), algebra(e.R, env));
const holds = (e, env) => { const d = gap(e, env), z = d.n; return { "=": z === 0n, "<": z < 0n, ">": z > 0n, "≤": z <= 0n, "≥": z >= 0n }[e.rel]; };
/** Is a linear equation's answer right, and the only one? */
function linSolved(eqText, v, letter = "x") {
    const e = relation(eqText), at = (n) => gap(e, { [letter]: n });
    return holds(e, { [letter]: v }) && !qeq(at(Q(0)), at(Q(1)));
}
/** Same answer to two linear relations in one letter (as written, not as a string): same gap at three points, up to a positive multiple. */
function sameRelation(a, b, letter) {
    const ea = relation(a), eb = relation(b), flip = { "<": ">", ">": "<", "≤": "≥", "≥": "≤", "=": "=" };
    let ra = ea.rel; if (ra !== eb.rel && flip[ra] !== eb.rel) return false;
    const pts = [Q(0), Q(1), Q(7)].map((n) => [gap(ea, { [letter]: n }), gap(eb, { [letter]: n })]);
    const [a0, b0] = pts.find(([x]) => x.n !== 0n) || []; if (!a0 || b0.n === 0n) return false;
    const k = qd(b0, a0); if (ra !== "=" && ((k.n > 0n) !== (ra === eb.rel))) return false;
    return pts.every(([x, y]) => qeq(qm(x, k), y));
}

/* ---------- a second solver for each template that is not a plain "Find:" ---------- */
const SOLVE = {
    "7.4.g01": (p) => { const x = readNum(/opposite of (.+)\?$/.exec(p.q)[1]); return eqNum(p.a, Q(-x.n, x.d)); },
    "7.4.g02": (p) => num(p.a).n === 0n,
    "7.4.g08": (p) => { const [, a, b] = /between (\S+) and (\S+) on/.exec(p.q); return eqNum(p.a, qabs(qs(readNum(a), readNum(b)))); },
    "7.4.g09": (p) => { const [lo, hi] = ints(p.q); return eqNum(p.a, qabs(qs(hi, lo))) && lo.n < 0n && hi.n > 0n; },
    "7.4.g15": (p) => { const [, n, d] = /\{(\d+)\/(\d+)\}/.exec(p.q); return eqNum(p.a, Q(n, d)) && /^0\.\d+$/.test(p.a); },
    "7.4.g16": (p) => {
        const [, n, d] = /Divide (\d+) ÷ (\d+)/.exec(p.q); let dd = BigInt(d); while (dd % 2n === 0n) dd /= 2n; while (dd % 5n === 0n) dd /= 5n;
        const ends = dd === 1n, [claim, dec] = p.a.split(": ");
        if (ends) return claim === "Ends" && eqNum(dec, Q(n, d));
        // repeating: the shown digits must match long division done here, and the value must be within the last shown place
        const digs = dec.replace("…", "").split(".")[1]; let r = BigInt(n) % BigInt(d), out = "";
        for (let i = 0; i < digs.length; i++) { r *= 10n; out += String(r / BigInt(d)); r %= BigInt(d); }
        return claim === "Repeats" && out === digs && /…$/.test(dec);
    },
    "7.4.g17": (p) => { const [x, y] = ints(p.q.split(" = ")[0]); const v = num(p.a); return qeq(v, qs(x, y)) && /means adding/.test(p.a); },
    "7.4.g18": (p) => {
        const vals = p.ch.map((c) => evalExpr(c)); if (vals.some((v) => !v)) return false;
        const want = /greatest/.test(p.q) ? 1 : -1, cmp = (a, b) => Number(a.n * b.d - b.n * a.d);
        const best = vals.reduce((b, v) => (cmp(v, b) * want > 0 ? v : b));
        return qeq(evalExpr(p.a), best) && vals.filter((v) => qeq(v, best)).length === 1;
    },
    "7.4.g19": (p) => { const [, t0, rate, h] = /temperature is (−?\d+)°F\. It falls ([\d.]+)°F every hour for (\d+) hours/.exec(p.q); return eqNum(p.a, qs(readNum(t0), qm(readNum(rate), Q(h)))); },
    "7.4.g20": (p) => {
        // plug in several values here and check the answer always has the asked sign and every other choice never must
        const [, N, P] = /^(\w) is a negative number and (\w) is a positive/.exec(p.q), want = /must be negative/.test(p.q) ? -1 : 1;
        const vals = [[-1, 1], [-2, 3], [-5, 2], [-0.5, 7], [-9, 0.25]];
        const val = (e, nv, pv) => Function(N, P, "return " + e.replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/").replace(/--/g, "+") + ";")(nv, pv);
        const must = (e) => vals.every(([nv, pv]) => Math.sign(val(e, nv, pv)) === want);
        return must(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !must(c));
    },
    /* ---- 7.5 ---- */
    "7.5.g01": (p) => {
        const [, s0, u, up, dn] = /starts at (−?[\d.]+) (\w+) .*rises ([\d.]+) \w+, then sinks ([\d.]+)/.exec(p.q);
        if (num(p.a).n >= 0n || qa(readNum(s0), readNum(up)).n >= 0n) return false; // stays under water the whole time
        return eqNum(p.a, qs(qa(readNum(s0), readNum(up)), readNum(dn))) && p.a.endsWith(" " + u);
    },
    "7.5.g02": (p) => { const [, a, b] = /has (\S+) on top and (\S+) on the bottom/.exec(p.q); return eqNum(p.a, qd(readNum(a), readNum(b))); },
    "7.5.g03": (p) => { const [, a, b] = /\w+ (\S+) \w+ in (\S+) (hour|minute)/.exec(p.q); return eqNum(p.a, qd(readNum(a), readNum(b))); },
    "7.5.g05": (p) => {
        const [, c, m] = /costs §([\d.]+)\. You have §([\d.]+)\./.exec(p.q), C = readNum(c), M = readNum(m), n = qd(M, C), whole = n.n / n.d, left = qs(M, qm(Q(whole), C));
        const [, an, al] = /^(\d+), with §([\d.]+) left$/.exec(p.a); return BigInt(an) === whole && qeq(readNum(al), left) && left.n * C.d < C.n * left.d;
    },
    "7.5.g06": (p) => {
        const [, expr, claim] = /says (.+) = (−?\d+)\. What/.exec(p.q), right = evalExpr(expr);
        return !!right && eqNum(p.a, right) && !eqNum(claim, right) && /before|first/.test(p.a);
    },
    /* ---- 7.9 ---- */
    "7.9.g01": (p) => linSolved(p.q.replace(/^Solve: /, ""), num(p.a.replace("x = ", ""))),
    "7.9.g02": (p) => linSolved(p.q.replace(/^Solve: /, ""), num(p.a.replace("x = ", ""))),
    "7.9.g03": (p) => {
        let m;
        if ((m = /^(\d+) friends each buy .* and a §(\d+) \w+\. They spend §(\d+)/.exec(p.q))) return eqNum(p.a.replace("§", ""), qs(qd(Q(m[3]), Q(m[1])), Q(m[2])));
        m = /§(\d+) .*plus §(\d+) a (\w+)\. .*(?:paid|was) §(\d+)/.exec(p.q); const n = qd(qs(Q(m[4]), Q(m[1])), Q(m[2]));
        return n.d === 1n && n.n > 0n && eqNum(p.a, n);
    },
    "7.9.g04": (p) => ineqSolved(p.q.replace(/^Solve: /, ""), p.a),
    "7.9.g05": (p) => {
        // do Rosa's steps to the right-hand number and check they land on the x that makes the equation true
        const [, eqn, start] = /To solve (.+) without algebra, \w+ works backward from (−?\d+)\./.exec(p.q); let v = readNum(start);
        for (const [, op, n] of p.a.matchAll(/(Subtract|Add|Divide by|Multiply by) (\d+)/gi)) { const k = Q(n); v = { subtract: qs, add: qa, "divide by": qd, "multiply by": qm }[op.toLowerCase()](v, k); }
        const ok = (a) => { let w = readNum(start); for (const [, op, n] of a.matchAll(/(Subtract|Add|Divide by|Multiply by) (\d+)/gi)) w = { subtract: qs, add: qa, "divide by": qd, "multiply by": qm }[op.toLowerCase()](w, Q(n)); return holds(relation(eqn), { x: w }); };
        return ok(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !ok(c));
    },
    "7.9.g06": (p) => { const [, c, f, M] = /cost §(\d+) each, plus a §(\d+) entry fee\. You can spend at most §(\d+)/.exec(p.q); const n = Number(BigInt(M) - BigInt(f)) / Number(c); return num(p.a).n === BigInt(Math.floor(n)) && Math.floor(n) * c + +f <= +M && (Math.floor(n) + 1) * c + +f > +M; },
    /* ---- 8.11 ---- */
    "8.11.g01": (p) => linSolved(p.q.replace(/^Solve: /, ""), num(p.a.replace("x = ", ""))),
    "8.11.g02": (p) => linSolved(p.q.replace(/^Solve: /, ""), num(p.a.replace("x = ", ""))),
    "8.11.g03": (p) => linSolved(p.q.replace(/^Solve: /, ""), num(p.a.replace("x = ", ""))),
    "8.11.g04": (p) => {
        const e = relation(/does (.+) have\?$/.exec(p.q)[1]), d0 = gap(e, { x: Q(0) }), d1 = gap(e, { x: Q(1) });
        if (!qeq(d0, d1)) { const m = /^One solution: x = (.+)$/.exec(p.a); return !!m && holds(e, { x: readNum(m[1]) }); }
        return p.a === (d0.n === 0n ? "Infinitely many solutions" : "No solution");
    },
    "8.11.g05": (p) => {
        const [, eqn, step, claimed] = /solved (.+)\. The first step was (.+), so x = (−?\d+)\. What/.exec(p.q), x = num(p.a.replace("x = ", ""));
        // the answer solves the real equation; the shown step really gives the claimed (wrong) x; and the shown step is not the same equation
        return linSolved(eqn, x) && linSolved(step, readNum(claimed)) && !holds(relation(eqn), { x: readNum(claimed) });
    },
    "8.11.g06": (p) => {
        const [, fa, ra, fb, rb] = /costs §(\d+) to join plus §(\d+) a \w+\. Plan B costs §(\d+) to join plus §(\d+) a/.exec(p.q).map(Number);
        const m = (fb - fa) / (ra - rb), [, am, ac] = /^(\d+) \w+, §(\d+) each$/.exec(p.a);
        return Number.isInteger(m) && m > 0 && +am === m && +ac === fa + ra * m && +ac === fb + rb * m;
    },
    /* ---- Alg I.11 ---- */
    "AlgI.11.g01": (p) => ineqSolved(p.q.replace(/^Solve: /, ""), p.a),
    "AlgI.11.g02": (p) => {
        const [, lo, l1, mid, h1, hi] = /^Solve: (−?\d+) (<|≤) (.+) (<|≤) (−?\d+)$/.exec(p.q), [, a, l2, h2, b] = /^(\S+) (<|≤) x (<|≤) (\S+)$/.exec(p.a), A = readNum(a), B = readNum(b);
        if (l1 !== l2 || h1 !== h2) return false; // p > 0 here: the symbols carry over
        const at = (v) => algebra(mid, { x: v }), Lo = readNum(lo), Hi = readNum(hi);
        const ends = [at(A), at(B)]; const inside = at(qd(qa(A, B), Q(2)));
        return Number(A.n * B.d - B.n * A.d) < 0 && ((qeq(ends[0], Lo) && qeq(ends[1], Hi)) || (qeq(ends[0], Hi) && qeq(ends[1], Lo))) && inside.n * Lo.d > Lo.n * inside.d && inside.n * Hi.d < Hi.n * inside.d;
    },
    "AlgI.11.g03": (p) => {
        let model, letter, m;
        if ((m = /charges §(\d+) to start plus §(\d+) per mile\. A ride costs §(\d+)/.exec(p.q))) { model = m[1] + " + " + m[2] + "m = " + m[3]; letter = "m"; }
        else if ((m = /costs §(\d+) to join plus §(\d+) per visit\. \w+ can spend at most §(\d+)/.exec(p.q))) { model = m[1] + " + " + m[2] + "v ≤ " + m[3]; letter = "v"; }
        else { m = /has §(\d+) saved and adds §(\d+) each week\. \w+ wants at least §(\d+)/.exec(p.q); model = m[1] + " + " + m[2] + "n ≥ " + m[3]; letter = "n"; }
        return sameRelation(p.a, model, letter) && p.ch.filter((c) => c !== p.a).every((c) => !sameRelation(c, model, letter));
    },
    "AlgI.11.g04": (p) => {
        const e = relation(p.q.replace(/^Solve: /, "")), m = /^x = (\S+) or x = (\S+)$/.exec(p.a); if (!m) return false;
        const [a, b] = [readNum(m[1]), readNum(m[2])];
        // both make it true, they differ, and no third whole number from −60 to 60 does
        const all = []; for (let v = -60; v <= 60; v++) if (holds(e, { x: Q(v) })) all.push(v);
        return holds(e, { x: a }) && holds(e, { x: b }) && !qeq(a, b) && all.length === 2;
    },
    "AlgI.11.g05": (p) => { const [, k, A, u] = /is (\d+) (\w+) longer than it is wide\. Its area is (\d+) square/.exec(p.q).length && (() => { const m = /is (\d+) (\w+) longer than it is wide\. Its area is (\d+) square/.exec(p.q); return [0, +m[1], +m[3], m[2]]; })(); const w = num(p.a); return w.d === 1n && w.n > 0n && Number(w.n) * (Number(w.n) + k) === A && p.a.endsWith(" " + u); },
    "AlgI.11.g06": (p) => {
        const [, v, word, N] = /(\d+) (?:views|bacteria) today|starts with/.test(p.q) && /(?:has|with) (\d+) \w+.*?(doubles|triples).*more than ([\d,]+)\?/.exec(p.q), k = word === "doubles" ? 2 : 3, lim = +N.replace(/,/g, "");
        let n = 0, amt = +v; while (amt <= lim) { amt *= k; n++; } return num(p.a).n === BigInt(n);
    },
    /* ---- Alg I.13 ---- */
    "AlgI.13.g01": (p) => {
        const [, a, b] = /system (.+) and (.+)\?$/.exec(p.q), ea = relation(a), eb = relation(b);
        const pt = (c) => { const m = /^\((−?\d+), (−?\d+)\)$/.exec(c); return { x: readNum(m[1]), y: readNum(m[2]) }; };
        const ok = (c) => holds(ea, pt(c)) && holds(eb, pt(c));
        return ok(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !ok(c));
    },
    "AlgI.13.g02": (p) => systemSolved(p),
    "AlgI.13.g03": (p) => systemSolved(p),
    "AlgI.13.g04": (p) => {
        let m, model, L;
        if ((m = /at most §(\d+) on shirts \(§(\d+) each\) and hats \(§(\d+) each\)/.exec(p.q))) { model = m[2] + "s + " + m[3] + "h ≤ " + m[1]; L = ["s", "h"]; }
        else { m = /quizzes are worth (\d+) points and projects are worth (\d+) points\. You need at least (\d+)/.exec(p.q); model = m[1] + "q + " + m[2] + "p ≥ " + m[3]; L = ["q", "p"]; }
        const same = (c) => { try { const a = relation(c), b = relation(model); if (a.rel !== b.rel) return false; return [[0, 0], [1, 0], [0, 1], [3, 5]].every(([u, w]) => qeq(gap(a, { [L[0]]: Q(u), [L[1]]: Q(w) }), gap(b, { [L[0]]: Q(u), [L[1]]: Q(w) }))); } catch { return false; } };
        return same(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !same(c));
    },
    "AlgI.13.g05": (p) => {
        const [, a, b, M] = /cost §(\d+) and hats cost §(\d+)\. With a §\d+ budget, the constraint is .* ≤ (\d+), where/.exec(p.q).map(Number);
        const viable = (c) => { const m = /^([\d.]+) shirts? and ([\d.]+) hats?$/.exec(c); const s = +m[1], h = +m[2]; return Number.isInteger(s) && Number.isInteger(h) && a * s + b * h <= M; };
        return viable(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !viable(c));
    },
    "AlgI.13.g06": (p) => {
        const [, T, M, a, s] = /sold (\d+) tickets for §([\d,]+)\. Adult tickets cost §(\d+) and student tickets cost §(\d+)/.exec(p.q).map((v) => +String(v).replace(/,/g, ""));
        const A = (M - s * T) / (a - s); return Number.isInteger(A) && A >= 0 && A <= T && num(p.a).n === BigInt(A);
    },
};
/** "Solve: 3x + 1 < 7" with answer "x < 2": the boundary makes both sides equal, and a point on each side agrees with the answer. */
function ineqSolved(text, ans) {
    const e = relation(text), m = /^x (<|>|≤|≥) (.+)$/.exec(ans); if (!m) return false;
    const v = readNum(m[2]), a = { L: "x", rel: m[1], R: m[2] };
    if (gap(e, { x: v }).n !== 0n) return false;
    if ((e.rel === "<" || e.rel === ">") !== (m[1] === "<" || m[1] === ">")) return false;
    return [Q(-1), Q(1), Q(1, 2n), Q(-7)].every((dx) => holds(e, { x: qa(v, dx) }) === holds(a, { x: qa(v, dx) }));
}
/** "Solve the system: E1 and E2." with answer (x, y): it makes both true, no other choice does, and the system has only one solution. */
function systemSolved(p) {
    const [, a, b] = /system: (.+) and (.+)\. Give/.exec(p.q), ea = relation(a), eb = relation(b);
    const pt = (c) => { const m = /^\((−?[\d{}\/]+), (−?[\d{}\/]+)\)$/.exec(c); return m && { x: readNum(m[1]), y: readNum(m[2]) }; };
    const ok = (c) => { const v = pt(c); return !!v && holds(ea, v) && holds(eb, v); };
    // one solution: the two left-minus-right forms are not multiples of each other (determinant of the x and y parts)
    const co = (e) => { const z = gap(e, { x: Q(0), y: Q(0) }); return [qs(gap(e, { x: Q(1), y: Q(0) }), z), qs(gap(e, { x: Q(0), y: Q(1) }), z)]; };
    const [[a1, b1], [a2, b2]] = [co(ea), co(eb)]; const det = qs(qm(a1, b2), qm(a2, b1));
    return ok(p.a) && det.n !== 0n && p.ch.filter((c) => c !== p.a).every((c) => !ok(c));
}

function eqNum(text, v) { const t = num(text); return !!t && qeq(t, v); }

/* ---------- Phase 7A solvers live in their own files (one per template file); they get this file's helpers ---------- */
const H = { Q, qa, qs, qm, qd, qeq, qabs, readNum, evalExpr, num, ints, algebra, relation, gap, holds, linSolved, sameRelation, ineqSolved, systemSolved, eqNum };
for (const f of ["fresh7a", "fresh7c", "fresh7d", "fresh8a", "fresh8c", "fresh8d", "freshA1b", "freshA1c", "fresh6a", "fresh6b", "freshA1d", "freshA1e"]) {
    const { SOLVE: more } = await import("./solve-" + f + ".mjs");
    for (const [id, fn] of Object.entries(more)) SOLVE[id] = (p) => fn(p, H);
}
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;   // ONLY=7.1.,7.2. runs just those templates

/* ---------- run ---------- */
for (const t of TEMPLATES) {
    if (ONLY && !ONLY.some((o) => t.id.startsWith(o))) continue;
    const pos = [0, 0, 0, 0]; let made = 0;
    for (let i = 0; i < N; i++) {
        const p = build(t.id, "test" + i); if (!p) { bad(t.id, "no problem from seed " + i); continue; }
        made++; checks++;
        // 1. the answer, solved a second way
        let ok;
        if (SOLVE[t.id]) { try { ok = SOLVE[t.id](p); } catch (e) { ok = false; if (process.env.DEBUG) console.log(e.message); } }
        else { const m = /^Find: (.+)$/.exec(p.q); let v = m && evalExpr(m[1]); if (m && !v) { try { v = algebra(m[1], {}); } catch { v = null; } } ok = !!v && eqNum(p.a, v); }
        if (!ok) bad(t.id, "the answer does not check", p);
        // 2. four different choices with the answer among them
        if (p.ch.length !== 4 || !p.ch.includes(p.a)) bad(t.id, "the answer is not one of four choices", p);
        for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) if (p.ch[a] === p.ch[b] || sameAnswer(p.ch[a], p.ch[b], [])) bad(t.id, "two choices are the same: " + p.ch[a] + " / " + p.ch[b], p);
        // 3. a wrong choice must not be marked right by the answer checker
        p.ch.filter((c) => c !== p.a).forEach((c) => { if (sameAnswer(c, p.a, [])) bad(t.id, "a wrong choice checks as right: " + c, p); });
        pos[p.ch.indexOf(p.a)]++;
        // 4. how it reads
        const all = [p.q, p.a, ...p.ch, ...p.st].join(" ¦ ");
        if (/−\s*−|\+\s*−|×\s*−|÷\s*−/.test(all.replace(/\(−/g, "("))) bad(t.id, "a sign right after an operation without parentheses", p);
        if (/(^|[\s(])-\d/.test(all)) bad(t.id, "a hyphen used for minus", p);
        if (/\{0\/|\{(\d+)\/1\}|−0(?![.\d])|NaN|undefined|Infinity|null/.test(all)) bad(t.id, "reads oddly (0 on top, over 1, −0, NaN …)", p);
        if (p.q.length > 400 || p.a.length > 200 || p.ch.some((c) => c.length > 80) || p.st.some((s) => s.length > 200)) bad(t.id, "too long for an assignment", p);
        if (!p.st.length) bad(t.id, "no steps", p);
        if (p.st.some((s) => s.includes("= " + p.a))) bad(t.id, "a step gives the answer away", p);
        // 5. numbers in range for the level
        const big = Math.max(...ints(p.q).map((v) => Math.abs(Number(v.n) / Number(v.d))));
        if (big > (t.maxNum ?? (t.lvl === 1 ? 150 : 1000))) bad(t.id, "a number too big for level " + t.lvl + ": " + big, p);
    }
    // 6. the answer lands on A, B, C and D evenly (each between 20% and 30% of the problems)
    const share = pos.map((n) => n / made);
    const tol = Math.max(0.05, 3.5 * Math.sqrt(0.1875 / made)); if (share.some((s) => Math.abs(s - 0.25) > tol)) bad(t.id, "answer positions uneven: " + share.map((s) => Math.round(s * 100) + "%").join(" "));
    // 7. variety: how many different problems N seeds made
    const seen = new Set(); for (let i = 0; i < N; i++) { const b = build(t.id, "test" + i); if (!b) continue; seen.add(b.q + "¦" + b.ch.slice().sort().join("|")); }
    if (seen.size < Math.min(N, 40) * 0.6) bad(t.id, "too little variety: " + seen.size + " different problems from " + N);
    console.log((fails ? "     " : "ok   ") + t.id + " L" + t.lvl + " " + t.name + ": " + made + " problems, " + seen.size + " different, answer at A-D " + share.map((s) => Math.round(s * 100) + "%").join("/"));
}
// the same seed builds the same problem (the teacher's page rebuilds what a student saw)
const a1 = JSON.stringify(build("7.4.g04", "Ava|x")), a2 = JSON.stringify(build("7.4.g04", "Ava|x")); checks++; if (a1 !== a2) bad("all", "the same seed built two different problems");
checks++; if (templatesFor("7.4", [3]).length < 4 || templatesFor("7.4").some((t) => t.std !== "7.4")) bad("all", "levels");
console.log(fails ? fails + " FAILED" : "fresh numbers: " + TEMPLATES.length + " templates, " + checks + " problems checked, all passed");
process.exit(fails ? 1 : 0);
