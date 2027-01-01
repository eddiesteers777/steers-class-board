// Second, separate solvers for js/fresh8d.js (8.26 Pythagorean justification, 8.29 cone and sphere from a cylinder).
const others = (p) => p.ch.filter((c) => c !== p.a);
const ints = (q) => [...String(q).matchAll(/(\d+)/g)].map((m) => +m[1]);
const lead = (s) => parseInt(String(s).replace(/−/g, "-"), 10);
const sq = (n) => n * n;

export const SOLVE = {
    "8.26.g01": (p) => {
        const [A, B] = ints(p.q), C = A + B;
        return lead(p.a) === C && others(p).every((w) => lead(w) !== C);
    },
    "8.26.g02": (p) => {
        const n = ints(p.q).slice(0, 3), c = Math.max(...n);
        return p.a.startsWith(c + " ") && /longest/.test(p.a) && others(p).every((w) => !w.startsWith(c + " "));
    },
    "8.26.g03": (p) => {
        const [a, b, c] = ints(p.q).slice(0, 3).sort((x, y) => x - y), S = sq(a) + sq(b), C = sq(c), right = S === C;
        const want = right ? "Right: " + sq(a) + "+" + sq(b) + "=" + C : "Not right: " + sq(a) + "+" + sq(b) + "≠" + C;
        return p.a === want && others(p).every((w) => w !== want);
    },
    "8.26.g04": (p) => {
        const [a, b] = ints(p.q), c2 = sq(a) + sq(b);
        return p.a === "Legs " + a + "," + b + " fill " + c2 && others(p).every((w) => w !== p.a);
    },
    "8.26.g05": (p) => {
        const n = ints(p.q), a = n[0], b = n[1], shown = n[2], S = sq(a) + sq(b), c = Math.round(Math.sqrt(S));
        if (c * c !== S || shown === c) return false;
        const want = (shown > c ? "Shorten " : "Lengthen ") + shown + " to " + c;
        return p.a === want && others(p).every((w) => w !== want);
    },
    "8.26.g06": (p) => {
        const [a, b, c] = ints(p.q).slice(0, 3).sort((x, y) => x - y), S = sq(a) + sq(b), C = sq(c);
        const want = "Not right: " + sq(a) + "+" + sq(b) + "≠" + C;
        return S !== C && p.a === want && others(p).every((w) => w !== want);
    },
    "8.29.g01": (p) => {
        const v = ints(p.q)[0];
        return v % 3 === 0 && lead(p.a) === v / 3 && others(p).every((w) => lead(w) !== v / 3);
    },
    "8.29.g02": (p) => lead(p.a) === 3 && others(p).every((w) => lead(w) !== 3),
    "8.29.g03": (p) => {
        if (/What part of the cylinder/.test(p.q)) return /^\{2\/3\}/.test(p.a) && others(p).every((w) => !/^\{2\/3\}/.test(w));
        const v = ints(p.q).find((n) => n >= 36);
        return v && (2 * v) % 3 === 0 && lead(p.a) === (2 * v) / 3 && others(p).every((w) => lead(w) !== (2 * v) / 3);
    },
    "8.29.g04": (p) => /\{1\/3\}πr²h/.test(p.a) && others(p).every((w) => !/\{1\/3\}πr²h/.test(w)),
    "8.29.g05": (p) => {
        const v = ints(p.q).find((n) => n >= 36);
        return v && v % 3 === 0 && lead(p.a) === v / 3 && others(p).every((w) => lead(w) !== v / 3);
    },
    "8.29.g06": (p) => {
        const v = ints(p.q)[0];
        return v % 3 === 0 && lead(p.a) === v / 3 && /\{1\/3\}/.test(p.a) && others(p).every((w) => lead(w) !== v / 3 || !/\{1\/3\}/.test(w));
    },
};
