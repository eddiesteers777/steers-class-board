// Harbor Glass rules (js/glassCore.js), windows as text (js/glassArt.js), and its styles. Run: node tools/arena/glass.test.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import * as R from "../../js/glassCore.js";
import * as A from "../../js/glassArt.js";
import { made, KIND_N } from "./glass/arts.js";

let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAILED: " + name); throw e; } }, copy = (x) => JSON.parse(JSON.stringify(x));
const QS = Array.from({ length: 12 }, (_, i) => ({ q: i + " + 1?", c: "Review", a: String(i + 1), ch: null })), good = (s) => R.apply(s, ["a", R.nowQ(s), QS[R.nowQ(s)].a], QS), bad = (s) => R.apply(s, ["a", R.nowQ(s), "999"], QS);
const plain = (s) => ({ moves: s.mv.slice(), strokes: made(0, 5, true).strokes.map((x) => ({ ...x, m: (1 << s.mv.length) - 1, t: null })) });

t("a window comes back from its text exactly, and stays short", () => { for (let i = 0; i < KIND_N * 6; i++) { const a = made(i, i * 7 + 1), x = A.write(a), b = A.read(x); assert.ok(b, "window " + i); assert.equal(A.write({ moves: b.moves, strokes: b.strokes.map((s) => ({ ...s, t: null })) }), x); assert.ok(x.length < 700, x.length + ""); } });
t("points land within 2 units, long jumps too", () => { const p = [[0, 0], [1000, 1000], [10, 990], [500, 3]], b = A.read("1~" + A.writeStroke({ b: "p", c: 0, w: 0, m: 0, p })); for (const q of p) assert.ok(b.strokes[0].p.some((r) => Math.hypot(r[0] - q[0], r[1] - q[1]) < 2.2)); });
t("made-up text never gets through", () => {
    const ok = A.write(made(2, 3)); assert.ok(A.read(ok)); for (const x of [null, 5, "", "2h", "1hh", "1z", "1h~", "1h~p", ok + "~x", ok + "~p00001", "1~" + "p".repeat(5000), "1h~g90<b>00000", "1~p9300" + "zzzz", "1toString", "1" + "~p11000000".repeat(A.STROKES_MAX + 1)]) assert.equal(A.read(x), null, String(x).slice(0, 30));
    let r = 7; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 4000; i++) { const c = [...ok]; for (let j = 0; j < 1 + rnd() * 4; j++) c[Math.floor(rnd() * c.length)] = "0Zz_-~<\"9hq"[Math.floor(rnd() * 11)]; const a = A.read(c.join("")); if (a) a.strokes.forEach((s) => { assert.ok(A.COLORS[s.c] && A.brushOf(s.b)); s.p.forEach(([x, y]) => assert.ok(x >= 0 && x <= 1200 && y >= 0 && y <= 1200)); assert.ok(A.copiesOf(a.moves, s.m).length <= A.COPIES_MAX); }); }
});
t("moves make the copies they say, and never more than the most", () => { const c = (k) => A.copiesOf([...k], (1 << k.length) - 1).length; assert.deepEqual(["", "h", "t", "q", "s", "k", "g", "hv", "ht"].map(c), [1, 2, 2, 4, 12, 16, 9, 4, 4]); for (const a of A.MOVE_KEYS) for (const b of A.MOVE_KEYS) if (a !== b) assert.ok(c(a + b) <= A.COPIES_MAX); assert.equal(A.copiesOf(["h", "q"], 0).length, 1); });
t("a right answer pays, heats the kiln and offers three different powers, at least one move and one to keep", () => { for (let seed = 1; seed < 80; seed++) { const s = R.fresh(12, seed * 77), r = good(s); assert.equal(r.add, 10); assert.equal(s.ht, 1); assert.equal(s.of.length, 3); assert.equal(new Set(s.of).size, 3); assert.ok(s.of.some((k) => A.MOVES[k]) && s.of.some((k) => A.KEEPS[k])); } });
t("a miss takes nothing away", () => { const s = R.fresh(12, 5); good(s); const was = [s.sc, s.ht, s.ow]; const r = bad(s); assert.equal(r.ok, false); assert.deepEqual([s.sc, s.ht, s.ow], was); });
t("picking: only what is on offer, once each; a new offer never has what they hold", () => { const s = R.fresh(12, 9); assert.equal(R.apply(s, ["c", 0], QS), null); for (let i = 0; i < 40; i++) { good(s); if (!s.of) break; s.of.forEach((k) => assert.ok(!s.mv.includes(k) && !s.got.includes(k))); assert.equal(R.apply(s, ["c", 3], QS), null); assert.ok(R.apply(s, ["c", i % s.of.length], QS)); } assert.ok(s.mv.length <= A.MOVES_MAX); assert.equal(new Set(s.mv.concat(s.got)).size, s.mv.length + s.got.length); });
t("once everything is won, a right answer still pays", () => { const s = R.fresh(12, 9); s.got = A.KEEP_KEYS.slice(); s.mv = A.MOVE_KEYS.slice(0, A.MOVES_MAX); const r = good(s); assert.ok(r.ok); assert.equal(s.of, null); assert.equal(s.ow, 0); assert.equal(s.sc, 15); });
t("firing: a hot kiln, a real drawing, and only what they have won", () => {
    const s = R.fresh(12, 21, 2), W = () => A.write(plain(s)); assert.equal(R.apply(s, ["f", W()], QS), null, "cold"); good(s); R.apply(s, ["c", 0], QS); good(s); R.apply(s, ["c", 1], QS); assert.equal(s.ht, 2);
    assert.equal(R.apply(s, ["f", "1" + s.mv.join("")], QS), null, "empty"); const other = A.MOVE_KEYS.find((k) => !s.mv.includes(k)); assert.equal(R.apply(s, ["f", A.write({ moves: [other], strokes: plain(s).strokes.map((x) => ({ ...x, m: 1, t: null })) })], QS), null, "a move they never won");
    const gold = plain(s); gold.strokes[0].c = 9; if (!s.got.includes("gold")) assert.equal(R.apply(s, ["f", A.write(gold)], QS), null, "gold they never won"); const sc = s.sc, r = R.apply(s, ["f", W()], QS); assert.equal(r.n, 1); assert.equal(s.sc, sc + R.FIRE); assert.equal(s.ht, 0); assert.deepEqual(s.mv, []); assert.equal(R.apply(s, ["f", W()], QS), null, "cold again");
});
t("the look of a drawing never changes the score", () => { const run = (k) => { const s = R.fresh(12, 4, 2); good(s); good(s); const a = made(k, 3, true); return R.apply(s, ["f", A.write({ moves: [], strokes: a.strokes.map((x) => ({ ...x, m: 0, t: null })) })], QS) && s.sc; }; assert.equal(run(0), run(9)); });
t("the Remote gets the same result from the list, in parts, twice, or again", () => {
    const s = R.fresh(12, 33, 3), far = copy(s), list = []; const hap = (e) => { const r = R.apply(s, e, QS); if (r) list.push(e); return r; }; let base = 0; const arts = [];
    for (let i = 0; i < 26; i++) { const q = R.nowQ(s); hap(["a", q, i % 5 === 3 ? "zz" : QS[q].a]); if (s.of) hap(["c", i % 3]); if (s.ht >= 3) { assert.ok(hap(["f", A.write(plain(s))])); let tl = R.pack(base, list.slice(base)); while (true) { assert.ok(tl.d.length <= 6000); assert.ok(R.catchUp(far, tl, QS, (r) => { if (r.k === "f") arts.push(r.art); })); base = tl.n; if (base >= list.length) break; tl = R.pack(base, list.slice(base)); } assert.ok(R.catchUp(far, tl, QS)); } }
    R.catchUp(far, R.pack(base, list.slice(base)), QS); assert.deepEqual(far, s); assert.equal(arts.length, s.wn); assert.ok(s.wn >= 5);
});
t("the biggest window still fits one save with its answers", () => { const big = { moves: ["h"], strokes: [] }; for (let i = 0; big.strokes.length < A.STROKES_MAX && A.write(big).length < A.ART_MAX - 560; i++) big.strokes.push({ b: "p", c: i % 9, w: 1, m: 1, p: Array.from({ length: 100 }, (_, j) => [((i * 37 + j * 41) % 330) * 3, ((i * 53 + j * 29) % 330) * 3]) }); const text = A.write(big); assert.ok(A.read(text)); const l = Array.from({ length: 12 }, () => ["a", 3, "a long typed answer of twenty"]).concat([["f", text]]), p = R.pack(0, l); assert.ok(p.d.length <= 6000); assert.equal(p.n, l.length); });
t("the class goal and lamps", () => { assert.equal(R.goalFor(28, 10), 70); assert.equal(R.litOf(70, 70), R.LAMPS); assert.equal(R.litOf(0, 70), 0); });
t("no school, teacher, class or state is named in the game", () => { for (const f of ["glassCore", "glassArt", "glassDraw", "glassPlay", "glassStage", "glassDesk"]) assert.ok(!/steers|calera|shelby|alabama|eddie/i.test(readFileSync(new URL("../../js/" + f + ".js", import.meta.url), "utf8")), f); });
t("its styles touch nothing else on the board, the Remote or the student page", () => {
    const css = readFileSync(new URL("../../css/glass-game.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, ""), roots = new Set(); css.replace(/@media[^{]*\{|@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, "").split("}").forEach((r) => r.split("{")[0].split(",").forEach((s) => { const m = /^\.([\w-]+)/.exec(s.trim().replace(/^\.vrpanel (?=\.gl)/, "")); if (m) roots.add(m[1]); }));
    const dir = new URL("../../js/", import.meta.url), mine = /^(glass(Play|Stage|Desk|Core|Art|Draw)|paintPlay|wickPlay|wickStage|soloGame|arenaLive|arenaPlay|mast|stead|cove|tablePlay|hoopsPlay|kickPlay|kartAskPlay)/, bad = []; for (const f of readdirSync(dir)) if (f.endsWith(".js") && !mine.test(f)) { const x = readFileSync(new URL(f, dir), "utf8"); roots.forEach((c) => { if (!c.startsWith("wk") && new RegExp("[\"'` ]" + c + "[\"'` ]").test(x)) bad.push(c + " in " + f); }); } assert.deepEqual(bad, []);
});
t("a race's 3, 2, 1 is drawn over the game, not under it", () => {   // Dec 25: it was at 9 and the game at 40, so nobody racing could see it
    const css = readFileSync(new URL("../../css/wick.css", import.meta.url), "utf8"), z = (c) => +css.match(new RegExp("^\\" + c + "\\{[^}]*z-index:(\\d+)", "m"))[1]; assert.ok(z(".wkcount") > z(".wickg"), z(".wkcount") + " over " + z(".wickg"));
});
t("the question can't slide off the screen", () => {   // Dec 26: the turning light sticks out below the window; with overflow:hidden, the cursor going to the answer box scrolled down to it
    assert.match(readFileSync(new URL("../../css/glass-game.css", import.meta.url), "utf8"), /^\.glassg\{[^}]*overflow:clip/m);
});
console.log("Harbor Glass: " + n + " checks passed");
