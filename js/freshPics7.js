/* ==========================================
   Anchor Board — Fresh numbers with pictures, Phase 7B (Dec 4, 2026): 7.2, 7.10–7.12, 7.14, 7.15.
   Same shape and rules as js/freshPics.js (it gathers these): the same template and seed build the same problem; four
   choices whose wrong ones come from real mistakes. Tests: tools/fresh/pics.test.mjs with tools/fresh/solve-pics7.mjs
   (every answer worked out again from the picture alone).
   7.2 uses the scatter picture (its own scale on each axis, a line through two points) for a proportional graph.
   7.10–7.12 use dot plots and box plots; 7.14 and 7.15 use tables of results.
========================================== */
import { F, frac, choices } from "./freshCore.js?v=2";

const tok = (type, spec) => "[[" + type + " " + JSON.stringify(spec) + "]]";
const S = (n, d = 1) => frac(F(n, d));
const sum = (a) => a.reduce((x, y) => x + y, 0);
const sorted = (a) => a.slice().sort((x, y) => x - y);
const median = (a) => { const s = sorted(a), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const tallest = (v) => { const c = {}; v.forEach((x) => (c[x] = (c[x] || 0) + 1)); return Math.max(...Object.values(c)); };
const u = (n, one, many) => n + " " + (n === 1 ? one : many);
const big = (n) => (n >= 1000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",") : String(n));
/** n values bunched around c (spread s), kept inside lo..hi. */
function bunch(r, n, lo, hi, c, s) { const v = []; for (let i = 0; i < n; i++) v.push(Math.max(lo, Math.min(hi, Math.round(c + (r.next() + r.next() + r.next() - 1.5) * s)))); return v; }

/* ---------- 7.2: proportional graphs (first quadrant) ---------- */
// Every sentence names x first, then y, so a point (x, y) reads straight into it.
const CTX2 = [
    { xl: "Minutes", yl: "Pages", ks: [2, 3, 4], per: "pages per minute", say: (x, y) => "In " + u(x, "minute", "minutes") + ", Ivy reads " + u(y, "page", "pages") + ".", ask: (x) => "How many pages does Ivy read in " + x + " minutes?", what: "the pages Ivy reads" },
    { xl: "Gallons", yl: "Miles", ks: [20, 25, 30], per: "miles per gallon", say: (x, y) => "On " + u(x, "gallon", "gallons") + ", the car goes " + u(y, "mile", "miles") + ".", ask: (x) => "How many miles does the car go on " + x + " gallons?", what: "how far a car goes on its gas" },
    { xl: "Hours", yl: "Miles", ks: [6, 8, 10, 15], per: "miles per hour", say: (x, y) => "In " + u(x, "hour", "hours") + ", Ben bikes " + u(y, "mile", "miles") + ".", ask: (x) => "How many miles does Ben bike in " + x + " hours?", what: "how far Ben bikes" },
    { xl: "Packs", yl: "Pencils", ks: [6, 8, 10, 12], per: "pencils per pack", say: (x, y) => u(x, "pack holds", "packs hold") + " " + u(y, "pencil", "pencils") + ".", ask: (x) => "How many pencils are in " + x + " packs?", what: "pencils in packs" },
    { xl: "Seconds", yl: "Meters", ks: [2, 3, 4, 5], per: "meters per second", say: (x, y) => "In " + u(x, "second", "seconds") + ", the robot rolls " + u(y, "meter", "meters") + ".", ask: (x) => "How many meters does the robot roll in " + x + " seconds?", what: "how far a robot rolls" },
];
const YS = [1, 2, 5, 10, 20, 25, 50];
/** A proportional graph y = kx: axes, the line, and the whole-number points that sit where grid lines cross. */
function propGraph(r) {
    const c = r.pick(CTX2), k = r.pick(c.ks), xmax = r.pick([6, 8, 10]);
    const ys = YS.find((s) => (k * xmax) / s <= 10); if (!ys) return null;
    const ny = Math.ceil((k * xmax) / ys), grid = [];
    for (let x = 1; x <= xmax; x++) if ((k * x) % ys === 0) grid.push([x, k * x]);
    if (grid.length < 2) return null;
    const spec = (pts, extra) => tok("scatter", Object.assign({ x: [0, xmax], y: [0, ny * ys], xs: 1, ys, pts, xl: c.xl, yl: c.yl, line: [[0, 0], [xmax, k * xmax]], size: xmax > 8 ? 17 : 14 }, extra || {}));
    return { c, k, xmax, ys, grid, spec };
}

/* ---------- 7.10: samples ---------- */
const SAMP = [
    { noun: "books read last month", xl: "Books read", x: [0, 10], c: [3, 6] },
    { noun: "hours of sleep last night", xl: "Hours of sleep", x: [4, 12], c: [7, 9] },
    { noun: "pets at home", xl: "Pets", x: [0, 8], c: [2, 4] },
    { noun: "games played last week", xl: "Games", x: [0, 10], c: [3, 6] },
    { noun: "times at the library last month", xl: "Library visits", x: [0, 10], c: [2, 5] },
];
const TOPICS = ["pick pizza for lunch", "walk to school", "play a sport", "have a library card", "want a longer recess", "read before bed"];
const BIAS = [
    { noun: "hours of exercise a week", xl: "Hours of exercise", club: "on the soccer team", x: [0, 12] },
    { noun: "books read last month", xl: "Books read", club: "in the book club", x: [0, 12] },
    { noun: "hours of video games a week", xl: "Hours of games", club: "in the gaming club", x: [0, 12] },
    { noun: "songs played on an instrument this week", xl: "Songs played", club: "in the band", x: [0, 12] },
];
const poss = (t) => t + (/s$/.test(t) && t !== "Bus" ? "'" : "'s");   // Hawks', Bus's, Room 1's
const NAMES = [["Ivy", "Ben"], ["Ava", "Leo"], ["Mia", "Eli"], ["Zoe", "Sam"], ["Ana", "Max"]];

/* ---------- 7.11 and 7.12: two groups ---------- */
const GROUPS = [
    { xl: "Points scored", a: "Hawks", b: "Eagles", unit: "points", thing: "game" },
    { xl: "Minutes to school", a: "Bus", b: "Car", unit: "minutes", thing: "trip" },
    { xl: "Books read", a: "Room 1", b: "Room 2", unit: "books", thing: "student" },
    { xl: "Laps run", a: "Team A", b: "Team B", unit: "laps", thing: "runner" },
    { xl: "Words typed (per min)", a: "1st period", b: "3rd period", unit: "words", thing: "student" },
];
/** A box plot's five numbers, all even, on a 0..40 scale, with a given IQR. */
function five(r, q, lo = 0, hi = 40) {
    const q1 = 2 * r.int(Math.ceil((lo + 2) / 2), Math.floor((hi - q - 2) / 2)), q3 = q1 + q, md = q1 + 2 * r.int(1, q / 2 - 1);
    if (q1 < lo + 2 || q3 > hi - 2) return null;
    const mn = Math.max(lo, q1 - 2 * r.int(1, 5)), mx = Math.min(hi, q3 + 2 * r.int(1, 5));
    if (mn >= q1 || mx <= q3) return null;
    return [mn, q1, md, q3, mx];
}
const boxTok = (G, A, B, extra) => tok("box", Object.assign({ x: [0, 40], step: 2, every: 4, rows: [{ t: G.a, f: A }, { t: G.b, f: B }], xl: G.xl }, extra || {}));
/** A symmetric dot plot shape around 0 (offsets −3..3) whose MAD is 1, 1.5 or 2. */
function shape(r) {
    for (let t = 0; t < 200; t++) {
        const c = [r.int(1, 3), r.int(1, 4), r.int(1, 4), r.int(0, 3)];   // counts at 0, ±1, ±2, ±3
        const v = []; c.forEach((n, o) => { for (let i = 0; i < n; i++) { v.push(o); if (o) v.push(-o); } });
        if (v.length > 15 || v.length < 7) continue;
        const mad = sum(v.map(Math.abs)) / v.length;
        if ([1, 1.5, 2].includes(mad)) return { v, mad };
    }
    return null;
}

/* ---------- 7.14 and 7.15: tables of results ---------- */
const COLORS = ["Red", "Blue", "Green", "Yellow"];
const dec = (h) => (h % 100 === 0 ? String(h / 100) : (h / 100).toFixed(2).replace(/0$/, ""));   // hundredths -> 0.35, 0.4

export const TEMPLATES = [
    /* ===== 7.2: proportional relationships on a graph ===== */
    { id: "7.2.p01", std: "7.2", lvl: 1, pic: "scatter", name: "Read the constant of proportionality from a graph",
        make(r) {
            const G = propGraph(r); if (!G) return null;
            const { c, k, grid } = G, pts = r.shuffle(grid).slice(0, 2).sort((a, b) => a[0] - b[0]), far = pts[1];
            const ans = S(k);
            return { q: "The graph shows " + c.what + ". What is the constant of proportionality (" + c.per + ")? " + G.spec(pts), a: ans,
                ch: choices(r, ans, [S(1, k) /* divided x by y */, far[0] > 1 ? S(far[1]) : null /* read a point's y, not y for 1 */, String(G.ys) /* the grid step */], [S(k + G.ys), S(2 * k)]),
                st: ["Pick a marked point (x, y). The constant of proportionality is y ÷ x.", "It is also the y-value when x = 1."] };
        } },
    { id: "7.2.p02", std: "7.2", lvl: 1, pic: "scatter", name: "What does a point on a proportional graph mean?",
        make(r) {
            const G = propGraph(r); if (!G) return null;
            const { c, k, grid } = G, kind = r.pick(["any", "any", "one", "zero"]);
            let P, wr;
            if (kind === "zero") { P = [0, 0]; wr = [[0, k] /* thought it starts at k */, [k, 0], [1, 0]]; }
            else if (kind === "one") { P = [1, k]; if (k % G.ys) return null; wr = [[k, 1] /* swapped x and y */, [0, k] /* read as a starting amount */, [2, k]]; }
            else { const g2 = grid.filter(([x]) => x >= 2); if (!g2.length) return null; P = r.pick(g2); wr = [[P[1], P[0]] /* swapped x and y */, [1, P[1]] /* read y as the unit rate */, [P[0], k] /* the unit rate put in */]; }
            const ans = c.say(P[0], P[1]);
            return { q: "What does the marked point (" + P[0] + ", " + P[1] + ") mean? " + G.spec([P]), a: ans,
                ch: choices(r, ans, wr.map(([x, y]) => c.say(x, y))),
                st: ["The first number is " + c.xl.toLowerCase() + " (across). The second is " + c.yl.toLowerCase() + " (up).", "Put both numbers into a sentence about the situation, in that order."] };
        } },
    { id: "7.2.p03", std: "7.2", lvl: 2, pic: "scatter", name: "Is the graphed relationship proportional?",
        make(r) {
            const kind = r.pick(["prop", "shift", "curve"]), c = r.pick(CTX2), xmax = 6;
            let pts, ys;
            if (kind === "curve") { const m = r.pick([1, 2]); pts = [0, 1, 2, 3, 4].map((x) => [x, m * x * x]); ys = m === 1 ? 2 : 4; }
            else { const k = r.pick([1, 2, 3]), b = kind === "shift" ? r.pick([2, 3, 4, 5]) : 0; pts = [0, 1, 2, 3, 4, 5].map((x) => [x, k * x + b]); ys = 2; }
            const top = Math.max(...pts.map((p) => p[1])), ny = Math.ceil(top / ys) + 1; if (ny > 10) return null;
            const T = { P: "Proportional: a straight line through (0, 0)", S: "Not proportional: it misses (0, 0)", C: "Not proportional: it is not a straight line",
                L: "Proportional: the points make a line", O: "Proportional: it starts at (0, 0)", X: "Not proportional: y grows as x grows" };
            const ans = { prop: T.P, shift: T.S, curve: T.C }[kind];
            const wr = { prop: [T.S, T.C, T.X], shift: [T.P, T.L /* a line is enough */, T.C], curve: [T.P, T.O /* through (0, 0) is enough */, T.S] }[kind];
            return { q: "The graph shows " + c.what + ". Is the relationship proportional? " + tok("scatter", { x: [0, xmax], y: [0, ny * ys], xs: 1, ys, pts, xl: c.xl, yl: c.yl, size: 14 }), a: ans,
                ch: choices(r, ans, wr),
                st: ["A proportional graph is a straight line.", "It must also go through (0, 0): 0 of one means 0 of the other."] };
        } },
    { id: "7.2.p04", std: "7.2", lvl: 2, pic: "scatter", name: "Which equation matches the proportional graph?",
        make(r) {
            const G = propGraph(r); if (!G) return null;
            const { c, k, grid } = G, pts = r.shuffle(grid).slice(0, 2).sort((a, b) => a[0] - b[0]), far = pts[1];
            const ans = "y = " + S(k) + "x";
            return { q: "The graph shows " + c.what + ". Which equation matches it? " + G.spec(pts), a: ans,
                ch: choices(r, ans, ["y = " + S(1, k) + "x" /* x over y */, "y = x + " + k /* added instead of multiplied */, far[0] > 1 ? "y = " + far[1] + "x" /* a point's y as the rate */ : null], ["y = " + (k + G.ys) + "x", "y = " + 2 * k + "x"]),
                st: ["A proportional relationship is y = kx.", "Find k: pick a marked point and divide y by x."] };
        } },
    { id: "7.2.p05", std: "7.2", lvl: 2, pic: "scatter", name: "Use the graph's rate to predict past the graph",
        make(r) {
            const G = propGraph(r); if (!G) return null;
            const { c, k, grid, xmax } = G, X = xmax + r.int(2, 10), pts = r.shuffle(grid).slice(0, 2).sort((a, b) => a[0] - b[0]);
            const ans = big(k * X), last = pts[1];
            return { q: "The graph shows " + c.what + ". At the same rate, " + c.ask(X).replace(/^H/, "h") + " " + G.spec(pts), a: ans,
                ch: choices(r, ans, [big(k + X) /* added the rate */, last[0] > 1 ? big(last[1] * X) /* a point's y as the rate */ : null, big(k * xmax) /* stopped at the edge of the graph */], [big(k * (X - 1)), big(k * X + k)]),
                st: ["Find the rate first: y ÷ x for a marked point.", "Multiply the rate by the new x-value."] };
        } },
    { id: "7.2.p06", std: "7.2", lvl: 3, pic: "scatter", name: "Find the mistake: reading the unit rate from a point",
        make(r) {
            const G = propGraph(r); if (!G) return null;
            const { c, k, grid } = G, g2 = grid.filter(([x]) => x >= 2); if (!g2.length) return null;
            const [a, b] = r.pick(g2), unit = c.per.replace(/^\S+ /, "");   // "per minute"
            const ans = "He did not divide by " + a + ". The rate is " + S(k) + " " + unit + ".";
            return { q: "Ben looked at the marked point (" + a + ", " + b + ") and said the unit rate is " + b + " " + c.per + ". What is his mistake? " + G.spec([[a, b]]), a: ans,
                ch: choices(r, ans, ["There is no mistake. The rate is " + b + " " + unit + "." /* a point's y is not the unit rate */, "He should divide " + a + " by " + b + ". The rate is " + S(a, b) + " " + unit + "." /* x over y */, b - a !== k ? "He should subtract. The rate is " + (b - a) + " " + unit + "." : null /* subtracted */], ["He should add. The rate is " + (a + b) + " " + unit + "."]),
                st: ["The unit rate is y for 1 unit of x.", "A point (x, y) gives the rate y ÷ x."] };
        } },

    /* ===== 7.10: samples ===== */
    { id: "7.10.p01", std: "7.10", lvl: 1, pic: "dots", name: "What percent of the sample? Read a dot plot",
        make(r) {
            const C = r.pick(SAMP), n = r.pick([10, 20, 20, 25]), v = bunch(r, n, C.x[0], C.x[1], r.int(...C.c), 4); if (tallest(v) > 7) return null;
            const T = r.int(C.c[0], C.c[1] + 1), k = v.filter((x) => x >= T).length, eq = v.filter((x) => x === T).length; if (k === 0 || k === n || eq === 0) return null;
            const P = (m) => (m * 100) / n + "%", ans = P(k);
            return { q: "Each dot is one student in a random sample: " + C.noun + ". What percent of these " + n + " students had " + T + " or more? " + tok("dots", { x: C.x, rows: [{ v }], xl: C.xl }), a: ans,
                ch: choices(r, ans, [k + "%" /* the count, not a percent */, P(n - k) /* the other part */, P(k - eq) /* left out the ones at exactly T */], [P(eq), P(k + 1)]),
                st: ["Count the dots at " + T + " and to the right of it.", "Percent = that count ÷ " + n + " × 100."] };
        } },
    { id: "7.10.p02", std: "7.10", lvl: 2, pic: "dots", name: "Use a random sample to predict for the whole school",
        make(r) {
            const C = r.pick(SAMP), n = r.pick([10, 20, 25]), v = bunch(r, n, C.x[0], C.x[1], r.int(...C.c), 4); if (tallest(v) > 7) return null;
            const T = r.int(C.c[0], C.c[1] + 1), k = v.filter((x) => x >= T).length, eq = v.filter((x) => x === T).length; if (k === 0 || k === n || eq === 0) return null;
            const N = n * r.int(12, 40), pr = (m) => big((m * N) / n), ans = pr(k);
            return { q: "Each dot is one student in a random sample of " + n + ": " + C.noun + ". The school has " + big(N) + " students. Predict how many had " + T + " or more. " + tok("dots", { x: C.x, rows: [{ v }], xl: C.xl }), a: ans,
                ch: choices(r, ans, [String(k) /* the sample count only */, pr(n - k) /* the other part */, pr(k - eq) /* left out exactly T */], [pr(eq), pr(k + 1)]),
                st: ["What fraction of the sample had " + T + " or more?", "The same fraction of the " + big(N) + " students is the prediction."] };
        } },
    { id: "7.10.p03", std: "7.10", lvl: 2, pic: "dots", name: "Many random samples: estimate the population percent",
        make(r) {
            const c = 5 * r.int(8, 12), half = [], m = r.int(5, 7);
            for (let i = 0; i < m; i++) half.push(5 * r.pick([1, 1, 1, 2, 2, 3, 4]));
            if (Math.max(...half) < 10) return null;
            const v = [c, ...half.map((d) => c - d), ...half.map((d) => c + d)]; if (tallest(v) > 6) return null;
            const mn = Math.min(...v), mx = Math.max(...v), topic = r.pick(TOPICS);
            const ans = c + "%";
            return { q: "Each dot is one random sample of 20 students: the percent who " + topic + ". What is the best estimate for all the students? " + tok("dots", { x: [20, 80], step: 5, every: 10, rows: [{ v }], xl: "Percent in the sample" }), a: ans,
                ch: choices(r, ans, [mn + "%" /* the lowest sample */, mx + "%" /* the highest sample */, (mx - mn) + "%" /* the range */], ["50%", (c + 25) + "%"]),
                st: ["Each sample gives a slightly different answer. That is normal.", "The center of all the samples is the best estimate."] };
        } },
    { id: "7.10.p04", std: "7.10", lvl: 3, pic: "dots", name: "Random or biased sample? Pick the better estimate",
        make(r) {
            const B = r.pick(BIAS), [A1, A2] = r.shuffle(r.pick(NAMES));
            const v1 = bunch(r, 15, 0, 12, r.int(2, 5), 4), v2 = bunch(r, 15, 0, 12, r.int(7, 9), 4); if (tallest(v1) > 6 || tallest(v2) > 6) return null;
            const m1 = median(v1), m2 = median(v2); if (m2 - m1 < 2) return null;
            const rows = r.next() < 0.5 ? [{ t: A1, v: v1 }, { t: A2, v: v2 }] : [{ t: A2, v: v2 }, { t: A1, v: v1 }];
            const say = (who, m) => who + "'s, median " + m, ans = say(A1, m1);
            return { q: A1 + " asked 15 random students; " + A2 + " asked 15 students " + B.club + ": " + B.noun + ". Whose median better estimates all students'? " + tok("dots", { x: B.x, every: 2, rows, xl: B.xl }), a: ans,
                ch: choices(r, ans, [say(A2, m2) /* the club is not random */, say(A1, m2) /* read the other row */, say(A2, m1)]),
                st: ["Which sample was chosen at random? A club is not like all students.", "Find the middle dot of that row (the 8th of 15)."] };
        } },
    { id: "7.10.p05", std: "7.10", lvl: 3, pic: "dots", name: "Two random samples together: predict for the school",
        make(r) {
            const C = r.pick(SAMP), c = r.int(...C.c), v1 = bunch(r, 20, C.x[0], C.x[1], c, 4), v2 = bunch(r, 20, C.x[0], C.x[1], c, 4);
            if (tallest(v1) > 6 || tallest(v2) > 6) return null;
            const T = r.int(C.c[0], C.c[1] + 1), k1 = v1.filter((x) => x >= T).length, k2 = v2.filter((x) => x >= T).length;
            if (k1 === k2 || !k1 || !k2 || k1 === 20 || k2 === 20) return null;
            const N = 40 * r.int(10, 30), ans = big(((k1 + k2) * N) / 40);
            return { q: "Two random samples of 20 students: " + C.noun + ". The school has " + big(N) + " students. Use both samples to predict how many had " + T + " or more. " + tok("dots", { x: C.x, rows: [{ t: "Sample 1", v: v1 }, { t: "Sample 2", v: v2 }], xl: C.xl }), a: ans,
                ch: choices(r, ans, [big((k1 * N) / 20) /* sample 1 only */, big((k2 * N) / 20) /* sample 2 only */, String(k1 + k2) /* the count, not scaled up */], [big(N - ((k1 + k2) * N) / 40)]),
                st: ["Put the samples together: 40 students. How many had " + T + " or more?", "That fraction of " + big(N) + " is the prediction."] };
        } },

    /* ===== 7.11: how far apart are two centers, in spreads? ===== */
    { id: "7.11.p01", std: "7.11", lvl: 1, pic: "box", name: "Difference between two medians (box plots)",
        make(r) {
            const G = r.pick(GROUPS), q = 2 * r.int(3, 5), A = five(r, q), B = five(r, q); if (!A || !B) return null;
            const d = Math.abs(A[2] - B[2]); if (d < 2) return null;
            const ans = u(d, G.unit.replace(/s$/, ""), G.unit);
            const U = (n) => u(n, G.unit.replace(/s$/, ""), G.unit);
            return { q: "What is the difference between the medians of the two groups? " + boxTok(G, A, B), a: ans,
                ch: choices(r, ans, [Math.abs(A[4] - B[4]) ? U(Math.abs(A[4] - B[4])) : null /* the maximums */, Math.abs(A[0] - B[0]) ? U(Math.abs(A[0] - B[0])) : null /* the minimums */, U(q) /* the IQR */], [U(Math.abs(A[3] - B[1])), U(Math.abs(A[1] - B[3])), U(d + 2)]),
                st: ["The median is the thick line inside each box.", "Read both medians, then subtract the smaller from the larger."] };
        } },
    { id: "7.11.p02", std: "7.11", lvl: 2, pic: "box", name: "The medians are how many IQRs apart?",
        make(r) {
            const G = r.pick(GROUPS), q = r.pick([4, 6, 8]), A = five(r, q), B = five(r, q); if (!A || !B) return null;
            const d = Math.abs(A[2] - B[2]); if (!d || (2 * d) % q) return null;   // a whole or half number of IQRs
            const R = (a, b) => S(a, b), ans = R(d, q), rng = A[4] - A[0];
            return { q: "Both groups have the same IQR. The difference of the medians is how many IQRs? " + boxTok(G, A, B), a: ans,
                ch: choices(r, ans, [R(q, d) /* divided the wrong way */, String(d) /* the difference, not divided */, R(d, rng) /* divided by the range */], [R(d + q, q), R(2 * d, q)]),
                st: ["IQR = Q3 − Q1: the width of a box. Find the difference of the medians too.", "Divide: difference of medians ÷ IQR."] };
        } },
    { id: "7.11.p03", std: "7.11", lvl: 2, pic: "dots", name: "The means are how many MADs apart? (dot plots)",
        make(r) {
            const G = r.pick(GROUPS), sh = shape(r); if (!sh) return null;
            const c1 = r.int(3, 11), c2 = r.int(3, 11), d = Math.abs(c1 - c2); if (d < 2) return null;
            const mad = sh.mad, f = F(2 * d, 2 * mad); if (f.d > 2) return null;
            const sh2 = r.next() < 0.5 ? sh.v : sh.v.map((x) => -x);   // the same spread, mirrored
            const v1 = sh.v.map((o) => c1 + o), v2 = sh2.map((o) => c2 + o);
            const R = (x) => frac(x), ans = R(f), rng = Math.max(...v1) - Math.min(...v1);
            return { q: "Both data sets have a MAD of " + mad + ". The difference of the means is how many MADs? " + tok("dots", { x: [0, 14], rows: [{ t: G.a, v: v1 }, { t: G.b, v: v2 }], xl: G.xl }), a: ans,
                ch: choices(r, ans, [R(F(2 * mad, 2 * d)) /* divided the wrong way */, String(d) /* not divided by the MAD */, R(F(d, rng)) /* divided by the range */], [R(F(2 * d + 2, 2 * mad)), R(F(2 * d, 2 * mad + 2))]),
                st: ["Each plot is balanced, so its mean is the middle of the dots.", "Divide: difference of the means ÷ MAD."] };
        } },
    { id: "7.11.p04", std: "7.11", lvl: 3, pic: "box", name: "How far apart, and how much overlap?",
        make(r) {
            const G = r.pick(GROUPS), q = r.pick([4, 6, 8]), want = r.pick([F(1, 2), F(1), F(3), F(4)]), d = (want.n * q) / want.d;
            if (!Number.isInteger(d) || d % 2 || d > 30) return null;
            const A = five(r, q, 0, 40 - d); if (!A) return null;
            const B = A.map((x) => x + d); if (B[4] > 40) return null;
            const LOT = "a lot of overlap", LITTLE = "very little overlap", desc = (f) => (f.n <= f.d ? LOT : LITTLE);
            const say = (f, w) => "About " + frac(f) + " IQR" + (f.n <= f.d ? "" : "s") + " apart: " + w, ans = say(want, desc(want));
            const flip = (w) => (w === LOT ? LITTLE : LOT), inv = F(want.d * 1, want.n);
            return { q: "The two groups have the same IQR. How far apart are the medians, in IQRs, and what does that say about overlap? " + boxTok(G, A, B), a: ans,
                ch: choices(r, ans, [say(want, flip(desc(want))) /* right distance, wrong meaning */, say(inv, desc(inv)) /* divided the wrong way */, say(F(d), desc(F(d))) /* not divided by the IQR */], [say(F(q), desc(F(q))), say(F(d + q, q), flip(desc(F(d + q, q))))]),
                st: ["Distance in IQRs = difference of medians ÷ IQR.", "About 1 IQR or less: the boxes share a lot. 3 or more: they hardly touch."] };
        } },
    { id: "7.11.p05", std: "7.11", lvl: 1, pic: "dots", name: "Difference between two medians (dot plots)",
        make(r) {
            const G = r.pick(GROUPS), n1 = r.pick([9, 11, 13]), n2 = r.pick([9, 11, 13]);
            const v1 = bunch(r, n1, 0, 14, r.int(3, 7), 5), v2 = bunch(r, n2, 0, 14, r.int(6, 11), 5); if (tallest(v1) > 5 || tallest(v2) > 5) return null;
            const m1 = median(v1), m2 = median(v2), d = Math.abs(m1 - m2); if (d < 1) return null;
            const U = (n) => u(n, G.unit.replace(/s$/, ""), G.unit), ans = U(d);
            const dx = Math.abs(Math.max(...v1) - Math.max(...v2)), dn = Math.abs(Math.min(...v1) - Math.min(...v2));
            return { q: "Each dot is one " + G.thing + ". What is the difference between the medians of the two groups? " + tok("dots", { x: [0, 14], rows: [{ t: G.a, v: v1 }, { t: G.b, v: v2 }], xl: G.xl }), a: ans,
                ch: choices(r, ans, [dx ? U(dx) : null /* the largest values */, dn ? U(dn) : null /* the smallest values */, U(d + 1) /* off by one counting */], [U(d + 2), d > 1 ? U(d - 1) : null, U(d + 3)]),
                st: ["The median is the middle dot when the dots are in order.", "Find each group's median, then subtract."] };
        } },

    /* ===== 7.12: compare two groups in context ===== */
    { id: "7.12.p01", std: "7.12", lvl: 1, pic: "box", name: "Which group varies more? Compare the IQRs",
        make(r) {
            const G = r.pick(GROUPS), qa = 2 * r.int(4, 7), qb = qa - 2 * r.int(1, 3);
            const A = five(r, qa), B = five(r, qb); if (!A || !B) return null;
            const ra = A[4] - A[0], rb = B[4] - B[0]; if (rb <= ra) return null;   // the range points the other way
            const say = (t, n) => t + ": IQR " + n, ans = say(G.a, qa);
            const [X, Y] = r.next() < 0.5 ? [A, B] : [B, A], rows = X === A ? [G.a, G.b] : [G.b, G.a];
            return { q: "Use the IQR. Which group's data varies more? " + tok("box", { x: [0, 40], step: 2, every: 4, rows: [{ t: rows[0], f: X }, { t: rows[1], f: Y }], xl: G.xl }), a: ans,
                ch: choices(r, ans, [say(G.b, qb) /* the narrower box */, say(G.b, rb) /* used the range */, say(G.a, ra) /* the range, called the IQR */]),
                st: ["The IQR is the width of the box: Q3 − Q1.", "The wider box varies more in its middle half."] };
        } },
    { id: "7.12.p02", std: "7.12", lvl: 2, pic: "dots", name: "Find and compare the means of two dot plots",
        make(r) {
            const G = r.pick(GROUPS);
            const one = (lo) => { for (let t = 0; t < 300; t++) { const n = r.int(8, 11), v = bunch(r, n, 0, 14, lo + r.int(0, 3), 6); if (sum(v) % n === 0 && tallest(v) <= 5) return v; } return null; };
            const v1 = one(2), v2 = one(5); if (!v1 || !v2) return null;
            const M = (v) => sum(v) / v.length, a1 = M(v1), a2 = M(v2), d1 = median(v1), d2 = median(v2);
            if (a1 === a2 || (a1 === d1 && a2 === d2) || !Number.isInteger(d1) || !Number.isInteger(d2)) return null;
            const say = (x, y) => G.a + " " + x + ", " + G.b + " " + y, ans = say(a1, a2);
            return { q: "Each dot is one " + G.thing + ". What is the mean of each group? " + tok("dots", { x: [0, 14], rows: [{ t: G.a, v: v1 }, { t: G.b, v: v2 }], xl: G.xl }), a: ans,
                ch: choices(r, ans, [say(d1, d2) /* the medians */, say(a2, a1) /* the groups swapped */, say(a1, d2)], [say(d1, a2), say(a1 + 1, a2)]),
                st: ["Mean = the sum of all the values ÷ how many dots.", "Do each group on its own."] };
        } },
    { id: "7.12.p03", std: "7.12", lvl: 2, pic: "box", name: "Who scores more in a typical case? Medians, not maximums",
        make(r) {
            const G = r.pick(GROUPS), q = 2 * r.int(3, 5), A = five(r, q, 10, 36); if (!A) return null;
            const md = A[2] - 2 * r.int(3, 5), q1 = md - 2 * r.int(1, q / 2 - 1), q3 = q1 + q, mx = Math.min(40, A[4] + 2 * r.int(1, 3)), mn = Math.max(0, q1 - 2 * r.int(1, 4)), B = [mn, q1, md, q3, mx];
            if (mn >= q1 || q3 >= mx || mx <= A[4]) return null;   // A's median higher, B's maximum higher
            const T = { a: G.a + " is higher in a typical " + G.thing + ": greater median", b: G.b + " is higher in a typical " + G.thing + ": greater maximum",
                c: G.b + " is higher in a typical " + G.thing + ": greater median", s: "They are about the same: the boxes overlap" };
            if (A[1] > B[3]) T.s = "They are about the same: the whiskers overlap";
            return { q: "Which statement is supported by the box plots? " + boxTok(G, A, B), a: T.a,
                ch: choices(r, T.a, [T.b /* looked at the largest value */, T.c /* misread the medians */, T.s /* overlap means equal */]),
                st: ["A typical value is the median: the thick line in the box.", "One very large value (the maximum) does not make a group higher overall."] };
        } },
    { id: "7.12.p04", std: "7.12", lvl: 3, pic: "box", name: "Which group is more consistent? IQR, not range",
        make(r) {
            const G = r.pick(GROUPS), qa = 2 * r.int(2, 4), qb = qa + 2 * r.int(2, 4);
            const A0 = five(r, qa), B = five(r, qb); if (!A0 || !B) return null;
            const A = [Math.max(0, A0[1] - 2 * r.int(5, 9)), A0[1], A0[2], A0[3], Math.min(40, A0[3] + 2 * r.int(4, 8))];   // long whiskers: an unusual value
            const ra = A[4] - A[0], rb = B[4] - B[0]; if (rb >= ra || A[0] >= A[1]) return null;
            const T = { a: G.a + ": smaller IQR (" + qa + ")", b: G.b + ": smaller range (" + rb + ")", c: G.a + ": smaller range (" + ra + ")", d: G.b + ": smaller IQR (" + qb + ")" };
            return { q: "Which group is more consistent in its middle half? Choose the group and the measure that shows it. " + boxTok(G, A, B), a: T.a,
                ch: choices(r, T.a, [T.b /* the range, pulled by one extreme value */, T.c /* A's range is not smaller */, T.d /* B's IQR is not smaller */]),
                st: ["The middle half of the data is the box. Its width is the IQR.", "The range uses only the two most extreme values."] };
        } },
    { id: "7.12.p05", std: "7.12", lvl: 2, pic: "box", name: "What percent of one group is above the other's median?",
        make(r) {
            // Blind check (Dec 4): the other median lands inside one quarter of the box plot, never on a quartile, so the answer is a clear range.
            const G = r.pick(GROUPS), q = 2 * r.int(4, 6), A = five(r, q); if (!A) return null;
            const at = r.int(0, 3), w = A[at + 1] - A[at]; if (w < 4) return null;
            const mB = A[at] + 2 * r.int(1, w / 2 - 1), qb = 2 * r.int(3, 5);
            const lo = mB - 2 * r.int(1, qb / 2 - 1), B = [Math.max(0, lo - 2 * r.int(1, 4)), lo, mB, lo + qb, Math.min(40, lo + qb + 2 * r.int(1, 4))];
            if (lo <= 0 || lo + qb >= 40 || B[0] >= B[1] || B[4] <= B[3]) return null;
            const R = ["Between 75% and 100%", "Between 50% and 75%", "Between 25% and 50%", "Less than 25%"], ans = R[at];
            const [X, Y] = r.next() < 0.5 ? [[G.a, A], [G.b, B]] : [[G.b, B], [G.a, A]];
            return { q: "About what percent of " + poss(G.a) + " data is greater than " + poss(G.b) + " median? " + tok("box", { x: [0, 40], step: 2, every: 4, rows: [{ t: X[0], f: X[1] }, { t: Y[0], f: Y[1] }], xl: G.xl }), a: ans,
                ch: choices(r, ans, R.filter((s) => s !== ans) /* counted the wrong way along the box, or the quarter next door */),
                st: ["Find " + poss(G.b) + " median. Which quarter of " + poss(G.a) + " box plot does it land in?", "Each part (whisker, half box, half box, whisker) holds about 25% of the data. Count the parts to the right of it."] };
        } },

    /* ===== 7.14: probability models from data ===== */
    { id: "7.14.p01", std: "7.14", lvl: 1, pic: "table", name: "Experimental probability from a table of spins",
        make(r) {
            const n = r.pick([3, 4]), N = r.pick([20, 40, 50, 60, 80, 100]), cols = COLORS.slice(0, n);
            const cnt = cols.map(() => r.int(1, 10)), tot = sum(cnt), k = cnt.map((c) => Math.round((c * N) / tot)); k[n - 1] = N - sum(k.slice(0, n - 1)); if (k.some((x) => x < 2)) return null;
            const i = r.int(0, n - 1), ans = S(k[i], N);
            return { q: "A spinner was spun " + N + " times. What is the experimental probability of " + cols[i] + "? " + tok("table", { cols: ["Color", "Times"], rows: cols.map((c, j) => [c, k[j]]) }), a: ans,
                ch: choices(r, ans, [S(k[i], N - k[i]) /* compared to the rest, not the total */, S(1, n) /* assumed equal parts */, S(N - k[i], N) /* the chance of NOT landing there */], [S(k[i], 100), S(k[i] + 1, N)]),
                st: ["Experimental probability = times it happened ÷ total spins.", "Add every row to check the total: " + N + "."] };
        } },
    { id: "7.14.p02", std: "7.14", lvl: 2, pic: "table", name: "Predict from experimental results",
        make(r) {
            const n = r.pick([3, 4]), N = r.pick([20, 25, 40, 50]), cols = COLORS.slice(0, n);
            const cnt = cols.map(() => r.int(1, 10)), tot = sum(cnt), k = cnt.map((c) => Math.round((c * N) / tot)); k[n - 1] = N - sum(k.slice(0, n - 1)); if (k.some((x) => x < 2)) return null;
            const i = r.int(0, n - 1), M = N * r.int(3, 12), ans = big((k[i] * M) / N);
            return { q: "A spinner was spun " + N + " times. Based on these results, about how many times will it land on " + cols[i] + " in " + big(M) + " spins? " + tok("table", { cols: ["Color", "Times"], rows: cols.map((c, j) => [c, k[j]]) }), a: ans,
                ch: choices(r, ans, [String(k[i]) /* the old count */, M % n ? null : big(M / n) /* as if every color were equally likely */, big(M - (k[i] * M) / N) /* the spins that are NOT that color */], [big(k[i] + M), big(((k[i] + 1) * M) / N)]),
                st: ["Find the experimental probability: " + cols[i] + " ÷ total.", "Multiply it by " + big(M) + "."] };
        } },
    { id: "7.14.p03", std: "7.14", lvl: 1, pic: "table", name: "The missing probability in a model",
        make(r) {
            const n = r.pick([3, 4]), cols = ["Red", "Blue", "Green", "White"].slice(0, n), h = cols.map(() => 5 * r.int(1, 8));
            const rest = 100 - sum(h.slice(0, n - 1)); if (rest < 5) return null; h[n - 1] = rest;
            const miss = r.int(0, n - 1), ans = dec(h[miss]), shown = 100 - h[miss];
            return { q: "This model is for picking one cube from a bag. What is the missing probability? " + tok("table", { cols: ["Color", "Probability"], rows: cols.map((c, j) => [c, j === miss ? "?" : dec(h[j])]) }), a: ans,
                ch: choices(r, ans, [dec(shown) /* the sum of the others, not 1 minus it */, String(100 - shown) /* a percent, written as a whole number */, (100 / n) % 5 === 0 ? dec(100 / n) /* as if all were equal */ : null], [dec(h[miss] + 10), dec(Math.abs(h[miss] - 5) || 15)]),
                st: ["All the probabilities in a model add up to 1.", "1 − (the sum of the others) = the missing one."] };
        } },
    { id: "7.14.p04", std: "7.14", lvl: 3, pic: "table", name: "Model vs results: what does the model predict, how far off?",
        make(r) {
            const n = r.pick([3, 4]), cols = COLORS.slice(0, n), N = n * r.int(5, 15), P = N / n;
            const k = cols.map(() => P + r.int(-4, 4)); k[n - 1] = N - sum(k.slice(0, n - 1)); if (k.some((x) => x < 1)) return null;
            const i = r.int(0, n - 1), off = Math.abs(k[i] - P); if (!off) return null;
            const say = (p, o) => "Predicted " + p + "; off by " + o, ans = say(P, off);
            return { q: "Each of the " + n + " colors is equally likely. In " + N + " spins, how many " + cols[i] + " does the model predict, and how far off was the result? " + tok("table", { cols: ["Color", "Times"], rows: cols.map((c, j) => [c, k[j]]) }), a: ans,
                ch: choices(r, ans, [say(k[i], 0) /* used the result as the model */, say(P, k[i]) /* the result, not the difference */, N % (n + 1) ? say(N - k[i], Math.abs(N - k[i] - P)) : say(N / (n + 1), Math.abs(k[i] - N / (n + 1)))], [say(P + 1, off + 1), say(P, off + 2)]),
                st: ["The model predicts " + N + " ÷ " + n + " for each color.", "How far off = the difference between the result and the prediction."] };
        } },
    { id: "7.14.p05", std: "7.14", lvl: 2, pic: "table", name: "Which outcome is most likely, from the data?",
        make(r) {
            const n = r.pick([3, 4]), N = r.pick([20, 40, 50, 80, 100]), cols = COLORS.slice(0, n);
            const cnt = cols.map(() => r.int(1, 10)), tot = sum(cnt), k = cnt.map((c) => Math.round((c * N) / tot)); k[n - 1] = N - sum(k.slice(0, n - 1));
            if (k.some((x) => x < 2)) return null;
            const top = Math.max(...k), low = Math.min(...k); if (k.filter((x) => x === top).length > 1 || k.filter((x) => x === low).length > 1) return null;
            const it = k.indexOf(top), il = k.indexOf(low), say = (c, f) => c + ", about " + f, ans = say(cols[it], S(top, N));
            return { q: "A spinner was spun " + N + " times. Which color is most likely on the next spin, and about what is its probability? " + tok("table", { cols: ["Color", "Times"], rows: cols.map((c, j) => [c, k[j]]) }), a: ans,
                ch: choices(r, ans, [say(cols[il], S(low, N)) /* the least likely */, say(cols[it], S(1, n)) /* equal parts assumed */, say(cols[it], S(top, N - top)) /* compared to the rest */]),
                st: ["The color that came up most often is most likely next.", "Its probability is about its count ÷ " + N + "."] };
        } },

    /* ===== 7.15: simulations, experimental vs theoretical ===== */
    { id: "7.15.p01", std: "7.15", lvl: 1, pic: "table", name: "Experimental probability after a simulation",
        make(r) {
            const p = r.pick([[1, 2, "a coin", "Heads"], [1, 4, "a spinner with 4 equal parts", "Red"], [1, 5, "a spinner with 5 equal parts", "Red"]]), T = [10, 20, 50, 100];
            const rows = T.map((t) => [t, Math.max(0, Math.round((t * p[0]) / p[1]) + r.int(-3, 3))]);
            const [t1, k1] = rows[3], [t0, k0] = rows[0]; if (k1 * p[1] === t1 * p[0] || k0 * t1 === k1 * t0) return null;
            if (rows.some(([t, k], j) => j && (k < rows[j - 1][1] || k - rows[j - 1][1] > t - rows[j - 1][0]))) return null;   // running totals
            const ans = S(k1, t1);
            return { q: "Ava's class tested " + p[2] + ". After " + t1 + " tries, what is the experimental probability of " + p[3] + "? " + tok("table", { cols: ["Tries so far", p[3]], rows }), a: ans,
                ch: choices(r, ans, [S(p[0], p[1]) /* the theoretical probability */, S(k0, t0) /* the first row */, S(k1, t1 - k1) /* compared to the rest */], [S(k1 + 1, t1)]),
                st: ["Use the row for " + t1 + " tries.", "Experimental probability = times it happened ÷ tries."] };
        } },
    { id: "7.15.p02", std: "7.15", lvl: 2, pic: "table", name: "How far is experimental from theoretical? (percents)",
        make(r) {
            const p = r.pick([[50, "a coin", "Heads"], [25, "a spinner with 4 equal parts", "Red"], [20, "a spinner with 5 equal parts", "Red"]]), T = r.pick([20, 25, 50]);
            const pc = p[0] + r.pick([-1, 1]) * (100 / T) * r.int(1, 4), k = (pc * T) / 100; if (!Number.isInteger(k) || k < 1) return null;
            const d = Math.abs(pc - p[0]), ans = d + " percentage points";
            const rows = [[10, Math.round(p[0] / 10) + r.int(-2, 2)], [T, k]]; if (k < rows[0][1] || k - rows[0][1] > T - 10) return null;   // running totals
            return { q: "The theoretical probability of " + p[2] + " on " + p[1] + " is " + p[0] + "%. How far from it is the result after " + T + " tries? " + tok("table", { cols: ["Tries so far", p[2]], rows }), a: ans,
                ch: choices(r, ans, [Math.abs(k - p[0]) + " percentage points" /* used the count as a percent */, pc + " percentage points" /* the experimental percent itself */, p[0] + " percentage points" /* the theoretical percent itself */], [(d + 100 / T) + " percentage points"]),
                st: ["Change the result to a percent: " + p[2] + " ÷ " + T + " × 100.", "Subtract the theoretical percent."] };
        } },
    { id: "7.15.p03", std: "7.15", lvl: 2, pic: "table", name: "Long-run relative frequency: predict",
        make(r) {
            const thing = r.pick([["a thumbtack", "Point up"], ["a paper cup", "On its side"], ["a bottle cap", "Top up"]]), rate = r.int(30, 70);
            const k10 = Math.max(1, Math.min(9, Math.round(rate / 10) + r.pick([-2, -1, 1, 2]))), k100 = rate + r.pick([-6, -5, -4, 4, 5, 6]), k1000 = 10 * rate + r.int(-4, 4);
            const M = 1000 * r.int(2, 9), pred = (k, t) => big((k * M) / t), ans = pred(k1000, 1000);
            if (k10 * 100 === k100 * 10) return null;
            return { q: "Leo tossed " + thing[0] + " many times. About how many times will it land " + thing[1].toLowerCase() + " in " + big(M) + " tosses? " + tok("table", { cols: ["Tosses so far", thing[1]], rows: [[10, k10], [100, k100], ["1,000", k1000]] }), a: ans,
                ch: choices(r, ans, [pred(k10, 10) /* trusted the first 10 tosses */, pred(k100, 100) /* stopped at 100 */, big(M / 2) /* assumed half and half */], [big(k1000 + M)]),
                st: ["The most tosses give the best estimate: use the 1,000 row.", "Rate = " + thing[1].toLowerCase() + " ÷ 1,000. Multiply it by " + big(M) + "."] };
        } },
    { id: "7.15.p04", std: "7.15", lvl: 3, pic: "table", name: "Is the coin unfair? Judge a claim from simulation data",
        make(r) {
            const [A] = r.pick(NAMES), k10 = r.pick([2, 3, 7, 8]), k100 = 50 + r.pick([-4, -3, 3, 4]), k1000 = 500 + r.pick([-1, 1]) * r.int(3, 18);
            const T = { a: "It is likely fair: " + k1000 + " of 1,000 is close to half", b: "It is unfair: " + k10 + " of 10 is far from half",
                c: "It is unfair: " + k1000 + " of 1,000 is not exactly half", d: "It is likely fair: " + k10 + " of 10 is close to half" };
            return { q: A + " saw " + k10 + " heads in the first 10 flips and says the coin is unfair. What do all the results suggest? " + tok("table", { cols: ["Flips so far", "Heads"], rows: [[10, k10], [100, k100], ["1,000", k1000]] }), a: T.a,
                ch: choices(r, T.a, [T.b /* trusted a small number of flips */, T.c /* expected exactly half */, T.d /* 10 flips are not close to half */]),
                st: ["A few tries can be far from the theoretical probability. Many tries get close.", "Compare the 1,000-flip result to half of 1,000."] };
        } },
    { id: "7.15.p05", std: "7.15", lvl: 2, pic: "table", name: "Which experiment came closest to the theoretical probability?",
        make(r) {
            const p = r.pick([[1, 2, "a coin", "Heads"], [1, 4, "a spinner with 4 equal parts", "Red"], [1, 5, "a spinner with 5 equal parts", "Red"]]);
            const T = r.shuffle([10, 20, 40, 50, 100]).slice(0, 4).sort((a, b) => a - b), best = r.int(0, 3);
            const rows = T.map((t, j) => { const e = (t * p[0]) / p[1]; const off = j === best ? (Number.isInteger(e) ? r.pick([0, 1]) : 0.5) : Math.max(2, Math.ceil(t / 10)) + r.int(0, 2); const k = Number.isInteger(e) ? e + r.pick([-1, 1]) * off : Math.round(e + r.pick([-1, 1]) * off); return [t, k]; });
            if (rows.some(([t, k]) => k < 0 || k > t)) return null;
            const gap = rows.map(([t, k]) => Math.abs(k / t - p[0] / p[1])), mn = Math.min(...gap); if (gap.filter((g) => g - mn < 0.03).length > 1) return null;
            const say = (t) => t + " " + (p[3] === "Heads" ? "flips" : "spins"), ans = say(T[gap.indexOf(mn)]);
            return { q: "Four groups each tested " + p[2] + ". Which group's result was closest to the theoretical probability, " + S(p[0], p[1]) + "? " + tok("table", { cols: [p[3] === "Heads" ? "Flips" : "Spins", p[3]], rows }), a: ans,
                ch: choices(r, ans, T.filter((t) => say(t) !== ans).map(say)),
                st: ["Write each result as a fraction: " + p[3] + " ÷ tries.", "Compare each to " + S(p[0], p[1]) + ". Which is closest?"] };
        } },
];
