// Cloudstead's Blueprints (js/steadPrints.js, js/steadCore.js "print"). node --test tools/arena/steadPrints.test.mjs
// Eddie's rule for every math game: "do they actually really have to know the standard they're being questioned on?"
// So besides the math itself, this plays every kind as students who don't know it: a guesser, one who builds what they see,
// one who uses each common mistake, and one who nudges a build and checks again. A new kind has to pass all of them.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
const P = await import("../../js/steadPrints.js"), C = await import("../../js/steadCore.js"), B = await import("../../js/steadBlocks.js"), S = await import("../../data/standards.js"), I = B.ID;
const N = 250, each = (f) => { for (const k of P.KEYS) for (const lv of [1, 2, 3]) for (let i = 1; i <= N; i++) f(P.task(k, lv, i * 7919), k, lv, i); };
const rng = (a) => () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** The right build, as the page would hold it. */
const built = (t) => (t.type === "tow" ? t.want.split(",").map(Number) : t.cells);

test("every kind names a real Alabama standard of its grade, in the site's own list", () => {
    const have = new Set(); const w = (o, d) => { if (!o || typeof o !== "object" || d > 8) return; if (o.code && o.text) have.add(o.code); for (const k in o) w(o[k], d + 1); }; w(S.STANDARDS, 0);
    for (const k of P.KEYS) { const K = P.KINDS[k]; for (const s of [K.std, ...(K.also || [])]) assert.ok(have.has(s), k + ": " + s); assert.equal(+K.std[0], K.gr, k); assert.ok(K.n && K.what, k); }
    assert.ok(P.kindsOf(7).length >= 8 && P.kindsOf(8).length >= 8);
});

test("the same kind, level and number make the same blueprint; its right build reads back as right", () => {
    each((t, k, lv, i) => { const id = k + " " + lv + " " + t.sd, r = P.readBuild(t, built(t)); assert.ok(!r.no, id + ": " + r.no); assert.equal(P.judge(t, r.r).ok, true, id + ": " + r.r + " / " + t.want); assert.ok(P.isReading(r.r), id + " " + r.r); assert.ok(t.say && t.how && !/undefined|NaN|null/.test(t.say + t.how), id + ": " + t.say + " / " + t.how); assert.ok(P.inWords(t, r.r).length < 160 && !/undefined|NaN/.test(P.inWords(t, r.r)), id); if (i === 1) assert.deepEqual(P.task(k, lv, t.sd).want, t.want); });
});

test("everything fits: towers can be built, blocks are on the sheet and in their area, and nothing sits on what's given", () => {
    each((t, k, lv) => { const id = k + " " + lv + " " + t.sd;
        if (t.type === "tow") { for (const s of t.slots) { const h = s.h == null ? s.want : s.h; assert.ok(Number.isInteger(h) && h <= P.TOP && h >= (t.dig ? P.LOW : 0), id + " " + h); assert.ok(s.u >= 0 && s.u < P.SHEET); } assert.equal(new Set(t.slots.map((s) => s.u)).size, t.slots.length, id); return; }
        const g = new Set((t.given || []).map((c) => c.slice(0, 3).join())), seen = new Set(); for (const [u, v, h, b] of t.cells) { const q = [u, v, h].join(); assert.ok(!g.has(q) && !seen.has(q), id + " on top of something: " + q); seen.add(q); assert.ok(t.blocks.includes(b), id + " block " + b);
            if (t.type === "pts") assert.ok((Math.abs(u) <= P.HALF && Math.abs(v) <= P.HALF) || (t.extra || []).some((x) => x.u === u && x.v === v), id + " " + q); else assert.ok(t.areas.some((a) => u >= a.u && v >= a.v && u < a.u + a.w && v < a.v + a.d && h < a.h), id + " outside: " + q); }
        for (const a of t.areas || []) { assert.ok(a.u >= 0 && a.v >= 0 && a.u + a.w <= P.SHEET && a.v + a.d <= P.SHEET, id); for (const c of t.given || []) assert.ok(!(c[0] >= a.u && c[1] >= a.v && c[0] < a.u + a.w && c[1] < a.v + a.d), id + " given inside the area"); } });
});

/* ---------- the math, worked out a second way from the words on the card ---------- */
const val = (s) => { s = s.replace(/−/g, "-").replace(/\{(-?\d+)\/(\d+)\}/g, "($1/$2)").replace(/×/g, "*").replace(/÷/g, "/").replace(/(\d|\))\s*(?=\()/g, "$1*"); assert.match(s, /^[-+*/(). \d]+$/); return Function("return " + s)(); };
const at = (rule, x) => val(rule.replace(/(\d|\})x/g, "$1 × (" + x + ")").replace(/x²/g, "((" + x + ") × (" + x + "))").replace(/x/g, "(" + x + ")").replace(/^−\(/, "0 − (")), near = (a, b) => Math.abs(a - b) < 1e-9;
const lineAt = (eq, x, y) => { const [l, r] = eq.split("="), f = (q) => val(q.trim().replace(/(\d|\})x/g, "$1 × (" + x + ")").replace(/(\d|\})y/g, "$1 × (" + y + ")").replace(/x/g, "(" + x + ")").replace(/y/g, "(" + y + ")").replace(/^−\(/, "0 − (").replace(/− \(/g, "− (")); return near(f(l), f(r)); };
const nums = (s) => s.split("x").map(Number);
const CHECK = {
    int: (t) => assert.deepEqual(t.want.split(",").map(Number), t.slots.map((s) => val(s.t.replace(/^−(\d+)/, "(−$1)")))),
    prop: (t) => { const g = t.slots.find((s) => s.h != null); t.slots.forEach((s) => assert.equal((s.h == null ? s.want : s.h) * +g.t, g.h * +s.t)); },
    pct: (t) => { const n = t.say.match(/\d+(?=%)/g).map(Number), h = t.slots.find((s) => s.h != null).h, A = t.slots.find((s) => s.t === "A").want, Bb = t.slots.find((s) => s.t === "B").want; if (t.lv === 1) { assert.ok(near(A, h * (1 + n[0] / 100)) && near(Bb, h * (1 - n[1] / 100))); } else if (t.lv === 2) assert.ok(near(A, h * (1 + n[0] / 100)) && near(Bb, A * (1 - n[1] / 100))); else assert.ok(near(A * (1 - n[0] / 100), h) && near(Bb, h * (1 + n[1] / 100))); },
    sol: (t) => { const [h, g] = t.want.split(";"), x = +h.split(",")[0], k = h.split(",").length, m = t.say.match(/^Build (.+) = (\d+)\./), n = (t.say.match(/\d+/g) || []).map(Number); if (m) { assert.ok(near(at(m[1], x), +m[2]), t.say); assert.equal(k * x + +g, +m[2]); assert.equal(k, n[0]); } else if (/boats/.test(t.say)) assert.deepEqual([n[0], n[1], n[2]], [k, +g, k * x + +g]); else assert.deepEqual([n[0], n[0] * n[1], n[2]], [k, +g, k * x + +g]); },
    chance: (t) => { const c = t.want.split(",").map(Number), n = t.areas[0].w * t.areas[0].d, p = (s) => (/%/.test(s) ? parseFloat(s) / 100 : /\{/.test(s) ? val(s) : +s); assert.equal(c.reduce((s, x) => s + x, 0), n); const red = t.say.match(/red is (\{\d+\/\d+\}|[\d.]+%?)/), blue = t.say.match(/chance of blue is (\{\d+\/\d+\})/), white = t.say.match(/white is (\{\d+\/\d+\})/); if (red) assert.ok(near(c[0] / n, p(red[1].replace(/\.$/, ""))), t.say); if (blue) assert.ok(near(c[1] / n, p(blue[1]))); if (white) { assert.ok(near(c[2] / n, p(white[1]))); assert.equal(c[1], c[0] * (/twice/.test(t.say) ? 2 : 3)); } },
    scale: (t) => { const cells = (s) => s.split("/").map((r) => [...r]), area = (s) => (s.match(/1/g) || []).length, w = t.want.split("/"), per = (s) => { const g = cells(s); let p = 0; g.forEach((r, y) => r.forEach((q, x) => { if (q === "1") for (const [a, b] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) if (!g[y + b] || g[y + b][x + a] !== "1") p++; })); return p; }, d = P.shapeOf(t.given), n = t.say.match(/\d+/g).map(Number), k = t.lv < 3 ? n[1] : n[1] / n[3]; assert.ok(near(area(t.want), area(d) * k * k) && near(per(t.want), per(d) * k), t.say + " " + d + " " + w); },
    box: (t) => { const [a, b, c] = nums(t.want), V = a * b * c, n = t.say.match(/\d+/g).map(Number); if (t.lv === 1) assert.deepEqual([V, c], n.slice(0, 2)); else if (t.lv === 2) { assert.equal(V, n[0]); assert.ok(a > 1 && a !== b && b !== c && a !== c); } else { assert.equal(V, t.given.length * (/twice/.test(t.say) ? 2 : 3)); assert.equal(c, n[n.length - 1]); } },
    skin: (t) => { const [a, b, c] = nums(t.want), n = t.say.match(/\d+/g).map(Number), S2 = 2 * (a * b + b * c + a * c); if (t.lv < 3) assert.equal(S2, n[n.length - 1]); else { assert.equal(a * b * c, n[0]); for (let x = 1; x <= n[0]; x++) for (let y = 1; y <= n[0]; y++) if (n[0] % (x * y) === 0) assert.ok(2 * (x * y + (n[0] / (x * y)) * (x + y)) >= S2); } },
    slice: (t) => { const g = new Set(t.given.map((c) => c.slice(0, 3).join())), [A, Bb] = t.want.split("|"), lev = ["", "first", "second", "third", "fourth", "fifth", "sixth"], hs = [...new Set(t.given.map((c) => c[2]))], us = t.given.map((c) => c[0]), vs = t.given.map((c) => c[1]), mu = (Math.min(...us) + Math.max(...us)) / 2, mv = Math.round((Math.min(...vs) + Math.max(...vs)) / 2), level = (h) => P.shapeOf(t.given.filter((c) => c[2] === h)), side = P.shapeOf(t.given.filter((c) => c[1] === mv).map((c) => [c[0], c[2]])); if (t.lv === 1) assert.deepEqual([A, Bb], [level(0), side]); else if (t.lv === 2) assert.deepEqual([A, Bb], [level(lev.indexOf(t.say.match(/through the (\w+) layer/)[1]) - 1), side]); else { const h = hs.find((q) => !g.has([mu, vs[0], q].join())); assert.deepEqual([A, Bb], [level(h), P.shapeOf(t.given.filter((c) => c[0] === mu).map((c) => [c[1], c[2]]))]); } },
    line: (t) => { const m = t.say.match(/^Build (.+?=.+?)\. Put/), l = t.want.split(" ").map((p) => p.split(",").map(Number)); if (m) { let n = 0; for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) if (lineAt(m[1], x, y)) { n++; assert.ok(l.some((p) => p[0] === x && p[1] === y), t.say + " misses " + x + "," + y); } assert.equal(n, l.length, t.say); } else { const q = t.say.match(/slope of (\S+) that goes through \((\S+), (\S+)\)/), s = val(q[1]), a = val(q[2]), b = val(q[3]); let n = 0; for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) if (near(y - b, s * (x - a))) { n++; assert.ok(l.some((p) => p[0] === x && p[1] === y)); } assert.equal(n, l.length); } },
    cross: (t) => { const m = t.say.match(/^Two lines: (.+) and (.+?)\. Put/), on = []; for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) if (lineAt(m[1], x, y) && lineAt(m[2], x, y)) on.push(x + "," + y); if (t.want === "N") assert.equal(on.length, 0, t.say); else if (t.want === "S") assert.ok(on.length > 1 && [-5, 0, 3].every((x) => { for (let y = -60; y <= 60; y++) if (lineAt(m[1], x, y / 6) !== lineAt(m[2], x, y / 6)) return false; return true; }), t.say); else assert.deepEqual(on, [t.want], t.say); },
    fn: (t) => { const f = t.say.match(/^f\(x\) = (.+?)\. Build/)[1]; t.slots.forEach((s) => assert.ok(near(at(f, val(s.t.slice(2, -1))), s.want), t.say + " " + s.t)); },
    rate: (t) => { const g = t.slots.filter((s) => s.h != null).map((s) => [+s.t, s.h]), m = (g[1][1] - g[0][1]) / (g[1][0] - g[0][0]); t.slots.forEach((s) => assert.ok(near(s.h == null ? s.want : s.h, g[0][1] + m * (+s.t - g[0][0])))); assert.ok(g[0][1] - m * g[0][0] !== 0); },
    move: (t) => { let l = t.given.map((c) => [c[0], c[1]]); const say = t.say, sl = say.match(/lide .*?(\d+ (?:left|right|up|down)(?: and \d+ (?:left|right|up|down))?)/); const f = say.match(/scale factor of (\S+) from/); if (/across the x-axis/.test(say)) l = l.map(([x, y]) => [x, -y]); if (/across the y-axis/.test(say)) l = l.map(([x, y]) => [-x, y]); const q = /90° counter/.test(say) ? 1 : /180°/.test(say) ? 2 : /90° clock/.test(say) ? 3 : 0; for (let i = 0; i < q; i++) l = l.map(([x, y]) => [-y, x]); if (sl) for (const w of sl[1].split(" and ")) { const [n, d] = w.split(" "); l = l.map(([x, y]) => [x + (d === "left" ? -n : d === "right" ? +n : 0), y + (d === "down" ? -n : d === "up" ? +n : 0)]); } if (f) l = l.map((p) => p.map((c) => c * val(f[1]))); assert.deepEqual(new Set(l.map((p) => p.map((x) => x + 0).join())), new Set(t.want.split(" ")), say); },
    roots: (t) => { const n = t.lv === 3 ? t.say.match(/√(\d+).*∛(\d+)/).slice(1).map(Number) : t.say.match(/= (\d+)/g).map((x) => +x.slice(2)), [a, c] = t.want.split("|").map(nums); assert.deepEqual([a[0] * a[1], c[0] * c[1] * c[2]], n); assert.ok(a[0] === a[1] && c[0] === c[1] && c[1] === c[2]); },
    pyth: (t) => { const n = t.say.match(/\d+/g).map(Number); assert.equal(+t.want, t.lv < 3 ? n[0] ** 2 + n[1] ** 2 : n[0] ** 2 - n[1] ** 2); },
    bal: (t) => { const m = t.say.match(/^Build both sides of (.+) = (.+?)\. Use/), [L, Rr] = t.want.split("|").map((p) => { const [h, g] = p.split(";"); return { h: h.split(",").map(Number), g: +g }; }), x = L.h[0]; assert.ok([...L.h, ...Rr.h].every((q) => q === x)); assert.ok(near(at(m[1], x), at(m[2], x)) && !near(at(m[1], x + 1), at(m[2], x + 1)), t.say); assert.equal(L.h.length * x + L.g, at(m[1], x)); assert.equal(Rr.h.length * x + Rr.g, at(m[2], x)); },
};
test("the answer is right, worked out again from the words on the card", () => { for (const k of P.KEYS) assert.ok(CHECK[k], "no second way to check " + k); each((t, k) => CHECK[k](t)); });

/* ---------- students who don't know it ---------- */
test("the common mistakes never pass, and each one is told what it built, not where the right one goes", () => {
    const seen = {}; each((t, k, lv) => { assert.ok(t.traps.length, k + lv + " has no mistakes listed"); for (const x of t.traps) { const v = P.judge(t, x.r); assert.equal(v.ok, false, k + lv + ": " + x.r); assert.ok(v.say && !/undefined|NaN/.test(v.say), k + lv + ": " + v.say); assert.notEqual(v.say, t.how); if (t.type === "pts" && !/^(N|S)$/.test(t.want)) for (const p of t.want.split(" ")) { const [a, b] = p.split(","), s = "(" + P.num(+a) + ", " + P.num(+b) + ")"; if (!x.r.split(" ").includes(p)) assert.ok(!v.say.includes(s), k + lv + " gives a point away: " + v.say); } if (t.type === "tow") assert.ok(!v.say.includes(t.want.split(",").map((h) => P.num(+h)).join(", ")), k + lv + " gives the heights away: " + v.say); seen[k] = 1; } }); assert.equal(Object.keys(seen).length, P.KEYS.length);
});

test("building what's already there, or nothing, or half of it, is never right", () => {
    each((t, k, lv) => { const id = k + lv + " " + t.sd; if (t.type === "tow") { const g = t.slots.find((s) => s.h != null), n = t.want.split(",").length; if (g) assert.equal(P.judge(t, Array(n).fill(g.h).join()).ok, false, id); assert.ok(P.readBuild(t, Array(n).fill(null)).no); assert.equal(P.judge(t, Array(n).fill(0).join()).ok, false, id); return; }
        assert.ok(P.readBuild(t, []).no, id); if (t.cells.length > 1) { const r = P.readBuild(t, t.cells.slice(0, -1)); assert.ok(r.no || !P.judge(t, r.r).ok, id + " one short passes"); } if (t.given && t.type === "pts") assert.equal(P.judge(t, P.readBuild(t, t.given).r).ok, false, id); });
});

/** Someone who follows the format and guesses the math: they stack towers, draw a straight line, flip or turn the figure, make a box. */
const SL = [[1, 1], [2, 1], [3, 1], [1, 2], [3, 2], [1, 3], [2, 3]].flatMap(([n, d]) => [[n, d], [-n, d]]), onL = (n, d, b) => { const l = []; for (let x = -6; x <= 6; x++) { const y = (n * x) / d + b; if (Number.isInteger(y) && Math.abs(y) <= 6) l.push([x, y, 0, I.gold]); } return l; };
function guess(t, rnd) {
    const R = (a, b) => a + Math.floor(rnd() * (b - a + 1)), one = (l) => l[Math.floor(rnd() * l.length)], bx = (w, d, h) => w + "x" + d + "x" + h, rc = (a, b) => P.shapeOf(Array.from({ length: a * b }, (_, i) => [i % a, Math.floor(i / a)]));
    if (t.type === "tow") return t.want.split(",").map(() => (t.dig ? R(-5, 7) : R(0, 16))).join();
    if (t.k === "line") for (;;) { const l = onL(...one(SL), R(-4, 4)); if (l.length > 2) return P.readBuild(t, l).r; }
    if (t.k === "cross") return t.extra && rnd() < 0.3 ? one(["N", "S"]) : R(-6, 6) + "," + R(-6, 6);
    if (t.k === "move") for (;;) { const f = one([([x, y]) => [x, -y], ([x, y]) => [-x, y], ([x, y]) => [-y, x], ([x, y]) => [y, -x], ([x, y]) => [-x, -y], ([x, y]) => [x * 2, y * 2], ([x, y]) => [x + 5, y], ([x, y]) => [x, y - 5], ([x, y]) => [x + 4, y - 4]]), l = t.given.map((c) => [...f(c), 0, I.orange]); if (l.every((c) => Math.abs(c[0]) <= 6 && Math.abs(c[1]) <= 6)) return P.readBuild(t, l).r; }
    if (t.k === "sol") { const [h, g] = t.want.split(";"), k = h.split(",").length; return Array(k).fill(R(1, 10)).join() + ";" + one([+g, R(1, 9)]); }   // given how many towers there are
    if (t.k === "bal") { const x = R(1, 9); return t.want.split("|").map((p) => { const [h, g] = p.split(";"); return h.split(",").map(() => x).join() + ";" + g; }).join("|"); }   // given everything but x
    if (t.k === "chance") { const n = t.areas[0].w * t.areas[0].d, r = R(1, n - 2); if (t.blocks.length === 2) return r + "," + (n - r); const b = R(1, n - r); return [r, b, n - r - b].join(); }
    if (t.k === "scale") { const g = P.shapeOf(t.given), rows = g.split("/"); return t.lv < 3 ? P.shapeOf(rows.flatMap((r, y) => [...r].flatMap((q, x) => { if (q !== "1") return []; return [[x, y]]; })).flatMap(([x, y]) => { const a = guess.a || (guess.a = R(1, 3)), b = guess.b || (guess.b = R(1, 3)); return Array.from({ length: a * b }, (_, i) => [x * a + (i % a), y * b + Math.floor(i / a)]); })) : rc(R(1, 8), R(1, 12)); }
    if (t.k === "box") return bx(R(1, 9), R(1, 9), t.lv === 2 ? R(1, 9) : +t.say.match(/(\d+) blocks tall/)[1]);
    if (t.k === "skin") return t.lv === 1 ? bx(...nums(t.want).slice(0, 2), R(1, 9)) : bx(R(1, 6), R(1, 6), R(1, 8));
    if (t.k === "slice") { const w = [...new Set(t.given.map((c) => c[0]))].length, d = [...new Set(t.given.map((c) => c[1]))].length, h = [...new Set(t.given.map((c) => c[2]))].length, f = () => rc(...one([[w, d], [w, h], [d, h]])); return f() + "|" + f(); }
    if (t.k === "roots") { const a = R(2, 8), c = R(2, 5); return bx(a, a, 1) + "|" + bx(c, c, c); }
    if (t.k === "pyth") return String(R(4, 70));
    throw new Error("no guesser for " + t.k);
}
test("a guesser who knows the format but not the math is right 1 time in 7 at the most, and 1 in 20 on average", () => {
    const rnd = rng(5), rows = []; for (const k of P.KEYS) for (const lv of [1, 2, 3]) { let ok = 0; const n = 1500; for (let i = 0; i < n; i++) { guess.a = guess.b = 0; if (P.judge(P.task(k, lv, 1 + i * 13), guess(P.task(k, lv, 1 + i * 13), rnd)).ok) ok++; } rows.push([k + " " + lv, ok / n]); }
    const worst = rows.slice().sort((a, b) => b[1] - a[1]); if (process.env.SHOW) console.log(rows.map((r) => r[0] + " " + (100 * r[1]).toFixed(1) + "%").join("\n")); for (const [k, p] of worst) assert.ok(p <= 0.15, k + ": a guesser gets " + (100 * p).toFixed(0) + "%"); assert.ok(rows.reduce((s, r) => s + r[1], 0) / rows.length < 0.05);
});

test("a whole game: the one who knows it scores every time; the guesser and the one with the usual mistakes hardly score", () => {
    const play = (who, seed) => { const s = C.fresh(4, seed, { md: "print", ks: ["line", "move", "fn", "cross", "roots", "bal", "sol", "pct", "box", "chance"] }), rnd = rng(seed); let i = 0; while (s.n < 20 && i++ < 60) { const t = C.nowPrint(s); guess.a = guess.b = 0; const r = who === "knows" ? P.readBuild(t, built(t)).r : who === "guess" ? guess(t, rnd) : t.traps[Math.floor(rnd() * t.traps.length)].r; assert.ok(C.apply(s, ["b", s.tn, r], [])); } return s; };
    let k = 0, g = 0, m = 0; for (let i = 1; i <= 40; i++) { const a = play("knows", i), b = play("guess", i), c = play("mistake", i); assert.equal(a.r, a.n); k += a.sc; g += b.sc; m += c.sc; } assert.equal(m, 0); assert.ok(g < k * 0.06, "the guesser gets " + ((100 * g) / k).toFixed(1) + "% of the points");
    if (process.env.SHOW) console.log("guesser: " + ((100 * g) / k).toFixed(1) + "% of the points of someone who knows it");
});

test("nudging and checking again runs out: two tries, then it's shown, and the kind comes back with new numbers", () => {
    const s = C.fresh(3, 9, { md: "print", ks: ["line", "move", "fn"] }), t = C.nowPrint(s), n = s.tn, q = s.tk[0]; let r = C.apply(s, ["b", n, t.traps[0].r], []); assert.deepEqual([r.ok, r.first, r.shown, s.tr, s.tn], [false, true, false, 1, n]); r = C.apply(s, ["b", n, t.traps[0].r], []); assert.deepEqual([r.ok, r.shown, s.tn, s.tr, s.sc], [false, true, n + 1, 0, 0]); assert.equal(C.apply(s, ["b", n, t.want], []), null, "the old one can't be answered once it's shown");
    const back = []; for (let i = 0; i < 3; i++) { back.push(s.tk[0]); if (s.tk[0] === q) assert.notEqual(C.nowPrint(s).say + C.nowPrint(s).want, t.say + t.want); C.apply(s, ["b", s.tn, C.nowPrint(s).want], []); } assert.ok(back.includes(q) && back[0] !== q, "it comes back soon, not at once: " + back);
});

test("points: more for the first try, a streak adds, nothing is ever taken away, and speed doesn't matter", () => {
    const s = C.fresh(2, 3, { md: "print", ks: ["fn", "line"] }); let was = 0; for (let i = 0; i < 30; i++) { const t = C.nowPrint(s), r = C.apply(s, ["b", s.tn, i % 4 === 3 ? t.traps[0].r : t.want], []); assert.ok(s.sc >= was); if (r.ok) assert.equal(r.gain, r.first ? C.PRINT + C.PRINT_STEP * C.bonusOf(s.st) : C.PRINT_AGAIN); else assert.equal(r.gain, 0); was = s.sc; } assert.ok(s.lv.every((x) => x >= 1 && x <= 3)); assert.equal(C.apply(s, ["a", 0, "x"], []), null); assert.equal(C.apply(s, ["c", 0], []), null); assert.equal(C.has(s, "mirror"), false);
});

test("the Remote gets the same result from the list alone, and refuses what a page couldn't send", () => {
    const o = { md: "print", ks: P.kindsOf(8) }, a = C.fresh(8, 77, o), b = C.fresh(8, 77, o), l = []; for (let i = 0; i < 24; i++) { const t = C.nowPrint(a), ev = ["b", a.tn, i % 3 ? t.want : t.traps[0].r]; assert.ok(C.apply(a, ev, [])); l.push(ev); }
    const p = C.pack(0, l); assert.ok(p.d.length < 3500, "a save is " + p.d.length); assert.equal(C.answersIn(b, p), 24); assert.equal(C.catchUp(b, JSON.parse(JSON.stringify(p)), []), true); assert.deepEqual(b, a);
    for (const bad of [["b", a.tn, ""], ["b", a.tn, null], ["b", a.tn, { a: 1 }], ["b", a.tn, "<img>"], ["b", a.tn, "1".repeat(900)], ["b", a.tn + 1, "1"], ["b"]]) assert.equal(C.apply(a, bad, []), null, JSON.stringify(bad));
    for (const k of P.KEYS) for (const junk of ["1", "1,2", "x", "|", ";", "1x1x1", "1x1x1|1x1x1", "0/1", "N", "-1,2 3", "/", "1;1|1;1", ",,,", " "]) assert.equal(typeof P.judge(P.task(k, 2, 3), junk).say, "string", k + " " + junk), P.inWords(P.task(k, 2, 3), junk);
});

test("a class's standards pick the kinds; a set that can't be built picks none", () => {
    assert.deepEqual(P.kindsFor(["8.9"]).sort(), ["line", "rate"]); assert.deepEqual(P.kindsFor("7.22a"), ["box", "skin"]); assert.deepEqual(P.kindsFor(["8.5", "7.20"]), []); assert.deepEqual(P.kindsFor("8.8").sort(), ["line", "prop"]); assert.equal(P.stdOf("line", ["8.8 Graph proportional relationships"]), "8.8"); assert.equal(P.stdOf("line", ["8.5"]), "8.9"); assert.equal(C.fresh(1, 2, { md: "print", ks: ["nope"] }).ks.length, P.KEYS.length); assert.ok(C.goalFor(20, 10, { way: "print" }) < C.goalFor(20, 10));
});
