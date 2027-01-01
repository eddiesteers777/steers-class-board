// Fresh numbers with pictures (Phase 5, Dec 4, 2026): every picture template, many times over. The answer is worked out
// again from the picture alone (the token js/figures.js draws), never from the template's own numbers: where the lines
// cross, which way the ray points, where the jumps land. Every wrong choice must be wrong by the same reading. Then the
// picture must be drawable (inside the axes, a whole-number crossing), and Graph Gallery's own test must take it.
// node tools/fresh/pics.test.mjs [per template, default 400]
import assert from "node:assert/strict";
const root = new URL("../../", import.meta.url).href;
const P = await import(root + "js/freshPics.js"), FIG = await import(root + "js/figures.js"), WS = await import(root + "js/worksheetStyles.js"), V = await import(root + "js/vaultCore.js");
const N = +(process.argv[2] || 400);
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;   // ONLY=8.18.,8.19. runs just those templates
// Phase 7B: each picture file has its own solver (tools/fresh/solve-pics*.mjs): SOLVE[id](p, H) -> "" or what is wrong.
const SOLVE = {}; for (const f of ["solve-pics7", "solve-pics8g", "solve-pics8d", "solve-pics8t", "solve-picsA1", "solve-pics7s", "solve-pics8p", "solve-pics6", "solve-picsA1d"]) Object.assign(SOLVE, (await import("./" + f + ".mjs")).SOLVE);
const bad = [], pos = [0, 0, 0, 0]; let checked = 0;

/* ---- reading text back: fractions {1/2}, the minus sign − ---- */
const numOf = (t) => { t = String(t).trim().replace(/−/g, "-"); const m = /^(-?)\{(\d+)\/(\d+)\}$/.exec(t); if (m) return (m[1] ? -1 : 1) * m[2] / m[3]; return Number(t); };
const ptOf = (t) => { const m = /\(([^,]+), ([^)]+)\)/.exec(t); return m ? [numOf(m[1]), numOf(m[2])] : null; };
/** "y = −{1/2}x + 3" -> [m, b] */
function eqOf(t) {
    const m = /^y = (.*?)x(?: ([+−]) (.+))?$/.exec(t.trim()); if (!m) return null;
    const c = m[1] === "" ? 1 : m[1] === "−" ? -1 : numOf(m[1]), b = m[2] ? (m[2] === "−" ? -1 : 1) * numOf(m[3]) : 0;
    return [c, b];
}
const near = (a, b) => Math.abs(a - b) < 1e-9;
/* ---- reading the picture ---- */
const lineMB = ([[x1, y1], [x2, y2]]) => { const m = (y2 - y1) / (x2 - x1); return [m, y1 - m * x1]; };
const meet = (A, B) => { const [m1, b1] = lineMB(A), [m2, b2] = lineMB(B); if (near(m1, m2)) return null; const x = (b2 - b1) / (m1 - m2); return [x, m1 * x + b1]; };
const onL = (L, [x, y]) => { const [m, b] = lineMB(L); return near(m * x + b, y); };
const sameLines = (sys, L) => { // the two equations are the two drawn lines, in either order
    const mb = L.map(lineMB), e = sys.split(" and ").map(eqOf); if (e.some((x) => !x)) return false;
    const is = (a, b) => near(a[0], b[0]) && near(a[1], b[1]);
    return (is(e[0], mb[0]) && is(e[1], mb[1])) || (is(e[0], mb[1]) && is(e[1], mb[0]));
};
const solutionsOf = ({ ray, dots }) => { const c = ray.at, open = dots[0].open; return (v) => (v === c ? !open : Math.sign(v - c) === ray.dir); };

function read(p) {
    const figs = FIG.figuresIn(p.q); if (figs.length !== 1) return "not one picture";
    const { type, spec: g } = figs[0], t = p.t, wrong = p.ch.filter((c) => c !== p.a);
    if (SOLVE[t]) return SOLVE[t](p, { type, g, wrong, FIG, numOf, ptOf, eqOf, near, lineMB, meet, onL });
    if (type === "graph") {
        if (g.line.length !== 2) return "not two lines";
        for (const L of g.line) for (const [x, y] of L) if (Math.abs(x) > g.x[1] || Math.abs(y) > g.y[1] || !Number.isInteger(x) || !Number.isInteger(y)) return "a line point off the grid";
        if (g.line.some(([a, b]) => a[0] === b[0])) return "a vertical line";
        const X = meet(g.line[0], g.line[1]);
        if (X) { const ang = (L) => Math.atan(lineMB(L)[0]); const dA = Math.abs(ang(g.line[0]) - ang(g.line[1])); if (Math.min(dA, Math.PI - dA) < Math.PI / 6 - 1e-9) return "lines cross at less than 30°: hard to read"; if (Math.abs(X[0]) > 4 || Math.abs(X[1]) > 4) return "the crossing is near the edge"; }
        if (wrong.some((w) => { const q = ptOf(w); return q && /^\(|One solution/.test(w) && (Math.abs(q[0]) > g.x[1] || Math.abs(q[1]) > g.y[1]); })) return "a point choice is off the grid";
        if (t === "AlgI.13.p01") {
            if (!X || !X.every(Number.isInteger) || Math.abs(X[0]) > 6 || Math.abs(X[1]) > 6) return "the crossing is not a whole-number point inside the grid";
            const a = ptOf(p.a); if (!a || !near(a[0], X[0]) || !near(a[1], X[1])) return "answer is not where the lines cross";
            if (wrong.some((w) => { const q = ptOf(w); return !q || (near(q[0], X[0]) && near(q[1], X[1])); })) return "a wrong choice is the crossing";
        } else if (t === "AlgI.13.p02") {
            if (!sameLines(p.a, g.line)) return "answer is not the drawn lines";
            if (wrong.some((w) => sameLines(w, g.line))) return "a wrong choice is also the drawn lines";
            for (const L of g.line) { const [, b] = lineMB(L); if (!Number.isInteger(b) || Math.abs(b) > 5) return "a y-intercept is not readable on the grid"; }
        } else if (t === "AlgI.13.p03") {
            const P0 = ptOf(p.q), mark = (g.pts || [])[0]; if (!P0 || !mark || P0[0] !== mark[0] || P0[1] !== mark[1]) return "the marked point is not the point asked about"; if (Math.abs(P0[0]) > 5 || Math.abs(P0[1]) > 5) return "the marked point is on the edge";
            const k = g.line.filter((L) => onL(L, P0)).length;
            if (!k && g.line.some((L) => { const [m, b] = lineMB(L); return Math.abs(m * P0[0] - P0[1] + b) / Math.hypot(m, 1) < 0.9 - 1e-9; })) return "an off-line point sits too close to a line";
            const want = k === 2 ? "A solution: it is on both lines." : k === 1 ? "Not a solution: it is on only one of the lines." : "Not a solution: it is not on either line.";
            if (p.a !== want) return "answer " + p.a + " but the point is on " + k + " line(s)";
            if (!wrong.includes("A solution: it is on one of the lines, so it works.")) return "the one-line trap is missing";
            if ([p.a, ...wrong].some((c) => /^(yes|no)\b/i.test(c))) return "a choice starts with Yes or No";
        } else if (t === "AlgI.13.p04") {
            if (!X) { if (p.a !== "No solution") return "parallel lines but answer " + p.a; if (wrong.includes("No solution")) return "dup"; }
            else {
                if (!X.every(Number.isInteger)) return "the crossing is not a whole-number point";
                const a = ptOf(p.a); if (!/^One solution/.test(p.a) || !a || !near(a[0], X[0]) || !near(a[1], X[1])) return "answer is not the crossing";
                if (wrong.some((w) => { const q = ptOf(w); return q && near(q[0], X[0]) && near(q[1], X[1]); })) return "a wrong choice is the crossing";
            }
        } else return "unknown graph template";
    } else if (type === "nline") {
        for (const v of [].concat((g.dots || []).map((d) => d.at), (g.jumps || []).flatMap((j) => [j.from, j.to]), g.ray ? [g.ray.at] : [])) if (v < g.x[0] || v > g.x[1] || !Number.isInteger(v)) return "a mark off the number line";
        if (t === "7.4.p01") {
            const [j1, j2] = g.jumps; if (j1.from !== 0 || j2.from !== j1.to || g.dots[0].at !== j2.to) return "jumps do not chain from 0 to the dot";
            const A = j1.to, B = j2.to - j2.from, Sm = j2.to;
            const parse = (s) => { const m = /^(\S+) \+ \(?([^)= ]+)\)? = (\S+)$/.exec(s); return m ? [numOf(m[1]), numOf(m[2]), numOf(m[3])] : null; };
            const a = parse(p.a); if (!a || a[0] !== A || a[1] !== B || a[2] !== Sm) return "answer " + p.a + " is not the jumps (" + A + ", " + B + ", " + Sm + ")";
            if (wrong.some((w) => { const q = parse(w); return !q || (q[0] === A && q[1] === B && q[2] === Sm); })) return "a wrong choice is the jumps";
        } else if (t === "7.4.p02") {
            const [A, B] = g.dots.map((d) => d.at), d = Math.abs(A - B); if (g.marks.length !== 2) return "not two letters";
            if (parseInt(p.a) !== d || !/^\d+ units?$/.test(p.a)) return "answer " + p.a + " but the distance is " + d;
            if (wrong.some((w) => parseInt(w) === d || parseInt(w) < 1)) return "a wrong choice is the distance (or not positive)";
        } else if (t === "AlgI.11.p01") {
            const c = g.ray.at, op = g.ray.dir > 0 ? (g.dots[0].open ? ">" : "≥") : (g.dots[0].open ? "<" : "≤");
            if (p.a.replace(/−/g, "-") !== "x " + op + " " + c) return "answer " + p.a + " but the line shows x " + op + " " + c;
            if (wrong.some((w) => w === p.a)) return "dup";
        } else if (t === "AlgI.11.p02") {
            const sol = solutionsOf(g);
            if (sol(numOf(p.a))) return "the answer " + p.a + " is a solution";
            if (wrong.some((w) => !sol(numOf(w)))) return "a wrong choice is also not a solution";
        } else if (t === "AlgI.11.p03") {
            const m = /solved (.+?)x ([+−]) (\d+) ([<>≤≥]) (\S+) and/.exec(p.q); if (!m) return "cannot read the inequality";
            const k = numOf(m[1] === "−" ? "-1" : m[1]), b = (m[2] === "−" ? -1 : 1) * +m[3], op = m[4], d = numOf(m[5]);
            const c = (d - b) / k; if (!Number.isInteger(c) || k >= 0) return "not a whole-number answer / not a negative divisor";
            const truth = (x) => ({ ">": k * x + b > d, "<": k * x + b < d, "≥": k * x + b >= d, "≤": k * x + b <= d })[op];
            const shown = solutionsOf(g);
            if (g.ray.at !== c) return "graph boundary is not the solved number";
            if (truth(c + 3 * g.ray.dir)) return "the graph is not actually wrong";
            const am = /x ([<>≤≥]) (\S+)\.$/.exec(p.a); const right = am && am[1]; const rc = am && numOf(am[2]);
            if (rc !== c || [-9, -4, -1, 0, 1, 4, 9].some((x) => truth(c + x) !== ({ ">": c + x > c, "<": c + x < c, "≥": c + x >= c, "≤": c + x <= c })[right])) return "the fix " + p.a + " is not the true solution set";
            if (!/not flipped/.test(p.a)) return "answer does not name the flip";
            void shown;
        } else return "unknown number-line template";
    } else return "unknown picture type";
    return "";
}

for (const t of P.TEMPLATES) {
    if (ONLY && !ONLY.some((o) => t.id.startsWith(o))) continue;
    let made = 0;
    for (let i = 0; i < N; i++) {
        const p = P.build(t.id, "t|" + i); if (!p) { bad.push(t.id + " #" + i + ": no problem"); continue; }
        made++; checked++;
        const tag = t.id + " #" + i;
        if (p.ch.length !== 4 || !p.ch.includes(p.a) || new Set(p.ch).size !== 4) { bad.push(tag + ": choices " + p.ch.join(" ; ")); continue; }
        p.ch.filter((c) => c !== p.a).forEach((c) => { if (V.sameAnswer(c, p.a, [])) bad.push(tag + ": a wrong choice checks as right: " + c); });
        if (/undefined|NaN|\[object|null/.test(FIG.stripFigures(p.q) + p.a + p.ch.join())) bad.push(tag + ": broken text");
        if (FIG.stripFigures(p.q).length > 160) bad.push(tag + ": question text too long for a Graph Gallery card");
        if (WS && !WS.styleFit("gallery")({ q: p.q, a: p.a, choices: p.ch })) bad.push(tag + ": Graph Gallery would not take it");
        pos[p.ch.indexOf(p.a)]++;
        const why = read(p); if (why) bad.push(tag + ": " + why + " | " + FIG.stripFigures(p.q) + " | " + p.a + " | " + p.ch.join(" ; "));
    }
    if (made < N) bad.push(t.id + ": only " + made + " of " + N + " built");
}
// same template and seed, same problem
for (const t of P.TEMPLATES) assert.equal(JSON.stringify(P.build(t.id, "x")), JSON.stringify(P.build(t.id, "x")));
// answers spread over A-D
for (const t of P.TEMPLATES) if ((!ONLY || ONLY.some((o) => t.id.startsWith(o))) && !t.id.startsWith("AlgI.") && !t.id.startsWith("7.4.p") && !SOLVE[t.id]) bad.push(t.id + ": no solver");
const tot = pos.reduce((a, b) => a + b, 0); pos.forEach((n, i) => { if (n < tot * 0.18) bad.push("answer position " + "ABCD"[i] + " only " + n + " of " + tot); });
assert.deepEqual(bad.slice(0, 12), [], bad.slice(0, 12).join("\n"));
console.log("picture problems:", checked, "(" + P.TEMPLATES.length + " types × " + N + "), every answer worked out again from the picture; answer positions A-D:", pos.join(" / "));
console.log("fresh pictures: all checks passed");
