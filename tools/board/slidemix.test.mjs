// Week mix (Dec 6): the looks it makes are ones the slides already have, read well, follow the recipe, and leave kept slides alone.
// Run: node tools/board/slidemix.test.mjs
import assert from "node:assert/strict";
import { MIXES, FAMILIES, makeWeek, putDay, putLook, themeFits, darkBg, cleanMix, cleanMixes, recipeOf, seasonGroups, wordsClash, rng } from "../../js/slideMix.js";
import { THEMES, GRADS, PALETTE, cleanSlide, cleanBg, gridSlide } from "../../js/slides.js";

let n = 0; const t = (name, fn) => { fn(); n++; };
const PHOTOS = [["ph-mtn-lake", "mtn"], ["ph-mtn-peak", "mtn"], ["ph-bch-gold", "bch"], ["ph-win-cabin", "win"], ["ph-win-lake", "win"], ["ph-scr-night", "scr"], ["ph-scr-aerial", "scr"], ["ph-fal-lake", "fal"]];
const ALL = { days: [true, true, true, true, true], counts: [4, 4, 4, 4, 4], photos: PHOTOS };
const known = (bg) => JSON.stringify(cleanBg(bg)) === JSON.stringify(bg) && (bg.t !== "grad" || GRADS.some((g) => g[0] === bg.g)) && (bg.t !== "color" || PALETTE.some((c) => c[0] === bg.c));

t("every ready-made mix makes known looks that read well, the same for the same seed", () => {
    MIXES.forEach(([id, , , rec]) => {
        for (const seed of [1, 7, 99, 12345]) {
            const wk = makeWeek(rec, Object.assign({ seed }, ALL));
            assert.equal(wk.length, 5);
            wk.forEach((day) => { assert.ok(day.length >= 1, id); day.forEach((lk) => {
                if (lk.bg) assert.ok(known(lk.bg), id + " " + JSON.stringify(lk.bg));
                assert.ok(THEMES.some((x) => x[0] === lk.tid), id + " theme " + lk.tid);
                assert.ok(themeFits(lk.tid, lk.bg || { t: "board" }), id + ": " + lk.tid + " reads on " + JSON.stringify(lk.bg));
            }); });
            assert.deepEqual(makeWeek(rec, Object.assign({ seed }, ALL)), wk, id + " same seed, same week");
        }
    });
});
t("photo week: photos only from its groups, no repeats until all have shown", () => {
    const wk = makeWeek({ ph: ["mtn", "win"], th: "fit", per: "slide" }, { seed: 3, days: [true, true, false, false, false], counts: [2, 2, 0, 0, 0], photos: PHOTOS });
    const ids = wk.flat().map((l) => l.bg.ph);
    ids.forEach((id) => assert.ok(/^ph-(mtn|win)-/.test(id), id));
    assert.equal(new Set(ids.slice(0, 4)).size, 4, "the first four are all different");
    assert.deepEqual(wk.slice(2), [[], [], []], "days that are off get nothing");
});
t("a color each day: one look a day, from five different families", () => {
    const wk = makeWeek(recipeOf("days"), Object.assign({ seed: 5 }, ALL));
    wk.forEach((d) => assert.equal(d.length, 1));
    const fam = wk.map((d) => FAMILIES.findIndex((f) => (d[0].bg.t === "grad" ? f[2].g.includes(d[0].bg.g) : f[2].c.includes(d[0].bg.c))));
    assert.equal(new Set(fam).size, 5, "a different family each day " + fam);
});
t("one look all week, and backgrounds-only / themes-only", () => {
    const wk = makeWeek(recipeOf("one"), Object.assign({ seed: 8 }, ALL));
    wk.forEach((d) => assert.deepEqual(d, wk[0]));
    makeWeek(recipeOf("all"), Object.assign({ seed: 8, what: "bg" }, ALL)).flat().forEach((l) => { assert.ok(l.bg); assert.equal(l.th, undefined); });
    makeWeek(recipeOf("all"), Object.assign({ seed: 8, what: "th" }, ALL)).flat().forEach((l) => { assert.equal(l.bg, undefined); assert.ok(l.tid); });
});
t("readable pairs: dark glass on photos, light or solid blocks on light gradients", () => {
    assert.ok(darkBg({ t: "photo", ph: "ph-mtn-lake" }) && !darkBg({ t: "grad", g: "paper" }));
    assert.ok(themeFits("neon", { t: "photo", ph: "ph-mtn-lake" }));
    assert.ok(!themeFits("aurora", { t: "grad", g: "paper" }), "clear navy glass does not go on white paper");
    assert.ok(themeFits("frost", { t: "grad", g: "paper" }));
});
t("putting looks on slides: kept slides and fixed dark words are left alone", () => {
    const a = gridSlide("two"), b = cleanSlide(Object.assign(gridSlide("one"), { kl: true })), c = gridSlide("one");
    c.els.push({ id: "w1", k: "bx", x: 0, y: 0, w: 100, h: 50, html: "Hi", fc: "#14213d" });
    assert.equal(b.kl, true, "cleanSlide keeps kl");
    const deck = { slides: [a, b, c] }, look = { bg: { t: "photo", ph: "ph-mtn-lake" }, th: { c: "night", f: "glass", o: 62, r: "soft" }, tid: "night" };
    const res = putDay(deck, [look]);
    assert.deepEqual(a.bg, look.bg); assert.deepEqual(a.th, look.th);
    assert.equal(b.bg.t, "board"); assert.equal(b.th, undefined);
    assert.ok(wordsClash(c, look.bg)); assert.equal(c.bg.t, "board", "dark words keep their light-enough background");
    assert.deepEqual(res, { changed: 2, kept: 1, words: 1 });
    assert.equal(putLook(null, look), "kept");
});
t("a teacher's own mix is cleaned and saved within limits", () => {
    const m = cleanMix({ n: "<b>Soccer</b> Fridays and more and more and more", ph: ["scr", "zzz"], g: ["sky", "nope"], c: ["#1552d6", "#123456"], th: ["neon", "x"], per: "day" }, ["scr", "mtn"]);
    assert.equal(m.n, "bSoccer/b Fridays and mo"); assert.deepEqual(m.ph, ["scr"]); assert.deepEqual(m.g, ["sky"]); assert.deepEqual(m.c, ["#1552d6"]); assert.deepEqual(m.th, ["neon"]); assert.equal(m.per, "day");
    assert.equal(cleanMix({ th: [] }, []).th, "fit");
    assert.equal(cleanMixes({ mixes: Array.from({ length: 20 }, (_, i) => ({ id: "m" + i })) }, []).length, 12);
    const wk = makeWeek(m, { seed: 2, days: [true, true, true, true, true], counts: [3, 3, 3, 3, 3], photos: PHOTOS });
    wk.forEach((d) => assert.equal(d.length, 1, "each day one look"));
    wk.flat().forEach((l) => { assert.ok(l.bg.t === "photo" ? /^ph-scr-/.test(l.bg.ph) : l.bg.t === "grad" ? l.bg.g === "sky" : l.bg.c === "#1552d6"); assert.equal(l.tid, "neon"); });
});
t("seasons and the random source", () => {
    assert.deepEqual(seasonGroups(new Date(2026, 11, 6)), ["win"]); assert.deepEqual(seasonGroups(new Date(2026, 9, 1)), ["fal"]);
    const r = rng(4), xs = Array.from({ length: 200 }, r); assert.ok(xs.every((x) => x >= 0 && x < 1));
});
console.log("slidemix: " + n + " checks passed");
