// Second, separate solvers for js/freshA1e.js.
const others = (p) => p.ch.filter((c) => c !== p.a);
const N = (s) => Number(String(s).replace(/−/g, "-").replace(/[^\d.\-]/g, ""));
const ints = (q) => [...String(q).matchAll(/−?\d+(?:\.\d+)?/g)].map((m) => Number(m[0].replace("−", "-")));
const hit = (p, want) => p.a === want && others(p).every((c) => c !== want);
const pct = (k, t) => Math.round((100 * k) / t);
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };

export const SOLVE = {
    "AlgI.21.g01": (p) => /^y = \d+x \+ \d+$/.test(p.a),
    "AlgI.21.g02": (p) => { const ys = ints(p.q.split("and y =")[1]); const b = ys[0], m = ys[1] - ys[0]; return hit(p, "y = " + m + "x + " + b); },
    "AlgI.21.g03": (p) => { const m = /\(x, y\) = \((\d+), (\d+)\)\. Does y = (\d+)x \+ (\d+)/.exec(p.q); const got = +m[3] * +m[1] + +m[4]; return got === +m[2] ? p.a === "Both give y = " + m[2] + " when x = " + m[1] + "." : p.a === "The equation gives y = " + got + ", not " + m[2] + "."; },
    "AlgI.21.g04": (p) => { const [a, b] = ints(p.q); return hit(p, "y = " + Math.max(a, b) + "x has the greater rate."); },
    "AlgI.21.g05": (p) => { const m = /y = (\d+)x \+ \d+ grows faster than y = (\d+)x/.exec(p.q); return p.a.includes("rates are " + m[1] + " and " + m[2]); },
    "AlgI.21.g06": (p) => { const m = /y = (\d+), (\d+), (\d+)\. Is this the same function as y = (\d+)x \+ (\d+)/.exec(p.q); const same = +m[1] === +m[5] && +m[2] === +m[4] + +m[5] && +m[3] === 2 * +m[4] + +m[5]; return same ? /table and the equation match/.test(p.a) : /^No/.test(p.a); },

    "AlgI.23.g01": (p) => { const k = ints(p.q)[0]; return hit(p, "y = f(x) + " + k); },
    "AlgI.23.g02": (p) => { const k = ints(p.q)[0]; return hit(p, "y = f(x − " + k + ")"); },
    "AlgI.23.g03": (p) => { const m = /y = (\d+)x \+ (\d+)/.exec(p.q); return hit(p, "y = −" + m[1] + "x − " + m[2]); },
    "AlgI.23.g04": (p) => { const k = ints(p.q)[0]; return hit(p, "y = " + k + "f(x)"); },
    "AlgI.23.g05": (p) => { const k = ints(p.q)[0]; return p.a.includes("y = f(x − " + k + ")"); },
    "AlgI.23.g06": (p) => { const m = /f\(x − (\d+)\) \+ (\d+)/.exec(p.q); return hit(p, "Shift right " + m[1] + ", then up " + m[2] + "."); },

    "AlgI.28.g01": (p) => { const b = ints(p.q).slice(-1)[0]; return N(p.a) === b; },
    "AlgI.28.g02": (p) => { const m = /\(x − (\d+)\)² \+ (\d+)/.exec(p.q); return hit(p, "(" + m[1] + ", " + m[2] + ")"); },
    "AlgI.28.g03": (p) => { const m = /y = (\d+)x − (\d+)/.exec(p.q); return N(p.a) === +m[2] / +m[1]; },
    "AlgI.28.g04": (p) => { const up = !/y = −/.test(p.q); const k = ints(p.q).slice(-1)[0]; return hit(p, (up ? "Minimum " : "Maximum ") + k); },
    "AlgI.28.g05": (p) => { const m = /\(x − (\d+)\)² \+ (\d+) is \((\d+), (\d+)\)/.exec(p.q); return p.a.includes("(" + m[1] + ", " + m[2] + ")") && +m[3] === +m[2]; },
    "AlgI.28.g06": (p) => { const h = /\(t − (\d+)\)/.exec(p.q)[1]; return hit(p, "The ball is highest after " + h + " seconds."); },

    "AlgI.30.g01": (p) => { const m = /y = (\d+)x \+ (\d+)/.exec(p.q); const pt = /\((\d+), (\d+)\)/.exec(p.a); return !!pt && +m[1] * +pt[1] + +m[2] === +pt[2] && others(p).every((c) => { const q = /\((\d+), (\d+)\)/.exec(c); return !q || +m[1] * +q[1] + +m[2] !== +q[2]; }); },
    "AlgI.30.g02": (p) => hit(p, "As x increases, y increases."),
    "AlgI.30.g03": (p) => { if (/x²/.test(p.q)) return hit(p, "A parabola"); if (/\|/.test(p.q)) return hit(p, "A V shape"); return hit(p, "A straight line"); },
    "AlgI.30.g04": (p) => { const m = /y-intercept (\d+) and x-intercept (\d+)/.exec(p.q); return hit(p, "(0, " + m[1] + ") and (" + m[2] + ", 0)"); },
    "AlgI.30.g05": (p) => { const m = /y = \d+x \+ (\d+)/.exec(p.q); return p.a.includes("(0, " + m[1] + ")"); },
    "AlgI.30.g06": (p) => { const m = /\(x − (\d+)\)² \+ (\d+)/.exec(p.q); return hit(p, "A lowest point at (" + m[1] + ", " + m[2] + ")"); },

    "AlgI.32.g01": (p) => N(p.a) === ints(p.q)[0],
    "AlgI.32.g02": (p) => { const [a, b] = ints(p.q); return N(p.a) === a + b; },
    "AlgI.32.g03": (p) => { const m = /Group A: (\d+) of (\d+).*Group B: (\d+) of (\d+)/.exec(p.q); const p1 = pct(+m[1], +m[2]), p2 = pct(+m[3], +m[4]); return hit(p, (p1 > p2 ? "Group A" : "Group B") + " has the higher risk: " + Math.max(p1, p2) + "% vs " + Math.min(p1, p2) + "%."); },
    "AlgI.32.g04": (p) => { const [t, k] = ints(p.q); return hit(p, pct(k, t) + "%"); },
    "AlgI.32.g05": (p) => /compared counts/.test(p.a),
    "AlgI.32.g06": (p) => { const [a, b] = ints(p.q); return a > b && hit(p, "The outcome is more common in Group A."); },

    "AlgI.35.g01": (p) => { const m = /association between (.+)\?$/.exec(p.q); return hit(p, "The percents for " + m[1] + " differ across groups."); },
    "AlgI.35.g02": (p) => { const xs = [...p.q.matchAll(/(\d+)%/g)].map((m) => +m[1]); return xs[0] === xs[1] && hit(p, "Both groups are " + xs[0] + "%, so the percents are the same."); },
    "AlgI.35.g03": (p) => { const xs = [...p.q.matchAll(/(\d+)%/g)].map((m) => +m[1]); return Math.abs(xs[0] - xs[1]) >= 25 && hit(p, xs[0] + "% and " + xs[1] + "% differ a lot."); },
    "AlgI.35.g04": (p) => { const m = /association between (.+) in a two-way/.exec(p.q); return hit(p, "Compare the row percents for " + m[1] + "."); },
    "AlgI.35.g05": (p) => /use percents/.test(p.a),
    "AlgI.35.g06": (p) => { const [a, b] = ints(p.q); return Math.abs(a - b) <= 1 && /No strong association/.test(p.a); },

    "AlgI.36.g01": (p) => { const m = /counts (\d+) and \?\. The row total is (\d+)/.exec(p.q); return N(p.a) === +m[2] - +m[1]; },
    "AlgI.36.g02": (p) => { const xs = ints(p.q); return N(p.a) === xs.reduce((s, x) => s + x, 0); },
    "AlgI.36.g03": (p) => { const [a, tot] = ints(p.q); return hit(p, pct(a, tot) + "%"); },
    "AlgI.36.g04": (p) => { const m = /row of (\d+) students, (\d+) play/.exec(p.q); return hit(p, pct(+m[2], +m[1]) + "%"); },
    "AlgI.36.g05": (p) => { const m = /says (\d+) of (\d+) in a row/.exec(p.q); return p.a.includes("row percent is " + pct(+m[1], +m[2]) + "%"); },
    "AlgI.36.g06": (p) => { const [a, b] = ints(p.q); return hit(p, "Marginal: " + (a + b) + ". Joint: " + a + "."); },

    "AlgI.38.g01": (p) => { const n = /tossed (\d+) times/.exec(p.q)[1]; return hit(p, n === "2" ? "{1/4}" : n === "3" ? "{1/8}" : "{1/16}"); },
    "AlgI.38.g02": (p) => hit(p, "P(A and B) = P(A) × P(B)"),
    "AlgI.38.g03": (p) => { const m = /P\(A\) = \{1\/(\d+)\}, P\(B\) = \{1\/(\d+)\}.*P\(A and B\) = \{1\/(\d+)\}/.exec(p.q); return +m[3] === +m[1] * +m[2] && p.a.includes("{1/" + m[1] + "} × {1/" + m[2] + "}"); },
    "AlgI.38.g04": (p) => { const m = /P\(A\) = \{1\/(\d+)\}/.exec(p.q); return p.a.includes("{1/" + (+m[1] * +m[1]) + "}, not"); },
    "AlgI.38.g05": (p) => /product/.test(p.a),
    "AlgI.38.g06": (p) => hit(p, "With replacement the draws are independent; without replacement they are not."),

    "AlgI.39.g01": (p) => { const m = /Of (\d+) students who play \w+, (\d+)/.exec(p.q); return hit(p, pct(+m[2], +m[1]) + "%"); },
    "AlgI.39.g02": (p) => { const act = /P\(8th \| ([^)]+)\)/.exec(p.q)[1]; return hit(p, "The number of students in the " + act + " group"); },
    "AlgI.39.g03": (p) => hit(p, "They are usually different."),
    "AlgI.39.g04": (p) => { const [a, b] = ints(p.q); const g = gcd(a, a + b); return hit(p, "{" + a / g + "/" + (a + b) / g + "}"); },
    "AlgI.39.g05": (p) => /soccer total/.test(p.a),
    "AlgI.39.g06": (p) => { const m = /P\(8th \| ([^)]+)\) = (\d+)%/.exec(p.q); return hit(p, m[2] + "% of " + m[1] + " players are in 8th grade."); },

    "AlgI.41.g01": (p) => { const xs = [...p.q.matchAll(/(\d+)%/g)].map((m) => +m[1]); return xs[0] === xs[1] && /equals P\(A\)/.test(p.a); },
    "AlgI.41.g02": (p) => { const xs = [...p.q.matchAll(/(\d+)%/g)].map((m) => +m[1]); return xs[0] !== xs[1] && /not equal to P\(A\)/.test(p.a); },
    "AlgI.41.g03": (p) => { const m = /% of (\w+) players are in (\w+) grade/.exec(p.q); return hit(p, "Playing " + m[1] + " does not change the chance of being in " + m[2] + " grade."); },
    "AlgI.41.g04": (p) => /changes the chance/.test(p.a),
    "AlgI.41.g05": (p) => /percents, not counts/.test(p.a),
    "AlgI.41.g06": (p) => { const [a, b] = ints(p.q); return a !== b && /^Not independent/.test(p.a); },
};
