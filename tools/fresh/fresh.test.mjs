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
};
function eqNum(text, v) { const t = num(text); return !!t && qeq(t, v); }

/* ---------- run ---------- */
for (const t of TEMPLATES) {
    const pos = [0, 0, 0, 0]; let made = 0;
    for (let i = 0; i < N; i++) {
        const p = build(t.id, "test" + i); if (!p) { bad(t.id, "no problem from seed " + i); continue; }
        made++; checks++;
        // 1. the answer, solved a second way
        let ok;
        if (SOLVE[t.id]) { try { ok = SOLVE[t.id](p); } catch (e) { ok = false; } }
        else { const m = /^Find: (.+)$/.exec(p.q); const v = m && evalExpr(m[1]); ok = !!v && eqNum(p.a, v); }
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
        if (big > (t.lvl === 1 ? 150 : 1000)) bad(t.id, "a number too big for level " + t.lvl + ": " + big, p);
    }
    // 6. the answer lands on A, B, C and D evenly (each between 20% and 30% of the problems)
    const share = pos.map((n) => n / made);
    const tol = Math.max(0.05, 3.5 * Math.sqrt(0.1875 / made)); if (share.some((s) => Math.abs(s - 0.25) > tol)) bad(t.id, "answer positions uneven: " + share.map((s) => Math.round(s * 100) + "%").join(" "));
    // 7. variety: how many different problems N seeds made
    const seen = new Set(); for (let i = 0; i < N; i++) { const b = build(t.id, "test" + i); seen.add(b.q + "¦" + b.ch.slice().sort().join("|")); }
    if (seen.size < Math.min(N, 40) * 0.6) bad(t.id, "too little variety: " + seen.size + " different problems from " + N);
    console.log((fails ? "     " : "ok   ") + t.id + " L" + t.lvl + " " + t.name + ": " + made + " problems, " + seen.size + " different, answer at A-D " + share.map((s) => Math.round(s * 100) + "%").join("/"));
}
// the same seed builds the same problem (the teacher's page rebuilds what a student saw)
const a1 = JSON.stringify(build("7.4.g04", "Ava|x")), a2 = JSON.stringify(build("7.4.g04", "Ava|x")); checks++; if (a1 !== a2) bad("all", "the same seed built two different problems");
checks++; if (templatesFor("7.4", [3]).length < 4 || templatesFor("7.4").some((t) => t.std !== "7.4")) bad("all", "levels");
console.log(fails ? fails + " FAILED" : "fresh numbers: " + TEMPLATES.length + " templates, " + checks + " problems checked, all passed");
process.exit(fails ? 1 : 0);
