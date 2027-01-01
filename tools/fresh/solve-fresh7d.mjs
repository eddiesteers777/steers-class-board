// Second, separate solvers for js/fresh7d.js (7.18: construct triangles from three measures).
const others = (p) => p.ch.filter((c) => c !== p.a);
const ints = (q) => [...q.matchAll(/(\d+)/g)].map((m) => +m[1]);
const okSides = (a, b, c) => a + b > c && a + c > b && b + c > a;

export const SOLVE = {
    "7.18.g01": (p) => {
        const n = ints(p.q).slice(0, 3).sort((a, b) => a - b), [a, b, c] = n, yes = okSides(a, b, c);
        const want = yes ? "Closes: " + a + "+" + b + ">" + c : a + b === c ? "Flat: " + a + "+" + b + "=" + c : "Open: " + a + "+" + b + "<" + c;
        return p.a === want && others(p).every((w) => w !== want);
    },
    "7.18.g02": (p) => {
        const [a, b, c] = ints(p.q).slice(0, 3), sum = a + b + c, want = sum === 180 ? "Closes: sum 180°" : "Open: sum " + sum + "°";
        return p.a === want && others(p).every((w) => w !== want);
    },
    "7.18.g03": (p) => {
        const [a, b, c] = ints(p.q).slice(0, 3).sort((x, y) => x - y), one = okSides(a, b, c);
        const want = one ? "One: sides " + a + ", " + b + ", " + c : "None: " + a + "+" + b + (a + b === c ? "=" : "<") + c;
        return p.a === want && others(p).every((w) => w !== want);
    },
    "7.18.g04": (p) => {
        const [a, b, c] = ints(p.q).slice(0, 3), sum = a + b + c;
        const want = sum === 180 ? "Many sizes: " + a + "-" + b + "-" + c : "None: sum " + sum + "°";
        return p.a === want && others(p).every((w) => w !== want);
    },
    "7.18.g05": (p) => {
        const [a, b] = ints(p.q), lo = Math.abs(b - a), hi = a + b, x = parseInt(p.a, 10);
        const ok = (s) => { const n = parseInt(s, 10); return n > lo && n < hi; };
        return ok(p.a) && others(p).every((w) => !ok(w)) && x > 0;
    },
    "7.18.g06": (p) => {
        if (/says sides/.test(p.q)) {
            const [a, b, c] = ints(p.q).slice(0, 3).sort((x, y) => x - y);
            const want = "Check " + a + "+" + b + " vs " + c;
            return !okSides(a, b, c) && p.a === want && others(p).every((w) => w !== want);
        }
        if (/each angle is less than 90/.test(p.q)) {
            const [a, b, c] = ints(p.q).slice(0, 3), sum = a + b + c;
            const want = "Sum is " + sum + "°, not 180°";
            return sum !== 180 && p.a === want;
        }
        const [a, b, c] = ints(p.q).slice(0, 3);
        return a + b + c === 180 && p.a === "Many sizes: " + a + "-" + b + "-" + c && others(p).every((w) => !/^Many sizes:/.test(w));
    },
};
