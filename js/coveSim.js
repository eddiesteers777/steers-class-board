/* ==========================================
   Anchor Board — Lighthouse Defense, one wave as it plays out (no page, no database). Dec 23 2026, made over Dec 24.
   Balloons float down the channel, each with a number: green ones are above zero, red ones below (and always carry their minus
   sign, so color is never the only clue). Every hit brings a number closer to 0. It shrinks as it goes, and at exactly 0 it pops.
   One that reaches the lamp dims it.
   js/covePlay.js steps this 30 times a second and draws it; tools/arena/cove-sim.mjs steps it with nobody watching, to keep the
   waves fair. Same defenses, same wave: the same result every time (no luck in here).
   What makes placing, two upgrade paths, layers and steady coins feel good was studied from the tower defense games people love.
   Every defense, balloon, name, number and picture here is Anchor Board's own.
========================================== */
import { lane, at } from "./coveMap.js?v=1";

export const DT = 1 / 30, SHOT = 560, UP = 17;   // UP: how high over the water a balloon floats
const M = "−";
/* What a defense is. cost: coins to build it. s: what it starts with: k how much closer to 0, rt seconds between, r reach, x how many at once.
   a, b: its two upgrade paths, four steps each: [name, what it says, coins, what changes]. One path can go all the way; the other stops at 2. */
const gun = (w, z) => ({
    cost: 20, s: { k: 1, rt: 0.55, r: 122, x: 1 }, aim: 1,
    a: [["Heavy shot", w + "2 a shot", 25, (s) => { s.k = 2; }], ["Long barrel", w + "3, and it reaches farther", 45, (s) => { s.k = 3; s.r += 22; }], ["Blast shell", w + "6 to everything it lands on", 110, (s) => { s.k = 6; s.boom = 46; s.rt *= 1.15; }], ["Grand " + z, w + "16 in a huge blast", 260, (s) => { s.k = 16; s.boom = 72; s.r += 14; }]],
    b: [["Quick fuse", "Fires a third faster", 20, (s) => { s.rt *= 0.7; }], ["Twin barrels", "Two at a time", 45, (s) => { s.x = 2; }], ["Triple barrels", "Three at a time, " + w + "1 more", 100, (s) => { s.x = 3; s.k += 1; }], [z + " storm", "Never stops firing", 250, (s) => { s.x = 3; s.k += 1; s.rt *= 0.34; s.r += 14; }]],
});
export const TOWERS = {
    m: { n: "Minus Cannon", c: "#FF5A4A", say: "Pops green balloons", ...gun(M, "Minus") },
    p: { n: "Plus Cannon", c: "#35C46A", say: "Pops red balloons", ...gun("+", "Plus") },
    t: { n: "Pinwheel", c: "#FF5FA8", say: "Pins in every direction", cost: 35, s: { k: 1, rt: 1.05, r: 84, pins: 8, go: 1 },
        a: [["Long pins", "Reach farther, and go through one", 25, (s) => { s.r += 16; s.go = 2; }], ["Heavy pins", "2 closer to 0 each", 50, (s) => { s.k = 2; }], ["Sparkler pins", "3 closer to 0, through three", 110, (s) => { s.k = 3; s.go = 3; s.r += 8; }], ["Fire wheel", "Spins without stopping", 270, (s) => { s.k = 4; s.pins = 6; s.rt = 0.17; s.spin = 1; s.r += 10; }]],
        b: [["Quick spin", "Fires a third faster", 25, (s) => { s.rt *= 0.7; }], ["Twelve pins", "Four more each time", 45, (s) => { s.pins = 12; }], ["Sixteen pins", "Sixteen, and faster", 100, (s) => { s.pins = 16; s.rt *= 0.75; }], ["Pin storm", "24 at once, twice as fast", 260, (s) => { s.pins = 24; s.rt *= 0.5; s.k += 1; s.r += 14; }]] },
    h: { n: "Frost Fan", c: "#4FD8F0", say: "Slows every balloon near it", cost: 40, s: { f: 0.7, r: 94 },
        a: [["Colder air", "Down to 60% speed", 30, (s) => { s.f = 0.6; }], ["Ice crystals", "Half speed", 50, (s) => { s.f = 0.5; }], ["Lasting chill", "They stay slow after they leave", 95, (s) => { s.f = 0.42; s.stay = 2.2; }], ["Deep freeze", "Freezes them solid every 5 seconds", 230, (s) => { s.f = 0.38; s.ice = 1.7; s.rt = 5; s.r += 14; }]],
        b: [["Wide blades", "Reaches farther", 25, (s) => { s.r += 22; }], ["Back draft", "Blows them back now and then", 60, (s) => { s.gust = 60; s.rt = 4.4; }], ["Brittle", "Cold balloons lose 1 more from every hit", 110, (s) => { s.crack = 1; s.r += 10; }], ["Blizzard", "Huge reach, stronger gusts", 250, (s) => { s.r += 60; s.gust = 110; s.crack = 2; s.f -= 0.08; }]] },
    b: { n: "Zero Bell", c: "#FFC23A", say: "Rings everything closer to 0", cost: 45, s: { k: 1, rt: 1.55, r: 86 },
        a: [["Bronze bell", "2 closer to 0", 35, (s) => { s.k = 2; }], ["Gold bell", "3 closer to 0", 60, (s) => { s.k = 3; s.r += 6; }], ["Harbor bell", "6 closer to 0, reaches farther", 130, (s) => { s.k = 6; s.r += 14; }], ["Great Bell", "14 closer to 0", 290, (s) => { s.k = 14; s.r += 22; }]],
        b: [["Light clapper", "Rings a quarter faster", 30, (s) => { s.rt *= 0.75; }], ["Long echo", "Reaches farther", 45, (s) => { s.r += 24; }], ["Thunder", "Each ring throws lightning at 3 more", 130, (s) => { s.zap = 3; s.zk = 4; }], ["Thunderstorm", "Lightning hits 8, 9 each", 280, (s) => { s.zap = 8; s.zk = 9; s.rt *= 0.8; }]] },
    d: { n: "Divider", c: "#A06BFF", say: "Cuts big numbers in half", cost: 55, s: { q: [2], rt: 1.9, r: 132, go: 2, x: 1 }, aim: 1,
        a: [["Sharp edge", "Goes through 2 more", 35, (s) => { s.go += 2; }], ["Cut in thirds", "÷3 when it comes out even", 60, (s) => { s.q = [3, 2]; }], ["Cut in fifths", "÷5, ÷3 or ÷2", 120, (s) => { s.q = [5, 3, 2]; s.go += 2; s.r += 12; }], ["Master Divider", "Cuts twice each time", 280, (s) => { s.twice = 1; s.go += 4; s.r += 14; s.rt *= 0.85; }]],
        b: [["Quick throw", "A quarter faster", 30, (s) => { s.rt *= 0.75; }], ["Second blade", "Throws two", 60, (s) => { s.x = 2; }], ["Comes back", "Each blade returns for more", 120, (s) => { s.back = 1; s.r += 10; }], ["Blade flurry", "Throws five, faster", 270, (s) => { s.x = 5; s.rt *= 0.7; }]] },
    r: { n: "Firework", c: "#FF9A3C", say: "Reaches the whole cove", cost: 80, s: { k: 2, rt: 2.5, r: 900, boom: 50, x: 1 }, aim: 1,
        a: [["Bigger burst", "3 closer to 0, wider", 45, (s) => { s.k = 3; s.boom = 62; }], ["Star shell", "5 closer to 0", 80, (s) => { s.k = 5; }], ["Golden willow", "Sparks keep falling for 2 seconds", 150, (s) => { s.k = 6; s.burn = 2; s.boom = 70; }], ["Grand finale", "16 closer to 0 in a giant burst", 320, (s) => { s.k = 16; s.boom = 104; }]],
        b: [["Fast match", "A quarter faster", 40, (s) => { s.rt *= 0.75; }], ["Two rockets", "Two at a time", 80, (s) => { s.x = 2; }], ["Four rockets", "Four at a time", 160, (s) => { s.x = 4; }], ["Skyful", "Eight at a time, faster", 330, (s) => { s.x = 8; s.rt *= 0.75; s.k += 1; }]] },
    l: { n: "Prism Light", c: "#FFE14F", say: "A beam that gets hotter", cost: 100, s: { k: 1, rt: 0.2, r: 150, x: 1, hot: 3 }, aim: 1,
        a: [["Brighter lens", "Twice as strong", 60, (s) => { s.k = 2; }], ["Slow burn", "Heats up twice as far", 100, (s) => { s.hot = 6; }], ["Focus", "Twice as strong again, farther", 180, (s) => { s.k = 4; s.r += 20; }], ["Sunbeam", "Melts the biggest balloons", 360, (s) => { s.k = 9; s.hot = 8; s.r += 20; }]],
        b: [["Split light", "Two beams", 70, (s) => { s.x = 2; }], ["Triple light", "Three beams", 100, (s) => { s.x = 3; }], ["Rainbow", "Five beams, farther", 190, (s) => { s.x = 5; s.r += 16; }], ["Northern lights", "Nine beams, stronger", 380, (s) => { s.x = 9; s.k += 2; s.r += 24; }]] },
};
export const KEYS = ["m", "p", "t", "h", "b", "d", "r", "l"], TOP = 4, SIDE = 2;
export const AIMS = ["First", "Last", "Biggest", "Nearest"];
const memo = {};
/** What a defense does with a steps up its first path and b up its second. */
export function statOf(t, a = 0, b = 0) { const k = t + a + b; if (memo[k]) return memo[k]; const T = TOWERS[t], s = Object.assign({}, T.s); for (let i = 0; i < a; i++) T.a[i][3](s); for (let i = 0; i < b; i++) T.b[i][3](s); return (memo[k] = s); }
/** Can this path take one more step? One goes to 4, the other stops at 2. */
export const canUp = (a, b, w) => { const x = w === "a" ? a : b, y = w === "a" ? b : a; return x < TOP && !(x >= SIDE && y > SIDE); };
export const numText = (v) => (v < 0 ? M : "") + Math.abs(v);

/** The balloons. sp: speed. n, say: what the "new balloon" card tells them. */
export const KIND = {
    reg: { sp: 60 },
    race: { sp: 118, n: "Racer", say: "Small, and twice as fast." },
    patch: { sp: 50, n: "Patched balloon", say: "Hits rip its patches off first. Fast defenses do it best." },
    puff: { sp: 54, n: "Puffer", say: "Pumps itself back up when you leave it alone." },
    flip: { sp: 64, n: "Flipper", say: "The first hit flips its sign." },
    bunch: { sp: 58, n: "Bunch", say: "Pops into three more." },
    grand: { sp: 27, n: "Grand Balloon", say: "Slow, huge, and full of balloons. It costs the lamp 10." },
};
export const SIZES = [3, 8, 15, 30, 60];   // a balloon drops to the next size when its number gets down to one of these
export const sizeOf = (v) => { const n = Math.abs(v); let i = 0; while (i < 5 && n > SIZES[i]) i++; return i; };
export const RAD = [16, 19, 22, 26, 30, 35];   // how wide one is, by size
/** How much a balloon dims the lamp when it gets there. */
export const biteOf = (v, k) => (k === "grand" ? 10 : [1, 1, 2, 3, 4, 6][sizeOf(v)]);

/* The first 20 waves by hand: [seconds in, balloon, seconds between, numbers in turn, how many]. Later ones are made up from the wave's number. */
const WAVES = [
    [[0, "reg", 1.1, [1, 2], 8]],
    [[0, "reg", 0.85, [2, 3, 1], 12]],
    [[0, "reg", 0.9, [-1, -2], 8], [8, "reg", 0.8, [3, 2], 6]],
    [[0, "reg", 0.7, [3, -2], 14]],
    [[0, "race", 0.7, [2, -2], 8], [5, "reg", 1, [5, -5], 6]],
    [[0, "reg", 0.6, [4, -4, 3], 18], [8, "race", 0.45, [2], 6]],
    [[0, "reg", 1.5, [9, -9], 6], [2, "reg", 0.5, [2, -3], 16]],
    [[0, "patch", 1.8, [4, -4], 5], [4, "reg", 0.5, [3, -3, 4], 15]],
    [[0, "race", 0.36, [3, -3], 20], [4, "reg", 1.3, [10, -10], 5]],
    [[0, "reg", 0.6, [5, -5], 12], [5, "grand", 1, [36], 1], [9, "reg", 0.6, [4, -4], 8]],
    [[0, "puff", 1.5, [8, -8], 6], [3, "reg", 0.45, [4, -4, 5], 18]],
    [[0, "flip", 1, [6, -6], 9], [4, "race", 0.4, [4, -4], 12]],
    [[0, "bunch", 1.8, [10, -10], 5], [3, "reg", 0.5, [5, -6], 14]],
    [[0, "patch", 1.1, [8, -8], 8], [2, "reg", 1.2, [16, -16], 6]],
    [[0, "race", 0.26, [4, -4, 5], 34], [3, "reg", 1.5, [20, -18], 5]],
    [[0, "reg", 0.8, [14, -14, 12], 14], [4, "puff", 1.2, [14, -14], 6]],
    [[0, "bunch", 1.3, [16, -16], 7], [3, "flip", 0.8, [10, -10], 10]],
    [[0, "patch", 0.9, [14, -14], 10], [4, "race", 0.3, [7, -7], 20]],
    [[0, "reg", 1.3, [40, -36], 7], [2, "reg", 0.4, [8, -8], 24]],
    [[0, "reg", 0.5, [10, -10], 16], [4, "grand", 1, [-110], 1], [8, "bunch", 1.2, [18, -18], 5]],
];
export const LEVEL = 10;   // the last wave of every ten brings a Grand Balloon
/** The hand-made waves, with what a student has by then in mind: from wave 5 on, more balloons, closer together, with bigger numbers. */
const MORE = (n) => 1 + 0.07 * Math.max(0, Math.min(9, n - 4)), HARD = (n) => 1 + 0.06 * Math.max(0, n - 5);
const mixer = (n) => { let r = (n * 2654435761) >>> 0; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216; }; };
/** Coins inside wave n's balloons, if every one is popped. */
export const purse = (n) => 12 + 3 * Math.min(n, 40);
/** Wave n (1 is the first): [{ t: seconds in, v, k: balloon, w: its share of the coins }], in order. neg: numbers below zero come too. */
export function waveOf(n, neg) {
    let g = WAVES[n - 1];
    if (!g) {
        const r = mixer(n), last = n % LEVEL === 0, big = 1.3 + 0.15 * (n - 20); let left = 1000 + 170 * (n - 20) + 16 * (n - 20) * (n - 20), t = 0; g = []; if (last) { const v = Math.round(170 * (1 + 0.13 * (n - 20))) * (r() < 0.5 ? -1 : 1); g.push([5, "grand", 6, [v, -v], n >= 40 ? 2 : 1]); left -= Math.abs(v); }
        while (left > 0 && g.length < 8) {
            const k = ["reg", "race", "patch", "puff", "flip", "bunch", "reg"][Math.floor(r() * 7)], v = Math.max(3, Math.round({ reg: 24, race: 8, patch: 16, puff: 20, flip: 16, bunch: 18 }[k] * big * (0.6 + 0.9 * r()))), w = Math.max(2, v - 1 - Math.floor(r() * 3)), c = Math.max(4, Math.min(k === "race" ? 36 : 24, Math.ceil((left * 0.45) / v)));
            g.push([t, k, Math.max(0.24, ({ reg: 0.9, race: 0.34, patch: 1, puff: 1.1, flip: 0.9, bunch: 1.4 }[k]) * (1 - 0.008 * Math.min(40, n - 20))), r() < 0.8 ? [v, -w] : [-v, -w, v], c]); left -= v * c; t += 2.5 + 2 * r();
        }
    }
    else if (n > 4) g = g.map(([t0, k, gap, vs, c]) => (k === "grand" ? [t0, k, gap, vs.map((v) => Math.round(v * (n > 10 ? 1.5 : 1.3))), c] : [t0, k, gap / MORE(n), vs.map((v) => Math.sign(v) * Math.round(Math.abs(v) * HARD(n))), Math.round(c * MORE(n))]));
    const out = []; let sum = 0; g.forEach(([t0, k, gap, vs, c]) => { for (let i = 0; i < c; i++) { const b = vs[i % vs.length], v = neg ? b : Math.abs(b); out.push({ t: 0.4 + t0 + i * gap, v, k: !neg && k === "flip" ? "reg" : k }); } });
    out.sort((a, b) => a.t - b.t); out.forEach((c) => { sum += Math.sqrt(Math.abs(c.v)); }); const all = purse(n); out.forEach((c) => { c.w = (all * Math.sqrt(Math.abs(c.v))) / sum; }); out.quick = Math.min(1.6, 1 + 0.018 * Math.max(0, n - 6)); return out;   // quick: later waves float a little faster
}
/** What is inside a Bunch or a Grand Balloon: [balloon, number]…. */
export function inside(k, v0, neg) {
    const n = Math.abs(v0), s = (i) => (neg && i % 2 ? -1 : 1); if (k === "bunch") { const v = Math.max(1, Math.round(n / 4)); return [0, 1, 2].map((i) => ["reg", v * s(i)]); }
    if (k === "grand") { const v = Math.max(2, Math.round(n / 9)); return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i % 4 === 3 ? "race" : "reg", (i % 4 === 3 ? Math.ceil(v / 2) : v) * s(i)]); } return [];
}

/** What defense t with these stats makes of number v, or null when it can't help. */
export function opOn(t, s, v, more = 0) {
    if (!v || (t === "m" && v < 0) || (t === "p" && v > 0)) return null; let n = Math.abs(v); const was = n;
    if (t === "d") { for (let i = 0; i < (s.twice ? 2 : 1); i++) { const q = s.q.find((x) => n % x === 0); n = q ? n / q : n - 1; } n -= more; } else n -= s.k + more;   // an odd number loses 1 instead, so the math is always true
    n = Math.max(0, n); return { to: v < 0 ? -n : n, by: was - n };
}

/** One wave being played. m: which cove. tw: the defenses ([kind, x, y, a, b, aim] or 0), read live, so one built halfway joins in. */
export function makeSim(m, list, tw, neg = true) {
    const len = lane(m).len, S = { m, list: list.slice(), at: 0, t: 0, cs: [], shots: [], fires: [], lost: 0, pops: 0, coins: 0, boost: 0, fx: [], id: 0, tw, cool: [], aim: [], beams: [], heat: [], turn: [] }, quick = list.quick || 1; let purseIn = 0;
    const say = (o) => { if (S.fx.length < 160) S.fx.push(o); };
    function spawn(w, d = 0) { const c = { id: ++S.id, v: w.v, pv: w.v, v0: Math.abs(w.v), k: w.k, d, w: w.w || 0, slow: 1, chill: 0, f: 1, ice: 0, push: 0, pat: w.k === "patch" ? 2 + sizeOf(w.v) : 0, p: at(m, d), hit: -9, last: -9, by: w.by || "" }; c.x = c.p[0]; c.y = c.p[1] - UP; S.cs.push(c); return c; }
    function pop(c) {
        S.pops++; c.gone = true; purseIn += c.w; const got = Math.floor(purseIn + 1e-6) - S.coins; S.coins += got; say({ k: "pop", x: c.x, y: c.y, z: sizeOf(c.v0), kind: c.k, neg: c.was < 0, co: got, id: c.id });
        inside(c.k, c.v0, neg).forEach(([k, v], i) => spawn({ k, v }, Math.max(0, c.d - (i - 1) * (c.k === "grand" ? 15 : 12))));
    }
    /** A hit lands. True when it did something. */
    function land(c, t, s, i) {
        if (c.gone) return false; const more = c.crack && t !== "d" ? c.crack : 0, o = opOn(t, s, c.v, more); if (!o) return false; c.hit = c.last = S.t;
        if (c.pat > 0) { c.pat = Math.max(0, c.pat - (o.by >= 6 ? 3 : 1)); say({ k: "rip", x: c.x, y: c.y }); return true; }
        const z = sizeOf(c.v), was = c.v; c.was = was; c.v = o.to; if (c.k === "flip" && !c.done && c.v) { c.done = 1; c.v = -c.v; say({ k: "flip", x: c.x, y: c.y }); }
        if (!c.v) pop(c); else { if (sizeOf(c.v) < z) say({ k: "layer", x: c.x, y: c.y, z, neg: was < 0 }); say({ k: "hit", x: c.x, y: c.y, t, by: o.by, i }); } return true;
    }
    const near = (x, y, r) => S.cs.filter((c) => !c.gone && c.d > 30 && (c.x - x) * (c.x - x) + (c.p[1] - y) * (c.p[1] - y) < r * r), blast = (x, y, r, t, s, i) => { S.cs.slice().forEach((c) => { if (!c.gone && (c.x - x) * (c.x - x) + (c.y - y) * (c.y - y) < (r + 8) * (r + 8)) land(c, t, s, i); }); };
    /** Who to go for first: 0 the one farthest along, 1 the last, 2 the biggest number, 3 the nearest. */
    const line = (l, how, x, y) => l.sort(how === 1 ? (a, b) => a.d - b.d : how === 2 ? (a, b) => Math.abs(b.pv) - Math.abs(a.pv) || b.d - a.d : how === 3 ? (a, b) => (a.x - x) * (a.x - x) + (a.y - y) * (a.y - y) - ((b.x - x) * (b.x - x) + (b.y - y) * (b.y - y)) : (a, b) => b.d - a.d);
    const inWave = () => S.shots.length < 260;
    S.step = () => {
        const dt = DT; S.t += dt; if (S.boost > 0) S.boost -= dt; const fast = S.boost > 0 ? 2 : 1; while (S.at < S.list.length && S.list[S.at].t <= S.t) spawn(S.list[S.at++]);
        const T = S.tw; S.cs.forEach((c) => { c.slow = c.chill > 0 ? c.f : 1; c.chill -= dt; c.crack = 0; });
        T.forEach((q) => { if (q && q[0] === "h") { const s = statOf("h", q[3], q[4]); near(q[1], q[2], s.r).forEach((c) => { const f = c.k === "grand" ? (1 + s.f) / 2 : s.f; if (f < c.slow) c.slow = f; if (s.stay) { c.f = f; c.chill = s.stay; } if (s.crack) c.crack = Math.max(c.crack, s.crack); }); } });
        S.cs.forEach((c) => {
            if (c.k === "puff" && Math.abs(c.v) < c.v0 && S.t - c.last > 1.6) { c.last = S.t - 0.9; c.v += c.v < 0 ? -1 : 1; say({ k: "puff", x: c.x, y: c.y }); }
            if (c.push > 0) { const g = Math.min(c.push, 260 * dt); c.push -= g; c.d = Math.max(0, c.d - g); } else if (c.ice > 0) c.ice -= dt; else c.d += KIND[c.k].sp * quick * c.slow * dt;
            if (c.d >= len) { c.gone = true; const b = biteOf(c.v, c.k); S.lost += b; say({ k: "leak", v: c.v, b, x: c.p[0], y: c.p[1] }); return; } c.p = at(m, c.d); c.x = c.p[0]; c.y = c.p[1] - (c.k === "grand" ? UP + 24 : UP);
        }); S.beams = [];
        T.forEach((q, i) => {
            if (!q) return; const [t, x, y, a, b, how] = q, s = statOf(t, a, b); S.cool[i] = Math.max(0, (S.cool[i] || 0) - dt * fast); if (t === "h" && !s.rt) return;
            if (t === "l") {   // the beams stay on whoever they found, and get hotter
                let l = line(near(x, y, s.r), how, x, y).slice(0, s.x); const was = S.heat[i] || new Map(), now = new Map(), tick = S.cool[i] <= 0; if (tick && l.length) S.cool[i] = s.rt; l.forEach((c) => { const h = Math.min(s.hot, (was.get(c.id) || 0) + dt * fast); now.set(c.id, h); S.beams.push({ i, x, y, c, h: h / s.hot }); if (tick) land(c, t, { k: s.k + Math.floor(h) }, i); }); S.heat[i] = now; if (l[0]) S.aim[i] = Math.atan2(l[0].y - y, l[0].x - x); return;
            }
            if (S.cool[i] > 0) return; const l = near(x, y, s.r); if (!l.length) return;
            if (t === "h") { S.cool[i] = s.rt; if (s.ice) l.forEach((c) => { c.ice = c.k === "grand" ? s.ice * 0.25 : s.ice; }); if (s.gust) l.forEach((c) => { c.push = c.k === "grand" ? s.gust * 0.2 : s.gust; }); say({ k: "gust", i, x, y, r: s.r, ice: !!s.ice }); return; }
            if (t === "b") { S.cool[i] = s.rt; say({ k: "ring", i, x, y, r: s.r }); l.forEach((c) => land(c, t, s, i)); if (s.zap) { const far = line(near(x, y, s.r + 110), 0, x, y).slice(0, s.zap); far.forEach((c) => { say({ k: "zap", x, y: y - 34, x2: c.x, y2: c.y }); land(c, t, { k: s.zk }, i); }); } return; }
            if (t === "t") { S.cool[i] = s.rt; const n = s.pins, off = (S.turn[i] = (S.turn[i] || 0) + (s.spin ? 0.21 : 0.13)); if (!s.spin) say({ k: "fire", i, t }); if (inWave()) for (let j = 0; j < n; j++) { const w = off + (j * Math.PI * 2) / n; S.shots.push({ t, s, i, x, y: y - 14, dx: Math.cos(w), dy: Math.sin(w), left: s.r + 6, go: s.go, got: [], v: 420 }); } return; }
            const can = line(l.filter((c) => opOn(t, s, c.pv || c.v)), how, x, y); if (!can.length) return; S.cool[i] = s.rt; S.aim[i] = Math.atan2(can[0].y - (y - 14), can[0].x - x); say({ k: "fire", i, t });
            for (let j = 0; j < s.x; j++) {
                const c = can[j % can.length];
                if (t === "d") { const w = Math.atan2(c.y - (y - 16), c.x - x) + (j >= can.length ? (j - 2) * 0.3 : 0); S.shots.push({ t, s, i, x, y: y - 16, dx: Math.cos(w), dy: Math.sin(w), left: s.r + 30, all: s.r + 30, go: s.go, got: [], v: 330, back: s.back }); }
                else if (t === "r") { const lead = at(m, Math.min(len, c.d + (c.ice > 0 ? 0 : KIND[c.k].sp * quick * c.slow * 0.85) + (j >= can.length ? (j % 2 ? -26 : 26) * Math.ceil(j / 2) : 0))); S.shots.push({ t, s, i, x, y: y - 26, x0: x, y0: y - 26, x1: lead[0], y1: lead[1] - UP, u: -j * 0.07, h: (S.t * 7 + j) % 5 }); }
                else { if (j >= can.length && !s.boom && j >= s.x) break; const o = opOn(t, s, c.pv || c.v); if (o && !c.pat) c.pv = o.to; S.shots.push({ c, t, s, i, x: x + (j ? (j % 2 ? 6 : -6) : 0), y: y - 16 }); }
            }
        });
        S.shots = S.shots.filter((z) => {
            if (z.t === "r") { z.u += dt / 0.85; const u = Math.max(0, z.u); z.x = z.x0 + (z.x1 - z.x0) * u; z.y = z.y0 + (z.y1 - z.y0) * u - Math.sin(u * Math.PI) * 120; if (z.u < 1) return true; say({ k: "burst", x: z.x1, y: z.y1, r: z.s.boom, h: Math.floor(z.h), i: z.i }); blast(z.x1, z.y1, z.s.boom, "r", z.s, z.i); if (z.s.burn) S.fires.push({ x: z.x1, y: z.y1, r: z.s.boom * 0.8, left: z.s.burn, n: 0, i: z.i, k: Math.ceil(z.s.k / 4) }); return false; }
            if (z.dx != null) {
                const go = Math.min(z.left, z.v * dt); z.x += z.dx * go; z.y += z.dy * go; z.left -= go; const wide = z.t === "d" ? 13 : 4;
                for (const c of S.cs) { if (c.gone || z.got.includes(c.id)) continue; const R = (c.k === "grand" ? 40 : RAD[sizeOf(c.v)]) + wide; if ((c.x - z.x) * (c.x - z.x) + (c.y - z.y) * (c.y - z.y) > R * R) continue; z.got.push(c.id); land(c, z.t, z.s, z.i); if (--z.go <= 0) break; }
                if (z.left <= 0 && z.back && z.go > 0) { z.back = 0; z.dx = -z.dx; z.dy = -z.dy; z.left = z.all; z.got = []; } return z.left > 0 && z.go > 0;
            }
            const c = z.c, dx = c.x - z.x, dy = c.y - z.y, l = Math.sqrt(dx * dx + dy * dy), go = SHOT * dt; if (c.gone && !z.s.boom) return false; if (l > go) { z.x += (dx / l) * go; z.y += (dy / l) * go; return true; }
            if (z.s.boom) { say({ k: "boom", x: c.x, y: c.y, r: z.s.boom, t: z.t }); blast(c.x, c.y, z.s.boom, z.t, z.s, z.i); } else land(c, z.t, z.s, z.i); return false;
        });
        S.fires = S.fires.filter((f) => { f.left -= dt; f.n -= dt; if (f.n <= 0) { f.n = 0.4; blast(f.x, f.y, f.r, "r", { k: f.k }, f.i); } return f.left > 0; });
        S.cs = S.cs.filter((c) => !c.gone); S.cs.forEach((c) => { if (c.pv !== c.v && !S.shots.some((z) => z.c === c)) c.pv = c.v; });
    };
    S.done = () => S.at >= S.list.length && !S.cs.length;
    /** A power, charged by popping. "g": a gust blows every balloon back. "n": a rain of pins, everything k closer to 0. */
    S.power = (w, k) => { if (w === "g") { S.cs.forEach((c) => { c.push = c.k === "grand" ? 50 : 190; }); say({ k: "wind" }); } else { say({ k: "rain" }); S.cs.slice().forEach((c) => land(c, "b", { k }, -1)); S.cs = S.cs.filter((c) => !c.gone); } };
    /** One more balloon, sent by the other side: it follows the last one in. */
    S.send = (v, k, by) => { S.list.push({ t: Math.max(S.t + 0.5, S.list.length ? S.list[S.list.length - 1].t + 1 : 0), v, k, by }); };
    return S;
}
