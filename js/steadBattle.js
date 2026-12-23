/* ==========================================
   Anchor Board — Cloudstead's Build Battle: the math rules a build has to meet (rules only: no page, no database, no 3D). Dec 23 2026.
   The teacher gives a theme and picks the math. Every student builds the theme however they like, with as many blocks as they want.
   Each math rule owns a color or two: only those blocks count for it, and everything else is decoration. So the math ends up inside
   the build: the red and white stripes ARE the ratio, the towers ARE the function.

   Eddie's question for every game ("do they actually really have to know the standard?") holds here the way it does in Blueprints
   (js/steadPrints.js):
     1. Nothing changes on screen as a rule gets closer to true. The card may count blocks ("Red 24, White 32"), only where counting
        isn't the math, and never says what the counts come to. A rule is checked only by its Check button.
     2. A wrong check is told what the build IS ("3 red for every 4 white"), never what it should be. Two tries, then how to do it, and
        the same rule comes back with new numbers.
     3. Something that isn't built yet (towers not in a row, a box with a hole in it) costs no try: that's building, not math.
     4. Every kind lists what a student who doesn't know it would build (traps). tools/arena/steadBattle.test.mjs plays each one.
   Every student gets their own numbers. The teacher's stars are for the look, and never touch the points (js/steadJudge.js).

   A rule comes from its kind, a level (1 on-ramp, 2 on level, 3 stretch), a number and its colors, so the page and the Remote make the
   same one. see() looks at a whole island and says what is there in a few letters (the "reading"); judge() says if that meets it. The
   Remote runs both again on the finished island.
========================================== */
import { rnd } from "./arenaCore.js?v=7";
import { ID, W, N, GROUND } from "./steadBlocks.js?v=2";
import { frac } from "./steadPrints.js?v=4";

export const READ_MOST = 900, MOST = 4;   // the longest reading, and the most rules in one battle
/** The colors rules can own, handed out in this order. Together four rules never need more. */
export const COLORS = ["red", "white", "blue", "yellow", "orange", "teal", "purple", "pink", "green"];
const LAYER = W * W, R = (o, a, b) => a + Math.floor(rnd(o) * (b - a + 1)), pick = (o, l) => l[Math.floor(rnd(o) * l.length)], whole = (x) => Math.abs(x - Math.round(x)) < 1e-9, gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const list = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1]), up = (l) => l.slice().sort((a, b) => a - b), cap = (s) => s[0].toUpperCase() + s.slice(1), blocks = (n, c) => n + " " + c + (n === 1 ? " block" : " blocks"), usd = (n) => "$" + n, TH = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh"];
const line = (n, d, b, f = "x") => { const m = frac(n, d); return (m === "1" ? "" : m === "−1" ? "−" : m) + f + (b ? (b < 0 ? " − " : " + ") + Math.abs(b) : ""); };

/* ---------- looking at an island ---------- */
/** Every block of one color: [[x, y, z]]. No island starts with any of these colors. */
const cellsOf = (a, c) => { const id = ID[c], l = []; for (let i = 0; i < N; i++) if (a[i] === id) { const y = Math.floor(i / LAYER), q = i - y * LAYER; l.push([q % W, y, Math.floor(q / W)]); } return l; };
/** Blocks that touch side to side belong together. */
function pieces(l) {
    const key = (p) => (p[1] * W + p[2]) * W + p[0], left = new Map(l.map((p) => [key(p), p])), out = [];
    while (left.size) { const [k0, p0] = left.entries().next().value, one = [p0]; left.delete(k0); for (let i = 0; i < one.length; i++) { const [x, y, z] = one[i]; for (const q of [[x + 1, y, z], [x - 1, y, z], [x, y + 1, z], [x, y - 1, z], [x, y, z + 1], [x, y, z - 1]]) { if (q[0] < 0 || q[0] >= W || q[2] < 0 || q[2] >= W) continue; const k = key(q); if (left.has(k)) { one.push(left.get(k)); left.delete(k); } } } out.push(one); }
    return out;
}
/** The size of the smallest box round some blocks [x, y (up), z], and whether they fill it. */
const boxOf = (l) => { const s = [0, 1, 2].map((i) => Math.max(...l.map((p) => p[i])) - Math.min(...l.map((p) => p[i])) + 1); return { s, full: s[0] * s[1] * s[2] === l.length }; };
const wait = (t) => ({ wait: t }), rd = (r) => ({ r });

/** How many of each color. */
const counts = (t, a) => { const n = t.co.map((c) => cellsOf(a, c).length); return n.some((x) => !x) ? wait("Put down some " + list(t.co.filter((_, i) => !n[i])) + " blocks first.") : rd(n.join(",")); };
const countWords = (t, r) => list(r.split(",").map((n, i) => n + " " + t.co[i]));
/** One solid box of a color: "3x4x5" with the height last. */
const oneBox = (a, c, what = "box") => { const l = cellsOf(a, c); if (!l.length) return wait("Build the " + c + " " + what + " first."); const p = pieces(l), b = boxOf(l); if (p.length > 1) return wait("Your " + c + " blocks are in " + p.length + " pieces. Make one solid " + what + "."); if (!b.full) return wait("Your " + c + " " + what + " isn't solid yet. Fill in the gaps, or take off what sticks out."); return rd([...up([b.s[0], b.s[2]]), b.s[1]].join("x")); };
const by = (r) => r.split("x").join(" by "), dims = (r) => r.split("x").map(Number), vol = ([a, b, c]) => a * b * c, skin = ([a, b, c]) => 2 * (a * b + a * c + b * c);
/** Towers in a straight row, evenly spaced, all from the same height: "3,5,7,9". */
function row(t, a) {
    const c = t.co[0], l = cellsOf(a, c), cols = new Map(); if (!l.length) return wait("Build the " + c + " towers first."); l.forEach(([x, y, z]) => { const k = x + "," + z; if (!cols.has(k)) cols.set(k, { x, z, ys: [] }); cols.get(k).ys.push(y); });
    const v = [...cols.values()]; v.forEach((q) => { q.lo = Math.min(...q.ys); q.h = Math.max(...q.ys) - q.lo + 1; }); if (v.some((q) => q.h !== q.ys.length)) return wait("One of the " + c + " towers has a gap in it."); if (v.length !== t.n) return wait("Build " + t.n + " " + c + " towers. You have " + v.length + ".");
    const ax = v.every((q) => q.z === v[0].z) ? "x" : v.every((q) => q.x === v[0].x) ? "z" : ""; if (!ax) return wait("The " + c + " towers aren't in one straight row yet."); v.sort((p, q) => p[ax] - q[ax]); if (v.some((q, i) => i > 1 && q[ax] - v[i - 1][ax] !== v[1][ax] - v[0][ax])) return wait("Space the " + c + " towers evenly.");
    if (v.some((q) => q.lo !== v[0].lo)) return wait("Start every " + c + " tower on the same level."); return rd(v.map((q) => q.h).join(","));
}
const rowWords = (t, r) => "towers " + list(r.split(",")) + " tall";
/** The towers can be read from either side of the island. */
const sameRow = (r, l) => { const h = r.split(",").map(Number); return h.length === l.length && (h.every((x, i) => x === l[i]) || h.every((x, i) => x === l[l.length - 1 - i])); };
/** A flat shape from above, as rows of 1 and 0. */
const plan = (l) => { const x0 = Math.min(...l.map((p) => p[0])), z0 = Math.min(...l.map((p) => p[2])), w = Math.max(...l.map((p) => p[0])) - x0 + 1, d = Math.max(...l.map((p) => p[2])) - z0 + 1, g = Array.from({ length: d }, () => Array(w).fill(0)); l.forEach((p) => { g[p[2] - z0][p[0] - x0] = 1; }); return g; };
const text = (g) => g.map((r) => r.join("")).join("/"), grid = (s) => s.split("/").map((r) => [...r].map(Number)), turn = (g) => g[0].map((_, i) => g.map((r) => r[i]).reverse()), flip = (g) => g.map((r) => r.slice().reverse()), grow = (g, k) => g.flatMap((r) => Array.from({ length: k }, () => r.flatMap((x) => Array(k).fill(x))));
const turns = (g) => { const l = [g]; for (let i = 0; i < 3; i++) l.push(turn(l[i])); return l.map(text); }, area = (g) => g.flat().reduce((s, x) => s + x, 0), isRect = (g) => area(g) === g.length * g[0].length, ownMirror = (g) => turns(g).includes(text(flip(g)));

/* ---------- the kinds ----------
   n: name. what: a few words for the teacher's list. std: its standard. co(level): how many colors it owns. tally: the card may count its blocks. make: the numbers. see, judge, words. */
const trap = (...r) => r.filter((x) => x && !/NaN|Infinity|-|\.|(^|[,x|])0/.test(x)), until = (o, make) => { for (let i = 0; i < 8000; i++) { const t = make(); if (t) return t; } throw new Error("no numbers fit"); }, c2 = (...l) => l.join(",");
const D1 = [2, 3, 4, 5];
export const KINDS = {
    /* ----- 7th ----- */
    mix: { n: "Color mix", what: "Two colors in a ratio", std: "7.2", co: () => 2, tally: 1, see: counts, words: countWords,
        make: (o, lv, [A, B]) => until(o, () => {
            const [a, b] = pick(o, [[1, 2], [1, 3], [2, 3], [3, 4], [2, 5], [3, 5], [1, 4], [3, 2], [4, 3], [5, 2]]);
            if (lv === 1) { const m = R(o, 4, 9), T = (a + b) * m; if (T < 20 || T > 45) return null; return { a, b, T, want: c2(a * m, b * m), say: "Use " + a + " " + A + " for every " + b + " " + B + ", with " + T + " " + A + " and " + B + " blocks in all.", how: a + " " + A + " and " + b + " " + B + " make a group of " + (a + b) + ".\n" + T + " ÷ " + (a + b) + " = " + m + " groups, so " + a + " × " + m + " = " + a * m + " " + A + " and " + b + " × " + m + " = " + b * m + " " + B + ".", traps: trap(c2(a, b), c2(T / 2, T / 2), c2(a, T - a), c2(b * m, a * m), c2((T * a) / b, T), c2((T * a) / b, T - (T * a) / b)) }; }
            if (lv === 2) { const k = R(o, 2, 3), m = R(o, 4, 9), y = b * m; if (m % k === 0 || y < 12 || y > 32 || a * m > 32) return null; const x = a * m; return { a, b, y, want: c2(x, y), say: "Keep " + A + " and " + B + " proportional: " + a * k + " " + A + " goes with " + b * k + " " + B + ". Use exactly " + blocks(y, B) + ".", how: a * k + " " + A + " to " + b * k + " " + B + " is " + frac(a, b) + " " + A + " for each " + B + ".\n" + frac(a, b) + " × " + y + " = " + x + " " + A + ".", traps: trap(c2(y + (a - b) * k, y), c2(a * k, y), c2((y * b) / a, y), c2(a * k * y, y)) }; }
            const m = R(o, 3, 8), T = (a + b) * m; if (a > b || b === 1 || a === 1 || T % b || T < 25 || T > 60) return null; return { a, b, T, want: c2(a * m, b * m), say: "Make " + A + " {" + a + "/" + b + "} of " + B + ". Use " + T + " " + A + " and " + B + " blocks in all.", how: "For every " + b + " " + B + " there are " + a + " " + A + ", so a group is " + (a + b) + ".\n" + T + " ÷ " + (a + b) + " = " + m + ", so " + a * m + " " + A + " and " + b * m + " " + B + ".", traps: trap(c2((T * a) / b, T - (T * a) / b), c2((T * a) / b, T), c2(T / 2, T / 2), c2(b * m, a * m)) };
        }),
        judge: (t, r) => { const [x, y] = r.split(",").map(Number), g = gcd(x, y); return { ok: x * t.b === y * t.a && (t.T ? x + y === t.T : y === t.y), say: "You used " + countWords(t, r) + ". That's " + x / g + " " + t.co[0] + " for every " + y / g + " " + t.co[1] + (t.T ? ", and " + (x + y) + " in all." : ".") }; } },
    pct: { n: "Percent colors", what: "A percent of the blocks, or a percent more or less", std: "7.3", co: () => 2, tally: 1, see: counts, words: countWords,
        make: (o, lv, [A, B]) => until(o, () => {
            if (lv === 1) { const T = pick(o, [20, 25, 30, 40, 50]), p = pick(o, [10, 15, 20, 30, 35, 40, 60, 70, 80]), x = (T * p) / 100; if (!whole(x) || x < 3) return null; return { T, want: c2(x, T - x), say: "Use " + T + " " + A + " and " + B + " blocks in all. Make " + p + "% of them " + A + ".", how: p + "% of " + T + " is " + p / 100 + " × " + T + " = " + x + " " + A + ".\nThe rest are " + B + ": " + T + " − " + x + " = " + (T - x) + ".", traps: trap(c2(T - x, x), c2(p, T), c2(T / 2, T / 2), p < T ? c2(p, T - p) : "", c2(x, T)) }; }
            if (lv === 2) { const b = pick(o, [12, 15, 16, 20, 24, 25, 28, 30]), p = pick(o, [15, 20, 25, 35, 40, 60, 75]), more = rnd(o) < 0.6, d = (b * p) / 100, y = more ? b + d : b - d; if (!whole(d) || d < 3) return null; return { want: c2(b, y), say: "Use exactly " + blocks(b, A) + ". Then use " + p + "% " + (more ? "more " : "fewer ") + B + " than " + A + ".", how: p + "% of " + b + " is " + d + ".\n" + b + (more ? " + " : " − ") + d + " = " + y + " " + B + ".", traps: trap(c2(b, d), c2(b, more ? b - d : b + d), c2(b, more ? b + p : b - p), c2(y, b)) }; }
            const [p, y] = pick(o, [[25, 20], [25, 40], [25, 60], [20, 30], [20, 60], [50, 36], [50, 24], [60, 40], [60, 24], [40, 35], [75, 28], [20, 42], [50, 30]]), b = (y * 100) / (100 + p); if (!whole(b)) return null; return { want: c2(b, y), say: "Use exactly " + blocks(y, B) + ". That has to be " + p + "% more than your " + A + " blocks.", how: B[0].toUpperCase() + B.slice(1) + " is " + (100 + p) + "% of " + A + ", so " + (100 + p) / 100 + " × " + A + " = " + y + ".\n" + y + " ÷ " + (100 + p) / 100 + " = " + b + " " + A + ".", traps: trap(c2(y * (1 - p / 100), y), c2(y * (1 + p / 100), y), c2(y - p, y), c2((y * p) / 100, y)) };
        }),
        judge: (t, r) => { const [x, y] = r.split(",").map(Number), [a, b] = t.want.split(",").map(Number); if (t.T) return { ok: r === t.want, say: "You used " + countWords(t, r) + ", " + (x + y) + " in all. " + cap(t.co[0]) + " is " + pc(x, x + y) + " of them." }; return { ok: x === a && y === b, say: "You used " + countWords(t, r) + ". " + (x === y ? "Those are the same." : cap(t.co[1]) + " is " + pc(Math.abs(y - x), x) + (y > x ? " more" : " fewer") + " than " + t.co[0] + ".") }; } },
    cost: { n: "Exact change", what: "Spend an exact amount", std: "7.9", co: (lv) => (lv === 3 ? 2 : 1), tally: 1, see: counts, words: countWords,
        make: (o, lv, [A, B]) => until(o, () => {
            if (lv < 3) { const c = R(o, 2, 6), n = R(o, 8, 24), d = R(o, 3, 15), off = lv === 2, T = off ? c * n - d : c * n + d; if (T < 20 || d % c === 0) return null; return { c, d, off, want: String(n), say: off ? "Each " + A + " block costs " + usd(c) + ", and a coupon takes " + usd(d) + " off the whole order. Spend exactly " + usd(T) + " on " + A + " blocks." : "Each " + A + " block costs " + usd(c) + ", and delivery is " + usd(d) + ". Spend exactly " + usd(T) + " on " + A + " blocks and delivery.", how: c + "n " + (off ? "− " : "+ ") + d + " = " + T + "\n" + c + "n = " + c * n + "\nn = " + n, traps: trap(String(T / c), String(Math.floor(T / c)), String((off ? T - d : T + d) / c), String(T - d)), T }; }
            const p = R(o, 2, 5), q = R(o, 2, 5), k = R(o, 3, 8), n = R(o, 4, 11), T = p * (n + k) + q * n; if (p === q) return null; return { p, q, more: k, T, want: c2(n + k, n), say: cap(A) + " blocks cost " + usd(p) + " each and " + B + " cost " + usd(q) + ". Use " + k + " more " + A + " than " + B + ", and spend exactly " + usd(T) + ".", how: "Call the " + B + " blocks n, so " + A + " is n + " + k + ".\n" + p + "(n + " + k + ") + " + q + "n = " + T + "\n" + (p + q) + "n + " + p * k + " = " + T + "\nn = " + n + ", so " + n + " " + B + " and " + (n + k) + " " + A + ".", traps: trap(c2(n, n + k), c2(Math.floor((T - k) / (p + q)) + k, Math.floor((T - k) / (p + q))), c2(Math.floor(T / (p + q)), Math.floor(T / (p + q)))) };
        }),
        judge: (t, r) => { const [x, y] = r.split(",").map(Number); if (t.p) return { ok: x === y + t.more && t.p * x + t.q * y === t.T, say: "You used " + countWords(t, r) + ". That costs " + t.p + " × " + x + " + " + t.q + " × " + y + " = " + usd(t.p * x + t.q * y) + "." }; const m = t.off ? t.c * x - t.d : t.c * x + t.d; return { ok: m === t.T, say: "You used " + countWords(t, r) + ". That costs " + t.c + " × " + x + (t.off ? " − " : " + ") + t.d + " = " + (m < 0 ? "less than nothing" : usd(m)) + "." }; } },
    chance: { n: "Lucky block", what: "Set the chance of picking a color", std: "7.14", co: (lv) => (lv === 1 ? 2 : 3), tally: 1, see: counts, words: countWords,
        make: (o, lv, [A, B, C]) => until(o, () => {
            const one = "One block falls off at random. ";
            if (lv === 1) { const b = pick(o, [3, 4, 5, 6, 8]), a = R(o, 1, b - 1), m = R(o, 3, 8), T = b * m, x = a * m; if (gcd(a, b) > 1 || T < 16 || T > 40 || 2 * a === b) return null; return { T, p: [[a, b]], want: c2(x, T - x), say: "Use " + T + " " + A + " and " + B + " blocks in all. " + one + "Make the chance it's " + A + " " + frac(a, b) + ".", how: frac(a, b) + " of " + T + " is " + x + ", so " + x + " " + A + ".\nThe other " + (T - x) + " are " + B + ".", traps: trap(c2(a, b), c2(a, T - a), c2(T - x, x), c2(T / 2, T / 2), c2(a * m, b * m)) }; }
            if (lv === 2) { const T = pick(o, [20, 24, 30, 36, 40]), d = () => pick(o, [3, 4, 5, 6, 8, 10]), b = d(), e = d(), a = R(o, 1, b - 1), c = R(o, 1, e - 1); if (gcd(a, b) > 1 || gcd(c, e) > 1 || b === e) return null; const x = (T * a) / b, y = (T * c) / e, z = T - x - y; if (!whole(x) || !whole(y) || z < 2 || x === y) return null; return { T, p: [[a, b], [c, e]], want: c2(x, y, z), say: "Use " + T + " " + list([A, B, C]) + " blocks in all. " + one + "Make the chance it's " + A + " " + frac(a, b) + ", and the chance it's " + B + " " + frac(c, e) + ".", how: frac(a, b) + " of " + T + " is " + x + " " + A + ", and " + frac(c, e) + " of " + T + " is " + y + " " + B + ".\nThe rest are " + C + ": " + z + ".", traps: trap(c2(T / 3, T / 3, T / 3), c2(y, x, z), c2(a, c, T - a - c), c2(b, e, T - b - e)) }; }
            const b = pick(o, [4, 5, 6, 8, 7]), a = R(o, 2, b - 2), m = R(o, 2, 5), x = a * m, T = b * m, y = (T - x) / 2; if (gcd(a, b) > 1 || !whole(y) || y < 2 || T > 44 || y === x) return null; return { x, p: [[a, b]], want: c2(x, y, y), say: "Use exactly " + blocks(x, A) + ". " + one + "Make the chance it's " + A + " " + frac(a, b) + ", with " + B + " and " + C + " equally likely.", how: x + " is " + frac(a, b) + " of all of them, so there are " + T + " in all.\nThat leaves " + (T - x) + ", split evenly: " + y + " " + B + " and " + y + " " + C + ".", traps: trap(c2(x, b * m, b * m), c2(x, T / 2, T / 2), c2(x, x, x), c2(x, (x * a) / b, (x * a) / b)) };
        }),
        judge: (t, r) => { const n = r.split(",").map(Number), T = n.reduce((s, x) => s + x, 0), ok = t.p.every(([a, b], i) => n[i] * b === T * a) && (t.T ? T === t.T : n[0] === t.x && n[1] === n[2]); return { ok, say: "You used " + countWords(t, r) + ", " + T + " in all. " + (t.p.length > 1 ? "The chances are " + frac(n[0], T) + " for " + t.co[0] + " and " + frac(n[1], T) + " for " + t.co[1] + "." : "The chance it's " + t.co[0] + " is " + frac(n[0], T) + ".") }; } },
    scale: { n: "Scale drawing", what: "A rectangle and its scale drawing", std: "7.17", co: () => 1,
        make: (o, lv, [A]) => until(o, () => {
            const w = R(o, 2, lv === 2 ? 6 : 4), d = R(o, w + 1, lv === 2 ? 8 : 5), [n, m] = lv === 1 ? [pick(o, [2, 3]), 1] : lv === 2 ? pick(o, [[3, 2], [5, 2], [4, 3], [5, 3]]) : [pick(o, [2, 3]), 1], W1 = (w * n) / m, D1 = (d * n) / m; if (!whole(W1) || !whole(D1) || D1 > 13) return null; const small = w + "x" + d, big = W1 + "x" + D1, head = "Build two flat " + A + " rectangles that don't touch. The small one is " + w + " by " + d + ". ";
            return { small, want: small + "|" + big, say: head + (lv === 3 ? "The big one is a scale drawing of it with " + n * n + " times the area." : lv === 2 ? "The big one is a scale drawing of it with a scale factor of " + frac(n, m) + "." : "The big one is a scale drawing of it, " + n + " times as long on every side."), how: (lv === 3 ? n * n + " times the area means every side is " + n + " times as long, because " + n + " × " + n + " = " + n * n + ".\n" : "Multiply every side by " + frac(n, m) + ".\n") + w + " × " + frac(n, m) + " = " + W1 + " and " + d + " × " + frac(n, m) + " = " + D1 + ", so " + W1 + " by " + D1 + ".", traps: trap(small + "|" + w + "x" + D1, W1 !== d ? small + "|" + up([W1, d]).join("x") : "", whole(W1 - w) ? small + "|" + (w + W1 - w) + "x" + (d + W1 - w) : "", lv === 3 && d * n * n < 20 ? small + "|" + w * n * n + "x" + d * n * n : "", lv === 3 ? small + "|" + w * n * n + "x" + d : "", lv < 3 && m === 1 ? small + "|" + (w + n) + "x" + (d + n) : "").filter((x) => x !== small + "|" + big) };
        }),
        see(t, a) { const c = t.co[0], l = cellsOf(a, c); if (!l.length) return wait("Build the two " + c + " rectangles first."); const p = pieces(l); if (p.length !== 2) return wait(p.length === 1 ? "There's only one " + c + " piece. Build two that don't touch." : "You have " + p.length + " " + c + " pieces. Build two."); const b = p.map(boxOf); if (b.some((x) => !x.full || !x.s.includes(1))) return wait("Both " + c + " pieces have to be full rectangles, one block thick."); return rd(b.map((x) => up(x.s).slice(1)).sort((p, q) => p[0] * p[1] - q[0] * q[1]).map((s) => s.join("x")).join("|")); },
        words: (t, r) => r.split("|").map(by).join(", and "),
        judge: (t, r) => { const [s, b] = r.split("|"); if (s !== t.small && b !== t.small) return { ok: false, say: "You built " + by(s) + " and " + by(b) + ". Neither one is " + by(t.small) + "." }; const [w, d] = dims(s), [x, y] = dims(b); return { ok: r === t.want, say: "You built " + by(s) + " and " + by(b) + ". " + (x * d === y * w ? "Each side is " + frac(x, w) + " times as long." : (x === w || y === d ? "One side is " + (x === w ? frac(y, d) : frac(x, w)) + " times as long, but the other didn't change, so it isn't the same shape." : "One side is " + frac(x, w) + " times as long, and the other is " + frac(y, d) + " times, so it isn't the same shape.")) }; } },
    box: { n: "Solid box", what: "A solid box with an exact volume", std: "7.22", co: () => 1, see: (t, a) => oneBox(a, t.co[0]), words: (t, r) => by(r),
        make: (o, lv, [A]) => until(o, () => {
            const s = [...up([R(o, 2, 5), R(o, 3, 6)]), R(o, 2, 7)], [w, d, h] = s, V = w * d * h; if (V < 24 || V > 120) return null; const want = [...up([w, d]), h].join("x"), head = "Build one solid " + A + " box with a volume of " + V + " cubic blocks";
            if (lv === 1) return { V, h, want, say: head + ". Make it " + h + " blocks tall.", how: "Volume is the area of the base times the height.\n" + V + " ÷ " + h + " = " + w * d + ", so the base covers " + w * d + " squares, like " + w + " by " + d + ".", traps: trap([w, d + 1, h].join("x"), whole(V / 3) && V / 3 < 20 ? [1, V / 3, h].join("x") : "", [w + 1, d + 1, h].join("x")) };
            if (lv === 2) { if (new Set(s).size < 3) return null; return { V, dif: 1, want, say: head + ". Make its length, width and height all different, with none of them 1.", how: "Find three different numbers that multiply to " + V + ".\n" + w + " × " + d + " × " + h + " = " + V + " works.", traps: trap([w, d, h + 1].join("x"), [w, w, h].join("x")) }; }
            const S = skin(s); if (S > 160 || w === d) return null; return { V, S, want, say: head + " and a surface area of " + S + " square blocks.", how: "Try the ways to make " + V + ", and add up the six faces.\n" + w + " by " + d + " by " + h + ": 2(" + w + " × " + d + " + " + w + " × " + h + " + " + d + " × " + h + ") = " + S + ".", traps: others(V, S).slice(0, 4) };
        }),
        judge: (t, r) => { const s = dims(r), v = vol(s), ok = v === t.V && (t.h ? s[2] === t.h : t.S ? skin(s) === t.S : new Set(s).size === 3 && !s.includes(1)); return { ok, say: "Your box is " + by(r) + ". Its volume is " + v + (t.S ? " and its surface area is " + skin(s) : "") + (t.h && s[2] !== t.h ? ", and it's " + s[2] + " tall." : t.dif && v === t.V && !ok ? ". The sides have to be all different, with none of them 1." : ".") }; } },

    /* ----- 8th ----- */
    cube: { n: "Cube and square", what: "A side from a cube root and a square root", std: "8.4", co: () => 2,
        make: (o, lv, [A, B]) => until(o, () => {
            const x = lv === 1 ? R(o, 2, 4) : R(o, 3, 5), y = lv === 1 ? R(o, 3, 6) : R(o, 5, 9), V = x ** 3, S = y * y, end = " Build one solid " + A + " cube with edge x, and one flat " + B + " square with side y."; if (x === y) return null; const base = { x, y, want: [x, x, x].join("x") + "|" + y + "x" + y, traps: trap(whole(V / 3) && V / 3 < 12 ? [V / 3, V / 3, V / 3].join("x") + "|" + y + "x" + y : "", whole(S / 2) && S / 2 < 20 ? [x, x, x].join("x") + "|" + S / 2 + "x" + S / 2 : "", whole(S / 4) ? [x, x, x].join("x") + "|" + S / 4 + "x" + S / 4 : "", [x, x, x].join("x") + "|" + (y + 1) + "x" + (y + 1)).filter((r) => r !== [x, x, x].join("x") + "|" + y + "x" + y) };
            if (lv < 3) return Object.assign(base, { say: "x³ = " + V + " and y² = " + S + "." + end, how: "x = ∛" + V + " = " + x + ", because " + x + " × " + x + " × " + x + " = " + V + ".\ny = √" + S + " = " + y + ", because " + y + " × " + y + " = " + S + "." });
            const c = R(o, 2, 9), m = R(o, 2, 4); return Object.assign(base, { say: "x³ + " + c + " = " + (V + c) + " and " + m + "y² = " + m * S + "." + end, how: "x³ = " + V + ", so x = ∛" + V + " = " + x + ".\ny² = " + S + ", so y = √" + S + " = " + y + "." });
        }),
        see(t, a) { const [A, B] = t.co, one = oneBox(a, A, "cube"); if (one.wait) return one; const l = cellsOf(a, B); if (!l.length) return wait("Build the flat " + B + " square first."); const p = pieces(l), b = boxOf(l); if (p.length > 1 || !b.full || !b.s.includes(1)) return wait("Your " + B + " blocks have to make one full, flat square, one block thick."); return rd(one.r + "|" + up(b.s).slice(1).join("x")); },
        words: (t, r) => { const [c, s] = r.split("|"); return by(c) + ", and " + by(s) + " flat"; },
        judge: (t, r) => { const [c, s] = r.split("|"), k = dims(c), q = dims(s), cu = k.every((v) => v === k[0]), sq = q[0] === q[1]; return { ok: cu && sq && k[0] === t.x && q[0] === t.y, say: (cu ? "Your cube has an edge of " + k[0] + ", so its volume is " + k[0] ** 3 + "." : "Your " + t.co[0] + " box is " + by(c) + ", so it isn't a cube.") + " " + (sq ? "Your square has a side of " + q[0] + ", so its area is " + q[0] ** 2 + "." : "Your " + t.co[1] + " piece is " + by(s) + ", so it isn't a square.") }; } },
    sys: { n: "Two prices", what: "Two colors that meet two conditions", std: "8.12", co: () => 2, tally: 1, see: counts, words: countWords,
        make: (o, lv, [A, B]) => until(o, () => {
            const x = R(o, 4, 20), y = R(o, 4, 20), p = lv === 1 ? R(o, 1, 2) : R(o, 2, 6), q = lv === 1 ? R(o, 3, 5) : R(o, 2, 7), T = x + y, M = p * x + q * y, k = (n) => (n === 1 ? "" : n); if (p === q || x === y || T > 32) return null; const pr = cap(A) + " blocks cost " + usd(p) + " each and " + B + " cost " + usd(q) + ". ", let2 = "Let x be the " + A + " blocks and y the " + B + ".\n";
            if (lv < 3) return { e: [[1, 1, T], [p, q, M]], want: c2(x, y), say: pr + "Use " + T + " " + A + " and " + B + " blocks in all, and spend exactly " + usd(M) + ".", how: let2 + "x + y = " + T + " and " + k(p) + "x + " + k(q) + "y = " + M + "\nPut x = " + T + " − y into the second one: " + k(p) + "(" + T + " − y) + " + k(q) + "y = " + M + "\ny = " + y + ", so x = " + x + ".", traps: trap(c2(y, x), c2(T / 2, T / 2), c2(Math.floor(M / p), Math.floor(M / q)), c2(T - 1, 1)) };
            const v = R(o, 2, 5), K = x + v * y; if (q === v * p) return null; return { e: [[p, q, M], [1, v, K]], want: c2(x, y), say: pr + cap(A) + " blocks weigh 1 pound each and " + B + " weigh " + v + ". Spend exactly " + usd(M) + " on exactly " + K + " pounds.", how: let2 + k(p) + "x + " + k(q) + "y = " + M + " and x + " + k(v) + "y = " + K + "\nPut x = " + K + " − " + k(v) + "y into the first one: " + k(p) + "(" + K + " − " + k(v) + "y) + " + k(q) + "y = " + M + "\ny = " + y + ", so x = " + x + ".", traps: trap(c2(y, x), c2(M / (p + q), M / (p + q)), c2(1, (M - p) / q), c2((M - q) / p, 1), c2(K - v, 1)) };
        }),
        judge: (t, r) => { const [x, y] = r.split(",").map(Number), v = t.e.map(([a, b]) => a * x + b * y); return { ok: v.every((s, i) => s === t.e[i][2]), say: "You used " + countWords(t, r) + ". " + (t.e[0][0] === 1 && t.e[0][1] === 1 ? "That's " + v[0] + " blocks, and they cost " + usd(v[1]) + "." : "They cost " + usd(v[0]) + " and weigh " + v[1] + " pounds.") }; } },
    rise: { n: "Function towers", what: "Towers whose heights follow f(x)", std: "8.14", co: () => 1, see: row, words: rowWords,
        make: (o, lv, [A]) => until(o, () => {
            const n = lv === 1 ? 4 : 5, [m, d] = lv === 1 ? [R(o, 2, 4), 1] : lv === 2 ? [-R(o, 1, 3), 1] : pick(o, [[1, 2], [3, 2], [-1, 2], [-3, 2], [5, 2]]), b = lv === 1 ? R(o, 1, 4) : lv === 2 ? R(o, 6, 17) : R(o, 1, 17), xs = Array.from({ length: n }, (_, i) => (d === 2 ? 2 * i + (b % 2 ? 2 : 0) : i + 1)), f = (x) => (m * x) / d + b, h = xs.map(f), cl = (l) => (l.every((v) => v > 0 && v < 18) ? l.join(",") : ""); if (h.some((v) => v < 1 || v > 17)) return null; const bad = [xs.map((x) => (m * (x + b)) / d), xs.map((x) => (m * x) / d + 0), xs.map((_, i) => f(i)), xs.map((x) => (-m * x) / d + b), xs.map((x) => m * x + b), xs.map((x) => m / d + x + b)].map(cl);
            return { n, h, want: h.join(","), say: "Stand " + n + " " + A + " towers in a straight row, evenly spaced. Their heights, in order, are " + list(xs.map((x) => "f(" + x + ")")) + " for f(x) = " + line(m, d, b) + ".", how: "Put each x into " + line(m, d, b) + ".\n" + xs.map((x, i) => "f(" + x + ") = " + h[i]).join("\n"), traps: trap(...bad).filter((r) => !sameRow(r, h)) };
        }),
        judge: (t, r) => ({ ok: sameRow(r, t.h), say: "Your towers are " + list(r.split(",")) + " tall." + gaps(r) }) },
    grow: { n: "Steady climb", what: "Towers that climb by the same amount", std: "8.16", co: () => 1, see: row, words: rowWords,
        make: (o, lv, [A]) => until(o, () => {
            const n = lv === 1 ? 4 : lv === 2 ? 5 : 6, m = R(o, lv === 1 ? 2 : 1, 4), b = R(o, 1, 6), h = Array.from({ length: n }, (_, i) => b + m * i), i = lv === 1 ? 0 : 1, j = lv === 1 ? 2 + R(o, 0, 1) : lv === 2 ? 3 + R(o, 0, 1) : 4 + R(o, 0, 1); if (h[n - 1] > 17 || (lv > 1 && m === 1)) return null; const gap = h[j] - h[i], cl = (l) => (l.every((v) => whole(v) && v > 0 && v < 18) ? l.join(",") : "");
            return { n, h, want: h.join(","), say: "Stand " + n + " " + A + " towers in a straight row, evenly spaced. Each one is taller than the last by the same amount. The " + TH[i + 1] + " is " + h[i] + " tall, and the " + TH[j + 1] + " is " + h[j] + ".", how: "From " + h[i] + " to " + h[j] + " is " + gap + " more, in " + (j - i) + " steps.\n" + gap + " ÷ " + (j - i) + " = " + m + " each time, so " + list(h.map(String)) + ".", traps: trap(cl(h.map((_, k) => h[i] + (gap / (j + 1)) * (k - i))), cl(h.map((_, k) => h[i] * 2 ** (k - i))), cl(h.map((_, k) => h[i] + (k - i))), cl(h.map((_, k) => h[i] + (gap / (j - i + 1)) * (k - i)))).filter((r) => !sameRow(r, h)) };
        }),
        judge: (t, r) => ({ ok: sameRow(r, t.h), say: "Your towers are " + list(r.split(",")) + " tall." + gaps(r) }) },
    twin: { n: "Similar shapes", what: "A shape and its dilation", std: "8.24", co: () => 2,
        make: (o, lv, [A, B]) => {
            const g = pick(o, lv === 3 ? [[[1, 0], [1, 0], [1, 1]], [[1, 1, 0], [0, 1, 1]], [[1, 0, 0], [1, 1, 1], [0, 0, 0]].slice(0, 2), [[1, 1], [1, 1], [1, 0]]] : [[[1, 0], [1, 0], [1, 1]], [[1, 1, 1], [0, 1, 0]], [[1, 0, 1], [1, 1, 1]], [[1, 1], [1, 1], [1, 0]]]), k = lv === 2 ? 3 : 2, least = lv === 1 ? 3 : 4, big = grow(lv === 3 ? flip(g) : g, k), me = text(g), wide = g.map((r) => r.flatMap((x) => Array(k).fill(x)));
            return { sf: k, least, mirror: lv === 3 ? 1 : 0, want: me + "|" + text(big), say: "Lay a flat " + A + " shape of " + least + " or more blocks that isn't a rectangle. Then lay a flat " + B + " shape similar to it, with a scale factor of " + k + (lv === 3 ? ", flipped like a mirror image so that no turn could match them." : "."), how: "Every " + A + " block turns into a " + k + " by " + k + " square of " + B + ", so every side is " + k + " times as long and it takes " + k * k + " times as many blocks." + (lv === 3 ? "\nLay it as the mirror image: what was on the left goes on the right." : ""), traps: trap2(me + "|" + me, me + "|" + text(wide), lv === 3 ? me + "|" + text(grow(g, k)) : "", me + "|" + text(grow(g, k === 2 ? 3 : 2))) };
        },
        see(t, a) { const g = []; for (const c of t.co) { const l = cellsOf(a, c); if (!l.length) return wait("Lay the " + c + " shape first."); if (l.some((p) => p[1] !== l[0][1])) return wait("Lay the " + c + " shape flat, all on one level."); if (pieces(l).length > 1) return wait("Your " + c + " blocks have to make one piece."); g.push(plan(l)); } if (area(g[0]) < t.least) return wait("Your " + t.co[0] + " shape needs " + t.least + " or more blocks."); if (isRect(g[0])) return wait("Your " + t.co[0] + " shape is a rectangle. Make one that isn't."); if (t.mirror && ownMirror(g[0])) return wait("Your " + t.co[0] + " shape is its own mirror image, so a flip wouldn't show. Change it a little."); return rd(g.map(text).join("|")); },
        words: (t, r) => { const [p, q] = r.split("|").map(grid); return area(p) + " " + t.co[0] + " blocks, " + p[0].length + " by " + p.length + " across, and " + area(q) + " " + t.co[1] + ", " + q[0].length + " by " + q.length; },
        judge: (t, r) => {
            const [p, q] = r.split("|").map(grid), b = grow(p, t.sf), tu = turns(b), fl = turns(flip(b)), me = text(q), ok = t.mirror ? fl.includes(me) && !tu.includes(me) : tu.includes(me) || fl.includes(me); if (ok) return { ok, say: "Similar, with a scale factor of " + t.sf + "." };
            let say = "The two shapes aren't similar: some sides are stretched more than others, or a part is missing."; for (let k = 1; k < 7; k++) { const s = grow(p, k), all = turns(s).concat(turns(flip(s))); if (all.includes(me)) { say = "Your shapes are similar with a scale factor of " + k + "." + (k === t.sf ? " But a turn alone matches them, so it isn't flipped." : ""); break; } } return { ok, say };
        } },
    dist: { n: "Gate posts", what: "Two blocks an exact distance apart", std: "8.27", co: () => 1,
        make: (o, lv, [A]) => {
            const [x, y] = lv < 3 ? pick(o, [[3, 4], [6, 8], [5, 12], [9, 12], [8, 15], [12, 16]].slice(lv - 1, lv === 1 ? 4 : 6)) : pick(o, [[2, 4], [3, 6], [4, 6], [2, 6], [4, 5], [2, 5], [3, 5], [2, 3], [3, 7], [1, 5], [2, 7]]), S = x * x + y * y, d = lv === 3 ? "√" + S : String(Math.sqrt(S)), k = lv === 1 ? (rnd(o) < 0.5 ? x : y) : 0, D = Math.sqrt(S);
            return { S, leg: k, want: x + "," + y, say: "Place exactly 2 " + A + " blocks on the same level. Make them exactly " + d + " blocks apart, straight from center to center, but not in the same row." + (k ? " Going one way, they're " + k + " apart." : ""), how: "The straight distance is the longest side of a right triangle.\na² + b² = " + (lv === 3 ? S : d + "² = " + S) + "\n" + x + "² + " + y + "² = " + x * x + " + " + y * y + " = " + S + ", so go " + x + " one way and " + y + " the other.", traps: trap2(k ? up([D - k, k]).join(",") : "", k ? up([k, D]).join(",") : "", lv === 2 ? D / 2 === Math.floor(D / 2) ? D / 2 + "," + D / 2 : (D - 1) / 2 + "," + (D + 1) / 2 : "", lv === 3 ? up([1, S - 1]).join(",") : "", lv === 2 ? up([D, 1]).join(",") : "").filter((r) => { const [p, q] = r.split(",").map(Number); return p * p + q * q !== S && q < 26; }) };
        },
        see(t, a) { const c = t.co[0], l = cellsOf(a, c); if (l.length !== 2) return wait(l.length ? "You have " + blocks(l.length, c) + ". Use exactly 2." : "Place the 2 " + c + " blocks first."); if (l[0][1] !== l[1][1]) return wait("The 2 " + c + " blocks aren't on the same level."); const d = up([Math.abs(l[0][0] - l[1][0]), Math.abs(l[0][2] - l[1][2])]); if (!d[0]) return wait("They're in the same row. Move one over."); return rd(d.join(",")); },
        words: (t, r) => { const [x, y] = r.split(","); return x + " one way and " + y + " the other"; },
        judge: (t, r) => { const [x, y] = r.split(",").map(Number), s = x * x + y * y, q = Math.sqrt(s); return { ok: s === t.S && x > 0 && (!t.leg || x === t.leg || y === t.leg), say: "They're " + x + " one way and " + y + " the other. That's " + (whole(q) ? q : "√" + s) + " blocks apart, straight across." }; } },
};
const pc = (x, y) => { const p = (100 * x) / y; return whole(p) ? Math.round(p) + "%" : "about " + (whole(p * 10) ? Math.round(p * 10) / 10 : Math.round(p)) + "%"; };
const gaps = (r) => { const h = r.split(",").map(Number), d = h.slice(1).map((x, i) => x - h[i]); return d.every((x) => x === d[0]) ? (d[0] ? " They go " + (d[0] < 0 ? "down" : "up") + " by " + Math.abs(d[0]) + " each time." : " They're all the same height.") : " They don't change by the same amount each time."; };
/** Other solid boxes with this volume but not this surface area. */
const others = (V, S) => { const l = []; for (let a = 1; a * a * a <= V; a++) if (V % a === 0) for (let b = a; a * b * b <= V; b++) if ((V / a) % b === 0) { const s = [a, b, V / a / b]; if (skin(s) !== S && s[2] < 20) l.push(s.join("x")); } return l; };
const trap2 = (...r) => r.filter((x) => x && !/NaN|\./.test(x));

export const KEYS = Object.keys(KINDS), stdOf = (k) => KINDS[k].std;
/** The kinds for a grade, 7 or 8. */
export const kindsOf = (g) => KEYS.filter((k) => KINDS[k].std[0] === String(g));
/** The colors each rule in a battle owns: ["red,white", "blue"]. */
export function share(ks, lv) { let i = 0; return ks.map((k, j) => { const n = KINDS[k].co(lv[j]), c = COLORS.slice(i, i + n); i += n; return c.join(","); }); }
const made = new Map();
/** One rule. co: its colors, "red,white". */
export function task(k, lv, sd, co) {
    const key = [k, lv, sd, co].join("|"); if (made.has(key)) return made.get(key); const cs = String(co || "").split(",").filter((c) => COLORS.includes(c)), n = KINDS[k].co(lv); while (cs.length < n) cs.push(COLORS.find((c) => !cs.includes(c)));
    const o = { r: sd >>> 0 }; let t = null;
    for (let i = 0; i < 60; i++) { t = Object.assign(KINDS[k].make(o, lv, cs), { k, lv, sd, co: cs.slice(0, n), tally: !!KINDS[k].tally }); t.traps = [...new Set(t.traps)].filter((r) => isReading(r) && !KINDS[k].judge(t, r).ok); if (t.traps.length) break; }   // only mistakes that really are mistakes, and never a rule without one
    if (made.size > 400) made.clear(); made.set(key, t); return t;
}
/** What is on the island for this rule: { r: a reading } or { wait: what isn't built yet }. */
export const see = (t, a) => KINDS[t.k].see(t, a);
export const isReading = (r) => typeof r === "string" && r.length > 0 && r.length <= READ_MOST && /^[0-9x,|/]+$/.test(r);
/** Is it met, and what the build is, in words. */
export function judge(t, r) { try { const v = KINDS[t.k].judge(t, r); return { ok: v.ok === true, say: v.say }; } catch (e) { return { ok: false, say: "" }; } }
export const inWords = (t, r) => { try { return KINDS[t.k].words(t, r); } catch (e) { return ""; } };
export const asks = (t) => t.say;
/** How many of each of its colors are on the island: only for the rules where a count isn't the math. */
export const tallyOf = (t, a) => (t.tally ? t.co.map((c) => [c, cellsOf(a, c).length]) : null);
/** Does a finished island meet a rule? */
export const met = (t, a) => { const s = see(t, a); return !!s.r && judge(t, s.r).ok; };
export { GROUND };
