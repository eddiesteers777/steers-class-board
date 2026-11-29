// Slides made from the plan play as the whiteboard (js/planLink.js). Run: node tools/board/planlink.test.mjs
import assert from "node:assert/strict";
import { fromPlan, cleanDeck, cleanSlide, todaySlide, problemSlide, frameSlide, activitySlide } from "../../js/slides.js";
import { notesFrames } from "../../js/notesFrames.js";
import { planLink } from "../../js/planLink.js";

let n = 0; const t = (name, fn) => { fn(); n++; };
const weeks = [];
for (const f of ["week1", "week2", "week3", "week4", "week5"]) weeks.push((await import("../../data/" + f + ".js")).default);
const saved = (L, i) => cleanDeck({ slides: fromPlan(L, i, notesFrames(L.days[i])) }, 999).slides;   // as Firestore keeps them

t("every bellringer and notes slide made from a plan links back to its problem or frame", () => {
    let items = 0;
    weeks.forEach((w) => Object.values(w.classes || {}).forEach((L) => (L.days || []).forEach((d, i) => {
        const links = saved(L, i).map((s) => planLink(s, d)).filter(Boolean);
        const ps = (d.problems || []).filter((p) => p && p.q).length, fr = notesFrames(d).filter((f) => !f.pdf).length;
        assert.equal(links.filter((k) => k.kind === "bell").length, ps);
        assert.equal(links.filter((k) => k.kind === "notes").length, fr);
        links.filter((k) => k.kind === "bell").forEach((k, j) => assert.equal(k.i, j));
        links.filter((k) => k.kind === "notes").forEach((k, j) => assert.equal(k.i, j));
        items += ps + fr;
    })));
    assert.ok(items > 300);
});
const w5 = weeks[4], cls = Object.keys(w5.classes)[0], L = w5.classes[cls];
const di = L.days.findIndex((d) => d.notes && (d.problems || []).length), d = L.days[di];
t("the Today and activity slides stay slides", () => {
    assert.equal(planLink(cleanSlide(todaySlide()), d), null);
    const a = activitySlide({ agendaLine: "Quiz" }); assert.equal(planLink(cleanSlide(a), d), null);
});
t("a changed question stays a slide", () => {
    const s = cleanSlide(problemSlide("Bellringer", "Problem 1 of " + d.problems.length, "Something the teacher typed", "4"));
    assert.equal(planLink(s, d), null);
});
t("a slide with a picture or panels added stays a slide", () => {
    const s = saved(L, di).find((x) => planLink(x, d));
    const pic = JSON.parse(JSON.stringify(s)); pic.els.push({ k: "pc", x: 10, y: 10, w: 100, h: 100, img: "img1" });
    assert.equal(planLink(cleanSlide(pic), d), null);
});
t("a bellringer slide for another day does not link", () => {
    const other = L.days.findIndex((x, j) => j !== di && (x.problems || []).length && x.problems[0].q !== d.problems[0].q);
    if (other < 0) return;
    const s = cleanSlide(problemSlide("Bellringer", "Problem 1 of " + L.days[other].problems.length, L.days[other].problems[0].q, L.days[other].problems[0].a));
    assert.equal(planLink(s, d), null);
});
t("a notes frame with blanks links", () => {
    const fr = notesFrames(d), j = fr.findIndex((f) => f.blanks);
    if (j < 0) return;
    assert.deepEqual(planLink(cleanSlide(frameSlide(fr[j])), d), { kind: "notes", i: j });
});
t("no day, no slide", () => { assert.equal(planLink(null, d), null); assert.equal(planLink(cleanSlide(todaySlide()), null), null); });
console.log("planlink: " + n + " checks passed");
