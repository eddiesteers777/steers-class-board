// About this class (Dec 1): Eddie's syllabus as the defaults, cleaning, and the self-filling learning outcomes.
// Run: node tools/board/about.test.mjs. Made-up marks only; no student data anywhere in this feature.
import assert from "node:assert/strict";
import { ABOUT_CLASSES, defaultAbout, cleanAbout, outcomesFor, aboutPublic, titleCase } from "../../js/classAbout.js";
import { nineWeeksStart } from "../../js/aboutPublish.js";
import { STANDARDS } from "../../data/standards.js";
import { lanesFor, timelineNext } from "../../js/timelineCore.js";
import { icanOf } from "../../js/stdContent.js";
let n = 0; const t = (name, fn) => { fn(); n++; };

t("every class starts from Eddie's syllabus", () => {
    ABOUT_CLASSES.forEach((c) => {
        const a = defaultAbout(c);
        assert.equal(a.email, "esteers4580@shelbyed.org"); assert.equal(a.message, "Thrillshare (Rooms)"); assert.equal(a.teacher, "Mr. Steers");
        assert.deepEqual(a.grading.map((g) => [g.tier, g.pct]), [["Gold", 60], ["Silver", 30], ["Bronze", 10]]);
        assert.equal(a.grading.reduce((s, g) => s + g.pct, 0), 100);
        assert.ok(a.course.includes("Alabama Mathematics Course of Study"));
        assert.ok(a.supplies.includes("Wired headphones") && a.late.length === 3 && a.minor.length === 4);
    });
});
t("only Mr. Steers's own email, never his teammates'", () => {
    const all = JSON.stringify(ABOUT_CLASSES.map(defaultAbout));
    assert.ok(!/obond|kkerr|Bond|Kerr/.test(all));
    assert.ok(!/schoology/i.test(all), "no Schoology (Eddie: not Schoology)");
});
t("7th keeps the syllabus textbook; 8th and 8th Accelerated have none", () => {
    assert.match(defaultAbout("7th").textbook, /enVision/);
    assert.equal(defaultAbout("8th").textbook, ""); assert.equal(defaultAbout("8th-acc").textbook, "");
    assert.match(defaultAbout("8th").course, /8th Grade Math/); assert.match(defaultAbout("8th-acc").course, /Algebra I/);
});
t("cleaning keeps text plain and drops bad links and emails", () => {
    const a = cleanAbout({ email: "not an email", pdf: "javascript:alert(1)", messageUrl: "http://x.org", course: "a\u0000b", supplies: "Pencils\n\nRuler\n", grading: [{ tier: "Gold", pct: "150", what: "Tests" }] }, "8th");
    assert.equal(a.email, ""); assert.equal(a.pdf, ""); assert.equal(a.messageUrl, "", "https only");
    assert.equal(a.course, "a b"); assert.deepEqual(a.supplies, ["Pencils", "Ruler"]); assert.equal(a.grading[0].pct, 100);
    assert.equal(cleanAbout({ pdf: "https://drive.google.com/file/d/abc/view" }, "8th").pdf, "https://drive.google.com/file/d/abc/view");
});
t("nine weeks start: this one, or the last one over a break", () => {
    const Q = [{ start: "2026-08-13" }, { start: "2026-10-14" }, { start: "2027-01-05" }];
    assert.equal(nineWeeksStart(Q, "2026-12-01"), "2026-10-14");
    assert.equal(nineWeeksStart(Q, "2026-12-28"), "2026-10-14");   // winter break
    assert.equal(nineWeeksStart(Q, "2027-01-05"), "2027-01-05");
});
const progress = { "8th": {
    "8.11": { s: "taught", d: "2026-10-01" },            // last nine weeks: not "so far"
    "8.26": { s: "taught", d: "2026-10-27" }, "8.25": { s: "taught", d: "2026-11-17" },
    "8.13": { s: "teaching", d: "2026-11-30" }, "8.28": { s: "reteach", d: "2026-11-20" },
    "7.4": { s: "taught", d: "2026-11-01" },             // not an 8th grade standard
} };
t("so far: marked since the nine weeks began, in Timeline order, with official wording and I can", () => {
    const lanes = lanesFor("8th", null);
    const o = outcomesFor("8th", { progress, lanes, since: "2026-10-14", stds: STANDARDS, ican: icanOf, timelineNext });
    assert.deepEqual(o.sofar.map((x) => x.c), ["8.25", "8.26", "8.28", "8.13"]);
    assert.equal(o.sofar.find((x) => x.c === "8.13").now, true); assert.equal(o.sofar.find((x) => x.c === "8.25").now, false);
    const s13 = STANDARDS["8th"].standards.find((x) => x.code === "8.13");
    assert.equal(o.sofar.find((x) => x.c === "8.13").t, s13.text, "wording word for word");
    assert.ok(o.sofar.every((x) => typeof x.i === "string"));
    assert.ok(o.sofar.find((x) => x.i), "an I can line from the content bank");
});
t("coming up next: the next unmarked standards in the Timeline, at most 4", () => {
    const o = outcomesFor("8th", { progress, lanes: lanesFor("8th", null), since: "2026-10-14", stds: STANDARDS, ican: icanOf, timelineNext });
    assert.ok(o.next.length > 0 && o.next.length <= 4);
    o.next.forEach((x) => { const m = (progress["8th"][x.c] || {}).s; assert.ok(!m || m === "", x.c + " is not marked"); });
    assert.equal(o.next[0].c, "8.14", "after 8.13 (teaching) comes 8.14 in Eddie's locked order");
});
t("no marks: an empty so-far list, never invented", () => {
    const o = outcomesFor("8th-acc", { progress: {}, lanes: lanesFor("8th-acc", null), since: "2026-10-14", stds: STANDARDS, ican: icanOf, timelineNext });
    assert.deepEqual(o.sofar, []); assert.ok(o.next.length > 0);
    assert.deepEqual(outcomesFor("nope", { progress, lanes: [], since: "", stds: STANDARDS, ican: icanOf, timelineNext }), { sofar: [], next: [] });
});
t("the public copy has the syllabus, outcomes, class and time, and nothing private", () => {
    const o = outcomesFor("8th", { progress, lanes: lanesFor("8th", null), since: "2026-10-14", stds: STANDARDS, ican: icanOf, timelineNext });
    const p = aboutPublic(defaultAbout("8th"), "8th", o, 123);
    assert.equal(p.cls, "8th"); assert.equal(p.at, 123); assert.equal(p.sofar.length, 4);
    assert.ok(!("by" in p.sofar[0]) && !("d" in p.sofar[0]), "no mark dates or who marked");
    assert.ok(!/"s":"(taught|teaching)"/.test(JSON.stringify(p)));
});
t("day labels: Title Case, small words small, capitals kept", () => {
    assert.equal(titleCase("magma math screener"), "Magma Math Screener");
    assert.equal(titleCase("review of the unit"), "Review of the Unit");
    assert.equal(titleCase("ACAP practice"), "ACAP Practice");
    assert.equal(titleCase("guided notes"), "Guided Notes"); assert.equal(titleCase(""), "");
});
console.log("about: " + n + " checks passed");
