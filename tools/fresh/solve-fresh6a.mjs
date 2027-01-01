// Second, separate solvers for js/fresh6a.js (6.1–6.9, 6.12–6.14).
const others = (p) => p.ch.filter((c) => c !== p.a);
const N = (s) => Number(String(s).replace(/−/g, "-").replace(/[^\d.\-]/g, ""));
const ints = (q) => [...String(q).matchAll(/−?\d+(?:\.\d+)?/g)].map((m) => Number(m[0].replace("−", "-")));
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);
const simp = (a, b) => { const g = gcd(a, b); return [a / g, b / g]; };
const frac = (n, d) => { const [a, b] = simp(n, d); if (b === 1) return String(a); if (a < b) return "{" + a + "/" + b + "}"; const w = Math.floor(a / b), r = a % b; return r ? w + "{" + r + "/" + b + "}" : String(w); };
const hit = (p, want) => p.a === want && others(p).every((c) => c !== want);
const S = (n) => (n < 0 ? "−" + Math.abs(n) : String(n));
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const unpow = (s) => { const m = /^(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/.exec(s); return m ? [+m[1], +[...m[2]].map((d) => SUP.indexOf(d)).join("")] : null; };

export const SOLVE = {
    "6.1.g01": (p) => { const [a, b] = ints(p.q); const how = /colon/.test(p.q) ? a + ":" + b : /word to/.test(p.q) ? a + " to " + b : a + "/" + b; return hit(p, how); },
    "6.1.g02": (p) => { const [a, b] = ints(p.q); return hit(p, a + " to " + (a + b)); },
    "6.1.g03": (p) => { const m = /equivalent to (\d+):(\d+)/.exec(p.q); const a = +m[1], b = +m[2]; const ok = (c) => { const x = /^(\d+):(\d+)$/.exec(c); return x && +x[1] * b === +x[2] * a && +x[1] !== a; }; return ok(p.a) && others(p).every((c) => !ok(c)); },
    "6.1.g04": (p) => { const [a, b] = ints(p.q); return hit(p, "For every " + a + " cups of flour there are " + b + " cups of milk."); },
    "6.1.g05": (p) => { const m = /with (\d+) red and (\d+) blue/.exec(p.q); return /wrote blue to red/.test(p.a) && p.a.includes(m[1] + ":" + m[2]); },
    "6.1.g06": (p) => { const [a, b] = ints(p.q); return hit(p, "The number of dogs is " + a + "/" + b + " of the number of cats."); },

    "6.2.g01": (p) => { const [tot, n] = ints(p.q); return hit(p, tot / n + " miles in 1 hour"); },
    "6.2.g02": (p) => { const [n, tot] = ints(p.q); return hit(p, "§" + tot / n + " for 1 notebook"); },
    "6.2.g03": (p) => { const m = /Store A sells (\d+) pens for §(\d+)\. Store B sells (\d+) pens for §(\d+)/.exec(p.q); const a = +m[2] / +m[1], b = +m[4] / +m[3]; return hit(p, (a < b ? "Store A" : "Store B") + " is the better buy."); },
    "6.2.g04": (p) => { const xs = ints(p.q); return hit(p, xs[0] * xs[xs.length - 1] + " miles"); },
    "6.2.g05": (p) => { const m = /(\d+) miles in (\d+) hours/.exec(p.q); return p.a.includes(m[1] / m[2] + " miles in 1 hour"); },
    "6.2.g06": (p) => { const m = /Plan A costs §(\d+) for (\d+) visits\. Plan B costs §(\d+) for (\d+)/.exec(p.q); const a = +m[1] / +m[2]; return hit(p, "Plan A: §" + a + " per visit") && a < +m[3] / +m[4]; },

    "6.3.g01": (p) => { const m = /ratio of red to blue is (\d+):(\d+)\. A table shows (\d+) red/.exec(p.q); return N(p.a) === (+m[3] / +m[1]) * +m[2]; },
    "6.3.g02": (p) => { const [pct, n] = ints(p.q); return N(p.a) === pct * n / 100; },
    "6.3.g03": (p) => { const [n] = ints(p.q); return /yards/.test(p.q) ? hit(p, n * 3 + " feet") : hit(p, n * 12 + " inches"); },
    "6.3.g04": (p) => { const [pct, n] = ints(p.q); return hit(p, pct * n / 100 + " students"); },
    "6.3.g05": (p) => { const m = /ratio (\d+):(\d+) becomes (\d+):(\d+)/.exec(p.q); return /added/.test(p.a) && +m[3] === +m[1] + (+m[3] - +m[1]) && (+m[3] - +m[1]) === (+m[4] - +m[2]); },
    "6.3.g06": (p) => { const m = /Runner A goes (\d+) meters each second for (\d+) seconds\. Runner B goes (\d+) meters each second for (\d+)/.exec(p.q); const A = +m[1] * +m[2], B = +m[3] * +m[4]; return hit(p, (A > B ? "Runner A" : "Runner B") + " goes farther."); },

    "6.4.g01": (p) => { const m = /Find: (\d+) ÷ \{1\/(\d+)\}/.exec(p.q); return N(p.a) === +m[1] * +m[2]; },
    "6.4.g02": (p) => { const m = /Find: \{1\/(\d+)\} ÷ (\d+)/.exec(p.q); return p.a === frac(1, +m[1] * +m[2]); },
    "6.4.g03": (p) => { const m = /Find: \{(\d+)\/(\d+)\} ÷ \{(\d+)\/(\d+)\}/.exec(p.q); return p.a === frac(+m[1] * +m[4], +m[2] * +m[3]); },
    "6.4.g04": (p) => { const m = /holds (\d+) cups.*\{1\/(\d+)\}/.exec(p.q); return hit(p, +m[1] * +m[2] + " servings"); },
    "6.4.g05": (p) => { const m = /\{1\/(\d+)\} ÷ \{1\/(\d+)\}/.exec(p.q); return p.a.includes(frac(+m[2], +m[1])); },
    "6.4.g06": (p) => { const m = /(\d+) feet long.*\{1\/(\d+)\}/.exec(p.q); return hit(p, +m[1] * +m[2] + " pieces"); },

    "6.5.g01": (p) => { const [n, d] = ints(p.q); return N(p.a) === n / d && n % d === 0; },
    "6.5.g02": (p) => { const [n, d] = ints(p.q); return p.a === Math.floor(n / d) + " R" + (n % d); },
    "6.5.g03": (p) => { const [n, d] = ints(p.q); return N(p.a) === n / d && n % d === 0; },
    "6.5.g04": (p) => { const [n, d] = ints(p.q); return hit(p, n / d + " each"); },
    "6.5.g05": (p) => { const m = /(\d+) ÷ (\d+) = (\d+)/.exec(p.q); return p.a.includes(+m[1] / +m[2] + "") && +m[3] !== +m[1] / +m[2]; },
    "6.5.g06": (p) => { const [n, d] = ints(p.q); return hit(p, Math.ceil(n / d) + " vans"); },

    "6.6.g01": (p) => { const [a, b] = ints(p.q); return Math.abs(N(p.a) - (a + b)) < 1e-9; },
    "6.6.g02": (p) => { const [a, b] = ints(p.q); return Math.abs(N(p.a) - (a - b)) < 1e-9; },
    "6.6.g03": (p) => { const [a, b] = ints(p.q); return Math.abs(N(p.a) - a * b) < 1e-9; },
    "6.6.g04": (p) => { const [a, b] = ints(p.q); return Math.abs(N(p.a) - a / b) < 1e-9; },
    "6.6.g05": (p) => { const [a, b] = ints(p.q); return p.a.includes(String(+(a * b).toFixed(1))); },
    "6.6.g06": (p) => { const m = /buys (\d+) \w+ at §(\d+(?:\.\d+)?) each and pays with §(\d+(?:\.\d+)?)/.exec(p.q); return Math.abs(N(p.a) - (+m[3] - +m[1] * +m[2])) < 1e-6; },

    "6.7.g01": (p) => { const [x, y] = ints(p.q); const g = gcd(x, y); return hit(p, g + "(" + x / g + " + " + y / g + ")") || hit(p, g + "(" + y / g + " + " + x / g + ")"); },
    "6.7.g02": (p) => { const [g, a, b] = ints(p.q); return N(p.a) === g * (a + b); },
    "6.7.g03": (p) => { const [g, a, b] = ints(p.q); return hit(p, g * a + " + " + g * b); },
    "6.7.g04": (p) => { const [g, a, b] = ints(p.q); return hit(p, g + "(" + a + " + " + b + ")"); },
    "6.7.g05": (p) => { const m = /rewrites (\d+) \+ (\d+) as (\d+)\((\d+) \+ (\d+)\)/.exec(p.q); return p.a.includes(m[3] + "(" + +m[1] / +m[3] + " + " + +m[2] / +m[3] + ")") && +m[5] === +m[2]; },
    "6.7.g06": (p) => { const [g, a, b] = ints(p.q); return hit(p, "Both equal " + g * (a + b) + "."); },

    "6.8.g01": (p) => { const [a, b] = ints(p.q); return N(p.a) === gcd(a, b); },
    "6.8.g02": (p) => { const [a, b] = ints(p.q); return N(p.a) === lcm(a, b); },
    "6.8.g03": (p) => { const [a, b] = ints(p.q); return hit(p, gcd(a, b) + " bags"); },
    "6.8.g04": (p) => { const [a, b] = ints(p.q); return hit(p, lcm(a, b) + " minutes"); },
    "6.8.g05": (p) => { const m = /GCF of (\d+) and (\d+) is (\d+)/.exec(p.q); return p.a.includes("GCF is " + gcd(+m[1], +m[2])) && +m[3] === lcm(+m[1], +m[2]); },
    "6.8.g06": (p) => { const [a, b] = ints(p.q); return hit(p, "GCF " + gcd(a, b) + ", LCM " + lcm(a, b)); },

    "6.9.g01": (p) => { const [n] = ints(p.q); return hit(p, "−" + n); },
    "6.9.g02": (p) => { const [n] = ints(p.q).map(Math.abs); const place = /dock/.test(p.q) ? "the dock" : /surface/.test(p.q) ? "the surface" : "sea level"; return hit(p, n + " feet below " + place); },
    "6.9.g03": (p) => { const [a, b] = ints(p.q).map(Math.abs); return hit(p, "−" + Math.max(a, b) + "° is colder."); },
    "6.9.g04": (p) => { const [n] = ints(p.q); return /up/.test(p.q) ? hit(p, "−" + n + " floors") : hit(p, n + " floors"); },
    "6.9.g05": (p) => { const [n] = ints(p.q); return p.a.includes("−" + n); },
    "6.9.g06": (p) => { const [n] = ints(p.q).map(Math.abs); return hit(p, "The account is §" + n + " below zero."); },

    "6.12.g01": (p) => { const m = /\|(.+)\|/.exec(p.q); return N(p.a) === Math.abs(N(m[1])); },
    "6.12.g02": (p) => { const [n] = ints(p.q).map(Math.abs); return hit(p, n + " units"); },
    "6.12.g03": (p) => { const m = /\{(\d+)\/(\d+)\}/.exec(p.q); return p.a === frac(+m[1], +m[2]); },
    "6.12.g04": (p) => { const [n] = ints(p.q).map(Math.abs); return hit(p, n + " degrees"); },
    "6.12.g05": (p) => { const n = Math.abs(ints(p.q)[0]); return p.a.includes("= " + n); },
    "6.12.g06": (p) => { const n = Math.abs(ints(p.q)[0]); return hit(p, "−" + n + " is less than |−" + n + "|."); },

    "6.13.g01": (p) => { const m = /comparison of (.+) and (.+) is true/.exec(p.q); const a = N(m[1]), b = N(m[2]); return hit(p, a < b ? S(a) + " < " + S(b) : S(a) + " > " + S(b)); },
    "6.13.g02": (p) => { const xs = ints(p.q.split(":")[1]); return hit(p, xs.slice().sort((a, b) => a - b).map(S).join(", ")); },
    "6.13.g03": (p) => { const m = /comparison of \{(\d+)\/(\d+)\} and ([\d.]+)/.exec(p.q); const left = +m[1] / +m[2], decv = +m[3]; return hit(p, left < decv ? "{" + m[1] + "/" + m[2] + "} < " + m[3] : "{" + m[1] + "/" + m[2] + "} > " + m[3]); },
    "6.13.g04": (p) => { const m = /\|−(\d+)\| and \|−(\d+)\|/.exec(p.q); const a = +m[1], b = +m[2]; return hit(p, a > b ? "|−" + a + "| > |−" + b + "|" : "|−" + a + "| < |−" + b + "|"); },
    "6.13.g05": (p) => { const m = /orders −(\d+), (\d+), −(\d+)/.exec(p.q); return p.a.includes("−" + m[3] + ", −" + m[1] + ", " + m[1]); },
    "6.13.g06": (p) => { const xs = ints(p.q); return hit(p, S(Math.min(...xs)) + "°"); },

    "6.14.g01": (p) => { const m = /Find: (\S+)/.exec(p.q); const [b, e] = unpow(m[1]); return N(p.a) === b ** e; },
    "6.14.g02": (p) => { const xs = ints(p.q); const b = xs[0], e = xs.length; return p.a === b + [...String(e)].map((d) => SUP[+d]).join(""); },
    "6.14.g03": (p) => { const m = /greater: (\S+) or (\S+)/.exec(p.q); const A = unpow(m[1]), B = unpow(m[2].replace("?", "")); return hit(p, (A[0] ** A[1] > B[0] ** B[1] ? m[1] : m[2].replace("?", "")) + " is greater."); },
    "6.14.g04": (p) => { const m = /Find: (\S+) \+ (\d+)/.exec(p.q); const [b, e] = unpow(m[1]); return N(p.a) === b ** e + +m[2]; },
    "6.14.g05": (p) => { const m = /says (\S+) = (\d+)/.exec(p.q); const [b, e] = unpow(m[1]); return p.a.includes("= " + b ** e) && +m[2] === b * e; },
    "6.14.g06": (p) => { const m = /equals (\S+)\?/.exec(p.q); const [b, e] = unpow(m[1]); return hit(p, Array(e).fill(b).join(" × ")); },
};
