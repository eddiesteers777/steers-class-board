// Second, separate solvers for js/fresh6b.js (6.15–6.23, 6.26–6.28).
const others = (p) => p.ch.filter((c) => c !== p.a);
const N = (s) => Number(String(s).replace(/−/g, "-").replace(/[^\d.\-]/g, ""));
const ints = (q) => [...String(q).matchAll(/−?\d+(?:\.\d+)?/g)].map((m) => Number(m[0].replace("−", "-")));
const hit = (p, want) => p.a === want && others(p).every((c) => c !== want);
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const frac = (n, d) => { const g = gcd(n, d); n /= g; d /= g; if (d === 1) return String(n); if (n < d) return "{" + n + "/" + d + "}"; const w = Math.floor(n / d), r = n % d; return r ? w + "{" + r + "/" + d + "}" : String(w); };
const sorted = (xs) => xs.slice().sort((a, b) => a - b);
const median = (xs) => { const s = sorted(xs), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const mode = (xs) => { const c = {}; xs.forEach((x) => (c[x] = (c[x] || 0) + 1)); const m = Math.max(...Object.values(c)); const ks = Object.keys(c).filter((k) => +c[k] === m); return ks.length === 1 ? +ks[0] : null; };

export const SOLVE = {
    "6.15.g01": (p, H) => { const m = /Evaluate (.+) when x = (\d+)/.exec(p.q); return N(p.a) === Number(H.algebra(m[1], { x: H.Q(+m[2]) }).n); },
    "6.15.g02": (p) => { const [a, b] = ints(p.q); return hit(p, a + "n + " + b); },
    "6.15.g03": (p) => { const m = /Evaluate (\d+)x \+ (\d+)y when x = (\d+) and y = (\d+)/.exec(p.q); return N(p.a) === +m[1] * +m[3] + +m[2] * +m[4]; },
    "6.15.g04": (p) => { const [a, b] = ints(p.q); return hit(p, a + "t + " + b); },
    "6.15.g05": (p, H) => { const m = /evaluates (.+) at x = (\d+) and gets (\d+)/.exec(p.q); const v = Number(H.algebra(m[1], { x: H.Q(+m[2]) }).n); return p.a.includes("value is " + v) && +m[3] !== v; },
    "6.15.g06": (p) => { const m = /gains (\d+) points, then loses (\d+)/.exec(p.q); return hit(p, "p + " + m[1] + " − " + m[2]); },

    "6.16.g01": (p) => { const [a, b] = ints(p.q); return hit(p, b + " + " + a); },
    "6.16.g02": (p) => { const [a, b, c] = ints(p.q); return hit(p, a * b + " + " + a * c); },
    "6.16.g03": (p) => { const [a, b, c] = ints(p.q); return hit(p, a + b + "x + " + c); },
    "6.16.g04": (p) => { if (/× 1 =/.test(p.q)) return hit(p, "Identity property"); if (/\(.*\) \+/.test(p.q)) return hit(p, "Associative property"); return hit(p, "Commutative property"); },
    "6.16.g05": (p) => { const [a, b, c] = ints(p.q); return p.a.includes(a * b + " + " + a * c); },
    "6.16.g06": (p) => { const m = /equivalent to (\d+)\(x \+ (\d+)\) \+ (\d+)/.exec(p.q); return hit(p, m[1] + "x + " + (+m[1] * +m[2] + +m[3])); },

    "6.17.g01": (p) => { const m = /Is (\d+)\((\d+) \+ (\d+)\) equal to (.+)\?/.exec(p.q); const left = +m[1] * (+m[2] + +m[3]); const right = / \+ /.test(m[4]) ? m[4].split(" + ").reduce((s, x) => s + +x, 0) : +m[4]; return left === right ? /^Yes/.test(p.a) : /^No/.test(p.a); },
    "6.17.g02": (p) => { const same = /and (\d+)x equivalent/.test(p.q); return same ? /^Yes/.test(p.a) : /^No/.test(p.a); },
    "6.17.g03": (p) => { const m = /Do (\d+)\(x \+ (\d+)\) and (\d+)x \+ (\d+) match when x = (\d+)/.exec(p.q); const left = +m[1] * (+m[5] + +m[2]), right = +m[3] * +m[5] + +m[4]; return left === right ? p.a === "Both equal " + left + " when x = " + m[5] + "." : p.a === "They differ: " + left + " and " + right + " when x = " + m[5] + "."; },
    "6.17.g04": (p) => { const m = /^(\d+)\(x \+ (\d+)\) and (\d+)x \+ (\d+)$/.exec(p.a); return !!m && +m[1] === +m[3] && +m[1] * +m[2] === +m[4]; },
    "6.17.g05": (p) => { const m = /says (\d+)x \+ (\d+) is equivalent to (\d+)x/.exec(p.q); return p.a.includes(m[1] + "x + " + m[2] + " is not " + m[3] + "x") && +m[3] === +m[1] + +m[2]; },
    "6.17.g06": (p) => { const m = /Are (\d+)x \+ (\d+) and (\d+)\(x \+ (\d+)\)/.exec(p.q); const left = +m[1] * 3 + +m[2], right = +m[3] * (3 + +m[4]); return hit(p, "Not equivalent: at x = 3 they are " + left + " and " + right + "."); },

    "6.18.g01": (p) => { const m = /Is x = (−?\d+) a solution of x \+ (\d+) = (\d+)/.exec(p.q); const ok = +m[1] + +m[2] === +m[3]; return ok ? /^Yes/.test(p.a) : /^No/.test(p.a); },
    "6.18.g02": (p) => { const m = /Is x = (\d+) a solution of (\d+)x = (\d+)/.exec(p.q); const ok = +m[2] * +m[1] === +m[3]; return ok ? /^Yes/.test(p.a) : /^No/.test(p.a); },
    "6.18.g03": (p) => { const m = /Is x = (\d+) a solution of x ([<>≤≥]) (\d+)/.exec(p.q); const g = +m[1], c = +m[3], ok = { ">": g > c, "<": g < c, "≥": g >= c, "≤": g <= c }[m[2]]; return ok ? /^Yes/.test(p.a) : /^No/.test(p.a); },
    "6.18.g04": (p) => { const m = /solution of (\d+)x = (\d+)/.exec(p.q); return hit(p, "x = " + +m[2] / +m[1]); },
    "6.18.g05": (p) => { const m = /says x = (\d+) solves x \+ (\d+) = (\d+)/.exec(p.q); return p.a.includes("x = " + m[1]) && +m[1] + +m[2] !== +m[3]; },
    "6.18.g06": (p) => { const c = ints(p.q)[0]; const x = N(p.a); return x <= c && others(p).every((w) => N(w) > c); },

    "6.19.g01": (p) => { const m = /x \+ (\d+) = (\d+)/.exec(p.q); return hit(p, "x = " + (+m[2] - +m[1])); },
    "6.19.g02": (p) => { const m = /(\d+)x = (\d+)/.exec(p.q); return hit(p, "x = " + +m[2] / +m[1]); },
    "6.19.g03": (p) => { const m = /gets (\d+) more and now has (\d+)/.exec(p.q); const x = +m[2] - +m[1]; return hit(p, "x + " + m[1] + " = " + m[2] + ", so x = " + x); },
    "6.19.g04": (p) => { const m = /(\d+) identical packs hold (\d+)/.exec(p.q); return hit(p, m[1] + "x = " + m[2] + ", so x = " + +m[2] / +m[1]); },
    "6.19.g05": (p) => { const m = /x \+ (\d+) = (\d+) and writes x = (\d+)/.exec(p.q); return p.a.includes("x = " + (+m[2] - +m[1])) && +m[3] === +m[2] + +m[1]; },
    "6.19.g06": (p) => { const m = /Each of (\d+) bags holds x apples. There are (\d+)/.exec(p.q); return hit(p, m[1] + "x = " + m[2]); },

    "6.20.g01": (p) => { const c = ints(p.q)[0]; const want = /more than/.test(p.q) ? "x > " + c : /less than/.test(p.q) ? "x < " + c : /at least/.test(p.q) ? "x ≥ " + c : "x ≤ " + c; return hit(p, want); },
    "6.20.g02": (p) => { const c = ints(p.q)[0]; return N(p.a) > c && others(p).every((w) => N(w) <= c); },
    "6.20.g03": (p) => { const c = ints(p.q)[0]; return hit(p, "x ≥ " + c); },
    "6.20.g04": (p) => { const m = /x \+ (\d+) > (\d+)/.exec(p.q); return hit(p, "x > " + (+m[2] - +m[1])); },
    "6.20.g05": (p) => { const c = ints(p.q)[0]; return p.a.includes("x > " + c); },
    "6.20.g06": (p) => { const c = ints(p.q)[0]; return hit(p, "A bag can hold at most " + c + " pounds."); },

    "6.21.g01": (p) => { const m = /records ([^.]+)\./.exec(p.q); const want = m[1][0].toUpperCase() + m[1].slice(1); return hit(p, want); },
    "6.21.g02": (p) => { const [k, x] = ints(p.q); return hit(p, k * x + " pages"); },
    "6.21.g03": (p) => { const [k] = ints(p.q); return hit(p, "When hours go up by 1, pay goes up by §" + k + "."); },
    "6.21.g04": (p) => { const [b, k, x] = ints(p.q); return N(p.a) === k * x + b; },
    "6.21.g05": (p) => /swapped them/.test(p.a) && /independent/.test(p.a),
    "6.21.g06": (p) => { const k = ints(p.q)[0]; return hit(p, "x: 1, 2, 3 and y: " + k + ", " + 2 * k + ", " + 3 * k); },

    "6.22.g01": (p) => /students in our class/.test(p.q) ? hit(p, "The answers can vary.") : hit(p, "There is one answer."),
    "6.22.g02": (p) => /each student in our class/.test(p.a),
    "6.22.g03": (p) => /How tall/.test(p.q) ? hit(p, "Students can have different heights.") : /How old/.test(p.q) ? hit(p, "Students can have different ages.") : /How far/.test(p.q) ? hit(p, "Students can have different distances.") : /How heavy/.test(p.q) ? hit(p, "Students can have different weights.") : /How fast/.test(p.q) ? hit(p, "Students can have different speeds.") : /How early/.test(p.q) ? hit(p, "Students can have different arrival times.") : /How loud/.test(p.q) ? hit(p, "Students can have different volumes.") : hit(p, "Students can have different lunch times."),
    "6.22.g04": (p) => /students in our class/.test(p.a),
    "6.22.g05": (p) => /one answer/.test(p.a),
    "6.22.g06": (p) => /^Statistical: class /.test(p.a) && /Not: my /.test(p.a),

    "6.23.g01": (p) => { const xs = ints(p.q); return N(p.a) === mean(xs); },
    "6.23.g02": (p) => { const xs = ints(p.q); return N(p.a) === median(xs); },
    "6.23.g03": (p) => { const xs = ints(p.q); return N(p.a) === Math.max(...xs) - Math.min(...xs); },
    "6.23.g04": (p) => { const xs = ints(p.q); return N(p.a) === mode(xs); },
    "6.23.g05": (p) => { const m = /typical value of ([\d, ]+) is/.exec(p.q); const xs = m[1].split(",").map((x) => +x.trim()); return p.a.includes("median is " + median(xs)); },
    "6.23.g06": (p) => { const m = /Q1 = (\d+) and Q3 = (\d+)/.exec(p.q); return N(p.a) === +m[2] - +m[1]; },

    "6.26.g01": (p) => { const [b, h] = ints(p.q); return hit(p, (b * h) / 2 + " square units"); },
    "6.26.g02": (p) => { const [b, h] = ints(p.q); return hit(p, b * h + " square units"); },
    "6.26.g03": (p) => { const [a, b, h] = ints(p.q); return hit(p, ((a + b) * h) / 2 + " square units"); },
    "6.26.g04": (p) => { const m = /(\d+) by (\d+) rectangle with a triangle of base (\d+) and height (\d+)/.exec(p.q); return hit(p, +m[1] * +m[2] + (+m[3] * +m[4]) / 2 + " square units"); },
    "6.26.g05": (p) => { const [b, h] = ints(p.q); return p.a.includes((b * h) / 2 + " square units"); },
    "6.26.g06": (p) => { const m = /height (\d+).*slanted side (\d+)/.exec(p.q); return hit(p, "Use height " + m[1] + ", not the slanted side " + m[2] + "."); },

    "6.27.g01": (p) => { const want = /faces/.test(p.q) ? "6" : /edges/.test(p.q) ? "12" : "8"; return hit(p, want); },
    "6.27.g02": (p) => { if (/6 identical squares/.test(p.q)) return hit(p, "Cube"); if (/2 matching triangles/.test(p.q)) return hit(p, "Triangular prism"); if (/opposite faces matching/.test(p.q)) return hit(p, "Rectangular prism"); return hit(p, "Square pyramid"); },
    "6.27.g03": (p) => { const s = ints(p.q).slice(-1)[0]; return hit(p, 6 * s * s + " square units"); },
    "6.27.g04": (p) => { const [l, w, h] = ints(p.q); return hit(p, 2 * (l * w + l * h + w * h) + " square units"); },
    "6.27.g05": (p) => { const s = ints(p.q)[0]; return p.a.includes(6 * s * s + " square units"); },
    "6.27.g06": (p) => { const m = /base (\d+) and height (\d+), and 3 rectangles (\d+) by (\d+)/.exec(p.q); const sa = 2 * (+m[1] * +m[2]) / 2 + 3 * +m[3] * +m[4]; return hit(p, sa + " square units"); },

    "6.28.g01": (p) => { const m = /(\d+) by (\d+) by \{1\/2\}/.exec(p.q); const v = frac(+m[1] * +m[2], 2); return hit(p, v + (v === "1" ? " cubic unit" : " cubic units")); },
    "6.28.g02": (p) => { const m = /edge \{(\d+)\/(\d+)\}/.exec(p.q); const v = frac((+m[1]) ** 3, (+m[2]) ** 3); return hit(p, v + (v === "1" ? " cubic unit" : " cubic units")); },
    "6.28.g03": (p) => { const m = /(\d+) by \{1\/(\d+)\} by \{1\/(\d+)\}/.exec(p.q); const v = frac(+m[1], +m[2] * +m[3]); return +m[2] === +m[3] && hit(p, v + (v === "1" ? " cubic unit" : " cubic units")); },
    "6.28.g04": (p) => { const m = /(\d+) ft by (\d+) ft/.exec(p.q); return hit(p, frac(+m[1] * +m[2] * 3, 2) + " cubic feet"); },
    "6.28.g05": (p) => { const m = /a (\d+) by (\d+) by/.exec(p.q); const v = frac(+m[1] * +m[2], 2); return p.a.includes(v + (v === "1" ? " cubic unit" : " cubic units")); },
    "6.28.g06": (p) => { const m = /Prism A is (\d+) by (\d+) by \{1\/(\d+)\}/.exec(p.q); return +m[2] === +m[3] && hit(p, "They have the same volume."); },
};
